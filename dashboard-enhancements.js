/* Visual and export enhancements for Debt Book. */
(function () {
  'use strict';

  var style = document.createElement('style');
  style.textContent = `
    :root{--data-blue:#2563eb;--data-green:#16875b;--data-red:#d64545;--data-amber:#b7791f}
    .card.stat{background:linear-gradient(145deg,var(--card),var(--th));border:1px solid var(--line);box-shadow:0 6px 18px rgba(22,34,28,.08)}
    .card.stat .l{color:var(--ink)!important;font-weight:700!important;font-size:13px!important}
    .card.stat .v{color:var(--ink)!important;font-size:21px!important}
    .card.stat.red .v{color:var(--red)!important}
    .dashboard-charts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:12px 0}
    .chart-card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px;min-width:0}
    .chart-card h3{margin:0 0 8px;font-size:14px;color:var(--ink)}
    .chart-bars{display:flex;align-items:flex-end;gap:8px;height:150px;border-bottom:1px solid var(--line);padding:8px 4px 0}
    .chart-bar-wrap{flex:1;min-width:0;height:100%;display:flex;flex-direction:flex;flex-direction:column;justify-content:flex-end;align-items:center}
    .chart-bar{width:100%;max-width:46px;border-radius:7px 7px 0 0;background:var(--data-blue);min-height:3px}
    .chart-bar.debt{background:var(--data-red)}.chart-bar.payment{background:var(--data-green)}
    .chart-bar-label{height:24px;padding-top:5px;font-size:11px;color:var(--ink);text-align:center}
    .chart-bar-value{font-size:11px;font-weight:800;color:var(--ink);margin-bottom:4px;text-align:center;white-space:nowrap}
    .donut-wrap{display:flex;align-items:center;justify-content:center;gap:18px;min-height:150px}
    .donut{width:120px;height:120px;border-radius:50%;position:relative}
    .donut:after{content:"";position:absolute;inset:28px;border-radius:50%;background:var(--card)}
    .donut-center{position:absolute;z-index:2;inset:0;display:flex;align-items:center;justify-content:center;font-weight:800;color:var(--ink);font-size:13px;text-align:center}
    .chart-legend{display:grid;gap:7px;font-size:12px;color:var(--ink)}
    .chart-legend span{display:flex;align-items:center;gap:6px}.legend-dot{width:10px;height:10px;border-radius:50%;flex:none}
    .export-bar{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}
    .export-bar .btn{min-height:44px}
    @media(max-width:620px){.dashboard-charts{grid-template-columns:1fr}.chart-bars{height:130px}}
  `;
  document.head.appendChild(style);

  function esc(value) { return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) { return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[ch]; }); }
  function number(value) { var n = Number(value); return Number.isFinite(n) ? n : 0; }
  function currentLang() { return document.documentElement.lang === 'ar' ? 'ar' : 'en'; }
  function label(en, ar) { return currentLang() === 'ar' ? ar : en; }

  function readDb() {
    try { return JSON.parse(localStorage.getItem('supermarket_debt_book_v1') || '{}'); }
    catch (e) { return {}; }
  }
  function getCloudCollections() {
    var out = {};
    if (!window.firebase) return out;
    try {
      var fs = firebase.firestore();
      ['customers','tx','staff','products','pend','items'].forEach(function (name) {
        fs.collection(name).get().then(function (snapshot) {
          out[name] = snapshot.docs.map(function (doc) { var data = doc.data(); data.id = data.id || doc.id; return data; });
        }).catch(function () {});
      });
    } catch (e) {}
    return out;
  }

  function getBalance(db, cid) {
    return (db.tx || []).reduce(function (sum, tx) { return tx.cid === cid ? sum + (tx.type === 'debt' ? number(tx.amount) : -number(tx.amount)) : sum; }, 0);
  }
  function fmtNumber(db, value) {
    var cur = (db.settings && db.settings.cur) || 'IQD';
    return new Intl.NumberFormat('en-US', { maximumFractionDigits: cur === 'IQD' ? 0 : 2 }).format(number(value)) + ' ' + cur;
  }

  function buildCharts() {
    var local = readDb();
    var db = (window.db && typeof window.db === 'object') ? window.db : local;
    db = Object.assign({ customers:[], tx:[], items:[], settings:{} }, db);
    var tx = db.tx || [];
    var today = new Date();
    var buckets = [];
    for (var i = 6; i >= 0; i--) {
      var d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      var key = d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
      var day = tx.filter(function (x) { return x.date === key; });
      buckets.push({
        key:key,
        label:String(d.getMonth()+1).padStart(2,'0')+'/'+String(d.getDate()).padStart(2,'0'),
        debt:day.filter(function(x){return x.type==='debt';}).reduce(function(s,x){return s+number(x.amount);},0),
        payment:day.filter(function(x){return x.type==='payment';}).reduce(function(s,x){return s+number(x.amount);},0)
      });
    }
    var max = Math.max(1, ...buckets.map(function(b){return Math.max(b.debt,b.payment);}));
    var owed = (db.customers || []).reduce(function(sum,c){var b=getBalance(db,c.id);return sum+(b>0?b:0);},0);
    var paid = (db.tx || []).filter(function(x){return x.type==='payment';}).reduce(function(s,x){return s+number(x.amount);},0);
    var debt = (db.tx || []).filter(function(x){return x.type==='debt';}).reduce(function(s,x){return s+number(x.amount);},0);
    var inventory = (db.items || []).reduce(function(s,item){return s+number(item.qty);},0);

    var bars = buckets.map(function(b){
      var dh=Math.round(b.debt/max*132),ph=Math.round(b.payment/max*132);
      return '<div class="chart-bar-wrap"><div class="chart-bar-value">'+esc(fmtNumber(db,b.debt))+'</div><div style="display:flex;align-items:flex-end;height:132px;gap:3px;width:100%;justify-content:center"><div class="chart-bar debt" style="height:'+dh+'px" title="'+esc(label('Debt','دين'))+': '+esc(fmtNumber(db,b.debt))+'"></div><div class="chart-bar payment" style="height:'+ph+'px" title="'+esc(label('Payment','سداد'))+': '+esc(fmtNumber(db,b.payment))+'"></div></div><div class="chart-bar-label">'+esc(b.label)+'</div></div>';
    }).join('');

    var total = owed + paid;
    var owedPct = total ? owed/total*360 : 0;
    var paidPct = total ? paid/total*360 : 360;
    var donut = 'conic-gradient(var(--data-red) 0deg '+Math.round(owedPct)+'deg,var(--data-green) '+Math.round(owedPct)+'deg '+Math.round(paidPct)+'deg)';

    return '<div class="dashboard-charts">'+
      '<section class="chart-card"><h3>📈 '+esc(label('Last 7 days','آخر 7 أيام'))+'</h3><div class="chart-bars">'+bars+'</div><div class="chart-legend"><span><i class="legend-dot" style="background:var(--data-red)"></i>'+esc(label('Debt','دين'))+'</span><span><i class="legend-dot" style="background:var(--data-green)"></i>'+esc(label('Payment','سداد'))+'</span></div></section>'+ 
      '<section class="chart-card"><h3>📊 '+esc(label('Balances','الأرصدة'))+'</h3><div class="donut-wrap"><div class="donut" style="background:'+donut+'"><div class="donut-center">'+esc(fmtNumber(db,owed))+'<br>'+esc(label('due','متبقي'))+'</div></div><div class="chart-legend"><span><i class="legend-dot" style="background:var(--data-red)"></i>'+esc(label('Outstanding','المبلغ المستحق'))+'</span><span><i class="legend-dot" style="background:var(--data-green)"></i>'+esc(label('Payments','المدفوعات'))+'</span><span><b>'+esc(inventory.toLocaleString())+'</b> '+esc(label('stock units','وحدة مخزون'))+'</span></div></div></section>'+ 
      '</div>';
  }

  function csvText(rows) {
    return '\ufeff' + rows.map(function(row){return row.map(function(v){return '"'+String(v == null ? '' : v).replace(/"/g,'""')+'"';}).join(',');}).join('\r\n');
  }
  function downloadBlob(name, text, type) {
    var blob = new Blob([text], { type:type });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a'); a.href=url; a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){URL.revokeObjectURL(url);},1000);
  }
  function currentDb() {
    if (window.db && typeof window.db === 'object') return window.db;
    return readDb();
  }
  function exportExcel() {
    var db=currentDb(); db=Object.assign({customers:[],tx:[],items:[],staff:[],settings:{}},db);
    var sheets=[];
    var customerRows=[[label('Customer','الزبون'),label('Phone','الهاتف'),label('Address','العنوان'),label('Credit limit','حد الائتمان'),label('Balance','الرصيد')]];
    (db.customers||[]).forEach(function(c){customerRows.push([c.name||'',c.phone||'',c.address||'',number(c.limit),getBalance(db,c.id)]);});
    var txRows=[[label('Date','التاريخ'),label('Customer','الزبون'),label('Type','النوع'),label('Amount','المبلغ'),label('Note','ملاحظة'),label('By','بواسطة')]];
    (db.tx||[]).forEach(function(x){var c=(db.customers||[]).find(function(z){return z.id===x.cid;});txRows.push([x.date||'',c?c.name:'',x.type||'',number(x.amount),x.note||'',x.by||'']);});
    var itemRows=[[label('Product','المنتج'),label('Unit','الوحدة'),label('Quantity','الكمية'),label('Minimum','الحد الأدنى'),label('Selling price','سعر البيع')]];
    if ((typeof isAdmin==='function'&&isAdmin()) || (db.staff||[]).length===0) itemRows[0].push(label('Buying cost','تكلفة الشراء')); 
    (db.items||[]).forEach(function(i){var row=[i.name||'',i.unit||'pcs',number(i.qty),number(i.minQty),number(i.price)];if(itemRows[0].length>5)row.push(number(i.cost));itemRows.push(row);});

    sheets.push('<table><caption>'+esc(label('Customers','الزبائن'))+'</caption>'+customerRows.map(function(r,i){return '<tr>'+r.map(function(v){return (i?'':'<th>')+(i?esc(v):esc(v))+(i?'':'</th>');}).join('')+'</tr>';}).join('')+'</table>');
    sheets.push('<table><caption>'+esc(label('Transactions','المعاملات'))+'</caption>'+txRows.map(function(r,i){return '<tr>'+r.map(function(v){return (i?'<td>':'<th>')+esc(v)+(i?'':'</th>');}).join('')+'</tr>';}).join('')+'</table>');
    sheets.push('<table><caption>'+esc(label('Products','المنتجات'))+'</caption>'+itemRows.map(function(r,i){return '<tr>'+r.map(function(v){return (i?'<td>':'<th>')+esc(v)+(i?'':'</th>');}).join('')+'</tr>';}).join('')+'</table>');
    downloadBlob(label('debtbook-report.xls','تقرير-دفتر-الديون.xls'), '<html><head><meta charset="utf-8"></head><body>'+sheets.join('<br>')+'</body></html>', 'application/vnd.ms-excel;charset=utf-8');
  }
  function exportPdf() {
    var db=currentDb(); db=Object.assign({customers:[],tx:[],items:[],settings:{}},db);
    var customerRows=(db.customers||[]).map(function(c){return '<tr><td>'+esc(c.name||'')+'</td><td>'+esc(c.phone||'')+'</td><td>'+esc(c.address||'')+'</td><td>'+esc(fmtNumber(db,getBalance(db,c.id)))+'</td></tr>';}).join('');
    var itemRows=(db.items||[]).map(function(i){var lot=(i.lots||[]).slice().sort(function(a,b){return String(a.e).localeCompare(String(b.e));})[0];var extra=(typeof isAdmin==='function'&&isAdmin())?'<td>'+esc(fmtNumber(db,i.cost))+'</td>':'';return '<tr><td>'+esc(i.name||'')+'</td><td>'+esc(i.qty||0)+' '+esc(i.unit||'pcs')+'</td><td>'+esc(lot?lot.e:'—')+'</td><td>'+esc(fmtNumber(db,i.price))+'</td>'+extra+'</tr>';}).join('');
    var win=window.open('','_blank','width=900,height=700'); if(!win){window.alert(label('Allow pop-ups to export PDF','اسمح بالنوافذ المنبثقة لتصدير PDF'));return;}
    win.document.write('<html><head><meta charset="utf-8"><title>'+esc(label('Debt Book Report','تقرير دفتر الديون'))+'</title><style>body{font-family:Arial,sans-serif;color:#111;margin:24px}h1{font-size:22px}h2{font-size:16px;margin-top:24px}table{width:100%;border-collapse:collapse;margin:8px 0;font-size:12px}th,td{border:1px solid #bbb;padding:7px;text-align:start}th{background:#eef3f0}@media print{button{display:none}}</style></head><body><button onclick="window.print()">'+esc(label('Print / Save as PDF','طباعة / حفظ PDF'))+'</button><h1>'+esc(db.settings.shop||label('Debt Book Report','تقرير دفتر الديون'))+'</h1><p>'+esc(today())+'</p><h2>'+esc(label('Customers','الزبائن'))+'</h2><table><thead><tr><th>'+esc(label('Customer','الزبون'))+'</th><th>'+esc(label('Phone','الهاتف'))+'</th><th>'+esc(label('Address','العنوان'))+'</th><th>'+esc(label('Balance','الرصيد'))+'</th></tr></thead><tbody>'+customerRows+'</tbody></table><h2>'+esc(label('Products','المنتجات'))+'</h2><table><thead><tr><th>'+esc(label('Product','المنتج'))+'</th><th>'+esc(label('Stock','المخزون'))+'</th><th>'+esc(label('Expiry','الصلاحية'))+'</th><th>'+esc(label('Selling price','سعر البيع'))+'</th>'+((typeof isAdmin==='function'&&isAdmin())?'<th>'+esc(label('Buying cost','تكلفة الشراء'))+'</th>':'')+'</tr></thead><tbody>'+itemRows+'</tbody></table></body></html>'); win.document.close();
  }

  function injectDashboardEnhancements() {
    var main=document.getElementById('main'); if(!main) return;
    var home=main.querySelector('h2') && document.query?true:false;
    if(document.documentElement.classList.contains('enhanced-dashboard')) return;
    var nav=document.querySelector('nav');
    if(!nav) return;
    var view=window.st && window.st.view;
    if(view && view !== 'home') return;
    var firstGrid=main.querySelector('.grid');
    if(!firstGrid || main.querySelector('.dashboard-charts')) return;
    var wrapper=document.createElement('div');
    wrapper.innerHTML=buildCharts();
    firstGrid.after(wrapper);

    var exportBar=document.createElement('div'); exportBar.className='export-bar';
    exportBar.innerHTML='<button class="btn sec" id="exportPdfBtn">📄 '+esc(label('Export PDF','تصدير PDF'))+'</button><button class="btn" id="exportExcelBtn">📊 '+esc(label('Export Excel','تصدير Excel'))+'</button>'; 
    var existingActions=main.querySelector('.btns');
    if(existingActions) existingActions.after(exportBar); else main.prepend(exportBar);
    document.getElementById('exportPdfBtn').addEventListener('click',exportPdf);
    document.getElementById('exportExcelBtn').addEventListener('click',exportExcel);
  }

  window.addEventListener('load',function(){setTimeout(injectDashboardEnhancements,500);});
  new MutationObserver(function(){if(document.querySelector('nav')&&document.getElementById('main'))injectDashboardEnhancements();}).observe(document.body,{childList:true,subtree:true});
})();
