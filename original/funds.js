// Product identities follow the supplied inventory. Enquiry previews stay on this device.
const fundPages=['funds','fundDetail','fundReview','fundAccess'];
const fundShelf=[
  {
    id:'chinaamc-rmb-money-market',name:'ChinaAMC RMB Money Market ETF',umbrella:'ChinaAMC Global ETF Series',
    share:'Unlisted Class A (RMB)',currency:'CNY',isin:'HK0000921848',asset:'Money market',
    issuer:'ChinaAMC',asOf:'30 April 2026',launched:'16 February 2024',minimum:'CNY 10',
    terms:'Daily dealing at end-of-day net asset value through an intermediary.',
    strategy:'Holds short-term deposits and high-quality money market instruments. It seeks a return in renminbi that follows prevailing money market rates.',
    risks:'The unit price can fall. Changes in short-term rates and the credit quality of issuers affect returns. A change in the renminbi exchange rate also affects investors whose home currency is different.',
    summary:'Short-term RMB deposits and money market instruments.',focus:'Credit and interest-rate risk',
    match:/china\s*amc|rmb money market|renminbi money market|money market fund|hk0000921848/i
  },
  {
    id:'fidelity-asia-pacific-dividend',name:'Fidelity Funds – Asia Pacific Dividend Fund',umbrella:'Fidelity Funds',
    share:'A-MINCOME(G)-USD',currency:'USD',isin:'LU0877626530',asset:'Equity',
    issuer:'Fidelity International',asOf:'30 April 2026',launched:'24 January 2013',minimum:'USD 2,500 or HKD equivalent',
    terms:'Monthly gross-income share class. The amount distributed can vary.',
    strategy:'Invests primarily in income-producing shares of Asia-Pacific companies and seeks both long-term growth and income.',
    risks:'Share prices, dividends and exchange rates can fall. Exposure to emerging markets can increase volatility.',
    summary:'Income-producing Asia-Pacific shares.',focus:'Equity market and currency risk',
    match:/fidelity|asia[\s-]+pacific dividend|a-mincome|lu0877626530/i
  },
  {
    id:'franklin-high-yield',name:'Franklin High Yield Fund',umbrella:'Franklin Templeton Investment Funds',
    share:'A (Mdis) USD',currency:'USD',isin:'LU0065014192',asset:'Fixed income',
    issuer:'Franklin Templeton',asOf:'31 October 2026',launched:'1 March 1996',minimum:'USD 1,000',
    terms:'Monthly distributing share class. The fund may pay distributions from capital, reducing the value of the investment.',
    strategy:'Invests mainly in below-investment-grade corporate bonds. Income is the primary objective, with capital growth a secondary aim.',
    risks:'Lower-rated issuers can miss payments or default. Rising rates or difficulty selling bonds can reduce the value of a holding.',
    summary:'Below-investment-grade corporate bonds.',focus:'Issuer default and liquidity risk',
    match:/franklin|high[\s-]+yield fund|a\s*\(mdis\)|lu0065014192/i
  }
];
const fundEnquiryTopics=['Share-class documents','Fees and minimums','Availability and eligibility','Dealing and settlement'];
let fundSelected='',fundDraft=null;
function fundProduct(id){return fundShelf.find(f=>f.id===id);}
function fundCurrentId(){return fundSelected;}
function fundRestore(id='',step=''){
  fundSelected=fundProduct(id)?.id||'';
  if(!fundSelected)return 'funds';
  if(step==='review')return 'fundReview';
  if(step==='access')return 'fundAccess';
  return 'fundDetail';
}
function fundRouteHash(view){
  if(view==='funds'||!fundProduct(fundSelected))return 'funds';
  return 'funds/'+fundSelected+(view==='fundReview'?'/review':view==='fundAccess'?'/access':'');
}
function fundOpen(id,view='fundDetail'){
  const page=fundRestore(id,view==='fundReview'?'review':view==='fundAccess'?'access':'');
  if(page==='fundReview'||page==='fundAccess')fundDraft=null;
  go(page);
}
function fundFollow(event,id,view){
  if(event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  event.preventDefault();
  if(view==='funds'){go(view);return;}
  fundOpen(id,view);
}
function fundLink(f,view,label,cls='fd-link'){
  const id=f?.id||'',suffix=view==='fundReview'?'/review':view==='fundAccess'?'/access':'';
  const hash=f?'funds/'+id+suffix:view;
  return '<a class="'+cls+'" href="#'+hash+'" onclick="fundFollow(event,\''+id+'\',\''+view+'\')">'+label+'</a>';
}
function fundTerms(rows){
  return '<dl class="fd-terms">'+rows.map(([label,value])=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl>';
}
function fundOverview(){
  const cards=fundShelf.map(f=>'<article class="fd-card"><header><p class="fd-category">'+f.asset+'</p><span class="fd-currency">'+f.currency+'</span></header>'+
    '<h2>'+fundLink(f,'fundDetail',esc(f.name),'fd-title-link')+'</h2><p class="fd-class">'+f.share+' · '+f.isin+'</p>'+
    '<p class="fd-summary">'+f.summary+'</p><div class="fd-card-foot">'+fundLink(f,'fundDetail','View class →')+'</div></article>');
  return '<h1 class="fd-sr-only">Funds</h1><div class="fd-shelf">'+cards.join('')+'</div>';
}
function fundDetail(f){
  return fundLink(null,'funds','← All funds','fd-back')+'<header class="fd-heading"><p class="fd-category">'+f.asset+'</p><h1>'+f.name+'</h1><p>'+f.share+' · '+f.isin+'</p></header>'+
    '<section class="fd-panel"><h2>Investment approach</h2><p>'+f.strategy+'</p><h3>Risk to your investment</h3><p>'+f.risks+'</p></section>'+
    '<section class="fd-panel"><h2>Share-class terms</h2>'+fundTerms([['Currency',f.currency],['ISIN',f.isin],['Share-class launch',f.launched],['Issuer’s published minimum',f.minimum]])+
    '<p>'+f.terms+'</p><p class="fd-note">From the '+f.issuer+' factsheet dated '+f.asOf+'.</p></section>'+
    '<section class="fd-panel"><h2>Enquire through DLS</h2><p>Confirm availability, eligibility, minimums, charges and dealing cutoffs with DLS for your account.</p><div class="fd-form-actions">'+
    fundLink(f,'fundReview','Preview subscription enquiry','fd-button')+fundLink(f,'fundAccess','Ask about this class','fd-secondary')+'</div></section>';
}
function fundDraftFor(f,view){
  const account=currentSecuritiesAccount().id;
  if(fundDraft?.id!==f.id||fundDraft.account!==account||fundDraft.view!==view){
    fundDraft={id:f.id,account,view,amount:'',topic:fundEnquiryTopics[0],prepared:false};
  }
  return fundDraft;
}
function fundReadAmount(value){
  const input=String(value).trim();
  if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(input))return null;
  const amount=Number(input.replaceAll(',',''));
  return Number.isSafeInteger(Math.round(amount*100))&&amount>0?amount:null;
}
function fundEnquirySubmit(event){
  event.preventDefault();
  const form=event.currentTarget,f=fundProduct(form.dataset.fund),view=form.dataset.view;
  if(!f||f.id!==fundSelected||route!==view||!['fundReview','fundAccess'].includes(view))return;
  const draft=fundDraftFor(f,view);
  if(form.dataset.account!==draft.account)return;
  if(view==='fundReview'){
    const amount=fundReadAmount(form.elements.amount.value);
    if(amount===null){
      document.getElementById('fd-error').textContent='Enter a positive amount with up to two decimal places.';
      form.elements.amount.setAttribute('aria-invalid','true');form.elements.amount.focus();return;
    }
    draft.amount=String(amount);
  }else{
    if(!fundEnquiryTopics.includes(form.elements.topic.value))return;
    draft.topic=form.elements.topic.value;
  }
  draft.prepared=true;render();document.getElementById('fd-enquiry-title')?.focus();
}
function fundRevise(){
  const f=fundProduct(fundSelected);
  if(!f||!['fundReview','fundAccess'].includes(route))return;
  fundDraftFor(f,route).prepared=false;render();document.getElementById(route==='fundReview'?'fd-amount':'fd-topic')?.focus();
}
function fundEnquiry(f,view){
  const subscription=view==='fundReview',d=fundDraftFor(f,view);
  const title=d.prepared?'Your enquiry preview':subscription?'Subscription enquiry':'Share-class enquiry';
  const head=fundLink(f,'fundDetail','← Class details','fd-back')+'<header class="fd-heading"><p class="fd-category">'+f.name+'</p><h1 id="fd-enquiry-title" tabindex="-1">'+title+'</h1><p>'+f.share+' · '+f.isin+'</p></header>';
  if(d.prepared){
    const row=subscription?['Proposed amount',f.currency+' '+Number(d.amount).toLocaleString('en-HK',{minimumFractionDigits:2,maximumFractionDigits:2})]:['Your question',d.topic];
    return head+'<section class="fd-panel">'+fundTerms([['Fund',f.name],row,['DLS availability and terms','Confirm with DLS']])+
      '<p class="fd-note">Local preview only. No enquiry or subscription order has been sent.</p></section><div class="fd-form-actions"><button type="button" class="fd-secondary" onclick="fundRevise()">Edit enquiry</button>'+
      fundLink(f,'fundDetail','Finish preview','fd-button')+'</div>';
  }
  const field=subscription?'<label class="fd-label" for="fd-amount">Proposed amount ('+f.currency+')</label><input id="fd-amount" name="amount" inputmode="decimal" autocomplete="off" maxlength="20" placeholder="Enter amount" value="'+esc(d.amount)+'" aria-describedby="fd-hint fd-error"><p id="fd-hint" class="fd-note">DLS will need to confirm the applicable minimum, fees and dealing price.</p><p id="fd-error" class="fd-error" role="alert"></p>':
    '<label class="fd-label" for="fd-topic">What would you like to check?</label><select id="fd-topic" name="topic">'+fundEnquiryTopics.map(t=>'<option'+(d.topic===t?' selected':'')+'>'+t+'</option>').join('')+'</select>';
  return head+'<form class="fd-panel" data-fund="'+f.id+'" data-view="'+view+'" data-account="'+esc(d.account)+'" onsubmit="fundEnquirySubmit(event)">'+field+
    '<button class="fd-button" type="submit">Preview enquiry</button><p class="fd-note">This demo prepares a local preview.</p></form>';
}
function fundScreen(view){
  const f=fundProduct(fundSelected);
  const content=view==='funds'||!f?fundOverview():view==='fundReview'||view==='fundAccess'?fundEnquiry(f,view):fundDetail(f);
  return '<section class="fd">'+content+'</section>';
}
function fundAgentRequest(message,context={}){
  const q=String(message||'').toLowerCase().trim();
  const named=fundShelf.filter(f=>f.match.test(q));
  const current=context?.type==='funds'?fundProduct(context.fundId):null;
  const compare=/\bcompar(?:e|ing|ison)|\bdifferen(?:t|ces?)\b|\bversus\b|\bvs\b/.test(q);
  const catalogue=/\b(?:compare|list|browse|show|available|which|what|these|three|the)\b[^.!?]*\bfunds\b|^(?:funds|fund catalogue|fund shelf)[?!.]*$/.test(q)&&!/\b(?:cash|wallet|card|account balance|transfer|deposit|withdraw|spend|trading funds|available funds)\b/.test(q);
  const inScope=named.length>0||catalogue||(context?.type==='funds'&&/\b(?:class|currency|isin|risk|fees?|charg\w*|minimum|dealing|distribut\w*|availab\w*|fund|income|compa\w*|yield|return|invest\w*|details|subscri\w*)\b/.test(q));
  if(!inScope)return null;
  if(named.length>1||(!named.length&&(compare||!current))){
    const rows=(named.length?named:fundShelf).map(f=>'<li><b>'+f.name+' · '+f.currency+'</b><br>'+f.summary+' '+f.focus+'.</li>').join('');
    return {body:'<ul>'+rows+'</ul><p>Open a share class to see its terms and prepare an enquiry.</p>',actions:['funds']};
  }
  const f=named[0]||current;
  let answer=f.strategy+' '+f.terms;
  if(/\brisk|\bsafe|\bloss|\bprotect/.test(q))answer=f.risks;
  else if(/\bminimum|\bmin\b/.test(q))answer='The '+f.issuer+' factsheet dated '+f.asOf+' gives a minimum of '+f.minimum+'. Confirm the applicable DLS account minimum before subscribing.';
  else if(/\bfees?|\bcharg|\beligib|\baccess|\bavailab|\bcutoff|\bcut-off|\bsubscri|\bbuy|\border/.test(q))answer='Confirm availability, eligibility, minimums, fees and dealing cutoffs with DLS. You can prepare a local enquiry from the class page.';
  else if(/\byield|\breturn|\binterest rate|\bprice|\bnav\b/.test(q))answer='This preview has no live net asset value, yield or projected return for this class. '+f.terms;
  return {body:'<p><b>'+f.name+'</b><br>'+f.share+' · '+f.currency+' · '+f.isin+'</p><p>'+answer+'</p>',actions:['fundDetail/'+f.id]};
}
