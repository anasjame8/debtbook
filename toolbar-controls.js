/* Top toolbar controls matching the requested shop dashboard header. */
(function () {
  'use strict';

  var firebaseDb = null;
  var staff = [];
  var roleReady = false;
  var toolbar = null;
  var strings = {
    en: { admin:'Admin', cashier:'Staff', back:'Back', dark:'Dark mode', light:'Light mode', signout:'Sign out', language:'العربية', shop:'Royal' },
    ar: { admin:'الإدارة', cashier:'موظف', back:'رجوع', dark:'الوضع الداكن', light:'الوضع الفاتح', signout:'تسجيل الخروج', language:'English', shop:'Royal' }
  };
  function t(key) { return strings[document.documentElement.lang === 'ar' ? 'ar' : 'en'][key]; }
  function esc(value) { return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) { return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[ch]; }); }
  function currentUser() {
    try {
      var me = JSON.parse(sessionStorage.getItem('dbme') || 'null');
      return me && staff.find(function (person) { return person.id === me.id; }) || null;
    } catch (e) { return null; }
  }
  function isAdmin() {
    if (!roleReady) return true;
    if (!staff.length) return true;
    var person = currentUser();
    return !!person && person.role === 'admin';
  }
  function shopName() {
    try {
      var data = JSON.parse(localStorage.getItem('supermarket_debt_book_v1') || '{}');
      return data.settings && data.settings.shop || t('shop');
    } catch (e) { return t('shop'); }
  }
  function applyTheme() {
    var saved = '';
    try { saved = localStorage.getItem('debtbook-theme') || ''; } catch (e) {}
    if (saved !== 'dark' && saved !== 'light') saved = '';
    if (saved) document.documentElement.setAttribute('data-theme', saved);
    if (toolbar) {
      var button = toolbar.querySelector('[data-toolbar-theme]');
      if (button) button.textContent = document.documentElement.getAttribute('data-theme') === 'dark' ? t('light') : t('dark');
    }
  }
  function createToolbar() {
    var header = document.querySelector('header');
    if (!header) return;
    if (!toolbar) {
      var style = document.createElement('style');
      style.textContent = `
        header.shop-toolbar{min-height:64px;background:var(--card);color:var(--ink);border-top:7px solid #5542a8;border-bottom:1px solid var(--line);padding:10px max(12px,calc((100vw - 1200px)/2));gap:8px;flex-wrap:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.06)}
        header.shop-toolbar #appTitle,header.shop-toolbar>[data-a="lang"],header.shop-toolbar>[data-a="logout"],header.shop-toolbar>[data-a="menu"]{display:none!important}
        .shop-toolbar-inner{width:100%;display:flex;align-items:center;gap:8px;min-width:0}
        .shop-role{display:inline-flex;align-items:center;justify-content:center;border-radius:20px;padding:8px 13px;background:#e6f2fb;color:#175d91;font-size:14px;font-weight:600;white-space:nowrap}
        .shop-back{width:40px;height:40px;border:1px solid var(--line);border-radius:50%;background:var(--card);color:var(--ink);font-size:21px;cursor:pointer;flex:none}
        .shop-name{height:42px;border:1px solid #7161c5;border-radius:24px;padding:0 16px;background:#f1effb;color:var(--ink);font:inherit;display:flex;align-items:center;gap:9px;white-space:nowrap;max-width:180px;overflow:hidden;text-overflow:ellipsis}
        .shop-dot{width:17px;height:17px;border-radius:50%;background:#5140a3;display:inline-block;flex:none}
        .shop-toolbar-action{min-height:40px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:var(--ink);padding:0 13px;font:inherit;cursor:pointer;white-space:nowrap}
        .shop-toolbar-action:hover,.shop-back:hover{border-color:var(--brand);background:var(--brand2)}
        .shop-logo{width:44px;height:44px;border-radius:50%;background:#fff;border:1px solid var(--line);display:grid;place-items:center;flex:none;margin-inline-start:auto}
        .shop-logo svg{width:32px;height:32px}
        @media(max-width:640px){header.shop-toolbar{padding:8px 10px}.shop-toolbar-inner{gap:5px}.shop-role{padding:7px 9px;font-size:12px}.shop-name{padding:0 10px;max-width:100px;font-size:13px}.shop-toolbar-action{padding:0 8px;font-size:12px}.shop-back{width:36px;height:36px}.shop-logo{width:38px;height:38px}}
        @media(max-width:390px){.shop-name{display:none}.shop-toolbar-action{padding:0 6px;font-size:11px}.shop-role{padding:6px 7px}}
      `;
      document.head.appendChild(style);
      toolbar = document.createElement('div');
      toolbar.className = 'shop-toolbar-inner';
      toolbar.innerHTML = '<span class="shop-role" data-toolbar-role></span><button class="shop-back" type="button" data-toolbar-back aria-label="Back">‹</button><span class="shop-name"><i class="shop-dot"></i><span data-toolbar-shop></span></span><button class="shop-toolbar-action" type="button" data-toolbar-theme></button><button class="shop-toolbar-action" type="button" data-toolbar-signout></button><button class="shop-toolbar-action" type="button" data-toolbar-language></button><span class="shop-logo" aria-label="Shop logo"><svg viewBox="0 0 40 40" role="img" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#fff" stroke="#e1d7a9"/><path d="M9 15h22l-2 17H11L9 15Z" fill="#e8f4ee" stroke="#1f7a4d" stroke-width="1.5"/><path d="M15 16v-3a5 5 0 0 1 10 0v3" fill="none" stroke="#1f7a4d" stroke-width="2"/><path d="m15 24 3 3 7-7" fill="none" stroke="#b98b24" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
      header.classList.add('shop-toolbar');
      header.appendChild(toolbar);
      toolbar.addEventListener('click', function (event) {
        var target = event.target.closest('button');
        if (!target) return;
        if (target.hasAttribute('data-toolbar-theme')) {
          var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
          document.documentElement.setAttribute('data-theme', next);
          try { localStorage.setItem('debtbook-theme', next); } catch (e) {}
          target.textContent = next === 'dark' ? t('light') : t('dark');
        } else if (target.hasAttribute('data-toolbar-language')) {
          var languageButton = document.querySelector('header [data-a="lang"]');
          if (languageButton) languageButton.click();
          window.setTimeout(renderToolbar, 40);
        } else if (target.hasAttribute('data-toolbar-signout')) {
          if (typeof window.shopSignOut === 'function') window.shopSignOut();
          else {
            try { sessionStorage.removeItem('dbme'); } catch (e) {}
            location.reload();
          }
        } else if (target.hasAttribute('data-toolbar-back')) {
          var detailBack = document.querySelector('#main [data-a="back"]');
          if (detailBack) detailBack.click();
          else {
            var home = document.getElementById('t1');
            if (home) home.click();
          }
        }
      });
    }
    renderToolbar();
  }
  function renderToolbar() {
    if (!toolbar) return;
    var role = toolbar.querySelector('[data-toolbar-role]');
    var name = toolbar.querySelector('[data-toolbar-shop]');
    var theme = toolbar.querySelector('[data-toolbar-theme]');
    var signout = toolbar.querySelector('[data-toolbar-signout]');
    var language = toolbar.querySelector('[data-toolbar-language]');
    if (role) role.textContent = isAdmin() ? t('admin') : t('cashier');
    if (name) name.textContent = shopName();
    if (theme) theme.textContent = document.documentElement.getAttribute('data-theme') === 'dark' ? t('light') : t('dark');
    if (signout) signout.textContent = t('signout');
    if (language) language.textContent = t('language');
    var back = toolbar.querySelector('[data-toolbar-back]');
    if (back) back.setAttribute('aria-label', t('back'));
  }
  function start() {
    createToolbar();
    applyTheme();
    if (window.firebase) {
      try {
        firebaseDb = firebase.firestore();
        firebaseDb.collection('staff').onSnapshot(function (snapshot) {
          staff = snapshot.docs.map(function (doc) { return Object.assign({ id:doc.id }, doc.data()); });
          roleReady = true;
          renderToolbar();
        }, function () { roleReady = true; renderToolbar(); });
      } catch (e) { roleReady = true; }
    } else { roleReady = true; }
    new MutationObserver(function () { if (!toolbar || !document.querySelector('header.shop-toolbar')) createToolbar(); renderToolbar(); }).observe(document.body, { childList:true, subtree:true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once:true });
  else start();
})();
