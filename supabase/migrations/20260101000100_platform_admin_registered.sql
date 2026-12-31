-- 運営者として登録されているか(パスキーでの確認の状態は問わない)。
--
-- sysadmin のログインで使う。パスワードの次に「運営者か」を確かめ、運営者でなければその場でログアウトさせる。
-- また、TOTP の登録画面は運営者だけに見せる。`is_platform_admin()` は aal2 でないと true にならないので、
-- aal1(パスワードだけ)の段階では判定に使えない。
-- 返すのは呼び出した本人の分だけ。他人が運営者かどうかは分からない。
create function public.platform_admin_registered()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.platform_admins
    where user_id = (select auth.uid())
  );
$$;

revoke all on function public.platform_admin_registered() from public, anon;
grant execute on function public.platform_admin_registered() to authenticated;
