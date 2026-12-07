// ============================================================
// Digital Recharge — telecom recharge & offers web app
// Owner: Tahsan Ahmad Sohel | Contact: 01833990407
// Stack: Node.js + Express + PostgreSQL (Neon free tier)
// Modelled on topservicebd.com (same sections, GREEN 3D theme
// instead of their pink). Customers register by phone + 4-digit PIN, add
// money via bKash/Nagad + TrxID (admin approves), order recharge /
// internet / minute / SMS offers, pay from wallet. Admin fulfils
// orders MANUALLY — there is no real telecom recharge API.
// Money rules (owner-confirmed, v1.6, 2026-12-07):
//   - Account opening fee is LEVEL-BASED, paid at registration via
//     bKash/Nagad + TrxID; admin approves the account before the user
//     can log in. The fee is NOT wallet credit. Retailer Tk199,
//     DGM Tk249, House Tk299. A new user picks a level at registration
//     (default Retailer).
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
//   - NO reseller per-1000 commission (v1.6: removed — owner said
//     "kono commission nai"). The 1% daily + 1% instant stay.
// Reseller levels (v1.6, owner-confirmed 2026-12-07):
//   - Levels are HOUSE, DGM, RETAILER, MODERATOR (shown in BIG
//     CAPITAL letters). CUSTOMER and DEALER were removed — every user
//     is a reseller level; the base level is RETAILER.
//   - Hierarchy: Admin > House > DGM > Retailer. Moderator is staff
//     (admin-assigned, no fee) and sits OUTSIDE the sales hierarchy.
//   - A reseller's downline is the users who registered via their
//     referral link (referred_by) or were created by them: House can
//     create DGM/Retailer, DGM can create Retailer, Moderator can
//     create Retailer/DGM/House, Retailer creates none.
//   - A downline account created by a reseller (v1.6.4, owner-
//     confirmed 2026-12-07): NO bKash/Nagad + TrxID, NO admin
//     approval. House/DGM pay the level fee MINUS Tk20 from their
//     OWN balance immediately (Retailer 199→179, DGM 249→229,
//     House 299→279), the new account is approved at once, and the
//     money goes to the ADMIN balance. Moderator creates accounts
//     FREE. Insufficient balance blocks creation. History records
//     who created which account and how much was paid. No referral
//     bonus on a direct downline creation (the Tk20 discount is
//     the creator's benefit).
//   - Level upgrade (v1.6.4): fixed fee by TARGET level — to DGM
//     Tk99, to House Tk199. The fee must sit in the user's own
//     balance; an admin OR moderator verifies and approves, and
//     the fee is deducted only on approval. On rejection nothing
//     is deducted.
//   - An upper level can give balance to a lower level (transfer).
//   - Resellers keep all customer rules (daily 1%, instant 1%,
//     referral Tk20) and CAN buy offers — only admin/moderator staff
//     cannot buy.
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
const SIGNUP_FEE = 299;             // House level fee (max); see LEVEL_FEES
const MIN_WITHDRAW = 500;
const WITHDRAW_CHARGE_RATE = 0.05;  // 5%
// v1.6: reseller levels — HOUSE, DGM, RETAILER, MODERATOR only.
// CUSTOMER and DEALER were removed by the owner (2026-12-07).
// Moderator is staff and sits OUTSIDE the sales hierarchy (rank 0 here
// only so rank lookups never crash — transfers/downline creation refuse
// moderators explicitly where the rules say so).
const RESELLER_LEVELS = ['retailer', 'dgm', 'house'];
const LEVEL_RANK = { retailer: 1, dgm: 2, house: 3, admin: 4, moderator: 0 };
// v1.6: level account-opening fees. v1.6.4: downline creation no longer
// uses bKash/Nagad + TrxID — House/DGM pay the fee minus Tk20 from
// their OWN balance (instant approval, money to the admin balance),
// Moderator/Admin create free. Registration still pays via bKash/Nagad
// + TrxID and waits for admin approval.
const LEVEL_FEES = { retailer: 199, dgm: 249, house: 299 };
const LEVEL_LABELS = { retailer: 'RETAILER', dgm: 'DGM', house: 'HOUSE', moderator: 'MODERATOR' };

