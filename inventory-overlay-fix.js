/* Navigation and inventory-overlay layout fix. Avoid watching style attributes: that caused a self-triggering observer loop. */
(function () {
  'use strict';
  var raf = 0;
  function updateLayout() {
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(function () {
      raf = 0;
      var header = document.querySelector('header');
      var nav = document.querySelector('body > nav');
      var panel = document.getElementById('productListPanel');
      if (!header || !nav) return;
      var headerRect = header.getBoundingClientRect();
      document.documentElement.style.setProperty('--shopna-nav-top', Math.max(0, headerRect.bottom) + 'px');
      if (panel) {
        var navRect = nav.getBoundingClientRect();
        var top = Math.max(navRect.bottom, headerRect.bottom);
        if (panel.style.top !== top + 'px') panel.style.top = top + 'px';
      }
    });
  }
  var style = document.createElement('style');
  style.textContent = `
    body > nav{position:sticky!important;top:var(--shopna-nav-top,64px)!important;z-index:25!important;background:var(--bg);overflow-x:auto!important;overflow-y:hidden;white-space:nowrap;justify-content:flex-start;scrollbar-width:thin;-webkit-overflow-scrolling:touch}
    body > nav button{position:relative;z-index:26;flex:0 0 auto!important;min-width:76px!important;white-space:nowrap!important;pointer-events:auto!important;touch-action:manipulation}
    #productListPanel{z-index:20!important;inset-inline:0!important;bottom:0!important;overflow-y:auto!important;}
    #productListDialog{z-index:40!important;}
  `;
  document.head.appendChild(style);
  function start() {
    updateLayout();
    window.addEventListener('resize', updateLayout, { passive:true });
    window.addEventListener('scroll', updateLayout, { passive:true });
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(updateLayout);
      var header = document.querySelector('header');
      var nav = document.querySelector('body > nav');
      if (header) ro.observe(header);
      if (nav) ro.observe(nav);
    }
    // Child-list only; observing style attributes here would loop when panel.top is updated.
    new MutationObserver(updateLayout).observe(document.body, { childList:true, subtree:true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once:true });
  else start();
})();
