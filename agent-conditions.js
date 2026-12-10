// Read a single HK share-price condition. Activation and trade confirmation are separate user actions.
const agentConditionExample='If 1709 trades at HK$0.65 or below today, prepare a limit buy for 1,000 shares and let me review it.';
const agentConditionNumber='(?:\\d{1,3}(?:,\\d{3})+|\\d+)';
const agentConditionPrice='(?:(?:HK\\$|HKD|\\$)\\s*)?('+agentConditionNumber+'(?:\\.\\d{1,3})?)';
function agentNewTradeInstruction(opener){
  opener?.focus?.({preventScroll:true});
  ask('portfolio');
  const field=document.querySelector('#artiHost .nfarti-form input');
  if(field){field.value=agentConditionExample;field.focus({preventScroll:true});}
}
function agentConditionAnswer(text,followup){
  return {body:'<p>'+esc(text)+'</p>',actions:[],conditionPending:followup};
}
function agentConditionExplain(lead){
  return agentConditionAnswer(lead+' Try “If 1709 trades at HK$0.65 or below today, draft a limit buy for 1,000 shares.”',{restart:true});
}
function agentConditionQuote(value){
  return 'HK$'+Number(value).toLocaleString('en-HK',{minimumFractionDigits:2,maximumFractionDigits:3});
}
function agentConditionOpenTrade(button){
  if(!nfArti.open||button.dataset.account!==nfAgentAccount().id)return;
  closeArti();go('trade');
}
function agentConditionReview(button){
  const {account,plan}=button.dataset;
  if(!nfArti.open||account!==nfAgentAccount().id||!tradePlanReady(plan))return;
  const opener=nfArti.opener;
  closeArti();
  tradeReviewPlan(plan,opener?.isConnected?opener:document.activeElement);
}
function agentConditionActivate(button){
  const {account,plan}=button.dataset;
  if(!nfArti.open||account!==nfAgentAccount().id)return;
  const saved=tradePlanById(plan);
  if(saved?.status==='draft')tradePlanActivate(plan);
  nfArtiRefresh(false);
  nfArtiFocus('#nfArtiLatest button');
}
function agentConditionBody(id){
  const plan=tradePlanById(id),account=nfAgentAccount();
  if(!plan)return '<p>This instruction is unavailable in the selected account.</p>';
  const buy=plan.side==='Buy',quote=agentConditionQuote;
  const statuses={draft:'Review instruction',watching:'Watching',ready:'Draft ready for review',stopped:'Watch stopped',expired:'Watch expired',submitted:'Limit order submitted'};
  const attrs=' data-account="'+esc(account.id)+'" data-plan="'+esc(plan.id)+'"';
  let active='';
  if(plan.status==='draft')active='<button type="button"'+attrs+' onclick="agentConditionActivate(this)">Activate watch</button>';
  if(plan.status==='ready')active='<button type="button"'+attrs+' onclick="agentConditionReview(this)">Review limit draft</button>';
  const actions='<div class="nfarti-actions">'+active+'<button type="button" data-account="'+esc(account.id)+'" onclick="agentConditionOpenTrade(this)">Open Trade</button></div>';
  const row=(label,value)=>'<div><dt>'+esc(label)+'</dt><dd>'+esc(value)+'</dd></div>';
  return '<div class="nfarti-source" data-condition-card="'+esc(plan.id)+'" data-condition-status="'+esc(plan.status)+'"><div class="nfarti-tag">'+esc(statuses[plan.status]||'Instruction')+'</div><p><b>'+esc(STOCKS[plan.symbol].name)+' · '+esc(marketCode(plan.symbol))+'</b></p><dl class="nfarti-data">'+
    row('Account',account.label+' · '+account.id)+row('When price is',quote(plan.trigger)+(buy?' or below':' or above'))+
    row('Prepare',plan.side+' '+Number(plan.qty).toLocaleString('en-HK')+' shares · Limit '+quote(plan.limit))+
    row('Watch ends',limitTime(plan.expires))+(plan.matched?row('Matched replay',quote(plan.matched.price)+' · '+limitTime(plan.matched.at)):'')+'</dl><small>Demo market replay only. When the condition matches, review the draft in Trade and confirm the limit order separately.</small>'+actions+'</div>';
}
function agentRefreshConditionCards(){
  if(!nfArti.open)return;
  for(const card of document.querySelectorAll('#artiHost [data-condition-card]')){
    const id=card.dataset.conditionCard,plan=tradePlanById(id);
    if(!plan||card.dataset.conditionStatus===plan.status)continue;
    const hadFocus=card.contains(document.activeElement);
    card.insertAdjacentHTML('beforebegin',agentConditionBody(id));
    const updated=card.previousElementSibling;
    card.remove();
    if(hadFocus)updated.querySelector('button')?.focus({preventScroll:true});
  }
}
function agentConditionPrepare(fields){
  const error=tradePlanValidate(fields);
  if(error)return agentConditionExplain(error);
  const plan=tradePlanPrepare({...fields,source:orderDecisionSource(fields.symbol)});
  if(!plan)return agentConditionExplain('The demo could not prepare this instruction.');
  return {body:agentConditionBody(plan.id),actions:[],conditionPlan:plan.id};
}
function agentConditionRequest(message){
  const clean=String(message).trim().replace(/[.!?]+$/,'').replace(/^(?:please\s+|can you\s+|could you\s+)+/i,'');
  const prior=nfArti.turns.at(-1)?.a?.conditionPending;
  const conditional=/\b(?:if|when(?:ever)?|unless|conditional|trigger(?:s|ed)?|as soon as|once|until)\b/i.test(clean);
  const startWatch=/^watch\b/i.test(clean)&&/\b(?:at|above|below|hits?|reaches?|touches?)\b|[<>≤≥$]/i.test(clean);
  const trading=/\b(?:buy|sell|order|shares?|draft|trade|trades|watch|prepare)\b/i.test(clean);
  if(!startWatch&&!(conditional&&trading)){
    if(!prior)return null;
    if(/^(?:cancel|never ?mind|forget it)$/i.test(clean))return agentConditionAnswer('Instruction cancelled.');
    if(prior.missing==='qty'&&new RegExp('^'+agentConditionNumber+'(?:\\s+shares?)?$','i').test(clean)){
      return agentConditionPrepare({...prior.fields,qty:Number(clean.replace(/,/g,'').match(/^\d+/)[0]),request:orderDecisionMessages(prior.fields.request,message)});
    }
    if(/^(?:buy|sell|draft|prepare|\d|HK\$|\$)/i.test(clean)){
      return agentConditionExplain('Include the condition in the full instruction, or say “cancel” to start over.');
    }
    return null;
  }
  const prefix=/^(?:if|when|watch)\s+/i.exec(clean);
  let condition='',action='';
  if(prefix){
    const request=clean.slice(prefix[0].length);
    // Allow narrative shorthand between the quote and the requested draft.
    const cut=/\s*(?:[.,;]\s*|\s+then\s+|\s+)(?:if (?:it (?:gets|trades) there|that happens)\s*,?\s*)?(?=(?:then\s+)?(?:prepare|draft|create|buy|sell)\b)/i.exec(request);
    if(cut){condition=request.slice(0,cut.index);action=request.slice(cut.index+cut[0].length);}
  }else{
    const split=/\s+(?:if|when)\s+/i.exec(clean);
    if(split){action=clean.slice(0,split.index);condition=clean.slice(split.index+split[0].length);}
  }
  if(!condition||!action)return agentConditionExplain('Specify one HK stock, price threshold, buy or sell side, and quantity for today’s demo replay.');
  condition=condition.replace(/\s+(?:for\s+)?today$/i,'').trim();
  action=action.replace(/^(?:then\s+)?(?:(?:prepare|draft|create)\s+(?:me\s+)?(?:a\s+|an\s+)?)?/i,'')
    .replace(/\s+(?:and\s+(?:let me review (?:it|the draft)|ask me to (?:review|confirm) (?:it|the draft))|for (?:my )?review)$/i,'').trim();
  // Full-clause matching prevents dropping unsupported timing, price changes, or extra instructions.
  const actionMatch=new RegExp('^(?:limit\\s+)?(buy|sell)(?:\\s+order)?(?:\\s+(?:for|of))?(?:\\s+('+agentConditionNumber+')(?:\\s+shares?)?(?:\\s+(?:of|in)\\s+(.+?))?)?(?:\\s+at(?:\\s+(?:a\\s+)?limit(?:\\s+of)?)?\\s+'+agentConditionPrice+')?$','i').exec(action);
  if(!actionMatch)return agentConditionExplain('Use one buy or sell quantity in whole shares and a single limit price.');
  const [,verb,quantity,actionName,limitPrice]=actionMatch;
  const side=verb.toLowerCase()==='buy'?'Buy':'Sell';
  const triggers='trades? at or below|trades? at or above|is at or below|is at or above|at or below|at or above|trades? at|falls? to|drops? to|rises? to|climbs? to|is|hits?|reaches?|touches?|at|<=|>=|≤|≥';
  const matched=new RegExp('^(.+?)\\s+('+triggers+')\\s*'+agentConditionPrice+'(?:\\s+(?:or\\s+)?(below|above|lower|higher|less|more))?$','i').exec(condition);
  if(!matched)return agentConditionExplain('Specify a single inclusive trigger price in HKD, valid today.');
  const [,subject,triggerVerb,price,suffix]=matched;
  const named=actionName?nfAgentInstrument(actionName):null;
  const reference=/^(?:it|(?:the |its )?price)$/i.test(subject);
  const symbol=reference?named:nfAgentInstrument(subject);
  if(!symbol||marketIsUS(symbol)||actionName&&named!==symbol)return agentConditionExplain('Use one supported Hong Kong stock for both the trigger and the order.');
  const direction=triggerVerb+' '+(suffix||'');
  if(side==='Buy'&&/above|higher|more|rises?|climbs?|>=|≥/i.test(direction)||side==='Sell'&&/below|lower|less|falls?|drops?|<=|≤/i.test(direction)){
    return agentConditionExplain('This demo supports buying at or below a trigger and selling at or above a trigger.');
  }
  const number=text=>Number(text.replace(/,/g,''));
  const fields={symbol,side,trigger:number(price),limit:number(limitPrice||price),request:orderDecisionMessages([],message),requestedAt:new Date().toISOString()};
  if(!quantity)return agentConditionAnswer('How many whole shares of '+STOCKS[symbol].name+' should the conditional '+side.toLowerCase()+' draft include?',{missing:'qty',fields});
  return agentConditionPrepare({...fields,qty:number(quantity)});
}
