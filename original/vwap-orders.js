// A buy-only VWAP paper order replays four fictional intervals. No external execution.
const vwapWindows=[15,30,60,120];
const vwapVolume=[10000,30000,40000,20000];
const vwapPricePath=[0.994,1.003,1.012,0.982];
let vwapSelected='',vwapCancelSelected='';
function vwapOrders(){
  const account=limitAccount(),orders=S.vwapBooks?.[account];
  return Array.isArray(orders)?orders.filter(o=>o?.account===account&&/^VW-[A-Z0-9-]+$/i.test(o.ref)&&limitIsHK(o.symbol)):[];
}
function vwapById(ref){return vwapOrders().find(o=>o.ref===ref)||null;}
function vwapMills(price){return Math.round(price*1000);}
function vwapCents(mills){return Math.floor((mills+5)/10);}
function vwapTape(symbol){
  const base=STOCKS[symbol].price,spread=Math.max(1,vwapMills(base*0.0005));
  return vwapPricePath.map(ratio=>{
    const market=vwapMills(base*ratio);
    return {marketPrice:market/1000,price:(market+spread)/1000};
  });
}
function vwapDefaultCap(symbol){
  if(!limitIsHK(symbol))return null;
  return (Math.max(...vwapTape(symbol).map(t=>vwapMills(t.price)))+1)/1000;
}
function vwapSegments(symbol,qty,window){
  // Largest-remainder allocation makes the child quantities sum exactly to the parent's shares.
  const volume=vwapVolume.reduce((a,b)=>a+b,0),tape=vwapTape(symbol);
  const shares=vwapVolume.map(v=>Math.floor(qty*v/volume));
  const ranking=vwapVolume.map((v,i)=>({i,remainder:(qty*v)%volume})).sort((a,b)=>b.remainder-a.remainder||a.i-b.i);
  const residue=qty-shares.reduce((a,b)=>a+b,0);
  for(let i=0;i<residue;i++)shares[ranking[i].i]++;
  return shares.map((count,i)=>({index:i,offset:window*(i+1)/shares.length,weight:vwapVolume[i]*100/volume,volume:vwapVolume[i],qty:count,...tape[i],result:'Scheduled',filled:0,at:null}));
}
function vwapBenchmark(segments){
  const volume=segments.reduce((sum,s)=>sum+s.volume,0);
  return volume?segments.reduce((sum,s)=>sum+vwapMills(s.marketPrice)*s.volume,0)/volume/1000:null;
}
function vwapQuotePlan(symbol,qty,cap,window=30,agentKey=''){
  const inputCap=cap??(limitIsHK(symbol)?vwapDefaultCap(symbol):null);
  const draft={account:limitAccount(),side:'Buy',symbol,qty:Number(qty),cap:Number(inputCap),window:Number(window),agentKey:agentKey||'',key:limitRef().replace(/^DL-/,'VW-'),error:'',reserve:0,segments:[],benchmark:null};
  if(!limitIsHK(symbol))draft.error='Choose a Hong Kong stock for a VWAP buy.';
  else if(!/^\d+$/.test(String(qty))||!Number.isSafeInteger(draft.qty)||draft.qty<1||draft.qty>10000000)draft.error='Enter a whole number of shares from 1 to 10,000,000.';
  else if(!/^\d{1,6}(?:\.\d{1,3})?$/.test(String(inputCap))||draft.cap<=0)draft.error='Enter a positive HKD price cap with up to three decimal places.';
  else if(!vwapWindows.includes(draft.window))draft.error='Choose one of the available demo windows.';
  if(draft.error)return draft;
  draft.reserve=vwapCents(vwapMills(draft.cap)*draft.qty)/100;
  draft.segments=vwapSegments(symbol,draft.qty,draft.window);
  draft.benchmark=vwapBenchmark(draft.segments);
  if(draft.reserve<=0)draft.error='The total capped value must reach HK$0.01.';
  else if(draft.reserve>limitAvailableCash())draft.error='The capped order exceeds your available buying power.';
  return draft;
}
function vwapHeld(order){
  if(order.status!=='Working')return 0;
  const remaining=order.segments.slice(order.step).reduce((sum,s)=>sum+s.qty,0);
  const maxMills=order.grossMills+vwapMills(order.cap)*remaining;
  return (vwapCents(maxMills)-vwapCents(order.grossMills))/100;
}
function vwapReservedCash(except=''){
  const cents=vwapOrders().reduce((sum,order)=>sum+(order.ref===except?0:Math.round(vwapHeld(order)*100)),0);
  return cents/100;
}
function vwapCommit(draft,note=''){
  if(!draft||draft.account!==limitAccount()||draft.side!=='Buy'||!/^VW-[A-Z0-9-]+$/i.test(draft.key)||vwapById(draft.key))return null;
  const refresh=vwapQuotePlan(draft.symbol,draft.qty,draft.cap,draft.window,draft.agentKey);
  if(refresh.error){toast(refresh.error);return null;}
  const order={...refresh,key:draft.key,ref:draft.key,type:'VWAP',status:'Working',step:0,filled:0,spent:0,grossMills:0,average:null,elapsedBenchmark:null,submitted:new Date().toISOString(),ended:null,reason:''};
  delete order.error;
  if(order.agentKey&&(vwapOrders().some(o=>o.agentKey===order.agentKey)||typeof nfAgentMarkWorking!=='function'||!nfAgentMarkWorking(order.agentKey,order,{persist:false})))return null;
  orderDecisionCapture(order,'vwap',orderDecisionIntent(order.agentKey),note);
  S.vwapBooks=S.vwapBooks||{};
  S.vwapBooks[order.account]=[order,...vwapOrders()];
  vwapSelected=order.ref;vwapCancelSelected='';save();return order;
}
function vwapReplay(ref,expectedStep){
  const o=vwapById(ref);
  if(!o||o.status!=='Working'||expectedStep!==o.step)return null;
  const seg=o.segments[o.step];if(!seg||seg.result!=='Scheduled')return null;
  const now=new Date().toISOString();
  if(!seg.qty)seg.result='No shares scheduled';
  else if(seg.price>o.cap)seg.result='Above cap';
  else{
    const gross=o.grossMills+vwapMills(seg.price)*seg.qty,spentCents=vwapCents(gross);
    const debit=spentCents-vwapCents(o.grossMills);
    const later=o.segments.slice(o.step+1).reduce((sum,s)=>sum+s.qty,0);
    const required=vwapCents(gross+later*vwapMills(o.cap))-vwapCents(o.grossMills);
    if(required>Math.round(limitAvailableCash('',o.ref)*100)){
      o.status='Ended';o.reason='Insufficient buying power for the remaining schedule.';o.ended=now;save();return o;
    }
    S.cash=(Math.round(S.cash*100)-debit)/100;
    S.holdings[o.symbol]=(S.holdings[o.symbol]||0)+seg.qty;
    seg.result='Filled';seg.filled=seg.qty;
    o.grossMills=gross;o.filled+=seg.qty;o.spent=spentCents/100;o.average=gross/1000/o.filled;
  }
  seg.at=now;o.step++;o.elapsedBenchmark=vwapBenchmark(o.segments.slice(0,o.step));
  if(o.filled===o.qty||o.step===o.segments.length){
    o.status=o.filled===o.qty?'Filled':'Ended';o.ended=now;
    o.reason=o.status==='Ended'?'The demo window ended. Slices above your cap remain unfilled.':'All requested shares were filled.';
  }
  save();return o;
}
function vwapCancel(ref,expectedStep){
  const o=vwapById(ref);
  if(!o||o.status!=='Working'||(expectedStep!==undefined&&o.step!==expectedStep))return null;
  o.status='Cancelled';o.ended=new Date().toISOString();o.reason='The remaining schedule was cancelled.';vwapCancelSelected='';save();return o;
}
function vwapView(ref,showCancel=false){
  if(!vwapById(ref))return;
  vwapSelected=ref;vwapCancelSelected=showCancel?ref:'';go('vwapReceipt');
}
function vwapRestore(ref){
  vwapSelected=vwapById(ref)?.ref||'';vwapCancelSelected='';
  return vwapSelected?'vwapReceipt':'orderBook';
}
function vwapReceiptArg(){return vwapById(vwapSelected)?.ref||'';}
function vwapReceiptAct(ref,step,action){
  if(ref!==vwapSelected||route!=='vwapReceipt')return;
  if(action==='replay')vwapReplay(ref,step);
  if(action==='cancel')vwapCancel(ref,step);
  render();
}
function vwapUnitPrice(price){
  return price==null?'—':'HK$'+Number(price).toLocaleString('en-HK',{minimumFractionDigits:3,maximumFractionDigits:5});
}
function vwapReceiptScreen(){
  const o=vwapById(vwapSelected);
  if(!o)return walletStyles+'<section class="wui">'+walletNav('VWAP order')+walletBtn('View order history',"go('orderBook')")+'</section>';
  const replay=(o.status==='Working')?walletBtn('Replay next slice',"vwapReceiptAct('"+o.ref+"',"+o.step+",'replay')"):'';
  const cancel=o.status==='Working'?'<details class="vw-cancel" '+(vwapCancelSelected===o.ref?'open':'')+'><summary>Cancel remainder</summary><p class="wfine">Cancel the remaining slices and release '+walletHK(vwapHeld(o))+' of buying power?</p>'+walletBtn('Confirm cancellation',"vwapReceiptAct('"+o.ref+"',"+o.step+",'cancel')",true)+'</details>':'';
  const schedule=o.segments.map(s=>{
    let progress=s.result;
    if(s.result==='Filled')progress=s.filled+' filled at '+vwapUnitPrice(s.price);
    if(s.result==='Above cap')progress='Skipped at '+vwapUnitPrice(s.price)+' · above cap';
    if(s.result==='Scheduled'&&o.status!=='Working')progress='Unexecuted';
    const observed=s.at?' · Market '+vwapUnitPrice(s.marketPrice):'';
    return '<li><div><strong>+'+s.offset+' min · '+s.qty.toLocaleString('en-HK')+' shares</strong><small>'+s.weight+'% of sample volume'+observed+'</small></div><span>'+walletSafe(progress)+'</span></li>';
  }).join('');
  return walletStyles+'<style>.vw-receipt h2{margin:14px 0 6px;font-size:1.85rem}.vw-receipt .vw-state{display:inline-block;color:var(--gold);background:var(--gold-wash);padding:5px 10px;border-radius:20px;font-size:.83rem}.vw-receipt .vw-steps{margin:8px 0 18px;padding:0;list-style:none}.vw-steps li{display:flex;justify-content:space-between;align-items:center;gap:12px;border-bottom:1px solid var(--line);padding:12px 0}.vw-steps small{display:block;color:var(--muted);font-size:.78rem;margin-top:4px}.vw-steps strong,.vw-steps span{font-size:.85rem}.vw-steps span{text-align:right}.vw-cancel{margin:16px 0}.vw-cancel summary{min-height:44px;line-height:44px;cursor:pointer}</style><section class="wui vw-receipt">'+walletNav('VWAP order')+
    '<span class="vw-state">'+o.status+'</span><h2>Buy '+walletSafe(STOCKS[o.symbol].name)+'</h2><p>'+o.filled.toLocaleString('en-HK')+' of '+o.qty.toLocaleString('en-HK')+' shares filled</p>'+
    '<div class="wbox">'+walletLine('Average fill price',vwapUnitPrice(o.average))+walletLine('Market VWAP through replay',vwapUnitPrice(o.elapsedBenchmark))+walletLine('Full sample window VWAP',vwapUnitPrice(o.benchmark))+walletLine('Price cap',vwapUnitPrice(o.cap))+walletLine('Amount paid',walletHK(o.spent))+walletLine('Buying power held',walletHK(vwapHeld(o)))+'</div>'+
    orderDecisionHistory(o)+'<h3 class="wsect">'+o.window+'-minute sample schedule</h3><p class="wfine">Each replay advances one interval using fictional market prices and volumes. Slices above the cap stay unfilled.</p><ol class="vw-steps">'+schedule+'</ol>'+
    (o.reason?'<p>'+walletSafe(o.reason)+'</p>':'')+replay+cancel+'<div class="wbox">'+walletLine('Account',currentSecuritiesAccount().label)+walletLine('Submitted',limitTime(o.submitted))+walletLine('Reference',walletSafe(o.ref))+'</div>'+walletBtn('View order history',"go('orderBook')",true)+'</section>';
}
