/* MAKASBAK — install prompt + service worker registration.
   Keeps the install hint honest: the button only appears when the browser
   offers a real install; otherwise the card shows the steps for that browser. */
(function () {
  'use strict';

  var TEXT = {
    title: ['ثبّت مكسبك', 'Install MAKASBAK'],
    text: ['خليه زي أي تطبيق على شاشتك، ويفتح من غير متصفح.', 'Keep it on your home screen like any app, and open it without a browser.'],
    btn: ['تثبيت التطبيق', 'Install the app'],
    android: ['من قائمة المتصفح (⋮) اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».', 'In the browser menu (⋮) choose "Install app" or "Add to Home screen".'],
    ios: ['من سفاري: زرار المشاركة، وبعدها «إضافة إلى الشاشة الرئيسية».', 'In Safari: the share button, then "Add to Home Screen".'],
    desktop: ['من أيقونة التثبيت في شريط العنوان، أو قائمة المتصفح ← «تثبيت مكسبك».', 'Use the install icon in the address bar, or the browser menu → "Install MAKASBAK".'],
    done: ['متثبت بالفعل على الجهاز ده.', 'Already installed on this device.']
  };

  function L(pair) {
    return document.documentElement.lang === 'en' ? pair[1] : pair[0];
  }

  var deferred = null;
  var card = null;

  function isStandalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true;
  }

  function isIos() {
    var ua = navigator.userAgent;
    return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  function isAndroid() {
    return /Android/i.test(navigator.userAgent);
  }

  function render() {
    if (!card) card = document.getElementById('install-card');
    if (!card) return;
    if (isStandalone()) { card.hidden = true; return; }
    card.hidden = false;

    var t = card.querySelector('[data-install="title"]');
    var p = card.querySelector('[data-install="text"]');
    var b = card.querySelector('[data-install="btn"]');
    var hint = card.querySelector('[data-install="hint"]');
    if (t) t.textContent = L(TEXT.title);
    if (p) p.textContent = L(TEXT.text);
    if (b) { b.textContent = L(TEXT.btn); b.hidden = !deferred; }
    if (hint) {
      hint.hidden = !!deferred;
      if (!deferred) hint.textContent = L(isIos() ? TEXT.ios : (isAndroid() ? TEXT.android : TEXT.desktop));
    }
  }

  function boot() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').catch(function () {});
      });
    }

    window.addEventListener('beforeinstallprompt', function (event) {
      event.preventDefault();
      deferred = event;
      render();
    });

    window.addEventListener('appinstalled', function () {
      deferred = null;
      var el = document.getElementById('install-card');
      if (el) el.hidden = true;
      if (window.__makasbakToast) window.__makasbakToast(L(TEXT.title));
    });

    document.addEventListener('click', function (event) {
      var btn = event.target.closest && event.target.closest('#install-btn');
      if (!btn || !deferred) return;
      event.preventDefault();
      deferred.prompt();
      deferred.userChoice.then(function () { deferred = null; render(); });
    });

    // Follow the app's language toggle.
    var html = document.documentElement;
    if (window.MutationObserver) {
      new MutationObserver(render).observe(html, { attributes: true, attributeFilter: ['lang'] });
    }

    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
