// ============================================================
// Digital Recharge — telecom recharge & offers web app
// Owner: Tahsan Ahmad Sohel | Contact: 01833990407
// Stack: Node.js + Express + PostgreSQL (Neon free tier)
// Modelled on topservicebd.com (same sections, GREEN 3D theme
// instead of their pink). Customers register by phone + 4-digit PIN, add
// money via bKash/Nagad + TrxID (admin approves), order recharge /
// internet / minute / SMS offers, pay from wallet. Admin fulfils
// orders MANUALLY — there is no real telecom recharge API.
// Money rules (owner-confirmed, v1.2, 2026-12-07):
//   - Account opening fee Tk299, paid at registration via
//     bKash/Nagad + TrxID; admin approves the account before
//     the user can log in. The fee is NOT wallet credit.
//   - Daily commission 1% of COMMISSIONABLE wallet balance
//     (referral bonus is commission-exempt), once per Dhaka day.
//   - Instant bonus 1% on every approved deposit.
//   - Referral: the REFERRER gets Tk20 when a new account they
//     referred is approved; the new user gets nothing. The Tk20
//     referral bonus earns NO daily commission.
//   - TWO FUNDS (v1.2): Fund IN — offer-sale amounts are added when
//     a customer buys an offer. Fund OUT — amounts the admin pays
//     out when fulfilling/completing an order or approving a
//     withdrawal. The admin wallet is a SINGLE wallet (the admin
//     user's own balance); staff (admin/moderator) cannot buy offers.
//   - Minimum withdrawal Tk500, 5% charge.
// Reseller levels (v1.5, owner-confirmed 2026-12-07):
//   - Everyone registers the SAME way (Tk299 fee, admin approves) and
//     becomes a Customer. NO separate reseller registration.
//   - The admin changes any user immediately to Retailer / Dealer /
//     DGM / House from the Admin Panel (Sohel decides who gets which).
//   - Hierarchy: Admin > House > DGM > Dealer > Retailer > Customer.
//     A reseller's downline is the users who registered via their
//     referral link (referred_by) or were created by them: House can
//     create DGM/Dealer/Retailer, DGM can create Dealer/Retailer,
//     Dealer can create Retailer, Retailer creates none.
//   - An upper level can give balance to a lower level (transfer).
//   - A reseller earns commission on every downline sale: their own
//     level rate per Tk1000, and each upline above them earns their own
//     rate too (upline share up the chain). Rates are admin-editable
//     (settings rate_retailer/dealer/dgm/house; defaults 28/30/33/36).
//   - Resellers keep all customer rules (daily 1%, instant 1%,
//     referral Tk20) and CAN buy offers — only admin/moderator staff
//     cannot buy. A downline account created by a reseller skips the
//     Tk299 fee and admin approval (the creating reseller vouches for
//     it); the admin can still demote or delete it at any time.
// Admin account is seeded from ADMIN_EMAIL + ADMIN_PIN (env vars).
// The PIN value is NEVER written in this repo — it is hashed with
// bcrypt at startup from the environment only.
// ============================================================
const express = require('express');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const PDFDocument = require('pdfkit');
const { Pool, types } = require('pg');

types.setTypeParser(1700, (v) => parseFloat(v)); // NUMERIC
types.setTypeParser(20, (v) => parseInt(v, 10)); // BIGINT

const PORT = process.env.PORT || 3000;
const ADMIN_EMAIL = 'amilih933@gmail.com';
const ADMIN_NAME = 'Digital Recharge';
const CONTACT_PHONE = '01833990407';
const DEFAULT_PAYMENT_NUMBER = '01833990497'; // bKash/Nagad — admin can change it in the panel
const SESSION_DAYS = 7;
const DAILY_COMMISSION_RATE = 0.01; // 1% per day on commissionable wallet balance
const REFERRAL_BONUS = 20;          // to the REFERRER when a referred account is approved
const INSTANT_BONUS_RATE = 0.01;    // 1% instant bonus on every approved deposit
const SIGNUP_FEE = 299;             // account-opening fee, paid at registration, NOT wallet credit
const MIN_WITHDRAW = 500;
const WITHDRAW_CHARGE_RATE = 0.05;  // 5%
// v1.5: reseller levels + commission per Tk1000 of downline sales.
// Moderator is staff and sits OUTSIDE the sales hierarchy (rank 0 here
// only so rank lookups never crash — transfers/downline creation refuse
// moderators explicitly).
const RESELLER_LEVELS = ['retailer', 'dealer', 'dgm', 'house'];
const LEVEL_RANK = { customer: 0, moderator: 0, retailer: 1, dealer: 2, dgm: 3, house: 4, admin: 5 };
const DEFAULT_COMMISSION_RATES = { retailer: 28, dealer: 30, dgm: 33, house: 36 };

const OPERATORS = ['Grameenphone', 'Banglalink', 'Robi', 'Airtel', 'Teletalk', 'Skitto', 'Ryze', 'Cirkle', 'Brilliant'];
const OFFER_TYPES = ['recharge', 'internet', 'sms', 'minute', 'drive', 'combo'];
// v1.2: services are manageable records (admin only). Each service has a
// key used by the frontend detail view; offer types are grouped per key.
const SERVICE_TYPES = { recharge: ['recharge'], internet: ['internet'], drive: ['drive', 'combo'], bill: [], banking: [], addmoney: [] };
const SEED_SERVICES = [
  { key: 'recharge', title: 'Mobile Recharge', title_bn: 'মোবাইল রিচার্জ', description: 'Instant FlexiLoad recharge for all operators with a secure wallet.', details: 'GP, Robi, Airtel, Banglalink, Teletalk, Skitto, Brilliant, Ryze' },
  { key: 'internet', title: 'Internet Packages', title_bn: 'ইন্টারনেট প্যাকেজ', description: 'Data packs for every need, from daily to monthly validity.', details: 'Daily, weekly and monthly packs — all operators' },
  { key: 'drive', title: 'Drive & Special Offers', title_bn: 'ড্রাইভ ও স্পেশাল অফার', description: 'Drive packs, minute offers and combo deals at the lowest prices.', details: 'Promotional drive packs, minute & combo offers' },
  { key: 'bill', title: 'Bill Payment', title_bn: 'বিল পেমেন্ট', description: 'Pay electricity bills online without visiting the office.', details: 'Palli Bidyut, DPDC & DESCO postpaid bills' },
  { key: 'banking', title: 'Mobile Banking', title_bn: 'মোবাইল ব্যাংকিং', description: 'Send money to any mobile banking account in seconds.', details: 'bKash, Nagad, Rocket, Upay, Sure Cash' },
  { key: 'addmoney', title: 'Add Money & Cash Out', title_bn: 'টাকা যোগ ও ক্যাশ আউট', description: 'Top up your wallet and withdraw anytime.', details: 'Add money via mobile banking, 24/7 withdrawal request' },
];
// Default "How it works" notice (admin-editable in Settings, v1.2).
const DEFAULT_NOTICE_EN = '1. Register with phone + 4-digit PIN. Opening an account costs Tk299 (bKash/Nagad + TrxID) — the admin approves your account after verifying the payment, then you can log in.\n2. Send money via bKash/Nagad to the payment number and submit the TrxID — the admin approves it and your balance is credited, plus an instant 1% bonus.\n3. Daily commission 1% on wallet balance — Tk1000 earns Tk10/day, Tk300/month. Referral bonus money earns no daily commission.\n4. If someone registers via your referral link and gets approved, you get a Tk20 commission.\n5. Buying an offer deducts from your wallet; the admin fulfils the recharge/offer manually. If the admin rejects it, you are refunded.\n6. Minimum withdrawal Tk500, 5% charge (withdraw Tk1000, receive Tk950).';
const DEFAULT_NOTICE_BN = '১. ফোন নম্বর + ৪ সংখ্যার PIN দিয়ে রেজিস্টার করুন। একাউন্ট খুলতে ৳২৯৯ জমা দিতে হবে (bKash/Nagad + TrxID) — অ্যাডমিন দেখে একাউন্ট approve করলে তবেই লগইন করতে পারবেন।\n২. পেমেন্ট নম্বরে bKash/Nagad-এ Send Money করে TrxID জমা দিন — অ্যাডমিন অনুমোদন দিলে ব্যালেন্সে যোগ হবে, সাথে সাথে ১% বোনাস পাবেন।\n৩. ওয়ালেট ব্যালেন্সের উপর প্রতিদিন ১% কমিশন — ৳১০০০ থাকলে দিনে ৳১০, মাসে ৳৩০০। রেফারেল বোনাসের টাকায় দৈনিক কমিশন হয় না।\n৪. আপনার রেফারেল লিংক দিয়ে কেউ একাউন্ট খুলে approve হলে আপনি ৳২০ কমিশন পাবেন।\n৫. অফার কিনলে ওয়ালেট থেকে টাকা কাটবে, অ্যাডমিন নিজে হাতে রিচার্জ/অফার দেবেন। অ্যাডমিন বাতিল করলে টাকা ফেরত পাবেন।\n৬. টাকা তুলতে হলে কমপক্ষে ৳৫০০ হতে হবে, ৫% চার্জ কাটবে (৳১০০০ তুললে ৳৯৫০ পাবেন)।';
const MAX_BILL_PHOTO_BYTES = 600 * 1024; // bill-paper photo, max ~600 KB decoded

// ---------------- Pure money helpers (exported for tests) ----------------
function calcCommission(balance) {
  if (!balance || balance <= 0) return 0;
  return Math.round(balance * DAILY_COMMISSION_RATE * 100) / 100;
}
// Commission base: total balance minus the commission-exempt referral
// bonus portion. Referral bonus money never earns daily commission.
function calcCommissionBase(balance, bonusBalance) {
  return Math.max(0, Number(balance || 0) - Number(bonusBalance || 0));
}
function calcWithdraw(amount) {
  const charge = Math.round(amount * WITHDRAW_CHARGE_RATE * 100) / 100;
  return { charge, net: Math.round((amount - charge) * 100) / 100 };
}
// Instant 1% bonus on every approved deposit (v1.1). The old rule
// "Tk20 bonus on deposits of Tk1000+" was cancelled by the owner.
function calcInstantBonus(amount) {
  if (!amount || amount <= 0) return 0;
  return Math.round(amount * INSTANT_BONUS_RATE * 100) / 100;
}
function makeReferralCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[crypto.randomInt(chars.length)];
  return code;
}
// v1.5: reseller commission on one downline sale — the earner's own
// level rate per Tk1000 of the sale price, rounded to 2 decimals.
function calcResellerCommission(price, ratePer1000) {
  if (!price || price <= 0 || !ratePer1000 || ratePer1000 <= 0) return 0;
  return Math.round(price * ratePer1000 / 1000 * 100) / 100;
}
// v1.5: who can create a downline account at which level. The creator's
// level must be strictly higher than the created level; Retailer and
// below (customer, moderator) create none. Admin can create any level.
function canCreateDownline(creatorRole, targetLevel) {
  if (!RESELLER_LEVELS.includes(targetLevel)) return false;
  const creator = LEVEL_RANK[creatorRole];
  if (creator === undefined) return false;
  return creator > LEVEL_RANK[targetLevel];
}
// v1.5: who can give balance to whom. The giver's level must be
// strictly higher than the receiver's; moderators are outside the
// hierarchy and never transfer.
function canTransfer(fromRole, toRole) {
  if (fromRole === 'moderator' || toRole === 'moderator') return false;
  const from = LEVEL_RANK[fromRole], to = LEVEL_RANK[toRole];
  if (from === undefined || to === undefined) return false;
  return from > to;
}
function dhakaDate() {
  // YYYY-MM-DD in Asia/Dhaka (UTC+6)
  return new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);
}

// ---------------- Database (PostgreSQL only) ----------------
// DATABASE_URL is checked when the server actually starts (initDb),
// so `node test.js` can still run its pure-logic tests without a DB.
const DATABASE_URL = process.env.DATABASE_URL;
const dbUrl = DATABASE_URL ? new URL(DATABASE_URL) : null;
const isLocalDb = dbUrl ? ['localhost', '127.0.0.1', '::1'].includes(dbUrl.hostname) : false;
const pool = DATABASE_URL ? new Pool({
  connectionString: DATABASE_URL,
  ssl: isLocalDb ? false : { rejectUnauthorized: false },
  max: 10,
  idleTimeoutMillis: 30000,
}) : null;
if (pool) pool.on('error', (err) => console.error('Unexpected pool error:', err));

