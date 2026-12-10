(() => {
  'use strict';

  const exchangePins = ['sp500', 'ftse', 'hsi'];
  const preferredIndices = ['hsi', 'sp500', 'ftse'];
  const stockOrder = ['0700', '01709', '1211', '9988', '0941', 'GOOGL', 'AAPL'];
  const stories = {
    byd: { name: 'Is BYD building a plant in France?', publisher: 'Neuralfin Research', symbol: '1211', file: 'byd.webp',
      summary: 'What would turn a possible European factory into a confirmed investment?',
      paragraphs: ['In this sample research note, BYD is evaluating a possible manufacturing site in France. The note contains no signed agreement, investment amount or construction timetable.',
        'Look for a company announcement naming the site, a binding agreement or a disclosed capital commitment. Each would change what investors can verify.'] },
    waymo: { name: 'Waymo’s robotaxi rollout hits speed bumps', publisher: 'JurnWall', symbol: 'GOOGL', file: 'waymo.webp',
      summary: 'What the rollout story tells us about capacity and operating costs.',
      paragraphs: ['The sample cover describes practical challenges as Waymo expands its robotaxi service. Fleet availability, service areas and operating costs are questions to follow.',
        'The cover gives no city-level margins or cost per ride. A useful next comparison would pair service volume with disclosed costs for the same city and period.'] }
  };
  const byIndex = id => pulseIndices.find(item => item.id === id);
  const isStock = id => Object.hasOwn(STOCKS, id);
  const validItem = id => isStock(id) || Boolean(byIndex(id));
  const pct = n => (n < 0 ? '−' : '+') + Math.abs(n).toFixed(2) + '%';
  const tone = n => n < 0 ? 'sm-fall' : 'sm-rise';
  const amount = (id, n) => (STOCKS[id].exchange === 'NASDAQ' ? 'US$' : 'HK$') + n.toFixed(2);
  const code = id => STOCKS[id].exchange === 'NASDAQ' ? id : id.padStart(5, '0') + '.HK';
  const nameOf = id => isStock(id) ? STOCKS[id].name : (byIndex(id) || {}).name;
  const esc = text => Sean.esc(text);

  function state() {
    const m = Sean.state.markets || (Sean.state.markets = {});
    if (!['markets','news','watchlist'].includes(m.tab)) m.tab = 'markets';
    if (!byIndex(m.index)) m.index = 'hsi';
    if (!Array.isArray(m.watch)) m.watch = [];
    return m;
  }
  function currentDetail() {
    const detail = state().detail;
    if (detail?.kind === 'quote' && isStock(detail.id)) return detail;
    if (detail?.kind === 'story' && Object.hasOwn(stories,detail.id)) return detail;
    return null;
  }
  function context() {
    const m = state(), detail = currentDetail();
    if (detail?.kind === 'quote') return {kind:'market-quote',id:detail.id,title:STOCKS[detail.id].name+' in focus.',prompt:'Ask about '+STOCKS[detail.id].name+'…'};
    if (detail?.kind === 'story') return {kind:'market-story',id:detail.id,title:'Inside the story.',prompt:'Ask about this article…'};
    if (m.tab === 'watchlist') return {kind:'market-watch',title:'Your watchlist.',prompt:'Ask about your watchlist…'};
    if (m.tab === 'news') return {kind:'market-news',title:'Market headlines.',prompt:'Ask about today’s news…'};
    return {kind:'market-index',id:m.index,title:byIndex(m.index).city+' in focus.',prompt:m.index==='hsi'?'Ask about these markets…':'Ask about '+byIndex(m.index).short+'…'};
  }
  function tabs() {
    return '<nav class="sm-tabs" aria-label="Market views">'+[['markets','Markets'],['news','News'],['watchlist','Watchlist']].map(([id,title]) =>
      '<button type="button" data-act="markets-tab" data-id="'+id+'" aria-pressed="'+(id===state().tab)+'">'+title+'</button>').join('')+'</nav>';
  }
  function action(label, act, id, cls='sm-pill') {
    return '<button type="button" class="'+cls+'" data-act="markets-'+act+'" data-id="'+esc(id)+'">'+esc(label)+'</button>';
  }
  function spark(id,change) {
    const key = Array.from(id).reduce((n,c)=>n+c.charCodeAt(0),0);
    const points=Array.from({length:23},(_,i)=>{
      const t=i/22;
      const shape=13 + (change<0?7:-7)*(t-.5) + Math.sin(t*Math.PI)*(
        Math.sin(i*.68 + key)*3.2 + Math.cos(i*1.76+key*.32)*1.6 + Math.sin(i*.29)*1.9);
      return (1+t*82).toFixed(1)+','+shape.toFixed(1);
    }).join(' ');
    return '<svg class="sm-spark '+tone(change)+'" viewBox="0 0 84 26" preserveAspectRatio="none" aria-hidden="true"><polygon fill="currentColor" opacity=".08" points="1,26 '+points+' 83,26"/><polyline points="'+points+'" fill="none" stroke="currentColor" stroke-width="1.7" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  }
  function priceRow(id,remove=false) {
    const stock=STOCKS[id],index=byIndex(id),instrument=stock || index;
    const rowName=id==='hsi'?'Hang Seng':id==='sp500'?'S&P 500':id==='ftse'?'FTSE 100':instrument.name;
    return '<div class="sm-rowwrap"><button type="button" class="sm-price-row" data-act="markets-'+(stock?'quote':'index')+'" data-id="'+id+'"><span class="sm-name">'+esc(rowName)+(stock?'<small>'+code(id)+'</small>':'')+'</span>'+spark(id,instrument.change)+'<span class="sm-number">'+(stock?'<strong>'+amount(id,stock.price)+'</strong>':'')+'<b class="'+tone(instrument.change)+'">'+pct(instrument.change)+'</b></span><span class="sm-arrow" aria-hidden="true">›</span></button>'+
      (remove?'<button class="sm-remove" type="button" data-act="markets-watch" data-id="'+id+'" aria-label="Remove '+esc(rowName)+' from watchlist">×</button>':'')+'</div>';
  }
  function map() {
    const pins=exchangePins.map(id=>{
      const item=byIndex(id);
      const x=50+item.lon/180*50*(.87+.13*Math.cos(item.lat*Math.PI/180)), y=(84-item.lat)/142*100;
      return '<button type="button" class="sm-pin sm-pin-'+id+' '+tone(item.change)+'" data-act="markets-index" data-id="'+id+'" style="left:'+x.toFixed(2)+'%;top:'+y.toFixed(2)+'%" aria-pressed="'+(state().index===id)+'" aria-label="'+esc(item.city+', '+item.name+', '+pct(item.change))+'"><span class="sm-point"></span><span class="sm-pin-label"><strong>'+esc(item.city)+'</strong><b>'+pct(item.change)+'</b></span></button>';
    }).join('');
    return '<div class="sm-map"><img src="sean-world-map.svg" alt="World map with market centres in North America, Europe and Asia">'+pins+'</div>';
  }
  function pulseSummary(id) {
    const item=byIndex(id);
    let text=item.name+' in '+item.city+' is '+(item.change<0?'down ':'up ')+Math.abs(item.change).toFixed(2)+'% in this demo session.';
    if(id==='hsi'||id==='sp500'){
      const groups=pulseBreadthSamples[id==='hsi'?'hk':'us'].sectors;
      const hi=groups.reduce((a,b)=>a.average>b.average?a:b);
      const low=groups.reduce((a,b)=>a.average<b.average?a:b);
      text+=' In the sample sector groups, '+hi.name.toLowerCase()+' leads at '+pct(hi.average)+' while '+low.name.toLowerCase()+' trails at '+pct(low.average)+'.';
    }
    return text;
  }
  function watchButton(id) {
    return action(state().watch.includes(id)?'Remove from watchlist':'+ Watchlist','watch',id);
  }
  function pulseView() {
    const m=state(),item=byIndex(m.index);
    const selected=m.showIndex?'<section class="sm-detail-card" aria-label="Selected index"><div><small>'+esc(item.city)+'</small><h3>'+esc(item.name)+'</h3></div><p>'+esc(pulseSummary(item.id))+'</p><div class="sm-actions">'+action('Explain the move','ask-index',item.id)+watchButton(item.id)+'</div></section>':'';
    const more=m.more ? pulseIndices.filter(i=>!preferredIndices.includes(i.id)).map(i=>priceRow(i.id)).join('') : '';
    return '<h2 class="sm-heading">Global Pulse</h2>'+map()+selected+'<div class="sm-list">'+preferredIndices.map(id=>priceRow(id)).join('')+more+'</div>'+
      action(m.more?'Show fewer indices':'All indices','more','','sm-text')+'<h2 class="sm-heading sm-section">Stocks</h2><div class="sm-list">'+stockOrder.map(id=>priceRow(id)).join('')+'</div>';
  }
  function quoteView(id) {
    const item=STOCKS[id];
    return '<article class="sm-detail">'+action('Back to '+(state().tab==='watchlist'?'watchlist':state().tab==='news'?'news':'markets'),'back','','sm-back')+
      '<div class="sm-title"><div><small>'+esc(code(id))+' · '+item.exchange+'</small><h2>'+esc(item.name)+'</h2></div>'+watchButton(id)+'</div><div class="sm-quote-price">'+amount(id,item.price)+' <b class="'+tone(item.change)+'">'+pct(item.change)+'</b></div>'+
      '<div class="sm-big-spark">'+spark(id,item.change)+'</div><div class="sm-book"><span>Bid<strong>'+amount(id,item.bid)+'</strong></span><span>Ask<strong>'+amount(id,item.ask)+'</strong></span><span>Spread<strong>'+amount(id,item.ask-item.bid)+'</strong></span></div>'+
      '<div class="sm-actions">'+action('Open trade ticket','trade',id,'sm-primary')+action('Ask '+Sean.name(),'ask-quote',id)+'</div></article>';
  }
  function newsView() {
    const m=state();
    const items=Object.entries(stories).filter(([,s])=>!m.watchNews || m.watch.includes(s.symbol));
    return '<div class="sm-filters">'+[['all','All news'],['saved','My watchlist']].map(([id,label])=>'<button type="button" data-act="markets-news-filter" data-id="'+id+'" aria-pressed="'+((id==='saved')===Boolean(m.watchNews))+'">'+label+'</button>').join('')+'</div>'+
      (items.length?items.map(([id,s])=>'<article class="sm-news"><button type="button" data-act="markets-story" data-id="'+id+'"><span><small>'+esc(s.publisher)+'</small><strong>'+esc(s.name)+'</strong><span class="sm-sum">'+esc(s.summary)+'</span></span><img src="'+s.file+'" alt=""></button>'+action(STOCKS[s.symbol].name+' · '+code(s.symbol),'quote',s.symbol,'sm-text')+'</article>').join(''):'<p class="sm-empty">There are no sample articles about stocks on your watchlist yet.</p>');
  }
  function storyView(id) {
    const s=stories[id];
    return '<article class="sm-detail sm-story">'+action('Back to news','back','','sm-back')+'<div class="sm-story-head"><div><small>'+esc(s.publisher)+'</small><h2>'+esc(s.name)+'</h2></div><img src="'+s.file+'" alt=""></div>'+s.paragraphs.map(p=>'<p>'+esc(p)+'</p>').join('')+
      '<div class="sm-actions">'+action('Summarize with '+Sean.name(),'ask-story',id)+action('View '+STOCKS[s.symbol].name,'quote',s.symbol)+'</div></article>';
  }
  function watchView() {
    const m=state(),ids=m.watch.filter(validItem);
    const candidates=['0700','1211','01709','GOOGL','AAPL','9988','0941','hsi','sp500','ftse'].filter(id=>!ids.includes(id));
    return (ids.length?'<div class="sm-list sm-watch-rows">'+ids.map(id=>priceRow(id,true)).join('')+'</div>':'<div class="sm-empty"><h2>Your watchlist is empty.</h2><p>Add a stock or index to follow it on this device.</p></div>')+
      (candidates.length?'<h2 class="sm-heading sm-section">Add to watchlist</h2><div class="sm-suggestions">'+candidates.map(id=>action('+ '+nameOf(id),'watch',id)).join('')+'</div>':'');
  }
  function render() {
    const m=state(),d=currentDetail();
    const body=d?.kind==='quote'?quoteView(d.id):d?.kind==='story'?storyView(d.id):m.tab==='markets'?pulseView():m.tab==='news'?newsView():watchView();
    return '<section class="sm-module" aria-label="Markets">'+tabs()+'<div class="sm-body">'+body+'<p class="sm-footnote">Illustrative market data</p></div></section>';
  }
  function toggleWatch(id) {
    if(!validItem(id))return;
    const m=state(),exists=m.watch.includes(id);
    m.watch=exists?m.watch.filter(v=>v!==id):[...m.watch,id];
    return nameOf(id)+(exists?' removed from':' added to')+' your watchlist.';
  }
  function act(actionName,el) {
    if(!actionName.startsWith('markets-'))return false;
    const m=state(),a=actionName.slice(8),id=el.dataset.id;
    if(a==='tab'&&['news','markets','watchlist'].includes(id)){m.tab=id;m.detail=null;if(id==='markets')m.showIndex=false;}
    else if(a==='index'&&byIndex(id)){m.tab='markets';m.index=id;m.showIndex=true;m.detail=null;}
    else if(a==='more')m.more=!m.more;
    else if(a==='back')m.detail=null;
    else if(a==='news-filter')m.watchNews=id==='saved';
    else if(a==='quote'&&isStock(id))m.detail={kind:'quote',id};
    else if(a==='story'&&Object.hasOwn(stories,id))m.detail={kind:'story',id};
    else if(a==='watch'&&validItem(id)){const message=toggleWatch(id);Sean.save();Sean.render();Sean.toast(message);return true;}
    else if(a==='ask-index'&&byIndex(id)){Sean.openAgent('Explain the move',{kind:'market-index',id});return true;}
    else if(a==='ask-story'&&Object.hasOwn(stories,id)){Sean.openAgent('Summarize this article',{kind:'market-story',id});return true;}
    else if(a==='ask-quote'&&isStock(id)){Sean.openAgent('Explain this quote',{kind:'market-quote',id});return true;}
    else if(a==='trade'&&isStock(id)){SeanTrade.setSymbol(id);return true;}
    else return false;
    Sean.save();Sean.render();
    return true;
  }
  function readWatchlist() {
    const ids=state().watch.filter(validItem);
    return ids.length?'Your watchlist includes '+ids.map(id=>nameOf(id)+' ('+pct(isStock(id)?STOCKS[id].change:byIndex(id).change)+')').join(', ')+'. These are sample session changes.':'Your watchlist is empty. Open Markets, choose Watchlist, and tap a stock or index to add it.';
  }
  function mentionedItem(q) {
    const stock=stockOrder.find(id=>q.includes(STOCKS[id].name.toLowerCase())||q.includes(code(id).toLowerCase())||new RegExp('\\b'+id.replace(/^0+/,'')+'\\b','i').test(q)||q.includes(id.toLowerCase()));
    return stock || pulseIndices.find(i=>q.includes(i.name.toLowerCase())||q.includes(i.short.toLowerCase()))?.id;
  }
  function ask(text,ctx) {
    const q=String(text||'').toLowerCase().trim(),c=ctx||context();
    if(/compare|indices|indexes/.test(q)){
      return preferredIndices.map(id=>{const i=byIndex(id);return i.name+' '+pct(i.change)}).join(', ')+'. London is the only one of these three in positive territory in this sample.';
    }
    if(/watch\s?list/.test(q)){
      const id=mentionedItem(q);
      if(id && /add|remove/.test(q)){
        const add=q.includes('add'),has=state().watch.includes(id);
        if(add===has)return nameOf(id)+(has?' is already on':' is already off')+' your watchlist.';
        const message=toggleWatch(id);Sean.save();return message;
      }
      return readWatchlist();
    }
    if(c.kind==='market-story' && Object.hasOwn(stories,c.id) && /summary|summari|article|story|research|news|explain/.test(q))return stories[c.id].paragraphs.join(' ');
    if(/(important|market|latest|today.s|top) news|headlines/.test(q)||c.kind==='market-news'&&/news|summar|explain/.test(q))return 'Two sample stories are in Markets → News. Neuralfin Research tracks BYD’s possible French site. JurnWall covers the economics of Waymo’s rollout. Open either article to read the source summary.';
    if(c.kind==='market-watch' && /summar|explain|move/.test(q))return readWatchlist();
    const requested=mentionedItem(q), id=requested || c.id;
    if(isStock(id) && /spread|bid|ask|quote|cost|price|move|trading at|explain/.test(q)){
      const item=STOCKS[id];return item.name+' ('+code(id)+') is '+amount(id,item.price)+', '+pct(item.change)+' in the sample session. Bid '+amount(id,item.bid)+', ask '+amount(id,item.ask)+', spread '+amount(id,item.ask-item.bid)+'.';
    }
    if((c.kind==='market-index'||requested&&byIndex(requested)) && /explain|move|index|market|performance|hong kong|london|new york/.test(q))return pulseSummary(byIndex(id)?id:state().index);
    return null;
  }
  window.SeanMarkets={render,act,submit:()=>false,context,ask};
})();
