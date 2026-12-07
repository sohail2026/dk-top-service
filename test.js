// Digital Recharge — tests (v1.6.4)
// Pure-logic tests always run. Integration tests run only when
// DATABASE_URL is set (they use a dedicated test database and a
// TEST admin PIN from the environment — never the real admin PIN).
// Usage:  DATABASE_URL=postgresql://.../dk_top_service_test ADMIN_PIN=1234 node test.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { calcCommission, calcCommissionBase, calcWithdraw, calcInstantBonus, canCreateDownline, canTransfer, makeReferralCode, dhakaDate, OPERATORS, OFFER_TYPES, SIGNUP_FEE, REFERRAL_BONUS, RESELLER_LEVELS, LEVEL_RANK, LEVEL_FEES, LEVEL_LABELS, DAILY_COMMISSION_RATE, INSTANT_BONUS_RATE, WITHDRAW_CHARGE_RATE, MIN_WITHDRAW, DEFAULT_TICKER_EN, DEFAULT_TICKER_BN, DEFAULT_ABOUT_EN, DEFAULT_ABOUT_BN, DEFAULT_NOTICE_EN, DEFAULT_NOTICE_BN, OLD_ABOUT_EN, OLD_ABOUT_BN, downlineCharge, UPGRADE_FEES, DOWNLINE_DISCOUNT } = require('./server');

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
check('commission: custom rate 2% of 1000 = 20 (admin-editable rate)', () => assert.strictEqual(calcCommission(1000, 0.02), 20));
check('commission: custom rate 0% = 0', () => assert.strictEqual(calcCommission(1000, 0), 0));
check('commission base: referral bonus is exempt (1000 total, 20 bonus -> base 980)', () => assert.strictEqual(calcCommissionBase(1000, 20), 980));
check('commission base: all-bonus balance -> base 0', () => assert.strictEqual(calcCommissionBase(20, 20), 0));
check('commission base: no bonus -> base = balance', () => assert.strictEqual(calcCommissionBase(1000, 0), 1000));
check('commission on exempt base: 1% of 980 = 9.8', () => assert.strictEqual(calcCommission(calcCommissionBase(1000, 20)), 9.8));
check('withdraw: 1000 -> charge 50, net 950', () => assert.deepStrictEqual(calcWithdraw(1000), { charge: 50, net: 950 }));
check('withdraw: 500 -> charge 25, net 475', () => assert.deepStrictEqual(calcWithdraw(500), { charge: 25, net: 475 }));
check('withdraw: 999 -> charge 49.95, net 949.05', () => assert.deepStrictEqual(calcWithdraw(999), { charge: 49.95, net: 949.05 }));
check('withdraw: custom rate 10% of 1000 -> charge 100, net 900', () => assert.deepStrictEqual(calcWithdraw(1000, 0.1), { charge: 100, net: 900 }));
check('withdraw: custom rate 0% -> no charge', () => assert.deepStrictEqual(calcWithdraw(1000, 0), { charge: 0, net: 1000 }));
check('instant bonus: 1% of 1000 = 10', () => assert.strictEqual(calcInstantBonus(1000), 10));
check('instant bonus: 1% of 5000 = 50', () => assert.strictEqual(calcInstantBonus(5000), 50));
check('instant bonus: 1% of 99 = 0.99', () => assert.strictEqual(calcInstantBonus(99), 0.99));
check('instant bonus: 0 -> 0', () => assert.strictEqual(calcInstantBonus(0), 0));
check('instant bonus: custom rate 2% of 1000 = 20', () => assert.strictEqual(calcInstantBonus(1000, 0.02), 20));
check('default rates: daily 1%, instant 1%, withdraw charge 5%, min withdraw 500', () => {
  assert.strictEqual(DAILY_COMMISSION_RATE, 0.01);
  assert.strictEqual(INSTANT_BONUS_RATE, 0.01);
  assert.strictEqual(WITHDRAW_CHARGE_RATE, 0.05);
  assert.strictEqual(MIN_WITHDRAW, 500);
});
check('referral bonus is Tk20 (to the referrer)', () => assert.strictEqual(REFERRAL_BONUS, 20));
check('signup fee constant is Tk299 (House max level fee)', () => assert.strictEqual(SIGNUP_FEE, 299));
check('v1.6 level fees: Retailer 199, DGM 249, House 299', () => assert.deepStrictEqual(LEVEL_FEES, { retailer: 199, dgm: 249, house: 299 }));
check('v1.6 level labels are BIG CAPITAL letters', () => assert.deepStrictEqual(LEVEL_LABELS, { retailer: 'RETAILER', dgm: 'DGM', house: 'HOUSE', moderator: 'MODERATOR' }));
check('v1.6 reseller levels are retailer/dgm/house only (no customer, no dealer)', () => {
  assert.deepStrictEqual(RESELLER_LEVELS, ['retailer', 'dgm', 'house']);
  assert.ok(!RESELLER_LEVELS.includes('customer') && !RESELLER_LEVELS.includes('dealer'));
});
check('level ranks: admin > house > dgm > retailer > moderator', () => {
  assert.ok(LEVEL_RANK.admin > LEVEL_RANK.house && LEVEL_RANK.house > LEVEL_RANK.dgm && LEVEL_RANK.dgm > LEVEL_RANK.retailer && LEVEL_RANK.retailer > LEVEL_RANK.moderator);
  assert.strictEqual(LEVEL_RANK.moderator, 0);
});
check('canCreateDownline v1.6: house->dgm/retailer yes, house->house no; dgm->retailer yes', () => {
  assert.strictEqual(canCreateDownline('house', 'dgm'), true);
  assert.strictEqual(canCreateDownline('house', 'retailer'), true);
  assert.strictEqual(canCreateDownline('house', 'house'), false);
  assert.strictEqual(canCreateDownline('house', 'admin'), false);
  assert.strictEqual(canCreateDownline('dgm', 'retailer'), true);
  assert.strictEqual(canCreateDownline('dgm', 'dgm'), false);
  assert.strictEqual(canCreateDownline('retailer', 'retailer'), false);
});
check('canCreateDownline v1.6: moderator (staff) can create retailer/dgm/house; customer/dealer cannot', () => {
  assert.strictEqual(canCreateDownline('moderator', 'retailer'), true);
  assert.strictEqual(canCreateDownline('moderator', 'dgm'), true);
  assert.strictEqual(canCreateDownline('moderator', 'house'), true);
  assert.strictEqual(canCreateDownline('customer', 'retailer'), false);
  assert.strictEqual(canCreateDownline('dealer', 'retailer'), false);
  assert.strictEqual(canCreateDownline('admin', 'house'), true);
});
check('canTransfer v1.6: upper -> lower yes, same/lower -> no, moderator never, dealer is not a level', () => {
  assert.strictEqual(canTransfer('house', 'dgm'), true);
  assert.strictEqual(canTransfer('dgm', 'retailer'), true);
  assert.strictEqual(canTransfer('admin', 'house'), true);
  assert.strictEqual(canTransfer('retailer', 'retailer'), false);
  assert.strictEqual(canTransfer('retailer', 'house'), false);
  assert.strictEqual(canTransfer('dealer', 'retailer'), false);
  assert.strictEqual(canTransfer('moderator', 'retailer'), false);
  assert.strictEqual(canTransfer('house', 'moderator'), false);
});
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
check('offer types cover recharge/internet/sms/minute/drive/combo/callrate', () => {
  for (const o of ['recharge', 'internet', 'sms', 'minute', 'drive', 'combo', 'callrate']) assert.ok(OFFER_TYPES.includes(o));
});
check('default ticker mentions our rules (1%, ৳20)', () => {
  assert.ok(DEFAULT_TICKER_EN.includes('1%') && DEFAULT_TICKER_EN.includes('৳20'));
  assert.ok(DEFAULT_TICKER_BN.includes('১%') && DEFAULT_TICKER_BN.includes('৳২০'));
});
check('default About text is set in both languages', () => {
  assert.ok(DEFAULT_ABOUT_EN.length > 10 && DEFAULT_ABOUT_BN.length > 10);
});
check('v1.6.4 downline charge: fee minus Tk20 (retailer 179, dgm 229, house 279); moderator/admin free', () => {
  assert.strictEqual(DOWNLINE_DISCOUNT, 20);
  assert.strictEqual(downlineCharge('house', 199), 179);
  assert.strictEqual(downlineCharge('house', 249), 229);
  assert.strictEqual(downlineCharge('dgm', 199), 179);
  assert.strictEqual(downlineCharge('dgm', 299), 279);
  assert.strictEqual(downlineCharge('moderator', 299), 0);
  assert.strictEqual(downlineCharge('admin', 299), 0);
  assert.strictEqual(downlineCharge('house', 10), 0); // never negative
});
check('v1.6.4 upgrade fees are fixed by target level: to DGM 99, to House 199', () => {
  assert.deepStrictEqual(UPGRADE_FEES, { dgm: 99, house: 199 });
});
check('v1.6.4 About carries the demo intro + rules 1-4 in both languages, WITHOUT the flat-299 fee line', () => {
  assert.ok(DEFAULT_ABOUT_BN.includes('সহজ ও নির্ভরযোগ্য'));
  assert.ok(DEFAULT_ABOUT_BN.includes('আমাদের নিয়মাবলী'));
  assert.ok(DEFAULT_ABOUT_BN.includes('ডেইলি কমিশন') && DEFAULT_ABOUT_BN.includes('ইনস্ট্যান্ট বোনাস') && DEFAULT_ABOUT_BN.includes('রেফার বোনাস') && DEFAULT_ABOUT_BN.includes('ক্যাশ আউট'));
  assert.ok(!DEFAULT_ABOUT_BN.includes('৳২৯৯ ফি') && !DEFAULT_ABOUT_BN.includes('৳২৯৯ জমা'));
  assert.ok(DEFAULT_ABOUT_EN.includes('simple and reliable'));
  assert.ok(DEFAULT_ABOUT_EN.includes('Our rules'));
  assert.ok(DEFAULT_ABOUT_EN.includes('Daily commission') && DEFAULT_ABOUT_EN.includes('Instant bonus') && DEFAULT_ABOUT_EN.includes('Referral bonus') && DEFAULT_ABOUT_EN.includes('Cash out'));
  assert.ok(!DEFAULT_ABOUT_EN.includes('Tk299 fee') && !DEFAULT_ABOUT_EN.includes('flat Tk299'));
  assert.notStrictEqual(DEFAULT_ABOUT_EN, OLD_ABOUT_EN);
  assert.notStrictEqual(DEFAULT_ABOUT_BN, OLD_ABOUT_BN);
});
check('v1.6.4 English notice is non-empty and matches the Bangla rules (tiered fees, 1%, ৳20)', () => {
  assert.ok(DEFAULT_NOTICE_EN.trim().length > 50);
  assert.ok(DEFAULT_NOTICE_EN.includes('RETAILER Tk199') && DEFAULT_NOTICE_EN.includes('DGM Tk249') && DEFAULT_NOTICE_EN.includes('HOUSE Tk299'));
  assert.ok(DEFAULT_NOTICE_BN.includes('RETAILER ৳১৯৯'));
});

