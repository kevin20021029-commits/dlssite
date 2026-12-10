// A DAY ticket is private to its securities account. The static quote snapshot has no matching engine.
let limitSelectedRef='',limitCancelRef='';
const limitAccount=()=>currentSecuritiesAccount().id;
function limitIsHK(symbol){return Object.hasOwn(STOCKS,symbol)&&!marketIsUS(symbol);}
function limitRecords(){
  const list=S.limitBooks?.[limitAccount()];
  return Array.isArray(list)?list.filter(o=>o?.account===limitAccount()&&limitIsHK(o.symbol)&&/^DL-[a-z0-9-]+$/i.test(o.ref)):[];
}
function limitDraft(){
  const d=S.limitDrafts?.[limitAccount()];
  return d?.account===limitAccount()&&limitIsHK(d.symbol)&&/^DL-[a-z0-9-]+$/i.test(d.key)?d:null;
}
function limitRef(){
  const suffix=globalThis.crypto?.randomUUID?.().replaceAll('-','').slice(0,14) || Date.now().toString(36)+Math.random().toString(36).slice(2,8);
  return 'DL-'+suffix.toUpperCase();
}
function limitExpiry(now){
  // Demo sessions close at 16:00 HKT on weekdays. This illustrative calendar ignores exchange holidays.
  const d=new Date(now+8*60*60*1000);
  if(d.getUTCHours()>=16)d.setUTCDate(d.getUTCDate()+1);
  while(d.getUTCDay()===0||d.getUTCDay()===6)d.setUTCDate(d.getUTCDate()+1);
  d.setUTCHours(8,0,0,0);
  return d.toISOString();
}
function limitTime(date){
  return new Date(date).toLocaleString('en-GB',{timeZone:'Asia/Hong_Kong',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false})+' HKT';
}
function limitStatus(o,now=Date.now()){
  return o.cancelled?'Cancelled':Date.parse(o.expires)<=now?'Expired':'Working';
}
function limitValue(price,qty){return Math.round((price*qty+Number.EPSILON)*100)/100;}
function limitAvailableCash(reuseRef='',reuseVwapRef=''){
  const reserved=limitRecords().reduce((sum,o)=>sum+(o.ref!==reuseRef&&o.side==='Buy'&&limitStatus(o)==='Working'?limitValue(o.price,o.qty):0),0);
  const vwapHeld=typeof vwapReservedCash==='function'?vwapReservedCash(reuseVwapRef):0;
  return Math.max(0,Math.round((Number(S.cash)-reserved-vwapHeld)*100)/100);
}
function limitAvailableShares(symbol,reuseRef=''){
  const reserved=limitRecords().reduce((sum,o)=>sum+(o.ref!==reuseRef&&o.side==='Sell'&&o.symbol===symbol&&limitStatus(o)==='Working'?o.qty:0),0);
  return Math.max(0,(Number(S.holdings?.[symbol])||0)-reserved);
}
function limitNew(symbol,side='Buy',planId='',agentKey=''){
  if(!limitIsHK(symbol)||planId&&agentKey)return null;
  const selected=side==='Sell'?'Sell':'Buy';
  const d={account:limitAccount(),key:limitRef(),symbol,side:selected,qty:'1',price:String(STOCKS[symbol].price),stage:'edit'};
  if(agentKey)d.agentKey=agentKey;
  if(planId){
    const plan=tradePlanReady(planId);
    if(!plan||plan.symbol!==symbol||plan.side!==selected)return null;
    d.planId=planId;d.qty=String(plan.qty);d.price=String(plan.limit);
  }
  S.limitDrafts=S.limitDrafts||{};S.limitDrafts[d.account]=d;save();return d;
}
function limitDiscard(key){
  const d=limitDraft();
  if(!key||!d||key!==d.key)return false;
  delete S.limitDrafts[d.account];save();return true;
}
function limitOpen(symbol,side='Buy'){
  if(!limitIsHK(symbol))return;
  limitNew(symbol,side);S.symbol=symbol;go('limitOrder');
}
function limitEntry(symbol){
  if(!limitIsHK(symbol))return '';
  return '<button type="button" class="mk-secondary mk-limit-entry" onclick="limitOpen(\''+symbol+'\')">Limit order</button>';
}
function limitAmendTarget(d){
  return d?.amendRef?limitRecords().find(o=>o.ref===d.amendRef):null;
}
function limitAmendError(d){
  if(!d.amendRef)return '';
  const o=limitAmendTarget(d);
  if(!o||o.symbol!==d.symbol||o.side!==d.side||limitStatus(o)!=='Working')return 'This order is no longer available to amend.';
  if((o.revision||0)!==d.baseRevision)return 'This order changed. Open its latest details to amend it.';
  return '';
}
function limitAmend(ref,version){
  const o=limitRecords().find(order=>order.ref===ref);
  if(!o||limitStatus(o)!=='Working')return;
  if(version!==undefined&&(o.revision||0)!==version){limitView(ref);toast('Review the latest order details.');return;}
  const d={account:limitAccount(),key:limitRef(),symbol:o.symbol,side:o.side,qty:String(o.qty),price:String(o.price),stage:'edit',amendRef:o.ref,baseRevision:o.revision||0};
  S.limitDrafts=S.limitDrafts||{};S.limitDrafts[d.account]=d;S.symbol=o.symbol;limitCancelRef='';
  save();go('limitOrder');
}
function limitValidation(d){
  const stale=limitAmendError(d);if(stale)return stale;
  const qty=Number(d.qty),price=Number(d.price);
  if(!/^\d+$/.test(d.qty)||!Number.isSafeInteger(qty)||qty<1||qty>10000000)return 'Enter a whole number of shares from 1 to 10,000,000.';
  if(!/^\d{1,6}(?:\.\d{1,3})?$/.test(d.price)||price<=0)return 'Enter a positive HKD limit price with up to three decimal places.';
  if(limitValue(price,qty)<=0)return 'The order value must reach HK$0.01.';
  if(d.side==='Buy'&&limitValue(price,qty)>limitAvailableCash(d.amendRef))return 'The order exceeds your available buying power.';
  if(d.side==='Sell'&&qty>limitAvailableShares(d.symbol,d.amendRef))return 'The order exceeds your available shares.';
  const original=limitAmendTarget(d);
  if(original&&original.qty===qty&&original.price===price)return 'Change the limit price or quantity to amend this order.';
  return '';
}
function limitSet(field,value,key){
  const d=limitDraft();if(!d||d.planId||(key&&key!==d.key))return;
  if(!['qty','price','side'].includes(field))return;
  if(field==='side'&&(d.amendRef||!['Buy','Sell'].includes(value)))return;
  d[field]=String(value);d.stage='edit';save();
  if(field==='side'){render();return;}
  const err=limitValidation(d),total=limitValue(Number(d.price),Number(d.qty));
  const val=document.getElementById('lim-value'),message=document.getElementById('lim-error'),review=document.getElementById('lim-review');
  if(val)val.textContent=Number.isFinite(total)&&total>0?walletHK(total):'—';
  if(message)message.textContent=err;
  if(review)review.disabled=!!err;
}
function limitMarkReviewed(key){
  const d=limitDraft();if(!d||(key&&key!==d.key))return false;
  const error=limitValidation(d);if(error){toast(error);return false;}
  d.stage='review';save();return true;
}
function limitReview(key){
  if(limitMarkReviewed(key))go('limitReview');
}
function limitCommit(key,planId='',agentKey='',note=''){
  const d=limitDraft();
  if(!d||d.stage!=='review'||(key&&key!==d.key))return null;
  if(planId&&planId!==d.planId)return null;
  if(agentKey&&d.agentKey&&agentKey!==d.agentKey)return null;
  const intent=d.agentKey||agentKey;
  const linked=d.planId||'';
  if(intent&&(linked||d.amendRef||limitRecords().some(o=>o.agentKey===intent)))return null;
  const plan=linked ? tradePlanReady(linked) : null;
  if(linked){
    if(!plan||d.amendRef||!tradePlanMatchesOrder(plan,d)||limitRecords().some(o=>o.planId===linked))return null;
  }
  const error=limitValidation(d);if(error){toast(error);return null;}
  const now=Date.now(),stamp=new Date(now).toISOString();
  let order=limitAmendTarget(d);
  if(order){
    order.price=Number(d.price);order.qty=Number(d.qty);order.amended=stamp;order.revision=(order.revision||0)+1;
    orderDecisionAmendment(order);
  }else{
    order={account:d.account,ref:d.key,symbol:d.symbol,side:d.side,qty:Number(d.qty),price:Number(d.price),filled:0,submitted:stamp,expires:limitExpiry(now),cancelled:null,revision:0};
    const previous=limitRecords();
    if(linked)order.planId=linked;
    if(intent){
      order.agentKey=intent;
      if(typeof nfAgentMarkWorking!=='function'||!nfAgentMarkWorking(intent,order,{persist:false}))return null;
    }
    orderDecisionCapture(order,'limit',plan||orderDecisionIntent(intent),note,Boolean(plan));
    S.limitBooks=S.limitBooks||{};
    S.limitBooks[d.account]=[order,...previous.filter(o=>o.ref!==order.ref)];
    if(linked&&!tradePlanMarkSubmitted(linked,order.ref,{persist:false,now})){
      S.limitBooks[d.account]=previous;return null;
    }
  }
  delete S.limitDrafts[d.account];
  limitSelectedRef=order.ref;limitCancelRef='';save();return order;
}
function limitSubmit(key){
  const order=limitCommit(key);
  if(order)go('limitReceipt');
  else if(limitDraft()&&(!key||limitDraft().key===key))go('limitOrder');
}
function limitView(ref,showCancellation=false){
  if(!limitRecords().some(o=>o.ref===ref))return;
  limitSelectedRef=ref;limitCancelRef=showCancellation?ref:'';go('limitReceipt');
}
function limitCancel(ref,version){
  const o=limitRecords().find(x=>x.ref===ref);if(!o||limitStatus(o)!=='Working')return;
  if(version!==undefined&&(o.revision||0)!==version){limitView(ref,true);toast('Review the revised order before cancelling.');return;}
  o.cancelled=new Date().toISOString();limitCancelRef='';save();render();toast('Demo order cancelled');
}
function limitRouteArg(view){
  if(view==='limitReceipt')return limitRecords().some(o=>o.ref===limitSelectedRef)?limitSelectedRef:'';
  return view==='limitOrder'||view==='limitReview'?limitDraft()?.symbol||'':'';
}
function limitRestore(view,arg){
  if(view==='orderBook')return view;
  if(view==='limitReceipt'){
    const found=limitRecords().find(o=>o.ref===arg);
    limitSelectedRef=found?.ref||'';limitCancelRef='';
    return found?view:'orderBook';
  }
  if(!['limitOrder','limitReview'].includes(view)||!limitIsHK(arg))return 'orderBook';
  const d=limitDraft();
  if(d?.symbol===arg&&(d.planId||d.agentKey))return 'trade';
  if(d?.symbol===arg&&d.amendRef&&limitAmendError(d)){
    limitSelectedRef=limitAmendTarget(d)?.ref||'';
    return limitSelectedRef?'limitReceipt':'orderBook';
  }
  if(view==='limitReview'&&(d?.symbol!==arg||d.stage!=='review'))return 'orderBook';
  if(!d||d.symbol!==arg)limitNew(arg);
  S.symbol=arg;return view;
}
function limitPrice(p){return 'HK$'+Number(p).toLocaleString('en-HK',{minimumFractionDigits:2,maximumFractionDigits:3});}
function limitAccountEntry(){
  const liveVwap=typeof vwapOrders==='function'?vwapOrders().filter(o=>o.status==='Working'):[];
  const active=[...limitRecords().filter(o=>limitStatus(o)==='Working'),...liveVwap].sort((a,b)=>Date.parse(b.submitted)-Date.parse(a.submitted));
  const detail=active.length?STOCKS[active[0].symbol].name+' · '+active[0].qty+' ordered · '+active[0].filled+' filled':'Limit orders, VWAP schedules and demo fills';
  return '<div class="wbox">'+walletItem('Order enquiry',detail,active.length+' working',"go('orderBook')",'≡')+'</div>';
}
function limitDetails(o,confirmed=false,embedded=false){
  const security=embedded?'':walletLine('Security',walletSafe(STOCKS[o.symbol].name)+' · '+marketCode(o.symbol));
  return '<div class="wbox">'+security+walletLine('Side',o.side)+walletLine('Order type','Limit')+walletLine('Time in force','DAY')+walletLine('Limit price',limitPrice(o.price))+walletLine(confirmed?'Quantity ordered':'Quantity',Number(o.qty).toLocaleString('en-HK')+' shares')+(confirmed?walletLine('Filled',o.filled+' shares'):'')+walletLine('Limit order value',walletHK(limitValue(Number(o.price),Number(o.qty))))+'</div>';
}
function limitQuoteOrders(symbol){
  const rows=limitRecords().filter(o=>o.symbol===symbol&&limitStatus(o)==='Working');
  if(!rows.length)return '';
  const orders=rows.map(o=>{
    const ref=o.ref,version=o.revision||0;
    return '<article class="lo-row"><div><strong>'+o.side+' '+Number(o.qty).toLocaleString('en-HK')+' at '+limitPrice(o.price)+'</strong><small>DAY limit · '+o.filled+' filled</small></div><div class="lo-actions">'+
      '<button type="button" onclick="limitView(\''+ref+'\')">View order</button>'+
      '<button type="button" onclick="limitAmend(\''+ref+'\','+version+')">Amend</button>'+
      '<button type="button" onclick="limitView(\''+ref+'\',true)">Cancel</button></div></article>';
  }).join('');
  return '<section class="mk-box lo-working" aria-label="Working orders for '+walletSafe(STOCKS[symbol].name)+'"><h3>Working orders <span>'+rows.length+'</span></h3>'+orders+'</section>';
}
function limitTicket(view,embedded=false,{editable=true}={}){
  const d=limitDraft();
  if(!d||view==='limitReview'&&d.stage!=='review')return (embedded?'':walletNav('Ticket closed'))+walletBtn('View order history',"go('orderBook')");
  const review=view==='limitReview',buy=d.side==='Buy',qty=Number(d.qty),price=Number(d.price),key=d.key,error=limitValidation(d),original=limitAmendTarget(d);
  const amend=Boolean(d.amendRef),stale=limitAmendError(d),amount=limitValue(price,qty);
  const title=amend?(review?'Review amendment':'Amend limit order'):(review?'Review limit order':'DAY limit order');
  const head=embedded?'':walletNav(title)+'<p class="wfine">'+currentSecuritiesAccount().label+' account · '+currentSecuritiesAccount().id+'</p>';
  if(stale){
    return head+'<p role="status">'+walletSafe(stale)+'</p>'+walletBtn('View order history',"go('orderBook')");
  }
  if(review){
    const hold=buy?walletHK(amount):qty.toLocaleString('en-HK')+' shares';
    const before=amend?'<div class="wbox">'+walletLine('Working order',d.amendRef)+walletLine('Current quantity',original.qty.toLocaleString('en-HK')+' shares')+walletLine('Current limit',limitPrice(original.price))+'</div><h3 class="wsect">Proposed amendment</h3>':'';
    const submit=embedded?'tradeSheetConfirm()':"limitSubmit('"+key+"')";
    const edit=embedded?'tradeSheetEdit()':"go('limitOrder')";
    const note=amend?'The revised order keeps its reference and original DAY expiry.':'This demo records a working order with zero filled shares. The hold ends when the order is cancelled or the demo session closes.';
    return head+before+limitDetails(d,false,embedded)+'<div class="wbox">'+walletLine(buy?'Buying power held while working':'Shares held while working',hold)+walletLine('Demo fee',walletHK(0))+'</div><p class="wfine">'+note+'</p>'+(embedded?orderDecisionNote():'')+'<div class="wgroup">'+walletBtn(amend?'Confirm amendment':'Submit demo limit order',submit)+(editable?walletBtn('Edit order',edit,true):'')+'</div>';
  }
  const sideControl=amend||embedded?'':'<div class="wchips" role="group" aria-label="Order side">'+['Buy','Sell'].map(side=>'<button type="button" class="wchip '+(side===d.side?'chon':'')+'" aria-pressed="'+(side===d.side)+'" onclick="limitSet(\'side\',\''+side+'\',\''+key+'\')">'+side+'</button>').join('')+'</div>';
  const originalLine=amend?walletLine('Working order',d.amendRef)+walletLine('Side',d.side):'';
  const limitAmount=Number.isFinite(amount)&&amount>0?walletHK(amount):'—';
  const reviewAction=embedded?'tradeSheetReview()':"limitReview('"+key+"')";
  const quoteDetails=embedded?'':'<div class="wbox">'+walletLine('Security',walletSafe(STOCKS[d.symbol].name)+' · '+marketCode(d.symbol))+walletLine('Demo quote',limitPrice(STOCKS[d.symbol].price))+originalLine+'</div>';
  return head+quoteDetails+sideControl+
    '<div class="wgroup"><label for="lim-price">Limit price (HKD)</label><input id="lim-price" class="wfld" type="text" inputmode="decimal" value="'+walletSafe(d.price)+'" oninput="limitSet(\'price\',this.value,\''+key+'\')"><label for="lim-qty">Quantity (shares)</label><input id="lim-qty" class="wfld" type="text" inputmode="numeric" value="'+walletSafe(d.qty)+'" oninput="limitSet(\'qty\',this.value,\''+key+'\')"></div>'+
    '<div class="wbox">'+walletLine('Time in force','DAY')+walletLine('Limit order value','<span id="lim-value">'+limitAmount+'</span>')+'</div>'+
    '<div id="lim-error" class="werror" role="status">'+walletSafe(error)+'</div><button type="button" class="wfbtn" id="lim-review" '+(error?'disabled':'')+' onclick="'+reviewAction+'">'+(amend?'Review amendment':'Review limit order')+'</button>';
}
function limitReceipt(){
  const o=limitRecords().find(order=>order.ref===limitSelectedRef);
  if(!o)return walletNav('Order details')+'<p>Choose an order from this account.</p>'+walletBtn('View order history',"go('orderBook')");
  const status=limitStatus(o);
  const cancel=status==='Working'?'<details class="lim-cancel"'+(limitCancelRef===o.ref?' open':'')+'><summary>Cancel order</summary><p class="wfine">Release the '+(o.side==='Buy'?'buying power':'shares')+' held for this order?</p>'+walletBtn('Confirm cancellation',"limitCancel('"+o.ref+"',"+(o.revision||0)+")",true)+'</details>':'';
  const amend=status==='Working'?walletBtn('Amend order',"limitAmend('"+o.ref+"',"+(o.revision||0)+")",true):'';
  const heldCopy=status==='Working'?'This demo order is open. Holdings and posted cash change only on a fill.':status==='Cancelled'?'This order was cancelled with zero shares filled.':'The demo DAY session ended with zero shares filled.';
  return walletNav('Order details')+'<div class="lim-result"><span class="lim-status">'+status+'</span><h2>'+walletSafe(o.side+' '+STOCKS[o.symbol].name)+'</h2><p>'+o.filled+' of '+o.qty.toLocaleString('en-HK')+' shares filled</p></div>'+limitDetails(o,true)+'<div class="wbox">'+walletLine('Account',currentSecuritiesAccount().label+' · '+o.account)+walletLine('Submitted',limitTime(o.submitted))+(o.amended?walletLine('Last amended',limitTime(o.amended)):'')+walletLine('Demo session close',limitTime(o.expires))+(o.cancelled?walletLine('Cancelled',limitTime(o.cancelled)):'')+walletLine('Reference',walletSafe(o.ref))+'</div><p class="wfine">'+heldCopy+'</p>'+orderDecisionHistory(o)+'<div class="wgroup">'+walletBtn('View order history',"go('orderBook')")+amend+'</div>'+cancel;
}
function limitOrderBook(){
  const limits=limitRecords().map(o=>({time:o.submitted,row:walletItem(o.side+' '+walletSafe(STOCKS[o.symbol].name),(o.decision?'Agent · ':'')+marketCode(o.symbol)+' · DAY limit · '+o.qty+' ordered · '+o.filled+' filled',limitStatus(o),"limitView('"+o.ref+"')",'≡')}));
  const fills=(S.orders||[]).map((o,i)=>({time:o.date,row:walletItem(walletSafe(o.side+' '+(STOCKS[o.symbol]?.name||o.symbol)),(o.decision?'Agent · ':'')+walletSafe(o.qty)+' ordered · '+walletSafe(o.qty)+' filled','Filled','securitiesViewOrder('+i+')','✓')}));
  const schedules=(typeof vwapOrders==='function'?vwapOrders():[]).map(o=>({time:o.submitted,row:walletItem('Buy '+walletSafe(STOCKS[o.symbol].name),(o.decision?'Agent · ':'')+marketCode(o.symbol)+' · VWAP · '+o.qty+' ordered · '+o.filled+' filled',o.status,"vwapView('"+o.ref+"')",'≡')}));
  const rows=[...limits,...fills,...schedules].sort((a,b)=>Date.parse(b.time)-Date.parse(a.time));
  return walletNav('Order history')+'<p class="wfine">'+currentSecuritiesAccount().label+' account · '+limitAccount()+'</p><div class="wbox">'+(rows.length?rows.map(r=>r.row).join(''):'<p class="wfine">Your account has no demo orders. Open a Hong Kong quote to place one.</p>')+'</div>'+(!rows.length?walletBtn('Browse markets',"go('markets')",true):'');
}
function limitScreen(view){
  const html=view==='orderBook'?limitOrderBook():view==='limitReceipt'?limitReceipt():limitTicket(view);
  return walletStyles+'<style>.lim-ui .lim-result{padding:10px 0}.lim-ui .lim-result h2{font-size:clamp(1.65rem,5vw,2.25rem);letter-spacing:-.045em;margin:12px 0 6px}.lim-ui .lim-result p{margin:.2em 0;color:var(--muted)}.lim-ui .lim-status{display:inline-block;color:var(--gold);background:var(--gold-wash);padding:5px 10px;border-radius:30px;font-size:.8rem;font-weight:650}.lim-ui .wline strong{overflow-wrap:anywhere;min-width:0}.lim-ui .lim-cancel{padding:14px 0}.lim-ui .lim-cancel summary{cursor:pointer;min-height:44px;line-height:44px;color:var(--muted)}.lim-ui .wfbtn:disabled{opacity:.45}.lim-ui .wbox #lim-value{color:inherit;font-size:inherit}.lim-ui .wgroup .wfld{margin-top:0}</style><section class="wui lim-ui">'+html+'</section>';
}
