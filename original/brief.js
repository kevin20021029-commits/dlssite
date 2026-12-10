// Fictional issuer monitoring on this device. The user chooses each watch action.
const briefStages = {
  proposal: 'For you', watching: 'Watching BYD', updated: 'Demo update',
  stopped: 'Stopped', dismissed: 'Dismissed', quiet: 'Up to date'
};
const briefFiling = 'The board has authorized a feasibility review for a potential manufacturing facility in France. A site agreement has yet to be signed. The board has yet to commit capital or disclose a project budget.';
function briefQuantity(){ return Math.max(0,Number(S.holdings?.['1211'])||0); }
function briefRecord(kind){return {kind,time:new Date().toISOString(),qty:briefQuantity(),followedMei:(S.following||[]).includes('mei')};}
function briefState(){
  const accountId=currentSecuritiesAccount().id;
  let b=S.agentBrief;
  if(!b||b.accountId!==accountId||!Array.isArray(b.events)||!Object.hasOwn(briefStages,b.stage)){
    b={accountId,stage:'quiet',events:[],hasUpdate:false};
    S.agentBrief=b;
  }
  // Persist the first evidence once, when a relevant position exists.
  if(b.stage==='quiet' && briefQuantity()>0){
    b.stage='proposal'; b.events.push(briefRecord('proposal')); save();
  }
  // Suppress an unacted suggestion after the underlying shares have been sold.
  if(b.stage==='proposal' && briefQuantity()===0)return {...b,stage:'quiet'};
  return b;
}
function briefAct(expected,stage,kind,id){
  const b=briefState();
  if((id&&id!==b.accountId)||!expected.includes(b.stage))return false;
  b.stage=stage;b.events.push(briefRecord(kind));
  if(kind==='preview')b.hasUpdate=true;
  save();render();return true;
}
function briefWatch(id){return briefAct(['proposal'],'watching','watch',id);}
function briefDismiss(id){return briefAct(['proposal'],'dismissed','dismiss',id);}
function briefPreview(id){
  if(briefState().hasUpdate)return false;
  return briefAct(['watching'],'updated','preview',id);
}
function briefKeep(id){return briefAct(['updated'],'watching','keep',id);}
function briefStop(id){return briefAct(['watching','updated'],'stopped','stop',id);}
function briefRestore(id){
  if(!briefQuantity())return false;
  return briefAct(['stopped','dismissed'],'proposal','restore',id);
}
function briefEvidence(id){
  if(id&&briefState().accountId!==id)return;
  if(route!=='brief')go('brief');
  const el=document.getElementById('brief-document');if(!el)return;
  el.open=true;el.querySelector('summary')?.focus({preventScroll:true});
  el.scrollIntoView({block:'nearest'});
}
function briefAsk(id,withQuestion=true){
  const b=briefState();if(id&&id!==b.accountId)return;
  if(b.stage==='quiet'){ask('portfolio');return;}
  const briefStage=b.hasUpdate?'updated':b.stage==='watching'?'watching':'proposal';
  const question=['stopped','dismissed'].includes(b.stage)?'What did the evidence show?':b.hasUpdate?'What changed?':'What is confirmed?';
  ask({type:'brief',symbol:'1211',title:'BYD · Filing watch',briefStage,briefStatus:b.stage,accountId:b.accountId},withQuestion?question:undefined);
}
function briefButton(action,label,primary=false){
  const id=currentSecuritiesAccount().id;
  const handlers={watch:'briefWatch',preview:'briefPreview',keep:'briefKeep',stop:'briefStop',dismiss:'briefDismiss',restore:'briefRestore',evidence:'briefEvidence',ask:'briefAsk',details:"go('brief')",discussion:"openPost('byd','discussion')"};
  const call=handlers[action];return '<button type="button" class="'+(primary?'ab-primary':'ab-link')+'" data-brief-action="'+action+'" onclick="'+(call.includes('(')?call:call+"('"+id+"')")+'">'+label+'</button>';
}
function briefContent(b,detail){
  const q=briefQuantity();
  const follows=(S.following||[]).includes('mei');
  const rationale=follows?'Mei asked about the proposed French plant. The research note cites no signed site agreement.':'The research note on the proposed French plant cites no signed site agreement.';
  let title='',copy='',buttons='';
  switch(b.stage){
    case 'proposal':
      title='Watch for a BYD filing?';
      copy=rationale;
      buttons=briefButton('watch','Watch for a filing',true)+briefButton(detail?'discussion':'details',detail?'Mei’s discussion':'Why this?')+briefButton('dismiss','Dismiss');
      break;
    case 'watching':
      title='Watching BYD’s proposed French plant';
      copy=b.hasUpdate?'Your watch is active. The demo filing and your decision are saved below.':'I’ll look for a site agreement or investment amount. You can preview an example filing in this demo.';
      if(b.hasUpdate&&!detail)copy='Your watch is active. The demo filing is saved in your decision history.';
      buttons=(b.hasUpdate?briefButton('evidence','View demo filing',true):briefButton('preview','Preview filing update',true))+
        (detail?briefButton('stop','Stop watching'):briefButton('details','Manage watch'));
      break;
    case 'updated':
      title='Demo filing describes a BYD feasibility review';
      copy='In this simulated filing, the board approved a review. A signed site agreement and an investment amount are still open.';
      buttons=briefButton('evidence','Read demo filing',true)+(detail?briefButton('keep','Keep watching')+briefButton('stop','Stop watching'):briefButton('details','Review watch'));
      break;
    case 'dismissed':
    case 'stopped':
      title=b.stage==='dismissed'?'BYD suggestion dismissed':'BYD filing watch stopped';
      copy='You can revisit this idea from your decision history.';
      buttons=detail?(q?briefButton('restore','Reopen suggestion',true):'')+briefButton('ask',agentAskText()):briefButton('details','View decisions');
      break;
    default:
      title='Your account brief is up to date';
      copy='No new portfolio brief for this account.';
      buttons=briefButton('ask','Ask about my holdings',true)+(b.events.length&&!detail?briefButton('details','View decisions'):'');
  }
  return '<div class="ab-body"><h2 class="ab-title">'+title+'</h2><p class="ab-summary">'+copy+'</p><div class="ab-actions">'+buttons+'</div></div>';
}
// Home drafts and disclosure choices are local to this open tab and securities account.
const briefHomeDrafts=new Map();
const briefHomeExpanded=new Set();
function briefHomeInput(form){
  const id=form.dataset.account;
  if(id!==currentSecuritiesAccount().id)return;
  const value=form.elements.prompt.value;
  if(value)briefHomeDrafts.set(id,value);else briefHomeDrafts.delete(id);
  form.elements.send.disabled=!value.trim();
}
function briefHomeOpen(form){
  const accountId=form.dataset.account;
  const input=form.elements.prompt;
  if(accountId!==currentSecuritiesAccount().id||input.value)return;
  input.focus({preventScroll:true});
  ask({type:'portfolio',title:'Portfolio',accountId});
  nfArtiFocus('input[name="q"]');
}
function briefHomeSend(form,chip){
  const id=form.dataset.account;
  if(id!==currentSecuritiesAccount().id||chip?.isConnected===false)return;
  const input=form.elements.prompt;
  const message=(chip?chip.textContent:input.value).trim();
  if(!message)return;
  if(!chip){input.value='';briefHomeInput(form);}
  // The drawer returns focus to its opener. For a submitted form, that is the input.
  (chip||input).focus({preventScroll:true});
  ask({type:'portfolio',title:'Portfolio',accountId:id},message);
}
function briefHomeToggle(details){
  const id=details.dataset.account;
  if(!details.isConnected||id!==currentSecuritiesAccount().id)return;
  if(details.open)briefHomeExpanded.add(id);else briefHomeExpanded.delete(id);
}
function agentBrief(){
  const b=briefState(), account=currentSecuritiesAccount(),id=esc(account.id);
  const draft=briefHomeDrafts.get(account.id)||'';
  const context=b.stage==='quiet'?'Account brief':'BYD filing watch';
  const actions=['Summarize my portfolio','Draft research note','Buy stock','Sell stock','Set limit order','Add to watchlist']
    .map(label=>`<button type="button" class="ab-prompt" onclick="briefHomeSend(this.form,this)">${label}</button>`).join('');
  return `<section class="ab-card ab-home" data-stage="${b.stage}" aria-labelledby="ab-agent-name">
    <header class="ab-id"><span class="ab-orb" aria-hidden="true">${ic('arti')}</span><h2 id="ab-agent-name" class="ab-name" data-agent-name-label="home">${esc(agentHomeName())}</h2><span class="ab-account">${esc(account.label)}</span><button type="button" class="ab-all-actions" onclick="agentOpenActions(this)">All actions</button></header>
    <form class="ab-composer" data-account="${id}" autocomplete="off" onsubmit="event.preventDefault();briefHomeSend(this)">
      <div class="ab-field">
        <input type="text" ${agentAskAttributes()} name="prompt" enterkeyhint="send" maxlength="350" value="${esc(draft)}" placeholder="Ask or give a task" onclick="briefHomeOpen(this.form)" oninput="briefHomeInput(this.form)">
        <button type="submit" class="ab-send" name="send" ${draft.trim()?'':'disabled'}>Send</button>
      </div>
      <div class="ab-prompts" role="group" aria-label="Common agent actions">${actions}</div>
    </form>
    <div id="home-agent-attention" aria-live="polite">${homeTradeAttention()}</div>
    <details class="ab-home-brief" data-account="${id}" ontoggle="briefHomeToggle(this)" ${briefHomeExpanded.has(account.id)?'open':''}>
      <summary><span>${context}</span><span class="ab-status" data-stage="${b.stage}">${briefStages[b.stage]}</span></summary>
      ${briefContent(b,false)}
    </details>
  </section>`;
}
function briefEventCopy(e){
  switch(e.kind){
    case 'proposal':return [agentHomeName()+' found a question',e.followedMei?'You followed Mei when she raised the capital commitment question.':'The research note left the project budget open.'];
    case 'watch':return ['You started a filing watch','Watch for a signed agreement or disclosed project budget.'];
    case 'preview':return ['Demo filing received','A feasibility review was authorized. The site and budget remain unconfirmed.'];
    case 'keep':return ['You kept the watch active','Continue following evidence about the site and capital commitment.'];
    case 'stop':return ['You stopped watching','This filing watch is inactive.'];
    case 'dismiss':return ['You dismissed the suggestion','The original research is available in this account’s history.'];
    case 'restore':return ['You reopened the suggestion','Choose whether to start the filing watch again.'];
    default:return ['Account decision',''];
  }
}
function decisionScreen(){
  const b=briefState(),account=currentSecuritiesAccount();
  const historyRows=b.events.slice().reverse().map(e=>{
    const [title,text]=briefEventCopy(e),date=new Date(e.time);
    const stamp=Number.isNaN(date.getTime())?'':date.toLocaleString('en-HK',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
    return '<li class="ab-entry"><div class="ab-entry-head"><strong class="ab-entry-title">'+esc(title)+'</strong><time>'+esc(stamp)+'</time></div><p class="ab-entry-text">'+esc(text)+'</p></li>';
  }).join('');
  let evidence='';
  if(b.events.length){
    evidence='<section class="ab-evidence"><h2>Evidence</h2><details id="brief-document"><summary>'+(b.hasUpdate?'Demo issuer filing · feasibility review':'NeuralFin Research · initial demo note')+'</summary><p>'+esc(b.hasUpdate?briefFiling:originals.find(p=>p.id==='byd').source)+'</p></details>'+
      (b.hasUpdate?'<details><summary>NeuralFin Research · initial demo note</summary><p>'+esc(originals.find(p=>p.id==='byd').source)+'</p></details>':'')+
      '<div class="ab-actions">'+briefButton('discussion','Mei’s discussion')+briefButton('ask',agentAskText('about the evidence'))+'</div></section>';
  }
  return '<div class="ab-detail">'+homeBack()+heading(agentHomeName(),account.label+' account · '+account.id)+
    '<section class="ab-card" data-stage="'+b.stage+'"><div class="ab-head"><span class="ab-name">Filing watch</span><span class="ab-status" data-stage="'+b.stage+'">'+briefStages[b.stage]+'</span></div>'+briefContent(b,true)+'</section>'+
    evidence+'<section class="ab-history"><h2>Decision history</h2>'+(historyRows?'<ol>'+historyRows+'</ol>':'<p class="ab-empty">Your decisions for this account will appear here.</p>')+'</section></div>';
}