async function integration() {
  if (!process.env.DATABASE_URL) {
    console.log('\nIntegration tests skipped: DATABASE_URL not set.');
    return;
  }
  console.log('\nIntegration tests (live DB):');
  const { app, pool, initDb } = require('./server');
  // Clean slate for the TEST database only.
  await pool.query('DROP TABLE IF EXISTS commission_log, transactions, withdrawals, orders, deposits, offers, sessions, settings, users, signup_payments, fund_entries, payout_entries, services, reseller_commissions, banners, helpline_messages, kyc_requests, level_upgrades CASCADE');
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
  async function userByPhone(phone) {
    const users = await call('admin', '/api/admin/users');
    const u = users.body.find((x) => x.phone === phone);
    assert.ok(u, 'user not found: ' + phone);
    return u;
  }

  await icheck('health endpoint', async () => {
    const r = await call(null, '/api/health');
    assert.strictEqual(r.status, 200); assert.strictEqual(r.body.ok, true);
  });
  await icheck('v1.6: public offers are the new 168-offer catalogue (150 list + 9 video/drive)', async () => {
    const r = await call(null, '/api/public');
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.body.offers.length, 168);
    const byType = {};
    for (const o of r.body.offers) byType[o.type] = (byType[o.type] || 0) + 1;
    assert.deepStrictEqual(byType, { combo: 77, minute: 34, internet: 45, callrate: 3, drive: 9 });
    // The old test offers are gone — every offer was replaced.
    for (const old of ['10GB Weekly', '3GB Daily Pack', 'Unlimited', '2', 're', 'Drive Pack 5GB', 'Drive Combo 10GB + 200 Min', 'Drive Special 20GB']) {
      assert.ok(!r.body.offers.some((o) => o.title === old), 'old offer still present: ' + old);
    }
    // Duplicates from the owner list are kept (150 rows total).
    assert.strictEqual(r.body.offers.filter((o) => o.operator === 'Grameenphone' && o.title === '৩০০ মিনিট' && o.price === 238).length, 2);
    assert.strictEqual(r.body.offers.filter((o) => o.operator === 'Airtel' && o.title === '৫০০/১৫' && o.price === 448).length, 2);
    assert.strictEqual(r.body.offers.filter((o) => o.operator === 'Grameenphone' && o.title === '২০০ মিনিট' && o.price === 175).length, 2);
    // Offer text is kept EXACTLY as written (no GB/minute interpretation).
    assert.ok(r.body.offers.some((o) => o.title === '৫০/৫০০'));
    assert.ok(r.body.offers.some((o) => o.title === '১৫ mbps'));
    // All 150 list offers are 30-day validity.
    for (const o of r.body.offers.filter((x) => ['combo', 'internet', 'drive'].includes(x.type))) {
      assert.strictEqual(o.validity_days, 30, o.title + ' is not 30 days');
    }
  });
  await icheck('v1.6: Drive has the 9 minute packs with correct operators', async () => {
    const r = await call(null, '/api/public');
    const drive = r.body.offers.filter((o) => o.type === 'drive');
    assert.strictEqual(drive.length, 9);
    const byKey = {};
    for (const o of drive) byKey[o.title + '|' + o.price] = o.operator;
    assert.strictEqual(byKey['100 MIN (GIFT)|86.45'], 'Banglalink');
    assert.strictEqual(byKey['100 MIN (GIFT)|100.1'], 'Robi');
    assert.strictEqual(byKey['150 MIN (GIFT)|130.13'], 'Grameenphone');
    assert.strictEqual(byKey['200 MIN (GIFT)|145.6'], 'Banglalink');
    assert.strictEqual(byKey['150 MIN|153.79'], 'Robi');
    assert.strictEqual(byKey['180 MIN|153.79'], 'Banglalink');
    assert.strictEqual(byKey['200 MIN (GIFT)|164.71'], 'Grameenphone');
    assert.strictEqual(byKey['200 MIN (GIFT)|172.9'], 'Robi');
    assert.strictEqual(byKey['300 MIN|172.9'], 'Banglalink');
  });
  await icheck('v1.6: Packages tabs — Voice minute packs + callRate per-second packs from the video', async () => {
    const r = await call(null, '/api/public');
    const byKey = {};
    for (const o of r.body.offers.filter((x) => x.type === 'minute' || x.type === 'callrate')) byKey[o.title] = o;
    assert.strictEqual(byKey['TK19 20MIN 24Hours'].operator, 'Robi');
    assert.strictEqual(byKey['TK19 20MIN 24Hours'].price, 17.29);
    assert.strictEqual(byKey['TK19 25Min 24Hours'].operator, 'Banglalink');
    assert.strictEqual(byKey['TK21 30Min 7Day'].operator, 'Banglalink');
    assert.strictEqual(byKey['29Tk 45Minute 1Day'].operator, 'Grameenphone');
    assert.strictEqual(byKey['60 P/Minutes'].operator, 'Teletalk');
    assert.strictEqual(byKey['29Tk 45Minute 3Day'].operator, 'Teletalk');
    assert.strictEqual(byKey['TK24 1Paisa/Second 30Days'].operator, 'Banglalink');
    assert.strictEqual(byKey['TK24 1Paisa/Second 30Days'].price, 21.84);
    assert.strictEqual(byKey['34Tk 1Poisha/Second 2Days'].operator, 'Grameenphone');
    assert.strictEqual(byKey['Tk34 1P/S 3Days'].operator, 'Banglalink');
    assert.strictEqual(r.body.offers.filter((o) => o.type === 'callrate').length, 3);
  });
  await icheck('v1.6: public rules are OUR rules + level fees; no reseller commission, no flat signup fee', async () => {
    const r = await call(null, '/api/public');
    assert.strictEqual(r.body.version, '1.6.4');
    assert.strictEqual(r.body.rules.daily_commission, '1%');
    assert.strictEqual(r.body.rules.referral_bonus, 20);
    assert.strictEqual(r.body.rules.referral_bonus_to, 'referrer');
    assert.strictEqual(r.body.rules.instant_bonus, '1% on every approved deposit');
    assert.deepStrictEqual(r.body.rules.level_fees, { retailer: 199, dgm: 249, house: 299 });
    assert.strictEqual(r.body.rules.min_withdraw, 500);
    assert.strictEqual(r.body.rules.withdraw_charge, '5%');
    assert.strictEqual(r.body.rules.signup_fee, undefined);
    assert.strictEqual(r.body.rules.reseller_commission_per_1000, undefined);
    assert.strictEqual(r.body.contact_phone, '01833990407');
    assert.strictEqual(r.body.payment_number, '01833990497');
    assert.strictEqual(r.body.services.length, 6);
    assert.ok(r.body.services.some((s) => s.key === 'recharge'));
    assert.ok(r.body.services.some((s) => s.key === 'bill'));
    assert.ok(r.body.notice && r.body.notice.en.includes('RETAILER Tk199'));
    assert.deepStrictEqual(r.body.banners, []);
    assert.ok(r.body.ticker && r.body.ticker.en.includes('1%'));
    assert.ok(r.body.about && r.body.about.en.length > 10);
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
  let refCode, aliceId, bobId, danaId, eveId;
  await icheck('register without level-fee TrxID rejected (400)', async () => {
    const r = await call(null, '/api/register', { method: 'POST', body: JSON.stringify({ name: 'Alice Test', phone: '01811111111', pin: '1111' }) });
    assert.strictEqual(r.status, 400);
  });
  await icheck('register with an invalid level rejected (400)', async () => {
    const r = await call(null, '/api/register', { method: 'POST', body: JSON.stringify({ name: 'Alice Test', phone: '01811111111', pin: '1111', level: 'customer', signup_method: 'bKash', signup_trxid: 'FEEALICE1' }) });
    assert.strictEqual(r.status, 400);
  });
  await icheck('retailer registers with Tk199 level fee -> pending, no login yet', async () => {
    const r = await call(null, '/api/register', { method: 'POST', body: JSON.stringify({ name: 'Alice Test', phone: '01811111111', pin: '1111', signup_method: 'bKash', signup_trxid: 'FEEALICE1' }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.strictEqual(r.body.pending, true);
    assert.strictEqual(r.body.level, 'retailer');
    assert.strictEqual(r.body.fee, 199);
    assert.strictEqual(r.body.user, undefined);
  });
  await icheck('pending account cannot log in (403)', async () => {
    const r = await call(null, '/api/login', { method: 'POST', body: JSON.stringify({ identifier: '01811111111', pin: '1111' }) });
    assert.strictEqual(r.status, 403);
  });
  await icheck('admin sees pending account with Tk199 fee TrxID + RETAILER level', async () => {
    const list = await call('admin', '/api/admin/accounts?status=pending');
    assert.strictEqual(list.status, 200);
    assert.strictEqual(list.body.length, 1);
    assert.strictEqual(list.body[0].signup_trxid, 'FEEALICE1');
    assert.strictEqual(Number(list.body[0].fee_amount), 199);
    assert.strictEqual(list.body[0].role, 'retailer');
    aliceId = list.body[0].id;
  });
  await icheck('admin approves Alice; no referrer so no referral paid', async () => {
    const r = await call('admin', '/api/admin/accounts/' + aliceId + '/approve', { method: 'POST' });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.strictEqual(r.body.referral_paid, 0);
  });
  await icheck('approved Alice can log in as RETAILER; her referral code is on her profile', async () => {
    const r = await call('alice', '/api/login', { method: 'POST', body: JSON.stringify({ identifier: '01811111111', pin: '1111' }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.strictEqual(r.body.user.role, 'retailer');
    assert.strictEqual(r.body.user.status, 'approved');
    refCode = r.body.user.referral_code;
    assert.ok(refCode && refCode.length === 6);
  });
  await icheck('Bob registers via Alice link -> pending; new user gets NOTHING', async () => {
    const r = await call(null, '/api/register', { method: 'POST', body: JSON.stringify({ name: 'Bob Test', phone: '01822222222', pin: '2222', ref: refCode, signup_method: 'Nagad', signup_trxid: 'FEEBOB123' }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.strictEqual(r.body.pending, true);
    assert.strictEqual(r.body.fee, 199);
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
  await icheck('retailer submits Tk1000 deposit with TrxID', async () => {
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
  await icheck('retailer orders GP 200-minute pack (Tk175) — deducted at order, goes to separate fund', async () => {
    const pub = await call(null, '/api/public');
    const offer = pub.body.offers.find((o) => o.operator === 'Grameenphone' && o.title === '২০০ মিনিট' && o.price === 175);
    assert.ok(offer, 'test offer GP 200 min Tk175 missing');
    const r = await call('alice', '/api/orders', { method: 'POST', body: JSON.stringify({ offer_id: offer.id, operator: 'Grameenphone', target_number: '01811111111' }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    const w = await call('alice', '/api/wallet');
    assert.strictEqual(Math.round(Number(w.body.balance) * 100) / 100, 865.1);
    const fund = await call('admin', '/api/admin/fund');
    assert.strictEqual(Number(fund.body.total), 175);
    assert.strictEqual(fund.body.entries.length, 1);
  });
  await icheck('order with insufficient balance rejected (402)', async () => {
    const pub = await call(null, '/api/public');
    const offer = pub.body.offers.find((o) => o.operator === 'Grameenphone' && o.title === '২০০ মিনিট' && o.price === 175);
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
    // Alice balance is 865.10 after the flows above (20 of it is exempt
    // referral bonus). Force a fresh day by deleting today's log row,
    // then a wallet load accrues 1% of the commissionable base 845.10.
    await pool.query("DELETE FROM commission_log WHERE user_id = (SELECT id FROM users WHERE phone='01811111111')");
    const first = await call('alice', '/api/wallet');
    assert.strictEqual(Number(first.body.balance), 873.55);
    // Second call same day: no double credit.
    const again = await call('alice', '/api/wallet');
    assert.strictEqual(Number(again.body.balance), 873.55);
  });
  await icheck('separate fund still holds Tk175 after order completed', async () => {
    const fund = await call('admin', '/api/admin/fund');
    assert.strictEqual(Number(fund.body.total), 175);
    assert.strictEqual(Number(fund.body.fund_in_total), 175);
  });
  await icheck('v1.2: admin cannot buy an offer (403)', async () => {
    const pub = await call(null, '/api/public');
    const offer = pub.body.offers.find((o) => o.operator === 'Grameenphone' && o.title === '২০০ মিনিট' && o.price === 175);
    const r = await call('admin', '/api/orders', { method: 'POST', body: JSON.stringify({ offer_id: offer.id, operator: 'Grameenphone', target_number: '01811111111' }) });
    assert.strictEqual(r.status, 403, JSON.stringify(r.body));
  });
  await icheck('v1.2: custom recharge Tk100 — deducted, Fund IN +100, Fund OUT unchanged until complete', async () => {
    const before = await call('admin', '/api/admin/fund');
    assert.strictEqual(Number(before.body.fund_out_total), 175); // 200-min completion already paid out
    const r = await call('alice', '/api/orders/custom', { method: 'POST', body: JSON.stringify({ operator: 'Robi', target_number: '01899999999', amount: 100 }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    const w = await call('alice', '/api/wallet');
    assert.strictEqual(Math.round(Number(w.body.balance) * 100) / 100, 773.55);
    const fund = await call('admin', '/api/admin/fund');
    assert.strictEqual(Number(fund.body.fund_in_total), 275);
    assert.strictEqual(Number(fund.body.fund_out_total), 175);
    const list = await call('admin', '/api/admin/orders?status=pending');
    const mine = list.body.find((o) => o.id === r.body.id);
    assert.strictEqual(mine.order_kind, 'custom_recharge');
    const done = await call('admin', '/api/admin/orders/' + r.body.id + '/complete', { method: 'POST' });
    assert.strictEqual(done.status, 200);
    const after = await call('admin', '/api/admin/fund');
    assert.strictEqual(Number(after.body.fund_out_total), 275); // completion pays out Tk100
  });
  await icheck('v1.2: custom recharge below Tk20 rejected (400)', async () => {
    const r = await call('alice', '/api/orders/custom', { method: 'POST', body: JSON.stringify({ operator: 'Robi', target_number: '01899999999', amount: 10 }) });
    assert.strictEqual(r.status, 400);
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
    assert.strictEqual(Number(fund.body.fund_in_total), 395);
    const done = await call('admin', '/api/admin/orders/' + r.body.id + '/complete', { method: 'POST' });
    assert.strictEqual(done.status, 200);
    const after = await call('admin', '/api/admin/fund');
    assert.strictEqual(Number(after.body.fund_out_total), 395);
  });
  await icheck('v1.2: bill payment rejects bad type/month/account (400)', async () => {
    const r1 = await call('bob', '/api/orders/bill', { method: 'POST', body: JSON.stringify({ bill_type: 'x', bill_month: '2026-12', account_number: '1234567890', amount: 50 }) });
    assert.strictEqual(r1.status, 400);
    const r2 = await call('bob', '/api/orders/bill', { method: 'POST', body: JSON.stringify({ bill_type: 'postpaid', bill_month: 'Dec', account_number: '1234567890', amount: 50 }) });
    assert.strictEqual(r2.status, 400);
    const r3 = await call('bob', '/api/orders/bill', { method: 'POST', body: JSON.stringify({ bill_type: 'postpaid', bill_month: '2026-12', account_number: 'ab', amount: 50 }) });
    assert.strictEqual(r3.status, 400);
  });
  await icheck('v1.2: admin overview shows single admin wallet + both funds, no reseller total', async () => {
    const ov = await call('admin', '/api/admin/overview');
    assert.strictEqual(ov.status, 200);
    // In this test DB the admin never received money, so the single admin
    // wallet is Tk0 — the field must exist and be a number.
    assert.ok(Number.isFinite(Number(ov.body.admin_balance)));
    assert.strictEqual(Number(ov.body.admin_balance), 0);
    assert.strictEqual(Number(ov.body.fund_in_total), 395);
    assert.strictEqual(Number(ov.body.fund_out_total), 395);
    assert.strictEqual(ov.body.reseller_commissions_total, undefined);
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
  await icheck('v1.2: retailer cannot manage services (403)', async () => {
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
  await icheck('PDF reports: retailer cannot download (403)', async () => {
    const month = dhakaDate().slice(0, 7);
    const r = await callRaw('bob', '/api/admin/reports/sales.pdf?month=' + month);
    assert.strictEqual(r.status, 403);
  });
  await icheck('admin promotes Alice to moderator', async () => {
    const alice = await userByPhone('01811111111');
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
    const offer = pub.body.offers.find((o) => o.operator === 'Grameenphone' && o.title === '২০০ মিনিট' && o.price === 175);
    const r = await call('alice', '/api/orders', { method: 'POST', body: JSON.stringify({ offer_id: offer.id, operator: 'Grameenphone', target_number: '01811111111' }) });
    assert.strictEqual(r.status, 403, JSON.stringify(r.body));
  });
  await icheck('v1.2: admin CAN add and delete an offer (decimal price works)', async () => {
    const offer = await call('admin', '/api/admin/offers', { method: 'POST', body: JSON.stringify({ operator: 'Robi', type: 'drive', title: 'Test Drive', price: 99.5, validity_days: 3, details: 'test' }) });
    assert.strictEqual(offer.status, 200, JSON.stringify(offer.body));
    const del = await call('admin', '/api/admin/offers/' + offer.body.id, { method: 'DELETE' });
    assert.strictEqual(del.status, 200);
  });
  await icheck('moderator CANNOT change payment number (403)', async () => {
    const r = await call('alice', '/api/admin/settings', { method: 'PUT', body: JSON.stringify({ payment_number: '01899999999' }) });
    assert.strictEqual(r.status, 403);
  });
  await icheck('moderator CANNOT adjust balances (403)', async () => {
    const bob = await userByPhone('01822222222');
    const r = await call('alice', '/api/admin/users/' + bob.id + '/balance', { method: 'POST', body: JSON.stringify({ amount: 100, note: 'test' }) });
    assert.strictEqual(r.status, 403);
  });
  await icheck('moderator CANNOT change user roles (403)', async () => {
    const bob = await userByPhone('01822222222');
    const r = await call('alice', '/api/admin/users/' + bob.id + '/role', { method: 'POST', body: JSON.stringify({ role: 'moderator' }) });
    assert.strictEqual(r.status, 403);
  });
  await icheck('admin CAN change payment number', async () => {
    const r = await call('admin', '/api/admin/settings', { method: 'PUT', body: JSON.stringify({ payment_number: '01833990497' }) });
    assert.strictEqual(r.status, 200);
    const s = await call('admin', '/api/admin/settings');
    assert.strictEqual(s.body.payment_number, '01833990497');
  });
  await icheck('retailer cannot reach admin overview (403)', async () => {
    const r = await call('bob', '/api/admin/overview');
    assert.strictEqual(r.status, 403);
  });
  await icheck('unauthenticated /api/me is 401', async () => {
    const r = await call(null, '/api/me');
    assert.strictEqual(r.status, 401);
  });
  await icheck('moderator CANNOT delete a user (403)', async () => {
    const bob = await userByPhone('01822222222');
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
  // 5.05 commission - 120 bill + 200 deposit + 2 instant), Fund IN/OUT 395.
  await icheck('v1.2.1: retailer can order an offer to their OWN number', async () => {
    const pub = await call(null, '/api/public');
    const offer = pub.body.offers.find((o) => o.operator === 'Grameenphone' && o.title === '২০০ মিনিট' && o.price === 175);
    const r = await call('bob', '/api/orders', { method: 'POST', body: JSON.stringify({ offer_id: offer.id, operator: 'Grameenphone', target_number: '01822222222' }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    const mine = await call('bob', '/api/orders');
    const o = mine.body.find((x) => x.id === r.body.id);
    assert.strictEqual(o.target_number, '01822222222');
    assert.strictEqual(o.status, 'pending');
    const w = await call('bob', '/api/wallet');
    assert.strictEqual(Number(w.body.balance), 417.05); // 592.05 - 175
    const fund = await call('admin', '/api/admin/fund');
    assert.strictEqual(Number(fund.body.fund_in_total), 570); // 395 + 175
  });
  await icheck('v1.2.1: custom recharge to OWN number works too (min Tk20)', async () => {
    const r = await call('bob', '/api/orders/custom', { method: 'POST', body: JSON.stringify({ operator: 'Robi', target_number: '01822222222', amount: 20 }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    const w = await call('bob', '/api/wallet');
    assert.strictEqual(Number(w.body.balance), 397.05); // 417.05 - 20
    const fund = await call('admin', '/api/admin/fund');
    assert.strictEqual(Number(fund.body.fund_in_total), 590); // 570 + 20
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
    assert.strictEqual(Number(fund.body.fund_in_total), 590);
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
    assert.ok(js.includes('digital-recharge-v1.6.4'), 'versioned cache name missing');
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
  await icheck('v1.6: offer migration is idempotent — re-running initDb keeps 168 offers, no duplicates; admin-added offers survive', async () => {
    await initDb();
    let rows = await pool.query('SELECT COUNT(*) AS c FROM offers');
    assert.strictEqual(Number(rows.rows[0].c), 168);
    const dup = await pool.query('SELECT title, operator, price, COUNT(*) AS c FROM offers GROUP BY title, operator, price HAVING COUNT(*) > 2');
    assert.strictEqual(dup.rows.length, 0, 'unexpected triplicate offers: ' + JSON.stringify(dup.rows));
    const add = await call('admin', '/api/admin/offers', { method: 'POST', body: JSON.stringify({ operator: 'Robi', type: 'drive', title: 'Test Survives', price: 10.5, validity_days: 30, details: 'migration test' }) });
    assert.strictEqual(add.status, 200, JSON.stringify(add.body));
    await initDb();
    rows = await pool.query('SELECT COUNT(*) AS c FROM offers');
    assert.strictEqual(Number(rows.rows[0].c), 169, 'admin-added offer was wiped by re-init');
    const del = await call('admin', '/api/admin/offers/' + add.body.id, { method: 'DELETE' });
    assert.strictEqual(del.status, 200);
    rows = await pool.query('SELECT COUNT(*) AS c FROM offers');
    assert.strictEqual(Number(rows.rows[0].c), 168);
    const flag = await pool.query("SELECT value FROM settings WHERE key = 'offers_v160_seeded'");
    assert.strictEqual(flag.rows[0].value, '1');
  });

  // ---- v1.4 Top Service design + Digital Recharge rename ----
  await icheck('v1.4: home HTML has the Top Service layout — ticker, 8 menu tiles, 2 banners, 4-item bottom nav', async () => {
    const home = await callRaw(null, '/');
    assert.strictEqual(home.status, 200);
    const html = home.buf.toString();
    assert.ok(html.includes('id="tickerTrack"'), 'ticker missing');
    const tiles = (html.match(/class="tile"/g) || []).length;
    assert.strictEqual(tiles, 8, 'expected 8 menu tiles, got ' + tiles);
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
    assert.strictEqual(tiles, 8, 'expected 8 menu tiles, got ' + tiles);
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
    assert.ok(about.includes('version 1.6.4'), 'About page version not bumped to 1.6.4');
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
  await icheck('v1.4.2: clean home + rules intact under the green theme (8 tiles, 2 banners, our 1%/৳20 rules)', async () => {
    const home = await callRaw(null, '/');
    const html = home.buf.toString();
    const tiles = (html.match(/class="tile"/g) || []).length;
    assert.strictEqual(tiles, 8, 'expected 8 menu tiles, got ' + tiles);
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

  // ---- v1.6 levels + downline + NO reseller commission ----
  // Suite-end state: Alice = moderator, balance 773.55; Bob = retailer,
  // balance 397.05; Fund IN 590, Fund OUT 395.
  await icheck('v1.6: admin promotes Bob retailer->DGM and back — immediate, no re-login', async () => {
    const bob = await userByPhone('01822222222');
    const up = await call('admin', '/api/admin/users/' + bob.id + '/role', { method: 'POST', body: JSON.stringify({ role: 'dgm' }) });
    assert.strictEqual(up.status, 200, JSON.stringify(up.body));
    const me = await call('bob', '/api/me'); // same session cookie, no fresh login
    assert.strictEqual(me.status, 200);
    assert.strictEqual(me.body.user.role, 'dgm');
    const down = await call('admin', '/api/admin/users/' + bob.id + '/role', { method: 'POST', body: JSON.stringify({ role: 'retailer' }) });
    assert.strictEqual(down.status, 200);
    const me2 = await call('bob', '/api/me');
    assert.strictEqual(me2.body.user.role, 'retailer');
  });
  await icheck('v1.6: moderator cannot set levels (403); admin/customer/dealer roles rejected (400)', async () => {
    const bob = await userByPhone('01822222222');
    const r = await call('alice', '/api/admin/users/' + bob.id + '/role', { method: 'POST', body: JSON.stringify({ role: 'dgm' }) });
    assert.strictEqual(r.status, 403);
    for (const bad of ['admin', 'customer', 'dealer']) {
      const b = await call('admin', '/api/admin/users/' + bob.id + '/role', { method: 'POST', body: JSON.stringify({ role: bad }) });
      assert.strictEqual(b.status, 400, 'role ' + bad + ' was not rejected');
    }
  });
  await icheck('v1.6: admin promotes Alice (moderator) to DGM — immediate', async () => {
    const alice = await userByPhone('01811111111');
    const r = await call('admin', '/api/admin/users/' + alice.id + '/role', { method: 'POST', body: JSON.stringify({ role: 'dgm' }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    const me = await call('alice', '/api/me');
    assert.strictEqual(me.body.user.role, 'dgm');
  });
  await icheck('v1.6: retailer Bob cannot create a downline account (403 — Retailer creates none)', async () => {
    const r = await call('bob', '/api/downline', { method: 'POST', body: JSON.stringify({ name: 'Eve Test', phone: '01855555555', pin: '5555', level: 'retailer' }) });
    assert.strictEqual(r.status, 403);
  });
  await icheck('v1.6.4: DGM Alice creates a Retailer downline (Dana) — fee minus Tk20 from her OWN balance, approved IMMEDIATELY, no TrxID, no admin approval', async () => {
    const r = await call('alice', '/api/downline', { method: 'POST', body: JSON.stringify({ name: 'Dana Test', phone: '01844444444', pin: '4444', level: 'retailer' }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.strictEqual(r.body.role, 'retailer');
    assert.strictEqual(r.body.fee, 199);
    assert.strictEqual(r.body.charged, 179); // 199 - 20
    assert.strictEqual(r.body.approved, true);
    danaId = r.body.id;
    // Dana can log in AT ONCE — no pending state, no admin approval.
    const login = await call('dana', '/api/login', { method: 'POST', body: JSON.stringify({ identifier: '01844444444', pin: '4444' }) });
    assert.strictEqual(login.status, 200, JSON.stringify(login.body));
    assert.strictEqual(login.body.user.role, 'retailer');
    assert.strictEqual(login.body.user.status, 'approved');
    const list = await call('admin', '/api/admin/accounts?status=pending');
    assert.ok(!list.body.some((a) => a.phone === '01844444444'), 'Dana should NOT be in pending accounts');
    // Alice paid Tk179 from her own balance: 773.55 - 179 = 594.55.
    // NO Tk20 referral bonus is paid on a direct downline creation.
    assert.strictEqual(Number((await userByPhone('01811111111')).balance), 594.55);
    // The Tk179 went to the ADMIN balance and the admin fund.
    const ov = await call('admin', '/api/admin/overview');
    assert.strictEqual(Number(ov.body.admin_balance), 179);
    const fund = await call('admin', '/api/admin/fund');
    assert.strictEqual(Number(fund.body.fund_in_total), 769); // 590 + 179
    assert.ok(fund.body.entries.some((e) => Number(e.amount) === 179 && (e.description || '').includes('Dana')), 'downline fee not in fund');
    // History: Alice's wallet shows who she created and how much she paid.
    const w = await call('alice', '/api/wallet');
    const feeTx = w.body.transactions.find((t) => t.type === 'downline_fee' && Number(t.amount) === -179);
    assert.ok(feeTx, 'downline fee transaction missing from creator history');
    assert.ok((feeTx.description || '').includes('Dana'), 'history entry does not name the created account');
    const mine = await call('alice', '/api/downline');
    assert.strictEqual(mine.status, 200);
    assert.ok(mine.body.some((u) => u.phone === '01844444444' && u.role === 'retailer'), 'Dana not in Alice downline list');
    const refs = await call('alice', '/api/referral');
    assert.ok(refs.body.referrals.some((u) => u.phone === '01844444444'), 'Dana not in Alice referrals');
    aliceId = (await userByPhone('01811111111')).id;
    bobId = (await userByPhone('01822222222')).id;
  });
  await icheck('v1.6: DGM Alice cannot create DGM or House (403 — must be below her level)', async () => {
    const r1 = await call('alice', '/api/downline', { method: 'POST', body: JSON.stringify({ name: 'High Test', phone: '01866666666', pin: '6666', level: 'dgm' }) });
    assert.strictEqual(r1.status, 403);
    const r2 = await call('alice', '/api/downline', { method: 'POST', body: JSON.stringify({ name: 'High Test', phone: '01877777777', pin: '7777', level: 'house' }) });
    assert.strictEqual(r2.status, 403);
  });
  await icheck('v1.6.4: downline creation needs NO TrxID — bad phone (400); duplicate phone (409)', async () => {
    const r1 = await call('alice', '/api/downline', { method: 'POST', body: JSON.stringify({ name: 'No Fee', phone: '123', pin: '6666', level: 'retailer' }) });
    assert.strictEqual(r1.status, 400);
    const r2 = await call('alice', '/api/downline', { method: 'POST', body: JSON.stringify({ name: 'Dup Phone', phone: '01844444444', pin: '6666', level: 'retailer' }) });
    assert.strictEqual(r2.status, 409);
  });
  await icheck('v1.6: DGM Alice CAN buy an offer (resellers are buyers, staff are not)', async () => {
    assert.strictEqual(Number((await userByPhone('01811111111')).balance), 594.55);
    const pub = await call(null, '/api/public');
    const offer = pub.body.offers.find((o) => o.operator === 'Grameenphone' && o.title === '২০০ মিনিট' && o.price === 175);
    const r = await call('alice', '/api/orders', { method: 'POST', body: JSON.stringify({ offer_id: offer.id, operator: 'Grameenphone', target_number: '01811111111' }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.strictEqual(Number((await userByPhone('01811111111')).balance), 419.55); // 594.55 - 175
  });
  await icheck('v1.6: downline Dana buys — NO reseller commission to Alice; the endpoint is gone', async () => {
    const dep = await call('dana', '/api/deposits', { method: 'POST', body: JSON.stringify({ method: 'bKash', amount: 1000, trxid: 'TESTDANA1000' }) });
    assert.strictEqual(dep.status, 200);
    const ok = await call('admin', '/api/admin/deposits/' + dep.body.id + '/approve', { method: 'POST' });
    assert.strictEqual(ok.status, 200);
    const w0 = await call('dana', '/api/wallet');
    assert.strictEqual(Number(w0.body.balance), 1020.1); // 1000 + 10 instant 1% + 10.10 daily 1%
    const pub = await call(null, '/api/public');
    const offer = pub.body.offers.find((o) => o.operator === 'Grameenphone' && o.title === '২০০ মিনিট' && o.price === 175);
    const r = await call('dana', '/api/orders', { method: 'POST', body: JSON.stringify({ offer_id: offer.id, operator: 'Grameenphone', target_number: '01844444444' }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.strictEqual(Number((await userByPhone('01844444444')).balance), 845.1); // 1020.10 - 175
    assert.strictEqual(Number((await userByPhone('01811111111')).balance), 419.55); // Alice earns NOTHING
    assert.strictEqual(Number((await userByPhone('01822222222')).balance), 397.05); // Bob not in Dana's chain
    const rc = await call('admin', '/api/admin/reseller-commissions');
    assert.strictEqual(rc.status, 404, 'reseller-commissions endpoint still exists');
  });
  await icheck('v1.6: DGM Alice gives Tk100 balance to her retailer downline Dana', async () => {
    const r = await call('alice', '/api/transfer', { method: 'POST', body: JSON.stringify({ to_user_id: danaId, amount: 100 }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.strictEqual(Number((await userByPhone('01811111111')).balance), 319.55); // 419.55 - 100
    assert.strictEqual(Number((await userByPhone('01844444444')).balance), 945.1); // 845.10 + 100
  });
  await icheck('v1.6: retailer Bob cannot give balance UP to DGM Alice (403)', async () => {
    const r = await call('bob', '/api/transfer', { method: 'POST', body: JSON.stringify({ to_user_id: aliceId, amount: 10 }) });
    assert.strictEqual(r.status, 403);
    assert.strictEqual(Number((await userByPhone('01822222222')).balance), 397.05);
  });
  await icheck('v1.6: Eve registers as Retailer (default level) — cannot create downline or transfer', async () => {
    const reg = await call(null, '/api/register', { method: 'POST', body: JSON.stringify({ name: 'Eve Test', phone: '01855555555', pin: '5555', signup_method: 'bKash', signup_trxid: 'FEEEVE123' }) });
    assert.strictEqual(reg.status, 200);
    assert.strictEqual(reg.body.level, 'retailer');
    const list = await call('admin', '/api/admin/accounts?status=pending');
    const eve = list.body.find((a) => a.phone === '01855555555');
    const ok = await call('admin', '/api/admin/accounts/' + eve.id + '/approve', { method: 'POST' });
    assert.strictEqual(ok.status, 200);
    eveId = eve.id;
    const login = await call('eve', '/api/login', { method: 'POST', body: JSON.stringify({ identifier: '01855555555', pin: '5555' }) });
    assert.strictEqual(login.status, 200);
    assert.strictEqual(login.body.user.role, 'retailer');
    const c1 = await call('eve', '/api/downline', { method: 'POST', body: JSON.stringify({ name: 'X Test', phone: '01888888888', pin: '8888', level: 'retailer' }) });
    assert.strictEqual(c1.status, 403);
    const c2 = await call('eve', '/api/transfer', { method: 'POST', body: JSON.stringify({ to_user_id: bobId, amount: 10 }) });
    assert.strictEqual(c2.status, 403);
  });
  await icheck('v1.6: same-level transfer rejected (403); DGM Alice gives Tk50 DOWN to retailer Eve; admin can give to anyone', async () => {
    const r0 = await call('bob', '/api/transfer', { method: 'POST', body: JSON.stringify({ to_user_id: eveId, amount: 50 }) });
    assert.strictEqual(r0.status, 403, 'retailer-to-retailer transfer was allowed');
    const r1 = await call('alice', '/api/transfer', { method: 'POST', body: JSON.stringify({ to_user_id: eveId, amount: 50 }) });
    assert.strictEqual(r1.status, 200, JSON.stringify(r1.body));
    assert.strictEqual(Number((await userByPhone('01811111111')).balance), 269.55); // 319.55 - 50
    assert.strictEqual(Number((await userByPhone('01855555555')).balance), 50);
    // The admin wallet has Tk179 in this test DB (Dana's downline fee) —
    // top it up more, then the admin can give balance to anyone below them.
    const users = await call('admin', '/api/admin/users');
    const admin = users.body.find((u) => u.role === 'admin');
    const top = await call('admin', '/api/admin/users/' + admin.id + '/balance', { method: 'POST', body: JSON.stringify({ amount: 1000, note: 'test top-up' }) });
    assert.strictEqual(top.status, 200, JSON.stringify(top.body));
    const r2 = await call('admin', '/api/transfer', { method: 'POST', body: JSON.stringify({ to_user_id: eveId, amount: 20 }) });
    assert.strictEqual(r2.status, 200, JSON.stringify(r2.body));
    assert.strictEqual(Number((await userByPhone('01855555555')).balance), 70);
  });
  await icheck('v1.6: drive offers carry operator logos; admin can change an offer operator', async () => {
    const pub = await call(null, '/api/public');
    const drive = pub.body.offers.filter((o) => o.type === 'drive');
    const byKey = {};
    for (const o of drive) byKey[o.title + '|' + o.price] = o;
    assert.strictEqual(byKey['100 MIN (GIFT)|86.45'].operator, 'Banglalink');
    assert.strictEqual(byKey['300 MIN|172.9'].operator, 'Banglalink');
    const up = await call('admin', '/api/admin/offers/' + byKey['100 MIN (GIFT)|86.45'].id, { method: 'PUT', body: JSON.stringify({ operator: 'Airtel' }) });
    assert.strictEqual(up.status, 200, JSON.stringify(up.body));
    assert.strictEqual(up.body.offer.operator, 'Airtel');
    const pub2 = await call(null, '/api/public');
    assert.strictEqual(pub2.body.offers.find((o) => o.id === byKey['100 MIN (GIFT)|86.45'].id).operator, 'Airtel');
    const back = await call('admin', '/api/admin/offers/' + byKey['100 MIN (GIFT)|86.45'].id, { method: 'PUT', body: JSON.stringify({ operator: 'Banglalink' }) });
    assert.strictEqual(back.status, 200);
    const js = (await callRaw(null, '/app.js')).buf.toString();
    assert.ok(js.includes('function opLogo'), 'opLogo helper missing');
    assert.ok(js.includes('function offerCard'), 'offerCard missing');
    assert.ok(js.includes('opLogo(o.operator)'), 'offer cards do not render the operator logo');
  });
  await icheck('v1.6: Packages 4 tabs + operator filter in app.js', async () => {
    const js = (await callRaw(null, '/app.js')).buf.toString();
    assert.ok(js.includes('PACK_TAB'), 'PACK_TAB missing');
    assert.ok(js.includes("['minute', 'Voice']"), 'Voice tab missing');
    assert.ok(js.includes("['callrate', 'callRate']"), 'callRate tab missing');
    assert.ok(js.includes("['combo', 'Bundle']"), 'Bundle tab missing');
    assert.ok(js.includes("['internet', 'Internet']"), 'Internet tab missing');
    assert.ok(js.includes('function setPackTab'), 'setPackTab missing');
    assert.ok(js.includes('function setPackOp'), 'setPackOp (operator filter) missing');
    assert.ok(js.includes('mofferOps'), 'operator row container missing');
  });
  await icheck('v1.6: Cash Out has method tiles, quick amounts, live charge calc in app.js', async () => {
    const js = (await callRaw(null, '/app.js')).buf.toString();
    assert.ok(js.includes('function selectPayMethod'), 'selectPayMethod missing');
    assert.ok(js.includes('function setQuickAmount'), 'setQuickAmount missing');
    assert.ok(js.includes('function updateWithdrawCalc'), 'updateWithdrawCalc missing');
    assert.ok(js.includes('quickrow'), 'quick amounts row missing');
    assert.ok(js.includes('50000'), 'quick amount 50000 missing');
  });
  await icheck('v1.6: Profile screen (Top Service style) + photo/KYC/PIN reset in app.js', async () => {
    const js = (await callRaw(null, '/app.js')).buf.toString();
    assert.ok(js.includes('function openProfilePhoto'), 'openProfilePhoto missing');
    assert.ok(js.includes('function openKyc'), 'openKyc missing');
    assert.ok(js.includes('function doKyc'), 'doKyc missing');
    assert.ok(js.includes('function openPinReset'), 'openPinReset missing');
    assert.ok(js.includes('function doPinReset'), 'doPinReset missing');
    assert.ok(js.includes('Kyc যাচাই'), 'KYC menu item missing');
    assert.ok(js.includes('পিন রিসেট'), 'PIN reset menu item missing');
    assert.ok(js.includes('menulist'), 'profile menu list missing');
    assert.ok(js.includes('profilecard'), 'profile user card missing');
    assert.ok(js.includes('প্রোফাইল ছবি'), 'profile photo menu item missing');
  });
  await icheck('v1.6: Helpline chat + home banners UI in app.js', async () => {
    const js = (await callRaw(null, '/app.js')).buf.toString();
    assert.ok(js.includes('function sendHelpline'), 'sendHelpline missing');
    assert.ok(js.includes("api('/api/helpline')"), 'helpline API call missing');
    assert.ok(js.includes('chatlog'), 'chat log missing');
    assert.ok(js.includes('function renderBanners'), 'renderBanners missing');
    assert.ok(js.includes('function bannerForm'), 'bannerForm missing');
    assert.ok(js.includes("api('/api/admin/banners')"), 'admin banners API call missing');
  });
  await icheck('v1.6.2: home banner carousel — sliding track + dots, 4s auto-advance, tap opens Special Offers; every slide reachable, dot matches shown slide', async () => {
    const js = (await callRaw(null, '/app.js')).buf.toString();
    const css = (await callRaw(null, '/style.css')).buf.toString();
    assert.ok(js.includes('function bannerGo'), 'bannerGo missing');
    assert.ok(js.includes('function bindBannerSwipe'), 'banner swipe missing');
    assert.ok(js.includes('id="btrack"'), 'carousel track missing');
    assert.ok(js.includes('id="bdots"'), 'carousel dots missing');
    assert.ok(js.includes('translateX'), 'slide transform missing');
    assert.ok(js.includes('setInterval(() => bannerGo(BANNER_IDX + 1), 4000)'), '4s auto-advance missing');
    assert.ok(css.includes('.btrack'), 'track CSS missing');
    assert.ok(css.includes('.bdots'), 'dots CSS missing');
    const rb = js.slice(js.indexOf('function renderBanners'), js.indexOf('function bannerGo'));
    assert.ok(rb.includes('openSpecialOffers()'), 'banner tap must open Special Offers');
    assert.ok(!rb.includes('BANNER_IDX++; show()'), 'old instant-swap rotation still present');
    // v1.6.2 fix: translateX % is relative to the track's OWN width (one
    // slide wide), so one full slide per step is -idx*100%; the old
    // -idx*100/N% moved only 1/N of a slide, so slides 3+ never appeared.
    const bg = js.slice(js.indexOf('function bannerGo'), js.indexOf('function bindBannerSwipe'));
    assert.ok(bg.includes("translateX(-' + (BANNER_IDX * 100) + '%)"), 'carousel must shift one full slide per step');
    assert.ok(!bg.includes('BANNER_IDX * 100 / list.length'), 'buggy 1/N-slide shift still present');
    assert.ok(css.includes('.btrack .imgbanner{flex:0 0 100%'), 'each slide must be exactly one viewport wide');
    assert.ok(bg.includes("d.classList.toggle('on', j === BANNER_IDX)"), 'active dot must match the shown slide');
  });
  await icheck('v1.6: About page shows version 1.6.4; sw cache is digital-recharge-v1.6.4; admin panel has big-capital levels + A-to-Z settings, no reseller commission UI', async () => {
    const js = (await callRaw(null, '/app.js')).buf.toString();
    assert.ok(js.includes('version 1.6.4'), 'About version not bumped to 1.6.4');
    assert.ok(js.includes('function openDownline'), 'openDownline missing');
    assert.ok(js.includes('function doCreateDownline'), 'doCreateDownline missing');
    assert.ok(js.includes('function giveBalance'), 'giveBalance missing');
    assert.ok(js.includes('id="lvl-'), 'admin Users tab level select missing');
    assert.ok(js.includes('Set level'), 'Set level button missing');
    assert.ok(js.includes("['retailer', 'dgm', 'house', 'moderator']"), 'Users dropdown still has customer/dealer');
    assert.ok(js.includes('level_fee_retailer'), 'level fee fields missing from Settings');
    assert.ok(js.includes('daily_commission_percent'), 'daily commission field missing from Settings');
    assert.ok(js.includes('withdraw_charge_percent'), 'withdraw charge field missing from Settings');
    assert.ok(js.includes('ticker_en'), 'ticker field missing from Settings');
    assert.ok(js.includes('about_en'), 'About text field missing from Settings');
    assert.ok(!js.includes('reseller-commissions'), 'reseller commissions view still present');
    assert.ok(!js.includes('rate_retailer'), 'commission rate fields still present');
    assert.ok(!js.includes('commission_rates'), 'commission_rates still sent to settings');
    const sw = (await callRaw(null, '/sw.js')).buf.toString();
    assert.ok(sw.includes('digital-recharge-v1.6.4'), 'sw cache not bumped to 1.6.4');
  });
  await icheck('v1.6.3: Campaign / About / Helpline are full screens (appbar + Back) like the demo — real rules, real referral code, no hardcoded demo code; Helpline opens before the API call', async () => {
    const js = (await callRaw(null, '/app.js')).buf.toString();
    const home = (await callRaw(null, '/')).buf.toString();
    assert.ok(home.includes('id="screenView"'), 'screenView section missing from home HTML');
    assert.ok(home.includes('id="screenTitle"') && home.includes('id="screenBody"'), 'screen title/body missing');
    assert.ok(home.includes('closeScreen()'), 'Back button missing from screen appbar');
    assert.ok(js.includes('function showScreen'), 'showScreen missing');
    assert.ok(js.includes('function closeScreen'), 'closeScreen missing');
    assert.ok(js.includes('function rerenderScreen'), 'rerenderScreen missing (EN/BN toggle must re-render the open screen)');
    assert.ok(js.includes('rerenderScreen()'), 'toggleLang must re-render the open screen');
    // Campaign: full screen, real referral code, no offers list inside, no hardcoded demo code
    const camp = js.slice(js.indexOf('function openCampaign'), js.indexOf('function openAbout'));
    assert.ok(camp.includes('showScreen('), 'Campaign must open as a full screen');
    assert.ok(!camp.includes('showModal('), 'Campaign must not use a modal');
    assert.ok(camp.includes("api('/api/referral')"), 'Campaign must fetch the real per-user referral code');
    assert.ok(camp.includes('copyReferralLink'), 'Campaign copy-referral-link button missing');
    assert.ok(camp.includes('সব অফার দেখুন'), 'Campaign See-all-offers button missing');
    assert.ok(!camp.includes('Current offers'), 'Campaign must not embed the full offers list');
    assert.ok(!js.includes('DK2026'), 'hardcoded demo referral code must never appear');
    // About: full screen, greeting + 24h line, version 1.6.4, server text kept
    const about = js.slice(js.indexOf('function openAbout'), js.indexOf('function showForgotPin'));
    assert.ok(about.includes('showScreen('), 'About must open as a full screen');
    assert.ok(!about.includes('showModal('), 'About must not use a modal');
    assert.ok(about.includes('আসসালামু আলাইকুম'), 'About greeting intro missing');
    assert.ok(about.includes('২৪ ঘণ্টা'), 'About 24-hours-service line missing');
    assert.ok(about.includes('version 1.6.4'), 'About version not bumped to 1.6.4');
    assert.ok(about.includes('PUB.about'), 'About text must still come from the server');
    assert.ok(about.includes('PUB.notice'), 'How-it-works notice must still come from the server');
    assert.ok(about.includes("t('rulesTitle')"), 'About missing How-it-works heading');
    assert.ok(about.includes('01833990497'), 'About payment number missing');
    assert.ok(about.includes('amilih933@gmail.com'), 'About email missing');
    // Helpline: full screen, opens before the API call, welcome + date label, login gate kept
    const hl = js.slice(js.indexOf('function openHelpline'), js.indexOf('function sendHelpline'));
    assert.ok(hl.includes('showScreen('), 'Helpline must open as a full screen');
    assert.ok(!hl.includes('showModal('), 'Helpline must not use a modal');
    assert.ok(hl.indexOf('showScreen(') < hl.indexOf("api('/api/helpline')"), 'Helpline must open the screen BEFORE the API call (instant open)');
    assert.ok(hl.includes('আসসালামু আলাইকুম'), 'Helpline welcome message missing');
    assert.ok(hl.includes('আজ'), 'Helpline date label missing');
    assert.ok(hl.includes('চ্যাট করতে লগইন করুন'), 'Helpline login gate missing');
    assert.ok(hl.includes('WhatsApp'), 'Helpline WhatsApp contact missing');
  });

  // ---- v1.6 home banners ----
  let bannerId;
  await icheck('v1.6: banners start empty; moderator cannot add banners (403)', async () => {
    const pub = await call(null, '/api/banners');
    assert.deepStrictEqual(pub.body, []);
    const eve = await userByPhone('01855555555');
    await call('admin', '/api/admin/users/' + eve.id + '/role', { method: 'POST', body: JSON.stringify({ role: 'moderator' }) });
    const img = 'data:image/png;base64,' + Buffer.from('fake-banner-bytes').toString('base64');
    const r = await call('eve', '/api/admin/banners', { method: 'POST', body: JSON.stringify({ title: 'Nope', image: img, sort_order: 0 }) });
    assert.strictEqual(r.status, 403);
    await call('admin', '/api/admin/users/' + eve.id + '/role', { method: 'POST', body: JSON.stringify({ role: 'retailer' }) });
  });
  await icheck('v1.6: admin adds a banner -> public shows it; toggle hides/shows; delete removes', async () => {
    const img = 'data:image/png;base64,' + Buffer.from('fake-banner-bytes').toString('base64');
    const add = await call('admin', '/api/admin/banners', { method: 'POST', body: JSON.stringify({ title: 'Test Banner', image: img, sort_order: 1 }) });
    assert.strictEqual(add.status, 201, JSON.stringify(add.body));
    bannerId = add.body.id;
    let pub = await call(null, '/api/banners');
    assert.strictEqual(pub.body.length, 1);
    assert.strictEqual(pub.body[0].title, 'Test Banner');
    assert.ok(pub.body[0].image.startsWith('data:image/png;base64,'));
    const all = await call('admin', '/api/admin/banners');
    assert.strictEqual(all.body.length, 1);
    const off = await call('admin', '/api/admin/banners/' + bannerId, { method: 'PUT', body: JSON.stringify({ active: false }) });
    assert.strictEqual(off.status, 200);
    pub = await call(null, '/api/banners');
    assert.deepStrictEqual(pub.body, []);
    const on = await call('admin', '/api/admin/banners/' + bannerId, { method: 'PUT', body: JSON.stringify({ active: true }) });
    assert.strictEqual(on.status, 200);
    pub = await call(null, '/api/banners');
    assert.strictEqual(pub.body.length, 1);
    const del = await call('admin', '/api/admin/banners/' + bannerId, { method: 'DELETE' });
    assert.strictEqual(del.status, 200);
    pub = await call(null, '/api/banners');
    assert.deepStrictEqual(pub.body, []);
  });
  await icheck('v1.6: banner upload rejects a bad image (400) and an oversized image (400)', async () => {
    const bad = await call('admin', '/api/admin/banners', { method: 'POST', body: JSON.stringify({ title: 'Bad', image: 'not-an-image', sort_order: 0 }) });
    assert.strictEqual(bad.status, 400);
    const big = 'data:image/png;base64,' + Buffer.alloc(700 * 1024).toString('base64');
    const bigR = await call('admin', '/api/admin/banners', { method: 'POST', body: JSON.stringify({ title: 'Big', image: big, sort_order: 0 }) });
    assert.strictEqual(bigR.status, 400);
  });

  // ---- v1.6 Helpline chat ----
  await icheck('v1.6: helpline chat — user writes, admin lists thread and replies', async () => {
    const send = await call('bob', '/api/helpline', { method: 'POST', body: JSON.stringify({ message: 'Hello admin, my recharge is stuck' }) });
    assert.strictEqual(send.status, 201, JSON.stringify(send.body));
    assert.strictEqual(send.body.sender, 'user');
    const mine = await call('bob', '/api/helpline');
    assert.strictEqual(mine.body.length, 1);
    assert.strictEqual(mine.body[0].message, 'Hello admin, my recharge is stuck');
    const threads = await call('admin', '/api/admin/helpline');
    const th = threads.body.find((x) => x.user_id === bobId);
    assert.ok(th, 'Bob thread not listed');
    assert.strictEqual(th.last_message, 'Hello admin, my recharge is stuck');
    const reply = await call('admin', '/api/admin/helpline/' + bobId, { method: 'POST', body: JSON.stringify({ message: 'We are checking it' }) });
    assert.strictEqual(reply.status, 201, JSON.stringify(reply.body));
    assert.strictEqual(reply.body.sender, 'admin');
    const mine2 = await call('bob', '/api/helpline');
    assert.strictEqual(mine2.body.length, 2);
    assert.strictEqual(mine2.body[1].sender, 'admin');
    assert.strictEqual(mine2.body[1].message, 'We are checking it');
  });
  await icheck('v1.6: helpline rejects empty messages (400) and unauthenticated use (401)', async () => {
    const e1 = await call('bob', '/api/helpline', { method: 'POST', body: JSON.stringify({ message: '   ' }) });
    assert.strictEqual(e1.status, 400);
    const e2 = await call(null, '/api/helpline', { method: 'POST', body: JSON.stringify({ message: 'hi' }) });
    assert.strictEqual(e2.status, 401);
  });

  // ---- v1.6 Profile photo, KYC, PIN reset ----
  await icheck('v1.6: profile photo upload shows on /api/me; bad photo rejected (400)', async () => {
    const img = 'data:image/png;base64,' + Buffer.from('fake-photo-bytes').toString('base64');
    const r = await call('bob', '/api/me/photo', { method: 'POST', body: JSON.stringify({ image: img }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    const me = await call('bob', '/api/me');
    assert.ok(me.body.user.profile_photo && me.body.user.profile_photo.startsWith('data:image/png;base64,'));
    const bad = await call('bob', '/api/me/photo', { method: 'POST', body: JSON.stringify({ image: 'nope' }) });
    assert.strictEqual(bad.status, 400);
  });
  await icheck('v1.6: KYC submit -> pending; duplicate pending rejected; admin approves -> verified', async () => {
    const photo = 'data:image/png;base64,' + Buffer.from('fake-nid-bytes').toString('base64');
    const sub = await call('bob', '/api/kyc', { method: 'POST', body: JSON.stringify({ nid: '1234567890', photo }) });
    assert.strictEqual(sub.status, 201, JSON.stringify(sub.body));
    const me = await call('bob', '/api/me');
    assert.strictEqual(me.body.user.kyc_status, 'pending');
    const dup = await call('bob', '/api/kyc', { method: 'POST', body: JSON.stringify({ nid: '1234567890' }) });
    assert.strictEqual(dup.status, 409);
    const list = await call('admin', '/api/admin/kyc?status=pending');
    const req = list.body.find((k) => k.user_id === bobId);
    assert.ok(req, 'Bob KYC request not listed');
    assert.strictEqual(req.nid, '1234567890');
    const ok = await call('admin', '/api/admin/kyc/' + req.id + '/approve', { method: 'POST' });
    assert.strictEqual(ok.status, 200, JSON.stringify(ok.body));
    const me2 = await call('bob', '/api/me');
    assert.strictEqual(me2.body.user.kyc_status, 'approved');
  });
  await icheck('v1.6: KYC rejects a bad NID number (400)', async () => {
    const r = await call('eve', '/api/kyc', { method: 'POST', body: JSON.stringify({ nid: 'abc' }) });
    assert.strictEqual(r.status, 400);
  });
  await icheck('v1.6: PIN reset — wrong old PIN rejected (401); right old PIN works and new PIN logs in', async () => {
    const bad = await call('bob', '/api/me/pin-reset', { method: 'POST', body: JSON.stringify({ old_pin: '0000', new_pin: '2229' }) });
    assert.strictEqual(bad.status, 401);
    const ok = await call('bob', '/api/me/pin-reset', { method: 'POST', body: JSON.stringify({ old_pin: '2222', new_pin: '2229' }) });
    assert.strictEqual(ok.status, 200, JSON.stringify(ok.body));
    const login = await call('bob', '/api/login', { method: 'POST', body: JSON.stringify({ identifier: '01822222222', pin: '2229' }) });
    assert.strictEqual(login.status, 200, JSON.stringify(login.body));
  });

  // ---- v1.6 A-to-Z admin settings (LAST — changes live rules) ----
  await icheck('v1.6 A-to-Z: settings GET returns every editable rule/text with current values', async () => {
    const s = await call('admin', '/api/admin/settings');
    assert.strictEqual(s.status, 200);
    assert.strictEqual(s.body.payment_number, '01833990497');
    assert.strictEqual(s.body.contact_phone, '01833990407');
    assert.ok(s.body.ticker_en && s.body.ticker_en.includes('1%'));
    assert.ok(s.body.about_en && s.body.about_en.length > 10);
    assert.strictEqual(s.body.referral_bonus, 20);
    assert.strictEqual(s.body.daily_commission_percent, 1);
    assert.strictEqual(s.body.instant_bonus_percent, 1);
    assert.strictEqual(s.body.min_withdraw, 500);
    assert.strictEqual(s.body.withdraw_charge_percent, 5);
    assert.strictEqual(s.body.level_fee_retailer, 199);
    assert.strictEqual(s.body.level_fee_dgm, 249);
    assert.strictEqual(s.body.level_fee_house, 299);
    assert.strictEqual(s.body.commission_rates, undefined);
  });
  await icheck('v1.6 A-to-Z: non-admin cannot change settings (403)', async () => {
    const r = await call('alice', '/api/admin/settings', { method: 'PUT', body: JSON.stringify({ referral_bonus: 99 }) });
    assert.strictEqual(r.status, 403);
  });
  await icheck('v1.6 A-to-Z: invalid values rejected (400)', async () => {
    for (const body of [
      { daily_commission_percent: 101 },
      { referral_bonus: -1 },
      { level_fee_retailer: -5 },
      { contact_phone: '123' },
      { min_withdraw: 0 },
      { withdraw_charge_percent: 101 },
    ]) {
      const r = await call('admin', '/api/admin/settings', { method: 'PUT', body: JSON.stringify(body) });
      assert.strictEqual(r.status, 400, 'invalid settings accepted: ' + JSON.stringify(body));
    }
  });
  await icheck('v1.6 A-to-Z: admin changes every rule — public API follows immediately', async () => {
    const r = await call('admin', '/api/admin/settings', { method: 'PUT', body: JSON.stringify({
      contact_phone: '01966689599', ticker_en: 'Test ticker EN', ticker_bn: 'টেস্ট টিকার',
      about_en: 'Test about EN', about_bn: 'টেস্ট অ্যাবাউট',
      referral_bonus: 25, daily_commission_percent: 2, instant_bonus_percent: 2,
      min_withdraw: 600, withdraw_charge_percent: 10,
      level_fee_retailer: 150, level_fee_dgm: 200, level_fee_house: 250,
    }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    const s = await call('admin', '/api/admin/settings');
    assert.strictEqual(s.body.contact_phone, '01966689599');
    assert.strictEqual(s.body.ticker_en, 'Test ticker EN');
    assert.strictEqual(s.body.ticker_bn, 'টেস্ট টিকার');
    assert.strictEqual(s.body.about_en, 'Test about EN');
    assert.strictEqual(s.body.referral_bonus, 25);
    assert.strictEqual(s.body.daily_commission_percent, 2);
    assert.strictEqual(s.body.instant_bonus_percent, 2);
    assert.strictEqual(s.body.min_withdraw, 600);
    assert.strictEqual(s.body.withdraw_charge_percent, 10);
    assert.strictEqual(s.body.level_fee_retailer, 150);
    assert.strictEqual(s.body.level_fee_dgm, 200);
    assert.strictEqual(s.body.level_fee_house, 250);
    const pub = await call(null, '/api/public');
    assert.strictEqual(pub.body.rules.referral_bonus, 25);
    assert.strictEqual(pub.body.rules.daily_commission, '2%');
    assert.strictEqual(pub.body.rules.instant_bonus, '2% on every approved deposit');
    assert.strictEqual(pub.body.rules.min_withdraw, 600);
    assert.strictEqual(pub.body.rules.withdraw_charge, '10%');
    assert.deepStrictEqual(pub.body.rules.level_fees, { retailer: 150, dgm: 200, house: 250 });
    assert.strictEqual(pub.body.contact_phone, '01966689599');
    assert.strictEqual(pub.body.ticker.en, 'Test ticker EN');
    assert.strictEqual(pub.body.about.en, 'Test about EN');
  });
  await icheck('v1.6 A-to-Z: new min withdraw (600) and 10% charge apply to withdrawals', async () => {
    // Dana balance is 945.10 (checked via admin list — no wallet load,
    // so the 2% daily commission does not accrue here).
    const low = await call('dana', '/api/withdrawals', { method: 'POST', body: JSON.stringify({ method: 'bKash', number: '01844444444', amount: 500 }) });
    assert.strictEqual(low.status, 400);
    const r = await call('dana', '/api/withdrawals', { method: 'POST', body: JSON.stringify({ method: 'bKash', number: '01844444444', amount: 600 }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.deepStrictEqual({ charge: r.body.charge, net: r.body.net }, { charge: 60, net: 540 });
    assert.strictEqual(Number((await userByPhone('01844444444')).balance), 345.1); // 945.10 - 600
  });
  await icheck('v1.6 A-to-Z: new level fees apply to registrations (DGM Tk200, Retailer Tk150)', async () => {
    const frank = await call(null, '/api/register', { method: 'POST', body: JSON.stringify({ name: 'Frank Test', phone: '01866666666', pin: '6666', level: 'dgm', signup_method: 'bKash', signup_trxid: 'FEEFRANK1' }) });
    assert.strictEqual(frank.status, 200, JSON.stringify(frank.body));
    assert.strictEqual(frank.body.fee, 200);
    assert.strictEqual(frank.body.level, 'dgm');
    const list = await call('admin', '/api/admin/accounts?status=pending');
    const f = list.body.find((a) => a.phone === '01866666666');
    assert.strictEqual(Number(f.fee_amount), 200);
    const ok = await call('admin', '/api/admin/accounts/' + f.id + '/approve', { method: 'POST' });
    assert.strictEqual(ok.status, 200);
    assert.strictEqual(ok.body.referral_paid, 0);
    const login = await call('frank', '/api/login', { method: 'POST', body: JSON.stringify({ identifier: '01866666666', pin: '6666' }) });
    assert.strictEqual(login.status, 200);
    assert.strictEqual(login.body.user.role, 'dgm');
    // Grace joins via Dana's link at the new Retailer fee (150); Dana
    // gets the new referral bonus (25) on approval.
    const ref = await call('dana', '/api/referral');
    const grace = await call(null, '/api/register', { method: 'POST', body: JSON.stringify({ name: 'Grace Test', phone: '01877777777', pin: '7777', ref: ref.body.referral_code, signup_method: 'Nagad', signup_trxid: 'FEEGRACE1' }) });
    assert.strictEqual(grace.status, 200, JSON.stringify(grace.body));
    assert.strictEqual(grace.body.fee, 150);
    const list2 = await call('admin', '/api/admin/accounts?status=pending');
    const g = list2.body.find((a) => a.phone === '01877777777');
    assert.strictEqual(Number(g.fee_amount), 150);
    const ok2 = await call('admin', '/api/admin/accounts/' + g.id + '/approve', { method: 'POST' });
    assert.strictEqual(ok2.status, 200);
    assert.strictEqual(ok2.body.referral_paid, 25);
    assert.strictEqual(Number((await userByPhone('01844444444')).balance), 370.1); // 345.10 + 25
  });
  await icheck('v1.6 A-to-Z: settings restored to the shipped defaults', async () => {
    const r = await call('admin', '/api/admin/settings', { method: 'PUT', body: JSON.stringify({
      contact_phone: '01833990407', ticker_en: DEFAULT_TICKER_EN, ticker_bn: DEFAULT_TICKER_BN,
      about_en: DEFAULT_ABOUT_EN, about_bn: DEFAULT_ABOUT_BN,
      referral_bonus: 20, daily_commission_percent: 1, instant_bonus_percent: 1,
      min_withdraw: 500, withdraw_charge_percent: 5,
      level_fee_retailer: 199, level_fee_dgm: 249, level_fee_house: 299,
    }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    const s = await call('admin', '/api/admin/settings');
    assert.strictEqual(s.body.contact_phone, '01833990407');
    assert.strictEqual(s.body.referral_bonus, 20);
    assert.strictEqual(s.body.daily_commission_percent, 1);
    assert.strictEqual(s.body.min_withdraw, 500);
    assert.strictEqual(s.body.withdraw_charge_percent, 5);
    assert.strictEqual(s.body.level_fee_dgm, 249);
    const pub = await call(null, '/api/public');
    assert.strictEqual(pub.body.rules.daily_commission, '1%');
    assert.strictEqual(pub.body.rules.min_withdraw, 500);
  });

  // ---- v1.6.4: downline balance flow + level upgrades + About ----
  await icheck('v1.6.4: home page has a Downline tile; app.js has tileDownline + dlCharge + upgrade UI, and the downline form has no TrxID fields', async () => {
    const home = await callRaw(null, '/');
    assert.strictEqual(home.status, 200);
    assert.ok(home.buf.toString().includes('tileDownline'), 'Downline tile missing from home');
    const js = (await callRaw(null, '/app.js')).buf.toString();
    assert.ok(js.includes('function tileDownline'), 'tileDownline missing');
    assert.ok(js.includes('function openDownline'), 'openDownline missing');
    assert.ok(js.includes('function dlCharge'), 'dlCharge missing');
    assert.ok(js.includes('function loadUpgradeBox'), 'loadUpgradeBox missing');
    assert.ok(js.includes('function requestLevelUpgrade'), 'requestLevelUpgrade missing');
    assert.ok(js.includes('function decideUpgrade'), 'decideUpgrade missing');
    assert.ok(js.includes('Level upgrades'), 'admin upgrades section missing');
    assert.ok(js.includes('কাটবে'), 'charge line (৳X কাটবে) missing');
    const dlForm = js.slice(js.indexOf('function openDownline'), js.indexOf('function doCreateDownline'));
    assert.ok(!dlForm.includes('trxid') && !dlForm.includes('TrxID'), 'downline form still asks for TrxID');
    assert.ok(js.includes('version 1.6.4'), 'About version not bumped to 1.6.4');
  });
  await icheck('v1.6.4: /api/public — English notice is non-empty, About carries the demo intro + rules in both languages (no flat-299 line)', async () => {
    // The v1.2 test set the notice to a test value — restore the shipped
    // defaults first, then verify what the public API serves.
    const set = await call('admin', '/api/admin/settings', { method: 'PUT', body: JSON.stringify({ notice_en: DEFAULT_NOTICE_EN, notice_bn: DEFAULT_NOTICE_BN }) });
    assert.strictEqual(set.status, 200, JSON.stringify(set.body));
    const pub = await call(null, '/api/public');
    assert.strictEqual(pub.status, 200);
    assert.strictEqual(pub.body.version, '1.6.4');
    assert.ok(pub.body.notice.en && pub.body.notice.en.trim().length > 50, 'English notice is empty');
    assert.ok(pub.body.notice.en.includes('RETAILER Tk199'), 'English notice lacks tiered fees');
    assert.ok(pub.body.about.bn.includes('আমাদের নিয়মাবলী'), 'Bangla About lacks the demo rules section');
    assert.ok(pub.body.about.bn.includes('সহজ ও নির্ভরযোগ্য'), 'Bangla About lacks the demo intro');
    assert.ok(!pub.body.about.bn.includes('৳২৯৯ ফি') && !pub.body.about.bn.includes('৳২৯৯ জমা'), 'Bangla About still has the flat-299 fee line');
    assert.ok(pub.body.about.en.includes('Our rules'), 'English About lacks the demo rules section');
    assert.ok(pub.body.about.en.includes('simple and reliable'), 'English About lacks the demo intro');
    assert.ok(!pub.body.about.en.includes('Tk299 fee'), 'English About still has the flat-299 fee line');
  });
  await icheck('v1.6.4: stored empty/whitespace notice falls back to the default (initDb backfill + /api/public fallback)', async () => {
    await pool.query("UPDATE settings SET value = '' WHERE key = 'notice_en'");
    await initDb();
    const { getSetting } = require('./server');
    assert.strictEqual(await getSetting('notice_en'), DEFAULT_NOTICE_EN, 'empty stored notice was not backfilled');
    await pool.query("UPDATE settings SET value = '   ' WHERE key = 'notice_en'");
    const pub = await call(null, '/api/public');
    assert.strictEqual(pub.body.notice.en, DEFAULT_NOTICE_EN, 'whitespace stored notice did not fall back');
    await pool.query("UPDATE settings SET value = $1 WHERE key = 'notice_en'", [DEFAULT_NOTICE_EN]);
  });
  await icheck('v1.6.4: Moderator creates a downline account FREE — instantly approved, no deduction, history records Tk0', async () => {
    const eve = await userByPhone('01855555555');
    const eveBalBefore = Number(eve.balance);
    const adminBalBefore = Number((await call('admin', '/api/admin/overview')).body.admin_balance);
    const prom = await call('admin', '/api/admin/users/' + eve.id + '/role', { method: 'POST', body: JSON.stringify({ role: 'moderator' }) });
    assert.strictEqual(prom.status, 200, JSON.stringify(prom.body));
    const r = await call('eve', '/api/downline', { method: 'POST', body: JSON.stringify({ name: 'Ivy Test', phone: '01812121212', pin: '1212', level: 'house' }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.strictEqual(r.body.charged, 0, 'moderator was charged for a free creation');
    assert.strictEqual(r.body.approved, true);
    assert.strictEqual(r.body.role, 'house');
    const login = await call('ivy', '/api/login', { method: 'POST', body: JSON.stringify({ identifier: '01812121212', pin: '1212' }) });
    assert.strictEqual(login.status, 200, 'moderator-created account could not log in immediately');
    assert.strictEqual(login.body.user.status, 'approved');
    assert.strictEqual(Number((await userByPhone('01855555555')).balance), eveBalBefore, 'moderator balance changed on a free creation');
    assert.strictEqual(Number((await call('admin', '/api/admin/overview')).body.admin_balance), adminBalBefore, 'admin balance changed on a free creation');
    const w = await call('eve', '/api/wallet');
    const tx = w.body.transactions.find((t) => t.type === 'downline_fee' && (t.description || '').includes('Ivy'));
    assert.ok(tx, 'moderator free creation missing from History');
    assert.strictEqual(Number(tx.amount), 0);
    const dem = await call('admin', '/api/admin/users/' + eve.id + '/role', { method: 'POST', body: JSON.stringify({ role: 'retailer' }) });
    assert.strictEqual(dem.status, 200);
  });
  await icheck('v1.6.4: level upgrade — staff cannot request (403); retailer with too little balance rejected (402)', async () => {
    const eve = await userByPhone('01855555555');
    const prom = await call('admin', '/api/admin/users/' + eve.id + '/role', { method: 'POST', body: JSON.stringify({ role: 'moderator' }) });
    assert.strictEqual(prom.status, 200);
    const staff = await call('eve', '/api/level-upgrade', { method: 'POST', body: JSON.stringify({ to_level: 'dgm' }) });
    assert.strictEqual(staff.status, 403, 'moderator could request a level upgrade');
    const dem = await call('admin', '/api/admin/users/' + eve.id + '/role', { method: 'POST', body: JSON.stringify({ role: 'retailer' }) });
    assert.strictEqual(dem.status, 200);
    // Eve is a retailer whose balance (Tk70 + a little daily commission)
    // is below the Tk99 DGM upgrade fee.
    const eveBal = Number((await userByPhone('01855555555')).balance);
    assert.ok(eveBal < 99, 'Eve balance is not below the Tk99 upgrade fee: ' + eveBal);
    const poor = await call('eve', '/api/level-upgrade', { method: 'POST', body: JSON.stringify({ to_level: 'dgm' }) });
    assert.strictEqual(poor.status, 402, 'upgrade with too little balance was not rejected');
    const bad = await call('eve', '/api/level-upgrade', { method: 'POST', body: JSON.stringify({ to_level: 'retailer' }) });
    assert.strictEqual(bad.status, 400, 'upgrade to own level was not rejected');
  });
  await icheck('v1.6.4: downline creation with insufficient balance rejected (402); works after a top-up', async () => {
    const reg = await call(null, '/api/register', { method: 'POST', body: JSON.stringify({ name: 'Hank Test', phone: '01814141414', pin: '1414', signup_method: 'bKash', signup_trxid: 'FEEHANK1' }) });
    assert.strictEqual(reg.status, 200);
    const list = await call('admin', '/api/admin/accounts?status=pending');
    const hank = list.body.find((a) => a.phone === '01814141414');
    const ok = await call('admin', '/api/admin/accounts/' + hank.id + '/approve', { method: 'POST' });
    assert.strictEqual(ok.status, 200);
    const prom = await call('admin', '/api/admin/users/' + hank.id + '/role', { method: 'POST', body: JSON.stringify({ role: 'dgm' }) });
    assert.strictEqual(prom.status, 200);
    const login = await call('hank', '/api/login', { method: 'POST', body: JSON.stringify({ identifier: '01814141414', pin: '1414' }) });
    assert.strictEqual(login.status, 200);
    // Hank is a DGM with Tk0 — creating a Retailer costs Tk179.
    assert.strictEqual(Number((await userByPhone('01814141414')).balance), 0);
    const no = await call('hank', '/api/downline', { method: 'POST', body: JSON.stringify({ name: 'Jack Test', phone: '01813131313', pin: '1313', level: 'retailer' }) });
    assert.strictEqual(no.status, 402, 'downline creation with too little balance was not rejected');
    const top = await call('admin', '/api/admin/users/' + hank.id + '/balance', { method: 'POST', body: JSON.stringify({ amount: 500, note: 'v1.6.4 test top-up' }) });
    assert.strictEqual(top.status, 200, JSON.stringify(top.body));
    const adminBalBefore = Number((await call('admin', '/api/admin/overview')).body.admin_balance);
    const r = await call('hank', '/api/downline', { method: 'POST', body: JSON.stringify({ name: 'Jack Test', phone: '01813131313', pin: '1313', level: 'retailer' }) });
    assert.strictEqual(r.status, 200, JSON.stringify(r.body));
    assert.strictEqual(r.body.charged, 179);
    assert.strictEqual(r.body.approved, true);
    assert.strictEqual(Number((await userByPhone('01814141414')).balance), 321); // 500 - 179
    assert.strictEqual(Number((await call('admin', '/api/admin/overview')).body.admin_balance), adminBalBefore + 179);
    const login2 = await call('jack', '/api/login', { method: 'POST', body: JSON.stringify({ identifier: '01813131313', pin: '1313' }) });
    assert.strictEqual(login2.status, 200, 'Jack could not log in immediately');
  });
  await icheck('v1.6.4: level upgrade — Bob (retailer, Tk397.05) requests DGM (Tk99); duplicate pending rejected (409); moderator approves -> DGM, fee deducted, admin credited', async () => {
    assert.strictEqual(Number((await userByPhone('01822222222')).balance), 397.05);
    const req = await call('bob', '/api/level-upgrade', { method: 'POST', body: JSON.stringify({ to_level: 'dgm' }) });
    assert.strictEqual(req.status, 200, JSON.stringify(req.body));
    assert.strictEqual(Number(req.body.fee), 99);
    assert.strictEqual(req.body.status, 'pending');
    // The fee is NOT deducted at request time.
    assert.strictEqual(Number((await userByPhone('01822222222')).balance), 397.05);
    const dup = await call('bob', '/api/level-upgrade', { method: 'POST', body: JSON.stringify({ to_level: 'house' }) });
    assert.strictEqual(dup.status, 409, 'second pending upgrade request was allowed');
    const mine = await call('bob', '/api/level-upgrade');
    assert.strictEqual(mine.status, 200);
    assert.ok(mine.body.some((u) => u.to_level === 'dgm' && u.status === 'pending'));
    const list = await call('admin', '/api/admin/level-upgrades?status=pending');
    const row = list.body.find((u) => u.user_phone === '01822222222');
    assert.ok(row, 'Bob upgrade request not in the admin queue');
    assert.strictEqual(row.from_level, 'retailer');
    assert.strictEqual(row.to_level, 'dgm');
    assert.strictEqual(Number(row.fee), 99);
    const adminBalBefore = Number((await call('admin', '/api/admin/overview')).body.admin_balance);
    const eve = await userByPhone('01855555555');
    const prom = await call('admin', '/api/admin/users/' + eve.id + '/role', { method: 'POST', body: JSON.stringify({ role: 'moderator' }) });
    assert.strictEqual(prom.status, 200);
    const ap = await call('eve', '/api/admin/level-upgrades/' + row.id + '/approve', { method: 'POST' });
    assert.strictEqual(ap.status, 200, JSON.stringify(ap.body));
    assert.strictEqual(ap.body.status, 'approved');
    assert.strictEqual(ap.body.to_level, 'dgm');
    const dem = await call('admin', '/api/admin/users/' + eve.id + '/role', { method: 'POST', body: JSON.stringify({ role: 'retailer' }) });
    assert.strictEqual(dem.status, 200);
    const me = await call('bob', '/api/me');
    assert.strictEqual(me.body.user.role, 'dgm');
    assert.strictEqual(Number((await userByPhone('01822222222')).balance), 298.05); // 397.05 - 99
    assert.strictEqual(Number((await call('admin', '/api/admin/overview')).body.admin_balance), adminBalBefore + 99);
    const w = await call('bob', '/api/wallet');
    const tx = w.body.transactions.find((t) => t.type === 'level_upgrade' && Number(t.amount) === -99);
    assert.ok(tx, 'upgrade fee missing from user History');
    const again = await call('admin', '/api/admin/level-upgrades/' + row.id + '/approve', { method: 'POST' });
    assert.strictEqual(again.status, 409, 'already-decided upgrade could be decided again');
  });
  await icheck('v1.6.4: level upgrade — Bob (now DGM) requests House (Tk199); admin rejects -> stays DGM, no deduction', async () => {
    const req = await call('bob', '/api/level-upgrade', { method: 'POST', body: JSON.stringify({ to_level: 'house' }) });
    assert.strictEqual(req.status, 200, JSON.stringify(req.body));
    assert.strictEqual(Number(req.body.fee), 199);
    const balBefore = Number((await userByPhone('01822222222')).balance);
    const list = await call('admin', '/api/admin/level-upgrades?status=pending');
    const row = list.body.find((u) => u.user_phone === '01822222222' && u.to_level === 'house');
    assert.ok(row, 'Bob House upgrade request not in the admin queue');
    const rej = await call('admin', '/api/admin/level-upgrades/' + row.id + '/reject', { method: 'POST' });
    assert.strictEqual(rej.status, 200, JSON.stringify(rej.body));
    assert.strictEqual(rej.body.status, 'rejected');
    const me = await call('bob', '/api/me');
    assert.strictEqual(me.body.user.role, 'dgm', 'rejected upgrade still changed the level');
    assert.strictEqual(Number((await userByPhone('01822222222')).balance), balBefore, 'rejected upgrade still deducted the fee');
    const mine = await call('bob', '/api/level-upgrade');
    assert.ok(mine.body.some((u) => u.to_level === 'house' && u.status === 'rejected'));
  });

  server.close();
  await pool.end();
}

(async () => {
  await integration();
  console.log(`\n${passed} passed, ${failed} failed.`);
  process.exit(failed ? 1 : 0);
})();
