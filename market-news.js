// A canonical editorial source may also have an investor discussion on its reader page.
const marketNewsSources = [
  {id:'byd', publisher:'NeuralFin Research', summary:'BYD is evaluating a possible French manufacturing site. The note identifies no signed agreement or disclosed investment amount.'},
  {id:'waymo', publisher:'JurnWall', summary:'JurnWall’s cover flags challenges in Waymo’s rollout. It gives no figures for cost per ride or city-level margins.'}
];
const marketNewsScopes = {all:'All', portfolio:'Portfolio', watchlist:'My watchlist'};

function marketNewsItems(scope = 'all', symbol = '') {
  const selected = [];
  for (const source of marketNewsSources) {
    const post = originals.find(item => item.id === source.id && item.publisher === source.publisher);
    if (!post || post.audience === 'followers' || post.tradeOrigin || (symbol && post.ticker !== symbol)) continue;
    if (scope === 'portfolio' && !(Number(S.holdings[post.ticker]) > 0)) continue;
    if (scope === 'watchlist' && !S.list.includes(post.ticker)) continue;
    selected.push({id:post.id, title:post.title, ticker:post.ticker, publisher:post.publisher, source:post.source, summary:source.summary});
  }
  return selected;
}

function openMarketNews(scope = 'all') {
  const next = Object.hasOwn(marketNewsScopes, scope) ? scope : 'all';
  if (nfArti.open) closeArti();
  if (route === 'news' && newsScope === next) return;
  newsScope = next;
  go('news');
}

function marketNewsRow(item, showQuote) {
  const stock = STOCKS[item.ticker];
  const openStory = esc('openPost(' + JSON.stringify(item.id) + ')');
  const openSecurity = esc('openQuote(' + JSON.stringify(item.ticker) + ')');
  return `<article class="mn-article">
    <button type="button" class="mn-reader" onclick="${openStory}" aria-label="${esc('Read ' + item.title + ' from ' + item.publisher)}">
      <span class="mn-copy">
        <span class="mn-publisher">${esc(item.publisher)}</span>
        <strong class="mn-headline">${esc(item.title)}</strong>
        <span class="mn-summary">${esc(item.summary)}</span>
      </span>
      <span class="mn-cover" aria-hidden="true">${discoverPicture(item)}</span>
    </button>
    ${showQuote ? `<button type="button" class="mn-quote" onclick="${openSecurity}" aria-label="${esc('Open ' + stock.name + ' quote')}">${esc(stock.name)} <small>${esc(marketCode(item.ticker))}</small> <span aria-hidden="true">↗</span></button>` : ''}
  </article>`;
}

function marketNewsEmpty(scope, symbol = '') {
  let message;
  if (symbol) message = 'No sample editorial coverage for ' + STOCKS[symbol].name + '.';
  else if (scope === 'watchlist') message = S.list.length ? 'No sample articles cover the stocks on this watchlist.' : 'This account’s watchlist is empty.';
  else if (scope === 'portfolio') message = 'No matching portfolio stories.';
  else message = 'No sample editorial articles are available.';
  const reset = symbol || scope !== 'all' ? `<button type="button" class="mn-reset" onclick="openMarketNews('all')">Browse all news</button>` : '';
  return '<div class="mn-empty"><p>' + esc(message) + '</p>' + reset + '</div>';
}

function newsHub() {
  const scope = Object.hasOwn(marketNewsScopes, newsScope) ? newsScope : 'all';
  const items = marketNewsItems(scope);
  const tabs = Object.entries(marketNewsScopes).map(([key,label]) =>
    `<button type="button" data-news-scope="${key}" aria-pressed="${key === scope}" onclick="openMarketNews('${key}')">${label}</button>`
  ).join('');
  return `<section class="mn-hub" aria-labelledby="mn-title">
    <h1 id="mn-title" class="visually-hidden">News</h1>
    <div class="mn-filters" role="group" aria-label="Filter news">${tabs}</div>
    ${items.length ? items.map(item => marketNewsRow(item,true)).join('') : marketNewsEmpty(scope)}
    ${items.length ? '<p class="mn-context mn-footnote">Sample coverage</p>' : ''}
  </section>`;
}

function newsForQuote(id) {
  if (!Object.hasOwn(STOCKS,id)) return '';
  const items = marketNewsItems('all',id);
  return `<section class="mn-quote-news" aria-labelledby="mn-quote-title">
    <h2 id="mn-quote-title" class="visually-hidden">Related news</h2>
    ${items.length ? items.map(item => marketNewsRow(item,false)).join('') : marketNewsEmpty('all',id)}
  </section>`;
}
