const { renderOnboarding, handleOnboarding, onboardingEntryLabel } = (() => {
  const storageKey = 'dls-demo-onboarding-v1';
  const stages = [
    'welcome', 'id-capture', 'id-check', 'face-start', 'face-capture', 'face-retry',
    'vault', 'sample-pick', 'sample-preview', 'consent', 'review', 'address-needed',
    'help', 'opened'
  ];
  const documents = {
    first: { name: 'Sample address statement.pdf', date: '8 Dec 2026', type: 'Bank statement', pages: '1 page' },
    replacement: { name: 'Sample address statement (clear copy).pdf', date: '9 Dec 2026', type: 'Bank statement', pages: '1 page' }
  };
  const defaultApplication = {
    stage: 'welcome', idCaptured: false, faceVerified: false, proof: '',
    consent: false, submitted: false, corrected: false, replacementRequested: false,
    helpReturn: 'address-needed', previewReturn: 'vault', helpSent: false
  };
  let application = { ...defaultApplication };

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
    if (saved && stages.includes(saved.stage)) application = { ...application, ...saved };
  } catch {
    // Storage may be unavailable when the prototype is opened from a local file.
  }

  function save(change) {
    application = { ...application, ...change };
    try {
      localStorage.setItem(storageKey, JSON.stringify(application));
    } catch {
      // The current session still retains the mock application.
    }
  }

  function show(stage, change = {}) {
    save({ ...change, stage });
    renderApp();
  }

  function onboardingEntryLabel() {
    if (application.stage === 'welcome') return 'Open an account';
    if (application.submitted) return 'Application status';
    return 'Resume application';
  }

  function button(label, action, kind = 'primary', { value = '', disabled = false } = {}) {
    return `<button class="${kind}" type="button" data-action="kyc-${action}"${value ? ` data-value="${value}"` : ''}${disabled ? ' disabled' : ''}>${label}</button>`;
  }

  function pictogram(name) {
    const paths = {
      card: '<rect x="2" y="5" width="20" height="14" rx="3"/><circle cx="8" cy="11" r="2"/><path d="M5 16c1-2 5-2 6 0m3-5h4m-4 4h4"/>',
      face: '<path d="M3 8V5a2 2 0 0 1 2-2h3m8 0h3a2 2 0 0 1 2 2v3m0 8v3a2 2 0 0 1-2 2h-3m-8 0H5a2 2 0 0 1-2-2v-3M8 10h.01M16 10h.01m-7 5q3 3 6 0"/>',
      vault: '<rect x="3" y="5" width="18" height="15" rx="3"/><circle cx="12" cy="12.5" r="3"/><path d="M12 9.5v2m-3 1h2m2 0h2m-3 1v2"/>',
      file: '<path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10l-7-7v7h7M8 14h8m-8 3h5"/>',
      shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
      person: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2"/>',
      check: '<path d="m4 12 5 5L20 6"/>'
    };
    return `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.file}</svg>`;
  }

  const header = (label, title, subtitle) => `<header class="section-head">
    <p class="eyebrow">${label}</p><h1>${title}</h1><p class="muted">${subtitle}</p>
  </header>`;

  function progress(active) {
    return `<ol class="stepbar" aria-label="Account opening steps">${['Identity', 'Face check', 'Vault', 'Review'].map((label, index) =>
      `<li class="${index+1 === active ? 'active' : index+1 < active ? 'complete' : ''}"${index+1 === active ? ' aria-current="step"' : ''}>${label}</li>`
    ).join('')}</ol>`;
  }

  function listRow(glyph, title, detail, status = '') {
    return `<div class="row">
      <span class="kyc-glyph">${pictogram(glyph)}</span>
      <div><strong>${title}</strong><p class="muted">${detail}</p></div>${status}
    </div>`;
  }

  function publicSteps() {
    return `<div class="panel rows">
      ${listRow('card', 'Identity document', 'Add a sample Hong Kong ID.')}
      ${listRow('face', 'Face verification', 'Try a guided selfie check.')}
      ${listRow('vault', 'Document Vault', 'Add your proof of address.')}
    </div>`;
  }

  function topBar({ back = '', saveText = 'Save and exit' } = {}) {
    return `<nav class="kyc-top row" aria-label="Account opening">
      ${back ? button('Back', back, 'text-button') : '<span></span>'}
      ${button(saveText, 'exit', 'text-button')}
    </nav>`;
  }

  function welcome() {
    return `${topBar({ saveText: 'Back to Home' })}
      ${header('DLS account opening', 'Open your trading account', 'Verify your identity and keep your application documents together.')}
      ${publicSteps()}
      <div class="notice">${pictogram('shield')}<span>Use the supplied samples to try this demo.</span></div>
      ${button('Start application', 'start')}`;
  }

  function sampleId() {
    return `<div class="kyc-id" role="img" aria-label="Fictional sample identity card for Jamie Lee">
      <div class="row"><span>DLS demo ID</span><span>SAMPLE</span></div>
      <div class="row">${pictogram('person')}<div><b>JAMIE LEE</b><br><small>DEMO ···· 001</small></div></div>
    </div>`;
  }

  function idCapture(checked) {
    return `${topBar({ back: checked ? 'id-again' : '' })}${progress(1)}
      ${checked
        ? header('Identity document', 'Check your ID image', 'Make sure the name, photo and card edges are clear.')
        : header('Identity document', 'Capture your Hong Kong ID', 'Place the front of the card inside the frame.')}
      <div class="panel kyc-viewfinder">${sampleId()}</div>
      ${button(checked ? 'Use this image' : 'Capture sample ID', checked ? 'accept-id' : 'capture-id')}
      ${checked ? button('Retake photo', 'id-again', 'secondary') : ''}`;
  }

  function faceStart() {
    return `${topBar({ back: 'back-id' })}${progress(2)}
      ${header('Face verification', 'Take a quick selfie', 'We’ll compare your face with the photo on your ID.')}
      <div class="panel kyc-viewfinder"><div class="kyc-face" aria-hidden="true">${pictogram('person')}</div></div>
      <div class="notice"><span>Find even lighting and keep your face inside the oval.</span></div>
      ${button('Start face check', 'face-begin')}`;
  }

  function faceCapture(retry) {
    return `${topBar({ back: 'face-back' })}${progress(2)}
      ${retry
        ? header('Face verification', 'Let’s try that again', 'The sample image was too dark. Face the light and hold the phone steady.')
        : header('Face verification', 'Look straight ahead', 'Hold still and keep your face inside the oval.')}
      <div class="panel kyc-viewfinder"><div class="kyc-face${retry ? ' warn' : ''}" aria-hidden="true">${pictogram('person')}</div></div>
      ${button(retry ? 'Try again' : 'Complete sample face check', retry ? 'face-begin' : 'face-ok')}
      ${retry
        ? button('Get help', 'help-face', 'text-button')
        : button('Simulate a failed check', 'face-fail', 'text-button')}`;
  }

  function vault() {
    const proof = documents[application.proof];
    const correction = application.replacementRequested && !application.corrected;
    return `${topBar()}${progress(3)}
      ${header('Application documents', 'Document Vault', 'Review the files attached to this application.')}
      <div class="panel rows">
        ${listRow('card', 'Identity document', 'Sample ID · Jamie Lee', '<span class="badge good">Captured</span>')}
        ${listRow('face', 'Face verification', 'Sample check completed', '<span class="badge good">Verified</span>')}
        ${listRow('file', 'Proof of address', proof ? proof.name : 'Add a recent address statement.',
          correction ? '<span class="badge warn">New copy needed</span>' : proof ? '<span class="badge good">Added</span>' : '<span class="badge">Missing</span>')}
      </div>
      ${proof ? `<div class="row">${button('Preview', 'preview-vault', 'secondary')}${button('Replace', 'choose-proof', 'secondary')}</div>`
        : button('Upload proof of address', 'choose-proof')}
      ${proof ? button(correction ? 'Review replacement' : 'Review application', 'review-consent', 'primary', { disabled: correction && application.proof !== 'replacement' }) : ''}`;
  }

  function chooseProof() {
    const replacing = Boolean(application.proof) || application.replacementRequested;
    return `${topBar({ back: 'back-vault' })}${progress(3)}
      ${header('Document Vault', replacing ? 'Replace proof of address' : 'Add proof of address', 'Use a sample address statement to preview the upload.')}
      ${replacing ? '<div class="notice warn">Use the clear copy so the full address and statement date are visible.</div>' : ''}
      <div class="panel rows">${listRow('file', replacing ? documents.replacement.name : documents.first.name, 'Sample PDF · 1 page')}</div>
      ${button('Add sample document', 'use-proof', 'primary', { value: replacing ? 'replacement' : 'first' })}`;
  }

  function preview() {
    const proof = documents[application.proof];
    return `${topBar({ back: 'back-preview' })}${progress(3)}
      ${header('Document Vault', 'Preview document', proof.name)}
      <article class="panel kyc-file" aria-label="Sample address statement">
        <div class="row"><strong>Demo Bank</strong><span class="badge">Sample</span></div>
        <h2>${proof.type}</h2><p class="muted">${proof.date} · ${proof.pages}</p>
        <p><strong>Jamie Lee</strong><br>Flat A, Demo Tower<br>Hong Kong</p>
        <p class="muted">Sample document for the DLS prototype</p>
      </article>
      ${button('Done', 'back-preview')}`;
  }

  function consent() {
    const proof = documents[application.proof];
    const replacement = application.replacementRequested && !application.corrected;
    return `${topBar({ back: 'back-vault' })}${progress(4)}
      ${header('Review and submit', replacement ? 'Review your replacement' : 'Review your application', 'Check the information you’re sharing with DLS.')}
      <div class="panel rows">
        ${replacement ? '' : listRow('card', 'Identity document', 'Sample ID · Jamie Lee')}
        ${replacement ? '' : listRow('face', 'Face verification', 'Sample liveness check completed')}
        ${listRow('file', 'Proof of address', proof.name)}
      </div>
      ${button('Preview address statement', 'preview-consent', 'text-button')}
      <button type="button" class="secondary kyc-consent" role="checkbox" aria-checked="${application.consent}" data-action="kyc-toggle-consent">
        <span aria-hidden="true">${application.consent ? '☑' : '☐'}</span>
        I agree to share ${replacement ? 'this document' : 'these items'} with DLS for this application.
      </button>
      ${button(replacement ? 'Resubmit for review' : 'Submit application', 'submit', 'primary', { disabled: !application.consent })}`;
  }

  function timeline() {
    return `<div class="panel rows">
      ${listRow('check', 'Application submitted', 'Your application is with the onboarding team.', '<span class="badge good">Received</span>')}
      ${application.corrected ? listRow('file', 'Replacement received', documents.replacement.name, '<span class="badge good">Received</span>') : ''}
      ${listRow('shield', 'DLS review', 'We’ll let you know when there’s an update.', '<span class="badge">In review</span>')}
    </div>`;
  }

  function review() {
    return `${topBar({ saveText: 'Back to Home' })}
      ${header('Application status', 'Application in review', 'You can check progress here anytime.')}
      ${timeline()}
      ${button(application.corrected ? 'Show approved application' : 'Show a review update', application.corrected ? 'approve' : 'request-replace', 'secondary')}
      ${application.corrected ? '' : button('Show approval instead', 'approve', 'text-button')}`;
  }

  function addressNeeded() {
    return `${topBar({ saveText: 'Back to Home' })}
      ${header('Application status', 'One document needs attention', 'Your identity is verified. The address on your statement was too blurry to check.')}
      <div class="panel rows">
        ${listRow('check', 'Identity and face verification', 'Completed', '<span class="badge good">Verified</span>')}
        ${listRow('file', 'Proof of address', 'Please send a clear copy with your full address.', '<span class="badge warn">Replace</span>')}
      </div>
      ${button('Replace proof of address', 'choose-proof')}
      ${button('Talk to DLS', 'help-address', 'secondary')}`;
  }

  function help() {
    return `${topBar({ back: 'back-help' })}
      ${header('DLS onboarding support', application.helpSent ? 'Help request added' : 'Ask someone at DLS',
        application.helpSent ? 'We’ve added a sample support request to your application.' : 'A member of the onboarding team can help you with this step.')}
      ${application.helpSent
        ? button('Return to application', 'back-help')
        : button('Send sample help request', 'help-send')}`;
  }

  function opened() {
    return `${topBar({ saveText: 'Back to Home' })}
      ${header('Application status', 'Your account is open', 'Jamie, your demo application has been approved.')}
      <div class="panel rows">
        ${listRow('check', 'Trading account', 'DLS · Demo account', '<span class="badge good">Open</span>')}
        ${listRow('vault', 'Application documents', 'Received by the DLS onboarding team.')}
      </div>
      ${button('Go to Home', 'exit')}
      ${button('Run through again', 'reset', 'text-button')}`;
  }

  const screens = {
    welcome,
    'id-capture': () => idCapture(false),
    'id-check': () => idCapture(true),
    'face-start': faceStart,
    'face-capture': () => faceCapture(false),
    'face-retry': () => faceCapture(true),
    vault,
    'sample-pick': chooseProof,
    'sample-preview': preview,
    consent,
    review,
    'address-needed': addressNeeded,
    help,
    opened
  };

  function renderOnboarding() {
    return `<section class="flow stack" aria-label="DLS account-opening demo">${screens[application.stage]()}</section>`;
  }

  const simple = {
    start: 'id-capture', 'capture-id': 'id-check', 'id-again': 'id-capture',
    'back-id': 'id-check', 'face-begin': 'face-capture', 'face-back': 'face-start',
    'face-fail': 'face-retry', 'back-vault': 'vault', 'choose-proof': 'sample-pick',
    'review-consent': 'consent', approve: 'opened'
  };

  function handleOnboarding(action, value) {
    const command = action.replace(/^kyc-/, '');
    if (Object.hasOwn(simple, command)) {
      show(simple[command]);
      return true;
    }
    switch (command) {
      case 'exit':
        navigate('home');
        break;
      case 'accept-id':
        show('face-start', { idCaptured: true });
        break;
      case 'face-ok':
        show('vault', { faceVerified: true });
        break;
      case 'use-proof':
        if (!Object.hasOwn(documents, value)) return false;
        show('vault', { proof: value, consent: false });
        break;
      case 'preview-vault':
      case 'preview-consent':
        show('sample-preview', { previewReturn: command === 'preview-vault' ? 'vault' : 'consent' });
        break;
      case 'back-preview':
        show(application.previewReturn);
        break;
      case 'toggle-consent':
        show('consent', { consent: !application.consent });
        document.querySelector('[data-action="kyc-toggle-consent"]')?.focus();
        break;
      case 'submit':
        if (!application.idCaptured || !application.faceVerified || !application.proof || !application.consent) return false;
        show('review', {
          submitted: true,
          corrected: application.replacementRequested ? application.proof === 'replacement' : false
        });
        break;
      case 'request-replace':
        show('address-needed', { replacementRequested: true, consent: false });
        break;
      case 'help-address':
      case 'help-face':
        show('help', { helpReturn: command === 'help-face' ? 'face-retry' : 'address-needed', helpSent: false });
        break;
      case 'help-send':
        show('help', { helpSent: true });
        break;
      case 'back-help':
        show(application.helpReturn);
        break;
      case 'reset':
        show('welcome', defaultApplication);
        break;
      default:
        return false;
    }
    return true;
  }

  return { renderOnboarding, handleOnboarding, onboardingEntryLabel };
})();
