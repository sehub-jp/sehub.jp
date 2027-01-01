-- 稼働(月の合計時間)の権限と整合性を確かめる。実行: `pnpm db:test`
begin;
select plan(17);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000a1', 'o@example.test', now()),
  ('00000000-0000-0000-0000-0000000000a3', 'm@example.test', now()),
  ('00000000-0000-0000-0000-0000000000a4', 'x@example.test', now());

reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select set_config('t.c1', public.company_create('c1', 'individual')::text, true);
select public.company_member_add(current_setting('t.c1')::uuid, 'm@example.test', 'member');
select set_config('t.cl', public.client_save(current_setting('t.c1')::uuid, null, 'A 商事', null, null, null, null)::text, true);
select set_config('t.e', public.engineer_save(current_setting('t.c1')::uuid, null, '山田', 'employee', null, null, true)::text, true);
-- 2026-04-15 から 2026-06-10 までの契約
select set_config('t.k', public.contract_save(current_setting('t.c1')::uuid, null, current_setting('t.cl')::uuid, current_setting('t.e')::uuid, 'quasi_mandate', '案件', '2026-04-15', '2026-06-10', 'undecided', null, 700000, 140, 180, null, null)::text, true);
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a4","role":"authenticated"}';
select set_config('t.c2', public.company_create('c2', 'individual')::text, true);
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';

select lives_ok($$select public.timesheet_save(current_setting('t.c1')::uuid, current_setting('t.k')::uuid, '2026-05-01', 160.5, '備考')$$, 'owner は稼働を入れられる');
select lives_ok($$select public.timesheet_save(current_setting('t.c1')::uuid, current_setting('t.k')::uuid, '2026-05-20', 170, null)$$, '月の途中の日付でも、その月の 1 日に揃えて上書きされる');
select is((select count(*)::int from public.timesheets), 1, '同じ月は 1 行のまま');
select is((select hours from public.timesheets), 170.0, '上書きされる');
select lives_ok($$select public.timesheet_save(current_setting('t.c1')::uuid, current_setting('t.k')::uuid, '2026-04-01', 100, null)$$, '契約の開始月に入れられる(月の途中からでも)');
select lives_ok($$select public.timesheet_save(current_setting('t.c1')::uuid, current_setting('t.k')::uuid, '2026-06-01', 40, null)$$, '契約の終了月に入れられる');
select throws_ok($$select public.timesheet_save(current_setting('t.c1')::uuid, current_setting('t.k')::uuid, '2026-03-01', 10, null)$$, '22023', null, '契約の開始より前の月には入れられない');
select throws_ok($$select public.timesheet_save(current_setting('t.c1')::uuid, current_setting('t.k')::uuid, '2026-07-01', 10, null)$$, '22023', null, '契約の終了より後の月には入れられない');
select throws_ok($$select public.timesheet_save(current_setting('t.c1')::uuid, current_setting('t.k')::uuid, '2026-05-01', 745, null)$$, '23514', null, '744 時間を超えると入れられない');
select throws_ok($$select public.timesheet_save(current_setting('t.c1')::uuid, current_setting('t.k')::uuid, '2026-05-01', -1, null)$$, '23514', null, 'マイナスは入れられない');
select throws_ok($$select public.timesheet_save(current_setting('t.c2')::uuid, current_setting('t.k')::uuid, '2026-05-01', 1, null)$$, '42501', null, '他の会社の権限では入れられない');
select throws_ok($$insert into public.timesheets (company_id, contract_id, month, hours) values (current_setting('t.c1')::uuid, current_setting('t.k')::uuid, '2026-05-01', 1)$$, '42501', null, '直接 insert はできない');
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}';
select is((select count(*)::int from public.timesheets), 3, 'member は稼働を読める');
select throws_ok($$select public.timesheet_save(current_setting('t.c1')::uuid, current_setting('t.k')::uuid, '2026-05-01', 1, null)$$, '42501', null, 'member は稼働を入れられない');
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a4","role":"authenticated"}';
select is((select count(*)::int from public.timesheets), 0, '他の会社の稼働は見えない');
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select lives_ok($$select public.timesheet_delete(current_setting('t.c1')::uuid, current_setting('t.k')::uuid, '2026-06-01')$$, 'owner は稼働を消せる');
select public.contract_delete(current_setting('t.c1')::uuid, current_setting('t.k')::uuid);
select is((select count(*)::int from public.timesheets), 0, '契約を消すと稼働も消える');

select * from finish();
rollback;