const SEED_OFFERS = [
  // recharge packs
  { operator: 'All', type: 'recharge', title: 'Starter', title_bn: 'স্টার্টার', description: 'Any amount recharge, all operators, instant delivery', price: 50, validity_days: 0, details: 'Any amount top-up' },
  { operator: 'All', type: 'recharge', title: 'Value Pack', title_bn: 'ভ্যালু প্যাক', description: 'Tk200 talktime + 1GB data bonus', price: 200, validity_days: 7, details: 'Tk200 talktime + 1GB data' },
  { operator: 'All', type: 'recharge', title: 'Power Pack', title_bn: 'পাওয়ার প্যাক', description: 'Tk500 talktime + 5GB data bonus', price: 500, validity_days: 30, details: 'Tk500 talktime + 5GB data' },
  { operator: 'All', type: 'recharge', title: 'Unlimited', title_bn: 'আনলিমিটেড', description: 'Unlimited calls + 20GB data', price: 999, validity_days: 30, details: 'Unlimited calls + 20GB data' },
  // internet
  { operator: 'All', type: 'internet', title: '3GB Daily Pack', title_bn: '৩ জিবি ডেইলি প্যাক', description: '3GB high-speed data for 24 hours', price: 49, validity_days: 1, details: '3GB data, 24 hours' },
  { operator: 'All', type: 'internet', title: '10GB Weekly', title_bn: '১০ জিবি উইকলি', description: '10GB data valid for 7 days', price: 149, validity_days: 7, details: '10GB data, 7 days' },
  { operator: 'All', type: 'internet', title: '30GB Monthly', title_bn: '৩০ জিবি মান্থলি', description: '30GB data valid for 30 days', price: 499, validity_days: 30, details: '30GB data, 30 days' },
  // sms
  { operator: 'All', type: 'sms', title: '500 SMS Pack', title_bn: '৫০০ এসএমএস প্যাক', description: '500 SMS valid for 7 days', price: 29, validity_days: 7, details: '500 SMS, 7 days' },
  { operator: 'All', type: 'sms', title: '2000 SMS Pack', title_bn: '২০০০ এসএমএস প্যাক', description: '2000 SMS valid for 30 days', price: 99, validity_days: 30, details: '2000 SMS, 30 days' },
  { operator: 'All', type: 'sms', title: 'Unlimited SMS', title_bn: 'আনলিমিটেড এসএমএস', description: 'Unlimited SMS for 30 days', price: 199, validity_days: 30, details: 'Unlimited SMS, 30 days' },
  // minutes
  { operator: 'All', type: 'minute', title: '100 Minutes', title_bn: '১০০ মিনিট', description: '100 voice minutes for 7 days', price: 39, validity_days: 7, details: '100 minutes, 7 days' },
  { operator: 'All', type: 'minute', title: '500 Minutes', title_bn: '৫০০ মিনিট', description: '500 voice minutes for 30 days', price: 199, validity_days: 30, details: '500 minutes, 30 days' },
  { operator: 'All', type: 'minute', title: 'Unlimited Calls', title_bn: 'আনলিমিটেড কল', description: 'Unlimited on-net calls for 30 days', price: 349, validity_days: 30, details: 'Unlimited calls, 30 days' },
  // drive & combo (v1.2.1: these were missing from the original seed, so
  // the Drive service detail view was empty — see the migration below).
  // v1.5: each drive offer carries a real operator, so its card shows
  // the operator logo instead of the "All" badge.
  { operator: 'Grameenphone', type: 'drive', title: 'Drive Pack 5GB', title_bn: 'ড্রাইভ প্যাক ৫ জিবি', description: '5GB drive data pack — Grameenphone', price: 99, validity_days: 7, details: '5GB data, 7 days' },
  { operator: 'Robi', type: 'combo', title: 'Drive Combo 10GB + 200 Min', title_bn: 'ড্রাইভ কম্বো ১০ জিবি + ২০০ মিনিট', description: '10GB data + 200 voice minutes combo pack — Robi', price: 199, validity_days: 30, details: '10GB data + 200 minutes, 30 days' },
  { operator: 'Banglalink', type: 'drive', title: 'Drive Special 20GB', title_bn: 'ড্রাইভ স্পেশাল ২০ জিবি', description: '20GB drive data pack — Banglalink', price: 299, validity_days: 30, details: '20GB data, 30 days' },
];

async function initDb() {
  if (!pool) throw new Error('DATABASE_URL is not set. See README.md — "Neon free database setup".');
  await pool.query(`
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT UNIQUE,
  email TEXT UNIQUE,
  pin_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'customer',
  balance NUMERIC(12,2) NOT NULL DEFAULT 0,
  bonus_balance NUMERIC(12,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'approved',
  signup_method TEXT,
  signup_trxid TEXT UNIQUE,
  referral_code TEXT UNIQUE,
  referred_by INTEGER REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT users_contact_check CHECK (phone IS NOT NULL OR email IS NOT NULL)
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS offers (
  id SERIAL PRIMARY KEY,
  operator TEXT NOT NULL DEFAULT 'All',
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  title_bn TEXT,
  description TEXT NOT NULL DEFAULT '',
  price NUMERIC(12,2) NOT NULL,
  validity_days INTEGER NOT NULL DEFAULT 0,
  details TEXT NOT NULL DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS deposits (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  method TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  trxid TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  decided_at TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  offer_id INTEGER REFERENCES offers(id),
  offer_title TEXT NOT NULL,
  operator TEXT NOT NULL,
  target_number TEXT NOT NULL,
  price NUMERIC(12,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  order_kind TEXT NOT NULL DEFAULT 'offer',
  bill_type TEXT,
  bill_month TEXT,
  account_number TEXT,
  bill_photo TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS withdrawals (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  method TEXT NOT NULL,
  number TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  charge NUMERIC(12,2) NOT NULL,
  net NUMERIC(12,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  decided_at TIMESTAMPTZ
);
CREATE TABLE IF NOT EXISTS transactions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  type TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  description TEXT NOT NULL,
  ref_type TEXT,
  ref_id INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS commission_log (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  amount NUMERIC(12,2) NOT NULL,
  balance_before NUMERIC(12,2) NOT NULL,
  commission_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, commission_date)
);
-- v1.1: Tk299 account-opening fee payments, one per new account.
-- The fee is NOT wallet credit; it only proves the user paid to open
-- the account, and the admin approves/rejects the account on it.
CREATE TABLE IF NOT EXISTS signup_payments (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  method TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  trxid TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  decided_at TIMESTAMPTZ
);
-- v1.1: SEPARATE FUND for offer sales. Every offer order adds its
-- price here (+amount); a rejected/cancelled order removes it
-- (-amount, refunded to the customer). Fund total = SUM(amount).
CREATE TABLE IF NOT EXISTS fund_entries (
  id SERIAL PRIMARY KEY,
  order_id INTEGER REFERENCES orders(id),
  user_id INTEGER NOT NULL REFERENCES users(id),
  amount NUMERIC(12,2) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- v1.2: Fund OUT (payouts). When the admin completes an order the
-- amount is paid out to fulfil it; approving a withdrawal also pays
-- money out. Fund OUT total = SUM(amount). Kept separate from the
-- Fund IN (offer sales) above.
CREATE TABLE IF NOT EXISTS payout_entries (
  id SERIAL PRIMARY KEY,
  order_id INTEGER REFERENCES orders(id),
  withdrawal_id INTEGER REFERENCES withdrawals(id),
  user_id INTEGER NOT NULL REFERENCES users(id),
  amount NUMERIC(12,2) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- v1.2: manageable services ("Our Services"). Admin only can add,
-- edit or delete these; the frontend renders its cards from them.
CREATE TABLE IF NOT EXISTS services (
  id SERIAL PRIMARY KEY,
  service_key TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  title_bn TEXT,
  description TEXT NOT NULL DEFAULT '',
  details TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS payout_entries_idx ON payout_entries (created_at);
CREATE INDEX IF NOT EXISTS transactions_user_idx ON transactions (user_id, created_at);
CREATE INDEX IF NOT EXISTS orders_user_idx ON orders (user_id, created_at);
CREATE INDEX IF NOT EXISTS fund_entries_idx ON fund_entries (created_at);
-- v1.5: reseller commission earned on a downline sale — one row per
-- earner per order (each upline earns their own level rate).
CREATE TABLE IF NOT EXISTS reseller_commissions (
  id SERIAL PRIMARY KEY,
  order_id INTEGER REFERENCES orders(id),
  buyer_id INTEGER NOT NULL REFERENCES users(id),
  earner_id INTEGER NOT NULL REFERENCES users(id),
  level TEXT NOT NULL,
  rate_per_1000 NUMERIC(8,2) NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS reseller_commissions_earner_idx ON reseller_commissions (earner_id, created_at);
`);

  // v1.1 migration: add the new columns to a v1.0 database (no-ops on a
  // fresh database, where the CREATE TABLE above already has them).
  // Existing users keep status 'approved' — nobody is locked out.
  await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS bonus_balance NUMERIC(12,2) NOT NULL DEFAULT 0");
  await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'approved'");
  await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS signup_method TEXT");
  await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS signup_trxid TEXT");
  await pool.query("CREATE UNIQUE INDEX IF NOT EXISTS users_signup_trxid_idx ON users (signup_trxid)");
  // v1.2 migration: orders gain kind/bill columns; services, payout
  // fund and the editable notice are new.
  await pool.query("ALTER TABLE orders ADD COLUMN IF NOT EXISTS order_kind TEXT NOT NULL DEFAULT 'offer'");
  await pool.query("ALTER TABLE orders ADD COLUMN IF NOT EXISTS bill_type TEXT");
  await pool.query("ALTER TABLE orders ADD COLUMN IF NOT EXISTS bill_month TEXT");
  await pool.query("ALTER TABLE orders ADD COLUMN IF NOT EXISTS account_number TEXT");
  await pool.query("ALTER TABLE orders ADD COLUMN IF NOT EXISTS bill_photo TEXT");

  // Seed the admin account FIRST (before any customer can register).
  // The PIN comes only from the ADMIN_PIN environment variable and is
  // bcrypt-hashed here; the plain value is never stored anywhere.
  const adminPin = process.env.ADMIN_PIN;
  const admin = await pool.query('SELECT id, role FROM users WHERE email = $1', [ADMIN_EMAIL]);
  if (admin.rows.length === 0) {
    const pinHash = adminPin && /^\d{4}$/.test(adminPin)
      ? bcrypt.hashSync(adminPin, 10)
      : bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), 10);
    await pool.query(
      "INSERT INTO users (name, email, pin_hash, role, referral_code) VALUES ($1, $2, $3, 'admin', $4)",
      [ADMIN_NAME, ADMIN_EMAIL, pinHash, makeReferralCode()]
    );
    console.log(adminPin ? 'Seeded admin account.' : 'Seeded admin account with a random PIN — set ADMIN_PIN env var to enable admin login.');
  }
  await pool.query(
    "INSERT INTO settings (key, value) VALUES ('payment_number', $1) ON CONFLICT (key) DO NOTHING",
    [DEFAULT_PAYMENT_NUMBER]
  );
  await pool.query(
    "INSERT INTO settings (key, value) VALUES ('payment_methods', $1) ON CONFLICT (key) DO NOTHING",
    ['bKash,Nagad']
  );
  const offerCount = await pool.query('SELECT COUNT(*) AS c FROM offers');
  if (Number(offerCount.rows[0].c) === 0) {
    for (const o of SEED_OFFERS) {
      await pool.query(
        'INSERT INTO offers (operator, type, title, title_bn, description, price, validity_days, details) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
        [o.operator, o.type, o.title, o.title_bn, o.description, o.price, o.validity_days, o.details]
      );
    }
    console.log('Seeded', SEED_OFFERS.length, 'offers.');
  }
  // v1.2.1 migration (fixed in v1.3): databases seeded before v1.2.1 have
  // 13 offers and no drive/combo offers at all, so the Drive detail view
  // was empty. Add any missing drive/combo offers by title — the old
  // count==0 check skipped the whole migration when even one drive
  // offer already existed, so a DB with one drive offer never got the
  // other two. The title check makes this idempotent: no duplicates.
  const driveOffers = SEED_OFFERS.filter((o) => o.type === 'drive' || o.type === 'combo');
  for (const o of driveOffers) {
    await pool.query(
      `INSERT INTO offers (operator, type, title, title_bn, description, price, validity_days, details)
       SELECT $1,$2,$3,$4,$5,$6,$7,$8 WHERE NOT EXISTS (SELECT 1 FROM offers WHERE title = $3)`,
      [o.operator, o.type, o.title, o.title_bn, o.description, o.price, o.validity_days, o.details]
    );
  }
  // v1.2: seed the 6 services (manageable by admin) and the default
  // "How it works" notice (admin-editable in Settings).
  const svcCount = await pool.query('SELECT COUNT(*) AS c FROM services');
  if (Number(svcCount.rows[0].c) === 0) {
    for (let i = 0; i < SEED_SERVICES.length; i++) {
      const s = SEED_SERVICES[i];
      await pool.query(
        'INSERT INTO services (service_key, title, title_bn, description, details, sort_order) VALUES ($1,$2,$3,$4,$5,$6)',
        [s.key, s.title, s.title_bn, s.description, s.details, i]
      );
    }
    console.log('Seeded', SEED_SERVICES.length, 'services.');
  }
  // v1.5 migration: the seeded drive offers were 'All' (their cards
  // showed the "All" badge). Give them real operators so the cards show
  // the operator logo. Only touches rows still on 'All' — an admin-set
  // operator is never overwritten. Idempotent.
  await pool.query("UPDATE offers SET operator='Grameenphone', description='5GB drive data pack — Grameenphone' WHERE title='Drive Pack 5GB' AND operator='All'");
  await pool.query("UPDATE offers SET operator='Robi', description='10GB data + 200 voice minutes combo pack — Robi' WHERE title='Drive Combo 10GB + 200 Min' AND operator='All'");
  await pool.query("UPDATE offers SET operator='Banglalink', description='20GB drive data pack — Banglalink' WHERE title='Drive Special 20GB' AND operator='All'");
  // v1.5: reseller commission rates per Tk1000 of downline sales
  // (admin-editable in Settings; the seed only fills missing keys).
  for (const [lvl, rate] of Object.entries(DEFAULT_COMMISSION_RATES)) {
    await pool.query(
      "INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING",
      ['rate_' + lvl, String(rate)]
    );
  }
  await pool.query(
    "INSERT INTO settings (key, value) VALUES ('notice_en', $1) ON CONFLICT (key) DO NOTHING",
    [DEFAULT_NOTICE_EN]
  );
  await pool.query(
    "INSERT INTO settings (key, value) VALUES ('notice_bn', $1) ON CONFLICT (key) DO NOTHING",
    [DEFAULT_NOTICE_BN]
  );
  await pool.query('DELETE FROM sessions WHERE expires_at < NOW()');
}

