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
    tileRecharge: 'Mobile Recharge', tileCashout: 'Cash Out', tileCampaign: 'Campaign', tileAbout: 'App About', tileDownline: 'Downline',
    banner1Title: 'Daily 1% commission',
    banner1Sub: 'Earn 1% every day on your wallet balance — plus an instant 1% bonus on every approved deposit.',
    banner2Title: 'Refer & earn ৳20',
    banner2Sub: 'Share your referral link — when your friend registers and is approved, you get ৳20.',
    navHome: 'Home', navHistory: 'History', navHelpline: 'Helpline', navProfile: 'Profile',
    viewBalance: 'View Balance', forgotPin: 'Forgot PIN?', helpline: 'Helpline', back: 'Back',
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
    tileRecharge: 'মোবাইল রিচার্জ', tileCashout: 'ক্যাশ আউট', tileCampaign: 'Campaign', tileAbout: 'App About', tileDownline: 'ডাউনলাইন',
    banner1Title: 'দৈনিক ১% কমিশন',
    banner1Sub: 'ব্যালেন্সে প্রতিদিন ১% কমিশন পান — সাথে প্রতিটি জমায় সাথে সাথে ১% বোনাস।',
    banner2Title: 'রেফার করুন, ৳২০ পান',
    banner2Sub: 'রেফারেল লিংক শেয়ার করুন — বন্ধু একাউন্ট খুলে approve হলে আপনিই পাবেন ৳২০।',
    navHome: 'হোম', navHistory: 'হিস্টোরি', navHelpline: 'হেল্পলাইন', navProfile: 'প্রোফাইল',
    viewBalance: 'ব্যালেন্স দেখুন', forgotPin: 'PIN ভুলে গেছেন?', helpline: 'হেল্পলাইন', back: 'ফিরে যান',
  },
};
let LANG = localStorage.getItem('dkt_lang') || 'en';
let ME = null, OFFERS = [], PUB = null, OFFER_FILTER = 'all', OV = null;
const SERVICE_TYPES = { recharge: ['recharge'], internet: ['internet'], drive: ['drive'], bill: [], banking: [], addmoney: [] };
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
  // v1.6 A-to-Z: the ticker text comes from the server (admin-editable
  // in Settings); the built-in text is only a fallback.
  const txt = (PUB && PUB.ticker) ? PUB.ticker[LANG] || PUB.ticker.en : t('ticker');
  el.innerHTML = `<span>${esc(txt)}</span><span>${esc(txt)}</span>`;
}
// v1.6.1: home banners come from the DB (admin uploads them in the Admin
// Panel). One banner shows at a time in a horizontal sliding carousel:
// the banners sit side by side in a strip and it slides to the next one
// every 4 seconds, with dots below (tap a dot or swipe to jump). Until
// the admin uploads any, the two built-in text banners show.
let BANNER_IDX = 0, BANNER_TIMER = null;
function renderBanners() {
  const box = document.getElementById('bannersBox');
  if (!box) return;
  const list = (PUB && PUB.banners) || [];
  if (BANNER_TIMER) { clearInterval(BANNER_TIMER); BANNER_TIMER = null; }
  if (!list.length) {
    const r = PUB?.rules || {};
    const daily = (r.daily_commission || '1%').replace('%', '');
    const inst = (r.instant_bonus || '1%').replace('%', '');
    const ref = r.referral_bonus ?? 20;
    box.innerHTML = `<button class="banner b1" onclick="tileAddMoney()"><h3>${LANG === 'bn' ? 'দৈনিক ' + daily + '% কমিশন' : 'Daily ' + daily + '% commission'}</h3><p>${LANG === 'bn' ? 'ব্যালেন্সে প্রতিদিন ' + daily + '% কমিশন পান — সাথে প্রতিটি জমায় সাথে সাথে ' + inst + '% বোনাস।' : 'Earn ' + daily + '% every day on your wallet balance — plus an instant ' + inst + '% bonus on every approved deposit.'}</p></button>
      <button class="banner b2" onclick="tileReferral()"><h3>${LANG === 'bn' ? 'রেফার করুন, ৳' + ref + ' পান' : 'Refer & earn ৳' + ref}</h3><p>${LANG === 'bn' ? 'রেফারেল লিংক শেয়ার করুন — বন্ধু একাউন্ট খুলে approve হলে আপনিই পাবেন ৳' + ref + '।' : 'Share your referral link — when your friend registers and is approved, you get ৳' + ref + '.'}</p></button>`;
    return;
  }
  BANNER_IDX = 0;
  box.innerHTML = `<div class="bcar"><div class="btrack" id="btrack">${list.map((b) => `<button class="imgbanner" onclick="openSpecialOffers()" title="${esc(b.title)}"><img src="${b.image}" alt="${esc(b.title)}" draggable="false"></button>`).join('')}</div><div class="bdots" id="bdots">${list.map((_, i) => `<button type="button" aria-label="Banner ${i + 1}" onclick="bannerGo(${i})"></button>`).join('')}</div></div>`;
  bindBannerSwipe();
  bannerGo(0);
}
// v1.6.2: carousel controls — slide to banner i (wraps around), highlight
// its dot, and restart the 4-second auto-advance timer.
// FIX (v1.6.2): the old code moved the track by (idx * 100 / N)% — but a
// translateX % is relative to the track's OWN width, and the track is a
// block div exactly one slide wide (each slide is flex 0 0 100% of it), so
// each step moved only 1/N of a slide: slides 1-2 were the only ones ever
// visible and slides 3-5 never entered the viewport. One full slide per
// step is translateX(-idx * 100)% of the track width.
function bannerGo(i) {
  const list = (PUB && PUB.banners) || [];
  if (!list.length) return;
  BANNER_IDX = ((i % list.length) + list.length) % list.length;
  const track = document.getElementById('btrack');
  if (track) track.style.transform = 'translateX(-' + (BANNER_IDX * 100) + '%)';
  document.querySelectorAll('#bdots button').forEach((d, j) => d.classList.toggle('on', j === BANNER_IDX));
  if (BANNER_TIMER) { clearInterval(BANNER_TIMER); BANNER_TIMER = null; }
  if (list.length > 1) BANNER_TIMER = setInterval(() => bannerGo(BANNER_IDX + 1), 4000);
}
// v1.6.1: finger swipe on the banner strip moves to the next/previous banner.
function bindBannerSwipe() {
  const car = document.querySelector('.bcar');
  if (!car) return;
  let x0 = null;
  car.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  car.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 40) bannerGo(BANNER_IDX + (dx < 0 ? 1 : -1));
  }, { passive: true });
}
// v1.4: menu-tile guards — wallet actions need a login first.
function tileAddMoney() { if (!ME) { openAuth('register'); return; } openDeposit(); }
function tileWithdraw() { if (!ME) { openAuth('register'); return; } openWithdraw(); }
function tileReferral() { if (!ME) { openAuth('register'); return; } openReferral(); }
// v1.6.4: the Downline home tile — opens the downline screen (list +
// create form). Retailer sees only their downline list; House/DGM
// create accounts from their own balance; Moderator/Admin free.
function tileDownline() { if (!ME) { openAuth('login'); return; } openDownline(); }
// v1.4: bottom navigation — exactly Home / History / Helpline / Profile.
function setBottomNav(active) {
  ['bnHome', 'bnHistory', 'bnHelpline', 'bnProfile'].forEach((id) => document.getElementById(id).classList.toggle('on', id === active));
}
function navHome() { if (SCREEN) { closeScreen(); return; } setBottomNav('bnHome'); window.scrollTo({ top: 0, behavior: 'smooth' }); }
function openHistory() {
  if (SCREEN) closeScreen();
  setBottomNav('bnHistory');
  if (!ME) { openAuth('register'); return; }
  scrollToId('wallet'); loadWallet();
}
// v1.6.3: full screens — Campaign / About / Helpline open as full screens
// (appbar + Back) instead of pop-up modals, like the demo. The home,
// wallet and admin sections hide while a screen is open; the bottom nav
// stays visible. The EN/BN toggle re-renders the open screen via
// rerenderScreen(), so the toggle actually translates these screens.
let SCREEN = null; // 'campaign' | 'about' | 'helpline' | null
let HL_MSGS = null; // cached helpline messages (shown instantly on re-open)
function showScreen(name, title, html) {
  SCREEN = name;
  closeModal();
  document.getElementById('home').classList.add('hidden');
  document.getElementById('wallet').classList.add('hidden');
  document.getElementById('admin').classList.add('hidden');
  document.getElementById('screenTitle').textContent = title;
  document.getElementById('screenBody').innerHTML = html;
  document.getElementById('screenView').classList.remove('hidden');
  window.scrollTo({ top: 0 });
}
function closeScreen() {
  SCREEN = null;
  document.getElementById('screenView').classList.add('hidden');
  document.getElementById('home').classList.remove('hidden');
  if (ME) document.getElementById('wallet').classList.remove('hidden');
  if (ME && (ME.role === 'admin' || ME.role === 'moderator')) document.getElementById('admin').classList.remove('hidden');
  setBottomNav('bnHome');
  window.scrollTo({ top: 0 });
}
function rerenderScreen() {
  if (SCREEN === 'campaign') openCampaign();
  else if (SCREEN === 'about') openAbout();
  else if (SCREEN === 'helpline') openHelpline();
}
// v1.6.3: full screen (appbar + Back) like the demo. The screen opens
// IMMEDIATELY and the messages load in the background — the old modal
// waited for the /api/helpline call before opening anything, so on a
// slow/cold server the Helpline button felt dead for seconds. Adds the
// demo's welcome message (when the chat is empty) and an "আজ" date label.
// The login gate, real server-saved chat, timestamps and the Admin Panel
// Helpline view are unchanged.
async function openHelpline() {
  setBottomNav('bnHelpline');
  const phone = PUB?.contact_phone || '01833990407';
  if (!ME) {
    showScreen('helpline', t('helpline'), `
    <p class="muted">${LANG === 'bn' ? 'চ্যাট করতে লগইন করুন, অথবা সরাসরি যোগাযোগ করুন:' : 'Log in to chat, or contact us directly:'}</p>
    <p><b>${LANG === 'bn' ? 'ফোন:' : 'Phone:'}</b> <a href="tel:${esc(phone)}">${esc(phone)}</a></p>
    <p><b>WhatsApp:</b> <a href="https://wa.me/880${esc(phone.slice(1))}" target="_blank" rel="noopener">${esc(phone)}</a></p>
    <p><b>Email:</b> <a href="mailto:amilih933@gmail.com">amilih933@gmail.com</a></p>
    <div class="row"><a class="btn" href="tel:${esc(phone)}">${LANG === 'bn' ? 'কল করুন' : 'Call now'}</a><button class="ghost" onclick="closeScreen();openAuth('login')">${t('login')}</button></div>`);
    return;
  }
  // Open instantly (cached messages, or a loading line), then refresh.
  showScreen('helpline', t('helpline'), helplineChatHTML(HL_MSGS || [], !HL_MSGS));
  try {
    const msgs = await api('/api/helpline');
    HL_MSGS = msgs;
    if (SCREEN !== 'helpline') return;
    const log = document.getElementById('chatLog');
    if (log) { log.innerHTML = helplineChatInner(msgs); log.scrollTop = log.scrollHeight; }
  } catch (e) { console.error(e); }
}
function helplineChatInner(msgs) {
  const dateLabel = `<div class="chatdate">${LANG === 'bn' ? 'আজ' : 'Today'}</div>`;
  if (!msgs.length) {
    return dateLabel + `<div class="chatmsg them">${LANG === 'bn' ? 'আসসালামু আলাইকুম! আমি Digital Recharge Support। আপনার সমস্যাটি লিখুন — অ্যাডমিন ২৪ ঘণ্টার মধ্যে উত্তর দেবেন।' : 'Assalamu alaikum! This is Digital Recharge Support. Tell us your problem — the admin will reply within 24 hours.'}</div><p class="muted">${LANG === 'bn' ? 'অ্যাডমিনকে মেসেজ লিখুন — উত্তর এখানেই আসবে।' : 'Write a message to the admin — the reply comes here.'}</p>`;
  }
  return dateLabel + msgs.map((m) => `<div class="chatmsg ${m.sender === 'user' ? 'me' : 'them'}">${esc(m.message)}<br><span style="font-size:11px;opacity:.7">${dt(m.created_at)}</span></div>`).join('');
}
function helplineChatHTML(msgs, loading) {
  const phone = PUB?.contact_phone || '01833990407';
  return `<div class="chatlog" id="chatLog">${loading ? `<p class="muted">${LANG === 'bn' ? 'মেসেজ লোড হচ্ছে…' : 'Loading messages…'}</p>` : helplineChatInner(msgs)}</div>
    <form onsubmit="sendHelpline(event)">
      <input name="message" required maxlength="2000" placeholder="${LANG === 'bn' ? 'মেসেজ লিখুন...' : 'Write a message...'}">
      <div class="row" style="margin-top:8px"><button type="submit">${LANG === 'bn' ? 'পাঠান' : 'Send'}</button></div>
      <p class="muted" id="hlErr"></p></form>
    <p class="muted">${LANG === 'bn' ? 'ফোন:' : 'Phone:'} <a href="tel:${esc(phone)}">${esc(phone)}</a> · <a href="mailto:amilih933@gmail.com">amilih933@gmail.com</a></p>`;
}
async function sendHelpline(e) {
  e.preventDefault();
  const f = new FormData(e.target);
  setBusy(e.target, true);
  try {
    await api('/api/helpline', { method: 'POST', body: JSON.stringify({ message: f.get('message') }) });
    HL_MSGS = null; // refetch so the new message shows
    openHelpline();
  } catch (err) { setBusy(e.target, false); showFormErr('hlErr', err); }
}
// v1.6: Profile screen, Top Service style — header প্রোফাইল, user card
// (photo, name, phone, edit), menu: photo, KYC, referral, helpline,
// PIN reset, sign out. Bottom nav unchanged.
function openProfile() {
  setBottomNav('bnProfile');
  if (!ME) { openAuth('login'); return; }
  const kyc = ME.kyc_status || 'none';
  const kycLabel = kyc === 'approved' ? (LANG === 'bn' ? 'যাচাই হয়েছে ✓' : 'Verified ✓') : kyc === 'pending' ? (LANG === 'bn' ? 'যাচাই বাকি…' : 'Pending…') : kyc === 'rejected' ? (LANG === 'bn' ? 'বাতিল হয়েছে' : 'Rejected') : (LANG === 'bn' ? 'যাচাই হয়নি' : 'Not verified');
  const photo = ME.profile_photo ? `<img src="${ME.profile_photo}" alt="profile photo">` : `<img src="/logo.png" alt="Digital Recharge logo" style="object-fit:contain;padding:6px">`;
  showModal(`<div class="authhead"><img src="/logo.png" alt="Digital Recharge logo"><h3>${LANG === 'bn' ? 'প্রোফাইল' : 'Profile'}</h3></div>
    <div class="profilecard">${photo}
      <div><b style="font-size:17px">${esc(ME.name)}</b><br><span class="muted">${esc(ME.phone || ME.email || '')}</span><br><span class="badge">${esc((ME.role || '').toUpperCase())}</span> <span class="muted">${LANG === 'bn' ? 'ব্যালেন্স:' : 'Balance:'} ${tk(ME.balance || 0)}</span></div>
      <button class="small ghost" style="margin-left:auto" onclick="openProfilePhoto()" title="${LANG === 'bn' ? 'ছবি বদলান' : 'Change photo'}">✎</button>
    </div>
    <div class="menulist">
      <button onclick="openProfilePhoto()"><span>${LANG === 'bn' ? 'প্রোফাইল ছবি' : 'Profile photo'}</span><span class="chev">›</span></button>
      <button onclick="openKyc()"><span>${LANG === 'bn' ? 'Kyc যাচাই' : 'KYC verification'}</span><span class="chev">${esc(kycLabel)} ›</span></button>
      <button onclick="closeModal();openReferral()"><span>${LANG === 'bn' ? 'রেফারাল' : 'Referral'}</span><span class="chev">›</span></button>
      <button onclick="closeModal();openHelpline()"><span>${t('helpline')}</span><span class="chev">›</span></button>
      <button onclick="openPinReset()"><span>${LANG === 'bn' ? 'পিন রিসেট' : 'PIN reset'}</span><span class="chev">›</span></button>
    </div>
    ${['retailer', 'dgm'].includes(ME.role) ? '<div id="upgBox" style="margin-top:14px"></div>' : ''}
    <div class="row" style="margin-top:14px"><button class="danger" onclick="logout()">${t('logout')}</button><button class="ghost" onclick="closeModal()">Close</button></div>`);
  if (['retailer', 'dgm'].includes(ME.role)) loadUpgradeBox();
}
// v1.6.4: level upgrade — fixed fee by TARGET level (to DGM Tk99, to
// House Tk199). The fee must sit in the user's own balance; it is
// deducted only when an admin/moderator approves. House sees no
// upgrade option (this box is not rendered for them).
const UPGRADE_FEES = { dgm: 99, house: 199 };
async function loadUpgradeBox() {
  const box = document.getElementById('upgBox');
  if (!box) return;
  try {
    const reqs = await api('/api/level-upgrade');
    const pending = reqs.find((r) => r.status === 'pending');
    const last = reqs[0];
    if (pending) {
      box.innerHTML = `<h3>${LANG === 'bn' ? 'লেভেল আপডেট' : 'Level upgrade'}</h3><p class="muted">${LANG === 'bn' ? 'অনুরোধ পাঠানো হয়েছে — অ্যাডমিন/মডারেটর যাচাই করছেন।' : 'Request sent — an admin/moderator is verifying it.'}<br>${esc((pending.from_level || '').toUpperCase())} → ${esc((pending.to_level || '').toUpperCase())} — ৳${pending.fee}<br>${LANG === 'bn' ? 'অনুমোদন হলেই তোমার ব্যালেন্স থেকে টাকা কাটবে।' : 'The fee is deducted from your balance only on approval.'}</p>`;
      return;
    }
    const targets = ME.role === 'retailer' ? ['dgm', 'house'] : ['house'];
    const bal = Number(ME.balance || 0);
    box.innerHTML = `<h3>${LANG === 'bn' ? 'লেভেল আপডেট' : 'Level upgrade'}</h3>
      ${last && last.status === 'rejected' ? `<p class="muted">${LANG === 'bn' ? 'আগের অনুরোধ বাতিল হয়েছে — আবার চেষ্টা করতে পারো।' : 'Your last request was rejected — you can try again.'}</p>` : ''}
      <p class="muted">${LANG === 'bn' ? 'তোমার বর্তমান লেভেল: ' : 'Your current level: '}<b>${esc((ME.role || '').toUpperCase())}</b> · ${LANG === 'bn' ? 'ব্যালেন্স: ' : 'Balance: '}${tk(bal)}</p>
      ${targets.map((to) => { const fee = UPGRADE_FEES[to]; const ok = bal >= fee; return `<div class="row" style="margin-top:8px"><button ${ok ? '' : 'disabled'} onclick="requestLevelUpgrade('${to}')">${LANG === 'bn' ? to.toUpperCase() + '-এ আপডেট করুন — ৳' + fee : 'Upgrade to ' + to.toUpperCase() + ' — Tk' + fee}</button>${ok ? '' : `<span class="muted">${LANG === 'bn' ? 'ব্যালেন্সে ৳' + fee + ' থাকতে হবে।' : 'You need Tk' + fee + ' in your balance.'}</span>`}</div>`; }).join('')}
      <p class="muted">${LANG === 'bn' ? 'অ্যাডমিন বা মডারেটর যাচাই করে অনুমোদন দিলে তবেই তোমার ব্যালেন্স থেকে টাকা কাটবে আর লেভেল বদলাবে।' : 'The fee is deducted and your level changes only after an admin or moderator verifies and approves it.'}</p>`;
  } catch (err) { box.innerHTML = `<p class="muted">${esc(err.message || 'Error')}</p>`; }
}
function requestLevelUpgrade(toLevel) {
  const fee = UPGRADE_FEES[toLevel];
  confirmDlg((LANG === 'bn' ? toLevel.toUpperCase() + '-এ আপডেটের অনুরোধ পাঠাবে? ফি ৳' + fee + ' — অ্যাডমিন/মডারেটর অনুমোদন দিলে তোমার ব্যালেন্স থেকে কাটবে।' : 'Send an upgrade request to ' + toLevel.toUpperCase() + '? Fee Tk' + fee + ' — deducted from your balance only after an admin/moderator approves.'), LANG === 'bn' ? 'অনুরোধ পাঠান' : 'Send request', async () => {
    try {
      await api('/api/level-upgrade', { method: 'POST', body: JSON.stringify({ to_level: toLevel }) });
      alert(LANG === 'bn' ? 'অনুরোধ পাঠানো হয়েছে! অ্যাডমিন/মডারেটর যাচাই করে অনুমোদন দেবেন।' : 'Request sent! An admin/moderator will verify and approve it.');
      loadUpgradeBox();
    } catch (err) { alert(err.message || 'Error'); }
  });
}
function openProfilePhoto() {
  showModal(`<h3>${LANG === 'bn' ? 'প্রোফাইল ছবি' : 'Profile photo'}</h3>
    <form onsubmit="doProfilePhoto(event)">
      <label>${LANG === 'bn' ? 'ছবি বাছুন (৬০০ KB এর কম)' : 'Choose a photo (under 600 KB)'}</label>
      <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required>
      <div class="row" style="margin-top:12px"><button type="submit">${LANG === 'bn' ? 'আপলোড করুন' : 'Upload'}</button><button type="button" class="ghost" onclick="closeModal();openProfile()">Cancel</button></div>
      <p class="muted" id="ppErr"></p></form>`);
}
async function doProfilePhoto(e) {
  e.preventDefault();
  const f = new FormData(e.target);
  setBusy(e.target, true);
  try {
    const img = await readPhotoFile(e.target.photo);
    await api('/api/me/photo', { method: 'POST', body: JSON.stringify({ image: img }) });
    ME = (await api('/api/me')).user;
    closeModal(); openProfile();
  } catch (err) { setBusy(e.target, false); showFormErr('ppErr', err); }
}
function openKyc() {
  const kyc = ME.kyc_status || 'none';
  if (kyc === 'approved') { alert(LANG === 'bn' ? 'আপনার KYC যাচাই হয়ে গেছে।' : 'Your KYC is already verified.'); return; }
  if (kyc === 'pending') { alert(LANG === 'bn' ? 'আপনার KYC যাচাই বাকি আছে — অ্যাডমিন দেখছেন।' : 'Your KYC is pending review.'); return; }
  showModal(`<h3>${LANG === 'bn' ? 'Kyc যাচাই' : 'KYC verification'}</h3>
    <form onsubmit="doKyc(event)">
      <label>${LANG === 'bn' ? 'NID নম্বর' : 'NID number'}</label>
      <input name="nid" required pattern="[0-9]{10,17}" inputmode="numeric" placeholder="10–17 digits">
      <label>${LANG === 'bn' ? 'NID-এর ছবি (ঐচ্ছিক, ৬০০ KB এর কম)' : 'NID photo (optional, under 600 KB)'}</label>
      <input name="photo" type="file" accept="image/jpeg,image/png,image/webp">
      <div class="row" style="margin-top:12px"><button type="submit">${LANG === 'bn' ? 'জমা দিন' : 'Submit'}</button><button type="button" class="ghost" onclick="closeModal();openProfile()">Cancel</button></div>
      <p class="muted" id="kycErr"></p></form>`);
}
async function doKyc(e) {
  e.preventDefault();
  const f = new FormData(e.target);
  setBusy(e.target, true);
  try {
    const photo = await readPhotoFile(e.target.photo);
    await api('/api/kyc', { method: 'POST', body: JSON.stringify({ nid: f.get('nid'), photo }) });
    ME = (await api('/api/me')).user;
    closeModal(); alert(LANG === 'bn' ? 'KYC জমা হয়েছে — অ্যাডমিন যাচাই করবেন।' : 'KYC submitted — the admin will verify it.'); openProfile();
  } catch (err) { setBusy(e.target, false); showFormErr('kycErr', err); }
}
function openPinReset() {
  showModal(`<h3>${LANG === 'bn' ? 'পিন রিসেট' : 'PIN reset'}</h3>
    <form onsubmit="doPinReset(event)">
      <label>${LANG === 'bn' ? 'পুরনো PIN' : 'Old PIN'}</label>
      <input name="old_pin" required pattern="\\d{4}" maxlength="4" inputmode="numeric" type="password">
      <label>${LANG === 'bn' ? 'নতুন PIN (৪ সংখ্যা)' : 'New PIN (4 digits)'}</label>
      <input name="new_pin" required pattern="\\d{4}" maxlength="4" inputmode="numeric" type="password">
      <div class="row" style="margin-top:12px"><button type="submit">${LANG === 'bn' ? 'PIN বদলান' : 'Change PIN'}</button><button type="button" class="ghost" onclick="closeModal();openProfile()">Cancel</button></div>
      <p class="muted" id="prErr"></p></form>`);
}
async function doPinReset(e) {
  e.preventDefault();
  const f = new FormData(e.target);
  setBusy(e.target, true);
  try {
    await api('/api/me/pin-reset', { method: 'POST', body: JSON.stringify({ old_pin: f.get('old_pin'), new_pin: f.get('new_pin') }) });
    closeModal(); alert(LANG === 'bn' ? 'PIN বদলে গেছে।' : 'PIN changed.');
  } catch (err) { setBusy(e.target, false); showFormErr('prErr', err); }
}
// v1.4: Campaign — current offers + our ongoing commission campaigns.
// v1.6: the numbers come from the server rules (admin-editable).
// v1.6.3: full screen (appbar + Back) like the demo, Bengali-first with
// a working EN/BN toggle. The Refer card shows the user's REAL referral
// code from /api/referral (never a hardcoded demo code) with a
// Copy button. The full 168-offer list stays in Special Offers —
// Campaign only links to it with "সব অফার দেখুন".
async function openCampaign() {
  setBottomNav('');
  const r = PUB?.rules || {};
  const daily = r.daily_commission || '1%';
  const inst = (r.instant_bonus || '1% on every approved deposit').replace(' on every approved deposit', '');
  const ref = r.referral_bonus ?? 20;
  showScreen('campaign', t('tileCampaign'), `
    <p class="muted">${LANG === 'bn' ? 'চলমান ক্যাম্পেইন:' : 'Ongoing campaigns:'}</p>
    <div class="card" style="margin-bottom:10px"><h3>${LANG === 'bn' ? 'রেফার করুন, ৳' + ref + ' পান' : 'Refer & earn ৳' + ref}</h3><p>${LANG === 'bn' ? 'আপনার রেফারেল লিংক দিয়ে কেউ একাউন্ট খুলে approve হলে আপনিই পাবেন ৳' + ref + '।' : 'If someone registers via your referral link and gets approved, you get ৳' + ref + '.'}</p><div id="refCodeBox">${ME ? `<p class="muted">${LANG === 'bn' ? 'তোমার রেফারেল কোড লোড হচ্ছে…' : 'Loading your referral code…'}</p>` : `<p class="muted">${LANG === 'bn' ? 'লগইন করলে তোমার রেফারেল লিংক দেখাবে।' : 'Log in to see your referral link.'}</p><button class="ghost" onclick="closeScreen();openAuth('login')">${t('login')}</button>`}</div></div>
    <div class="card" style="margin-bottom:10px"><h3>${LANG === 'bn' ? 'দৈনিক ' + daily + ' কমিশন' : 'Daily ' + daily + ' commission'}</h3><p>${LANG === 'bn' ? 'ব্যালেন্সে প্রতিদিন ' + daily + ' কমিশন — ৳১০০০ থাকলে দিনে ৳১০, মাসে ৳৩০০। প্রতিটি জমায় সাথে সাথে ' + inst + ' বোনাস। রেফারেল বোনাসের টাকায় দৈনিক কমিশন হয় না।' : 'Earn ' + daily + ' every day on your wallet balance — Tk1000 earns Tk10/day, Tk300/month. Plus an instant ' + inst + ' bonus on every approved deposit. Referral bonus money earns no daily commission.'}</p></div>
    <div class="row" style="margin-top:12px"><button onclick="closeScreen();openSpecialOffers()">${LANG === 'bn' ? 'সব অফার দেখুন' : 'See all offers'}</button></div>`);
  if (!ME) return;
  try {
    const j = await api('/api/referral');
    if (SCREEN !== 'campaign') return;
    const box = document.getElementById('refCodeBox');
    if (!box) return;
    const link = location.origin + '/?ref=' + j.referral_code;
    box.innerHTML = `<p>${LANG === 'bn' ? 'তোমার রেফারেল কোড:' : 'Your referral code:'} <b>${esc(j.referral_code)}</b></p><p class="muted" style="word-break:break-all">${esc(link)}</p><button class="ghost" id="copyRefBtn" onclick="copyReferralLink('${esc(j.referral_code)}',this)">${LANG === 'bn' ? 'রেফার লিংক কপি করুন' : 'Copy referral link'}</button>`;
  } catch (e) { console.error(e); }
}
function copyReferralLink(code, btn) {
  const link = location.origin + '/?ref=' + code;
  const done = () => { if (btn) btn.textContent = LANG === 'bn' ? 'কপি হয়েছে ✓' : 'Copied ✓'; };
  if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(link).then(done).catch(() => fallbackCopy(link, done)); }
  else fallbackCopy(link, done);
}
function fallbackCopy(text, done) {
  const ta = document.createElement('textarea');
  ta.value = text; document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); } catch (_) {}
  document.body.removeChild(ta); done();
}
// v1.4: App About — name, version, contact, payment info.
// v1.4.1: the admin-editable "How it works" notice lives here now
// (it used to be a section on the home page).
// v1.6: version 1.6.2; the About text, contact and payment numbers come
// from the server (admin-editable in Settings).
// v1.6.3: full screen (appbar + Back) like the demo, Bengali-first with
// a working EN/BN toggle; version 1.6.3. Adds the demo's Bengali
// greeting intro and a "24 hours service" line. The About text and the
// How-it-works notice still come from the server (admin-editable) —
// they are never replaced by hardcoded text. Tiered level fees
// (RETAILER ৳199 / DGM ৳249 / HOUSE ৳299) live in that server notice,
// never a flat ৳299.
// v1.6.4: version 1.6.4; the server About now includes the demo's
// intro + rules 1-4 (no flat-299 rule). openAbout waits for PUB when
// it is not loaded yet — rendering before /api/public returns used to
// show "No notice yet." on a cold load. The About text renders its
// line breaks (the rules list needs them).
async function openAbout() {
  setBottomNav('');
  if (!PUB) {
    showScreen('about', t('tileAbout'), `<p class="muted">${LANG === 'bn' ? 'লোড হচ্ছে…' : 'Loading…'}</p>`);
    try { await loadPublic(); } catch (e) { console.error(e); }
    if (SCREEN !== 'about') return;
  }
  const notice = PUB?.notice ? (LANG === 'bn' ? PUB.notice.bn : PUB.notice.en) : '';
  const about = PUB?.about ? (LANG === 'bn' ? PUB.about.bn : PUB.about.en) : (LANG === 'bn' ? 'মোবাইল রিচার্জ, ইন্টারনেট প্যাক, ড্রাইভ অফার ও বিল পেমেন্ট — সব এক জায়গায়।' : 'Mobile recharge, internet packs, drive offers and bill payment — all in one place.');
  const phone = PUB?.contact_phone || '01833990407';
  const pay = PUB?.payment_number || '01833990497';
  showScreen('about', t('tileAbout'), `
    <p>${LANG === 'bn' ? 'আসসালামু আলাইকুম! Digital Recharge-এ স্বাগতম।' : 'Assalamu alaikum! Welcome to Digital Recharge.'}</p>
    <p class="muted" style="text-align:center">${LANG === 'bn' ? 'টেলিকম রিচার্জ ও অফার — সংস্করণ ১.৬.৪' : 'Telecom Recharge & Offers — version 1.6.4'}</p>
    <p>${esc(about).replace(/\n/g, '<br>')}</p>
    <h3 style="margin-top:14px">${t('rulesTitle')}</h3>
    <div class="notice">${notice ? esc(notice).replace(/\n/g, '<br>') : (LANG === 'bn' ? 'নোটিশ এখনো দেওয়া হয়নি।' : 'No notice yet.')}</div>
    <p><b>${LANG === 'bn' ? 'যোগাযোগ:' : 'Contact:'}</b> <a href="tel:${esc(phone)}">${esc(phone)}</a> · <a href="mailto:amilih933@gmail.com">amilih933@gmail.com</a></p>
    <p><b>${LANG === 'bn' ? 'পেমেন্ট (bKash/Nagad):' : 'Payment (bKash/Nagad):'}</b> ${esc(pay)}</p>
    <p class="muted">${LANG === 'bn' ? 'সেবা চালু থাকে প্রতিদিন ২৪ ঘণ্টা।' : 'Service available 24 hours, every day.'}</p>
    <p class="muted">${LANG === 'bn' ? 'ওয়েব অ্যাপ — Play Store-এ নেই। Chrome থেকে Install App চাপলে ফোনে অ্যাপের মতো বসে যাবে।' : 'Web app only — not on the Play Store. Tap Install App in Chrome to add it to your phone like an app.'}</p>`);
}
// v1.4: Forgot PIN — no OTP reset flow; the admin resets it.
function showForgotPin() {
  const phone = PUB?.contact_phone || '01833990407';
  showModal(`<h3>${t('forgotPin')}</h3>
    <p>${LANG === 'bn' ? 'PIN ভুলে গেলে অ্যাডমিনকে জানান — অ্যাডমিন আপনার PIN রিসেট করে দেবেন।' : 'If you forgot your PIN, contact the admin — the admin will reset it for you.'}</p>
    <p><b>${LANG === 'bn' ? 'ফোন:' : 'Phone:'}</b> <a href="tel:${esc(phone)}">${esc(phone)}</a></p>
    <div class="row"><a class="btn" href="tel:${esc(phone)}">${LANG === 'bn' ? 'কল করুন' : 'Call now'}</a><button class="ghost" onclick="closeModal()">Close</button></div>`);
}
const tk = (n) => '৳' + Number(n).toLocaleString('en-US');
const dt = (s) => s ? new Date(s).toLocaleString(LANG === 'bn' ? 'bn-BD' : 'en-GB') : '';
function toggleLang() { LANG = LANG === 'en' ? 'bn' : 'en'; localStorage.setItem('dkt_lang', LANG); applyLang(); renderAll(); rerenderScreen(); }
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

