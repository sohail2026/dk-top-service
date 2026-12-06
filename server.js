// ============================================================
// DK Top Service — telecom recharge & offers web app
// Owner: Tahsan Ahmad Sohel | Contact: 01833990407
// Stack: Node.js + Express + PostgreSQL (Neon free tier)
// Modelled on topservicebd.com (same sections, BLUE theme instead
// of their pink). Customers register by phone + 4-digit PIN, add
// money via bKash/Nagad + TrxID (admin approves), order recharge /
// internet / minute / SMS offers, pay from wallet. Admin fulfils
// orders MANUALLY — there is no real telecom recharge API.
// Money rules (owner-confirmed): daily commission 1% of wallet
// balance, referral bonus Tk20 to the NEW user who registers via
// a referral link, Tk20 bonus on any approved deposit of Tk1000+,
// minimum withdrawal Tk500, 5% withdrawal charge.
// Admin account is seeded from ADMIN_EMAIL + ADMIN_PIN (env vars).
// The PIN value is NEVER written in this repo — it is hashed with
// bcrypt at startup from the environment only.
// ============================================================
const express = require('express');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { Pool, types } = require('pg');

types.setTypeParser(1700, (v) => parseFloat(v)); // NUMERIC
types.setTypeParser(20, (v) => parseInt(v, 10)); // BIGINT

const PORT = process.env.PORT || 3000;
const ADMIN_EMAIL = 'amilih933@gmail.com';
const ADMIN_NAME = 'DK Top Service';
const CONTACT_PHONE = '01833990407';
const DEFAULT_PAYMENT_NUMBER = '01833990497'; // bKash/Nagad — admin can change it in the panel
const SESSION_DAYS = 7;
const DAILY_COMMISSION_RATE = 0.01; // 1% per day on wallet balance
const REFERRAL_BONUS = 20;          // to the NEW user who registers via a referral link
const DEPOSIT_BONUS_THRESHOLD = 1000;
const DEPOSIT_BONUS = 20;
const MIN_WITHDRAW = 500;
const WITHDRAW_CHARGE_RATE = 0.05;  // 5%

const OPERATORS = ['Grameenphone', 'Banglalink', 'Robi', 'Airtel', 'Teletalk', 'Skitto', 'Ryze', 'Cirkle', 'Brilliant'];
const OFFER_TYPES = ['recharge', 'internet', 'sms', 'minute', 'drive', 'combo'];

