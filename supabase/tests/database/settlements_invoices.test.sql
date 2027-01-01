-- 精算と請求書(下書き→発行→入金)の計算・権限・整合性を確かめる。実行: `pnpm db:test`
begin;
select plan(48);

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-0000000000a1', 'o@example.test', now()),
  ('00000000-0000-0000-0000-0000000000a2', 'a@example.test', now()),
  ('00000000-0000-0000-0000-0000000000a3', 'm@example.test', now()),
  ('00000000-0000-0000-0000-0000000000a4', 'x@example.test', now());

-- 加減の計算(アプリの試算 apps/admin/src/lib/settlement.test.ts と同じ数字で、同じ結果になること)
select is(public.settlement_adjustment(160, 700000, 140, 180, null, null), 0, '精算幅の中は加減なし');
select is(public.settlement_adjustment(190, 700000, 140, 180, null, null), 38880, '超過: 10 時間 × floor(700000/180)=3888');
select is(public.settlement_adjustment(130, 700000, 140, 180, null, null), -50000, '控除: 10 時間 × 700000/140=5000');
select is(public.settlement_adjustment(185.5, 700000, 140, 180, 4000, 6000), 22000, '超過単価を決めていればそれを使う(小数の時間)');
select is(public.settlement_adjustment(139.5, 700000, 140, 180, 4000, 6000), -3000, '控除単価を決めていればそれを使う');
select is(public.settlement_adjustment(180.1, 700000, 140, 180, null, null), 388, '加減は円未満切り捨て');
select is(public.settlement_adjustment(200, 700000, 140, null, null, null), 0, '上限が無ければ超過なし');

reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select set_config('t.c', public.company_create('c1', 'corporation', '7000012050002', 'T7000012050002')::text, true);
select public.company_member_add(current_setting('t.c')::uuid, 'a@example.test', 'admin');
select public.company_member_add(current_setting('t.c')::uuid, 'm@example.test', 'member');
select set_config('t.cl', public.client_save(current_setting('t.c')::uuid, null, 'A 商事', null, null, '東京都千代田区', null)::text, true);
select set_config('t.e1', public.engineer_save(current_setting('t.c')::uuid, null, '山田', 'employee', null, null, true)::text, true);
select set_config('t.e2', public.engineer_save(current_setting('t.c')::uuid, null, '佐藤', 'employee', null, null, true)::text, true);
select set_config('t.k1', public.contract_save(current_setting('t.c')::uuid, null, current_setting('t.cl')::uuid, current_setting('t.e1')::uuid, 'quasi_mandate', '基幹', '2026-04-01', null, 'undecided', null, 700000, 140, 180, null, null)::text, true);
select set_config('t.k2', public.contract_save(current_setting('t.c')::uuid, null, current_setting('t.cl')::uuid, current_setting('t.e2')::uuid, 'quasi_mandate', '保守', '2026-04-01', null, 'undecided', null, 500000, 140, 180, null, null)::text, true);
select public.timesheet_save(current_setting('t.c')::uuid, current_setting('t.k1')::uuid, '2026-05-01', 190, null);
select public.timesheet_save(current_setting('t.c')::uuid, current_setting('t.k2')::uuid, '2026-05-01', 160, null);

