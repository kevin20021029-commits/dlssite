const seed={cash:8600,card:2400,usdc:150,holdings:{'0700':40,'9988':75,'1211':10,'0941':50},symbol:'1211',list:['0700','9988','1211','0941'],start:'home',frozen:false,activity:[],orders:[],following:['mei','alex'],likes:[],bookmarks:[],replies:{},posts:[],showPositions:false};
let S;
const sampleStorageKey=window.DLSGuest?.memberKey || 'dls-cfo-preview-v1';
const memberSeed=window.DLSGuest?.memberDefaults(seed) || seed;
try{S={...memberSeed,...JSON.parse(localStorage.getItem(window.DLSGuest?.active ? 'dls-guest-market-list-v1' : sampleStorageKey)||'{}')}}catch{S=structuredClone(memberSeed)}
if(window.DLSGuest?.active) S=window.DLSGuest.initialState(S);
initSecuritiesAccounts();
function save(){if(window.DLSGuest?.active){window.DLSGuest.saveList(S);return}try{localStorage.setItem(sampleStorageKey,JSON.stringify(S))}catch{}}
const people={mei:['Mei Chan','@meichan','Hong Kong equities. Following the evidence on EVs and industrials.'],alex:['Alex Wong','@alexw','Investor in Hong Kong technology and telecoms.'],jun:['Jun Park','@junpark','Infrastructure, capital spending and Asia’s technology companies.'],me:['Jamie Lee',window.DLSGuest?.handle || '@jamiel','Hong Kong investor. Markets and long-term ideas.']};
const originals=[
{id:'byd',who:'mei',kind:'comment',ticker:'1211',time:'12m',title:'Is BYD building a plant in France?',text:'Has the company committed capital yet?',publisher:'NeuralFin Research',reactions:36,image:true,source:'The company is evaluating a potential French manufacturing site. The research note identifies no signed site agreement or disclosed investment amount.',comments:[['jun','I’m following the next capital expenditure disclosure. A site shortlist alone tells us little about timing.'],['mei','Exactly. I’d want to see a signed agreement and a budget.']]},
{id:'tencent',who:'alex',kind:'purchase',audience:'followers',ticker:'0700',time:'36m',title:'Added to my Tencent position',text:'I added a little today. I’m watching how much of operating cash flow goes to buybacks over the next two quarters.',publisher:'Investor note',reactions:19,source:'Alex shared a purchase and his own reasoning. The post includes no public transaction record or investment recommendation.',comments:[['me','What would make you revise your view?']]},
{id:'mobile',who:'me',kind:'post',ticker:'0941',time:'1h',title:'What would change the dividend picture?',text:'I’m tracking cash flow after network investment. Which figure do you check first when the next results land?',publisher:'Portfolio notes',reactions:23,source:'An original community discussion about China Mobile. Readers are comparing operating cash flow and capital expenditure.',comments:[['alex','I’d start with capex as a share of revenue.'],['mei','Is the payout covered after maintenance investment?']]},
{id:'chips',who:'jun',kind:'post',ticker:'9988',time:'2h',title:'What does cloud growth cost?',text:'Revenue tells one part of the story. I want to compare what Alibaba spends on infrastructure with what cloud customers pay.',publisher:'Research notebook',reactions:14,source:'A fictional research notebook entry on Alibaba’s cloud capital spending. No current financial figures are cited.',comments:[['alex','A peer comparison would help here.']]}];
originals.push({id:'waymo',who:'jun',kind:'post',ticker:'GOOGL',time:'3h',title:'Waymo’s robotaxi rollout hits speed bumps',text:'When a robotaxi company adds a city, which milestone tells us it has a business there?',publisher:'JurnWall',reactions:27,source:'The supplied JurnWall cover flags challenges in the Waymo rollout. The cover gives no cost per ride or city-level margins. This demo discussion asks what evidence would distinguish a pilot from a commercial service.',comments:[['alex','I’d compare paid rides with the number of active vehicles.']]});
originals.push({
 id:'alibaba-trim', who:'mei', kind:'sale', audience:'followers', ticker:'9988', time:'4h',
 title:'Why I trimmed Alibaba', text:'Alibaba had grown into my largest position. I still want to follow the cloud business, but I wanted less of my portfolio riding on one company.',
 publisher:'Investor note', reactions:6, source:'Mei chose to share this fictional trade and her reasoning with followers.', comments:[]
});
const icons={home:'M3 10l9-7 9 7v10H4V10 M9 20v-7h6v7',markets:'M3 19V5 M3 19h18 M6 15l4-5 4 2 6-8',arti:'M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z',trade:'M3 7h17m-5-4 5 4-5 4M21 17H4m5-4-5 4 5 4',watchlist:'M6 3h12v18l-6-4-6 4z',account:'M15.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0 M4 21v-2c0-7 16-7 16 0v2',wallet:'M3 6h18v14H3z M3 6l14-4v4 M16 12h5v4h-5z',comment:'M3 4h18v13H9l-5 4v-4H3z',heart:'M12 21S2 15 2 9c0-6 7-8 10-2 3-6 10-4 10 2 0 6-10 12-10 12z',plus:'M12 4v16 M4 12h16',back:'M15 5l-7 7 7 7',pen:'M4 20l4-1L20 7l-3-3L5 16z',search:'M17 17l4 4 M18 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0'};
function ic(k){
 if(k==='arti')return agentMark();
 return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(icons[k]||icons.arti)+'"/></svg>';
}
function esc(t){return String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
const fmtHK=v=>'HK$'+Number(v).toLocaleString('en-HK',{minimumFractionDigits:2,maximumFractionDigits:2});
const navs=[['home','Home'],['markets','Markets'],['arti','Agent'],['trade','Trade'],['account','My Account']];
let route=['home','watchlist'].includes(S.start)?S.start:'home', feedTab=S.following.length?'Following':'Discover', group='All', pid='byd', uid='me', accountActivityView='', followingFilter='all';
let quoteTab='overview', composeStock='', newsScope='all', readingSection='home', tradeOrderOrigin=false;
const quoteTabs=['overview','news','discussion'];
const newsScopes=['all','portfolio','watchlist'];
let navDepth=history.state?.nf?Number(history.state.navDepth)||0:0;
const limitPages=['limitOrder','limitReview','limitReceipt','orderBook'];
const tradeDetailPages=[...limitPages,'receipt','sharetrade','vwapReceipt'];
const contactlessSteps={nfcPay:'',nfcReview:'/review',nfcReceipt:'/receipt'};
function securitiesBalanceVisible(){return route==='tradingAccount';}
function walletBalanceVisible(){return ['wallet','card','topup','pay','payReview','transferReview','moneyReceipt'].includes(route)||Object.hasOwn(contactlessSteps,route);}
function snapshot(){
 const state={nf:true,navDepth,accountId:S.activeSecuritiesId,route,feedTab,followingFilter,group,pid,uid,accountActivityView,symbol:S.symbol,quoteTab,composeStock,newsScope,readingSection,tradeOrderOrigin};
 if(limitPages.includes(route))state.limitArg=limitRouteArg(route);
 if(route==='vwapReceipt')state.vwapRef=vwapReceiptArg();
 if(fundPages.includes(route))state.fundPath=fundRouteHash(route);
 const order=route==='receipt'?marketLastOrder:route==='sharetrade'?shareOrderForDraft():null;
 if(order)state.selectedOrder={id:order.id,date:order.date};
 return state;
}
function restoreOrderRoute(state){
 const ref=state?.selectedOrder;
 const validAccount=state?.nf&&state.accountId===S.activeSecuritiesId;
 const order=validAccount&&ref&&(S.orders||[]).find(o=>o.id===ref.id&&o.date===ref.date);
 if(order){
   marketLastOrder=order;
   if(route==='sharetrade'&&order!==shareOrderForDraft())route='receipt';
 }else if(route==='receipt'||ref){
   marketLastOrder=null;
   route='tradingAccount';
 }
}
const directPages=['home','markets','watchlist','trade','structured','account','wallet','journal','compose','card','audience','brief','rewards','sharetrade'];
function homeHash(){return feedTab==='Discover'?'discover':followingFilter==='trades'?'shared-trades':'home'}
function routeHash(){
 if(route==='home')return homeHash();
 if(route==='tradingAccount')return 'trading-account';
 if(fundPages.includes(route))return fundRouteHash(route);
 if(Object.hasOwn(contactlessSteps,route))return 'contactless'+contactlessSteps[route];
 if(['story','discussion'].includes(route))return route+'/'+pid;
 if(route==='quote')return 'quote/'+S.symbol+(quoteTab==='overview'?'':'/'+quoteTab);
 if(route==='news')return newsScope==='all'?'news':'news/'+newsScope;
 if(route==='profile')return 'profile/'+uid;
 if(route==='account')return accountActivityView?'account/'+accountActivityView:'account';
 if(route==='compose'&&composeStock)return 'compose/'+composeStock;
 if(route==='vwapReceipt')return 'vwapReceipt/'+encodeURIComponent(vwapReceiptArg());
 if(limitPages.includes(route)){
   const arg=limitRouteArg(route);
   return arg?route+'/'+encodeURIComponent(arg):route;
 }
 return route;
}
function setQuoteTab(tab){
 if(route!=='quote'||!quoteTabs.includes(tab)||quoteTab===tab)return;
 quoteTab=tab;
 go('quote',false);
 document.querySelector('.mk-route-switch [aria-pressed="true"]')?.focus({preventScroll:true});
}
function readHash(){
  const [page,arg,tab]=(typeof location==='undefined'?'':location.hash.slice(1)).split('/');
  if(!page)return;
  if(['home','discover','shared-trades'].includes(page)){
    route='home';
    followingFilter=page==='shared-trades'?'trades':'all';
    feedTab=page==='discover'||(page==='home'&&!S.following.length)?'Discover':'Following';
  }
  else if(page==='account'||page==='agent'){route=page==='agent'&&window.DLSGuest?.active?'agent':'account';accountActivityView=['saved','comments'].includes(arg)?arg:'';}
  else if(page==='trading-account'){route='tradingAccount'}
  else if(page==='funds'){route=fundRestore(arg,tab)}
  else if(page==='contactless'){route=arg==='review'?'nfcReview':arg==='receipt'?'nfcReceipt':'nfcPay'}
  else if(page==='sharetrade'||page==='receipt'){
    route=page;
    restoreOrderRoute(history.state?.route===page?history.state:null);
  }
  else if(page==='news'){route='news';newsScope=newsScopes.includes(arg)?arg:'all'}
  else if(page==='vwapReceipt'){route=vwapRestore(arg)}
  else if(limitPages.includes(page)){route=limitRestore(page,arg)||page}
  else if(page==='compose'){route=page;composeStock=Object.hasOwn(STOCKS,arg)?arg:''}
  else if(directPages.includes(page)){route=page}
  else if(['story','discussion'].includes(page)&&news().some(p=>p.id===arg)){route=page;pid=arg}
  else if(page==='quote'&&STOCKS[arg]){route='quote';S.symbol=arg;quoteTab=quoteTabs.includes(tab)?tab:'overview'}
  else if(page==='profile'&&Object.hasOwn(people,arg)){
    uid=arg;
    if(uid==='me'&&tab==='saved'){route='account';accountActivityView='saved';}
    else route='profile';
  }
}
const agentEntry=typeof location!=='undefined'&&location.hash==='#agent';
readHash();
history.replaceState(snapshot(),'','#'+routeHash());
function go(r,scroll=true,composeSymbol=''){
 if(typeof tradeSheetClose==='function')tradeSheetClose(false);
 if((securitiesBalanceVisible()||walletBalanceVisible())&&r!==route&&nfArti.open)closeArti();
 tradeOrderOrigin=tradeDetailPages.includes(r)&&(['trade','tradingAccount'].includes(route)||tradeDetailPages.includes(route)&&tradeOrderOrigin);
 if(r==='compose')composeStock=Object.hasOwn(STOCKS,composeSymbol)?composeSymbol:'';
 route=r;navDepth++;history.pushState(snapshot(),'','#'+routeHash());render();
 if(scroll)window.scrollTo(0,0);
}
function back(){
 if(navDepth>0&&history.state?.nf){history.back();return}
 const fallback=route==='vwapReceipt'?'orderBook':limitPages.includes(route)?'tradingAccount':['tradingAccount','structured'].includes(route)?'trade':Object.hasOwn(contactlessSteps,route)?'wallet':fundPages.includes(route)?(route==='funds'?'trade':'funds'):route==='quote'?'markets':route==='story'&&readingSection==='markets'?'news':'home';
 route=fallback;history.replaceState(snapshot(),'','#'+routeHash());render();window.scrollTo(0,0);
}
window.onpopstate=e=>{
 if(typeof tradeSheetClose==='function')tradeSheetClose(false);
 const openAgentAfterNavigation=location.hash==='#agent';
 const state=e.state;
 navDepth=state?.nf?Number(state.navDepth)||0:0;
 if(state?.accountId&&state.accountId!==S.activeSecuritiesId){
   route='tradingAccount';
   tradeOrderOrigin=false;
   history.replaceState(snapshot(),'','#trading-account');
 }else if(state?.nf){
   ({route,feedTab,group,pid,uid}=state);
   accountActivityView=['saved','comments'].includes(state.accountActivityView)?state.accountActivityView:'';
   if(route==='profile'&&uid==='me'&&state.profileTab==='Saved'){
     route='account';accountActivityView='saved';
     history.replaceState(snapshot(),'','#'+routeHash());
   }
   followingFilter=state.followingFilter==='trades'?'trades':'all';
   S.symbol=state.symbol||'1211';
   quoteTab=quoteTabs.includes(state.quoteTab)?state.quoteTab:'overview';
   newsScope=newsScopes.includes(state.newsScope)?state.newsScope:'all';
   readingSection=state.readingSection==='markets'?'markets':'home';
   tradeOrderOrigin=Boolean(state.tradeOrderOrigin)&&tradeDetailPages.includes(route);
   composeStock=Object.hasOwn(STOCKS,state.composeStock)?state.composeStock:'';
   if(limitPages.includes(route)){
     route=limitRestore(route,state.limitArg)||route;
     if(route!==state.route)history.replaceState(snapshot(),'','#'+routeHash());
   }
   if(route==='vwapReceipt'){
     route=vwapRestore(state.vwapRef);
     if(route!==state.route)history.replaceState(snapshot(),'','#'+routeHash());
   }
   if(fundPages.includes(route)){
     const [,id,step]=String(state.fundPath||'').split('/');
     route=fundRestore(id,step);
     if(route!==state.route)history.replaceState(snapshot(),'','#'+routeHash());
   }
   if(route==='receipt'||route==='sharetrade'){
     restoreOrderRoute(state);
     if(route!==state.route)history.replaceState(snapshot(),'','#'+routeHash());
   }
   if(route==='home'&&feedTab==='My audience'){route='audience';feedTab='Following'}
 }else{
   readHash();
   if(location.hash!=='#'+routeHash())history.replaceState(snapshot(),'','#'+routeHash());
 }
 if(typeof closeArti==='function')closeArti();
 render();
 if(!state?.nf&&route==='account'&&accountActivityView)myAccountRevealActivity();
 if(openAgentAfterNavigation&&!window.DLSGuest?.active)ask('portfolio');
};
function openProfile(id){uid=id;go('profile')}
function openMyAccount(){accountActivityView='';go('account');}
function openSavedPosts(){
 if(route==='account')myAccountSetActivity('saved');
 else{accountActivityView='saved';go('account');}
 myAccountRevealActivity();
}
function openPost(id,r='story'){
 if(!['story','discussion'].includes(route))readingSection=['news','markets','watchlist','quote'].includes(route)?'markets':'home';
 pid=id;go(r);
}
function setTab(t){if(t==='My audience'){go('audience');return}feedTab=t;group='All';followingFilter='all';if(route!=='home')go('home');else{history.replaceState(snapshot(),'','#'+homeHash());render()}}
function setFollowingFilter(value){
 const next=value==='trades'?'trades':'all';
 if(route==='home'&&feedTab==='Following'&&followingFilter===next)return;
 followingFilter=next;
 feedTab='Following';
 route='home';
 navDepth++;history.pushState(snapshot(),'','#'+homeHash());
 render();
 document.querySelector('.sh-filters [aria-pressed="true"]')?.focus({preventScroll:true});
}
function homeBack(){return '<button class="navback" onclick="back()">'+ic('back')+'Back</button>'}
function menu(id){
 if(id==='trade'&&route==='trade')return;
 if(id==='account'&&route!=='account'){openMyAccount();return;}
 if(id==='account')return;
 if(id==='markets'){
   go(['news','watchlist'].includes(marketView)?marketView:!marketView&&S.start==='watchlist'?'watchlist':'markets');
   return;
 }
 if(id!=='arti'){go(id);return}
 if(route==='trade'||route==='structured'||fundPages.includes(route)){tradeProductAgent();return}
 if(route==='brief'){briefAsk();return}
 if(route==='quote'){
   if(quoteTab==='discussion')agentAskQuoteDiscussion(S.symbol,document.activeElement);
   else ask({type:'quote',symbol:S.symbol});
   return;
 }
 if(route==='news'){ask('portfolio','Give me the important news');return}
 if(route==='markets'){ask({type:'index',indexId:pulseSelected});return}
 if(['limitOrder','limitReview'].includes(route)){ask({type:'quote',symbol:S.symbol});return}
 if(route==='order'||route==='review'){ask({type:'order',symbol:S.symbol});return}
 if(route==='story'||route==='discussion'){askPost(pid);return}
 if(['wallet','card','topup','pay','payReview','transferReview','moneyReceipt'].includes(route)||Object.hasOwn(contactlessSteps,route)){ask('Wallet');return}
 if(route==='account'){ask({type:'general',label:'My Account'});return}
 ask(route==='watchlist'?'My watchlist':'My portfolio');
}
function avatar(id,framed=false){
 const own=id==='me';
 const content=own?'<img src="jamie-lee.webp" width="256" height="256" alt="" decoding="async">':people[id][0].split(' ').map(name=>name[0]).join('');
 return '<span class="avatar '+id+(own&&(framed||rewardFrameActive())?' rw-framed':'')+'">'+content+'</span>';
}
function by(id,sub){return '<button class="author" onclick="openProfile(\''+id+'\')">'+avatar(id)+'<span><strong>'+people[id][0]+'</strong><small>'+esc(sub)+'</small></span></button>'}
function brand(cls='brand-full'){
 return `<span class="brand ${cls}">
   <img class="brand-symbol" src="dls-emblem.svg" width="38" height="38" alt="">
   <span class="brand-lockup">
     <span class="brand-wordmark" role="img" aria-label="DL Securities, DLS">
       <span class="brand-glyph brand-glyph-dl" aria-hidden="true">DL</span><span class="brand-glyph brand-glyph-s" aria-hidden="true">S</span>
     </span>
     <span class="provider-credit">Powered by NeuralFin</span>
   </span>
 </span>`;
}
function news(){
 return [...S.posts,...originals].filter(p=>p.audience!=='followers'||p.who==='me'||S.following.includes(p.who));
}
function post(){return news().find(x=>x.id===pid)}
function postTime(p){
 if(!p.sharedAt)return p.time;
 const mins=Math.max(0,Math.floor((Date.now()-p.sharedAt)/60000));
 if(mins<1)return 'now';
 if(mins<60)return mins+'m';
 if(mins<1440)return Math.floor(mins/60)+'h';
 return new Date(p.sharedAt).toLocaleDateString('en-HK',{day:'numeric',month:'short',year:'numeric'});
}
function added(id){return S.replies[id]||[]}
function toggle(k,id){S[k]=S[k].includes(id)?S[k].filter(x=>x!==id):[...S[k],id];if(k==='bookmarks'&&S[k].includes(id))questTrack('save',id);save();render()}
function postSaveButton(p,classes,iconOnly=false){
 const saved=S.bookmarks.includes(p.id);
 const title=saved?'Unsave post':'Save post';
 return `<button type="button" class="${classes}${saved?' active':''}" data-save-post="${esc(p.id)}" aria-label="${title}" aria-pressed="${saved}" onclick="toggleSavedPost(this)">${ic('watchlist')}${iconOnly?'':saved?'Saved':'Save'}</button>`;
}
function toggleSavedPost(button){
 const id=button.dataset.savePost;
 if(!news().some(p=>p.id===id))return;
 const saved=!S.bookmarks.includes(id);
 toggle('bookmarks',id);
 const control=Array.from(document.querySelectorAll('[data-save-post]')).find(item=>item.dataset.savePost===id);
 (control||document.querySelector('#main .tab[aria-pressed="true"]'))?.focus({preventScroll:true});
 toast(saved?'Saved':'Removed from Saved',saved);
}
function follow(id){toggle('following',id);toast(S.following.includes(id)?'Following '+people[id][0]:'Unfollowed '+people[id][0])}
function followBtn(id){return '<button class="chip '+(S.following.includes(id)?'on':'')+'" onclick="follow(\''+id+'\')">'+(S.following.includes(id)?'Following':'Follow')+'</button>'}
function security(p){return '<button class="asset-tag" onclick="openQuote(\''+p.ticker+'\')">'+esc(STOCKS[p.ticker].name)+' · '+esc(marketCode(p.ticker))+'</button>'}
function askPost(id){const p=news().find(x=>x.id===id);if(p)ask({type:'research',symbol:p.ticker,title:p.title,postId:p.id})}
function pic(p){return p.image?'<button class="mainimage" aria-label="Read BYD story" onclick="openPost(\'byd\')"><svg width="100%" height="100%" viewBox="216 333 462 201" preserveAspectRatio="xMidYMid slice"><image href="editorial.png" width="1536" height="1024"/></svg></button>':''}
function card(p){let id=p.id,likes=S.likes.includes(id),n=p.comments.length+added(id).length,verb=p.kind==='comment'?'Commented on research':p.kind==='purchase'?'Shared a purchase':p.kind==='sale'?'Shared a sale':p.id==='waymo'?'Shared a JurnWall story':'Published a note';
return '<article class="feedcard"><div class="cardtop">'+by(p.who,verb+' · '+postTime(p))+'</div>'+pic(p)+'<div class="eyeline">'+esc(p.publisher)+'</div><button class="feedtitle" onclick="openPost(\''+id+'\')">'+esc(p.title)+'</button><p class="'+(p.kind==='comment'?'quote':'txt')+'">'+esc(p.text)+'</p>'+feedStockQuote(p)+feedThreadPreview(p)+'<div class="actions"><button class="act '+(likes?'active':'')+'" aria-label="Like post" onclick="toggle(\'likes\',\''+id+'\')">'+ic('heart')+' '+(p.reactions+Number(likes))+'</button><button class="act" onclick="openPost(\''+id+'\',\'discussion\')">'+ic('comment')+' Discuss · '+n+'</button><button class="act ai" onclick="askPost(\''+id+'\')" '+agentAskAttributes('about '+p.title)+'>'+ic('arti')+agentAskText()+'</button>'+postSaveButton(p,'act bookmark',true)+'</div></article>'}
function heading(title,note,action=''){return '<div class="socialhead"><div><div class="eyeline">'+esc(note)+'</div><h1>'+esc(title)+'</h1></div>'+action+'</div>'}
function audiencePage(){
 return homeBack()+heading('My audience','My profile')+'<div class="panel"><div class="eyeline">Reader activity · last 7 days</div><h2 class="sp">What your followers are reading</h2><div class="statline"><div><b>214</b><small>Readers</small></div><div><b>38</b><small>Saves</small></div><div><b>12</b><small>Replies</small></div></div><button class="sideitem" onclick="openPost(\'mobile\',\'discussion\')"><span><strong>Your dividend note</strong><small>Alex and Mei replied to your question</small></span>'+ic('comment')+'</button><button class="sideitem" onclick="openPost(\'byd\')"><span><strong>BYD’s European expansion</strong><small>Most-read research among your followers</small></span>'+ic('markets')+'</button></div>';
}
function profileTools(){
 return `<button type="button" class="profile-rewards" onclick="go('rewards')">
  <span><b>Rewards</b><small>Spend your research points</small></span>
  <span class="rewards-balance">${rewardBalance()} pts <span aria-hidden="true">›</span></span>
 </button><nav class="profile-tools" aria-label="Community tools">
  <button onclick="go('audience')">${ic('account')} My audience</button>
  <button onclick="go('journal')">${ic('markets')} Weekly leaderboard</button>
 </nav>`;
}
function discuss(p){const cs=[...p.comments,...added(p.id)];return '<section class="panel"><h2>Discussion <small>'+cs.length+'</small></h2>'+cs.map(([u,t])=>'<div class="comment">'+by(u,people[u][1])+'<p>'+esc(t)+'</p></div>').join('')+'<form class="sp" onsubmit="reply(event)"><label for="reply"><strong>Join the discussion</strong></label><textarea id="reply" required maxlength="600" placeholder="Add your perspective…"></textarea><button class="btn sp">Post reply</button></form></section>'}
function reply(e){e.preventDefault();const t=document.getElementById('reply').value.trim();if(!t)return;S.replies[pid]=[...added(pid),['me',t]];questTrack('comment',pid);save();render();toast('Reply published in this demo')}
function sourcePanel(p){
 const opened=Boolean(S.researchWeeks?.[questWeek()]?.source===p.id);
 return `<details class="source" ${opened?'open':''} ontoggle="if(this.open)questTrack('source','${esc(p.id)}')"><summary>View source passage</summary><p><span class="kicker">Demo excerpt · ${esc(p.publisher)}</span></p><p>${esc(p.source)}</p></details>`;
}
function story(){
 const p=post();
 if(!p)return homeBack()+heading('Post unavailable','Following')+'<p class="muted">This post is no longer visible to you.</p>';
 const liked=S.likes.includes(p.id);
 const editorial=marketNewsItems('all',p.ticker).find(item=>item.id===p.id);
 const excerpt=editorial?`<p class="reader-text mn-deck">${esc(editorial.summary)}</p>`:'';

 if(route==='discussion')return homeBack()+heading('Discussion',STOCKS[p.ticker].name,security(p))+`<button class="feedtitle" onclick="openPost('${p.id}')">${esc(p.title)}</button>`+discuss(p);
 return homeBack()+`<article class="reader-story"><p class="eyeline">${esc(p.publisher)}${editorial?' · Sample coverage':''}</p><h1>${esc(p.title)}</h1>${excerpt}
  <div class="story-by">${by(p.who,editorial?'Investor comment · '+postTime(p):postTime(p))} ${security(p)}</div><p class="reader-text">${esc(p.text)}</p>${p.kind==='purchase'||p.kind==='sale'?`<p class="trade-attribution">${p.tradeOrigin==='demo-order'?'Shared from a demo order':'Self-reported trade'} · Followers only</p>`:sourcePanel(p)}
  <div class="story-tools"><button class="chip story-ask" onclick="askPost('${p.id}')" ${agentAskAttributes('about ' + p.title)}>${ic('arti')}${agentAskText()}</button>
  ${postSaveButton(p,'chip')}
  <button class="chip" aria-label="${liked?'Unlike':'Like'} post" aria-pressed="${liked}" onclick="toggle('likes','${p.id}')">${ic('heart')} ${p.reactions+Number(liked)}</button></div>${tradeShareOwnControl(p)}</article>`+discuss(p);
}
function profile(){
 const own=uid==='me',posts=news().filter(p=>p.who===uid);
 const links=own?`<nav class="my-profile-links" aria-label="Your account"><button class="navback" type="button" onclick="openMyAccount()">${ic('back')} My Account</button><button class="rowbtn" type="button" onclick="go('tradingAccount')">Trading Account ↗</button></nav>`:homeBack();
 return links+'<div class="profilehero">'+avatar(uid)+'<h1>'+esc(people[uid][0])+'</h1><p class="muted">'+esc(people[uid][1])+'</p><p class="txt">'+esc(people[uid][2])+'</p>'+(own?'<button class="btn" onclick="go(\'compose\')">Write a post</button>':followBtn(uid))+'</div>'+(own?profileTools():'')+(posts.map(card).join('')||'<div class="empty">No posts to show.</div>');
}
function compose(){return homeBack()+heading('New post','Community')+'<form class="panel" onsubmit="publishPost(event)">'+by('me','Posting to the demo community')+'<div class="sp"><label for="headline">Headline</label><input class="input wbtn" id="headline" maxlength="85" placeholder="What are you watching?" required></div><div class="sp"><label for="body">Your perspective</label><textarea id="body" maxlength="900" placeholder="Share an idea or a question…" required></textarea></div><div class="sp"><label for="asset">Related stock </label><select id="asset">'+Object.entries(STOCKS).map(([id,v])=>'<option value="'+id+'"'+(id===composeStock?' selected':'')+'>'+v.name+'</option>').join('')+'</select></div><button class="btn sp">Publish post</button></form>'}
function publishPost(e){e.preventDefault();const title=document.getElementById('headline').value.trim(),text=document.getElementById('body').value.trim();if(!title||!text)return;let id='p'+Date.now();S.posts.unshift({id,who:'me',kind:'post',ticker:document.getElementById('asset').value,time:'now',title,text,publisher:'Investor note',reactions:0,source:text,comments:[]});questTrack('publish',id);save();
 if(composeStock){openQuote(S.posts[0].ticker,'discussion')}
 else{feedTab='Following';followingFilter='all';go('home')}
 toast('Post published in this demo')}
function railSide(){
 if(!S.list.length)return '';
 const rows=S.list.slice(0,4).map(id=>`<button class="sideitem" onclick="openQuote('${esc(id)}')"><span><strong>${esc(STOCKS[id].name)}</strong><small>${esc(marketCode(id))}</small></span><span class="${STOCKS[id].change<0?'down':'up'}">${esc(marketSign(STOCKS[id].change))}</span></button>`).join('');
 return `<section class="sidebox"><div class="row"><h3>Watchlist</h3><button class="rowbtn" onclick="go('watchlist')">View all</button></div>${rows}</section>`;
}
function render(){
 if(window.DLSGuest?.render())return;
 if(typeof tradePlanSync==='function')tradePlanSync();
 const limit=limitPages.includes(route),market=['markets','watchlist','news','quote'].includes(route),funds=fundPages.includes(route),contactless=Object.hasOwn(contactlessSteps,route);
 const trading=['trade','structured','tradingAccount','order','review','receipt','vwapReceipt','sharetrade'].includes(route)||limit||funds;
 const wallet=['wallet','topup','pay','card','transferReview','payReview','moneyReceipt'].includes(route);
const marketReader=['story','discussion'].includes(route)&&readingSection==='markets';
const active=trading?'trade':route==='account'||wallet||contactless||route==='profile'&&uid==='me'?'account':market||marketReader?'markets':'home';
const nav=navs.map(([k,t])=>{
 const agent=k==='arti';
 const label=agent?agentAskAttributes():`aria-label="${esc(t)}"`;
 const content=agent?`<span class="agent-nav-icon">${ic(k)}</span><span class="agent-nav-name" data-agent-name-label="display" dir="auto">${esc(agentDisplayName())}</span>`:ic(k)+'<span>'+esc(t)+'</span>';
 return `<button class="navitem${k===active?' active':''}${agent?' agent-nav':''}" ${k===active?'aria-current="page" ':''}${label} onclick="menu('${k}')">${content}</button>`;
}).join('');
document.getElementById('rail').innerHTML='<div class="railbrand">'+brand()+'</div><nav class="railnav" aria-label="Main navigation">'+nav+'</nav><div class="railfoot">'+by('me','My profile')+'</div>';
const readerView=!['markets','news','quote'].includes(route)||!S.list.length;
document.getElementById('columns').classList.toggle('reader-view',readerView);
document.getElementById('mobile').innerHTML=nav;
document.getElementById('side').innerHTML=readerView?'':railSide();
const product=route==='funds'||route==='structured'?`<div class="tw">${tradeProductHeader(route)}${route==='funds'?fundScreen(route):fcnScreen()}</div>`:'';
document.getElementById('main').innerHTML=product||(route==='account'?myAccountScreen():route==='trade'?tradeWorkspace():route==='vwapReceipt'?vwapReceiptScreen():funds?fundScreen(route):contactless?contactlessScreen(route):limit?limitScreen(route):market||['order','review','receipt'].includes(route)?marketScreen(route):wallet||route==='tradingAccount'?walletScreen(route):route==='brief'?decisionScreen():route==='journal'?questScreen():route==='rewards'?rewardsScreen():route==='sharetrade'?tradeShareScreen():route==='audience'?audiencePage():route==='compose'?compose():route==='profile'?profile():['story','discussion'].includes(route)?story():simpleHome(feedTab,group));
document.getElementById('artiHost').innerHTML=artiMarkup();
myAccountObserveRoute(route,pid);
}
let toastTimer;
function toast(msg,showSavedLink=false){
 const notice=document.getElementById('toast'),view=document.getElementById('toast-view');
 document.getElementById('toast-message').textContent=msg;
 view.hidden=!showSavedLink;
 notice.classList.add('show');
 clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>{
   if(document.activeElement!==view)notice.classList.remove('show');
 },showSavedLink?5000:2400);
}
function viewSavedFromToast(){
 document.getElementById('toast').classList.remove('show');
 openSavedPosts();
}
function refreshTradeInstructions(){
 if(typeof tradePlanSync!=='function'||!tradePlanSync())return;
 if(typeof agentRefreshConditionCards==='function')agentRefreshConditionCards();
 if(route==='trade')tradeWorkspaceRefreshPlans();
 if(route==='home'){
   const attention=document.getElementById('home-agent-attention');
   if(attention)attention.innerHTML=homeTradeAttention();
 }
}
render();
if(route==='account'&&accountActivityView)myAccountRevealActivity();
if(!window.DLSGuest?.active&&typeof window.setInterval==='function'){
 window.setInterval(refreshTradeInstructions,1000);
 window.addEventListener('focus',refreshTradeInstructions);
}
if(agentEntry&&!window.DLSGuest?.active)ask('portfolio');
