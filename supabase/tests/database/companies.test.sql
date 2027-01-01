-- 会社と所属の権限を確かめる。実行: `pnpm db:test`
begin;
select plan(47);

-- o=最初の owner / a=admin / m=一般の所属員 / x=どの会社にも属さない / y=追加される人 / u=メール未確認
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000a1', 'o@example.test', now()),
  ('00000000-0000-0000-0000-0000000000a2', 'a@example.test', now()),
  ('00000000-0000-0000-0000-0000000000a3', 'm@example.test', now()),
  ('00000000-0000-0000-0000-0000000000a4', 'x@example.test', now()),
  ('00000000-0000-0000-0000-0000000000a5', 'y@example.test', now()),
  ('00000000-0000-0000-0000-0000000000a6', 'u@example.test', null);

-- ログインしていない
set local role anon;
set local request.jwt.claims to '{}';
select throws_ok('select * from public.companies', '42501', null, 'anon は会社を読めない');
select throws_ok($$select public.company_create('x', 'individual')$$, '42501', null, 'anon は会社を作れない');

-- o が会社を作る
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select set_config('t.c1', public.company_create('テスト株式会社', 'corporation', '1234567890123', 'T1234567890123')::text, true);
select is((select count(*)::int from public.companies), 1, '作った人は会社が見える');
select is(public.company_role(current_setting('t.c1')::uuid), 'owner', '作った人は owner');
select throws_ok($$select public.company_create('a', 'corporation', '1234567890123', 'T9999999999999')$$, '23514', null, '法人の登録番号は T + 法人番号でなければならない');
select throws_ok($$select public.company_create('a', 'individual', '1234567890123')$$, '23514', null, '個人事業主に法人番号は付けられない');
select throws_ok($$select public.company_create('a', 'individual', null, 'T123')$$, '23514', null, '登録番号の形式が違うと作れない');
select throws_ok($$select public.company_create('  ', 'individual')$$, '23514', null, '名前が空だと作れない');
select lives_ok($$select public.company_create('個人の屋号', 'individual', null, 'T1234567890123')$$, '個人事業主は登録番号だけ付けられる');
select lives_ok($$select public.company_member_add(current_setting('t.c1')::uuid, 'A@example.test', 'admin')$$, 'owner は admin を足せる(メールは大文字小文字を問わない)');
select lives_ok($$select public.company_member_add(current_setting('t.c1')::uuid, 'm@example.test')$$, 'owner は member を足せる');
select throws_ok($$select public.company_member_add(current_setting('t.c1')::uuid, 'm@example.test')$$, '23505', null, 'すでに所属している人は足せない');
select throws_ok($$select public.company_member_add(current_setting('t.c1')::uuid, 'u@example.test')$$, 'P0002', null, 'メール未確認の人は足せない');
select throws_ok($$select public.company_member_add(current_setting('t.c1')::uuid, 'nobody@example.test')$$, 'P0002', null, '登録のないメールは足せない');
select throws_ok($$select public.company_member_add(current_setting('t.c1')::uuid, 'y@example.test', 'boss')$$, '22023', null, '知らない role は使えない');
select is((select count(*)::int from public.company_member_list(current_setting('t.c1')::uuid)), 3, 'owner は所属の一覧が見られる');
select throws_ok($$insert into public.companies (name, kind) values ('x', 'individual')$$, '42501', null, '直接 insert はできない');
select throws_ok($$update public.company_members set role = 'owner'$$, '42501', null, '直接 update はできない');
select throws_ok($$delete from public.company_members$$, '42501', null, '直接 delete はできない');

-- a(admin)
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}';
select is(public.company_role(current_setting('t.c1')::uuid), 'admin', 'a は admin');
select throws_ok($$select public.company_member_add(current_setting('t.c1')::uuid, 'y@example.test', 'admin')$$, '42501', null, 'admin は admin を足せない');
select lives_ok($$select public.company_member_add(current_setting('t.c1')::uuid, 'y@example.test')$$, 'admin は member を足せる');
select is((select count(*)::int from public.company_members where company_id = current_setting('t.c1')::uuid), 4, 'admin は会社の全員の所属が見える');
select lives_ok($$select public.company_update(current_setting('t.c1')::uuid, '改名株式会社', 'corporation', '1234567890123', 'T1234567890123')$$, 'admin は会社の情報を変えられる');
select throws_ok($$select public.company_member_set_role(current_setting('t.c1')::uuid, '00000000-0000-0000-0000-0000000000a3', 'admin')$$, '42501', null, 'admin は role を変えられない');
select throws_ok($$select public.company_member_remove(current_setting('t.c1')::uuid, '00000000-0000-0000-0000-0000000000a1')$$, '42501', null, 'admin は owner を外せない');
select lives_ok($$select public.company_member_remove(current_setting('t.c1')::uuid, '00000000-0000-0000-0000-0000000000a5')$$, 'admin は member を外せる');

