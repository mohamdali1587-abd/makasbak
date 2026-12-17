/* MAKASBAK — sales page (buy.html)
   Manual transfer only: no card processing, no gateway. The buyer pays by
   Vodafone Cash / InstaPay and sends the receipt on WhatsApp. */
(function () {
  'use strict';

  var CONFIG = {
    whatsapp: '201026666802',
    price: 149,
    product: 'MAKASBAK – مكسبك',
    /* Fill these two before sharing the page publicly. While empty, the page
       shows a marked placeholder and sends the buyer to WhatsApp instead. */
    vodafoneCash: '01090799690',
    instapay: '01090799690'
  };

  var I18N = {
    badge: ['دفع يدوي · مراجعة بشرية', 'Manual payment · reviewed by a human'],
    eyebrow: ['باقة المشروعات الصغيرة', 'SMALL BUSINESS KIT'],
    h1a: ['اعرف مكسبك الحقيقي.', 'Know your real profit.'],
    h1b: ['وقرّر بأرقام صح.', 'Decide on real numbers.'],
    lead: ['أداة عربية بسيطة تتابع بيها المنتجات والمخزون والمبيعات والمصروفات، وتحسب سعر البيع والربح الحقيقي بعد كل التكاليف. تشتغل على الموبايل والكمبيوتر، وبياناتك محفوظة على جهازك.',
      'A simple bilingual toolkit to track products, stock, sales and expenses, price your items and see what your business really earns. Works on phone and desktop, with your data kept on your own device.'],
    priceLbl: ['سعر الإطلاق', 'Launch price'],
    priceNote: ['دفعة واحدة. مفيش اشتراك شهري.', 'One payment. No recurring subscription.'],
    orderTitle: ['إتمام الشراء', 'Complete your order'],
    orderSub: ['حوّل المبلغ بالظبط، وبعدها ابعت الإيصال على واتساب.', 'Transfer the exact amount, then send the receipt on WhatsApp.'],
    vodaName: ['فودافون كاش', 'Vodafone Cash'],
    instaName: ['إنستاباي', 'InstaPay'],
    copy: ['نسخ', 'Copy'],
    copy2: ['نسخ', 'Copy'],
    copied: ['تم النسخ', 'Copied'],
    flag: ['بيانات التحويل لسه بتتظبط. قبل ما تحوّل أي مبلغ، ابعتلنا على واتساب نتأكدلك من رقم المحفظة الصح في نفس اللحظة.',
      'Transfer details are still being finalised. Before sending money, message us on WhatsApp and we will confirm the correct wallet number right away.'],
    step1: ['حوّل 149 جنيه على فودافون كاش أو إنستاباي.', 'Transfer 149 EGP by Vodafone Cash or InstaPay.'],
    step2: ['خد لقطة شاشة لإيصال التحويل.', 'Take a screenshot of the transfer receipt.'],
    step3: ['ابعتها على واتساب ومعاها اسمك ورقمك.', 'Send it on WhatsApp with your name and number.'],
    cta: ['كلّمنا على واتساب وأكمل الشراء', 'Message us on WhatsApp to order'],
    excelBtn: ['تحميل ملف Excel المرفق (نسخة مصححة)', 'Download the Excel kit (corrected)'],
    fine: ['مفيش دفع أونلاين على الصفحة دي. التحويل يدوي، والتفعيل بيتم بعد مراجعة الإيصال.',
      'No online payment on this page. Transfer is manual and access is granted after the receipt is reviewed.'],
    back: ['رجوع للتطبيق', 'Back to the app'],
    footNote: ['أداة تنظيمية وليست برنامجًا محاسبيًا أو ضريبيًا معتمدًا.', 'A business organizer, not certified accounting or tax software.'],
    f1: ['متابعة المنتجات والمخزون', 'Products & stock tracking'],
    f2: ['تسجيل المبيعات والمصروفات', 'Sales and expense records'],
    f3: ['حاسبة تسعير وربح', 'Pricing and profit calculator'],
    f4: ['تقارير وتصدير CSV', 'Reports and CSV export'],
    f5: ['تطبيق ويب + ملف Excel', 'Web app + Excel companion'],
    f6: ['سعر إطلاق لمرة واحدة', 'One-time launch price'],
    f7: ['تجربة 10 عمليات بيع قبل الدفع', 'Free trial of 10 sales before you pay'],
    shotsEyebrow: ['من داخل البرنامج', 'INSIDE THE APP'],
    shotsTitle: ['شوف البرنامج نفسه، مش كلام عنه', 'See the app itself, not a description'],
    shotsSub: ['صور حقيقية من التطبيق ببيانات مشروع تجاري: منتجات ومخزون، مبيعات، مصروفات، وحسابات الربح. اسحب لليسار تشوف الباقي.',
      'Real screenshots of the app with a working shop\u2019s data: products and stock, sales, expenses and profit figures. Swipe to see the rest.'],
    shot1: ['الرئيسية', 'Dashboard'],
    shot2: ['المنتجات والمخزون', 'Products & stock'],
    shot3: ['تسجيل المبيعات', 'Record sales'],
    shot4: ['حاسبة التسعير', 'Price calculator'],
    shot5: ['التقارير', 'Reports'],
    shot6: ['النسخة الإنجليزية', 'English view'],
    shotsNote: ['التجربة 10 عمليات بيع كاملة. بعدها كود تفعيل واحد يفتح البرنامج على جهازك بلا حدود.',
      'The trial covers 10 full sales. After that, one activation code unlocks the app on your device.']
  };

  var FEATURES = ['f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7'];
  var lang = 'ar';

  function L(ar, en) { return lang === 'ar' ? ar : en; }
  function key(name) { var pair = I18N[name]; return pair ? L(pair[0], pair[1]) : name; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  function applyLang() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    Array.prototype.forEach.call(document.querySelectorAll('[data-i18n]'), function (el) {
      el.textContent = key(el.getAttribute('data-i18n'));
    });
    document.getElementById('lang-btn').textContent = lang === 'ar' ? 'EN' : 'عربي';
    document.getElementById('features').innerHTML = FEATURES.map(function (f) {
      return '<div class="feature"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg><span>' + esc(key(f)) + '</span></div>';
    }).join('');
    renderPay();
    try { localStorage.setItem('makasbak_lang', lang); } catch (e) {}
  }

  function renderPay() {
    var voda = CONFIG.vodafoneCash.trim();
    var insta = CONFIG.instapay.trim();
    var vodaEl = document.getElementById('voda-num');
    var instaEl = document.getElementById('insta-num');
    vodaEl.textContent = voda || '01XXXXXXXXX';
    instaEl.textContent = insta || 'name@instapay';
    vodaEl.classList.toggle('placeholder', !voda);
    instaEl.classList.toggle('placeholder', !insta);
    document.getElementById('voda-copy').disabled = !voda;
    document.getElementById('insta-copy').disabled = !insta;
    var flag = document.querySelector('[data-i18n="flag"]');
    flag.style.display = (voda && insta) ? 'none' : 'block';
  }

  function waLink() {
    var text = L(
      'مرحبًا، عايز أشتري ' + CONFIG.product + ' بسعر ' + CONFIG.price + ' جنيه. اسمي: ... ورقم التحويل: ...',
      'Hello, I would like to buy ' + CONFIG.product + ' for ' + CONFIG.price + ' EGP. My name: ... Transfer reference: ...'
    );
    return 'https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(text);
  }

  function copy(value, button) {
    if (!value) return;
    var done = function () {
      var original = button.textContent;
      button.textContent = L(I18N.copied[0], I18N.copied[1]);
      setTimeout(function () { button.textContent = original; }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(value).then(done, function () {});
    } else {
      var input = document.createElement('input');
      input.value = value;
      document.body.appendChild(input);
      input.select();
      try { document.execCommand('copy'); done(); } catch (e) {}
      document.body.removeChild(input);
    }
  }

  function boot() {
    try { lang = localStorage.getItem('makasbak_lang') === 'en' ? 'en' : 'ar'; } catch (e) {}
    applyLang();
    document.getElementById('wa-btn').href = waLink();
    document.getElementById('lang-btn').addEventListener('click', function () {
      lang = lang === 'ar' ? 'en' : 'ar';
      applyLang();
      document.getElementById('wa-btn').href = waLink();
    });
    document.getElementById('voda-copy').addEventListener('click', function () { copy(CONFIG.vodafoneCash.trim(), this); });
    document.getElementById('insta-copy').addEventListener('click', function () { copy(CONFIG.instapay.trim(), this); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
