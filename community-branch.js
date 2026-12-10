(() => {
  "use strict";

  const drafts = {
    question: {
      label: "Ask a question",
      text: "When you read Tencent’s next results, which tells you more about its games business: repeat spending or new releases?"
    },
    observation: {
      label: "Share a takeaway",
      text: "I’m putting Tencent’s games and advertising segments side by side in my notes. They tell different stories about how people use the same platforms."
    }
  };
  const handleNames = ["jamie.lee", "jamie.notes"];

  function draftFor(key) {
    return Object.hasOwn(drafts, key) ? drafts[key] : drafts.question;
  }

  function handleFor(key) {
    return handleNames.includes(key) ? key : handleNames[0];
  }

  function option(action, value, label, selected) {
    return '<button type="button" class="secondary" data-act="' + action + '" data-value="' + value +
      '" aria-pressed="' + selected + '">' + label + '</button>';
  }

  function author(name, detail, avatar) {
    return '<div class="row comm-byline">' + avatar + '<div><strong>' + name +
      '</strong><div class="muted">' + detail + '</div></div></div>';
  }

  const jamie = '<img src="jamie.webp" alt="" width="40" height="40" style="border-radius:50%;object-fit:cover">';
  const maya = '<span class="pill" aria-hidden="true">MC</span>';

  function post() {
    return '<article class="card stack comm-post"><div class="eyebrow">Community research</div>' +
      author("Maya Chan", "Sample contributor", maya) +
      '<h1>Two questions for Tencent’s next results</h1>' +
      '<p>I keep a page in my notebook for each company I follow. For Tencent, I’ve circled two questions ahead of the next report.</p>' +
      '<p><strong>Games.</strong> Are players returning to existing titles? I want to see how management describes engagement between launches.</p>' +
      '<p><strong>Advertising.</strong> If ad revenue changes, how much comes from pricing and how much from showing more ads?</p>' +
      '<button class="secondary" data-act="quote">View Tencent</button></article>' +
      '<section class="card stack" aria-label="Discussion"><h2>Discussion</h2>' +
      '<div><strong>Iris Lau</strong><p>I’d compare the wording with the previous quarter. A new metric can change the story.</p></div>' +
      '<div><strong>Ben Ho</strong><p>I’m curious whether they break out engagement for older games.</p></div>' +
      '<button class="primary" data-act="compose">Write a post</button></section>';
  }

  function compose(s) {
    const draft = draftFor(s.draft);
    return '<section class="card stack comm-compose"><div class="eyebrow">Community</div>' +
      '<h1>Write a post</h1>' +
      (s.member ? author("Jamie Lee", "@" + handleFor(s.handle), jamie) : '<p class="muted">Start your draft as a guest.</p>') +
      '<span class="pill">Tencent · 00700.HK</span>' +
      '<div class="card"><p>' + draft.text + '</p></div>' +
      '<fieldset class="comm-options" style="padding:0;border:0;margin:0"><legend class="muted">Choose a sample draft</legend><div class="row">' +
      Object.entries(drafts).map(([key, item]) => option("comm-draft", key, item.label, item === draft)).join("") +
      '</div></fieldset><p class="muted">Posts in this demo appear only on this device.</p>' +
      '<button class="primary" data-act="comm-publish">' + (s.member ? "Publish demo post" : "Create profile to post") +
      '</button></section>';
  }

  function join(s) {
    const isTrade = s.intent === "trade";
    const handle = handleFor(s.handle);
    return '<section class="card stack comm-join"><div class="eyebrow">DLS community</div>' +
      '<h1>Create your profile</h1><p>' +
      (isTrade ? 'Use this profile to pick up your trading account application with the Agent.' :
        'Choose how your name will appear on posts. Your draft will be here when you return.') +
      '</p>' + author("Jamie Lee", "Demo sign-in", jamie) +
      '<fieldset class="comm-options" style="padding:0;border:0;margin:0"><legend class="muted">Choose a handle</legend><div class="row">' +
      handleNames.map(key => option("comm-handle", key, "@" + key, key === handle)).join("") +
      '</div></fieldset>' +
      '<button class="primary" data-act="comm-join">Continue as Jamie</button>' +
      '<button class="quiet" data-act="' + (isTrade ? "quote" : "compose") + '">' +
      (isTrade ? 'Back to Tencent' : 'Back to draft') + '</button></section>';
  }

  function published(s) {
    return '<section class="card stack comm-published"><div class="eyebrow">Community</div><h1>Your post is up</h1>' +
      '<p class="muted">Visible on this device in the demo.</p>' +
      '<article class="card stack">' + author("Jamie Lee", "@" + handleFor(s.handle), jamie) +
      '<p>' + draftFor(s.postedDraft || s.draft).text + '</p><span class="pill">Tencent · 00700.HK</span></article>' +
      '<button class="secondary" data-act="quote">View Tencent</button>' +
      '<button class="quiet" data-act="compose">Write another post</button></section>';
  }

  const screens = { post, compose, join, published };
  window.CommunityBranch = {
    render(view, state = {}) {
      return Object.hasOwn(screens, view) ? screens[view](state) : "";
    }
  };
})();
