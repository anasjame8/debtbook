// Load toolbar enhancements once the authenticated app is ready.
(function () {
  var script = document.createElement('script');
  script.src = 'toolbar-controls.js';
  script.async = true;
  document.head.appendChild(script);
})();
