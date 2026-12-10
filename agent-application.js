const { renderAgentApplication, handleAgentApplication, agentApplicationStatus } = (() => {
  const storageKey = 'dls-agent-application-v1';
  const sampleNames = ['Jamie Lee', 'Jamie K. Lee'];
  const sampleFiles = { clear: 'Sample address statement.pdf', blurry: 'Blurry address statement.pdf' };
  const newApplication = { captured: false, name: '', face: false, proof: '', submitted: false, support: false };
  const example = { ...newApplication, captured: true, name: sampleNames[0], face: true };
  let application = { ...example };
  let panel = '';

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (saved && typeof saved === 'object') {
      const captured = saved.captured === true;
      const name = captured && sampleNames.includes(saved.name) ? saved.name : '';
      const face = Boolean(name) && saved.face === true;
      const proof = face && Object.hasOwn(sampleFiles, saved.proof) ? saved.proof : '';
      const submitted = proof === 'clear' && saved.submitted === true;
      application = { captured, name, face, proof, submitted, support: saved.support === true };
    }
  } catch {
    // The mock application remains usable for the current session.
  }

  function save(change) {
    application = { ...application, ...change };
    try {
      localStorage.setItem(storageKey, JSON.stringify(application));
    } catch {
      // The current session retains progress.
    }
  }

  function nextAction() {
    if (application.submitted) return { title: 'Application with DLS', detail: 'We’ll let you know if anything else is needed.', cta: '' };
    if (!application.captured) return { title: 'Start with your ID', detail: 'I’ll use the sample ID to fill in your name for review.', cta: 'Capture sample ID', step: 'capture' };
    if (!application.name) return { title: 'Check the details I filled in', detail: 'I read your name from your ID. Confirm it or choose the corrected sample name.', cta: 'Confirm your details', step: 'confirm' };
    if (!application.face) return { title: 'Your ID is complete', detail: 'Your details are confirmed. The next step is a quick face check.', cta: 'Start face check', step: 'face' };
    if (application.proof === 'blurry') return { title: 'The address is too blurry to read', detail: 'Your ID and face check are complete. Choose a clear copy with your full address and statement date visible.', cta: 'Replace address document', step: 'choose' };
    if (application.proof !== 'clear') return { title: 'One document left', detail: 'Your ID and face check are complete. Add a statement showing your address to your Vault.', cta: 'Add proof of address', step: 'choose' };
    return { title: 'Your application is ready', detail: 'I can read the address and date on the statement. Review what you’re sharing with DLS to submit your application.', cta: 'Review and submit', step: 'review' };
  }

  function agentApplicationStatus() {
    const next = nextAction();
    return { title: next.title, detail: next.detail, cta: next.cta, step: next.step };
  }

  function control(label, command, value = '', style = 'secondary', glyph = '') {
    return action(label, 'ak-' + command, value, style, glyph);
  }

  function checkRow(label, description, status, glyph, kind = '') {
    return '<div class="ak-check row"><span class="ak-check-icon">' + icon(glyph) + '</span>' +
      '<div class="ak-check-copy"><strong>' + label + '</strong><p class="muted">' + escapeHTML(description) +
      '</p></div><span class="badge ' + kind + '">' + status + '</span></div>';
  }

  function identityRow() {
    const { name, captured } = application;
    return checkRow('Identity document',
      name ? name + ' · Sample ID' : captured ? 'Confirm the details from your sample ID' : 'Capture a sample identity document',
      name ? 'Saved' : captured ? 'Confirm details' : 'Not added', 'file', name ? 'good' : '');
  }

  function addressRow() {
    const { proof } = application;
    const fileName = proof ? sampleFiles[proof] : 'A statement showing your address';
    const status = proof === 'clear' ? 'Saved' : proof === 'blurry' ? 'Replace' : 'Needed';
    return checkRow('Proof of address', fileName, status, 'file', proof === 'clear' ? 'good' : 'warn');
  }

  function faceRow() {
    return checkRow('Face verification', application.face ? 'Sample liveness check complete' : 'Match a sample selfie to your ID',
      application.face ? 'Verified' : 'Needed', 'shield', application.face ? 'good' : '');
  }

  function renderChecklist() {
    return '<section class="ak-checks" aria-label="Application checks">' +
      identityRow() + faceRow() + addressRow() + '</section>';
  }

  function vaultCard() {
    const description = application.submitted
      ? 'View the documents you shared for this application.'
      : 'Add, preview and replace documents for this application.';
    return '<section class="ak-vault panel" aria-labelledby="ak-vault-title">' +
      '<div class="ak-vault-heading row"><div class="row">' + icon('lock') +
      '<h2 id="ak-vault-title">Document Vault</h2></div>' + control('Open Vault', 'panel', 'vault', 'text-button') + '</div>' +
      '<p class="muted">' + description + '</p>' + identityRow() + addressRow() + '</section>';
  }

  function header() {
    const count = Number(Boolean(application.name)) + Number(application.face) + Number(application.proof === 'clear');
    return '<header class="ak-header"><h1>Your application</h1><p class="muted">' +
      (application.submitted ? 'Submitted for review' : count + ' of 3 checks complete') + '</p>' +
      '<div class="ak-progress" aria-hidden="true">' +
      Array.from({ length: 3 }, (_, index) => '<span class="ak-progress-step' + (index < count ? ' is-complete' : '') + '"></span>').join('') +
      '</div></header>';
  }

  function atlas() {
    const { title, detail, cta, step } = nextAction();
    return '<section class="ak-atlas panel" aria-label="Next step from Atlas">' +
      '<div class="ak-atlas-byline row"><img src="' + asset('logo.webp') + '" alt="" width="26" height="26"><strong>Atlas</strong></div>' +
      '<h2>' + title + '</h2><p>' + detail + '</p>' +
      (cta ? control(cta, 'panel', step, 'primary wide', step === 'choose' ? 'plus' : '') : '') + '</section>';
  }

  function sheet(title, description, content, returnTo = '') {
    return '<section class="ak-sheet panel stack" aria-label="' + title + '">' +
      '<div class="ak-sheet-title row"><h2>' + title + '</h2>' +
      control('Close', 'panel', returnTo, 'text-button') + '</div>' +
      (description ? '<p class="muted">' + description + '</p>' : '') + content + '</section>';
  }

  function documentPreview() {
    const blurred = application.proof === 'blurry';
    const address = blurred ? '<span class="ak-obscured">18 Sample Road, Hong Kong</span>' : '18 Sample Road, Hong Kong';
    return sheet('Preview address statement', '', '<article class="ak-sample" aria-label="' +
      (blurred ? 'Sample statement with an unreadable address' : 'Sample statement with a readable address') +
      '"><span class="eyebrow">Demo Bank · Sample document</span><h3>Account statement</h3>' +
      '<p>' + escapeHTML(application.name) + '<br>' + address + '</p><p><small>Statement date · 9 Dec 2026</small></p></article>' +
      (blurred ? '<p class="notice warn">Atlas couldn’t read the full address. Choose the clear sample.</p>' : '') +
      (application.submitted ? '' : control('Replace document', 'panel', 'choose')), 'vault');
  }

  function confirmDetails() {
    return sheet('Confirm your details', 'Atlas filled in the name shown on the sample ID.',
      '<form class="stack" data-form="ak-details">' +
      '<label class="ak-field" for="ak-name">Full legal name<select id="ak-name" name="name">' +
      sampleNames.map(name => '<option' + ((application.name || sampleNames[0]) === name ? ' selected' : '') + '>' +
        escapeHTML(name) + '</option>').join('') + '</select></label>' +
      '<button class="primary wide" type="submit">Confirm details</button></form>');
  }

  function vault() {
    const description = application.submitted
      ? 'Review the files you shared with DLS for this application.'
      : 'Review the files you’ll share with DLS for this application.';
    return sheet('Document Vault', description, '<div class="ak-checks">' + identityRow() + addressRow() + '</div>' +
      (application.captured ? control('Preview identity document', 'panel', 'preview-id', 'secondary') : '') +
      (application.proof ? control('Preview address statement', 'panel', 'preview', 'secondary') : '') +
      (application.face && !application.submitted ? control(application.proof ? 'Replace address statement' : 'Add proof of address', 'panel', 'choose', 'secondary') : ''));
  }

  function panelContent() {
    switch (panel) {
      case 'capture':
        return sheet('Capture your ID', 'Try the supplied identity card in this simulation.',
          '<div class="ak-sample row">' + icon('file') + '<div><strong>Sample Hong Kong ID</strong><p>Jamie Lee · Fictional document</p></div></div>' +
          control('Use sample ID', 'capture-id', '', 'primary wide'));
      case 'confirm': return confirmDetails();
      case 'face':
        return sheet('Face verification', 'Position your face inside the guide. In this demo you can simulate a completed check.',
          '<div class="kyc-face" aria-hidden="true">' + icon('user') + '</div>' +
          control('Complete sample face check', 'face', '', 'primary wide'));
      case 'choose':
        return sheet(application.proof ? 'Replace proof of address in your Vault' : 'Add proof of address to your Vault',
          'Choose a sample statement. Atlas checks whether the address is readable before you submit.',
          control('Use clear address statement', 'proof', 'clear', 'primary wide', 'file') +
          control('Try a blurry statement', 'proof', 'blurry', 'secondary wide', 'file'));
      case 'vault': return vault();
      case 'preview': return documentPreview();
      case 'preview-id':
        return sheet('Preview identity document', '', '<article class="ak-sample"><span class="eyebrow">Sample Hong Kong ID</span>' +
          '<h3>Jamie Lee</h3><p>Fictional document for this application.</p></article>',
          'vault');
      case 'review':
        return sheet('Review your application', 'Confirm which items you’re sharing for DLS to review.',
          renderChecklist() + '<form class="stack" data-form="ak-review">' +
          '<label class="ak-checkbox"><input type="checkbox" name="consent" required> I agree to share these sample items with DLS for this application.</label>' +
          '<button class="primary wide" type="submit">Submit demo application</button></form>');
      case 'support':
        return sheet('Talk to DLS', 'Your application progress and outstanding check are included in this demo handoff.',
          '<p class="notice">' + (application.support ? 'Sample request sent. You can keep working on your application.' : escapeHTML(nextAction().title)) + '</p>' +
          (application.support ? control('Return to application', 'panel', '', 'primary wide') : control('Send sample support request', 'support', '', 'primary wide')));
      default: return '';
    }
  }

  function renderAgentApplication() {
    const sheetContent = panelContent();
    return '<section class="ak-shell flow" aria-label="Agent-assisted account opening">' +
      '<nav class="ak-top row" aria-label="Application navigation">' +
      control('Home', 'back', '', 'text-button') + '<span class="badge">Sample data</span></nav>' +
      header() + '<a class="text-button" href="guest.html">Try onboarding from a guest account</a>' + (sheetContent || (atlas() + vaultCard() +
        '<section class="ak-checks" aria-label="Face verification status">' + faceRow() + '</section>' +
        '<nav class="ak-actions row" aria-label="Application tools">' +
        (!application.submitted && application.captured ? control('Edit details', 'panel', 'confirm', 'text-button') : '') +
        control('Talk to DLS', 'panel', 'support', 'text-button', 'comment') + '</nav>')) +
      '<footer class="ak-note">' + control('Start demo from the beginning', 'reset', '', 'text-button') + '</footer></section>';
  }

  function canOpen(target) {
    switch (target) {
      case 'capture': return !application.submitted && !application.captured;
      case 'confirm': return !application.submitted && application.captured;
      case 'face': return !application.submitted && Boolean(application.name) && !application.face;
      case 'choose': return !application.submitted && application.face;
      case 'review': return !application.submitted && application.proof === 'clear';
      case 'preview': return Boolean(application.proof);
      case 'preview-id': return application.captured;
      default: return ['', 'vault', 'support'].includes(target);
    }
  }

  function handleAgentApplication(command, value, data) {
    switch (command) {
      case 'ak-back':
        panel = '';
        navigate('home');
        return true;
      case 'ak-panel':
        if (!canOpen(value)) return false;
        panel = value;
        break;
      case 'ak-capture-id':
        if (panel !== 'capture' || application.submitted) return false;
        save({ captured: true });
        panel = 'confirm';
        break;
      case 'ak-details': {
        const name = data?.get('name');
        if (panel !== 'confirm' || application.submitted || !sampleNames.includes(name)) return false;
        save({ name });
        panel = '';
        announce('Name confirmed.');
        break;
      }
      case 'ak-face':
        if (panel !== 'face' || application.submitted) return false;
        save({ face: true });
        panel = '';
        announce('Face check completed. Proof of address is next.');
        break;
      case 'ak-proof':
        if (panel !== 'choose' || application.submitted || !Object.hasOwn(sampleFiles, value)) return false;
        save({ proof: value });
        panel = '';
        announce(value === 'clear' ? 'Address document ready to review.' : 'The address is too blurry. Choose a clearer document.');
        break;
      case 'ak-review':
        if (panel !== 'review' || application.proof !== 'clear' || !data?.get('consent')) return false;
        save({ submitted: true });
        panel = '';
        announce('Demo application submitted for review.');
        break;
      case 'ak-support':
        if (panel !== 'support') return false;
        save({ support: true });
        announce('Sample support request sent.');
        break;
      case 'ak-reset':
        save(newApplication);
        panel = '';
        announce('Demo reset. Start by capturing the sample ID.');
        break;
      default: return false;
    }
    renderApp();
    return true;
  }

  return { renderAgentApplication, handleAgentApplication, agentApplicationStatus };
})();
