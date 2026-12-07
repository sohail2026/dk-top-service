# Digital Recharge — telecom recharge & offers web app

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
- **Separate funds (v1.2):** Fund IN — offer-sale amounts are added when a
  customer buys an offer. Fund OUT — amounts the admin pays out when
  fulfilling/completing an order or approving a withdrawal. Both totals
  and their entry lists are visible in Admin → Fund, and the admin
  panel shows the SINGLE admin wallet. Staff (admin/moderator)
  accounts **cannot buy offers**.
- **Service detail views (v1.2):** clicking an "Our Services" card
  opens its detail view — Mobile Recharge has a custom-recharge form
  (any number + any amount), Internet/Drive show their offers, Bill
  Payment has a form (Palli Bidyut Prepaid/Postpaid, month, account
  number, amount, bill-paper photo up to 600 KB — the admin sees the
  photo in the order detail), Mobile Banking / Add Money open the
  deposit/withdraw forms.
- **PDF reports:** Admin → Reports — sales and deposits reports for
  any day or month (12 months) as PDF, picked from a calendar date /
  month picker (no manual typing).
- **Editable front notice (v1.2):** the "How it works" notice on the
  home page is editable by the admin (EN + BN) in Admin → Settings.
  The old top hero line about no auto-recharge API was removed.
- **A-to-Z admin control (v1.2):** only the admin can add a new
  service, edit any service, add offers inside a service, or delete
  any service or offer. Moderators cannot manage services or offers.