// ---------------- Pure money helpers (exported for tests) ----------------
function calcCommission(balance) {
  if (!balance || balance <= 0) return 0;
  return Math.round(balance * DAILY_COMMISSION_RATE * 100) / 100;
}
function calcWithdraw(amount) {
  const charge = Math.round(amount * WITHDRAW_CHARGE_RATE * 100) / 100;
  return { charge, net: Math.round((amount - charge) * 100) / 100 };
}
function calcDepositBonus(amount) {
  return amount >= DEPOSIT_BONUS_THRESHOLD ? DEPOSIT_BONUS : 0;
}
function makeReferralCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[crypto.randomInt(chars.length)];
  return code;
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
CREATE INDEX IF NOT EXISTS transactions_user_idx ON transactions (user_id, created_at);
CREATE INDEX IF NOT EXISTS orders_user_idx ON orders (user_id, created_at);
`);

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

// Daily 1% commission: credits once per user per Dhaka day, only on a
// positive balance. Called on login/me and by the admin run-all endpoint.
async function accrueCommission(client, userId) {
  const today = dhakaDate();
  const done = await client.query(
    'SELECT id FROM commission_log WHERE user_id = $1 AND commission_date = $2', [userId, today]
  );
  if (done.rows.length) return 0;
  const u = await client.query('SELECT balance FROM users WHERE id = $1 FOR UPDATE', [userId]);
  if (!u.rows.length) return 0;
  const balance = Number(u.rows[0].balance);
  const amount = calcCommission(balance);
  if (amount <= 0) return 0;
  await client.query('UPDATE users SET balance = balance + $1 WHERE id = $2', [amount, userId]);
  await client.query(
    'INSERT INTO commission_log (user_id, amount, balance_before, commission_date) VALUES ($1,$2,$3,$4)',
    [userId, amount, balance, today]
  );
  await client.query(
    "INSERT INTO transactions (user_id, type, amount, description) VALUES ($1,'commission',$2,$3)",
    [userId, amount, 'Daily commission 1% — ' + today]
  );
  return amount;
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
function publicUser(u) {
  return { id: u.id, name: u.name, phone: u.phone || null, email: u.email || null, role: u.role, balance: Number(u.balance), referral_code: u.referral_code || null };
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
app.use(express.json({ limit: '100kb' }));
app.use(express.static(path.join(__dirname, 'public')));

async function createSession(res, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const exp = new Date(Date.now() + SESSION_DAYS * 24 * 3600 * 1000);
  await pool.query('INSERT INTO sessions (token, user_id, expires_at) VALUES ($1, $2, $3)', [token, userId, exp]);
  res.cookie('session', token, {
    httpOnly: true, sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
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

// ---------------- Public API ----------------
app.get('/api/health', (req, res) => res.json({ ok: true }));
app.get('/api/public', ah(async (req, res) => {
  const offers = await pool.query('SELECT * FROM offers WHERE active = TRUE ORDER BY type, price');
  res.json({
    contact_phone: CONTACT_PHONE, contact_email: ADMIN_EMAIL,
    operators: OPERATORS, offer_types: OFFER_TYPES,
    offers: offers.rows,
    rules: {
      daily_commission: '1%', referral_bonus: REFERRAL_BONUS,
      deposit_bonus_threshold: DEPOSIT_BONUS_THRESHOLD, deposit_bonus: DEPOSIT_BONUS,
      min_withdraw: MIN_WITHDRAW, withdraw_charge: '5%',
    },
  });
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
  if (!name || name.length > 60) return res.status(400).json({ error: 'Enter a valid name' });
  if (!phone && !email) return res.status(400).json({ error: 'Give a mobile number or an email' });
  if (phone && !validPhone(phone)) return res.status(400).json({ error: 'Enter a valid mobile number (01XXXXXXXXX)' });
  if (email && !validEmail(email)) return res.status(400).json({ error: 'Enter a valid email address' });
  if (!validPin(pin)) return res.status(400).json({ error: 'Enter a 4-digit PIN' });
  if (phone) {
    const e = await pool.query('SELECT id FROM users WHERE phone = $1', [phone]);
    if (e.rows.length) return res.status(409).json({ error: 'An account already exists with this number, please log in' });
  }
  if (email) {
    const e = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (e.rows.length) return res.status(409).json({ error: 'An account already exists with this email, please log in' });
  }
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
      'INSERT INTO users (name, phone, email, pin_hash, referral_code, referred_by) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id',
      [name, phone || null, email || null, hashPin(pin), code, referrerId]
    );
    const newId = r.rows[0].id;
    // Referral bonus: the NEW user who registered via a referral link gets Tk20.
    if (referrerId) {
      await client.query('UPDATE users SET balance = balance + $1 WHERE id = $2', [REFERRAL_BONUS, newId]);
      await client.query(
        "INSERT INTO transactions (user_id, type, amount, description, ref_type, ref_id) VALUES ($1,'referral_bonus',$2,$3,'user',$4)",
        [newId, REFERRAL_BONUS, 'Referral bonus — registered via a referral link', referrerId]
      );
    }
    return newId;
  });
  await createSession(res, id);
  const user = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
  res.json({ ok: true, user: publicUser(user.rows[0]) });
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
  loginLocks.delete(idKey);
  // Daily commission accrues on login (once per Dhaka day).
  await withTx(async (client) => { await accrueCommission(client, user.id); });
  await createSession(res, user.id);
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
  const r = await pool.query('SELECT * FROM orders WHERE user_id = $1 ORDER BY id DESC', [req.user.id]);
  res.json(r.rows);
}));

app.post('/api/orders', auth, ah(async (req, res) => {
  const offerId = Number(req.body.offer_id);
  const operator = typeof req.body.operator === 'string' ? req.body.operator.trim() : '';
  const target = typeof req.body.target_number === 'string' ? req.body.target_number.trim() : '';
  if (!Number.isInteger(offerId)) return res.status(400).json({ error: 'Choose an offer' });
  if (!OPERATORS.includes(operator) && operator !== 'All') return res.status(400).json({ error: 'Choose an operator' });
  if (!validPhone(target)) return res.status(400).json({ error: 'Enter a valid mobile number to recharge (01XXXXXXXXX)' });
  const offer = await pool.query('SELECT * FROM offers WHERE id = $1 AND active = TRUE', [offerId]);
  if (!offer.rows.length) return res.status(400).json({ error: 'Offer not found or inactive' });
  const o = offer.rows[0];
  const price = Number(o.price);
  const result = await withTx(async (client) => {
    const u = await client.query('SELECT balance FROM users WHERE id = $1 FOR UPDATE', [req.user.id]);
    const balance = Number(u.rows[0].balance);
    if (balance < price) return { status: 402, body: { error: 'Not enough balance — add money first', need: price - balance } };
    await client.query('UPDATE users SET balance = balance - $1 WHERE id = $2', [price, req.user.id]);
    const ins = await client.query(
      'INSERT INTO orders (user_id, offer_id, offer_title, operator, target_number, price) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id',
      [req.user.id, o.id, o.title, operator, target, price]
    );
    await client.query(
      "INSERT INTO transactions (user_id, type, amount, description, ref_type, ref_id) VALUES ($1,'order_payment',$2,$3,'order',$4)",
      [req.user.id, -price, 'Order #' + ins.rows[0].id + ' — ' + o.title + ' (' + operator + ') to ' + target, ins.rows[0].id]
    );
    return { status: 200, body: { ok: true, id: ins.rows[0].id } };
  });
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
    await client.query('UPDATE users SET balance = balance - $1 WHERE id = $2', [amount, req.user.id]);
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
  res.json({
    users: Number(users.rows[0].c), total_balance: Number(users.rows[0].total),
    pending_deposits: Number(dep.rows[0].c), pending_orders: Number(ord.rows[0].c),
    pending_withdrawals: Number(wd.rows[0].c), approved_deposits_total: Number(depSum.rows[0].s),
    payment_number: await getSetting('payment_number'),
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
    const bonus = calcDepositBonus(amount);
    await client.query('UPDATE users SET balance = balance + $1 WHERE id = $2', [amount, dep.user_id]);
    await client.query(
      "INSERT INTO transactions (user_id, type, amount, description, ref_type, ref_id) VALUES ($1,'deposit',$2,$3,'deposit',$4)",
      [dep.user_id, amount, 'Deposit approved — ' + dep.method + ' TrxID ' + dep.trxid, id]
    );
    if (bonus > 0) {
      await client.query('UPDATE users SET balance = balance + $1 WHERE id = $2', [bonus, dep.user_id]);
      await client.query(
        "INSERT INTO transactions (user_id, type, amount, description, ref_type, ref_id) VALUES ($1,'deposit_bonus',$2,$3,'deposit',$4)",
        [dep.user_id, bonus, 'Deposit bonus — Tk' + bonus + ' on deposit of Tk' + amount, id]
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
    ? 'SELECT o.*, u.name, u.phone FROM orders o JOIN users u ON u.id=o.user_id WHERE o.status=$1 ORDER BY o.id DESC LIMIT 200'
    : 'SELECT o.*, u.name, u.phone FROM orders o JOIN users u ON u.id=o.user_id ORDER BY o.id DESC LIMIT 200';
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
      return { status: 200, body: { ok: true } };
    }
    await client.query('UPDATE users SET balance = balance + $1 WHERE id = $2', [Number(order.price), order.user_id]);
    await client.query("UPDATE orders SET status='rejected', updated_at=NOW() WHERE id=$1", [id]);
    await client.query(
      "INSERT INTO transactions (user_id, type, amount, description, ref_type, ref_id) VALUES ($1,'order_refund',$2,$3,'order',$4)",
      [order.user_id, Number(order.price), 'Refund — rejected order #' + id, id]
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

// Offers management — admin AND moderator can add/edit/remove.
app.get('/api/admin/offers', auth, staffOnly, ah(async (req, res) => {
  const r = await pool.query('SELECT * FROM offers ORDER BY type, price');
  res.json(r.rows);
}));
app.post('/api/admin/offers', auth, staffOnly, ah(async (req, res) => {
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
app.put('/api/admin/offers/:id', auth, staffOnly, ah(async (req, res) => {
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
app.delete('/api/admin/offers/:id', auth, staffOnly, ah(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid offer' });
  const r = await pool.query('DELETE FROM offers WHERE id = $1', [id]);
  if (!r.rowCount) return res.status(404).json({ error: 'Offer not found' });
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

// ---------------- Admin-only API ----------------
app.get('/api/admin/users', auth, adminOnly, ah(async (req, res) => {
  const r = await pool.query('SELECT id, name, phone, email, role, balance, referral_code, created_at FROM users ORDER BY id ASC');
  res.json(r.rows);
}));
app.post('/api/admin/users/:id/role', auth, adminOnly, ah(async (req, res) => {
  const id = Number(req.params.id);
  const role = req.body.role;
  if (!Number.isInteger(id) || !['customer', 'moderator'].includes(role)) return res.status(400).json({ error: 'Invalid role' });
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
    await client.query('UPDATE users SET balance = balance + $1 WHERE id = $2', [amount, id]);
    await client.query(
      "INSERT INTO transactions (user_id, type, amount, description) VALUES ($1,'admin_adjust',$2,$3)",
      [id, amount, 'Admin balance adjust' + (note ? ' — ' + note : '')]
    );
    return { status: 200, body: { ok: true } };
  });
  res.status(result.status).json(result.body);
}));
app.get('/api/admin/settings', auth, adminOnly, ah(async (req, res) => {
  res.json({ payment_number: await getSetting('payment_number'), payment_methods: await getSetting('payment_methods') });
}));
app.put('/api/admin/settings', auth, adminOnly, ah(async (req, res) => {
  const { payment_number, payment_methods } = req.body;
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
    app.listen(PORT, () => console.log('DK Top Service running on port ' + PORT));
  }).catch((e) => {
    console.error('Failed to start:', e);
    process.exit(1);
  });
}

module.exports = { app, pool, initDb, calcCommission, calcWithdraw, calcDepositBonus, makeReferralCode, dhakaDate, OPERATORS, OFFER_TYPES, ADMIN_EMAIL, CONTACT_PHONE, DEFAULT_PAYMENT_NUMBER, MIN_WITHDRAW };
