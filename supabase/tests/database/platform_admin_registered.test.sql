-- platform_admin_registered(): 運営者として登録されているか(aal を問わない)。
begin;
-- ローカルに本物の運営者がいても結果が変わらないよう、このトランザクションの中だけ空にする(最後に rollback される)。
delete from public.platform_admins;
select plan(6);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000a1', 'owner@example.test', now()),
  ('00000000-0000-0000-0000-0000000000b1', 'member@example.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-0000000000a1');

set local role anon;
set local request.jwt.claims to '{}';
select throws_ok('select public.platform_admin_registered()', '42501', null, 'anon は呼べない');

reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated","aal":"aal1"}';
select is(public.platform_admin_registered(), false, '登録されていないユーザーは false');

reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated","aal":"aal1"}';
select is(public.platform_admin_registered(), true, '登録済みなら aal1 でも true');
select is(public.is_platform_admin(), false, 'ただし is_platform_admin() は aal1 では false のまま');

reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated","aal":"aal2","amr":[{"method":"password"},{"method":"mfa/webauthn"}]}';
select is(public.platform_admin_registered(), true, 'aal2 でも true');
select is(public.is_platform_admin(), true, 'aal2 なら is_platform_admin() も true');

select * from finish();
rollback;