-- 精算
select throws_ok($$select public.settlement_save(current_setting('t.c')::uuid, current_setting('t.k1')::uuid, '2026-06-01', 0, null)$$, 'P0002', null, '稼働が未入力の月は精算できない');
select set_config('t.s1', public.settlement_save(current_setting('t.c')::uuid, current_setting('t.k1')::uuid, '2026-05-20', 0, null)::text, true);
select is((select amount from public.settlements where id = current_setting('t.s1')::uuid), 738880, '精算の金額 = 単価 + 加減(月の途中の日付でも 1 日に揃う)');
select throws_ok($$select public.settlement_save(current_setting('t.c')::uuid, current_setting('t.k1')::uuid, '2026-05-01', -1000, null)$$, '23514', null, '手作業の加減は、理由がないと入れられない');
select lives_ok($$select public.settlement_save(current_setting('t.c')::uuid, current_setting('t.k1')::uuid, '2026-05-01', -1000, '値引き')$$, '理由があれば手作業の加減を入れられる');
select is((select amount from public.settlements where id = current_setting('t.s1')::uuid), 737880, '手作業の加減が金額に入る');
select set_config('t.s2', public.settlement_save(current_setting('t.c')::uuid, current_setting('t.k2')::uuid, '2026-05-01', 0, null)::text, true);
select lives_ok($$select public.settlement_confirm(current_setting('t.c')::uuid, current_setting('t.s1')::uuid)$$, '精算を確定できる');
select throws_ok($$select public.settlement_save(current_setting('t.c')::uuid, current_setting('t.k1')::uuid, '2026-05-01', 0, null)$$, 'P0001', null, '確定した精算は計算し直せない');
select throws_ok($$select public.settlement_delete(current_setting('t.c')::uuid, current_setting('t.s1')::uuid)$$, 'P0002', null, '確定した精算は消せない');
select throws_ok($$select public.invoice_create(current_setting('t.c')::uuid, current_setting('t.cl')::uuid, '2026-04-01')$$, 'P0002', null, '確定した精算が無い月は請求書を作れない');

-- 請求書(確定した精算だけが入る。s2 は下書きのまま)
select set_config('t.i', public.invoice_create(current_setting('t.c')::uuid, current_setting('t.cl')::uuid, '2026-05-01')::text, true);
select is((select subtotal from public.invoices where id = current_setting('t.i')::uuid), 737880, '請求書には確定した精算だけが入る');
select is((select tax from public.invoices where id = current_setting('t.i')::uuid), 73788, '消費税は 10%');
select is((select count(*)::int from public.invoice_lines where invoice_id = current_setting('t.i')::uuid), 1, '明細は 1 行');
select throws_ok($$select public.settlement_unconfirm(current_setting('t.c')::uuid, current_setting('t.s1')::uuid)$$, 'P0001', null, '請求書に入った精算は確定を取り消せない');
select throws_ok($$select public.invoice_create(current_setting('t.c')::uuid, current_setting('t.cl')::uuid, '2026-05-01')$$, 'P0002', null, '請求済みの精算は、もう一度は請求書に入らない');
select throws_ok($$select public.invoice_issue(current_setting('t.c')::uuid, current_setting('t.i')::uuid, '2026-06-01', '2026-06-30')$$, 'P0001', null, '発行元の住所が無いと発行できない');
select public.company_issuer_update(current_setting('t.c')::uuid, '100-0005', '東京都千代田区丸の内 1-1', '03-0000-0000', 'X 銀行 本店 普通 1234567', 'end_of_next_month');
select throws_ok($$select public.invoice_issue(current_setting('t.c')::uuid, current_setting('t.i')::uuid, '2026-06-01', '2026-05-31')$$, '22023', null, '支払期限が発行日より前だと発行できない');
select is(public.invoice_issue(current_setting('t.c')::uuid, current_setting('t.i')::uuid, '2026-06-01', '2026-06-30'), '202606-001', '発行すると番号がつく(YYYYMM-001)');
select is((select issuer_address from public.invoices where id = current_setting('t.i')::uuid), '東京都千代田区丸の内 1-1', '発行元の内容が凍結される');
select lives_ok($$select public.company_issuer_update(current_setting('t.c')::uuid, null, '別の住所', null, null, null)$$, '会社の住所を変えても');
select is((select issuer_address from public.invoices where id = current_setting('t.i')::uuid), '東京都千代田区丸の内 1-1', '発行済みの請求書は変わらない');
select throws_ok($$select public.invoice_delete(current_setting('t.c')::uuid, current_setting('t.i')::uuid)$$, 'P0002', null, '発行済みの請求書は消せない');
select throws_ok($$select public.invoice_issue(current_setting('t.c')::uuid, current_setting('t.i')::uuid, '2026-06-01', '2026-06-30')$$, 'P0002', null, '発行済みをもう一度発行できない');
select throws_ok($$update public.invoices set total = 1$$, '42501', null, '請求書の直接 update はできない');

