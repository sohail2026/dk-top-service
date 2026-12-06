# DK Top Service — telecom recharge & offers web app

Modelled on topservicebd.com (same sections: hero, operators, services,
recharge packs, internet/SMS/minute offers, solutions, contact) with a
**blue** theme instead of their pink, and as a **working web app** — the
original site is only a landing page with no user login and no working
recharge. Language: English + Bangla (EN/BN toggle).

Owner: Tahsan Ahmad Sohel · Contact: 01833990407 · Dhaka, Bangladesh

## What it does

- **Customers** register by phone + 4-digit PIN (phone or email), get a
  referral code/link (`/?ref=CODE`). **Opening an account costs Tk299**
  (bKash/Nagad + TrxID at registration); the admin approves the account
  after verifying the fee — only then can the user log in. The fee is
  NOT wallet credit.
- **Wallet:** add money via bKash/Nagad to the payment number
  (default 01833990497) + TrxID → admin approves → balance credited,
  plus an **instant 1% bonus** on every approved deposit.
- **Daily commission 1%** of commissionable wallet balance (referral
  bonus money earns no daily commission), credited once per Dhaka day
  (on login / wallet load, or via Admin → Commissions → "Run daily
  commission"). Tk1000 balance = Tk10/day = Tk300/month.
- **Referral:** when a new account registered via your link is approved,
  **you (the referrer) get a Tk20 commission**. The new user gets
  nothing. The Tk20 earns no daily commission.
- **Separate fund:** money deducted for offer orders goes into a
  separate fund (Admin → Fund), removed again if the order is
  rejected/cancelled and refunded.
- **PDF reports:** Admin → Reports — sales and deposits reports for
  any day or month (12 months) as PDF.
- **Orders:** pick operator + offer + mobile number → wallet deducted at
  order → admin marks **Complete** or **Reject** (rejected = full refund).
  **There is no real telecom recharge API — the admin fulfils every
  order manually.** This is stated in the app.
- **Withdraw:** minimum **Tk500**, **5% charge** (withdraw Tk1000,
  receive Tk950). Admin approves (money sent manually) or rejects
  (full refund).
- **Admin panel:** approve accounts (Tk299 fee) / deposits / orders /
  withdrawals, manage offers (add/edit/remove — per operator, type
  internet/minute/SMS/combo/drive, price, validity, active/inactive),
  view balances and the separate fund, download PDF reports, update the
  payment number, manage users (incl. delete), manual balance adjust,
  commission history, change admin PIN.
- **Moderator:** admin promotes a registered user to moderator.
  Moderators can approve accounts? No — accounts are admin-only.
  Moderators can approve deposits/orders/withdrawals, view balances,
  fund and reports, and manage offers, but **cannot** change the payment
  number, change settings, manage users, adjust balances, or run the
  commission for all users.

## Money rules (owner-confirmed, v1.1, 2026-12-07)

| Rule | Value |
|---|---|
| Account-opening fee | Tk299 (admin approval required) |
| Daily commission | 1% of commissionable wallet balance |
| Instant bonus on deposit | 1% of approved deposit |
| Referral commission (to referrer, on approval) | Tk20 (no daily commission on it) |
| Minimum withdrawal | Tk500 |
| Withdrawal charge | 5% |

⚠️ **The 1% daily commission is the owner's choice and is not
sustainable long-term:** it pays 30% a month on balances, so the
money paid out must come from new deposits or the owner's pocket.
If payouts ever exceed income, the app will owe more than it holds.

## Stack

Node.js + Express + PostgreSQL (Neon free tier). Data is **never**
stored in a local file — a Render restart cannot wipe it (that is what
happened to DK Digital Agency v1's SQLite data).

## Run locally

```bash
npm install
```

Set the environment variables (never commit them):

- `DATABASE_URL` — Neon Postgres connection string
  (`postgresql://<user>:<password>@<host>/neondb?sslmode=require`)
- `ADMIN_PIN` — the admin's 4-digit PIN. The admin account
  (`amilih933@gmail.com`) is seeded at startup and the PIN is
  bcrypt-hashed from this variable only. **The PIN value is not in
  this repo anywhere.** If `ADMIN_PIN` is not set, the admin account
  is seeded with a random unusable PIN — set the variable and restart.

```bash
DATABASE_URL='postgresql://...' ADMIN_PIN='0000' npm start
# then open http://localhost:3000
```

## Neon free database setup

1. [neon.tech](https://neon.tech) → Sign up (Google/GitHub, no card).
2. Create Project — name `dk-top-service`, region **Singapore**.
3. Copy the connection string.
4. On Render: service → Environment → add `DATABASE_URL` (the string)
   and `ADMIN_PIN` (the admin's 4-digit PIN) → Save Changes (redeploys).

## Deploy on Render (manual redeploy)

1. Push this repo to GitHub: **sohail2026/dk-top-service**.
2. Render → New → Web Service → connect the repo → Build command
   `npm install`, Start command `npm start`, plan **Free**.
3. Add env vars `DATABASE_URL` and `ADMIN_PIN` (see above).
4. Deploy. Live URL: https://dk-top-service.onrender.com
5. Render does **not** auto-deploy this public repo — after each push,
   open the Render service and press **Manual Deploy → Deploy latest
   commit**.

## Tests

```bash
npm test            # pure-logic tests only (no DB needed)
DATABASE_URL='postgresql://.../dk_top_service_test' ADMIN_PIN='1234' npm test
                    # + full integration tests (admin login, register with
                    # Tk299 fee + approval, referral to referrer, instant
                    # 1% deposit bonus, order + separate fund, withdraw +
                    # 5% charge, commission once-a-day, PDF reports,
                    # moderator allowed/forbidden actions)
```

## Limits (stated plainly)

- No OTP/SMS verification — anyone can register with someone else's
  phone/email, as in DK Digital Agency. Admin should check new users.
- No real auto-recharge API — admin fulfils orders manually.
- No Play Store listing — this is a web app. Publishing on Play Store
  needs a $25 Google Play Developer account + APK/AAB + Google review.
- Daily 1% commission is user-chosen; see the sustainability warning
  above.
