-- 取引先・技術者・契約の権限と整合性を確かめる。金額は owner / admin だけが読める。実行: `pnpm db:test`
begin;
select plan(39);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000a1', 'o@example.test', now()),
  ('00000000-0000-0000-0000-0000000000a2', 'a@example.test', now()),
  ('00000000-0000-0000-0000-0000000000a3', 'm@example.test', now()),
  ('00000000-0000-0000-0000-0000000000a4', 'x@example.test', now());

-- o が会社 c1 を作り、a を admin、m を member にする。x は別の会社 c2 を作る。
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select set_config('t.c1', public.company_create('c1', 'individual')::text, true);
select public.company_member_add(current_setting('t.c1')::uuid, 'a@example.test', 'admin');
select public.company_member_add(current_setting('t.c1')::uuid, 'm@example.test', 'member');
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a4","role":"authenticated"}';
select set_config('t.c2', public.company_create('c2', 'individual')::text, true);
select set_config('t.cl2', public.client_save(current_setting('t.c2')::uuid, null, '他社の取引先', null, null, null, null)::text, true);
select set_config('t.e2', public.engineer_save(current_setting('t.c2')::uuid, null, '他社の技術者', 'employee', null, null, true)::text, true);

-- 匿名
reset role;
set local role anon;
set local request.jwt.claims to '{}';
select throws_ok('select * from public.contracts', '42501', null, 'anon は契約を読めない');
select throws_ok('select * from public.contract_terms', '42501', null, 'anon は金額を読めない');

reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select set_config('t.cl1', public.client_save(current_setting('t.c1')::uuid, null, 'A 商事', '7000012050002', 'T7000012050002', '東京都', null)::text, true);
select set_config('t.e1', public.engineer_save(current_setting('t.c1')::uuid, null, '山田 太郎', 'employee', null, null, true)::text, true);
select ok(current_setting('t.cl1') <> '' and current_setting('t.e1') <> '', 'owner は取引先と技術者を作れる');
select throws_ok($$select public.client_save(current_setting('t.c1')::uuid, null, '重複', '7000012050002', null, null, null)$$, '23505', null, '同じ会社で同じ法人番号の取引先は作れない');
select throws_ok($$select public.client_save(current_setting('t.c1')::uuid, null, 'x', '7000012050002', 'T9999999999999', null, null)$$, '23514', null, '取引先の登録番号は T + 法人番号でなければならない');
select throws_ok($$select public.engineer_save(current_setting('t.c1')::uuid, null, 'x', 'employee', '協力会社', null, true)$$, '23514', null, '協力会社名は協力会社の人だけ');
select lives_ok($$select public.engineer_save(current_setting('t.c1')::uuid, null, '佐藤', 'partner', 'B 社', null, true)$$, '協力会社の人は協力会社名を付けられる');
select lives_ok($$select public.client_save(current_setting('t.c1')::uuid, current_setting('t.cl1')::uuid, 'A 商事(株)', '7000012050002', null, null, 'メモ')$$, '取引先を更新できる');
select throws_ok($$select public.client_save(current_setting('t.c1')::uuid, current_setting('t.cl2')::uuid, 'x', null, null, null, null)$$, 'P0002', null, '他の会社の取引先は更新できない');
select set_config('t.k1', public.contract_save(current_setting('t.c1')::uuid, null, current_setting('t.cl1')::uuid, current_setting('t.e1')::uuid, 'quasi_mandate', '基幹システム開発', '2026-04-01', '2026-09-30', 'undecided', null, 700000, 140, 180, null, null)::text, true);
select is((select unit_price from public.contract_terms where contract_id = current_setting('t.k1')::uuid), 700000, 'owner は契約と金額を作れ、金額を読める');
select throws_ok($$select public.contract_save(current_setting('t.c1')::uuid, null, current_setting('t.cl2')::uuid, current_setting('t.e1')::uuid, 'dispatch', 'x', '2026-04-01', null, 'undecided', null, 1, null, null, null, null)$$, '23503', null, '他の会社の取引先は契約に結べない');
select throws_ok($$select public.contract_save(current_setting('t.c1')::uuid, null, current_setting('t.cl1')::uuid, current_setting('t.e2')::uuid, 'dispatch', 'x', '2026-04-01', null, 'undecided', null, 1, null, null, null, null)$$, '23503', null, '他の会社の技術者は契約に結べない');
select throws_ok($$select public.contract_save(current_setting('t.c1')::uuid, null, current_setting('t.cl1')::uuid, current_setting('t.e1')::uuid, 'dispatch', 'x', '2026-04-01', '2026-03-31', 'undecided', null, 1, null, null, null, null)$$, '23514', null, '終了日が開始日より前だと作れない');
select throws_ok($$select public.contract_save(current_setting('t.c1')::uuid, null, current_setting('t.cl1')::uuid, current_setting('t.e1')::uuid, 'dispatch', 'x', '2026-04-01', null, 'undecided', null, 1, 180, 140, null, null)$$, '23514', null, '精算幅の下限が上限より大きいと作れない');
select throws_ok($$select public.contract_save(current_setting('t.c1')::uuid, null, current_setting('t.cl1')::uuid, current_setting('t.e1')::uuid, 'other', 'x', '2026-04-01', null, 'undecided', null, 1, null, null, null, null)$$, '23514', null, '知らない契約の種類は使えない');
select lives_ok($$select public.contract_save(current_setting('t.c1')::uuid, current_setting('t.k1')::uuid, current_setting('t.cl1')::uuid, current_setting('t.e1')::uuid, 'quasi_mandate', '基幹システム開発', '2026-04-01', '2026-09-30', 'renew', null, 750000, 140, 180, 4000, 5000)$$, '契約を更新できる');
select is((select unit_price from public.contract_terms where contract_id = current_setting('t.k1')::uuid), 750000, '金額も更新される');
select is((select count(*)::int from public.contract_terms where contract_id = current_setting('t.k1')::uuid), 1, '金額の行は 1 つのまま');
select throws_ok($$select public.client_delete(current_setting('t.c1')::uuid, current_setting('t.cl1')::uuid)$$, '23503', null, '契約のある取引先は消せない');
select throws_ok($$select public.engineer_delete(current_setting('t.c1')::uuid, current_setting('t.e1')::uuid)$$, '23503', null, '契約のある技術者は消せない');
select throws_ok($$insert into public.contracts (company_id, client_id, engineer_id, kind, title, start_date) values (current_setting('t.c1')::uuid, current_setting('t.cl1')::uuid, current_setting('t.e1')::uuid, 'dispatch', 'x', '2026-01-01')$$, '42501', null, '直接 insert はできない');
select throws_ok($$update public.contract_terms set unit_price = 1$$, '42501', null, '金額の直接 update はできない');
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}';
select is((select count(*)::int from public.contract_terms), 1, 'admin は金額を読める');
select lives_ok($$select public.engineer_save(current_setting('t.c1')::uuid, null, '鈴木', 'freelancer', null, null, true)$$, 'admin は技術者を作れる');
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}';
select is((select count(*)::int from public.contracts), 1, 'member は契約(金額以外)を読める');
select is((select count(*)::int from public.clients), 1, 'member は取引先を読める');
select is((select count(*)::int from public.engineers), 3, 'member は技術者を読める');
select is((select count(*)::int from public.contract_terms), 0, 'member は金額を読めない');
select throws_ok($$select public.contract_save(current_setting('t.c1')::uuid, null, current_setting('t.cl1')::uuid, current_setting('t.e1')::uuid, 'dispatch', 'x', '2026-04-01', null, 'undecided', null, 1, null, null, null, null)$$, '42501', null, 'member は契約を作れない');
select throws_ok($$select public.client_save(current_setting('t.c1')::uuid, null, 'x', null, null, null, null)$$, '42501', null, 'member は取引先を作れない');
select throws_ok($$select public.engineer_save(current_setting('t.c1')::uuid, null, 'x', 'employee', null, null, true)$$, '42501', null, 'member は技術者を作れない');
select throws_ok($$select public.contract_delete(current_setting('t.c1')::uuid, current_setting('t.k1')::uuid)$$, '42501', null, 'member は契約を消せない');
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a4","role":"authenticated"}';
select is((select count(*)::int from public.contracts where company_id = current_setting('t.c1')::uuid), 0, '他の会社の契約は見えない');
select is((select count(*)::int from public.contract_terms where company_id = current_setting('t.c1')::uuid), 0, '他の会社の金額は見えない');
select throws_ok($$select public.contract_delete(current_setting('t.c1')::uuid, current_setting('t.k1')::uuid)$$, '42501', null, '他の会社の契約は消せない');
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select lives_ok($$select public.contract_delete(current_setting('t.c1')::uuid, current_setting('t.k1')::uuid)$$, 'owner は契約を消せる');
select is((select count(*)::int from public.contract_terms where company_id = current_setting('t.c1')::uuid), 0, '契約を消すと金額も消える');
select lives_ok($$select public.client_delete(current_setting('t.c1')::uuid, current_setting('t.cl1')::uuid)$$, '契約のなくなった取引先は消せる');
select lives_ok($$select public.engineer_delete(current_setting('t.c1')::uuid, current_setting('t.e1')::uuid)$$, '契約のなくなった技術者は消せる');

select * from finish();
rollback;
