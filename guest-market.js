(() => {
  'use strict';
  const guestURL = '../guest.html';
  const listsKey = 'dls-guest-market-list-v1';
  function stored(key) {
    try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; }
  }
  const journey = () => stored('dls-guest-journey-1');
  const explicitGuest = new URLSearchParams(location.search).get('guest') === '1';
  const profile = journey();
  const linkedInvestor = profile.member === true && profile.submitted === true && profile.demoApproved === true;
  if (explicitGuest && linkedInvestor) {
    const memberURL = new URL(location.href);
    memberURL.searchParams.delete('guest');
    location.replace(memberURL.href);
  }
  const active = explicitGuest;
  function initialState(preview) {
    const saved = stored(listsKey), profile = journey();
    const list = Array.isArray(saved.list) ? saved.list.filter(id => Object.hasOwn(STOCKS,id)) : [];
    const pulseWatch = Array.isArray(saved.pulseWatch) ? saved.pulseWatch.filter(id => pulseIndex(id)) : [];
    return {...preview, cash:0, usdc:0, card:0, holdings:{}, orders:[], activity:[], following:[], accountBook:{}, list, pulseWatch,
      symbol:'0700', agentName:profile.member && ['Atlas','Sol','Nova'].includes(profile.agentName) ? profile.agentName : 'Atlas'};
  }
  function memberDefaults(seed) {
    if (!linkedInvestor) return seed;
    const saved = stored(listsKey);
    return {...seed,
      agentName: ['Atlas','Sol','Nova'].includes(profile.agentName) ? profile.agentName : 'Atlas',
      list: Array.isArray(saved.list) ? saved.list.filter(id=>Object.hasOwn(STOCKS,id)) : seed.list,
      pulseWatch: Array.isArray(saved.pulseWatch) ? saved.pulseWatch.filter(id=>pulseIndex(id)) : undefined
    };
  }
  function saveList(state) {
    try { localStorage.setItem(listsKey,JSON.stringify({list:state.list,pulseWatch:state.pulseWatch})); } catch {}
  }
  function application(label,symbol='') {
    const profile=journey();
    return '<a class="dls-apply" href="'+guestURL+'#apply" data-guest-origin="'+esc(symbol)+'">'+
      esc(profile.submitted?'View application status':profile.started?'Resume application':label)+'</a>';
  }
  function nav(activeTab) {
    const pages = [
      ['home','Home',guestURL+'#browse'],['markets','Markets','#markets'],['arti',agentDisplayName(),guestURL+'#agent'],
      ['trade','Trade','#trade'],['account','Account',guestURL+'#profile']
    ];
    return pages.map(([icon,label,url])=>'<a class="navitem'+(activeTab===icon?' active':'')+(icon==='arti'?' agent-nav':'')+'" href="'+url+
      '"'+(activeTab===icon?' aria-current="page"':'')+(url[0]==='#'?' data-guest-route="'+icon+'"':'')+'>'+
      (icon==='arti'?'<span class="agent-nav-icon">'+ic(icon)+'</span>':ic(icon))+'<span>'+esc(label)+'</span></a>').join('');
  }
  function publicNews() {
    return marketRouteSwitch('news')+'<section class="mn-hub" aria-label="News">'+marketNewsItems('all').map(x=>marketNewsRow(x,true)).join('')+'<p class="mn-context mn-footnote">Sample coverage</p></section>';
  }
  function publicStory() {
    const item=originals.find(p=>p.id===pid&&p.audience!=='followers'&&!p.tradeOrigin);
    if(!item)return marketScreen('news',publicNews());
    return '<article class="dls-story">'+marketBack()+'<p class="eyeline">'+esc(item.publisher)+'</p><h1>'+esc(item.title)+'</h1>'+
      '<p>'+esc(item.source)+'</p>'+security(item)+'<h2>Discussion</h2>'+item.comments.map(([id,content])=>'<p><strong>'+esc(people[id][0])+'</strong><br>'+esc(content)+'</p>').join('')+'</article>';
  }
  function publicDiscussion(symbol) {
    const posts=originals.filter(p=>p.ticker===symbol&&p.audience!=='followers'&&!p.tradeOrigin);
    return '<section class="qc-community"><h2>Investor discussion</h2>'+posts.map(p=>'<article class="qc-thread"><span class="mn-publisher">'+esc(p.publisher)+'</span><h3 class="qc-title"><button type="button" data-guest-post="'+esc(p.id)+'">'+esc(p.title)+'</button></h3><p>'+esc(p.text)+'</p></article>').join('')+
      (!posts.length?'<p class="qc-empty">No public posts about this stock in the demo.</p>':'')+'</section>';
  }
  function publicQuote(id) {
    const k=STOCKS[id],watching=S.list.includes(id);
    const tabs=[['overview','Overview'],['news','Related news'],['discussion','Discussion']].map(([tab,label])=>
      '<button type="button" aria-pressed="'+(quoteTab===tab)+'" onclick="setQuoteTab(\''+tab+'\')">'+label+'</button>').join('');
    const overview='<section class="mk-box"><div class="mk-over">Last price</div><div class="mk-big">'+marketAmount(id,k.price)+'</div>'+marketBadge(id)+' <span class="mk-muted">Today</span>'+
      marketBookMarkup(id)+marketChart(id)+'<div class="mk-ticks">'+marketPeriods[marketPeriod].map(t=>'<span>'+t+'</span>').join('')+'</div><div class="mk-tabs mk-period">'+
      Object.keys(marketPeriods).map(p=>'<button type="button" aria-pressed="'+(marketPeriod===p)+'" class="'+(marketPeriod===p?'sel':'')+'" onclick="marketSetPeriod(\''+p+'\')">'+p+'</button>').join('')+'</div>'+marketAdvancedChart(id)+'</section>';
    const body=marketBack()+'<div class="mk-hdr"><div><div class="mk-over">'+esc(k.exchange)+' · '+marketCode(id)+'</div><h1>'+esc(k.name)+'</h1><div class="mk-muted">'+esc(k.sector)+'</div></div>'+
      '<button class="mk-pill" aria-pressed="'+watching+'" onclick="marketToggle(\''+id+'\')">'+(watching?'✓ Watching':'+ Watch')+'</button></div><div class="mk-route-switch" role="group" aria-label="Quote view">'+tabs+'</div>'+
      (quoteTab==='overview'?overview:quoteTab==='news'?newsForQuote(id):publicDiscussion(id))+'<div class="dls-quote-actions">'+application('Buy '+k.name,id)+'</div><p class="mk-demo">Illustrative quote and chart.</p>';
    return marketScreen('quote',body);
  }
  function productTabs() {
    const activeTab=fundPages.includes(route)?'funds':route;
    return '<nav class="tw-products" aria-label="Trade products">'+[['trade','Stocks'],['funds','Funds'],['structured','Structured']].map(([key,text])=>
      '<button type="button" onclick="tradeProductPick(\''+key+'\')" aria-pressed="'+(key===activeTab)+'">'+text+'</button>').join('')+'</nav>';
  }
  let stockQuery='';
  function stockRows(){
    const q=stockQuery.trim().toLowerCase();
    const matches=Object.keys(STOCKS).filter(id=>(marketCode(id)+' '+STOCKS[id].name+' '+id).toLowerCase().includes(q));
    return matches.length ? matches.map(id=>'<button type="button" class="tw-security" data-guest-quote="'+id+'"><span><strong>'+esc(STOCKS[id].name)+'</strong><small>'+marketCode(id)+'</small></span><span>'+marketAmount(id,STOCKS[id].price)+'</span></button>').join('') : '<p class="tw-empty">No matching stocks.</p>';
  }
  function stocks(){
    return '<h1 class="visually-hidden">Trade stocks</h1><section class="tw-manual"><label for="dls-guest-search">Find a stock</label><input id="dls-guest-search" type="search" maxlength="60" placeholder="Company or ticker" value="'+esc(stockQuery)+'" autocomplete="off">'+
      '<div class="dls-guest-stocks" id="dls-guest-stocks">'+stockRows()+'</div></section>'+application('Open a trading account');
  }
  function selectScreen(){
    if(route==='markets'||route==='watchlist')return marketScreen(route);
    if(route==='quote'&&Object.hasOwn(STOCKS,S.symbol))return publicQuote(S.symbol);
    if(route==='news')return marketScreen('news',publicNews());
    if(route==='story'||route==='discussion')return publicStory();
    if(route==='funds'||route==='fundDetail')return '<div class="tw">'+productTabs()+fundScreen(route)+'</div>';
    if(route==='structured')return '<div class="tw">'+productTabs()+fcnScreen()+'</div>';
    if(route==='trade')return '<div class="tw">'+productTabs()+stocks()+'</div>';
    if(route==='fundReview'||route==='fundAccess')return '<div class="tw">'+productTabs()+'<h1>Fund enquiries</h1><p>Open your DLS trading account to enquire about this fund.</p>'+application('Open a trading account')+'</div>';
    if(route==='agent'){location.replace(guestURL+'#agent');return '';}
    if(route==='account'||route==='profile'){location.replace(guestURL+'#profile');return '';}
    if(route==='home'){location.replace(guestURL+'#browse');return '';}
    return '<div class="tw">'+productTabs()+'<h1>Trading account</h1>'+application('Open a trading account')+'</div>';
  }
  function renderGuest() {
    if(!active)return false;
    const isMarket=['markets','news','quote','watchlist','story','discussion'].includes(route);
    const navigation=nav(isMarket?'markets':'trade');
    document.documentElement.classList.add('dls-guest-mode');
    document.getElementById('rail').innerHTML='<div class="railbrand">'+brand()+'</div><nav class="railnav" aria-label="Main navigation">'+navigation+'</nav>';
    document.getElementById('mobile').innerHTML=navigation;
    document.getElementById('columns').classList.add('reader-view');
    document.getElementById('side').textContent='';
    document.getElementById('artiHost').textContent='';
    document.getElementById('main').innerHTML=selectScreen();
    return true;
  }
  if(active){
    document.addEventListener('input',e=>{
      if(e.target.id==='dls-guest-search'){stockQuery=e.target.value;document.getElementById('dls-guest-stocks').innerHTML=stockRows();}
    });
    document.addEventListener('click',e=>{
      const el=e.target.closest('a, button');
      if(!el)return;
      if(el.hasAttribute('data-guest-origin')){
        const symbol=el.dataset.guestOrigin;
        try{sessionStorage.setItem('dls-guest-return-quote',symbol||'trade');}catch{}
        return;
      }
      if(el.dataset.guestRoute&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey){e.preventDefault();go(el.dataset.guestRoute);return;}
      if(el.dataset.guestQuote){openQuote(el.dataset.guestQuote);return;}
      if(el.dataset.guestPost){openPost(el.dataset.guestPost);return;}
      if(el.closest('#fcn-module')&&el.getAttribute('onclick')==="fcnShow('enquiry')"){e.preventDefault();e.stopPropagation();try{sessionStorage.setItem('dls-guest-return-quote','trade')}catch{}location.href=guestURL+'#apply';return;}
      if(el.matches('.agent-market-ask')){e.preventDefault();e.stopPropagation();location.href=guestURL+'#agent';}
    },true);
  }
  const memberKey=linkedInvestor?'dls-onboarded-demo-account-v1':'dls-cfo-preview-v1';
  const handle=linkedInvestor&&['jamie.lee','jamie.notes'].includes(profile.handle)?'@'+profile.handle:'@jamiel';
  window.DLSGuest={active, initialState, saveList, memberDefaults, memberKey, handle, render:renderGuest};
  window.addEventListener('pageshow',e=>{if(e.persisted&&Boolean(journey().demoApproved)!==linkedInvestor)location.reload()});
})();
