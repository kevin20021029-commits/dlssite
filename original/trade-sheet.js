// The ticket overlays the current screen. Only explicit receipt or order links navigate.
let tradeSheet = null;

function tradeSheetOpen(side, {
  symbol = S.symbol, quantity = '1', agentKey = '', review = false, opener = document.activeElement,
  orderType = 'market', limitPrice: price, window: minutes
} = {}) {
  if (!Object.hasOwn(STOCKS, symbol) || marketIsUS(symbol) || !['Buy', 'Sell'].includes(side)) return;
  if (!['market', 'limit', 'vwap'].includes(orderType) || (orderType === 'vwap' && side !== 'Buy')) return;
  tradeSheetClose(false);
  tradeSheet = {
    account: currentSecuritiesAccount().id, symbol, side, type: orderType,
    stage: 'edit', opener, error: '', order: null, limitKey: ''
  };
  marketDraft = {id: symbol, side, qty: String(quantity), done: false, agentKey};

  if (orderType === 'limit') {
    const draft = tradeSheetNewLimit();
    if (!draft) { tradeSheetClose(false); return; }
    if (price != null) limitSet('price', String(price), draft.key);
  }
  if (orderType === 'vwap') {
    tradeSheet.vwap = {cap: String(price ?? vwapDefaultCap(symbol)), window: minutes ?? 30, reviewed: null};
  }
  if (review && tradeSheetReview()) return;
  tradeSheetRefresh();
}

function tradeReviewPlan(id, opener = document.activeElement) {
  const plan = tradePlanReady(id);
  if (!plan) {
    toast('This instruction is no longer ready for review.');
    return;
  }
  tradeSheetClose(false);
  const draft = limitNew(plan.symbol, plan.side, plan.id);
  if (!draft) return;
  if (!limitMarkReviewed(draft.key)) {
    limitDiscard(draft.key);
    return;
  }
  tradeSheet = {
    account: plan.account, symbol: plan.symbol, side: plan.side, type: 'limit',
    stage: 'review', opener, error: '', order: null, limitKey: draft.key, plan
  };
  tradeSheetRefresh();
}

function tradeSheetActive() {
  return tradeSheet && tradeSheet.account === currentSecuritiesAccount().id;
}

function tradeSheetClose(restore = true) {
  if (!tradeSheet) return;
  const closed = tradeSheet;
  tradeSheet = null;
  const dialog = document.getElementById('trade-ticket');
  if (dialog?.open) dialog.close();
  if (closed.limitKey) limitDiscard(closed.limitKey);
  marketDraft = null;
  if (!restore) return;
  if (closed.order && route === 'trade') tradeWorkspaceRefreshPlans();
  else if (closed.order && ['quote', 'home', 'account'].includes(route)) render();
  const previous = closed.opener;
  const focus = previous?.isConnected ? previous : previous?.id ? document.getElementById(previous.id) : null;
  if (focus && !focus.disabled) focus.focus({preventScroll:true});
  else if (closed.order && route === 'quote') document.getElementById('quote-buy')?.focus({preventScroll:true});
  else if (closed.order && route === 'home') document.querySelector('#main input[name="prompt"]')?.focus({preventScroll:true});
  else if (closed.order && route === 'trade') document.querySelector('#main h1')?.focus({preventScroll:true});
}

function tradeSheetLimitDraft() {
  const draft = limitDraft();
  return draft?.key === tradeSheet.limitKey ? draft : null;
}

function tradeSheetNewLimit() {
  const draft = limitNew(tradeSheet.symbol, tradeSheet.side, '', marketDraft.agentKey);
  if (!draft) return null;
  tradeSheet.limitKey = draft.key;
  limitSet('qty', marketDraft.qty, draft.key);
  return draft;
}

function tradeSheetChoose(type) {
  if (!tradeSheetActive() || tradeSheet.stage !== 'edit' || marketDraft.agentKey || type === tradeSheet.type) return;
  if (!['market','limit','vwap'].includes(type) || (type === 'vwap' && tradeSheet.side !== 'Buy')) return;
  if (tradeSheet.type === 'limit') {
    const previous = tradeSheetLimitDraft();
    if (previous) marketDraft.qty = previous.qty;
  }
  if (type === 'limit') {
    const draft = tradeSheetLimitDraft() || tradeSheetNewLimit();
    if (!draft) return;
    limitSet('qty', marketDraft.qty, draft.key);
  }
  if (type === 'vwap' && !tradeSheet.vwap) {
    tradeSheet.vwap = {cap: String(vwapDefaultCap(tradeSheet.symbol)), window: 30, reviewed: null};
  }
  tradeSheet.type = type;
  tradeSheet.error = '';
  tradeSheetRefresh('#trade-type-' + type);
}

