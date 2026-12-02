/* Shopna loader for the existing inventory, dashboard, toolbar and navigation enhancements. */
(function () {
  ['inventory-ui.js','dashboard-enhancements.js','navigation-fix.js','toolbar-controls.js'].forEach(function (src) {
    if (document.querySelector('script[data-shopna-enhancement="'+src+'"]')) return;
    var script=document.createElement('script');script.src=src;script.async=true;script.dataset.shopnaEnhancement=src;document.head.appendChild(script);
  });
})();
