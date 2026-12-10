// The name is stored as plain text with the rest of the selected securities account.
const agentNameSegments = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined,{granularity:'grapheme'}) : null;

function normalizedAgentName(raw) {
  if (typeof raw !== 'string') return '';
  return raw.normalize('NFC')
    .replace(/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu,' ')
    .replace(/\s+/gu,' ').trim();
}
function agentNameLength(value) {
  return agentNameSegments ? Array.from(agentNameSegments.segment(value)).length : Array.from(value).length;
}
function validAgentName(value) {
  return /[^\p{Mark}\p{Separator}\p{Other}]/u.test(value) && agentNameLength(value) <= 24;
}
function agentDisplayName() {
  const value = normalizedAgentName(typeof S === 'undefined' ? '' : S?.agentName);
  return validAgentName(value) ? value : 'Agent';
}
function agentHomeName() {
  const name = agentDisplayName();
  return name === 'Agent' ? 'Your Agent' : name;
}
function agentAskLabel(context = '') {
  const label = 'Ask ' + agentDisplayName();
  return context ? label + ' ' + context : label;
}
function agentAskText(context = '') {
  return `<span data-agent-name-label="ask" data-agent-name-context="${esc(context)}" dir="auto">${esc(agentAskLabel(context))}</span>`;
}
function agentAskAttributes(context = '') {
  return `data-agent-ask-context="${esc(context)}" aria-label="${esc(agentAskLabel(context))}"`;
}
function agentNameButton() {
  return '<button type="button" class="an-opener" data-agent-name-opener="chat" aria-haspopup="dialog" onclick="openAgentName(this)">Rename Agent</button>';
}
function agentNameAccountEntry() {
  return '<button type="button" class="witem an-account" data-agent-name-opener="account" aria-haspopup="dialog" onclick="openAgentName(this)">' +
    '<span class="wico" aria-hidden="true">'+ic('pen')+'</span><span class="wstretch"><b>Agent name</b><small data-agent-name-label="display">'+esc(agentDisplayName())+'</small></span><strong>Rename</strong><span aria-hidden="true">›</span></button>';
}

let agentNameSession = null;
function closeAgentName(restoreFocus = true) {
  const session = agentNameSession;
  if (!session) return;
  agentNameSession = null;
  window.removeEventListener('popstate',session.onBack);
  if (session.dialog.open) session.dialog.close();
  session.dialog.remove();
  if (restoreFocus) {
    const replacement = document.querySelector('[data-agent-name-opener="' + session.origin + '"]');
    (session.opener?.isConnected ? session.opener : replacement)?.focus({preventScroll:true});
  }
}
function openAgentName(opener) {
  if (agentNameSession) { agentNameSession.input.focus(); return; }
  const account = currentSecuritiesAccount();
  const dialog = document.createElement('dialog');
  dialog.className = 'an-dialog';
  dialog.setAttribute('aria-labelledby','an-title');
  dialog.setAttribute('aria-describedby','an-account');
  dialog.innerHTML = `<form novalidate>
    <div class="an-head"><h2 id="an-title">Name your Agent</h2><button type="button" class="an-close" aria-label="Close name settings">×</button></div>
    <p id="an-account" class="an-scope">${esc(account.label)} securities account</p>
    <label for="agent-name-input">Agent name</label>
    <input id="agent-name-input" name="agentName" type="text" autocomplete="off" spellcheck="false" dir="auto" aria-describedby="an-limit an-error">
    <p id="an-limit" class="an-hint">1–24 characters</p>
    <p class="an-preview">Preview <strong dir="auto"></strong></p>
    <p class="an-error" id="an-error" aria-live="polite"></p>
    <div class="an-actions"><button type="button" class="an-reset">Use default name</button><button type="submit" class="an-save">Save name</button></div>
  </form>`;
  const form = dialog.querySelector('form'), input = form.elements.agentName;
  const preview = dialog.querySelector('.an-preview strong'), error = dialog.querySelector('.an-error');
  const reset = dialog.querySelector('.an-reset');
  const origin = opener?.dataset.agentNameOpener === 'chat' ? 'chat' : 'account';
  const onBack = () => closeAgentName(false);
  agentNameSession = {account:account.id,dialog,input,opener,origin,onBack};
  input.value = agentDisplayName();
  function update() {
    const value = normalizedAgentName(input.value);
    preview.textContent = validAgentName(value) ? 'Ask ' + value : '—';
    reset.disabled = agentDisplayName() === 'Agent' && value === 'Agent';
    error.textContent = '';
    input.removeAttribute('aria-invalid');
  }
  function commit(value) {
    if (currentSecuritiesAccount().id !== account.id) { closeAgentName(false); return; }
    if (!validAgentName(value)) {
      error.textContent = 'Enter a name between 1 and 24 characters.';
      input.setAttribute('aria-invalid','true'); input.focus(); return;
    }
    const composer = document.querySelector('#artiHost .nfarti-form input');
    const draft = composer?.value;
    const scroll = document.getElementById('nfArtiScroll')?.scrollTop;
    S.agentName = value === 'Agent' ? '' : value;
    save();
    // A rename can be opened above a half-filled reply, post, or order ticket.
    // Refresh the drawer and visible labels without recreating those forms.
    for (const label of document.querySelectorAll('[data-agent-name-label]')) {
      const style = label.dataset.agentNameLabel;
      label.textContent = style === 'home' ? agentHomeName() : style === 'ask' ? agentAskLabel(label.dataset.agentNameContext) : agentDisplayName();
    }
    for (const control of document.querySelectorAll('[data-agent-ask-context]')) {
      const label=agentAskLabel(control.dataset.agentAskContext);
      control.setAttribute('aria-label', label);
      if(Object.hasOwn(control.dataset,'agentAskPlaceholder'))control.placeholder=label;
    }
    if (typeof nfArti !== 'undefined' && nfArti.open) nfArtiRefresh(false);
    else if (route === 'account' || route === 'brief') render();
    const refreshed = document.querySelector('#artiHost .nfarti-form input');
    const thread = document.getElementById('nfArtiScroll');
    if (refreshed && draft !== undefined) refreshed.value = draft;
    if (thread && scroll !== undefined) thread.scrollTop = scroll;
    closeAgentName(); toast('Agent name saved');
  }
  input.addEventListener('input',update);
  form.addEventListener('submit', event => { event.preventDefault(); commit(normalizedAgentName(input.value)); });
  reset.addEventListener('click',() => commit('Agent'));
  dialog.querySelector('.an-close').addEventListener('click',() => closeAgentName());
  dialog.addEventListener('cancel', event => { event.preventDefault(); closeAgentName(); });
  dialog.addEventListener('keydown',event => event.stopPropagation());
  window.addEventListener('popstate',onBack);
  document.body.append(dialog);
  update(); dialog.showModal(); input.focus(); input.select();
}
