/* Separate product list for the inventory items already stored by Debt Book. */
(function () {
  'use strict';

  var db = firebase.firestore();
  var items = [];
  var staff = [];
  var itemsReady = false;
  var staffReady = false;
  var panel;
  var dialog;
  var lang = function () { return document.documentElement.lang === 'ar' ? 'ar' : 'en'; };
  var words = {
    en: { products:'Products', close:'Close', search:'Search products…', add:'Add product', name:'Product name', unit:'Unit', stock:'Quantity in stock', minimum:'Low-stock warning at', expiry:'Expiry date (optional)', selling:'Selling price', purchase:'Purchase / buying cost (admin only)', save:'Save product', cancel:'Cancel', all:'All', alerts:'Stock alerts', out:'Out of stock', low:'Low stock', expired:'Expired', soon:'Expires within 90 days', none:'No products yet.', empty:'No matching products.', admin:'Admin', staff:'Staff view', error:'Could not save product. Check the connection and permissions.', required:'Enter a product name and valid numbers.', days:'days', price:'Selling', unitCost:'Buy cost', expiryDate:'Expiry', noExpiry:'No dated stock', added:'Product saved.' },
    ar: { products:'المنتجات', close:'إغلاق', search:'ابحث عن منتج…', add:'إضافة منتج', name:'اسم المنتج', unit:'الوحدة', stock:'الكمية في المخزون', minimum:'حد التنبيه للمخزون المنخفض', expiry:'تاريخ انتهاء الصلاحية (اختياري)', selling:'سعر البيع', purchase:'تكلفة الشراء (للإدارة فقط)', save:'حفظ المنتج', cancel:'إلغاء', all:'الكل', alerts:'تنبيهات المخزون', out:'نفد المخزون', low:'مخزون منخفض', expired:'منتهي الصلاحية', soon:'ينتهي خلال 90 يوماً', none:'لا توجد منتجات بعد.', empty:'لا توجد نتائج مطابقة.', admin:'الإدارة', staff:'عرض الموظف', error:'تعذر حفظ المنتج. تحقق من الاتصال والصلاحيات.', required:'أدخل اسم المنتج وأرقاماً صحيحة.', days:'يوم', price:'البيع', unitCost:'الشراء', expiry:'الصلاحية', noExpiry:'لا يوجد مخزون مؤرخ', added:'تم حفظ المنتج.' }
  };
  function t(key) { return words[lang()][key] || key; }
  function esc(value) { return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) { return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[ch]; }); }
  function number(value, fallback) {
    var s = String(value == null ? '' : value).trim().replace(/\s/g, '').replace(',', '.');
    if (!s) return fallback;
    var n = Number(s);
    return Number.isFinite(n) && n >= 0 ? n : null;
  }
  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function daysUntil(date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return null;
    var a = new Date(date + 'T00:00:00Z').getTime();
    var b = new Date(today() + 'T00:00:00Z').getTime();
    return Math.floor((a - b) / 86400000);
  }
  function isAdmin() {
    if (!staff.length) return staffReady;
    try {
      var me = JSON.parse(sessionStorage.getItem('dbme') || 'null');
      var user = me && staff.find(function (s) { return s.id === me.id; });
      return !!user && user.role === 'admin';
    } catch (e) { return false; }
  }
  function fmt(value) {
    var currency = 'IQD';
    try { var settings = JSON.parse(localStorage.getItem('supermarket_debt_book_v1') || '{}').settings; currency = settings && settings.cur || currency; } catch (e) {}
    return new Intl.NumberFormat('en-US', { maximumFractionDigits: currency === 'IQD' ? 0 : 2 }).format(Number(value) || 0) + ' ' + currency;
  }
  function productStatus(item) {
    var min = Number(item.minQty) || 0;
    var flags = [];
    if ((Number(item.qty) || 0) <= 0) flags.push(t('out'));
    else if (min > 0 && Number(item.qty) <= min) flags.push(t('low'));
    (Array.isArray(item.lots) ? item.lots : []).forEach(function (lot) {
      var left = daysUntil(lot.e);
      if (left !== null && left < 0 && flags.indexOf(t('expired')) < 0) flags.push(t('expired'));
      else if (left !== null && left <= 90 && left >= 0 && flags.indexOf(t('soon')) < 0) flags.push(t('soon'));
    });
    return flags;
  }
  function nearestExpiry(item) {
    var lots = (Array.isArray(item.lots) ? item.lots : []).slice().sort(function (a, b) { return String(a.e).localeCompare(String(b.e)); });
    return lots.length ? lots[0].e : '';
  }
  function injectButton() {
    var nav = document.querySelector('nav');
    if (!nav || nav.querySelector('[data-product-list-nav]')) return;
    var button = document.createElement('button');
    button.type = 'button';
    button.dataset.productListNav = 'true';
    button.textContent = t('products');
    button.setAttribute('aria-label', t('products'));
    button.addEventListener('click', function (event) { event.preventDefault(); event.stopImmediatePropagation(); open(); }, true);
    var customers = document.getElementById('t2');
    if (customers && customers.nextSibling) nav.insertBefore(button, customers.nextSibling);
    else nav.appendChild(button);
  }
  function ensurePanel() {
    if (panel) return;
    panel = document.createElement('section');
    panel.id = 'productListPanel';
    panel.style.cssText = 'display:none;position:fixed;z-index:15;inset:calc(env(safe-area-inset-top,0px) + 60px) 0 0;background:var(--bg);overflow:auto;padding:12px max(12px,calc((100vw - 960px)/2));';
    document.body.appendChild(panel);
    dialog = document.createElement('div');
    dialog.id = 'productListDialog';
    dialog.style.cssText = 'display:none;position:fixed;z-index:25;inset:0;background:rgba(0,0,0,.45);align-items:center;justify-content:center;padding:14px;';
    document.body.appendChild(dialog);
    dialog.addEventListener('click', function (event) { if (event.target === dialog) closeForm(); });
    panel.addEventListener('click', function (event) {
      var target = event.target.closest('[data-product-action]');
      if (!target) return;
      if (target.dataset.productAction === 'close') close();
      if (target.dataset.productAction === 'add') showForm();
      if (target.dataset.productAction === 'edit') showForm(items.find(function (item) { return item.id === target.dataset.id; }));
    });
    panel.addEventListener('input', function (event) { if (event.target.id === 'productSearch') render(); });
    dialog.addEventListener('submit', saveForm);
  }
  function open() {
    ensurePanel();
    panel.style.display = 'block';
    render();
  }
  function close() {
    if (panel) panel.style.display = 'none';
    closeForm();
  }
  function closeForm() { if (dialog) { dialog.style.display = 'none'; dialog.innerHTML = ''; } }
  function render() {
    if (!panel || panel.style.display === 'none') return;
    var admin = isAdmin();
    var query = (document.getElementById('productSearch') || {}).value || '';
    var needle = query.trim().toLocaleLowerCase();
    var rows = items.filter(function (item) { return !needle || String(item.name || '').toLocaleLowerCase().includes(needle) || String(item.barcode || '').includes(needle); });
    rows.sort(function (a, b) { return String(a.name || '').localeCompare(String(b.name || '')); });
    var alerts = items.reduce(function (all, item) { return all.concat(productStatus(item).map(function (status) { return { item: item, status: status }; })); }, []);
    panel.innerHTML = '<div style="display:flex;align-items:center;gap:8px"><h2 style="flex:1;margin:4px 0 12px">📦 ' + esc(t('products')) + '</h2><button class="btn ghost" data-product-action="close">' + esc(t('close')) + '</button></div>' +
      (alerts.length ? '<div class="card" style="border-color:var(--amber);margin-bottom:12px"><b>⚠️ ' + esc(t('alerts')) + ' (' + alerts.length + ')</b><div style="margin-top:8px">' + alerts.map(function (entry) { return '<div>• ' + esc(entry.item.name) + ' — ' + esc(entry.status) + '</div>'; }).join('') + '</div></div>' : '') +
      '<div class="bar"><input id="productSearch" type="search" placeholder="' + esc(t('search')) + '" value="' + esc(query) + '">' + (admin ? '<button class="btn" data-product-action="add">' + esc(t('add')) + '</button>' : '') + '</div>' +
      (!itemsReady || !staffReady ? '<div class="empty">…</div>' : !rows.length ? '<div class="empty">' + esc(items.length ? t('empty') : t('none')) + '</div>' : rows.map(function (item) {
        var status = productStatus(item);
        var expiry = nearestExpiry(item);
        var labels = status.length ? '<div style="margin-top:5px">' + status.map(function (s) { return '<span class="tag w">' + esc(s) + '</span>'; }).join(' ') + '</div>' : '';
        return '<article class="card" style="margin-bottom:8px"><div style="display:flex;gap:10px;align-items:flex-start"><div style="flex:1;min-width:0"><b>' + esc(item.name || '') + '</b><div class="mute" style="margin-top:4px">' + esc(item.qty || 0) + ' ' + esc(item.unit || 'pcs') + ' · ' + esc(t('price')) + ': ' + esc(fmt(item.price)) + (expiry ? ' · ' + esc(t('expiry')) + ': ' + esc(expiry) : '') + '</div>' + labels + (admin ? '<div class="mute" style="margin-top:5px">' + esc(t('unitCost')) + ': ' + esc(fmt(item.cost)) + '</div>' : '') + '</div>' + (admin ? '<button class="btn sec" data-product-action="edit" data-id="' + esc(item.id) + '">' + esc(t('edit') || 'Edit') + '</button>' : '') + '</div></article>';
      }).join(''));
  }
  function showForm(item) {
    if (!isAdmin()) return;
    item = item || null;
    var initialExpiry = item && nearestExpiry(item) || '';
    dialog.innerHTML = '<form class="card" style="width:100%;max-width:520px;max-height:92vh;overflow:auto" data-product-form data-id="' + esc(item && item.id || '') + '"><h3>' + esc(item ? t('edit') : t('add')) + '</h3>' +
      '<label>' + esc(t('name')) + ' *</label><input name="name" required maxlength="80" value="' + esc(item && item.name || '') + '">' +
      '<label>' + esc(t('unit')) + '</label><input name="unit" maxlength="16" value="' + esc(item && item.unit || 'pcs') + '">' +
      (item ? '<div class="mute" style="margin-top:8px">' + esc(t('stock')) + ': ' + esc(item.qty || 0) + ' ' + esc(item.unit || 'pcs') + ' · use the Stock tab to receive or adjust stock.</div>' : '<label>' + esc(t('stock')) + '</label><input name="qty" inputmode="decimal" value="0"><label>' + esc(t('expiry')) + '</label><input name="expiry" type="date" min="' + today() + '">') +
      '<label>' + esc(t('minimum')) + '</label><input name="minQty" inputmode="decimal" value="' + esc(item && item.minQty != null ? item.minQty : '') + '">' +
      '<label>' + esc(t('selling')) + '</label><input name="price" inputmode="decimal" value="' + esc(item && item.price != null ? item.price : '') + '">' +
      '<label>' + esc(t('purchase')) + '</label><input name="cost" inputmode="decimal" value="' + esc(item && item.cost != null ? item.cost : '') + '">' +
      '<input type="hidden" name="warnDays" value="' + esc(item && item.warnDays != null ? item.warnDays : 90) + '"><div class="mute" style="font-size:12px;margin-top:6px">Expiry warnings default to 90 days.</div>' +
      '<div class="btns"><button class="btn" type="submit">' + esc(t('save')) + '</button><button class="btn ghost" type="button" data-form-cancel>' + esc(t('cancel')) + '</button></div></form>';
    dialog.style.display = 'flex';
    dialog.querySelector('[data-form-cancel]').addEventListener('click', closeForm);
    dialog.querySelector('[name=name]').focus();
  }
  function saveForm(event) {
    if (!event.target.matches('[data-product-form]')) return;
    event.preventDefault();
    if (!isAdmin()) return;
    var form = event.target;
    var old = items.find(function (item) { return item.id === form.dataset.id; });
    var name = form.elements.name.value.trim();
    var price = number(form.elements.price.value, 0);
    var cost = number(form.elements.cost.value, 0);
    var minQty = number(form.elements.minQty.value, 0);
    var qty = old ? Number(old.qty) || 0 : number(form.elements.qty && form.elements.qty.value, 0);
    if (!name || price === null || cost === null || minQty === null || qty === null) { window.alert(t('required')); return; }
    var id = old ? old.id : Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    var value = Object.assign({}, old || {}, {
      id: id, name: name, unit: form.elements.unit.value.trim() || 'pcs', qty: qty,
      minQty: minQty, warnDays: old && old.warnDays != null ? old.warnDays : 90,
      price: price, cost: cost, created: old && old.created || Date.now(), upd: Date.now()
    });
    if (!old) {
      var expiry = form.elements.expiry.value;
      value.lots = expiry && qty > 0 ? [{ q: qty, e: expiry }] : [];
      value.hist = [];
      value.off = false;
    }
    db.collection('items').doc(id).set(value).then(function () {
      closeForm();
      window.setTimeout(render, 50);
      if (window.toast) window.toast(t('added'));
    }).catch(function (error) {
      console.error('Product save failed', error);
      window.alert(t('error'));
    });
  }
  function start() {
    injectButton();
    new MutationObserver(injectButton).observe(document.querySelector('nav') || document.body, { childList: true, subtree: true });
    db.collection('items').onSnapshot(function (snapshot) {
      items = snapshot.docs.map(function (doc) { return Object.assign({ id: doc.id }, doc.data()); });
      itemsReady = true;
      render();
    }, function (error) { console.error('Product list load failed', error); });
    db.collection('staff').onSnapshot(function (snapshot) {
      staff = snapshot.docs.map(function (doc) { return Object.assign({ id: doc.id }, doc.data()); });
      staffReady = true;
      render();
    }, function (error) { console.error('Staff role load failed', error); staffReady = true; render(); });
    window.setInterval(function () { if (panel && panel.style.display !== 'none') render(); }, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