// v1.4.1: the home screen is ONLY header + ticker + 8 tiles + 2 banners +
// bottom nav. The offers list lives INSIDE the "Special offer" tile as a
// modal (same type tabs + cards, with operator logos) — never on the home
// page. Services are reached from the tiles' detail views.
// v1.6.4: the 8th tile is Downline (opens the downline screen).
// v1.6: Packages has 4 tabs — Voice (minute packs), callRate (per-second
// packs), Bundle (combo offers), Internet (GB offers) — plus an operator
// logo row that filters the packs.
let PACK_TAB = 'minute', PACK_OP = 'All';
function openSpecialOffers() {
  showModal(`<div class="authhead"><img src="/logo.png" alt="Digital Recharge logo"><h3>${t('tileSpecial')}</h3></div>
    <p class="muted">${LANG === 'bn' ? 'আকর্ষণীয় ইন্টারনেট, মিনিট ও বান্ডেল অফার — সব অফার ৩০ দিন মেয়াদ।' : 'Attractive internet, minute and bundle offers — all offers valid 30 days.'}</p>
    <div class="tabs" id="mofferTabs"></div>
    <div class="optiles" id="mofferOps" style="margin-bottom:10px"></div>
    <div class="grid" id="mofferGrid"></div>
    <div class="row" style="margin-top:12px"><button class="ghost" onclick="closeModal()">Close</button></div>`);
  renderModalOffers();
}
function renderModalOffers() {
  const tabs = document.getElementById('mofferTabs');
  const ops = document.getElementById('mofferOps');
  const grid = document.getElementById('mofferGrid');
  if (!tabs || !grid) return; // the modal is closed
  const types = [['minute', 'Voice'], ['callrate', 'callRate'], ['combo', 'Bundle'], ['internet', 'Internet']];
  tabs.innerHTML = types.map(([v, l]) =>
    `<button class="${PACK_TAB === v ? 'on' : ''}" onclick="setPackTab('${v}')">${l}</button>`).join('');
  const tabOffers = OFFERS.filter((o) => o.type === PACK_TAB);
  const opList = ['All', ...new Set(tabOffers.map((o) => o.operator))];
  if (!opList.includes(PACK_OP)) PACK_OP = 'All';
  if (ops) ops.innerHTML = opList.map((o) =>
    `<div class="optile ${PACK_OP === o ? 'on' : ''}" onclick="setPackOp('${esc(o)}',this)">${opLogo(o)}<span>${esc(o)}</span></div>`).join('');
  const list = tabOffers.filter((o) => PACK_OP === 'All' || o.operator === PACK_OP);
  grid.innerHTML = list.length ? list.map(offerCard).join('') : `<p class="muted">${LANG === 'bn' ? 'এই ধরনের কোনো অফার নেই।' : 'No offers in this category.'}</p>`;
}
function setPackTab(v) { PACK_TAB = v; PACK_OP = 'All'; renderModalOffers(); }
function setPackOp(v, el) { PACK_OP = v; const box = document.getElementById('mofferOps'); if (box) box.querySelectorAll('.optile').forEach((d) => d.classList.toggle('on', d === el)); renderModalOffers(); }
function setFilter(v) { OFFER_FILTER = v; renderModalOffers(); }
function renderAll() { if (ME) loadWallet(); renderBanners(); }

