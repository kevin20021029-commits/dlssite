// Discover uses the same posts, reactions, creators, and story routes as Following.
const discoverArt = {
  byd: { box: '14 272 331 430', name: 'NeuralFin Research cover about BYD production in France' },
  waymo: { box: '361 272 332 430', name: 'JurnWall cover showing a Waymo robotaxi' }
};
const discoverNotes = {
  tencent: ['Investor notebook', 'Tencent', '0700.HK', 'jade'],
  mobile: ['Dividend notebook', 'China Mobile', '0941.HK', 'plum'],
  chips: ['Research notebook', 'Cloud capital', '9988.HK', 'amber']
};
function discoverPicture(post) {
  const art = discoverArt[post.id];
  if (art) return '<svg class="d-art" viewBox="' + art.box + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><image href="discover-covers.jpg" width="707" height="1536"/></svg>';
  const [type,title,ticker,theme] = discoverNotes[post.id] || ['Community note', STOCKS[post.ticker]?.name || 'Market notes', post.ticker, 'blue'];
  return '<div class="d-poster d-'+theme+'" aria-hidden="true"><span class="d-series">'+esc(type)+'</span><b>'+esc(title)+'</b><span class="d-ticker">'+esc(ticker)+'</span></div>';
}
function discoverFilter(value) {
  group=value; history.replaceState(snapshot(),'','#discover'); render();
}
function discoverFeed(posts, filter='All'){
  const chips=['All','Research','Investor notes'].map(label=>'<button class="chip '+(label===filter?'on':'')+'" aria-pressed="'+(label===filter)+'" onclick="discoverFilter(\''+label+'\')">'+label+'</button>').join('');
  const visible=posts.filter(post=>filter==='All'||(filter==='Research'?Boolean(discoverArt[post.id]):!discoverArt[post.id]));
  // Place the two supplied editorial covers together at the head of the browse view.
  const order=post=>post.id==='byd'?0:post.id==='waymo'?1:2;
  const cards=visible.sort((a,b)=>order(a)-order(b)).map(post=>{
    const author=people[post.who]?.[0]||post.publisher, liked=S.likes.includes(post.id), safeId=esc(post.id);
    return '<article class="d-card"><button class="d-open" onclick="openPost(\''+safeId+'\')" aria-label="'+esc('Open '+post.title)+'">'+discoverPicture(post)+(discoverArt[post.id]?'<span class="d-publisher">'+esc(post.publisher)+'</span>':'')+'<span class="d-title">'+esc(post.title)+'</span></button><div class="d-meta"><button class="d-author" onclick="openProfile(\''+esc(post.who)+'\')" aria-label="'+esc('View '+author+' profile')+'">'+avatar(post.who)+'<span>'+esc(author)+'</span></button><button class="d-like '+(liked?'on':'')+'" aria-label="'+(liked?'Unlike':'Like')+' post" aria-pressed="'+liked+'" onclick="toggle(\'likes\',\''+safeId+'\')">'+ic('heart')+' <span>'+(post.reactions+Number(liked))+'</span></button></div></article>';
  }).join('');
  return '<div class="chips d-filters" aria-label="Post categories">'+chips+'</div><div class="d-grid">'+cards+'</div>';
}
