-- 精算(月ごとの、契約の金額の確定)と、請求書(取引先ごと・月ごとに、確定した精算を束ねる)。入金の記録つき。
--
-- 方針:
--  - 精算: 契約の金額(単価・精算幅)と稼働の時間から、その月の請求額(税抜)を出し、その時点の値を凍結して持つ。
--    下書き → 確定。確定するまでは計算し直せ、手作業の加減(理由つき)も入れられる。確定したものだけが請求に使える。
--  - 請求書: 下書き → 発行済み → 入金済み。発行すると、番号・日付・発行元と宛先の内容を凍結する(あとで会社や取引先を変えても、
--    発行済みの請求書は変わらない)。発行済みの請求書は消せない(記録を残す)。
--  - 金額が入るので、読めるのも書けるのも owner / admin だけ(RLS と関数)。書き込みは security definer の関数だけ。
--  - 消費税は 10% で、請求書 1 枚につき 1 回、円未満切り捨て(適格請求書は、税率ごとに 1 回の端数処理)。

------------------------------------------------------------------------------
-- 請求書の発行元の情報(会社に持たせる)
------------------------------------------------------------------------------
alter table public.companies
  add column postal_code text check (postal_code is null or postal_code ~ '^[0-9]{3}-?[0-9]{4}$'),
  add column address text check (address is null or char_length(address) <= 200),
  add column phone text check (phone is null or char_length(phone) <= 30),
  -- 振込先。自由な複数行の文章(銀行名・支店・種別・口座番号・名義など)。
  add column bank_info text check (bank_info is null or char_length(bank_info) <= 300),
  add column payment_terms text not null default 'end_of_next_month'
    check (payment_terms in ('end_of_next_month', 'end_of_month_after_next'));

