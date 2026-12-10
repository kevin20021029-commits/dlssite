// The sample term sheet is educational. This module has no account, ledger or network dependency.
const fcnTerms = {principal:9000, start:100, strike:90, call:105, coupon:45, months:3};
const fcnExamples = {
  call:{button:'Early call', title:'Cash repayment after month 2', prices:[96,106], text:'The second observation reaches the early-call level. The issuer repays the principal and the note stops paying coupons.'},
  cash:{button:'Cash at maturity', title:'Cash repayment at maturity', prices:[96,100,95], text:'Neither early observation reaches the call level. Stock A finishes above the strike, so the issuer repays the principal in cash.'},
  shares:{button:'Share delivery', title:'Shares worth less than the principal', prices:[96,92,70], text:'The note stays open until maturity. Stock A finishes below the strike, so the issuer delivers shares at the agreed strike price.'}
};
const fcnQuestions = {
  terms:['Full term sheet','Please provide the issuer, underlying asset, coupon schedule, observation dates, early-redemption conditions and settlement terms.'],
  risk:['Risk and eligibility','Please explain the issuer’s credit risk, potential principal loss, exit options and which eligibility checks apply.'],
  delivery:['Share delivery','Please explain when shares would be delivered, how the quantity is calculated and how any fractional shares would be settled.']
};
function fcnHK(n){return 'HK$'+n.toLocaleString('en-HK');}
function fcnBack(view,label){
  return '<button type="button" class="fcn-back" onclick="'+(view==="trade"?"go('trade')":"fcnShow('"+view+"')")+'">← '+label+'</button>';
}
function fcnRows(rows){
  return '<dl class="fcn-rows">'+rows.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+value+'</dd></div>').join('')+'</dl>';
}
function fcnOverview(){
  return `<section class="fcn-intro"><h1 id="fcn-title" tabindex="-1">Equity-linked fixed coupon note</h1>
      <p>The issuer pays a fixed coupon on scheduled dates while the note is outstanding. The linked stock’s price can determine when the note ends and whether you receive cash or shares.</p>
      <button type="button" class="fcn-primary" onclick="fcnShow('terms')">Explore example term sheet <span aria-hidden="true">→</span></button>
    </section>
    <section class="fcn-risks"><h2>What you could receive</h2>
      <ul><li><b>Cash repayment.</b> An early call ends future coupons. If the note runs to maturity, the final stock price determines settlement under its terms.</li>
      <li><b>Shares at a loss.</b> Shares delivered at the strike can be worth less than the money invested. A large fall can wipe out the principal.</li>
      <li><b>Issuer and exit risk.</b> Repayment and coupons depend on the issuer. Default can mean losing the entire investment. An early sale may be unavailable or may lock in a loss.</li></ul>
    </section>
    <details class="fcn-disclosure"><summary>About this example</summary><p>This educational preview uses fictional terms. A real issue has its own eligibility requirements, offering documents and pricing. DBS Private Bank describes its referenced product as intended for professional investors.</p><p>Product reference · DBS Private Bank’s equity-linked fixed coupon note overview.</p></details>`;
}
function fcnOutcome(key){
  const eg=fcnExamples[key], n=eg.prices.length, last=eg.prices[n-1], shares=fcnTerms.principal/fcnTerms.strike;
  const value=key==='shares'?shares*last:fcnTerms.principal, paid=n*fcnTerms.coupon, total=value+paid;
  const flow=eg.prices.map((price,i)=>'<li><small>Month '+(i+1)+'</small><b>'+fcnHK(price)+'</b></li>').join('');
  const settlement=key==='shares'?shares+' shares × '+fcnHK(last)+' = '+fcnHK(value):fcnHK(value)+' cash';
  const note=key==='shares'?'This example leaves you '+fcnHK(fcnTerms.principal-total)+' below your original principal after coupons. The shares can continue to fall.':key==='call'?'The final month’s coupon falls away when the issuer calls the note.':'All three monthly coupons are payable under this example.';
  return '<h3>'+eg.title+'</h3><p>'+eg.text+'</p><ol class="fcn-path" aria-label="Illustrative stock prices at each observation">'+flow+'</ol>'+
    fcnRows([['Settlement',settlement],['Coupons',n+' × '+fcnHK(fcnTerms.coupon)+' = '+fcnHK(paid)],['Settlement value plus coupons',fcnHK(total)]])+'<p class="fcn-footnote">'+note+'</p>';
}
function fcnScenarios(){
  return '<section class="fcn-scenarios"><h2>Compare outcomes</h2><div role="group" aria-label="Example outcomes" class="fcn-options">'+Object.entries(fcnExamples).map(([key,eg])=>'<button type="button" aria-controls="fcn-outcome" aria-pressed="'+(key==='call')+'" data-fcn-example="'+key+'" onclick="fcnChoose(this)">'+eg.button+'</button>').join('')+'</div><div id="fcn-outcome" class="fcn-outcome" aria-live="polite">'+fcnOutcome('call')+'</div></section>';
}
function fcnSheet(){
  return fcnBack('intro','Structured products')+`<header class="fcn-heading"><p>Fictional Hong Kong dollar example</p><h1 id="fcn-title" tabindex="-1">FCN term sheet</h1></header>
    <section class="fcn-terms"><h2>Stock A · Three-month note</h2>
      ${fcnRows([['Principal','HK$9,000'],['Starting stock price','HK$100'],['Fixed coupon','HK$45 per month while outstanding'],['Early call','At or above HK$105 at month 1 or 2'],['Final strike','HK$90 at month 3']])}
      <p class="fcn-footnote">At maturity, a final price at or above the strike returns cash. Below the strike, the principal converts to 100 shares. Only the scheduled observations count in this example.</p>
    </section>${fcnScenarios()}
    <footer class="fcn-foot"><p class="fcn-footnote">Illustrations assume the issuer makes every payment due and exclude fees and taxes.</p><button type="button" class="fcn-secondary" onclick="fcnShow('enquiry')">Prepare a demo enquiry <span aria-hidden="true">→</span></button></footer>`;
}
function fcnChoose(button){
  const key=button?.dataset.fcnExample, group=button?.parentElement, outcome=document.getElementById('fcn-outcome');
  if(!Object.hasOwn(fcnExamples,key)||!outcome||!group?.contains(button))return;
  for(const b of group.querySelectorAll('[data-fcn-example]'))b.setAttribute('aria-pressed',String(b===button));
  outcome.innerHTML=fcnOutcome(key);
}
function fcnEnquiry(){
  return fcnBack('terms','Example term sheet')+`<header class="fcn-heading"><h1 id="fcn-title" tabindex="-1">Prepare a demo enquiry</h1><p>Choose a question for a relationship manager. This preview stays on this screen.</p></header>
   <form class="fcn-terms fcn-form" onsubmit="event.preventDefault();fcnPrepare(this)">
     <label for="fcn-topic">What would you like to ask?</label><select id="fcn-topic" name="topic">${Object.entries(fcnQuestions).map(([key,q])=>'<option value="'+key+'">'+q[0]+'</option>').join('')}</select>
     <button type="submit" class="fcn-primary">Preview my question</button>
   </form><div id="fcn-message" role="status" aria-live="polite"></div>`;
}
function fcnPrepare(form){
  const key=form?.elements.topic.value, area=document.getElementById('fcn-message');
  if(!Object.hasOwn(fcnQuestions,key)||!area)return;
  area.innerHTML='<div class="fcn-outcome"><h2>Enquiry preview</h2><p>'+fcnQuestions[key][1]+'</p><small>Local draft · unsent</small></div>';
}
function fcnShow(view){
  const shell=document.getElementById('fcn-module');
  if(!shell||!['intro','terms','enquiry'].includes(view))return;
  shell.innerHTML=view==='terms'?fcnSheet():view==='enquiry'?fcnEnquiry():fcnOverview();
  const heading=document.getElementById('fcn-title');
  heading?.focus({preventScroll:true});
  shell.scrollIntoView({block:'start'});
}
function fcnScreen(){return '<div id="fcn-module" class="fcn-module">'+fcnOverview()+'</div>';}
