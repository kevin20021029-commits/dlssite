(() => {
  'use strict';
  const orderTypes = ['Limit', 'Market', 'VWAP'];
  const sides = ['Buy', 'Sell'];
  const initialDraft = {symbol:'01709', side:'Buy', type:'Limit', qty:'1000', price:'0.66', window:'30'};
  const render = () => Sean.render();
  const esc = value => Sean.esc(String(value ?? ''));
  const canTrade = () => Boolean(Sean.state.profile && Sean.state.kyc?.status === 'approved');
  function state() {
    const s = Sean.state.trade || (Sean.state.trade = {});
    s.draft ||= {...initialDraft};
    s.orders ||= [];
    s.enquiries ||= [];
    s.product ||= 'Stocks';
    return s;
  }
  function id() {
    return window.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + Math.random().toString(36).slice(2,9);
  }
  const num = x => Number(String(x).replaceAll(',', '').trim());
  const currency = sym => marketIsUS(sym) ? 'US$' : 'HK$';
  const price = (sym,n) => currency(sym) + Number(n).toLocaleString('en-HK',{minimumFractionDigits:2,maximumFractionDigits:3});
  const qty = value => num(value).toLocaleString('en-HK');
  const ticker = sym => marketCode(sym);
  const button = (label,action,key='',css='') => '<button type="button" class="'+css+'" data-act="trade-'+action+'" data-id="'+esc(key)+'">'+label+'</button>';
  const row = (a,b) => '<div class="st-row"><span>'+a+'</span><strong>'+b+'</strong></div>';
  const blank = () => { delete state().review; delete state().receipt; delete state().error; };
  const persist = () => { Sean.save(); render(); };
  function validate(d) {
    if(!Object.hasOwn(STOCKS,d?.symbol)||!sides.includes(d.side)||!orderTypes.includes(d.type)) return 'Choose a stock, side and order type.';
    if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(String(d.qty))||!Number.isSafeInteger(num(d.qty))||num(d.qty)<1||num(d.qty)>100000000) return 'Enter a whole number of shares between 1 and 100,000,000.';
    if(d.type==='Limit'&&(!/^\d+(?:\.\d{1,3})?$/.test(String(d.price))||!(num(d.price)>0)||num(d.price)>1e7)) return 'Enter a positive limit price with up to three decimal places.';
    if(d.type==='VWAP'&&!['15','30','60'].includes(String(d.window))) return 'Choose a VWAP execution window.';
    return '';
  }
  function reviewIntent(intent) {
    if (Sean.auth('trade',intent)) resume(intent);
  }
  function prepareOrder() {
    const s=state(), error=validate(s.draft);
    if(error){s.error=error;persist();return;}
    blank();
    const d=s.draft;
    const terms=d.type==='Limit'?' at '+price(d.symbol,num(d.price)):d.type==='VWAP'?' via '+d.window+'-minute VWAP':' at market';
    const intent={module:'trade',kind:'order',tab:'trade',id:id(),draft:{...d},label:'Review '+d.side.toLowerCase()+' order for '+qty(d.qty)+' shares of '+STOCKS[d.symbol].name+terms};
    Sean.save();
    reviewIntent(intent);
  }
  function resume(intent) {
    if(!intent || intent.module!=='trade' || !canTrade()) return false;
    const s=state();
    if([...s.orders,...s.enquiries].some(x=>x.id===intent.id)) return false;
    if(intent.kind==='order'&&!validate(intent.draft)) {
      s.product='Stocks'; s.draft={...intent.draft};
    } else if(intent.kind==='enquiry' && (intent.product==='FCNs'||(intent.product==='Funds' && fundProduct(intent.fund)))) {
      s.product=intent.product; s.fund=intent.fund;
    } else return false;
    s.review={...intent}; delete s.receipt; delete s.error; s.picker=false;
    Sean.save(); Sean.go('trade'); render();
    return true;
  }
  function confirm() {
    const s=state(), r=s.review;
    if(!r||!canTrade()) return;
    const list=r.kind==='order'?s.orders:s.enquiries;
    if(list.some(x=>x.id===r.id))return;
    const record={...r,when:new Date().toISOString()};
    list.unshift(record); s.receipt=record; delete s.review; persist();
  }
  function stockMatch(value) {
    const q=String(value||'').trim().toLowerCase();
    return Object.keys(STOCKS).filter(sym=>!q||[sym,ticker(sym),STOCKS[sym].name].some(x=>x.toLowerCase().includes(q)));
  }
  function choices(query='') {
    const matches=stockMatch(query);
    return matches.length?matches.map(sym=>button('<span><b>'+esc(STOCKS[sym].name)+'</b><small>'+ticker(sym)+'</small></span><strong>'+price(sym,STOCKS[sym].price)+'</strong>','pick',sym,'st-choice')).join(''):'<p class="st-hint">No matching stocks in this demo.</p>';
  }
  function validSymbol(raw) {
    const code=String(raw || '').trim().replace(/\.HK$/i,'').toUpperCase();
    return Object.keys(STOCKS).find(s=>s===code || (/^\d+$/.test(s)&&/^\d+$/.test(code)&&Number(s)===Number(code)));
  }
  function setSymbol(raw) {
    const sym=validSymbol(raw); if(!sym) return false;
    const s=state(); s.product='Stocks'; blank(); s.picker=false; s.query='';
    s.draft.symbol=sym; s.draft.price=String(STOCKS[sym][s.draft.side==='Sell'?'bid':'ask']);s.note='';Sean.save();Sean.go('trade');render();return true;
  }
  function stockTicket() {
    const s=state(), d=s.draft, sym=d.symbol, stock=STOCKS[sym], book=marketQuoteBook(sym);
    const picker=s.picker?'<div class="st-picker"><label for="st-find">Find a stock</label><input id="st-find" data-trade-field="search" placeholder="Company or ticker" autocomplete="off" value="'+esc(s.query||'')+'"><div id="st-results">'+choices(s.query)+'</div></div>':'';
    return '<form class="st-ticket" data-form="trade-review" novalidate><div class="st-instrument">'+
      button('<strong>'+esc(stock.name)+'</strong><span>'+ticker(sym)+'</span>','picker','','st-stock')+
      '<button class="st-book" type="button" data-act="trade-spread" aria-label="View bid, ask and spread"><span>Bid <b>'+marketFmt(book.bid)+'</b></span><span>Ask <b>'+marketFmt(book.ask)+'</b></span></button></div>'+picker+
      '<div class="st-sides" role="group" aria-label="Order side">'+sides.map(x=>'<button type="button" data-act="trade-side" data-id="'+x+'" aria-pressed="'+(d.side===x)+'">'+x+'</button>').join('')+'</div>'+
      '<label class="st-entry"><span>Order type</span><select name="orderType" data-trade-field="type">'+orderTypes.map(t=>'<option'+(t===d.type?' selected':'')+'>'+t+'</option>').join('')+'</select></label>'+
      '<label class="st-entry"><span>Shares</span><input data-trade-field="qty" name="shares" inputmode="numeric" maxlength="12" autocomplete="off" value="'+esc(d.qty)+'" placeholder="Quantity"></label>'+
      (d.type==='Limit'?'<label class="st-entry"><span>Limit price</span><span class="st-price">'+currency(sym)+'<input data-trade-field="price" name="price" inputmode="decimal" maxlength="14" autocomplete="off" value="'+esc(d.price)+'" placeholder="0.00"></span></label>':'')+
      (d.type==='Market'?'<div class="st-row"><span>Pricing</span><strong>At market</strong></div>':'')+
      (d.type==='VWAP'?'<label class="st-entry"><span>Execution window</span><select data-trade-field="window" name="window">'+['15','30','60'].map(m=>'<option value="'+m+'"'+(String(d.window)===m?' selected':'')+'>'+m+' minutes</option>').join('')+'</select></label>':'')+
      (s.error?'<p class="st-error" role="alert">'+esc(s.error)+'</p>':'')+
      '<button class="st-primary" type="submit">Review order</button></form>'+
      (s.orders.length?'<section class="st-list"><h3>Demo orders</h3>'+s.orders.slice(0,5).map((r,i)=>button('<span><b>'+r.draft.side+' '+qty(r.draft.qty)+' '+esc(STOCKS[r.draft.symbol].name)+'</b><small>'+r.draft.type+' · Simulated submission</small></span>','history',String(i),'st-choice')).join('')+'</section>':'');
  }
  function stockSummary(d) {
    const sym=d.symbol;
    return row('Security',esc(STOCKS[sym].name)+' · '+ticker(sym))+row('Side / type',d.side+' / '+d.type)+row('Shares',qty(d.qty))+
      (d.type==='Limit'?row('Limit price',price(sym,num(d.price)))+row('Value at limit',price(sym,num(d.qty)*num(d.price))):d.type==='VWAP'?row('Execution window',String(d.window)+' minutes')+row('Price','Volume-weighted target'):row('Price','At market'));
  }
  const noteQuestion = 'Fixed coupon note term sheet';
  function requestProduct(product,fund,amount,topic) {
    if(product==='Funds' && !fundProduct(fund))return;
    const intent={module:'trade',tab:'trade',kind:'enquiry',product,fund:fund||'',amount:amount||'',topic,id:id(),label:product==='Funds'?'Review fund enquiry':'Review FCN enquiry'};
    reviewIntent(intent);
  }
  function enquirySummary(r) {
    const f=r.product==='Funds'?fundProduct(r.fund):null;
    return row('Product',f?esc(f.name):'Fixed coupon note')+(f?row('Share class',esc(f.share)):'')+
      (r.amount?row('Proposed amount',esc(f?.currency||'HKD')+' '+num(r.amount).toLocaleString('en-HK')):'')+row('Request',esc(r.topic));
  }
  function confirmation(r,submitted=false) {
    const stock=r.kind==='order';
    return '<div class="st-review"><p class="st-kicker">'+(submitted?'Recorded in this demo':'Ready for your review')+'</p><h2>'+
      (submitted?(stock?'Demo order submitted':'Demo enquiry saved'):(stock?'Review your order':'Review your enquiry'))+'</h2>'+
      (stock?stockSummary(r.draft):enquirySummary(r))+
      '<p class="st-hint">'+(stock?(submitted?'Your simulated submission is in demo orders.':'Check the ticket before confirming this simulated order.'):(submitted?'Your enquiry has been saved on this device.':'The demo records your enquiry locally.'))+'</p>'+
      (submitted?button('Done','edit','','st-primary'):button(stock?'Confirm demo order':'Confirm demo enquiry','confirm',r.id,'st-primary')+button(stock?'Edit ticket':'Back to product','edit','','st-secondary'))+'</div>';
  }
  function funds() {
    const s=state(),f=fundProduct(s.fund);
    if(!f) return '<section class="st-list"><h2 class="st-head">Fund access</h2>'+fundShelf.map(x=>button('<span class="st-fund-row"><small>'+esc(x.asset)+' · '+x.currency+'</small><b>'+esc(x.name)+'</b><small>'+esc(x.share)+'</small></span>','fund',x.id,'st-choice')).join('')+'</section>';
    return '<section class="st-product">'+button('All funds','funds-back','','st-secondary')+'<p class="st-kicker">'+esc(f.asset)+'</p><h2>'+esc(f.name)+'</h2><p>'+esc(f.share)+' · '+f.currency+'</p>'+row('ISIN',esc(f.isin))+
      '<p>'+esc(f.strategy)+'</p><details><summary>Risk and dealing terms</summary><p>'+esc(f.risks)+'</p><p>'+esc(f.terms)+'</p></details>'+
      '<form data-form="trade-fund-enquiry"><label>Indicative amount ('+f.currency+')<input name="amount" data-trade-field="amount" inputmode="decimal" placeholder="Optional" maxlength="16" value="'+esc(s.amount||'')+'"></label>'+
      '<button type="submit" class="st-primary">Review subscription enquiry</button></form></section>';
  }
  function fcns() {
    const s=state(), ex=fcnExamples[s.scenario]||fcnExamples.cash;
    const value=s.scenario==='shares'?fcnTerms.principal/fcnTerms.strike*ex.prices.at(-1):fcnTerms.principal;
    return '<section class="st-product"><p class="st-kicker">Illustrative term sheet</p><h2>Equity-linked fixed coupon note</h2><p>Stock A · Three-month HKD example</p>'+
      row('Principal','HK$9,000')+row('Coupon','HK$45 monthly while outstanding')+row('Early call','HK$105 at month 1 or 2')+row('Final strike','HK$90 at month 3')+
      '<details><summary>Explore possible outcomes</summary><label class="st-entry"><span>Scenario</span><select data-trade-field="scenario">'+Object.entries(fcnExamples).map(([k,x])=>'<option value="'+k+'"'+((s.scenario||'cash')===k?' selected':'')+'>'+x.button+'</option>').join('')+'</select></label><p>'+esc(ex.text)+'</p>'+row('Settlement + coupons','HK$'+(value+ex.prices.length*fcnTerms.coupon).toLocaleString('en-HK'))+'</details>'+
      '<p class="st-hint">Shares received at maturity can be worth less than the principal. Repayment depends on the issuer.</p>'+button('Review term-sheet enquiry','fcn-enquiry','','st-primary')+'</section>';
  }
  function renderTrade() {
    const s=state();
    return '<div class="sean-trade"><nav class="st-products" aria-label="Trade products">'+['Stocks','Funds','FCNs'].map(p=>'<button type="button" data-act="trade-product" data-id="'+p+'" aria-pressed="'+(p===s.product)+'">'+p+'</button>').join('')+'</nav>'+
      (s.receipt&&canTrade()?confirmation(s.receipt,true):s.review&&canTrade()?confirmation(s.review):s.product==='Stocks'?stockTicket():s.product==='Funds'?funds():fcns())+'</div>';
  }
  function spread(sym) {
    const b=marketQuoteBook(sym);
    return STOCKS[sym].name+' · bid '+price(sym,b.bid)+', ask '+price(sym,b.ask)+'. The spread is '+price(sym,b.spread)+' per share in this sample quote.';
  }
  function act(action,el) {
    if(!action.startsWith('trade-'))return false;
    const s=state(), v=el.dataset.id;
    switch(action) {
      case 'trade-product': if(!['Stocks','Funds','FCNs'].includes(v))break; blank();s.product=v;s.picker=false;persist();break;
      case 'trade-side': if(!sides.includes(v))break;s.draft.side=v;s.error='';persist();break;
      case 'trade-picker': s.picker=!s.picker; s.query='';persist();if(s.picker)document.getElementById('st-find')?.focus();break;
      case 'trade-pick': setSymbol(v);break;
      case 'trade-spread': Sean.say(spread(s.draft.symbol));break;
      case 'trade-edit': blank();persist();break;
      case 'trade-confirm': if(v===s.review?.id)confirm();break;
      case 'trade-history': if(canTrade()&&s.orders[v]){s.receipt=s.orders[v];persist();}break;
      case 'trade-fund': if(fundProduct(v)){s.fund=v;s.amount='';persist();}break;
      case 'trade-funds-back': s.fund='';s.amount='';persist();break;
      case 'trade-fcn-enquiry': requestProduct('FCNs','','',noteQuestion);break;
      default:return false;
    }
    return true;
  }
  function submit(action,form) {
    const s=state();
    if(action==='trade-review') {
      for(const el of form.querySelectorAll('[data-trade-field]')) if(['price','qty','type','window'].includes(el.dataset.tradeField)) s.draft[el.dataset.tradeField]=el.value.trim();
      prepareOrder();return true;
    }
    if(action==='trade-fund-enquiry'){
      const el=form.elements.amount;const raw=el.value.trim();
      if(raw&&fundReadAmount(raw)===null){el.setCustomValidity('Enter a positive amount with up to two decimal places.');el.reportValidity();return true;}
      s.amount=raw;Sean.save();requestProduct('Funds',s.fund,raw,'Subscription enquiry');return true;
    }
    return false;
  }
  function input(el) {
    const field=el.dataset?.tradeField;if(!field)return false;
    const s=state();
    if(field==='search'){s.query=el.value;const list=document.getElementById('st-results');if(list)list.innerHTML=choices(el.value);return true;}
    if(field==='amount'){s.amount=el.value;el.setCustomValidity('');Sean.save();return true;}
    if(field==='price'||field==='qty'){s.draft[field]=el.value;s.error='';Sean.save();return true;}
    return false;
  }
  function change(el) {
    const s=state(), v=el.value;
    switch(el.dataset?.tradeField){
      case 'type': if(!orderTypes.includes(v))return false;s.draft.type=v;s.error='';persist();return true;
      case 'window': if(!['15','30','60'].includes(v))return false;s.draft.window=v;persist();return true;
      case 'scenario':
        if(!Object.hasOwn(fcnExamples,v))return false;
        s.scenario=v;persist();const details=document.querySelector('.sean-trade .st-product details');if(details)details.open=true;return true;
      default:return input(el);
    }
  }
  function namesIn(text) {
    const clean = text.toLowerCase().replace(/[^a-z0-9.]+/g,' ').trim();
    return Object.keys(STOCKS).filter(sym=>{
      const aliases=[sym.toLowerCase(),ticker(sym).toLowerCase(),STOCKS[sym].name.toLowerCase()];
      if(!marketIsUS(sym))aliases.push(String(Number(sym)),String(Number(sym)).padStart(5,'0'));
      if(sym==='GOOGL')aliases.push('google');
      return aliases.some(a=>(' '+clean+' ').includes(' '+a+' '));
    });
  }
  function typeOf(text) {
    if(/\bvwap\b/i.test(text))return 'VWAP';
    if(/\bmarket(?: order| price)?\b/i.test(text))return 'Market';
    return 'Limit';
  }
  function ask(raw,context) {
    const text=String(raw||'').trim(),s=state();
    const isTrade=Sean.state.tab==='trade' || context?.type==='trade';
    const contextualStock=context?.kind==='market-quote'?validSymbol(context.id):(isTrade?s.draft.symbol:'');
    const namedFund=fundShelf.find(f=>f.match.test(text));
    if(namedFund||/^(?:(?:show|browse|open)(?: me)? )?(?:(?:the|available) )?funds[?!.]?$/i.test(text)){
      blank();s.product='Funds';s.fund=namedFund?.id||'';Sean.save();Sean.go('trade');render();
      Sean.feedback(namedFund?'I’ve opened that share class below.':'The three fund share classes are below.');return true;
    }
    if(/\bfcn(?:s)?\b|\bfixed coupon notes?\b/i.test(text)){
      blank();s.product='FCNs';Sean.save();Sean.go('trade');render();Sean.feedback('The illustrative term sheet and settlement scenarios are below.');return true;
    }
    if(/\b(spread|bid|ask price|best ask|offer price)\b/i.test(text) && !/\b(buy|sell)\b/i.test(text)){
      const symbols=namesIn(text);
      if(symbols.length>1){Sean.say('Which stock’s quote would you like to check?');return true;}
      if(!symbols.length&&/\b(?:for|of|on)\s+\w+/i.test(text)&&!/\b(?:this|that|selected)\s+(?:stock|share|ticket)\b/i.test(text)){Sean.say('Which stock? You can try DL Holdings (1709), Tencent (700), or Apple (AAPL).');return true;}
      if(!symbols.length&&!contextualStock){Sean.say('Which stock’s bid and ask would you like? Try “Check the spread on 1709”.');return true;}
      const sym=symbols[0]||contextualStock;Sean.say(spread(sym));return true;
    }
    if(!/\b(buy|sell)\b/i.test(text)){
      if(isTrade&&/\b(vwap|limit order|market order)\b/i.test(text)){
        const kind=typeOf(text);
        Sean.say(kind==='VWAP'?'VWAP aims to trade with market volume over a chosen window. Set the shares and execution window in the ticket.':kind==='Market'?'A market order prioritizes execution. Its final price can differ from the quote.':'A limit order sets the highest price you will pay or the lowest price you will accept. Execution depends on available prices.');
        return true;
      }
      return false;
    }
    if(/\b(?:should|recommend|best time|why|not|don.t|cancel|stop|instead|unless|only if|if|when|tomorrow|after|before|short|margin|leverage|and|or)\b/i.test(text)||(/\bbuy\b/i.test(text)&&/\bsell\b/i.test(text))){
      Sean.say('I can prepare one demo buy or sell ticket at a time. Specify a stock, shares and order type, then review the terms.');return true;
    }
    const qmatch=text.match(/(-?\d[\d,.]*)\s+shares?\b/i)||text.match(/\b(?:buy|sell)(?: me)?\s+(-?\d[\d,.]*)\s+(?=[a-z])/i);
    const pmatch=text.match(/(?:\bat\s+(?:a\s+)?(?:limit(?:\s+price)?(?:\s+of)?\s+)?|\blimit(?:\s+price)?(?:\s+of)?\s+)(?:(HK\$|US\$|HKD|USD|\$)\s*)?(-?\d[\d,]*(?:\.\d+)?)/i);
    let symbolText=text;
    if(qmatch)symbolText=symbolText.replace(qmatch[0],qmatch[0].replace(qmatch[1],' '));
    if(pmatch)symbolText=symbolText.replace(pmatch[0],' ');
    const symbols=namesIn(symbolText);
    let sym=symbols.length===1?symbols[0]:'';
    if(!sym&&symbols.length===0&&contextualStock&&/\b(?:this|that|selected)\s+(?:stock|share|ticket)\b/i.test(text))sym=contextualStock;
    if(!sym){
      Sean.say('Which stock should I use? Enter one ticker or company, for example “Buy 1,000 shares of 1709 at HK$0.66”.');return true;
    }
    const type=typeOf(text), side=/\bsell\b/i.test(text)?'Sell':'Buy';
    if(pmatch && type!=='Limit'){
      Sean.say('A specific limit price and this order type describe different terms. Choose Limit, Market or VWAP for this ticket.');return true;
    }
    const unit=pmatch?.[1]?.toUpperCase();
    if(unit&&unit!=='$'&&unit.startsWith(marketIsUS(sym)?'HK':'US')){
      Sean.say('The ticket for '+STOCKS[sym].name+' is priced in '+(marketIsUS(sym)?'USD':'HKD')+'. What limit price should I use in that currency?');return true;
    }
    const minutes=text.match(/\b(\d+)\s*(?:m|min|minute)s?\b/i)?.[1];
    if(type==='VWAP'&&minutes&&!['15','30','60'].includes(minutes)){Sean.say('Choose a 15, 30 or 60 minute window for this sample VWAP ticket.');return true;}
    const d={symbol:sym,side,type,qty:qmatch?.[1]||'',price:pmatch?.[2]||'',window:minutes||'30'};
    blank();s.product='Stocks';s.picker=false;s.draft=d;Sean.save();Sean.go('trade');render();
    if(validate(d)){
      const missing=!d.qty?'Add the number of shares below.':d.type==='Limit'&&!d.price?'Choose an order type or enter a limit price below.':validate(d);
      Sean.feedback('I’ve started the '+STOCKS[sym].name+' ticket. '+missing);return true;
    }
    Sean.feedback('I’ve filled in the ticket below.');
    if(!canTrade())prepareOrder();
    return true;
  }
  function accountSummary() {
    const s=state();
    if(!canTrade())return {orders:[],enquiries:[]};
    return {orders:s.orders.map(r=>({id:r.id,symbol:r.draft.symbol,security:STOCKS[r.draft.symbol].name,side:r.draft.side,quantity:num(r.draft.qty),type:r.draft.type,limitPrice:r.draft.type==='Limit'?num(r.draft.price):null,status:'Submitted',when:r.when})),
      enquiries:s.enquiries.map(r=>({id:r.id,product:r.product,topic:r.topic,when:r.when}))};
  }
  window.SeanTrade={render:renderTrade,act,submit,input,change,resume,ask,setSymbol,accountSummary};
})();
