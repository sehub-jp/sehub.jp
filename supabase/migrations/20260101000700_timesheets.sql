-- 稼働(月ごとの合計時間)。契約 1 つにつき、1 か月 1 行。
--
-- 方針:
--  - 読めるのは会社の所属員全員(契約の金額以外と同じ扱い)。書けるのは owner / admin だけ。書き込みは security definer の関数だけ。
--  - 技術者はサイトのアカウントを持たないことがあるので、管理者が月ごとの合計を入れる。
--  - 承認の状態は持たない(入れたものがそのまま稼働)。精算・請求はあとで、この稼働と契約の金額から作る。
--  - 契約の期間と重ならない月には入れられない。契約を消すと、その稼働も消える。

create table public.timesheets (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  contract_id uuid not null,
  -- 対象の月の 1 日。
  month date not null check (extract(day from month) = 1),
  -- 月の合計(時間)。小数第 1 位まで。
  hours numeric(4, 1) not null check (hours between 0 and 744),
  note text check (note is null or char_length(note) <= 500),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (contract_id, month),
  foreign key (company_id, contract_id) references public.contracts (company_id, id) on delete cascade
);

create index timesheets_company_month_idx on public.timesheets (company_id, month);

alter table public.timesheets enable row level security;
revoke all on public.timesheets from public, anon, authenticated;
grant select on public.timesheets to authenticated;

create policy timesheets_select on public.timesheets
  for select to authenticated using ((select public.company_role(company_id)) is not null);

-- 稼働を入れる(その月に行があれば上書き)。owner / admin だけ。
create function public.timesheet_save(p_company uuid, p_contract uuid, p_month date, p_hours numeric, p_note text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_start date;
  v_end date;
  v_id uuid;
begin
  if not (select public.is_company_admin(p_company)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select start_date, end_date into v_start, v_end
  from public.contracts where id = p_contract and company_id = p_company;
  if not found then
    raise exception 'contract not found' using errcode = 'P0002';
  end if;

  -- 月の 1 日に揃える。契約の期間と重ならない月は不可。
  p_month := date_trunc('month', p_month)::date;
  if v_start > (p_month + interval '1 month - 1 day')::date or (v_end is not null and v_end < p_month) then
    raise exception 'outside the contract period' using errcode = '22023';
  end if;

  insert into public.timesheets (company_id, contract_id, month, hours, note, created_by)
  values (p_company, p_contract, p_month, p_hours, nullif(btrim(p_note), ''), (select auth.uid()))
  on conflict (contract_id, month) do update
    set hours = excluded.hours, note = excluded.note, updated_at = now()
  returning id into v_id;
  return v_id;
end;
$$;

-- その月の稼働を消す(入れ直すとき、または間違えて入れたとき)。owner / admin だけ。
create function public.timesheet_delete(p_company uuid, p_contract uuid, p_month date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select public.is_company_admin(p_company)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  delete from public.timesheets
  where company_id = p_company and contract_id = p_contract and month = date_trunc('month', p_month)::date;
  if not found then
    raise exception 'not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.timesheet_save(uuid, uuid, date, numeric, text) from public, anon;
revoke all on function public.timesheet_delete(uuid, uuid, date) from public, anon;
grant execute on function public.timesheet_save(uuid, uuid, date, numeric, text) to authenticated;
grant execute on function public.timesheet_delete(uuid, uuid, date) to authenticated;