-- 入金
select lives_ok($$select public.invoice_mark_paid(current_setting('t.c')::uuid, current_setting('t.i')::uuid, '2026-06-25')$$, '入金済みにできる');
select is((select status from public.invoices where id = current_setting('t.i')::uuid), 'paid', '状態は paid');
select lives_ok($$select public.invoice_unmark_paid(current_setting('t.c')::uuid, current_setting('t.i')::uuid)$$, '入金を取り消せる');
select is((select paid_date from public.invoices where id = current_setting('t.i')::uuid), null, '入金日は空に戻る');

-- 2 枚目(s2 を確定して、別の請求書。番号は連番)
select public.settlement_confirm(current_setting('t.c')::uuid, current_setting('t.s2')::uuid);
select set_config('t.i2', public.invoice_create(current_setting('t.c')::uuid, current_setting('t.cl')::uuid, '2026-05-01')::text, true);
select is(public.invoice_issue(current_setting('t.c')::uuid, current_setting('t.i2')::uuid, '2026-06-10', '2026-06-30'), '202606-002', '同じ月に発行した 2 枚目は 002');
-- 外部キーは「トランザクションの終わり」に確かめる設定(会社ごと消すときのため)。テストでは、その場で確かめさせる。
set constraints all immediate;

select throws_ok($$select public.contract_delete(current_setting('t.c')::uuid, current_setting('t.k1')::uuid)$$, '23503', null, '精算のある契約は消せない');


-- 下書きの請求書は消せて、精算は「まだ請求していない」に戻る
select public.timesheet_save(current_setting('t.c')::uuid, current_setting('t.k1')::uuid, '2026-06-01', 170, null);
select set_config('t.s3', public.settlement_save(current_setting('t.c')::uuid, current_setting('t.k1')::uuid, '2026-06-01', 0, null)::text, true);
select public.settlement_confirm(current_setting('t.c')::uuid, current_setting('t.s3')::uuid);
select set_config('t.i3', public.invoice_create(current_setting('t.c')::uuid, current_setting('t.cl')::uuid, '2026-06-01')::text, true);
select lives_ok($$select public.invoice_delete(current_setting('t.c')::uuid, current_setting('t.i3')::uuid)$$, '下書きの請求書は消せる');
select lives_ok($$select public.invoice_create(current_setting('t.c')::uuid, current_setting('t.cl')::uuid, '2026-06-01')$$, '消したあと、同じ精算でもう一度請求書を作れる');

-- admin は使える。member と外部の人は、読めず、書けない。
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}';
select is((select count(*)::int from public.invoices), 3, 'admin は請求書を読める');
select lives_ok($$select public.invoice_mark_paid(current_setting('t.c')::uuid, current_setting('t.i')::uuid, '2026-06-26')$$, 'admin は入金を記録できる');
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a3","role":"authenticated"}';
select is((select count(*)::int from public.settlements), 0, 'member は精算(金額)を読めない');
select is((select count(*)::int from public.invoices), 0, 'member は請求書を読めない');
select is((select count(*)::int from public.invoice_lines), 0, 'member は明細を読めない');
select throws_ok($$select public.settlement_save(current_setting('t.c')::uuid, current_setting('t.k1')::uuid, '2026-06-01', 0, null)$$, '42501', null, 'member は精算できない');
select throws_ok($$select public.invoice_create(current_setting('t.c')::uuid, current_setting('t.cl')::uuid, '2026-06-01')$$, '42501', null, 'member は請求書を作れない');
select throws_ok($$select public.company_issuer_update(current_setting('t.c')::uuid, null, 'x', null, null, null)$$, '42501', null, 'member は発行元の情報を変えられない');
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-0000000000a4","role":"authenticated"}';
select is((select count(*)::int from public.invoices), 0, '他の会社の請求書は見えない');
select throws_ok($$select public.invoice_mark_paid(current_setting('t.c')::uuid, current_setting('t.i')::uuid, '2026-06-26')$$, '42501', null, '他の会社の請求書は入金にできない');

select * from finish();
rollback;