-- m(一般の所属員)
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}';
select is((select count(*)::int from public.companies), 1, 'member は所属の会社が見える');
select is((select count(*)::int from public.company_members), 1, 'member は自分の所属だけ見える(他の人の所属は見えない)');
select throws_ok($$select * from public.company_member_list(current_setting('t.c1')::uuid)$$, '42501', null, 'member は一覧(メール付き)を見られない');
select throws_ok($$select public.company_member_add(current_setting('t.c1')::uuid, 'y@example.test')$$, '42501', null, 'member は足せない');
select throws_ok($$select public.company_update(current_setting('t.c1')::uuid, 'x', 'individual')$$, '42501', null, 'member は会社の情報を変えられない');
select throws_ok($$select public.company_member_remove(current_setting('t.c1')::uuid, '00000000-0000-0000-0000-0000000000a2')$$, '42501', null, 'member は他の人を外せない');

-- x(どの会社にも属さない)
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a4","role":"authenticated"}';
select is((select count(*)::int from public.companies), 0, '所属のない人には会社が見えない');
select is((select count(*)::int from public.company_members), 0, '所属のない人には所属が見えない');
select throws_ok($$select * from public.company_member_list(current_setting('t.c1')::uuid)$$, '42501', null, '他の会社の一覧は見られない');
select throws_ok($$select public.company_update(current_setting('t.c1')::uuid, 'x', 'individual')$$, '42501', null, '他の会社は変えられない');
select throws_ok($$select public.company_member_add(current_setting('t.c1')::uuid, 'y@example.test')$$, '42501', null, '他の会社には足せない');
select throws_ok($$select public.company_member_remove(current_setting('t.c1')::uuid, '00000000-0000-0000-0000-0000000000a3')$$, '42501', null, '他の会社の所属は外せない');
select set_config('t.c2', public.company_create('x の会社', 'individual')::text, true);

-- o: 別の人の会社は見えない / 最後の owner の扱い
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is((select count(*)::int from public.companies where id = current_setting('t.c2')::uuid), 0, '他の人の会社は見えない');
select throws_ok($$select public.company_member_set_role(current_setting('t.c1')::uuid, '00000000-0000-0000-0000-0000000000a1', 'admin')$$, 'P0001', null, '最後の owner は降りられない');
select throws_ok($$select public.company_member_remove(current_setting('t.c1')::uuid, '00000000-0000-0000-0000-0000000000a1')$$, 'P0001', null, '最後の owner は抜けられない');
select lives_ok($$select public.company_member_set_role(current_setting('t.c1')::uuid, '00000000-0000-0000-0000-0000000000a2', 'owner')$$, 'owner は他の人を owner にできる');
select lives_ok($$select public.company_member_set_role(current_setting('t.c1')::uuid, '00000000-0000-0000-0000-0000000000a1', 'member')$$, 'owner が 2 人いれば 1 人は降りられる');

-- m: 自分から抜ける
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}';
select lives_ok($$select public.company_member_remove(current_setting('t.c1')::uuid, '00000000-0000-0000-0000-0000000000a3')$$, 'member は自分から抜けられる');
select is((select count(*)::int from public.companies), 0, '抜けたら会社は見えなくなる');

-- 作れる会社の数の上限(1 人 10 まで)
reset role;
insert into public.companies (name, kind, created_by)
select 'c' || g, 'individual', '00000000-0000-0000-0000-0000000000a5' from generate_series(1, 10) g;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a5","role":"authenticated"}';
select throws_ok($$select public.company_create('11 個目', 'individual')$$, 'P0001', null, '作れる会社は 1 人 10 まで');

select * from finish();
rollback;
