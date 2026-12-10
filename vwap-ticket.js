// Order-entry projection for VWAP; the existing shared ticket owns confirmation and receipts.
function tradeSheetVwapDraft() {
  const {symbol, vwap} = tradeSheet;
  return vwapQuotePlan(symbol, marketDraft.qty, vwap.cap, vwap.window, marketDraft.agentKey);
}

function tradeSheetVwapChanged(field, value) {
  if (!tradeSheetActive() || tradeSheet.type !== 'vwap' || tradeSheet.stage !== 'edit') return;
  if (field === 'quantity' && !marketDraft.agentKey) marketDraft.qty = value;
  if (field === 'cap') tradeSheet.vwap.cap = value;
  if (field === 'window') tradeSheet.vwap.window = Number(value);
  const result = tradeSheetVwapDraft();
  const available = document.getElementById('vwap-cap-reserve');
  if (available) available.textContent = Number.isFinite(result.reserve) ? fmtHK(result.reserve) : '—';
  document.getElementById('vwap-ticket-error').textContent = result.error || '';
  document.getElementById('vwap-ticket-review').disabled = Boolean(result.error);
}

function tradeSheetVwapSchedule(plan) {
  const schedule = plan.segments.map(slice => `<tr>
    <td>+${esc(slice.offset)} min</td>
    <td>${esc(Math.round(slice.weight > 1 ? slice.weight : slice.weight * 100))}%</td>
    <td>${Number(slice.qty).toLocaleString('en-HK')}</td>
  </tr>`).join('');
  return `<table class="trade-vwap-slices"><caption>Sample volume schedule</caption>
    <thead><tr><th scope="col">Offset</th><th scope="col">Volume weight</th><th scope="col">Shares</th></tr></thead>
    <tbody>${schedule}</tbody>
  </table>`;
}

function tradeSheetVwapMarkup() {
  if (tradeSheet.stage === 'review') {
    const plan = tradeSheet.vwap.reviewed;
    return `<div class="trade-lines">
      ${marketKv('Order type', 'VWAP buy')}
      ${marketKv('Quantity', Number(plan.qty).toLocaleString('en-HK') + ' shares')}
      ${marketKv('Execution window', plan.window + ' minutes')}
      ${marketKv('Maximum price per share', marketBookPrice(plan.symbol, plan.cap))}
      ${marketKv('Buying power held', fmtHK(plan.reserve))}
    </div>
    ${tradeSheetVwapSchedule(plan)}
    <p class="trade-note">The demo splits shares using a sample volume profile. Replay each slice to see progress. Prices above your cap are skipped, so the order can finish partially filled.</p>
    ${orderDecisionNote()}
    <div class="trade-foot">
      <button type="button" class="trade-secondary" onclick="tradeSheetEdit()">Edit order</button>
      <button type="button" class="trade-primary" onclick="tradeSheetConfirm()">Submit demo VWAP order</button>
    </div>`;
  }
  const options = vwapWindows.map(minutes => `<option value="${minutes}" ${minutes === tradeSheet.vwap.window ? 'selected' : ''}>${minutes} minutes</option>`).join('');
  const result = tradeSheetVwapDraft();
  return `<form class="trade-fields trade-vwap-fields" onsubmit="event.preventDefault();tradeSheetReview()">
    <p class="trade-note">Buy in slices based on a sample volume profile.</p>
    <div class="trade-vwap-inputs">
      <div><label for="vwap-order-qty">Quantity (shares)</label>
        <input id="vwap-order-qty" type="number" inputmode="numeric" min="1" max="10000000" step="1" required
          value="${esc(marketDraft.qty)}" ${marketDraft.agentKey ? 'readonly' : ''} oninput="tradeSheetVwapChanged('quantity',this.value)">
      </div>
      <div><label for="vwap-order-cap">Maximum price (HKD)</label>
        <input id="vwap-order-cap" type="text" inputmode="decimal" required value="${esc(tradeSheet.vwap.cap)}"
          oninput="tradeSheetVwapChanged('cap',this.value)">
      </div>
    </div>
    <label for="vwap-order-window">Execution window</label>
    <select id="vwap-order-window" onchange="tradeSheetVwapChanged('window',this.value)">${options}</select>
    <div class="trade-lines">
      ${marketKv('Buying power held', '<span id="vwap-cap-reserve">' + (Number.isFinite(result.reserve) ? fmtHK(result.reserve) : '—') + '</span>')}
    </div>
    <p class="trade-error" id="vwap-ticket-error" role="status">${esc(result.error || '')}</p>
    <div class="trade-foot"><button type="submit" id="vwap-ticket-review" class="trade-primary" ${result.error ? 'disabled' : ''}>Review VWAP order</button></div>
  </form>`;
}
