/* Local prototype wallet. All displayed amounts and transactions are simulated. */
const walletFX = 7.80;
const walletMerchants = ['Central Coffee','Harbour Market','Studio Books'];
let walletDraft = { source: 'cash', input: '', merchant: 'Central Coffee' };
let walletPending = null;
let walletReceipt = null;
function walletSafe(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function balancesHidden(){ return S.hideBalances===true; }
function balanceDisplay(value){
  if(!balancesHidden())return walletSafe(value);
  return '<span class="balance-mask"><span aria-hidden="true">••••</span><span class="visually-hidden">Amount hidden</span></span>';
}
function balanceEyeButton(){
  const hidden=balancesHidden(),label=hidden?'Show balances':'Hide balances';
  const eye=hidden
    ?'<path d="m3 3 18 18M10.6 6.1A11.4 11.4 0 0 1 12 6c6.1 0 9.5 6 9.5 6a16 16 0 0 1-3 3.6M6.6 6.7C3.9 8.7 2.5 12 2.5 12S6 18 12 18a10.5 10.5 0 0 0 4.3-.9"/>'
    :'<path d="M2.5 12S6 6 12 6s9.5 6 9.5 6S18 18 12 18s-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.7"/>';
  return '<button type="button" id="balance-eye" class="balance-eye" data-balance-toggle aria-label="'+label+'" title="'+label+'" onclick="toggleBalanceVisibility()"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+eye+'</svg></button>';
}
function toggleBalanceVisibility(){
  S.hideBalances=!balancesHidden();
  if(typeof nfArti!=='undefined'&&nfArti.open)closeArti();
  save();render();
  document.getElementById('balance-eye')?.focus({preventScroll:true});
}
function walletBalanceHero(label,value){
  return '<div class="whero"><div class="wlabel">'+walletSafe(label)+'</div><div class="balance-hero-value"><div class="wamt">'+balanceDisplay(value)+'</div>'+balanceEyeButton()+'</div></div>';
}
function walletNumber(n) { return Number(n || 0).toLocaleString('en-HK', {minimumFractionDigits:2,maximumFractionDigits:2}); }
function walletHK(n) { return 'HK$' + walletNumber(n); }
function walletRound(n) { return Math.round((n + Number.EPSILON) * 100) / 100; }
function walletNav(title,prev=true,showEye=false) {
  return '<div class="wnav">' + (prev ? '<button class="wback" aria-label="Go back" onclick="back()">‹</button>' : '') + '<span>'+title+'</span>'+(showEye?balanceEyeButton():'')+'</div>';
}
function walletLine(key,val) { return '<div class="wline"><span>'+key+'</span><strong>'+val+'</strong></div>'; }
function walletBtn(label,code,secondary=false) {
  return '<button class="wfbtn '+(secondary?'alt':'')+'" onclick="'+code+'">'+label+'</button>';
}
function walletItem(title,sub,right,action='',icon='↗') {
  const tag = action ? 'button' : 'div';
  return '<'+tag+' class="witem" '+(action?'onclick="'+action+'"':'')+'><span class="wico" aria-hidden="true">'+icon+'</span><span class="wstretch"><b>'+title+'</b><small>'+sub+'</small></span><strong>'+right+'</strong>'+(action?'<span aria-hidden="true">›</span>':'')+'</'+tag+'>';
}
function walletStart(route,source='cash') {
  walletDraft = {source:source,input:'',merchant:'Central Coffee'}; walletPending = null;
  go(route);
}
function walletSelectSource(source) { walletDraft.source=source;walletDraft.input='';render(); }
function walletChoose(amount) {
  const f=document.getElementById('wfamount'); walletDraft.input=String(amount); if(f) f.value=walletDraft.input;
  const error=document.getElementById('wferror');if(error) error.textContent='';
}
function walletErr(message) { const el=document.getElementById('wferror'); if(el)el.textContent=message;else toast(message); }
function walletAmount() {
  const field=document.getElementById('wfamount');
  const raw=String(field ? field.value : walletDraft.input).trim();
  if(!/^\d{1,9}(\.\d{1,2})?$/.test(raw) || Number(raw)<=0) return 0;
  return Number(raw);
}
function walletFunds(source){
  return source==='cash' && typeof limitAvailableCash==='function'?limitAvailableCash():S[source];
}
function walletReview(type,nextRoute='',suppliedAmount) {
  const amount=suppliedAmount===undefined?walletAmount():typeof suppliedAmount==='number'&&/^\d{1,9}(\.\d{1,2})?$/.test(String(suppliedAmount))?suppliedAmount:0;
  if(!amount){walletErr('Enter a positive amount with up to two decimal places.');return;}
  walletDraft.input=String(amount);
  if(type==='payment'){
    if(!walletMerchants.includes(walletDraft.merchant)){walletErr('Choose a demo merchant before reviewing the payment.');return;}
    if(S.frozen){walletErr('Unfreeze your card before paying.');return;}
    if(amount>S.card){walletErr('Amount exceeds the card balance. Add money or enter a smaller amount.');return;}
  }else if(amount>walletFunds(walletDraft.source)){
    walletErr('Amount exceeds the available funding balance.');return;
  }
  walletPending={accountId:currentSecuritiesAccount().id,type,source:walletDraft.source,amount,credit:walletRound(amount*(walletDraft.source==='usdc'?walletFX:1)),merchant:walletDraft.merchant};
  go(nextRoute||(type==='payment'?'payReview':'transferReview'));
}
function walletConfirm(nextRoute='moneyReceipt') {
  const p=walletPending;
  if(!p||p.accountId!==currentSecuritiesAccount().id){toast('This preview is closed.');return;}
  if(p.type==='payment'){
    if(S.frozen || S.card<p.amount){toast('Card or balance changed. Review the payment again.');return;}
    S.card=walletRound(S.card-p.amount);
  } else {
    if(walletFunds(p.source)<p.amount){toast('Funding balance changed. Review the transfer again.');return;}
    S[p.source]=walletRound(S[p.source]-p.amount);S.card=walletRound(S.card+p.credit);
  }
  walletPending=null;
  const entry=p.type==='payment'?{title:p.merchant,amount:-p.amount,detail:p.method==='contactless'?'Contactless payment · Demo':'Card payment · Demo'}:
      {title:'Card top-up',amount:p.credit,detail:(p.source==='cash'?'Securities cash':'USDC conversion')+' · Demo'};
  if(p.method==='contactless')Object.assign(entry,contactlessEntryMeta(p,S.card));
  S.activity=S.activity||[];S.activity.unshift(entry);
  walletReceipt={...p,after:S.card};save();go(nextRoute);
}
function walletToggle() { S.frozen=!S.frozen;save();render();toast(S.frozen?'Demo card frozen':'Demo card unfrozen'); }
function walletPreference(value) { S.start=value;save();toast('Opening screen saved');render(); }
function walletActivity() {
  const entries=(S.activity||[]).slice(0,5);
  return entries.length?entries.map(a=>walletItem(walletSafe(a.title),walletSafe(a.detail),balanceDisplay((a.amount>=0?'+':'−')+walletHK(Math.abs(a.amount))),'',a.amount>=0?'↓':'↗')).join(''):
    '<p class="wfine">Your demo payments and transfers will appear here.</p>';
}
function walletCard(account) {
  const digits = walletSafe(account.cardLast4);
  return `<figure class="wcard">
    <div class="wcard-artwork"><img src="dls-card-front.webp" width="738" height="466" alt="Visa Platinum debit card front"></div>
    <figcaption class="wcard-caption">
      <span><span aria-hidden="true">Debit •••• </span><span class="visually-hidden">Debit card ending in </span>${digits}</span>
      <span class="wcard-status" data-frozen="${Boolean(S.frozen)}">${S.frozen?'Card frozen':'Card active'}</span>
    </figcaption>
  </figure>`;
}
const walletStyles='<style>.wui{--wm:var(--gold);--wborder:var(--line);--wtxt:inherit;max-width:720px;margin:0 auto;color:inherit}.wui *{box-sizing:border-box}.wui button{font:inherit;cursor:pointer;color:inherit}.wnav{display:flex;align-items:center;gap:12px;font-size:1.65rem;font-weight:700;margin:0 0 22px;letter-spacing:-.045em}.wback{border:1px solid var(--wborder);background:transparent;border-radius:50%;height:40px;width:40px;line-height:1;font-size:1.6rem!important}.wsect{margin:24px 0 9px;font-size:1rem;font-weight:680}.whero{padding:19px 0 12px}.wlabel,.wfine,.witem small,.wline span{font-size:.82rem;color:var(--muted)}.wamt{font-size:clamp(2rem,7vw,3rem);letter-spacing:-.055em;line-height:1.2;font-weight:680;font-variant-numeric:tabular-nums}.wduo,.wchips,.wseg{display:flex;gap:9px;flex-wrap:wrap}.wduo>*{flex:1}.wui .wfbtn{min-height:46px;border-radius:10px;padding:10px 16px;border:0;background:var(--wm);color:var(--accent-ink);font-weight:700}.wui .wfbtn.alt,.wui .wchip{background:transparent;color:inherit;border:1px solid var(--wborder)}.wchip{border-radius:30px;padding:9px 13px;min-height:42px}.wui .chon{background:var(--gold);color:var(--accent-ink);border-color:var(--gold)}.wbox{border:1px solid var(--wborder);border-radius:14px;padding:0 14px;margin:8px 0 14px}.wline,.witem{display:flex;align-items:center;gap:9px;justify-content:space-between;border:0;border-bottom:1px solid var(--wborder);padding:13px 0;background:transparent;width:100%;text-align:left}.wline:last-child,.witem:last-child{border-bottom:0}.wline strong,.witem strong{font-size:.88rem;font-weight:600;font-variant-numeric:tabular-nums}.wstretch{flex:1;min-width:0}.wstretch b,.wstretch small{display:block}.wstretch b{font-size:.93rem}.wstretch small{margin-top:3px}.wico{background:var(--gold-wash);border-radius:9px;min-width:33px;text-align:center;padding:6px;color:var(--gold)}.wfld{display:block;background:transparent;color:inherit;border:1px solid var(--wborder);border-radius:11px;font:inherit;width:100%;padding:12px;margin:6px 0 10px}.wui select option{background:var(--panel);color:var(--ink)}.werror{font-size:.87rem;color:var(--down);min-height:1.15em;margin:9px 0}.wgroup{display:grid;gap:8px;margin-top:20px}.wui button:focus-visible,.wfld:focus-visible{outline:2px solid var(--gold);outline-offset:2px}.wui .wfine{line-height:1.5}.wstate{display:flex;align-items:center;gap:8px;margin-bottom:15px}.wstate:before{content:"";width:9px;height:9px;background:var(--gold);border-radius:50%}</style>';
function walletScreen(route) {
  let body='';
  if(route==='tradingAccount'){
    const pos=Object.entries(S.holdings||{}).filter(([id,q])=>STOCKS[id]&&q>0);
    const pricesHK=([id,q])=>q*STOCKS[id].price*(marketIsUS(id)?walletFX:1);
    const net=S.cash+pos.reduce((total,p)=>total+pricesHK(p),0);
    body=walletNav('Trading Account')+securitiesSwitcher()+walletBalanceHero('Securities account value',walletHK(net))+'<div class="wbox">'+walletLine('Securities cash',balanceDisplay(walletHK(S.cash)))+walletLine('Buying power',balanceDisplay(walletHK(walletFunds('cash'))))+walletLine('Positions',balanceDisplay(walletHK(net-S.cash)))+'</div><div class="wbox">'+walletItem(agentAskText('for a portfolio summary'),'Review your holdings, cash and daily moves','',"ask('portfolio','Summarize my portfolio')",ic('arti'))+'</div><h3 class="wsect">Positions</h3><div class="wbox">'+(pos.length?pos.map(([id,q])=>walletItem(walletSafe(STOCKS[id].name),walletSafe(marketCode(id))+' · '+balanceDisplay(q+' shares'),balanceDisplay(walletHK(pricesHK([id,q]))),"openQuote('"+id+"')",'↗')).join(''):'<p class="wfine">No positions in this demo account yet.</p>')+'</div>'+securitiesRecentOrders()+(typeof limitAccountEntry==='function'?limitAccountEntry():'');
  }else if(route==='wallet'||route==='card'){
    const account=currentSecuritiesAccount();
    const card=walletCard(account);
    if(route==='wallet'){
      body=walletNav('Wallet')+`<p class="wfine">${walletSafe(account.label)} account · ${walletSafe(account.id)}</p>
        <div class="w-wallet-overview">${card}
          <div>${walletBalanceHero('Available to spend',walletHK(S.card))}
          <div class="wduo">${walletBtn('Tap to pay','contactlessStart()')}${walletBtn('Add money',"walletStart('topup')",true)}</div></div>
        </div>`+
        '<div class="wbox">'+walletItem('Manage card','','',"go('card')",'▱')+walletItem('Pay with card','Choose a merchant','',"walletStart('pay')",'↗')+'</div><h3 class="wsect">Funding sources</h3><div class="wbox">'+walletItem('Securities cash','Transfer to card','',"walletStart('topup','cash')",'↙')+walletItem('Crypto wallet','Conversion required',balanceDisplay(walletNumber(S.usdc)+' USDC'),"walletStart('topup','usdc')",'◎')+'</div><h3 id="wallet-recent-activity" tabindex="-1" class="wsect">Recent activity</h3><div class="wbox">'+walletActivity()+'</div>';
    }else{
      body=walletNav('Manage card')+card+'<div class="w-card-controls"><h3 class="wsect">Card controls</h3><p class="wfine">'+(S.frozen?'Unfreeze the demo card to make payments.':'Freeze the card to block new demo purchases.')+'</p>'+walletBtn(S.frozen?'Unfreeze card':'Freeze card','walletToggle()',true)+'</div>';
    }
  }else if(route==='topup'||route==='pay'){
    const pay=route==='pay',usd=!pay&&walletDraft.source==='usdc';
    const available=pay?S.card:walletFunds(walletDraft.source);
    body=walletNav(pay?'Pay with card':'Add money',true,true)+(pay?'<label for="wfmerchant">Demo merchant</label><select id="wfmerchant" class="wfld" onchange="walletDraft.merchant=this.value">'+(!walletMerchants.includes(walletDraft.merchant)?'<option value="" selected disabled>Choose a demo merchant</option>':'')+walletMerchants.map(m=>'<option '+(m===walletDraft.merchant?'selected':'')+'>'+m+'</option>').join('')+'</select>':'<h3 class="wsect">Funding source</h3><div class="wchips">'+[['cash','Securities cash'],['usdc','Crypto wallet']].map(([key,label])=>'<button class="wchip '+(walletDraft.source===key?'chon':'')+'" onclick="walletSelectSource(\''+key+'\')">'+label+'</button>').join('')+'</div>')+'<h3 class="wsect"><label for="wfamount">'+(usd?'Amount in USDC':'Amount in HKD')+'</label></h3><input type="text" inputmode="decimal" id="wfamount" class="wfld" placeholder="0.00" value="'+walletSafe(walletDraft.input)+'" oninput="walletDraft.input=this.value"><div class="wchips">'+(usd?[10,25,50]:pay?[48,200,500]:[300,600,1000]).map(n=>'<button class="wchip" onclick="walletChoose('+n+')">'+(usd?n+' USDC':walletHK(n).replace('.00',''))+'</button>').join('')+'</div><p class="wfine">'+(usd?'Available: '+balanceDisplay(walletNumber(available)+' USDC')+' · Demo conversion rate: HK$7.80 per USDC.':pay?'Available to spend: '+balanceDisplay(walletHK(available)):'Enter the amount to move from your trading account.')+'</p><div role="alert" id="wferror" class="werror"></div>'+walletBtn(pay?'Review payment':'Review transfer',"walletReview('"+(pay?'payment':'topup')+"')")+(pay?'<div class="wgroup">'+walletBtn('Add money',"walletStart('topup')",true)+'</div>':'');
  }else if(route==='transferReview'||route==='payReview'){
    const p=walletPending,pay=route==='payReview';
    if(!p||((p.type==='payment')!==pay))body=walletNav('Review')+'<p>This preview is closed.</p>'+walletBtn('Open wallet',"go('wallet')");
    else body=walletNav(pay?'Review payment':'Review transfer',true,true)+'<div class="whero"><div class="wamt">'+walletHK(pay?p.amount:p.credit)+'</div></div><div class="wbox">'+(pay?walletLine('Merchant',walletSafe(p.merchant))+walletLine('Pay with','Debit •••• '+currentSecuritiesAccount().cardLast4):walletLine('From',p.source==='cash'?'Securities cash':'Crypto wallet')+walletLine('To','Debit •••• '+currentSecuritiesAccount().cardLast4)+(p.source==='usdc'?walletLine('Amount sold',walletNumber(p.amount)+' USDC')+walletLine('Demo rate','HK$7.80 / USDC'):''))+walletLine('Fee','HK$0.00')+'</div><h3 class="wsect">After '+(pay?'payment':'transfer')+'</h3><div class="wbox">'+walletLine('Available to spend',balanceDisplay(walletHK(S.card+(pay?-p.amount:p.credit))))+(!pay&&p.source==='usdc'?walletLine('Crypto wallet',balanceDisplay(walletNumber(S.usdc-p.amount)+' USDC')):'')+'</div><div class="wgroup">'+walletBtn('Confirm demo '+(pay?'payment':'transfer'),'walletConfirm()')+walletBtn('Edit amount','back()',true)+'</div>';
  }else if(route==='moneyReceipt'){
    const p=walletReceipt;
    body=walletNav('Receipt',true,true)+(p?'<div class="wstate">'+(p.type==='payment'?'Demo payment complete':'Demo transfer complete')+'</div><div class="wamt">'+walletHK(p.type==='payment'?p.amount:p.credit)+'</div><div class="wbox">'+walletLine(p.type==='payment'?'Merchant':'Destination',p.type==='payment'?walletSafe(p.merchant):'Debit •••• '+currentSecuritiesAccount().cardLast4)+walletLine('Card balance after transaction',balanceDisplay(walletHK(p.after)))+'</div>':'')+walletBtn('Return to wallet',"go('wallet')");
  }
  return walletStyles+'<section class="wui">'+body+'</section>';
}