create function public.company_issuer_update(
  p_company uuid, p_postal_code text, p_address text, p_phone text, p_bank_info text, p_payment_terms text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select public.is_company_admin(p_company)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update public.companies
  set postal_code = nullif(btrim(p_postal_code), ''),
      address = nullif(btrim(p_address), ''),
      phone = nullif(btrim(p_phone), ''),
      bank_info = nullif(btrim(p_bank_info), ''),
      payment_terms = coalesce(p_payment_terms, 'end_of_next_month'),
      updated_at = now()
  where id = p_company;
end;
$$;

------------------------------------------------------------------------------
-- 精算幅にもとづく加減の計算。アプリの試算(apps/admin の settlement.ts)と、同じ規則・同じ結果になるようにする。
--   上限を超えた時間 × 超過単価 を足す。下限に足りない時間 × 控除単価 を引く。
--   超過(控除)単価が空なら、月額単価 ÷ 上限(下限)の円未満切り捨て。加減の金額も円未満切り捨て。
------------------------------------------------------------------------------
create function public.settlement_adjustment(
  p_hours numeric, p_price integer, p_lower numeric, p_upper numeric, p_excess integer, p_deduction integer
)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case
    when p_upper is not null and p_hours > p_upper then
      floor(((round(p_hours * 10) - round(p_upper * 10))
             * coalesce(p_excess, case when p_upper > 0 then floor(p_price / p_upper) else 0 end)) / 10)::integer
    when p_lower is not null and p_hours < p_lower then
      -floor(((round(p_lower * 10) - round(p_hours * 10))
              * coalesce(p_deduction, case when p_lower > 0 then floor(p_price / p_lower) else 0 end)) / 10)::integer
    else 0
  end;
$$;

revoke all on function public.settlement_adjustment(numeric, integer, numeric, numeric, integer, integer) from public, anon;

------------------------------------------------------------------------------
-- settlements: 精算
------------------------------------------------------------------------------
create table public.settlements (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  contract_id uuid not null,
  month date not null check (extract(day from month) = 1),
  -- 計算に使った値(その時点の値を凍結する)
  hours numeric(4, 1) not null check (hours between 0 and 744),
  unit_price integer not null check (unit_price >= 0),
  settlement_lower numeric(4, 1),
  settlement_upper numeric(4, 1),
  excess_rate integer,
  deduction_rate integer,
  -- 計算した加減(精算幅による)と、手作業の加減(理由つき)。
  adjustment integer not null,
  manual_adjustment integer not null default 0 check (manual_adjustment between -100000000 and 100000000),
  manual_reason text check (manual_reason is null or char_length(btrim(manual_reason)) between 1 and 200),
  -- 請求額(税抜)
  amount integer not null,
  status text not null default 'draft' check (status in ('draft', 'confirmed')),
  confirmed_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (contract_id, month),
  unique (company_id, id),
  -- 精算のある契約は消せない(NO ACTION)。会社ごと消すときは、まとめて消える。
  foreign key (company_id, contract_id) references public.contracts (company_id, id) deferrable initially deferred,
  constraint settlements_amount check (amount = unit_price + adjustment + manual_adjustment),
  constraint settlements_manual_reason check (manual_adjustment = 0 or manual_reason is not null),
  constraint settlements_confirmed check ((status = 'confirmed') = (confirmed_at is not null))
);

create index settlements_company_month_idx on public.settlements (company_id, month);

------------------------------------------------------------------------------
-- invoices: 請求書 / invoice_lines: 明細(1 行が 1 つの精算)
------------------------------------------------------------------------------
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  client_id uuid not null,
  -- 対象の月(の 1 日)
  month date not null check (extract(day from month) = 1),
  -- draft: 下書き / issued: 発行済み / paid: 入金済み
  status text not null default 'draft' check (status in ('draft', 'issued', 'paid')),
  invoice_number text,
  issue_date date,
  due_date date,
  paid_date date,
  subtotal integer not null check (subtotal >= 0),
  tax_rate smallint not null default 10 check (tax_rate between 0 and 100),
  tax integer not null check (tax >= 0),
  total integer not null,
  -- 発行したときの、発行元と宛先の内容(あとで変わっても、この請求書は変えない)
  issuer_name text,
  issuer_postal_code text,
  issuer_address text,
  issuer_phone text,
  issuer_invoice_number text,
  issuer_bank_info text,
  recipient_name text,
  recipient_address text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (company_id, id),
  unique (company_id, invoice_number),
  foreign key (company_id, client_id) references public.clients (company_id, id) deferrable initially deferred,
  constraint invoices_total check (total = subtotal + tax),
  constraint invoices_issued_fields check (
    status = 'draft'
    or (invoice_number is not null and issue_date is not null and due_date is not null and due_date >= issue_date
        and issuer_name is not null and recipient_name is not null)
  ),
  constraint invoices_paid check ((status = 'paid') = (paid_date is not null))
);

create index invoices_company_month_idx on public.invoices (company_id, month);

create table public.invoice_lines (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  invoice_id uuid not null,
  -- 1 つの精算は、1 つの請求書にしか入らない。
  settlement_id uuid not null unique,
  position integer not null,
  description text not null,
  detail text,
  amount integer not null,
  foreign key (company_id, invoice_id) references public.invoices (company_id, id) on delete cascade,
  foreign key (company_id, settlement_id) references public.settlements (company_id, id) deferrable initially deferred
);

create index invoice_lines_invoice_idx on public.invoice_lines (invoice_id, position);

------------------------------------------------------------------------------
-- 権限と RLS(読めるのは owner / admin だけ)
------------------------------------------------------------------------------
alter table public.settlements enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_lines enable row level security;
revoke all on public.settlements, public.invoices, public.invoice_lines from public, anon, authenticated;
grant select on public.settlements, public.invoices, public.invoice_lines to authenticated;

create policy settlements_select on public.settlements
  for select to authenticated using ((select public.is_company_admin(company_id)));
create policy invoices_select on public.invoices
  for select to authenticated using ((select public.is_company_admin(company_id)));
