// Decision history belongs to the order in its securities account.
function orderDecisionMessages(previous, message) {
  const entries = Array.isArray(previous) ? previous.filter(value => typeof value === 'string').slice(0, 8) : [];
  if (typeof message === 'string' && message.trim()) entries.push(message.trim());
  return (entries.length > 8 ? [entries[0], ...entries.slice(-7)] : entries).map(value => value.slice(0, 350));
}

function orderDecisionSource(symbol) {
  const context = nfArti.context;
  if (context?.symbol !== symbol) return null;
  const post = context.type === 'brief' ? news().find(item => item.id === 'byd') : nfArtiPost(context);
  if (!post) return null;
  const update = context.type === 'brief' && context.briefStage === 'updated' &&
    S.agentBrief?.accountId === currentSecuritiesAccount().id && S.agentBrief.hasUpdate;
  return {
    postId: post.id,
    title: post.title,
    author: people[post.who]?.[0] || '',
    filing: update ? briefFiling : ''
  };
}

function orderDecisionIntent(key) {
  if (!key) return null;
  return nfAgentBook().find(intent => intent.key === key && intent.account === currentSecuritiesAccount().id) || null;
}

function orderDecisionCapture(order, type, origin, note = '', isPlan = false) {
  if (!origin) return;
  order.decision = {
    account: currentSecuritiesAccount().id,
    request: orderDecisionMessages(origin.request),
    requestedAt: origin.requestedAt || origin.created,
    source: origin.source || null,
    note: note.trim(),
    approved: {type, side: order.side, qty: order.qty, at: order.submitted || order.date},
    amendments: []
  };
  if (type === 'limit') {
    order.decision.approved.price = order.price;
    order.decision.approved.expires = order.expires;
  }
  if (type === 'vwap') {
    order.decision.approved.cap = order.cap;
    order.decision.approved.window = order.window;
  }
  if (isPlan) {
    order.decision.trigger = {at: origin.matched.at, price: origin.matched.price, label: origin.matched.source};
  }
}

function orderDecisionAmendment(order) {
  if (!order.decision) return;
  order.decision.amendments.push({qty: order.qty, price: order.price, at: order.amended});
}

function orderDecisionNote() {
  if (!marketDraft?.agentKey && !tradeSheet?.plan) return '';
  return `<details class="od-note" ${tradeSheet.decisionNote ? 'open' : ''}>
    <summary>Add a private note <small>Optional</small></summary>
    <label for="order-decision-note">Why are you placing this order?</label>
    <textarea id="order-decision-note" rows="2" maxlength="300" oninput="tradeSheet.decisionNote=this.value">${esc(tradeSheet.decisionNote)}</textarea>
    <p>Saved with this order in your account.</p>
  </details>`;
}

let expandedOrderDecision = '';
function orderDecisionToggle(panel) {
  if (!panel.isConnected) return;
  if (panel.open) expandedOrderDecision = panel.dataset.decisionOrder;
  else if (expandedOrderDecision === panel.dataset.decisionOrder) expandedOrderDecision = '';
}

function orderDecisionOpenDiscussion(button) {
  const id = button.dataset.post;
  if (news().some(post => post.id === id)) openPost(id, 'discussion');
}

function orderDecisionTime(stamp) {
  return Number.isFinite(Date.parse(stamp)) ? `<time datetime="${esc(stamp)}">${esc(limitTime(stamp))}</time>` : '';
}

function orderDecisionStep(title, body, time) {
  return `<li><h3>${esc(title)}</h3>${orderDecisionTime(time)}${body}</li>`;
}

function orderDecisionShares(qty) {
  return Number(qty).toLocaleString('en-HK') + (qty === 1 ? ' share' : ' shares');
}

function orderDecisionHistory(order) {
  const record = order.decision;
  if (!record || record.account !== currentSecuritiesAccount().id) return '';
  const {approved, trigger, source, note} = record;
  const type = approved.type;
  const status = type === 'market' ? 'Filled' : type === 'limit' ? limitStatus(order) : order.status;
  const filled = type === 'market' ? order.qty : order.filled;
  const outcomeAt = type === 'market' ? order.date : type === 'limit' ?
    order.cancelled || (status === 'Expired' ? order.expires : order.amended) :
    order.ended || order.segments[order.step - 1]?.at;
  const executionPrice = type === 'market' ? order.price : type === 'vwap' ? order.average : null;
  const identity = record.account + '/' + (order.ref || order.id);
  const request = record.request.map(text => '<blockquote>' + esc(text) + '</blockquote>').join('');
  const sourceLink = source && news().some(post => post.id === source.postId);
  const sourceBody = source ? `<p>${esc(source.title)}${source.author ? ' · ' + esc(source.author) : ''}</p>
    ${source.filing ? '<p><strong>Simulated filing</strong> · ' + esc(source.filing) + '</p>' : ''}
    ${sourceLink ? `<button type="button" class="od-link" data-post="${esc(source.postId)}" onclick="orderDecisionOpenDiscussion(this)">Open discussion ↗</button>` : ''}` : '';
  const terms = approved.side + ' ' + orderDecisionShares(approved.qty) +
    (type === 'limit' ? ' · DAY limit at ' + limitPrice(approved.price) :
      type === 'vwap' ? ' · VWAP over ' + approved.window + ' min · ' + limitPrice(approved.cap) + ' cap' : ' · Market');
  const approval = '<p>' + esc(terms) + '</p>' +
    (approved.expires ? '<p>DAY session ends ' + orderDecisionTime(approved.expires) + '</p>' : '') +
    (note ? '<p class="od-user-note"><strong>My note</strong><br>' + esc(note) + '</p>' : '');
  const amended = record.amendments.map(item => orderDecisionStep('You approved an amendment',
    '<p>' + esc(orderDecisionShares(item.qty) + ' at ' + limitPrice(item.price) + ' · DAY') + '</p>', item.at)).join('');
  let fill = 'Filled ' + Number(filled).toLocaleString('en-HK') + ' of ' + orderDecisionShares(order.qty);
  if (executionPrice != null) fill += (type === 'vwap' ? ' at average ' + vwapUnitPrice(executionPrice) : ' at ' + marketAmount(order.symbol, executionPrice));
  const outcome = '<p>' + esc(fill) + '</p>' +
    (type === 'market' ? '<p>Demo fees ' + esc(marketAmount(order.symbol, order.fee)) + '</p>' : '');
  const triggerBody = trigger ? '<p>' + esc(trigger.label + ' · ' + limitPrice(trigger.price)) + '</p>' : '';
  return `<details class="od-panel" data-decision-order="${esc(identity)}" ${expandedOrderDecision === identity ? 'open' : ''} ontoggle="orderDecisionToggle(this)">
    <summary>View decision history</summary>
    <ol class="od-timeline">
      ${source ? orderDecisionStep('Research context', sourceBody) : ''}
      ${orderDecisionStep(request ? 'You asked your Agent' : 'Agent drafted this order', request, record.requestedAt)}
      ${trigger ? orderDecisionStep('Price trigger matched', triggerBody, trigger.at) : ''}
      ${orderDecisionStep('You approved', approval, approved.at)}
      ${amended}
      ${orderDecisionStep(status === 'Working' ? 'Order working' : 'Order ' + status.toLowerCase(), outcome, outcomeAt || order.submitted)}
    </ol>
  </details>`;
}
