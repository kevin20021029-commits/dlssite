// Reading belongs to the social profile. Wallet activity follows the selected securities account.
const myReadDay = 86400000;
const myReadOffset = 8 * 3600000;
const myReadTopics = {
  byd:'EV manufacturing', waymo:'Robotaxis', chips:'Cloud infrastructure', mobile:'Dividends'
};
let myReadTimer = null, myReadArticle = '', myReadSince = 0, myReadElapsed = 0;
let myAccountMode = '';

function myReadDate(time) {return new Date(time + myReadOffset).toISOString().slice(0,10);}
function myResearchPosts() {return news().filter(p => !['purchase','sale'].includes(p.kind) && !p.tradeOrigin);}
function myArticleViews() {
  return Array.isArray(S.articleViews) ? S.articleViews.filter(v => v && typeof v.id === 'string' && Number.isFinite(v.at) && v.at > 0) : [];
}
function recordArticleView(id, at = Date.now()) {
  if (!myResearchPosts().some(p => p.id === id) || !Number.isFinite(at)) return false;
  const records = myArticleViews(), day = myReadDate(at);
  if (records.some(v => v.id === id && myReadDate(v.at) === day)) return false;
  S.articleViews = [{id,at}, ...records.filter(v => v.at >= at - 14*myReadDay)].slice(0,400);
  save();
  return true;
}
function myAccountObserveRoute(page, id) {
  const active = page === 'story' && myResearchPosts().some(p => p.id === id) ? id : '';
  if (active !== myReadArticle) {
    clearTimeout(myReadTimer);
    myReadTimer = null; myReadArticle = active; myReadSince = 0; myReadElapsed = 0;
  }
  if (!active || myReadElapsed >= 8000) return;
  if (document.hidden) {
    if (myReadSince) myReadElapsed += Math.max(0, Date.now() - myReadSince);
    clearTimeout(myReadTimer); myReadTimer = null; myReadSince = 0;
    if (myReadElapsed >= 8000) recordArticleView(active);
    return;
  }
  if (myReadTimer !== null) return;
  myReadSince = Date.now();
  myReadTimer = setTimeout(() => {
    myReadTimer = null;
    if (myReadArticle !== active || document.hidden) return;
    myReadElapsed = 8000; myReadSince = 0; recordArticleView(active);
  }, Math.max(0,8000 - myReadElapsed));
}
document.addEventListener('visibilitychange', () => myAccountObserveRoute(route,pid));

