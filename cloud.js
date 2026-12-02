// Firebase login and database link for the shared shop account.
(function () {
  'use strict';

  var cfg = window.FIREBASE_CONFIG || {};
  var resolveDb;
  var dbReady = new Promise(function (resolve) { resolveDb = resolve; });
  window.claude = {
    use: function (name) { return name === 'db' ? dbReady : Promise.resolve(null); }
  };

  var overlay = document.createElement('div');
  overlay.id = 'loginOv';
  overlay.style.cssText = 'position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,"Segoe UI",Tahoma,Arial,sans-serif;background:#f4f6f5;color:#1c2420';
  document.documentElement.appendChild(overlay);

  function show(html) {
    overlay.style.display = 'flex';
    overlay.innerHTML = '<div style="background:#fff;border:1px solid #dde3e0;border-radius:14px;padding:20px;width:100%;max-width:380px">' + html + '</div>';
  }
  function hide() { overlay.style.display = 'none'; overlay.innerHTML = ''; }
  function loadProductList() {
    if (document.querySelector('script[data-product-list]')) return;
    var script = document.createElement('script');
    script.src = 'inventory-ui.js';
    script.dataset.productList = 'true';
    script.onerror = function () { console.error('Could not load the product list.'); };
    document.head.appendChild(script);
  }

  if (typeof firebase === 'undefined') {
    show('<h3>No connection</h3><p>Could not load the online services. Check the internet and reload.<br>لا يوجد اتصال بالإنترنت. تحقق من الإنترنت وأعد التحميل.</p>');
    return;
  }
  if (!cfg.apiKey || /PASTE/.test(cfg.apiKey + cfg.projectId)) {
    show('<h3>Setup needed</h3><p>Open <b>firebase-config.js</b> and paste your Firebase settings (see README).</p>');
    return;
  }

  firebase.initializeApp(cfg);
  var auth = firebase.auth();
  var fs = firebase.firestore();
  try { fs.enablePersistence({ synchronizeTabs: true }).catch(function () {}); } catch (e) {}

  var adapter = {
    doc: function (path) {
      var doc = fs.doc(path);
      return { path: path, set: function (value) { return doc.set(value); }, delete: function () { return doc.delete(); } };
    },
    collection: function (name) {
      var collection = fs.collection(name);
      return { onSnapshot: function (next, error) { return collection.onSnapshot(next, error); } };
    }
  };

  var started = false;
  function login() {
    show('<h3 style="margin-top:0">Shop login · دخول المتجر</h3><label>Email · البريد</label><input id="lgE" type="email" autocomplete="username" inputmode="email" style="width:100%;box-sizing:border-box;padding:10px;margin:4px 0 12px"><label>Password · كلمة المرور</label><input id="lgP" type="password" autocomplete="current-password" style="width:100%;box-sizing:border-box;padding:10px;margin:4px 0 12px"><button id="lgB" style="width:100%;padding:11px;background:#1f7a4d;color:white;border:0;border-radius:8px;font-weight:700">Sign in · دخول</button><p id="lgX" style="color:#c0392b"></p>');
    var go = function () {
      var email = document.getElementById('lgE').value.trim();
      var password = document.getElementById('lgP').value;
      var message = document.getElementById('lgX');
      var button = document.getElementById('lgB');
      if (!email || !password) return;
      button.disabled = true;
      message.textContent = '';
      auth.signInWithEmailAndPassword(email, password).catch(function (error) {
        button.disabled = false;
        message.textContent = /network/.test(error.code) ? 'No internet · لا يوجد إنترنت' : 'Wrong email or password · البريد أو كلمة المرور خطأ';
      });
    };
    document.getElementById('lgB').onclick = go;
    document.getElementById('lgP').onkeydown = function (event) { if (event.key === 'Enter') go(); };
  }

  auth.onAuthStateChanged(function (user) {
    if (user) {
      hide();
      loadProductList();
      if (!started) { started = true; resolveDb(adapter); }
    } else if (started) {
      location.reload();
    } else {
      login();
    }
  });
  window.shopSignOut = function () { auth.signOut(); };
})();
