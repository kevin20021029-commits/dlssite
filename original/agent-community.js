// Resolve posts against the current reader's feed, including follower-only visibility.
const agentCommunityThemes = [
  [/\b(?:waymo|robotaxi|robotaxis)\b/i, 'GOOGL'],
  [/\b(?:french plant|france|feasibility|electric vehicles)\b/i, '1211'],
  [/\b(?:dividend|dividends|telecom)\b/i, '0941'],
  [/\b(?:buyback|buybacks)\b/i, '0700'],
  [/\b(?:cloud|baba)\b/i, '9988']
];
function agentCommunitySymbol(text) {
  const words = text.toLowerCase().match(/[a-z\d]+/g) || [];
  const name = ' ' + words.join(' ') + ' ';
  for (const [id, stock] of Object.entries(STOCKS)) {
    if (name.includes(' ' + stock.name.toLowerCase() + ' ')) return id;
    if (words.includes(id.toLowerCase()) || (/^\d+$/.test(id) && words.some(w => /^\d+$/.test(w) && Number(w) === Number(id)))) return id;
  }
  return agentCommunityThemes.find(([pattern]) => pattern.test(text))?.[1];
}
function agentCommunityStory(text) {
  const posts = news();
  const q = text.toLowerCase();
  const named = posts.find(p => p.title && q.includes(p.title.toLowerCase()));
  if (named) return named;
  const symbol = agentCommunitySymbol(text);
  const context = nfArti.context;
  if (!symbol && context?.type === 'research' && (/\b(this|that|here|it)\b/i.test(text) || /^(?:(?:please |show |me |the |open |view |read |see |summari[sz]e )*(?:discussion|comments?|source|evidence|story|article|post|source passage)|what does the source (?:actually )?say)\W*$/i.test(text) || /^(?:draft|write|leave|add|post|send) (?:a )?(?:reply|comment)\s*$/i.test(text))) {
    return posts.find(p => p.id === context.postId);
  }
  if (!symbol) return null;
  const matches = posts.filter(p => p.ticker === symbol);
  if (/\b(?:sale|sold|purchase|bought|trade)\b/i.test(text)) {
    const kind = /\b(?:sale|sold)\b/i.test(text) ? 'sale' : /\b(?:bought|purchase)\b/i.test(text) ? 'purchase' : null;
    return matches.find(p => kind ? p.kind === kind : ['sale','purchase'].includes(p.kind));
  }
  return matches.find(p => !['purchase','sale'].includes(p.kind)) || matches[0];
}
function agentCommunityButton(label, action, data = {}) {
  const fields = Object.entries({account:currentSecuritiesAccount().id, ...data})
    .map(([key, value]) => ' data-' + key + '="' + esc(value) + '"').join('');
  return '<button type="button" data-community-action="' + action + '"' + fields +
    ' onclick="agentCommunityOpen(this)">' + esc(label) + '</button>';
}
function agentCommunityOpen(button) {
  const {account, communityAction:action, id, symbol, title, text} = button.dataset;
  if (account !== currentSecuritiesAccount().id) { toast('Select the original account to open this action.'); return; }
  if (action === 'follow' || action === 'unfollow') {
    if (id === 'me' || !Object.hasOwn(people,id)) return;
    closeArti();
    if (S.following.includes(id) !== (action === 'follow')) follow(id);
    return;
  }
  if (action === 'post') {
    closeArti(); go('compose');
    document.getElementById('headline').value = title || '';
    document.getElementById('body').value = text || '';
    const select = document.getElementById('asset');
    select.value = Object.hasOwn(STOCKS, symbol) ? symbol : '';
    select.required = true;
    document.getElementById(text ? 'headline' : 'body').focus();
    return;
  }
  const target = news().find(p => p.id === id);
  if (!target) { toast('This post is no longer visible to you.'); return; }
  closeArti();
  if (action === 'save' || action === 'unsave') {
    const savePost = action === 'save';
    if (S.bookmarks.includes(id) !== savePost) toggle('bookmarks',id);
    toast(savePost ? 'Added to Saved posts' : 'Removed from Saved posts');
    return;
  }
  openPost(id, action === 'reply' || action === 'discussion' ? 'discussion' : 'story');
  if (action === 'reply') {
    const reply = document.getElementById('reply');
    reply.value = text || ''; reply.focus();
  }
  if (action === 'source') {
    const panel = document.querySelector('#main .source');
    if (panel) { panel.open = true; panel.querySelector('summary')?.focus(); }
  }
}
function agentAskQuoteDiscussion(symbol,opener){
  if(!Object.hasOwn(STOCKS,symbol))return;
  opener?.focus?.({preventScroll:true});
  ask({type:'tickerDiscussion',symbol},'Summarize this discussion');
}
function agentTickerDiscussion(symbol,mode='summary'){
  const posts=quoteDiscussionPosts(symbol);
  const name=STOCKS[symbol].name;
  const compact=value=>{
    const text=String(value||'').replace(/\s+/g,' ').trim();
    return text.length>160?text.slice(0,157)+'…':text;
  };
  const author=id=>Object.hasOwn(people,id)?people[id][0]:'Community member';
  const replies=post=>[...(post.comments||[]),...added(post.id)];
  const total=posts.reduce((sum,post)=>sum+replies(post).length,0);
  const replyCount=n=>n+' '+(n===1?'reply':'replies');
  let body='<p>'+esc(name)+' has '+posts.length+' visible '+(posts.length===1?'post':'posts')+' and '+replyCount(total)+'.</p>';
  const focus=mode==='replies'?posts.filter(p=>replies(p).length):posts;
  for(const post of focus.slice(0,3)){
    const comments=replies(post);
    const excerpts=mode==='replies'?comments.slice(-2):comments.slice(-1);
    body+='<div class="nfarti-source"><b>'+esc(post.title)+'</b>';
    if(mode!=='replies')body+='<p>'+esc(author(post.who))+': “'+esc(compact(post.text||post.title))+'”</p>';
    for(const [who,text] of excerpts)body+='<p>'+esc(author(who))+' replied: “'+esc(compact(text))+'”</p>';
    body+='<div class="nfarti-actions">'+agentCommunityButton('Open discussion · '+replyCount(comments.length),'discussion',{id:post.id})+'</div></div>';
  }
  if(focus.length>3)body+='<p>Showing 3 of '+focus.length+' visible threads.</p>';
  if(!posts.length)body+='<div class="nfarti-actions">'+agentCommunityButton('Write a note about '+name,'post',{symbol})+'</div>';
  return {body,actions:[],discussion:{symbol,mode}};
}
function agentResearchNoteReply(symbol = '', warning = '') {
  const researchNote = {account:currentSecuritiesAccount().id, stage:symbol ? 'draft' : 'symbol', symbol};
  if (!symbol || !Object.hasOwn(STOCKS,symbol)) {
    return {body:'<p>' + (warning ? esc(warning) + ' ' : '') + 'Which stock should the research note cover? Enter a ticker or company name, such as 700 for Tencent or AAPL for Apple.</p>', actions:[], researchNote:{...researchNote,stage:'symbol',symbol:''}};
  }
  const stock = STOCKS[symbol];
  const title = 'Research note on ' + stock.name;
  const editorial = marketNewsItems('all',symbol)[0];
  // Only public sample sources belong in a draft that can be shared outside the reader's network.
  const community = editorial ? null : originals.find(p => p.ticker === symbol && p.kind === 'post' && !p.tradeOrigin && (!p.audience || p.audience === 'public'));
  const source = editorial || community;
  const paragraphs = ['Demo quote · ' + marketCode(symbol) + ' at ' + marketAmount(symbol,stock.price) + ', ' + marketSign(stock.change) + ' on the day.'];
  if (editorial) paragraphs.push(editorial.publisher + ' (sample editorial coverage) · ' + editorial.summary);
  if (community) paragraphs.push('Public investor note · ' + people[community.who][0] + ' asks “' + community.title + '”');
  const questions = {
    '1211':'Has BYD signed a site agreement or disclosed a capital budget for France?',
    'GOOGL':'What evidence would distinguish a Waymo pilot from a sustained commercial service?',
    '0941':'How much operating cash flow remains after network investment?',
    '9988':'How does cloud infrastructure spending compare with cloud revenue?'
  };
  paragraphs.push('Question for the next filing · ' + (questions[symbol] || 'Which change in ' + stock.name + '’s next results would matter most, and how does it compare with the previous period?'));
  const buttons = agentCommunityButton('Edit research note','post',{symbol,title,text:paragraphs.join('\n\n')}) +
    (source ? agentCommunityButton('Read source','story',{id:source.id}) : '');
  const coverage = source ? '' : '<p>The demo has no public research article for this stock.</p>';
  return {body:'<div class="nfarti-source"><b>' + esc(title) + '</b>' + paragraphs.map(p => '<p>' + esc(p) + '</p>').join('') + '</div>' + coverage +
    '<p>You can edit this draft before choosing Publish post.</p><div class="nfarti-actions">' + buttons + '</div>', actions:source ? [] : ['quote/' + symbol], researchNote};
}
function agentResearchNoteRequest(q) {
  const command = q.match(/^(?:draft|write|compose|create|prepare|start|spin\s+up)\s+(?:me\s+)?(?:an?\s+|my\s+)?research note(?:\s+(?:about|on|for|regarding)\s+(.+?))?[.!?]*$/i);
  const pending = nfArti.turns?.at(-1)?.a?.researchNote;
  if (!command && !(pending?.stage === 'symbol' && pending.account === currentSecuritiesAccount().id)) return null;
  if (!command && /^(?:cancel(?: request)?|stop|never ?mind)[.!?]*$/i.test(q)) return {body:'<p>Research note draft canceled.</p>',actions:[]};
  if (!command && /^(?:add|buy|sell|set|open|show|edit|switch|how|what|which|compare|manage|remove|list|summari[sz]e|draft|write|save|follow|watch|track|review|catch|take|go|read|pay|explain|place|alert|notify)\b/i.test(q)) return null;
  const subject = String(command ? command[1] || '' : q).trim().replace(/[.!?]+$/,'').replace(/^\$/,'');
  if (command && /[:：]|\s+(?:saying|that says|that reads)\s+/i.test(subject)) return null;
  const contextual = !subject || /^(?:this|that)(?: stock| company)?$/i.test(subject);
  const symbol = contextual ? nfAgentContextStock() : nfAgentInstrument(subject);
  return agentResearchNoteReply(symbol || '',symbol || contextual ? '' : 'I couldn’t match that to a demo stock.');
}
function agentCommunityRequest(msg) {
  const response = (paragraph, buttons = '', extra = '') => ({
    body:'<p>' + esc(paragraph) + '</p>' + extra + (buttons ? '<div class="nfarti-actions">' + buttons + '</div>' : ''), actions:[]
  });
  const nav = (label, id) => response(label + ' is available here.', agentActionButton(label, id));
  const text = String(msg || '').trim();
  const q = text.replace(/^(?:(?:please|can you|could you|help me|i want to|i’d like to|i'd like to)\s+)+/i, '');
  const researchNote = agentResearchNoteRequest(q);
  if (researchNote) return researchNote;
  if (/^how (?:do|can|would) i (?:write|publish|draft|create|compose|share|make) (?:an? |my )?(?:community |research )?(?:post|note)\b/i.test(q)) {
    return response('Open the composer, add a headline and your perspective, and choose the related stock. Review the draft, then choose Publish post to share it with the demo community.',agentActionButton('Write a post','compose'));
  }
  const ctx=nfArti.context;
  const summaryRequest=/^(?:summari[sz]e|what|which|why|who|how|show|read|compare|any)\b/i.test(q)&&
    /\b(?:discussion|comments?|replies|opinions?|viewpoints?|sentiment|saying|conversation|people think)\b/i.test(q);
  if(summaryRequest&&['tickerDiscussion','quote'].includes(ctx?.type)){
    return agentTickerDiscussion(agentCommunitySymbol(q)||ctx.symbol,/\b(?:replies|comments)\b/i.test(q)?'replies':'summary');
  }
  const divider = /[:：]|\s+(?:saying|that says|that reads)\s+/i.exec(q);
  const command = (divider ? q.slice(0, divider.index) : q).trim();
  const contents = divider ? q.slice(divider.index + divider[0].length).trim() : '';
  const draft = command.match(/^(?:(?:draft|write|compose|create|prepare|make|leave|add|publish|post|send|start)\s+(?:me\s+)?(?:an?\s+|my\s+)?(?:community\s+|research\s+)?(post|note|reply|comment)\b|^(reply|comment)\s+(?:to|on)\b)/i);
  if (draft) {
    const kind = (draft[1] || draft[2]).toLowerCase();
    if (kind === 'reply' || kind === 'comment') {
      const target = agentCommunityStory(command);
      if (!target) return response('Which discussion would you like to reply to? Include the company or post title and your reply after a colon.');
      return response('Review your reply to “' + target.title + '” in the discussion before posting.',
        agentCommunityButton('Edit reply draft', 'reply', {id:target.id,text:contents}));
    }
    const symbol = agentCommunitySymbol(command) || agentCommunitySymbol(contents);
    const subject = command.slice(draft[0].length).replace(/^(?:\s+(?:about|on|for|regarding))?\s*/i, '').replace(/[.!?]+$/, '').trim();
    const title = symbol ? 'Research note on ' + STOCKS[symbol].name : subject ? 'Research note on ' + subject : '';
    const body = contents || (symbol ? 'What would you check in ' + STOCKS[symbol].name + '’s next filing?' : '');
    const detail = body ? '<div class="nfarti-source">' + (contents ? '' : '<b>Suggested question</b>') + '<p>' + esc(body) + '</p></div>' : '';
    return response('Review the headline, related stock and your text in the composer. Choose Publish post when you’re ready.',
      agentCommunityButton('Edit post draft', 'post', {symbol:symbol || '',title:title.slice(0,85),text:body}), detail);
  }
  const followCommand = /^(follow|unfollow|stop following)\s+(.+?)\s*[.!?]*$/i.exec(q);
  if (followCommand) {
    const query = followCommand[2].toLowerCase().replace(/^@/,'');
    const match = Object.entries(people).find(([key, [name, handle]]) =>
      [key,name.toLowerCase(),name.split(' ')[0].toLowerCase(),handle.toLowerCase().replace(/^@/,'')].includes(query));
    if (!match) return response('Which investor? Enter their name or handle as it appears on their profile.');
    const [id, [name]] = match;
    if (id === 'me') return nav('My profile','profile');
    const on = followCommand[1].toLowerCase() === 'follow';
    if (S.following.includes(id) === on) return response(on ? 'You already follow ' + name + '.' : 'You don’t currently follow ' + name + '.');
    const verb = on ? 'Follow' : 'Unfollow';
    return response(on ? 'See posts from ' + name + ' in Following.' : 'Remove ' + name + ' from your Following feed.',
      agentCommunityButton(verb + ' ' + name, on ? 'follow' : 'unfollow', {id}));
  }
  const bookmark = /^(save|unsave|bookmark|unbookmark)\s+(.+)/i.exec(q);
  if (bookmark && !/\bwatch\s?list\b/i.test(q)) {
    const target = agentCommunityStory(q);
    if (!target) return response('Which post? Include the company or post title so I can find it.');
    const on = !bookmark[1].toLowerCase().startsWith('un');
    if (S.bookmarks.includes(target.id) === on) return response(on ? 'That post is already saved.' : 'That post is not in Saved posts.',agentActionButton('View saved posts','saved'));
    return response(target.title, agentCommunityButton(on ? 'Save post' : 'Remove from saved posts', on ? 'save' : 'unsave', {id:target.id}));
  }
  const destination = [
    [/\b(?:shared trades|trade feed|trades (?:from|by) (?:people|investors)|trades (?:my|the) people i follow)\b/i, 'Shared trades', 'shared-trades'],
    [/\b(?:my audience|audience insights|my followers|follower activity)\b/i, 'My audience', 'audience'],
    [/\b(?:my saved|saved (?:posts|research|articles|stories)|bookmarks?)\b/i, 'Saved posts', 'saved'],
    [/\b(?:my profile|my own profile)\b/i, 'My profile', 'profile'],
    [/\b(?:filing watch|decision history|my filing alerts?)\b/i, 'Filing watch', 'filing'],
    [/\b(?:weekly (?:leaderboard|challenges?)|research journal|leaderboard)\b/i, 'Weekly leaderboard', 'journal'],
    [/\b(?:rewards?|points balance)\b/i, 'Rewards', 'rewards'],
    [/^(?:show(?: me)? |go to |view |open |browse )?(?:my |the )?following(?: feed)?[.!?]*$/i, 'Following', 'following'],
    [/^(?:show(?: me)? |go to |view |open |browse )?(?:the )?(?:discover(?: feed)?|community feed|research feed)[.!?]*$/i, 'Discover', 'discover'],
    [/^(?:open|show(?: me)?|go to) (?:the |my )?(?:composer|post composer)[.!?]*$/i, 'Write a post', 'compose']
  ];
  // Restrict generic navigation to navigation requests so research questions can name these topics.
  if (/^(?:open|go to|view|visit|show|browse|find|see|check|where|take me|what are my followers|who are my followers|what.*people.*follow.*trad|following|discover|my |shared trades|saved posts|rewards?|leaderboard|bookmarks?)/i.test(q)) {
    const hit = destination.find(([pattern]) => pattern.test(q));
    if (hit) return nav(hit[1],hit[2]);
  }
  const evidence = /\b(?:sources?|evidence|passage|summari[sz]e|summary)\b/i.test(q);
  const discuss = /\b(?:discuss(?:ion)?|comments?|replies|conversation|debate)\b/i.test(q);
  if (!evidence && !discuss && !/\b(?:story|stories|research|posts?|article|editorial|read|notes?)\b/i.test(q)) return null;
  const context = nfArti.context?.type;
  if (context === 'brief' && !/\b(?:post|article|story|discussion)\b/i.test(q)) return null;
  if (context === 'research' && !discuss && /^what\b/i.test(q) && !agentCommunitySymbol(q)) return null;
  if (['quote','index','order'].includes(context) && !/\b(?:post|article|story|discussion|research)\b/i.test(q) && !agentCommunitySymbol(q)) return null;
  // Keep the watchlist, order, balance, and stock-quote intents available to their existing handlers.
  if (!/^(?:open|read|find|search|show|tell|take me|go to|view|check|see|discuss|summari[sz]e|what|where|how|is there|research|source|evidence)\b/i.test(q)) return null;
  const target = agentCommunityStory(q);
  if (!target) return response('I couldn’t match that to a post you can read. Try a company or a post title, or browse Discover.', agentActionButton('Browse Discover','discover'));
  const selfReported = ['purchase','sale'].includes(target.kind);
  const id = {id:target.id};
  const detail = evidence ? '<div class="nfarti-source"><b>' + esc(target.publisher) + ' · Demo excerpt</b><p>' + esc(target.source) + '</p></div>' : '';
  const primary = discuss ? agentCommunityButton('Open discussion','discussion',id) :
    evidence && !selfReported ? agentCommunityButton('Open source passage','source',id) :
    agentCommunityButton('Read post','story',id);
  const secondary = discuss ? agentCommunityButton('Read post','story',id) : agentCommunityButton('Open discussion','discussion',id);
  return response(target.title, primary + secondary, detail);
}
