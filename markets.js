(() => {
  'use strict';

  const markets = [
    { id: 'hk', city: 'Hong Kong', exchange: 'Hong Kong', index: 'Hang Seng Index', code: 'HSI', level: '23,721.46', change: '+0.62%', points: '+146.17', x: 81.5, y: 43.4, chart: [9,10,8,11,13,10,11,13,12,13,16,14,17,16,15,18,20,18,20,22] },
    { id: 'uk', city: 'London', exchange: 'United Kingdom', index: 'FTSE 100', code: 'UKX', level: '8,561.12', change: '+0.35%', points: '+29.86', x: 50.0, y: 22.8, chart: [7,6,4,6,7,5,5,8,8,6,9,8,11,14,13,12,13,11,14,15] },
    { id: 'us', city: 'New York', exchange: 'United States', index: 'S&P 500', code: 'SPX', level: '5,907.82', change: '−0.48%', points: '−28.50', x: 30.4, y: 30.5, chart: [20,19,20,18,19,17,17,15,14,15,13,16,14,11,10,11,9,11,8,6] }
  ];
  const stocks = [
    { id:'01709', name:'DL Holdings', price:'0.660', change:'+1.54%', chart:[5,6,6,7,6,8,7,8,11,10,9,12,11,13,14,13,15] },
    { id:'00700', name:'Tencent', price:'341.00', change:'+1.97%', chart:[3,5,4,5,6,5,9,8,9,8,11,11,10,13,15,14,17] },
    { id:'01211', name:'BYD', price:'98.60', change:'−0.85%', chart:[18,15,14,16,15,14,16,12,13,11,12,11,10,12,10,8,9] }
  ];
  const sectors = [
    { name:'Technology',change:'+1.62%', share:34, stock:'00700' },
    { name:'Financials',change:'+0.74%', share:28, stock:'01709' },
    { name:'Consumer',change:'−0.61%', share:17, stock:'01211' },
    { name:'Property',change:'−0.37%', share:9 },
    { name:'Utilities',change:'+0.18%', share:7 },
    { name:'Energy',change:'+0.29%', share:5 }
  ];
  const indexById = id => markets.find(m => m.id === id) || markets[0];
  const colorClass = change => change.startsWith('+') ? 'mk-up' : 'mk-down';
  const canMerge = () => mode === 'merged';
  let activeTab = 'Pulse';
  let activeMarket = 'hk';
  let activeSector = 0;

  function chart(values, large = false) {
    const width = 120, height = large ? 32 : 25;
    const min = Math.min(...values), span = Math.max(...values) - min || 1;
    const coordinates = values.map((v, idx) => ((width - 4) * idx / (values.length - 1) + 2).toFixed(1) + ',' + (height - 3 - (height - 6) * (v - min) / span).toFixed(1)).join(' ');
    return '<svg class="mk-chart" aria-hidden="true" viewBox="0 0 ' + width + ' ' + height + '" preserveAspectRatio="none"><polyline points="' + coordinates + '" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" vector-effect="non-scaling-stroke"/></svg>';
  }
  function tabs() {
    if (!canMerge()) return '';
    return '<div class="mk-tabs" role="group" aria-label="Markets views">' + ['Pulse','Heatmap','Watchlist'].map(t =>
      '<button type="button" aria-pressed="' + (activeTab === t) + '" data-mk-tab="' + t + '">' + t + '</button>').join('') + '</div>';
  }
  function map(compact = false) {
    const selection = indexById(activeMarket);
    const markers = markets.map(m => '<button type="button" class="mk-pin mk-pin-' + m.id + '" data-mk-market="' + m.id +
      '" style="left:' + m.x + '%;top:' + m.y + '%" aria-label="Show ' + m.index + ' in ' + m.city + '" aria-pressed="' +
      (m.id === activeMarket) + '"><span class="mk-node" aria-hidden="true"></span><span class="mk-pin-label">' + m.city + '</span></button>').join('');
    return '<section class="mk-map-card" aria-label="Interactive global market map"><div class="mk-map-heading"><div class="mk-kicker"><i aria-hidden="true"></i> ' + (compact ? 'SAMPLE MARKETS' : 'MARKET OVERVIEW') + '</div><h2>Global pulse</h2></div>' +
      '<div class="mk-cartography"><img alt="" src="assets/global-map.svg">' + markers + '</div>' +
      '<div class="mk-index-info"><div><span class="mk-kicker">' + selection.exchange + ' · ' + selection.code + '</span><h3>' + selection.index + '</h3>' +
      '<strong class="mk-index-level">' + selection.level + '</strong><span class="mk-change ' + colorClass(selection.change) + '">' + selection.change + '</span></div>' +
      '<div class="mk-index-spark ' + colorClass(selection.change) + '">' + chart(selection.chart, true) + '<small>Session trend</small></div></div></section>';
  }
  function stockRow(stock, edit = false) {
    const watching = S.watch.includes(stock.id);
    return '<div class="mk-quote-row"><button type="button" class="mk-stock" data-mk-quote="' + stock.id + '" aria-label="' + stock.name + ', open quote' + (canMerge() ? '' : ' in Trade') + '">' +
      '<span class="mk-stock-name"><b>' + stock.name + '</b><small>' + stock.id + '.HK</small></span><span class="mk-stock-spark ' + colorClass(stock.change) + '">' + chart(stock.chart) +
      '</span><span class="mk-stock-numbers"><b>' + stock.price + '</b><small class="' + colorClass(stock.change) + '">' + stock.change + '</small></span></button>' +
      (edit ? '<button type="button" class="mk-bookmark" aria-label="' + (watching ? 'Remove ' : 'Add ') + stock.name + (watching ? ' from' : ' to') +
       ' watchlist" data-mk-watch="' + stock.id + '">' + (watching ? 'Remove' : 'Add') + '</button>' : '') + '</div>';
  }
  function quoteList() {
    return '<section class="mk-list-card"><div class="mk-list-head"><h2>Hong Kong stocks</h2><span>HKD</span></div>' + stocks.map(s => stockRow(s)).join('') +
      (canMerge() ? '' : '<p class="mk-note">Select a company to continue to Trade. Use the stock code to find its quote.</p>') + '</section>';
  }
  function watchlist() {
    const watched = stocks.filter(s => S.watch.includes(s.id));
    const suggested = stocks.filter(s => !S.watch.includes(s.id));
    return '<section class="mk-list-card"><div class="mk-list-head"><h2>Your watchlist</h2><span>' + watched.length + ' stocks</span></div>' +
      (watched.length ? watched.map(s => stockRow(s, true)).join('') : '<p class="mk-empty">Add a stock below to follow its price here.</p>') + '</section>' +
      (suggested.length ? '<section class="mk-list-card"><div class="mk-list-head"><h2>Available to add</h2><span>HKD</span></div>' + suggested.map(s => stockRow(s,true)).join('') + '</section>' : '');
  }
  function heatmap() {
    const sector = sectors[activeSector], stock = stocks.find(s => s.id === sector.stock);
    return '<section class="mk-list-card"><div class="mk-list-head"><h2>Hong Kong sectors</h2><span>Daily move</span></div><div class="mk-heat">' +
      sectors.map((s,i) => '<button type="button" data-mk-sector="' + i + '" aria-pressed="' + (i === activeSector) + '" class="mk-heat-cell mk-cell-' + i + ' ' + (s.change.startsWith('+') ? 'mk-heat-up' : 'mk-heat-down') + '" style="--intensity:' + Math.min(44, 19 + 12 * Math.abs(parseFloat(s.change.replace('−','-')))) + '%"><b>' +
      s.name + '</b><span>' + s.change + '</span></button>').join('') + '</div><p class="mk-note">Tile size reflects the sector’s share of this illustrative basket.</p></section>' +
      '<section class="mk-list-card"><div class="mk-list-head"><h2>' + sector.name + '</h2><span>' + sector.share + '% weight</span></div>' +
      (stock ? stockRow(stock) : '<p class="mk-empty">Sector movement <strong class="' + colorClass(sector.change) + '">' + sector.change + '</strong> in this sample session.</p>') + '</section>';
  }
  window.discoverPulse = function() {
    return '<div id="discover-pulse" class="mk-page mk-discover-pulse" tabindex="-1">' + map(true) + '</div>';
  };
  window.marketsView = function() {
    if (!canMerge()) return window.homeView('home','discover');
    const tab = activeTab;
    return '<div class="mk-page"><div class="mk-page-head"><h1>Markets</h1><span>Illustrative data</span></div>' + tabs() +
      (tab === 'Pulse' ? '<div class="mk-pulse-layout">' + map() + quoteList() + '</div>' : (tab === 'Watchlist' ? watchlist() : heatmap())) + '</div>';
  };
  function refresh(attr, value) {
    const page = document.querySelector('.mk-page');
    if (!page) return;
    const focus = document.activeElement;
    const preserveFocus = focus && focus.matches('button');
    page.outerHTML = page.id === 'discover-pulse' ? window.discoverPulse() : window.marketsView();
    if (preserveFocus) document.querySelector('.mk-page button[' + attr + '="' + value + '"]')?.focus({preventScroll:true});
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('.mk-page button');
    if (!b) return;
    const { mkTab, mkMarket, mkSector, mkWatch, mkQuote } = b.dataset;
    if (mkTab) { activeTab = mkTab; refresh('data-mk-tab', mkTab); }
    else if (mkMarket) { activeMarket = mkMarket; refresh('data-mk-market', mkMarket); }
    else if (mkSector !== undefined) { activeSector = Number(mkSector); refresh('data-mk-sector', mkSector); }
    else if (mkWatch) {
      S.watch = S.watch.includes(mkWatch) ? S.watch.filter(t => t !== mkWatch) : [...S.watch,mkWatch];
      save(); refresh('data-mk-watch', mkWatch);
    }
    else if (mkQuote) go(canMerge() ? 'quote' : 'handoff', mkQuote);
  });
})();
