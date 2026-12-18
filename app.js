/* MAKASBAK — مكسبك
   Static, offline-first profit tracker for small shops.
   Data lives in localStorage on this device: no login, no server. */
(function () {
  'use strict';

  var CONFIG = {
    excelPath: 'assets/MAKASBAK_Bilingual_MVP_Kit_fixed.xlsx',
    whatsapp: '201026666802',
    price: 149,
    trialLimit: 10,
    activationEndpoint: 'https://glvkkbqtgwfezurkbmek.supabase.co/rest/v1/rpc/makasbak_claim_code',
    anonKey: 'sb_publishable_7h2Oz70ypR9UTmh16rAK0g_Hnt14YfV'
  };

  var KEYS = {
    products: 'makasbak_products',
    sales: 'makasbak_sales',
    expenses: 'makasbak_expenses',
    lang: 'makasbak_lang',
    demo: 'makasbak_demo',
    demoCleanup: 'makasbak_demo_cleanup',
    activation: 'makasbak_activation',
    salesCount: 'makasbak_sales_recorded',
    device: 'makasbak_device'
  };

  /* ---------------- trial & activation ----------------
     The app records up to CONFIG.trialLimit sales for free. After that,
     recording is blocked until the buyer enters an activation code.
     The code is checked by the server, one code to one device: the page
     ships no code list at all, only a SHA-256 of the typed code is sent. */
  var DEVICE_RE = /^[A-Za-z0-9_-]{16,64}$/;

  function normalizeCode(raw) {
    return String(raw == null ? '' : raw).toUpperCase().replace(/[^A-Z0-9]/g, '');
  }

  function deviceId() {
    var saved = read(KEYS.device, null);
    if (typeof saved === 'string' && DEVICE_RE.test(saved)) return saved;
    var out = '';
    if (window.crypto && window.crypto.getRandomValues) {
      var bytes = new Uint8Array(16);
      window.crypto.getRandomValues(bytes);
      for (var i = 0; i < bytes.length; i++) out += ('0' + bytes[i].toString(16)).slice(-2);
    } else {
      for (var j = 0; j < 32; j++) out += Math.floor(Math.random() * 16).toString(16);
    }
    write(KEYS.device, out);
    return out;
  }

  function deviceLabel() {
    var ua = navigator.userAgent || '';
    var os = /Android/i.test(ua) ? 'Android'
      : /iPhone|iPad|iPod/i.test(ua) ? 'iOS'
      : /Windows/i.test(ua) ? 'Windows'
      : /Mac OS X/i.test(ua) ? 'macOS'
      : /Linux/i.test(ua) ? 'Linux' : 'Other';
    var br = /Edg\//i.test(ua) ? 'Edge'
      : /OPR\//i.test(ua) ? 'Opera'
      : /Firefox\//i.test(ua) ? 'Firefox'
      : /Chrome\//i.test(ua) ? 'Chrome'
      : /Safari\//i.test(ua) ? 'Safari' : 'Browser';
    return os + ' ' + br;
  }

  function sha256Hex(text) {
    var subtle = window.crypto && window.crypto.subtle;
    if (!subtle || !subtle.digest) return Promise.reject(new Error('no-crypto'));
    var bytes = new TextEncoder().encode(text);
    return subtle.digest('SHA-256', bytes).then(function (buf) {
      var b = new Uint8Array(buf), out = '';
      for (var i = 0; i < b.length; i++) out += ('0' + b[i].toString(16)).slice(-2);
      return out;
    });
  }

  function claimCode(norm) {
    var body = { p_code_hash: '', p_device: deviceId(), p_platform: deviceLabel() };
    var controller = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (controller) controller.abort(); }, 12000);
    return sha256Hex(norm).then(function (hash) {
      body.p_code_hash = hash;
      return fetch(CONFIG.activationEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'apikey': CONFIG.anonKey,
          'Authorization': 'Bearer ' + CONFIG.anonKey
        },
        body: JSON.stringify(body),
        signal: controller ? controller.signal : undefined
      });
    }).then(function (res) {
      clearTimeout(timer);
      if (!res.ok) throw new Error('http-' + res.status);
      return res.json();
    }).then(function (data) {
      var out = (data && typeof data.length === 'number' && data.length) ? data[0] : data;
      if (out && out.ok) return { ok: true, reason: out.reason || 'activated', codeNo: out.code_no || null };
      return { ok: false, reason: (out && out.reason) || 'invalid' };
    }).catch(function (err) {
      clearTimeout(timer);
      if (err && err.message === 'no-crypto') return { ok: false, reason: 'nocrypto' };
      if (err && err.name === 'AbortError') return { ok: false, reason: 'timeout' };
      return { ok: false, reason: 'offline' };
    });
  }

  var trial = { activated: false, count: 0, used: [], at: null, codeNo: null };

  function loadTrial(salesLength, seededNow) {
    var saved = read(KEYS.activation, null);
    trial.activated = !!(saved && saved.active);
    trial.used = (saved && saved.used) ? saved.used : [];
    trial.at = (saved && saved.at) ? saved.at : null;
    trial.codeNo = (saved && saved.code) ? saved.code : null;
    var count = read(KEYS.salesCount, null);
    if (typeof count === 'number' && isFinite(count)) trial.count = count;
    else trial.count = seededNow ? 0 : (salesLength || 0);
  }

  function saveTrial() {
    write(KEYS.activation, { active: trial.activated, used: trial.used, at: trial.at, code: trial.codeNo || null });
    write(KEYS.salesCount, trial.count);
  }

  function trialLimit() { return CONFIG.trialLimit; }
  function trialUsed() { return Math.min(trial.count, trialLimit()); }
  function salesLeft() { return Math.max(0, trialLimit() - trial.count); }
  function canRecordSale() { return trial.activated || trial.count < trialLimit(); }

  function trialLabel() {
    if (trial.activated) return L('النسخة مفعّلة — مبيعات غير محدودة', 'Activated — unlimited sales');
    return L('التجربة: ' + trialUsed() + ' من ' + trialLimit() + ' عمليات بيع',
      'Trial: ' + trialUsed() + ' of ' + trialLimit() + ' sales');
  }

  function activate(raw) {
    var norm = normalizeCode(raw);
    if (norm.length < 8) return Promise.resolve({ ok: false, reason: 'bad' });
    return claimCode(norm).then(function (result) {
      if (!result.ok) return result;
      trial.activated = true;
      trial.at = today();
      trial.codeNo = result.codeNo;
      saveTrial();
      return result;
    });
  }

  function activationError(reason) {
    if (reason === 'used') return L('الكود ده متسجل على جهاز تاني. لو غيرت الموبايل أو مسحت بيانات المتصفح، كلّمنا على واتساب ونفعّلهالك من جديد.',
      'This code is registered to another device. If you changed phone or cleared your browser data, message us on WhatsApp and we will activate it again.');
    if (reason === 'throttled') return L('محاولات كتير غلط. استنى ١٠ دقايق وجرب تاني.',
      'Too many attempts. Wait 10 minutes and try again.');
    if (reason === 'offline' || reason === 'timeout') return L('مش قادر أوصل للسيرفر. التفعيل محتاج إنترنت أول مرة.',
      'Cannot reach the server. Activation needs internet the first time.');
    if (reason === 'nocrypto') return L('المتصفح ده قديم. افتح التطبيق من لينك https أو من متصفح أحدث.',
      'This browser is too old. Open the app over https or from a newer browser.');
    return L('الكود مش صح. راجع الكود أو ابعتلنا على واتساب.',
      'That code is not valid. Check it or message us on WhatsApp.');
  }

  function waLink() {
    var text = L('مرحبًا، محتاج كود تفعيل مكسبك. اسمي: ... ورقم التحويل: ...',
      'Hello, I need a MAKASBAK activation code. My name: ... Transfer reference: ...');
    return 'https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(text);
  }

  function renderTrial() {
    var pill = document.getElementById('trial-pill');
    if (pill) {
      pill.textContent = trial.activated
        ? L('مفعّل', 'Activated')
        : L('التجربة ' + trialUsed() + '/' + trialLimit(), 'Trial ' + trialUsed() + '/' + trialLimit());
      pill.className = 'trial-pill' + (trial.activated ? ' is-on' : (salesLeft() === 0 ? ' is-full' : ''));
      pill.setAttribute('aria-label', trialLabel());
    }
    var body = document.getElementById('trial-body');
    if (!body) return;
    if (trial.activated) {
      body.innerHTML = '<p class="trial-ok">' + icon('check', 14) + '<span>' +
        esc(L('النسخة مفعّلة — مبيعات غير محدودة على هذا الجهاز.', 'Activated — unlimited sales on this device.')) + '</span></p>';
      return;
    }
    var fill = Math.round(trialUsed() / trialLimit() * 100);
    var note = salesLeft() === 0
      ? L('التجربة خلصت. فعّل النسخة بكود عشان تسجل مبيعات جديدة — كل بياناتك زي ما هي.',
        'The trial is finished. Activate with your code to record new sales — all your data stays as it is.')
      : L('باقي ' + salesLeft() + ' عمليات على التجربة. بعدها التطبيق يطلب كود تفعيل، وبياناتك تفضل زي ما هي.',
        salesLeft() + ' sales left in the trial. After that the app asks for an activation code; your data stays as it is.');
    body.innerHTML =
      '<div class="trial-line">' + esc(trialLabel()) + '</div>' +
      '<div class="trial-track"><div class="trial-fill' + (salesLeft() === 0 ? ' is-full' : '') + '" style="width:' + fill + '%"></div></div>' +
      '<p>' + esc(note) + '</p>' +
      '<button class="btn btn-primary btn-block" type="button" data-activate-open="1">' +
      esc(L('عندي كود تفعيل', 'I have a code')) + '</button>';
  }

  function lockCardHtml() {
    return '<section class="card lock-card" id="sales-lock">' +
      '<div class="lock-badge">' + icon('lock', 18) + '</div>' +
      '<h2>' + esc(L('التجربة خلصت: ' + trialLimit() + ' عمليات بيع', 'Trial finished: ' + trialLimit() + ' sales')) + '</h2>' +
      '<p class="lock-sub">' + esc(L('كل اللي سجلته موجود ومتاح للقراءة والتصدير. عشان تسجل عمليات بيع جديدة، فعّل النسخة بكود التفعيل اللي وصلك على واتساب.',
        'Everything you recorded is still here to read and export. To record new sales, activate with the code you received on WhatsApp.')) + '</p>' +
      '<div class="trial-line">' + esc(trialLabel()) + '</div>' +
      '<div class="trial-track"><div class="trial-fill is-full" style="width:100%"></div></div>' +
      '<form class="stack lock-form" id="activate-inline" novalidate>' +
        '<label class="field"><span>' + esc(L('كود التفعيل', 'Activation code')) + '</span>' +
          '<input name="code" type="text" dir="ltr" autocomplete="off" spellcheck="false" placeholder="MK-XXXX-XXXX"></label>' +
        '<div class="modal-err" id="activate-inline-err" hidden></div>' +
        '<button class="btn btn-primary btn-block" type="submit">' + esc(L('تفعيل النسخة', 'Activate')) + '</button>' +
      '</form>' +
      '<a class="lock-wa" href="' + waLink() + '" target="_blank" rel="noopener">' + esc(L('محتاج كود؟ كلّمنا على واتساب', 'Need a code? Message us on WhatsApp')) + '</a>' +
      '<div class="lock-stats">' + esc(L(
        'بياناتك محفوظة: ' + fmt(state.sales.length) + ' عملية بيع · ' + fmt(state.products.length) + ' منتج · ' + fmt(state.expenses.length) + ' مصروف',
        'Your data is safe: ' + fmt(state.sales.length) + ' sales · ' + fmt(state.products.length) + ' products · ' + fmt(state.expenses.length) + (state.expenses.length === 1 ? ' expense' : ' expenses'))) + '</div>' +
      '</section>';
  }

  function bindActivateForm(form, errEl) {
    if (!form) return;
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (form.getAttribute('data-busy') === '1') return;
      form.setAttribute('data-busy', '1');
      var input = form.elements.code;
      var button = form.querySelector('button[type="submit"]');
      var buttonLabel = button ? button.textContent : '';
      if (errEl) errEl.hidden = true;
      if (button) { button.disabled = true; button.textContent = L('بيتحقق...', 'Checking...'); }
      activate(input.value).then(function (result) {
        form.removeAttribute('data-busy');
        if (button) { button.disabled = false; button.textContent = buttonLabel; }
        if (!result.ok) {
          if (errEl) {
            errEl.hidden = false;
            errEl.textContent = activationError(result.reason);
          }
          if (input.select) input.select();
          return;
        }
        closeActivation();
        render();
        toast(L('تم التفعيل. مبيعات غير محدودة على الجهاز ده.', 'Activated. Unlimited sales on this device.'));
      });
    });
  }

  function openActivation() {
    closeActivation();
    var wrap = document.createElement('div');
    wrap.id = 'activate-modal';
    wrap.className = 'modal';
    wrap.innerHTML =
      '<div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="activate-title">' +
        '<button class="modal-x" type="button" data-activate-close="1" aria-label="' + esc(L('إغلاق', 'Close')) + '">&times;</button>' +
        '<div class="lock-badge">' + icon('lock', 18) + '</div>' +
        '<h2 id="activate-title">' + esc(L('تفعيل نسخة مكسبك', 'Activate MAKASBAK')) + '</h2>' +
        '<p class="lock-sub">' + esc(L('اكتب كود التفعيل اللي وصلك على واتساب بعد ما بعت الإيصال. الكود بيفتح مبيعات غير محدودة على الجهاز ده.',
          'Enter the activation code you got on WhatsApp after sending the receipt. It unlocks unlimited sales on this device.')) + '</p>' +
        '<form class="stack lock-form" id="activate-modal-form" novalidate>' +
          '<label class="field"><span>' + esc(L('كود التفعيل', 'Activation code')) + '</span>' +
            '<input name="code" type="text" dir="ltr" autocomplete="off" spellcheck="false" placeholder="MK-XXXX-XXXX"></label>' +
          '<div class="modal-err" id="activate-modal-err" hidden></div>' +
          '<button class="btn btn-primary btn-block" type="submit">' + esc(L('تفعيل', 'Activate')) + '</button>' +
        '</form>' +
        '<a class="lock-wa" href="' + waLink() + '" target="_blank" rel="noopener">' + esc(L('محتاج كود؟ كلّمنا على واتساب', 'Need a code? Message us on WhatsApp')) + '</a>' +
      '</div>';
    document.body.appendChild(wrap);
    bindActivateForm(document.getElementById('activate-modal-form'), document.getElementById('activate-modal-err'));
    var input = wrap.querySelector('input[name="code"]');
    if (input) setTimeout(function () { input.focus(); }, 60);
  }

  function closeActivation() {
    var m = document.getElementById('activate-modal');
    if (m && m.parentNode) m.parentNode.removeChild(m);
  }

  /* ---------------- icons (lucide outlines) ---------------- */
  var ICONS = {
    activity: '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
    dashboard: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
    package: '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><polyline points="3.29 7 12 12 20.71 7"/><path d="m7.5 4.27 9 5.15"/>',
    bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    calculator: '<rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="16" x2="16" y1="14" y2="18"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/>',
    chart: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
    trending: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
    dollar: '<circle cx="12" cy="12" r="10"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 18V6"/>',
    arrowUp: '<path d="M7 7h10v10"/><path d="M7 17 17 7"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
    sparkles: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/><path d="M20 3v4"/><path d="M22 5h-4"/>',
    plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    sheet: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/><path d="M9 3v18"/><path d="M15 3v18"/>',
    receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 17.5v-11"/>',
    check: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'
  };

  function icon(name, size) {
    var body = ICONS[name] || '';
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + (size || 18) + '" height="' + (size || 18) +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }

  /* ---------------- language ---------------- */
  var UI = {
    tagline: ['إدارة مشروعك ببساطة', 'Simple business management'],
    buy: ['اشترِ مكسبك', 'Get MAKASBAK'],
    buyShort: ['اشترِ', 'Buy'],
    excel: ['ملف Excel', 'Excel kit'],
    export: ['تصدير البيانات', 'Export data'],
    workspace: ['مساحة العمل', 'Workspace'],
    demoTitle: ['بياناتك', 'Your data'],
    demoText: ['بياناتك محفوظة على هذا الجهاز. صدّر نسخة احتياطية بانتظام.', 'Your data is saved on this device. Export a backup regularly.'],
    demoReset: ['امسح كل البيانات', 'Clear all data'],
    kitTitle: ['ملف Excel المرفق', 'Excel kit included'],
    kitText: ['نسخة إكسل عربي/إنجليزي بنفس الحسابات، تشتغل من غير إنترنت.', 'A bilingual Excel version with the same calculations, works offline.'],
    kitBtn: ['تحميل ملف Excel', 'Download the Excel kit'],
    navDashboard: ['الرئيسية', 'Dashboard'],
    navProducts: ['المنتجات والمخزون', 'Products & stock'],
    navSales: ['المبيعات', 'Sales'],
    navExpenses: ['المصروفات', 'Expenses'],
    navCalculator: ['حاسبة التسعير', 'Price calculator'],
    navReports: ['التقارير', 'Reports'],
    trialCardTitle: ['نسختك التجريبية', 'Your trial']
  };

  var state = { lang: 'ar', tab: 'dashboard', products: [], sales: [], expenses: [], demo: false };
  var searchTerm = '';

  function L(ar, en) { return state.lang === 'ar' ? ar : en; }
  function ui(key) { var pair = UI[key]; return pair ? L(pair[0], pair[1]) : key; }

  /* ---------------- helpers ---------------- */
  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  var LRI = '\u2066', PDI = '\u2069';
  var nf = new Intl.NumberFormat('en-EG', { maximumFractionDigits: 2 });
  function fmt(n) { var v = Number(n); return nf.format(isFinite(v) ? v : 0); }
  function money(n) { return LRI + fmt(n) + ' EGP' + PDI; }
  function pct(n) { return LRI + fmt(n) + '%' + PDI; }
  function num(n) { var v = Number(n); return isFinite(v) ? v : 0; }
  function uid() { return Math.random().toString(36).slice(2, 10); }
  function today() { return new Date().toISOString().slice(0, 10); }

  function saleProfit(sale) {
    return (num(sale.unitPrice) - num(sale.unitCost)) * num(sale.qty)
      - num(sale.shipping) - num(sale.packaging) - num(sale.marketing);
  }
  function saleDirect(sale) { return num(sale.shipping) + num(sale.packaging) + num(sale.marketing); }
  function marginOf(cost, price) { return num(price) > 0 ? (num(price) - num(cost)) / num(price) * 100 : 0; }

  function read(key, fallback) {
    try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
    catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage full or blocked */ }
  }

  /* One-time cleanup: the app used to open with two sample products, one sale
     and one expense. Remove those rows only if they are still exactly the demo
     values, so nothing a user edited or recorded is touched. */
  var DEMO_PRODUCTS = [
    { id: 'p1', names: ['منتج تجريبي', 'Sample product'], category: ['منتجات عامة', 'General'], cost: 150, price: 300, stock: 18 },
    { id: 'p2', names: ['منتج تجريبي 2', 'Sample product 2'], category: ['إكسسوارات', 'Accessories'], cost: 80, price: 160, stock: 25 }
  ];

  function isDemoProduct(p) {
    for (var i = 0; i < DEMO_PRODUCTS.length; i++) {
      var d = DEMO_PRODUCTS[i];
      if (p && p.id === d.id &&
          d.names.indexOf(String(p.name)) !== -1 &&
          d.category.indexOf(String(p.category)) !== -1 &&
          num(p.cost) === d.cost && num(p.price) === d.price && num(p.stock) === d.stock) return true;
    }
    return false;
  }

  function isDemoSale(s) {
    return !!s && s.id === 's1' && s.productId === 'p1' && num(s.qty) === 2 &&
      num(s.unitPrice) === 300 && num(s.unitCost) === 150 &&
      num(s.shipping) === 30 && num(s.packaging) === 10 && num(s.marketing) === 20;
  }

  function isDemoExpense(e) {
    return !!e && e.id === 'e1' && num(e.amount) === 250 &&
      ['اشتراك إنترنت', 'Internet subscription'].indexOf(String(e.title)) !== -1;
  }

  function cleanupDemoRows() {
    try {
      if (localStorage.getItem(KEYS.demoCleanup) === 'done') return;
      var changed = false;
      if (state.products.some(isDemoProduct)) {
        state.products = state.products.filter(function (p) { return !isDemoProduct(p); });
        saveProducts(); changed = true;
      }
      if (state.sales.some(isDemoSale)) {
        state.sales = state.sales.filter(function (x) { return !isDemoSale(x); });
        saveSales(); changed = true;
      }
      if (state.expenses.some(isDemoExpense)) {
        state.expenses = state.expenses.filter(function (x) { return !isDemoExpense(x); });
        saveExpenses(); changed = true;
      }
      localStorage.setItem(KEYS.demoCleanup, 'done');
      if (changed) write(KEYS.demo, 'cleared');
    } catch (e) { /* storage blocked */ }
  }

  function load() {
    state.lang = read(KEYS.lang, 'ar') === 'en' ? 'en' : 'ar';
    var seeded = read(KEYS.products, null);
    if (!seeded) {
      // Fresh device: start empty, nothing to look at but the user's own data.
      write(KEYS.products, []);
      write(KEYS.sales, []);
      write(KEYS.expenses, []);
      state.products = []; state.sales = []; state.expenses = []; state.demo = false;
    } else {
      state.products = seeded || [];
      state.sales = read(KEYS.sales, []);
      state.expenses = read(KEYS.expenses, []);
      state.demo = read(KEYS.demo, 'cleared') === 'seeded';
    }
    cleanupDemoRows();
    loadTrial(state.sales.length, !seeded);
  }

  function saveProducts() { write(KEYS.products, state.products); }
  function saveSales() { write(KEYS.sales, state.sales); }
  function saveExpenses() { write(KEYS.expenses, state.expenses); }

  var toastTimer = null;
  function toast(message) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.innerHTML = icon('check', 17) + '<span>' + esc(message) + '</span>';
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 4200);
  }

  /* ---------------- metrics ---------------- */
  function metrics() {
    var revenue = state.sales.reduce(function (sum, s) { return sum + num(s.unitPrice) * num(s.qty); }, 0);
    var cogs = state.sales.reduce(function (sum, s) { return sum + num(s.unitCost) * num(s.qty); }, 0);
    var direct = state.sales.reduce(function (sum, s) { return sum + saleDirect(s); }, 0);
    var gross = state.sales.reduce(function (sum, s) { return sum + saleProfit(s); }, 0);
    var expenses = state.expenses.reduce(function (sum, e) { return sum + num(e.amount); }, 0);
    var units = state.sales.reduce(function (sum, s) { return sum + num(s.qty); }, 0);
    var stockValue = state.products.reduce(function (sum, p) { return sum + num(p.cost) * num(p.stock); }, 0);
    var listPrice = state.sales.reduce(function (sum, s) { return sum + (num(s.unitPrice) - num(s.unitCost)) * num(s.qty); }, 0);
    return {
      revenue: revenue, cogs: cogs, direct: direct, gross: gross, expenses: expenses,
      net: gross - expenses, units: units, stockValue: stockValue,
      avgUnitProfit: units ? listPrice / units : 0,
      avgUnitNet: units ? gross / units : 0
    };
  }

  /* ---------------- CSV export ---------------- */
  function exportCsv() {
    var rows = [['Type', 'Date', 'Name', 'Quantity', 'Revenue', 'Cost', 'Direct costs', 'Profit']];
    state.sales.forEach(function (s) {
      rows.push(['Sale', s.date, s.productName, s.qty, num(s.unitPrice) * num(s.qty), num(s.unitCost) * num(s.qty), saleDirect(s), saleProfit(s)]);
    });
    state.expenses.forEach(function (e) {
      rows.push(['Expense', e.date, e.title, '', '', '', num(e.amount), -num(e.amount)]);
    });
    var csv = '\ufeff' + rows.map(function (row) {
      return row.map(function (cell) { return '"' + String(cell == null ? '' : cell).replace(/"/g, '""') + '"'; }).join(',');
    }).join('\r\n');

    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'makasbak-transactions-' + today() + '.csv';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    toast(L('تم تنزيل ملف CSV: ' + (rows.length - 1) + ' سجل', 'CSV downloaded: ' + (rows.length - 1) + ' rows'));
  }

  /* ---------------- shell ---------------- */
  var NAV = [
    ['dashboard', 'dashboard', 'navDashboard'],
    ['products', 'package', 'navProducts'],
    ['sales', 'bag', 'navSales'],
    ['expenses', 'wallet', 'navExpenses'],
    ['calculator', 'calculator', 'navCalculator'],
    ['reports', 'chart', 'navReports']
  ];

  function renderNav() {
    var nav = document.getElementById('nav');
    nav.innerHTML = NAV.map(function (item) {
      var active = state.tab === item[0];
      return '<button class="nav-btn" type="button" data-tab="' + item[0] + '"' + (active ? ' aria-current="true"' : '') + '>' +
        icon(item[1], 18) + '<span>' + esc(ui(item[2])) + '</span></button>';
    }).join('');
  }

  function applyI18n() {
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n]'), function (el) {
      var key = el.getAttribute('data-i18n');
      if (UI[key]) el.textContent = ui(key);
    });
    var label = document.getElementById('lang-label');
    if (label) label.textContent = state.lang === 'ar' ? 'EN' : 'عربي';
    Array.prototype.forEach.call(document.querySelectorAll('[data-icon]'), function (el) {
      el.innerHTML = icon(el.getAttribute('data-icon'), Number(el.getAttribute('data-size') || 18));
    });
  }

  function pageHead(eyebrow, title, sub, actionHtml) {
    return '<div class="page-head"><div>' +
      '<div class="page-eyebrow">' + esc(eyebrow) + '</div>' +
      '<h1 class="page-title">' + esc(title) + '</h1>' +
      '<p class="page-sub">' + esc(sub) + '</p>' +
      '</div>' + (actionHtml || '') + '</div>';
  }

  function statCard(label, value, sub, iconName, tone, goto) {
    var attrs = goto ? ' data-goto="' + goto + '" role="button" tabindex="0"' : '';
    return '<div class="stat' + (goto ? ' is-link' : '') + '"' + attrs + '><div class="stat-top">' +
      '<span class="stat-label">' + esc(label) + '</span>' +
      '<span class="stat-icon tone-' + (tone || 'green') + '">' + icon(iconName || 'trending', 18) + '</span>' +
      '</div><div class="stat-value">' + esc(value) + '</div>' +
      '<div class="stat-sub">' + esc(sub) + '</div></div>';
  }

  function field(label, attrs) {
    return '<label class="field"><span>' + esc(label) + '</span><input ' + (attrs || '') + '></label>';
  }

  function selectField(label, attrs, options) {
    return '<label class="field"><span>' + esc(label) + '</span><select ' + (attrs || '') + '>' + options + '</select></label>';
  }

  function emptyState(text) { return '<div class="empty">' + esc(text) + '</div>'; }

  /* ---------------- dashboard ---------------- */
  function pageDashboard() {
    var m = metrics();
    var recent = state.sales.slice(-5).reverse();
    var rows = recent.length
      ? '<div class="table-wrap"><table><thead><tr>' +
          '<th>' + esc(L('المنتج', 'Product')) + '</th><th>' + esc(L('التاريخ', 'Date')) + '</th>' +
          '<th>' + esc(L('الكمية', 'Qty')) + '</th><th class="text-end">' + esc(L('الربح', 'Profit')) + '</th>' +
        '</tr></thead><tbody>' +
        recent.map(function (s) {
          return '<tr><td class="cell-strong">' + esc(s.productName) + '</td>' +
            '<td class="cell-muted nowrap">' + esc(s.date) + '</td>' +
            '<td>' + esc(s.qty) + '</td>' +
            '<td class="text-end profit nowrap">' + esc(money(saleProfit(s))) + '</td></tr>';
        }).join('') + '</tbody></table></div>'
      : emptyState(L('لا توجد مبيعات بعد. سجّل أول عملية بيع.', 'No sales yet. Add your first sale.'));

    var noProducts = !state.products.length;
    var firstRun = noProducts
      ? '<section class="card" id="first-run" style="margin-bottom:1.25rem;border:1px solid #a7f3d0;background:#f0fdf9">' +
          '<div style="display:flex;gap:.9rem;align-items:flex-start">' +
            '<span class="stat-icon tone-green" style="flex:none">' + icon('package', 18) + '</span>' +
            '<div style="min-width:0">' +
              '<h2>' + esc(L('ابدأ بإضافة أول منتج', 'Start by adding your first product')) + '</h2>' +
              '<p style="margin-top:.35rem;font-size:.85rem;color:#475569">' + esc(L('البرنامج فاضي عشان تحط بياناتك إنت. ضيف منتج بتكلفته وسعر بيعه، وبعدها تقدر تسجل أول عملية بيع.', 'The app is empty so it holds only your data. Add a product with its cost and selling price, then record your first sale.')) + '</p>' +
              '<button class="btn btn-primary" type="button" data-goto="products" style="margin-top:.8rem">' + icon('plus', 16) + '<span>' + esc(L('أضف منتج', 'Add a product')) + '</span></button>' +
            '</div>' +
          '</div>' +
        '</section>'
      : '';

    return pageHead(
      'MAKASBAK OVERVIEW',
      L('ملخص مشروعك', 'Business overview'),
      L('صورة واضحة عن مبيعاتك وتكاليفك ومكسبك.', 'A clear view of sales, costs and profit.'),
      noProducts
        ? '<button class="btn btn-primary btn-lg" type="button" data-goto="products">' + icon('plus', 17) + '<span>' + esc(L('أضف أول منتج', 'Add your first product')) + '</span></button>'
        : '<button class="btn btn-primary btn-lg" type="button" data-goto="sales">' + icon('plus', 17) + '<span>' + esc(L('تسجيل عملية بيع', 'Add a sale')) + '</span></button>'
    ) +
    firstRun +
    '<div class="grid grid-4">' +
      statCard(L('إجمالي المبيعات', 'Total revenue'), money(m.revenue), L('قيمة المنتجات المباعة', 'Value of items sold'), 'trending', 'blue', 'sales') +
      statCard(L('الربح قبل المصروفات العامة', 'Gross contribution'), money(m.gross), L('بعد التكاليف المباشرة للبيع', 'After direct sale costs'), 'arrowUp', 'green', 'sales') +
      statCard(L('المصروفات العامة', 'Operating expenses'), money(m.expenses), L('المصروفات المسجلة', 'Recorded expenses'), 'wallet', 'amber', 'expenses') +
      statCard(L('صافي الربح التقديري', 'Estimated net profit'), money(m.net), L('قبل الضرائب والتكاليف غير المسجلة', 'Before taxes and unrecorded costs'), 'dollar', m.net >= 0 ? 'green' : 'red', 'reports') +
    '</div>' +
    '<div class="dash-split" style="margin-top:1.25rem">' +
      '<section class="card"><div style="display:flex;align-items:flex-start;justify-content:space-between;gap:1rem">' +
        '<div><h2>' + esc(L('آخر المبيعات', 'Recent sales')) + '</h2>' +
        '<p style="margin-top:.25rem;font-size:.75rem;color:#94a3b8">' + esc(L('آخر العمليات المسجلة في النظام', 'Latest recorded transactions')) + '</p></div>' +
        '<button class="btn btn-outline" type="button" data-goto="sales" style="border:0;color:#047857;padding:.25rem">' + esc(L('عرض الكل', 'View all')) + '</button>' +
      '</div><div style="margin-top:1rem">' + rows + '</div></section>' +
      '<section class="card"><h2>' + esc(L('نظرة سريعة', 'Quick snapshot')) + '</h2>' +
        '<div class="stack" style="margin-top:1rem;gap:1rem">' +
          kvRow(L('عدد وحدات المبيعات', 'Units sold'), fmt(m.units)) +
          kvRow(L('عدد المنتجات', 'Products'), fmt(state.products.length)) +
          kvRow(L('قيمة المخزون بالتكلفة', 'Stock value at cost'), money(m.stockValue)) +
          kvRow(L('متوسط ربح الوحدة قبل الشحن والتغليف', 'Avg. unit profit before direct costs'), money(m.avgUnitProfit)) +
          kvRow(L('متوسط الربح الصافي للوحدة', 'Avg. net profit per unit'), money(m.avgUnitNet)) +
        '</div>' +
        '<div class="tip">' + esc(L('نصيحة: سجّل تكلفة الشحن والتغليف والإعلان لكل عملية بيع حتى لا تبالغ في تقدير أرباحك.', 'Tip: include shipping, packaging and marketing costs per sale to avoid overstating profit.')) + '</div>' +
      '</section>' +
    '</div>';
  }

  function kvRow(label, value) {
    return '<div class="kv"><span>' + esc(label) + '</span><strong>' + esc(value) + '</strong></div>';
  }

  /* ---------------- products ---------------- */
  function productRows() {
    var term = searchTerm.trim().toLowerCase();
    var list = state.products.filter(function (p) {
      return (String(p.name) + ' ' + String(p.category || '')).toLowerCase().indexOf(term) !== -1;
    });
    if (!list.length) return emptyState(L('لا توجد منتجات مطابقة.', 'No matching products.'));
    return '<div class="table-wrap"><table style="min-width:580px"><thead><tr>' +
      '<th>' + esc(L('المنتج', 'Product')) + '</th><th>' + esc(L('التكلفة', 'Cost')) + '</th>' +
      '<th>' + esc(L('سعر البيع', 'Price')) + '</th><th>' + esc(L('هامش الربح', 'Margin')) + '</th>' +
      '<th>' + esc(L('المخزون', 'Stock')) + '</th><th class="text-end">' + esc(L('إجراء', 'Action')) + '</th>' +
      '</tr></thead><tbody>' +
      list.map(function (p) {
        var mgn = marginOf(p.cost, p.price);
        return '<tr><td><div class="cell-strong">' + esc(p.name) + '</div>' +
          '<div style="font-size:.75rem;color:#94a3b8">' + esc(p.category || '—') + '</div></td>' +
          '<td>' + esc(fmt(p.cost)) + '</td><td>' + esc(fmt(p.price)) + '</td>' +
          '<td class="' + (mgn >= 0 ? 'profit' : 'low-stock') + '">' + esc(pct(mgn)) + '</td>' +
          '<td><span class="' + (num(p.stock) < 5 ? 'low-stock' : 'cell-strong') + '">' + esc(fmt(p.stock)) + '</span></td>' +
          '<td class="text-end"><button class="btn-danger-ghost" type="button" data-del-product="' + esc(p.id) + '" aria-label="' + esc(L('حذف المنتج', 'Delete product')) + '">' + icon('trash', 16) + '</button></td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  function pageProducts() {
    return pageHead(
      'CATALOG & INVENTORY',
      L('المنتجات والمخزون', 'Products & inventory'),
      L('أضف منتجاتك وتابع التكلفة وسعر البيع والكميات.', 'Add products and track cost, selling price and stock.')
    ) +
    '<div class="split">' +
      '<form class="card" id="product-form" style="height:fit-content">' +
        '<h2 style="margin-bottom:1rem">' + esc(L('إضافة منتج', 'Add product')) + '</h2>' +
        '<div class="stack">' +
          field(L('اسم المنتج', 'Product name'), 'name="name" required') +
          field(L('التصنيف', 'Category'), 'name="category"') +
          field(L('تكلفة الوحدة (جنيه)', 'Unit cost (EGP)'), 'name="cost" type="number" step="any" min="0" required inputmode="decimal"') +
          field(L('سعر البيع (جنيه)', 'Selling price (EGP)'), 'name="price" type="number" step="any" min="0" required inputmode="decimal"') +
          field(L('الكمية المتاحة', 'Stock quantity'), 'name="stock" type="number" step="any" min="0" required inputmode="numeric"') +
          '<div class="field-hint" id="product-margin-hint">' + esc(L('هامش الربح: —', 'Margin: —')) + '</div>' +
          '<button class="btn btn-primary btn-block" type="submit">' + icon('plus', 17) + '<span>' + esc(L('حفظ المنتج', 'Save product')) + '</span></button>' +
        '</div>' +
      '</form>' +
      '<section class="card">' +
        '<div class="card-head"><h2>' + esc(L('قائمة المنتجات', 'Product list')) +
          ' <span class="count">(' + state.products.length + ')</span></h2>' +
          '<div class="search-box">' + icon('search', 16) +
          '<input id="product-search" type="search" placeholder="' + esc(L('ابحث عن منتج...', 'Search products...')) + '" value="' + esc(searchTerm) + '"></div>' +
        '</div>' +
        '<div id="product-rows">' + productRows() + '</div>' +
      '</section>' +
    '</div>';
  }

  /* ---------------- sales ---------------- */
  function pageSales() {
    var options = state.products.length
      ? state.products.map(function (p) {
          return '<option value="' + esc(p.id) + '">' + esc(p.name) + ' – ' + esc(L('المتاح', 'available')) + ': ' + esc(fmt(p.stock)) + '</option>';
        }).join('')
      : '<option value="">' + esc(L('أضف منتجًا أولًا', 'Add a product first')) + '</option>';

    var first = state.products[0];
    var history = state.sales.length
      ? '<div class="table-wrap"><table style="min-width:620px"><thead><tr>' +
          '<th>' + esc(L('التاريخ', 'Date')) + '</th><th>' + esc(L('المنتج', 'Product')) + '</th>' +
          '<th>' + esc(L('الكمية', 'Qty')) + '</th><th>' + esc(L('الإيراد', 'Revenue')) + '</th>' +
          '<th>' + esc(L('الربح', 'Profit')) + '</th><th></th></tr></thead><tbody>' +
          state.sales.slice().reverse().map(function (s) {
            return '<tr><td>' + esc(s.date) + '</td><td class="cell-strong">' + esc(s.productName) + '</td>' +
              '<td>' + esc(s.qty) + '</td><td>' + esc(fmt(num(s.unitPrice) * num(s.qty))) + '</td>' +
              '<td class="profit">' + esc(fmt(saleProfit(s))) + '</td>' +
              '<td class="text-end"><button class="btn-danger-ghost" type="button" data-del-sale="' + esc(s.id) + '" aria-label="' + esc(L('حذف العملية', 'Delete sale')) + '">' + icon('trash', 15) + '</button></td></tr>';
          }).join('') + '</tbody></table></div>'
      : emptyState(L('لم يتم تسجيل أي مبيعات.', 'No sales recorded yet.'));

    return pageHead(
      'SALES',
      L('تسجيل المبيعات', 'Record sales'),
      L('سجّل كل عملية بيع مع التكاليف المباشرة المرتبطة بها.', 'Record each sale with its direct associated costs.')
    ) +
    '<div class="split-wide">' +
      (canRecordSale() ? '<form class="card" id="sale-form" style="height:fit-content">' +
        '<h2 style="margin-bottom:1rem">' + esc(L('عملية بيع جديدة', 'New sale')) + '</h2>' +
        '<div class="stack">' +
          selectField(L('المنتج', 'Product'), 'name="productId"', options) +
          field(L('الكمية', 'Quantity'), 'name="qty" type="number" min="1" step="1" value="1" required inputmode="numeric"') +
          field(L('سعر بيع الوحدة', 'Unit selling price'), 'name="unitPrice" type="number" step="any" min="0" value="' + esc(first ? first.price : '') + '" required inputmode="decimal"') +
          field(L('الشحن', 'Shipping'), 'name="shipping" type="number" step="any" min="0" value="0" inputmode="decimal"') +
          field(L('التغليف', 'Packaging'), 'name="packaging" type="number" step="any" min="0" value="0" inputmode="decimal"') +
          field(L('الإعلان المخصص للبيع', 'Marketing cost for sale'), 'name="marketing" type="number" step="any" min="0" value="0" inputmode="decimal"') +
          field(L('التاريخ', 'Date'), 'name="date" type="date" value="' + today() + '"') +
          '<div class="preview" id="sale-preview"></div>' +
          (trial.activated ? '' : '<div class="trial-mini">' + esc(trialLabel()) + '</div>') +
          '<button class="btn btn-primary btn-block" type="submit"' + (state.products.length ? '' : ' disabled') + '>' + esc(L('تسجيل البيع', 'Record sale')) + '</button>' +
        '</div>' +
      '</form>' : lockCardHtml()) +
      '<section class="card"><h2 style="margin-bottom:1rem">' + esc(L('سجل المبيعات', 'Sales history')) + '</h2>' + history + '</section>' +
    '</div>';
  }

  /* ---------------- expenses ---------------- */
  var EXPENSE_CATS = [
    ['تشغيل', 'Operations'], ['إيجار', 'Rent'], ['رواتب', 'Salaries'], ['إنترنت', 'Internet'],
    ['تسويق', 'Marketing'], ['مرافق', 'Utilities'], ['أخرى', 'Other']
  ];

  function pageExpenses() {
    var total = state.expenses.reduce(function (sum, e) { return sum + num(e.amount); }, 0);
    var cats = EXPENSE_CATS.map(function (c) { return '<option value="' + esc(c[0]) + '">' + esc(L(c[0], c[1])) + '</option>'; }).join('');
    var history = state.expenses.length
      ? '<div class="table-wrap"><table><thead><tr>' +
          '<th>' + esc(L('الوصف', 'Description')) + '</th><th>' + esc(L('التصنيف', 'Category')) + '</th>' +
          '<th>' + esc(L('التاريخ', 'Date')) + '</th><th class="text-end">' + esc(L('المبلغ', 'Amount')) + '</th><th></th>' +
        '</tr></thead><tbody>' +
        state.expenses.slice().reverse().map(function (e) {
          return '<tr><td class="cell-strong">' + esc(e.title) + '</td><td>' + esc(e.category) + '</td>' +
            '<td>' + esc(e.date) + '</td><td class="text-end cell-strong">' + esc(money(e.amount)) + '</td>' +
            '<td class="text-end"><button class="btn-danger-ghost" type="button" data-del-expense="' + esc(e.id) + '" aria-label="' + esc(L('حذف المصروف', 'Delete expense')) + '">' + icon('trash', 15) + '</button></td></tr>';
        }).join('') + '</tbody></table></div>'
      : emptyState(L('لا يوجد مصروفات مسجلة.', 'No expenses recorded.'));

    return pageHead(
      'EXPENSES',
      L('المصروفات', 'Expenses'),
      L('سجّل المصروفات التي لا ترتبط بعملية بيع واحدة.', 'Track costs not assigned to a single sale.')
    ) +
    '<div class="grid-2" style="margin-bottom:1rem">' +
      statCard(L('إجمالي المصروفات', 'Total expenses'), money(total), L('كل المصروفات المسجلة', 'All recorded expenses'), 'wallet', 'amber') +
      statCard(L('عدد المصروفات', 'Expense entries'), fmt(state.expenses.length), L('عدد السجلات', 'Number of records'), 'receipt', 'blue') +
    '</div>' +
    '<div class="split">' +
      '<form class="card" id="expense-form" style="height:fit-content">' +
        '<h2 style="margin-bottom:1rem">' + esc(L('إضافة مصروف', 'Add expense')) + '</h2>' +
        '<div class="stack">' +
          field(L('وصف المصروف', 'Expense description'), 'name="title" required') +
          selectField(L('التصنيف', 'Category'), 'name="category"', cats) +
          field(L('المبلغ (جنيه)', 'Amount (EGP)'), 'name="amount" type="number" step="any" min="0" required inputmode="decimal"') +
          field(L('التاريخ', 'Date'), 'name="date" type="date" value="' + today() + '"') +
          '<button class="btn btn-primary btn-block" type="submit">' + esc(L('حفظ المصروف', 'Save expense')) + '</button>' +
        '</div>' +
      '</form>' +
      '<section class="card"><h2 style="margin-bottom:1rem">' + esc(L('سجل المصروفات', 'Expense history')) + '</h2>' + history + '</section>' +
    '</div>';
  }

  /* ---------------- pricing calculator ---------------- */
  function pageCalculator() {
    return pageHead(
      'PRICE & MARGIN',
      L('حاسبة التسعير والربح', 'Pricing & profit calculator'),
      L('احسب التكلفة الكاملة وسعر البيع وهامش الربح المستهدف.', 'Calculate full cost, selling price and target profit margin.')
    ) +
    '<div class="calc-split">' +
      '<section class="card">' +
        '<h2 style="margin-bottom:1rem">' + esc(L('أدخل تكلفة الوحدة', 'Enter unit costs')) + '</h2>' +
        '<div class="grid-2">' +
          field(L('تكلفة شراء أو تصنيع المنتج', 'Product purchase / production cost'), 'id="calc-cost" type="number" step="any" min="0" value="150" inputmode="decimal"') +
          field(L('التغليف', 'Packaging'), 'id="calc-packaging" type="number" step="any" min="0" value="10" inputmode="decimal"') +
          field(L('الشحن الذي تتحمله', 'Shipping paid by you'), 'id="calc-shipping" type="number" step="any" min="0" value="30" inputmode="decimal"') +
          field(L('تكلفة الإعلان لكل وحدة', 'Marketing per unit'), 'id="calc-marketing" type="number" step="any" min="0" value="20" inputmode="decimal"') +
          field(L('تكاليف أخرى', 'Other costs'), 'id="calc-other" type="number" step="any" min="0" value="0" inputmode="decimal"') +
          field(L('هامش الربح المستهدف %', 'Target profit margin %'), 'id="calc-margin" type="number" step="any" min="0" max="99" value="30" inputmode="decimal"') +
        '</div>' +
        '<div style="margin-top:1.25rem;border-radius:.75rem;background:#f8fafc;padding:1rem">' +
          '<div class="kv" style="border:0;padding:0"><span>' + esc(L('إجمالي تكلفة الوحدة', 'Total unit cost')) + '</span><strong id="calc-total">—</strong></div>' +
          '<div class="kv" style="border:0;padding:.5rem 0 0"><span>' + esc(L('الربح عند السعر المقترح', 'Profit at suggested price')) + '</span><strong id="calc-profit" style="color:#047857">—</strong></div>' +
        '</div>' +
      '</section>' +
      '<section class="price-panel">' +
        '<div class="label">' + esc(L('سعر البيع المقترح', 'Suggested selling price')) + '</div>' +
        '<div class="big"><span id="calc-price">—</span> <span>EGP</span></div>' +
        '<div class="rows">' +
          '<div class="kv"><span>' + esc(L('إجمالي التكلفة', 'Total cost')) + '</span><strong id="calc-out-total">—</strong></div>' +
          '<div class="kv"><span>' + esc(L('الربح المستهدف', 'Target profit')) + '</span><strong id="calc-out-profit">—</strong></div>' +
          '<div class="kv"><span>' + esc(L('هامش الربح', 'Profit margin')) + '</span><strong id="calc-out-margin">—</strong></div>' +
          '<div class="kv"><span>' + esc(L('Markup على التكلفة', 'Markup on cost')) + '</span><strong id="calc-out-markup">—</strong></div>' +
        '</div>' +
        '<p class="foot">' + esc(L('هامش الربح = الربح ÷ سعر البيع. لا تخلط بين هامش الربح والزيادة على التكلفة (Markup).', 'Profit margin = profit ÷ selling price. Do not confuse margin with markup.')) + '</p>' +
      '</section>' +
    '</div>';
  }

  /* ---------------- reports ---------------- */
  function pageReports() {
    var m = metrics();
    var max = Math.max(1, m.revenue, m.expenses, m.gross);
    function bar(label, value, color) {
      var pct = Math.max(0, Math.min(100, value / max * 100));
      return '<div><div class="bar-head"><span>' + esc(label) + '</span><strong>' + esc(money(value)) + '</strong></div>' +
        '<div class="bar-track"><div class="bar-fill ' + color + '" style="width:' + pct + '%"></div></div></div>';
    }
    return pageHead(
      'REPORTS',
      L('التقارير والتحليل', 'Reports & insights'),
      L('ملخص الأداء المالي بناءً على البيانات التي سجلتها.', 'Performance summary based on your recorded data.'),
      '<button class="btn btn-outline btn-lg" type="button" data-export="1">' + icon('download', 16) + '<span>' + esc(L('تصدير CSV', 'Export CSV')) + '</span></button>'
    ) +
    '<div class="quick-actions">' +
      '<button class="btn btn-primary" type="button" data-quickadd="sale">' + icon('plus', 16) + '<span>' + esc(L('بيع جديد', 'New sale')) + '</span></button>' +
      '<button class="btn btn-outline" type="button" data-quickadd="expense">' + icon('plus', 16) + '<span>' + esc(L('مصروف جديد', 'New expense')) + '</span></button>' +
      '<button class="btn btn-outline" type="button" data-goto="products">' + icon('plus', 16) + '<span>' + esc(L('منتج جديد', 'New product')) + '</span></button>' +
    '</div>' +
    '<div class="grid grid-3">' +
      statCard(L('الإيرادات', 'Revenue'), money(m.revenue), L('إجمالي قيمة المبيعات', 'Total sales value'), 'trending', 'blue', 'sales') +
      statCard(L('تكلفة البضاعة المباعة', 'Cost of goods sold'), money(m.cogs), L('تكلفة الوحدات المباعة', 'Cost of the units sold'), 'package', 'green', 'products') +
      statCard(L('تكاليف البيع المباشرة', 'Direct sale costs'), money(m.direct), L('شحن وتغليف وإعلان', 'Shipping, packaging, marketing'), 'receipt', 'amber', 'sales') +
      statCard(L('الربح بعد تكاليف البيع', 'Contribution profit'), money(m.gross), L('قبل المصروفات العامة', 'Before operating expenses'), 'arrowUp', 'green', 'sales') +
      statCard(L('المصروفات العامة', 'Operating expenses'), money(m.expenses), L('المصروفات المسجلة', 'Recorded expenses'), 'wallet', 'amber', 'expenses') +
      statCard(L('صافي الربح التقديري', 'Estimated net profit'), money(m.net), L('بعد المصروفات المسجلة', 'After recorded expenses'), 'dollar', m.net >= 0 ? 'green' : 'red') +
    '</div>' +
    '<section class="card is-link" data-goto="sales" role="button" tabindex="0" style="margin-top:1rem"><h2>' + esc(L('مقارنة الإيرادات والمصروفات', 'Revenue vs expenses')) + '</h2>' +
      '<div class="bars">' +
        bar(L('إجمالي الإيرادات', 'Total revenue'), m.revenue, 'bg-blue') +
        bar(L('المصروفات العامة', 'Operating expenses'), m.expenses, 'bg-amber') +
        bar(L('الربح بعد التكاليف المباشرة', 'Profit after direct costs'), m.gross, 'bg-em') +
      '</div>' +
      '<p style="margin-top:.6rem;font-size:.72rem;color:#047857;font-weight:700">' + esc(L('اضغط لعرض المبيعات', 'Tap to see the sales')) + '</p>' +
    '</section>' +
    '<div class="note-warn">' + esc(L('ملاحظة محاسبية: هذه التقارير تقديرية وتعتمد على اكتمال البيانات المدخلة. لا تشمل الضرائب أو الديون أو الإهلاك أو المخزون الافتتاحي/الختامي ما لم تسجلها ضمن التكاليف. راجع محاسبًا عند إعداد الإقرارات أو القوائم الرسمية.', 'Accounting note: These reports are estimates based on entered data. Taxes, debt, depreciation and opening/closing inventory are excluded unless recorded. Consult an accountant for statutory statements or tax filings.')) + '</div>' +
    '<div class="card" style="margin-top:1rem"><h2>' + esc(L('ملف Excel المرفق', 'Excel kit included')) + '</h2>' +
      '<p style="margin-top:.4rem;font-size:.875rem;color:#64748b">' + esc(L('نفس الحسابات في ملف إكسل ثنائي اللغة (٦ أوراق) يشتغل من غير إنترنت.', 'The same calculations in a bilingual six-sheet Excel file that works offline.')) + '</p>' +
      '<a class="btn btn-primary" style="margin-top:.9rem" href="' + CONFIG.excelPath + '" download>' + icon('download', 16) + '<span>' + esc(L('تحميل ملف Excel', 'Download the Excel kit')) + '</span></a>' +
    '</div>';
  }

  var PAGES = {
    dashboard: pageDashboard, products: pageProducts, sales: pageSales,
    expenses: pageExpenses, calculator: pageCalculator, reports: pageReports
  };

  /* ---------------- render ---------------- */
  function render() {
    applyI18n();
    renderNav();
    renderTabbar();
    renderTrial();
    var main = document.getElementById('main');
    main.innerHTML = PAGES[state.tab]() +
      '<footer class="site-footer"><span>© 2026 MAKASBAK</span><span>' +
      esc(L('أداة تنظيمية وليست برنامجًا محاسبيًا أو ضريبيًا معتمدًا.', 'A business organizer, not certified accounting or tax software.')) +
      '</span></footer>';
    bind();
  }


  /* ---------------- bottom tabs + quick add ---------------- */
  var TAB_ITEMS = [
    ['dashboard', 'dashboard', ['الرئيسية', 'Home']],
    ['sales', 'bag', ['المبيعات', 'Sales']],
    ['expenses', 'wallet', ['المصروفات', 'Expenses']],
    ['products', 'package', ['المنتجات', 'Products']],
    ['reports', 'chart', ['التقارير', 'Reports']]
  ];

  function renderTabbar() {
    var bar = document.getElementById('tabbar');
    if (!bar) return;
    bar.innerHTML = TAB_ITEMS.map(function (item) {
      var active = state.tab === item[0];
      return '<button type="button" data-tab="' + item[0] + '"' + (active ? ' aria-current="true"' : '') + '>' +
        icon(item[1], 20) + '<span>' + esc(L(item[2][0], item[2][1])) + '</span></button>';
    }).join('') +
      '<button type="button" id="tab-more">' + icon('dashboard', 20) + '<span>' + esc(L('المزيد', 'More')) + '</span></button>';
  }

  function closeQuickAdd() {
    var host = document.getElementById('quickadd');
    var backdrop = document.getElementById('sheet-backdrop');
    if (host) { host.hidden = true; host.innerHTML = ''; }
    if (backdrop) backdrop.hidden = true;
  }

  function quickAddHtml(kind) {
    var productOptions = state.products.map(function (p) {
      return '<option value="' + esc(p.id) + '">' + esc(p.name) + ' — ' + esc(L('المتاح', 'available')) + ': ' + esc(fmt(p.stock)) + '</option>';
    }).join('');
    var cats = EXPENSE_CATS.map(function (c) { return '<option value="' + esc(c[0]) + '">' + esc(L(c[0], c[1])) + '</option>'; }).join('');
    var first = state.products[0];

    var salePanel =
      '<form id="qa-sale">' +
        selectField(L('المنتج', 'Product'), 'name="productId"', productOptions) +
        field(L('الكمية', 'Quantity'), 'name="qty" type="number" min="1" step="1" value="1" inputmode="numeric" required') +
        field(L('سعر بيع الوحدة', 'Unit selling price'), 'name="unitPrice" type="number" step="any" min="0" value="' + esc(first ? first.price : '') + '" inputmode="decimal" required') +
        '<details><summary>' + esc(L('تكاليف إضافية (اختياري)', 'Extra costs (optional)')) + '</summary>' +
          '<div class="stack" style="margin-top:.5rem">' +
            field(L('الشحن', 'Shipping'), 'name="shipping" type="number" step="any" min="0" value="0" inputmode="decimal"') +
            field(L('التغليف', 'Packaging'), 'name="packaging" type="number" step="any" min="0" value="0" inputmode="decimal"') +
            field(L('الإعلان', 'Marketing'), 'name="marketing" type="number" step="any" min="0" value="0" inputmode="decimal"') +
            field(L('التاريخ', 'Date'), 'name="date" type="date" value="' + today() + '"') +
          '</div>' +
        '</details>' +
        '<div class="qa-preview" id="qa-preview"></div>' +
        '<button class="btn btn-primary qa-save" type="submit">' + icon('check', 16) + '<span>' + esc(L('سجّل البيع', 'Record the sale')) + '</span></button>' +
      '</form>';

    var expensePanel =
      '<form id="qa-expense">' +
        field(L('وصف المصروف', 'Expense description'), 'name="title" required') +
        field(L('المبلغ (جنيه)', 'Amount (EGP)'), 'name="amount" type="number" step="any" min="0" inputmode="decimal" required') +
        selectField(L('التصنيف', 'Category'), 'name="category"', cats) +
        field(L('التاريخ', 'Date'), 'name="date" type="date" value="' + today() + '"') +
        '<button class="btn btn-primary qa-save" type="submit">' + icon('check', 16) + '<span>' + esc(L('احفظ المصروف', 'Save the expense')) + '</span></button>' +
      '</form>';

    return '<div class="qa-head"><h2>' + esc(L('سجّل حركة', 'Record a movement')) + '</h2>' +
        '<button class="qa-close" type="button" data-qa-close="1" aria-label="' + esc(L('إغلاق', 'Close')) + '">✕</button></div>' +
      '<div class="seg">' +
        '<button type="button" data-qa-kind="sale" aria-pressed="' + (kind === 'sale' ? 'true' : 'false') + '">' + esc(L('بيع', 'Sale')) + '</button>' +
        '<button type="button" data-qa-kind="expense" aria-pressed="' + (kind === 'expense' ? 'true' : 'false') + '">' + esc(L('مصروف', 'Expense')) + '</button>' +
      '</div>' +
      '<div id="qa-panel">' + (kind === 'expense' ? expensePanel : salePanel) + '</div>';
  }

  function bindQuickAdd(kind) {
    var host = document.getElementById('quickadd');
    var panel = document.getElementById('qa-panel');

    function updatePreview() {
      var form = document.getElementById('qa-sale');
      if (!form) return;
      var product = state.products.filter(function (p) { return p.id === form.elements.productId.value; })[0];
      var qty = num(form.elements.qty.value);
      var price = num(form.elements.unitPrice.value);
      var direct = num(form.elements.shipping.value) + num(form.elements.packaging.value) + num(form.elements.marketing.value);
      var total = (price - (product ? num(product.cost) : 0)) * qty - direct;
      var el = document.getElementById('qa-preview');
      if (el) el.textContent = L('الربح التقديري: ' + money(total), 'Estimated profit: ' + money(total));
    }

    var sale = document.getElementById('qa-sale');
    if (sale) {
      sale.addEventListener('input', updatePreview);
      sale.elements.productId.addEventListener('change', function () {
        var p = state.products.filter(function (x) { return x.id === sale.elements.productId.value; })[0];
        if (p) sale.elements.unitPrice.value = p.price;
        updatePreview();
      });
      sale.addEventListener('submit', function (event) {
        event.preventDefault();
        if (!canRecordSale()) { closeQuickAdd(); openActivation(); return; }
        var product = state.products.filter(function (p) { return p.id === sale.elements.productId.value; })[0];
        var qty = num(sale.elements.qty.value);
        if (!product || qty <= 0) return;
        state.sales.push({
          id: uid(), productId: product.id, productName: product.name, qty: qty,
          unitPrice: num(sale.elements.unitPrice.value), unitCost: num(product.cost),
          shipping: num(sale.elements.shipping.value), packaging: num(sale.elements.packaging.value),
          marketing: num(sale.elements.marketing.value), date: sale.elements.date.value || today()
        });
        state.products = state.products.map(function (p) {
          return p.id === product.id ? Object.assign({}, p, { stock: Math.max(0, num(p.stock) - qty) }) : p;
        });
        trial.count = trial.count + 1;
        saveTrial(); saveSales(); saveProducts(); state.demo = false; write(KEYS.demo, 'cleared');
        closeQuickAdd(); render(); toast(L('تم تسجيل البيع', 'Sale recorded'));
      });
      updatePreview();
    }

    var expense = document.getElementById('qa-expense');
    if (expense) {
      expense.addEventListener('submit', function (event) {
        event.preventDefault();
        var title = expense.elements.title.value.trim();
        if (!title) return;
        state.expenses.push({
          id: uid(), title: title, category: expense.elements.category.value,
          amount: num(expense.elements.amount.value), date: expense.elements.date.value || today()
        });
        saveExpenses(); state.demo = false; write(KEYS.demo, 'cleared');
        closeQuickAdd(); render(); toast(L('تم حفظ المصروف', 'Expense saved'));
      });
    }

    host.onclick = function (event) {
      if (event.target.closest('[data-qa-close]')) { closeQuickAdd(); return; }
      var kindBtn = event.target.closest('[data-qa-kind]');
      if (kindBtn) {
        var k = kindBtn.getAttribute('data-qa-kind');
        host.innerHTML = quickAddHtml(k);
        bindQuickAdd(k);
      }
    };
  }

  function openQuickAdd(kind) {
    kind = kind || 'sale';
    if (kind === 'sale' && !state.products.length) {
      state.tab = 'products'; render();
      toast(L('أضف منتجًا الأول وبعدها تسجّل البيع', 'Add a product first, then record the sale'));
      return;
    }
    var host = document.getElementById('quickadd');
    var backdrop = document.getElementById('sheet-backdrop');
    if (!host) return;
    host.innerHTML = quickAddHtml(kind);
    host.hidden = false;
    if (backdrop) backdrop.hidden = false;
    bindQuickAdd(kind);
  }

  function toggleSidebar(open) {
    var side = document.querySelector('.sidebar');
    var backdrop = document.getElementById('sheet-backdrop');
    if (!side) return;
    var next = open === undefined ? !side.classList.contains('open') : open;
    side.classList.toggle('open', next);
    if (backdrop) backdrop.hidden = !next;
  }

  function bind() {
    /* navigation + delegated actions */
    document.getElementById('nav').onclick = function (event) {
      var btn = event.target.closest('[data-tab]');
      if (!btn) return;
      state.tab = btn.getAttribute('data-tab');
      searchTerm = '';
      toggleSidebar(false);
      render();
    };

    var bar = document.getElementById('tabbar');
    if (bar) {
      bar.onclick = function (event) {
        if (event.target.closest('#tab-more')) { toggleSidebar(true); return; }
        var btn = event.target.closest('[data-tab]');
        if (!btn) return;
        state.tab = btn.getAttribute('data-tab');
        searchTerm = '';
        render();
      };
    }



    var backdrop = document.getElementById('sheet-backdrop');
    if (backdrop) backdrop.onclick = function () { toggleSidebar(false); closeQuickAdd(); };



    var side = document.querySelector('.sidebar');
    if (side) side.addEventListener('click', function (event) {
      if (event.target.closest('[data-tab]')) toggleSidebar(false);
    });

    document.getElementById('main').addEventListener('click', function (event) {
      var qa = event.target.closest('[data-quickadd]');
      if (qa) { openQuickAdd(qa.getAttribute('data-quickadd')); return; }

      var go = event.target.closest('[data-goto]');
      if (go) { state.tab = go.getAttribute('data-goto'); searchTerm = ''; render(); return; }

      var exp = event.target.closest('[data-export]');
      if (exp) { exportCsv(); return; }

      var delProduct = event.target.closest('[data-del-product]');
      if (delProduct) {
        var pid = delProduct.getAttribute('data-del-product');
        var prod = state.products.filter(function (p) { return p.id === pid; })[0];
        if (prod && confirm(L('حذف المنتج «' + prod.name + '»؟', 'Delete product "' + prod.name + '"?'))) {
          state.products = state.products.filter(function (p) { return p.id !== pid; });
          saveProducts(); state.demo = false; write(KEYS.demo, 'cleared');
          render(); toast(L('تم حذف المنتج', 'Product deleted'));
        }
        return;
      }

      var delSale = event.target.closest('[data-del-sale]');
      if (delSale) {
        var sid = delSale.getAttribute('data-del-sale');
        if (confirm(L('حذف عملية البيع؟ المخزون لن يُرجع تلقائيًا.', 'Delete this sale? Stock is not restored automatically.'))) {
          state.sales = state.sales.filter(function (s) { return s.id !== sid; });
          saveSales(); state.demo = false; write(KEYS.demo, 'cleared');
          render(); toast(L('تم حذف عملية البيع', 'Sale deleted'));
        }
        return;
      }

      var delExpense = event.target.closest('[data-del-expense]');
      if (delExpense) {
        var eid = delExpense.getAttribute('data-del-expense');
        if (confirm(L('حذف هذا المصروف؟', 'Delete this expense?'))) {
          state.expenses = state.expenses.filter(function (e) { return e.id !== eid; });
          saveExpenses(); state.demo = false; write(KEYS.demo, 'cleared');
          render(); toast(L('تم حذف المصروف', 'Expense deleted'));
        }
      }
    });

    /* products */
    var productForm = document.getElementById('product-form');
    if (productForm) {
      var hint = document.getElementById('product-margin-hint');
      var updateHint = function () {
        var cost = num(productForm.elements.cost.value), price = num(productForm.elements.price.value);
        if (!price) { hint.textContent = L('هامش الربح: —', 'Margin: —'); return; }
        hint.textContent = L('هامش الربح: ' + pct(marginOf(cost, price)) + ' · ربح الوحدة ' + money(price - cost),
          'Margin: ' + pct(marginOf(cost, price)) + ' · ' + money(price - cost) + ' per unit');
      };
      productForm.addEventListener('input', updateHint);
      productForm.addEventListener('submit', function (event) {
        event.preventDefault();
        var name = productForm.elements.name.value.trim();
        if (!name) return;
        state.products.push({
          id: uid(), name: name, category: productForm.elements.category.value.trim(),
          cost: num(productForm.elements.cost.value), price: num(productForm.elements.price.value), stock: num(productForm.elements.stock.value)
        });
        saveProducts(); state.demo = false; write(KEYS.demo, 'cleared');
        render(); toast(L('تم حفظ المنتج', 'Product saved'));
      });
    }

    var search = document.getElementById('product-search');
    if (search) {
      search.addEventListener('input', function () {
        searchTerm = search.value;
        document.getElementById('product-rows').innerHTML = productRows();
      });
    }

    /* sales */
    var saleForm = document.getElementById('sale-form');
    if (saleForm) {
      var preview = document.getElementById('sale-preview');
      var updatePreview = function () {
        var product = state.products.filter(function (p) { return p.id === saleForm.elements.productId.value; })[0];
        var qty = num(saleForm.elements.qty.value);
        var unitPrice = num(saleForm.elements.unitPrice.value);
        var direct = num(saleForm.elements.shipping.value) + num(saleForm.elements.packaging.value) + num(saleForm.elements.marketing.value);
        var unitCost = product ? num(product.cost) : 0;
        var grossUnit = unitPrice - unitCost;
        var total = grossUnit * qty - direct;
        var perUnit = qty ? total / qty : 0;
        var warn = product && qty > num(product.stock)
          ? '<div class="preview-note" style="color:#b91c1c">' + esc(L('الكمية أكبر من المخزون المتاح (' + fmt(product.stock) + ').', 'Quantity exceeds available stock (' + fmt(product.stock) + ').')) + '</div>'
          : '';
        preview.innerHTML =
          '<div class="preview-row"><span>' + esc(L('الربح التقديري', 'Estimated profit')) + '</span><strong>' + esc(money(total)) + '</strong></div>' +
          '<div class="preview-note">' + esc(L(
            'ربح الوحدة ' + fmt(grossUnit) + ' جنيه قبل الشحن والتغليف والإعلان · صافي الوحدة ' + fmt(perUnit) + ' جنيه بعد التكاليف المباشرة',
            'Unit profit ' + fmt(grossUnit) + ' EGP before direct costs · net ' + fmt(perUnit) + ' EGP per unit after direct costs')) + '</div>' + warn;
      };
      saleForm.addEventListener('input', updatePreview);
      saleForm.elements.productId.addEventListener('change', function () {
        var product = state.products.filter(function (p) { return p.id === saleForm.elements.productId.value; })[0];
        if (product) saleForm.elements.unitPrice.value = product.price;
        updatePreview();
      });
      saleForm.addEventListener('submit', function (event) {
        event.preventDefault();
        if (!canRecordSale()) { openActivation(); return; }
        var product = state.products.filter(function (p) { return p.id === saleForm.elements.productId.value; })[0];
        if (!product) return;
        var qty = num(saleForm.elements.qty.value);
        if (qty <= 0) return;
        state.sales.push({
          id: uid(), productId: product.id, productName: product.name, qty: qty,
          unitPrice: num(saleForm.elements.unitPrice.value), unitCost: num(product.cost),
          shipping: num(saleForm.elements.shipping.value), packaging: num(saleForm.elements.packaging.value),
          marketing: num(saleForm.elements.marketing.value), date: saleForm.elements.date.value || today()
        });
        state.products = state.products.map(function (p) {
          return p.id === product.id ? Object.assign({}, p, { stock: Math.max(0, num(p.stock) - qty) }) : p;
        });
        trial.count = trial.count + 1;
        saveTrial();
        saveSales(); saveProducts(); state.demo = false; write(KEYS.demo, 'cleared');
        render(); toast(L('تم تسجيل البيع', 'Sale recorded'));
      });
      updatePreview();
    }

    /* expenses */
    var expenseForm = document.getElementById('expense-form');
    if (expenseForm) {
      expenseForm.addEventListener('submit', function (event) {
        event.preventDefault();
        var title = expenseForm.elements.title.value.trim();
        if (!title) return;
        state.expenses.push({
          id: uid(), title: title, category: expenseForm.elements.category.value,
          amount: num(expenseForm.elements.amount.value), date: expenseForm.elements.date.value || today()
        });
        saveExpenses(); state.demo = false; write(KEYS.demo, 'cleared');
        render(); toast(L('تم حفظ المصروف', 'Expense saved'));
      });
    }

    /* activation form inside the blocked sales page */
    var inlineActivate = document.getElementById('activate-inline');
    if (inlineActivate) bindActivateForm(inlineActivate, document.getElementById('activate-inline-err'));

    /* calculator */
    if (document.getElementById('calc-cost')) {
      var calcInputs = document.querySelectorAll('.calc-split input');
      Array.prototype.forEach.call(calcInputs, function (input) { input.addEventListener('input', calcCompute); });
      calcCompute();
    }
  }

  function calcCompute() {
    var get = function (id) { return document.getElementById(id); };
    if (!get('calc-cost')) return;
    var cost = num(get('calc-cost').value), pack = num(get('calc-packaging').value),
      ship = num(get('calc-shipping').value), mkt = num(get('calc-marketing').value),
      other = num(get('calc-other').value), margin = num(get('calc-margin').value);
    var total = cost + pack + ship + mkt + other;
    var price = margin >= 100 ? 0 : total / (1 - margin / 100);
    var profit = price - total;
    var markup = total ? profit / total * 100 : 0;
    get('calc-total').textContent = money(total);
    get('calc-profit').textContent = money(profit);
    get('calc-price').textContent = fmt(price);
    get('calc-out-total').textContent = money(total);
    get('calc-out-profit').textContent = money(profit);
    get('calc-out-margin').textContent = pct(margin);
    get('calc-out-markup').textContent = pct(markup);
  }

  /* ---------------- global controls ---------------- */
  function boot() {
    load();
    render();

    document.getElementById('lang-btn').addEventListener('click', function () {
      state.lang = state.lang === 'ar' ? 'en' : 'ar';
      write(KEYS.lang, state.lang);
      render();
    });

    document.getElementById('export-btn').addEventListener('click', exportCsv);

    document.addEventListener('click', function (event) {
      var target = event.target;
      if (!target || !target.closest) return;
      if (target.closest('[data-activate-open]')) { event.preventDefault(); openActivation(); return; }
      if (target.closest('[data-activate-close]')) { event.preventDefault(); closeActivation(); return; }
      if (target.id === 'activate-modal') closeActivation();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeActivation();
    });

    document.getElementById('reset-demo').addEventListener('click', function () {
      if (!confirm(L('مسح كل البيانات والبدء من الصفر؟ لا يمكن التراجع.', 'Clear all data and start from scratch? This cannot be undone.'))) return;
      state.products = []; state.sales = []; state.expenses = [];
      saveProducts(); saveSales(); saveExpenses();
      write(KEYS.demo, 'cleared'); state.demo = false;
      render(); toast(L('تم مسح البيانات. ابدأ بإضافة منتجك الأول.', 'Data cleared. Start by adding your first product.'));
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
