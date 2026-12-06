// DK Top Service — tests
// Pure-logic tests always run. Integration tests run only when
// DATABASE_URL is set (they use a dedicated test database and a
// TEST admin PIN from the environment — never the real admin PIN).
// Usage:  DATABASE_URL=postgresql://.../dk_top_service_test ADMIN_PIN=1234 node test.js
const assert = require('assert');
const { calcCommission, calcWithdraw, calcDepositBonus, makeReferralCode, dhakaDate, OPERATORS, OFFER_TYPES } = require('./server');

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
check('withdraw: 1000 -> charge 50, net 950', () => assert.deepStrictEqual(calcWithdraw(1000), { charge: 50, net: 950 }));
check('withdraw: 500 -> charge 25, net 475', () => assert.deepStrictEqual(calcWithdraw(500), { charge: 25, net: 475 }));
check('withdraw: 999 -> charge 49.95, net 949.05', () => assert.deepStrictEqual(calcWithdraw(999), { charge: 49.95, net: 949.05 }));
check('deposit bonus: 1000 -> 20', () => assert.strictEqual(calcDepositBonus(1000), 20));
check('deposit bonus: 5000 -> 20 (once per deposit)', () => assert.strictEqual(calcDepositBonus(5000), 20));
check('deposit bonus: 999 -> 0', () => assert.strictEqual(calcDepositBonus(999), 0));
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

async function integration() {
  if (!process.env.DATABASE_URL) {
    console.log('\nIntegration tests skipped: DATABASE_URL not set.');
    return;
  }
  console.log('\nIntegration tests (live DB):');
  const { app, pool, initDb } = require('./server');
  // Clean slate for the TEST database only.
  await pool.query('DROP TABLE IF EXISTS commission_log, transactions, withdrawals, orders, deposits, offers, sessions, settings, users CASCADE');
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
  async function icheck(name, fn) {
    try { await fn(); passed++; console.log('  PASS', name); }
    catch (e) { failed++; console.log('  FAIL', name, '—', e.message); }
  }

  await icheck('health endpoint', async () => {
    const r = await call(null, '/api/health');
    assert.strictEqual(r.status, 200); assert.strictEqual(r.body.ok, true);
  });
  await icheck('public offers seeded (13)', async () => {
    const r = await call(null, '/api/public');
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.body.offers.length, 13);
    assert.strictEqual(r.body.rules.daily_commission, '1%');
    assert.strictEqual(r.body.contact_phone, '01833990407');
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
  let refCode;
  await icheck('customer registers by phone + PIN', async () => {
    const r = await call('alice', '/api/register', { method: 'POST', body: JSON.stringify({ name: 'Alice Test', phone: '01811111111', pin: '1111' }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.strictEqual(r.body.user.role, 'customer');
    refCode = r.body.user.referral_code;
    assert.ok(refCode && refCode.length === 6);
  });
  await icheck('referral: new user via link gets Tk20 bonus', async () => {
    const r = await call('bob', '/api/register', { method: 'POST', body: JSON.stringify({ name: 'Bob Test', phone: '01822222222', pin: '2222', ref: refCode }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.strictEqual(Number(r.body.user.balance), 20);
  });
  await icheck('duplicate phone rejected (409)', async () => {
    const r = await call(null, '/api/register', { method: 'POST', body: JSON.stringify({ name: 'Alice 2', phone: '01811111111', pin: '1111' }) });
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
  await icheck('admin approves deposit: Tk1000 + Tk20 bonus + Tk10.20 first-day commission', async () => {
    const r = await call('admin', '/api/admin/deposits/' + depId + '/approve', { method: 'POST' });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.strictEqual(r.body.bonus, 20);
    // First wallet load of the day also credits 1% daily commission on 1020.
    const w = await call('alice', '/api/wallet');
    assert.strictEqual(Number(w.body.balance), 1030.2);
  });
  await icheck('customer orders 10GB Weekly (Tk149) — deducted at order', async () => {
    const pub = await call(null, '/api/public');
    const offer = pub.body.offers.find((o) => o.title === '10GB Weekly');
    const r = await call('alice', '/api/orders', { method: 'POST', body: JSON.stringify({ offer_id: offer.id, operator: 'Grameenphone', target_number: '01811111111' }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    const w = await call('alice', '/api/wallet');
    assert.strictEqual(Number(w.body.balance), 1030.2 - 149);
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
    // Alice balance is 881.20 after the flows above. Force a fresh day by
    // deleting today's log row, then a wallet load accrues 1% (8.81).
    await pool.query("DELETE FROM commission_log WHERE user_id = (SELECT id FROM users WHERE phone='01811111111')");
    const first = await call('alice', '/api/wallet');
    assert.strictEqual(Number(first.body.balance), 890.01);
    // Second call same day: no double credit.
    const again = await call('alice', '/api/wallet');
    assert.strictEqual(Number(again.body.balance), 890.01);
  });
  await icheck('admin promotes Alice to moderator', async () => {
    const users = await call('admin', '/api/admin/users');
    const alice = users.body.find((u) => u.phone === '01811111111');
    const r = await call('admin', '/api/admin/users/' + alice.id + '/role', { method: 'POST', body: JSON.stringify({ role: 'moderator' }) });
    assert.strictEqual(r.status, 200);
  });
  await icheck('moderator CAN approve deposits and manage offers', async () => {
    const r = await call('bob', '/api/deposits', { method: 'POST', body: JSON.stringify({ method: 'Nagad', amount: 200, trxid: 'TESTTX200B' }) });
    assert.strictEqual(r.status, 200);
    const ok = await call('alice', '/api/admin/deposits/' + r.body.id + '/approve', { method: 'POST' });
    assert.strictEqual(ok.status, 200, JSON.stringify(ok.body));
    const offer = await call('alice', '/api/admin/offers', { method: 'POST', body: JSON.stringify({ operator: 'Robi', type: 'drive', title: 'Test Drive', price: 99, validity_days: 3, details: 'test' }) });
    assert.strictEqual(offer.status, 200, JSON.stringify(offer.body));
    const del = await call('alice', '/api/admin/offers/' + offer.body.id, { method: 'DELETE' });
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

  server.close();
  await pool.end();
}

(async () => {
  await integration();
  console.log(`\n${passed} passed, ${failed} failed.`);
  process.exit(failed ? 1 : 0);
})();