async function withTx(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (e) {
    try { await client.query('ROLLBACK'); } catch {}
    throw e;
  } finally {
    client.release();
  }
}

// Daily 1% commission: credits once per user per Dhaka day, only on the
// COMMISSIONABLE balance (total balance minus the commission-exempt
// referral-bonus portion). Called on login/me and by the admin run-all
// endpoint.
async function accrueCommission(client, userId) {
  const today = dhakaDate();
  const done = await client.query(
    'SELECT id FROM commission_log WHERE user_id = $1 AND commission_date = $2', [userId, today]
  );
  if (done.rows.length) return 0;
  const u = await client.query('SELECT balance, bonus_balance FROM users WHERE id = $1 FOR UPDATE', [userId]);
  if (!u.rows.length) return 0;
  const balance = Number(u.rows[0].balance);
  const base = calcCommissionBase(balance, Number(u.rows[0].bonus_balance));
  const amount = calcCommission(base);
  if (amount <= 0) return 0;
  await client.query('UPDATE users SET balance = balance + $1 WHERE id = $2', [amount, userId]);
  await client.query(
    'INSERT INTO commission_log (user_id, amount, balance_before, commission_date) VALUES ($1,$2,$3,$4)',
    [userId, amount, base, today]
  );
  await client.query(
    "INSERT INTO transactions (user_id, type, amount, description) VALUES ($1,'commission',$2,$3)",
    [userId, amount, 'Daily commission 1% — ' + today]
  );
  return amount;
}

// Spend from a wallet: commissionable money is spent first, the
// commission-exempt referral-bonus portion only when the commissionable
// part runs out. Caller must hold a row lock (FOR UPDATE) or run inside
// withTx with the user row already locked by the caller.
async function deductBalance(client, userId, amount) {
  const u = await client.query('SELECT balance, bonus_balance FROM users WHERE id = $1 FOR UPDATE', [userId]);
  const balance = Number(u.rows[0].balance);
  const bonus = Number(u.rows[0].bonus_balance);
  const commissionable = Math.max(0, balance - bonus);
  const fromBonus = Math.max(0, amount - commissionable);
  await client.query(
    'UPDATE users SET balance = balance - $1, bonus_balance = bonus_balance - $2 WHERE id = $3',
    [amount, fromBonus, userId]
  );
}
// Credit a wallet. exempt=true credits the commission-exempt referral
// bonus portion as well (referral bonus never earns daily commission).
async function creditBalance(client, userId, amount, exempt) {
  if (exempt) {
    await client.query('UPDATE users SET balance = balance + $1, bonus_balance = bonus_balance + $1 WHERE id = $2', [amount, userId]);
  } else {
    await client.query('UPDATE users SET balance = balance + $1 WHERE id = $2', [amount, userId]);
  }
}

// ---------------- Helpers ----------------
function hashPin(pin) { return bcrypt.hashSync(pin, 10); }
function verifyPin(pin, stored) {
  try { return bcrypt.compareSync(pin, stored); } catch { return false; }
}
function validPhone(p) { return typeof p === 'string' && /^01[3-9]\d{8}$/.test(p.trim()); }
function validEmail(e) { return typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim()); }
function validPin(p) { return typeof p === 'string' && /^\d{4}$/.test(p); }
function validAmount(a) { return Number.isInteger(a) && a > 0 && a <= 1000000; }
function parseCookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach(c => {
    const i = c.indexOf('=');
    if (i > -1) out[c.slice(0, i).trim()] = decodeURIComponent(c.slice(i + 1).trim());
  });
  return out;
}
async function getSetting(key) {
  const r = await pool.query('SELECT value FROM settings WHERE key = $1', [key]);
  return r.rows.length ? r.rows[0].value : null;
}
// v1.5: reseller commission rates per Tk1000 (admin-editable settings;
// missing or invalid values fall back to the defaults).
async function getCommissionRates() {
  const rates = { ...DEFAULT_COMMISSION_RATES };
  for (const lvl of RESELLER_LEVELS) {
    const v = await getSetting('rate_' + lvl);
    if (v === null) continue;
    const n = Number(v);
    if (Number.isFinite(n) && n >= 0 && n <= 1000) rates[lvl] = n;
  }
  return rates;
}
function publicUser(u) {
  return { id: u.id, name: u.name, phone: u.phone || null, email: u.email || null, role: u.role, status: u.status || 'approved', balance: Number(u.balance), bonus_balance: Number(u.bonus_balance || 0), referral_code: u.referral_code || null };
}
const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const loginLocks = new Map();
function isLocked(id) {
  const e = loginLocks.get(id);
  return e && e.lockedUntil && Date.now() < e.lockedUntil;
}
function noteFailedLogin(id) {
  const e = loginLocks.get(id) || { fails: 0, lockedUntil: 0 };
  e.fails += 1;
  if (e.fails >= 5) { e.lockedUntil = Date.now() + 15 * 60 * 1000; e.fails = 0; }
  loginLocks.set(id, e);
}

// ---------------- App ----------------
const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' })); // bill-photo uploads (base64, max ~600 KB decoded)
// v1.3 PWA: the manifest must be served as application/manifest+json
// (some browsers/CDNs serve .webmanifest as octet-stream otherwise,
// which breaks installability checks).
app.use(express.static(path.join(__dirname, 'public'), {
  setHeaders(res, filePath) {
    if (filePath.endsWith('.webmanifest')) res.setHeader('Content-Type', 'application/manifest+json');
    // The service worker must always be fresh, or a new deploy's shell
    // can stay cached behind the old worker.
    if (filePath.endsWith('/sw.js')) res.setHeader('Cache-Control', 'no-cache');
  },
}));

async function createSession(req, res, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const exp = new Date(Date.now() + SESSION_DAYS * 24 * 3600 * 1000);
  await pool.query('INSERT INTO sessions (token, user_id, expires_at) VALUES ($1, $2, $3)', [token, userId, exp]);
  // v1.2.1: `secure` follows the request that actually logged in (trust
  // proxy is on, so req.protocol honours X-Forwarded-Proto on Render).
  // The old code keyed it off NODE_ENV, so a production build served over
  // plain http could never store the cookie and every reload logged out.
  res.cookie('session', token, {
    httpOnly: true, sameSite: 'lax',
    secure: req.protocol === 'https',
    path: '/', maxAge: SESSION_DAYS * 24 * 3600 * 1000,
  });
}

async function auth(req, res, next) {
  const token = parseCookies(req).session;
  if (!token) return res.status(401).json({ error: 'Please log in' });
  const r = await pool.query(
    `SELECT u.id, u.name, u.phone, u.email, u.role, u.balance, u.referral_code, s.expires_at
     FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = $1`, [token]
  );
  const row = r.rows[0];
  if (!row || new Date(row.expires_at) < new Date()) {
    if (row) await pool.query('DELETE FROM sessions WHERE token = $1', [token]);
    return res.status(401).json({ error: 'Session expired, please log in again' });
  }
  req.user = { id: row.id, name: row.name, phone: row.phone, email: row.email, role: row.role, balance: Number(row.balance), referral_code: row.referral_code };
  next();
}
function adminOnly(req, res, next) {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  next();
}
function staffOnly(req, res, next) {
  if (req.user.role !== 'admin' && req.user.role !== 'moderator') return res.status(403).json({ error: 'Admin / moderator only' });
  next();
}
// v1.2: only customers can place orders — staff (admin/moderator)
// cannot buy offers. v1.5: resellers (retailer/dealer/dgm/house) CAN
// buy offers too — they sell them on to their own customers. Only
// admin/moderator staff cannot buy.
function buyerOnly(req, res, next) {
  if (req.user.role !== 'customer' && !RESELLER_LEVELS.includes(req.user.role)) return res.status(403).json({ error: 'Staff accounts cannot buy offers' });
  next();
}

// ---------------- Public API ----------------
app.get('/api/health', (req, res) => res.json({ ok: true }));
app.get('/api/public', ah(async (req, res) => {
  const offers = await pool.query('SELECT * FROM offers WHERE active = TRUE ORDER BY type, price');
  const services = await pool.query("SELECT * FROM services WHERE active = TRUE ORDER BY sort_order, id");
  res.json({
    contact_phone: CONTACT_PHONE, contact_email: ADMIN_EMAIL,
    operators: OPERATORS, offer_types: OFFER_TYPES,
    offers: offers.rows,
    services: services.rows.map((s) => ({ id: s.id, key: s.service_key, title: s.title, title_bn: s.title_bn, description: s.description, details: s.details })),
    notice: { en: await getSetting('notice_en') || DEFAULT_NOTICE_EN, bn: await getSetting('notice_bn') || DEFAULT_NOTICE_BN },
    rules: {
      daily_commission: '1%', referral_bonus: REFERRAL_BONUS,
      referral_bonus_to: 'referrer',
      instant_bonus: '1% on every approved deposit',
      signup_fee: SIGNUP_FEE,
      min_withdraw: MIN_WITHDRAW, withdraw_charge: '5%',
      reseller_commission_per_1000: await getCommissionRates(),
    },
  });
}));
app.get('/api/services', ah(async (req, res) => {
  const r = await pool.query("SELECT id, service_key AS key, title, title_bn, description, details FROM services WHERE active = TRUE ORDER BY sort_order, id");
  res.json(r.rows);
}));
app.get('/api/offers', ah(async (req, res) => {
  const offers = await pool.query('SELECT * FROM offers WHERE active = TRUE ORDER BY type, price');
  res.json(offers.rows);
}));

