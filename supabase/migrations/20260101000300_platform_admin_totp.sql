-- 運営者の二段階目を、認証アプリ(TOTP)に戻す。
--
-- 20260101000200 で `amr` に `mfa/webauthn` を求めたが、Supabase の本番(ホスト版)は MFA の WebAuthn に
-- まだ対応していない(管理 API が "Enabling of MFA with WebAuthn not currently supported" を返す)。
-- そのため、判定を「登録されていて、JWT の aal が aal2」に戻す。aal2 になれるのは MFA を通したときだけで、
-- JWT は Supabase が署名しているため、利用者が書き換えられない。
create or replace function public.is_platform_admin()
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
