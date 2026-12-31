-- 運営者の判定と、運営者の追加・削除、監査ログの権限を確かめる。実行: `pnpm db:test`
begin;
-- ローカルに本物の運営者がいても結果が変わらないよう、このトランザクションの中だけ空にする(最後に rollback される)。
delete from public.platform_admins;
select plan(29);

-- 登録済みのユーザー(owner=最初の運営者 / second=あとから追加される人 / member=一般 / unconfirmed=メール未確認)
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000a1', 'owner@example.test', now()),
  ('00000000-0000-0000-0000-0000000000a2', 'second@example.test', now()),
  ('00000000-0000-0000-0000-0000000000b1', 'member@example.test', now()),
  ('00000000-0000-0000-0000-0000000000c1', 'unconfirmed@example.test', null);
insert into public.platform_admins (user_id, note)
values ('00000000-0000-0000-0000-0000000000a1', 'owner');

-- ログインしていない(anon)
set local role anon;
set local request.jwt.claims to '{}';
select throws_ok('select * from public.platform_admins', '42501', null, 'anon は platform_admins を読めない');
select throws_ok('select public.is_platform_admin()', '42501', null, 'anon は is_platform_admin() を呼べない');

-- 一般のユーザー(aal2 でも運営者ではない)
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated","aal":"aal2","amr":[{"method":"password"},{"method":"mfa/webauthn"}]}';
select is(public.is_platform_admin(), false, '登録されていなければ aal2 でも運営者ではない');
select throws_ok($$select public.platform_admin_add('member@example.test')$$, '42501', null, '一般のユーザーは運営者を追加できない');
select throws_ok($$insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-0000000000b1')$$, '42501', null, '直接 insert で運営者になれない');
select throws_ok('select * from public.platform_admins', '42501', null, 'authenticated も platform_admins を直接読めない');
select throws_ok($$select public.platform_audit('x')$$, '42501', null, '一般のユーザーは監査ログを書けない');

-- 運営者だが、TOTP を通していない(aal1)
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated","aal":"aal1"}';
select is(public.is_platform_admin(), false, '登録済みでも aal1 では運営者として扱わない');
select throws_ok($$select public.platform_admin_add('second@example.test')$$, '42501', null, 'aal1 では運営者を追加できない');
select throws_ok('select * from public.platform_admin_list()', '42501', null, 'aal1 では一覧も見られない');

-- 運営者だが、aal2 の方法が TOTP(パスキーではない)
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated","aal":"aal2","amr":[{"method":"password"},{"method":"totp"}]}';
select is(public.is_platform_admin(), false, 'TOTP で aal2 になっても運営者として扱わない(パスキーが必要)');
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated","aal":"aal2"}';
select is(public.is_platform_admin(), false, 'amr が無ければ運営者として扱わない');

-- 運営者(aal2 + パスキー)
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated","aal":"aal2","amr":[{"method":"password"},{"method":"mfa/webauthn"}]}';
select is(public.is_platform_admin(), true, '登録済みで aal2(パスキー)なら運営者');
select throws_ok($$select public.platform_admin_add('unconfirmed@example.test')$$, 'P0002', null, 'メール未確認のユーザーは追加できない');
select throws_ok($$select public.platform_admin_add('nobody@example.test')$$, 'P0002', null, '存在しないメールは追加できない');
select lives_ok($$select public.platform_admin_add('SECOND@example.test', 'second')$$, '運営者は(大文字小文字を問わず)メールで追加できる');
select is((select count(*) from public.platform_admin_list()), 2::bigint, '一覧に 2 人');

-- 追加された人も、aal2 なら運営者
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated","aal":"aal2","amr":[{"method":"password"},{"method":"mfa/webauthn"}]}';
select is(public.is_platform_admin(), true, '追加された人も aal2 なら運営者');

-- 削除。最後の 1 人は消せない
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated","aal":"aal2","amr":[{"method":"password"},{"method":"mfa/webauthn"}]}';
select lives_ok($$select public.platform_admin_remove('00000000-0000-0000-0000-0000000000a2')$$, '2 人いれば 1 人削除できる');
select throws_ok($$select public.platform_admin_remove('00000000-0000-0000-0000-0000000000a1')$$, 'P0001', 'cannot remove the last platform admin', '最後の 1 人は削除できない');

-- 監査ログ
select lives_ok($$select public.platform_audit('test.action', 'company', 'x', '{"k":1}')$$, '運営者は監査ログを書ける');
select is((select actor from public.audit_log where action = 'test.action'), '00000000-0000-0000-0000-0000000000a1'::uuid, '記録の actor は呼び出した本人');
select is((select count(*) from public.audit_log where action in ('platform_admin.add', 'platform_admin.remove')), 2::bigint, '運営者の追加・削除も記録される');
select throws_ok($$update public.audit_log set action = 'x'$$, '42501', null, '運営者でも監査ログを更新できない');
select throws_ok($$delete from public.audit_log$$, '42501', null, '運営者でも監査ログを削除できない');

-- 一般のユーザーには監査ログの行が見えない
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000b1","role":"authenticated","aal":"aal2","amr":[{"method":"password"},{"method":"mfa/webauthn"}]}';
select is((select count(*) from public.audit_log), 0::bigint, '一般のユーザーには監査ログが見えない');

-- 管理者権限(postgres)でも、更新・削除・全削除はできない
reset role;
select throws_ok($$update public.audit_log set action = 'x'$$, '42501', 'audit_log is append-only', 'postgres でも更新できない');
select throws_ok($$delete from public.audit_log$$, '42501', 'audit_log is append-only', 'postgres でも削除できない');
select throws_ok($$truncate public.audit_log$$, '42501', 'audit_log is append-only', 'postgres でも全削除できない');

select * from finish();
rollback;
