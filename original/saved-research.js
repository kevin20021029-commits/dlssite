// Profile bookmarks and account-specific simulated filing evidence are separate sources.
function savedResearchReply(mode='digest',symbol=''){
  const saved=new Set(Array.isArray(S.bookmarks)?S.bookmarks:[]);
  const posts=news().filter(p=>saved.has(p.id)&&(!symbol||p.ticker===symbol));
  const account=currentSecuritiesAccount();
  const brief=S.agentBrief?.accountId===account.id?S.agentBrief:null;
  const hasBydSource=posts.some(p=>p.id==='byd');
  const canReviewWatch=hasBydSource&&Boolean(brief?.hasUpdate||brief?.stage==='watching');
  const savedLink=agentActionButton('Open Profile → Saved','saved');
  const watchLink=canReviewWatch?agentActionButton('View BYD filing watch','filing'):'';
  const kind=Object.hasOwn(STOCKS,symbol)?STOCKS[symbol].name+' ':'';
  const answer=(body,links)=>({
    body:body+'<div class="nfarti-actions">'+links+'</div>',actions:[],savedResearch:{mode,symbol}
  });

  if(!posts.length){
    const message=symbol?'There are no saved '+kind+'posts available to read.':'Your Saved list has no posts available to read. Save a post from its reader, then ask for a catch-up.';
    return answer('<p>'+esc(message)+'</p>',savedLink+agentActionButton('Explore Discover','discover'));
  }
  if(mode==='notify'){
    const detail=canReviewWatch?'For the saved BYD research, your '+esc(account.label)+' account has a filing watch you can review.':'You can return to the saved posts and their discussions to check the evidence.';
    return answer('<p>Saving a post keeps it in your profile. This demo does not send background notifications for saved ideas.</p><p>'+detail+'</p>',watchLink+savedLink);
  }
  const editorial=new Map(marketNewsItems('all').map(p=>[p.id,p]));
  let body='<p><b>Saved research</b> · '+posts.length+' '+esc(kind)+'post'+(posts.length===1?'':'s')+'</p>';
  if(mode==='changes')body+='<p>Here’s the latest evidence available for your saved posts in this demo.</p>';
  for(const post of posts.slice(0,4)){
    const published=editorial.get(post.id);
    const author=Object.hasOwn(people,post.who)?people[post.who][0]:'Community member';
    const trade=['purchase','sale'].includes(post.kind);
    const origin=published?published.publisher+' · Demo editorial':author+' · '+(trade?(post.tradeOrigin==='demo-order'?'Shared demo trade':'Self-reported trade'):'Community note');
    const original=String((trade?post.text:post.source)||post.text||'').trim();
    const short=original.length>225?original.slice(0,222)+'…':original;
    const content=published?published.summary:short?'“'+short+'”':'';
    const attached=!published&&!trade&&post.source&&post.source!==post.text;
    body+='<div class="nfarti-source"><small>'+esc(origin)+'</small><p><b>'+esc(post.title)+'</b></p>'+
      (attached?'<small>Source excerpt</small>':'')+(content?'<p>'+esc(content)+'</p>':'');
    if(post.id==='byd'&&brief?.hasUpdate){
      body+='<p><b>Simulated filing · '+esc(account.label)+'</b><br>'+esc(briefFiling)+'</p>';
    }
    body+='<div class="nfarti-actions">'+agentCommunityButton('Read saved post','story',{id:post.id})+'</div></div>';
  }
  if(posts.length>4)body+='<p>Showing four saved posts. Open Saved for the full list.</p>';
  return answer(body,(brief?.hasUpdate&&hasBydSource?watchLink:'')+savedLink);
}
function agentSavedResearchRequest(raw){
  const q=String(raw).toLowerCase().trim();
  const saved=/\b(?:saved|bookmarks?|bookmarked)\b/.test(q);
  const catchup=/\b(?:catch(?:\s+me)?[ -]?up|recap|summari[sz]e|summary|overview|digest|brief me|review|what.*(?:new|chang(?:ed|es)?|miss(?:ed)?)|anything new|tell me about)\b/.test(q);
  const notify=/\b(?:notify|notification|notifications|alert|alerts|monitor|let me know|keep me updated|tell me when)\b/.test(q);
  const prior=nfArti.turns.at(-1)?.a.savedResearch;
  if(!saved&&!(prior&&(notify||/\b(?:what changed|anything new)\b/.test(q))))return null;
  const changes=/\b(?:changes?|changed|updates?|new|missed)\b/.test(q);
  if(!catchup&&!notify&&!changes)return null;
  if(/^(?:buy|sell|place|draft|publish|write|unsave|remove|delete|cancel)\b/.test(q))return null;
  const symbol=agentCommunitySymbol(q)||(!saved&&prior?.symbol)||'';
  return savedResearchReply(notify?'notify':changes?'changes':'digest',symbol);
}
