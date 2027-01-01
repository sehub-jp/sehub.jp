-- 会社と、会社への所属(owner / admin / member)。
--
-- 方針(CLAUDE.md の「決めてあること」):
--  - 個人事業主も法人も同じ「会社」。違いは種別(kind)、法人番号(法人のみ)、インボイス登録番号(任意)だけ。
--  - 1 人が複数の会社に属せる。会社側の権限は、利用者の役割ではなく、会社ごとの所属の role で決める。
--  - 運営者(platform_admins)とは別の概念。ここでは運営者を特別扱いしない。
--  - 読み取りは RLS(所属している会社だけ)。書き込みは `security definer` の関数(rpc)だけ。テーブルへの直接の書き込みは閉じる。
--  - 法人番号・登録番号は自己申告で、国税庁との照合はしない(形式だけ確かめる)。そのため一意にはしない
--    (他人の番号を先に登録して居座られるのを避ける。照合を入れるときに見直す)。

------------------------------------------------------------------------------
-- companies
------------------------------------------------------------------------------
create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 100),
  -- individual: 個人事業主 / corporation: 法人
  kind text not null check (kind in ('individual', 'corporation')),
  -- 13 桁。法人のみ。
  corporate_number text,
  -- T + 13 桁。任意。法人なら T + 法人番号になる(下の制約)。
  invoice_number text check (invoice_number is null or invoice_number ~ '^T[0-9]{13}$'),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint companies_corporate_number_only_corporation
    check (corporate_number is null or (kind = 'corporation' and corporate_number ~ '^[0-9]{13}$')),
  constraint companies_invoice_matches_corporate_number
    check (not (kind = 'corporation' and corporate_number is not null and invoice_number is not null)
           or invoice_number = 'T' || corporate_number)
);

------------------------------------------------------------------------------
-- company_members
------------------------------------------------------------------------------
create table public.company_members (
  company_id uuid not null references public.companies (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  primary key (company_id, user_id)
);

create index company_members_user_id_idx on public.company_members (user_id);

alter table public.companies enable row level security;
alter table public.company_members enable row level security;
revoke all on public.companies from public, anon, authenticated;
revoke all on public.company_members from public, anon, authenticated;
grant select on public.companies to authenticated;
grant select on public.company_members to authenticated;

------------------------------------------------------------------------------
-- 判定の関数。RLS のポリシーの中で company_members を直接引くと、自分自身を参照して再帰するので、
-- security definer の関数に包む。どれも「今ログインしている人」についてだけ答える。
------------------------------------------------------------------------------
-- 自分のこの会社での role。所属していなければ null。
create function public.company_role(p_company uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.company_members
  where company_id = p_company and user_id = (select auth.uid());
$$;

-- 自分がこの会社の owner か admin か。
create function public.is_company_admin(p_company uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select public.company_role(p_company)) in ('owner', 'admin'), false);
$$;

revoke all on function public.company_role(uuid) from public, anon;
revoke all on function public.is_company_admin(uuid) from public, anon;
grant execute on function public.company_role(uuid) to authenticated;
grant execute on function public.is_company_admin(uuid) to authenticated;

------------------------------------------------------------------------------
-- 読み取り(RLS)
--  - 会社: 所属している人だけ。
--  - 所属: 自分の行と、owner / admin は会社の全員の行。一般の所属員は他の人の所属を見られない。
------------------------------------------------------------------------------
create policy companies_select on public.companies
  for select to authenticated
  using ((select public.company_role(id)) is not null);

create policy company_members_select on public.company_members
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_company_admin(company_id)));

