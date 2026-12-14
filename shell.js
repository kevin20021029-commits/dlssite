const symbols={
 card:'<rect x="2.5" y="4.5" width="19" height="15" rx="3"/><path d="M3 9h18M7 15h3"/>',wealth:'<rect x="2.5" y="7" width="19" height="13" rx="2.5"/><path d="M8.5 7V5.8a1.8 1.8 0 0 1 1.8-1.8h3.4a1.8 1.8 0 0 1 1.8 1.8V7M3 12q9 5 18 0M12 12v3"/>',
 home:'<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/>',markets:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',agent:'<path d="m12 3 2.1 6.9L21 12l-6.9 2.1L12 21l-2.1-6.9L3 12l6.9-2.1z"/>',trade:'<path d="M3 8h16l-4-4m6 12H5l4 4"/>',me:'<circle cx="12" cy="8" r="3.5"/><path d="M4 21c.4-7.4 15.6-7.4 16 0"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',back:'<path d="m14 5-7 7 7 7"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',chevron:'<path d="m9 5 7 7-7 7"/>',guide:'<path d="M4 5h6l2 2 2-2h6v14h-6l-2 1-2-1H4z"/><path d="M12 7v13"/>',layers:'<path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',gift:'<path d="M3 10h18v4H3zM5 14v7h14v-7M12 10v11"/><path d="M12 10C9 3 3 4 5 8c1 2 7 2 7 2s6 0 7-2c2-4-4-5-7 2z"/>',article:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h10M7 12h10M7 16h6"/>',reset:'<path d="M4 11a8 8 0 1 1 2 7M4 4v7h7"/>',heart:'<path d="M20 5c-3-2-6 0-8 2-2-2-5-4-8-2-4 3-2 7 0 9l8 7 8-7c3-3 3-7 0-9z"/>',bookmark:'<path d="M6 3h12v18l-6-4-6 4z"/>',comment:'<path d="M4 4h16v13H9l-5 4z"/>',edit:'<path d="m5 15 11-11 4 4L9 19l-5 1z"/>',check:'<path d="m4 12 5 5L20 6"/>',eye:'<path d="M2 12q10-14 20 0-10 14-20 0z"/><circle cx="12" cy="12" r="3"/>',play:'<path d="m7 4 13 8-13 8z"/>',lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',plus:'<path d="M12 4v16M4 12h16"/>',chart:'<path d="M3 3v17h18M6 15l4-6 4 3 6-8"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',headphones:'<path d="M4 14v-2a8 8 0 0 1 16 0v2M4 13h4v7H4zM16 13h4v7h-4z"/>',wallet:'<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M17 12h4v4h-4z"/>',grid:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>'
};
const aliases={user:'me',profile:'me',book:'guide',news:'article',portfolio:'wallet',market:'markets',sparkles:'agent',spark:'agent',chats:'comment',message:'comment',reply:'comment',pen:'edit',compose:'edit',arrow:'chevron',right:'chevron','chevron-right':'chevron','arrow-right':'chevron',left:'back','arrow-left':'back',map:'globe',refresh:'reset',activity:'chart',searchIcon:'search',bell:'clock',fund:'wallet',star:'agent',save:'bookmark',discuss:'comment',audio:'headphones',info:'guide',podcast:'headphones',balance:'wallet',account:'me',calendar:'clock'};
function icon(name,size=20){return '<svg aria-hidden="true" width="'+Number(size)+'" height="'+Number(size)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+(symbols[name]||symbols[aliases[name]]||symbols.article)+'</svg>'}
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
const stateKey='dls-january-comparison-v1';
function fresh(funded=false){return {profile:funded?'Jamie Lee':'',stage:funded?'funded':'guest',cash:funded?50000:0,mHoldings:funded?{'01709':1000}:{},orders:[],watch:['01709'],deposit:funded?50000:0,offerStart:funded?'2027-01-06':'',likes:[],saved:[],comments:[]}}
let memory={};try{memory=JSON.parse(localStorage.getItem(stateKey)||'{}')||{}}catch{}
var mode='limited',S={},route='home',param='';
let activeHash='',brokerOrigin='',researchTopic='',toastTimer;
function save(){memory[mode]=S;try{localStorage.setItem(stateKey,JSON.stringify(memory))}catch{}}
function showToast(msg){let t=document.querySelector('#toast');t.textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.textContent='',2700)}
function addr(m,r,p=''){return '#/'+m+'/'+encodeURIComponent(r)+(p!==''?'/'+encodeURIComponent(String(p)):'')}
function where(){let [m,r,p]=location.hash.replace(/^#\/?/,'').split('/');let decode=v=>{try{return decodeURIComponent(v||'')}catch{return ''}};return [['merged','v1.75'].includes(m)?'merged':'limited',decode(r)||'home',decode(p)]}
function go(r,p=''){
  const hash=addr(mode,r,p);
  if(hash===activeHash){reRender();return}
  const state={dls:true,fromRoute:route};
  if(mode==='limited'){
    if(r==='handoff' && route!=='handoff' && !route.startsWith('b-')) state.brokerDepth=1;
    else if(r.startsWith('b-') && Number.isInteger(history.state?.brokerDepth)) state.brokerDepth=history.state.brokerDepth+1;
  }
  history.pushState(state,'',hash);
  renderLocation();
}
function back(){if(history.state?.dls){history.back()}else{go('home')}}
function enterBroker(){brokerOrigin=location.hash; if(route==='handoff'){brokerOrigin=sessionStorage.getItem('dls-host-origin')||addr('limited','home')}go('b-watch')}
function exitBroker(){
  const depth=history.state?.brokerDepth;
  if(Number.isInteger(depth) && depth>0 && depth<history.length){
    history.go(-depth);
    return;
  }
  let target=brokerOrigin||sessionStorage.getItem('dls-host-origin')||addr('limited','home');
  if(!target.startsWith('#/limited/')||target.includes('/b-')||target.includes('/handoff')) target=addr('limited','home');
  history.replaceState(null,'',target);
  renderLocation();
}
function showGuide(){document.querySelector('#guide').showModal()}
function closeGuide(){document.querySelector('#guide').close()}
function guideMarkup(){return '<div class="guidewrap"><div class="guidetop"><span class="eyebrow">Prototype controls</span><button aria-label="Close guide" onclick="closeGuide()">'+icon('close')+'</button></div><h2>Try a journey</h2><p><b>v1.5 · Existing Longbridge menus</b><br>The five tabs each belong to a DL Holdings business. Trade opens the DL Securities workspace, where Markets holds the fund catalogue.</p><p><b>v1.75 · Editable Longbridge screens</b><br>Open a quote from a post, review an order and return to the story. Find funds and brokerage services under Trade.</p><p>Each version has its own sample account. Choosing a journey resets that version’s demo activity.</p>'+[['guest','gift','Scan the campaign QR','New visitor · open an account and fund it'],['reader','article','Trade from a story','Funded reader · follow BYD into an order'],['clean','reset','Browse as a guest','Start again from Discover']].map(([id,ic,t,s])=>'<button class="guidechoice" onclick="startJourney(\''+id+'\')">'+icon(ic,23)+'<span><strong>'+t+'</strong><small>'+s+'</small></span></button>').join('')+'</div>'}
function startJourney(id){closeGuide();S=fresh(id==='reader');save();artiResetDraft();researchTopic='';brokerOrigin='';sessionStorage.removeItem('dls-host-origin');let r=id==='guest'?'offer':id==='reader'?'post':'home';let h=addr(mode,r,id==='reader'?'byd':'');history.pushState({dls:true},'',h);renderLocation();window.scrollTo(0,0)}
function chooseMode(destination) {
  if (mode === destination) return;
  let next = route, value = param;
  if (destination === 'merged') {
    if (route==='following-people') { next = 'home'; value = 'following'; }
    else if (['card','wealth'].includes(route)) { next = 'home'; value = 'discover'; }
    else if (route === 'handoff') {
      if (['apply','deposit'].includes(param)) { next = 'offer'; value = ''; }
      else if (/^\d{5}$/.test(param)) next = 'quote';
      else { next = param === 'funds' ? 'm-products' : 'trade'; value = ''; }
    } else if (route === 'b-fund') next = 'm-fund';
    else if (route === 'b-markets' && param === 'funds') { next = 'm-products'; value = ''; }
    else if (route.startsWith('b-')) {
      const targets = {'b-quote':'quote','b-markets':'markets','b-watch':'markets','b-open':'m-apply','b-verify':'m-apply','b-deposit':'m-deposit','b-amount':'m-deposit','b-orders':'m-orders'};
      next = targets[route] || 'trade';
      if (next !== 'quote') value = '';
    } else if (route === 'home' && param === 'pulse') { next = 'markets'; value = ''; }
  } else if (route === 'quote') next = 'handoff';
  else if (route === 'markets') { next = 'home'; value = 'pulse'; }
  else if (route === 'm-products' || route === 'm-fund') { next = 'handoff'; value = 'funds'; }
  else if (route === 'trade' || route.startsWith('m-')) { next = 'handoff'; value = 'trade'; }
  save();
  history.pushState({dls:true}, '', addr(destination, next, value));
  renderLocation();
}
function brand(){return '<img src="assets/dls.svg" alt=""><span><strong>DL Securities</strong><small>Powered by NeuralFin</small></span>'}
const groupBusinesses = [
  {route:'home', label:'Home', business:'NeuralFin', icon:'home'},
  {route:'research', label:'Research', business:'ARTi', icon:'article'},
  {route:'handoff', label:'Trade', business:'DL Securities', icon:'trade'},
  {route:'card', label:'Card', business:'DL Digital Finance', icon:'card'},
  {route:'wealth', label:'Wealth', business:'DL Family Office', icon:'wealth'}
];
function nav(active){
  if(mode==='limited'){
    return groupBusinesses.map(unit=>{
      const current=active===unit.route?' aria-current="page"':'';
      const click=unit.route==='handoff' ? "go('handoff','trade')" : "go('"+unit.route+"')";
      const mark=unit.route==='research' ? '<img src="assets/arti-mark.svg" alt="" width="21" height="21">' : icon(unit.icon,21);
      return `<button type="button" class="navitem unit-tab" aria-label="${unit.label}, ${unit.business}"${current} onclick="${click}">${mark}<span class="unit-copy"><strong>${unit.label}</strong><small class="unit-brand">${unit.business}</small></span></button>`;
    }).join('');
  }
  return [['home','Home','home'],['markets','Markets','markets'],['research','Research','article'],['trade','Trade','trade']].map(([dest,label,symbol])=>
    `<button type="button" class="navitem" ${dest===active?'aria-current="page"':''} onclick="go('${dest}')">${icon(symbol,21)}<span>${label}</span></button>`).join('');
}
function guidebar(){return '<div class="labbar"><span class="labname">'+icon('layers',18)+'Experience preview</span><div class="modegroup" aria-label="Integration version">'+[['limited','v1.5'],['merged','v1.75']].map(([m,n])=>'<button aria-pressed="'+(mode===m)+'" onclick="chooseMode(\''+m+'\')">'+n+'</button>').join('')+'</div><button class="tourbtn" onclick="showGuide()">'+icon('guide',17)+'Try a journey</button></div>'}
function researchView(){
  const briefs = {
    brief: ['BYD’s European expansion', 'The sample note looks at production capacity, local demand and what would confirm a new factory.', "go('post','byd')", 'Read the BYD note'],
    news: ['The market brief', 'See how the Hong Kong, US and European indices moved in this sample session.', mode==='merged' ? "go('markets')" : "go('home','pulse')", 'Open Global Pulse']
  };
  const selected=briefs[researchTopic];
  const choices=[['brief','BYD research note'],['news','Hong Kong market brief']].map(([key,label])=>`<button class="btn" onclick="researchTopic='${key}';reRender()">${icon('article',16)}${label}</button>`).join('');
  return '<section class="stubpad"><div class="eyebrow">'+(mode==='limited'?'ARTi':'NeuralFin Research')+'</div><h1>Research desk</h1><div class="agentbox">'+choices+'</div>'+(selected?`<article class="agentanswer panel" aria-live="polite"><h2>${selected[0]}</h2><p>${selected[1]}</p><button class="btn primary" onclick="${selected[2]}">${selected[3]}</button></article>`:'')+'</section>';
}
function content(){
  if(mode==='limited' && ['card','wealth'].includes(route)) return groupServiceView(route,param);
  if(['offer','handoff'].includes(route)) return offerView(route,param);
  if(route==='markets') return marketsView(route,param);
  if(['agent','research'].includes(route)) return mode==='limited' ? artiChatView() : researchView();
  if(route==='trade'||route==='quote'||route.startsWith('m-')) return mergedView(route,param);
  return homeView(route,param);
}
function hostHeader(name){
  if(mode==='limited' && ['agent','research'].includes(route)) return '';
  const avatar = name ? '<img src="assets/jamie.webp" alt="">' : icon('me',21);
  const profile = '<button class="accountbtn profile-entry" aria-label="Open community profile" title="Community profile" onclick="go(\'me\')"'+(route==='me'?' aria-current="page"':'')+'><span class="pic">'+avatar+'</span></button>';
  if(route==='home' && mode==='limited'){
    const post=`<button type="button" class="nf-write plus-post" aria-label="Create a post" onclick="nfAction('compose')">${icon('plus',18)}<span>Post</span></button>`;
    return `<header class="hoststrip feedheader group-home-header"><div class="limited-brand-row">${profile}<strong>NeuralFin</strong><span>Community</span>${post}</div><div class="nf-view feedheading">${homeFeedTabs(param)}</div></header>`;
  }
  if(route==='home') return '<header class="hoststrip feedheader"><div class="nf-view feedheading">'+profile+homeFeedTabs(param)+'</div></header>';
  return '<header class="hoststrip subheader">'+profile+'<span class="contextline"><i></i> Hong Kong edition</span></header>';
}
function activeTab(){
  if(['agent','research'].includes(route)) return 'research';
  if(['markets','wealth','card'].includes(route)) return route;
  if((mode==='limited' && route==='offer')||['handoff','quote','trade'].includes(route)||route.startsWith('m-')) return mode==='limited'?'handoff':'trade';
  if(route==='me' && mode==='merged') return 'me';
  return 'home';
}
function reRender(){
  document.querySelector('#comparison').innerHTML=guidebar();
  document.querySelector('#guide').innerHTML=guideMarkup();
  const experience=document.querySelector('#experience');
  const limited=mode==='limited';
  if(limited && route.startsWith('b-')){
    experience.innerHTML='<div class="vendorframe"><div class="vendorinner"><main id="content" tabindex="-1">'+brokerView(route,param)+'</main>'+brokerNav(route)+'</div></div>';
    return;
  }
  const menu=nav(activeTab());
  const name=typeof S.profile==='string'?S.profile:'';
  const sidebarBrand=limited?'<span><strong>DL Holdings</strong></span>':brand();
  const menuLabel=limited?'DL Holdings businesses':'Main';
  experience.innerHTML=`<div class="appframe"><aside class="side"><button class="wordmark" aria-label="${limited?'DL Holdings':'DL Securities'} Home" onclick="go('home')">${sidebarBrand}</button><nav class="${limited?'businessnav':''}" aria-label="${menuLabel}">${menu}</nav><div class="sidetail"><strong>Hong Kong</strong>Illustrative market data</div></aside><div class="stage">${hostHeader(name)}<main class="hostmain" id="content" tabindex="-1">${content()}</main></div><nav class="phonemenu ${limited?'businessnav':'trademenu'}" aria-label="${menuLabel}">${menu}</nav></div>`;
}
function renderLocation(){let old=activeHash;let [m,r,p]=where();if(m==='limited'&&r==='markets'){r='home';p='pulse';history.replaceState(history.state,'',addr(m,r,p))}if(r==='handoff'&&old.startsWith('#/limited/')&&!old.includes('/handoff')&&!old.includes('/b-'))sessionStorage.setItem('dls-host-origin',old);if(m!==mode)researchTopic='';mode=m;S=memory[m]||fresh();memory[m]=S;route=r;param=p;activeHash=addr(m,r,p);reRender();if(activeHash!==old){window.scrollTo(0,0);document.querySelector('main')?.focus({preventScroll:true});if(m==='limited'&&['research','agent'].includes(r))requestAnimationFrame(()=>artiShowLatest());if(m==='limited'&&r==='home'&&p==='pulse')document.getElementById('discover-pulse')?.scrollIntoView({block:'start'})}}
window.addEventListener('popstate',renderLocation);window.addEventListener('hashchange',()=>{if(addr(...where())!==activeHash)renderLocation()});document.querySelector('#guide').addEventListener('click',e=>{if(e.target===e.currentTarget)closeGuide()});renderLocation();