app.post('/api/register', ah(async (req, res) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const phone = typeof req.body.phone === 'string' ? req.body.phone.trim() : '';
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const pin = req.body.pin;
  const ref = typeof req.body.ref === 'string' ? req.body.ref.trim().toUpperCase() : '';
  // v1.1: every new account pays a Tk299 opening fee at registration
  // (bKash/Nagad to the payment number + TrxID). The admin approves the
  // account after seeing the payment; the fee is NOT wallet credit.
  const signupMethod = req.body.signup_method;
  const signupTrxid = typeof req.body.signup_trxid === 'string' ? req.body.signup_trxid.trim().toUpperCase() : '';
  if (!name || name.length > 60) return res.status(400).json({ error: 'Enter a valid name' });
  if (!phone && !email) return res.status(400).json({ error: 'Give a mobile number or an email' });
  if (phone && !validPhone(phone)) return res.status(400).json({ error: 'Enter a valid mobile number (01XXXXXXXXX)' });
  if (email && !validEmail(email)) return res.status(400).json({ error: 'Enter a valid email address' });
  if (!validPin(pin)) return res.status(400).json({ error: 'Enter a 4-digit PIN' });
  const methods = (await getSetting('payment_methods') || 'bKash,Nagad').split(',');
  if (!methods.includes(signupMethod)) return res.status(400).json({ error: 'Choose how you paid the Tk299 account-opening fee' });
  if (!/^[A-Z0-9]{6,20}$/.test(signupTrxid)) return res.status(400).json({ error: 'Enter the TrxID of your Tk299 account-opening fee payment' });
  if (phone) {
    const e = await pool.query('SELECT id FROM users WHERE phone = $1', [phone]);
    if (e.rows.length) return res.status(409).json({ error: 'An account already exists with this number, please log in' });
  }
  if (email) {
    const e = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (e.rows.length) return res.status(409).json({ error: 'An account already exists with this email, please log in' });
  }
  const used = await pool.query('SELECT id FROM signup_payments WHERE trxid = $1', [signupTrxid]);
  if (used.rows.length) return res.status(409).json({ error: 'This TrxID has already been used for an account-opening fee' });
  let referrerId = null;
  if (ref) {
    const r = await pool.query('SELECT id FROM users WHERE referral_code = $1', [ref]);
    if (r.rows.length) referrerId = r.rows[0].id;
  }
  const id = await withTx(async (client) => {
    let code = makeReferralCode();
    for (let i = 0; i < 5; i++) {
      const c = await client.query('SELECT id FROM users WHERE referral_code = $1', [code]);
      if (!c.rows.length) break;
      code = makeReferralCode();
    }
    const r = await client.query(
      "INSERT INTO users (name, phone, email, pin_hash, referral_code, referred_by, status, signup_method, signup_trxid) VALUES ($1,$2,$3,$4,$5,$6,'pending',$7,$8) RETURNING id",
      [name, phone || null, email || null, hashPin(pin), code, referrerId, signupMethod, signupTrxid]
    );
    const newId = r.rows[0].id;
    await client.query(
      'INSERT INTO signup_payments (user_id, method, amount, trxid) VALUES ($1,$2,$3,$4)',
      [newId, signupMethod, SIGNUP_FEE, signupTrxid]
    );
    // Referral bonus is NOT paid at registration: the referrer gets
    // Tk20 only when the admin approves this account (see approve).
    return newId;
  });
  // No session: a pending account cannot log in until the admin approves it.
  res.json({ ok: true, pending: true, message: 'Account submitted. The admin will approve it after verifying your Tk299 account-opening fee payment.' });
}));

app.post('/api/login', ah(async (req, res) => {
  const identifier = typeof req.body.identifier === 'string' ? req.body.identifier.trim()
    : (typeof req.body.phone === 'string' ? req.body.phone.trim() : '');
  const pin = req.body.pin;
  const isEmail = identifier.includes('@');
  const idKey = isEmail ? identifier.toLowerCase() : identifier;
  if (!validPin(pin) || (isEmail ? !validEmail(identifier) : !validPhone(identifier)))
    return res.status(400).json({ error: 'Enter a valid number/email and 4-digit PIN' });
  if (isLocked(idKey)) return res.status(429).json({ error: 'Too many wrong PIN attempts, try again in 15 minutes' });
  const r = isEmail
    ? await pool.query('SELECT * FROM users WHERE email = $1', [idKey])
    : await pool.query('SELECT * FROM users WHERE phone = $1', [identifier]);
  const user = r.rows[0];
  if (!user || !verifyPin(pin, user.pin_hash)) {
    noteFailedLogin(idKey);
    return res.status(401).json({ error: 'Number/email or PIN is wrong' });
  }
  // v1.1: a new account cannot log in until the admin approves it
  // (after verifying the Tk299 account-opening fee).
  if (user.status === 'pending') {
    return res.status(403).json({ error: 'Your account is waiting for admin approval — the admin approves it after verifying your Tk299 account-opening fee payment.' });
  }
  if (user.status === 'rejected') {
    return res.status(403).json({ error: 'Your account was not approved. Please contact the admin.' });
  }
  loginLocks.delete(idKey);
  // Daily commission accrues on login (once per Dhaka day).
  await withTx(async (client) => { await accrueCommission(client, user.id); });
  await createSession(req, res, user.id);
  const fresh = await pool.query('SELECT * FROM users WHERE id = $1', [user.id]);
  res.json({ ok: true, user: publicUser(fresh.rows[0]) });
}));

app.post('/api/logout', ah(async (req, res) => {
  const token = parseCookies(req).session;
  if (token) await pool.query('DELETE FROM sessions WHERE token = $1', [token]);
  res.clearCookie('session', { path: '/' });
  res.json({ ok: true });
}));

// ---------------- Customer API ----------------
app.get('/api/me', auth, ah(async (req, res) => {
  await withTx(async (client) => { await accrueCommission(client, req.user.id); });
  const r = await pool.query('SELECT * FROM users WHERE id = $1', [req.user.id]);
  res.json({ user: publicUser(r.rows[0]), payment_number: await getSetting('payment_number'), payment_methods: await getSetting('payment_methods') });
}));

app.get('/api/wallet', auth, ah(async (req, res) => {
  await withTx(async (client) => { await accrueCommission(client, req.user.id); });
  const user = await pool.query('SELECT balance FROM users WHERE id = $1', [req.user.id]);
  const txs = await pool.query('SELECT * FROM transactions WHERE user_id = $1 ORDER BY id DESC LIMIT 100', [req.user.id]);
  const deps = await pool.query('SELECT * FROM deposits WHERE user_id = $1 ORDER BY id DESC LIMIT 50', [req.user.id]);
  const wds = await pool.query('SELECT * FROM withdrawals WHERE user_id = $1 ORDER BY id DESC LIMIT 50', [req.user.id]);
  const comms = await pool.query('SELECT * FROM commission_log WHERE user_id = $1 ORDER BY commission_date DESC LIMIT 60', [req.user.id]);
  res.json({ balance: Number(user.rows[0].balance), transactions: txs.rows, deposits: deps.rows, withdrawals: wds.rows, commissions: comms.rows });
}));

app.get('/api/referral', auth, ah(async (req, res) => {
  const me = await pool.query('SELECT referral_code FROM users WHERE id = $1', [req.user.id]);
  const refs = await pool.query('SELECT id, name, phone, created_at FROM users WHERE referred_by = $1 ORDER BY id DESC', [req.user.id]);
  res.json({ referral_code: me.rows[0].referral_code, bonus: REFERRAL_BONUS, referrals: refs.rows });
}));

// ---------------- v1.5: reseller downline ----------------
// A reseller's downline is the users who registered via their referral
// link (referred_by) plus accounts they created directly below them.
// House can create DGM/Dealer/Retailer, DGM can create Dealer/Retailer,
// Dealer can create Retailer, Retailer creates none. A created downline
// account skips the Tk299 fee and admin approval — the creating reseller
// vouches for it (the admin can still demote or delete it any time).
app.get('/api/downline', auth, ah(async (req, res) => {
  if (req.user.role === 'moderator') return res.status(403).json({ error: 'Moderators are not in the reseller hierarchy' });
  if (req.user.role === 'admin') {
    const r = await pool.query(
      'SELECT id, name, phone, email, role, status, balance, referred_by, created_at FROM users WHERE role = ANY($1) ORDER BY id ASC',
      [RESELLER_LEVELS]
    );
    return res.json(r.rows);
  }
  const r = await pool.query(
    'SELECT id, name, phone, email, role, status, balance, created_at FROM users WHERE referred_by = $1 ORDER BY id ASC',
    [req.user.id]
  );
  res.json(r.rows);
}));

app.post('/api/downline', auth, ah(async (req, res) => {
  const role = req.user.role;
  const level = req.body.level;
  if (!['admin', 'house', 'dgm', 'dealer'].includes(role)) {
    return res.status(403).json({ error: 'Only House, DGM or Dealer accounts can create downline accounts' });
  }
  if (!canCreateDownline(role, level)) {
    return res.status(403).json({ error: 'You can only create accounts below your own level' });
  }
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const phone = typeof req.body.phone === 'string' ? req.body.phone.trim() : '';
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const pin = req.body.pin;
  if (!name || name.length > 60) return res.status(400).json({ error: 'Enter a valid name' });
  if (!phone && !email) return res.status(400).json({ error: 'Give a mobile number or an email' });
  if (phone && !validPhone(phone)) return res.status(400).json({ error: 'Enter a valid mobile number (01XXXXXXXXX)' });
  if (email && !validEmail(email)) return res.status(400).json({ error: 'Enter a valid email address' });
  if (!validPin(pin)) return res.status(400).json({ error: 'Enter a 4-digit PIN' });
  if (phone) {
    const e = await pool.query('SELECT id FROM users WHERE phone = $1', [phone]);
    if (e.rows.length) return res.status(409).json({ error: 'An account already exists with this number' });
  }
  if (email) {
    const e = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (e.rows.length) return res.status(409).json({ error: 'An account already exists with this email' });
  }
  const id = await withTx(async (client) => {
    let code = makeReferralCode();
    for (let i = 0; i < 5; i++) {
      const c = await client.query('SELECT id FROM users WHERE referral_code = $1', [code]);
      if (!c.rows.length) break;
      code = makeReferralCode();
    }
    const r = await client.query(
      "INSERT INTO users (name, phone, email, pin_hash, role, referral_code, referred_by, status, signup_method) VALUES ($1,$2,$3,$4,$5,$6,$7,'approved','downline') RETURNING id, referral_code",
      [name, phone || null, email || null, hashPin(pin), level, code, req.user.id]
    );
    return r.rows[0];
  });
  res.json({ ok: true, id: id.id, referral_code: id.referral_code, role: level });
}));

