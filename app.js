const homeDesigns = [['original', 'Original'], ['A', 'Agent-first'], ['B', 'Proactive']];
const defaultState = { version: 'original', visit: 1, update: 'filing', watch: '', order: 'draft' };
const previewKey = 'dls-agent-home-preview-v1';
let state = { ...defaultState };
try {
  const saved = JSON.parse(localStorage.getItem(previewKey) || '{}');
  state = { ...state, ...saved };
} catch {
  // The preview also works with session-only state.
}
if (!homeDesigns.some(([value]) => value === state.version)) state.version = defaultState.version;

const requestedLayout = new URLSearchParams(location.search).get('layout');
if (homeDesigns.some(([key]) => key === requestedLayout)) {
  state.version = requestedLayout;
  persist();
}
const sharedOpeningLinks = { '#sean': 'sean.html#home', '#application': 'guest.html#apply', '#guided-opening': 'guest.html#apply-manual' };
if (Object.hasOwn(sharedOpeningLinks, location.hash)) location.replace(sharedOpeningLinks[location.hash]);
const openingRoutes = { '#application-preview': 'agent-onboarding', '#guided-preview': 'onboarding' };
const openingViews = { 'agent-onboarding': '#application-preview', onboarding: '#guided-preview' };
const fullAppTabs = ['markets', 'trade', 'account'];
if (fullAppTabs.includes(location.hash.slice(1))) location.replace(investorRoute(location.hash.slice(1)));
let view = openingRoutes[location.hash] || 'home';
if (view === 'agent-onboarding') {
  state.applicationVisited = true;
  persist();
}
let agentBack = 'home';
let thread = [];
let agentContext = '';
let sourceReturn = 'agent';

function persist() {
  try {
    localStorage.setItem(previewKey, JSON.stringify(state));
  } catch {
    // Controls still work when storage is turned off.
  }
}

