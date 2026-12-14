(() => {
  'use strict';

  const tiers = [
    { amount: 10000, reward: 888 },
    { amount: 50000, reward: 1588 },
    { amount: 100000, reward: 2288 }
  ];
  const symbols = { '01709': 'DL Holdings', '01211': 'BYD', '00700': 'Tencent', '09988': 'Alibaba' };
  const number = value => Number(value).toLocaleString('en-HK', { maximumFractionDigits: 0 });
  const dateLabel = date => new Intl.DateTimeFormat('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Hong_Kong'
  }).format(date);
  const tierFor = value => [...tiers].reverse().find(tier => value >= tier.amount);

  function offerHero(tier) {
    return `<div class="of-ticket">
      <div class="of-ticket-face">
        <div class="of-ticket-kicker">DLS welcome offer</div>
        <div class="of-amount" aria-live="polite"><span>HK$</span>${number(tier.reward)}</div>
        <div class="of-caption">Cash reward with a qualifying deposit</div>
      </div>
      <div class="of-ticket-art" aria-hidden="true"><i></i></div>
      <div class="of-ticket-strip"><span>First 1,000 new clients</span><b>2-month lock-up</b></div>
    </div>`;
  }

  function checkpoint() {
    const deposit = Number(S.deposit) || 0;
    const funded = tierFor(deposit);
    const start = S.offerStart && new Date(S.offerStart);
    let period = 'Hold the qualifying balance for two months after funding.';
    if (start && !Number.isNaN(start.valueOf())) {
      const day = start.getUTCDate();
      const end = new Date(start);
      end.setUTCDate(1);
      end.setUTCMonth(end.getUTCMonth() + 2);
      const lastDay = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0)).getUTCDate();
      end.setUTCDate(Math.min(day, lastDay));
      period = `Illustrative holding period from <strong>${dateLabel(start)}</strong> to <strong>${dateLabel(end)}</strong>.`;
    }
    return `<section class="of-step">
      <div class="of-kicker">Your campaign progress</div>
      <h2>${funded ? 'Deposit received' : 'Build your qualifying balance'}</h2>
      <div class="of-metrics"><div><span>Demo deposits</span><b>HK$${number(deposit)}</b></div>
        <div><span>Potential reward</span><b>HK$${number(funded ? funded.reward : 0)}</b></div></div>
      <p>${funded ? period + ' Reward eligibility depends on the balance maintained throughout.' : 'The first reward tier starts at HK$10,000.'}</p>
      <div class="of-actions"><button type="button" class="of-main" onclick="go('trade')">View portfolio</button><button type="button" class="of-minor" onclick="go('m-deposit')">Add funds</button></div>
    </section>`;
  }

  function nextStep() {
    if (mode === 'limited') {
      return `<section class="of-step">
        <div class="of-kicker">Next step</div>
        <h2>Do you have a DLS trading account?</h2>
        <p>You can open or fund your account in the trading workspace.</p>
        <div class="of-actions"><button type="button" class="of-main" onclick="go('handoff','apply')">I need an account</button><button type="button" class="of-minor" onclick="go('handoff','deposit')">I have an account</button></div>
      </section>`;
    }
    if (S.stage === 'funded') return checkpoint();
    const phases = {
      guest: ['Open your securities account', 'Complete the sample application, then fund your account to start the holding period.', 'Open account', 'm-apply'],
      started: ['Continue your application', 'Your sample application is saved. Pick up where you left off.', 'Resume application', 'm-apply'],
      approved: ['Your account is ready to fund', 'Choose your deposit amount to start the sample holding period.', 'Deposit HKD', 'm-deposit']
    };
    const [title, description, action, route] = phases[S.stage] || phases.guest;
    return `<section class="of-step">
      <div class="of-kicker">Your next step</div>
      <h2>${title}</h2><p>${description}</p>
      <button class="of-main" type="button" onclick="go('${route}')">${action}</button>
    </section>`;
  }

  function offer() {
    const selected = tiers.find(tier => tier.amount === Number(S.offerTier)) || tiers[0];
    return `<article class="of-page">
      <header class="of-head"><button type="button" class="of-back" onclick="back()" aria-label="Go back">‹</button><span>Client offers</span></header>
      <h1>Welcome to DLS.</h1>
      <p class="of-intro">Choose a deposit tier to see your welcome reward.</p>
      <div class="of-layout"><div>${offerHero(selected)}
        <section class="of-tiers"><h2>Qualifying deposit</h2>
        <div class="of-options" role="group" aria-label="Choose a qualifying deposit">
          ${tiers.map(tier => `<button type="button" aria-pressed="${tier.amount === selected.amount}" class="of-option" onclick="pickWelcomeTier(${tier.amount})"><span>HK$${number(tier.amount)}+</span><i>HK$${number(tier.reward)} reward</i></button>`).join('')}
        </div></section></div>
        <aside class="of-details">${nextStep()}
          <details class="of-terms"><summary>How the welcome offer works</summary>
          <ul><li>Open a new DLS securities account. The campaign is limited to the first 1,000 qualifying new clients.</li><li>Deposit at least HK$10,000, HK$50,000 or HK$100,000 for the corresponding reward.</li><li>Maintain your qualifying balance for the first two months. The qualifying balance is locked during this period.</li></ul>
          </details><p class="of-note">Campaign preview. All account activity and rewards shown here are simulated.</p>
        </aside>
      </div></article>`;
  }

  function handoff(param) {
    const key = String(param || '');
    const ticker = Object.hasOwn(symbols, key) ? key : '';
    const journeys = {
      apply: { title: 'Open a trading account', note: 'Account opening takes place inside the DLS trading workspace.', steps: [['Watchlist', 'This is where the trading workspace opens.'], ['Assets', 'Select Assets in the bottom menu.'], ['Open account', 'Start or resume the sample application.']] },
      deposit: { title: 'Fund your trading account', note: 'Use the existing deposit flow in the DLS trading workspace.', steps: [['Watchlist', 'This is where the trading workspace opens.'], ['Assets', 'Select Assets in the bottom menu.'], ['Deposit', 'Choose HKD and follow the sample deposit steps.']] },
      funds: { title: 'Find a fund', note: 'The trading workspace opens on Watchlist.', steps: [['Markets', 'Tap Markets in the bottom menu.'], ['Funds', 'Choose Funds at the top to see the directory.']] },
      trade: { title: 'Trade & Funds', note: 'The trading workspace opens on Watchlist.', steps: [['Stocks', 'Search by name or stock code on Watchlist.'], ['Funds', 'Tap Markets in the bottom menu, then Funds at the top.'], ['Your account', 'Open Assets for deposits, holdings and orders.']] }
    };
    const journey = ticker
      ? { title: 'View ' + symbols[ticker] + ' in Trade', note: 'The workspace opens on Watchlist. Use the stock code below to find the same security.', steps: [['Watchlist', 'Open the trading workspace.'], ['Search', 'Enter ' + ticker + ' to open the ' + symbols[ticker] + ' quote.']] }
      : journeys[key] || journeys.trade;
    return `<div class="of-page of-handoff">
      <header class="of-head"><button type="button" class="of-back" onclick="back()" aria-label="Go back">‹</button><span>Brokerage</span></header>
      <div class="of-kicker">DL Securities</div><h1>${journey.title}</h1><p class="of-intro">${journey.note}</p>
      ${ticker ? `<div class="of-stock"><span>Hong Kong</span><b>${ticker}.HK</b><span>${symbols[ticker]}</span></div>` : ''}
      <ol class="of-path ${key === 'trade' ? 'of-destinations' : ''}">${journey.steps.map(item => `<li><div><strong>${item[0]}</strong><p>${item[1]}</p></div></li>`).join('')}</ol>
      <button type="button" class="of-main" onclick="enterBroker()">Open trading workspace</button>
    </div>`;
  }

  window.pickWelcomeTier = amount => {
    if (!tiers.some(tier => tier.amount === amount)) return;
    S.offerTier = amount;
    const y = window.scrollY;
    save();
    reRender();
    window.scrollTo(0, y);
    document.querySelector('.of-option[aria-pressed="true"]')?.focus({ preventScroll: true });
  };
  window.offerView = (route, param) => route === 'handoff' ? handoff(param) : offer();
})();
