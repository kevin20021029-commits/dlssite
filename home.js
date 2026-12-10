function isSharedTrade(post) {
  return post.kind === 'purchase' || post.kind === 'sale';
}

function feedStockQuote(post) {
  const symbol = post.ticker;
  if (!Object.hasOwn(STOCKS, symbol)) return '';
  const stock = STOCKS[symbol];
  const code = marketCode(symbol);
  const amount = marketAmount(symbol, stock.price);
  const move = marketSign(stock.change);
  const label = 'Open demo quote for ' + stock.name + ', ' + code + ', ' + amount + ', ' + move;
  return `<button type="button" class="feed-stock" onclick="openQuote(${esc(JSON.stringify(symbol))})" aria-label="${esc(label)}">
    <span class="feed-stock-name">${esc(stock.name)} <small>${esc(code)}</small></span>
    <span class="feed-stock-price">${esc(amount)}</span>
    <b class="${stock.change < 0 ? 'down' : 'up'}">${esc(move)}</b>
  </button>`;
}

function feedThreadPreview(post) {
  const reply = added(post.id).at(-1) || post.comments[0];
  if (!reply) return '';
  const [person, text] = reply;
  const name = person === 'me' ? 'You' : people[person][0];
  return `<button type="button" class="feed-reply" onclick="openPost(${esc(JSON.stringify(post.id))}, 'discussion')">
    <span class="feed-reply-content"><strong>${esc(name)}</strong> ${esc(text)}</span>
    <span class="visually-hidden">Open discussion on ${esc(post.title)}</span>
  </button>`;
}

function followingStory(post) {
  const id = esc(JSON.stringify(post.id));
  const author = esc(JSON.stringify(post.who));
  const trade = isSharedTrade(post);
  const name = post.who === 'me' ? 'You' : people[post.who][0];
  const count = post.comments.length + added(post.id).length;
  const editorial = Boolean(discoverArt[post.id]);
  const excerptId = esc('sh-excerpt-' + post.id);
  const provenance = post.tradeOrigin === 'demo-order' ? 'Shared from a demo order' : 'Self-reported';
  const activity = trade ? provenance : post.kind === 'comment' ? 'Commented' : editorial ? 'Shared a story' : 'Posted';
  let content;
  if (editorial) {
    content = `<span class="sh-title" id="${excerptId}">${esc(post.text)}</span>
      <span class="sh-reference"><span class="sh-reference-cover">${discoverPicture(post)}</span>
        <span class="sh-reference-copy"><span>${esc(post.publisher)}</span><b>${esc(post.title)}</b></span>
      </span>`;
  } else if (trade) {
    content = `<span class="sh-trade-side">${post.kind === 'purchase' ? 'Bought' : 'Sold'} ${esc(STOCKS[post.ticker]?.name || post.ticker)}</span>
      <span class="sh-trade-rationale" id="${excerptId}">${esc(post.text || post.title)}</span>`;
  } else {
    content = `<span class="sh-title">${esc(post.title)}</span><span class="sh-preview" id="${excerptId}">${esc(post.text)}</span>`;
  }
  return `<article class="sh-story">
    <div class="sh-byline">
      <button type="button" class="sh-author" onclick="openProfile(${author})" aria-label="${esc(post.who === 'me' ? 'View your profile' : 'View ' + name + ' profile')}">
        ${avatar(post.who)}<strong>${esc(name)}</strong>
      </button>
      <span class="sh-activity">${esc(activity)} <span aria-hidden="true">·</span> ${esc(postTime(post))}</span>
    </div>
    <h2 class="sh-headline"><button type="button" class="sh-open" aria-label="${esc('Open ' + post.title)}" aria-describedby="${excerptId}" onclick="openPost(${id})">${content}</button></h2>
    ${feedStockQuote(post)}
    ${feedThreadPreview(post)}
    <div class="sh-actions">
      <button type="button" onclick="openPost(${id}, 'discussion')" aria-label="${esc('Open discussion on ' + post.title)}">
        ${ic('comment')}${count ? count + (count === 1 ? ' comment' : ' comments') : 'Comment'}
      </button>
      <button type="button" class="sh-ask" onclick="askPost(${id})" ${agentAskAttributes('about ' + post.title)}>${ic('arti')}${agentAskText()}</button>
      ${postSaveButton(post,'sh-save',true)}
    </div>
  </article>`;
}

