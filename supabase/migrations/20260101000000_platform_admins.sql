-- 運営者(sysadmin を使える人)と、その操作の監査ログ。
--
-- 方針:
--  - 運営者かどうかは DB で判定する(`is_platform_admin()`)。画面で隠すだけにしない。
--  - 判定には二段階認証を含める。JWT の `aal` が `aal2`(TOTP を通した)のときだけ運営者として扱う。
--  - `user_metadata` は使わない(利用者が自分で書き換えられるため)。
--  - テーブルへの直接の読み書きは閉じ、`security definer` の関数だけを入口にする。
--  - 最初の運営者 1 人だけは、SQL で `platform_admins` に手で入れる(下のコメント参照)。

------------------------------------------------------------------------------
-- platform_admins
------------------------------------------------------------------------------
create table public.platform_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  note text,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null
);

alter table public.platform_admins enable row level security;
-- ポリシーは作らず、権限も与えない。読み書きは下の関数だけ。
revoke all on public.platform_admins from public, anon, authenticated;

------------------------------------------------------------------------------
-- is_platform_admin(): 運営者か(登録されていて、かつ aal2)
------------------------------------------------------------------------------
create function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select auth.jwt() ->> 'aal'), '') = 'aal2'
     and exists (
       select 1 from public.platform_admins
       where user_id = (select auth.uid())
     );
$$;

revoke all on function public.is_platform_admin() from public, anon;
grant execute on function public.is_platform_admin() to authenticated;

------------------------------------------------------------------------------
-- audit_log: 運営者の操作の記録(追記のみ)
------------------------------------------------------------------------------
create table public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor uuid references auth.users (id) on delete set null,
  action text not null check (char_length(action) between 1 and 100),
  target_type text,
  target_id text,
  detail jsonb not null default '{}'::jsonb
);

alter table public.audit_log enable row level security;
revoke all on public.audit_log from public, anon, authenticated;
grant select on public.audit_log to authenticated;

create policy audit_log_select on public.audit_log
  for select to authenticated
  using ((select public.is_platform_admin()));

-- 更新・削除は、service_role や postgres でもできないようにする(消して痕跡を隠せないように)。
create function public.audit_log_immutable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'audit_log is append-only' using errcode = '42501';
end;
$$;

create trigger audit_log_no_update_delete
  before update or delete on public.audit_log
  for each row execute function public.audit_log_immutable();

create trigger audit_log_no_truncate
  before truncate on public.audit_log
  for each statement execute function public.audit_log_immutable();

------------------------------------------------------------------------------
-- platform_audit(): 運営者の操作を 1 件記録する
------------------------------------------------------------------------------
create function public.platform_audit(
  p_action text,
  p_target_type text default null,
  p_target_id text default null,
  p_detail jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select public.is_platform_admin()) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  insert into public.audit_log (actor, action, target_type, target_id, detail)
  values ((select auth.uid()), p_action, p_target_type, p_target_id, coalesce(p_detail, '{}'::jsonb));
end;
$$;

revoke all on function public.platform_audit(text, text, text, jsonb) from public, anon;
grant execute on function public.platform_audit(text, text, text, jsonb) to authenticated;

------------------------------------------------------------------------------
-- 運営者の一覧・追加・削除(運営者だけ)
------------------------------------------------------------------------------
create function public.platform_admin_list()
returns table (user_id uuid, email text, note text, created_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (select public.is_platform_admin()) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
    select a.user_id, u.email::text, a.note, a.created_at
    from public.platform_admins a
    join auth.users u on u.id = a.user_id
    order by a.created_at;
end;
$$;

revoke all on function public.platform_admin_list() from public, anon;
grant execute on function public.platform_admin_list() to authenticated;

-- メールアドレスで追加する。相手は、先に登録してメールを確認済みである必要がある。
create function public.platform_admin_add(p_email text, p_note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
begin
  if not (select public.is_platform_admin()) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select id into v_user
  from auth.users
  where lower(email) = lower(btrim(p_email)) and email_confirmed_at is not null;
  if v_user is null then
    raise exception 'user not found or email not confirmed' using errcode = 'P0002';
  end if;

  insert into public.platform_admins (user_id, note, created_by)
  values (v_user, p_note, (select auth.uid()))
  on conflict (user_id) do nothing;

  perform public.platform_audit('platform_admin.add', 'user', v_user::text, jsonb_build_object('note', p_note));
end;
$$;

revoke all on function public.platform_admin_add(text, text) from public, anon;
grant execute on function public.platform_admin_add(text, text) to authenticated;

-- 最後の 1 人は消せない(誰も sysadmin に入れなくなるため)。
create function public.platform_admin_remove(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select public.is_platform_admin()) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if (select count(*) from public.platform_admins) <= 1 then
    raise exception 'cannot remove the last platform admin' using errcode = 'P0001';
  end if;

  delete from public.platform_admins where user_id = p_user_id;
  if not found then
    raise exception 'not a platform admin' using errcode = 'P0002';
  end if;

  perform public.platform_audit('platform_admin.remove', 'user', p_user_id::text);
end;
$$;

revoke all on function public.platform_admin_remove(uuid) from public, anon;
grant execute on function public.platform_admin_remove(uuid) to authenticated;

------------------------------------------------------------------------------
-- 最初の運営者を入れる手順(手で行う。このファイルには含めない)
--
--  1. sysadmin のログイン画面から、自分のアカウントを作ってメールを確認する。
--  2. Supabase の SQL エディタ(ローカルなら Studio)で次を流す:
--       insert into public.platform_admins (user_id, note)
--       select id, 'owner' from auth.users where email = 'あなたのメールアドレス';
--  3. sysadmin で TOTP を登録して(2 台に)、aal2 でログインし直す。
--
-- TOTP の端末をなくしたとき(運営者が自分で行う):
--       delete from auth.mfa_factors where user_id = (select id from auth.users where email = '…');
--     そのあとログインし直して、TOTP を登録し直す。
------------------------------------------------------------------------------
