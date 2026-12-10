const originalHomeShortcuts = [
  ['Summarize my portfolio', 'portfolio'],
  ['Draft research note', 'research'],
  ['Buy stock', 'buy'],
  ['Sell stock', 'sell'],
  ['Set limit order', 'limit'],
  ['Add to watchlist', 'watchlist']
];

const originalHomeInstructions = {
  portfolio: ['Summarize my portfolio today.', ''],
  research: ['Draft a research note on BYD’s plans in France.', 'research'],
  buy: ['Prepare a sample buy order for 01709.HK.', 'order'],
  sell: ['How do I sell a stock I hold?', 'sell'],
  limit: ['Prepare a limit order to buy 01709.HK.', 'order'],
  watchlist: ['How do I add a stock to my watchlist?', 'watchlist']
};

let originalBriefExpanded = false;
let originalActionsExpanded = false;
let originalFilingPreviewed = false;

function originalHomeActionMenu() {
  return `<section class="original-actions-menu" id="original-actions-menu" aria-label="All actions"${originalActionsExpanded ? '' : ' hidden'}>
    <h3>All actions</h3>
    <div>
      ${originalHomeShortcuts.map(([label, value]) => action(label, 'original-shortcut', value, 'text-button left')).join('')}
      ${action('Important news', 'original-news', '', 'text-button left')}
      ${action('Ask about the filing watch', 'original-manage-watch', '', 'text-button left')}
    </div>
  </section>`;
}

function originalHomeBrief() {
  const watching = state.watch === 'yes';
  const hasUpdate = watching && originalFilingPreviewed;
  const status = hasUpdate ? 'Demo update' : watching ? 'Watching BYD' : 'For you';
  const title = hasUpdate ? 'Demo filing describes a BYD feasibility review' :
    watching ? 'Watching BYD’s proposed French plant' : 'Watch for a BYD filing?';
  const explanation = hasUpdate
    ? 'In this sample filing, the company authorized a review. A site agreement and an investment amount are still unconfirmed.'
    : watching ? 'I’ll look for a site agreement or an investment amount. Choose an example filing to see how an update appears.'
      : 'Mei asked about the proposed French plant. The research note cites no signed site agreement.';
  const primaryAction = hasUpdate
    ? action('Read demo filing', 'original-read-filing', '', 'primary')
    : watching ? action('Preview filing update', 'original-preview-filing', '', 'primary')
      : action('Watch for a filing', 'original-start-watch', '', 'primary');
  return `<section class="original-brief">
    <button type="button" class="original-brief-toggle" data-action="original-brief" aria-expanded="${originalBriefExpanded}" aria-controls="original-brief-body">
      <span>BYD filing watch</span><span class="original-brief-status">${status}</span>${icon('chevron')}
    </button>
    <div class="original-brief-body" id="original-brief-body"${originalBriefExpanded ? '' : ' hidden'}>
      <h3>${title}</h3>
      <p>${explanation}</p>
      <div class="original-brief-actions">${primaryAction}${action(watching ? 'Manage watch' : 'Why this?', 'original-manage-watch', '', 'text-button')}</div>
    </div>
  </section>`;
}

function originalHomeOrder() {
  const submitted = state.order === 'submitted';
  return `<button type="button" class="original-order" data-action="navigate" data-value="trade">
    <span><strong>${submitted ? 'Order reviewed' : 'Review your 1709 limit order'}</strong>
    <small><b>${submitted ? 'Simulated receipt' : 'Ready'}</b> · Buy 10,000 shares of DL Holdings</small></span>
    ${icon('chevron')}
  </button>`;
}

function originalHomeNews() {
  return `<section class="original-news" aria-label="Market news">
    <button type="button" class="original-news-story" data-action="original-read-filing">
      <span>On your watchlist · BYD <small>NeuralFin Research</small></span>
      <strong>Is BYD building a plant in France?</strong>
    </button>
    ${action('All news', 'original-news', '', 'text-button')}
  </section>`;
}

function renderOriginalHome() {
  return `<div class="home-screen original-home">
    <h1 class="sr-only">Home</h1>
    <section class="original-agent-card" aria-label="Your Agent">
      <header class="original-agent-header">
        ${mark('original-agent-mark')}
        <div><h2>Atlas</h2><p>Personal</p></div>
        <button type="button" class="text-button" data-action="original-actions" aria-expanded="${originalActionsExpanded}" aria-controls="original-actions-menu">All actions</button>
      </header>
      ${originalHomeActionMenu()}
      <form class="original-composer" data-form="agent">
        <label for="original-agent-prompt" class="sr-only">Ask Atlas or give it a task</label>
        <input id="original-agent-prompt" name="prompt" type="text" maxlength="350" enterkeyhint="send" placeholder="Ask or give a task" required>
        <button type="submit">Send</button>
      </form>
      <div class="original-shortcuts" role="group" aria-label="Common agent actions">
        ${originalHomeShortcuts.map(([label, value]) => action(label, 'original-shortcut', value, 'original-shortcut')).join('')}
      </div>
      ${originalHomeOrder()}
      ${originalHomeBrief()}
    </section>
    ${originalHomeNews()}
    ${homeCommunity()}
  </div>`;
}

function handleOriginalHome(command, value) {
  if (command === 'original-shortcut' && Object.hasOwn(originalHomeInstructions, value)) {
    openAgent(...originalHomeInstructions[value]);
    return true;
  }
  if (command === 'original-news') {
    openAgent(homePrompts.news);
    return true;
  }
  if (command === 'original-read-filing') {
    openAgent(homePrompts.filing, 'byd');
    return true;
  }
  if (command === 'original-manage-watch') {
    openAgent(state.watch === 'yes' ? homePrompts.watch : homePrompts.claim, 'byd');
    return true;
  }
  if (command === 'original-start-watch') {
    if (state.watch !== 'yes') {
      toggleWatch();
      document.querySelector('[data-action="original-preview-filing"]')?.focus({ preventScroll: true });
    }
    return true;
  }
  if (command === 'original-actions') originalActionsExpanded = !originalActionsExpanded;
  else if (command === 'original-brief') originalBriefExpanded = !originalBriefExpanded;
  else if (command === 'original-preview-filing' && state.watch === 'yes') originalFilingPreviewed = true;
  else return false;

  renderApp();
  const target = command === 'original-preview-filing' ? '.original-brief [data-action="original-read-filing"]' : `[data-action="${command}"]`;
  document.querySelector(target)?.focus({ preventScroll: true });
  return true;
}
