-- 取引先・技術者の名簿と、取引先との契約(準委任・派遣・請負)。
--
-- 方針:
--  - どれも「会社」(companies)に属する。所属員(owner / admin / member)なら読める。書けるのは owner / admin だけ。
--  - 金額(単価・精算幅・超過/控除単価)は別のテーブル(contract_terms)に分け、読めるのも owner / admin だけ
--    (CLAUDE.md: 金額は会社の owner / admin だけが見られる。一般の所属員には見せない)。RLS で守る。
--  - 書き込みは security definer の関数だけ。テーブルへの直接の書き込みは閉じる。
--  - 別の会社の取引先・技術者を契約に結べないよう、(company_id, id) の複合外部キーにする。
--  - 技術者は「名簿」。サイトのアカウントを持っているとは限らない(自社の社員・個人事業主・協力会社の人)。

------------------------------------------------------------------------------
-- engineers: 技術者の名簿
------------------------------------------------------------------------------
create table public.engineers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  -- employee: 自社の社員 / freelancer: 個人事業主 / partner: 協力会社(BP)の人
  kind text not null check (kind in ('employee', 'freelancer', 'partner')),
  partner_name text check (partner_name is null or char_length(btrim(partner_name)) between 1 and 100),
  note text check (note is null or char_length(note) <= 1000),
  -- 退職・契約終了などで、もう新しい契約の候補に出さない。
  active boolean not null default true,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (company_id, id),
  constraint engineers_partner_name_only_partner check (partner_name is null or kind = 'partner')
);

------------------------------------------------------------------------------
-- clients: 取引先(客先・協力会社)
------------------------------------------------------------------------------
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  -- 自己申告(国税庁のデータから入れることもできるが、照合はしていない)。
  corporate_number text check (corporate_number is null or corporate_number ~ '^[0-9]{13}$'),
  invoice_number text check (invoice_number is null or invoice_number ~ '^T[0-9]{13}$'),
  address text check (address is null or char_length(address) <= 200),
  note text check (note is null or char_length(note) <= 1000),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (company_id, id),
  constraint clients_invoice_matches_corporate_number
    check (corporate_number is null or invoice_number is null or invoice_number = 'T' || corporate_number)
);

-- 同じ会社の中で、同じ法人番号の取引先を 2 つ作らない。
create unique index clients_company_corporate_number_key
  on public.clients (company_id, corporate_number) where corporate_number is not null;

------------------------------------------------------------------------------
-- contracts: 契約(金額以外)
------------------------------------------------------------------------------
create table public.contracts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  client_id uuid not null,
  engineer_id uuid not null,
  -- quasi_mandate: 準委任(SES) / dispatch: 派遣 / contract: 請負
  kind text not null check (kind in ('quasi_mandate', 'dispatch', 'contract')),
  title text not null check (char_length(btrim(title)) between 1 and 100),
  start_date date not null,
  -- null は期間の定めなし。
  end_date date,
  -- 満了が近いときの方針。undecided: 未定 / renew: 更新する / end: 終了する
  renewal_plan text not null default 'undecided' check (renewal_plan in ('undecided', 'renew', 'end')),
  note text check (note is null or char_length(note) <= 1000),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (company_id, id),
  -- 会社を消すときに、まとめて消えるよう、即時ではなく文の終わりに検査する(既定の NO ACTION)。
  foreign key (company_id, client_id) references public.clients (company_id, id),
  foreign key (company_id, engineer_id) references public.engineers (company_id, id),
  constraint contracts_period check (end_date is null or end_date >= start_date)
);

create index contracts_company_end_date_idx on public.contracts (company_id, end_date);
create index contracts_client_idx on public.contracts (company_id, client_id);
create index contracts_engineer_idx on public.contracts (company_id, engineer_id);

