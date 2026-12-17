/* MAKASBAK — مكسبك
   Static, offline-first profit tracker for small shops.
   Data lives in localStorage on this device: no login, no server. */
(function () {
  'use strict';

  var CONFIG = {
    excelPath: 'assets/MAKASBAK_Bilingual_MVP_Kit_fixed.xlsx',
    whatsapp: '201026666802',
    price: 149
  };

  var KEYS = {
    products: 'makasbak_products',
    sales: 'makasbak_sales',
    expenses: 'makasbak_expenses',
    lang: 'makasbak_lang',
    demo: 'makasbak_demo'
  };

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
    check: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>'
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
    excel: ['ملف Excel', 'Excel kit'],
    export: ['تصدير البيانات', 'Export data'],
    workspace: ['مساحة العمل', 'Workspace'],
    demoTitle: ['نسخة تجريبية', 'Demo data'],
    demoText: ['بياناتك محفوظة على هذا الجهاز. صدّر نسخة احتياطية بانتظام.', 'Your data is saved on this device. Export a backup regularly.'],
    demoReset: ['امسح البيانات التجريبية', 'Clear demo data'],
    kitTitle: ['ملف Excel المرفق', 'Excel kit included'],
    kitText: ['نسخة إكسل عربي/إنجليزي بنفس الحسابات، تشتغل من غير إنترنت.', 'A bilingual Excel version with the same calculations, works offline.'],
    kitBtn: ['تحميل ملف Excel', 'Download the Excel kit'],
    navDashboard: ['الرئيسية', 'Dashboard'],
    navProducts: ['المنتجات والمخزون', 'Products & stock'],
    navSales: ['المبيعات', 'Sales'],
    navExpenses: ['المصروفات', 'Expenses'],
    navCalculator: ['حاسبة التسعير', 'Price calculator'],
    navReports: ['التقارير', 'Reports']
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

  function seedData() {
    return {
      products: [
        { id: 'p1', name: L('منتج تجريبي', 'Sample product'), category: L('منتجات عامة', 'General'), cost: 150, price: 300, stock: 18 },
        { id: 'p2', name: L('منتج تجريبي 2', 'Sample product 2'), category: L('إكسسوارات', 'Accessories'), cost: 80, price: 160, stock: 25 }
      ],
      sales: [
        { id: 's1', productId: 'p1', productName: L('منتج تجريبي', 'Sample product'), qty: 2, unitPrice: 300, unitCost: 150, shipping: 30, packaging: 10, marketing: 20, date: today() }
      ],
      expenses: [
        { id: 'e1', title: L('اشتراك إنترنت', 'Internet subscription'), category: L('إنترنت', 'Internet'), amount: 250, date: today() }
      ]
    };
  }

  function load() {
    state.lang = read(KEYS.lang, 'ar') === 'en' ? 'en' : 'ar';
    var seeded = read(KEYS.products, null);
    if (!seeded) {
      var s = seedData();
      write(KEYS.products, s.products);
      write(KEYS.sales, s.sales);
      write(KEYS.expenses, s.expenses);
      try { localStorage.setItem(KEYS.demo, 'seeded'); } catch (e) {}
      state.products = s.products; state.sales = s.sales; state.expenses = s.expenses; state.demo = true;
    } else {
      state.products = seeded || [];
      state.sales = read(KEYS.sales, []);
      state.expenses = read(KEYS.expenses, []);
      state.demo = read(KEYS.demo, 'cleared') === 'seeded';
    }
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

  function statCard(label, value, sub, iconName, tone) {
    return '<div class="stat"><div class="stat-top">' +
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
            '<td class="cell-muted">' + esc(s.date) + '</td>' +
            '<td>' + esc(s.qty) + '</td>' +
            '<td class="text-end profit">' + esc(money(saleProfit(s))) + '</td></tr>';
        }).join('') + '</tbody></table></div>'
      : emptyState(L('لا توجد مبيعات بعد. سجّل أول عملية بيع.', 'No sales yet. Add your first sale.'));

    return pageHead(
      'MAKASBAK OVERVIEW',
      L('ملخص مشروعك', 'Business overview'),
      L('صورة واضحة عن مبيعاتك وتكاليفك ومكسبك.', 'A clear view of sales, costs and profit.'),
      '<button class="btn btn-primary btn-lg" type="button" data-goto="sales">' + icon('plus', 17) + '<span>' + esc(L('تسجيل عملية بيع', 'Add a sale')) + '</span></button>'
    ) +
    '<div class="grid grid-4">' +
      statCard(L('إجمالي المبيعات', 'Total revenue'), money(m.revenue), L('قيمة المنتجات المباعة', 'Value of items sold'), 'trending', 'blue') +
      statCard(L('الربح قبل المصروفات العامة', 'Gross contribution'), money(m.gross), L('بعد التكاليف المباشرة للبيع', 'After direct sale costs'), 'arrowUp', 'green') +
      statCard(L('المصروفات العامة', 'Operating expenses'), money(m.expenses), L('المصروفات المسجلة', 'Recorded expenses'), 'wallet', 'amber') +
      statCard(L('صافي الربح التقديري', 'Estimated net profit'), money(m.net), L('قبل الضرائب والتكاليف غير المسجلة', 'Before taxes and unrecorded costs'), 'dollar', m.net >= 0 ? 'green' : 'red') +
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
      '<form class="card" id="sale-form" style="height:fit-content">' +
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
          '<button class="btn btn-primary btn-block" type="submit"' + (state.products.length ? '' : ' disabled') + '>' + esc(L('تسجيل البيع', 'Record sale')) + '</button>' +
        '</div>' +
      '</form>' +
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
    '<div class="grid grid-4" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr))">' +
      statCard(L('الإيرادات', 'Revenue'), money(m.revenue), L('إجمالي قيمة المبيعات', 'Total sales value'), 'trending', 'blue') +
      statCard(L('تكلفة البضاعة المباعة', 'Cost of goods sold'), money(m.cogs), L('تكلفة الوحدات المباعة', 'Cost of the units sold'), 'package', 'green') +
      statCard(L('تكاليف البيع المباشرة', 'Direct sale costs'), money(m.direct), L('شحن وتغليف وإعلان', 'Shipping, packaging, marketing'), 'receipt', 'amber') +
      statCard(L('الربح بعد تكاليف البيع', 'Contribution profit'), money(m.gross), L('قبل المصروفات العامة', 'Before operating expenses'), 'arrowUp', 'green') +
      statCard(L('المصروفات العامة', 'Operating expenses'), money(m.expenses), L('المصروفات المسجلة', 'Recorded expenses'), 'wallet', 'amber') +
      statCard(L('صافي الربح التقديري', 'Estimated net profit'), money(m.net), L('بعد المصروفات المسجلة', 'After recorded expenses'), 'dollar', m.net >= 0 ? 'green' : 'red') +
    '</div>' +
    '<section class="card" style="margin-top:1rem"><h2>' + esc(L('مقارنة الإيرادات والمصروفات', 'Revenue vs expenses')) + '</h2>' +
      '<div class="bars">' +
        bar(L('إجمالي الإيرادات', 'Total revenue'), m.revenue, 'bg-blue') +
        bar(L('المصروفات العامة', 'Operating expenses'), m.expenses, 'bg-amber') +
        bar(L('الربح بعد التكاليف المباشرة', 'Profit after direct costs'), m.gross, 'bg-em') +
      '</div>' +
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
    var main = document.getElementById('main');
    main.innerHTML = PAGES[state.tab]() +
      '<footer class="site-footer"><span>© 2026 MAKASBAK</span><span>' +
      esc(L('أداة تنظيمية وليست برنامجًا محاسبيًا أو ضريبيًا معتمدًا.', 'A business organizer, not certified accounting or tax software.')) +
      '</span></footer>';
    bind();
  }

  function bind() {
    /* navigation + delegated actions */
    document.getElementById('nav').onclick = function (event) {
      var btn = event.target.closest('[data-tab]');
      if (!btn) return;
      state.tab = btn.getAttribute('data-tab');
      searchTerm = '';
      render();
    };

    document.getElementById('main').addEventListener('click', function (event) {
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
