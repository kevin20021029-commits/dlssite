// Every example goes through the same interpreter as a typed instruction.
const agentActionGroups = [
  {name:'Trading & markets', summary:'Buy, sell, check quotes and explore markets', prompts:[
    'Buy shares of 1709', 'Show bid and ask for 1709', 'Place a limit order to buy 100 shares of 1709 at HK$0.65', 'Buy 1000 shares of 1709 using VWAP', 'Watch 1709 at HK$0.65. If it gets there, draft a buy for 1,000 shares.', 'Sell shares of Tencent', 'Show me Tencent’s quote', 'Open the global market map'
  ]},
  {name:'Funds & structured products', summary:'Compare share classes and understand fixed coupon notes', prompts:['Compare funds','How does an FCN work?']},
  {name:'Portfolio & watchlist', summary:'Check holdings, edit a list or find an order', prompts:[
    'Summarize my portfolio today', 'Compare my positions', 'Manage watchlist', 'Show my recent orders', 'Show my accounts'
  ]},
  {name:'Wallet & card', summary:'Pay, move money and manage your card', prompts:[
    'What can I spend?', 'Pay Central Coffee HK$48', 'Move HK$500 from securities cash to my card', 'Manage my debit card'
  ]},
  {name:'Research & community', summary:'Read research, follow a discussion or write a post', prompts:[
    'Give me the important news', 'Summarize the BYD research', 'Catch me up on what I saved', 'Draft a post about Tencent', 'Show shared trades', 'Open Discover', 'Manage my filing watch'
  ]},
  {name:'Profile & rewards', summary:'See your audience, spend points or check your rank', prompts:[
    'Show my audience', 'Show my saved posts', 'Use my points', 'Redeem the research notebook', 'What is my weekly rank?'
  ]}
];
const agentDestinations = {
  'discover':()=>setTab('Discover'),
  'following':()=>setTab('Following'),
  'shared-trades':()=>setFollowingFilter('trades'),
  'audience':()=>go('audience'),
  'profile':()=>openProfile('me'),
  'saved':()=>openSavedPosts(),
  'compose':()=>go('compose'),
  'filing':()=>go('brief'),
  'journal':()=>go('journal'),
  'rewards':()=>go('rewards'),
  'markets':()=>go('markets'),
  'trade':()=>go('trade'),
  'watchlist':()=>go('watchlist'),
  'wallet':()=>go('wallet'),
  'card':()=>go('card'),
  'account':()=>go('tradingAccount'),
  'portfolio-summary':()=>{go('tradingAccount');ask('portfolio','Summarize my portfolio');}
};
function agentActionButton(label,id){
  if(!Object.hasOwn(agentDestinations,id))return '';
  return `<button type="button" class="agent-route" data-destination="${esc(id)}" data-account="${esc(currentSecuritiesAccount().id)}" onclick="agentOpenDestination(this)">${esc(label)}</button>`;
}
function agentOpenDestination(button){
  const {destination,account}=button.dataset;
  if(!nfArti.open||account!==currentSecuritiesAccount().id||!Object.hasOwn(agentDestinations,destination))return;
  closeArti();
  agentDestinations[destination]();
}
function agentOpenActions(opener){
  if(!nfArti.open){
    ask('portfolio');
    nfArti.opener=opener;
  }
  nfArti.catalog=true;
  nfArtiRefresh(false);
  const panel=document.getElementById('nfArtiScroll');
  if(panel)panel.scrollTop=0;
  nfArtiFocus('#agent-catalog-title');
}
function agentBackToChat(){
  nfArti.catalog=false;
  nfArtiRefresh();
  nfArtiFocus('.nfarti-form input');
}
function agentChooseAction(button){
  if(!nfArti.catalog||button.dataset.account!==currentSecuritiesAccount().id)return;
  nfArtiSubmit(button.dataset.prompt);
}
function agentCatalogHTML(){
  const account=esc(currentSecuritiesAccount().id);
  const groups=agentActionGroups.map(group=>{
    const buttons=group.prompts.map(prompt=>`<button type="button" data-prompt="${esc(prompt)}" data-account="${account}" onclick="agentChooseAction(this)">${esc(prompt)}</button>`).join('');
    return `<details class="agent-group"><summary><span><b>${esc(group.name)}</b><small>${esc(group.summary)}</small></span></summary><div class="agent-group-examples">${buttons}</div></details>`;
  }).join('');
  return `<div class="agent-directory"><h2 tabindex="-1" id="agent-catalog-title">All actions</h2><p>Choose an example or type your own instruction.</p>${groups}</div>`;
}
function agentCapabilityReply(){
  return {body:'<p>I can help you trade, compare funds, explore structured products, manage your portfolio and card, research companies, write posts, and use your points. You review orders, payments and posts before they go through.</p><button type="button" class="agent-route" onclick="agentOpenActions(this)">Browse all actions</button>',actions:[]};
}
function agentStructuredRequest(message,context){
  const question=message.toLowerCase();
  if(!/\b(?:fcns?|fixed coupon notes?|structured products?)\b/.test(question)&&!(context?.type==='structured'&&/\b(?:coupon|strike|fall|knock|principal|maturity|issuer|risk|delivery)\b/.test(question)))return null;
  return {body:'<p>An equity-linked fixed coupon note pays scheduled coupons until maturity or early redemption. If the underlying stock falls, the note can settle in shares at its strike price. Those shares can be worth less than your original investment.</p><p>The issuer’s ability to pay also matters. Open the example to see the outcomes and terms side by side.</p>',actions:['structured']};
}
function agentTradingAccountReply(summary=false){
  const label=summary?'Open portfolio summary':'Open Trading Account';
  const destination=summary?'portfolio-summary':'account';
  return {body:'<p>Your securities balances and holdings are available in Trading Account.</p><div class="nfarti-actions">'+agentActionButton(label,destination)+'</div>',actions:[]};
}
function agentHiddenBalanceReply(){
  return {body:'<p>Balances are hidden. Tap the eye icon to show them.</p>',actions:[]};
}
function agentPortfolioDaily(){
  if(!securitiesBalanceVisible())return agentTradingAccountReply(true);
  if(balancesHidden())return agentHiddenBalanceReply();
  const account=currentSecuritiesAccount();
  const positions=nfArtiPositions();
  const cash=Number(S.cash)||0;
  const invested=positions.reduce((sum,p)=>sum+p.value,0);
  const newsTickers=new Set(marketNewsItems('portfolio').map(item=>item.ticker));
  const covered=positions.filter(p=>newsTickers.has(p.k));
  let body='<p><b>'+esc(account.label)+' · Daily portfolio snapshot</b></p>'+
    '<p>Your demo securities account is worth <b>'+nfArtiHKD(invested+cash)+'</b>, including '+nfArtiHKD(cash)+' in cash.</p>';
  if(positions.length){
    const move=positions.reduce((sum,p)=>sum+p.value*(1-1/(1+STOCKS[p.k].change/100)),0);
    const signed=(move<0?'−':'+')+nfArtiHKD(Math.abs(move));
    body+='<p>Estimated day move on your current positions: <b>'+signed+'</b>.</p>'+
      '<p><b>Largest positions</b></p><dl class="nfarti-data">'+positions.slice(0,3).map(p=>
        '<div><dt>'+esc(p.name)+'</dt><dd>'+nfArtiHKD(p.value)+' · '+esc(marketSign(STOCKS[p.k].change))+'</dd></div>').join('')+'</dl>'+
      '<small>Values are in HKD. Percentages show each security’s demo day move. The estimate uses current share counts and excludes cash, deposits, withdrawals and trading activity.'+
      (positions.some(p=>marketIsUS(p.k))?' USD holdings use the demo rate of HK$7.80 per US$1.':'')+'</small>'+
      '<p>Demo editorial coverage matches '+covered.length+' of your '+positions.length+' '+(positions.length===1?'holding':'holdings')+
      (covered.length?' ('+esc(covered.map(p=>p.name).join(', '))+')':'')+'.</p>';
  }else{
    body+='<p>This account has no stock positions, so there is no position movement to report. You can still read news for your watchlist or the wider market.</p>';
  }
  return {body,actions:['dailyNews']};
}
function agentNewsBrief(requested='auto',symbol=''){
  let scope=requested;
  if(scope==='auto'){
    scope=marketNewsItems('portfolio',symbol).length?'portfolio':marketNewsItems('watchlist',symbol).length?'watchlist':'all';
  }
  const items=marketNewsItems(scope,symbol);
  const positions=nfArtiPositions();
  const values=new Map(positions.map(p=>[p.k,p.value]));
  const watched=new Set(S.list||[]);
  const ranked=[...items].sort((a,b)=>(values.get(b.ticker)||0)-(values.get(a.ticker)||0)||Number(watched.has(b.ticker))-Number(watched.has(a.ticker)));
  const name=symbol?STOCKS[symbol].name:'';
  const label={portfolio:'Your holdings',watchlist:'Your watchlist',all:'All markets'}[scope];
  let body='<p><b>Market news · '+esc(name||label)+'</b></p>';
  if(requested==='auto'&&scope==='watchlist')body+='<p>No editorial coverage matches your current holdings. These stories match your watchlist.</p>';
  if(requested==='auto'&&scope==='all')body+='<p>No editorial coverage matches your holdings or watchlist. Showing the wider market.</p>';
  if(!items.length)body+='<p>There are no demo editorial stories for '+esc(name||label.toLowerCase())+'.</p>';
  for(const item of ranked.slice(0,3)){
    const stock=STOCKS[item.ticker],relation=values.has(item.ticker)?'Held in '+currentSecuritiesAccount().label:watched.has(item.ticker)?'On your watchlist':'Market coverage';
    body+='<div class="nfarti-source"><small>'+esc(item.publisher)+' · '+esc(stock.name)+' · '+esc(relation)+'</small>'+
      '<p><b>'+esc(item.title)+'</b></p><p>'+esc(item.summary)+'</p><div class="nfarti-actions">'+
      agentCommunityButton('Read story','story',{id:item.id})+'</div></div>';
  }
  body+='<small>Illustrative editorial coverage from the demo.</small>';
  return {body,actions:symbol?['newsTicker/'+symbol,'newsHub/'+scope]:['newsHub/'+scope],newsBrief:{requested,symbol}};
}
function agentDailyRequest(message){
  const q=message.toLowerCase().trim().replace(/[’]/g,"'").replace(/^(?:(?:please|can you|could you|i want to)\s+)*/,'');
  if(/^(?:summari[sz]e|review|brief|recap|show|give me|how|what|my (?:daily |portfolio)|portfolio summary|daily (?:portfolio|brief))/.test(q)&&
      /\b(?:portfolio|holdings|account)\b/.test(q)&&/\b(?:summari[sz]e|summary|today|daily|brief|briefing|snapshot|recap|perform(?:ed|ing|ance)?)\b/.test(q)&&
      !/\b(?:news|article|post|transaction|order|limit|point|reward|card)\b/.test(q))return agentPortfolioDaily();
  if(/^(?:give|tell|what|any|which|show|bring|read|browse|open|find|get|summari[sz]e|news|headlines|market news|important news|today)/.test(q)&&
      /\b(?:news|headlines)\b/.test(q)&&!/\b(?:post|publish|write|order|buy|sell|filing watch)\b/.test(q)){
    const symbol=agentCommunitySymbol(q)||'';
    const requested=/watch\s?list/.test(q)?'watchlist':/portfolio|holdings|stocks i own/.test(q)?'portfolio':symbol||/all (?:the )?(?:market|news)|wider|broader/.test(q)?'all':'auto';
    return agentNewsBrief(requested,symbol);
  }
  return null;
}
function agentGeneralRequest(message){
  if(/^(?:open|show|view|manage) (?:the |my )?(?:trade(?: tab| desk)?|trading instructions|conditional instructions|conditional watches)[.!?]*$/i.test(message.trim())){
    return {body:'<p>Review your conditional instructions and draft orders in Trade.</p>'+agentActionButton('Open Trade','trade'),actions:[]};
  }
  const daily=agentDailyRequest(message);if(daily)return daily;
  const q=message.trim().toLowerCase();
  if(/^(?:help[.!?]?|all actions[.!?]?|(?:show|browse|list)(?: me)? (?:all |your )?(?:actions|capabilities|commands)[.!?]?)$|what (?:all )?can you (?:do|help)|what can i (?:do|ask)|how can you help/.test(q))return agentCapabilityReply();
  if(/(?:global (?:pulse|market map)|markets? map|^open (?:the )?markets?\b|^show (?:me )?(?:the )?markets?\b)/.test(q)){
    return {body:'<p>Explore regional indices in Global Pulse and open individual quotes from Markets.</p>'+agentActionButton('Open Global Pulse','markets'),actions:[]};
  }
  if(/\b(?:filing watch|watch for (?:a |the )?filing|watch (?:for )?(?:a )?byd filing)\b/.test(q)){
    const status=briefStages[briefState().stage];
    return {body:'<p>Your filing watch status is <b>'+esc(status)+'</b>.</p>'+agentActionButton('Review filing watch','filing'),actions:[]};
  }
  return null;
}