function tradeSheetReview() {
  if (!tradeSheetActive() || tradeSheet.stage !== 'edit') return;
  if (tradeSheet.type === 'limit') {
    const draft = tradeSheetLimitDraft();
    if (!draft || !limitMarkReviewed(draft.key)) return;
  } else if (tradeSheet.type === 'vwap') {
    const result = tradeSheetVwapDraft();
    if (result.error) return;
    tradeSheet.vwap.reviewed = result;
  } else if (marketCalc(marketDraft).error) return;
  tradeSheet.error = '';
  tradeSheet.stage = 'review';
  tradeSheetRefresh();
  return true;
}

function tradeSheetEdit() {
  if (!tradeSheetActive() || tradeSheet.stage !== 'review' || tradeSheet.plan || (tradeSheet.type === 'limit' && marketDraft?.agentKey)) return;
  tradeSheet.stage = 'edit';
  tradeSheet.error = '';
  tradeSheetRefresh();
}

function tradeSheetConfirm() {
  if (!tradeSheetActive() || tradeSheet.stage !== 'review') return;
  let order;
  const note = tradeSheet.decisionNote || '';
  tradeSheet.error = '';
  if (tradeSheet.type === 'limit') {
    const draft = tradeSheetLimitDraft();
    const planId = tradeSheet.plan?.id;
    if (planId && !tradePlanReady(planId)) {
      tradeSheet.error = 'This instruction has expired or is no longer available.';
    } else {
      order = draft && limitCommit(draft.key, planId, marketDraft?.agentKey || '', note);
      if (!order) tradeSheet.error = draft ? limitValidation(draft) : '';
    }
  } else if (tradeSheet.type === 'vwap') {
    const draft = tradeSheet.vwap.reviewed;
    order = draft && vwapCommit(draft, note);
    if (!order) tradeSheet.error = tradeSheetVwapDraft().error || '';
  } else {
    tradeSheet.error = marketCalc(marketDraft).error;
    if (!tradeSheet.error) {
      marketDraft.decisionNote = note;
      order = marketConfirm(false);
    }
  }
  if (!order) {
    tradeSheet.error ||= 'This draft is no longer available. Reopen the ticket to try again.';
    tradeSheetRefresh('#trade-error');
    return;
  }
  tradeSheet.stage = 'receipt';
  tradeSheet.order = order;
  tradeSheetRefresh();
}

function tradeSheetReceipt() {
  if (!tradeSheetActive() || !tradeSheet.order) return;
  const {type, order} = tradeSheet;
  if (type === 'limit') limitView(order.ref);
  else if (type === 'vwap') vwapView(order.ref);
  else if (S.orders.includes(order)) {
    marketLastOrder = order;
    go('receipt');
  }
}

function tradeSheetMarket() {
  const draft = marketDraft;
  const result = marketCalc(draft);
  const buy = draft.side === 'Buy';
  const orderAmount = (value) => marketAmount(draft.id, value);
  if (tradeSheet.stage === 'review') {
    return `<div class="trade-lines">
      ${marketKv('Order type', 'Market')}
      ${marketKv('Quantity', result.num.toLocaleString('en-HK') + (result.num === 1 ? ' share' : ' shares'))}
      ${marketKv('Illustrative price', orderAmount(result.price))}
      ${marketKv('Demo fees', orderAmount(result.fee))}
      ${marketKv('Estimated order value', orderAmount(result.total))}
    </div>
    <p class="trade-note">Confirmation updates this account’s demo holdings and cash.</p>
    ${orderDecisionNote()}
    <div class="trade-foot">
      <button type="button" class="trade-secondary" onclick="tradeSheetEdit()">Edit order</button>
      <button type="button" class="trade-primary" onclick="tradeSheetConfirm()">Confirm demo ${draft.side.toLowerCase()}</button>
    </div>`;
  }
  return `<form class="trade-fields" onsubmit="event.preventDefault();tradeSheetReview()">
    <label for="trade-qty">Quantity (shares)</label>
    <input id="trade-qty" name="quantity" type="number" min="1" max="10000000" step="1" inputmode="numeric" required value="${esc(draft.qty)}" oninput="tradeSheetQuantity(this.value)">
    <div class="trade-lines">
      ${marketKv('Estimated order value', '<span id="trade-total">' + (result.num > 0 ? orderAmount(result.total) : '—') + '</span>')}
    </div>
    <p class="trade-error" id="trade-qty-error" role="status">${esc(result.error)}</p>
    <div class="trade-foot"><button type="submit" class="trade-primary" id="trade-review" ${result.error ? 'disabled' : ''}>Review order</button></div>
  </form>`;
}