function homeTradeAttention() {
  const ready = tradePlans().filter(plan => plan.status === 'ready');
  const plan = ready.sort((a, b) => Date.parse(b.matched.at) - Date.parse(a.matched.at))[0];
  if (!plan) return '';
  const stock = STOCKS[plan.symbol];
  const ticker = plan.symbol.replace(/^0+(?=\d)/, '');
  const quantity = plan.qty.toLocaleString('en-HK') + (plan.qty === 1 ? ' share' : ' shares');
  const title = 'Review your ' + ticker + ' limit order';
  const summary = plan.side + ' ' + quantity + ' of ' + stock.name;
  return `<section class="sh-plan" aria-label="Demo plan ready for review">
    <button type="button" class="sh-plan-review" data-plan="${esc(plan.id)}" onclick="tradeReviewPlan(this.dataset.plan, this)" aria-label="${esc(title + ', ' + summary)}">
      <span class="sh-plan-copy">
        <strong>${esc(title)}</strong>
        <span class="sh-plan-detail"><span class="sh-plan-status">Ready</span> · ${esc(plan.side + ' ' + quantity)}<span class="sh-plan-issuer"> of ${esc(stock.name)}</span></span>
      </span>
      <span class="sh-plan-arrow" aria-hidden="true">${ic('back')}</span>
    </button>
  </section>`;
}

function homeNewsPreview() {
  const holding = marketNewsItems('portfolio')[0];
  const watched = holding ? null : marketNewsItems('watchlist')[0];
  const item = holding || watched || marketNewsItems('all')[0];
  if (!item) {
    return `<section class="sh-news" aria-label="Market news">
      <button type="button" class="sh-news-all" onclick="openMarketNews('all')">Browse market news <span aria-hidden="true">→</span></button>
    </section>`;
  }
  const stock = STOCKS[item.ticker].name;
  const relation = holding ? 'In your portfolio · ' + stock : watched ? 'On your watchlist · ' + stock : 'Market news';
  const read = esc('openPost(' + JSON.stringify(item.id) + ')');
  return `<section class="sh-news" aria-label="Market news">
    <button type="button" class="sh-news-story" onclick="${read}">
      <span class="sh-news-meta"><span>${esc(relation)}</span><span class="sh-news-source">${esc(item.publisher)}</span></span>
      <strong>${esc(item.title)}</strong>
    </button>
    <button type="button" class="sh-news-all" aria-label="All news" onclick="openMarketNews('all')">All news <span aria-hidden="true">→</span></button>
  </section>`;
}

function simpleHome(tab, group) {
  const isDiscover = tab === 'Discover';
  const switcher = ['Following', 'Discover'].map(label => {
    const selected = label === (isDiscover ? 'Discover' : 'Following');
    return `<button type="button" class="sh-tab" ${selected ? 'aria-current="page"' : ''} onclick="setTab('${label}')">${label}</button>`;
  }).join('');
  const top = `<h1 class="sh-reader-heading">Home</h1>${agentBrief()}${homeNewsPreview()}<div class="sh-bar">
    <nav class="sh-tabs" aria-label="Home feeds">${switcher}</nav>
    <button type="button" class="sh-compose" onclick="go('compose')">${ic('pen')}Post</button>
  </div>`;
  let body;
  if (isDiscover) {
    const publicPosts = news().filter(post => post.audience !== 'followers' && post.tradeOrigin !== 'demo-order');
    body = discoverFeed(publicPosts, group) + `<button type="button" class="sh-leader" onclick="go('journal')">Weekly leaderboard</button>`;
  } else {
    const tradesOnly = followingFilter === 'trades';
    const controls = `<div class="sh-filters" role="group" aria-label="Filter posts from people you follow">
      <button type="button" aria-pressed="${!tradesOnly}" onclick="setFollowingFilter('all')">All posts</button>
      <button type="button" aria-pressed="${tradesOnly}" onclick="setFollowingFilter('trades')">Shared trades</button>
    </div>`;
    const posts = news().filter(post => {
      if (tradesOnly && !isSharedTrade(post)) return false;
      return S.following.includes(post.who) || (post.who === 'me' && (S.following.length || S.posts.some(own => own.id === post.id)));
    });
    if (tradesOnly && !posts.length) {
      body = controls + `<section class="sh-empty"><h2>No shared trades yet</h2>
        <p>Trades appear here when you or someone you follow chooses to share one.</p>
        <button type="button" class="sh-discover" onclick="setFollowingFilter('all')">See all posts</button>
      </section>`;
    } else {
      const empty = !posts.length ? `<section class="sh-empty">
        <h2>${S.following.length ? 'No recent posts' : 'Who do you want to follow?'}</h2>
        <p>Find an investor in Discover and follow them to see their posts here.</p>
        <button type="button" class="sh-discover" onclick="setTab('Discover')">Explore Discover</button>
      </section>` : '';
      body = controls + empty + posts.map(followingStory).join('');
    }
  }
  return '<section class="simple-home" aria-label="' + (isDiscover ? 'Discover' : 'Following') + ' feed">' + top + body + '</section>';
}