------------------------------------------------------------------------------
-- contract_terms: 契約の金額(owner / admin だけが読める)
------------------------------------------------------------------------------
create table public.contract_terms (
  contract_id uuid primary key,
  company_id uuid not null,
  -- 月額単価(円)
  unit_price integer not null check (unit_price between 0 and 100000000),
  -- 精算幅(時間/月)。下限・上限の片方だけでもよい。
  settlement_lower numeric(4, 1) check (settlement_lower is null or settlement_lower between 0 and 744),
  settlement_upper numeric(4, 1) check (settlement_upper is null or settlement_upper between 0 and 744),
  -- 超過単価・控除単価(円/時間)。null なら、単価 ÷ 上限(下限)で計算する。
  excess_rate integer check (excess_rate is null or excess_rate between 0 and 1000000),
  deduction_rate integer check (deduction_rate is null or deduction_rate between 0 and 1000000),
  foreign key (company_id, contract_id) references public.contracts (company_id, id) on delete cascade,
  constraint contract_terms_range check (settlement_lower is null or settlement_upper is null or settlement_lower <= settlement_upper)
);

------------------------------------------------------------------------------
-- 権限と RLS
------------------------------------------------------------------------------
alter table public.engineers enable row level security;
alter table public.clients enable row level security;
alter table public.contracts enable row level security;
alter table public.contract_terms enable row level security;
revoke all on public.engineers, public.clients, public.contracts, public.contract_terms from public, anon, authenticated;
grant select on public.engineers, public.clients, public.contracts, public.contract_terms to authenticated;

create policy engineers_select on public.engineers
  for select to authenticated using ((select public.company_role(company_id)) is not null);
create policy clients_select on public.clients
  for select to authenticated using ((select public.company_role(company_id)) is not null);
create policy contracts_select on public.contracts
  for select to authenticated using ((select public.company_role(company_id)) is not null);
-- 金額は owner / admin だけ。
create policy contract_terms_select on public.contract_terms
  for select to authenticated using ((select public.is_company_admin(company_id)));