// v1.5: an upper level can give balance to a lower level (downline).
// The giver must be strictly higher than the receiver; moderators are
// outside the hierarchy and never transfer.
app.post('/api/transfer', auth, ah(async (req, res) => {
  const toId = Number(req.body.to_user_id);
  const amount = req.body.amount;
  if (!Number.isInteger(toId)) return res.status(400).json({ error: 'Choose who receives the balance' });
  if (!validAmount(amount)) return res.status(400).json({ error: 'Enter a valid amount (1 – 1,000,000)' });
  if (toId === req.user.id) return res.status(400).json({ error: 'You cannot transfer balance to yourself' });
  const result = await withTx(async (client) => {
    const me = await client.query('SELECT name, role FROM users WHERE id = $1', [req.user.id]);
    const to = await client.query('SELECT id, name, role FROM users WHERE id = $1 FOR UPDATE', [toId]);
    if (!to.rows.length) return { status: 404, body: { error: 'User not found' } };
    if (!canTransfer(me.rows[0].role, to.rows[0].role)) {
      return { status: 403, body: { error: 'You can only give balance to someone below your level' } };
    }
    const bal = await client.query('SELECT balance FROM users WHERE id = $1 FOR UPDATE', [req.user.id]);
    if (Number(bal.rows[0].balance) < amount) return { status: 402, body: { error: 'Not enough balance' } };
    await deductBalance(client, req.user.id, amount);
    await client.query('UPDATE users SET balance = balance + $1 WHERE id = $2', [amount, toId]);
    await client.query(
      "INSERT INTO transactions (user_id, type, amount, description) VALUES ($1,'transfer_out',$2,$3)",
      [req.user.id, -amount, 'Balance given to ' + to.rows[0].name + ' (downline)']
    );
    await client.query(
      "INSERT INTO transactions (user_id, type, amount, description) VALUES ($1,'transfer_in',$2,$3)",
      [toId, amount, 'Balance received from ' + (me.rows[0].name || 'upline')]
    );
    return { status: 200, body: { ok: true } };
  });
  res.status(result.status).json(result.body);
}));

app.post('/api/deposits', auth, ah(async (req, res) => {
  const method = req.body.method;
  const amount = req.body.amount;
  const trxid = typeof req.body.trxid === 'string' ? req.body.trxid.trim().toUpperCase() : '';
  const methods = (await getSetting('payment_methods') || 'bKash,Nagad').split(',');
  if (!methods.includes(method)) return res.status(400).json({ error: 'Choose a payment method' });
  if (!validAmount(amount)) return res.status(400).json({ error: 'Enter a valid amount (1 – 1,000,000)' });
  if (!/^[A-Z0-9]{6,20}$/.test(trxid)) return res.status(400).json({ error: 'Enter a valid TrxID' });
  try {
    const r = await pool.query(
      'INSERT INTO deposits (user_id, method, amount, trxid) VALUES ($1,$2,$3,$4) RETURNING id',
      [req.user.id, method, amount, trxid]
    );
    res.json({ ok: true, id: r.rows[0].id });
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'This TrxID has already been used' });
    throw e;
  }
}));

app.get('/api/orders', auth, ah(async (req, res) => {
  const r = await pool.query('SELECT id, user_id, offer_id, offer_title, operator, target_number, price, status, order_kind, bill_type, bill_month, account_number, created_at, updated_at FROM orders WHERE user_id = $1 ORDER BY id DESC', [req.user.id]);
  res.json(r.rows);
}));

// Shared wallet-deduct + order + Fund IN logic (v1.1 fund, v1.2 kinds).
// Caller runs inside withTx and passes a locked-balance check result.
async function placeOrderTx(client, userId, o) {
  const u = await client.query('SELECT balance FROM users WHERE id = $1 FOR UPDATE', [userId]);
  const balance = Number(u.rows[0].balance);
  if (balance < o.price) return { status: 402, body: { error: 'Not enough balance — add money first', need: o.price - balance } };
  await deductBalance(client, userId, o.price);
  const ins = await client.query(
    'INSERT INTO orders (user_id, offer_id, offer_title, operator, target_number, price, order_kind, bill_type, bill_month, account_number, bill_photo) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id',
    [userId, o.offerId || null, o.title, o.operator, o.target, o.price, o.kind, o.billType || null, o.billMonth || null, o.accountNumber || null, o.billPhoto || null]
  );
  await client.query(
    "INSERT INTO transactions (user_id, type, amount, description, ref_type, ref_id) VALUES ($1,'order_payment',$2,$3,'order',$4)",
    [userId, -o.price, 'Order #' + ins.rows[0].id + ' — ' + o.title + ' (' + o.operator + ') to ' + o.target, ins.rows[0].id]
  );
  // Fund IN: the deducted amount is added to the offer-sale fund.
  await client.query(
    'INSERT INTO fund_entries (order_id, user_id, amount, description) VALUES ($1,$2,$3,$4)',
    [ins.rows[0].id, userId, o.price, 'Offer sale — ' + o.title + ' (' + o.operator + ')']
  );
  // v1.5: reseller commission — every reseller up the buyer's referral
  // chain earns their own level rate per Tk1000 of this sale (upline
  // share up the chain). Walk referred_by, max 10 levels, cycle-safe.
  const rates = await getCommissionRates();
  const seen = new Set([userId]);
  let upRow = await client.query('SELECT referred_by FROM users WHERE id = $1', [userId]);
  let upId = upRow.rows.length ? upRow.rows[0].referred_by : null;
  let depth = 0;
  while (upId && depth < 10 && !seen.has(upId)) {
    seen.add(upId);
    depth++;
    const up = await client.query('SELECT id, role, referred_by FROM users WHERE id = $1', [upId]);
    if (!up.rows.length) break;
    const anc = up.rows[0];
    if (RESELLER_LEVELS.includes(anc.role)) {
      const rate = rates[anc.role];
      const amt = calcResellerCommission(o.price, rate);
      if (amt > 0) {
        await client.query('UPDATE users SET balance = balance + $1 WHERE id = $2', [amt, anc.id]);
        await client.query(
          "INSERT INTO transactions (user_id, type, amount, description, ref_type, ref_id) VALUES ($1,'reseller_commission',$2,$3,'order',$4)",
          [anc.id, amt, 'Reseller commission (' + anc.role + ' ' + rate + '/1000) — order #' + ins.rows[0].id, ins.rows[0].id]
        );
        await client.query(
          'INSERT INTO reseller_commissions (order_id, buyer_id, earner_id, level, rate_per_1000, amount) VALUES ($1,$2,$3,$4,$5,$6)',
          [ins.rows[0].id, userId, anc.id, anc.role, rate, amt]
        );
      }
    }
    upId = anc.referred_by;
  }
  return { status: 200, body: { ok: true, id: ins.rows[0].id } };
}
// v1.2 Fund OUT: money the admin pays out when fulfilling an order or
// approving a withdrawal. Recorded once, when the staff action happens.
async function recordPayout(client, { orderId, withdrawalId, userId, amount, description }) {
  await client.query(
    'INSERT INTO payout_entries (order_id, withdrawal_id, user_id, amount, description) VALUES ($1,$2,$3,$4,$5)',
    [orderId || null, withdrawalId || null, userId, amount, description]
  );
}

app.post('/api/orders', auth, buyerOnly, ah(async (req, res) => {
  const offerId = Number(req.body.offer_id);
  const operator = typeof req.body.operator === 'string' ? req.body.operator.trim() : '';
  const target = typeof req.body.target_number === 'string' ? req.body.target_number.trim() : '';
  if (!Number.isInteger(offerId)) return res.status(400).json({ error: 'Choose an offer' });
  if (!OPERATORS.includes(operator) && operator !== 'All') return res.status(400).json({ error: 'Choose an operator' });
  if (!validPhone(target)) return res.status(400).json({ error: 'Enter a valid mobile number to recharge (01XXXXXXXXX)' });
  const offer = await pool.query('SELECT * FROM offers WHERE id = $1 AND active = TRUE', [offerId]);
  if (!offer.rows.length) return res.status(400).json({ error: 'Offer not found or inactive' });
  const o = offer.rows[0];
  const result = await withTx(async (client) => placeOrderTx(client, req.user.id, {
    offerId: o.id, title: o.title, operator, target, price: Number(o.price), kind: 'offer',
  }));
  res.status(result.status).json(result.body);
}));

// v1.2: custom recharge — any number + any amount (customer only).
app.post('/api/orders/custom', auth, buyerOnly, ah(async (req, res) => {
  const operator = typeof req.body.operator === 'string' ? req.body.operator.trim() : '';
  const target = typeof req.body.target_number === 'string' ? req.body.target_number.trim() : '';
  const amount = req.body.amount;
  if (!OPERATORS.includes(operator) && operator !== 'All') return res.status(400).json({ error: 'Choose an operator' });
  if (!validPhone(target)) return res.status(400).json({ error: 'Enter a valid mobile number to recharge (01XXXXXXXXX)' });
  if (!validAmount(amount) || amount < 10) return res.status(400).json({ error: 'Enter an amount of at least Tk10' });
  const result = await withTx(async (client) => placeOrderTx(client, req.user.id, {
    title: 'Custom Recharge', operator, target, price: amount, kind: 'custom_recharge',
  }));
  res.status(result.status).json(result.body);
}));

// v1.2: bill payment — Palli Bidyut prepaid/postpaid, month, account
// number and a bill-paper photo (base64 data URI, max ~600 KB decoded).
app.post('/api/orders/bill', auth, buyerOnly, ah(async (req, res) => {
  const billType = req.body.bill_type;
  const billMonth = typeof req.body.bill_month === 'string' ? req.body.bill_month.trim() : '';
  const accountNumber = typeof req.body.account_number === 'string' ? req.body.account_number.trim() : '';
  const amount = req.body.amount;
  const billPhoto = typeof req.body.bill_photo === 'string' ? req.body.bill_photo : '';
  if (!['prepaid', 'postpaid'].includes(billType)) return res.status(400).json({ error: 'Choose Prepaid or Postpaid' });
  if (!/^\d{4}-\d{2}$/.test(billMonth)) return res.status(400).json({ error: 'Choose the bill month' });
  if (!/^[A-Za-z0-9\-]{4,40}$/.test(accountNumber)) return res.status(400).json({ error: 'Enter a valid account number' });
  if (!validAmount(amount)) return res.status(400).json({ error: 'Enter a valid bill amount' });
  let photo = null;
  if (billPhoto) {
    const m = billPhoto.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (!m) return res.status(400).json({ error: 'Upload a JPG or PNG photo of the bill paper' });
    if (Buffer.from(m[2], 'base64').length > MAX_BILL_PHOTO_BYTES) return res.status(400).json({ error: 'Bill photo must be under 600 KB' });
    photo = billPhoto;
  }
  const result = await withTx(async (client) => placeOrderTx(client, req.user.id, {
    title: 'Bill Payment — Palli Bidyut (' + billType + ')', operator: 'All',
    target: accountNumber, price: amount, kind: 'bill',
    billType, billMonth, accountNumber, billPhoto: photo,
  }));
  res.status(result.status).json(result.body);
}));

app.post('/api/orders/:id/cancel', auth, ah(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid order' });
  const result = await withTx(async (client) => {
    const o = await client.query('SELECT * FROM orders WHERE id = $1 AND user_id = $2 FOR UPDATE', [id, req.user.id]);
    const order = o.rows[0];
    if (!order) return { status: 404, body: { error: 'Order not found' } };
    if (order.status !== 'pending') return { status: 409, body: { error: 'This order can no longer be cancelled' } };
    await client.query('UPDATE users SET balance = balance + $1 WHERE id = $2', [Number(order.price), req.user.id]);
    await client.query("UPDATE orders SET status = 'cancelled', updated_at = NOW() WHERE id = $1", [id]);
    await client.query(
      "INSERT INTO transactions (user_id, type, amount, description, ref_type, ref_id) VALUES ($1,'order_refund',$2,$3,'order',$4)",
      [req.user.id, Number(order.price), 'Refund — cancelled order #' + id, id]
    );
    // v1.1: the refunded amount leaves the separate fund again.
    await client.query(
      'INSERT INTO fund_entries (order_id, user_id, amount, description) VALUES ($1,$2,$3,$4)',
      [id, req.user.id, -Number(order.price), 'Refund — cancelled order #' + id]
    );
    return { status: 200, body: { ok: true } };
  });
  res.status(result.status).json(result.body);
}));

app.get('/api/withdrawals', auth, ah(async (req, res) => {
  const r = await pool.query('SELECT * FROM withdrawals WHERE user_id = $1 ORDER BY id DESC', [req.user.id]);
  res.json(r.rows);
}));

