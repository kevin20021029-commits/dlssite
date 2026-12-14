(() => {
  const topics = {
    family: 'Family wealth planning',
    succession: 'Succession planning',
    introduction: 'An introduction to the team'
  };
  function button(label, destination, detail = '', style = 'primary') {
    return `<button class="gs-btn gs-${style}" type="button" onclick="go('${destination}','${detail}')">${label}</button>`;
  }
  function backLink(destination, label) {
    return `<button class="gs-back" type="button" onclick="go('${destination}')">${icon('back',16)}${label}</button>`;
  }
  function heading(unit, title, description = '') {
    return `<header class="gs-heading"><p class="gs-unit">${unit}</p><h1>${title}</h1>${description ? '<p class="gs-intro">'+description+'</p>' : ''}</header>`;
  }
  function cardImage() {
    return '<div class="gs-card-image"><img src="assets/dls-card-front.webp" alt="Black DL Visa Platinum card with a gold chip"></div>';
  }
  function card(param) {
    const unit = 'DL Digital Finance';
    if (param === 'holder') {
      return backLink('card', 'Card') + heading(unit, 'Your card', 'Sample cardholder view') +
        `<div class="gs-holder"><div>${cardImage()}</div><section class="gs-detail" aria-label="Sample card account"><p class="gs-subhead">Card balance</p><strong id="gs-card-balance" class="gs-balance">••••</strong> <button type="button" class="gs-visibility" aria-controls="gs-card-balance" aria-pressed="false" aria-label="Show sample card balance" onclick="groupToggleBalance(this)">${icon('eye',20)}</button><div class="gs-row"><span>Card</span><strong>Visa Platinum</strong></div><div class="gs-row"><span>Cardholder</span><strong>Jamie Lee</strong></div></section></div>`;
    }
    if (param === 'about' || param === 'interest') {
      const requested = param === 'interest';
      return backLink('card','Card') + heading(unit, requested ? 'Card interest recorded' : 'Getting a card', requested ? 'Demo confirmation. Your interest was recorded for this preview only.' : 'Start by asking DL Digital Finance for the current eligibility criteria, fees and application steps.') +
        (requested ? button('Return to Card','card') : `<section class="gs-detail gs-narrow"><h2>Request card information</h2><p>Try registering your interest in the card using a sample request.</p>${button('Try a demo request','card','interest')}</section>`);
    }
    return heading(unit,'Card') + `<div class="gs-card-home">${cardImage()}<div class="gs-card-actions"><h2>Visa Platinum</h2><div class="gs-actions">${button('View demo card','card','holder')}${button('How to get a card','card','about','secondary')}</div></div></div>`;
  }
  function wealth(param) {
    const unit = 'DL Family Office';
    if (param.startsWith('requested-')) {
      const topic = topics[param.slice('requested-'.length)];
      if (typeof topic === 'string') return backLink('wealth','Wealth') + heading(unit,'Call request preview') +
        `<section class="gs-detail gs-narrow" aria-live="polite"><p class="gs-subhead">Topic selected</p><h2>${topic}</h2><p>This completes the demo. Your request stays in the preview.</p>${button('Return to Wealth','wealth')}</section>`;
    }
    if (param === 'request') {
      return backLink('wealth','Wealth') + heading(unit,'Request a call','Choose what you’d like to discuss with the family office.') +
        `<form class="gs-detail gs-narrow" onsubmit="groupRequestCall(event)"><fieldset class="gs-choices"><legend>Conversation topic</legend>${Object.entries(topics).map(([key,value],i) => `<label><input type="radio" name="topic" value="${key}" ${i===0?'checked':''}><span>${value}</span></label>`).join('')}</fieldset><p class="gs-note">Demo request. No contact details are collected.</p><button type="submit" class="gs-btn gs-primary">Preview call request</button></form>`;
    }
    return heading(unit,'Private wealth') +
      `<section class="gs-wealth-feature"><div class="gs-wealth-mark" aria-hidden="true">${icon('wealth',30)}</div><h2>Speak with the family office</h2><p>Start a conversation about your family’s wealth, the next generation or what a family office can do for you.</p>${button('Request a call','wealth','request')}</section>`;
  }
  window.groupToggleBalance = button => {
    const reveal = button.getAttribute('aria-pressed') === 'false';
    document.getElementById('gs-card-balance').textContent = reveal ? 'HK$2,800' : '••••';
    button.setAttribute('aria-pressed', String(reveal));
    button.setAttribute('aria-label', (reveal ? 'Hide' : 'Show') + ' sample card balance');
  };
  window.groupRequestCall = event => {
    event.preventDefault();
    const topic = event.currentTarget.elements.topic.value;
    if (Object.hasOwn(topics,topic)) go('wealth','requested-' + topic);
  };
  window.groupServiceView = (route,param = '') =>
    `<section class="gs-page">${route === 'card' ? card(param) : wealth(param)}</section>`;
})();
