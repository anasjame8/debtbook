/* Responsive navigation: the customer and stock tabs remain reachable by swipe/scroll. */
(function () {
  var style=document.createElement('style');
  style.textContent='nav{display:flex!important;overflow-x:auto!important;overflow-y:hidden;white-space:nowrap;justify-content:flex-start;gap:4px!important;scrollbar-width:thin;-webkit-overflow-scrolling:touch}nav button{flex:0 0 auto!important;min-width:78px!important;white-space:nowrap!important;touch-action:manipulation}';
  document.head.appendChild(style);
})();