const OPERATORS = ['Grameenphone', 'Banglalink', 'Robi', 'Airtel', 'Teletalk', 'Skitto', 'Ryze', 'Cirkle', 'Brilliant'];
// v1.6: 'callrate' = per-second packs (Top Service video); the Packages
// screen tabs are Voice (minute) / callRate / Bundle (combo) / Internet.
const OFFER_TYPES = ['recharge', 'internet', 'sms', 'minute', 'drive', 'combo', 'callrate'];
// v1.2: services are manageable records (admin only). Each service has a
// key used by the frontend detail view; offer types are grouped per key.
const SERVICE_TYPES = { recharge: [], internet: ['internet'], drive: ['drive'], bill: [], banking: [], addmoney: [] };
const SEED_SERVICES = [
  { key: 'recharge', title: 'Mobile Recharge', title_bn: 'মোবাইল রিচার্জ', description: 'Instant FlexiLoad recharge for all operators with a secure wallet.', details: 'GP, Robi, Airtel, Banglalink, Teletalk, Skitto, Brilliant, Ryze' },
  { key: 'internet', title: 'Internet Packages', title_bn: 'ইন্টারনেট প্যাকেজ', description: 'Data packs for every need, from daily to monthly validity.', details: 'Daily, weekly and monthly packs — all operators' },
  { key: 'drive', title: 'Drive & Special Offers', title_bn: 'ড্রাইভ ও স্পেশাল অফার', description: 'Drive packs, minute offers and combo deals at the lowest prices.', details: 'Promotional drive packs, minute & combo offers' },
  { key: 'bill', title: 'Bill Payment', title_bn: 'বিল পেমেন্ট', description: 'Pay electricity bills online without visiting the office.', details: 'Palli Bidyut, DPDC & DESCO postpaid bills' },
  { key: 'banking', title: 'Mobile Banking', title_bn: 'মোবাইল ব্যাংকিং', description: 'Send money to any mobile banking account in seconds.', details: 'bKash, Nagad, Rocket, Upay, Sure Cash' },
  { key: 'addmoney', title: 'Add Money & Cash Out', title_bn: 'টাকা যোগ ও ক্যাশ আউট', description: 'Top up your wallet and withdraw anytime.', details: 'Add money via mobile banking, 24/7 withdrawal request' },
];
// Default "How it works" notice (admin-editable in Settings, v1.2).
// v1.6: level-based opening fees (Retailer Tk199 / DGM Tk249 / House
// Tk299) replace the old flat Tk299.
const DEFAULT_NOTICE_EN = '1. Register with phone + 4-digit PIN. Choose your level — RETAILER Tk199, DGM Tk249, HOUSE Tk299 — and pay the fee via bKash/Nagad + TrxID. The admin approves your account after verifying the payment, then you can log in. The fee is NOT wallet credit.\n2. Send money via bKash/Nagad to the payment number and submit the TrxID — the admin approves it and your balance is credited, plus an instant 1% bonus.\n3. Daily commission 1% on wallet balance — Tk1000 earns Tk10/day, Tk300/month. Referral bonus money earns no daily commission.\n4. If someone registers via your referral link and gets approved, you get a Tk20 commission.\n5. Buying an offer deducts from your wallet; the admin fulfils the recharge/offer manually. If the admin rejects it, you are refunded.\n6. Minimum withdrawal Tk500, 5% charge (withdraw Tk1000, receive Tk950).';
const DEFAULT_NOTICE_BN = '১. ফোন নম্বর + ৪ সংখ্যার PIN দিয়ে রেজিস্টার করুন। লেভেল বাছুন — RETAILER ৳১৯৯, DGM ৳২৪৯, HOUSE ৳২৯৯ — আর ফি bKash/Nagad + TrxID দিয়ে জমা দিন। অ্যাডমিন দেখে একাউন্ট approve করলে তবেই লগইন করতে পারবেন। ফি ওয়ালেট ব্যালেন্স নয়।\n২. পেমেন্ট নম্বরে bKash/Nagad-এ Send Money করে TrxID জমা দিন — অ্যাডমিন অনুমোদন দিলে ব্যালেন্সে যোগ হবে, সাথে সাথে ১% বোনাস পাবেন।\n৩. ওয়ালেট ব্যালেন্সের উপর প্রতিদিন ১% কমিশন — ৳১০০০ থাকলে দিনে ৳১০, মাসে ৳৩০০। রেফারেল বোনাসের টাকায় দৈনিক কমিশন হয় না।\n৪. আপনার রেফারেল লিংক দিয়ে কেউ একাউন্ট খুলে approve হলে আপনি ৳২০ কমিশন পাবেন।\n৫. অফার কিনলে ওয়ালেট থেকে টাকা কাটবে, অ্যাডমিন নিজে হাতে রিচার্জ/অফার দেবেন। অ্যাডমিন বাতিল করলে টাকা ফেরত পাবেন।\n৬. টাকা তুলতে হলে কমপক্ষে ৳৫০০ হতে হবে, ৫% চার্জ কাটবে (৳১০০০ তুললে ৳৯৫০ পাবেন)।';
const MAX_BILL_PHOTO_BYTES = 600 * 1024; // bill-paper photo, max ~600 KB decoded
const MAX_IMAGE_BYTES = 600 * 1024; // banner / profile / KYC photos, max ~600 KB decoded
// v1.6 A-to-Z: defaults for the admin-editable texts. The admin changes
// them in Admin Panel → Settings; the DB settings win over these.
const DEFAULT_TICKER_EN = 'Daily 1% commission on your balance • Instant 1% bonus on every approved deposit • Refer a friend — you get ৳20 when they are approved • Minimum withdrawal ৳500 (5% charge) • ';
const DEFAULT_TICKER_BN = 'ব্যালেন্সে প্রতিদিন ১% কমিশন • প্রতিটি জমায় সাথে সাথে ১% বোনাস • বন্ধুকে রেফার করলে আপনিই পাবেন ৳২০ • সর্বনিম্ন তোলা ৳৫০০ (৫% চার্জ) • ';
// v1.6.4: the live About now also carries the demo's short intro and
// rules 1-4 as an "আমাদের নিয়মাবলী" section. The demo's rule 5 (flat
// Tk299 account-opening fee) is NOT included — the real fee is tiered
// by level (RETAILER 199 / DGM 249 / HOUSE 299). The OLD_* taglines
// are the v1.6 defaults still stored in live DBs — initDb replaces
// them with the expanded text (an admin-edited About is never reset).
const OLD_ABOUT_EN = 'Mobile recharge, internet packs, drive offers and bill payment — all in one place.';
const OLD_ABOUT_BN = 'মোবাইল রিচার্জ, ইন্টারনেট প্যাক, ড্রাইভ অফার ও বিল পেমেন্ট — সব এক জায়গায়।';
const DEFAULT_ABOUT_EN = `Assalamu alaikum. Digital Recharge is a simple and reliable mobile recharge platform. Here you can buy mobile recharge, drive minute packs, internet packs and bundle offers on any operator — 24 hours a day, any time.
Add money via bKash or Nagad and place your order; once the admin confirms it, your order is complete.

Our rules
1. Daily commission: 1% commission is added automatically every day on your balance.
2. Instant bonus: you get a 1% bonus as soon as your Add Money is approved.
3. Referral bonus: if someone opens an account via your referral link, you get Tk20.
4. Cash out: minimum withdrawal Tk500, 5% charge. Money is sent to your bKash or Nagad account.

Mobile recharge, internet packs, drive offers and bill payment — all in one place.`;
const DEFAULT_ABOUT_BN = `আসসালামু আলাইকুম। Digital Recharge একটি সহজ ও নির্ভরযোগ্য মোবাইল রিচার্জ প্ল্যাটফর্ম। এখানে আপনি যেকোনো অপারেটরে মোবাইল রিচার্জ, ড্রাইভ মিনিট প্যাক, ইন্টারনেট প্যাক ও বান্ডল অফার কিনতে পারবেন — দিনরাত ২৪ ঘণ্টা, যেকোনো সময়।
বিকাশ বা নগদে টাকা যোগ করে অর্ডার করুন, অ্যাডমিন কনফার্ম করলেই আপনার অর্ডার সম্পন্ন হবে।

আমাদের নিয়মাবলী
১. ডেইলি কমিশন: আপনার ব্যালেন্সের উপর প্রতিদিন ১% কমিশন অটো যোগ হবে।
২. ইনস্ট্যান্ট বোনাস: এড মানি অ্যাপ্রুভ হলেই সাথে সাথে ১% বোনাস পাবেন।
৩. রেফার বোনাস: আপনার রেফার লিংকে কেউ অ্যাকাউন্ট খুললে আপনি পাবেন ৳২০।
৪. ক্যাশ আউট: সর্বনিম্ন উত্তোলন ৳৫০০, চার্জ ৫%। বিকাশ বা নগদ অ্যাকাউন্টে টাকা পাঠানো হয়।

মোবাইল রিচার্জ, ইন্টারনেট প্যাক, ড্রাইভ অফার ও বিল পেমেন্ট — সব এক জায়গায়।`;
// v1.6.4: a stored text that is empty or whitespace-only must fall back
// to its default — an old `||` fallback treats '   ' as a real value,
// which is how the live English About rendered "No notice yet."
// (never overwrite an admin-set value).
async function getTextSetting(key, fallback) {
  const v = await getSetting(key);
  return v && v.trim() ? v : fallback;
}

// ---------------- Pure money helpers (exported for tests) ----------------
// v1.6 A-to-Z: the rates are admin-editable settings. The pure helpers
// take the rate as an optional argument (default = the shipped value),
// so routes pass the live setting and tests can pass any rate.
function calcCommission(balance, rate = DAILY_COMMISSION_RATE) {
  if (!balance || balance <= 0) return 0;
  return Math.round(balance * rate * 100) / 100;
}
// Commission base: total balance minus the commission-exempt referral
// bonus portion. Referral bonus money never earns daily commission.
function calcCommissionBase(balance, bonusBalance) {
  return Math.max(0, Number(balance || 0) - Number(bonusBalance || 0));
}
function calcWithdraw(amount, rate = WITHDRAW_CHARGE_RATE) {
  const charge = Math.round(amount * rate * 100) / 100;
  return { charge, net: Math.round((amount - charge) * 100) / 100 };
}
// Instant bonus on every approved deposit (v1.1). The old rule
// "Tk20 bonus on deposits of Tk1000+" was cancelled by the owner.
function calcInstantBonus(amount, rate = INSTANT_BONUS_RATE) {
  if (!amount || amount <= 0) return 0;
  return Math.round(amount * rate * 100) / 100;
}
function makeReferralCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[crypto.randomInt(chars.length)];
  return code;
}
// v1.6.4: downline creation is now paid from the CREATOR's own
// balance, not by bKash/Nagad + TrxID. House/DGM pay the level fee
// minus Tk20 (the Tk20 is the creator's benefit — the same Tk20 that
// is the referral bonus for a link registration; no referral bonus is
// paid on a direct downline creation, so a Moderator cannot farm it
// by opening free accounts). Moderator and Admin pay nothing.
// The new account is approved IMMEDIATELY (no pending state, no admin
// approval) and the fee goes to the ADMIN balance.
const DOWNLINE_DISCOUNT = 20;
function downlineCharge(creatorRole, levelFee) {
  if (creatorRole === 'admin' || creatorRole === 'moderator') return 0;
  return Math.max(0, levelFee - DOWNLINE_DISCOUNT);
}
// v1.6.4: level upgrades — fixed fee by TARGET level, not the
// difference and not the full new fee. The fee must sit in the user's
// own balance; it is deducted only when an admin/moderator approves.
const UPGRADE_FEES = { dgm: 99, house: 199 };
// v1.6.4: a fee paid to the platform (downline creation, level
// upgrade) goes to the ADMIN balance — the admin user's own wallet —
// and is recorded in the admin fund (fund_entries) so the Fund tab
// shows the income. Payer = the user who paid.
async function creditAdminFee(client, { payerId, amount, type, description }) {
  if (!amount || amount <= 0) return;
  const a = await client.query("SELECT id FROM users WHERE role = 'admin' ORDER BY id LIMIT 1 FOR UPDATE");
  if (!a.rows.length) return;
  const adminId = a.rows[0].id;
  await client.query('UPDATE users SET balance = balance + $1 WHERE id = $2', [amount, adminId]);
  await client.query(
    'INSERT INTO transactions (user_id, type, amount, description, ref_type, ref_id) VALUES ($1,$2,$3,$4,$5,$6)',
    [adminId, type, amount, description, 'user', payerId]
  );
  await client.query(
    'INSERT INTO fund_entries (order_id, user_id, amount, description) VALUES (NULL,$1,$2,$3)',
    [payerId, amount, description]
  );
}
// v1.6: who can create a downline account at which level. Admin and
// Moderator (staff) can create any reseller level; House creates
// DGM/Retailer; DGM creates Retailer; Retailer creates none.
function canCreateDownline(creatorRole, targetLevel) {
  if (!RESELLER_LEVELS.includes(targetLevel)) return false;
  if (creatorRole === 'admin' || creatorRole === 'moderator') return true;
  const creator = LEVEL_RANK[creatorRole];
  if (creator === undefined) return false;
  return creator > LEVEL_RANK[targetLevel];
}
// v1.6: who can give balance to whom. The giver's level must be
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

