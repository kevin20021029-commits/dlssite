// Trade is account-scoped. Searching for a stock only changes this screen's selection.
let tradeWorkspaceSelection={account:'',symbol:'',query:''};
function tradeWorkspaceSelectionForAccount(){
  const account=currentSecuritiesAccount().id;
  if(tradeWorkspaceSelection.account!==account){
    tradeWorkspaceSelection={account,symbol:Object.hasOwn(STOCKS,S.symbol)?S.symbol:'01709',query:''};
  }
  return tradeWorkspaceSelection;
}
function tradeWorkspaceMatches(text){
  const query=text.trim().toLowerCase();
  if(!query)return [];
  return Object.keys(STOCKS).filter(id=>
    (marketCode(id)+' '+STOCKS[id].name+' '+id).toLowerCase().includes(query));
}
function tradeWorkspaceMatchesHtml(query){
  const matches=tradeWorkspaceMatches(query);
  if(!query.trim())return '';
  if(!matches.length)return '<p class="tw-empty" role="status">No matching stock. Try a ticker or company name.</p>';
  return '<div class="tw-matches" aria-label="Matching stocks">'+matches.map(symbol=>{
    const stock=STOCKS[symbol];
    return `<button type="button" onclick="tradeWorkspaceSelect(this.dataset.symbol)" data-symbol="${esc(symbol)}"><strong>${esc(stock.name)}</strong><small>${esc(marketCode(symbol))} · ${esc(stock.exchange)}</small></button>`;
  }).join('')+'</div>';
}
function tradeWorkspaceSearch(value){
  const state=tradeWorkspaceSelectionForAccount();
  state.query=value;
  document.getElementById('tw-results').innerHTML=tradeWorkspaceMatchesHtml(value);
}
function tradeWorkspaceSearchKey(event){
  const input=event.currentTarget;
  if(event.key==='Escape'){event.preventDefault();input.value='';tradeWorkspaceSearch('');return;}
  if(event.key!=='Enter')return;
  event.preventDefault();
  const matches=tradeWorkspaceMatches(input.value);
  if(matches.length===1)tradeWorkspaceSelect(matches[0]);
  else document.querySelector('#tw-results button')?.focus();
}
function tradeWorkspaceSelect(symbol){
  if(!Object.hasOwn(STOCKS,symbol))return;
  const state=tradeWorkspaceSelectionForAccount();
  state.symbol=symbol;state.query='';
  document.getElementById('tw-picked').innerHTML=tradeWorkspaceStock(symbol);
  document.getElementById('tw-results').innerHTML='';
  document.getElementById('tw-search').value='';
  document.getElementById('tw-stock-link')?.focus({preventScroll:true});
}
function tradeWorkspaceStock(symbol){
  const stock=STOCKS[symbol], quote=marketAmount(symbol,stock.price);
  const open=`<button id="tw-stock-link" type="button" class="tw-security" aria-label="Open ${esc(stock.name)} quote" onclick="openQuote('${symbol}')"><strong>${esc(stock.name)}</strong><small>${esc(marketCode(symbol))} · ${stock.exchange} ↗</small></button>`;
  const actions=marketIsUS(symbol)?'<small class="tw-muted">US stock · quote only in this demo</small>':
    ['Buy','Sell'].map(side=>{
      const disabled=side==='Sell'&&limitAvailableShares(symbol)<=0;
      return `<button type="button" id="tw-order-${side}" class="tw-button ${side==='Buy'?'tw-primary':''}" ${disabled?'disabled title="No available shares to sell"':''} onclick="tradeSheetOpen('${side}',{symbol:'${symbol}',opener:this})">${side}</button>`;
    }).join('');
  return `<div class="tw-stock-main">${open}<div class="tw-quote"><strong>${esc(quote)}</strong><small>Demo price</small></div></div><div class="tw-order-actions">${actions}</div>${marketBookMarkup(symbol)}`;
}
function tradeWorkspaceTime(value){
  const date=new Date(value);
  if(!value||!Number.isFinite(date.getTime()))return '—';
  return date.toLocaleString('en-HK',{timeZone:'Asia/Hong_Kong',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hour12:false})+' HKT';
}
function tradeWorkspaceButton(label,action,key,primary=false,version=0){
  return `<button type="button" class="tw-button${primary?' tw-primary':''}" id="tw-${action}-${esc(key)}" data-key="${esc(key)}" data-action="${action}" data-account="${esc(currentSecuritiesAccount().id)}" data-version="${Number(version)||0}" onclick="tradeWorkspaceAction(this)">${label}</button>`;
}
function tradeWorkspaceAction(button){
  const {account,action,key,version}=button.dataset;
  if(account!==currentSecuritiesAccount().id)return;
  if(action==='order')return limitView(key);
  if(action==='amend')return limitAmend(key,Number(version));
  if(action==='cancel')return limitView(key,true);
  if(action==='vwap-view')return vwapView(key);
  if(action==='vwap-cancel')return vwapView(key,true);
  if(action==='vwap-replay'){
    const order=vwapReplay(key,Number(version));
    tradeWorkspaceRefreshPlans();
    if(order)toast(`Demo slice ${order.step} · ${order.filled.toLocaleString('en-HK')} of ${order.qty.toLocaleString('en-HK')} shares filled${order.status==='Working'?'':' · '+order.status}`);
    return;
  }
  if(action==='immediate')return nfAgentReview(key);
  const plan=tradePlanById(key);
  if(!plan){tradeWorkspaceRefreshPlans();return;}
  if(action==='receipt'&&plan.orderRef)return limitView(plan.orderRef);
  if(action==='review'&&plan.status==='ready')return tradeReviewPlan(key,button);
  if(action==='activate'&&plan.status==='draft')tradePlanActivate(key);
  if(action==='replay'&&plan.status==='watching'&&!plan.replayed)tradePlanReplay(key);
  if(action==='stop'&&['draft','watching','ready'].includes(plan.status))tradePlanStop(key);
  tradeWorkspaceRefreshPlans();
}
function tradeWorkspacePlanCard(plan){
  const {symbol,side,status}=plan,stock=STOCKS[symbol],sideWord=side==='Sell'?'at or above':'at or below';
  const title=`${side} ${Number(plan.qty).toLocaleString('en-HK')} ${esc(stock.name)} ${Number(plan.qty)===1?'share':'shares'}`;
  const evidence=plan.matched||plan.evidence;
  const rule=`${esc(marketCode(symbol))} · ${sideWord} ${limitPrice(plan.trigger)}`;
  const controls=[];
  if(status==='ready')controls.push(tradeWorkspaceButton('Review limit order','review',plan.id,true));
  if(status==='draft')controls.push(tradeWorkspaceButton('Activate watch','activate',plan.id,true));
  if(status==='watching'&&!plan.replayed)controls.push(tradeWorkspaceButton('Replay demo quote','replay',plan.id));
  if(status==='submitted'&&plan.orderRef)controls.push(tradeWorkspaceButton('View order','receipt',plan.id));
  const description=status==='ready'&&evidence?`<p class="tw-match">Matched at ${limitPrice(evidence.price)} · ${esc(tradeWorkspaceTime(evidence.at))}</p>`:'';
  const expiry=plan.expires?'Until '+tradeWorkspaceTime(plan.expires):'Until midnight HKT on activation';
  const signal=evidence?`<div><dt>${plan.matched?'Matched quote':'Latest quote'}</dt><dd>${limitPrice(evidence.price)} · ${esc(tradeWorkspaceTime(evidence.at))}<small>${esc(evidence.source)}</small></dd></div>`:'';
  const stop=['ready','draft','watching'].includes(status)?tradeWorkspaceButton(status==='draft'?'Discard draft':'Stop instruction','stop',plan.id):'';
  return `<article class="tw-plan tw-plan-${esc(status)}"><strong>${title}</strong><p class="tw-line">${rule}</p>${description}
    <div class="tw-actions">${controls.join('')}</div>
    <details data-tw-fold="plan-${esc(plan.id)}" class="tw-rule"><summary>Instruction details</summary><dl><div><dt>Limit price</dt><dd>${limitPrice(plan.limit)}</dd></div><div><dt>Watch period</dt><dd>${esc(expiry)}</dd></div>${signal}</dl>${stop}</details></article>`;
}
function tradeWorkspaceImmediate(item){
  const qty=Number(item.qty),stock=STOCKS[item.id];
  const label=`${item.side} ${qty.toLocaleString('en-HK')} ${qty===1?'share':'shares'} of ${stock.name}`;
  let terms='Market order draft',action='Review market order';
  if(item.orderType==='limit'){
    terms='DAY limit order draft · '+limitPrice(item.limitPrice);
    action='Review limit order';
  }else if(item.orderType==='vwap'){
    const cap=item.limitPrice==null?'Choose a cap in the ticket':'Cap '+limitPrice(item.limitPrice);
    terms=`VWAP order draft · ${item.window||30} min · ${cap}`;
    action='Review VWAP order';
  }
  return `<article class="tw-plan"><strong>${esc(label)}</strong><p class="tw-line">${esc(marketCode(item.id))} · ${esc(terms)}</p><div class="tw-actions">${tradeWorkspaceButton(action,'immediate',item.key)}</div></article>`;
}
function tradeWorkspaceInstructionGroups(){
  const plans=tradePlans().filter(p=>Object.hasOwn(STOCKS,p.symbol));
  const immediate=nfAgentBook().filter(d=>d.account===currentSecuritiesAccount().id&&d.status==='Draft'&&Object.hasOwn(STOCKS,d.id));
  const group=(label,content,count)=>count?`<div class="tw-group"><h3>${label} <span>${count}</span></h3>${content}</div>`:'';
  const active=['ready','watching','draft'].map(status=>{
    const items=plans.filter(p=>p.status===status);
    let body=items.map(tradeWorkspacePlanCard).join(''),count=items.length;
    if(status==='ready'){body+=immediate.map(tradeWorkspaceImmediate).join('');count+=immediate.length;}
    return group({ready:'Ready to review',watching:'Watching',draft:'Awaiting activation'}[status],body,count);
  }).join('');
  const past=plans.filter(p=>['expired','stopped','submitted'].includes(p.status));
  const history=past.length?`<details data-tw-fold="history" class="tw-history"><summary>Past instructions <span>${past.length}</span></summary>${past.map(p=>'<p class="tw-past-status">'+esc(p.status)+'</p>'+tradeWorkspacePlanCard(p)).join('')}</details>`:'';
  return `<section class="tw-zone" aria-labelledby="tw-instructions"><div class="tw-section-head"><h2 id="tw-instructions" tabindex="-1">Instructions</h2><button type="button" class="tw-button tw-accent" onclick="agentNewTradeInstruction(this)">New instruction</button></div>
    ${active||'<p class="tw-empty">'+agentAskText()+' to watch a price and prepare a limit order for your review.</p>'}${history}</section>`;
}
function tradeWorkspaceWorkingOrders(){
  const limits=limitRecords().filter(o=>limitStatus(o)==='Working').map(order=>({order,type:'limit'}));
  const vwaps=vwapOrders().filter(o=>o.status==='Working').map(order=>({order,type:'vwap'}));
  const orders=[...limits,...vwaps].sort((a,b)=>Date.parse(b.order.submitted)-Date.parse(a.order.submitted));
  const rows=orders.map(({order,type})=>{
    const {ref,symbol,side,qty,filled}=order;
    const title=`${esc(side)} ${qty.toLocaleString('en-HK')} ${qty===1?'share':'shares'} of ${esc(STOCKS[symbol].name)}`;
    let description,controls;
    if(type==='vwap'){
      const average=vwapUnitPrice(order.average);
      description=`<small>${esc(marketCode(symbol))} · VWAP · ${esc(order.window)} min</small><small>${filled.toLocaleString('en-HK')} of ${qty.toLocaleString('en-HK')} shares filled · Average fill ${average}</small>`;
      controls=tradeWorkspaceButton('Replay next slice','vwap-replay',ref,false,order.step)
        +tradeWorkspaceButton('View order','vwap-view',ref)+tradeWorkspaceButton('Cancel','vwap-cancel',ref);
    }else{
      description=`<small>${esc(marketCode(symbol))} · DAY limit ${limitPrice(order.price)} · ${Number(filled)||0} filled</small>`;
      controls=tradeWorkspaceButton('View order','order',ref)+tradeWorkspaceButton('Amend','amend',ref,false,order.revision)+tradeWorkspaceButton('Cancel','cancel',ref);
    }
    return `<article class="tw-line-order" aria-label="${title}"><div><strong>${title}</strong>${description}</div><div class="tw-actions">${controls}</div></article>`;
  }).join('');
  return `<section class="tw-zone" aria-labelledby="tw-working"><div class="tw-section-head"><h2 id="tw-working" tabindex="-1">Working orders <span>${orders.length}</span></h2><button type="button" class="tw-link" onclick="go('orderBook')">Order history</button></div>${rows||'<p class="tw-empty">No working orders in this account.</p>'}</section>`;
}
function tradeWorkspaceRefreshPlans(){
  const mount=document.getElementById('tw-live');if(!mount)return;
  const sellButton=document.getElementById('tw-order-Sell');
  if(sellButton){
    sellButton.disabled=limitAvailableShares(tradeWorkspaceSelectionForAccount().symbol)<=0;
    sellButton.title=sellButton.disabled?'No available shares to sell':'';
  }
  const previous=mount.contains(document.activeElement)?document.activeElement:null;
  const focusId=previous?.id,focusFold=previous?.closest('details')?.dataset.twFold;
  const focusFallback=previous?.closest('.tw-line-order')?'tw-working':'tw-instructions';
  const opened=new Set([...mount.querySelectorAll('details[open]')].map(el=>el.dataset.twFold));
  mount.innerHTML=tradeWorkspaceInstructionGroups()+tradeWorkspaceWorkingOrders();
  const folds=[...mount.querySelectorAll('details[data-tw-fold]')];
  for(const el of folds)if(opened.has(el.dataset.twFold))el.open=true;
  if(previous){
    const next=(focusId&&document.getElementById(focusId))||folds.find(el=>el.dataset.twFold===focusFold)?.querySelector('summary')||document.getElementById(focusFallback);
    next?.focus({preventScroll:true});
  }
}
function tradeProductPick(page){
  if(page!==route)go(page);
  document.querySelector('.tw-products [aria-pressed="true"]')?.focus({preventScroll:true});
}
function tradeProductAgent(message){
  if(route==='structured'){ask({type:'structured',label:'Fixed coupon notes'},message);return;}
  if(fundPages.includes(route)){ask({type:'funds',fundId:route==='funds'?'':fundCurrentId()},message);return;}
  ask({type:'general',label:'Trading workspace'},message);
}
function tradeProductSend(form){
  const input=form.elements.prompt, message=input.value.trim();
  input.value='';
  tradeProductAgent(message);
  if(!message)nfArtiFocus('input[name="q"]');
}
function tradeProductHeader(product){
  const products=[['trade','Stocks'],['funds','Funds'],['structured','Structured']];
  const tabs=products.map(([page,label])=>`<button type="button" aria-pressed="${page===product}" onclick="tradeProductPick('${page}')">${label}</button>`).join('');
  const example=product==='funds'?'Compare funds':product==='structured'?'How does an FCN work?':'Buy shares of 1709';
  return `<nav class="tw-products" aria-label="Trade products">${tabs}</nav>
    <form class="tw-agent" autocomplete="off" onsubmit="event.preventDefault();tradeProductSend(this)">
      <div class="tw-agent-entry"><span class="agent-chat-mark" aria-hidden="true">${agentMark()}</span><input type="text" ${agentAskAttributes()} data-agent-ask-placeholder placeholder="${esc(agentAskLabel())}" name="prompt" maxlength="350" enterkeyhint="send"><button class="tw-agent-send" type="submit" aria-label="Send to your agent">↑</button></div>
      <button type="button" class="tw-agent-example" onclick="tradeProductAgent(this.textContent)">${example}</button>
    </form>`;
}
function tradeWorkspace(){
  const state=tradeWorkspaceSelectionForAccount();
  return `<div class="tw"><h1 id="tw-title" class="visually-hidden" tabindex="-1">Trade stocks</h1>${tradeProductHeader('trade')}
    <section class="tw-manual" aria-label="Stock trading"><div class="tw-order-header"><label for="tw-search">Find a stock</label><button type="button" class="tw-link" onclick="go('tradingAccount')">Trading Account</button></div>
      <input type="search" id="tw-search" inputmode="search" autocomplete="off" maxlength="60" aria-controls="tw-results" placeholder="Company or ticker" value="${esc(state.query)}" oninput="tradeWorkspaceSearch(this.value)" onkeydown="tradeWorkspaceSearchKey(event)">
      <div id="tw-results">${tradeWorkspaceMatchesHtml(state.query)}</div>
      <div id="tw-picked">${tradeWorkspaceStock(state.symbol)}</div></section>
    <div id="tw-live">${tradeWorkspaceInstructionGroups()}${tradeWorkspaceWorkingOrders()}</div></div>`;
}
