// These private, device-local instructions watch a fixed demo price scenario.
// Only confirmation in the existing order ticket can create a DAY order or hold.
const tradeReplayDelay=15000;
function tradePlanValidate(input={}){
  const symbol=input.symbol,side=String(input.side||'').toLowerCase();
  if(!Object.hasOwn(STOCKS,symbol)||!limitIsHK(symbol))return 'Choose a Hong Kong security in this demo.';
  if(!['buy','sell'].includes(side))return 'Choose Buy or Sell.';
  const qty=input.qty??input.quantity,trigger=input.trigger??input.triggerPrice,limit=input.limit??input.limitPrice??trigger;
  if(!/^\d+$/.test(String(qty))||!Number.isSafeInteger(Number(qty))||Number(qty)<1||Number(qty)>10000000)return 'Enter a whole number of shares from 1 to 10,000,000.';
  for(const [value,label] of [[trigger,'trigger'],[limit,'limit']]){
    if(!/^\d{1,6}(?:\.\d{1,3})?$/.test(String(value))||Number(value)<=0)return 'Enter a positive '+label+' price in HKD with up to three decimal places.';
  }
  if(limitValue(Number(qty),Number(limit))<=0)return 'The order value must reach HK$0.01.';
  return '';
}
function tradePlanList(){
  const account=limitAccount(),rows=S.tradePlansByAccount?.[account];
  return Array.isArray(rows)?rows.filter(p=>p?.account===account&&/^TP-[A-Z0-9-]+$/i.test(p.id)&&limitIsHK(p.symbol)):[];
}
function tradePlanDeadline(ms){
  const offset=8*3600000,day=86400000;
  return new Date((Math.floor((ms+offset)/day)+1)*day-offset).toISOString();
}
function tradePlanPrepare(input){
  if(!input||tradePlanValidate(input))return null;
  const now=Date.now(),account=limitAccount(),symbol=input.symbol,side=String(input.side).toLowerCase()==='buy'?'Buy':'Sell';
  const qty=Number(input.qty??input.quantity),trigger=Number(input.trigger??input.triggerPrice),limit=Number(input.limit??input.limitPrice??trigger);
  const previous=tradePlans().find(p=>p.status==='draft'&&p.symbol===symbol&&p.side===side&&p.qty===qty&&p.trigger===trigger&&p.limit===limit);
  if(previous)return previous;
  const p={id:limitRef().replace(/^DL-/,'TP-'),account,symbol,side,qty,trigger,limit,status:'draft',created:new Date(now).toISOString(),expires:tradePlanDeadline(now),
    activated:null,evidence:null,matched:null,replayAt:null,nextQuote:null,replayed:null,stopped:null,submitted:null,orderRef:null,
    request:orderDecisionMessages(input.request),requestedAt:input.requestedAt,source:input.source||null};
  S.tradePlansByAccount=S.tradePlansByAccount||{};
  S.tradePlansByAccount[account]=[p,...tradePlanList()];save();return p;
}
function tradePlanMatch(p,tick){
  p.evidence=tick;
  if(p.side==='Buy'?tick.price<=p.trigger:tick.price>=p.trigger){
    p.status='ready';p.matched={...tick};
  }
}
function tradePlanActivate(id){
  const p=tradePlanById(id);if(!p||p.status!=='draft')return null;
  const now=Date.now();if(now>=Date.parse(p.expires)){tradePlanSync(now);return null;}
  p.activated=new Date(now).toISOString();p.status='watching';
  const initial=STOCKS[p.symbol].price;
  // The same stock follows the same scenario for every user, threshold and side.
  const change=['1211','0941'].includes(p.symbol)?1.02:0.98;
  p.nextQuote=Math.round(initial*change*100)/100;p.replayAt=new Date(now+tradeReplayDelay).toISOString();
  tradePlanMatch(p,{price:initial,at:p.activated,source:'Demo reference quote'});
  save();return p;
}
function tradePlanAdvance(p,ms,replayNow=false){
  if(!['draft','watching','ready'].includes(p.status))return false;
  const deadline=Date.parse(p.expires);
  let changed=false;
  if(p.status==='watching'&&!p.replayed&&p.replayAt){
    const scheduled=Date.parse(p.replayAt),eventAt=replayNow?Math.min(ms,scheduled):scheduled;
    if(eventAt<=ms&&eventAt<deadline&&eventAt>=Date.parse(p.activated)){
      p.replayed=new Date(eventAt).toISOString();
      tradePlanMatch(p,{price:p.nextQuote,at:p.replayed,source:'Simulated quote replay'});
      changed=true;
    }
  }
  if(ms>=deadline){p.status='expired';p.expired=p.expires;changed=true;}
  return changed;
}
function tradePlanSync(ms=Date.now()){
  let changed=false;
  for(const p of tradePlanList())if(tradePlanAdvance(p,ms))changed=true;
  if(changed)save();return changed;
}
function tradePlans(){tradePlanSync();return tradePlanList();}
function tradePlanById(id){return tradePlans().find(p=>p.id===id)||null;}
function tradePlanReady(id){const p=tradePlanById(id);return p?.status==='ready'?p:null;}
function tradePlanReplay(id,ms=Date.now()){
  const p=tradePlanList().find(item=>item.id===id);
  if(!p||p.status!=='watching')return null;
  if(!tradePlanAdvance(p,ms,true))return null;
  save();return p;
}
function tradePlanStop(id){
  const p=tradePlanById(id);
  if(!p||!['draft','watching','ready'].includes(p.status))return null;
  p.stopped=new Date().toISOString();p.status='stopped';save();return p;
}
function tradePlanMatchesOrder(p,order){
  return p?.account===order.account&&p.symbol===order.symbol&&p.side===order.side&&p.qty===Number(order.qty)&&p.limit===Number(order.price);
}
function tradePlanMarkSubmitted(id,ref,{persist=true,now=Date.now()}={}){
  // No syncing/saving in the middle of limitCommit. Both sides are persisted together.
  const p=tradePlanList().find(item=>item.id===id);
  if(!p||p.status!=='ready'||Date.parse(p.expires)<=now)return null;
  const order=limitRecords().find(o=>o.ref===ref&&o.planId===id);
  if(!order||!tradePlanMatchesOrder(p,order))return null;
  p.status='submitted';p.orderRef=ref;p.submitted=order.submitted;
  if(persist)save();return p;
}
