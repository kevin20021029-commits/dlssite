const homePrompts = {
  portfolio: 'Summarize my portfolio today.',
  news: 'Show me today’s important market news.',
  order: 'Prepare an order for 01709.HK.',
  review: 'Review my draft limit order for 01709.HK.',
  claim: 'What’s confirmed about BYD’s plans in France?',
  filing: 'Show me the filing behind this update.',
  watch: 'Show my BYD filing watch.'
};

const homeStories = {
  byd: {
    initials: 'MC',
    author: 'Mei Chan',
    time: '12m ago',
    title: 'What would count as a commitment from BYD?',
    image: 'byd.webp',
    source: 'France expansion · 01211.HK',
    detail: 'Neuralfin Research · sample coverage',
    replies: '3 replies',
    comment: 'Ravi · I’m looking for a signed site agreement or a disclosed investment amount.'
  },
  waymo: {
    initials: 'NT',
    author: 'Noah Tan',
    time: '35m ago',
    title: 'What could speed up Waymo’s rollout?',
    image: 'waymo.webp',
    source: 'Robotaxi rollout · GOOGL',
    detail: 'JurnWall · sample coverage',
    replies: '2 replies',
    comment: 'Mei · City-by-city approvals are the first thing I’d check.'
  }
};

let homeFeed = 'following';
const homeSaved = new Set();
const homeReplies = new Set();

function homeAction(label, action, value, className = 'secondary', symbol = '', pressed) {
  const toggle = typeof pressed === 'boolean' ? ` aria-pressed="${pressed}"` : '';
  return `<button type="button" class="${className}" data-action="home-${action}" data-value="${escapeHTML(value)}"${toggle}>${symbol ? icon(symbol) : ''}<span>${escapeHTML(label)}</span></button>`;
}

function homeIdentity() {
  return `<div class="agent-identity row">
    <img class="agent-mark" src="${asset('logo.webp')}" width="40" height="40" alt="">
    <div><strong>Atlas</strong><span class="muted">Jamie’s AI investing agent</span></div>
    <img class="profile-dot" src="${asset('jamie.webp')}" width="36" height="36" alt="Jamie Lee">
  </div>`;
}

function homeCompose() {
  return `<form class="home-composer row" data-form="agent">
    <input aria-label="Ask Atlas or give it a task" name="prompt" maxlength="500" required placeholder="Ask Atlas or give it a task…">
    <button type="submit" class="primary" aria-label="Send to Atlas">${icon('send')}</button>
  </form>`;
}

function homePromptRow(proactive) {
  const shortcuts = proactive
    ? [['Portfolio today', 'portfolio', 'chart'], ['Check a claim', 'claim', 'search'], ['Prepare an order', 'order', 'trade']]
    : [['Portfolio today', 'portfolio', 'chart'], ['Important news', 'news', 'news'], ['Place an order', 'order', 'trade']];

  return `<div class="prompt-row" aria-label="Suggested tasks">${shortcuts.map(([label, prompt, symbol]) =>
    homeAction(label, 'agent', prompt, 'prompt', symbol)).join('')}</div>`;
}

function homeReviewOrder(featured) {
  if (state.order === 'submitted') {
    return `<section class="home-attention row" aria-label="Sample order confirmation">
      <span class="badge good">${icon('check')}</span>
      <div><strong>Order reviewed</strong><span class="muted">01709.HK · Sample confirmation</span></div>
      ${homeAction('View', 'agent', 'review', 'secondary')}
    </section>`;
  }
  if (featured) {
    return `<section class="home-brief stack" aria-labelledby="home-update-title">
      <div class="eyebrow row">${icon('trade')}<span>Ready for your review</span></div>
      <h1 id="home-update-title">Your limit order is ready.</h1>
      <blockquote><span>You asked</span>“Draft a buy order for 01709.HK, up to HK$0.65.”</blockquote>
      <p class="muted">Atlas prepared a sample order for 10,000 shares. Review the terms and decide whether to confirm.</p>
      ${homeAction('Review order', 'agent', 'review', 'primary', 'trade')}
    </section>`;
  }
  return `<section class="home-attention panel row" aria-label="Draft order ready for review">
    <span class="badge warn">${icon('trade')}</span>
    <div><strong>Review your limit order</strong><span class="muted">DL Holdings · 01709.HK</span></div>
    ${homeAction('Review', 'agent', 'review', 'secondary')}
  </section>`;
}

function homeFilingUpdate() {
  return `<section class="home-brief stack" aria-labelledby="home-update-title">
    <div class="eyebrow row">${icon('bell')}<span>Your BYD watch · 9:38 AM</span></div>
    <h1 id="home-update-title">Atlas checked BYD’s latest update.</h1>
    <blockquote><span>You asked</span>“Tell me when BYD updates its plans for France.”</blockquote>
    <p class="muted">The sample filing describes a site under evaluation. A signed agreement is still unconfirmed.</p>
    ${homeAction('Read the filing', 'agent', 'filing', 'primary', 'file')}
  </section>`;
}

