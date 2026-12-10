// Local phone checkout. Payment authorization and balance updates use the regular wallet.
const contactlessCheckouts=Object.freeze({
  coffee:{merchant:'Central Coffee',item:'Coffee and pastry',amount:48},
  market:{merchant:'Harbour Market',item:'Grocery basket',amount:186.50},
  books:{merchant:'Studio Books',item:'Paperback book',amount:128}
});
let contactlessSession=null;

function contactlessReset(){contactlessSession=null;}
function contactlessNew(){
  const suffix=globalThis.crypto?.randomUUID?.().slice(0,8)||Math.random().toString(36).slice(2,10);
  return {id:'TAP-'+suffix.toUpperCase(),account:currentSecuritiesAccount().id,checkout:'coffee',stage:'choose'};
}
function contactlessActive(id){
  const s=contactlessSession;
  return s&&s.account===currentSecuritiesAccount().id&&(!id||s.id===id)?s:null;
}
function contactlessStart(){
  contactlessSession=contactlessNew();walletPending=null;go('nfcPay');
}
function contactlessPick(key,id){
  const s=contactlessActive(id);
  if(route!=='nfcPay'||s?.stage!=='choose'||!Object.hasOwn(contactlessCheckouts,key))return;
  s.checkout=key;walletPending=null;render();
  document.getElementById('tap-checkout')?.focus({preventScroll:true});
}
function contactlessPending(s){
  if(!s||s.stage!=='review'||!walletPending)return false;
  const q=contactlessCheckouts[s.checkout],p=walletPending;
  return p.accountId===s.account&&p.type==='payment'&&p.amount===q.amount&&p.merchant===q.merchant;
}
function contactlessReview(id){
  const s=contactlessActive(id);if(route!=='nfcPay'||s?.stage!=='choose')return;
  const q=contactlessCheckouts[s.checkout];
  walletDraft={source:'cash',input:String(q.amount),merchant:q.merchant};
  walletPending=null;s.stage='review';
  walletReview('payment','nfcReview',q.amount);
  if(!contactlessPending(s)){s.stage='choose';return;}
  walletPending.method='contactless';walletPending.contactlessRef=s.id;
}
function contactlessEdit(id){
  const s=contactlessActive(id);if(!contactlessPending(s))return;
  walletPending=null;s.stage='choose';go('nfcPay');
}
function contactlessConfirm(id){
  const s=contactlessActive(id);
  if(route!=='nfcReview'||!contactlessPending(s)||walletPending.contactlessRef!==s.id||walletPending.method!=='contactless')return;
  // walletConfirm checks the current account, card state and available balance before posting.
  walletConfirm('nfcReceipt');
  if(walletReceipt?.contactlessRef===s.id&&walletPending===null){
    s.stage='paid';
    if(typeof history!=='undefined'&&history.state?.nf)history.replaceState({...history.state,nfcRef:s.id},'',typeof location!=='undefined'?location.hash:undefined);
  }else{
    render();
  }
}
function contactlessEntryMeta(p,after){
  if(p?.method!=='contactless'||p.accountId!==currentSecuritiesAccount().id||!/^TAP-[A-Z0-9]{1,12}$/.test(p.contactlessRef||''))return {};
  return {contactlessRef:p.contactlessRef,paidAt:new Date().toISOString(),balanceAfter:after,cardLast4:currentSecuritiesAccount().cardLast4};
}
function contactlessSavedReceipt(){
  const owner=currentSecuritiesAccount();
  const ref=(typeof history!=='undefined'&&history.state?.accountId===owner.id&&history.state?.nfcRef)||contactlessActive()?.id||'';
  if(walletReceipt?.accountId===owner.id&&walletReceipt.method==='contactless'&&(!ref||walletReceipt.contactlessRef===ref))return walletReceipt;
  const entry=(S.activity||[]).find(a=>a.contactlessRef&&(ref?a.contactlessRef===ref:true)&&a.amount<0&&Number.isFinite(a.balanceAfter));
  return entry?{accountId:owner.id,contactlessRef:entry.contactlessRef,merchant:entry.title,amount:-entry.amount,after:entry.balanceAfter,paidAt:entry.paidAt}:null;
}
function contactlessStatus(amount){
  if(S.frozen)return 'Your card is frozen. Unfreeze it in Card controls before paying.';
  if(amount>S.card)return 'Your card balance is too low for this checkout.';
  return '';
}
function contactlessFix(amount){
  return S.frozen?walletBtn('Open card controls',"go('card')",true):amount>S.card?walletBtn('Add money',"walletStart('topup')",true):'';
}
function contactlessHeader(title){
  return '<header class="tap-header"><button type="button" class="wback" aria-label="Go back" onclick="back()">‹</button><h1>'+title+'</h1>'+balanceEyeButton()+'</header>';
}
function contactlessDevice(receipt=false){
  const symbol=receipt?'<path d="m6 12 4 4 9-9"/>':'<rect x="2.5" y="3.5" width="10.5" height="17" rx="2.2"/><path d="M6.5 17.5h2.5m8-10a8 8 0 0 1 0 9m3-12a12.5 12.5 0 0 1 0 15"/>';
  return '<span class="tap-contact-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+symbol+'</svg></span>';
}
function contactlessClosed(){
  return '<p class="wfine">This checkout has closed.</p>'+walletBtn('Back to wallet',"go('wallet')")+' '+walletBtn('New demo checkout','contactlessStart()',true);
}
function contactlessChoosePage(s){
  if(s.stage==='paid')return contactlessClosed();
  // A user can return from review with the browser Back button and choose another sample.
  const q=contactlessCheckouts[s.checkout];
  const options=Object.entries(contactlessCheckouts).map(([key,value])=>'<option value="'+key+'" '+(s.checkout===key?'selected':'')+'>'+walletSafe(value.merchant)+' · '+walletHK(value.amount)+'</option>').join('');
  const problem=contactlessStatus(q.amount);
  const reviewButton='<button type="button" class="wfbtn" '+(problem?'disabled':'')+' onclick="contactlessReview(\''+s.id+'\')">Review payment</button>';
  return '<p class="tap-intro">Try a simulated NFC payment from your phone at a demo terminal.</p>'+
    '<label class="tap-label" for="tap-checkout">Demo checkout</label><select class="wfld" id="tap-checkout" onchange="contactlessPick(this.value,\''+s.id+'\')">'+options+'</select>'+
    '<section class="tap-terminal" aria-label="Simulated terminal"><div class="tap-terminal-head"><span>Merchant terminal</span>'+contactlessDevice()+'</div><h2>'+walletSafe(q.merchant)+'</h2><p>'+walletSafe(q.item)+'</p><strong class="tap-amount">'+walletHK(q.amount)+'</strong></section>'+
    '<div class="wbox">'+walletLine('Payment card','Debit •••• '+currentSecuritiesAccount().cardLast4)+walletLine('Available to spend',balanceDisplay(walletHK(S.card)))+'</div>'+
    '<div id="wferror" role="status" class="'+(problem?'werror':'tap-error')+'">'+walletSafe(problem)+'</div><div class="tap-actions">'+reviewButton+contactlessFix(q.amount)+'</div>';
}
function contactlessReviewPage(s){
  if(!contactlessPending(s))return contactlessClosed();
  const q=contactlessCheckouts[s.checkout],problem=contactlessStatus(q.amount),owner=currentSecuritiesAccount();
  const button='<button type="button" class="wfbtn" '+(problem?'disabled':'')+' onclick="contactlessConfirm(\''+s.id+'\')">Confirm demo tap · '+walletHK(q.amount)+'</button>';
  return '<div class="tap-summary">'+contactlessDevice()+'<div><h2>'+walletSafe(q.merchant)+'</h2><p>'+walletSafe(q.item)+'</p></div><b>'+walletHK(q.amount)+'</b></div>'+
    '<div class="wbox">'+walletLine('Pay from',walletSafe(owner.label)+' · Debit •••• '+owner.cardLast4)+walletLine('Available now',balanceDisplay(walletHK(S.card)))+walletLine('Fee',walletHK(0))+(!problem?walletLine('Available after payment',balanceDisplay(walletHK(walletRound(S.card-q.amount)))):'')+'</div>'+
    '<p class="wfine">Confirmation records a simulated payment in your wallet activity.</p>'+
    '<div role="status" class="'+(problem?'werror':'tap-error')+'">'+walletSafe(problem)+'</div><div class="tap-actions">'+button+contactlessFix(q.amount)+walletBtn('Change checkout',"contactlessEdit('"+s.id+"')",true)+'</div>';
}
function contactlessReceiptPage(){
  const receipt=contactlessSavedReceipt(),owner=currentSecuritiesAccount();
  if(!receipt)return contactlessClosed();
  return '<div class="tap-success">'+contactlessDevice(true)+'<h2>Demo payment approved</h2><strong class="tap-amount">'+walletHK(receipt.amount)+'</strong><p>'+walletSafe(receipt.merchant)+'</p></div>'+
    '<div class="wbox">'+walletLine('Payment method','Phone · Contactless demo')+walletLine('Payment card',walletSafe(owner.label)+' · •••• '+owner.cardLast4)+walletLine('Card balance after payment',balanceDisplay(walletHK(receipt.after)))+walletLine('Receipt',walletSafe(receipt.contactlessRef))+'</div>'+
    '<div class="tap-actions">'+walletBtn('Back to wallet',"go('wallet')")+'</div>';
}
function contactlessScreen(view){
  let s=contactlessActive(),body,title;
  if(view==='nfcPay'){
    if(!s){contactlessSession=contactlessNew();s=contactlessSession;}
    if(s.stage==='review'){s.stage='choose';walletPending=null;}
    title='Tap to pay';body=contactlessChoosePage(s);
  }else if(view==='nfcReview'){
    title='Review payment';body=contactlessReviewPage(s);
  }else{
    title='Contactless receipt';body=contactlessReceiptPage();
  }
  return walletStyles+'<section class="wui tap-ui">'+contactlessHeader(title)+body+'</section>';
}