------------------------------------------------------------------------------
-- company_create(): 会社を作る。作った人が owner になる。
-- 誰でも作れるので、作りすぎを止める(1 人が作れる会社は 10 まで)。
------------------------------------------------------------------------------
create function public.company_create(
  p_name text,
  p_kind text,
  p_corporate_number text default null,
  p_invoice_number text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_company uuid;
begin
  if v_user is null then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if (select count(*) from public.companies where created_by = v_user) >= 10 then
    raise exception 'too many companies' using errcode = 'P0001';
  end if;

  insert into public.companies (name, kind, corporate_number, invoice_number, created_by)
  values (btrim(p_name), p_kind, nullif(btrim(p_corporate_number), ''), nullif(btrim(p_invoice_number), ''), v_user)
  returning id into v_company;

  insert into public.company_members (company_id, user_id, role, created_by)
  values (v_company, v_user, 'owner', v_user);

  return v_company;
end;
$$;

------------------------------------------------------------------------------
-- company_update(): 会社の情報を変える(owner / admin)。
------------------------------------------------------------------------------
create function public.company_update(
  p_company uuid,
  p_name text,
  p_kind text,
  p_corporate_number text default null,
  p_invoice_number text default null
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
  set name = btrim(p_name),
      kind = p_kind,
      corporate_number = nullif(btrim(p_corporate_number), ''),
      invoice_number = nullif(btrim(p_invoice_number), ''),
      updated_at = now()
  where id = p_company;
end;
$$;

------------------------------------------------------------------------------
-- company_member_list(): 所属の一覧(メールアドレス付き)。owner / admin だけ。
------------------------------------------------------------------------------
create function public.company_member_list(p_company uuid)
returns table (user_id uuid, email text, role text, created_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (select public.is_company_admin(p_company)) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
    select m.user_id, u.email::text, m.role, m.created_at
    from public.company_members m
    join auth.users u on u.id = m.user_id
    where m.company_id = p_company
    order by case m.role when 'owner' then 0 when 'admin' then 1 else 2 end, m.created_at;
end;
$$;

------------------------------------------------------------------------------
-- company_member_add(): メールアドレスで所属を足す。
--  - 相手は、先に登録してメールを確認済みである必要がある(招待メールの仕組みは、あとで作る)。
--  - owner は admin / member / owner を足せる。admin は member だけ。
--  - 呼べるのは owner / admin だけだが、メールアドレスの登録の有無が分かってしまう。招待の仕組みを作るときに見直す。
------------------------------------------------------------------------------
create function public.company_member_add(p_company uuid, p_email text, p_role text default 'member')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller text := (select public.company_role(p_company));
  v_user uuid;
begin
  if v_caller is null or v_caller = 'member' then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_role not in ('owner', 'admin', 'member') then
    raise exception 'invalid role' using errcode = '22023';
  end if;
  if v_caller = 'admin' and p_role <> 'member' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select id into v_user
  from auth.users
  where lower(email) = lower(btrim(p_email)) and email_confirmed_at is not null;
  if v_user is null then
    raise exception 'user not found or email not confirmed' using errcode = 'P0002';
  end if;

  insert into public.company_members (company_id, user_id, role, created_by)
  values (p_company, v_user, p_role, (select auth.uid()));
  -- すでに所属していれば、主キーの重複(23505)になる。
end;
$$;

------------------------------------------------------------------------------
-- company_member_set_role(): role を変える。owner だけ。owner が 0 人になる変更はできない。
------------------------------------------------------------------------------
create function public.company_member_set_role(p_company uuid, p_user_id uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_current text;
begin
  if (select public.company_role(p_company)) is distinct from 'owner' then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_role not in ('owner', 'admin', 'member') then
    raise exception 'invalid role' using errcode = '22023';
  end if;

  -- owner の行をロックして、同時に 2 人が外れて 0 人になるのを防ぐ。
  perform 1 from public.company_members where company_id = p_company and role = 'owner' for update;

  select role into v_current from public.company_members where company_id = p_company and user_id = p_user_id;
  if v_current is null then
    raise exception 'not a member' using errcode = 'P0002';
  end if;
  if v_current = 'owner' and p_role <> 'owner'
     and (select count(*) from public.company_members where company_id = p_company and role = 'owner') <= 1 then
    raise exception 'cannot remove the last owner' using errcode = 'P0001';
  end if;

  update public.company_members set role = p_role where company_id = p_company and user_id = p_user_id;
end;
$$;

------------------------------------------------------------------------------
-- company_member_remove(): 所属を外す。
--  - 自分自身は、誰でも外れられる(会社から抜ける)。
--  - owner は誰でも外せる。admin は member だけ。member は自分だけ。
--  - 最後の owner は外れられない。
------------------------------------------------------------------------------
create function public.company_member_remove(p_company uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller text := (select public.company_role(p_company));
  v_self boolean := p_user_id = (select auth.uid());
  v_target text;
begin
  if v_caller is null then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  perform 1 from public.company_members where company_id = p_company and role = 'owner' for update;

  select role into v_target from public.company_members where company_id = p_company and user_id = p_user_id;
  if v_target is null then
    raise exception 'not a member' using errcode = 'P0002';
  end if;

  if not v_self and not (v_caller = 'owner' or (v_caller = 'admin' and v_target = 'member')) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if v_target = 'owner'
     and (select count(*) from public.company_members where company_id = p_company and role = 'owner') <= 1 then
    raise exception 'cannot remove the last owner' using errcode = 'P0001';
  end if;

  delete from public.company_members where company_id = p_company and user_id = p_user_id;
end;
$$;

-- 関数は、ログインしている人(authenticated)だけが呼べる。
revoke all on function public.company_create(text, text, text, text) from public, anon;
revoke all on function public.company_update(uuid, text, text, text, text) from public, anon;
revoke all on function public.company_member_list(uuid) from public, anon;
revoke all on function public.company_member_add(uuid, text, text) from public, anon;
revoke all on function public.company_member_set_role(uuid, uuid, text) from public, anon;
revoke all on function public.company_member_remove(uuid, uuid) from public, anon;
grant execute on function public.company_create(text, text, text, text) to authenticated;
grant execute on function public.company_update(uuid, text, text, text, text) to authenticated;
grant execute on function public.company_member_list(uuid) to authenticated;
grant execute on function public.company_member_add(uuid, text, text) to authenticated;
grant execute on function public.company_member_set_role(uuid, uuid, text) to authenticated;
grant execute on function public.company_member_remove(uuid, uuid) to authenticated;
