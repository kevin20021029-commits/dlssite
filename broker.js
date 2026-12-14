/* Sample brokerage journeys. Orders, verification and funding run locally. */
(() => {
  const securities = [
    {code:'01709', name:'DL Holdings', last:.66, bid:.65, ask:.66, move:1.54, lot:1000},
    {code:'00700', name:'Tencent', last:341, bid:340.80, ask:341, move:1.97, lot:100},
    {code:'01211', name:'BYD', last:98.60, bid:98.55, ask:98.60, move:-.85, lot:100},
    {code:'09988', name:'Alibaba-W', last:83.95, bid:83.90, ask:83.95, move:.24, lot:100},
    {code:'01117', name:'China Modern Dairy', last:1.385, bid:1.38, ask:1.385, move:4.92, lot:1000}
  ];
  const funds = [
    {name:'ChinaAMC RMB Money Market ETF', share:'Unlisted Class A', type:'Money market', ccy:'CNY', isin:'HK0000921848'},
    {name:'Fidelity Asia Pacific Dividend Fund', share:'A-MINCOME(G)-USD', type:'Equity', ccy:'USD', isin:'LU0877626530'},
    {name:'Franklin High Yield Fund', share:'A (Mdis)', type:'Fixed income', ccy:'USD', isin:'LU0065014192'}
  ];
  const icons = {
    search:'<circle cx="10.5" cy="10.5" r="6.7"/><path d="m16 16 5 5"/>', back:'<path d="m15 5-7 7 7 7"/>', next:'<path d="m9 5 7 7-7 7"/>',
    bell:'<path d="M5 16h14l-2-3V9a5 5 0 0 0-10 0v4l-2 3ZM10 19a2 2 0 0 0 4 0"/>', watch:'<path d="M4 4h16v16H4zM7 15l4-5 3 2 3-5"/>',
    markets:'<path d="M4 20V6m0 14h17M8 16v-3m4 3V8m4 8v-6m4 6V5"/>', assets:'<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 9h18m-6 6h3"/>',
    person:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
    note:'<path d="M6 3h9l3 3v15H6zM9 10h6m-6 4h6"/>', cash:'<path d="M3 6h18v12H3z"/><circle cx="12" cy="12" r="3"/>', check:'<path d="m5 12 4 4L19 6"/>',
    heart:'<path d="M12 20 4 12c-5-7 3-12 8-5 5-7 13-2 8 5z"/>', eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/>',
    face:'<path d="M3 8V4h4m10 0h4v4m0 8v4h-4M7 20H3v-4m5-7v2m8-2v2m-4-2v4m-4 2q4 4 8 0"/>',
    time:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>', shield:'<path d="M12 2 4 5v6c0 5 4 9 8 11 4-2 8-6 8-11V5z"/><path d="m8 11 3 3 5-6"/>', help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 3-3 3-3 5m0 2v1"/>'
  };
  function ico(key, sz=20){return '<svg aria-hidden="true" width="'+sz+'" height="'+sz+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(icons[key]||'')+'</svg>'}
  const safe = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = n => Number(n||0).toLocaleString('en-HK',{minimumFractionDigits:2,maximumFractionDigits:2});
  const px = n => n<2?n.toFixed(3):n.toFixed(2);
  const st = code => securities.find(x=>x.code===code)||securities[0];
  const gain = n => (n>=0?'+':'')+n.toFixed(2)+'%';
  const link = (r,p='') => "go('"+r+"','"+p+"')";
  const btn = (label,click,cls='') => '<button type="button" class="bw-btn '+cls+'" onclick="'+click+'">'+label+'</button>';
  const ib = (key,lab,click) => '<button type="button" class="bw-icon" aria-label="'+lab+'" title="'+lab+'" onclick="'+click+'">'+ico(key)+'</button>';
  const row = (label,sub,click,ic='') => '<button class="bw-row" onclick="'+click+'">'+(ic?'<span class="bw-rowicon">'+ico(ic)+'</span>':'')+'<span><strong>'+safe(label)+'</strong>'+(sub?'<small>'+safe(sub)+'</small>':'')+'</span>'+ico('next',15)+'</button>';
  const kv = (l,v) => '<div class="bw-kv"><span>'+l+'</span><strong>'+v+'</strong></div>';
  const note = txt => '<div class="bw-note">'+txt+'</div>';
  const card = (html) => '<section class="bw-card">'+html+'</section>';
  const banner = (key,title,sub) => '<div class="bw-banner"><span>'+ico(key,27)+'</span><h2>'+title+'</h2><p>'+sub+'</p></div>';
  const rootRoutes = ['b-watch','b-markets','b-assets','b-me'];
  function header(title,root=false,extra=''){
    const backControl=root
      ? '<button type="button" class="bw-workspace-back" aria-label="Back to the app" onclick="exitBroker()">'+ico('back',18)+'<span>Back</span></button>'
      : ib('back','Go back','back()');
    return '<header class="bw-header">'+backControl+'<h1>'+title+'</h1><div>'+extra+'</div></header>';
  }
  const title = txt => '<h2 class="bw-section">'+txt+'</h2>';
  const taps = items=>'<div class="bw-tabs">'+items.map(([l,action,sel])=>'<button aria-pressed="'+Boolean(sel)+'" class="'+(sel?'active':'')+'" onclick="'+action+'">'+l+'</button>').join('')+'</div>';
  const quick = (i,l,act)=>'<button onclick="'+act+'">'+ico(i)+'<span>'+l+'</span></button>';
  const holding = () => S.stage==='funded' && !S.brokerEmptyHoldings ? 1000 : 0;
  const brokerOrders = () => (S.orders||[]).filter(o=>o.channel==='broker');
  const baseCode = '01709';
  let newOrder=null, appReturn='', depositAmount=10000, currentRange='1D', watchMode='Holdings', lastReceipt=null;
  let obscured = false;
  function marketLine(stock,index){
    const paths=['0,18 5,17 9,19 14,16 19,18 24,11 28,12 34,8 40,10 45,4 52,5 58,7','0,9 4,7 9,8 13,6 17,9 21,8 25,15 30,12 34,18 38,15 43,16 47,20 52,17 58,20'];
    return '<button class="bw-stock" onclick="'+link('b-quote',stock.code)+'"><span><strong>'+stock.name+'</strong><small>'+stock.code+' · HK</small></span><svg aria-hidden="true" width="58" height="25" viewBox="0 0 58 25"><polyline fill="none" stroke="currentColor" stroke-width="1.8" class="'+(stock.move>0?'rise':'fall')+'" points="'+paths[stock.move>0?0:1]+'"/></svg><span><strong>'+px(stock.last)+'</strong><small class="'+(stock.move>0?'rise':'fall')+'">'+gain(stock.move)+'</small></span></button>';
  }
  function watch(){
    const list=watchMode==='Holdings'?(holding()?[st(baseCode)]:[]):securities.filter(x=>(S.watch||[]).includes(x.code));
    return header('Watchlist',true,ib('search','Search securities',link('b-search'))+ib('bell','Broker alerts',link('b-alerts')))+taps(['Holdings','All symbols'].map(x=>[x,"Broker.chooseWatch('"+x+"')",x===watchMode]))+
      (list.length?'<div class="bw-listhead"><span>Security</span><span>Price / Change</span></div>'+list.map(marketLine).join(''):banner('watch',watchMode==='Holdings'?'No holdings yet':'Your watchlist is empty',watchMode==='Holdings'?'Positions will appear here once you hold a security.':'Find a stock to add to your list.'))+
      btn(ico('search',15)+' Find a stock',link('b-search'),'secondary');
  }
  function search(){
    return header('Search securities')+'<label class="bw-input bw-search">'+ico('search')+'<input placeholder="Company name or stock code" aria-label="Search by company or stock code" oninput="Broker.filterSearch(this.value)"></label>'+title('Hong Kong stocks')+'<div id="bw-search-results">'+securities.map(marketLine).join('')+'</div>';
  }
  function chart(stock){
    const samples = currentRange==='1D'?[34,31,35,29,33,26,22,25,16,20,27,23,31,26,23,19,22,28,24,32,35,34,42,38,39,36,43,46,41,45,44,52]:currentRange==='1M'?[42,40,46,38,43,37,41,31,30,34,26,19,24,22,30,27,35,32,31,36,28,24,25,23,26,20,25,21,27,22,19,21]:[61,60,53,56,49,53,51,55,48,45,41,48,40,32,37,42,35,37,30,25,31,27,33,25,21,24,19,26,20,14,19,17];
    const line=samples.map((y,i)=>(i*10)+','+(stock.move>0?80-y:y)).join(' ');
    return '<div class="bw-chart" aria-label="'+currentRange+' illustrative price chart"><svg viewBox="0 0 310 87" preserveAspectRatio="none" role="img" aria-label="Illustrative price trend"><g stroke="#333044" stroke-width=".6"><path d="M0 18h310M0 44h310M0 70h310"/></g><polygon points="0,87 '+line+' 310,87" fill="#564584" opacity=".19"/><polyline fill="none" stroke="#b69bf5" stroke-width="1.6" points="'+line+'"/></svg></div>';
  }
  function quote(code){
    const x=st(code);
    return header(x.code+' · HK',false,ib('search','Search securities',link('b-search')))+
      '<div class="bw-quotehead"><div><h2>'+x.name+'</h2><strong>'+px(x.last)+'</strong><span class="'+(x.move>0?'rise':'fall')+'">'+gain(x.move)+'</span></div>'+ib('heart',(S.watch||[]).includes(x.code)?'Remove from watchlist':'Add to watchlist',"Broker.toggleWatch('"+x.code+"')")+'</div>'+
      '<small class="bw-muted">HKD · Sample quote</small>'+chart(x)+taps(['1D','1M','1Y'].map(t=>[t,"Broker.range('"+t+"','"+x.code+"')",currentRange===t]))+
      card(kv('Bid',px(x.bid))+kv('Ask',px(x.ask))+kv('Spread',px(x.ask-x.bid))+kv('Board lot',x.lot.toLocaleString()+' shares'))+
      '<div class="bw-actions">'+btn('Buy',"Broker.startOrder('buy','"+x.code+"')",'buy')+btn('Sell',"Broker.startOrder('sell','"+x.code+"')",'sell')+'</div>';
  }
  function markets(p){
    const isFunds=p==='funds';
    return header('Markets',true,ib('search','Search securities',link('b-search')))+taps([['Market',link('b-markets'),!isFunds],['Funds',link('b-markets','funds'),isFunds]])+
      (isFunds? title('Fund directory')+funds.map((f,i)=>row(f.name,f.type+' · '+f.ccy,link('b-fund',String(i)),'note')).join(''):
      title('Hong Kong market')+'<div class="bw-marketnum"><span>Hang Seng Index</span><strong>24,180.62</strong><i class="fall">−0.32%</i></div>'+title('Market heatmap')+
      '<div class="bw-heat">'+[['Tencent','00700','+1.97%'],['BYD','01211','−0.85%'],['DL Holdings','01709','+1.54%'],['Alibaba','09988','+0.24%']].map(([name,c,move],i)=>'<button class="h'+i+'" onclick="'+link('b-quote',c)+'"><b>'+name+'</b><span>'+move+'</span></button>').join('')+'</div>'+title('Active stocks')+securities.slice(1,4).map(marketLine).join(''));
  }
  function assets(){
    if(S.stage==='guest'||S.stage==='started')return header('Assets',true)+banner('assets','Securities account',S.stage==='started'?'Your sample application is saved.':'Open an account to fund your portfolio and place orders.')+btn(S.stage==='started'?'Resume application':'Open account',link(S.stage==='started'?'b-verify':'b-open'));
    const available=S.cash||0, positionValue=holding()*st(baseCode).last;
    return header('Assets',true,ib('bell','Broker alerts',link('b-alerts')))+'<div class="bw-equity"><span>Total assets · HKD '+ib('eye',obscured?'Show balance':'Hide balance','Broker.hide()')+'</span><strong>'+(obscured?'••••••':money(available+positionValue))+'</strong></div>'+
      card(kv('Cash balance',obscured?'••••••':money(available))+kv('Market value',obscured?'••••••':money(positionValue)))+
      '<div class="bw-quick">'+quick('cash','Deposit',link('b-deposit'))+quick('note','Orders',link('b-orders'))+quick('time','Cash history',link('b-cash'))+'</div>'+
      title('Holdings')+(holding()?row('DL Holdings · 01709',obscured?'••••••':'1,000 shares · HKD '+money(positionValue),link('b-quote',baseCode)):'<p class="bw-muted">No positions yet.</p>');
  }
  function brokerageProfile(){
    return header('Me',true)+title('Account services')+row('My quotes','Market data subscriptions',link('b-service','quotes'),'watch')+row('My coupons','Brokerage coupons',link('b-service','coupons'),'note')+row('Reward history','Brokerage reward records',link('b-service','rewards'),'time')+row('Help and support','Account and trading enquiries',link('b-service','help'),'help')+row('Settings','Trading security',link('b-service','settings'),'shield');
  }
  function application(r){
    if(r==='b-open')return header('Open account')+banner('shield','Open a securities account','Try the account-opening steps with a sample identity.')+card(kv('Account type','Individual')+kv('Settlement currency','HKD')+kv('Identity','Sample applicant'))+btn('Start sample application','Broker.open()');
    if(r==='b-verify')return header('Identity check')+banner('face','Verify your identity','This demo uses a sample verification result.')+card(kv('Identity document','Sample on file')+kv('Facial check','Ready to simulate'))+btn('Simulate verification','Broker.verify()')+btn('Save and exit',link('b-assets'),'secondary');
    return header('Application status')+banner('check','Account approved','Your sample securities account is ready to fund.')+btn('Deposit funds',link('b-deposit'))+btn('View assets',link('b-assets'),'secondary');
  }
  function funding(r){
    if(r==='b-deposit')return header('Deposit funds')+title('Choose deposit currency')+row('Hong Kong dollar','HKD · Bank transfer',link('b-amount'),'cash');
    if(r==='b-amount')return header('HKD deposit')+'<label class="bw-label">Deposit amount (HKD)<input id="bw-amt" type="number" inputmode="decimal" min="0.01" step=".01" value="'+depositAmount+'"></label>'+note('Use a sample transfer to explore how funding appears in your account.')+btn('Review demo deposit','Broker.reviewDeposit()');
    if(r==='b-confirm-deposit')return header('Review deposit')+card(kv('Method','Simulated bank transfer')+kv('Currency','HKD')+kv('Deposit amount',money(depositAmount)))+btn('Simulate deposit','Broker.commitDeposit()');
    return header('Deposit receipt')+banner('check','Deposit received','HKD '+money(depositAmount)+' has been added to your demo cash balance.')+btn('View assets',link('b-assets'))+btn('View cash history',link('b-cash'),'secondary');
  }
  function draft(){
    if(!newOrder) newOrder={code:baseCode, side:'buy', quantity:1000, price:st(baseCode).ask};
    return newOrder;
  }
  function orderScreen(route){
    const o=draft(), x=st(o.code), side=o.side==='buy'?'Buy':'Sell';
    if(route==='b-auth')return header('Trading authentication')+banner('face','Confirm trading access','Simulate the Face ID step used to unlock the order ticket.')+btn('Simulate Face ID',link('b-ticket'));
    if(route==='b-ticket')return header(side+' order')+card(kv('Security',x.name+' · '+x.code)+kv('Order type','Limit order')+kv('Bid / Ask',px(x.bid)+' / '+px(x.ask)))+
      '<div class="bw-form"><label class="bw-label">Limit price (HKD)<input id="bw-price" type="number" inputmode="decimal" step=".001" min=".001" value="'+o.price+'"></label><label class="bw-label">Shares<input id="bw-qty" type="number" inputmode="numeric" min="'+x.lot+'" step="'+x.lot+'" value="'+o.quantity+'"></label></div>'+note('Board lot of '+x.lot.toLocaleString()+' shares.')+btn('Review '+side.toLowerCase()+' order','Broker.reviewOrder()');
    if(route==='b-review')return header('Review order')+card(kv('Security',x.name+' · '+x.code)+kv('Side / Type',side+' · Limit')+kv('Shares',o.quantity.toLocaleString())+kv('Limit price','HKD '+px(o.price))+kv('Order value','HKD '+money(o.price*o.quantity)))+note('Illustrative order value before fees. This demo records a submitted order.')+btn('Submit demo order','Broker.commitOrder()')+btn('Edit ticket',link('b-ticket'),'secondary');
    const recent=lastReceipt||brokerOrders()[0];
    return header('Order status')+banner('time','Order submitted',recent?recent.label:'Sample order recorded.')+card(kv('Status','Submitted')+kv('Filled quantity','0 shares'))+btn('View orders',link('b-orders'))+btn('Return to quote',link('b-quote',o.code),'secondary');
  }
  function service(key){
    const opts={quotes:['My quotes','Market data','HK equities · Delayed sample quotes'],coupons:['My coupons','My coupons','No brokerage coupons in this demo account.'],rewards:['Reward history','Reward history','No brokerage rewards have been posted.'],help:['Help and support','Brokerage support','For account opening, funding, orders or security enquiries.'],settings:['Settings','Trading security','Biometric authentication is simulated for sample orders.']};
    const [label,heading,detail]=opts[key]||opts.help;
    return header(label)+card('<h2>'+heading+'</h2><p>'+detail+'</p>');
  }
  const redraw = (r,p='')=>{const el=document.querySelector('.bw-body');if(el)el.outerHTML=brokerView(r,p);};
  function listOrders(){
    return header('Orders')+(brokerOrders().length?brokerOrders().map(o=>card('<strong>'+safe(o.label||'Demo order')+'</strong>'+kv('Status',safe(o.status||'Submitted'))+kv('Order value','HKD '+money((o.quantity||0)*(o.price||0))))).join(''):banner('note','No orders yet','Open a stock quote to prepare a sample order.'));
  }
  let depositPending=false, orderPending=false;
  window.Broker={
    chooseWatch(x){watchMode=x;redraw('b-watch');},
    filterSearch(value){const q=value.trim().toUpperCase();document.getElementById('bw-search-results').innerHTML=securities.filter(x=>(x.name+' '+x.code).toUpperCase().includes(q)).map(marketLine).join('')||'<p class="bw-muted">No matching demo securities.</p>';},
    range(x,c){currentRange=x;redraw('b-quote',c);},
    toggleWatch(c){S.watch ||= [];const i=S.watch.indexOf(c);if(i===-1)S.watch.push(c);else S.watch.splice(i,1);save();redraw('b-quote',c);showToast(i===-1?'Added to watchlist':'Removed from watchlist');},
    hide(){obscured=!obscured;redraw('b-assets');},
    open(){if(S.stage==='guest')S.stage='started';save();go('b-verify');},
    verify(){if(S.stage==='started'){S.stage='approved';S.brokerEmptyHoldings=true;save()}go(['approved','funded'].includes(S.stage)?'b-approved':'b-open');},
    reviewDeposit(){const value=Number(document.getElementById('bw-amt').value);if(!Number.isFinite(value)||value<=0||value>10000000||Math.abs(Math.round(value*100)-value*100)>1e-5){showToast('Enter an amount from HKD 0.01 to 10,000,000, with up to two decimals.');return}depositAmount=value;depositPending=true;go('b-confirm-deposit');},
    commitDeposit(){if(!depositPending||!['approved','funded'].includes(S.stage)){go('b-assets');return}depositPending=false;S.stage='funded';S.cash=+(Number(S.cash||0)+depositAmount).toFixed(2);S.deposit=+(Number(S.deposit||0)+depositAmount).toFixed(2);S.brokerCashHistory ||= [];S.brokerCashHistory.unshift(depositAmount);if(!S.offerStart&&S.deposit>=10000)S.offerStart='2027-01-06';save();go('b-deposited');},
    startOrder(side,c){appReturn=c;if(S.stage!=='funded'){go('b-need',c);return}const x=st(c);newOrder={code:c,side,quantity:x.lot,price:side==='buy'?x.ask:x.bid};go('b-auth');},
    reviewOrder(){
      const o=draft(),x=st(o.code),qty=Number(document.getElementById('bw-qty').value),price=Number(document.getElementById('bw-price').value);
      if(!Number.isInteger(qty)||qty<=0||qty%x.lot!==0){showToast('Enter a positive multiple of '+x.lot.toLocaleString()+' shares.');return}
      if(!Number.isFinite(price)||price<=0||price>10000000||Math.abs(price*1000-Math.round(price*1000))>1e-4){showToast('Enter a positive limit price with up to three decimals.');return}
      const pending=brokerOrders().filter(t=>t.status==='Submitted');
      if(o.side==='buy'&&qty*price>Number(S.cash||0)-pending.filter(t=>t.side==='buy').reduce((n,t)=>n+t.price*t.quantity,0)+.00001){showToast('This order exceeds available demo cash.');return}
      if(o.side==='sell'&&qty>(x.code===baseCode?holding():0)-pending.filter(t=>t.side==='sell'&&t.code===x.code).reduce((n,t)=>n+t.quantity,0)){showToast('This order exceeds available demo holdings.');return}
      Object.assign(o,{quantity:qty,price});orderPending=true;go('b-review');
    },
    commitOrder(){if(!orderPending||S.stage!=='funded'){go('b-orders');return}orderPending=false;const o=draft();lastReceipt={...o,channel:'broker',status:'Submitted',label:(o.side==='buy'?'Buy ':'Sell ')+o.quantity.toLocaleString()+' shares · '+st(o.code).name};S.orders ||= [];S.orders.unshift(lastReceipt);save();go('b-receipt');}
  };
  window.brokerView=function(route,param=''){
    let html='';
    switch(route){
      case 'b-watch':html=watch();break; case 'b-search':html=search();break;case 'b-quote':html=quote(param);break;
      case 'b-markets':html=markets(param);break;case 'b-fund':{const f=funds[Number(param)]||funds[0];html=header('Fund details')+title(f.name)+card(kv('Share class',safe(f.share))+kv('Category',f.type)+kv('Currency',f.ccy)+kv('ISIN',f.isin));break}
      case 'b-assets':html=assets();break;case 'b-me':html=brokerageProfile();break;
      case 'b-open':case 'b-verify':case 'b-approved':html=application(route);break;
      case 'b-deposit':case 'b-amount':case 'b-confirm-deposit':case 'b-deposited':html=S.stage==='guest'||S.stage==='started'?assets():funding(route);break;
      case 'b-need':html=header('Trading access')+banner('lock',S.stage==='approved'?'Fund your account':'Open your securities account','You can return to this quote after setting up your account.')+btn(S.stage==='approved'?'Deposit funds':S.stage==='started'?'Resume application':'Open account',link(S.stage==='approved'?'b-deposit':S.stage==='started'?'b-verify':'b-open'))+btn('View quote',link('b-quote',st(param||appReturn).code),'secondary');break;
      case 'b-auth':case 'b-ticket':case 'b-review':case 'b-receipt':html=orderScreen(route);break;case 'b-orders':html=listOrders();break;
      case 'b-cash':html=header('Cash history')+((S.brokerCashHistory?.length||S.deposit)?(S.brokerCashHistory||[S.deposit]).map(n=>card(kv('HKD deposit','+'+money(n))+kv('Status','Received'))).join(''):banner('cash','No transactions yet','Completed deposits will appear here.'));break;
      case 'b-service':html=service(param);break;
      case 'b-alerts':html=header('Messages')+banner('bell','You’re up to date','Brokerage messages appear here.');break;
      default:html=watch();
    }
    return '<div class="bw-body">'+html+'</div>';
  };
  window.brokerNav=function(route){
    if(!rootRoutes.includes(route))return '';
    return '<nav class="bw-nav" aria-label="Brokerage navigation">'+[['b-watch','Watchlist','watch'],['b-markets','Markets','markets'],['b-assets','Assets','assets'],['b-me','Me','person']].map(([r,n,i])=>'<button '+(route===r?'aria-current="page"':'')+' onclick="'+link(r)+'">'+ico(i,21)+'<span>'+n+'</span></button>').join('')+'</nav>';
  };
})();
