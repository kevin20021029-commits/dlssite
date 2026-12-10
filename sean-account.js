(() => {
  'use strict';

  const escape = value => Sean.esc(String(value ?? ''));
  const approved = () => Boolean(Sean.state.profile && Sean.state.kyc?.status === 'approved');
  const account = () => Sean.state.account || (Sean.state.account = {});
  let revealCard = false;
  const button = (action, label, cls = '') =>
    '<button type="button" class="' + cls + '" data-act="' + action + '">' + escape(label) + '</button>';

  function row(action, title, description) {
    return '<button type="button" class="sc-account-row" data-act="' + action + '"><span><strong>' +
      escape(title) + '</strong>' + (description ? '<small>' + escape(description) + '</small>' : '') +
      '</span><span class="sc-row-indicator" aria-hidden="true">›</span></button>';
  }
  function group(title, content) {
    return '<section class="sc-account-group"><h2>' + escape(title) + '</h2>' + content + '</section>';
  }
  function back() {
    return button('account-overview', 'Back to Account', 'sc-account-back');
  }
  function profileCard(profile) {
    const name = profile.name;
    const initials = name.trim().split(/\s+/u).slice(0, 2).map(word => [...word][0]).join('').toUpperCase();
    const avatar = name.trim().toLowerCase() === 'jamie lee'
      ? '<img class="sc-avatar" src="jamie.webp" alt="">'
      : '<span class="sc-avatar sc-monogram" aria-hidden="true">' + escape(initials) + '</span>';
    return '<header class="sc-profile">' + avatar + '<div><h1>' + escape(name) +
      '</h1><p>@' + escape(profile.handle.replace(/^@/, '')) + '</p></div></header>';
  }
  function tradingRow() {
    const status = Sean.state.kyc?.status;
    if (approved()) {
      return row('account-activity', 'Trading activity', 'Orders and product enquiries') +
        row('account-wallet', 'Wallet & card', 'View your demo card') +
        row('account-vault', 'Document Vault', 'See your application documents');
    }
    if (status === 'in-progress' || status === 'pending') {
      return row('account-trading', status === 'pending' ? 'View application status' : 'Resume trading application',
        status === 'pending' ? 'Submitted for demo review' : 'Continue with ' + Sean.name()) +
        (Sean.state.profile ? row('account-vault', 'Document Vault', 'Your private application documents') : '');
    }
    return row('account-trading','Open a trading account','Apply here with ' + Sean.name());
  }
  function metric(label, count) {
    return '<div><dt>' + escape(label) + '</dt><dd>' + escape(count || 0) + '</dd></div>';
  }
  function preferences() {
    const rename = Sean.state.profile ?
      '<details class="sc-rename"><summary><span><strong>Agent name</strong><small>' + escape(Sean.name()) +
      '</small></span><span class="sc-row-indicator" aria-hidden="true">›</span></summary>' +
      '<form data-form="account-rename"><label for="sc-name">What should we call your Agent?</label>' +
      '<div><input id="sc-name" name="agentName" maxlength="24" required autocomplete="off" value="' +
      escape(Sean.name()) + '"><button type="submit" class="sc-account-primary">Save name</button></div></form></details>' : '';
    return group('Preferences', rename + row('shell-versions','Compare designs','Choose a version of the demo') +
      row('shell-reset','Start over','Reset this version on this device'));
  }
  function overview() {
    const profile = Sean.state.profile;
    if (!profile) {
      const alreadyStarted = Sean.state.pending?.level === 'social';
      return '<header class="sc-guest"><img src="logo.webp" class="sc-guest-mark" alt=""><h1>Your profile</h1>' +
        '<p>Post, like and join discussions with a community profile.</p>' +
        button('account-create', alreadyStarted ? 'Resume profile setup' : 'Create a profile', 'sc-account-primary') +
        button('account-browse', 'Keep browsing', 'sc-account-text') + '</header>' +
        group('Trading account', tradingRow()) + preferences();
    }
    const stats = window.SeanSocial.activity();
    return profileCard(profile) +
      group('Community activity', '<dl class="sc-metrics">' + metric('Read', stats.read) +
        metric('Posted', stats.posts) + metric('Comments', stats.comments) + metric('Liked', stats.likes) + '</dl>') +
      group('Posts, comments & saves', window.SeanSocial.activityHTML()) +
      group('Trading account', tradingRow()) + preferences();
  }
  function wallet() {
    const visible = revealCard;
    return back() + '<header class="sc-inner-heading"><h1>Wallet &amp; card</h1></header>' +
      '<div class="sc-card-box"><img class="sc-card" src="original/dls-card-front.webp" alt="Black DLS Visa Platinum demo card">' +
      '<div class="sc-card-balance"><div><p>Demo card balance</p><strong>' + (visible ? 'HK$0.00' : '••••••') +
      '</strong></div><button type="button" class="sc-account-eye" data-act="account-mask" aria-pressed="' +
      visible + '" aria-label="' + (visible ? 'Hide card balance' : 'Show card balance') + '">' +
      '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">' +
      '<path d="M2 12s3.4-6.5 10-6.5S22 12 22 12s-3.4 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="2.7"/>' +
      (visible ? '<path d="m3 3 18 18"/>' : '') + '</svg></button></div></div>' +
      group('Card activity', '<p class="sc-account-note">No demo transactions yet.</p>');
  }
  function listItem(title, meta, status) {
    return '<li><span><strong>' + escape(title) + '</strong><small>' + escape(meta) +
      '</small></span><b>' + escape(status) + '</b></li>';
  }
  function orderActivity() {
    const {orders, enquiries} = window.SeanTrade.accountSummary();
    const orderRows = orders.map(item => listItem(
      item.security || item.symbol,
      [item.side, Number(item.quantity).toLocaleString('en-HK') + ' shares', item.type].filter(Boolean).join(' · '),
      item.status || 'Submitted'
    )).join('');
    const enquiryRows = enquiries.map(item => listItem(item.product, item.topic, 'Requested')).join('');
    return back() + '<header class="sc-inner-heading"><h1>Trading activity</h1><p>Demo securities account</p></header>' +
      group('Orders', orderRows ? '<ul class="sc-order-list">' + orderRows + '</ul>' :
        '<p class="sc-account-note">Orders you confirm in Trade will appear here.</p>') +
      group('Product enquiries', enquiryRows ? '<ul class="sc-order-list">' + enquiryRows + '</ul>' :
        '<p class="sc-account-note">Your fund and fixed coupon note enquiries will appear here.</p>') +
      button('account-to-trade', 'Open Trade', 'sc-account-primary');
  }
  function render() {
    const view = approved() && account().view;
    return '<div class="sc-account">' + (view === 'wallet' ? wallet() : view === 'activity' ? orderActivity() : overview()) + '</div>';
  }
  function show(view) {
    account().view = view;
    revealCard = false;
    Sean.save();
    Sean.render();
  }
  function tradingSetup() {
    if (approved()) { Sean.go('trade'); return; }
    const pending = Sean.state.pending;
    const saved = (pending?.level === 'trade' ? pending.intent : null) || Sean.state.kyc?.returnIntent;
    Sean.auth('trade', saved || {module:'account',kind:'account-trade-ready',label:'Open trading account'});
  }
  function resume(intent) {
    if (intent?.kind === 'account-profile') {
      if (!Sean.state.profile) return false;
      account().view = 'overview'; Sean.save(); Sean.go('account'); Sean.render(); return true;
    }
    if (intent?.kind === 'account-trade-ready' && approved()) { Sean.go('trade'); return true; }
    return false;
  }
  function act(action) {
    switch(action) {
      case 'account-create': {
        const pending = Sean.state.pending;
        const intent = pending?.level === 'social' && pending.intent ? pending.intent :
          {module:'account',kind:'account-profile',label:'Create community profile'};
        if (Sean.auth('social', intent)) Sean.resume(intent);
        return true;
      }
      case 'account-browse': Sean.go('home'); return true;
      case 'account-trading': tradingSetup(); return true;
      case 'account-vault':
        if (Sean.state.profile && Sean.state.kyc?.status && Sean.state.kyc.status !== 'none') window.SeanAuth.openVault();
        return true;
      case 'account-overview': show('overview'); return true;
      case 'account-wallet': case 'account-activity':
        if (approved()) show(action === 'account-wallet' ? 'wallet' : 'activity');
        else tradingSetup();
        return true;
      case 'account-mask':
        if (approved() && account().view === 'wallet') {
          revealCard = !revealCard;
          Sean.render();
          document.querySelector('[data-act="account-mask"]')?.focus({preventScroll:true});
        }
        return true;
      case 'account-to-trade': Sean.go('trade'); return true;
      default:return false;
    }
  }
  function submit(action, form) {
    if (action !== 'account-rename') return false;
    if (!Sean.state.profile) return true;
    const field = form.elements.namedItem('agentName');
    const name = field.value.trim().replace(/\s+/g,' ');
    if (!name || name.length > 24 || /[<>\p{Cc}]/u.test(name)) {
      field.setCustomValidity('Choose a name of 1 to 24 characters.');
      field.reportValidity();
      field.addEventListener('input', () => field.setCustomValidity(''), {once:true});
      return true;
    }
    Sean.state.profile.agentName = name;
    Sean.save(); Sean.render(); Sean.toast('Agent name saved.');
    return true;
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden || !revealCard) return;
    revealCard = false;
    if (Sean.state.tab === 'account') Sean.render();
  });
  window.SeanAccount = {render,act,submit,resume};
})();
