// Digital Recharge — tests
// Pure-logic tests always run. Integration tests run only when
// DATABASE_URL is set (they use a dedicated test database and a
// TEST admin PIN from the environment — never the real admin PIN).
// Usage:  DATABASE_URL=postgresql://.../dk_top_service_test ADMIN_PIN=1234 node test.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { calcCommission, calcCommissionBase, calcWithdraw, calcInstantBonus, calcResellerCommission, canCreateDownline, canTransfer, makeReferralCode, dhakaDate, OPERATORS, OFFER_TYPES, SIGNUP_FEE, REFERRAL_BONUS, RESELLER_LEVELS, LEVEL_RANK, DEFAULT_COMMISSION_RATES } = require('./server');

let passed = 0, failed = 0;
function check(name, fn) {
  try { fn(); passed++; console.log('  PASS', name); }
  catch (e) { failed++; console.log('  FAIL', name, '—', e.message); }
}

console.log('Pure-logic tests:');
check('commission: 1% of 1000 = 10', () => assert.strictEqual(calcCommission(1000), 10));
check('commission: 1% of 500 = 5', () => assert.strictEqual(calcCommission(500), 5));
check('commission: 1% of 1500 = 15', () => assert.strictEqual(calcCommission(1500), 15));
check('commission: zero balance = 0', () => assert.strictEqual(calcCommission(0), 0));
check('commission: negative balance = 0', () => assert.strictEqual(calcCommission(-100), 0));
check('commission: 1% of 49 = 0.49 (rounded)', () => assert.strictEqual(calcCommission(49), 0.49));
check('commission base: referral bonus is exempt (1000 total, 20 bonus -> base 980)', () => assert.strictEqual(calcCommissionBase(1000, 20), 980));
check('commission base: all-bonus balance -> base 0', () => assert.strictEqual(calcCommissionBase(20, 20), 0));
check('commission base: no bonus -> base = balance', () => assert.strictEqual(calcCommissionBase(1000, 0), 1000));
check('commission on exempt base: 1% of 980 = 9.8', () => assert.strictEqual(calcCommission(calcCommissionBase(1000, 20)), 9.8));
check('withdraw: 1000 -> charge 50, net 950', () => assert.deepStrictEqual(calcWithdraw(1000), { charge: 50, net: 950 }));
check('withdraw: 500 -> charge 25, net 475', () => assert.deepStrictEqual(calcWithdraw(500), { charge: 25, net: 475 }));
check('withdraw: 999 -> charge 49.95, net 949.05', () => assert.deepStrictEqual(calcWithdraw(999), { charge: 49.95, net: 949.05 }));
check('instant bonus: 1% of 1000 = 10', () => assert.strictEqual(calcInstantBonus(1000), 10));
check('instant bonus: 1% of 5000 = 50', () => assert.strictEqual(calcInstantBonus(5000), 50));
check('instant bonus: 1% of 99 = 0.99', () => assert.strictEqual(calcInstantBonus(99), 0.99));
check('instant bonus: 0 -> 0', () => assert.strictEqual(calcInstantBonus(0), 0));
check('signup fee is Tk299', () => assert.strictEqual(SIGNUP_FEE, 299));
check('referral bonus is Tk20 (to the referrer)', () => assert.strictEqual(REFERRAL_BONUS, 20));
check('referral code: 6 chars, unique-ish', () => {
  const a = makeReferralCode(), b = makeReferralCode();
  assert.strictEqual(a.length, 6); assert.notStrictEqual(a, b);
  assert.ok(/^[A-Z2-9]{6}$/.test(a));
});
check('dhaka date format YYYY-MM-DD', () => assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(dhakaDate())));
check('operators list has 9 operators incl. GP/Robi/Teletalk', () => {
  assert.strictEqual(OPERATORS.length, 9);
  for (const o of ['Grameenphone', 'Robi', 'Teletalk', 'Skitto', 'Ryze']) assert.ok(OPERATORS.includes(o));
});
check('offer types cover recharge/internet/sms/minute/drive/combo', () => {
  for (const o of ['recharge', 'internet', 'sms', 'minute', 'drive', 'combo']) assert.ok(OFFER_TYPES.includes(o));
});
check('reseller commission: 1000 at 28/1000 = 28', () => assert.strictEqual(calcResellerCommission(1000, 28), 28));
check('reseller commission: 199 at 30/1000 = 5.97', () => assert.strictEqual(calcResellerCommission(199, 30), 5.97));
check('reseller commission: 49 at 30/1000 = 1.47', () => assert.strictEqual(calcResellerCommission(49, 30), 1.47));
check('reseller commission: 0 price or 0 rate = 0', () => {
  assert.strictEqual(calcResellerCommission(0, 28), 0);
  assert.strictEqual(calcResellerCommission(1000, 0), 0);
});
check('commission rates default 28/30/33/36', () => assert.deepStrictEqual(DEFAULT_COMMISSION_RATES, { retailer: 28, dealer: 30, dgm: 33, house: 36 }));
check('reseller levels are retailer/dealer/dgm/house', () => assert.deepStrictEqual(RESELLER_LEVELS, ['retailer', 'dealer', 'dgm', 'house']));
check('level ranks: admin > house > dgm > dealer > retailer > customer', () => {
  assert.ok(LEVEL_RANK.admin > LEVEL_RANK.house && LEVEL_RANK.house > LEVEL_RANK.dgm && LEVEL_RANK.dgm > LEVEL_RANK.dealer && LEVEL_RANK.dealer > LEVEL_RANK.retailer && LEVEL_RANK.retailer > LEVEL_RANK.customer);
});
check('canCreateDownline: house->dgm/dealer/retailer yes, house->house/admin/customer no', () => {
  assert.strictEqual(canCreateDownline('house', 'dgm'), true);
  assert.strictEqual(canCreateDownline('house', 'dealer'), true);
  assert.strictEqual(canCreateDownline('house', 'retailer'), true);
  assert.strictEqual(canCreateDownline('house', 'house'), false);
  assert.strictEqual(canCreateDownline('house', 'admin'), false);
  assert.strictEqual(canCreateDownline('house', 'customer'), false);
});
check('canCreateDownline: dgm->dealer/retailer yes, dealer->retailer yes, retailer/customer/moderator create none', () => {
  assert.strictEqual(canCreateDownline('dgm', 'dealer'), true);
  assert.strictEqual(canCreateDownline('dgm', 'retailer'), true);
  assert.strictEqual(canCreateDownline('dgm', 'dgm'), false);
  assert.strictEqual(canCreateDownline('dealer', 'retailer'), true);
  assert.strictEqual(canCreateDownline('dealer', 'dealer'), false);
  assert.strictEqual(canCreateDownline('retailer', 'retailer'), false);
  assert.strictEqual(canCreateDownline('customer', 'retailer'), false);
  assert.strictEqual(canCreateDownline('moderator', 'retailer'), false);
  assert.strictEqual(canCreateDownline('admin', 'house'), true);
});
check('canTransfer: upper -> lower yes, same/lower -> no, moderator never', () => {
  assert.strictEqual(canTransfer('house', 'dgm'), true);
  assert.strictEqual(canTransfer('retailer', 'customer'), true);
  assert.strictEqual(canTransfer('admin', 'house'), true);
  assert.strictEqual(canTransfer('dealer', 'retailer'), true);
  assert.strictEqual(canTransfer('retailer', 'retailer'), false);
  assert.strictEqual(canTransfer('dealer', 'house'), false);
  assert.strictEqual(canTransfer('customer', 'customer'), false);
  assert.strictEqual(canTransfer('moderator', 'customer'), false);
  assert.strictEqual(canTransfer('house', 'moderator'), false);
});