app.post('/api/withdrawals', auth, ah(async (req, res) => {
  const method = req.body.method;
  const number = typeof req.body.number === 'string' ? req.body.number.trim() : '';
  const amount = req.body.amount;
  const methods = (await getSetting('payment_methods') || 'bKash,Nagad').split(',');
  if (!methods.includes(method)) return res.status(400).json({ error: 'Choose a payment method' });
  if (!validPhone(number)) return res.status(400).json({ error: 'Enter a valid bKash/Nagad number (01XXXXXXXXX)' });
  if (!validAmount(amount)) return res.status(400).json({ error: 'Enter a valid amount' });
  if (amount < MIN_WITHDRAW) return res.status(400).json({ error: 'Minimum withdrawal is Tk' + MIN_WITHDRAW });
  const { charge, net } = calcWithdraw(amount);
  const result = await withTx(async (client) => {
    const u = await client.query('SELECT balance FROM users WHERE id = $1 FOR UPDATE', [req.user.id]);
    if (Number(u.rows[0].balance) < amount) return { status: 402, body: { error: 'Not enough balance' } };
    await deductBalance(client, req.user.id, amount);
    const ins = await client.query(
      'INSERT INTO withdrawals (user_id, method, number, amount, charge, net) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id',
      [req.user.id, method, number, amount, charge, net]
    );
    await client.query(
      "INSERT INTO transactions (user_id, type, amount, description, ref_type, ref_id) VALUES ($1,'withdraw_request',$2,$3,'withdrawal',$4)",
      [req.user.id, -amount, 'Withdrawal request #' + ins.rows[0].id + ' — Tk' + amount + ' (' + method + ', charge Tk' + charge + ', you receive Tk' + net + ')', ins.rows[0].id]
    );
    return { status: 200, body: { ok: true, id: ins.rows[0].id, charge, net } };
  });
  res.status(result.status).json(result.body);
}));

// ---------------- Staff (admin + moderator) API ----------------
app.get('/api/admin/overview', auth, staffOnly, ah(async (req, res) => {
  const users = await pool.query('SELECT COUNT(*) AS c, COALESCE(SUM(balance),0) AS total FROM users');
  const dep = await pool.query("SELECT COUNT(*) AS c FROM deposits WHERE status='pending'");
  const ord = await pool.query("SELECT COUNT(*) AS c FROM orders WHERE status='pending'");
  const wd = await pool.query("SELECT COUNT(*) AS c FROM withdrawals WHERE status='pending'");
  const depSum = await pool.query("SELECT COALESCE(SUM(amount),0) AS s FROM deposits WHERE status='approved'");
  const fund = await pool.query('SELECT COALESCE(SUM(amount),0) AS s FROM fund_entries');
  const fundOut = await pool.query('SELECT COALESCE(SUM(amount),0) AS s FROM payout_entries');
  const pendAcc = await pool.query("SELECT COUNT(*) AS c FROM users WHERE status='pending'");
  const feeSum = await pool.query("SELECT COALESCE(SUM(amount),0) AS s FROM signup_payments WHERE status='approved'");
  const adminBal = await pool.query("SELECT COALESCE(balance,0) AS b FROM users WHERE role='admin' ORDER BY id LIMIT 1");
  const resComm = await pool.query('SELECT COALESCE(SUM(amount),0) AS s FROM reseller_commissions');
  res.json({
    users: Number(users.rows[0].c), total_balance: Number(users.rows[0].total),
    pending_deposits: Number(dep.rows[0].c), pending_orders: Number(ord.rows[0].c),
    pending_withdrawals: Number(wd.rows[0].c), approved_deposits_total: Number(depSum.rows[0].s),
    payment_number: await getSetting('payment_number'),
    fund_total: Number(fund.rows[0].s),
    fund_in_total: Number(fund.rows[0].s),
    fund_out_total: Number(fundOut.rows[0].s),
    admin_balance: adminBal.rows.length ? Number(adminBal.rows[0].b) : 0,
    pending_accounts: Number(pendAcc.rows[0].c),
    signup_fees_total: Number(feeSum.rows[0].s),
    reseller_commissions_total: Number(resComm.rows[0].s),
  });
}));

app.get('/api/admin/deposits', auth, staffOnly, ah(async (req, res) => {
  const status = req.query.status;
  const q = status
    ? 'SELECT d.*, u.name, u.phone, u.email FROM deposits d JOIN users u ON u.id=d.user_id WHERE d.status=$1 ORDER BY d.id DESC LIMIT 200'
    : 'SELECT d.*, u.name, u.phone, u.email FROM deposits d JOIN users u ON u.id=d.user_id ORDER BY d.id DESC LIMIT 200';
  const r = await pool.query(q, status ? [status] : []);
  res.json(r.rows);
}));

app.post('/api/admin/deposits/:id/:action', auth, staffOnly, ah(async (req, res) => {
  const id = Number(req.params.id);
  const action = req.params.action;
  if (!Number.isInteger(id) || !['approve', 'reject'].includes(action)) return res.status(400).json({ error: 'Invalid request' });
  const result = await withTx(async (client) => {
    const d = await client.query('SELECT * FROM deposits WHERE id = $1 FOR UPDATE', [id]);
    const dep = d.rows[0];
    if (!dep) return { status: 404, body: { error: 'Deposit not found' } };
    if (dep.status !== 'pending') return { status: 409, body: { error: 'Already decided' } };
    if (action === 'reject') {
      await client.query("UPDATE deposits SET status='rejected', decided_at=NOW() WHERE id=$1", [id]);
      return { status: 200, body: { ok: true } };
    }
    const amount = Number(dep.amount);
    // v1.1: instant 1% bonus on EVERY approved deposit (the old
    // "Tk20 on deposits of Tk1000+" rule is cancelled).
    const bonus = calcInstantBonus(amount);
    await client.query('UPDATE users SET balance = balance + $1 WHERE id = $2', [amount, dep.user_id]);
    await client.query(
      "INSERT INTO transactions (user_id, type, amount, description, ref_type, ref_id) VALUES ($1,'deposit',$2,$3,'deposit',$4)",
      [dep.user_id, amount, 'Deposit approved — ' + dep.method + ' TrxID ' + dep.trxid, id]
    );
    if (bonus > 0) {
      await client.query('UPDATE users SET balance = balance + $1 WHERE id = $2', [bonus, dep.user_id]);
      await client.query(
        "INSERT INTO transactions (user_id, type, amount, description, ref_type, ref_id) VALUES ($1,'deposit_bonus',$2,$3,'deposit',$4)",
        [dep.user_id, bonus, 'Instant bonus 1% — Tk' + bonus + ' on deposit of Tk' + amount, id]
      );
    }
    await client.query("UPDATE deposits SET status='approved', decided_at=NOW() WHERE id=$1", [id]);
    return { status: 200, body: { ok: true, bonus } };
  });
  res.status(result.status).json(result.body);
}));

app.get('/api/admin/orders', auth, staffOnly, ah(async (req, res) => {
  const status = req.query.status;
  const q = status
    ? 'SELECT o.id, o.user_id, o.offer_id, o.offer_title, o.operator, o.target_number, o.price, o.status, o.order_kind, o.bill_type, o.bill_month, o.account_number, o.created_at, o.updated_at, u.name, u.phone FROM orders o JOIN users u ON u.id=o.user_id WHERE o.status=$1 ORDER BY o.id DESC LIMIT 200'
    : 'SELECT o.id, o.user_id, o.offer_id, o.offer_title, o.operator, o.target_number, o.price, o.status, o.order_kind, o.bill_type, o.bill_month, o.account_number, o.created_at, o.updated_at, u.name, u.phone FROM orders o JOIN users u ON u.id=o.user_id ORDER BY o.id DESC LIMIT 200';
  const r = await pool.query(q, status ? [status] : []);
  res.json(r.rows);
}));

app.post('/api/admin/orders/:id/:action', auth, staffOnly, ah(async (req, res) => {
  const id = Number(req.params.id);
  const action = req.params.action;
  if (!Number.isInteger(id) || !['complete', 'reject'].includes(action)) return res.status(400).json({ error: 'Invalid request' });
  const result = await withTx(async (client) => {
    const o = await client.query('SELECT * FROM orders WHERE id = $1 FOR UPDATE', [id]);
    const order = o.rows[0];
    if (!order) return { status: 404, body: { error: 'Order not found' } };
    if (order.status !== 'pending') return { status: 409, body: { error: 'Already decided' } };
    if (action === 'complete') {
      await client.query("UPDATE orders SET status='completed', updated_at=NOW() WHERE id=$1", [id]);
      // v1.2 Fund OUT: the admin pays this amount out to fulfil the order.
      await recordPayout(client, { orderId: id, userId: order.user_id, amount: Number(order.price), description: 'Fulfilment payout — order #' + id + ' (' + order.offer_title + ')' });
      return { status: 200, body: { ok: true } };
    }
    await client.query('UPDATE users SET balance = balance + $1 WHERE id = $2', [Number(order.price), order.user_id]);
    await client.query("UPDATE orders SET status='rejected', updated_at=NOW() WHERE id=$1", [id]);
    await client.query(
      "INSERT INTO transactions (user_id, type, amount, description, ref_type, ref_id) VALUES ($1,'order_refund',$2,$3,'order',$4)",
      [order.user_id, Number(order.price), 'Refund — rejected order #' + id, id]
    );
    // v1.1: the refunded amount leaves the separate fund again.
    await client.query(
      'INSERT INTO fund_entries (order_id, user_id, amount, description) VALUES ($1,$2,$3,$4)',
      [id, order.user_id, -Number(order.price), 'Refund — rejected order #' + id]
    );
    return { status: 200, body: { ok: true } };
  });
  res.status(result.status).json(result.body);
}));

app.get('/api/admin/withdrawals', auth, staffOnly, ah(async (req, res) => {
  const status = req.query.status;
  const q = status
    ? 'SELECT w.*, u.name, u.phone FROM withdrawals w JOIN users u ON u.id=w.user_id WHERE w.status=$1 ORDER BY w.id DESC LIMIT 200'
    : 'SELECT w.*, u.name, u.phone FROM withdrawals w JOIN users u ON u.id=w.user_id ORDER BY w.id DESC LIMIT 200';
  const r = await pool.query(q, status ? [status] : []);
  res.json(r.rows);
}));

app.post('/api/admin/withdrawals/:id/:action', auth, staffOnly, ah(async (req, res) => {
  const id = Number(req.params.id);
  const action = req.params.action;
  if (!Number.isInteger(id) || !['approve', 'reject'].includes(action)) return res.status(400).json({ error: 'Invalid request' });
  const result = await withTx(async (client) => {
    const w = await client.query('SELECT * FROM withdrawals WHERE id = $1 FOR UPDATE', [id]);
    const wd = w.rows[0];
    if (!wd) return { status: 404, body: { error: 'Withdrawal not found' } };
    if (wd.status !== 'pending') return { status: 409, body: { error: 'Already decided' } };
    if (action === 'approve') {
      await client.query("UPDATE withdrawals SET status='approved', decided_at=NOW() WHERE id=$1", [id]);
      // v1.2 Fund OUT: the approved withdrawal money is paid out.
      await recordPayout(client, { withdrawalId: id, userId: wd.user_id, amount: Number(wd.net), description: 'Withdrawal payout — #' + id + ' (' + wd.method + ' → ' + wd.number + ')' });
      return { status: 200, body: { ok: true } };
    }
    await client.query('UPDATE users SET balance = balance + $1 WHERE id = $2', [Number(wd.amount), wd.user_id]);
    await client.query("UPDATE withdrawals SET status='rejected', decided_at=NOW() WHERE id=$1", [id]);
    await client.query(
      "INSERT INTO transactions (user_id, type, amount, description, ref_type, ref_id) VALUES ($1,'withdraw_refund',$2,$3,'withdrawal',$4)",
      [wd.user_id, Number(wd.amount), 'Refund — rejected withdrawal #' + id, id]
    );
    return { status: 200, body: { ok: true } };
  });
  res.status(result.status).json(result.body);
}));

