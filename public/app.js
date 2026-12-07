// Digital Recharge — frontend (EN/BN toggle, wallet, orders, admin panel)
const I18N = {
  en: {
    tagline: 'Telecom Recharge & Offers', login: 'Log in', register: 'Register', logout: 'Log out',
    rulesTitle: 'How it works',
    walletTitle: 'My Wallet', balance: 'Balance', addMoney: 'Add Money', withdraw: 'Withdraw',
    referral: 'Referral', myOrders: 'My Orders', myDeposits: 'My Deposits', myWithdrawals: 'My Withdrawals',
    transactions: 'Transactions', adminTitle: 'Admin Panel', refresh: 'Refresh',
    tabPending: 'Pending', tabOffers: 'Offers', tabCommissions: 'Commissions', tabUsers: 'Users', tabSettings: 'Settings',
    footerNote: 'Web app only — not on the Play Store. Recharge, internet and bill payment in one place.',
    installApp: 'Install App',
    installTitle: 'Install Digital Recharge on your phone',
    installHow: 'Chrome menu (⋮) → "Install app" or "Add to Home Screen". The app icon will appear on your home screen and open full-screen, like a Play Store app — no Play Store needed.',
    installHowIos: 'On iPhone: tap Share (↑) in Safari → "Add to Home Screen". The app icon will appear on your home screen.',
    installDone: 'App installed!',
    ticker: 'Daily 1% commission on your balance • Instant 1% bonus on every approved deposit • Refer a friend — you get ৳20 when they are approved • Minimum withdrawal ৳500 (5% charge) • ',
    tileAddMoney: 'Add Money', tileSpecial: 'Special offer', tileDrive: 'Drive Package',
    tileRecharge: 'Mobile Recharge', tileCashout: 'Cash Out', tileCampaign: 'Campaign', tileAbout: 'App About',
    banner1Title: 'Daily 1% commission',
    banner1Sub: 'Earn 1% every day on your wallet balance — plus an instant 1% bonus on every approved deposit.',
    banner2Title: 'Refer & earn ৳20',
    banner2Sub: 'Share your referral link — when your friend registers and is approved, you get ৳20.',
    navHome: 'Home', navHistory: 'History', navHelpline: 'Helpline', navProfile: 'Profile',
    viewBalance: 'View Balance', forgotPin: 'Forgot PIN?', helpline: 'Helpline',
  },
  bn: {
    tagline: 'টেলিকম রিচার্জ ও অফার', login: 'লগইন', register: 'রেজিস্টার', logout: 'লগ আউট',
    rulesTitle: 'কীভাবে কাজ করে',
    walletTitle: 'আমার ওয়ালেট', balance: 'ব্যালেন্স', addMoney: 'টাকা যোগ করুন', withdraw: 'টাকা তুলুন',
    referral: 'রেফারেল', myOrders: 'আমার অর্ডার', myDeposits: 'আমার জমা', myWithdrawals: 'আমার তোলা',
    transactions: 'লেনদেন', adminTitle: 'অ্যাডমিন প্যানেল', refresh: 'রিফ্রেশ',
    tabPending: 'যাচাই বাকি', tabOffers: 'অফার', tabCommissions: 'কমিশন', tabUsers: 'ইউজার', tabSettings: 'সেটিংস',
    footerNote: 'শুধু ওয়েব অ্যাপ — Play Store-এ নেই। রিচার্জ, ইন্টারনেট ও বিল পেমেন্ট এক জায়গায়।',
    installApp: 'অ্যাপ ইনস্টল করুন',
    installTitle: 'ফোনে Digital Recharge অ্যাপ ইনস্টল করুন',
    installHow: 'Chrome মেনু (⋮) → "Install app" বা "Add to Home Screen" চাপুন। অ্যাপের আইকন হোম স্ক্রিনে বসে যাবে, Play Store-এর অ্যাপের মতো ফুল-স্ক্রিনে খুলবে — Play Store লাগবে না।',
    installHowIos: 'iPhone-এ: Safari-তে Share (↑) চাপুন → "Add to Home Screen"। অ্যাপের আইকন হোম স্ক্রিনে বসে যাবে।',
    installDone: 'অ্যাপ ইনস্টল হয়েছে!',
    ticker: 'ব্যালেন্সে প্রতিদিন ১% কমিশন • প্রতিটি জমায় সাথে সাথে ১% বোনাস • বন্ধুকে রেফার করলে আপনিই পাবেন ৳২০ • সর্বনিম্ন তোলা ৳৫০০ (৫% চার্জ) • ',
    tileAddMoney: 'টাকা যোগ করুন', tileSpecial: 'Special offer', tileDrive: 'ড্রাইভ প্যাকেজ',
    tileRecharge: 'মোবাইল রিচার্জ', tileCashout: 'ক্যাশ আউট', tileCampaign: 'Campaign', tileAbout: 'App About',
    banner1Title: 'দৈনিক ১% কমিশন',
    banner1Sub: 'ব্যালেন্সে প্রতিদিন ১% কমিশন পান — সাথে প্রতিটি জমায় সাথে সাথে ১% বোনাস।',
    banner2Title: 'রেফার করুন, ৳২০ পান',
    banner2Sub: 'রেফারেল লিংক শেয়ার করুন — বন্ধু একাউন্ট খুলে approve হলে আপনিই পাবেন ৳২০।',
    navHome: 'হোম', navHistory: 'হিস্টোরি', navHelpline: 'হেল্পলাইন', navProfile: 'প্রোফাইল',
    viewBalance: 'ব্যালেন্স দেখুন', forgotPin: 'PIN ভুলে গেছেন?', helpline: 'হেল্পলাইন',
  },
};
let LANG = localStorage.getItem('dkt_lang') || 'en';
let ME = null, OFFERS = [], PUB = null, OFFER_FILTER = 'all', OV = null;
const SERVICE_TYPES = { recharge: ['recharge'], internet: ['internet'], drive: ['drive', 'combo'], bill: [], banking: [], addmoney: [] };
// Fallback if the server has no services yet (v1.2 seeds them in the DB).
const SERVICES_FALLBACK = [
  { key: 'recharge', title: 'Mobile Recharge', title_bn: 'মোবাইল রিচার্জ', description: 'Instant FlexiLoad recharge for all operators with a secure wallet.', details: 'GP, Robi, Airtel, Banglalink, Teletalk, Skitto, Brilliant, Ryze' },
  { key: 'internet', title: 'Internet Packages', title_bn: 'ইন্টারনেট প্যাকেজ', description: 'Data packs for every need, from daily to monthly validity.', details: 'Daily, weekly and monthly packs — all operators' },
  { key: 'drive', title: 'Drive & Special Offers', title_bn: 'ড্রাইভ ও স্পেশাল অফার', description: 'Drive packs, minute offers and combo deals at the lowest prices.', details: 'Promotional drive packs, minute & combo offers' },
  { key: 'bill', title: 'Bill Payment', title_bn: 'বিল পেমেন্ট', description: 'Pay electricity bills online without visiting the office.', details: 'Palli Bidyut, DPDC & DESCO postpaid bills' },
  { key: 'banking', title: 'Mobile Banking', title_bn: 'মোবাইল ব্যাংকিং', description: 'Send money to any mobile banking account in seconds.', details: 'bKash, Nagad, Rocket, Upay, Sure Cash' },
  { key: 'addmoney', title: 'Add Money & Cash Out', title_bn: 'টাকা যোগ ও ক্যাশ আউট', description: 'Top up your wallet and withdraw anytime.', details: 'Add money via mobile banking, 24/7 withdrawal request' },
];
const SERVICES = () => (PUB && PUB.services && PUB.services.length ? PUB.services : SERVICES_FALLBACK);
const t = (k) => (I18N[LANG] && I18N[LANG][k]) || I18N.en[k] || k;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// v1.4: operator logos bundled locally (public/operators/). Real logo
// images for Grameenphone, Banglalink, Robi, Airtel, Teletalk (Wikimedia
// Commons files, downloaded once); the rest get a brand-colour badge.
const OP_LOGOS = { Grameenphone: 'grameenphone.png', Banglalink: 'banglalink.png', Robi: 'robi.png', Airtel: 'airtel.png', Teletalk: 'teletalk.png' };
const OP_BADGES = { Skitto: ['#6a1b9a', 'Sk'], Ryze: ['#e65100', 'Ry'], Brilliant: ['#1565c0', 'Br'], Cirkle: ['#00897b', 'Ci'], All: ['#5b6b82', 'All'] };
function opLogo(op) {
  if (OP_LOGOS[op]) return `<img class="oplogo" src="/operators/${OP_LOGOS[op]}" alt="${esc(op)} logo" loading="lazy">`;
  const b = OP_BADGES[op] || ['#5b6b82', String(op || '?').slice(0, 2)];
  return `<span class="opbadge" style="background:${b[0]}">${esc(b[1])}</span>`;
}
// v1.4: operator tile selector (like the Top Service app) — a <select>
// cannot show logos, so recharge/buy forms pick the operator from tiles.
let OP_SEL = {};
function opTilesHTML(key, selected) {
  const ops = PUB?.operators || [];
  return `<div class="optiles" id="optiles-${key}">${ops.map((o) => `<div class="optile ${o === selected ? 'on' : ''}" onclick="selectOp('${key}','${esc(o)}',this)">${opLogo(o)}<span>${esc(o)}</span></div>`).join('')}</div>
  <input type="hidden" name="operator" id="opsel-${key}" value="${esc(selected || ops[0] || '')}">`;
}
function selectOp(key, op, el) {
  OP_SEL[key] = op;
  const hid = document.getElementById('opsel-' + key);
  if (hid) hid.value = op;
  const box = document.getElementById('optiles-' + key);
  if (box) box.querySelectorAll('.optile').forEach((d) => d.classList.toggle('on', d === el));
}
function setTicker() {
  const el = document.getElementById('tickerTrack');
  if (!el) return;
  const txt = t('ticker');
  el.innerHTML = `<span>${esc(txt)}</span><span>${esc(txt)}</span>`;
}
// v1.4: menu-tile guards — wallet actions need a login first.
function tileAddMoney() { if (!ME) { openAuth('register'); return; } openDeposit(); }
function tileWithdraw() { if (!ME) { openAuth('register'); return; } openWithdraw(); }
function tileReferral() { if (!ME) { openAuth('register'); return; } openReferral(); }
// v1.4: bottom navigation — exactly Home / History / Helpline / Profile.
function setBottomNav(active) {
  ['bnHome', 'bnHistory', 'bnHelpline', 'bnProfile'].forEach((id) => document.getElementById(id).classList.toggle('on', id === active));
}
function navHome() { setBottomNav('bnHome'); window.scrollTo({ top: 0, behavior: 'smooth' }); }
function openHistory() {
  setBottomNav('bnHistory');
  if (!ME) { openAuth('register'); return; }
  scrollToId('wallet'); loadWallet();
}
function openHelpline() {
  setBottomNav('bnHelpline');
  showModal(`<div class="authhead"><img src="/logo.png" alt="Digital Recharge logo"><h3>${t('helpline')}</h3></div>
    <p class="muted">${LANG === 'bn' ? 'যেকোনো সমস্যায় সরাসরি যোগাযোগ করুন:' : 'Contact us directly for any help:'}</p>
    <p><b>${LANG === 'bn' ? 'ফোন:' : 'Phone:'}</b> <a href="tel:01833990407">01833990407</a></p>
    <p><b>WhatsApp:</b> <a href="https://wa.me/8801833990407" target="_blank" rel="noopener">01833990407</a></p>
    <p><b>Email:</b> <a href="mailto:amilih933@gmail.com">amilih933@gmail.com</a></p>
    <p class="muted">${LANG === 'bn' ? 'কাজের সময়: শনি–বৃহ: সকাল ৯টা–সন্ধ্যা ৬টা' : 'Working hours: Sat–Thu: 9AM–6PM'}</p>
    <div class="row"><a class="btn" href="tel:01833990407">${LANG === 'bn' ? 'কল করুন' : 'Call now'}</a><button class="ghost" onclick="closeModal()">Close</button></div>`);
}
function openProfile() {
  setBottomNav('bnProfile');
  if (!ME) { openAuth('login'); return; }
  showModal(`<div class="authhead"><img src="/logo.png" alt="Digital Recharge logo"><h3>${esc(ME.name)}</h3></div>
    <p><b>${LANG === 'bn' ? 'ফোন/ইমেইল:' : 'Phone/email:'}</b> ${esc(ME.phone || ME.email || '')}</p>
    <p><b>${LANG === 'bn' ? 'ভূমিকা:' : 'Role:'}</b> ${esc(ME.role)}</p>
    <p><b>${LANG === 'bn' ? 'ব্যালেন্স:' : 'Balance:'}</b> ${tk(ME.balance || 0)}</p>
    <p><b>${LANG === 'bn' ? 'রেফারেল কোড:' : 'Referral code:'}</b> ${esc(ME.referral_code || '—')}</p>
    <div class="row"><button onclick="closeModal();scrollToId('wallet')">${t('viewBalance')}</button>${ME.role !== 'moderator' ? `<button onclick="closeModal();openDownline()">${LANG === 'bn' ? 'ডাউনলাইন' : 'Downline'}</button>` : ''}<button class="ghost" onclick="closeModal()">Close</button></div>`);
}
// v1.4: Campaign — current offers + our ongoing commission campaigns.
function openCampaign() {
  const list = OFFERS || [];
  showModal(`<div class="authhead"><img src="/logo.png" alt="Digital Recharge logo"><h3>${t('tileCampaign')}</h3></div>
    <p class="muted">${LANG === 'bn' ? 'চলমান ক্যাম্পেইন ও অফার:' : 'Ongoing campaigns and offers:'}</p>
    <div class="card" style="margin-bottom:10px"><h3>${LANG === 'bn' ? 'দৈনিক ১% কমিশন' : 'Daily 1% commission'}</h3><p>${LANG === 'bn' ? 'ব্যালেন্সে প্রতিদিন ১% কমিশন — ৳১০০০ থাকলে দিনে ৳১০, মাসে ৳৩০০। রেফারেল বোনাসের টাকায় দৈনিক কমিশন হয় না।' : 'Earn 1% every day on your wallet balance — Tk1000 earns Tk10/day, Tk300/month. Referral bonus money earns no daily commission.'}</p></div>
    <div class="card" style="margin-bottom:10px"><h3>${LANG === 'bn' ? 'জমায় সাথে সাথে ১% বোনাস' : 'Instant 1% deposit bonus'}</h3><p>${LANG === 'bn' ? 'প্রতিটি জমা approve হলে সাথে সাথে ১% বোনাস পাবেন।' : 'You get an instant 1% bonus on every approved deposit.'}</p></div>
    <div class="card" style="margin-bottom:10px"><h3>${LANG === 'bn' ? 'রেফার করুন, ৳২০ পান' : 'Refer & earn ৳20'}</h3><p>${LANG === 'bn' ? 'আপনার রেফারেল লিংক দিয়ে কেউ একাউন্ট খুলে approve হলে আপনিই পাবেন ৳২০।' : 'If someone registers via your referral link and gets approved, you get ৳20.'}</p></div>
    <h3 style="margin-top:14px">${LANG === 'bn' ? 'চলমান অফার' : 'Current offers'} (${list.length})</h3>
    ${list.length ? list.map((o) => `<div class="oprow" style="margin:6px 0">${opLogo(o.operator)}<span><b>${esc(LANG === 'bn' && o.title_bn ? o.title_bn : o.title)}</b> — ${tk(o.price)}</span></div>`).join('') : `<p class="muted">—</p>`}
    <div class="row" style="margin-top:12px"><button onclick="closeModal();openSpecialOffers()">${LANG === 'bn' ? 'সব অফার দেখুন' : 'See all offers'}</button><button class="ghost" onclick="closeModal()">Close</button></div>`);
}
// v1.4: App About — name, version, contact, payment info.
// v1.4.1: the admin-editable "How it works" notice lives here now
// (it used to be a section on the home page).
function openAbout() {
  const notice = PUB?.notice ? (LANG === 'bn' ? PUB.notice.bn : PUB.notice.en) : '';
  showModal(`<div class="authhead"><img src="/logo.png" alt="Digital Recharge logo"><h3>Digital Recharge</h3></div>
    <p class="muted" style="text-align:center">${LANG === 'bn' ? 'টেলিকম রিচার্জ ও অফার — সংস্করণ ১.৫.০' : 'Telecom Recharge & Offers — version 1.5.0'}</p>
    <p>${LANG === 'bn' ? 'মোবাইল রিচার্জ, ইন্টারনেট প্যাক, ড্রাইভ অফার ও বিল পেমেন্ট — সব এক জায়গায়।' : 'Mobile recharge, internet packs, drive offers and bill payment — all in one place.'}</p>
    <h3 style="margin-top:14px">${t('rulesTitle')}</h3>
    <div class="notice">${notice ? esc(notice).replace(/\n/g, '<br>') : (LANG === 'bn' ? 'নোটিশ এখনো দেওয়া হয়নি।' : 'No notice yet.')}</div>
    <p><b>${LANG === 'bn' ? 'যোগাযোগ:' : 'Contact:'}</b> <a href="tel:01833990407">01833990407</a> · <a href="mailto:amilih933@gmail.com">amilih933@gmail.com</a></p>
    <p><b>${LANG === 'bn' ? 'পেমেন্ট (bKash/Nagad):' : 'Payment (bKash/Nagad):'}</b> 01833990497</p>
    <p class="muted">${LANG === 'bn' ? 'ওয়েব অ্যাপ — Play Store-এ নেই। Chrome থেকে Install App চাপলে ফোনে অ্যাপের মতো বসে যাবে।' : 'Web app only — not on the Play Store. Tap Install App in Chrome to add it to your phone like an app.'}</p>
    <div class="row"><button class="ghost" onclick="closeModal()">Close</button></div>`);
}
// v1.4: Forgot PIN — no OTP reset flow; the admin resets it.
function showForgotPin() {
  showModal(`<h3>${t('forgotPin')}</h3>
    <p>${LANG === 'bn' ? 'PIN ভুলে গেলে অ্যাডমিনকে জানান — অ্যাডমিন আপনার PIN রিসেট করে দেবেন।' : 'If you forgot your PIN, contact the admin — the admin will reset it for you.'}</p>
    <p><b>${LANG === 'bn' ? 'ফোন:' : 'Phone:'}</b> <a href="tel:01833990407">01833990407</a></p>
    <div class="row"><a class="btn" href="tel:01833990407">${LANG === 'bn' ? 'কল করুন' : 'Call now'}</a><button class="ghost" onclick="closeModal()">Close</button></div>`);
}
const tk = (n) => '৳' + Number(n).toLocaleString('en-US');
const dt = (s) => s ? new Date(s).toLocaleString(LANG === 'bn' ? 'bn-BD' : 'en-GB') : '';
function toggleLang() { LANG = LANG === 'en' ? 'bn' : 'en'; localStorage.setItem('dkt_lang', LANG); applyLang(); renderAll(); }
function applyLang() {
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.getElementById('langBtn').textContent = LANG === 'en' ? 'বাংলা' : 'English';
  document.documentElement.lang = LANG === 'bn' ? 'bn' : 'en';
  setTicker();
}
function scrollToId(id) { document.getElementById(id).scrollIntoView({ behavior: 'smooth' }); }
async function api(path, opts) {
  // v1.2.1: send the session cookie explicitly — a reload must restore
  // the session, and the cookie must travel on every API call.
  const r = await fetch(path, { credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, ...(opts || {}) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Error ' + r.status);
  return j;
}
function showModal(html) { document.getElementById('modalBox').innerHTML = html; document.getElementById('modal').classList.remove('hidden'); }
// v1.2.1: in-page confirm dialog — native confirm() is dismissed by some
// browsers/automation, which made Delete do nothing. Callers pass the
// message as HTML (dynamic parts must already be escaped).
function confirmDlg(messageHtml, yesLabel, onYes) {
  showModal(`<h3>${messageHtml}</h3>
    <div class="row" style="margin-top:14px">
      <button class="danger" id="cfYes">${esc(yesLabel || 'Delete')}</button>
      <button class="ghost" onclick="closeModal()">Cancel</button>
    </div>`);
  document.getElementById('cfYes').onclick = () => { closeModal(); onYes(); };
}
// v1.2.1: an order error must NEVER fail silently — show it in the form,
// and fall back to an alert if the error element is missing.
function showFormErr(id, err) {
  const el = document.getElementById(id);
  if (el) el.textContent = err && err.message ? err.message : String(err);
  else alert(err && err.message ? err.message : String(err));
}
// v1.2.1: disable the submit button while a request is in flight, so a
// slow (cold-start) request shows progress instead of a frozen dialog.
function setBusy(form, busy) {
  const btn = form && form.querySelector('button[type="submit"]');
  if (!btn) return;
  btn.disabled = busy;
  if (busy) { btn.dataset.label = btn.textContent; btn.textContent = '…'; }
  else if (btn.dataset.label) btn.textContent = btn.dataset.label;
}
function closeModal() { document.getElementById('modal').classList.add('hidden'); }
document.getElementById('modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });

// v1.4.1: the home screen is ONLY header + ticker + 7 tiles + 2 banners +
// bottom nav. The offers list lives INSIDE the "Special offer" tile as a
// modal (same type tabs + cards, with operator logos) — never on the home
// page. Services are reached from the tiles' detail views.
function openSpecialOffers() {
  showModal(`<div class="authhead"><img src="/logo.png" alt="Digital Recharge logo"><h3>${t('tileSpecial')}</h3></div>
    <p class="muted">${LANG === 'bn' ? 'আকর্ষণীয় ইন্টারনেট, SMS ও মিনিট অফার। দাম প্রতিদিন বদলাতে পারে — অ্যাডমিন প্যানেল থেকে আপডেট করেন।' : 'Attractive internet, SMS and minute offers. Prices change daily — the admin updates them from the panel.'}</p>
    <div class="tabs" id="mofferTabs"></div>
    <div class="grid" id="mofferGrid"></div>
    <div class="row" style="margin-top:12px"><button class="ghost" onclick="closeModal()">Close</button></div>`);
  renderModalOffers();
}
function renderModalOffers() {
  const tabs = document.getElementById('mofferTabs');
  const grid = document.getElementById('mofferGrid');
  if (!tabs || !grid) return; // the modal is closed
  const types = [['all', 'All / সব'], ['recharge', 'Recharge'], ['internet', 'Internet'], ['sms', 'SMS'], ['minute', 'Minutes'], ['drive', 'Drive'], ['combo', 'Combo']];
  tabs.innerHTML = types.map(([v, l]) =>
    `<button class="${OFFER_FILTER === v ? 'on' : ''}" onclick="setFilter('${v}')">${l}</button>`).join('');
  const list = OFFERS.filter((o) => OFFER_FILTER === 'all' || o.type === OFFER_FILTER);
  grid.innerHTML = list.length ? list.map(offerCard).join('') : `<p class="muted">${LANG === 'bn' ? 'এই ধরনের কোনো অফার নেই।' : 'No offers in this category.'}</p>`;
}
function setFilter(v) { OFFER_FILTER = v; renderModalOffers(); }
function renderAll() { if (ME) loadWallet(); }

// ---------- v1.2: service detail views ----------
function serviceOffers(key) {
  const types = SERVICE_TYPES[key];
  if (!types) return OFFERS; // admin-added service: show all offers
  return OFFERS.filter((o) => types.includes(o.type));
}
function offerCard(o) {
  // v1.5: customers AND resellers can buy offers — only admin/moderator staff cannot.
  const BUYER_ROLES = ['customer', 'retailer', 'dealer', 'dgm', 'house'];
  const canBuy = ME && BUYER_ROLES.includes(ME.role);
  return `<div class="card"><span class="oprow">${opLogo(o.operator)}<span><b>${esc(o.operator)}</b> · <span class="badge">${esc(o.type)}</span></span></span>
    <h3 style="margin-top:8px">${esc(LANG === 'bn' && o.title_bn ? o.title_bn : o.title)}</h3>
    <p>${esc(o.description)}${o.details ? ' — ' + esc(o.details) : ''}</p>
    <p class="muted">${o.validity_days ? 'Validity: ' + o.validity_days + ' days' : 'No expiry'}</p>
    <div class="row" style="justify-content:space-between"><span class="price">${tk(o.price)}</span>
    ${canBuy ? `<button onclick="buyOffer(${o.id})">${LANG === 'bn' ? 'কিনুন' : 'Buy Now'}</button>` : `<span class="muted">${ME ? (LANG === 'bn' ? 'স্টাফ একাউন্ট দিয়ে কেনা যায় না' : 'Staff accounts cannot buy') : ''}</span>`}</div></div>`;
}
function openService(key) {
  const s = SERVICES().find((x) => x.key === key) || SERVICES_FALLBACK.find((x) => x.key === key);
  if (!s) return;
  const title = esc(LANG === 'bn' ? (s.title_bn || s.title) : s.title);
  if (key === 'recharge') {
    showModal(`<h3>${title}</h3><p class="muted">${esc(s.description)}</p>
      <form onsubmit="doCustomRecharge(event)">
        <label>${LANG === 'bn' ? 'অপারেটর' : 'Operator'}</label>${opTilesHTML('recharge', (PUB?.operators || [])[0])}
        <label>${LANG === 'bn' ? 'যে নম্বরে রিচার্জ যাবে' : 'Number to recharge'}</label>
        <input name="target_number" required placeholder="01XXXXXXXXX" pattern="01[3-9][0-9]{8}" value="${ME && ME.phone ? esc(ME.phone) : ''}">
        <label>${LANG === 'bn' ? 'এমাউন্ট (৳) — যেকোনো টাকা' : 'Amount (Tk) — any amount'}</label>
        <input name="amount" type="number" min="10" max="1000000" required placeholder="e.g. 100">
        <p class="muted">${LANG === 'bn' ? 'ওয়ালেট থেকে টাকা কাটবে। অ্যাডমিন নিজে হাতে রিচার্জ দেবেন।' : 'Wallet balance will be deducted. The admin fulfils the recharge manually.'}</p>
        <div class="row"><button type="submit">${LANG === 'bn' ? 'রিকোয়েস্ট পাঠান' : 'Send Request'}</button><button type="button" class="ghost" onclick="closeModal()">Cancel</button></div>
        <p class="muted" id="svcErr"></p></form>
      <h3 style="margin-top:16px">${LANG === 'bn' ? 'রিচার্জ প্যাক' : 'Recharge packs'}</h3>
      <div class="grid">${serviceOffers('recharge').map(offerCard).join('') || '<p class="muted">—</p>'}</div>
      <div class="row" style="margin-top:14px"><button class="ghost" onclick="closeModal();openService('bill')">${LANG === 'bn' ? 'বিল পেমেন্ট করুন →' : 'Pay Electricity Bill →'}</button></div>`);
    return;
  }
  if (key === 'bill') {
    showModal(`<h3>${title}</h3><p class="muted">${esc(s.description)}</p>
      <form onsubmit="doBill(event)">
        <label>Palli Bidyut</label><select name="bill_type"><option value="prepaid">Prepaid</option><option value="postpaid">Postpaid</option></select>
        <label>${LANG === 'bn' ? 'বিলের মাস' : 'Bill month'}</label><input name="bill_month" type="month" required>
        <label>${LANG === 'bn' ? 'একাউন্ট নাম্বার' : 'Account number'}</label><input name="account_number" required maxlength="40" placeholder="e.g. 1234567890">
        <label>${LANG === 'bn' ? 'বিলের টাকা (৳)' : 'Bill amount (Tk)'}</label><input name="amount" type="number" min="1" max="1000000" required>
        <label>${LANG === 'bn' ? 'বিলের কাগজের ছবি (ঐচ্ছিক, ৬০০ KB এর কম)' : 'Bill paper photo (optional, under 600 KB)'}</label><input name="bill_photo" type="file" accept="image/jpeg,image/png,image/webp">
        <p class="muted">${LANG === 'bn' ? 'ওয়ালেট থেকে টাকা কাটবে। অ্যাডমিন বিলের ছবি দেখে পেমেন্ট করবেন।' : 'Wallet balance will be deducted. The admin checks the bill photo and pays the bill.'}</p>
        <div class="row"><button type="submit">${LANG === 'bn' ? 'বিল পেমেন্ট রিকোয়েস্ট' : 'Request Bill Payment'}</button><button type="button" class="ghost" onclick="closeModal()">Cancel</button></div>
        <p class="muted" id="svcErr"></p></form>`);
    return;
  }
  if (key === 'banking' || key === 'addmoney') {
    showModal(`<h3>${title}</h3><p class="muted">${esc(s.description)}</p><p class="muted">${esc(s.details || '')}</p>
      <div class="row"><button onclick="closeModal();openDeposit()">${t('addMoney')}</button><button class="ghost" onclick="closeModal();openWithdraw()">${t('withdraw')}</button></div>
      <p class="muted" style="margin-top:10px">${LANG === 'bn' ? 'bKash, Nagad, Rocket, Upay, Sure Cash' : 'bKash, Nagad, Rocket, Upay, Sure Cash'}</p>`);
    return;
  }
  const list = serviceOffers(key);
  showModal(`<h3>${title}</h3><p class="muted">${esc(s.description)}</p>
    <div class="grid">${list.map(offerCard).join('') || `<p class="muted">${LANG === 'bn' ? 'এই সার্ভিসে এখনো কোনো অফার নেই।' : 'No offers in this service yet.'}</p>`}</div>
    <button class="ghost" onclick="closeModal()">Close</button>`);
}
function readPhotoFile(input) {
  return new Promise((resolve, reject) => {
    const f = input && input.files && input.files[0];
    if (!f) return resolve('');
    if (f.size > 600 * 1024) return reject(new Error(LANG === 'bn' ? 'ছবি ৬০০ KB এর কম হতে হবে।' : 'Photo must be under 600 KB.'));
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(new Error('Could not read the photo.'));
    r.readAsDataURL(f);
  });
}
async function doCustomRecharge(e) {
  e.preventDefault();
  const f = new FormData(e.target);
  setBusy(e.target, true);
  try {
    await api('/api/orders/custom', { method: 'POST', body: JSON.stringify({ operator: f.get('operator'), target_number: f.get('target_number'), amount: Number(f.get('amount')) }) });
    closeModal(); alert(LANG === 'bn' ? 'রিচার্জ রিকোয়েস্ট পাঠানো হয়েছে! অ্যাডমিন যাচাই করে দেবেন।' : 'Recharge request sent! The admin will fulfil it.'); loadWallet();
  } catch (err) { setBusy(e.target, false); showFormErr('svcErr', err); }
}
async function doBill(e) {
  e.preventDefault();
  const f = new FormData(e.target);
  setBusy(e.target, true);
  try {
    const photo = await readPhotoFile(e.target.bill_photo);
    await api('/api/orders/bill', { method: 'POST', body: JSON.stringify({ bill_type: f.get('bill_type'), bill_month: f.get('bill_month'), account_number: f.get('account_number'), amount: Number(f.get('amount')), bill_photo: photo }) });
    closeModal(); alert(LANG === 'bn' ? 'বিল পেমেন্ট রিকোয়েস্ট পাঠানো হয়েছে! অ্যাডমিন ছবি দেখে পেমেন্ট করবেন।' : 'Bill payment request sent! The admin checks the bill photo and pays it.'); loadWallet();
  } catch (err) { setBusy(e.target, false); showFormErr('svcErr', err); }
}

// ---------- Auth ----------
function openAuth(mode) {
  const ref = new URLSearchParams(location.search).get('ref') || '';
  showModal(`<div class="authhead"><img src="/logo.png" alt="Digital Recharge logo"><h3>Digital Recharge</h3></div>
    <h3 style="text-align:center">${mode === 'login' ? t('login') : t('register')}</h3>
    <form onsubmit="doAuth(event,'${mode}')">
      ${mode === 'register' ? `<label>Name / নাম</label><input name="name" required maxlength="60">` : ''}
      <label>${LANG === 'bn' ? 'ফোন নম্বর বা ইমেইল' : 'Phone number or email'}</label>
      <input name="identifier" required placeholder="01XXXXXXXXX or email">
      <label>PIN (4 digits)</label><input name="pin" required pattern="\\d{4}" maxlength="4" inputmode="numeric" type="password">
      ${mode === 'login' ? `<div class="authlinks"><a href="#" onclick="event.preventDefault();showForgotPin()">${t('forgotPin')}</a><a href="#" onclick="event.preventDefault();openHelpline()">${t('helpline')}</a></div>` : ''}
      ${mode === 'register' ? `<label>Referral code (optional)</label><input name="ref" value="${esc(ref)}" placeholder="e.g. AB12CD">
      <hr><p><b>${LANG === 'bn' ? 'একাউন্ট খোলার ফি ৳২৯৯' : 'Account-opening fee Tk299'}</b></p>
      <p class="muted">${LANG === 'bn' ? 'এই নম্বরে ৳২৯৯ Send Money করুন, তারপর TrxID দিন। অ্যাডমিন দেখে একাউন্ট approve করবেন।' : 'Send Tk299 to this number, then enter the TrxID. The admin approves your account after verifying it.'} <b>${esc(PUB?.payment_number || '01833990497')}</b></p>
      <label>${LANG === 'bn' ? 'ফি দিয়েছেন কিভাবে' : 'How you paid the fee'}</label><select name="signup_method"><option>bKash</option><option>Nagad</option></select>
      <label>TrxID (৳২৯৯ ফি)</label><input name="signup_trxid" required placeholder="e.g. 9HX7K2M4PQ">` : ''}
      <div style="margin-top:14px" class="row"><button type="submit">${mode === 'login' ? t('login') : t('register')}</button>
      <button type="button" class="ghost" onclick="closeModal()">Cancel</button></div>
      <p class="muted" id="authErr"></p>
    </form>`);
}
async function doAuth(e, mode) {
  e.preventDefault();
  const f = new FormData(e.target);
  try {
    const body = mode === 'login'
      ? { identifier: f.get('identifier'), pin: f.get('pin') }
      : { name: f.get('name'), phone: f.get('identifier').includes('@') ? '' : f.get('identifier'), email: f.get('identifier').includes('@') ? f.get('identifier') : '', pin: f.get('pin'), ref: f.get('ref'), signup_method: f.get('signup_method'), signup_trxid: f.get('signup_trxid') };
    const j = await api(mode === 'login' ? '/api/login' : '/api/register', { method: 'POST', body: JSON.stringify(body) });
    if (j.pending) {
      closeModal();
      alert(LANG === 'bn' ? 'একাউন্ট জমা হয়েছে! অ্যাডমিন ৳২৯৯ ফি যাচাই করে approve করলে লগইন করতে পারবেন।' : 'Account submitted! You can log in once the admin approves it after verifying your Tk299 fee payment.');
      return;
    }
    ME = j.user; closeModal(); afterLogin();
  } catch (err) { document.getElementById('authErr').textContent = err.message; }
}
async function logout() { await api('/api/logout', { method: 'POST' }); ME = null; afterLogin(); }
function afterLogin() {
  document.getElementById('loginBtn').classList.toggle('hidden', !!ME);
  document.getElementById('registerBtn').classList.toggle('hidden', !!ME);
  document.getElementById('logoutBtn').classList.toggle('hidden', !ME);
  document.getElementById('wallet').classList.toggle('hidden', !ME);
  document.getElementById('admin').classList.toggle('hidden', !(ME && (ME.role === 'admin' || ME.role === 'moderator')));
  const chip = document.getElementById('userChip');
  chip.classList.toggle('hidden', !ME);
  const pill = document.getElementById('balPill');
  pill.classList.toggle('hidden', !ME);
  if (ME) { pill.textContent = '৳' + Number(ME.balance || 0).toLocaleString('en-US') + ' · ' + t('viewBalance'); }
  if (ME) { chip.innerHTML = `<span class="badge">${esc(ME.name)} · ${esc(ME.role)}</span>`; loadWallet(); if (ME.role === 'admin' || ME.role === 'moderator') loadAdmin(); }
}

// ---------- Wallet / orders ----------
async function loadWallet() {
  try {
    const w = await api('/api/wallet');
    document.getElementById('balance').textContent = Number(w.balance).toLocaleString('en-US');
    const pill = document.getElementById('balPill');
    if (pill && ME) pill.textContent = '৳' + Number(w.balance).toLocaleString('en-US') + ' · ' + t('viewBalance');
    document.getElementById('refBadge').textContent = 'Referral code: ' + (ME.referral_code || '—');
    document.getElementById('commissionNote').textContent = LANG === 'bn' ? 'দৈনিক কমিশন ১% — আজকের কমিশন লগইনে যোগ হয়।' : 'Daily commission 1% — credited once a day on login.';
    const row = (o, extra) => `<tr><td>${esc(o.offer_title || o.method || o.type || '')}</td><td>${tk(o.price ?? o.amount ?? 0)}</td><td>${esc(o.status || '')}</td><td>${dt(o.created_at)}</td><td>${extra || ''}</td></tr>`;
    document.getElementById('myOrders').innerHTML = w && await api('/api/orders').then((os) =>
      os.length ? `<div class="twrap"><table><tr><th>Offer</th><th>Price</th><th>Status</th><th>Date</th><th></th></tr>${os.map((o) =>
        `<tr><td>${esc(o.offer_title)}<br><span class="muted">${esc(o.operator)} → ${esc(o.target_number)}${o.order_kind && o.order_kind !== 'offer' ? ' · ' + esc(o.order_kind) : ''}${o.bill_month ? ' · ' + esc(o.bill_month) : ''}</span></td><td>${tk(o.price)}</td><td>${esc(o.status)}</td><td>${dt(o.created_at)}</td><td>${o.status === 'pending' ? `<button class="small danger" onclick="cancelOrder(${o.id})">Cancel</button>` : ''}</td></tr>`).join('')}</table></div>` : '<p class="muted">—</p>').catch(() => '');
    document.getElementById('myDeposits').innerHTML = w.deposits.length ? `<div class="twrap"><table><tr><th>Method</th><th>Amount</th><th>Status</th><th>TrxID</th></tr>${w.deposits.map((d) => `<tr><td>${esc(d.method)}</td><td>${tk(d.amount)}</td><td>${esc(d.status)}</td><td>${esc(d.trxid)}</td></tr>`).join('')}</table></div>` : '<p class="muted">—</p>';
    document.getElementById('myWithdrawals').innerHTML = w.withdrawals.length ? `<div class="twrap"><table><tr><th>Amount</th><th>Charge</th><th>You get</th><th>Status</th></tr>${w.withdrawals.map((x) => `<tr><td>${tk(x.amount)}</td><td>${tk(x.charge)}</td><td>${tk(x.net)}</td><td>${esc(x.status)}</td></tr>`).join('')}</table></div>` : '<p class="muted">—</p>';
    document.getElementById('myTx').innerHTML = w.transactions.length ? `<div class="twrap"><table>${w.transactions.slice(0, 15).map((x) => `<tr><td>${esc(x.description)}</td><td>${x.amount >= 0 ? '+' : ''}${tk(x.amount)}</td><td>${dt(x.created_at)}</td></tr>`).join('')}</table></div>` : '<p class="muted">—</p>';
  } catch (err) { console.error(err); }
}
async function cancelOrder(id) {
  confirmDlg('Cancel this order? Refund will be given.', 'Cancel order', async () => { await api('/api/orders/' + id + '/cancel', { method: 'POST' }); loadWallet(); });
}
function buyOffer(offerId) {
  if (!ME) { openAuth('register'); return; }
  if (!['customer', 'retailer', 'dealer', 'dgm', 'house'].includes(ME.role)) { alert(LANG === 'bn' ? 'স্টাফ একাউন্ট দিয়ে অফার কেনা যায় না।' : 'Staff accounts cannot buy offers.'); return; }
  const o = OFFERS.find((x) => x.id === offerId);
  showModal(`<h3>${esc(o.title)} — ${tk(o.price)}</h3>
    <form onsubmit="doBuy(event,${offerId})">
      <label>${LANG === 'bn' ? 'অপারেটর' : 'Operator'}</label>${opTilesHTML('buy', o.operator || (PUB?.operators || [])[0])}
      <label>${LANG === 'bn' ? 'যে নম্বরে রিচার্জ/অফার যাবে' : 'Number to recharge'}</label>
      <input name="target_number" required placeholder="01XXXXXXXXX" pattern="01[3-9][0-9]{8}" value="${ME && ME.phone ? esc(ME.phone) : ''}">
      <p class="muted">${LANG === 'bn' ? 'ওয়ালেট থেকে টাকা কাটবে। অ্যাডমিন নিজে হাতে অফারটি দেবেন।' : 'Wallet balance will be deducted. The admin fulfils this manually.'}</p>
      <div class="row"><button type="submit">${LANG === 'bn' ? 'অর্ডার করুন' : 'Place Order'}</button><button type="button" class="ghost" onclick="closeModal()">Cancel</button></div>
      <p class="muted" id="buyErr"></p></form>`);
}
async function doBuy(e, offerId) {
  e.preventDefault();
  const f = new FormData(e.target);
  setBusy(e.target, true);
  try {
    await api('/api/orders', { method: 'POST', body: JSON.stringify({ offer_id: offerId, operator: f.get('operator'), target_number: f.get('target_number') }) });
    closeModal(); alert(LANG === 'bn' ? 'অর্ডার হয়েছে! অ্যাডমিন যাচাই করে দেবেন।' : 'Order placed! The admin will fulfil it.'); loadWallet();
  } catch (err) { setBusy(e.target, false); showFormErr('buyErr', err); }
}
async function openDeposit() {
  const me = await api('/api/me');
  PUB.payment_number = me.payment_number;
  const methods = (me.payment_methods || 'bKash,Nagad').split(',');
  showModal(`<h3>${t('addMoney')}</h3>
    <p>${LANG === 'bn' ? 'এই নম্বরে Send Money করুন:' : 'Send money to this number:'} <b>${esc(me.payment_number)}</b> (${methods.join(' / ')})</p>
    <form onsubmit="doDeposit(event)">
      <label>Method</label><select name="method">${methods.map((m) => `<option>${esc(m)}</option>`).join('')}</select>
      <label>Amount (৳)</label><input name="amount" type="number" min="1" max="1000000" required>
      <label>TrxID</label><input name="trxid" required placeholder="e.g. 9HX7K2M4PQ">
      <p class="muted">${LANG === 'bn' ? 'প্রতিটি জমায় সাথে সাথে ১% বোনাস পাবেন।' : 'You get an instant 1% bonus on every deposit.'}</p>
      <div class="row"><button type="submit">Submit</button><button type="button" class="ghost" onclick="closeModal()">Cancel</button></div>
      <p class="muted" id="depErr"></p></form>`);
}
async function doDeposit(e) {
  e.preventDefault();
  const f = new FormData(e.target);
  setBusy(e.target, true);
  try {
    await api('/api/deposits', { method: 'POST', body: JSON.stringify({ method: f.get('method'), amount: Number(f.get('amount')), trxid: f.get('trxid') }) });
    closeModal(); alert(LANG === 'bn' ? 'জমা পাঠানো হয়েছে, অ্যাডমিন অনুমোদন দিলে ব্যালেন্সে যোগ হবে।' : 'Deposit submitted — balance will be credited after admin approval.'); loadWallet();
  } catch (err) { setBusy(e.target, false); showFormErr('depErr', err); }
}
function openWithdraw() {
  showModal(`<h3>${t('withdraw')}</h3>
    <form onsubmit="doWithdraw(event)">
      <label>Method</label><select name="method"><option>bKash</option><option>Nagad</option></select>
      <label>${LANG === 'bn' ? 'যে নম্বরে টাকা পেতে চান' : 'Number to receive money'}</label>
      <input name="number" required placeholder="01XXXXXXXXX" pattern="01[3-9][0-9]{8}">
      <label>Amount (৳) — minimum ৳500</label><input name="amount" type="number" min="500" required>
      <p class="muted">${LANG === 'bn' ? '৫% চার্জ কাটবে — ৳১০০০ তুললে ৳৯৫০ পাবেন।' : '5% charge — withdraw Tk1000, receive Tk950.'}</p>
      <div class="row"><button type="submit">Request</button><button type="button" class="ghost" onclick="closeModal()">Cancel</button></div>
      <p class="muted" id="wdErr"></p></form>`);
}
async function doWithdraw(e) {
  e.preventDefault();
  const f = new FormData(e.target);
  setBusy(e.target, true);
  try {
    const j = await api('/api/withdrawals', { method: 'POST', body: JSON.stringify({ method: f.get('method'), number: f.get('number'), amount: Number(f.get('amount')) }) });
    closeModal(); alert((LANG === 'bn' ? 'তোলার অনুরোধ পাঠানো হয়েছে। চার্জ ৳' : 'Withdrawal requested. Charge Tk') + j.charge + (LANG === 'bn' ? ', পাবেন ৳' : ', you receive Tk') + j.net); loadWallet();
  } catch (err) { setBusy(e.target, false); showFormErr('wdErr', err); }
}
async function openReferral() {
  const j = await api('/api/referral');
  const link = location.origin + '/?ref=' + j.referral_code;
  showModal(`<h3>${t('referral')}</h3>
    <p>${LANG === 'bn' ? 'তোমার রেফারেল লিংক:' : 'Your referral link:'}</p>
    <p><b>${esc(link)}</b></p>
    <p class="muted">${LANG === 'bn' ? 'এই লিংক দিয়ে কেউ একাউন্ট খুলে approve হলে আপনি ৳২০ কমিশন পাবেন। রেফারেল কমিশনের টাকায় দৈনিক কমিশন হয় না।' : 'If someone registers via this link and gets approved, you get a Tk20 commission. Referral commission money earns no daily commission.'}</p>
    <p><b>${LANG === 'bn' ? 'তোমার লিংকে যোগ দেওয়া ইউজার:' : 'Users who joined via your link:'}</b> ${j.referrals.length}</p>
    ${j.referrals.map((u) => `<p>${esc(u.name)} — ${esc(u.phone || '')} <span class="muted">${dt(u.created_at)}</span></p>`).join('')}
    <button class="ghost" onclick="closeModal()">Close</button>`);
}

// ---------- v1.5: reseller downline ----------
// My downline = users who joined via my referral link, plus accounts I
// created. House/DGM/Dealer can create accounts below them; Retailer
// creates none. Any upper level can give balance to a lower one.
const LEVEL_RANK = { customer: 0, retailer: 1, dealer: 2, dgm: 3, house: 4, admin: 5 };
async function openDownline() {
  const list = await api('/api/downline');
  const canCreate = ['admin', 'house', 'dgm', 'dealer'].includes(ME.role);
  const levels = ME.role === 'admin' ? ['retailer', 'dealer', 'dgm', 'house']
    : ME.role === 'house' ? ['retailer', 'dealer', 'dgm']
    : ME.role === 'dgm' ? ['retailer', 'dealer'] : ['retailer'];
  showModal(`<div class="authhead"><img src="/logo.png" alt="Digital Recharge logo"><h3>${LANG === 'bn' ? 'আমার ডাউনলাইন' : 'My Downline'}</h3></div>
    <p class="muted">${LANG === 'bn' ? 'তোমার লিংকে যোগ দেওয়া ইউজার, আর তুমি যাদের একাউন্ট বানিয়েছো। ডাউনলাইনের কেউ অফার কিনলে তুমি তোমার লেভেলের হারে কমিশন পাবে।' : 'Users who joined via your link, and accounts you created. When anyone in your downline buys an offer, you earn commission at your level rate.'}</p>
    ${canCreate ? `<form onsubmit="doCreateDownline(event)">
      <h3>${LANG === 'bn' ? 'নতুন ডাউনলাইন একাউন্ট বানান' : 'Create a downline account'}</h3>
      <label>${LANG === 'bn' ? 'নাম' : 'Name'}</label><input name="name" required maxlength="60">
      <label>${LANG === 'bn' ? 'ফোন নম্বর বা ইমেইল' : 'Phone number or email'}</label><input name="identifier" required placeholder="01XXXXXXXXX or email">
      <label>PIN (4 digits)</label><input name="pin" required pattern="\\d{4}" maxlength="4" inputmode="numeric" type="password">
      <label>${LANG === 'bn' ? 'লেভেল' : 'Level'}</label><select name="level">${levels.map((l) => `<option value="${l}">${l}</option>`).join('')}</select>
      <p class="muted">${LANG === 'bn' ? 'এই একাউন্টের ৳২৯৯ ফি লাগবে না, সাথে সাথে চালু হবে।' : 'No Tk299 fee for this account — it is active at once.'}</p>
      <div class="row"><button type="submit">${LANG === 'bn' ? 'একাউন্ট বানান' : 'Create account'}</button></div>
      <p class="muted" id="dlErr"></p></form><hr>` : ''}
    <h3>${LANG === 'bn' ? 'ডাউনলাইন ইউজার' : 'Downline users'} (${list.length})</h3>
    ${list.length ? `<table><tr><th>${LANG === 'bn' ? 'নাম' : 'Name'}</th><th>${LANG === 'bn' ? 'লেভেল' : 'Level'}</th><th>${LANG === 'bn' ? 'ব্যালেন্স' : 'Balance'}</th><th></th></tr>${list.map((u) => `<tr><td>${esc(u.name)}<br><span class="muted">${esc(u.phone || u.email || '')}</span></td><td>${esc(u.role)}</td><td>${tk(u.balance)}</td><td>${(LEVEL_RANK[ME.role] || 0) > (LEVEL_RANK[u.role] ?? 0) ? `<button class="small" onclick="giveBalance(${u.id},'${esc(u.name)}')">Give balance</button>` : ''}</td></tr>`).join('')}</table>` : '<p class="muted">—</p>'}
    <div class="row" style="margin-top:12px"><button class="ghost" onclick="closeModal()">Close</button></div>`);
}
async function doCreateDownline(e) {
  e.preventDefault();
  const f = new FormData(e.target);
  const idf = String(f.get('identifier') || '');
  setBusy(e.target, true);
  try {
    const j = await api('/api/downline', { method: 'POST', body: JSON.stringify({ name: f.get('name'), phone: idf.includes('@') ? '' : idf, email: idf.includes('@') ? idf : '', pin: f.get('pin'), level: f.get('level') }) });
    closeModal(); alert((LANG === 'bn' ? 'ডাউনলাইন একাউন্ট বানানো হয়েছে! লেভেল: ' : 'Downline account created! Level: ') + j.role); openDownline();
  } catch (err) { setBusy(e.target, false); showFormErr('dlErr', err); }
}
function giveBalance(id, name) {
  showModal(`<h3>Give balance — ${esc(name)}</h3>
    <form onsubmit="doGiveBalance(event,${id})">
      <label>Amount (৳)</label><input name="amount" type="number" min="1" max="1000000" required>
      <p class="muted">${LANG === 'bn' ? 'তোমার ব্যালেন্স থেকে কাটবে, তার ব্যালেন্সে যোগ হবে।' : 'Deducted from your balance, added to theirs.'}</p>
      <div class="row"><button type="submit">Give</button><button type="button" class="ghost" onclick="closeModal()">Cancel</button></div>
      <p class="muted" id="gbErr"></p></form>`);
}
async function doGiveBalance(e, id) {
  e.preventDefault();
  const f = new FormData(e.target);
  setBusy(e.target, true);
  try {
    await api('/api/transfer', { method: 'POST', body: JSON.stringify({ to_user_id: id, amount: Number(f.get('amount')) }) });
    closeModal(); alert(LANG === 'bn' ? 'ব্যালেন্স দেওয়া হয়েছে!' : 'Balance given!'); openDownline(); loadWallet();
  } catch (err) { setBusy(e.target, false); showFormErr('gbErr', err); }
}

// ---------- Admin ----------
let ADMIN_TAB = 'pending';
async function loadAdmin() {
  try {
    const ov = await api('/api/admin/overview');
    OV = ov;
    document.getElementById('ovUsers').textContent = 'Users: ' + ov.users + ' · Total balance: ' + tk(ov.total_balance);
    document.getElementById('ovDep').textContent = 'Pending deposits: ' + ov.pending_deposits;
    document.getElementById('ovOrd').textContent = 'Pending orders: ' + ov.pending_orders;
    document.getElementById('ovWd').textContent = 'Pending withdrawals: ' + ov.pending_withdrawals;
    document.getElementById('ovFund').textContent = 'Fund IN (offer sales): ' + tk(ov.fund_in_total ?? ov.fund_total ?? 0);
    document.getElementById('ovFundOut').textContent = 'Fund OUT (payouts): ' + tk(ov.fund_out_total || 0);
    document.getElementById('ovAdminBal').textContent = 'Admin wallet: ' + tk(ov.admin_balance || 0);
    document.getElementById('ovAcc').textContent = 'Pending accounts: ' + (ov.pending_accounts || 0);
    document.getElementById('adminRoleNote').textContent = ME.role === 'moderator'
      ? (LANG === 'bn' ? 'মডারেটর: জমা/অর্ডার/তোলা অনুমোদন ও অফার পরিচালনা করতে পারবেন। পেমেন্ট নম্বর, সেটিংস, ইউজার ও ব্যালেন্স বদলাতে পারবেন না।' : 'Moderator: you can approve deposits/orders/withdrawals and manage offers. You cannot change the payment number, settings, users or balances.')
      : '';
    document.getElementById('usersTabBtn').style.display = ME.role === 'admin' ? '' : 'none';
    document.getElementById('settingsTabBtn').style.display = ME.role === 'admin' ? '' : 'none';
    document.getElementById('servicesTabBtn').style.display = ME.role === 'admin' ? '' : 'none';
    renderAdminTab();
  } catch (err) { console.error(err); }
}
function adminTab(tab, btn) {
  ADMIN_TAB = tab;
  document.querySelectorAll('#admin .tabs button').forEach((b) => b.classList.remove('on'));
  if (btn) btn.classList.add('on');
  renderAdminTab();
}
async function renderAdminTab() {
  const body = document.getElementById('adminBody');
  body.innerHTML = '<p class="muted">Loading…</p>';
  try {
    if (ADMIN_TAB === 'accounts') {
      const accs = await api('/api/admin/accounts?status=pending');
      body.innerHTML = `<h3>Pending accounts (${accs.length}) — Tk299 opening fee</h3>` + (accs.length ? `<table><tr><th>User</th><th>Fee</th><th>TrxID</th><th>Referred by</th><th></th></tr>${accs.map((a) => `<tr><td>${esc(a.name)}<br><span class="muted">${esc(a.phone || a.email || '')}</span></td><td>${esc(a.signup_method || '')} — ${tk(a.fee_amount || 299)}</td><td>${esc(a.signup_trxid || '')}</td><td>${esc(a.referrer_name || '—')}</td><td>${ME.role === 'admin' ? `<button class="small" onclick="decideAccount(${a.id},'approve')">Approve</button> <button class="small danger" onclick="decideAccount(${a.id},'reject')">Reject</button>` : '<span class="muted">Admin only</span>'}</td></tr>`).join('')}</table>` : '<p class="muted">—</p>');
    } else if (ADMIN_TAB === 'fund') {
      const f = await api('/api/admin/fund');
      body.innerHTML = `<h3>Fund IN (আসবে) — total ${tk(f.fund_in_total ?? f.total)}</h3><p class="muted">${LANG === 'bn' ? 'অফার বিক্রির টাকা এখানে জমা হয়; বাতিল/ফেরত হলে এখান থেকে কমে।' : 'Offer-sale money is collected here; rejected/refunded orders remove it again.'}</p>`
        + (f.entries.length ? `<table><tr><th>Date</th><th>User</th><th>Description</th><th>Amount</th></tr>${f.entries.map((e) => `<tr><td>${dt(e.created_at)}</td><td>${esc(e.name)}</td><td>${esc(e.description)}</td><td>${e.amount >= 0 ? '+' : ''}${tk(e.amount)}</td></tr>`).join('')}</table>` : '<p class="muted">—</p>')
        + `<h3 style="margin-top:16px">Fund OUT (যাবে) — total ${tk(f.fund_out_total || 0)}</h3><p class="muted">${LANG === 'bn' ? 'অ্যাডমিন অর্ডার পূরণ করলে বা তোলা অনুমোদন করলে এই টাকা বাইরে যায়।' : 'Money paid out when the admin fulfils an order or approves a withdrawal.'}</p>`
        + (f.payouts && f.payouts.length ? `<table><tr><th>Date</th><th>User</th><th>Description</th><th>Amount</th></tr>${f.payouts.map((e) => `<tr><td>${dt(e.created_at)}</td><td>${esc(e.name)}</td><td>${esc(e.description)}</td><td>${tk(e.amount)}</td></tr>`).join('')}</table>` : '<p class="muted">—</p>')
        + `<p class="muted" style="margin-top:10px">${LANG === 'bn' ? 'অ্যাডমিনের ওয়ালেট (একটাই): ' : 'Admin wallet (single): '}${tk(OV?.admin_balance || 0)}</p>`;
    } else if (ADMIN_TAB === 'reports') {
      body.innerHTML = `<h3>Download PDF reports</h3>
        <p class="muted">${LANG === 'bn' ? 'যেকোনো দিন বা মাসের বিক্রি ও জমার রিপোর্ট PDF ডাউনলোড করুন। ক্যালেন্ডার থেকে তারিখ বা মাস বাছুন — হাতে লিখতে হবে না।' : 'Download sales and deposits reports for any day or month as PDF. Pick a date or month from the calendar — no typing needed.'}</p>
        <form onsubmit="downloadReport(event)">
          <label>${LANG === 'bn' ? 'দিন' : 'Day'}</label>
          <input name="date" type="date">
          <label>${LANG === 'bn' ? 'অথবা মাস' : 'Or month'}</label>
          <input name="month" type="month">
          <div class="row" style="margin-top:12px">
            <button type="submit" name="kind" value="sales">Sales PDF</button>
            <button type="submit" name="kind" value="deposits" class="ghost">Deposits PDF</button>
          </div>
          <p class="muted" id="repErr"></p></form>`;
    } else if (ADMIN_TAB === 'services') {
      if (ME.role !== 'admin') { body.innerHTML = '<p>Admin only</p>'; return; }
      const svcs = await api('/api/admin/services');
      body.innerHTML = `<button onclick="serviceForm()">+ Add Service</button>
        <p class="muted" style="margin-top:8px">${LANG === 'bn' ? 'অ্যাডমিন চাইলে নতুন সার্ভিস যোগ করতে পারবেন, যেকোনো সার্ভিস বদলাতে বা কাটতে পারবেন। অফার যোগ করতে Offers ট্যাব ব্যবহার করুন।' : 'Add a new service, or edit / delete any service. Use the Offers tab to add offers inside a service.'}</p>
        <table style="margin-top:10px"><tr><th>Key</th><th>Title</th><th>Description</th><th></th></tr>
        ${svcs.map((s) => `<tr><td>${esc(s.service_key)}</td><td>${esc(s.title)}<br><span class="muted">${esc(s.title_bn || '')}</span></td><td>${esc(s.description)}</td><td><button class="small" onclick="serviceForm(${s.id})">Edit</button> <button class="small danger" onclick="deleteService(${s.id})">Delete</button></td></tr>`).join('')}</table>`;
    } else if (ADMIN_TAB === 'pending') {
      const [deps, ords, wds] = await Promise.all([api('/api/admin/deposits?status=pending'), api('/api/admin/orders?status=pending'), api('/api/admin/withdrawals?status=pending')]);
      body.innerHTML = `<h3>Deposits (${deps.length})</h3>` + (deps.length ? `<table><tr><th>User</th><th>Method</th><th>Amount</th><th>TrxID</th><th></th></tr>${deps.map((d) => `<tr><td>${esc(d.name)}<br><span class="muted">${esc(d.phone || d.email || '')}</span></td><td>${esc(d.method)}</td><td>${tk(d.amount)}</td><td>${esc(d.trxid)}</td><td><button class="small" onclick="decide('deposits',${d.id},'approve')">Approve</button> <button class="small danger" onclick="decide('deposits',${d.id},'reject')">Reject</button></td></tr>`).join('')}</table>` : '<p class="muted">—</p>')
        + `<h3>Orders (${ords.length})</h3>` + (ords.length ? `<table><tr><th>User</th><th>Offer</th><th>Number</th><th>Price</th><th></th></tr>${ords.map((o) => `<tr><td>${esc(o.name)}</td><td>${esc(o.offer_title)} (${esc(o.operator)})${o.order_kind && o.order_kind !== 'offer' ? `<br><span class="muted">${esc(o.order_kind)}${o.bill_type ? ' · ' + esc(o.bill_type) : ''}${o.bill_month ? ' · ' + esc(o.bill_month) : ''}${o.account_number ? ' · Ac: ' + esc(o.account_number) : ''}</span>` : ''}</td><td>${esc(o.target_number)}</td><td>${tk(o.price)}</td><td>${o.order_kind === 'bill' ? `<button class="small" onclick="viewBill(${o.id})">Bill photo</button> ` : ''}<button class="small" onclick="decide('orders',${o.id},'complete')">Complete</button> <button class="small danger" onclick="decide('orders',${o.id},'reject')">Reject &amp; refund</button></td></tr>`).join('')}</table>` : '<p class="muted">—</p>')
        + `<h3>Withdrawals (${wds.length})</h3>` + (wds.length ? `<table><tr><th>User</th><th>Method</th><th>Amount</th><th>Charge</th><th>Gets</th><th></th></tr>${wds.map((w) => `<tr><td>${esc(w.name)}</td><td>${esc(w.method)} → ${esc(w.number)}</td><td>${tk(w.amount)}</td><td>${tk(w.charge)}</td><td>${tk(w.net)}</td><td><button class="small" onclick="decide('withdrawals',${w.id},'approve')">Approve</button> <button class="small danger" onclick="decide('withdrawals',${w.id},'reject')">Reject &amp; refund</button></td></tr>`).join('')}</table>` : '<p class="muted">—</p>');
    } else if (ADMIN_TAB === 'offers') {
      const offers = await api('/api/admin/offers');
      body.innerHTML = `<button onclick="offerForm()">+ Add Offer</button>
        <table style="margin-top:10px"><tr><th>Operator</th><th>Type</th><th>Title</th><th>Price</th><th>Validity</th><th>Active</th><th></th></tr>
        ${offers.map((o) => `<tr><td>${esc(o.operator)}</td><td>${esc(o.type)}</td><td>${esc(o.title)}</td><td>${tk(o.price)}</td><td>${o.validity_days ? o.validity_days + 'd' : '—'}</td><td>${o.active ? 'Yes' : 'No'}</td><td><button class="small" onclick="offerForm(${o.id})">Edit</button> <button class="small danger" onclick="deleteOffer(${o.id})">Delete</button></td></tr>`).join('')}</table>`;
    } else if (ADMIN_TAB === 'commissions') {
      const cs = await api('/api/admin/commissions');
      const rc = await api('/api/admin/reseller-commissions');
      body.innerHTML = (ME.role === 'admin' ? `<button onclick="runCommission()">Run daily commission for all users</button>` : '')
        + `<h3 style="margin-top:14px">Daily commission (1%)</h3>`
        + (cs.length ? `<table style="margin-top:10px"><tr><th>User</th><th>Date</th><th>Balance before</th><th>Commission</th></tr>${cs.map((c) => `<tr><td>${esc(c.name)}</td><td>${esc(c.commission_date)}</td><td>${tk(c.balance_before)}</td><td>${tk(c.amount)}</td></tr>`).join('')}</table>` : '<p class="muted">—</p>')
        + `<h3 style="margin-top:16px">Reseller commission (downline sales) — total ${tk(rc.total || 0)}</h3><p class="muted">${LANG === 'bn' ? 'ডাউনলাইনের কেউ অফার কিনলে রিসেলার তার লেভেলের হারে কমিশন পায়।' : 'When anyone in a downline buys an offer, the reseller earns commission at their level rate.'}</p>`
        + (rc.entries && rc.entries.length ? `<table style="margin-top:10px"><tr><th>Date</th><th>Earner</th><th>Level</th><th>Buyer</th><th>Rate /1000</th><th>Amount</th></tr>${rc.entries.map((c) => `<tr><td>${dt(c.created_at)}</td><td>${esc(c.earner_name)}</td><td>${esc(c.level)}</td><td>${esc(c.buyer_name)}</td><td>${esc(c.rate_per_1000)}</td><td>${tk(c.amount)}</td></tr>`).join('')}</table>` : '<p class="muted">—</p>');
    } else if (ADMIN_TAB === 'users') {
      const users = await api('/api/admin/users');
      body.innerHTML = `<table><tr><th>Name</th><th>Contact</th><th>Role</th><th>Status</th><th>Balance</th><th></th></tr>${users.map((u) => `<tr><td>${esc(u.name)}</td><td>${esc(u.phone || u.email || '')}</td><td>${esc(u.role)}</td><td>${esc(u.status || 'approved')}</td><td>${tk(u.balance)}</td><td>${u.role !== 'admin' ? `<select id="lvl-${u.id}">${['customer', 'moderator', 'retailer', 'dealer', 'dgm', 'house'].map((r) => `<option value="${r}"${u.role === r ? ' selected' : ''}>${r}</option>`).join('')}</select> <button class="small" onclick="setRole(${u.id},document.getElementById('lvl-${u.id}').value)">Set level</button> <button class="small" onclick="adjustBalance(${u.id})">Adjust balance</button> <button class="small danger" onclick="deleteUser(${u.id},'${esc(u.name)}')">Delete</button>` : ''}</td></tr>`).join('')}</table>`;
    } else if (ADMIN_TAB === 'settings') {
      const s = await api('/api/admin/settings');
      body.innerHTML = `<form onsubmit="saveSettings(event)">
        <label>Payment number (bKash/Nagad) — shown to customers for deposits</label>
        <input name="payment_number" value="${esc(s.payment_number)}" required pattern="01[3-9][0-9]{8}">
        <label>Payment methods (comma separated)</label>
        <input name="payment_methods" value="${esc(s.payment_methods)}">
        <label>App About notice — English ("How it works")</label>
        <textarea name="notice_en" rows="6">${esc(s.notice_en || '')}</textarea>
        <label>App About notice — Bangla ("কীভাবে কাজ করে")</label>
        <textarea name="notice_bn" rows="6">${esc(s.notice_bn || '')}</textarea>
        <label>Reseller commission per Tk1000 of downline sales — Retailer / Dealer / DGM / House</label>
        <div class="row">
          <label style="flex:1">Retailer<input name="rate_retailer" type="number" min="0" max="1000" value="${esc(s.commission_rates ? s.commission_rates.retailer : 28)}"></label>
          <label style="flex:1">Dealer<input name="rate_dealer" type="number" min="0" max="1000" value="${esc(s.commission_rates ? s.commission_rates.dealer : 30)}"></label>
          <label style="flex:1">DGM<input name="rate_dgm" type="number" min="0" max="1000" value="${esc(s.commission_rates ? s.commission_rates.dgm : 33)}"></label>
          <label style="flex:1">House<input name="rate_house" type="number" min="0" max="1000" value="${esc(s.commission_rates ? s.commission_rates.house : 36)}"></label>
        </div>
        <div class="row" style="margin-top:12px"><button type="submit">Save settings</button></div></form>
        <hr><h3>Change admin PIN</h3>
        <form onsubmit="changePin(event)">
        <label>Old PIN</label><input name="old_pin" type="password" required pattern="\\d{4}" maxlength="4">
        <label>New PIN</label><input name="new_pin" type="password" required pattern="\\d{4}" maxlength="4">
        <button type="submit">Change PIN</button></form>`;
    }
  } catch (err) { body.innerHTML = '<p>' + esc(err.message) + '</p>'; }
}
async function decide(kind, id, action) {
  await api('/api/admin/' + kind + '/' + id + '/' + action, { method: 'POST' });
  loadAdmin(); loadWallet();
}
async function decideAccount(id, action) {
  const j = await api('/api/admin/accounts/' + id + '/' + action, { method: 'POST' });
  alert(action === 'approve' ? 'Account approved.' + (j.referral_paid ? ' Referrer got Tk' + j.referral_paid + ' commission.' : '') : 'Account rejected.');
  loadAdmin();
}
async function deleteUser(id, name) {
  confirmDlg('Delete user "' + esc(name) + '" and all their records? This cannot be undone.', 'Delete', async () => {
    await api('/api/admin/users/' + id, { method: 'DELETE' });
    loadAdmin();
  });
}
async function downloadReport(e) {
  e.preventDefault();
  const f = new FormData(e.target);
  const date = (f.get('date') || '').trim();
  const month = (f.get('month') || '').trim();
  const kind = e.submitter ? e.submitter.value : 'sales';
  // v1.2: calendar pickers — date first, else month. No manual typing.
  const period = date || month;
  if (!period) { document.getElementById('repErr').textContent = LANG === 'bn' ? 'একটা দিন বা মাস বাছুন।' : 'Pick a date or a month.'; return; }
  const q = period.length === 7 ? 'month=' + period : 'date=' + period;
  try {
    const r = await fetch('/api/admin/reports/' + kind + '.pdf?' + q, { credentials: 'same-origin' });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Download failed');
    const blob = await r.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = kind + '-' + period + '.pdf';
    a.click();
    URL.revokeObjectURL(a.href);
  } catch (err) { document.getElementById('repErr').textContent = err.message; }
}
async function viewBill(id) {
  const o = await api('/api/admin/orders/' + id);
  showModal(`<h3>Bill order #${o.id} — ${esc(o.offer_title)}</h3>
    <p>${esc(o.bill_type || '')} · ${esc(o.bill_month || '')} · ${LANG === 'bn' ? 'একাউন্ট' : 'Account'}: <b>${esc(o.account_number || '')}</b> · ${tk(o.price)}</p>
    <p class="muted">${esc(o.name)} — ${esc(o.target_number)}</p>
    ${o.bill_photo ? `<img src="${o.bill_photo}" style="max-width:100%;border:1px solid #ddd;border-radius:8px" alt="Bill paper photo">` : '<p class="muted">No bill photo uploaded.</p>'}
    <div class="row" style="margin-top:12px"><button class="ghost" onclick="closeModal()">Close</button></div>`);
}
function serviceForm(id) {
  showModal(`<h3>${id ? 'Edit service' : 'Add service'}</h3>
    <form onsubmit="saveService(event,${id || 'null'})">
      <label>Key (letters/digits/_, e.g. newservice)</label><input name="service_key" required maxlength="30" ${id ? 'disabled' : ''}>
      <label>Title (English)</label><input name="title" required maxlength="80">
      <label>Title (Bangla)</label><input name="title_bn">
      <label>Description</label><input name="description">
      <label>Details line</label><input name="details" placeholder="e.g. GP, Robi, Airtel">
      <label>Order (sort)</label><input name="sort_order" type="number" value="0">
      <div class="row" style="margin-top:12px"><button type="submit">Save</button><button type="button" class="ghost" onclick="closeModal()">Cancel</button></div>
      <p class="muted" id="svcFormErr"></p></form>`);
  if (id) {
    api('/api/admin/services').then((list) => {
      const x = list.find((y) => y.id === id);
      if (!x) return;
      const f = document.querySelector('#modalBox form');
      f.service_key.value = x.service_key; f.title.value = x.title;
      f.title_bn.value = x.title_bn || ''; f.description.value = x.description || '';
      f.details.value = x.details || ''; f.sort_order.value = x.sort_order || 0;
    });
  }
}
async function saveService(e, id) {
  e.preventDefault();
  const f = new FormData(e.target);
  const body = { title: f.get('title'), title_bn: f.get('title_bn'), description: f.get('description'), details: f.get('details'), sort_order: Number(f.get('sort_order')) };
  if (!id) body.service_key = f.get('service_key');
  try {
    await api(id ? '/api/admin/services/' + id : '/api/admin/services', { method: id ? 'PUT' : 'POST', body: JSON.stringify(body) });
    closeModal(); loadAdmin(); await loadPublic();
  } catch (err) { document.getElementById('svcFormErr').textContent = err.message; }
}
async function deleteService(id) {
  confirmDlg('Delete this service? Its offers stay, but the card will be gone.', 'Delete', async () => {
    await api('/api/admin/services/' + id, { method: 'DELETE' }); loadAdmin(); await loadPublic();
  });
}
async function runCommission() {
  const j = await api('/api/admin/commission/run', { method: 'POST' });
  alert('Credited ' + j.users_credited + ' users, total Tk' + j.total);
  loadAdmin();
}
function offerForm(id) {
  const o = id ? null : null;
  showModal(`<h3>${id ? 'Edit offer' : 'Add offer'}</h3>
    <form onsubmit="saveOffer(event,${id || 'null'})">
      <label>Operator</label><select name="operator">${['All', ...(PUB?.operators || [])].map((x) => `<option>${esc(x)}</option>`).join('')}</select>
      <label>Type</label><select name="type"><option value="recharge">Recharge</option><option value="internet">Internet</option><option value="sms">SMS</option><option value="minute">Minute</option><option value="drive">Drive</option><option value="combo">Combo</option></select>
      <label>Title (English)</label><input name="title" required maxlength="80">
      <label>Title (Bangla)</label><input name="title_bn">
      <label>Description</label><input name="description">
      <label>Price (৳)</label><input name="price" type="number" min="1" required>
      <label>Validity (days, 0 = none)</label><input name="validity_days" type="number" min="0" max="365" value="0">
      <label>Details</label><input name="details" placeholder="e.g. 10GB data, 7 days">
      <div class="row" style="margin-top:12px"><button type="submit">Save</button><button type="button" class="ghost" onclick="closeModal()">Cancel</button></div>
      <p class="muted" id="ofErr"></p></form>`);
  if (id) {
    api('/api/admin/offers').then((list) => {
      const x = list.find((y) => y.id === id);
      if (!x) return;
      const f = document.querySelector('#modalBox form');
      f.operator.value = x.operator; f.type.value = x.type; f.title.value = x.title;
      f.title_bn.value = x.title_bn || ''; f.description.value = x.description || '';
      f.price.value = x.price; f.validity_days.value = x.validity_days; f.details.value = x.details || '';
    });
  }
}
async function saveOffer(e, id) {
  e.preventDefault();
  const f = new FormData(e.target);
  const body = { operator: f.get('operator'), type: f.get('type'), title: f.get('title'), title_bn: f.get('title_bn'), description: f.get('description'), price: Number(f.get('price')), validity_days: Number(f.get('validity_days')), details: f.get('details') };
  try {
    await api(id ? '/api/admin/offers/' + id : '/api/admin/offers', { method: id ? 'PUT' : 'POST', body: JSON.stringify(body) });
    closeModal(); loadAdmin(); await loadPublic();
  } catch (err) { document.getElementById('ofErr').textContent = err.message; }
}
async function deleteOffer(id) {
  confirmDlg('Delete this offer?', 'Delete', async () => {
    await api('/api/admin/offers/' + id, { method: 'DELETE' }); loadAdmin(); await loadPublic();
  });
}
async function setRole(id, role) { await api('/api/admin/users/' + id + '/role', { method: 'POST', body: JSON.stringify({ role }) }); loadAdmin(); }
function adjustBalance(id) {
  showModal(`<h3>Adjust balance</h3><form onsubmit="doAdjust(event,${id})">
    <label>Amount (positive to add, negative to deduct)</label><input name="amount" type="number" required>
    <label>Note</label><input name="note">
    <div class="row" style="margin-top:12px"><button type="submit">Save</button><button type="button" class="ghost" onclick="closeModal()">Cancel</button></div>
    <p class="muted" id="adjErr"></p></form>`);
}
async function doAdjust(e, id) {
  e.preventDefault();
  const f = new FormData(e.target);
  try {
    await api('/api/admin/users/' + id + '/balance', { method: 'POST', body: JSON.stringify({ amount: Number(f.get('amount')), note: f.get('note') }) });
    closeModal(); loadAdmin();
  } catch (err) { document.getElementById('adjErr').textContent = err.message; }
}
async function saveSettings(e) {
  e.preventDefault();
  const f = new FormData(e.target);
  await api('/api/admin/settings', { method: 'PUT', body: JSON.stringify({ payment_number: f.get('payment_number'), payment_methods: f.get('payment_methods'), notice_en: f.get('notice_en'), notice_bn: f.get('notice_bn'), commission_rates: { retailer: Number(f.get('rate_retailer')), dealer: Number(f.get('rate_dealer')), dgm: Number(f.get('rate_dgm')), house: Number(f.get('rate_house')) } }) });
  alert('Settings saved.'); loadAdmin(); await loadPublic();
}
async function changePin(e) {
  e.preventDefault();
  const f = new FormData(e.target);
  await api('/api/admin/change-pin', { method: 'POST', body: JSON.stringify({ old_pin: f.get('old_pin'), new_pin: f.get('new_pin') }) });
  alert('PIN changed.'); closeModal();
}

// ---------- Boot ----------
async function loadPublic() {
  PUB = await api('/api/public');
  OFFERS = PUB.offers;
}
(async function boot() {
  applyLang();
  updateInstallBtn();
  registerServiceWorker();
  // v1.2.1: a failed /api/public (e.g. cold start on free hosting) must
  // NOT abort the boot — the session restore below still has to run, or
  // a reload looks like a logout.
  try { await loadPublic(); } catch (e) { console.error(e); }
  try { const me = await api('/api/me'); ME = me.user; PUB.payment_number = me.payment_number; afterLogin(); }
  catch { afterLogin(); }
})();

// ---- PWA install (v1.3): Chrome "Install app" / Add to Home Screen ----
// The button is visible unless the app already runs standalone
// (installed). Clicking it uses Chrome's install prompt when available,
// otherwise it shows how to install from the browser menu.
let deferredInstallPrompt = null;
function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}
function updateInstallBtn() {
  const b = document.getElementById('installBtn');
  if (b) b.classList.toggle('hidden', isStandalone());
}
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  updateInstallBtn();
});
window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  updateInstallBtn();
});
async function installApp() {
  if (deferredInstallPrompt) {
    const p = deferredInstallPrompt;
    deferredInstallPrompt = null;
    p.prompt();
    try { const choice = await p.userChoice; if (choice && choice.outcome === 'accepted') updateInstallBtn(); } catch (_) {}
    return;
  }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  showModal(`<h3>${esc(t('installTitle'))}</h3><p>${esc(ios ? t('installHowIos') : t('installHow'))}</p><div class="row"><button type="button" onclick="closeModal()">OK</button></div>`);
}
function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('/sw.js').then((reg) => {
    // Check for an update on every load so a new deploy replaces the old shell.
    if (reg && typeof reg.update === 'function') reg.update().catch(() => {});
  }).catch(() => {});
}
