(() => {
  "use strict";

  const titles = {
    vault: "Document Vault",
    id: "Identity document",
    address: "Proof of address",
    details: "Check your details",
    face: "Face check",
    profile: "Employment & tax",
    review: "Review and sign"
  };
  const jobs = ["Employed", "Self-employed", "Other"];
  const taxOptions = ["Hong Kong only", "Hong Kong and another jurisdiction"];
  const name = state => state.nameVariant === "full" ? "Jamie Alex Lee" : "Jamie Lee";
  const job = state => jobs.includes(state.employment) ? state.employment : "";
  const tax = state => taxOptions.includes(state.tax) ? state.tax : "";

  const icons = {
    id: '<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="8" cy="10" r="1.7"/><path d="M5.5 15c.5-2.5 4.5-2.5 5 0m3-4h4m-4 3h3"/>',
    bill: '<path d="M6 3h10l3 3v15l-3-1.5L13 21l-3-1.5L6 21V3Z"/><path d="M9 8h6m-6 4h7m-7 4h4"/>',
    face: '<path d="M3 8V5a2 2 0 0 1 2-2h3m8 0h3a2 2 0 0 1 2 2v3m0 8v3a2 2 0 0 1-2 2h-3m-8 0H5a2 2 0 0 1-2-2v-3"/><path d="M8 10h.1m7.9 0h.1M9 15c1.5 1.4 4.5 1.4 6 0"/>',
    check: '<path d="m5 12 4.5 4.5L19 7"/>'
  };

  function icon(key) {
    return '<svg class="fixture-icon" aria-hidden="true" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' + icons[key] + '</svg>';
  }
  function button(action, label, style = "primary", attrs = "") {
    return '<button type="button" class="pbtn ' + style + '" data-act="' + action + '" ' + attrs + '>' + label + '</button>';
  }
  function fact(label, value) {
    return '<div class="fact"><dt>' + label + '</dt><dd>' + value + '</dd></div>';
  }
  function documentRow(key, title, stateText, action) {
    return '<button type="button" class="panel-row" data-act="' + action + '"><span class="row-icon">' + icon(key) + '</span><span class="row-text"><strong>' + title + '</strong><small class="status-text">' + stateText + '</small></span><span class="row-link">' + (stateText === "Saved" ? "View" : "Add") + '</span></button>';
  }
  function fixture(key, label, details) {
    return '<div class="doc-fixture"><span class="fixture-symbol">' + icon(key) + '</span><div><strong>' + label + '</strong><small>' + details + '</small></div></div>';
  }
  function sample(text = "Sample document") {
    return '<p class="sample">' + text + '</p>';
  }

  function backLabel(s) { return s.manualOpening ? "Back to form" : "Back to Agent"; }
  function vault(s) {
    const count = Number(!!s.idSaved) + Number(!!s.addressSaved);
    return '<p class="panel-copy">Keep the documents for your application here. Open a saved file to view it or replace it before submitting.</p>' +
      '<div class="panel-card panel-stack">' +
      documentRow("id", "Identity document", s.idSaved ? "Saved" : "Needed", "open-id") +
      documentRow("bill", "Proof of address", s.addressSaved ? "Saved" : "Needed", "open-address") +
      '</div>' + sample(count + ' of 2 sample documents saved') +
      button("close-panel", backLabel(s), "secondary");
  }

  function id(s) {
    const mode = s.idMode === "scan" || s.idMode === "upload" ? s.idMode : "";
    if (mode || s.idSaved) {
      return sample("Sample ID · front and back") +
        fixture("id", "Jamie Lee", "Identity document · sample copy") +
        '<p class="panel-copy">' + (mode ? 'DLS will use this sample to fill in your name and date of birth for you to check.' : 'This sample is saved in your Vault.') + '</p>' +
        '<div class="panel-actions">' + (mode && !s.submitted ? button("save-id", s.idSaved ? "Save replacement" : "Save to Vault") :
        button("close-panel", backLabel(s), "primary") + (!s.submitted ? button("id-upload", "Replace sample ID", "secondary") : "")) + '</div>';
    }
    return sample("Sample files only") + fixture("id", "Identity document", "Front and back") +
      '<p class="panel-copy">Choose how to add your ID. Both options use a sample document in this walkthrough.</p><div class="panel-actions">' +
      button("id-scan", "Scan sample ID") + button("id-upload", "Upload sample ID", "secondary") + '</div>';
  }

  function address(s) {
    return sample("Sample file · utility statement") + fixture("bill", "Jamie Lee", "Utility statement · sample PDF") +
      '<p class="panel-copy">' + (s.addressSaved ? "This statement is saved in your Vault." : "Add this sample statement so DLS can review the address on your application.") + '</p><div class="panel-actions">' +
      (s.addressSaved ? button("close-panel", backLabel(s)) + (!s.submitted ? button("save-address", "Replace with sample statement", "secondary") : "") : button("save-address", "Add statement to Vault")) + '</div>';
  }

  function details(s) {
    if (!s.idSaved) return '<p class="panel-copy">Add the sample ID to your Vault so the Agent can fill in your details.</p>' + button("open-id", "Add sample ID");
    return sample("From your sample ID") + '<dl class="fact-list">' + fact("Full name", name(s)) + fact("Date of birth", "14 May 1992") + '</dl>' +
      '<p class="panel-copy">' + (s.editingDetails ? "You can try a corrected name using the alternate sample." : "Check these details against your ID before you continue.") + '</p><div class="panel-actions">' +
      (s.submitted ? button("close-panel", backLabel(s)) : (s.editingDetails ? button("toggle-name", s.nameVariant === "full" ? "Use Jamie Lee" : "Use Jamie Alex Lee", "secondary") : "") +
      button("confirm-details", s.editingDetails ? "Confirm these details" : "Looks right") + (!s.editingDetails ? button("edit-details", "Edit sample details", "secondary") : "")) + '</div>';
  }

  function face(s) {
    const stage = s.facePassed ? "passed" : s.faceStage;
    const faceCard = fixture("face", "Sample face check", "Camera simulation");
    if (stage === "passed") return faceCard + '<p class="panel-copy">The sample face check is complete.</p>' + button("close-panel", backLabel(s));
    if (stage === "active") return faceCard + '<p class="panel-copy">The verification provider compares the face capture with the ID. Choose a sample result.</p><div class="panel-actions">' +
      button("pass-face", "Use successful check") + button("retry-face", "Try an unclear capture", "secondary") + '</div>';
    if (stage === "retry") return faceCard + '<p class="panel-copy">The sample capture was unclear. Try again with your face centred in the frame.</p>' + button("start-face", "Try face check again");
    return faceCard + '<p class="panel-copy">Your camera stays off in this demo. Complete the sample check to continue your application.</p>' + button("start-face", "Start sample check");
  }

  function options(action, label, values, current, disabled) {
    const choices = values.map(value => '<button type="button" class="option" data-act="' + action + '" data-value="' + value + '" aria-pressed="' + (value === current) + '"' + (disabled ? ' disabled' : '') + '>' + value + '</button>').join('');
    return '<fieldset class="option-group"><legend class="panel-label">' + label + '</legend><div class="option-items">' + choices + '</div></fieldset>';
  }
  function profile(s) {
    return sample("Illustrative profile") +
      options("choose-employment", "Employment status", jobs, job(s), s.submitted) +
      options("choose-tax", "Where are you a tax resident?", taxOptions, tax(s), s.submitted) +
      (s.submitted ? button("close-panel", backLabel(s)) : button("save-profile", "Save and continue", "primary", job(s) && tax(s) ? "" : "disabled"));
  }

  function review(s) {
    const items = [
      ["Identity details", s.detailsConfirmed && s.idSaved ? name(s) : "", s.idSaved ? "open-details" : "open-id"],
      ["Proof of address", s.addressSaved ? "Statement saved" : "", "open-address"],
      ["Face check", s.facePassed ? "Complete" : "", "open-face"],
      ["Employment & tax", s.profileConfirmed ? [job(s),tax(s)].filter(Boolean).join(" · ") : "", "open-profile"]
    ];
    const rows = items.map(([label, value, action]) =>
      '<div class="fact"><dt>' + label + '</dt><dd>' + (value || button(action, "Complete", "quiet")) + '</dd></div>').join('');
    if (s.submitted) return sample("Sample application") + '<dl class="fact-list">' + rows + '</dl>' + button("close-panel",backLabel(s));
    const ready = items.every(item => item[1]);
    return sample("Sample application") + '<dl class="fact-list">' + rows + '</dl>' +
      '<button type="button" role="checkbox" aria-checked="' + !!s.consent + '" class="consent-control" data-act="toggle-consent"><span class="check-box" aria-hidden="true">' + (s.consent ? icon("check") : "") + '</span><span>I have reviewed these sample details and agree to submit this demo application.</span></button>' +
      button("submit", "Sign and submit sample", "primary", ready && s.consent ? "" : "disabled");
  }

  const views = {vault, id, address, details, face, profile, review};
  window.KycPanels = {
    title: panel => titles[panel] || "Application",
    render: (panel, state = {}) => Object.hasOwn(views, panel) ? views[panel](state) : ""
  };
})();