------------------------------------------------------------------------------
-- 書き込みの関数(owner / admin だけ)。id が null なら新規、あれば更新。
------------------------------------------------------------------------------
create function public.engineer_save(
  p_company uuid, p_id uuid, p_name text, p_kind text, p_partner_name text, p_note text, p_active boolean
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not (select public.is_company_admin(p_company)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_id is null then
    insert into public.engineers (company_id, name, kind, partner_name, note, active, created_by)
    values (p_company, btrim(p_name), p_kind, nullif(btrim(p_partner_name), ''), nullif(btrim(p_note), ''), coalesce(p_active, true), (select auth.uid()))
    returning id into v_id;
  else
    update public.engineers
    set name = btrim(p_name), kind = p_kind, partner_name = nullif(btrim(p_partner_name), ''),
        note = nullif(btrim(p_note), ''), active = coalesce(p_active, true), updated_at = now()
    where id = p_id and company_id = p_company
    returning id into v_id;
    if v_id is null then
      raise exception 'not found' using errcode = 'P0002';
    end if;
  end if;
  return v_id;
end;
$$;

create function public.engineer_delete(p_company uuid, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select public.is_company_admin(p_company)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  -- 契約に使われていれば、外部キーで失敗する(23503)。その場合は「非稼働」にしてもらう。
  delete from public.engineers where id = p_id and company_id = p_company;
  if not found then
    raise exception 'not found' using errcode = 'P0002';
  end if;
end;
$$;

create function public.client_save(
  p_company uuid, p_id uuid, p_name text, p_corporate_number text, p_invoice_number text, p_address text, p_note text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not (select public.is_company_admin(p_company)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_id is null then
    insert into public.clients (company_id, name, corporate_number, invoice_number, address, note, created_by)
    values (p_company, btrim(p_name), nullif(btrim(p_corporate_number), ''), nullif(btrim(p_invoice_number), ''),
            nullif(btrim(p_address), ''), nullif(btrim(p_note), ''), (select auth.uid()))
    returning id into v_id;
  else
    update public.clients
    set name = btrim(p_name), corporate_number = nullif(btrim(p_corporate_number), ''),
        invoice_number = nullif(btrim(p_invoice_number), ''), address = nullif(btrim(p_address), ''),
        note = nullif(btrim(p_note), ''), updated_at = now()
    where id = p_id and company_id = p_company
    returning id into v_id;
    if v_id is null then
      raise exception 'not found' using errcode = 'P0002';
    end if;
  end if;
  return v_id;
end;
$$;

create function public.client_delete(p_company uuid, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select public.is_company_admin(p_company)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  -- 契約に使われていれば、外部キーで失敗する(23503)。
  delete from public.clients where id = p_id and company_id = p_company;
  if not found then
    raise exception 'not found' using errcode = 'P0002';
  end if;
end;
$$;

create function public.contract_save(
  p_company uuid, p_id uuid, p_client uuid, p_engineer uuid, p_kind text, p_title text,
  p_start date, p_end date, p_renewal text, p_note text,
  p_unit_price integer, p_lower numeric, p_upper numeric, p_excess integer, p_deduction integer
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not (select public.is_company_admin(p_company)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  -- 取引先・技術者がこの会社のものでなければ、複合外部キーで失敗する(23503)。
  if p_id is null then
    insert into public.contracts (company_id, client_id, engineer_id, kind, title, start_date, end_date, renewal_plan, note, created_by)
    values (p_company, p_client, p_engineer, p_kind, btrim(p_title), p_start, p_end, coalesce(p_renewal, 'undecided'),
            nullif(btrim(p_note), ''), (select auth.uid()))
    returning id into v_id;
  else
    update public.contracts
    set client_id = p_client, engineer_id = p_engineer, kind = p_kind, title = btrim(p_title),
        start_date = p_start, end_date = p_end, renewal_plan = coalesce(p_renewal, 'undecided'),
        note = nullif(btrim(p_note), ''), updated_at = now()
    where id = p_id and company_id = p_company
    returning id into v_id;
    if v_id is null then
      raise exception 'not found' using errcode = 'P0002';
    end if;
  end if;

  insert into public.contract_terms (contract_id, company_id, unit_price, settlement_lower, settlement_upper, excess_rate, deduction_rate)
  values (v_id, p_company, p_unit_price, p_lower, p_upper, p_excess, p_deduction)
  on conflict (contract_id) do update
    set unit_price = excluded.unit_price, settlement_lower = excluded.settlement_lower,
        settlement_upper = excluded.settlement_upper, excess_rate = excluded.excess_rate,
        deduction_rate = excluded.deduction_rate;
  return v_id;
end;
$$;

create function public.contract_delete(p_company uuid, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select public.is_company_admin(p_company)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  delete from public.contracts where id = p_id and company_id = p_company;
  if not found then
    raise exception 'not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.engineer_save(uuid, uuid, text, text, text, text, boolean) from public, anon;
revoke all on function public.engineer_delete(uuid, uuid) from public, anon;
revoke all on function public.client_save(uuid, uuid, text, text, text, text, text) from public, anon;
revoke all on function public.client_delete(uuid, uuid) from public, anon;
revoke all on function public.contract_save(uuid, uuid, uuid, uuid, text, text, date, date, text, text, integer, numeric, numeric, integer, integer) from public, anon;
revoke all on function public.contract_delete(uuid, uuid) from public, anon;
grant execute on function public.engineer_save(uuid, uuid, text, text, text, text, boolean) to authenticated;
grant execute on function public.engineer_delete(uuid, uuid) to authenticated;
grant execute on function public.client_save(uuid, uuid, text, text, text, text, text) to authenticated;
grant execute on function public.client_delete(uuid, uuid) to authenticated;
grant execute on function public.contract_save(uuid, uuid, uuid, uuid, text, text, date, date, text, text, integer, numeric, numeric, integer, integer) to authenticated;
grant execute on function public.contract_delete(uuid, uuid) to authenticated;