async function integration() {
  if (!process.env.DATABASE_URL) {
    console.log('\nIntegration tests skipped: DATABASE_URL not set.');
    return;
  }
  console.log('\nIntegration tests (live DB):');
  const { app, pool, initDb } = require('./server');
  // Clean slate for the TEST database only.
  await pool.query('DROP TABLE IF EXISTS commission_log, transactions, withdrawals, orders, deposits, offers, sessions, settings, users, signup_payments, fund_entries, payout_entries, services, reseller_commissions CASCADE');
  await initDb();
  const server = await new Promise((res) => { const s = app.listen(0, () => res(s)); });
  const base = 'http://127.0.0.1:' + server.address().port;
  const jars = {};
  async function call(user, path, opts) {
    const r = await fetch(base + path, {
      ...opts,
      headers: { 'Content-Type': 'application/json', ...(user && jars[user] ? { Cookie: jars[user] } : {}) },
    });
    const setCookie = r.headers.get('set-cookie');
    if (setCookie && user) jars[user] = setCookie.split(';')[0];
    const j = await r.json().catch(() => ({}));
    return { status: r.status, body: j };
  }
  async function callRaw(user, path, opts) {
    const r = await fetch(base + path, {
      ...opts,
      headers: { ...(user && jars[user] ? { Cookie: jars[user] } : {}) },
    });
    const buf = Buffer.from(await r.arrayBuffer());
    return { status: r.status, contentType: r.headers.get('content-type') || '', buf };
  }
  async function icheck(name, fn) {
    try { await fn(); passed++; console.log('  PASS', name); }
    catch (e) { failed++; console.log('  FAIL', name, '—', e.message); }
  }

  await icheck('health endpoint', async () => {
    const r = await call(null, '/api/health');
    assert.strictEqual(r.status, 200); assert.strictEqual(r.body.ok, true);
  });
  await icheck('public offers seeded (16, incl. 3 drive/combo) + v1.1 rules + v1.2 services/notice', async () => {
    const r = await call(null, '/api/public');
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.body.offers.length, 16);
    const drive = r.body.offers.filter((o) => o.type === 'drive' || o.type === 'combo');
    assert.strictEqual(drive.length, 3);
    assert.ok(drive.some((o) => o.title === 'Drive Pack 5GB'));
    assert.ok(drive.some((o) => o.title === 'Drive Combo 10GB + 200 Min'));
    assert.ok(drive.some((o) => o.title === 'Drive Special 20GB'));
    assert.strictEqual(r.body.rules.daily_commission, '1%');
    assert.strictEqual(r.body.rules.signup_fee, 299);
    assert.strictEqual(r.body.rules.instant_bonus, '1% on every approved deposit');
    assert.strictEqual(r.body.rules.referral_bonus_to, 'referrer');
    assert.strictEqual(r.body.contact_phone, '01833990407');
    assert.strictEqual(r.body.services.length, 6);
    assert.ok(r.body.services.some((s) => s.key === 'recharge'));
    assert.ok(r.body.services.some((s) => s.key === 'bill'));
    assert.ok(r.body.notice && r.body.notice.en.includes('Tk299'));
    assert.ok(r.body.notice && r.body.notice.bn.includes('২৯৯'));
    assert.strictEqual(r.body.heroNote, undefined);
  });
  await icheck('admin seeded from ADMIN_PIN env (login works)', async () => {
    const r = await call('admin', '/api/login', { method: 'POST', body: JSON.stringify({ identifier: 'amilih933@gmail.com', pin: process.env.ADMIN_PIN || '1234' }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.strictEqual(r.body.user.role, 'admin');
  });
  await icheck('admin login rejects wrong PIN', async () => {
    const r = await call(null, '/api/login', { method: 'POST', body: JSON.stringify({ identifier: 'amilih933@gmail.com', pin: '0000' }) });
    assert.strictEqual(r.status, 401);
  });
  let refCode, aliceId, bobId;
  await icheck('register without Tk299 fee TrxID rejected (400)', async () => {
    const r = await call(null, '/api/register', { method: 'POST', body: JSON.stringify({ name: 'Alice Test', phone: '01811111111', pin: '1111' }) });
    assert.strictEqual(r.status, 400);
  });
  await icheck('customer registers with Tk299 fee -> pending, no login yet', async () => {
    const r = await call(null, '/api/register', { method: 'POST', body: JSON.stringify({ name: 'Alice Test', phone: '01811111111', pin: '1111', signup_method: 'bKash', signup_trxid: 'FEEALICE1' }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.strictEqual(r.body.pending, true);
    assert.strictEqual(r.body.user, undefined);
  });
  await icheck('pending account cannot log in (403)', async () => {
    const r = await call(null, '/api/login', { method: 'POST', body: JSON.stringify({ identifier: '01811111111', pin: '1111' }) });
    assert.strictEqual(r.status, 403);
  });
  await icheck('admin sees pending account with Tk299 fee TrxID', async () => {
    const list = await call('admin', '/api/admin/accounts?status=pending');
    assert.strictEqual(list.status, 200);
    assert.strictEqual(list.body.length, 1);
    assert.strictEqual(list.body[0].signup_trxid, 'FEEALICE1');
    assert.strictEqual(Number(list.body[0].fee_amount), 299);
    aliceId = list.body[0].id;
  });
  await icheck('admin approves Alice; no referrer so no referral paid', async () => {
    const r = await call('admin', '/api/admin/accounts/' + aliceId + '/approve', { method: 'POST' });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.strictEqual(r.body.referral_paid, 0);
  });
  await icheck('approved Alice can log in; her referral code is on her profile', async () => {
    const r = await call('alice', '/api/login', { method: 'POST', body: JSON.stringify({ identifier: '01811111111', pin: '1111' }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.strictEqual(r.body.user.role, 'customer');
    assert.strictEqual(r.body.user.status, 'approved');
    refCode = r.body.user.referral_code;
    assert.ok(refCode && refCode.length === 6);
  });
  await icheck('Bob registers via Alice link -> pending; new user gets NOTHING', async () => {
    const r = await call(null, '/api/register', { method: 'POST', body: JSON.stringify({ name: 'Bob Test', phone: '01822222222', pin: '2222', ref: refCode, signup_method: 'Nagad', signup_trxid: 'FEEBOB123' }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.strictEqual(r.body.pending, true);
    const list = await call('admin', '/api/admin/accounts?status=pending');
    bobId = list.body.find((a) => a.phone === '01822222222').id;
    assert.ok(bobId);
  });
  await icheck('admin approves Bob -> REFERRER Alice gets Tk20 (Bob gets 0)', async () => {
    const r = await call('admin', '/api/admin/accounts/' + bobId + '/approve', { method: 'POST' });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.strictEqual(r.body.referral_paid, 20);
    const w = await call('alice', '/api/wallet');
    assert.strictEqual(Number(w.body.balance), 20);
    const me = await call('alice', '/api/me');
    assert.strictEqual(Number(me.body.user.bonus_balance), 20);
    const bob = await call('bob', '/api/login', { method: 'POST', body: JSON.stringify({ identifier: '01822222222', pin: '2222' }) });
    assert.strictEqual(bob.status, 200);
    assert.strictEqual(Number(bob.body.user.balance), 0);
  });
  await icheck('referral bonus earns NO daily commission (base 0 -> balance stays 20)', async () => {
    const w = await call('alice', '/api/wallet');
    assert.strictEqual(Number(w.body.balance), 20);
  });
  await icheck('duplicate signup TrxID rejected (409)', async () => {
    const r = await call(null, '/api/register', { method: 'POST', body: JSON.stringify({ name: 'Carol Test', phone: '01833333333', pin: '3333', signup_method: 'bKash', signup_trxid: 'FEEALICE1' }) });
    assert.strictEqual(r.status, 409);
  });
  await icheck('duplicate phone rejected (409)', async () => {
    const r = await call(null, '/api/register', { method: 'POST', body: JSON.stringify({ name: 'Alice 2', phone: '01811111111', pin: '1111', signup_method: 'bKash', signup_trxid: 'FEEDUP1234' }) });
    assert.strictEqual(r.status, 409);
  });
  await icheck('deposit requires valid TrxID', async () => {
    const r = await call('alice', '/api/deposits', { method: 'POST', body: JSON.stringify({ method: 'bKash', amount: 1000, trxid: 'x' }) });
    assert.strictEqual(r.status, 400);
  });
  let depId;
  await icheck('customer submits Tk1000 deposit with TrxID', async () => {
    const r = await call('alice', '/api/deposits', { method: 'POST', body: JSON.stringify({ method: 'bKash', amount: 1000, trxid: 'TESTTX1000' }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    depId = r.body.id;
  });
  await icheck('duplicate TrxID rejected (409)', async () => {
    const r = await call('bob', '/api/deposits', { method: 'POST', body: JSON.stringify({ method: 'bKash', amount: 500, trxid: 'TESTTX1000' }) });
    assert.strictEqual(r.status, 409);
  });
  await icheck('admin approves deposit: Tk1000 + instant 1% bonus Tk10 + Tk10.10 first-day commission', async () => {
    const r = await call('admin', '/api/admin/deposits/' + depId + '/approve', { method: 'POST' });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.strictEqual(r.body.bonus, 10);
    // Alice had Tk20 referral bonus (exempt). Deposit 1000 + instant bonus
    // 10 = 1030 total; first wallet load also credits 1% daily commission
    // on the commissionable base 1010 (1030 - 20 exempt) = 10.10.
    const w = await call('alice', '/api/wallet');
    assert.strictEqual(Number(w.body.balance), 1040.1);
  });
  await icheck('customer orders 10GB Weekly (Tk149) — deducted at order, goes to separate fund', async () => {
    const pub = await call(null, '/api/public');
    const offer = pub.body.offers.find((o) => o.title === '10GB Weekly');
    const r = await call('alice', '/api/orders', { method: 'POST', body: JSON.stringify({ offer_id: offer.id, operator: 'Grameenphone', target_number: '01811111111' }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    const w = await call('alice', '/api/wallet');
    assert.strictEqual(Math.round(Number(w.body.balance) * 100) / 100, 891.1);
    const fund = await call('admin', '/api/admin/fund');
    assert.strictEqual(Number(fund.body.total), 149);
    assert.strictEqual(fund.body.entries.length, 1);
  });
  await icheck('order with insufficient balance rejected (402)', async () => {
    const pub = await call(null, '/api/public');
    const offer = pub.body.offers.find((o) => o.title === 'Unlimited');
    const r = await call('bob', '/api/orders', { method: 'POST', body: JSON.stringify({ offer_id: offer.id, operator: 'Robi', target_number: '01822222222' }) });
    assert.strictEqual(r.status, 402);
  });
  await icheck('admin completes order; customer sees completed', async () => {
    const list = await call('admin', '/api/admin/orders?status=pending');
    assert.strictEqual(list.body.length, 1);
    const r = await call('admin', '/api/admin/orders/' + list.body[0].id + '/complete', { method: 'POST' });
    assert.strictEqual(r.status, 200);
    const mine = await call('alice', '/api/orders');
    assert.strictEqual(mine.body[0].status, 'completed');
  });
  await icheck('withdrawal below Tk500 rejected', async () => {
    const r = await call('alice', '/api/withdrawals', { method: 'POST', body: JSON.stringify({ method: 'bKash', number: '01811111111', amount: 400 }) });
    assert.strictEqual(r.status, 400);
  });
  await icheck('withdrawal Tk500: 5% charge, net Tk475, deducted', async () => {
    const before = await call('alice', '/api/wallet');
    const r = await call('alice', '/api/withdrawals', { method: 'POST', body: JSON.stringify({ method: 'bKash', number: '01811111111', amount: 500 }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.deepStrictEqual({ charge: r.body.charge, net: r.body.net }, { charge: 25, net: 475 });
    const after = await call('alice', '/api/wallet');
    assert.strictEqual(Number(after.body.balance), Math.round((Number(before.body.balance) - 500) * 100) / 100);
  });
  await icheck('admin rejects withdrawal: full Tk500 refunded', async () => {
    const list = await call('admin', '/api/admin/withdrawals?status=pending');
    const before = await call('alice', '/api/wallet');
    const r = await call('admin', '/api/admin/withdrawals/' + list.body[0].id + '/reject', { method: 'POST' });
    assert.strictEqual(r.status, 200);
    const after = await call('alice', '/api/wallet');
    assert.strictEqual(Number(after.body.balance), Math.round((Number(before.body.balance) + 500) * 100) / 100);
  });
  await icheck('daily commission: 1% credited once per day, never twice', async () => {
    // Alice balance is 891.10 after the flows above (20 of it is exempt
    // referral bonus). Force a fresh day by deleting today's log row,
    // then a wallet load accrues 1% of the commissionable base 871.10.
    await pool.query("DELETE FROM commission_log WHERE user_id = (SELECT id FROM users WHERE phone='01811111111')");
    const first = await call('alice', '/api/wallet');
    assert.strictEqual(Number(first.body.balance), 899.81);
    // Second call same day: no double credit.
    const again = await call('alice', '/api/wallet');
    assert.strictEqual(Number(again.body.balance), 899.81);
  });
  await icheck('separate fund still holds Tk149 after order completed', async () => {
    const fund = await call('admin', '/api/admin/fund');
    assert.strictEqual(Number(fund.body.total), 149);
    assert.strictEqual(Number(fund.body.fund_in_total), 149);
  });
  await icheck('v1.2: admin cannot buy an offer (403)', async () => {
    const pub = await call(null, '/api/public');
    const offer = pub.body.offers.find((o) => o.title === '3GB Daily Pack');
    const r = await call('admin', '/api/orders', { method: 'POST', body: JSON.stringify({ offer_id: offer.id, operator: 'Grameenphone', target_number: '01811111111' }) });
    assert.strictEqual(r.status, 403, JSON.stringify(r.body));
  });
  await icheck('v1.2: custom recharge Tk100 — deducted, Fund IN +100, Fund OUT unchanged until complete', async () => {
    const before = await call('admin', '/api/admin/fund');
    assert.strictEqual(Number(before.body.fund_out_total), 149); // 10GB completion already paid out
    const r = await call('alice', '/api/orders/custom', { method: 'POST', body: JSON.stringify({ operator: 'Robi', target_number: '01899999999', amount: 100 }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    const w = await call('alice', '/api/wallet');
    assert.strictEqual(Math.round(Number(w.body.balance) * 100) / 100, 799.81);
    const fund = await call('admin', '/api/admin/fund');
    assert.strictEqual(Number(fund.body.fund_in_total), 249);
    assert.strictEqual(Number(fund.body.fund_out_total), 149);
    const list = await call('admin', '/api/admin/orders?status=pending');
    const mine = list.body.find((o) => o.id === r.body.id);
    assert.strictEqual(mine.order_kind, 'custom_recharge');
    const done = await call('admin', '/api/admin/orders/' + r.body.id + '/complete', { method: 'POST' });
    assert.strictEqual(done.status, 200);
    const after = await call('admin', '/api/admin/fund');
    assert.strictEqual(Number(after.body.fund_out_total), 249); // completion pays out Tk100
  });
  await icheck('v1.2: bill payment — prepaid, month, account number, photo; Fund IN +120, complete pays Fund OUT', async () => {
    const dep = await call('bob', '/api/deposits', { method: 'POST', body: JSON.stringify({ method: 'bKash', amount: 500, trxid: 'TESTBILL500' }) });
    assert.strictEqual(dep.status, 200);
    const ok = await call('admin', '/api/admin/deposits/' + dep.body.id + '/approve', { method: 'POST' });
    assert.strictEqual(ok.status, 200);
    const w0 = await call('bob', '/api/wallet');
    assert.strictEqual(Number(w0.body.balance), 510.05); // 500 + 1% instant 5 + 1% daily 5.05
    const photo = 'data:image/png;base64,' + Buffer.from('fake-bill-photo-bytes').toString('base64');
    const r = await call('bob', '/api/orders/bill', { method: 'POST', body: JSON.stringify({ bill_type: 'prepaid', bill_month: '2026-12', account_number: '1234567890', amount: 120, bill_photo: photo }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    const w = await call('bob', '/api/wallet');
    assert.strictEqual(Number(w.body.balance), 390.05);
    const one = await call('admin', '/api/admin/orders/' + r.body.id);
    assert.strictEqual(one.status, 200);
    assert.strictEqual(one.body.order_kind, 'bill');
    assert.strictEqual(one.body.bill_type, 'prepaid');
    assert.strictEqual(one.body.bill_month, '2026-12');
    assert.strictEqual(one.body.account_number, '1234567890');
    assert.ok(one.body.bill_photo && one.body.bill_photo.startsWith('data:image/png;base64,'));
    const fund = await call('admin', '/api/admin/fund');
    assert.strictEqual(Number(fund.body.fund_in_total), 369);
    const done = await call('admin', '/api/admin/orders/' + r.body.id + '/complete', { method: 'POST' });
    assert.strictEqual(done.status, 200);
    const after = await call('admin', '/api/admin/fund');
    assert.strictEqual(Number(after.body.fund_out_total), 369);
  });
  await icheck('v1.2: bill payment rejects bad type/month/account (400)', async () => {
    const r1 = await call('bob', '/api/orders/bill', { method: 'POST', body: JSON.stringify({ bill_type: 'x', bill_month: '2026-12', account_number: '1234567890', amount: 50 }) });
    assert.strictEqual(r1.status, 400);
    const r2 = await call('bob', '/api/orders/bill', { method: 'POST', body: JSON.stringify({ bill_type: 'postpaid', bill_month: 'Dec', account_number: '1234567890', amount: 50 }) });
    assert.strictEqual(r2.status, 400);
    const r3 = await call('bob', '/api/orders/bill', { method: 'POST', body: JSON.stringify({ bill_type: 'postpaid', bill_month: '2026-12', account_number: 'ab', amount: 50 }) });
    assert.strictEqual(r3.status, 400);
  });
  await icheck('v1.2: admin overview shows single admin wallet + both funds', async () => {
    const ov = await call('admin', '/api/admin/overview');
    assert.strictEqual(ov.status, 200);
    // In this test DB the admin never received money, so the single admin
    // wallet is Tk0 — the field must exist and be a number.
    assert.ok(Number.isFinite(Number(ov.body.admin_balance)));
    assert.strictEqual(Number(ov.body.admin_balance), 0);
    assert.strictEqual(Number(ov.body.fund_in_total), 369);
    assert.strictEqual(Number(ov.body.fund_out_total), 369);
  });
  await icheck('v1.2: admin can add/delete a service; public list updates', async () => {
    const add = await call('admin', '/api/admin/services', { method: 'POST', body: JSON.stringify({ service_key: 'testsvc', title: 'Test Service', title_bn: 'টেস্ট সার্ভিস', description: 'test only', details: 'test' }) });
    assert.strictEqual(add.status, 200, JSON.stringify(add.body));
    const pub = await call(null, '/api/public');
    assert.strictEqual(pub.body.services.length, 7);
    assert.ok(pub.body.services.some((s) => s.key === 'testsvc'));
    const del = await call('admin', '/api/admin/services/' + add.body.service.id, { method: 'DELETE' });
    assert.strictEqual(del.status, 200);
    const pub2 = await call(null, '/api/public');
    assert.strictEqual(pub2.body.services.length, 6);
  });
  await icheck('v1.2: customer cannot manage services (403)', async () => {
    const r = await call('bob', '/api/admin/services', { method: 'POST', body: JSON.stringify({ service_key: 'badsvc', title: 'Bad' }) });
    assert.strictEqual(r.status, 403);
  });
  await icheck('v1.2: admin can update the front notice; public shows it', async () => {
    const r = await call('admin', '/api/admin/settings', { method: 'PUT', body: JSON.stringify({ notice_en: 'Test notice v1.2 — please read.', notice_bn: 'টেস্ট নোটিশ v1.2' }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    const pub = await call(null, '/api/public');
    assert.strictEqual(pub.body.notice.en, 'Test notice v1.2 — please read.');
    assert.strictEqual(pub.body.notice.bn, 'টেস্ট নোটিশ v1.2');
  });
  await icheck('PDF reports: sales + deposits for this month return real PDFs', async () => {
    const month = dhakaDate().slice(0, 7);
    const sales = await callRaw('admin', '/api/admin/reports/sales.pdf?month=' + month);
    assert.strictEqual(sales.status, 200, sales.status);
    assert.ok(sales.contentType.includes('application/pdf'), sales.contentType);
    assert.strictEqual(sales.buf.slice(0, 5).toString(), '%PDF-');
    const deps = await callRaw('admin', '/api/admin/reports/deposits.pdf?month=' + month);
    assert.strictEqual(deps.status, 200, deps.status);
    assert.ok(deps.contentType.includes('application/pdf'), deps.contentType);
    assert.strictEqual(deps.buf.slice(0, 5).toString(), '%PDF-');
  });
  await icheck('PDF reports: missing date/month rejected (400)', async () => {
    const r = await callRaw('admin', '/api/admin/reports/sales.pdf');
    assert.strictEqual(r.status, 400);
  });
  await icheck('PDF reports: customer cannot download (403)', async () => {
    const month = dhakaDate().slice(0, 7);
    const r = await callRaw('bob', '/api/admin/reports/sales.pdf?month=' + month);
    assert.strictEqual(r.status, 403);
  });
  await icheck('admin promotes Alice to moderator', async () => {
    const users = await call('admin', '/api/admin/users');
    const alice = users.body.find((u) => u.phone === '01811111111');
    const r = await call('admin', '/api/admin/users/' + alice.id + '/role', { method: 'POST', body: JSON.stringify({ role: 'moderator' }) });
    assert.strictEqual(r.status, 200);
  });
  await icheck('moderator CAN approve deposits (v1.2: offers/services are admin-only)', async () => {
    const r = await call('bob', '/api/deposits', { method: 'POST', body: JSON.stringify({ method: 'Nagad', amount: 200, trxid: 'TESTTX200B' }) });
    assert.strictEqual(r.status, 200);
    const ok = await call('alice', '/api/admin/deposits/' + r.body.id + '/approve', { method: 'POST' });
    assert.strictEqual(ok.status, 200, JSON.stringify(ok.body));
  });
  await icheck('v1.2: moderator CANNOT add offers (403) — offers are admin-only', async () => {
    const offer = await call('alice', '/api/admin/offers', { method: 'POST', body: JSON.stringify({ operator: 'Robi', type: 'drive', title: 'Test Drive', price: 99, validity_days: 3, details: 'test' }) });
    assert.strictEqual(offer.status, 403, JSON.stringify(offer.body));
  });
  await icheck('v1.2: moderator CANNOT manage services (403)', async () => {
    const r = await call('alice', '/api/admin/services', { method: 'POST', body: JSON.stringify({ service_key: 'modsvc', title: 'Mod Service' }) });
    assert.strictEqual(r.status, 403);
  });
  await icheck('v1.2: moderator CANNOT update the front notice (403)', async () => {
    const r = await call('alice', '/api/admin/settings', { method: 'PUT', body: JSON.stringify({ notice_en: 'Mod notice' }) });
    assert.strictEqual(r.status, 403);
  });
  await icheck('v1.2: moderator CANNOT buy an offer (403)', async () => {
    const pub = await call(null, '/api/public');
    const offer = pub.body.offers.find((o) => o.title === '3GB Daily Pack');
    const r = await call('alice', '/api/orders', { method: 'POST', body: JSON.stringify({ offer_id: offer.id, operator: 'Grameenphone', target_number: '01811111111' }) });
    assert.strictEqual(r.status, 403, JSON.stringify(r.body));
  });
  await icheck('v1.2: admin CAN add and delete an offer', async () => {
    const offer = await call('admin', '/api/admin/offers', { method: 'POST', body: JSON.stringify({ operator: 'Robi', type: 'drive', title: 'Test Drive', price: 99, validity_days: 3, details: 'test' }) });
    assert.strictEqual(offer.status, 200, JSON.stringify(offer.body));
    const del = await call('admin', '/api/admin/offers/' + offer.body.id, { method: 'DELETE' });
    assert.strictEqual(del.status, 200);
  });
  await icheck('moderator CANNOT change payment number (403)', async () => {
    const r = await call('alice', '/api/admin/settings', { method: 'PUT', body: JSON.stringify({ payment_number: '01899999999' }) });
    assert.strictEqual(r.status, 403);
  });
  await icheck('moderator CANNOT adjust balances (403)', async () => {
    const users = await call('admin', '/api/admin/users');
    const bob = users.body.find((u) => u.phone === '01822222222');
    const r = await call('alice', '/api/admin/users/' + bob.id + '/balance', { method: 'POST', body: JSON.stringify({ amount: 100, note: 'test' }) });
    assert.strictEqual(r.status, 403);
  });
  await icheck('moderator CANNOT change user roles (403)', async () => {
    const users = await call('admin', '/api/admin/users');
    const bob = users.body.find((u) => u.phone === '01822222222');
    const r = await call('alice', '/api/admin/users/' + bob.id + '/role', { method: 'POST', body: JSON.stringify({ role: 'moderator' }) });
    assert.strictEqual(r.status, 403);
  });
  await icheck('admin CAN change payment number', async () => {
    const r = await call('admin', '/api/admin/settings', { method: 'PUT', body: JSON.stringify({ payment_number: '01833990497' }) });
    assert.strictEqual(r.status, 200);
    const s = await call('admin', '/api/admin/settings');
    assert.strictEqual(s.body.payment_number, '01833990497');
  });
  await icheck('customer cannot reach admin overview (403)', async () => {
    const r = await call('bob', '/api/admin/overview');
    assert.strictEqual(r.status, 403);
  });
  await icheck('unauthenticated /api/me is 401', async () => {
    const r = await call(null, '/api/me');
    assert.strictEqual(r.status, 401);
  });
  await icheck('moderator CANNOT delete a user (403)', async () => {
    const users = await call('admin', '/api/admin/users');
    const bob = users.body.find((u) => u.phone === '01822222222');
    const r = await call('alice', '/api/admin/users/' + bob.id, { method: 'DELETE' });
    assert.strictEqual(r.status, 403);
  });
  await icheck('admin deletes a user; the deleted user can no longer log in', async () => {
    const reg = await call(null, '/api/register', { method: 'POST', body: JSON.stringify({ name: 'Carol Test', phone: '01833333333', pin: '3333', signup_method: 'bKash', signup_trxid: 'FEECAROL9' }) });
    assert.strictEqual(reg.status, 200);
    const list = await call('admin', '/api/admin/accounts?status=pending');
    const carol = list.body.find((a) => a.phone === '01833333333');
    const ok = await call('admin', '/api/admin/accounts/' + carol.id + '/approve', { method: 'POST' });
    assert.strictEqual(ok.status, 200);
    const del = await call('admin', '/api/admin/users/' + carol.id, { method: 'DELETE' });
    assert.strictEqual(del.status, 200, JSON.stringify(del.body));
    const login = await call(null, '/api/login', { method: 'POST', body: JSON.stringify({ identifier: '01833333333', pin: '3333' }) });
    assert.strictEqual(login.status, 401);
  });
  await icheck('admin cannot delete the admin account (403)', async () => {
    const users = await call('admin', '/api/admin/users');
    const admin = users.body.find((u) => u.role === 'admin');
    const r = await call('admin', '/api/admin/users/' + admin.id, { method: 'DELETE' });
    assert.strictEqual(r.status, 403);
  });
  // ---- v1.2.1 bug fixes ----
  // End-of-suite state: Bob balance Tk592.05 (500 deposit + 5 instant +
  // 5.05 commission - 120 bill + 200 deposit + 2 instant), Fund IN/OUT 369.
  await icheck('v1.2.1: customer can order an offer to their OWN number', async () => {
    const pub = await call(null, '/api/public');
    const offer = pub.body.offers.find((o) => o.title === '3GB Daily Pack');
    const r = await call('bob', '/api/orders', { method: 'POST', body: JSON.stringify({ offer_id: offer.id, operator: 'Grameenphone', target_number: '01822222222' }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    const mine = await call('bob', '/api/orders');
    const o = mine.body.find((x) => x.id === r.body.id);
    assert.strictEqual(o.target_number, '01822222222');
    assert.strictEqual(o.status, 'pending');
    const w = await call('bob', '/api/wallet');
    assert.strictEqual(Number(w.body.balance), 543.05); // 592.05 - 49
    const fund = await call('admin', '/api/admin/fund');
    assert.strictEqual(Number(fund.body.fund_in_total), 418); // 369 + 49
  });
  await icheck('v1.2.1: custom recharge to OWN number works too', async () => {
    const r = await call('bob', '/api/orders/custom', { method: 'POST', body: JSON.stringify({ operator: 'Robi', target_number: '01822222222', amount: 20 }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    const w = await call('bob', '/api/wallet');
    assert.strictEqual(Number(w.body.balance), 523.05); // 543.05 - 20
    const fund = await call('admin', '/api/admin/fund');
    assert.strictEqual(Number(fund.body.fund_in_total), 438); // 418 + 20
  });
  await icheck('v1.2.1: session survives a "reload" — the stored login cookie still authenticates', async () => {
    // The harness re-sends the cookie stored at login on every call,
    // exactly like a browser reload sends the stored cookie: no fresh
    // login happens here, yet both calls must succeed.
    const me = await call('bob', '/api/me');
    assert.strictEqual(me.status, 200, JSON.stringify(me.body));
    assert.strictEqual(me.body.user.phone, '01822222222');
    const fund = await call('admin', '/api/admin/fund');
    assert.strictEqual(fund.status, 200);
    assert.strictEqual(Number(fund.body.fund_in_total), 438);
  });
  await icheck('v1.2.1: home page has no "automatic telecom API" line (top or footer)', async () => {
    const home = await callRaw(null, '/');
    assert.strictEqual(home.status, 200);
    const html = home.buf.toString();
    assert.ok(!html.includes('automatic telecom API'), 'footer still mentions the API');
    assert.ok(!html.includes('No auto-recharge'), 'hero line still present');
    assert.ok(html.includes('Digital Recharge'));
  });

  // ---- v1.3 PWA install ----
  await icheck('v1.3: manifest served as application/manifest+json with PWA fields', async () => {
    const m = await callRaw(null, '/manifest.webmanifest');
    assert.strictEqual(m.status, 200);
    assert.ok(m.contentType.includes('application/manifest+json'), m.contentType);
    const man = JSON.parse(m.buf.toString());
    assert.strictEqual(man.name, 'Digital Recharge');
    assert.strictEqual(man.short_name, 'Digital Recharge');
    assert.strictEqual(man.display, 'standalone');
    assert.strictEqual(man.start_url, '/');
    assert.strictEqual(man.theme_color, '#047857');
    assert.ok(Array.isArray(man.icons) && man.icons.length >= 3);
    assert.ok(man.icons.some((i) => i.sizes === '192x192'));
    assert.ok(man.icons.some((i) => i.sizes === '512x512' && i.purpose === 'any'));
    assert.ok(man.icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable'));
  });
  await icheck('v1.3: manifest icons + apple touch icon are served as PNG', async () => {
    for (const p of ['/icon-192.png', '/icon-512.png', '/icon-512-maskable.png', '/apple-touch-icon.png', '/logo.png']) {
      const r = await callRaw(null, p);
      assert.strictEqual(r.status, 200, p);
      assert.ok(r.contentType.includes('image/png'), p + ' -> ' + r.contentType);
      assert.ok(r.buf.length > 1000, p + ' too small');
    }
  });
  await icheck('v1.3: sw.js served and never caches API calls', async () => {
    const r = await callRaw(null, '/sw.js');
    assert.strictEqual(r.status, 200);
    assert.ok(r.contentType.includes('javascript'), r.contentType);
    const js = r.buf.toString();
    assert.ok(js.includes('digital-recharge-v1.5.0'), 'versioned cache name missing');
    assert.ok(js.includes("startsWith('/api/')"), 'API bypass missing');
    assert.ok(js.includes("'/index.html'"), 'offline shell fallback missing');
  });
  await icheck('v1.3: home HTML links manifest, theme-color, touch icon and Install button', async () => {
    const home = await callRaw(null, '/');
    assert.strictEqual(home.status, 200);
    const html = home.buf.toString();
    assert.ok(html.includes('rel="manifest"'), 'manifest link missing');
    assert.ok(html.includes('manifest.webmanifest'), 'manifest href missing');
    assert.ok(html.includes('name="theme-color" content="#047857"'), 'theme-color missing');
    assert.ok(html.includes('rel="apple-touch-icon"'), 'apple touch icon missing');
    assert.ok(html.includes('id="installBtn"'), 'Install button missing');
  });
  await icheck('v1.3: app.js registers the service worker and handles the install prompt', async () => {
    const r = await callRaw(null, '/app.js');
    assert.strictEqual(r.status, 200);
    const js = r.buf.toString();
    assert.ok(js.includes("register('/sw.js')"), 'SW registration missing');
    assert.ok(js.includes('beforeinstallprompt'), 'install prompt handler missing');
    assert.ok(js.includes('function installApp'), 'installApp missing');
    assert.ok(js.includes('appinstalled'), 'appinstalled handler missing');
    assert.ok(js.includes('display-mode: standalone'), 'standalone check missing');
  });
  await icheck('v1.3: drive-seed migration adds missing offers BY TITLE (no duplicates)', async () => {
    // Simulate the live v1.2.1 state: one stray drive offer exists and one
    // seeded drive offer is missing. Re-running initDb must restore the
    // missing one and must NOT duplicate any existing title.
    await pool.query("DELETE FROM offers WHERE title = 'Drive Special 20GB'");
    await pool.query("INSERT INTO offers (operator, type, title, description, price, validity_days, details) VALUES ('All','drive','2','stray drive offer',3,1,'3GB, 24h')");
    await initDb();
    const rows = await pool.query("SELECT title, COUNT(*) AS c FROM offers WHERE type IN ('drive','combo') GROUP BY title ORDER BY title");
    const byTitle = Object.fromEntries(rows.rows.map((r) => [r.title, Number(r.c)]));
    assert.strictEqual(byTitle['Drive Pack 5GB'], 1, 'Drive Pack 5GB duplicated or missing');
    assert.strictEqual(byTitle['Drive Combo 10GB + 200 Min'], 1, 'Drive Combo duplicated or missing');
    assert.strictEqual(byTitle['Drive Special 20GB'], 1, 'Drive Special 20GB was not restored');
    assert.strictEqual(byTitle['2'], 1, 'stray drive offer changed');
    const pub = await call(null, '/api/public');
    assert.strictEqual(pub.body.offers.filter((o) => o.type === 'drive' || o.type === 'combo').length, 4);
    // Clean up the stray offer so the suite ends on the seeded state.
    await pool.query("DELETE FROM offers WHERE title = '2'");
  });

  // ---- v1.4 Top Service design + Digital Recharge rename ----
  await icheck('v1.4: home HTML has the Top Service layout — ticker, 7 menu tiles, 2 banners, 4-item bottom nav', async () => {
    const home = await callRaw(null, '/');
    assert.strictEqual(home.status, 200);
    const html = home.buf.toString();
    assert.ok(html.includes('id="tickerTrack"'), 'ticker missing');
    const tiles = (html.match(/class="tile"/g) || []).length;
    assert.strictEqual(tiles, 7, 'expected 7 menu tiles, got ' + tiles);
    const banners = (html.match(/class="banner b/g) || []).length;
    assert.strictEqual(banners, 2, 'expected 2 promo banners, got ' + banners);
    assert.ok(html.includes('id="bnHome"') && html.includes('id="bnHistory"') && html.includes('id="bnHelpline"') && html.includes('id="bnProfile"'), 'bottom nav missing an item');
    assert.ok(!html.includes('DK Top Service'), 'old brand name still in home HTML');
    assert.ok(html.includes('Digital Recharge'), 'new brand name missing from home HTML');
  });
  await icheck('v1.4: ticker and banners use OUR rules (1%, ৳20 referrer) — not theirs', async () => {
    const home = await callRaw(null, '/');
    const html = home.buf.toString();
    assert.ok(html.includes('Daily 1% commission'), 'banner 1 missing our daily 1% rule');
    assert.ok(html.includes('৳20'), 'banner 2 missing our ৳20 referral rule');
    assert.ok(!html.includes('30 taka per 1000') && !html.includes('প্রতি হাজারে ৩০'), 'their 30/1000 rule leaked in');
    assert.ok(!html.includes('100 টাকা বোনাস'), 'their 100 taka referral leaked in');
    const r = await callRaw(null, '/app.js');
    const js = r.buf.toString();
    assert.ok(js.includes("ticker: 'Daily 1% commission"), 'ticker string missing our rules');
    assert.ok(!js.includes('প্রতি হাজারে ৩০ টাকা কমিশন'), 'their ticker text leaked in');
  });
  await icheck('v1.4: operator logo files are bundled locally and served as PNG', async () => {
    for (const p of ['/operators/grameenphone.png', '/operators/banglalink.png', '/operators/robi.png', '/operators/airtel.png', '/operators/teletalk.png']) {
      const r = await callRaw(null, p);
      assert.strictEqual(r.status, 200, p);
      assert.ok(r.contentType.includes('image/png'), p + ' -> ' + r.contentType);
      assert.ok(r.buf.length > 1000, p + ' too small');
    }
    const r = await callRaw(null, '/app.js');
    const js = r.buf.toString();
    assert.ok(js.includes('function opLogo'), 'opLogo helper missing');
    assert.ok(js.includes("OP_LOGOS = { Grameenphone: 'grameenphone.png'"), 'operator logo map missing');
    assert.ok(js.includes('opTilesHTML'), 'operator tile selector missing');
    assert.ok(js.includes('function selectOp'), 'selectOp missing');
  });
  await icheck('v1.4: Campaign / App About / Helpline / Profile / Forgot PIN exist in app.js', async () => {
    const r = await callRaw(null, '/app.js');
    assert.strictEqual(r.status, 200);
    const js = r.buf.toString();
    assert.ok(js.includes('function openCampaign'), 'openCampaign missing');
    assert.ok(js.includes('function openAbout'), 'openAbout missing');
    assert.ok(js.includes('function openHelpline'), 'openHelpline missing');
    assert.ok(js.includes('function openProfile'), 'openProfile missing');
    assert.ok(js.includes('function openHistory'), 'openHistory missing');
    assert.ok(js.includes('function showForgotPin'), 'showForgotPin missing');
    assert.ok(js.includes('Forgot PIN?'), 'Forgot PIN link text missing');
    assert.ok(js.includes('function navHome'), 'navHome missing');
    assert.ok(js.includes('function tileAddMoney'), 'tileAddMoney missing');
    assert.ok(js.includes('function tileWithdraw'), 'tileWithdraw missing');
    assert.ok(js.includes('function tileReferral'), 'tileReferral missing');
  });
  await icheck('v1.4: server brand is Digital Recharge everywhere (PDF + startup log)', async () => {
    const srv = fs.readFileSync(path.join(__dirname, 'server.js'), 'utf8');
    assert.ok(!srv.includes('DK Top Service'), 'old brand name still in server.js');
    assert.ok(srv.includes("ADMIN_NAME = 'Digital Recharge'"), 'ADMIN_NAME not renamed');
    assert.ok(srv.includes("doc.fontSize(18).text('Digital Recharge'"), 'PDF title not renamed');
  });

  // ---- v1.4.1 clean home: everything lives inside the 7 tiles ----
  await icheck('v1.4.1: home HTML has NO sections below the tiles — no operators/services/offers/how-it-works/contact lists', async () => {
    const home = await callRaw(null, '/');
    assert.strictEqual(home.status, 200);
    const html = home.buf.toString();
    for (const id of ['id="operators"', 'id="services"', 'id="offers"', 'id="rules"', 'id="contact"', 'id="operatorGrid"', 'id="serviceGrid"', 'id="offerGrid"', 'id="offerTabs"', 'id="rulesBox"']) {
      assert.ok(!html.includes(id), 'removed home section still present: ' + id);
    }
    for (const txt of ['Digital Recharge Telecom Operators', 'Our Services', 'Internet, SMS & Minute Offers', 'How it works']) {
      assert.ok(!html.includes(txt), 'removed home section title still present: ' + txt);
    }
    // the Top Service home itself must still be intact
    assert.ok(html.includes('id="tickerTrack"'), 'ticker missing');
    const tiles = (html.match(/class="tile"/g) || []).length;
    assert.strictEqual(tiles, 7, 'expected 7 menu tiles, got ' + tiles);
    const banners = (html.match(/class="banner b/g) || []).length;
    assert.strictEqual(banners, 2, 'expected 2 promo banners, got ' + banners);
    assert.ok(html.includes('id="bnHome"') && html.includes('id="bnHistory"') && html.includes('id="bnHelpline"') && html.includes('id="bnProfile"'), 'bottom nav missing an item');
  });
  await icheck('v1.4.1: offers live inside the Special offer tile (modal) and operator logos stay in recharge/drive views; How-it-works notice lives on App About', async () => {
    const r = await callRaw(null, '/app.js');
    assert.strictEqual(r.status, 200);
    const js = r.buf.toString();
    assert.ok(js.includes('function openSpecialOffers'), 'openSpecialOffers missing');
    assert.ok(js.includes('function renderModalOffers'), 'renderModalOffers missing');
    assert.ok(!js.includes("getElementById('operatorGrid')"), 'home operator grid render still present');
    assert.ok(!js.includes("getElementById('serviceGrid')"), 'home service grid render still present');
    assert.ok(!js.includes("getElementById('offerGrid')"), 'home offer grid render still present');
    assert.ok(!js.includes("getElementById('rulesBox')"), 'home rules box render still present');
    assert.ok(!js.includes("scrollToId('offers')"), 'dead scroll to removed offers section still present');
    // operator logos must still be used where the user wants them
    assert.ok(js.includes('function opLogo'), 'opLogo helper missing');
    assert.ok(js.includes('opTilesHTML'), 'operator tile selector missing from recharge/buy forms');
    assert.ok(js.includes('function offerCard'), 'offerCard missing (drive/internet offer cards)');
    assert.ok(js.includes("openService('bill')"), 'Bill Payment entry missing from the recharge view');
    // How-it-works notice must now render on the App About page
    const about = js.slice(js.indexOf('function openAbout'), js.indexOf('function showForgotPin'));
    assert.ok(about.includes("t('rulesTitle')"), 'About page missing How-it-works heading');
    assert.ok(about.includes('PUB.notice'), 'About page missing the admin-editable notice');
    assert.ok(about.includes('version 1.5.0'), 'About page version not bumped to 1.5.0');
  });

  // ---- v1.4.2 green 3D colour theme (user-approved preview) ----
  await icheck('v1.4.2: no pink remains in the served front-end; green 3D theme applied', async () => {
    const css = await callRaw(null, '/style.css');
    assert.strictEqual(css.status, 200);
    const cs = css.buf.toString();
    for (const pink of ['#d81e6e', '#f06292', '#a3124f', '#7a0e3e', '#8e24aa', '#4d0a2c', '#fbd9e8', '#fdf2f7', '#fde7f1', '#ffe3f0', '#f3c6da', '#ecc9da']) {
      assert.ok(!cs.toLowerCase().includes(pink), 'pink value still in style.css: ' + pink);
    }
    // approved design: emerald->teal header gradient, gold ticker, glossy 3D tiles, dark green bottom nav
    assert.ok(cs.includes('linear-gradient(135deg,#065f46'), 'emerald header gradient missing');
    assert.ok(cs.includes('linear-gradient(90deg,#f59e0b'), 'gold ticker strip missing');
    assert.ok(cs.includes('.tiles .tile:nth-child(1){background:linear-gradient(135deg,#f59e0b,#fbbf24)}'), 'tile 1 gold gradient missing');
    assert.ok(cs.includes('.tiles .tile:nth-child(4){background:linear-gradient(135deg,#047857,#10b981)}'), 'tile 4 emerald gradient missing');
    assert.ok(cs.includes('linear-gradient(180deg,#065f46,#052e22)'), 'dark green bottom nav missing');
    assert.ok(cs.includes('.banner.b1{background:linear-gradient(135deg,#059669,#10b981)}'), 'green banner 1 missing');
    assert.ok(cs.includes('.banner.b2{background:linear-gradient(135deg,#d97706,#fbbf24)}'), 'gold banner 2 missing');
    const home = await callRaw(null, '/');
    const html = home.buf.toString();
    assert.ok(!html.includes('#d81e6e'), 'pink theme-color still in home HTML');
    assert.ok(html.includes('name="theme-color" content="#047857"'), 'emerald theme-color missing');
    const man = JSON.parse((await callRaw(null, '/manifest.webmanifest')).buf.toString());
    assert.strictEqual(man.theme_color, '#047857', 'manifest theme not emerald');
    assert.strictEqual(man.background_color, '#f0fdf4', 'manifest background not light green');
  });
  await icheck('v1.4.2: clean home + rules intact under the green theme (7 tiles, 2 banners, our 1%/৳20 rules)', async () => {
    const home = await callRaw(null, '/');
    const html = home.buf.toString();
    const tiles = (html.match(/class="tile"/g) || []).length;
    assert.strictEqual(tiles, 7, 'expected 7 menu tiles, got ' + tiles);
    const banners = (html.match(/class="banner b/g) || []).length;
    assert.strictEqual(banners, 2, 'expected 2 promo banners, got ' + banners);
    assert.ok(html.includes('id="bnHome"') && html.includes('id="bnHistory"') && html.includes('id="bnHelpline"') && html.includes('id="bnProfile"'), 'bottom nav missing an item');
    assert.ok(html.includes('Daily 1% commission'), 'banner 1 lost our daily 1% rule');
    assert.ok(html.includes('৳20'), 'banner 2 lost our ৳20 referral rule');
    assert.ok(!html.includes('30 taka per 1000') && !html.includes('100 টাকা বোনাস'), 'their rules leaked in');
    // no placeholder texts from the design preview image
    const js = (await callRaw(null, '/app.js')).buf.toString();
    assert.ok(!js.includes('10% Extra Cashback') && !js.includes('Refer & Earn ₹100'), 'preview placeholder text leaked into the app');
    assert.ok(!js.includes('₹'), 'rupee sign from preview leaked into the app');
  });

  // ---- v1.5 reseller levels + operator logo on drive offers ----
  // Suite-end state: Alice = moderator, balance 799.81; Bob = customer,
  // balance 523.05; Carol deleted; reseller_commissions empty.
  async function v15User(phone) {
    const users = await call('admin', '/api/admin/users');
    const u = users.body.find((x) => x.phone === phone);
    assert.ok(u, 'user not found: ' + phone);
    return u;
  }
  await icheck('v1.5: commission rates default 28/30/33/36 (public rules + admin settings)', async () => {
    const pub = await call(null, '/api/public');
    assert.deepStrictEqual(pub.body.rules.reseller_commission_per_1000, { retailer: 28, dealer: 30, dgm: 33, house: 36 });
    const s = await call('admin', '/api/admin/settings');
    assert.deepStrictEqual(s.body.commission_rates, { retailer: 28, dealer: 30, dgm: 33, house: 36 });
  });
  await icheck('v1.5: admin can edit commission rates; out-of-range rejected', async () => {
    const bad = await call('admin', '/api/admin/settings', { method: 'PUT', body: JSON.stringify({ commission_rates: { retailer: 25, dealer: 31, dgm: 34, house: 1001 } }) });
    assert.strictEqual(bad.status, 400);
    const ok = await call('admin', '/api/admin/settings', { method: 'PUT', body: JSON.stringify({ commission_rates: { retailer: 25, dealer: 31, dgm: 34, house: 37 } }) });
    assert.strictEqual(ok.status, 200, JSON.stringify(ok.body));
    const s = await call('admin', '/api/admin/settings');
    assert.deepStrictEqual(s.body.commission_rates, { retailer: 25, dealer: 31, dgm: 34, house: 37 });
    const back = await call('admin', '/api/admin/settings', { method: 'PUT', body: JSON.stringify({ commission_rates: { retailer: 28, dealer: 30, dgm: 33, house: 36 } }) });
    assert.strictEqual(back.status, 200);
  });
  await icheck('v1.5: admin promotes Bob to retailer — takes effect immediately, no re-login', async () => {
    const bob = await v15User('01822222222');
    const r = await call('admin', '/api/admin/users/' + bob.id + '/role', { method: 'POST', body: JSON.stringify({ role: 'retailer' }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    const me = await call('bob', '/api/me'); // same session cookie, no fresh login
    assert.strictEqual(me.status, 200);
    assert.strictEqual(me.body.user.role, 'retailer');
  });
  await icheck('v1.5: moderator cannot set levels (403); admin role cannot be granted (400)', async () => {
    const bob = await v15User('01822222222');
    const r = await call('alice', '/api/admin/users/' + bob.id + '/role', { method: 'POST', body: JSON.stringify({ role: 'dealer' }) });
    assert.strictEqual(r.status, 403);
    const bad = await call('admin', '/api/admin/users/' + bob.id + '/role', { method: 'POST', body: JSON.stringify({ role: 'admin' }) });
    assert.strictEqual(bad.status, 400);
  });
  await icheck('v1.5: admin promotes Alice (moderator) to dealer — immediate', async () => {
    const alice = await v15User('01811111111');
    const r = await call('admin', '/api/admin/users/' + alice.id + '/role', { method: 'POST', body: JSON.stringify({ role: 'dealer' }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    const me = await call('alice', '/api/me');
    assert.strictEqual(me.body.user.role, 'dealer');
  });
  await icheck('v1.5: retailer Bob cannot create a downline account (403 — Retailer creates none)', async () => {
    const r = await call('bob', '/api/downline', { method: 'POST', body: JSON.stringify({ name: 'Eve Test', phone: '01855555555', pin: '5555', level: 'retailer' }) });
    assert.strictEqual(r.status, 403);
  });
  let danaId; // aliceId / bobId were declared at the top of integration()
  await icheck('v1.5: dealer Alice creates a Retailer downline (Dana) — active at once, no Tk299 fee', async () => {
    const r = await call('alice', '/api/downline', { method: 'POST', body: JSON.stringify({ name: 'Dana Test', phone: '01844444444', pin: '4444', level: 'retailer' }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.strictEqual(r.body.role, 'retailer');
    danaId = r.body.id;
    const login = await call('dana', '/api/login', { method: 'POST', body: JSON.stringify({ identifier: '01844444444', pin: '4444' }) });
    assert.strictEqual(login.status, 200, JSON.stringify(login.body));
    assert.strictEqual(login.body.user.role, 'retailer');
    assert.strictEqual(login.body.user.status, 'approved');
    const mine = await call('alice', '/api/downline');
    assert.strictEqual(mine.status, 200);
    assert.ok(mine.body.some((u) => u.phone === '01844444444' && u.role === 'retailer'), 'Dana not in Alice downline list');
    const refs = await call('alice', '/api/referral');
    assert.ok(refs.body.referrals.some((u) => u.phone === '01844444444'), 'Dana not in Alice referrals');
    aliceId = (await v15User('01811111111')).id;
    bobId = (await v15User('01822222222')).id;
  });
  await icheck('v1.5: dealer Alice cannot create DGM or House (403 — must be below her level)', async () => {
    const r1 = await call('alice', '/api/downline', { method: 'POST', body: JSON.stringify({ name: 'High Test', phone: '01866666666', pin: '6666', level: 'dgm' }) });
    assert.strictEqual(r1.status, 403);
    const r2 = await call('alice', '/api/downline', { method: 'POST', body: JSON.stringify({ name: 'High Test', phone: '01877777777', pin: '7777', level: 'house' }) });
    assert.strictEqual(r2.status, 403);
  });
  await icheck('v1.5: dealer Alice CAN buy an offer (resellers are buyers, staff are not)', async () => {
    assert.strictEqual(Number((await v15User('01811111111')).balance), 799.81);
    const pub = await call(null, '/api/public');
    const offer = pub.body.offers.find((o) => o.title === '3GB Daily Pack');
    const r = await call('alice', '/api/orders', { method: 'POST', body: JSON.stringify({ offer_id: offer.id, operator: 'Grameenphone', target_number: '01811111111' }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.strictEqual(Number((await v15User('01811111111')).balance), 750.81); // 799.81 - 49
  });
  await icheck('v1.5: downline Dana buys — dealer Alice earns 30/1000 (Tk1.47 on Tk49), Bob earns nothing', async () => {
    const dep = await call('dana', '/api/deposits', { method: 'POST', body: JSON.stringify({ method: 'bKash', amount: 1000, trxid: 'TESTDANA1000' }) });
    assert.strictEqual(dep.status, 200);
    const ok = await call('admin', '/api/admin/deposits/' + dep.body.id + '/approve', { method: 'POST' });
    assert.strictEqual(ok.status, 200);
    const w0 = await call('dana', '/api/wallet');
    assert.strictEqual(Number(w0.body.balance), 1020.1); // 1000 + 10 instant 1% + 10.10 daily 1%
    const pub = await call(null, '/api/public');
    const offer = pub.body.offers.find((o) => o.title === '3GB Daily Pack');
    const r = await call('dana', '/api/orders', { method: 'POST', body: JSON.stringify({ offer_id: offer.id, operator: 'Grameenphone', target_number: '01844444444' }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.strictEqual(Number((await v15User('01844444444')).balance), 971.1); // 1020.10 - 49
    assert.strictEqual(Number((await v15User('01811111111')).balance), 752.28); // 750.81 + 1.47 dealer commission
    assert.strictEqual(Number((await v15User('01822222222')).balance), 523.05); // Bob not in Dana's chain
    const rc = await call('admin', '/api/admin/reseller-commissions');
    assert.strictEqual(rc.status, 200);
    assert.strictEqual(Number(rc.body.total), 1.47);
    assert.strictEqual(rc.body.entries.length, 1);
    assert.strictEqual(rc.body.entries[0].earner_name, 'Alice Test');
    assert.strictEqual(rc.body.entries[0].buyer_name, 'Dana Test');
    assert.strictEqual(rc.body.entries[0].level, 'dealer');
    assert.strictEqual(Number(rc.body.entries[0].rate_per_1000), 30);
    assert.strictEqual(Number(rc.body.entries[0].amount), 1.47);
  });
  await icheck('v1.5: dealer Alice gives Tk100 balance to her retailer downline Dana', async () => {
    const r = await call('alice', '/api/transfer', { method: 'POST', body: JSON.stringify({ to_user_id: danaId, amount: 100 }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.strictEqual(Number((await v15User('01811111111')).balance), 652.28); // 752.28 - 100
    assert.strictEqual(Number((await v15User('01844444444')).balance), 1071.1); // 971.10 + 100
  });
  await icheck('v1.5: retailer Bob cannot give balance UP to dealer Alice (403)', async () => {
    const r = await call('bob', '/api/transfer', { method: 'POST', body: JSON.stringify({ to_user_id: aliceId, amount: 10 }) });
    assert.strictEqual(r.status, 403);
    assert.strictEqual(Number((await v15User('01822222222')).balance), 523.05);
  });
  await icheck('v1.5: a plain customer (Eve) can neither create downline nor transfer', async () => {
    const reg = await call(null, '/api/register', { method: 'POST', body: JSON.stringify({ name: 'Eve Test', phone: '01855555555', pin: '5555', signup_method: 'bKash', signup_trxid: 'FEEEVE123' }) });
    assert.strictEqual(reg.status, 200);
    const list = await call('admin', '/api/admin/accounts?status=pending');
    const eve = list.body.find((a) => a.phone === '01855555555');
    const ok = await call('admin', '/api/admin/accounts/' + eve.id + '/approve', { method: 'POST' });
    assert.strictEqual(ok.status, 200);
    const login = await call('eve', '/api/login', { method: 'POST', body: JSON.stringify({ identifier: '01855555555', pin: '5555' }) });
    assert.strictEqual(login.status, 200);
    assert.strictEqual(login.body.user.role, 'customer');
    const c1 = await call('eve', '/api/downline', { method: 'POST', body: JSON.stringify({ name: 'X Test', phone: '01888888888', pin: '8888', level: 'retailer' }) });
    assert.strictEqual(c1.status, 403);
    const c2 = await call('eve', '/api/transfer', { method: 'POST', body: JSON.stringify({ to_user_id: bobId, amount: 10 }) });
    assert.strictEqual(c2.status, 403);
  });
  await icheck('v1.5: retailer Bob CAN give balance DOWN to customer Eve; admin can give to anyone', async () => {
    const eve = await v15User('01855555555');
    const r1 = await call('bob', '/api/transfer', { method: 'POST', body: JSON.stringify({ to_user_id: eve.id, amount: 50 }) });
    assert.strictEqual(r1.status, 200, JSON.stringify(r1.body));
    assert.strictEqual(Number((await v15User('01822222222')).balance), 473.05); // 523.05 - 50
    assert.strictEqual(Number((await v15User('01855555555')).balance), 50);
    // The admin wallet is Tk0 in this test DB — top it up first, then the
    // admin can give balance to anyone below them.
    const users = await call('admin', '/api/admin/users');
    const admin = users.body.find((u) => u.role === 'admin');
    const top = await call('admin', '/api/admin/users/' + admin.id + '/balance', { method: 'POST', body: JSON.stringify({ amount: 1000, note: 'test top-up' }) });
    assert.strictEqual(top.status, 200, JSON.stringify(top.body));
    const r2 = await call('admin', '/api/transfer', { method: 'POST', body: JSON.stringify({ to_user_id: eve.id, amount: 20 }) });
    assert.strictEqual(r2.status, 200, JSON.stringify(r2.body));
    assert.strictEqual(Number((await v15User('01855555555')).balance), 70);
  });
  await icheck('v1.5: drive offers carry operator logos (Grameenphone / Robi / Banglalink); admin can change an offer operator', async () => {
    const pub = await call(null, '/api/public');
    const byTitle = Object.fromEntries(pub.body.offers.map((o) => [o.title, o]));
    assert.strictEqual(byTitle['Drive Pack 5GB'].operator, 'Grameenphone');
    assert.strictEqual(byTitle['Drive Combo 10GB + 200 Min'].operator, 'Robi');
    assert.strictEqual(byTitle['Drive Special 20GB'].operator, 'Banglalink');
    const up = await call('admin', '/api/admin/offers/' + byTitle['Drive Pack 5GB'].id, { method: 'PUT', body: JSON.stringify({ operator: 'Airtel' }) });
    assert.strictEqual(up.status, 200, JSON.stringify(up.body));
    assert.strictEqual(up.body.offer.operator, 'Airtel');
    const pub2 = await call(null, '/api/public');
    assert.strictEqual(pub2.body.offers.find((o) => o.title === 'Drive Pack 5GB').operator, 'Airtel');
    const back = await call('admin', '/api/admin/offers/' + byTitle['Drive Pack 5GB'].id, { method: 'PUT', body: JSON.stringify({ operator: 'Grameenphone' }) });
    assert.strictEqual(back.status, 200);
    const js = (await callRaw(null, '/app.js')).buf.toString();
    assert.ok(js.includes('function opLogo'), 'opLogo helper missing');
    assert.ok(js.includes('function offerCard'), 'offerCard missing');
    assert.ok(js.includes('opLogo(o.operator)'), 'offer cards do not render the operator logo');
  });
  await icheck('v1.5: About page shows version 1.5.0; sw cache is digital-recharge-v1.5.0; admin panel has level select + rates + downline UI', async () => {
    const js = (await callRaw(null, '/app.js')).buf.toString();
    assert.ok(js.includes('version 1.5.0'), 'About version not bumped to 1.5.0');
    assert.ok(js.includes('function openDownline'), 'openDownline missing');
    assert.ok(js.includes('function doCreateDownline'), 'doCreateDownline missing');
    assert.ok(js.includes('function giveBalance'), 'giveBalance missing');
    assert.ok(js.includes('id="lvl-'), 'admin Users tab level select missing');
    assert.ok(js.includes('Set level'), 'Set level button missing');
    assert.ok(js.includes('rate_retailer'), 'commission rates fields missing from Settings');
    assert.ok(js.includes('reseller-commissions'), 'reseller commissions view missing');
    const sw = (await callRaw(null, '/sw.js')).buf.toString();
    assert.ok(sw.includes('digital-recharge-v1.5.0'), 'sw cache not bumped to 1.5.0');
  });

  server.close();
  await pool.end();
}

(async () => {
  await integration();
  console.log(`\n${passed} passed, ${failed} failed.`);
  process.exit(failed ? 1 : 0);
})();