function tradeSheetQuantity(value) {
  if (!tradeSheetActive() || tradeSheet.type !== 'market' || tradeSheet.stage !== 'edit') return;
  marketDraft.qty = value;
  const {num,total,error} = marketCalc(marketDraft);
  document.getElementById('trade-total').textContent = num > 0 && Number.isFinite(total) ? marketAmount(marketDraft.id, total) : '—';
  document.getElementById('trade-qty-error').textContent = error;
  document.getElementById('trade-review').disabled = Boolean(error);
}

function tradeSheetResult() {
  const {order,type} = tradeSheet;
  const working = type !== 'market';
  const qty = order.qty.toLocaleString('en-HK');
  const result = working ? '0 of ' + qty + ' shares filled' :
    qty + (order.qty === 1 ? ' share filled' : ' shares filled') + ' at ' + marketAmount(order.symbol, order.price);
  const note = type === 'vwap' ? 'Replay the first slice from Order details. Buying power is reserved for the remaining shares.' :
    working ? (order.side === 'Buy' ? 'Buying power stays reserved' : 'Shares stay reserved') + ' while this DAY order is working. You can manage it in Trade or Account.' :
    'The fill is recorded in your demo account.';
  return `<div class="trade-state">
    <p>${esc(result)}.</p><p class="trade-note">${esc(note)}</p>
  </div>
  <div class="trade-foot">
    <button type="button" class="trade-secondary" onclick="tradeSheetReceipt()">${working ? 'Order details' : 'View receipt'}</button>
    <button type="button" class="trade-primary" onclick="tradeSheetClose()">Done</button>
  </div>`;
}

function tradeSheetMarkup() {
  const {symbol, side, type, stage, error, plan} = tradeSheet;
  const stock = STOCKS[symbol];
  const agent = Boolean(marketDraft?.agentKey || plan);
  const label = stage === 'receipt' ? type !== 'market' ? 'Order working' : 'Order filled' :
    (stage === 'review' ? 'Review ' + side.toLowerCase() : side) + ' ' + stock.name;
  const buttons = stage === 'edit' && !agent ? `<div class="trade-types" role="group" aria-label="Order type">
    <button type="button" id="trade-type-market" aria-pressed="${type === 'market'}" onclick="tradeSheetChoose('market')">Market</button>
    <button type="button" id="trade-type-limit" aria-pressed="${type === 'limit'}" onclick="tradeSheetChoose('limit')">DAY limit</button>
    ${side === 'Buy' ? `<button type="button" id="trade-type-vwap" aria-pressed="${type === 'vwap'}" onclick="tradeSheetChoose('vwap')">VWAP</button>` : ''}
  </div>` : '';
  let body = '';
  if (stage === 'receipt') body = tradeSheetResult();
  else if (type === 'limit') body = walletStyles + '<section class="wui lim-ui">' + limitTicket(stage === 'review' ? 'limitReview' : 'limitOrder', true, {editable: !agent}) + '</section>';
  else if (type === 'vwap') body = tradeSheetVwapMarkup();
  else body = tradeSheetMarket();
  const quoteContext = plan ? `<div class="trade-context trade-trigger">
    <span class="trade-quote"><span>${esc(stock.name)} · ${esc(marketCode(symbol))}</span><strong>${limitPrice(plan.matched.price)}</strong></span>
    <span><strong>Demo trigger met</strong><small>${esc(limitTime(plan.matched.at))}</small></span>
  </div>` : `<div class="trade-context">
    <span class="trade-quote"><span>${esc(stock.name)} · ${esc(marketCode(symbol))}</span><strong>${marketAmount(symbol, stock.price)}</strong></span>
    <span class="trade-chart">${marketChart(symbol,true)}</span>
    <span class="trade-move ${stock.change < 0 ? 'down' : 'up'}">${marketSign(stock.change)}</span>
  </div>`;
  return `<header class="trade-header">
    <div><p class="trade-eyebrow">${esc(currentSecuritiesAccount().label)} · ${agent ? esc((typeof agentDisplayName === 'function' ? agentDisplayName() : 'Agent') + ' draft') : 'Demo trading'}</p>
      <h2 tabindex="-1" id="trade-title">${esc(label)}</h2>
    </div>
    <button type="button" class="trade-close" aria-label="Close trade ticket" onclick="tradeSheetClose()">×</button>
  </header>
  ${quoteContext}
  <div class="trade-body">${buttons}${error ? '<p class="trade-error" id="trade-error" tabindex="-1" role="alert">' + esc(error) + '</p>' : ''}${body}</div>`;
}

function tradeSheetRefresh(selector = '#trade-title') {
  if (!tradeSheetActive()) return;
  const dialog = document.getElementById('trade-ticket');
  const content = document.getElementById('trade-shell');
  if (!dialog || !content) return;
  content.innerHTML = tradeSheetMarkup();
  if (!dialog.open) dialog.showModal?.();
  dialog.querySelector?.(selector)?.focus({preventScroll:true});
}