// v1.6: the full offer catalogue lives in offers-v160.js — 150 offers
// from the owner's arranged list (7/12/2026, exact text, all 30-day
// validity, all ACTIVE) + 6 video minute packs + 3 call-rate packs +
// 9 Drive minute packs from the Top Service walkthrough video.
const SEED_OFFERS = require('./offers-v160');

async function initDb() {
  if (!pool) throw new Error('DATABASE_URL is not set. See README.md — "Neon free database setup".');
  await pool.query(`
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT UNIQUE,
  email TEXT UNIQUE,
  pin_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'retailer',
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
-- v1.6: home banners (admin-managed, image base64, rotating on home).
-- The admin uploads banner images through the Admin Panel; until then
-- the home falls back to the two built-in text banners.
CREATE TABLE IF NOT EXISTS banners (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- v1.6: Helpline in-app chat. sender = 'user' (the customer) or
-- 'admin' (staff reply). Admins read/reply per user thread.
CREATE TABLE IF NOT EXISTS helpline_messages (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  sender TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS helpline_messages_user_idx ON helpline_messages (user_id, created_at);
-- v1.6: KYC verification requests (Profile -> Kyc যাচাই). NID number +
-- photo, admin approves/rejects; users.kyc_status mirrors the latest.
CREATE TABLE IF NOT EXISTS kyc_requests (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  nid TEXT NOT NULL,
  photo TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  decided_at TIMESTAMPTZ
);
-- v1.6.4: level-upgrade requests. fee is snapshotted at request time
-- (fixed by target level: to DGM Tk99, to House Tk199). The fee is
-- deducted from the user's own balance only when admin/moderator
-- approves; on rejection nothing is deducted.
CREATE TABLE IF NOT EXISTS level_upgrades (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  from_level TEXT NOT NULL,
  to_level TEXT NOT NULL,
  fee NUMERIC(12,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  decided_at TIMESTAMPTZ,
  decided_by INTEGER REFERENCES users(id)
);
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
  // v1.6 migration: profile photo + KYC status on the user row.
  await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_photo TEXT");
  await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS kyc_status TEXT NOT NULL DEFAULT 'none'");
  // v1.6 migration: CUSTOMER and DEALER levels were removed by the
  // owner. Old customers become RETAILER (the base level); old dealers
  // become DGM (the next level up from where Dealer sat).
  await pool.query("UPDATE users SET role = 'retailer' WHERE role = 'customer'");
  await pool.query("UPDATE users SET role = 'dgm' WHERE role = 'dealer'");
  await pool.query("ALTER TABLE users ALTER COLUMN role SET DEFAULT 'retailer'");
  // v1.6 migration: the reseller per-1000 commission is GONE (owner:
  // "kono commission nai"). Drop its table and its rate settings.
  await pool.query('DROP TABLE IF EXISTS reseller_commissions');
  await pool.query("DELETE FROM settings WHERE key LIKE 'rate_%'");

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
  // v1.6 A-to-Z: seed every admin-editable rule/text with its current
  // value, so the Admin Panel → Settings shows them all from day one.
  // ON CONFLICT DO NOTHING — an admin-changed value is never reset.
  const azSeeds = [
    ['contact_phone', CONTACT_PHONE],
    ['ticker_en', DEFAULT_TICKER_EN],
    ['ticker_bn', DEFAULT_TICKER_BN],
    ['about_en', DEFAULT_ABOUT_EN],
    ['about_bn', DEFAULT_ABOUT_BN],
    ['referral_bonus', String(REFERRAL_BONUS)],
    ['daily_commission_percent', '1'],
    ['instant_bonus_percent', '1'],
    ['min_withdraw', String(MIN_WITHDRAW)],
    ['withdraw_charge_percent', '5'],
    ['level_fee_retailer', String(LEVEL_FEES.retailer)],
    ['level_fee_dgm', String(LEVEL_FEES.dgm)],
    ['level_fee_house', String(LEVEL_FEES.house)],
  ];
  for (const [k, v] of azSeeds) {
    await pool.query(
      "INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING",
      [k, v]
    );
  }
  // v1.6 migration (runs ONCE, guarded by the settings flag): replace
  // EVERY old offer with the new 168-offer catalogue (owner list
  // 7/12/2026 + video/drive packs). Order history keeps its
  // denormalised offer_title, so offer_id refs are nulled first —
  // the old offers' FK would otherwise block the wipe. Fresh
  // databases (0 offers) seed the same way. Admin-added offers
  // created AFTER v1.6 survive (the flag is already set).
  const v160 = await pool.query("SELECT value FROM settings WHERE key = 'offers_v160_seeded'");
  if (!v160.rows.length) {
    await pool.query('UPDATE orders SET offer_id = NULL');
    await pool.query('DELETE FROM offers');
    for (const o of SEED_OFFERS) {
      await pool.query(
        'INSERT INTO offers (operator, type, title, title_bn, description, price, validity_days, details) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
        [o.operator, o.type, o.title, o.title_bn, o.description, o.price, o.validity_days, o.details]
      );
    }
    await pool.query("INSERT INTO settings (key, value) VALUES ('offers_v160_seeded', '1')");
    console.log('v1.6: replaced all offers with the new catalogue (', SEED_OFFERS.length, 'offers).');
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
  // v1.6: the "How it works" notice changed with the level fees. Seed
  // it on fresh databases, and if the stored notice is still the
  // untouched v1.5 default (flat Tk299), replace it with the v1.6
  // default; an admin-edited notice is never overwritten.
  await pool.query(
    "INSERT INTO settings (key, value) VALUES ('notice_en', $1) ON CONFLICT (key) DO NOTHING",
    [DEFAULT_NOTICE_EN]
  );
  await pool.query(
    "INSERT INTO settings (key, value) VALUES ('notice_bn', $1) ON CONFLICT (key) DO NOTHING",
    [DEFAULT_NOTICE_BN]
  );
  const nEn = await pool.query("SELECT value FROM settings WHERE key = 'notice_en'");
  if (nEn.rows.length && nEn.rows[0].value.includes('Opening an account costs Tk299')) {
    await pool.query("UPDATE settings SET value = $1 WHERE key = 'notice_en'", [DEFAULT_NOTICE_EN]);
  }
  const nBn = await pool.query("SELECT value FROM settings WHERE key = 'notice_bn'");
  if (nBn.rows.length && nBn.rows[0].value.includes('একাউন্ট খুলতে ৳২৯৯ জমা দিতে হবে')) {
    await pool.query("UPDATE settings SET value = $1 WHERE key = 'notice_bn'", [DEFAULT_NOTICE_BN]);
  }
  // v1.6.4: if the stored About is still the untouched v1.6 one-line
  // tagline, replace it with the expanded text (demo intro + rules
  // 1-4); an admin-edited About is never overwritten. And if a stored
  // notice is empty or whitespace-only (which the `||` fallback cannot
  // catch), restore the default — that is the "No notice yet." bug.
  const aEn = await pool.query("SELECT value FROM settings WHERE key = 'about_en'");
  if (aEn.rows.length && aEn.rows[0].value.trim() === OLD_ABOUT_EN) {
    await pool.query("UPDATE settings SET value = $1 WHERE key = 'about_en'", [DEFAULT_ABOUT_EN]);
  }
  const aBn = await pool.query("SELECT value FROM settings WHERE key = 'about_bn'");
  if (aBn.rows.length && aBn.rows[0].value.trim() === OLD_ABOUT_BN) {
    await pool.query("UPDATE settings SET value = $1 WHERE key = 'about_bn'", [DEFAULT_ABOUT_BN]);
  }
  if (nEn.rows.length && !nEn.rows[0].value.trim()) {
    await pool.query("UPDATE settings SET value = $1 WHERE key = 'notice_en'", [DEFAULT_NOTICE_EN]);
  }
  if (nBn.rows.length && !nBn.rows[0].value.trim()) {
    await pool.query("UPDATE settings SET value = $1 WHERE key = 'notice_bn'", [DEFAULT_NOTICE_BN]);
  }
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
  const rate = await getDailyCommissionRate();
  const amount = calcCommission(base, rate);
  if (amount <= 0) return 0;
  await client.query('UPDATE users SET balance = balance + $1 WHERE id = $2', [amount, userId]);
  await client.query(
    'INSERT INTO commission_log (user_id, amount, balance_before, commission_date) VALUES ($1,$2,$3,$4)',
    [userId, amount, base, today]
  );
  await client.query(
    "INSERT INTO transactions (user_id, type, amount, description) VALUES ($1,'commission',$2,$3)",
    [userId, amount, 'Daily commission ' + (rate * 100) + '% — ' + today]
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
// v1.6: offer prices can have decimals (video packs: Tk17.29, Tk86.45).
function validPrice(p) { return typeof p === 'number' && Number.isFinite(p) && p > 0 && p <= 1000000 && Math.round(p * 100) === p * 100; }
// v1.6: uploaded images (banners, profile photo, KYC) arrive as data
// URLs; the decoded file must fit the 600 KB cap like bill photos.
function validImageDataUrl(s, maxBytes = MAX_IMAGE_BYTES) {
  if (typeof s !== 'string') return false;
  const m = s.match(/^data:image\/(png|jpe?g|webp|gif);base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return false;
  try { return Buffer.from(m[2], 'base64').length <= maxBytes; } catch { return false; }
}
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
async function setSetting(key, value) {
  await pool.query(
    "INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value",
    [key, String(value)]
  );
}
// v1.6 A-to-Z: every business rule is an admin-editable setting. Each
// reader falls back to the shipped default when the setting is missing
// or invalid, so the app keeps working even on an old database.
async function getLevelFees() {
  const fees = { ...LEVEL_FEES };
  for (const lvl of RESELLER_LEVELS) {
    const v = await getSetting('level_fee_' + lvl);
    if (v === null) continue;
    const n = Number(v);
    if (Number.isFinite(n) && n >= 0 && n <= 100000) fees[lvl] = n;
  }
  return fees;
}
async function getReferralBonus() {
  const v = await getSetting('referral_bonus');
  const n = Number(v);
  return v !== null && Number.isFinite(n) && n >= 0 && n <= 10000 ? n : REFERRAL_BONUS;
}
async function getDailyCommissionRate() {
  const v = await getSetting('daily_commission_percent');
  const n = Number(v);
  return v !== null && Number.isFinite(n) && n >= 0 && n <= 100 ? n / 100 : DAILY_COMMISSION_RATE;
}
async function getInstantBonusRate() {
  const v = await getSetting('instant_bonus_percent');
  const n = Number(v);
  return v !== null && Number.isFinite(n) && n >= 0 && n <= 100 ? n / 100 : INSTANT_BONUS_RATE;
}
async function getMinWithdraw() {
  const v = await getSetting('min_withdraw');
  const n = Number(v);
  return v !== null && Number.isFinite(n) && n >= 1 && n <= 100000 ? n : MIN_WITHDRAW;
}
async function getWithdrawChargeRate() {
  const v = await getSetting('withdraw_charge_percent');
  const n = Number(v);
  return v !== null && Number.isFinite(n) && n >= 0 && n <= 100 ? n / 100 : WITHDRAW_CHARGE_RATE;
}
async function getContactPhone() {
  const v = await getSetting('contact_phone');
  return v && validPhone(v) ? v : CONTACT_PHONE;
}
function publicUser(u) {
  return { id: u.id, name: u.name, phone: u.phone || null, email: u.email || null, role: u.role, status: u.status || 'approved', balance: Number(u.balance), bonus_balance: Number(u.bonus_balance || 0), referral_code: u.referral_code || null, profile_photo: u.profile_photo || null, kyc_status: u.kyc_status || 'none' };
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
// v1.2: only reseller-level accounts can place orders — staff
// (admin/moderator) cannot buy offers. v1.6: levels are retailer/dgm/
// house (CUSTOMER and DEALER were removed).
function buyerOnly(req, res, next) {
  if (!RESELLER_LEVELS.includes(req.user.role)) return res.status(403).json({ error: 'Staff accounts cannot buy offers' });
  next();
}

// ---------------- Public API ----------------
app.get('/api/health', (req, res) => res.json({ ok: true }));
app.get('/api/public', ah(async (req, res) => {
  const offers = await pool.query('SELECT * FROM offers WHERE active = TRUE ORDER BY type, price');
  const services = await pool.query("SELECT * FROM services WHERE active = TRUE ORDER BY sort_order, id");
  const banners = await pool.query("SELECT id, title, image, sort_order FROM banners WHERE active = TRUE ORDER BY sort_order, id");
  const levelFees = await getLevelFees();
  const dailyPct = await getDailyCommissionRate() * 100;
  const instantPct = await getInstantBonusRate() * 100;
  const wdPct = await getWithdrawChargeRate() * 100;
  res.json({
    version: '1.6.4',
    contact_phone: await getContactPhone(), contact_email: ADMIN_EMAIL,
    payment_number: await getSetting('payment_number') || DEFAULT_PAYMENT_NUMBER,
    operators: OPERATORS, offer_types: OFFER_TYPES,
    offers: offers.rows,
    banners: banners.rows,
    ticker: { en: await getTextSetting('ticker_en', DEFAULT_TICKER_EN), bn: await getTextSetting('ticker_bn', DEFAULT_TICKER_BN) },
    about: { en: await getTextSetting('about_en', DEFAULT_ABOUT_EN), bn: await getTextSetting('about_bn', DEFAULT_ABOUT_BN) },
    services: services.rows.map((s) => ({ id: s.id, key: s.service_key, title: s.title, title_bn: s.title_bn, description: s.description, details: s.details })),
    notice: { en: await getTextSetting('notice_en', DEFAULT_NOTICE_EN), bn: await getTextSetting('notice_bn', DEFAULT_NOTICE_BN) },
    rules: {
      daily_commission: dailyPct + '%', referral_bonus: await getReferralBonus(),
      referral_bonus_to: 'referrer',
      instant_bonus: instantPct + '% on every approved deposit',
      level_fees: levelFees,
      min_withdraw: await getMinWithdraw(), withdraw_charge: wdPct + '%',
    },
  });
}));
// v1.6: home banners (admin-managed images, rotating on the home page).
app.get('/api/banners', ah(async (req, res) => {
  const r = await pool.query("SELECT id, title, image, sort_order FROM banners WHERE active = TRUE ORDER BY sort_order, id");
  res.json(r.rows);
}));

// ---------------- v1.6: home banners (admin-managed) ----------------
// The admin uploads banner images through the Admin Panel (base64,
// max 600 KB like bill photos). Until banners exist, the home falls
// back to the two built-in text banners.
app.get('/api/admin/banners', auth, adminOnly, ah(async (req, res) => {
  const r = await pool.query('SELECT * FROM banners ORDER BY sort_order, id');
  res.json(r.rows);
}));
app.post('/api/admin/banners', auth, adminOnly, ah(async (req, res) => {
  const { title, image, sort_order } = req.body;
  if (typeof title !== 'string' || !title.trim() || title.length > 120) return res.status(400).json({ error: 'Enter a banner title' });
  if (!validImageDataUrl(image)) return res.status(400).json({ error: 'Upload a banner image (PNG/JPG/WebP, max 600 KB)' });
  const so = Number(sort_order);
  const r = await pool.query(
    'INSERT INTO banners (title, image, sort_order) VALUES ($1,$2,$3) RETURNING *',
    [title.trim(), image, Number.isInteger(so) ? so : 0]
  );
  res.status(201).json(r.rows[0]);
}));
app.put('/api/admin/banners/:id', auth, adminOnly, ah(async (req, res) => {
  const id = Number(req.params.id);
  const { title, image, sort_order, active } = req.body;
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid banner' });
  if (title !== undefined && (typeof title !== 'string' || !title.trim() || title.length > 120)) return res.status(400).json({ error: 'Enter a banner title' });
  if (image !== undefined && !validImageDataUrl(image)) return res.status(400).json({ error: 'Upload a banner image (PNG/JPG/WebP, max 600 KB)' });
  const r = await pool.query(
    'UPDATE banners SET title = COALESCE($2, title), image = COALESCE($3, image), sort_order = COALESCE($4, sort_order), active = COALESCE($5, active) WHERE id = $1 RETURNING *',
    [id, title ? title.trim() : null, image || null, sort_order !== undefined ? Number(sort_order) : null, active !== undefined ? !!active : null]
  );
  if (!r.rows.length) return res.status(404).json({ error: 'Banner not found' });
  res.json({ ok: true, banner: r.rows[0] });
}));
app.delete('/api/admin/banners/:id', auth, adminOnly, ah(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid banner' });
  await pool.query('DELETE FROM banners WHERE id = $1', [id]);
  res.json({ ok: true });
}));

// ---------------- v1.6: Helpline in-app chat ----------------
// Customers write messages; staff read the threads and reply from the
// Admin Panel. sender is 'user' (customer) or 'admin' (staff reply).
app.get('/api/helpline', auth, ah(async (req, res) => {
  const r = await pool.query('SELECT id, sender, message, created_at FROM helpline_messages WHERE user_id = $1 ORDER BY id ASC LIMIT 200', [req.user.id]);
  res.json(r.rows);
}));
app.post('/api/helpline', auth, ah(async (req, res) => {
  const message = typeof req.body.message === 'string' ? req.body.message.trim() : '';
  if (!message || message.length > 2000) return res.status(400).json({ error: 'Write your message (max 2000 characters)' });
  const r = await pool.query("INSERT INTO helpline_messages (user_id, sender, message) VALUES ($1,'user',$2) RETURNING id, sender, message, created_at", [req.user.id, message]);
  res.status(201).json(r.rows[0]);
}));
app.get('/api/admin/helpline', auth, staffOnly, ah(async (req, res) => {
  const r = await pool.query(
    `SELECT u.id AS user_id, u.name, u.phone, u.email,
            (SELECT message FROM helpline_messages m WHERE m.user_id = u.id ORDER BY m.id DESC LIMIT 1) AS last_message,
            (SELECT created_at FROM helpline_messages m WHERE m.user_id = u.id ORDER BY m.id DESC LIMIT 1) AS last_at,
            (SELECT COUNT(*) FROM helpline_messages m WHERE m.user_id = u.id AND m.sender = 'user') AS user_messages
     FROM users u WHERE EXISTS (SELECT 1 FROM helpline_messages m WHERE m.user_id = u.id)
     ORDER BY last_at DESC LIMIT 100`
  );
  res.json(r.rows);
}));
app.get('/api/admin/helpline/:userId', auth, staffOnly, ah(async (req, res) => {
  const userId = Number(req.params.userId);
  if (!Number.isInteger(userId)) return res.status(400).json({ error: 'Invalid user' });
  const r = await pool.query('SELECT id, sender, message, created_at FROM helpline_messages WHERE user_id = $1 ORDER BY id ASC LIMIT 200', [userId]);
  res.json(r.rows);
}));
app.post('/api/admin/helpline/:userId', auth, staffOnly, ah(async (req, res) => {
  const userId = Number(req.params.userId);
  const message = typeof req.body.message === 'string' ? req.body.message.trim() : '';
  if (!Number.isInteger(userId)) return res.status(400).json({ error: 'Invalid user' });
  if (!message || message.length > 2000) return res.status(400).json({ error: 'Write your reply (max 2000 characters)' });
  const u = await pool.query('SELECT id FROM users WHERE id = $1', [userId]);
  if (!u.rows.length) return res.status(404).json({ error: 'User not found' });
  const r = await pool.query("INSERT INTO helpline_messages (user_id, sender, message) VALUES ($1,'admin',$2) RETURNING id, sender, message, created_at", [userId, message]);
  res.status(201).json(r.rows[0]);
}));

// ---------------- v1.6: Profile — photo, PIN reset, KYC ----------------
app.post('/api/me/photo', auth, ah(async (req, res) => {
  const { image } = req.body;
  if (!validImageDataUrl(image)) return res.status(400).json({ error: 'Upload a photo (PNG/JPG/WebP, max 600 KB)' });
  await pool.query('UPDATE users SET profile_photo = $1 WHERE id = $2', [image, req.user.id]);
  res.json({ ok: true });
}));
app.post('/api/me/pin-reset', auth, ah(async (req, res) => {
  // PIN reset = the user proves the old PIN, then sets a new 4-digit PIN.
  const { old_pin, new_pin } = req.body;
  if (!validPin(new_pin)) return res.status(400).json({ error: 'Enter a 4-digit new PIN' });
  const me = await pool.query('SELECT pin_hash FROM users WHERE id = $1', [req.user.id]);
  if (!verifyPin(old_pin, me.rows[0].pin_hash)) return res.status(401).json({ error: 'Old PIN is wrong' });
  await pool.query('UPDATE users SET pin_hash = $1 WHERE id = $2', [hashPin(new_pin), req.user.id]);
  res.json({ ok: true });
}));
app.post('/api/kyc', auth, ah(async (req, res) => {
  const nid = typeof req.body.nid === 'string' ? req.body.nid.trim() : '';
  const photo = req.body.photo;
  if (!/^[0-9]{10,17}$/.test(nid)) return res.status(400).json({ error: 'Enter your NID number (10–17 digits)' });
  if (photo !== undefined && photo !== null && photo !== '' && !validImageDataUrl(photo)) return res.status(400).json({ error: 'Upload an NID photo (PNG/JPG/WebP, max 600 KB)' });
  const existing = await pool.query("SELECT id FROM kyc_requests WHERE user_id = $1 AND status = 'pending'", [req.user.id]);
  if (existing.rows.length) return res.status(409).json({ error: 'Your KYC request is already pending review' });
  const r = await pool.query(
    'INSERT INTO kyc_requests (user_id, nid, photo) VALUES ($1,$2,$3) RETURNING id',
    [req.user.id, nid, photo || null]
  );
  await pool.query("UPDATE users SET kyc_status = 'pending' WHERE id = $1", [req.user.id]);
  res.status(201).json({ ok: true, id: r.rows[0].id });
}));
app.get('/api/admin/kyc', auth, staffOnly, ah(async (req, res) => {
  const status = req.query.status || 'pending';
  const r = await pool.query(
    `SELECT k.*, u.name, u.phone, u.email FROM kyc_requests k JOIN users u ON u.id = k.user_id
     WHERE k.status = $1 ORDER BY k.id DESC LIMIT 200`,
    [status]
  );
  res.json(r.rows);
}));
app.post('/api/admin/kyc/:id/:action', auth, adminOnly, ah(async (req, res) => {
  const id = Number(req.params.id);
  const action = req.params.action;
  if (!Number.isInteger(id) || !['approve', 'reject'].includes(action)) return res.status(400).json({ error: 'Invalid request' });
  const result = await withTx(async (client) => {
    const k = await client.query('SELECT * FROM kyc_requests WHERE id = $1 FOR UPDATE', [id]);
    if (!k.rows.length) return { status: 404, body: { error: 'KYC request not found' } };
    if (k.rows[0].status !== 'pending') return { status: 409, body: { error: 'Already decided' } };
    const status = action === 'approve' ? 'approved' : 'rejected';
    await client.query("UPDATE kyc_requests SET status = $1, decided_at = NOW() WHERE id = $2", [status, id]);
    await client.query('UPDATE users SET kyc_status = $1 WHERE id = $2', [status, k.rows[0].user_id]);
    return { status: 200, body: { ok: true } };
  });
  res.status(result.status).json(result.body);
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
  // v1.6: every new account picks a level (RETAILER/DGM/HOUSE) and pays
  // that level's opening fee at registration (bKash/Nagad to the
  // payment number + TrxID). The admin approves the account after
  // seeing the payment; the fee is NOT wallet credit.
  const level = req.body.level === undefined ? 'retailer' : String(req.body.level).toLowerCase();
  if (!RESELLER_LEVELS.includes(level)) return res.status(400).json({ error: 'Choose a level: RETAILER, DGM or HOUSE' });
  const fee = (await getLevelFees())[level];
  const signupMethod = req.body.signup_method;
  const signupTrxid = typeof req.body.signup_trxid === 'string' ? req.body.signup_trxid.trim().toUpperCase() : '';
  if (!name || name.length > 60) return res.status(400).json({ error: 'Enter a valid name' });
  if (!phone && !email) return res.status(400).json({ error: 'Give a mobile number or an email' });
  if (phone && !validPhone(phone)) return res.status(400).json({ error: 'Enter a valid mobile number (01XXXXXXXXX)' });
  if (email && !validEmail(email)) return res.status(400).json({ error: 'Enter a valid email address' });
  if (!validPin(pin)) return res.status(400).json({ error: 'Enter a 4-digit PIN' });
  const methods = (await getSetting('payment_methods') || 'bKash,Nagad').split(',');
  if (!methods.includes(signupMethod)) return res.status(400).json({ error: 'Choose how you paid the Tk' + fee + ' ' + LEVEL_LABELS[level] + ' account-opening fee' });
  if (!/^[A-Z0-9]{6,20}$/.test(signupTrxid)) return res.status(400).json({ error: 'Enter the TrxID of your Tk' + fee + ' account-opening fee payment' });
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
      "INSERT INTO users (name, phone, email, pin_hash, role, referral_code, referred_by, status, signup_method, signup_trxid) VALUES ($1,$2,$3,$4,$5,$6,$7,'pending',$8,$9) RETURNING id",
      [name, phone || null, email || null, hashPin(pin), level, code, referrerId, signupMethod, signupTrxid]
    );
    const newId = r.rows[0].id;
    await client.query(
      'INSERT INTO signup_payments (user_id, method, amount, trxid) VALUES ($1,$2,$3,$4)',
      [newId, signupMethod, fee, signupTrxid]
    );
    // Referral bonus is NOT paid at registration: the referrer gets
    // Tk20 only when the admin approves this account (see approve).
    return newId;
  });
  // No session: a pending account cannot log in until the admin approves it.
  res.json({ ok: true, pending: true, level, fee, message: 'Account submitted. The admin will approve it after verifying your Tk' + fee + ' ' + LEVEL_LABELS[level] + ' account-opening fee payment.' });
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
  // (after verifying the level account-opening fee).
  if (user.status === 'pending') {
    return res.status(403).json({ error: 'Your account is waiting for admin approval — the admin approves it after verifying your account-opening fee payment.' });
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
  res.json({ referral_code: me.rows[0].referral_code, bonus: await getReferralBonus(), referrals: refs.rows });
}));

// ---------------- v1.6: reseller downline ----------------
// A reseller's downline is the users who registered via their referral
// link (referred_by) plus accounts they created directly below them.
// House can create DGM/Retailer, DGM can create Retailer, Moderator
// (staff) can create Retailer/DGM/House, Retailer creates none.
// v1.6: a created downline account MUST pay its level fee (bKash/Nagad
// + TrxID) and wait for admin approval — the v1.5 fee skip is cancelled.
app.get('/api/downline', auth, ah(async (req, res) => {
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
  if (!['admin', 'house', 'dgm', 'moderator'].includes(role)) {
    return res.status(403).json({ error: 'Only House, DGM or Moderator accounts can create downline accounts' });
  }
  if (!canCreateDownline(role, level)) {
    return res.status(403).json({ error: 'You can only create accounts below your own level' });
  }
  // v1.6.4: NO bKash/Nagad + TrxID, NO admin approval. The level fee
  // minus Tk20 is deducted from the CREATOR's own balance immediately
  // (Retailer 199→179, DGM 249→229, House 299→279); Moderator and
  // Admin create accounts FREE. The new account is approved at once
  // and the money goes to the admin balance. Insufficient balance
  // blocks creation. No referral bonus is paid on a direct downline
  // creation — the Tk20 discount IS the creator's benefit, and the
  // Tk20 referral bonus stays only for accounts that register via a
  // referral link (see /api/register).
  const fee = (await getLevelFees())[level];
  const charge = downlineCharge(role, fee);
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
  const result = await withTx(async (client) => {
    if (charge > 0) {
      const bal = await client.query('SELECT balance FROM users WHERE id = $1 FOR UPDATE', [req.user.id]);
      if (Number(bal.rows[0].balance) < charge) {
        return { status: 402, body: { error: 'Not enough balance — you need Tk' + charge + ' in your own balance to create a ' + LEVEL_LABELS[level] + ' account' } };
      }
      await deductBalance(client, req.user.id, charge);
    }
    let code = makeReferralCode();
    for (let i = 0; i < 5; i++) {
      const c = await client.query('SELECT id FROM users WHERE referral_code = $1', [code]);
      if (!c.rows.length) break;
      code = makeReferralCode();
    }
    const r = await client.query(
      "INSERT INTO users (name, phone, email, pin_hash, role, referral_code, referred_by, status, signup_method, signup_trxid) VALUES ($1,$2,$3,$4,$5,$6,$7,'approved','balance',NULL) RETURNING id, referral_code",
      [name, phone || null, email || null, hashPin(pin), level, code, req.user.id]
    );
    const newId = r.rows[0].id;
    await client.query(
      "INSERT INTO signup_payments (user_id, method, amount, trxid, status, decided_at) VALUES ($1,'balance',$2,$3,'approved',NOW())",
      [newId, charge, 'BALANCE-' + newId]
    );
    // History: who created which account and how much was paid.
    await client.query(
      "INSERT INTO transactions (user_id, type, amount, description, ref_type, ref_id) VALUES ($1,'downline_fee',$2,$3,'user',$4)",
      [req.user.id, -charge, 'Downline account: ' + name + ' (' + LEVEL_LABELS[level] + ') — Tk' + charge, newId]
    );
    if (charge > 0) {
      await creditAdminFee(client, {
        payerId: req.user.id, amount: charge, type: 'downline_fee',
        description: 'Downline account fee — ' + name + ' (' + LEVEL_LABELS[level] + '), created by ' + (req.user.name || 'upline'),
      });
    }
    return { status: 200, body: { ok: true, approved: true, id: newId, referral_code: r.rows[0].referral_code, role: level, fee, charged: charge } };
  });
  res.status(result.status).json(result.body);
}));

// v1.6.4: level upgrades — a Retailer or DGM requests an upgrade to a
// higher level. The fee is fixed by the TARGET level (to DGM Tk99, to
// House Tk199). The money must sit in the user's own balance; the fee
// is deducted only when an admin/moderator approves. On rejection
// nothing is deducted. House sees no upgrade option.
app.post('/api/level-upgrade', auth, ah(async (req, res) => {
  const role = req.user.role;
  if (!RESELLER_LEVELS.includes(role)) {
    return res.status(403).json({ error: 'Staff accounts cannot request a level upgrade' });
  }
  const toLevel = req.body.to_level;
  if (!['dgm', 'house'].includes(toLevel)) {
    return res.status(400).json({ error: 'Choose a higher level: DGM or HOUSE' });
  }
  if (LEVEL_RANK[toLevel] <= LEVEL_RANK[role]) {
    return res.status(400).json({ error: 'You are already at or above that level' });
  }
  const fee = UPGRADE_FEES[toLevel];
  const dup = await pool.query("SELECT id FROM level_upgrades WHERE user_id = $1 AND status = 'pending'", [req.user.id]);
  if (dup.rows.length) return res.status(409).json({ error: 'You already have a pending upgrade request' });
  const bal = await pool.query('SELECT balance FROM users WHERE id = $1', [req.user.id]);
  if (Number(bal.rows[0].balance) < fee) {
    return res.status(402).json({ error: 'Not enough balance — you need Tk' + fee + ' in your own balance to upgrade to ' + LEVEL_LABELS[toLevel] });
  }
  const r = await pool.query(
    'INSERT INTO level_upgrades (user_id, from_level, to_level, fee) VALUES ($1,$2,$3,$4) RETURNING id, from_level, to_level, fee, status, created_at',
    [req.user.id, role, toLevel, fee]
  );
  res.json({ ok: true, ...r.rows[0] });
}));

app.get('/api/level-upgrade', auth, ah(async (req, res) => {
  const r = await pool.query('SELECT id, from_level, to_level, fee, status, created_at, decided_at FROM level_upgrades WHERE user_id = $1 ORDER BY id DESC', [req.user.id]);
  res.json(r.rows);
}));

app.get('/api/admin/level-upgrades', auth, staffOnly, ah(async (req, res) => {
  const status = req.query.status || 'pending';
  const r = await pool.query(
    `SELECT u.id, u.user_id, u.from_level, u.to_level, u.fee, u.status, u.created_at,
            usr.name AS user_name, usr.phone AS user_phone, usr.role AS user_role
     FROM level_upgrades u JOIN users usr ON usr.id = u.user_id
     WHERE u.status = $1 ORDER BY u.id ASC`,
    [status]
  );
  res.json(r.rows);
}));

app.post('/api/admin/level-upgrades/:id/:action', auth, staffOnly, ah(async (req, res) => {
  const id = Number(req.params.id);
  const action = req.params.action;
  if (!['approve', 'reject'].includes(action)) return res.status(400).json({ error: 'Unknown action' });
  const result = await withTx(async (client) => {
    const up = await client.query('SELECT * FROM level_upgrades WHERE id = $1 FOR UPDATE', [id]);
    if (!up.rows.length) return { status: 404, body: { error: 'Upgrade request not found' } };
    const row = up.rows[0];
    if (row.status !== 'pending') return { status: 409, body: { error: 'This upgrade request was already decided' } };
    if (action === 'reject') {
      await client.query("UPDATE level_upgrades SET status = 'rejected', decided_at = NOW(), decided_by = $1 WHERE id = $2", [req.user.id, id]);
      return { status: 200, body: { ok: true, status: 'rejected' } };
    }
    // Approve: the user's level must still be the one the request was
    // made from, and the fee must still be in their own balance.
    const u = await client.query('SELECT id, name, role, balance FROM users WHERE id = $1 FOR UPDATE', [row.user_id]);
    if (!u.rows.length) return { status: 404, body: { error: 'User not found' } };
    if (u.rows[0].role !== row.from_level) {
      return { status: 409, body: { error: 'The user level has changed since the request — ask them to request again' } };
    }
    if (Number(u.rows[0].balance) < Number(row.fee)) {
      return { status: 402, body: { error: 'Not enough balance — the user needs Tk' + row.fee + ' in their own balance' } };
    }
    await deductBalance(client, row.user_id, Number(row.fee));
    await client.query('UPDATE users SET role = $1 WHERE id = $2', [row.to_level, row.user_id]);
    await client.query(
      "INSERT INTO transactions (user_id, type, amount, description) VALUES ($1,'level_upgrade',$2,$3)",
      [row.user_id, -Number(row.fee), 'Level upgrade ' + LEVEL_LABELS[row.from_level] + ' → ' + LEVEL_LABELS[row.to_level] + ' — Tk' + row.fee]
    );
    await creditAdminFee(client, {
      payerId: row.user_id, amount: Number(row.fee), type: 'level_upgrade_fee',
      description: 'Level upgrade fee — ' + u.rows[0].name + ' (' + LEVEL_LABELS[row.from_level] + ' → ' + LEVEL_LABELS[row.to_level] + ')',
    });
    await client.query("UPDATE level_upgrades SET status = 'approved', decided_at = NOW(), decided_by = $1 WHERE id = $2", [req.user.id, id]);
    return { status: 200, body: { ok: true, status: 'approved', to_level: row.to_level, fee: Number(row.fee) } };
  });
  res.status(result.status).json(result.body);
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

// v1.2: custom recharge — any number + any amount (min Tk20, v1.6).
app.post('/api/orders/custom', auth, buyerOnly, ah(async (req, res) => {
  const operator = typeof req.body.operator === 'string' ? req.body.operator.trim() : '';
  const target = typeof req.body.target_number === 'string' ? req.body.target_number.trim() : '';
  const amount = req.body.amount;
  if (!OPERATORS.includes(operator) && operator !== 'All') return res.status(400).json({ error: 'Choose an operator' });
  if (!validPhone(target)) return res.status(400).json({ error: 'Enter a valid mobile number to recharge (01XXXXXXXXX)' });
  if (!validAmount(amount) || amount < 20) return res.status(400).json({ error: 'Enter an amount of at least Tk20' });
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
  const minW = await getMinWithdraw();
  if (amount < minW) return res.status(400).json({ error: 'Minimum withdrawal is Tk' + minW });
  const { charge, net } = calcWithdraw(amount, await getWithdrawChargeRate());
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
  const pendUpg = await pool.query("SELECT COUNT(*) AS c FROM level_upgrades WHERE status='pending'");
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
    pending_upgrades: Number(pendUpg.rows[0].c),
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
    // v1.1: instant bonus on EVERY approved deposit (the old
    // "Tk20 on deposits of Tk1000+" rule is cancelled). Rate is
    // admin-editable (Settings) — shipped at 1%.
    const bonus = calcInstantBonus(amount, await getInstantBonusRate());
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
  if (!validPrice(price)) return res.status(400).json({ error: 'Enter a valid price' });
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
  if (price !== undefined && !validPrice(price)) return res.status(400).json({ error: 'Enter a valid price' });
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

// ---------------- v1.1: account approvals (level opening fee) ----------------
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
    // v1.1 referral: the REFERRER gets the referral bonus when the
    // referred account is approved. The new user gets nothing. The
    // bonus is commission-exempt (it earns no daily commission) —
    // tracked via bonus_balance. Amount is admin-editable (shipped ৳20).
    let referralPaid = 0;
    const refBonus = await getReferralBonus();
    if (user.referred_by) {
      const already = await client.query(
        "SELECT id FROM transactions WHERE user_id = $1 AND type = 'referral_bonus' AND ref_type = 'user' AND ref_id = $2",
        [user.referred_by, id]
      );
      if (!already.rows.length) {
        await creditBalance(client, user.referred_by, refBonus, true);
        await client.query(
          "INSERT INTO transactions (user_id, type, amount, description, ref_type, ref_id) VALUES ($1,'referral_bonus',$2,$3,'user',$4)",
          [user.referred_by, refBonus, 'Referral commission — ' + user.name + ' joined via your link and was approved', id]
        );
        referralPaid = refBonus;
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
    await client.query('DELETE FROM helpline_messages WHERE user_id = $1', [id]);
    await client.query('DELETE FROM kyc_requests WHERE user_id = $1', [id]);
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
  if (!Number.isInteger(id) || !['moderator', 'retailer', 'dgm', 'house'].includes(role)) return res.status(400).json({ error: 'Invalid role' });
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
// v1.6 A-to-Z: the Admin Panel → Settings edits EVERYTHING the admin
// (Sohel) asked to control — payment/contact numbers, ticker, About
// text, How It Works notice, referral bonus, daily/instant %, min
// withdraw, withdrawal charge %, and the three level fees. Values are
// stored in the settings table; the shipped defaults are only fallbacks.
app.get('/api/admin/settings', auth, adminOnly, ah(async (req, res) => {
  const fees = await getLevelFees();
  res.json({
    payment_number: await getSetting('payment_number'),
    payment_methods: await getSetting('payment_methods'),
    contact_phone: await getContactPhone(),
    ticker_en: await getTextSetting('ticker_en', DEFAULT_TICKER_EN),
    ticker_bn: await getTextSetting('ticker_bn', DEFAULT_TICKER_BN),
    about_en: await getTextSetting('about_en', DEFAULT_ABOUT_EN),
    about_bn: await getTextSetting('about_bn', DEFAULT_ABOUT_BN),
    notice_en: await getTextSetting('notice_en', DEFAULT_NOTICE_EN),
    notice_bn: await getTextSetting('notice_bn', DEFAULT_NOTICE_BN),
    referral_bonus: await getReferralBonus(),
    daily_commission_percent: await getDailyCommissionRate() * 100,
    instant_bonus_percent: await getInstantBonusRate() * 100,
    min_withdraw: await getMinWithdraw(),
    withdraw_charge_percent: await getWithdrawChargeRate() * 100,
    level_fee_retailer: fees.retailer,
    level_fee_dgm: fees.dgm,
    level_fee_house: fees.house,
  });
}));
app.put('/api/admin/settings', auth, adminOnly, ah(async (req, res) => {
  const { payment_number, payment_methods, contact_phone, ticker_en, ticker_bn, about_en, about_bn, notice_en, notice_bn, referral_bonus, daily_commission_percent, instant_bonus_percent, min_withdraw, withdraw_charge_percent, level_fee_retailer, level_fee_dgm, level_fee_house } = req.body;
  const num = (v, lo, hi) => { const n = Number(v); return Number.isFinite(n) && n >= lo && n <= hi ? n : null; };
  const text = (v, max) => typeof v === 'string' && v.trim() && v.length <= max ? v.trim() : null;
  if (payment_number !== undefined) {
    if (!validPhone(payment_number)) return res.status(400).json({ error: 'Enter a valid payment number (01XXXXXXXXX)' });
    await setSetting('payment_number', payment_number.trim());
  }
  if (payment_methods !== undefined) {
    const list = String(payment_methods).split(',').map(s => s.trim()).filter(Boolean);
    const allowed = ['bKash', 'Nagad', 'Rocket', 'Upay', 'Sure Cash'];
    if (!list.length || !list.every(m => allowed.includes(m))) return res.status(400).json({ error: 'Choose payment methods' });
    await setSetting('payment_methods', list.join(','));
  }
  if (contact_phone !== undefined) {
    if (!validPhone(contact_phone)) return res.status(400).json({ error: 'Enter a valid contact number (01XXXXXXXXX)' });
    await setSetting('contact_phone', contact_phone.trim());
  }
  if (ticker_en !== undefined) {
    const v = text(ticker_en, 2000);
    if (v === null) return res.status(400).json({ error: 'Enter the English ticker text' });
    await setSetting('ticker_en', v);
  }
  if (ticker_bn !== undefined) {
    const v = text(ticker_bn, 2000);
    if (v === null) return res.status(400).json({ error: 'Enter the Bangla ticker text' });
    await setSetting('ticker_bn', v);
  }
  if (about_en !== undefined) {
    const v = text(about_en, 2000);
    if (v === null) return res.status(400).json({ error: 'Enter the English About text' });
    await setSetting('about_en', v);
  }
  if (about_bn !== undefined) {
    const v = text(about_bn, 2000);
    if (v === null) return res.status(400).json({ error: 'Enter the Bangla About text' });
    await setSetting('about_bn', v);
  }
  // v1.2: front-page "How it works" notice, editable by the admin (EN + BN).
  if (notice_en !== undefined) {
    const v = text(notice_en, 5000);
    if (v === null) return res.status(400).json({ error: 'Enter the English notice text' });
    await setSetting('notice_en', v);
  }
  if (notice_bn !== undefined) {
    const v = text(notice_bn, 5000);
    if (v === null) return res.status(400).json({ error: 'Enter the Bangla notice text' });
    await setSetting('notice_bn', v);
  }
  if (referral_bonus !== undefined) {
    const n = num(referral_bonus, 0, 10000);
    if (n === null) return res.status(400).json({ error: 'Referral bonus must be 0–10000' });
    await setSetting('referral_bonus', n);
  }
  if (daily_commission_percent !== undefined) {
    const n = num(daily_commission_percent, 0, 100);
    if (n === null) return res.status(400).json({ error: 'Daily commission must be 0–100%' });
    await setSetting('daily_commission_percent', n);
  }
  if (instant_bonus_percent !== undefined) {
    const n = num(instant_bonus_percent, 0, 100);
    if (n === null) return res.status(400).json({ error: 'Instant bonus must be 0–100%' });
    await setSetting('instant_bonus_percent', n);
  }
  if (min_withdraw !== undefined) {
    const n = num(min_withdraw, 1, 100000);
    if (n === null || !Number.isInteger(n)) return res.status(400).json({ error: 'Minimum withdrawal must be 1–100000' });
    await setSetting('min_withdraw', n);
  }
  if (withdraw_charge_percent !== undefined) {
    const n = num(withdraw_charge_percent, 0, 100);
    if (n === null) return res.status(400).json({ error: 'Withdrawal charge must be 0–100%' });
    await setSetting('withdraw_charge_percent', n);
  }
  for (const [lvl, val] of [['retailer', level_fee_retailer], ['dgm', level_fee_dgm], ['house', level_fee_house]]) {
    if (val !== undefined) {
      const n = num(val, 0, 100000);
      if (n === null) return res.status(400).json({ error: 'Level fees must be 0–100000' });
      await setSetting('level_fee_' + lvl, n);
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

module.exports = { app, pool, initDb, calcCommission, calcCommissionBase, calcWithdraw, calcInstantBonus, canCreateDownline, canTransfer, makeReferralCode, dhakaDate, getSetting, setSetting, getTextSetting, getLevelFees, getReferralBonus, getDailyCommissionRate, getInstantBonusRate, getMinWithdraw, getWithdrawChargeRate, getContactPhone, downlineCharge, UPGRADE_FEES, DOWNLINE_DISCOUNT, OPERATORS, OFFER_TYPES, ADMIN_EMAIL, CONTACT_PHONE, DEFAULT_PAYMENT_NUMBER, MIN_WITHDRAW, SIGNUP_FEE, REFERRAL_BONUS, DAILY_COMMISSION_RATE, INSTANT_BONUS_RATE, WITHDRAW_CHARGE_RATE, SERVICE_TYPES, DEFAULT_NOTICE_EN, DEFAULT_NOTICE_BN, DEFAULT_TICKER_EN, DEFAULT_TICKER_BN, DEFAULT_ABOUT_EN, DEFAULT_ABOUT_BN, OLD_ABOUT_EN, OLD_ABOUT_BN, MAX_BILL_PHOTO_BYTES, MAX_IMAGE_BYTES, RESELLER_LEVELS, LEVEL_RANK, LEVEL_FEES, LEVEL_LABELS };
