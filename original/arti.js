// Fictional source and rule-based answers for the interactive demo.
const nfArti = {open:false, catalog:false, context:null, turns:[], evidence:false, opener:null};
const nfArtiEscape = value => String(value ?? '').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const nfArtiHKD = value => 'HK$' + Number(value || 0).toLocaleString('en-HK',{minimumFractionDigits:2,maximumFractionDigits:2});
function agentMark(){
  return '<img class="icon agent-mark" src="dls-emblem.svg" width="24" height="24" alt="" aria-hidden="true">';
}
const nfArtiPrompts = {
  research: ['Summarize the source', 'How much do I own?'],
  tickerDiscussion: ['Show replies', 'Show the quote'],
  quote: ['Show bid and ask', 'How much do I own?'],
  order: ['Show the quote', 'What is my buying power?'],
  index: [],
  brief: ['What is confirmed?', 'How much BYD do I own?'],
  watchlist: ['Which stocks do I own?', 'Which moved the most?'],
  wallet: ['What can I spend?', 'Preview a HK$600 card top-up'],
  funds: ['Compare funds'],
  structured: ['How does an FCN work?', 'What happens if the stock falls?'],
  portfolio: ['Summarize my portfolio today', 'Give me the important news'],
  general: ['Compare my positions', 'What can I spend?']
};
function nfContextIndex(id){
  return typeof pulseIndices!=='undefined'?pulseIndices.find(index=>index.id===id):null;
}
function nfArtiSuggestions(ctx){
  if(ctx.type==='index'){
    const index=nfContextIndex(ctx.indexId);
    return index?['How did '+index.short+' move?', 'Compare regional indices']:[];
  }
  const suggestions=[...nfArtiPrompts[ctx.type]];
  if((ctx.type==='quote'||ctx.type==='order')&&!marketIsUS(ctx.symbol)){
    suggestions.push(ctx.symbol==='01709'?NF_AGENT_EXAMPLE:'Buy 1 share of '+STOCKS[ctx.symbol].name);
  }
  return suggestions;
}
function nfArtiContext(raw) {
  const obj = raw && typeof raw === 'object' ? raw : {};
  const text = [typeof raw === 'string' ? raw : '',obj.type,obj.title,obj.label,obj.symbol].filter(Boolean).join(' ');
  if(obj.type==='brief'){
    if(obj.accountId!==nfAgentAccount().id)return {type:'portfolio',symbol:S.symbol,label:'Portfolio'};
    const briefStage=['proposal','watching','updated'].includes(obj.briefStage)?obj.briefStage:'proposal';
    const label={proposal:'BYD · Watch proposal',watching:'BYD · Filing watch',updated:'BYD · Filing update'}[briefStage];
    return {type:'brief',symbol:'1211',label,briefStage,briefStatus:obj.briefStatus,accountId:obj.accountId};
  }
  if(obj.type==='index'||(typeof raw==='string'&&/global pulse/i.test(text))){
    const selected=nfContextIndex(obj.indexId||(typeof pulseSelected!=='undefined'?pulseSelected:'hsi'));
    if(selected)return {type:'index',indexId:selected.id,symbol:null,label:selected.name+' · Global Pulse'};
    return {type:'general',symbol:S.symbol,label:'Your workspace'};
  }
  const keys=Object.keys(STOCKS);
  const inferred=keys.find(k=>new RegExp('(?:^|[^a-z0-9])'+k+'(?:$|[^a-z0-9])','i').test(text)||text.toLowerCase().includes(STOCKS[k].name.toLowerCase()));
  const symbol=Object.hasOwn(STOCKS,obj.symbol)?obj.symbol:inferred||S.symbol||'1211';
  if(obj.type==='funds'){
    const fund=typeof fundProduct==='function'?fundProduct(obj.fundId):null;
    return {type:'funds',symbol,fundId:fund?.id||'',label:fund?.name||'Funds'};
  }
  const type=Object.hasOwn(nfArtiPrompts,obj.type)?obj.type:
    /wallet|card|transfer|pay/i.test(text)?'wallet':/watchlist/i.test(text)?'watchlist':
    /portfolio|account|my holdings/i.test(text)?'portfolio':/research|article|story|post|france/i.test(text)?'research':
    /order|trade/i.test(text)?'order':/stock|quote/i.test(text)||inferred?'quote':'general';
  const label=obj.title||obj.label||({research:STOCKS[symbol].name+' · Research post',watchlist:'Your watchlist',wallet:'Wallet',portfolio:'Portfolio',general:'Your workspace',tickerDiscussion:STOCKS[symbol].name+' · Discussion',order:STOCKS[symbol].name+' · Order',quote:STOCKS[symbol].name+' · Quote'})[type];
  const postId=typeof obj.postId==='string'?obj.postId:type==='research'&&symbol==='1211'?'byd':'';
  return {type,symbol,label,postId};
}
function nfArtiPost(ctx){
  return ctx.type==='research'&&ctx.postId&&typeof news==='function'?news().find(p=>p.id===ctx.postId):null;
}
function nfEvidence(ctx){
  const p=nfArtiPost(ctx);
  return p?'<div class="nfarti-source"><b>'+nfArtiEscape(p.publisher)+' · Demo excerpt</b><p>'+nfArtiEscape(p.source)+'</p></div>':'';
}
// Keep up to eight local topic threads for the selected account. History stores text only.
function nfChatScope(context){
  if(context.type==='brief')return 'brief/'+context.briefStage;
  if(context.type==='index')return 'index/'+context.indexId;
  if(context.type==='tickerDiscussion')return 'discussion/'+context.symbol;
  if(context.type==='order')return 'order/'+context.symbol;
  if(context.type==='funds'&&context.fundId)return 'funds/'+context.fundId;
  return context.type==='research'?'research/'+(context.postId||context.symbol):context.type==='quote'?'quote/'+context.symbol:context.type;
}
function nfChatThreads(){
  return (Array.isArray(S.agentConversations)?S.agentConversations:[]).filter(t=>t&&t.account===nfAgentAccount().id&&Array.isArray(t.turns)).slice(0,8);
}
function nfChatText(html){
  const el=document.createElement('template');
  // Only newly generated demo UI is parsed here. Persisted history is always escaped text.
  el.innerHTML=String(html).replace(/<button\b[^>]*>[\s\S]*?<\/button>/gi,'').replace(/<\/dt>/gi, ' · ').replace(/<\/(?:p|dd|small|div|dl)>/gi,'\n');
  return el.content.textContent.replace(/\n[ \t]*\n+/g,'\n').trim().slice(0,2400);
}
function nfChatActionAllowed(action) {
  if(typeof action!=='string')return false;
  if(action.startsWith('newsHub/'))return ['portfolio','watchlist','all'].includes(action.slice(8));
  if(action.startsWith('newsTicker/'))return Object.hasOwn(STOCKS,action.slice(11));
  if(action.startsWith('fundDetail/'))return typeof fundProduct==='function'&&Boolean(fundProduct(action.slice(11)));
  return ['source','quote','wallet','account','columns','brief','watchlist','dailyNews','funds','structured'].includes(action)||
    (typeof action==='string'&&action.startsWith('quote/')&&Object.hasOwn(STOCKS,action.slice(6)));
}
function nfChatRemember(){
  const ctx=nfArti.context;if(!ctx||!nfArti.turns.length)return;
  if(securitiesBalanceVisible()||walletBalanceVisible())return;
  const thread={
    scope:nfChatScope(ctx), account:nfAgentAccount().id,
    context:{...ctx},
    turns:nfArti.turns.slice(-12).map(t=>({q:String(t.q).slice(0,350),text:t.a.discussion||t.a.newsBrief||t.a.conditionPlan||t.a.savedResearch||t.a.researchNote?'':t.text??nfChatText(t.a.body),discussion:t.a.discussion,newsBrief:t.a.newsBrief,savedResearch:t.a.savedResearch,researchNote:t.a.researchNote,conditionPlan:t.a.conditionPlan,conditionPending:t.a.conditionPending,actions:(t.a.actions||[]).filter(nfChatActionAllowed),watch:t.a.watch,watchPick:t.a.watchPick===true,edit:t.a.edit,bookPrompt:t.a.bookPrompt===true})),
    clarify:nfAgentClarify?{...nfAgentClarify}:null
  };
  S.agentConversations=[thread,...nfChatThreads().filter(t=>t.scope!==thread.scope)].slice(0,8);save();
}
function nfChatRestore(thread){
  nfAgentClarify=null;nfArti.turns=[];nfArti.evidence=false;
  if(!thread||thread.account!==nfAgentAccount().id)return;
  nfArti.turns=thread.turns.slice(-12).filter(t=>t&&typeof t.q==='string'&&typeof t.text==='string').map(t=>{
    if(typeof agentResearchNoteReply==='function'&&t.researchNote?.account===nfAgentAccount().id&&
       (t.researchNote.stage==='symbol'&&!t.researchNote.symbol||t.researchNote.stage==='draft'&&Object.hasOwn(STOCKS,t.researchNote.symbol))){
      return {q:t.q.slice(0,350),a:agentResearchNoteReply(t.researchNote.symbol||'')};
    }
    if(t.savedResearch&&['digest','changes','notify'].includes(t.savedResearch.mode)&&
       (!t.savedResearch.symbol||Object.hasOwn(STOCKS,t.savedResearch.symbol))){
      return {q:t.q.slice(0,350),a:savedResearchReply(t.savedResearch.mode,t.savedResearch.symbol||'')};
    }
    if(typeof t.conditionPlan==='string'&&typeof agentConditionBody==='function'){
      return {q:t.q.slice(0,350),a:{body:agentConditionBody(t.conditionPlan),actions:[],conditionPlan:t.conditionPlan}};
    }
    if(t.newsBrief&&['auto','portfolio','watchlist','all'].includes(t.newsBrief.requested)&&(!t.newsBrief.symbol||Object.hasOwn(STOCKS,t.newsBrief.symbol))){
      return {q:t.q.slice(0,350),a:agentNewsBrief(t.newsBrief.requested,t.newsBrief.symbol||'')};
    }
    if(t.discussion&&Object.hasOwn(STOCKS,t.discussion.symbol)&&['summary','replies'].includes(t.discussion.mode)){
      return {q:t.q.slice(0,350),a:agentTickerDiscussion(t.discussion.symbol,t.discussion.mode)};
    }
    const text=t.text.slice(0,2400);
    // Relabel the old built-in account switch reply without rewriting quotations or user messages.
    const displayText=text.replace(/^(You’re using the (?:Personal|Long-term) account\. Select (?:the (?:Personal|Long-term) account|another account) to use its balances, card and )ARTi( history\.)$/,'$1Agent$2');
    const actions=(Array.isArray(t.actions)?t.actions:[]).filter(nfChatActionAllowed);
    const edit=t.edit&&Object.hasOwn(STOCKS,t.edit.id)&&typeof t.edit.add==='boolean'?{id:t.edit.id,add:t.edit.add}:null;
    const prior=t.conditionPending;
    const conditionPending=prior?.missing==='qty'&&Object.hasOwn(STOCKS,prior.fields?.symbol)&&['Buy','Sell'].includes(prior.fields.side)&&Number.isFinite(prior.fields.trigger)&&Number.isFinite(prior.fields.limit)?
      {missing:'qty',fields:{symbol:prior.fields.symbol,side:prior.fields.side,trigger:prior.fields.trigger,limit:prior.fields.limit,request:orderDecisionMessages(prior.fields.request),requestedAt:prior.fields.requestedAt}}:prior?.restart?{restart:true}:undefined;
    return {q:t.q.slice(0,350),text,a:{conditionPending,body:'<p style="white-space:pre-line">'+nfArtiEscape(displayText)+'</p>',actions,watch:t.watch===true,watchPick:t.watch===true&&t.watchPick===true,edit,bookPrompt:t.bookPrompt===true}};
  });
  const c=thread.clarify;
  if(c&&(['Buy','Sell'].includes(c.side)||c.guided===true&&c.orderType==='limit'&&!c.side&&!c.id&&!c.qty)&&(!c.id||Object.hasOwn(STOCKS,c.id))&&(!c.qty||/^\d{1,8}$/.test(c.qty))&&(!c.orderType||['market','limit','vwap'].includes(c.orderType))&&
     (c.limitPrice==null||Number.isFinite(c.limitPrice)&&c.limitPrice>0&&c.limitPrice<=999999.999)&&
     (c.window==null||[15,30,60,120].includes(c.window))){
    nfAgentClarify={side:c.side,id:c.id,qty:c.qty,orderType:c.orderType,limitPrice:c.limitPrice,window:c.window,guided:c.guided===true,request:orderDecisionMessages(c.request),requestedAt:c.requestedAt};
  }
}
function nfChatResume(index){
  const thread=nfChatThreads()[index],ctx=thread?.context;
  if(!ctx||!Object.hasOwn(nfArtiPrompts,ctx.type))return;
  if(ctx.type==='index'?!nfContextIndex(ctx.indexId):!Object.hasOwn(STOCKS,ctx.symbol))return;
  if(ctx.type==='brief'&&ctx.accountId!==nfAgentAccount().id)return;
  nfArti.context=nfArtiContext({...ctx,label:String(ctx.label||'Your workspace').slice(0,120)});
  nfChatRestore(thread);nfArtiRefresh();
}
function nfChatHistory(){
  const rows=nfChatThreads();if(!rows.length)return '';
  return '<details class="nfarti-history"><summary>Recent conversations ('+rows.length+')</summary><div class="nfarti-actions">'+rows.map((t,i)=>'<button type="button" onclick="nfChatResume('+i+')">'+nfArtiEscape(t.context?.label||'Previous conversation')+' · '+nfArtiEscape(String(t.turns.at(-1)?.q||'').slice(0,45))+'</button>').join('')+'</div></details>';
}

