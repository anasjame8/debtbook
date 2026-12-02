// Firebase login and database adapter. Loads UI enhancements in order after authentication.
(function () {
  'use strict';
  var config = window.FIREBASE_CONFIG || {};
  var resolveDb;
  var dbReady = new Promise(function (resolve) { resolveDb = resolve; });
  window.claude = { use:function (name) { return name === 'db' ? dbReady : Promise.resolve(null); } };

  var overlay = document.createElement('div');
  overlay.id = 'loginOv';
  overlay.style.cssText = 'position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,"Segoe UI",Tahoma,Arial,sans-serif;background:#f4f6f5;color:#1c2420';
  document.documentElement.appendChild(overlay);
  function show(html) { overlay.style.display='flex'; overlay.innerHTML='<div style="background:#fff;border:1px solid #dde3e0;border-radius:14px;padding:20px;width:100%;max-width:380px">'+html+'</div>'; }
  function hide() { overlay.style.display='none'; overlay.innerHTML=''; }

  function loadScript(src, options) {
    options = options || {};
    return new Promise(function (resolve) {
      if (document.querySelector('script[data-enhancement="'+src+'"]')) { resolve(); return; }
      var originalSetInterval = window.setInterval;
      // Inventory UI previously refreshed its whole panel every 1.5s, causing typing lag.
      if (options.disableInventoryPoll) {
        window.setInterval = function (callback, delay) {
          if (Number(delay) === 1500) return 0;
          return originalSetInterval.apply(window, arguments);
        };
      }
      var script = document.createElement('script');
      script.src = src;
      script.dataset.enhancement = src;
      script.onload = finish;
      script.onerror = function () { console.error('Could not load UI enhancement: '+src); finish(); };
      function finish() {
        if (options.disableInventoryPoll) window.setInterval = originalSetInterval;
        resolve();
      }
      document.head.appendChild(script);
    });
  }
  function loadEnhancements() {
    return loadScript('inventory-overlay-fix.js')
      .then(function () { return loadScript('inventory-ui.js', { disableInventoryPoll:true }); })
      .then(function () { return loadScript('dashboard-enhancements.js'); })
      .then(function () { return loadScript('toolbar-controls.js'); });
  }

  if (typeof firebase === 'undefined') { show('<h3>No connection</h3><p>Could not load the online services. Check the internet and reload.<br>لا يوجد اتصال بالإنترنت. تحقق من الإنترنت وأعد التحميل.</p>'); return; }
  if (!config.apiKey || /PASTE/.test(config.apiKey+config.projectId)) { show('<h3>Setup needed</h3><p>Open <b>firebase-config.js</b> and paste your Firebase settings (see README).</p>'); return; }

  firebase.initializeApp(config);
  var auth=firebase.auth(), firestore=firebase.firestore();
  try { firestore.enablePersistence({ synchronizeTabs:true }).catch(function () {}); } catch (error) {}
  var adapter={
    doc:function(path){var doc=firestore.doc(path);return{path:path,set:function(value){return doc.set(value);},delete:function(){return doc.delete();}};},
    collection:function(name){var collection=firestore.collection(name);return{onSnapshot:function(next,error){return collection.onSnapshot(next,error);}};}
  };
  var started=false;
  function login(){
    show('<h3 style="margin-top:0">Shopna · دخول المتجر</h3><label>Email · البريد</label><input id="lgE" type="email" autocomplete="username" inputmode="email" style="width:100%;box-sizing:border-box;padding:10px;margin:4px 0 12px"><label>Password · كلمة المرور</label><input id="lgP" type="password" autocomplete="current-password" style="width:100%;box-sizing:border-box;padding:10px;margin:4px 0 12px"><button id="lgB" style="width:100%;padding:11px;background:#1f7a4d;color:white;border:0;border-radius:8px;font-weight:700">Sign in · دخول</button><p id="lgX" style="color:#c0392b"></p>');
    var signIn=function(){var email=document.getElementById('lgE').value.trim(),password=document.getElementById('lgP').value,message=document.getElementById('lgX'),button=document.getElementById('lgB');if(!email||!password)return;button.disabled=true;message.textContent='';auth.signInWithEmailAndPassword(email,password).catch(function(error){button.disabled=false;message.textContent=/network/.test(error.code)?'No internet · لا يوجد إنترنت':'Wrong email or password · البريد أو كلمة المرور خطأ';});};
    document.getElementById('lgB').onclick=signIn;
    document.getElementById('lgP').onkeydown=function(event){if(event.key==='Enter')signIn();};
  }
  auth.onAuthStateChanged(function(user){
    if(user){hide();if(!started){started=true;resolveDb(adapter);}loadEnhancements();}
    else if(started)location.reload();
    else login();
  });
  window.shopSignOut=function(){return auth.signOut();};
})();