function homeQuietWatch() {
  return `<div class="watch-status row">
    <span class="row">${icon('bell')} BYD filing watch · Active</span>
    ${homeAction('View watch', 'agent', 'watch', 'text-button')}
  </div>`;
}

function homeOnboarding() {
  const isWatching = state.watch === 'yes';
  return `<section class="home-brief stack" aria-labelledby="home-welcome-title">
    <h1 id="home-welcome-title">What should Atlas work on?</h1>
    <p class="muted">Ask about your holdings, check a claim in the feed, or prepare a trade.</p>
    ${homeCompose()}
    ${homePromptRow(true)}
    <div class="watch-status row">
      <span class="row">${icon('bell')} ${isWatching ? 'BYD filing watch is active' : 'Try a task that runs after you leave'}</span>
      ${isWatching
        ? homeAction('View watch', 'agent', 'watch', 'text-button')
        : homeAction('Watch BYD filings', 'watch', 'byd', 'text-button')}
    </div>
  </section>`;
}

function homePost(id) {
  const story = homeStories[id];
  const repliesOpen = homeReplies.has(id);
  const saved = homeSaved.has(id);
  return `<article class="feed-post stack">
    <div class="post-byline row">
      <span class="avatar" aria-hidden="true">${story.initials}</span>
      <strong>${story.author}</strong><span class="muted">${story.time}</span>
    </div>
    <h3>${story.title}</h3>
    <button type="button" class="source-preview row" data-action="home-source" data-value="${id}">
      <img src="${asset(story.image)}" width="44" height="52" alt="">
      <span><strong>${story.source}</strong><small class="muted">${story.detail}</small></span>
      ${icon('chevron')}
    </button>
    <div class="post-actions row">
      ${homeAction(story.replies, 'replies', id, 'text-button', 'comment', repliesOpen)}
      ${homeAction('Ask Atlas', 'post', id, 'text-button', 'agent')}
      ${homeAction(saved ? 'Saved' : 'Save', 'save', id, 'text-button', 'save', saved)}
    </div>
    ${repliesOpen ? `<p class="notice muted">${story.comment}</p>` : ''}
  </article>`;
}

function homeCommunity() {
  const following = homeFeed === 'following';
  return `<section class="feed stack" aria-label="Community feed">
    <div class="feed-tabs row" aria-label="Choose a feed">
      ${homeAction('Following', 'feed', 'following', '', '', following)}
      ${homeAction('Discover', 'feed', 'discover', '', '', !following)}
    </div>
    ${following ? homePost('byd') : homePost('waymo') + homePost('byd')}
  </section>`;
}

function renderHome() {
  if (state.version === 'original') return renderOriginalHome();
  const visit = Number(state.visit);
  if (state.version === 'A') {
    return `<div class="home-screen stack">
      <section class="agent-hero stack" aria-label="Ask your agent">
        ${homeIdentity()}
        ${homeCompose()}
        ${homePromptRow(false)}
      </section>
      ${homeReviewOrder(false)}
      ${homeCommunity()}
    </div>`;
  }
  return `<div class="home-screen proactive stack">
    ${homeIdentity()}
    ${visit === 1 ? homeOnboarding() : ''}
    ${visit === 3 ? (state.update === 'order' ? homeReviewOrder(true) : homeFilingUpdate()) : ''}
    ${homeCommunity()}
    ${visit === 2 && state.watch === 'yes' ? homeQuietWatch() : ''}
  </div>`;
}

function handleHome(action, value) {
  if (action === 'home-agent') {
    const context = { order: 'order', review: 'order', claim: 'byd', filing: 'byd', watch: 'byd' };
    openAgent(homePrompts[value] || '', context[value] || '');
    return;
  }
  if (action === 'home-post' || action === 'home-source') {
    const story = homeStories[value];
    if (!story) return;
    const prompt = action === 'home-post'
      ? `What’s confirmed in this story? ${story.title}`
      : `Show me the source behind this story. ${story.title}`;
    openAgent(prompt, value);
    return;
  }
  if (action === 'home-watch') {
    if (state.watch !== 'yes') toggleWatch();
    renderApp();
    return;
  }
  if (action === 'home-feed') {
    homeFeed = value === 'discover' ? 'discover' : 'following';
  } else {
    const collection = { 'home-replies': homeReplies, 'home-save': homeSaved }[action];
    if (!collection || !homeStories[value]) return;
    if (collection.has(value)) collection.delete(value);
    else collection.add(value);
  }
  renderApp();
  const focusedControl = Array.from(document.querySelectorAll('[data-action]')).find(button =>
    button.dataset.action === action && button.dataset.value === value);
  focusedControl?.focus({ preventScroll: true });
}