function ask(context, question) {
  nfArti.catalog=false;
  nfAgentClarify=null;
  nfArti.opener = document.activeElement;
  nfArti.context = nfArtiContext(context);
  nfArti.open = true;
  nfChatRestore(nfChatThreads().find(t=>t.scope===nfChatScope(nfArti.context)));
  if (typeof question === 'string' && question.trim()) {const q=question.trim().slice(0,350);nfArti.turns.push({q,a:nfArtiAnswer(q)});nfChatRemember();}
  nfArtiRefresh();
  const latest=nfArti.turns.at(-1)?.a;
  nfArtiFocus(nfAgentClarify||latest?.conditionPending||latest?.watchPick||latest?.bookPrompt||latest?.researchNote?.stage==='symbol'?'input':'.nfarti-close');
}
function nfArtiFocus(selector) {
  document.querySelector('#artiHost '+selector)?.focus({preventScroll:true});
}
function closeArti() {
  nfArti.catalog=false;
  nfArti.open = false; nfArtiRefresh();
  if (nfArti.opener?.isConnected) nfArti.opener.focus({preventScroll:true});
}
function nfArtiRefresh(scroll=true) {
  const host=document.getElementById('artiHost');
  if(host) host.innerHTML=artiMarkup(); else if(typeof render==='function') render();
  if(scroll) requestAnimationFrame(()=>{const d=document.getElementById('nfArtiScroll');if(d)d.scrollTop=nfArti.catalog?0:d.scrollHeight;});
}
function nfArtiSubmit(q) {
  if(!q?.trim()) return;
  nfArti.catalog=false;
  nfArti.evidence=false;
  q=q.trim().slice(0,350);
  nfArti.turns.push({q,a:nfArtiAnswer(q)});nfChatRemember();
  nfArtiRefresh();nfArtiFocus('input');
}
function nfArtiPositions() {
  return Object.entries(S.holdings || {}).filter(([k,v])=>Number(v)>0 && STOCKS[k]).map(([k,qty])=>{
    const value=Number(qty)*Number(STOCKS[k].price)*(marketIsUS(k)?7.8:1);
    return {k,qty,value,name:STOCKS[k].name};
  }).sort((a,b)=>b.value-a.value);
}
function nfWatchBody(edit, interactive=false, pick=false) {
  const active=nfAgentAccount(), listed=(S.list||[]).filter(k=>Object.hasOwn(STOCKS,k));
  const button=(id,add)=>'<button type="button" onclick="nfArtiEditWatch(\''+active.id+'\',\''+id+'\','+add+')">'+(add?'Add ':'Remove ')+nfArtiEscape(STOCKS[id].name)+'</button>';
  if(pick){
    const choices=Object.keys(STOCKS).filter(k=>!listed.includes(k));
    const items=choices.map(k=>'<button type="button" onclick="nfArtiGuidedChoice(\''+active.id+'\',\'watch\',\''+k+'\')">'+nfArtiEscape(STOCKS[k].name)+' · '+marketCode(k)+'</button>').join('');
    return '<p>Which stock would you like to add to your '+nfArtiEscape(active.label)+' watchlist? Enter its ticker or company name.</p>'+(interactive&&items?'<details class="nfarti-history"><summary>Choose a stock</summary><div class="nfarti-actions">'+items+'</div></details>':'');
  }
  if(edit){
    const {id,add}=edit, name=nfArtiEscape(STOCKS[id].name), member=listed.includes(id);
    if(member===add)return '<p>'+name+(member?' is already on':' is not on')+' your '+nfArtiEscape(active.label)+' watchlist.</p>';
    return '<p>'+(add?'Add ':'Remove ')+'<b>'+name+' · '+marketCode(id)+'</b> '+(add?'to':'from')+' your '+nfArtiEscape(active.label)+' watchlist?</p>'+(interactive?'<div class="nfarti-actions">'+button(id,add)+'</div>':'');
  }
  const noun=listed.length===1?'stock':'stocks';
  const summary='<p>Your '+nfArtiEscape(active.label)+' watchlist has <b>'+listed.length+' '+noun+'</b>.</p>';
  const rows='<dl class="nfarti-data">'+listed.map(k=>'<div><dt>'+nfArtiEscape(STOCKS[k].name)+' · '+marketCode(k)+'</dt><dd>'+marketSign(STOCKS[k].change)+'</dd></div>').join('')+'</dl>';
  if(!interactive)return summary+rows;
  const group=(label,ids,add)=>ids.length?'<details class="nfarti-history"><summary>'+label+'</summary><div class="nfarti-actions">'+ids.map(k=>button(k,add)).join('')+'</div></details>':'';
  return summary+rows+group('Add a stock',Object.keys(STOCKS).filter(k=>!listed.includes(k)),true)+group('Remove a stock',listed,false);
}
function nfWatchAnswer(edit=null,pick=false) {
  return {body:nfWatchBody(edit,false,pick),actions:['watchlist'],watch:true,watchPick:pick,edit};
}
function nfArtiGuidedChoice(account,kind,value){
  if(!nfArti.open||account!==nfAgentAccount().id)return;
  if(kind==='watch'&&nfArti.turns.at(-1)?.a.watchPick&&Object.hasOwn(STOCKS,value))nfArtiSubmit(value);
  if(kind==='side'&&nfAgentClarify?.guided&&!nfAgentClarify.side&&['Buy','Sell'].includes(value))nfArtiSubmit(value);
}
function nfArtiEditWatch(account,id,add) {
  if(!nfArti.open||account!==nfAgentAccount().id||!Object.hasOwn(STOCKS,id)||typeof add!=='boolean')return;
  const turn=nfArti.turns.at(-1);
  if(!turn?.a.watch||turn.a.watchPick||turn.a.edit&&(turn.a.edit.id!==id||turn.a.edit.add!==add))return;
  if(S.list.includes(id)!==add)marketToggle(id);
  turn.a=nfWatchAnswer();delete turn.text;nfChatRemember();nfArtiRefresh();nfArtiFocus('#nfArtiLatest summary');
}
function nfArtiWatchRequest(q,ctx) {
  const list=/\bwatch\s?list\b/.test(q);
  const editState=nfArti.turns.at(-1)?.a.watch||ctx.type==='watchlist';
  const command=q.trim().replace(/[.!?]+$/,'').replace(/^(?:(?:please|can you|could you|i want to)\s+)*/,'');
  if(/^add\s+(?:(?:this|this stock|a stock)\s+)?to\s+(?:(?:my|the)\s+)?watch\s?list$/.test(command)){
    const id=nfAgentContextStock();
    return id?nfWatchAnswer({id,add:true}):nfWatchAnswer(null,true);
  }
  if(nfArti.turns.at(-1)?.a.watchPick){
    if(/^(?:cancel|forget it|never mind)$/.test(command))return {body:'<p>Watchlist request cancelled.</p>',actions:[]};
    const id=nfAgentInstrument(command.replace(/^(?:ticker(?: is)?|stock code(?: is)?)\s+/,''));
    if(id)return nfWatchAnswer({id,add:true});
    if(/^[\w. -]{1,35}$/.test(command)&&! /^(?:add|remove|delete|drop|buy|sell|set|draft|show|what|how|open|view|manage|give|summari[sz]e|compare|watch|place|prepare|help|check)\b/i.test(command))return nfWatchAnswer(null,true);
  }
  const edit=command.match(/^(add|remove|delete|drop)\s+(.+)$/);
  if(edit&&(list||editState)&&!(/\b(card|cash|wallet)\b/.test(q))){
    const target=edit[2].replace(/\s+(?:to|from|on|off)\s+(?:(?:my|the)\s+)?watch\s?list$/,'').trim();
    const id=nfAgentInstrument(target);
    if(id)return nfWatchAnswer({id,add:edit[1]==='add'});
    return nfWatchAnswer();
  }
  if((list&&!/which of|\bown\b|held|\bhold(?:ings)?\b|move|gainer|loser|biggest|rank|compar/.test(q))||/what (?:stocks )?am i watching|(?:edit|manage|show|open|view) (?:my )?watched stocks/.test(q))return nfWatchAnswer();
  return null;
}
function nfArtiAnswer(msg) {
  const q=msg.toLowerCase(),ctx=nfArti.context;
  const shortcut=nfAgentOrderShortcut(msg);
  if(shortcut)return shortcut;
  const productReply=(typeof fundAgentRequest==='function'&&fundAgentRequest(msg,ctx))||agentStructuredRequest(msg,ctx);
  if(productReply){nfAgentClarify=null;return productReply;}
  if(/^add to (?:my )?watch\s?list[.!?]*$/.test(q)){
    nfAgentClarify=null;return nfArtiWatchRequest(q,ctx);
  }
  const socialDraft=/^(?:(?:please|can you|could you|help me|i want to|i’d like to|i'd like to)\s+)*(?:(?:draft|write|compose|create|prepare|make|leave|add|publish|send|start)\s+(?:me\s+)?(?:an?\s+|my\s+)?(?:community\s+|research\s+)?(?:post|note|reply|comment)\b|(?:reply|comment)\s+(?:to|on)\b)/i.test(msg.trim());
  const crossApp=socialDraft?agentCommunityRequest(msg):
    (typeof agentSavedResearchRequest==='function'&&agentSavedResearchRequest(msg))||(typeof agentConditionRequest==='function'&&agentConditionRequest(msg))||nfAgentBookRequest(msg)||agentOrderGuideRequest(msg)||agentGeneralRequest(msg)||agentRewardsRequest(msg)||agentMoneyRequest(msg)||agentCommunityRequest(msg);
  if(crossApp){nfAgentClarify=null;return crossApp;}
  const watchResult=nfArtiWatchRequest(q,ctx);
  if(watchResult){nfAgentClarify=null;return watchResult;}
  const orderResult=nfAgentCommand(msg);
  if(orderResult) return orderResult;
  const result=(body,actions=[])=>({body,actions});
  const rows=items=>'<dl class="nfarti-data">'+items.map(([k,v])=>'<div><dt>'+nfArtiEscape(k)+'</dt><dd>'+nfArtiEscape(v)+'</dd></div>').join('')+'</dl>';
  const portfolio=nfArtiPositions(),portfolioValue=portfolio.reduce((s,p)=>s+p.value,Number(S.cash)||0);
  const pct=value=>portfolioValue>0?(value*100/portfolioValue).toFixed(1)+'%':'0%';
  if(ctx.type==='brief'&&/chang|confirm|evidence|filing|source|watch|budget|sign|review|plant|capital|facility|what happened/.test(q)&&!/own|holding|position|shares/.test(q)){
    const current=S.agentBrief?.accountId===nfAgentAccount().id?S.agentBrief:null;
    const status=current?.stage||ctx.briefStatus||ctx.briefStage;
    const allowed={watching:'You are watching for a disclosure in this demo.',stopped:'You stopped this watch.',dismissed:'You dismissed this suggestion.',proposal:'You can start a watch from your brief.'};
    const statusNote=allowed[status]?'<p>'+allowed[status]+'</p>':'';
    if(current?.hasUpdate||ctx.briefStage==='updated')return result('<p>In this simulated update, the issuer says its board authorized a feasibility review for a potential French facility. It discloses no binding site agreement, committed investment or budget.</p>'+statusNote,['brief']);
    return result('<p>The demo research note describes a possible French plant. It identifies no confirmed site agreement or capital budget.</p>'+statusNote,['brief']);
  }
  if(ctx.type==='index'){
    const selected=nfContextIndex(ctx.indexId);
    if(selected&&/region|compar|peer|strongest|weakest/.test(q)){
      const region=pulseIndices.filter(i=>i.region===selected.region).sort((a,b)=>b.change-a.change);
      const rank=region.findIndex(i=>i.id===selected.id)+1;
      return result('<p>'+nfArtiEscape(selected.short)+' ranks '+rank+' of '+region.length+' in '+nfArtiEscape(selected.region)+' by day change in this snapshot.</p>'+rows(region.map(i=>[i.name,pulseValue(i.change)])));
    }
    if(selected&&/index|move|pulse|session|market|day|benchmark/.test(q)){
      return result('<p>'+nfArtiEscape(selected.name)+' '+(selected.change<0?'fell':selected.change>0?'rose':'was flat at')+' <b>'+Math.abs(selected.change).toFixed(2)+'%</b> in the demo session.</p>'+rows([['Financial centre',selected.city],['Region',selected.region]]));
    }
  }
  const hkSymbol=q.match(/(?:^|[^a-z0-9])(\d{1,5})(?:\.hk)?(?:$|[^a-z0-9])/i)?.[1];
  const mentioned=(hkSymbol&&nfAgentInstrument(hkSymbol))||Object.keys(STOCKS).find(k=>
    new RegExp('\\b(?:'+k+'|'+STOCKS[k].name+')\\b','i').test(q));
  const quoteId=mentioned||(['quote','order','tickerDiscussion'].includes(ctx.type)?ctx.symbol:null);
  if(quoteId&&/\b(?:quote|price|move[sd]?|trading at)\b/.test(q)&&!/watch\s?list|\b(?:portfolio|holdings) value\b/.test(q)){
    const stock=STOCKS[quoteId];
    return result('<p>'+nfArtiEscape(stock.name)+' is quoted at <b>'+nfArtiEscape(marketAmount(quoteId,stock.price))+'</b> in this demo.</p>'+rows([['Symbol',marketCode(quoteId)],['Day change',marketSign(stock.change)],['Exchange',stock.exchange]]),[quoteId===ctx.symbol?'quote':'quote/'+quoteId]);
  }
  if(/buying power|cash to (invest|trade)/.test(q)){
    if(!securitiesBalanceVisible())return agentTradingAccountReply();
    if(balancesHidden())return agentHiddenBalanceReply();
    return result('<p>You have <b>'+nfArtiHKD(nfAvailableCash())+'</b> in securities cash available for demo orders.</p>',['account']);
  }
  if((ctx.type==='watchlist'||/watch\s?list/.test(q))&&/move|gainer|loser|biggest/.test(q)){
    const listed=(S.list||[]).filter(k=>Object.hasOwn(STOCKS,k)).sort((a,b)=>Math.abs(STOCKS[b].change)-Math.abs(STOCKS[a].change));
    return result(listed.length?'<p>Watchlist stocks ranked by the size of their daily move.</p>'+rows(listed.map(k=>[STOCKS[k].name,marketSign(STOCKS[k].change)])):'<p>Add a stock to your watchlist to compare daily moves.</p>');
  }
  if (ctx.type==='research' && /source|passage|confirm|plant|france|filing|evidence|capital|site|article|summari[sz]e|post|waymo|rollout/.test(q)) {
    const p=nfArtiPost(ctx);
    if(!p)return result('<p>There is no source attached to this demo conversation.</p>',['quote']);
    if(p.id==='byd')return result('<p>The sample article describes a possible French production site. It cites no signed agreement, approved investment or opening date.</p><p>Mei’s question about committed capital remains open.</p>',['source','quote']);
    if(p.id==='waymo')return result('<p>The JurnWall cover describes rollout challenges. It gives no cost per ride or city-level margins, so this source alone cannot establish profitability.</p>',['source','quote']);
    return result('<p>'+nfArtiEscape(p.source)+'</p>',['source','quote']);
  }
  if (/add|transfer|top.?up|fund/.test(q) && /\d/.test(q) && /card|wallet|spend|top.?up|transfer/.test(q)) {
    const amount=Number(q.match(/(?:hk\$|hkd|\$)?\s*(\d[\d,]*(?:\.\d+)?)/i)?.[1].replace(/,/g,''));
    if (!Number.isFinite(amount)||amount<=0) return result('<p>Enter a positive HK dollar amount for the example.</p>');
    if(amount>nfAvailableCash()) return result('<p>This exceeds your transferable securities cash. Choose a smaller amount in Wallet or check the balance in Trading Account.</p>',['wallet','account']);
    return result('<p>A transfer of <b>'+nfArtiHKD(amount)+'</b> would move cash from your trading account onto your card.</p><small>Review and confirm in Wallet.</small>',['wallet']);
  }
  if (/spend|card|wallet|transfer|cash available|transferable|buying power/.test(q)) {
    if(/cash available|transferable|buying power/.test(q))return agentTradingAccountReply();
    if(!walletBalanceVisible())return result('<p>Open Wallet to see your card balance and payment activity.</p>',['wallet']);
    if(balancesHidden())return agentHiddenBalanceReply();
    return result('<p>Your demo card has <b>'+nfArtiHKD(S.card)+'</b> available. '+(S.frozen?'The card is frozen. Unfreeze it before making a payment.':'Eligible securities cash can be moved to the card when needed.')+'</p>'+rows([['Crypto wallet',Number(S.usdc||0).toLocaleString('en-HK')+' USDC']]),['wallet']);
  }
  if (/watch\s?list|which of these/.test(q)||(ctx.type==='watchlist'&&/which stocks do i own/.test(q))) {
    if(!securitiesBalanceVisible())return agentTradingAccountReply();
    if(balancesHidden())return agentHiddenBalanceReply();
    const listed=new Set((S.list||[]).map(String));
    const owned=portfolio.filter(p=>listed.has(p.k));
    return result(owned.length?'<p>You hold '+owned.length+' '+(owned.length===1?'stock':'stocks')+' from this watchlist.</p>'+rows(owned.map(p=>[p.name,Number(p.qty).toLocaleString()+' shares · '+pct(p.value)])):'<p>You currently have no holdings among the stocks on this watchlist.</p>',['watchlist']);
  }
  if (/compar|position size|weight|allocation|portfolio|exposure|my (?:holdings|positions|stocks)|(?:what|which) (?:stocks |shares )?do i (?:own|hold)\b/.test(q)) {
    if(!securitiesBalanceVisible())return agentTradingAccountReply();
    if(balancesHidden())return agentHiddenBalanceReply();
    return result('<p>Position weights use your demo securities cash and holdings.</p>'+rows([...portfolio.map(p=>[p.name,nfArtiHKD(p.value)+' · '+pct(p.value)]),['Cash',nfArtiHKD(S.cash)+' · '+pct(S.cash)]])+(portfolio.some(p=>marketIsUS(p.k))?'<small>Demo US dollar conversion at HK$7.80.</small>':''),['account']);
  }
  if (/own|holding|position|shares/.test(q)) {
    if(!securitiesBalanceVisible())return agentTradingAccountReply();
    if(balancesHidden())return agentHiddenBalanceReply();
    if(ctx.type==='index'&&!Object.keys(STOCKS).some(k=>q.includes(STOCKS[k].name.toLowerCase())||q.includes(k.toLowerCase()))){
      return result('<p>This benchmark tracks a market. Your individual positions appear in your portfolio.</p>',['account']);
    }
    const key=mentioned||ctx.symbol;
    const name=STOCKS[key]?.name || 'this stock', position=portfolio.find(p=>p.k===key);
    return result(position?'<p>You hold <b>'+nfArtiEscape(position.qty)+' shares of '+nfArtiEscape(name)+'</b>.</p>'+rows([['Position value',nfArtiHKD(position.value)],['Portfolio weight',pct(position.value)]]):'<p>You currently hold <b>0 shares</b> of '+nfArtiEscape(name)+'.</p>',['account']);
  }
  return agentCapabilityReply();
}
function nfArtiAct(action) {
  const key=nfArti.context.symbol;
  if(action==='source'){nfArti.evidence=!nfArti.evidence;if(nfArti.evidence&&nfArtiPost(nfArti.context)&&typeof questTrack==='function') questTrack('source',nfArti.context.postId);nfArtiRefresh();return;}
  if(action==='dailyNews'){nfArtiSubmit('Give me the important news');return;}
  if(nfChatActionAllowed(action)&&action.startsWith('newsHub/')){openMarketNews(action.slice(8));return;}
  if(nfChatActionAllowed(action)&&action.startsWith('newsTicker/')){closeArti();openQuote(action.slice(11),'news');return;}
  closeArti();
  if(action==='funds'||action==='structured'){go(action);return;}
  if(action.startsWith('fundDetail/')&&nfChatActionAllowed(action)){fundOpen(action.slice(11));return;}
  if(action==='brief'||action==='watchlist'){go(action);return;}
  if(action==='quote'){openQuote(key);return;}
  if(typeof action==='string'&&action.startsWith('quote/')&&nfChatActionAllowed(action)){openQuote(action.slice(6));return;}
  go(action==='wallet'?'wallet':'tradingAccount');
}
function artiMarkup() {
  if(!nfArti.open || !nfArti.context) return '';
  const ctx=nfArti.context, conditionPending=nfArti.turns.at(-1)?.a.conditionPending;
  const lastAnswer=nfArti.turns.at(-1)?.a;
  const pending=Boolean(nfAgentClarify||conditionPending||lastAnswer?.watchPick||lastAnswer?.researchNote?.stage==='symbol'), quantity=conditionPending?.missing==='qty'||(nfAgentClarify?.id&&!nfAgentClarify.qty);
  const suggestions=pending||nfArti.turns.at(-1)?.a.watch?[]:nfArtiSuggestions(ctx);
  const buttons=items=>'<div class="nfarti-actions">'+items.map(a=>'<button type="button" onclick="nfArtiAct(\''+a+'\')">'+({dailyNews:'Give me the important news',newsHub:'View Markets News',newsTicker:'View ticker news',watchlist:'View watchlist',brief:'View filing watch',source:'View source passage',quote:'Open stock quote',columns:'Show positions in watchlist',account:'View portfolio',wallet:'Open wallet',funds:'View funds',fundDetail:'View fund details',structured:'Open fixed coupon notes'})[a.split('/')[0]]+'</button>').join('')+'</div>';
  const displayName=nfArtiEscape(typeof agentDisplayName==='function'?agentDisplayName():'Agent');
  const turns=nfArti.turns.map((t,i)=>{
    const last=i===nfArti.turns.length-1;
    const body=t.a.conditionPlan?agentConditionBody(t.a.conditionPlan):last&&t.a.watch?nfWatchBody(t.a.edit,true,t.a.watchPick):t.a.body;
    const sideChoices=last&&nfAgentClarify?.guided&&!nfAgentClarify.side?'<div class="nfarti-actions">'+['Buy','Sell'].map(side=>'<button type="button" onclick="nfArtiGuidedChoice(\''+nfAgentAccount().id+'\',\'side\',\''+side+'\')">'+side+'</button>').join('')+'</div>':'';
    return '<div class="nfarti-q">'+nfArtiEscape(t.q)+'</div><div class="nfarti-answer"'+(last?' id="nfArtiLatest"':'')+'><div class="nfarti-tag">'+agentMark()+displayName+'</div>'+body+sideChoices+(t.a.actions.length?buttons(t.a.actions):'')+'</div>';
  }).join('');
  const entry=nfArti.catalog?'Ask a question':quantity?'Number of shares':pending?'Reply to '+displayName:'Ask a question';
  const catalogToggle=nfArti.catalog?'<button type="button" class="agent-menu" aria-label="Back to chat" onclick="agentBackToChat()">Chat</button>':'<button type="button" class="agent-menu" onclick="agentOpenActions(this)">All actions</button>';
  return `<div class="nfarti-shade" onclick="closeArti()"></div><section class="nfarti-drawer" role="dialog" aria-modal="true" aria-labelledby="nfArtiDialogTitle" aria-describedby="nfArtiDialogAccount"><div class="nfarti-grip"></div><header class="nfarti-head"><div class="agent-chat-identity"><span class="agent-chat-mark">${agentMark()}</span><div><div id="nfArtiDialogTitle" class="nfarti-title">Ask ${displayName}</div><div id="nfArtiDialogAccount" class="nfarti-meta">${nfArtiEscape(nfAgentAccount().name+' · '+nfAgentAccount().label+' · '+nfAgentAccount().id)}</div></div></div><div class="agent-tools">${typeof agentNameButton==='function'?agentNameButton():''}${catalogToggle}<button type="button" class="nfarti-close" aria-label="Close ${displayName}" onclick="closeArti()">✕</button></div></header><div class="nfarti-scroll" id="nfArtiScroll">${nfArti.catalog?agentCatalogHTML():`<span class="nfarti-chip">${nfArtiEscape(ctx.label)}</span>${turns||'<div class="nfarti-start">What would you like to do?</div>'}${nfArti.evidence?nfEvidence(ctx):''}<div class="nfarti-prompts">${suggestions.filter(q=>!nfArti.turns.some(t=>t.q===q)&&!(q==='Give me the important news'&&nfArti.turns.at(-1)?.a.actions?.includes('dailyNews'))).map(q=>'<button type="button" data-prompt="'+nfArtiEscape(q)+'" onclick="nfArtiSubmit(this.dataset.prompt)">'+nfArtiEscape(q)+'</button>').join('')}</div>${pending?'<div class="nfarti-actions"><button type="button" onclick="nfArtiSubmit(\'Cancel\')">Cancel request</button></div>':nfAgentHistory()+nfChatHistory()}`}</div><div class="nfarti-footer"><form class="nfarti-form" onsubmit="event.preventDefault();nfArtiSubmit(this.elements.q.value)"><input aria-label="${entry}" ${pending&&!nfArti.catalog?'aria-describedby="nfArtiLatest"':''} ${quantity&&!nfArti.catalog?'inputmode="numeric"':''} name="q" autocomplete="off" maxlength="350" placeholder="${quantity&&!nfArti.catalog?'Enter number of shares…':pending&&!nfArti.catalog?'Type your reply…':'Type a question or task…'}"><button type="submit">Send</button></form><div class="nfarti-disclosure">Account agent demo · illustrative prices · local history</div></div></section>`;
}
document.addEventListener('keydown',e=>{
  if(!nfArti.open) return;
  if(e.key==='Escape'){e.preventDefault();closeArti();return;}
  if(e.key==='Tab'){
    const focusables=[...document.querySelectorAll('.nfarti-drawer button, .nfarti-drawer input, .nfarti-drawer summary')].filter(el=>el.getClientRects().length&&!el.disabled);
    if(!focusables.length) return;
    const first=focusables[0],last=focusables[focusables.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  }
});