create policy invoice_lines_select on public.invoice_lines
  for select to authenticated using ((select public.is_company_admin(company_id)));

------------------------------------------------------------------------------
-- 精算の関数
------------------------------------------------------------------------------
-- 精算を作る / 計算し直す(下書きのとき)。稼働と、契約の今の金額から計算する。手作業の加減は理由つき。
create function public.settlement_save(p_company uuid, p_contract uuid, p_month date, p_manual integer, p_reason text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_month date := date_trunc('month', p_month)::date;
  v_hours numeric;
  v_t public.contract_terms;
  v_adj integer;
  v_manual integer := coalesce(p_manual, 0);
  v_status text;
  v_id uuid;
begin
  if not (select public.is_company_admin(p_company)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select hours into v_hours from public.timesheets
  where company_id = p_company and contract_id = p_contract and month = v_month;
  if v_hours is null then
    raise exception 'no timesheet' using errcode = 'P0002';
  end if;
  select * into v_t from public.contract_terms where company_id = p_company and contract_id = p_contract;
  if not found then
    raise exception 'no contract terms' using errcode = 'P0002';
  end if;

  select status into v_status from public.settlements where contract_id = p_contract and month = v_month;
  if v_status = 'confirmed' then
    raise exception 'already confirmed' using errcode = 'P0001';
  end if;

  v_adj := public.settlement_adjustment(v_hours, v_t.unit_price, v_t.settlement_lower, v_t.settlement_upper, v_t.excess_rate, v_t.deduction_rate);

  insert into public.settlements (company_id, contract_id, month, hours, unit_price, settlement_lower, settlement_upper,
                                  excess_rate, deduction_rate, adjustment, manual_adjustment, manual_reason, amount, created_by)
  values (p_company, p_contract, v_month, v_hours, v_t.unit_price, v_t.settlement_lower, v_t.settlement_upper,
          v_t.excess_rate, v_t.deduction_rate, v_adj, v_manual, nullif(btrim(p_reason), ''),
          v_t.unit_price + v_adj + v_manual, (select auth.uid()))
  on conflict (contract_id, month) do update
    set hours = excluded.hours, unit_price = excluded.unit_price, settlement_lower = excluded.settlement_lower,
        settlement_upper = excluded.settlement_upper, excess_rate = excluded.excess_rate,
        deduction_rate = excluded.deduction_rate, adjustment = excluded.adjustment,
        manual_adjustment = excluded.manual_adjustment, manual_reason = excluded.manual_reason,
        amount = excluded.amount, updated_at = now()
  returning id into v_id;
  return v_id;
end;
$$;

create function public.settlement_confirm(p_company uuid, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select public.is_company_admin(p_company)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update public.settlements set status = 'confirmed', confirmed_at = now(), updated_at = now()
  where id = p_id and company_id = p_company and status = 'draft';
  if not found then
    raise exception 'not a draft settlement' using errcode = 'P0002';
  end if;
end;
$$;

-- 確定を取り消す(請求書に入っていないときだけ)。
create function public.settlement_unconfirm(p_company uuid, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select public.is_company_admin(p_company)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if exists (select 1 from public.invoice_lines where settlement_id = p_id) then
    raise exception 'already invoiced' using errcode = 'P0001';
  end if;
  update public.settlements set status = 'draft', confirmed_at = null, updated_at = now()
  where id = p_id and company_id = p_company and status = 'confirmed';
  if not found then
    raise exception 'not a confirmed settlement' using errcode = 'P0002';
  end if;
end;
$$;

create function public.settlement_delete(p_company uuid, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select public.is_company_admin(p_company)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  delete from public.settlements where id = p_id and company_id = p_company and status = 'draft';
  if not found then
    raise exception 'not a draft settlement' using errcode = 'P0002';
  end if;
end;
$$;

------------------------------------------------------------------------------
-- 請求書の関数
------------------------------------------------------------------------------
-- 取引先・月を指定して、まだ請求していない「確定した精算」を束ねた下書きを作る。
create function public.invoice_create(p_company uuid, p_client uuid, p_month date)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_month date := date_trunc('month', p_month)::date;
  v_id uuid;
  v_subtotal integer;
begin
  if not (select public.is_company_admin(p_company)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if not exists (select 1 from public.clients where id = p_client and company_id = p_company) then
    raise exception 'client not found' using errcode = 'P0002';
  end if;

  select coalesce(sum(s.amount), 0) into v_subtotal
  from public.settlements s
  join public.contracts c on c.id = s.contract_id and c.company_id = s.company_id
  where s.company_id = p_company and c.client_id = p_client and s.month = v_month and s.status = 'confirmed'
    and not exists (select 1 from public.invoice_lines l where l.settlement_id = s.id);
  if not exists (
    select 1 from public.settlements s
    join public.contracts c on c.id = s.contract_id and c.company_id = s.company_id
    where s.company_id = p_company and c.client_id = p_client and s.month = v_month and s.status = 'confirmed'
      and not exists (select 1 from public.invoice_lines l where l.settlement_id = s.id)
  ) then
    raise exception 'nothing to invoice' using errcode = 'P0002';
  end if;

  insert into public.invoices (company_id, client_id, month, subtotal, tax, total, created_by)
  values (p_company, p_client, v_month, v_subtotal, floor(v_subtotal * 10 / 100.0)::integer,
          v_subtotal + floor(v_subtotal * 10 / 100.0)::integer, (select auth.uid()))
  returning id into v_id;

  insert into public.invoice_lines (company_id, invoice_id, settlement_id, position, description, detail, amount)
  select p_company, v_id, s.id,
         row_number() over (order by e.name, c.title),
         e.name || ' ' || c.title,
         to_char(s.month, 'YYYY"年"FMMM"月分"') || ' 稼働 ' || trim(to_char(s.hours, 'FM9990.0')) || ' 時間'
           || case when s.adjustment > 0 then ' (超過 +' || s.adjustment || ' 円)'
                   when s.adjustment < 0 then ' (控除 ' || s.adjustment || ' 円)' else '' end
           || case when s.manual_adjustment <> 0 then ' (調整 ' || s.manual_adjustment || ' 円: ' || s.manual_reason || ')' else '' end,
         s.amount
  from public.settlements s
  join public.contracts c on c.id = s.contract_id and c.company_id = s.company_id
  join public.engineers e on e.id = c.engineer_id and e.company_id = c.company_id
  where s.company_id = p_company and c.client_id = p_client and s.month = v_month and s.status = 'confirmed'
    and not exists (select 1 from public.invoice_lines l where l.settlement_id = s.id and l.invoice_id <> v_id);
  return v_id;
end;
$$;

-- 発行する: 番号をつけ、日付と、発行元・宛先の内容を凍結する。発行元の住所が無いと発行できない。
create function public.invoice_issue(p_company uuid, p_id uuid, p_issue_date date, p_due_date date)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inv public.invoices;
  v_co public.companies;
  v_cl public.clients;
  v_seq integer;
  v_number text;
begin
  if not (select public.is_company_admin(p_company)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select * into v_inv from public.invoices where id = p_id and company_id = p_company for update;
  if not found or v_inv.status <> 'draft' then
    raise exception 'not a draft invoice' using errcode = 'P0002';
  end if;
  if p_issue_date is null or p_due_date is null or p_due_date < p_issue_date then
    raise exception 'invalid dates' using errcode = '22023';
  end if;
  select * into v_co from public.companies where id = p_company;
  select * into v_cl from public.clients where id = v_inv.client_id and company_id = p_company;
  if v_co.address is null then
    raise exception 'issuer address missing' using errcode = 'P0001';
  end if;

  -- 番号は、会社ごと・発行した月ごとの連番(YYYYMM-001)。同時に発行しても重ならないよう、会社ごとに順番を守る。
  perform pg_advisory_xact_lock(hashtextextended(p_company::text, 0));
  select count(*) + 1 into v_seq from public.invoices
  where company_id = p_company and invoice_number is not null and to_char(issue_date, 'YYYYMM') = to_char(p_issue_date, 'YYYYMM');
  v_number := to_char(p_issue_date, 'YYYYMM') || '-' || lpad(v_seq::text, 3, '0');

  update public.invoices
  set status = 'issued', invoice_number = v_number, issue_date = p_issue_date, due_date = p_due_date,
      issuer_name = v_co.name, issuer_postal_code = v_co.postal_code, issuer_address = v_co.address,
      issuer_phone = v_co.phone, issuer_invoice_number = v_co.invoice_number, issuer_bank_info = v_co.bank_info,
      recipient_name = v_cl.name, recipient_address = v_cl.address, updated_at = now()
  where id = p_id;
  return v_number;
end;
$$;

create function public.invoice_mark_paid(p_company uuid, p_id uuid, p_paid_date date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select public.is_company_admin(p_company)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update public.invoices set status = 'paid', paid_date = p_paid_date, updated_at = now()
  where id = p_id and company_id = p_company and status = 'issued';
  if not found then
    raise exception 'not an issued invoice' using errcode = 'P0002';
  end if;
end;
$$;

create function public.invoice_unmark_paid(p_company uuid, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select public.is_company_admin(p_company)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update public.invoices set status = 'issued', paid_date = null, updated_at = now()
  where id = p_id and company_id = p_company and status = 'paid';
  if not found then
    raise exception 'not a paid invoice' using errcode = 'P0002';
  end if;
end;
$$;

-- 下書きだけ消せる(発行済みは記録として残す)。消すと、精算は「まだ請求していない」に戻る。
create function public.invoice_delete(p_company uuid, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select public.is_company_admin(p_company)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  delete from public.invoices where id = p_id and company_id = p_company and status = 'draft';
  if not found then
    raise exception 'not a draft invoice' using errcode = 'P0002';
  end if;
end;
$$;

-- 関数は、ログインしている人(authenticated)だけが呼べる。
revoke all on function public.company_issuer_update(uuid, text, text, text, text, text) from public, anon;
revoke all on function public.settlement_save(uuid, uuid, date, integer, text) from public, anon;
revoke all on function public.settlement_confirm(uuid, uuid) from public, anon;
revoke all on function public.settlement_unconfirm(uuid, uuid) from public, anon;
revoke all on function public.settlement_delete(uuid, uuid) from public, anon;
revoke all on function public.invoice_create(uuid, uuid, date) from public, anon;
revoke all on function public.invoice_issue(uuid, uuid, date, date) from public, anon;
revoke all on function public.invoice_mark_paid(uuid, uuid, date) from public, anon;
revoke all on function public.invoice_unmark_paid(uuid, uuid) from public, anon;
revoke all on function public.invoice_delete(uuid, uuid) from public, anon;
grant execute on function public.company_issuer_update(uuid, text, text, text, text, text) to authenticated;
grant execute on function public.settlement_save(uuid, uuid, date, integer, text) to authenticated;
grant execute on function public.settlement_confirm(uuid, uuid) to authenticated;
grant execute on function public.settlement_unconfirm(uuid, uuid) to authenticated;
grant execute on function public.settlement_delete(uuid, uuid) to authenticated;
grant execute on function public.invoice_create(uuid, uuid, date) to authenticated;
grant execute on function public.invoice_issue(uuid, uuid, date, date) to authenticated;
grant execute on function public.invoice_mark_paid(uuid, uuid, date) to authenticated;
grant execute on function public.invoice_unmark_paid(uuid, uuid) to authenticated;
grant execute on function public.invoice_delete(uuid, uuid) to authenticated;