// ---------- v1.2: service detail views ----------
function serviceOffers(key) {
  const types = SERVICE_TYPES[key];
  if (!types) return OFFERS; // admin-added service: show all offers
  return OFFERS.filter((o) => types.includes(o.type));
}
function offerCard(o) {
  // v1.6: only reseller levels can buy offers — staff (admin/moderator)
  // cannot. CUSTOMER and DEALER levels were removed.
  const BUYER_ROLES = ['retailer', 'dgm', 'house'];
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
        <label>${LANG === 'bn' ? 'এমাউন্ট (৳) — কমপক্ষে ৳২০' : 'Amount (Tk) — minimum Tk20'}</label>
        <input name="amount" type="number" min="20" max="1000000" required placeholder="e.g. 100">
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
  const fees = PUB?.rules?.level_fees || { retailer: 199, dgm: 249, house: 299 };
  const feeNote = (lvl) => (LANG === 'bn'
    ? 'এই নম্বরে ৳' + fees[lvl] + ' Send Money করুন, তারপর TrxID দিন। অ্যাডমিন দেখে একাউন্ট approve করবেন। ফি ওয়ালেট ব্যালেন্স নয়।'
    : 'Send Tk' + fees[lvl] + ' to this number, then enter the TrxID. The admin approves your account after verifying it. The fee is NOT wallet credit.');
  showModal(`<div class="authhead"><img src="/logo.png" alt="Digital Recharge logo"><h3>Digital Recharge</h3></div>
    <h3 style="text-align:center">${mode === 'login' ? t('login') : t('register')}</h3>
    <form onsubmit="doAuth(event,'${mode}')">
      ${mode === 'register' ? `<label>Name / নাম</label><input name="name" required maxlength="60">` : ''}
      <label>${LANG === 'bn' ? 'ফোন নম্বর বা ইমেইল' : 'Phone number or email'}</label>
      <input name="identifier" required placeholder="01XXXXXXXXX or email">
      <label>PIN (4 digits)</label><input name="pin" required pattern="\\d{4}" maxlength="4" inputmode="numeric" type="password">
      ${mode === 'login' ? `<div class="authlinks"><a href="#" onclick="event.preventDefault();showForgotPin()">${t('forgotPin')}</a><a href="#" onclick="event.preventDefault();openHelpline()">${t('helpline')}</a></div>` : ''}
      ${mode === 'register' ? `<label>Referral code (optional)</label><input name="ref" value="${esc(ref)}" placeholder="e.g. AB12CD">
      <hr><p><b>${LANG === 'bn' ? 'লেভেল বাছুন — একাউন্ট খোলার ফি' : 'Choose your level — account-opening fee'}</b></p>
      <label>${LANG === 'bn' ? 'লেভেল' : 'Level'}</label><select name="level" onchange="document.getElementById('feeNote').textContent=this.value==='retailer'?'${feeNote('retailer')}':this.value==='dgm'?'${feeNote('dgm')}':'${feeNote('house')}'"><option value="retailer" selected>RETAILER — ৳${fees.retailer}</option><option value="dgm">DGM — ৳${fees.dgm}</option><option value="house">HOUSE — ৳${fees.house}</option></select>
      <p class="muted" id="feeNote">${feeNote('retailer')} <b>${esc(PUB?.payment_number || '01833990497')}</b></p>
      <label>${LANG === 'bn' ? 'ফি দিয়েছেন কিভাবে' : 'How you paid the fee'}</label><select name="signup_method"><option>bKash</option><option>Nagad</option></select>
      <label>TrxID (${LANG === 'bn' ? 'লেভেল ফি' : 'level fee'})</label><input name="signup_trxid" required placeholder="e.g. 9HX7K2M4PQ">` : ''}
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
      : { name: f.get('name'), phone: f.get('identifier').includes('@') ? '' : f.get('identifier'), email: f.get('identifier').includes('@') ? f.get('identifier') : '', pin: f.get('pin'), ref: f.get('ref'), level: f.get('level'), signup_method: f.get('signup_method'), signup_trxid: f.get('signup_trxid') };
    const j = await api(mode === 'login' ? '/api/login' : '/api/register', { method: 'POST', body: JSON.stringify(body) });
    if (j.pending) {
      closeModal();
      alert(LANG === 'bn' ? 'একাউন্ট জমা হয়েছে! অ্যাডমিন ৳' + (j.fee ?? '') + ' ফি যাচাই করে approve করলে লগইন করতে পারবেন।' : 'Account submitted! You can log in once the admin approves it after verifying your Tk' + (j.fee ?? '') + ' fee payment.');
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
    document.getElementById('commissionNote').textContent = LANG === 'bn' ? 'দৈনিক কমিশন ' + (PUB?.rules?.daily_commission || '1%') + ' — আজকের কমিশন লগইনে যোগ হয়।' : 'Daily commission ' + (PUB?.rules?.daily_commission || '1%') + ' — credited once a day on login.';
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
  if (!['retailer', 'dgm', 'house'].includes(ME.role)) { alert(LANG === 'bn' ? 'স্টাফ একাউন্ট দিয়ে অফার কেনা যায় না।' : 'Staff accounts cannot buy offers.'); return; }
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
      <p class="muted">${LANG === 'bn' ? 'প্রতিটি জমায় সাথে সাথে ' + (PUB?.rules?.instant_bonus || '1%').replace(' on every approved deposit', '') + ' বোনাস পাবেন।' : 'You get an instant ' + (PUB?.rules?.instant_bonus || '1%').replace(' on every approved deposit', '') + ' bonus on every deposit.'}</p>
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
// v1.6: Cash Out — bKash/Nagad method tiles, quick amounts, live
// charge calculation from the server rules (admin-editable).
let WD_METHOD = 'bKash';
function openWithdraw() {
  const r = PUB?.rules || {};
  const minW = r.min_withdraw ?? 500;
  const pct = parseFloat(String(r.withdraw_charge || '5%')) || 5;
  WD_METHOD = 'bKash';
  showModal(`<h3>${t('withdraw')}</h3>
    <form onsubmit="doWithdraw(event)">
      <label>${LANG === 'bn' ? 'কিভাবে টাকা নেবেন' : 'Withdrawal method'}</label>
      <div class="optiles">
        <div class="optile on" onclick="selectPayMethod('bKash',this)"><span class="paybadge" style="background:#d12053">bKash</span><span>bKash</span></div>
        <div class="optile" onclick="selectPayMethod('Nagad',this)"><span class="paybadge" style="background:#f6921e">Nagad</span><span>Nagad</span></div>
      </div>
      <input type="hidden" name="method" id="wdMethod" value="bKash">
      <label>${LANG === 'bn' ? 'যে নম্বরে টাকা পেতে চান' : 'Number to receive money'}</label>
      <input name="number" required placeholder="01XXXXXXXXX" pattern="01[3-9][0-9]{8}">
      <label>Amount (৳) — ${LANG === 'bn' ? 'কমপক্ষে ৳' + minW : 'minimum ৳' + minW}</label>
      <input name="amount" id="wdAmount" type="number" min="${minW}" required oninput="updateWithdrawCalc(${pct})">
      <div class="quickrow">${[500, 1000, 3000, 5000, 10000, 25000, 50000].map((a) => `<button type="button" onclick="setQuickAmount(${a},${pct})">৳${a.toLocaleString('en-US')}</button>`).join('')}</div>
      <p class="muted" id="wdCalc">${LANG === 'bn' ? pct + '% চার্জ কাটবে।' : pct + '% charge will apply.'}</p>
      <div class="row"><button type="submit">Request</button><button type="button" class="ghost" onclick="closeModal()">Cancel</button></div>
      <p class="muted" id="wdErr"></p></form>`);
}
function selectPayMethod(m, el) {
  WD_METHOD = m;
  const hid = document.getElementById('wdMethod');
  if (hid) hid.value = m;
  const box = el && el.parentElement;
  if (box) box.querySelectorAll('.optile').forEach((d) => d.classList.toggle('on', d === el));
}
function setQuickAmount(a, pct) {
  const inp = document.getElementById('wdAmount');
  if (inp) { inp.value = a; updateWithdrawCalc(pct); }
}
function updateWithdrawCalc(pct) {
  const inp = document.getElementById('wdAmount');
  const el = document.getElementById('wdCalc');
  if (!inp || !el) return;
  const amt = Number(inp.value);
  if (!amt || amt <= 0) { el.textContent = (LANG === 'bn' ? pct + '% চার্জ কাটবে।' : pct + '% charge will apply.'); return; }
  const charge = Math.round(amt * pct / 100 * 100) / 100;
  const net = Math.round((amt - charge) * 100) / 100;
  el.textContent = (LANG === 'bn' ? 'চার্জ ৳' + charge + ' — পাবেন ৳' + net : 'Charge ৳' + charge + ' — you receive ৳' + net);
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
    <p class="muted">${LANG === 'bn' ? 'এই লিংক দিয়ে কেউ একাউন্ট খুলে approve হলে আপনি ৳' + j.bonus + ' কমিশন পাবেন। রেফারেল কমিশনের টাকায় দৈনিক কমিশন হয় না।' : 'If someone registers via this link and gets approved, you get a Tk' + j.bonus + ' commission. Referral commission money earns no daily commission.'}</p>
    <p><b>${LANG === 'bn' ? 'তোমার লিংকে যোগ দেওয়া ইউজার:' : 'Users who joined via your link:'}</b> ${j.referrals.length}</p>
    ${j.referrals.map((u) => `<p>${esc(u.name)} — ${esc(u.phone || '')} <span class="muted">${dt(u.created_at)}</span></p>`).join('')}
    <button class="ghost" onclick="closeModal()">Close</button>`);
}