// Offers management — v1.2: ADMIN ONLY (services and their
// sub-options/offers are A-to-Z admin control; moderators cannot
// manage them).
app.get('/api/admin/offers', auth, staffOnly, ah(async (req, res) => {
  const r = await pool.query('SELECT * FROM offers ORDER BY type, price');
  res.json(r.rows);
}));
app.post('/api/admin/offers', auth, adminOnly, ah(async (req, res) => {
  const { operator, type, title, title_bn, description, price, validity_days, details } = req.body;
  if (!OPERATORS.includes(operator) && operator !== 'All') return res.status(400).json({ error: 'Choose an operator' });
  if (!OFFER_TYPES.includes(type)) return res.status(400).json({ error: 'Choose an offer type' });
  if (typeof title !== 'string' || !title.trim() || title.trim().length > 80) return res.status(400).json({ error: 'Enter an offer title' });
  if (!validAmount(price)) return res.status(400).json({ error: 'Enter a valid price' });
  const vd = Number(validity_days);
  if (!Number.isInteger(vd) || vd < 0 || vd > 365) return res.status(400).json({ error: 'Validity must be 0–365 days' });
  const r = await pool.query(
    'INSERT INTO offers (operator, type, title, title_bn, description, price, validity_days, details) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id',
    [operator, type, title.trim(), (title_bn || '').trim() || null, (description || '').trim(), price, vd, (details || '').trim()]
  );
  res.json({ ok: true, id: r.rows[0].id });
}));
app.put('/api/admin/offers/:id', auth, adminOnly, ah(async (req, res) => {
  const id = Number(req.params.id);
  const { operator, type, title, title_bn, description, price, validity_days, details, active } = req.body;
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid offer' });
  if (operator !== undefined && !OPERATORS.includes(operator) && operator !== 'All') return res.status(400).json({ error: 'Choose an operator' });
  if (type !== undefined && !OFFER_TYPES.includes(type)) return res.status(400).json({ error: 'Choose an offer type' });
  if (price !== undefined && !validAmount(price)) return res.status(400).json({ error: 'Enter a valid price' });
  const r = await pool.query(
    `UPDATE offers SET
       operator = COALESCE($2, operator), type = COALESCE($3, type),
       title = COALESCE($4, title), title_bn = COALESCE($5, title_bn),
       description = COALESCE($6, description), price = COALESCE($7, price),
       validity_days = COALESCE($8, validity_days), details = COALESCE($9, details),
       active = COALESCE($10, active)
     WHERE id = $1 RETURNING *`,
    [id, operator || null, type || null, title ? title.trim() : null, title_bn !== undefined ? (title_bn || null) : null,
     description !== undefined ? description : null, price || null,
     validity_days !== undefined ? Number(validity_days) : null, details !== undefined ? details : null,
     active !== undefined ? !!active : null]
  );
  if (!r.rows.length) return res.status(404).json({ error: 'Offer not found' });
  res.json({ ok: true, offer: r.rows[0] });
}));
app.delete('/api/admin/offers/:id', auth, adminOnly, ah(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid offer' });
  const r = await pool.query('DELETE FROM offers WHERE id = $1', [id]);
  if (!r.rowCount) return res.status(404).json({ error: 'Offer not found' });
  res.json({ ok: true });
}));

// ---------------- v1.2: services management (ADMIN ONLY) ----------------
// A-to-Z admin control: add a new service, edit any service, delete any
// service. Offers inside a service are managed via the offers endpoints
// (also admin-only). Moderators cannot manage services or offers.
app.get('/api/admin/services', auth, staffOnly, ah(async (req, res) => {
  const r = await pool.query('SELECT * FROM services ORDER BY sort_order, id');
  res.json(r.rows);
}));
app.post('/api/admin/services', auth, adminOnly, ah(async (req, res) => {
  const key = typeof req.body.service_key === 'string' ? req.body.service_key.trim().toLowerCase() : '';
  const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
  if (!/^[a-z0-9_]{2,30}$/.test(key)) return res.status(400).json({ error: 'Service key: 2–30 letters, digits or _' });
  if (!title || title.length > 80) return res.status(400).json({ error: 'Enter a service title' });
  try {
    const r = await pool.query(
      'INSERT INTO services (service_key, title, title_bn, description, details, sort_order) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
      [key, title, (req.body.title_bn || '').trim() || null, (req.body.description || '').trim(), (req.body.details || '').trim(), Number(req.body.sort_order) || 0]
    );
    res.json({ ok: true, service: r.rows[0] });
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'A service with this key already exists' });
    throw e;
  }
}));
app.put('/api/admin/services/:id', auth, adminOnly, ah(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid service' });
  const r = await pool.query(
    `UPDATE services SET
       title = COALESCE($2, title), title_bn = COALESCE($3, title_bn),
       description = COALESCE($4, description), details = COALESCE($5, details),
       sort_order = COALESCE($6, sort_order), active = COALESCE($7, active)
     WHERE id = $1 RETURNING *`,
    [id, req.body.title ? String(req.body.title).trim() : null,
     req.body.title_bn !== undefined ? (req.body.title_bn || null) : null,
     req.body.description !== undefined ? req.body.description : null,
     req.body.details !== undefined ? req.body.details : null,
     req.body.sort_order !== undefined ? Number(req.body.sort_order) : null,
     req.body.active !== undefined ? !!req.body.active : null]
  );
  if (!r.rows.length) return res.status(404).json({ error: 'Service not found' });
  res.json({ ok: true, service: r.rows[0] });
}));
app.delete('/api/admin/services/:id', auth, adminOnly, ah(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid service' });
  const r = await pool.query('DELETE FROM services WHERE id = $1', [id]);
  if (!r.rowCount) return res.status(404).json({ error: 'Service not found' });
  res.json({ ok: true });
}));

// Daily commission run for all users (admin only) + history (staff).
app.post('/api/admin/commission/run', auth, adminOnly, ah(async (req, res) => {
  const users = await pool.query('SELECT id FROM users WHERE balance > 0');
  let credited = 0, total = 0;
  for (const u of users.rows) {
    const amt = await withTx(async (client) => accrueCommission(client, u.id));
    if (amt > 0) { credited++; total = Math.round((total + amt) * 100) / 100; }
  }
  res.json({ ok: true, users_credited: credited, total });
}));
app.get('/api/admin/commissions', auth, staffOnly, ah(async (req, res) => {
  const r = await pool.query(
    'SELECT c.*, u.name, u.phone FROM commission_log c JOIN users u ON u.id=c.user_id ORDER BY c.commission_date DESC, c.id DESC LIMIT 200'
  );
  res.json(r.rows);
}));

// v1.5: reseller commissions earned on downline sales (staff view).
app.get('/api/admin/reseller-commissions', auth, staffOnly, ah(async (req, res) => {
  const total = await pool.query('SELECT COALESCE(SUM(amount),0) AS s FROM reseller_commissions');
  const r = await pool.query(
    `SELECT c.*, e.name AS earner_name, e.phone AS earner_phone, b.name AS buyer_name
     FROM reseller_commissions c
     JOIN users e ON e.id = c.earner_id
     JOIN users b ON b.id = c.buyer_id
     ORDER BY c.id DESC LIMIT 200`
  );
  res.json({ total: Number(total.rows[0].s), entries: r.rows });
}));

// ---------------- v1.1: account approvals (Tk299 signup fee) ----------------
// Staff can view pending accounts; only the admin approves/rejects them.
app.get('/api/admin/accounts', auth, staffOnly, ah(async (req, res) => {
  const status = req.query.status || 'pending';
  const r = await pool.query(
    `SELECT u.id, u.name, u.phone, u.email, u.role, u.status, u.signup_method, u.signup_trxid,
            u.referred_by, u.created_at, s.amount AS fee_amount, s.status AS fee_status,
            r.name AS referrer_name
     FROM users u
     LEFT JOIN signup_payments s ON s.user_id = u.id
     LEFT JOIN users r ON r.id = u.referred_by
     WHERE u.status = $1 ORDER BY u.id DESC LIMIT 200`,
    [status]
  );
  res.json(r.rows);
}));

app.post('/api/admin/accounts/:id/:action', auth, adminOnly, ah(async (req, res) => {
  const id = Number(req.params.id);
  const action = req.params.action;
  if (!Number.isInteger(id) || !['approve', 'reject'].includes(action)) return res.status(400).json({ error: 'Invalid request' });
  const result = await withTx(async (client) => {
    const u = await client.query('SELECT * FROM users WHERE id = $1 FOR UPDATE', [id]);
    const user = u.rows[0];
    if (!user) return { status: 404, body: { error: 'Account not found' } };
    if (user.role === 'admin') return { status: 403, body: { error: 'Cannot change the admin account' } };
    if (user.status !== 'pending') return { status: 409, body: { error: 'Already decided' } };
    if (action === 'reject') {
      await client.query("UPDATE users SET status='rejected' WHERE id=$1", [id]);
      await client.query("UPDATE signup_payments SET status='rejected', decided_at=NOW() WHERE user_id=$1", [id]);
      return { status: 200, body: { ok: true } };
    }
    await client.query("UPDATE users SET status='approved' WHERE id=$1", [id]);
    await client.query("UPDATE signup_payments SET status='approved', decided_at=NOW() WHERE user_id=$1", [id]);
    // v1.1 referral: the REFERRER gets Tk20 when the referred account is
    // approved. The new user gets nothing. The Tk20 is commission-exempt
    // (it earns no daily commission) — tracked via bonus_balance.
    let referralPaid = 0;
    if (user.referred_by) {
      const already = await client.query(
        "SELECT id FROM transactions WHERE user_id = $1 AND type = 'referral_bonus' AND ref_type = 'user' AND ref_id = $2",
        [user.referred_by, id]
      );
      if (!already.rows.length) {
        await creditBalance(client, user.referred_by, REFERRAL_BONUS, true);
        await client.query(
          "INSERT INTO transactions (user_id, type, amount, description, ref_type, ref_id) VALUES ($1,'referral_bonus',$2,$3,'user',$4)",
          [user.referred_by, REFERRAL_BONUS, 'Referral commission — ' + user.name + ' joined via your link and was approved', id]
        );
        referralPaid = REFERRAL_BONUS;
      }
    }
    return { status: 200, body: { ok: true, referral_paid: referralPaid } };
  });
  res.status(result.status).json(result.body);
}));

// ---------------- v1.1/v1.2: separate funds ----------------
// Fund IN = offer-sale money (fund_entries). Fund OUT = money the admin
// pays out fulfilling orders / approving withdrawals (payout_entries).
app.get('/api/admin/fund', auth, staffOnly, ah(async (req, res) => {
  const total = await pool.query('SELECT COALESCE(SUM(amount),0) AS s FROM fund_entries');
  const outTotal = await pool.query('SELECT COALESCE(SUM(amount),0) AS s FROM payout_entries');
  const r = await pool.query(
    `SELECT f.*, u.name, u.phone FROM fund_entries f JOIN users u ON u.id=f.user_id
     ORDER BY f.id DESC LIMIT 200`
  );
  const p = await pool.query(
    `SELECT f.*, u.name, u.phone FROM payout_entries f JOIN users u ON u.id=f.user_id
     ORDER BY f.id DESC LIMIT 200`
  );
  res.json({ total: Number(total.rows[0].s), fund_in_total: Number(total.rows[0].s), fund_out_total: Number(outTotal.rows[0].s), entries: r.rows, payouts: p.rows });
}));

// Single order (staff) — includes bill fields and the bill photo.
app.get('/api/admin/orders/:id', auth, staffOnly, ah(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid order' });
  const r = await pool.query(
    'SELECT o.*, u.name, u.phone FROM orders o JOIN users u ON u.id=o.user_id WHERE o.id = $1', [id]
  );
  if (!r.rows.length) return res.status(404).json({ error: 'Order not found' });
  res.json(r.rows[0]);
}));