- **v1.2.1 bug fixes (2026-12-07):** orders to your own number work
  (the number field is pre-filled with your account phone; order errors
  are always shown in the dialog and the submit button shows progress
  while a slow request runs, so a dialog never looks frozen); the session
  survives a page reload (the boot no longer aborts when the public
  data load is slow, every API call sends the session cookie explicitly,
  and the cookie's `secure` flag follows the actual request protocol);
  the My Orders table scrolls inside its card instead of overflowing
  and clipping the Cancel button at wide screens; Delete (user / service
  / offer) and order Cancel use an in-page confirm dialog instead of the
  native `confirm()` so they work in every browser; 3 drive/combo offers
  are seeded so the Drive view is not empty; the footer's "no automatic
  telecom API" sentence was removed too.
  order → admin marks **Complete** or **Reject** (rejected = full refund).
  You can order to your own number — the number field is pre-filled with
  your account phone. **There is no real telecom recharge API — the admin
  fulfils every order manually.** This is stated in the app's help text,
  but the home page (top line and footer) no longer says so, per the
  owner's request.
- **Install from Chrome (v1.3 PWA):** no Play Store needed — in Chrome,
  tap the **Install App** button in the header (or Chrome menu →
  "Install app" / "Add to Home Screen") and the app icon appears on
  the home screen and opens full-screen, like a Play Store app. iPhone:
  Safari → Share → "Add to Home Screen". The app ships a web manifest
  (`/manifest.webmanifest`, icons 192/512 + maskable, theme `#d81e6e`)
  and a service worker (`/sw.js`) that caches only the app shell
  (HTML/CSS/JS/logo/icons) so the app opens offline — API calls are
  never cached, so balances, orders and logins always hit the network.
  The drive-offer seed migration now inserts by title, so a database
  that already has one drive offer still gets the other two (the old
  count==0 check skipped them).
- **v1.4 — Digital Recharge (Top Service design):** renamed from
  DK Top Service to **Digital Recharge** (repo/URL unchanged) and
  redesigned the customer home to match the Top Service app: pink
  header with balance pill, scrolling ticker with **our** rules
  (daily 1% commission, instant 1% on deposits, ৳20 referral bonus
  to the referrer), 7 menu tiles (Add Money, Special offer, Drive
  Package, Mobile Recharge, Cash Out, Campaign, App About), two promo
  banners with our offers, and a bottom nav (Home / History /
  Helpline / Profile). Campaign lists current offers + campaigns;
  App About shows name, version, contact 01833990407 and payment
  info; Helpline opens call/WhatsApp/email; login has Forgot PIN
  (contact admin on 01833990407 — no OTP reset). Recharge and
  drive/internet offer cards show the SIM operator's logo next to
  the name: real logo images bundled in `public/operators/` for
  Grameenphone, Banglalink, Robi, Airtel, Teletalk; Skitto, Ryze,
  Brilliant and Cirkle use brand-colour badges (no clean official
  logo file was available).
- **v1.4.1 — clean home (everything inside the 7 tiles):** removed the
  four sections that used to sit below the tiles on the home page
  (Telecom Operators, Our Services, Internet/SMS/Minute Offers, How
  it works) plus the Contact card — the home is now exactly the pink
  header, ticker, 7 menu tiles, 2 banners and bottom nav, like the
  Top Service app. Offers moved inside the "Special offer" tile (same
  type tabs + cards, with operator logos); the admin-editable "How it
  works" notice moved to the App About page; contact info lives in
  Helpline; Bill Payment is reached from inside the Mobile Recharge
  view. Operator logos still show in the recharge form and on
  drive/internet offer cards.
- **v1.4.2 — green 3D colour theme (user-approved design preview):**
  replaced the flat pink theme (#d81e6e) with the approved glossy
  green 3D theme — header gradient deep emerald → bright green →
  teal with a glossy shine, gold ticker strip, glossy 3D menu tiles
  (each tile its own gradient: gold, teal, lime, emerald, orange,
  deep green, turquoise), glossy green + gold promo banners, dark
  green bottom nav. Manifest theme colour is now emerald #047857.
  The DR logo and all 4 icons were regenerated in the same green 3D
  style (white 3D "DR" + yellow lightning bolt). No layout, text,
  rule or feature changed — clean home, tiles, rules (daily 1%,
  instant 1%, referral ৳20) and all v1.4.1 features are exactly as
  before.
- **v1.5 — reseller levels (2026-12-07):** everyone still registers the
  same way (Tk299 fee, admin approves → Customer; no separate reseller
  registration). The admin changes any user **immediately** to
  Retailer / Dealer / DGM / House from Admin → Users (level dropdown +
  "Set level"). Hierarchy: Admin > House > DGM > Dealer > Retailer >
  Customer. A reseller's downline is the users who joined via their
  referral link, plus accounts they created (Profile → Downline):
  House can create DGM/Dealer/Retailer, DGM can create Dealer/Retailer,
  Dealer can create Retailer, Retailer creates none. A created downline
  account skips the Tk299 fee and admin approval (the creating reseller
  vouches for it). An upper level can **give balance** to a lower level
  (Downline → "Give balance"). On every downline sale, each reseller up
  the chain earns commission at their own level rate per Tk1000 —
  defaults Retailer 28, Dealer 30, DGM 33, House 36, **admin-editable**
  in Admin → Settings; the earnings show in Admin → Commissions
  ("Reseller commission") and in each reseller's wallet transactions.
  Resellers keep all customer rules (daily 1%, instant 1%, referral
  Tk20) and **can buy offers** — only admin/moderator staff cannot.
  Drive offer cards now show the operator logo: the three seeded drive
  offers carry real operators (Drive Pack 5GB — Grameenphone, Drive
  Combo 10GB + 200 Min — Robi, Drive Special 20GB — Banglalink); the
  admin sets the operator when adding/editing any offer, and offers
  with no specific operator keep the "All" badge.
- **Withdraw:** minimum **Tk500**, **5% charge** (withdraw Tk1000,
  receive Tk950). Admin approves (money sent manually) or rejects
  (full refund).
- **Admin panel:** approve accounts (Tk299 fee) / deposits / orders /
  withdrawals, manage services (add/edit/remove — admin only) and
  offers (add/edit/remove — admin only), view balances, the two funds
  and the single admin wallet, download PDF reports, update the
  payment number and the front-page notice, manage users (incl.
  delete), manual balance adjust, commission history, change admin
  PIN.
- **Moderator:** admin promotes a registered user to moderator.
  Moderators can approve accounts? No — accounts are admin-only.
  Moderators can approve deposits/orders/withdrawals, view balances,
  fund and reports, but **cannot** change the payment number, change
  settings, manage users, adjust balances, manage services/offers,
  buy offers, or run the commission for all users.

## Money rules (owner-confirmed, v1.2, 2026-12-07)

| Rule | Value |
|---|---|
| Account-opening fee | Tk299 (admin approval required) |
| Daily commission | 1% of commissionable wallet balance |
| Instant bonus on deposit | 1% of approved deposit |
| Referral commission (to referrer, on approval) | Tk20 (no daily commission on it) |
| Minimum withdrawal | Tk500 |
| Withdrawal charge | 5% |
| Fund IN (offer sales) | added on every order; removed on refund |
| Fund OUT (admin payouts) | added when an order is completed or a withdrawal approved |
| Reseller commission per Tk1000 (v1.5, admin-editable) | Retailer 28, Dealer 30, DGM 33, House 36 — each upline earns their own rate on a downline sale |
| Bill-paper photo | JPG/PNG/WebP, max 600 KB |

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
                    # moderator allowed/forbidden actions, v1.2: custom
                    # recharge, bill payment + photo, Fund IN/OUT,
                    # services CRUD (admin-only), editable notice,
                    # staff cannot buy offers, v1.2.1: own-number orders,
                    # session-after-reload, drive offers seeded, footer
                    # line removed)
```

## Limits (stated plainly)

- No OTP/SMS verification — anyone can register with someone else's
  phone/email, as in DK Digital Agency. Admin should check new users.
- No real auto-recharge API — admin fulfils orders manually.
  (The home page no longer says this — top line removed in v1.2,
  footer sentence removed in v1.2.1 — per the owner's request; it is
  still true.)
- Bill photos are stored as base64 in the database (max 600 KB each);
  very many bill photos will grow the database.
- No Play Store listing — this is a web app, but it installs from
  Chrome as a PWA (v1.3: Install App button, no fee). Publishing on
  Play Store needs a $25 Google Play Developer account + APK/AAB +
  Google review.
- Daily 1% commission is user-chosen; see the sustainability warning
  above.
