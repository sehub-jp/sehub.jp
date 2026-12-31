-- 運営者の二段階目は、パスキー(WebAuthn)に限る。認証アプリ(TOTP)では通さない。
--
-- JWT の `aal` が aal2 であることに加えて、`amr`(認証の方法)に `mfa/webauthn`(パスキー)が含まれることを求める。
-- amr は Supabase が署名した JWT の中身で、利用者が書き換えられない。
create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select auth.jwt() ->> 'aal'), '') = 'aal2'
     and coalesce((select auth.jwt() -> 'amr'), '[]'::jsonb) @> '[{"method":"mfa/webauthn"}]'::jsonb
     and exists (
       select 1 from public.platform_admins
       where user_id = (select auth.uid())
     );
$$;

revoke all on function public.is_platform_admin() from public, anon;
grant execute on function public.is_platform_admin() to authenticated;
