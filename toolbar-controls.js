/* Top toolbar and navigation usability for Shopna. */
(function () {
  'use strict';
  var staff = [];
  var roleReady = false;
  var toolbar;
  var palettes = [
    { name:'Violet', brand:'#5542a8', brand2:'#eeeafd', header:'#5542a8', button:'#5542a8' },
    { name:'Green', brand:'#1f7a4d', brand2:'#e8f4ee', header:'#1f7a4d', button:'#1f7a4d' },
    { name:'Ocean', brand:'#087e8b', brand2:'#e3f4f5', header:'#087e8b', button:'#087e8b' },
    { name:'Rose', brand:'#b43e68', brand2:'#fae9ef', header:'#9f3157', button:'#b43e68' },
    { name:'Amber', brand:'#a96312', brand2:'#fff2dd', header:'#8f510d', button:'#a96312' }
  ];
  var words = {
    en:{admin:'Admin',staff:'Staff',back:'Back',dark:'Dark mode',light:'Light mode',signout:'Sign out',language:'العربية',color:'Theme color'},
    ar:{admin:'الإدارة',staff:'موظف',back:'رجوع',dark:'الوضع الداكن',light:'الوضع الفاتح',signout:'تسجيل الخروج',language:'English',color:'لون السمة'}
  };
  function lang(){return document.documentElement.lang==='ar'?'ar':'en';}
  function t(key){return words[lang()][key];}
  function currentUser(){
    try{var me=JSON.parse(sessionStorage.getItem('dbme')||'null');return me&&staff.find(function(s){return s.id===me.id;})||null;}catch(e){return null;}
  }
  function isAdmin(){if(!roleReady||!staff.length)return true;var user=currentUser();return !!user&&user.role==='admin';}
  function safeSettings(){try{return JSON.parse(localStorage.getItem('supermarket_debt_book_v1')||'{}').settings||{};}catch(e){return {};}}
  function applyBrand(){
    var root=document.documentElement;
    var paletteIndex=0;
    try{paletteIndex=Number(localStorage.getItem('shopna-palette')||0)||0;}catch(e){}
    var p=palettes[((paletteIndex%palettes.length)+palettes.length)%palettes.length];
    root.style.setProperty('--brand',p.brand);root.style.setProperty('--brand2',p.brand2);root.style.setProperty('--hdr',p.header);root.style.setProperty('--btn',p.button);
    var b=root.querySelector('meta[name="theme-color"]');if(b)b.content=p.header;
    return p;
  }
  function applyTheme(){
    var theme='';try{theme=localStorage.getItem('debtbook-theme')||'';}catch(e){}
    if(theme==='dark'||theme==='light')document.documentElement.setAttribute('data-theme',theme);
    else document.documentElement.removeAttribute('data-theme');
  }
  function titleShopna(){
    var title=document.getElementById('appTitle');
    var settings=safeSettings();
    if(title)title.textContent=(settings.shop?settings.shop+' — ':'')+'Shopna';
    document.title='Shopna';
  }
  function render(){
    if(!toolbar)return;
    var role=toolbar.querySelector('[data-role-label]');
    if(role)role.textContent=isAdmin()?t('admin'):t('staff');
    var themeButton=toolbar.querySelector('[data-theme-toggle]');
    if(themeButton)themeButton.textContent=document.documentElement.getAttribute('data-theme')==='dark'?t('light'):t('dark');
    var languageButton=toolbar.querySelector('[data-language-toggle]');
    if(languageButton)languageButton.textContent=t('language');
    var signoutButton=toolbar.querySelector('[data-signout]');
    if(signoutButton)signoutButton.textContent=t('signout');
    var paletteButton=toolbar.querySelector('[data-palette-toggle]');
    if(paletteButton){var p=applyBrand();paletteButton.title=t('color')+': '+p.name;paletteButton.setAttribute('aria-label',paletteButton.title);}
    var back=toolbar.querySelector('[data-back]');if(back)back.setAttribute('aria-label',t('back'));
    titleShopna();
  }
  function create(){
    var header=document.querySelector('header');if(!header)return;
    if(!toolbar){
      var style=document.createElement('style');
      style.textContent=`
        header.shop-toolbar{min-height:64px;background:var(--card);color:var(--ink);border-top:7px solid var(--brand);border-bottom:1px solid var(--line);padding:8px 12px;gap:6px;flex-wrap:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.06)}
        header.shop-toolbar #appTitle,header.shop-toolbar>[data-a="lang"],header.shop-toolbar>[data-a="logout"],header.shop-toolbar>[data-a="menu"]{display:none!important}
        .shop-toolbar-inner{width:100%;display:flex;align-items:center;gap:7px;min-width:0}
        .shop-role{display:inline-flex;align-items:center;border-radius:20px;padding:7px 12px;background:var(--brand2);color:var(--brand);font-size:13px;font-weight:700;white-space:nowrap}
        .shop-back{width:40px;height:40px;border:1px solid var(--line);border-radius:50%;background:var(--card);color:var(--ink);font-size:21px;cursor:pointer;flex:none}
        .shop-name{height:40px;border:1px solid var(--brand);border-radius:24px;padding:0 13px;background:var(--brand2);color:var(--ink);font:inherit;display:flex;align-items:center;gap:8px;white-space:nowrap;max-width:160px;overflow:hidden;text-overflow:ellipsis}
        .shop-dot{width:16px;height:16px;border-radius:50%;background:var(--brand);display:inline-block;flex:none}
        .shop-toolbar-action{min-height:40px;border:1px solid var(--line);border-radius:9px;background:var(--card);color:var(--ink);padding:0 12px;font:inherit;cursor:pointer;white-space:nowrap}
        .shop-toolbar-action:hover,.shop-back:hover{border-color:var(--brand);background:var(--brand2)}
        .shop-logo{width:42px;height:42px;border-radius:50%;background:#fff;border:1px solid var(--line);display:grid;place-items:center;flex:none;margin-inline-start:auto}
        .shop-logo svg{width:32px;height:32px}
        .shop-palette{width:40px;height:40px;border:1px solid var(--line);border-radius:50%;background:var(--brand2);color:var(--brand);font-size:19px;cursor:pointer;flex:none}
        nav{display:flex!important;overflow-x:auto!important;overflow-y:hidden;white-space:nowrap;justify-content:flex-start;gap:4px!important;scrollbar-width:thin;-webkit-overflow-scrolling:touch;padding-bottom:4px}
        nav button{flex:0 0 auto!important;min-width:78px!important;white-space:nowrap!important;padding:8px 10px!important;z-index:1;touch-action:manipulation}
        @media(max-width:640px){header.shop-toolbar{padding:7px 8px}.shop-toolbar-inner{gap:4px}.shop-role{padding:6px 8px;font-size:12px}.shop-name{padding:0 9px;max-width:100px;font-size:13px}.shop-toolbar-action{padding:0 7px;font-size:12px}.shop-back,.shop-palette{width:36px;height:36px}.shop-logo{width:36px;height:36px}}
        @media(max-width:390px){.shop-name{display:none}.shop-toolbar-action{padding:0 5px;font-size:11px}.shop-role{padding:5px 6px}.shop-palette{width:32px;height:32px}}
      `;
      document.head.appendChild(style);
      toolbar=document.createElement('div');toolbar.className='shop-toolbar-inner';
      toolbar.innerHTML='<span class="shop-role" data-role-label></span><button class="shop-back" type="button" data-back>‹</button><span class="shop-name"><i class="shop-dot"></i><span>Shopna</span></span><button class="shop-toolbar-action" type="button" data-theme-toggle></button><button class="shop-palette" type="button" data-palette-toggle>🎨</button><button class="shop-toolbar-action" type="button" data-signout></button><button class="shop-toolbar-action" type="button" data-language-toggle></button><span class="shop-logo" aria-label="Shopna"><svg viewBox="0 0 40 40" role="img" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#fff" stroke="#e1d7a9"/><path d="M9 15h22l-2 17H11L9 15Z" fill="#e8f4ee" stroke="#1f7a4d" stroke-width="1.5"/><path d="M15 16v-3a5 5 0 0 1 10 0v3" fill="none" stroke="#1f7a4d" stroke-width="2"/><path d="m15 24 3 3 7-7" fill="none" stroke="#b98b24" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
      header.classList.add('shop-toolbar');header.appendChild(toolbar);
      toolbar.addEventListener('click',function(event){
        var button=event.target.closest('button');if(!button)return;
        if(button.hasAttribute('data-theme-toggle')){var next=document.documentElement.getAttribute('data-theme')==='dark'?'light':'dark';document.documentElement.setAttribute('data-theme',next);try{localStorage.setItem('debtbook-theme',next);}catch(e){}render();}
        else if(button.hasAttribute('data-palette-toggle')){var current=0;try{current=Number(localStorage.getItem('shopna-palette')||0)||0;}catch(e){}try{localStorage.setItem('shopna-palette',String((current+1)%palettes.length));}catch(e){}applyBrand();render();}
        else if(button.hasAttribute('data-language-toggle')){var language=document.querySelector('[data-a="lang"]');if(language)language.click();setTimeout(render,60);}
        else if(button.hasAttribute('data-signout')){if(typeof window.shopSignOut==='function')window.shopSignOut();else location.reload();}
        else if(button.hasAttribute('data-back')){var detail=document.querySelector('#main [data-a="back"]');if(detail)detail.click();else{var home=document.getElementById('t1');if(home)home.click();}}
      });
    }
    render();
  }
  function start(){
    create();applyTheme();applyBrand();render();
    if(window.firebase){try{firebase.firestore().collection('staff').onSnapshot(function(snapshot){staff=snapshot.docs.map(function(doc){return Object.assign({id:doc.id},doc.data());});roleReady=true;render();},function(){roleReady=true;render();});}catch(e){roleReady=true;}}
    new MutationObserver(function(){if(!toolbar||!document.querySelector('header.shop-toolbar'))create();else render();}).observe(document.body,{childList:true,subtree:true});
    setInterval(function(){titleShopna();},800);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
