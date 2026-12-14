/* DLS full-merge prototype. All account events are simulated and browser-local. */
(() => {
  const stocks = {
    '01709': {name:'DL Holdings', sector:'Financial services', px:.660, bid:.650, ask:.660, day:1.54, previous:.650},
    '00700': {name:'Tencent', sector:'Interactive media', px:341, bid:340.8, ask:341, day:1.97, previous:334.4},
    '01211': {name:'BYD', sector:'Electric vehicles', px:98.6, bid:98.55, ask:98.6, day:-.85, previous:99.45},
    '09988': {name:'Alibaba', sector:'E-commerce', px:83.95, bid:83.90, ask:83.95, day:.24, previous:83.75},
  };
  const funds = [
    {name:'ChinaAMC RMB Money Market ETF', share:'ChinaAMC Global ETF Series · Unlisted Class A', type:'Money market', currency:'CNY', isin:'HK0000921848'},
    {name:'Fidelity Asia Pacific Dividend Fund', share:'Fidelity Funds · A-MINCOME(G)-USD', type:'Equity', currency:'USD', isin:'LU0877626530'},
    {name:'Franklin High Yield Fund', share:'USD A (Mdis)', type:'Fixed income', currency:'USD', isin:'LU0065014192'},
  ];
  const orderBook = () => Array.isArray(S.orders) ? S.orders.filter(o => o.channel==='merged') : [];
  const ticker = v => {const t=String(v||'01709').split('.')[0].padStart(5,'0'); return stocks[t]?t:'01709';};
  const money = v => 'HK$'+Number(v||0).toLocaleString('en-HK',{minimumFractionDigits:2,maximumFractionDigits:2});
  const num = v => Number(v||0).toLocaleString('en-HK');
  const price = (v, t) => Number(v).toFixed(stocks[t].px<1?3:2);
  const change = v => (v>0?'+':'−')+Math.abs(v).toFixed(2)+'%';
  const cssChange = v => v>=0?'mg-up':'mg-down';
  const ico = (name,size=18) => typeof icon==='function'?icon(name,size):'';
  const btn = (label, code, cls='mg-button') => '<button type="button" class="'+cls+'" onclick="'+code+'">'+label+'</button>';
  const nav = (route,param='') => "go('"+route+"','"+param+"')";
  const action = (name,param='') => "mergedAction('"+name+"','"+param+"')";
  const headline = (title,sub='') => '<header class="mg-heading"><h1>'+title+'</h1>'+(sub?'<p>'+sub+'</p>':'')+'</header>';
  const crumb = label => btn('<span aria-hidden="true">‹</span> '+label,'back()','mg-back');
  const infoRow = (k,v) => '<div class="mg-info-row"><span>'+k+'</span><strong>'+v+'</strong></div>';
  const panel = (heading,content) => '<section class="mg-card"><h2>'+heading+'</h2>'+content+'</section>';
  const cash = () => Math.max(0,Number(S.cash)||0);
  const holdings = t => Math.max(0, Number(S.mHoldings?.[t]||0));
  const availableShares = t => holdings(t)-orderBook().filter(o=>o.t===t&&o.side==='Sell'&&o.status==='Open').reduce((a,o)=>a+o.qty,0);
  const reservedCash = () => orderBook().filter(o=>o.side==='Buy'&&o.status==='Open').reduce((a,o)=>a+o.total,0);
  const buyingPower = () => Math.max(0,cash()-reservedCash());
  const masked = value => S.mHidden ? '••••••' : value;
  const persist = () => save();
  const pendingText = () => S.mIntent?'<p class="mg-note">We’ll bring you back to your '+esc(stocks[ticker(S.mIntent.t)].name)+' ticket afterwards.</p>':'';
  const trades = (items) => items.map(t=>stockRow(t)).join('');
  const stockRow = t => '<button class="mg-stock" onclick="'+nav('quote',t)+'"><span class="mg-monogram mg-tag-'+t+'">'+({ '01709':'DL','00700':'T','01211':'BYD','09988':'a' })[t]+'</span><span class="mg-st-name"><b>'+stocks[t].name+'</b><small>'+t+'.HK</small></span><span class="mg-st-price"><b>'+price(stocks[t].px,t)+'</b><small class="'+cssChange(stocks[t].day)+'">'+change(stocks[t].day)+'</small></span></button>';
  const stageText = () => ({guest:'Open your trading account',started:'Resume your application',approved:'Fund your account',funded:'Your trading account'})[S.stage]||'Open your trading account';
  const stageRoute = () => ['approved','funded'].includes(S.stage)?'m-deposit':'m-apply';
  function overview() {
    const active = S.stage==='funded', approved = S.stage==='approved';
    const head = '<header class="mg-service-head"><h1>Trade</h1>'+btn(ico('lock',16)+' Account services',nav('m-services'),'mg-service-entry')+'</header>';
    const account = (active||approved)
      ? '<div class="mg-account"><div class="mg-account-top"><span class="mg-overline">Buying power</span>'+btn(S.mHidden?'Show balance':'Hide balance',action('privacy'),'mg-text')+'</div><strong class="mg-bal">'+masked(money(buyingPower()))+'</strong><div class="mg-actionbar">'+btn('Deposit',nav('m-deposit'),'mg-button mg-primary')+btn('Order history',nav('m-orders'))+'</div></div>'
      : '<div class="mg-account"><span class="mg-overline">Securities account</span><h2>'+stageText()+'</h2><p>Set up your account to buy stocks and access funds.</p>'+btn(S.stage==='started'?'Resume application':'Open an account',nav('m-apply'),'mg-button mg-primary')+'</div>';
    const rows = Object.keys(stocks).filter(t=>holdings(t)>0).map(t=>'<button class="mg-holding" onclick="'+nav('quote',t)+'"><span><b>'+stocks[t].name+'</b><small>'+masked(num(holdings(t))+' shares')+'</small></span><strong>'+masked(money(holdings(t)*stocks[t].px))+'</strong></button>').join('');
    return head+account+productTabs('stocks')+'<div class="mg-grid">'+panel('Stocks',trades(Object.keys(stocks)))+panel('Positions',rows||'<p class="mg-empty">'+(active?'Your filled demo orders appear here.':'Your positions will appear here after your first trade.')+'</p>')+'</div>';
  }
  function productTabs(active) {
    return '<div class="mg-tabs" aria-label="Investment products">'+[['stocks','Stocks','trade'],['funds','Funds','m-products'],['ipo','IPOs','m-ipo']].map(([k,l,r])=>btn(l,nav(r),'mg-tab '+(k===active?'mg-selected':''))).join('')+'</div>';
  }
  function chart(t, period) {
    const w=620,h=164, good=stocks[t].day>0;
    const seed=Number(t)+(period==='1W'?47:period==='1M'?83:13), curve = [];
    let wave=seed, v=0;
    for(let i=0;i<=72;i++){wave=(wave*48271)%2147483647;v+=(wave/2147483647-.48)*.73;curve.push(v+(good?1:-1)*i*.036);}
    const lo=Math.min(...curve), hi=Math.max(...curve);
    const pts=curve.map((p,i)=>[i/72*w, h-10-(p-lo)/(hi-lo||1)*(h-20)]);
    const line=pts.map(([x,y])=>x.toFixed(2)+','+y.toFixed(2)).join(' ');
    return '<svg role="img" aria-label="'+stocks[t].name+' illustrative '+period+' price chart" class="mg-chart" preserveAspectRatio="none" viewBox="0 0 '+w+' '+h+'"><defs><linearGradient id="mg-fill" x1="0" x2="0" y1="0" y2="1"><stop stop-color="var(--b-accent)" stop-opacity=".24"/><stop offset="1" stop-color="var(--b-accent)" stop-opacity="0"/></linearGradient></defs>'+[.2,.5,.8].map(y=>'<path d="M 0 '+h*y+' H '+w+'" stroke="#ffffff1a" stroke-dasharray="3 6"/>').join('')+'<polygon points="0,'+h+' '+line+' '+w+','+h+'" fill="url(#mg-fill)"/><polyline points="'+line+'" stroke="var(--b-accent)" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>';
  }
  function quote(t) {
    const st=stocks[t], period=S.mPeriod||'1D', isWatched=(S.watch||[]).includes(t);
    return crumb(globalThis.history?.state?.fromRoute==='post'?'Back to story':'Back')+'<div class="mg-quote-head"><div><span class="mg-overline">'+t+'.HK · '+st.sector+'</span><h1>'+st.name+'</h1></div>'+btn(isWatched?'✓ Watchlist':'+ Watchlist',action('watch',t),'mg-button mg-quiet')+'</div><div class="mg-grid quote-grid"><section class="mg-card mg-chartcard"><span class="mg-overline">Hong Kong · sample quote</span><div class="mg-quote-price">'+price(st.px,t)+' <small>HKD</small></div><strong class="'+cssChange(st.day)+'">'+change(st.day)+' today</strong>'+chart(t,period)+'<div class="mg-times"><span>'+({'1D':'09:30','1W':'Monday','1M':'Week 1'})[period]+'</span><span>'+({'1D':'16:00 HKT','1W':'Friday','1M':'Week 4'})[period]+'</span></div><div class="mg-range">'+['1D','1W','1M'].map(p=>btn(p,action('period',p),'mg-tab '+(p===period?'mg-selected':''))).join('')+'</div></section><div>'+panel('Bid & ask',infoRow('Bid',moneyPrec(st.bid,t))+infoRow('Ask',moneyPrec(st.ask,t))+infoRow('Spread',moneyPrec(st.ask-st.bid,t))+infoRow('Previous close',moneyPrec(st.previous,t))+'<div class="mg-actionbar">'+btn('Buy',action('buy',t),'mg-button mg-primary')+btn('Sell',action('sell',t))+'</div>')+'</div></div>';
  }
  const moneyPrec = (v,t) => 'HK$'+price(v,t);
  function initDraft(t,side) { S.mDraft={t,side,kind:'Limit',qty:stocks[t].px<1?1000:100,limit:side==='Buy'?stocks[t].ask:stocks[t].bid}; }
  function getDraft(t) { if(!S.mDraft||!stocks[S.mDraft.t]) initDraft(ticker(t),'Buy'); return S.mDraft; }
  function calcDraft(d) {
    const st=stocks[d.t], touch=d.side==='Buy'?st.ask:st.bid;
    const executable=d.kind==='Market'||(d.side==='Buy'?d.limit>=touch:d.limit<=touch);
    const per=executable?touch:d.limit;
    return {executable,per,total:Math.round(per*d.qty*100)/100};
  }
  function draftError(d) {
    if(!Number.isSafeInteger(d.qty)||d.qty<=0||d.qty>100000000) return 'Enter a whole number of shares between 1 and 100,000,000.';
    if(d.kind==='Limit'&&(!Number.isFinite(d.limit)||d.limit<=0||d.limit>100000000)) return 'Enter a positive limit price.';
    const q=calcDraft(d);
    if(S.stage==='funded'&&d.side==='Buy'&&q.total>buyingPower()+.0001) return 'The estimated amount exceeds your available buying power.';
    if(S.stage==='funded'&&d.side==='Sell'&&d.qty>availableShares(d.t)) return 'You have '+num(availableShares(d.t))+' shares available to sell.';
    return '';
  }
  function orderTicket(t) {
    const d=getDraft(t), st=stocks[d.t];
    return crumb('Back')+headline('Order ticket')+'<div class="mg-grid quote-grid"><section class="mg-card"><div class="mg-titlepair"><h2>'+st.name+'</h2><small>'+d.t+'.HK</small></div><div class="mg-tabs tight">'+['Buy','Sell'].map(s=>btn(s,action('side',s),'mg-tab '+(d.side===s?'mg-selected':''))).join('')+'</div><div class="mg-field"><label for="mg-kind">Order type</label><select id="mg-kind" onchange="mergedAction(\'type\',this.value)"><option'+(d.kind==='Limit'?' selected':'')+'>Limit</option><option'+(d.kind==='Market'?' selected':'')+'>Market</option></select></div><div class="mg-field"><label for="mg-qty">Shares</label><input id="mg-qty" type="number" inputmode="numeric" min="1" step="1" value="'+esc(String(d.qty||''))+'" oninput="mergedInput(\'qty\',this.value)"></div>'+(d.kind==='Limit'?'<div class="mg-field"><label for="mg-limit">Limit price (HKD)</label><input id="mg-limit" type="number" min="0.001" inputmode="decimal" step="0.001" value="'+esc(String(d.limit||''))+'" oninput="mergedInput(\'limit\',this.value)"></div>':'<p class="mg-note">The final execution price can vary on a market order.</p>')+infoRow('Estimated value','<span id="mg-estimate">'+money(calcDraft(d).total)+'</span>')+'<div id="mg-error" class="mg-error" role="alert"></div>'+btn('Review order',action('review'),'mg-button mg-primary mg-wide')+'</section>'+panel('Market snapshot',infoRow('Best bid',moneyPrec(st.bid,d.t))+infoRow('Best ask',moneyPrec(st.ask,d.t))+infoRow('Available cash',S.stage==='funded'?masked(money(buyingPower())):'Account required')+infoRow('Shares available',S.stage==='funded'?masked(num(availableShares(d.t))):'—')+'<p class="mg-note">Sample prices. Estimates exclude fees.</p>')+'</div>';
  }
  function review() {
    const d=getDraft(), calc=calcDraft(d);
    return crumb('Edit ticket')+headline('Review your order')+panel(stocks[d.t].name,infoRow('Instruction',d.side+' '+num(d.qty)+' shares')+infoRow('Instrument',d.t+'.HK')+infoRow('Order type',d.kind)+(d.kind==='Limit'?infoRow('Limit price',moneyPrec(d.limit,d.t)):'')+infoRow('Estimated value',money(calc.total))+'<p class="mg-note">Confirm to simulate submitting this order. Cash and positions use demo prices.</p>'+btn('Confirm demo order',action('confirm'),'mg-button mg-primary mg-wide'));
  }
  function orders() {
    const os=orderBook();
    return crumb('Back')+headline('Order history')+panel('Orders',os.length?os.map(o=>'<button class="mg-order-row" onclick="'+nav('m-receipt',o.id)+'"><span><b>'+o.side+' '+stocks[o.t].name+'</b><small>'+num(o.qty)+' shares · '+o.kind+'</small></span><strong>'+o.status+'</strong></button>').join(''):'<p class="mg-empty">Your submitted demo orders will appear here.</p>'+btn('Browse stocks',nav('trade')));
  }
  function receipt(id) {
    const o=orderBook().find(o=>o.id===id)||orderBook()[0];
    if(!o) return orders();
    return '<div class="mg-narrow">'+crumb('Back')+'<div class="mg-receipt-mark">'+(o.status==='Filled'?'✓':'◷')+'</div>'+headline(o.status==='Filled'?'Demo order filled':o.status==='Open'?'Limit order submitted':'Order cancelled',o.status==='Open'?'Your limit order is open at the sample quote.':'Reference '+esc(o.id))+panel(stocks[o.t].name,infoRow('Status',o.status)+infoRow('Side',o.side)+infoRow('Shares',num(o.qty))+infoRow(o.status==='Filled'?'Fill price':'Limit price',moneyPrec(o.per,o.t))+infoRow('Value',money(o.total))+'<div class="mg-actionbar">'+btn('Trading account',nav('trade'),'mg-button mg-primary')+btn('Orders',nav('m-orders'))+(o.status==='Open'?btn('Cancel order',action('cancel',o.id),'mg-text'):'')+'</div>')+'</div>';
  }
  function apply() {
    if(['approved','funded'].includes(S.stage)) return deposit();
    const resume=S.stage==='started';
    return '<div class="mg-narrow">'+crumb('Back')+headline(resume?'Review your application':'Open a trading account',resume?'Check the sample application before submitting.':'Try the account-opening journey with a sample identity.')+panel(resume?'Application summary':'Identity verification',resume? infoRow('Applicant','Sample investor')+infoRow('Identity & address','Sample documents checked')+infoRow('Facial verification','Demo check complete')+pendingText()+btn('Submit sample application',action('approve'),'mg-button mg-primary mg-wide') : '<div class="mg-inset"><b>Sample document vault</b><p>Hong Kong ID and proof of address are provided for this demonstration.</p></div>'+infoRow('Verification','Simulated face match')+'<p class="mg-note">No upload or camera access is required.</p>'+pendingText()+btn('Use sample documents',action('apply'),'mg-button mg-primary mg-wide'))+'</div>';
  }
  function deposit() {
    if(!['approved','funded'].includes(S.stage)) return apply();
    return '<div class="mg-narrow">'+crumb('Back')+headline('Fund your account','Choose a simulated HKD deposit.')+panel('Deposit amount','<div class="mg-field"><label for="mg-amount">Amount in HKD</label><input id="mg-amount" min="1" max="10000000" inputmode="decimal" type="number" value="'+(S.mAmount||S.offerTier||10000)+'" oninput="mergedAmount(this.value)"></div><div class="mg-range">'+[10000,50000,100000].map(a=>btn('HK$'+num(a),action('amount',a),'mg-tab')).join('')+'</div>'+infoRow('Destination','DLS securities account')+infoRow('Funding source','Sample HKD bank account')+pendingText()+'<div id="mg-error" role="alert" class="mg-error"></div>'+btn('Review deposit',action('deposit-review'),'mg-button mg-primary mg-wide'))+'</div>';
  }
  function depositReview() {return '<div class="mg-narrow">'+crumb('Edit amount')+headline('Review deposit')+panel('Funding details',infoRow('Deposit',money(S.mAmount||10000))+infoRow('Account','DLS securities account')+'<p class="mg-note">This adds simulated cash to your demo account.</p>'+btn('Confirm demo deposit',action('deposit-confirm'),'mg-button mg-primary mg-wide'))+'</div>';}
  function depositSuccess() {const d=S.mIntent;return '<div class="mg-narrow"><div class="mg-receipt-mark">✓</div>'+headline('Deposit received',money(S.mLastDeposit)+' in demo cash is now available.')+panel('Your account',infoRow('Available cash',masked(money(buyingPower())))+'<div class="mg-actionbar">'+(d?btn('Return to '+stocks[ticker(d.t)].name+' ticket',action('resume'),'mg-button mg-primary'):btn('View welcome offer',nav('offer'),'mg-button mg-primary'))+btn('Trading account',nav('trade'))+'</div>')+'</div>'; }
  function products() {return headline('Trade')+productTabs('funds')+panel('Fund directory',funds.map((f,i)=>'<button class="mg-fund-row" onclick="'+nav('m-fund',i)+'"><span class="mg-f-class">'+f.type+'</span><strong>'+f.name+'</strong><small>'+f.currency+' · View share class</small></button>').join(''));}
  function fund(id) {const f=funds[Number(id)]||funds[0];return btn('‹ Back to funds',nav('m-products'),'mg-back')+headline(f.name,f.share)+panel('Share class',infoRow('Category',f.type)+infoRow('Currency',f.currency)+infoRow('ISIN',f.isin)+'<p class="mg-note">Sample directory entry. Subscription opens after product eligibility checks in the live service.</p>');}
  function ipo() { return headline('Trade')+productTabs('ipo')+panel('Upcoming IPOs','<p class="mg-empty">There are no open subscriptions in this demo.</p>'+btn('Browse stocks',nav('trade'))); }
  const serviceLinks = [
    ['m-data','chart','Market data','HK and US quote access'],
    ['m-fees','gift','Fees & coupons','Account charges and coupons'],
    ['m-security','lock','Security','Trade authorization and balance visibility'],
    ['m-help','guide','Support','Funding and order help']
  ];
  const serviceLink = ([r,ic,title,sub]) => '<button class="mg-service-row" onclick="'+nav(r)+'"><span class="mg-service-icon">'+ico(ic,20)+'</span><span><b>'+title+'</b><small>'+sub+'</small></span>'+ico('chevron',16)+'</button>';
  function services(route,param) {
    if(route==='m-services') return crumb('Back')+headline('Account services')+panel('Brokerage account',serviceLinks.map(serviceLink).join(''));
    const backLink=btn('‹ Account services',nav('m-services'),'mg-back');
    if(route==='m-data'){
      const us=param==='us';
      const tabs='<div class="mg-tabs">'+[['hk','Hong Kong'],['us','US']].map(([k,l])=>btn(l,nav('m-data',k),'mg-tab '+((us?k==='us':k==='hk')?'mg-selected':''))).join('')+'</div>';
      return backLink+headline('Market data')+panel('Quote access',tabs+infoRow('Market',us?'US equities':'Hong Kong equities')+infoRow('Sample entitlement','15-minute delayed quotes')+infoRow('Feed in this preview','Illustrative snapshot'));
    }
    if(route==='m-fees'){
      const coupons=param==='coupons';
      const tabs='<div class="mg-tabs">'+[['fees','Fees'],['coupons','Coupons']].map(([k,l])=>btn(l,nav('m-fees',k),'mg-tab '+((coupons?k==='coupons':k==='fees')?'mg-selected':''))).join('')+'</div>';
      return backLink+headline('Fees & coupons')+panel('Your account',tabs+(coupons?'<p class="mg-empty">There are no coupons in this demo account.</p>':'<p class="mg-note">Demo order estimates exclude charges. Your live account’s fee schedule lists commissions and other charges by market.</p>'));
    }
    if(route==='m-security'){
      return backLink+headline('Security')+panel('Trading access',infoRow('Order submission','Review and confirm')+infoRow('Balance visibility',S.mHidden?'Hidden':'Visible')+btn(S.mHidden?'Show balances':'Hide balances',action('privacy'),'mg-button mg-service-action'));
    }
    return backLink+headline('Support')+panel('Common questions','<details class="mg-help"><summary>How do I fund my account?</summary><p>Once your application is approved, open Trade and choose Deposit. You can practise a transfer with sample HKD funds.</p></details><details class="mg-help"><summary>Where is my order?</summary><p>Open Trade and select Order history. Open limit orders stay there until filled or cancelled.</p>'+btn('Open order history',nav('m-orders'),'mg-text')+'</details>');
  }
  function error(text) {const el=document.getElementById('mg-error');if(el)el.textContent=text;else showToast(text);}
  window.mergedAmount = v => {S.mAmount=Number(v);};
  window.mergedInput = (k,v) => { if(!['qty','limit'].includes(k))return;const d=getDraft();d[k]=Number(v);const el=document.getElementById('mg-estimate');if(el)el.textContent=money(calcDraft(d).total);error(''); };
  window.mergedAction = (act,arg) => {
    if(act==='privacy') {S.mHidden=!S.mHidden;persist();reRender();return;}
    if(act==='period') {S.mPeriod=arg;persist();reRender();return;}
    if(act==='watch') {S.watch||=[];const added=!S.watch.includes(arg);S.watch=added?[...S.watch,arg]:S.watch.filter(v=>v!==arg);persist();reRender();showToast(added?'Added to watchlist':'Removed from watchlist');return;}
    if(act==='buy'||act==='sell'){initDraft(ticker(arg),act==='buy'?'Buy':'Sell');delete S.mIntent;persist();go('m-ticket',ticker(arg));return;}
    const d=getDraft();
    if(act==='type'||act==='side'){if(act==='type')d.kind=arg;else {d.side=arg;d.limit=arg==='Buy'?stocks[d.t].ask:stocks[d.t].bid;}persist();reRender();return;}
    if(act==='review'){const problem=draftError(d);if(problem){error(problem);return;}persist();if(S.stage!=='funded'){S.mIntent={...d};persist();go(stageRoute());return;}go('m-review');return;}
    if(act==='confirm'){
      if(S.stage!=='funded'){S.mIntent={...d};persist();go(stageRoute());return;}
      if(document.querySelector('[data-mg-route]')?.dataset.mgRoute!=='m-review')return;
      const problem=draftError(d);if(problem){showToast(problem);go('m-ticket',d.t);return;}
      const c=calcDraft(d), id='DLS-'+Date.now().toString(36).toUpperCase();
      const o={...d,channel:'merged',id,per:c.per,total:c.total,status:c.executable?'Filled':'Open'};
      if(c.executable){S.cash=Math.round((cash()+(d.side==='Buy'?-c.total:c.total))*100)/100;S.mHoldings||={};S.mHoldings[d.t]=holdings(d.t)+(d.side==='Buy'?d.qty:-d.qty);}
      S.orders||=[];S.orders.unshift(o);delete S.mIntent;delete S.mDraft;persist();go('m-receipt',id);return;
    }
    if(act==='cancel'){const o=orderBook().find(x=>x.id===arg);if(o&&o.status==='Open'){o.status='Cancelled';persist();reRender();showToast('Demo order cancelled');}return;}
    if(act==='apply'){S.stage='started';persist();reRender();return;}
    if(act==='approve'){S.stage='approved';persist();go('m-deposit');showToast('Sample application approved');return;}
    if(act==='amount'){S.mAmount=Number(arg);persist();reRender();return;}
    if(act==='deposit-review'){const amount=Number(document.getElementById('mg-amount')?.value);if(!Number.isFinite(amount)||amount<=0||amount>10000000||Math.abs(amount*100-Math.round(amount*100))>0.00001){error('Enter an amount from HK$0.01 to HK$10,000,000.00 with up to two decimal places.');return;}S.mAmount=amount;S.mDepositPending=true;persist();go('m-deposit-review');return;}
    if(act==='deposit-confirm'){
      if(!S.mDepositPending||!['approved','funded'].includes(S.stage)){go('m-deposit');return;}
      const amount=S.mAmount;S.mDepositPending=false;S.stage='funded';S.cash=Math.round((cash()+amount)*100)/100;S.deposit=Math.round(((Number(S.deposit)||0)+amount)*100)/100;S.mLastDeposit=amount;if(!S.offerStart&&S.deposit>=10000)S.offerStart='2027-01-06';persist();go('m-deposit-done');return;
    }
    if(act==='resume'){if(S.mIntent){S.mDraft={...S.mIntent};delete S.mIntent;persist();go('m-ticket',S.mDraft.t);}else go('trade');}
  };
  window.mergedQuoteInfo = t => stocks[ticker(t)];
  window.mergedView = (route,param='') => {
    let body;
    switch(route) {
      case 'trade':body=overview();break;
      case 'm-services':case 'm-data':case 'm-fees':case 'm-security':case 'm-help':body=services(route,param);break;
      case 'quote':body=quote(ticker(param));break;
      case 'm-ticket':body=orderTicket(ticker(param));break;
      case 'm-review':body=S.mDraft?review():overview();break;
      case 'm-receipt':body=receipt(String(param));break;
      case 'm-orders':body=orders();break;
      case 'm-apply':body=apply();break;
      case 'm-deposit':body=deposit();break;
      case 'm-deposit-review':body=S.mDepositPending?depositReview():deposit();break;
      case 'm-deposit-done':body=depositSuccess();break;
      case 'm-products':body=products();break;
      case 'm-fund':body=fund(param);break;
      case 'm-ipo':body=ipo();break;
      default:body=overview();
    }
    return '<div class="mg" data-mg-route="'+esc(route)+'">'+body+'</div>';
  };
})();
