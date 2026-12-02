/* Keep the product inventory overlay below the app navigation so every tab remains visible and clickable. */
(function () {
  'use strict';

  var style = document.createElement('style');
  style.textContent = `
    body > nav{position:sticky!important;top:calc(env(safe-area-inset-top,0px) + 64px);z-index:18!important;background:var(--bg);}
    #productListPanel{z-index:14!important;inset-inline:0!important;bottom:0!important;}
    #productListDialog{z-index:30!important;}
    body > nav button{position:relative;z-index:19;pointer-events:auto!important;}
    body > nav [data-product-list-nav]{flex:0 0 auto!important;}
  `;
  document.head.appendChild(style);

  function placePanel() {
    var panel = document.getElementById('productListPanel');
    var nav = document.querySelector('body > nav');
    if (!panel || !nav) return;
    var navBottom = nav.getBoundingClientRect().bottom;
    panel.style.top = Math.max(navBottom, 0) + 'px';
  }
  function start() {
    placePanel();
    window.addEventListener('resize', placePanel, { passive:true });
    window.addEventListener('scroll', placePanel, { passive:true });
    new MutationObserver(placePanel).observe(document.body, { childList:true, subtree:true, attributes:true, attributeFilter:['style','class'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once:true });
  else start();
})();