function myExampleViews(posts, now) {
  const start = Date.parse(myReadDate(now)+'T00:00:00+08:00');
  const days = [[6,19,'byd'],[5,12,'chips'],[4,20,'waymo'],[3,9,'byd'],[2,20,'mobile'],[2,21,'byd'],[1,19,'chips']];
  return days.filter(item => posts.some(p => p.id === item[2])).map(([d,h,id]) => ({id,at:start - d*myReadDay + h*3600000})).sort((a,b) => b.at-a.at);
}
function myAccountSetMode(mode) {
  if (mode !== 'mine' && mode !== 'example') return;
  myAccountMode = mode;
  render();
  document.querySelector('#main [data-reading-mode="'+mode+'"]')?.focus({preventScroll:true});
}
function myAccountInsights() {
  const now = Date.now(), posts = myResearchPosts();
  const recent = myArticleViews().filter(v => v.at <= now && myReadDate(v.at) >= myReadDate(now - 6*myReadDay) && posts.some(p => p.id === v.id)).sort((a,b) => b.at-a.at);
  const accessible = news(), saved = accessible.filter(p => S.bookmarks.includes(p.id));
  const comments = accessible.map(p => ({id:p.id,count:added(p.id).filter(r => r?.[0] === 'me').length})).filter(x => x.count);
  const mode = myAccountMode || (recent.length || saved.length || comments.length ? 'mine' : 'example');
  const views = mode === 'example' ? myExampleViews(posts,now) : recent;
  const included = new Set(views.map(v => v.id));
  if (mode === 'mine') {
    saved.forEach(p => included.add(p.id));
    comments.forEach(c => included.add(c.id));
  }
  const sectors = new Map(), topics = new Map();
  for (const post of posts.filter(p => included.has(p.id))) {
    const stock = STOCKS[post.ticker];
    if (stock) sectors.set(stock.sector, (sectors.get(stock.sector) || 0) + 1);
    const topic = myReadTopics[post.id] || stock?.name;
    if (topic && !topics.has(topic)) topics.set(topic,post);
  }
  const days = Array.from({length:7}, (_,i) => {
    const stamp = now - (6-i)*myReadDay, date = new Date(stamp);
    return {day:date.toLocaleDateString('en-HK',{timeZone:'Asia/Hong_Kong',weekday:'short'}),date:myReadDate(stamp),count:views.filter(v => myReadDate(v.at) === myReadDate(stamp)).length};
  });
  const periods = [0,0,0,0];
  for (const v of views) {
    const h = new Date(v.at + myReadOffset).getUTCHours();
    periods[h < 6 ? 0 : h < 12 ? 1 : h < 18 ? 2 : 3]++;
  }
  const peak = Math.max(...periods), period = peak && periods.filter(n=>n===peak).length===1 ? ['Overnight','Morning','Afternoon','Evening'][periods.indexOf(peak)] : peak?'Mixed hours':'—';
  return {mode,posts,views,days,period,sectors:[...sectors].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])),topics:[...topics],saved:saved.length,comments:comments.reduce((n,c)=>n+c.count,0)};
}
function mySemanticIcon(key) {return '<span class="my-dest-icon" aria-hidden="true">'+ic(key)+'</span>';}
function myAccountLink(icon,title,detail,action,extra='') {
  return '<button type="button" class="my-dest" onclick="'+esc(action)+'" '+extra+'>'+mySemanticIcon(icon)+'<span><b>'+esc(title)+'</b><small>'+esc(detail)+'</small></span><i aria-hidden="true">›</i></button>';
}
function myAccountScreen() {
  const data=myAccountInsights(), ex=data.mode==='example', maximum=Math.max(1,...data.days.map(x=>x.count));
  const listed=new Set(data.views.map(v=>v.id)), recent=[...listed].slice(0,3).map(id=>data.posts.find(p=>p.id===id));
  const dates=data.days.map(day=>'<li aria-label="'+esc(day.date+' · '+day.count+' reads')+'"><span aria-hidden="true"><i style="--my-level:'+Math.round(day.count*100/maximum)+'%"></i></span><small aria-hidden="true">'+day.day+'</small></li>').join('');
  const modeButton=(mode,label)=>'<button type="button" data-reading-mode="'+mode+'" aria-pressed="'+(data.mode===mode)+'" onclick="myAccountSetMode(\''+mode+'\')">'+label+'</button>';
  const recentPosts=recent.map(p=>myAccountLink('markets',p.title,p.publisher,'openPost('+JSON.stringify(p.id)+')')).join('');
  const topics=data.topics.slice(0,4).map(([label,p])=>'<button type="button" onclick="'+esc('openPost('+JSON.stringify(p.id)+')')+'">'+esc(label)+' <span aria-hidden="true">↗</span></button>').join('');
  const sectors=data.sectors.slice(0,3).map(([sector,n])=>'<li><span>'+esc(sector)+'</span><strong>'+n+' '+(n===1?'article':'articles')+'</strong></li>').join('');
  const activity=Array.isArray(S.activity)?S.activity:[], pays=activity.filter(a=>a?.detail==='Card payment · Demo').length, tops=activity.filter(a=>a?.title==='Card top-up').length;
  const account=currentSecuritiesAccount(), shownName=agentDisplayName();
  const walletText=pays||tops?account.label+' · '+pays+' card '+(pays===1?'payment':'payments')+' · '+tops+' '+(tops===1?'top-up':'top-ups'):account.label+' · No card activity yet';
  return `<div class="my-dashboard">
    <header class="my-account-header"><h1>My Account</h1><button type="button" onclick="openProfile('me')">Social profile <span aria-hidden="true">↗</span></button></header>
    <nav class="my-access" aria-label="Financial accounts">
      ${myAccountLink('trade','Trading Account','Balances & orders',"go('tradingAccount')")}
      ${myAccountLink('wallet','Wallet',walletText,"go('wallet')")}
    </nav>
    <section class="my-insight" aria-labelledby="my-reading-title">
      <div class="my-section-head"><h2 id="my-reading-title">Reading</h2><div class="my-segment" role="group" aria-label="Reading data">${modeButton('mine','My activity')}${modeButton('example','Example')}</div></div>
      <div class="my-caption">${ex?'Example reading week':'Past 7 days'} · Hong Kong time</div>
      <div class="my-reading-metrics"><div><b>${listed.size}</b><span>Articles read</span></div><div><b>${data.days.filter(d=>d.count).length} <small>/ 7</small></b><span>Reading days</span></div><div><b>${data.period}</b><span>Most active time</span></div></div>
      <ol class="my-chart" aria-label="Article reads per day">${dates}</ol>
      <div class="my-interests"><div><h3>Focus sectors</h3>${sectors?'<ul>'+sectors+'</ul>':'<p>Your sectors appear as you read, save or comment on research.</p>'}</div><div><h3>Topics in focus</h3>${topics?'<div class="my-topics">'+topics+'</div>':'<p>Explore a story to start your topic history.</p>'}</div></div>
      <p class="my-note">${ex?'These sample reads illustrate how your activity appears.':'Interests reflect this week’s reading and your current saves and comments.'}</p>
      ${recentPosts?'<details class="my-recent"><summary>'+ (ex?'Example articles':'Recently read')+'</summary>'+recentPosts+'</details>':'<button class="my-text-link" type="button" onclick="setTab(\'Discover\')">Explore research <span aria-hidden="true">→</span></button>'}
    </section>
    ${myAccountActivity(data)}
    <details class="my-preferences" id="my-preferences"><summary>Preferences</summary>${myAccountLink('arti','Agent name',account.label+' · '+shownName,'openAgentName(this)','data-agent-name-opener="account" aria-haspopup="dialog"')}<fieldset><legend>Opening screen</legend>${['home','watchlist'].map(value=>'<label><input type="radio" name="my-start" value="'+value+'" '+(S.start===value?'checked':'')+' onchange="myAccountOpening(this.value)"> '+(value==='home'?'Home':'Watchlist')+'</label>').join('')}</fieldset></details>
    <nav class="preview-links" aria-label="Prototype options"><a href="../guest.html#browse">Try the guest journey</a><a href="../index.html">Compare Home layouts</a></nav>
    <footer class="my-mobile-brand"><b>DLS</b><span>Powered by NeuralFin</span></footer>
  </div>`;
}
function myAccountActivity(data){
  const view=accountActivityView||'saved', comments=view==='comments';
  const tabs=[['saved','Saved',data.saved],['comments','Comments',data.comments]].map(([id,label,count])=>`<button type="button" data-account-activity="${id}" aria-pressed="${id===view}" aria-controls="my-activity-list" onclick="myAccountSetActivity('${id}')">${label} <span>${count}</span></button>`).join('');
  const rows=news().flatMap(post=>{
    if(!comments)return S.bookmarks.includes(post.id)?[myAccountLink('watchlist',post.title,post.publisher,'openPost('+JSON.stringify(post.id)+')')]:[];
    const replies=added(post.id).filter(entry=>entry?.[0]==='me');
    if(!replies.length)return [];
    const snippet=String(replies.at(-1)[1]);
    return [myAccountLink('comment',post.title,snippet.length>110?snippet.slice(0,107)+'…':snippet,'openPost('+JSON.stringify(post.id)+',"discussion")')];
  }).join('');
  const empty=comments?'Your comments will appear here when you join a discussion.':'Posts you save will appear here.';
  return `<section class="my-activity" aria-label="Saved posts and comments"><div class="my-activity-switch" role="group" aria-label="Activity view">${tabs}</div><div id="my-activity-list" aria-label="${comments?'Your comments':'Saved posts'}">${rows||'<p class="my-activity-empty">'+empty+'</p>'}</div></section>`;
}
function myAccountSetActivity(view){
  if(route!=='account'||!['saved','comments'].includes(view))return;
  accountActivityView=view;
  history.replaceState(snapshot(),'','#'+routeHash());
  render();
  document.querySelector('[data-account-activity="'+view+'"]')?.focus({preventScroll:true});
}
function myAccountRevealActivity(){
  const tab=document.querySelector('.my-activity-switch [aria-pressed="true"]');
  if(tab){tab.scrollIntoView({block:'center'});tab.focus({preventScroll:true});}
}
function myAccountOpening(value) {
  if(!['home','watchlist'].includes(value))return;
  walletPreference(value);
  const group=document.getElementById('my-preferences');
  if(group){group.open=true;group.querySelector('input[value="'+value+'"]')?.focus({preventScroll:true});}
}