function escapeHTML(text) {
  return String(text ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function asset(name) { return name; }

const iconPaths = {
  home: '<path d="m3 10 9-7 9 7v10H3zM10 20v-6h4v6"/>',
  trade: '<path d="M4 8h16m-4-4 4 4-4 4M20 16H4m4-4-4 4 4 4"/>',
  markets: '<path d="M4 5v15h16M7 15l4-4 4 2 5-6"/>',
  chart: '<path d="M4 5v15h16m-12-4v-3m4 3V9m4 7v-5"/>',
  account: '<circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
  agent: '<path d="M10 4h8v8M14 20H6v-8"/>',
  send: '<path d="M12 19V5m-6 6 6-6 6 6"/>',
  news: '<path d="M5 3h14v18H5zM8 8h8M8 12h8m-8 4h5"/>',
  file: '<path d="M5 3h9l5 5v13H5zM14 3v5h5m-11 5h8m-8 4h5"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  arrow: '<path d="m11 6-6 6 6 6m-6-6h14"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  plus: '<path d="M12 4v16M4 12h16"/>',
  comment: '<path d="M21 11a8.5 8.5 0 0 1-8.5 8.5H5l1.5-3A8.5 8.5 0 1 1 21 11z"/>',
  save: '<path d="M6 4h12v16l-6-4-6 4z"/>',
  lock: '<path d="M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4"/>',
  bell: '<path d="M5 17h14l-2-3V9a5 5 0 1 0-10 0v5zm5 3h4"/>',
  eye: '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2"/>',
  search: '<circle cx="10" cy="10" r="5"/><path d="m14 14 5 5"/>',
  shield: '<path d="m12 3 8 3v6c0 4-4 7-8 9-4-2-8-5-8-9V6z"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  alert: '<path d="m12 3 10 17H2zM12 9v4m0 3h0"/>',
  camera: '<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="3"/>'
};

function icon(name) {
  return '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    (iconPaths[name === 'user' ? 'account' : name] || iconPaths.agent) + '</svg>';
}

function mark(className = 'agent-mark') {
  return '<img class="' + className + '" alt="" src="' + asset('logo.webp') + '">';
}

function action(label, type, value = '', style = 'secondary', glyph = '') {
  return '<button type="button" class="' + style + '" data-action="' + type + '" data-value="' +
    escapeHTML(value) + '">' + (glyph ? icon(glyph) : '') + escapeHTML(label) + '</button>';
}

function segments(label, kind, current, items) {
  return '<div class="control-group"><span class="control-label">' + label +
    '</span><div class="segments" role="group" aria-label="' + label + '">' +
    items.map(([value, text]) => '<button type="button" aria-pressed="' + (String(current) === String(value)) +
      '" data-action="' + kind + '" data-value="' + value + '">' + text + '</button>').join('') + '</div></div>';
}

function renderControls() {
  const other = view !== 'home';
  const launch = other
    ? action('Back to Home', 'navigate', 'home', 'secondary mobile-entry')
    : '<a class="secondary mobile-entry" href="guest.html#apply">Open trading account</a>';
  const opening = Boolean(openingViews[view]);
  return '<div class="preview-heading">' + mark('') + '<div><strong>DLS product preview</strong><p>Sample data</p></div>' +
    '<div class="mobile-only">' + launch + '</div></div>' +
    (opening
      ? segments('Account opening', 'opening-flow', view, [['agent-onboarding', 'Agent-assisted'], ['onboarding', 'Guided']])
      : segments('Home design', 'select-version', state.version, [...homeDesigns, ['sean', "Sean's new idea"]])) +
    (view === 'home' && state.version === 'B' ? segments('Visit', 'select-visit', state.visit, [[1, 'First visit'], [2, 'Quiet return'], [3, 'New update']]) : '') +
    (view === 'home' && state.version === 'B' && state.visit === 3 ? segments('Update to show', 'select-update', state.update, [['filing', 'BYD filing'], ['order', 'Draft order']]) : '') +
    '<nav class="full-demo-entry" aria-label="Full app previews"><a href="guest.html#browse">Explore as a guest</a><a href="' + investorRoute('home') + '">Open investor demo</a></nav>' +
    '<div class="desktop-only">' + launch + '<p class="preview-notice">This click-through simulates Agent replies, order review and identity verification.</p></div>';
}

function composer() {
  return '<form class="composer" data-form="agent">' + mark('composer-mark') +
    '<input name="prompt" aria-label="Ask Atlas or give it a task" placeholder="Ask Atlas or give it a task…" maxlength="500" required>' +
    '<button type="submit" aria-label="Send to Atlas">' + icon('send') + '</button></form>';
}

function bottomNavigation() {
  const agentItem = [['agent','Atlas']];
  const items = [['home','Home'], ['markets','Markets'], ...(state.version !== 'B' && view !== 'agent' ? agentItem : []), ['trade','Trade'], ['account','My Account']];
  const dockComposer = view === 'agent' || (state.version === 'B' && (view !== 'home' || state.visit !== 1));
  return (dockComposer ? '<div class="dock-pad">' + composer() + '</div>' : '') +
    '<nav class="bottom-nav" aria-label="App tabs">' + items.map(([key, title]) => fullAppTabs.includes(key) ?
      '<a href="' + investorRoute(key) + '">' + icon(key) + '<span>' + title + '</span></a>' : '<button type="button" data-action="navigate" data-value="' +
      key + '"' + (view === key ? ' aria-current="page"' : '') + '>' +
      (key === 'agent' ? mark('') : icon(key)) + '<span>' + title + '</span></button>').join('') + '</nav>';
}

const atlasReplies = {
  byd: { title: 'BYD is exploring a site', body: 'The sample filing describes a site in France under evaluation. It gives no confirmation of a signed agreement or investment amount.' },
  waymo: { title: 'The rollout is still city by city', body: 'The sample coverage discusses delays without giving a new launch date. The most useful next check would be a city approval or a launch announcement.' },
  order: { title: 'Review your sample order', body: 'Here’s a draft limit order for 01709.HK. Check the account, quantity, limit price and time in force before confirming.' },
  watch: { title: 'Your BYD filing watch', body: 'In this demo, Atlas looks for a signed site agreement or a disclosed investment amount. Any update links back to the source.' },
  news: { title: 'Two stories to follow', body: 'The sample stories cover BYD’s search for a site in France and Waymo’s city-by-city rollout. Open either source from Discover to discuss it with Atlas.' },
  portfolio: { title: 'Your portfolio today', body: 'In the sample portfolio, Tencent contributes the most to today’s gain. BYD is on your watchlist. Atlas can flag a development that changes what you were watching.' },
  research: { title: 'Draft research note · BYD', body: 'Question: Has BYD committed to a site in France? The sample source describes an evaluation. A signed agreement or a disclosed investment amount would change the conclusion.' },
  watchlist: { title: 'Your sample watchlist', body: 'BYD, Tencent and DL Holdings are on your sample watchlist. Open Markets to view them and ask Atlas about an individual stock.' },
  sell: { title: 'Which holding would you like to sell?', body: 'A sell ticket needs the stock, the number of shares and the order type. You can browse the sample stocks in Markets.' },
  general: { title: 'What would you like me to check?', body: 'Try “Check BYD’s France plans”, “Summarize my portfolio” or “Prepare an order for 01709.HK” to see a sample response.' }
};

function chooseReply(prompt, context) {
  if (['order', 'sell', 'watchlist', 'research'].includes(context)) return context;
  if (/^(show|view).*(watch)|\b(alert|watch for|monitor)\b/i.test(prompt)) return 'watch';
  if (context === 'byd' || /\bbyd\b|01211/i.test(prompt)) return 'byd';
  if (context === 'waymo' || /waymo/i.test(prompt)) return 'waymo';
  if (/\b(portfolio|holdings|positions)\b/i.test(prompt)) return 'portfolio';
  if (/\bwatchlist\b/i.test(prompt)) return 'watchlist';
  if (/\bsell\b/i.test(prompt)) return 'sell';
  if (/\b(order|buy)\b|01709/i.test(prompt)) return 'order';
  if (/\b(news|headlines)\b/i.test(prompt)) return 'news';
  return 'general';
}

function openAgent(prompt = '', context = '') {
  if (prompt.trim()) {
    const reply = chooseReply(prompt, context);
    agentContext = reply === 'byd' || reply === 'waymo' ? reply : '';
    thread.push({ prompt, reply });
  }
  navigate('agent', true);
}

function toggleWatch() {
  state.watch = state.watch === 'yes' ? '' : 'yes';
  persist();
  announce(state.watch ? 'BYD filing watch set.' : 'BYD filing watch removed.');
  renderApp();
}

function announce(message) {
  document.getElementById('announcement').textContent = message;
}

function agentReply(turn, isLatest) {
  const reply = atlasReplies[turn.reply];
  const isByd = turn.reply === 'byd';
  const sourceKey = turn.reply === 'research' ? 'byd' : turn.reply;
  const source = sourceKey === 'byd' || sourceKey === 'waymo';
  const watch = isByd || turn.reply === 'watch';
  return '<div class="panel chat-question"><p>' + escapeHTML(turn.prompt) + '</p></div>' +
    '<article class="chat-reply"><h2>' + reply.title + '</h2><p>' + reply.body + '</p>' +
    (isLatest && source ? action(sourceKey === 'byd' ? 'Open sample filing' : 'Open sample coverage', 'source', sourceKey, 'secondary left', 'news') : '') +
    (isLatest && watch ? action(state.watch ? 'Watch active · Remove' : 'Watch for a signed agreement', 'watch', '', state.watch ? 'secondary left' : 'primary left', 'bell') : '') +
    (isLatest && ['watchlist', 'sell'].includes(turn.reply) ? action('Open sample watchlist', 'navigate', 'markets', 'secondary left', 'chart') : '') +
    (isLatest && turn.reply === 'order' ? action(state.order === 'submitted' ? 'View simulated order' : 'Review sample order', 'navigate', 'trade', 'primary left', 'trade') : '') + '</article>';
}

function renderAgent() {
  const context = agentContext && homeStories[agentContext];
  return '<section class="flow thread">' +
    '<div class="flow-header"><div class="row">' + action('Back', 'agent-back', '', 'text-button', 'arrow') +
    mark('agent-mark agent-mark-small') + '<strong>Atlas</strong></div><span class="badge">' + icon('lock') + ' Private chat</span></div>' +
    (context ? '<div class="panel chat-context"><span class="muted">From ' + context.author + '’s post</span><br><strong>' + context.title + '</strong></div>' : '') +
    (thread.length ? thread.map((turn, index) => agentReply(turn, index === thread.length - 1)).join('') :
      '<header class="section-head"><h1>What should I work on?</h1><p class="muted">Ask about a holding, a post or an order.</p></header>' +
      '<div class="quick-actions">' + action('Portfolio today', 'agent-open', homePrompts.portfolio, 'prompt', 'chart') +
      action('Check a claim', 'agent-open', homePrompts.claim, 'prompt', 'search') +
      action('Prepare an order', 'agent-open', homePrompts.order, 'prompt', 'trade') + '</div>') + '</section>';
}

function renderSource() {
  const byd = agentContext !== 'waymo';
  return '<section class="flow">' + action('Back', 'source-back', '', 'text-button left', 'arrow') +
    '<header class="section-head"><p class="eyebrow">Sample source</p><h1>' +
    (byd ? 'BYD’s possible site in France' : 'Waymo’s rollout') + '</h1></header>' +
    '<article class="panel stack"><h2>What the source says</h2><p>' + atlasReplies[byd ? 'byd' : 'waymo'].body +
    '</p><p class="muted">Illustrative material for this prototype.</p></article>' +
    (byd ? action(state.watch ? 'Watch active · Remove' : 'Watch for a signed agreement', 'watch', '', 'primary', 'bell') : '') + '</section>';
}

function renderTrade() {
  const submitted = state.order === 'submitted';
  return '<section class="flow"><header class="section-head"><p class="eyebrow">Trade · Simulation</p><h1>' +
    (submitted ? 'Order reviewed' : 'Review your limit order') + '</h1><p class="muted">DL Holdings · 01709.HK</p></header>' +
    '<dl class="panel fact-list"><div><dt>Account</dt><dd>DLS demo account</dd></div><div><dt>Side</dt><dd>Buy</dd></div>' +
    '<div><dt>Quantity</dt><dd>10,000 shares</dd></div><div><dt>Limit price</dt><dd>HK$0.65</dd></div>' +
    '<div><dt>Time in force</dt><dd>Day</dd></div><div><dt>Order value before fees</dt><dd>HK$6,500</dd></div></dl>' +
    (submitted ? '<div class="notice good">Sample confirmation recorded in Decision History.</div>' +
      action('Reset sample order', 'reset-order', '', 'secondary') :
      action('Confirm sample order', 'submit-order', '', 'primary')) +
    action('Ask Atlas about this order', 'agent-open', homePrompts.order, 'text-button', 'agent') + '</section>';
}

function renderMarkets() {
  return '<section class="flow"><header class="section-head"><p class="eyebrow">Sample watchlist</p><h1>Markets</h1></header>' +
    '<div class="panel rows">' + [
      ['BYD', '01211.HK', 'byd'], ['Tencent', '00700.HK', ''], ['DL Holdings', '01709.HK', 'order']
    ].map(([name, code, context]) => '<div class="row quote-row"><div><strong>' + name + '</strong><small class="muted">' +
      code + '</small></div><button class="text-button" type="button" data-action="market-ask" data-value="' + code + '" data-context="' +
      context + '">' + icon('agent') + ' Ask Atlas</button></div>').join('') + '</div></section>';
}

function renderAccount() {
  return '<section class="flow"><header class="section-head"><p class="eyebrow">My Account</p><h1>Jamie Lee</h1></header>' +
    '<div class="panel stack"><h2>Trading account application</h2>' +
    '<a class="primary" href="guest.html#apply">Open trading account</a>' + '</div>' +
    '<div class="panel stack"><h2>Decision History</h2><p class="muted">' +
    (state.order === 'submitted' ? 'Sample confirmation · 01709.HK buy limit order' : 'Your confirmed sample order will appear here.') +
    '</p></div></section>';
}

function renderApp() {
  const screens = { home: renderHome, agent: renderAgent, source: renderSource, trade: renderTrade,
    markets: renderMarkets, account: renderAccount, onboarding: renderOnboarding, 'agent-onboarding': renderAgentApplication };
  const main = document.getElementById('screen');
  const oldScroll = main.scrollTop;
  document.getElementById('preview-controls').innerHTML = renderControls();
  main.innerHTML = screens[view]();
  document.getElementById('dock').innerHTML = openingViews[view] ? '' : bottomNavigation();
  main.scrollTop = oldScroll;
}

function navigate(next, latest = false) {
  if (next === 'agent' && view !== 'agent' && view !== 'source') agentBack = view;
  view = next;
  if (view === 'agent-onboarding' && !state.applicationVisited) {
    state.applicationVisited = true;
    persist();
  }
  const openingHash = openingViews[view];
  if (openingHash && location.hash !== openingHash) {
    history.replaceState(null, '', openingHash);
  } else if (!openingHash && openingRoutes[location.hash]) {
    history.replaceState(null, '', location.pathname + location.search);
  }
  renderApp();
  const main = document.getElementById('screen');
  main.scrollTop = latest ? main.scrollHeight : 0;
  main.focus({ preventScroll: true });
}

function selectHome(key, value) {
  if (key === 'visit' && state.visit === 1 && value > 1 && state.watch === '') state.watch = 'yes';
  state[key] = value;
  persist();
  navigate('home');
  const button = document.querySelector('[data-action="select-' + key + '"][aria-pressed="true"]');
  button?.focus({ preventScroll: true });
}

document.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (!button || button.disabled) return;
  const { action: type, value = '', context } = button.dataset;
  if (type.startsWith('ak-')) {
    handleAgentApplication(type, value);
    if (!button.isConnected && view === 'agent-onboarding') focusApplicationStep();
    return;
  }
  if (type.startsWith('kyc-')) {
    const oldButton = button;
    handleOnboarding(type, value);
    if (!oldButton.isConnected && view === 'onboarding') {
      const screen = document.getElementById('screen');
      screen.scrollTop = 0;
      screen.focus({ preventScroll: true });
    }
    return;
  }
  if (type.startsWith('original-')) {
    handleOriginalHome(type, value);
    return;
  }
  if (type.startsWith('home-')) {
    handleHome(type, value);
    return;
  }
  const handlers = {
    navigate: () => navigate(value),
    'opening-flow': () => {
      navigate(value);
      document.querySelector('[data-action="opening-flow"][aria-pressed="true"]')?.focus({ preventScroll: true });
    },
    'select-version': () => value === 'sean' ? location.assign('sean.html#home') : selectHome('version', value),
    'select-visit': () => selectHome('visit', Number(value)),
    'select-update': () => selectHome('update', value),
    'agent-open': () => openAgent(value),
    'market-ask': () => openAgent('What should I check about ' + value + '?', context),
    'agent-back': () => navigate(agentBack),
    watch: toggleWatch,
    source: () => { sourceReturn = view; agentContext = value; navigate('source'); },
    'source-back': () => navigate(sourceReturn),
    'submit-order': () => { state.order = 'submitted'; persist(); renderApp(); announce('Sample order confirmation recorded.'); },
    'reset-order': () => { state.order = 'draft'; persist(); renderApp(); }
  };
  handlers[type]?.();
});

document.addEventListener('submit', event => {
  const form = event.target.dataset?.form;
  if (form === 'ak-details' || form === 'ak-review') {
    event.preventDefault();
    if (handleAgentApplication(form, '', new FormData(event.target))) focusApplicationStep();
    return;
  }
  if (!event.target.matches('form[data-form="agent"]')) return;
  event.preventDefault();
  const prompt = event.target.elements.prompt.value.trim();
  if (prompt) openAgent(prompt, view === 'agent' ? agentContext : '');
});

function focusApplicationStep() {
  const main = document.getElementById('screen');
  main.scrollTop = 0;
  const heading = main.querySelector('.ak-sheet h2') || main.querySelector('.ak-header h1');
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  } else {
    main.focus({ preventScroll: true });
  }
}

window.addEventListener('hashchange', () => {
  const page = location.hash.slice(1);
  if (fullAppTabs.includes(page)) { location.replace(investorRoute(page)); return; }
  if (Object.hasOwn(sharedOpeningLinks, location.hash)) { location.assign(sharedOpeningLinks[location.hash]); return; }
  const next = openingRoutes[location.hash];
  if (next) navigate(next);
  else if (openingViews[view]) navigate('home');
});

renderApp();