// ---------- v1.6: reseller downline ----------
// My downline = users who joined via my referral link, plus accounts I
// created. House creates DGM/Retailer, DGM creates Retailer, Moderator
// (staff) creates Retailer/DGM/House, Retailer creates none. Any upper
// level can give balance to a lower one. Levels show in BIG CAPITAL
// letters.
// v1.6.4: NO bKash/Nagad + TrxID, NO admin approval. House/DGM pay
// the level fee minus Tk20 from their OWN balance immediately
// (Retailer 199→179, DGM 249→229, House 299→279); Moderator and
// Admin create FREE. The new account is approved at once and the
// money goes to the admin balance. Insufficient balance blocks
// creation. History records who created which account and how much
// was paid.
const LEVEL_RANK = { retailer: 1, dgm: 2, house: 3, admin: 4, moderator: 0 };
// v1.6.4: the exact amount deducted from the creator's own balance
// when they create a downline account at this level (fee minus Tk20;
// Moderator/Admin pay nothing).
function dlCharge(level) {
  const fees = PUB?.rules?.level_fees || { retailer: 199, dgm: 249, house: 299 };
  if (ME.role === 'admin' || ME.role === 'moderator') return 0;
  return Math.max(0, (fees[level] || 0) - 20);
}
function dlChargeText(level) {
  const c = dlCharge(level);
  if (c === 0) return LANG === 'bn' ? 'ফ্রি — কোনো টাকা লাগবে না, একাউন্ট সাথে সাথে চালু হবে।' : 'Free — no fee, the account is active immediately.';
  return LANG === 'bn' ? 'তোমার ব্যালেন্স থেকে ৳' + c + ' কাটবে — একাউন্ট সাথে সাথে চালু হবে, টাকা অ্যাডমিনের কাছে যাবে।' : 'Tk' + c + ' will be deducted from your balance — the account is active immediately, the money goes to the admin.';
}
async function openDownline() {
  const list = await api('/api/downline');
  const canCreate = ['admin', 'house', 'dgm', 'moderator'].includes(ME.role);
  const levels = ME.role === 'admin' || ME.role === 'moderator' ? ['retailer', 'dgm', 'house']
    : ME.role === 'house' ? ['retailer', 'dgm']
    : ME.role === 'dgm' ? ['retailer'] : [];
  const fees = PUB?.rules?.level_fees || { retailer: 199, dgm: 249, house: 299 };
  showModal(`<div class="authhead"><img src="/logo.png" alt="Digital Recharge logo"><h3>${LANG === 'bn' ? 'আমার ডাউনলাইন' : 'My Downline'}</h3></div>
    <p class="muted">${LANG === 'bn' ? 'তোমার লিংকে যোগ দেওয়া ইউজার, আর তুমি যাদের একাউন্ট বানিয়েছো। উপরের লেভেল নিচের লেভেলকে ব্যালেন্স দিতে পারবে।' : 'Users who joined via your link, and accounts you created. An upper level can give balance to a lower level.'}</p>
    ${canCreate ? `<form onsubmit="doCreateDownline(event)">
      <h3>${LANG === 'bn' ? 'নতুন ডাউনলাইন একাউন্ট বানান' : 'Create a downline account'}</h3>
      <label>${LANG === 'bn' ? 'নাম' : 'Name'}</label><input name="name" required maxlength="60">
      <label>${LANG === 'bn' ? 'ফোন নম্বর বা ইমেইল' : 'Phone number or email'}</label><input name="identifier" required placeholder="01XXXXXXXXX or email">
      <label>PIN (4 digits)</label><input name="pin" required pattern="\\d{4}" maxlength="4" inputmode="numeric" type="password">
      <label>${LANG === 'bn' ? 'লেভেল' : 'Level'}</label><select name="level" onchange="document.getElementById('dlCharge').textContent=dlChargeText(this.value)">${levels.map((l) => { const c = dlCharge(l); return `<option value="${l}">${l.toUpperCase()} — ${c === 0 ? (LANG === 'bn' ? 'ফ্রি' : 'Free') : '৳' + c}</option>`; }).join('')}</select>
      <p class="muted" id="dlCharge">${dlChargeText(levels[0])}</p>
      <p class="muted">${LANG === 'bn' ? 'লেভেল ফি-র থেকে ৳২০ কম কাটবে (RETAILER ৳' + fees.retailer + '→৳' + (fees.retailer - 20) + ' / DGM ৳' + fees.dgm + '→৳' + (fees.dgm - 20) + ' / HOUSE ৳' + fees.house + '→৳' + (fees.house - 20) + ')। ব্যালেন্সে টাকা না থাকলে একাউন্ট খোলা যাবে না। হিস্টোরিতে কে কোন একাউন্ট খুলেছে আর কত টাকা দিয়েছে, তা থাকবে।' : 'The level fee minus Tk20 is charged (RETAILER ৳' + fees.retailer + '→৳' + (fees.retailer - 20) + ' / DGM ৳' + fees.dgm + '→৳' + (fees.dgm - 20) + ' / HOUSE ৳' + fees.house + '→৳' + (fees.house - 20) + '). If your balance is too low the account cannot be created. History records who created which account and how much was paid.'}</p>
      <div class="row"><button type="submit">${LANG === 'bn' ? 'একাউন্ট বানান' : 'Create account'}</button></div>
      <p class="muted" id="dlErr"></p></form><hr>` : ''}
    <h3>${LANG === 'bn' ? 'ডাউনলাইন ইউজার' : 'Downline users'} (${list.length})</h3>
    ${list.length ? `<table><tr><th>${LANG === 'bn' ? 'নাম' : 'Name'}</th><th>${LANG === 'bn' ? 'লেভেল' : 'Level'}</th><th>${LANG === 'bn' ? 'ব্যালেন্স' : 'Balance'}</th><th></th></tr>${list.map((u) => `<tr><td>${esc(u.name)}<br><span class="muted">${esc(u.phone || u.email || '')}</span></td><td>${esc((u.role || '').toUpperCase())}</td><td>${tk(u.balance)}</td><td>${(LEVEL_RANK[ME.role] || 0) > (LEVEL_RANK[u.role] ?? 0) ? `<button class="small" onclick="giveBalance(${u.id},'${esc(u.name)}')">Give balance</button>` : ''}</td></tr>`).join('')}</table>` : '<p class="muted">—</p>'}
    <div class="row" style="margin-top:12px"><button class="ghost" onclick="closeModal()">Close</button></div>`);
}
async function doCreateDownline(e) {
  e.preventDefault();
  const f = new FormData(e.target);
  const idf = String(f.get('identifier') || '');
  setBusy(e.target, true);
  try {
    const j = await api('/api/downline', { method: 'POST', body: JSON.stringify({ name: f.get('name'), phone: idf.includes('@') ? '' : idf, email: idf.includes('@') ? idf : '', pin: f.get('pin'), level: f.get('level') }) });
    closeModal(); alert((LANG === 'bn' ? 'ডাউনলাইন একাউন্ট চালু হয়েছে! লেভেল: ' : 'Downline account is active! Level: ') + (j.role || '').toUpperCase() + (j.charged > 0 ? (LANG === 'bn' ? ' — তোমার ব্যালেন্স থেকে ৳' + j.charged + ' কাটা হয়েছে।' : ' — Tk' + j.charged + ' was deducted from your balance.') : (LANG === 'bn' ? ' — কোনো ফি লাগেনি।' : ' — no fee was charged.'))); openDownline(); loadWallet();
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
    document.getElementById('ovFund').textContent = 'Fund IN: ' + tk(ov.fund_in_total ?? ov.fund_total ?? 0);
    document.getElementById('ovFundOut').textContent = 'Fund OUT (payouts): ' + tk(ov.fund_out_total || 0);
    document.getElementById('ovAdminBal').textContent = 'Admin wallet: ' + tk(ov.admin_balance || 0);
    document.getElementById('ovAcc').textContent = 'Pending accounts: ' + (ov.pending_accounts || 0);
    document.getElementById('ovUpg').textContent = 'Level upgrades: ' + (ov.pending_upgrades || 0);
    document.getElementById('adminRoleNote').textContent = ME.role === 'moderator'
      ? (LANG === 'bn' ? 'মডারেটর: জমা/অর্ডার/তোলা অনুমোদন ও অফার পরিচালনা করতে পারবেন। পেমেন্ট নম্বর, সেটিংস, ইউজার ও ব্যালেন্স বদলাতে পারবেন না।' : 'Moderator: you can approve deposits/orders/withdrawals and manage offers. You cannot change the payment number, settings, users or balances.')
      : '';
    document.getElementById('usersTabBtn').style.display = ME.role === 'admin' ? '' : 'none';
    document.getElementById('settingsTabBtn').style.display = ME.role === 'admin' ? '' : 'none';
    document.getElementById('servicesTabBtn').style.display = ME.role === 'admin' ? '' : 'none';
    document.getElementById('bannersTabBtn').style.display = ME.role === 'admin' ? '' : 'none';
    document.getElementById('helplineTabBtn').style.display = '';
    document.getElementById('kycTabBtn').style.display = '';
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
      body.innerHTML = `<h3>Pending accounts (${accs.length}) — level opening fee</h3>` + (accs.length ? `<table><tr><th>User</th><th>Level</th><th>Fee</th><th>TrxID</th><th>Referred by</th><th></th></tr>${accs.map((a) => `<tr><td>${esc(a.name)}<br><span class="muted">${esc(a.phone || a.email || '')}</span></td><td>${esc((a.role || '').toUpperCase())}</td><td>${esc(a.signup_method || '')} — ${tk(a.fee_amount || 0)}</td><td>${esc(a.signup_trxid || '')}</td><td>${esc(a.referrer_name || '—')}</td><td>${ME.role === 'admin' ? `<button class="small" onclick="decideAccount(${a.id},'approve')">Approve</button> <button class="small danger" onclick="decideAccount(${a.id},'reject')">Reject</button>` : '<span class="muted">Admin only</span>'}</td></tr>`).join('')}</table>` : '<p class="muted">—</p>');
    } else if (ADMIN_TAB === 'fund') {
      const f = await api('/api/admin/fund');
      body.innerHTML = `<h3>Fund IN (আসবে) — total ${tk(f.fund_in_total ?? f.total)}</h3><p class="muted">${LANG === 'bn' ? 'অফার বিক্রির টাকা, ডাউনলাইন একাউন্টের ফি ও লেভেল আপডেটের ফি এখানে জমা হয়; বাতিল/ফেরত হলে এখান থেকে কমে।' : 'Offer-sale money, downline account fees and level-upgrade fees are collected here; rejected/refunded orders remove it again.'}</p>`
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
      const [deps, ords, wds, ups] = await Promise.all([api('/api/admin/deposits?status=pending'), api('/api/admin/orders?status=pending'), api('/api/admin/withdrawals?status=pending'), api('/api/admin/level-upgrades?status=pending')]);
      body.innerHTML = `<h3>Deposits (${deps.length})</h3>` + (deps.length ? `<table><tr><th>User</th><th>Method</th><th>Amount</th><th>TrxID</th><th></th></tr>${deps.map((d) => `<tr><td>${esc(d.name)}<br><span class="muted">${esc(d.phone || d.email || '')}</span></td><td>${esc(d.method)}</td><td>${tk(d.amount)}</td><td>${esc(d.trxid)}</td><td><button class="small" onclick="decide('deposits',${d.id},'approve')">Approve</button> <button class="small danger" onclick="decide('deposits',${d.id},'reject')">Reject</button></td></tr>`).join('')}</table>` : '<p class="muted">—</p>')
        + `<h3>Orders (${ords.length})</h3>` + (ords.length ? `<table><tr><th>User</th><th>Offer</th><th>Number</th><th>Price</th><th></th></tr>${ords.map((o) => `<tr><td>${esc(o.name)}</td><td>${esc(o.offer_title)} (${esc(o.operator)})${o.order_kind && o.order_kind !== 'offer' ? `<br><span class="muted">${esc(o.order_kind)}${o.bill_type ? ' · ' + esc(o.bill_type) : ''}${o.bill_month ? ' · ' + esc(o.bill_month) : ''}${o.account_number ? ' · Ac: ' + esc(o.account_number) : ''}</span>` : ''}</td><td>${esc(o.target_number)}</td><td>${tk(o.price)}</td><td>${o.order_kind === 'bill' ? `<button class="small" onclick="viewBill(${o.id})">Bill photo</button> ` : ''}<button class="small" onclick="decide('orders',${o.id},'complete')">Complete</button> <button class="small danger" onclick="decide('orders',${o.id},'reject')">Reject &amp; refund</button></td></tr>`).join('')}</table>` : '<p class="muted">—</p>')
        + `<h3>Withdrawals (${wds.length})</h3>` + (wds.length ? `<table><tr><th>User</th><th>Method</th><th>Amount</th><th>Charge</th><th>Gets</th><th></th></tr>${wds.map((w) => `<tr><td>${esc(w.name)}</td><td>${esc(w.method)} → ${esc(w.number)}</td><td>${tk(w.amount)}</td><td>${tk(w.charge)}</td><td>${tk(w.net)}</td><td><button class="small" onclick="decide('withdrawals',${w.id},'approve')">Approve</button> <button class="small danger" onclick="decide('withdrawals',${w.id},'reject')">Reject &amp; refund</button></td></tr>`).join('')}</table>` : '<p class="muted">—</p>')
        + `<h3>Level upgrades (${ups.length})</h3><p class="muted">${LANG === 'bn' ? 'ফি (DGM ৳৯৯ / HOUSE ৳১৯৯) ইউজারের নিজের ব্যালেন্সে থাকতে হবে — অনুমোদন দিলেই কাটবে, বাতিল করলে কিছুই কাটবে না।' : 'The fee (DGM Tk99 / HOUSE Tk199) must sit in the user’s own balance — deducted only on approval, nothing on rejection.'}</p>` + (ups.length ? `<table><tr><th>User</th><th>Upgrade</th><th>Fee</th><th>Date</th><th></th></tr>${ups.map((u) => `<tr><td>${esc(u.user_name)}<br><span class="muted">${esc(u.user_phone || '')}</span></td><td>${esc((u.from_level || '').toUpperCase())} → ${esc((u.to_level || '').toUpperCase())}</td><td>${tk(u.fee)}</td><td>${dt(u.created_at)}</td><td><button class="small" onclick="decideUpgrade(${u.id},'approve')">Approve</button> <button class="small danger" onclick="decideUpgrade(${u.id},'reject')">Reject</button></td></tr>`).join('')}</table>` : '<p class="muted">—</p>');
    } else if (ADMIN_TAB === 'offers') {
      const offers = await api('/api/admin/offers');
      body.innerHTML = `<button onclick="offerForm()">+ Add Offer</button>
        <table style="margin-top:10px"><tr><th>Operator</th><th>Type</th><th>Title</th><th>Price</th><th>Validity</th><th>Active</th><th></th></tr>
        ${offers.map((o) => `<tr><td>${esc(o.operator)}</td><td>${esc(o.type)}</td><td>${esc(o.title)}</td><td>${tk(o.price)}</td><td>${o.validity_days ? o.validity_days + 'd' : '—'}</td><td>${o.active ? 'Yes' : 'No'}</td><td><button class="small" onclick="offerForm(${o.id})">Edit</button> <button class="small danger" onclick="deleteOffer(${o.id})">Delete</button></td></tr>`).join('')}</table>`;
    } else if (ADMIN_TAB === 'commissions') {
      const cs = await api('/api/admin/commissions');
      const daily = PUB?.rules?.daily_commission || '1%';
      body.innerHTML = (ME.role === 'admin' ? `<button onclick="runCommission()">Run daily commission for all users</button>` : '')
        + `<h3 style="margin-top:14px">Daily commission (${daily})</h3>`
        + (cs.length ? `<table style="margin-top:10px"><tr><th>User</th><th>Date</th><th>Balance before</th><th>Commission</th></tr>${cs.map((c) => `<tr><td>${esc(c.name)}</td><td>${esc(c.commission_date)}</td><td>${tk(c.balance_before)}</td><td>${tk(c.amount)}</td></tr>`).join('')}</table>` : '<p class="muted">—</p>');
    } else if (ADMIN_TAB === 'banners') {
      if (ME.role !== 'admin') { body.innerHTML = '<p>Admin only</p>'; return; }
      const list = await api('/api/admin/banners');
      body.innerHTML = `<button onclick="bannerForm()">+ Add Banner</button>
        <p class="muted" style="margin-top:8px">${LANG === 'bn' ? 'হোম পেজের ব্যানার এখানে বদলাতে পারবেন — ছবি আপলোড করুন, অর্ডার দিন, চালু/বন্ধ করুন। কোনো ব্যানার না থাকলে পুরনো ২টি লেখা-ব্যানার দেখাবে।' : 'Change the home page banners here — upload an image, set the order, turn on/off. With no banners, the two built-in text banners show.'}</p>
        ${list.length ? `<table style="margin-top:10px"><tr><th>Image</th><th>Title</th><th>Order</th><th>Active</th><th></th></tr>${list.map((b) => `<tr><td><img src="${b.image}" alt="" style="max-width:120px;border-radius:8px"></td><td>${esc(b.title)}</td><td>${b.sort_order}</td><td>${b.active ? 'Yes' : 'No'}</td><td><button class="small" onclick="toggleBanner(${b.id},${!b.active})">${b.active ? 'Hide' : 'Show'}</button> <button class="small danger" onclick="deleteBanner(${b.id})">Delete</button></td></tr>`).join('')}</table>` : '<p class="muted">—</p>'}`;
    } else if (ADMIN_TAB === 'helpline') {
      const threads = await api('/api/admin/helpline');
      body.innerHTML = `<h3>Helpline chats (${threads.length})</h3>`
        + (threads.length ? `<table><tr><th>User</th><th>Last message</th><th>Date</th><th></th></tr>${threads.map((x) => `<tr><td>${esc(x.name)}<br><span class="muted">${esc(x.phone || x.email || '')}</span></td><td>${esc(x.last_message || '')}</td><td>${dt(x.last_at)}</td><td><button class="small" onclick="openHelpThread(${x.user_id},'${esc(x.name)}')">Open</button></td></tr>`).join('')}</table>` : '<p class="muted">—</p>');
    } else if (ADMIN_TAB === 'kyc') {
      const list = await api('/api/admin/kyc?status=pending');
      body.innerHTML = `<h3>KYC requests — pending (${list.length})</h3>`
        + (list.length ? list.map((k) => `<div class="card" style="margin-bottom:10px"><p><b>${esc(k.name)}</b> — ${esc(k.phone || k.email || '')} · NID: <b>${esc(k.nid)}</b> · ${dt(k.created_at)}</p>${k.photo ? `<img src="${k.photo}" alt="NID photo" style="max-width:220px;border:1px solid #ddd;border-radius:8px">` : '<p class="muted">No NID photo.</p>'}<div class="row" style="margin-top:8px">${ME.role === 'admin' ? `<button class="small" onclick="decideKyc(${k.id},'approve')">Approve</button> <button class="small danger" onclick="decideKyc(${k.id},'reject')">Reject</button>` : '<span class="muted">Admin only</span>'}</div></div>`).join('') : '<p class="muted">—</p>');
    } else if (ADMIN_TAB === 'users') {
      const users = await api('/api/admin/users');
      body.innerHTML = `<table><tr><th>Name</th><th>Contact</th><th>Role</th><th>Status</th><th>Balance</th><th></th></tr>${users.map((u) => `<tr><td>${esc(u.name)}</td><td>${esc(u.phone || u.email || '')}</td><td>${esc((u.role || '').toUpperCase())}</td><td>${esc(u.status || 'approved')}</td><td>${tk(u.balance)}</td><td>${u.role !== 'admin' ? `<select id="lvl-${u.id}">${['retailer', 'dgm', 'house', 'moderator'].map((r) => `<option value="${r}"${u.role === r ? ' selected' : ''}>${r.toUpperCase()}</option>`).join('')}</select> <button class="small" onclick="setRole(${u.id},document.getElementById('lvl-${u.id}').value)">Set level</button> <button class="small" onclick="adjustBalance(${u.id})">Adjust balance</button> <button class="small danger" onclick="deleteUser(${u.id},'${esc(u.name)}')">Delete</button>` : ''}</td></tr>`).join('')}</table>`;
    } else if (ADMIN_TAB === 'settings') {
      const s = await api('/api/admin/settings');
      body.innerHTML = `<form onsubmit="saveSettings(event)">
        <h3>Numbers</h3>
        <label>Payment number (bKash/Nagad) — shown to customers for deposits</label>
        <input name="payment_number" value="${esc(s.payment_number)}" required pattern="01[3-9][0-9]{8}">
        <label>Contact number — shown on About / Helpline / Forgot PIN</label>
        <input name="contact_phone" value="${esc(s.contact_phone)}" required pattern="01[3-9][0-9]{8}">
        <label>Payment methods (comma separated)</label>
        <input name="payment_methods" value="${esc(s.payment_methods)}">
        <h3 style="margin-top:14px">Rules — change these and the whole app follows</h3>
        <div class="row">
          <label style="flex:1">Daily commission %<input name="daily_commission_percent" type="number" min="0" max="100" step="0.01" value="${esc(s.daily_commission_percent ?? 1)}"></label>
          <label style="flex:1">Instant deposit bonus %<input name="instant_bonus_percent" type="number" min="0" max="100" step="0.01" value="${esc(s.instant_bonus_percent ?? 1)}"></label>
          <label style="flex:1">Referral bonus (৳)<input name="referral_bonus" type="number" min="0" max="10000" value="${esc(s.referral_bonus ?? 20)}"></label>
        </div>
        <div class="row">
          <label style="flex:1">Minimum withdrawal (৳)<input name="min_withdraw" type="number" min="1" max="100000" value="${esc(s.min_withdraw ?? 500)}"></label>
          <label style="flex:1">Withdrawal charge %<input name="withdraw_charge_percent" type="number" min="0" max="100" step="0.01" value="${esc(s.withdraw_charge_percent ?? 5)}"></label>
        </div>
        <label>Level fees — RETAILER / DGM / HOUSE (৳)</label>
        <div class="row">
          <label style="flex:1">RETAILER<input name="level_fee_retailer" type="number" min="0" max="100000" value="${esc(s.level_fee_retailer ?? 199)}"></label>
          <label style="flex:1">DGM<input name="level_fee_dgm" type="number" min="0" max="100000" value="${esc(s.level_fee_dgm ?? 249)}"></label>
          <label style="flex:1">HOUSE<input name="level_fee_house" type="number" min="0" max="100000" value="${esc(s.level_fee_house ?? 299)}"></label>
        </div>
        <h3 style="margin-top:14px">Texts</h3>
        <label>Home ticker — English</label>
        <textarea name="ticker_en" rows="2">${esc(s.ticker_en || '')}</textarea>
        <label>Home ticker — Bangla</label>
        <textarea name="ticker_bn" rows="2">${esc(s.ticker_bn || '')}</textarea>
        <label>App About text — English</label>
        <textarea name="about_en" rows="3">${esc(s.about_en || '')}</textarea>
        <label>App About text — Bangla</label>
        <textarea name="about_bn" rows="3">${esc(s.about_bn || '')}</textarea>
        <label>App About notice — English ("How it works")</label>
        <textarea name="notice_en" rows="6">${esc(s.notice_en || '')}</textarea>
        <label>App About notice — Bangla ("কীভাবে কাজ করে")</label>
        <textarea name="notice_bn" rows="6">${esc(s.notice_bn || '')}</textarea>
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
// v1.6.4: approve/reject a level-upgrade request (admin or moderator).
// Approval deducts the fee from the user's own balance and changes
// their level; rejection deducts nothing. A 402 means the user's
// balance is too low — the request stays pending.
async function decideUpgrade(id, action) {
  try {
    await api('/api/admin/level-upgrades/' + id + '/' + action, { method: 'POST' });
    loadAdmin();
  } catch (err) { alert(err.message || 'Error'); }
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
      <label>Type</label><select name="type"><option value="recharge">Recharge</option><option value="internet">Internet</option><option value="sms">SMS</option><option value="minute">Minute</option><option value="drive">Drive</option><option value="combo">Combo</option><option value="callrate">callRate</option></select>
      <label>Title (English)</label><input name="title" required maxlength="80">
      <label>Title (Bangla)</label><input name="title_bn">
      <label>Description</label><input name="description">
      <label>Price (৳)</label><input name="price" type="number" min="0.01" step="0.01" required>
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
  await api('/api/admin/settings', { method: 'PUT', body: JSON.stringify({
    payment_number: f.get('payment_number'), payment_methods: f.get('payment_methods'),
    contact_phone: f.get('contact_phone'),
    ticker_en: f.get('ticker_en'), ticker_bn: f.get('ticker_bn'),
    about_en: f.get('about_en'), about_bn: f.get('about_bn'),
    notice_en: f.get('notice_en'), notice_bn: f.get('notice_bn'),
    referral_bonus: Number(f.get('referral_bonus')),
    daily_commission_percent: Number(f.get('daily_commission_percent')),
    instant_bonus_percent: Number(f.get('instant_bonus_percent')),
    min_withdraw: Number(f.get('min_withdraw')),
    withdraw_charge_percent: Number(f.get('withdraw_charge_percent')),
    level_fee_retailer: Number(f.get('level_fee_retailer')),
    level_fee_dgm: Number(f.get('level_fee_dgm')),
    level_fee_house: Number(f.get('level_fee_house')),
  }) });
  alert('Settings saved.'); loadAdmin(); await loadPublic();
}
// v1.6: banner management (admin only).
function bannerForm() {
  showModal(`<h3>Add banner</h3>
    <form onsubmit="saveBanner(event)">
      <label>Title</label><input name="title" required maxlength="120">
      <label>Banner image (PNG/JPG/WebP, max 600 KB)</label><input name="image" type="file" accept="image/jpeg,image/png,image/webp" required>
      <label>Order (sort)</label><input name="sort_order" type="number" value="0">
      <div class="row" style="margin-top:12px"><button type="submit">Upload banner</button><button type="button" class="ghost" onclick="closeModal()">Cancel</button></div>
      <p class="muted" id="bnErr"></p></form>`);
}
async function saveBanner(e) {
  e.preventDefault();
  const f = new FormData(e.target);
  setBusy(e.target, true);
  try {
    const img = await readPhotoFile(e.target.image);
    await api('/api/admin/banners', { method: 'POST', body: JSON.stringify({ title: f.get('title'), image: img, sort_order: Number(f.get('sort_order')) }) });
    closeModal(); loadAdmin(); await loadPublic();
  } catch (err) { setBusy(e.target, false); showFormErr('bnErr', err); }
}
async function toggleBanner(id, active) {
  await api('/api/admin/banners/' + id, { method: 'PUT', body: JSON.stringify({ active }) });
  loadAdmin(); await loadPublic();
}
async function deleteBanner(id) {
  confirmDlg('Delete this banner?', 'Delete', async () => {
    await api('/api/admin/banners/' + id, { method: 'DELETE' }); loadAdmin(); await loadPublic();
  });
}
// v1.6: Helpline threads (staff reply) and KYC decisions (admin).
async function openHelpThread(userId, name) {
  const msgs = await api('/api/admin/helpline/' + userId);
  showModal(`<h3>Helpline — ${esc(name)}</h3>
    <div class="chatlog">${msgs.length ? msgs.map((m) => `<div class="chatmsg ${m.sender === 'admin' ? 'me' : 'them'}">${esc(m.message)}<br><span style="font-size:11px;opacity:.7">${dt(m.created_at)}</span></div>`).join('') : '<p class="muted">—</p>'}</div>
    <form onsubmit="sendHelpReply(event,${userId})">
      <input name="message" required maxlength="2000" placeholder="Write a reply...">
      <div class="row" style="margin-top:8px"><button type="submit">Send reply</button><button type="button" class="ghost" onclick="closeModal()">Close</button></div>
      <p class="muted" id="hrErr"></p></form>`);
}
async function sendHelpReply(e, userId) {
  e.preventDefault();
  const f = new FormData(e.target);
  setBusy(e.target, true);
  try {
    await api('/api/admin/helpline/' + userId, { method: 'POST', body: JSON.stringify({ message: f.get('message') }) });
    closeModal(); loadAdmin();
  } catch (err) { setBusy(e.target, false); showFormErr('hrErr', err); }
}
async function decideKyc(id, action) {
  await api('/api/admin/kyc/' + id + '/' + action, { method: 'POST' });
  alert(action === 'approve' ? 'KYC approved.' : 'KYC rejected.');
  loadAdmin();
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
  renderBanners();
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