// ---------------- v1.1: PDF reports (sales + deposits, any day / month) ----------------
function reportRange(req, res) {
  const date = typeof req.query.date === 'string' ? req.query.date : '';
  const month = typeof req.query.month === 'string' ? req.query.month : '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const d = new Date(date + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + 1);
    const next = d.toISOString().slice(0, 10);
    return { label: date, from: date + ' 00:00:00+06', to: next + ' 00:00:00+06' };
  }
  if (/^\d{4}-\d{2}$/.test(month)) {
    const [y, m] = month.split('-').map(Number);
    const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
    return { label: month, from: `${month}-01 00:00:00+06`, to: `${next}-01 00:00:00+06` };
  }
  return null;
}
function sendPdf(res, title, label, headers, rows, totalLine) {
  const doc = new PDFDocument({ margin: 40, size: 'A4' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${label}.pdf"`);
  doc.pipe(res);
  doc.fontSize(18).text('Digital Recharge', { align: 'left' });
  doc.fontSize(13).text(title + ' — ' + label);
  doc.moveDown();
  doc.fontSize(10);
  const colW = [46, 120, 110, 80, 80, 80];
  let x = 40;
  headers.forEach((h, i) => { doc.text(h, x, doc.y, { width: colW[i], continued: false }); x += colW[i]; });
  doc.moveDown(0.4);
  rows.forEach((row) => {
    let xx = 40;
    const y = doc.y;
    if (y > 720) doc.addPage();
    row.forEach((cell, i) => { doc.text(String(cell ?? ''), xx, doc.y, { width: colW[i] }); xx += colW[i]; });
    doc.moveDown(0.4);
  });
  doc.moveDown();
  if (totalLine) doc.fontSize(12).text(totalLine);
  doc.fontSize(9).text('Generated on ' + new Date().toLocaleString('en-GB') + ' (Dhaka time). Digital Recharge — Contact 01833990407.');
  doc.end();
}
app.get('/api/admin/reports/sales.pdf', auth, staffOnly, ah(async (req, res) => {
  const range = reportRange(req, res);
  if (!range) return res.status(400).json({ error: 'Give a date (YYYY-MM-DD) or a month (YYYY-MM)' });
  const r = await pool.query(
    `SELECT o.id, o.created_at, o.offer_title, o.operator, o.target_number, o.price, o.status, u.name, u.phone
     FROM orders o JOIN users u ON u.id=o.user_id
     WHERE o.created_at >= $1 AND o.created_at < $2 ORDER BY o.id ASC`,
    [range.from, range.to]
  );
  const total = r.rows.reduce((s, o) => s + Number(o.price), 0);
  const completed = r.rows.filter((o) => o.status === 'completed').reduce((s, o) => s + Number(o.price), 0);
  sendPdf(res, 'Sales Report', range.label,
    ['#', 'Date', 'Customer', 'Offer', 'Price', 'Status'],
    r.rows.map((o) => [o.id, new Date(o.created_at).toLocaleDateString('en-GB'), o.name + ' (' + (o.phone || '') + ')', o.offer_title, 'Tk' + Number(o.price), o.status]),
    `Orders: ${r.rows.length} — Total Tk${total} (completed Tk${completed})`);
}));
app.get('/api/admin/reports/deposits.pdf', auth, staffOnly, ah(async (req, res) => {
  const range = reportRange(req, res);
  if (!range) return res.status(400).json({ error: 'Give a date (YYYY-MM-DD) or a month (YYYY-MM)' });
  const r = await pool.query(
    `SELECT d.id, d.created_at, d.method, d.amount, d.trxid, d.status, u.name, u.phone
     FROM deposits d JOIN users u ON u.id=d.user_id
     WHERE d.created_at >= $1 AND d.created_at < $2 ORDER BY d.id ASC`,
    [range.from, range.to]
  );
  const total = r.rows.reduce((s, d) => s + Number(d.amount), 0);
  const approved = r.rows.filter((d) => d.status === 'approved').reduce((s, d) => s + Number(d.amount), 0);
  sendPdf(res, 'Deposits Report', range.label,
    ['#', 'Date', 'Customer', 'Method', 'Amount', 'Status'],
    r.rows.map((d) => [d.id, new Date(d.created_at).toLocaleDateString('en-GB'), d.name + ' (' + (d.phone || '') + ')', d.method + ' ' + d.trxid, 'Tk' + Number(d.amount), d.status]),
    `Deposits: ${r.rows.length} — Total Tk${total} (approved Tk${approved})`);
}));

// ---------------- Admin-only API ----------------
app.get('/api/admin/users', auth, adminOnly, ah(async (req, res) => {
  const r = await pool.query('SELECT id, name, phone, email, role, status, balance, bonus_balance, referral_code, signup_method, signup_trxid, created_at FROM users ORDER BY id ASC');
  res.json(r.rows);
}));
app.delete('/api/admin/users/:id', auth, adminOnly, ah(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid user' });
  const result = await withTx(async (client) => {
    const u = await client.query('SELECT role FROM users WHERE id = $1 FOR UPDATE', [id]);
    if (!u.rows.length) return { status: 404, body: { error: 'User not found' } };
    if (u.rows[0].role === 'admin') return { status: 403, body: { error: 'Cannot delete the admin account' } };
    await client.query('DELETE FROM fund_entries WHERE user_id = $1', [id]);
    await client.query('DELETE FROM commission_log WHERE user_id = $1', [id]);
    await client.query('DELETE FROM transactions WHERE user_id = $1', [id]);
    await client.query('DELETE FROM withdrawals WHERE user_id = $1', [id]);
    await client.query('DELETE FROM orders WHERE user_id = $1', [id]);
    await client.query('DELETE FROM deposits WHERE user_id = $1', [id]);
    await client.query('DELETE FROM signup_payments WHERE user_id = $1', [id]);
    await client.query('DELETE FROM sessions WHERE user_id = $1', [id]);
    await client.query('UPDATE users SET referred_by = NULL WHERE referred_by = $1', [id]);
    await client.query('DELETE FROM users WHERE id = $1', [id]);
    return { status: 200, body: { ok: true } };
  });
  res.status(result.status).json(result.body);
}));
app.post('/api/admin/users/:id/role', auth, adminOnly, ah(async (req, res) => {
  const id = Number(req.params.id);
  const role = req.body.role;
  // v1.5: the Admin Panel level-update — admin changes any user
  // immediately to Customer / Moderator / Retailer / Dealer / DGM /
  // House. Takes effect at once (auth re-reads the role every request).
  if (!Number.isInteger(id) || !['customer', 'moderator', 'retailer', 'dealer', 'dgm', 'house'].includes(role)) return res.status(400).json({ error: 'Invalid role' });
  const target = await pool.query('SELECT role FROM users WHERE id = $1', [id]);
  if (!target.rows.length) return res.status(404).json({ error: 'User not found' });
  if (target.rows[0].role === 'admin') return res.status(403).json({ error: 'Cannot change the admin account' });
  await pool.query('UPDATE users SET role = $1 WHERE id = $2', [role, id]);
  res.json({ ok: true });
}));
app.post('/api/admin/users/:id/balance', auth, adminOnly, ah(async (req, res) => {
  const id = Number(req.params.id);
  const amount = req.body.amount;
  const note = typeof req.body.note === 'string' ? req.body.note.trim() : '';
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid user' });
  if (!Number.isInteger(amount) || amount === 0 || Math.abs(amount) > 1000000) return res.status(400).json({ error: 'Enter a non-zero amount' });
  const result = await withTx(async (client) => {
    const u = await client.query('SELECT balance FROM users WHERE id = $1 FOR UPDATE', [id]);
    if (!u.rows.length) return { status: 404, body: { error: 'User not found' } };
    if (Number(u.rows[0].balance) + amount < 0) return { status: 400, body: { error: 'Balance cannot go below zero' } };
    if (amount < 0) await deductBalance(client, id, -amount);
    else await client.query('UPDATE users SET balance = balance + $1 WHERE id = $2', [amount, id]);
    await client.query(
      "INSERT INTO transactions (user_id, type, amount, description) VALUES ($1,'admin_adjust',$2,$3)",
      [id, amount, 'Admin balance adjust' + (note ? ' — ' + note : '')]
    );
    return { status: 200, body: { ok: true } };
  });
  res.status(result.status).json(result.body);
}));
app.get('/api/admin/settings', auth, adminOnly, ah(async (req, res) => {
  res.json({ payment_number: await getSetting('payment_number'), payment_methods: await getSetting('payment_methods'), notice_en: await getSetting('notice_en') || DEFAULT_NOTICE_EN, notice_bn: await getSetting('notice_bn') || DEFAULT_NOTICE_BN, commission_rates: await getCommissionRates() });
}));
app.put('/api/admin/settings', auth, adminOnly, ah(async (req, res) => {
  const { payment_number, payment_methods, notice_en, notice_bn, commission_rates } = req.body;
  if (payment_number !== undefined) {
    if (!validPhone(payment_number)) return res.status(400).json({ error: 'Enter a valid payment number (01XXXXXXXXX)' });
    await pool.query("INSERT INTO settings (key, value) VALUES ('payment_number', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value", [payment_number.trim()]);
  }
  if (payment_methods !== undefined) {
    const list = String(payment_methods).split(',').map(s => s.trim()).filter(Boolean);
    const allowed = ['bKash', 'Nagad', 'Rocket', 'Upay', 'Sure Cash'];
    if (!list.length || !list.every(m => allowed.includes(m))) return res.status(400).json({ error: 'Choose payment methods' });
    await pool.query("INSERT INTO settings (key, value) VALUES ('payment_methods', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value", [list.join(',')]);
  }
  // v1.2: front-page "How it works" notice, editable by the admin (EN + BN).
  if (notice_en !== undefined) {
    if (typeof notice_en !== 'string' || !notice_en.trim() || notice_en.length > 5000) return res.status(400).json({ error: 'Enter the English notice text' });
    await pool.query("INSERT INTO settings (key, value) VALUES ('notice_en', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value", [notice_en.trim()]);
  }
  if (notice_bn !== undefined) {
    if (typeof notice_bn !== 'string' || !notice_bn.trim() || notice_bn.length > 5000) return res.status(400).json({ error: 'Enter the Bangla notice text' });
    await pool.query("INSERT INTO settings (key, value) VALUES ('notice_bn', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value", [notice_bn.trim()]);
  }
  // v1.5: reseller commission rates per Tk1000 (admin-editable).
  if (commission_rates !== undefined) {
    if (typeof commission_rates !== 'object' || commission_rates === null) return res.status(400).json({ error: 'Enter the commission rates' });
    for (const lvl of RESELLER_LEVELS) {
      const n = Number(commission_rates[lvl]);
      if (!Number.isFinite(n) || n < 0 || n > 1000) return res.status(400).json({ error: 'Commission rates must be 0–1000 per Tk1000' });
      await pool.query("INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value", ['rate_' + lvl, String(n)]);
    }
  }
  res.json({ ok: true });
}));
app.post('/api/admin/change-pin', auth, adminOnly, ah(async (req, res) => {
  const { old_pin, new_pin } = req.body;
  if (!validPin(new_pin)) return res.status(400).json({ error: 'Enter a 4-digit new PIN' });
  const me = await pool.query('SELECT pin_hash FROM users WHERE id = $1', [req.user.id]);
  if (!verifyPin(old_pin, me.rows[0].pin_hash)) return res.status(401).json({ error: 'Old PIN is wrong' });
  await pool.query('UPDATE users SET pin_hash = $1 WHERE id = $2', [hashPin(new_pin), req.user.id]);
  res.json({ ok: true });
}));

// ---------------- Errors & start ----------------
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Server error, please try again' });
});

if (require.main === module) {
  initDb().then(() => {
    app.listen(PORT, () => console.log('Digital Recharge running on port ' + PORT));
  }).catch((e) => {
    console.error('Failed to start:', e);
    process.exit(1);
  });
}

module.exports = { app, pool, initDb, calcCommission, calcCommissionBase, calcWithdraw, calcInstantBonus, calcResellerCommission, canCreateDownline, canTransfer, makeReferralCode, dhakaDate, OPERATORS, OFFER_TYPES, ADMIN_EMAIL, CONTACT_PHONE, DEFAULT_PAYMENT_NUMBER, MIN_WITHDRAW, SIGNUP_FEE, REFERRAL_BONUS, SERVICE_TYPES, DEFAULT_NOTICE_EN, MAX_BILL_PHOTO_BYTES, RESELLER_LEVELS, LEVEL_RANK, DEFAULT_COMMISSION_RATES };
