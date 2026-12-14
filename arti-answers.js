(() => {
  const startingQuestions = [
    'What would confirm BYD’s expansion in Europe?',
    'Brief me on Hong Kong markets',
    'What matters in Tencent’s next earnings?'
  ];
  const notes = {
    byd: {
      match: /\b(byd|0?1211)\b/,
      source: {label: 'Mei Chan’s BYD field note', route: 'post', param: 'byd'},
      overview: 'A car in a European showroom tells you BYD can deliver there. To assess whether local production is coming, look for a signed site agreement, an approved capital budget and a production timetable.',
      evidence: 'Mei Chan’s field note identifies those three milestones. It supplies a checklist to use with BYD’s disclosures. An announcement identifying the site, approved spending and first production date would give you something concrete to track.',
      risks: 'The main risk to that interpretation is treating exports or a site visit as proof of a factory commitment. Either can happen while the company is still deciding whether to invest.',
      question: 'What evidence would confirm the factory?'
    },
    tencent: {
      match: /\b(tencent|0*700)\b/,
      source: {label: 'Iris Lam’s Tencent earnings notebook', route: 'post', param: 'tencent'},
      overview: 'I’d ask how much of the change in operating margin comes from the timing of infrastructure spending. Read management’s answer alongside revenue and spending on product development.',
      evidence: 'Iris Lam’s notebook separates revenue, margins and reinvestment. To test the idea, compare the reported margin with management’s explanation of when infrastructure and product spending occurred. The sample notebook contains questions for the call, rather than reported results.',
      risks: 'A stronger margin can reflect spending that moved to a later quarter. If that is what happened, extrapolating the improvement would overstate how profitable the business has become.',
      question: 'Which evidence should I look for on the call?'
    },
    market: {
      match: /\b(hang seng|hsi|hong kong|hk markets?|market (brief|pulse)|global pulse|ftse|s\s*&\s*p 500)\b/,
      source: {label: 'Global Pulse · sample index data', route: 'home', param: 'pulse'},
      overview: 'In the sample session, the Hang Seng gained 0.62%, ahead of London’s FTSE 100 at +0.35%. The S&P 500 fell 0.48%. Hong Kong had the strongest move of the three.',
      evidence: 'Open Global Pulse and select Hong Kong, London or New York to see each index’s point move and percentage change. These are illustrative snapshots of three different trading sessions.',
      risks: 'The index move alone cannot tell us which stocks drove it or how many advanced. To judge whether gains were broad, I’d want constituent contributions and the count of advancing versus declining shares.',
      question: 'What evidence is behind the index comparison?'
    },
    dl: {
      match: /\b(dl holdings?|0?1709)\b/,
      source: {label: 'Alex Wong’s DL Holdings filing checklist', route: 'post', param: 'dl'},
      overview: 'Start with the announcement date, the transaction terms and the conditions still outstanding. Then identify how much cash has actually changed hands. Those details tell you how much of the headline deal has happened.',
      evidence: 'Alex Wong’s sample checklist points you to the payment terms and conditions in the original filing. For a particular transaction, you would also want the later completion notice and a cash-flow disclosure.',
      risks: 'A headline purchase price can include payments due only if a condition is met. Counting all of it as cash already paid can distort your reading of the deal.',
      question: 'What evidence would show that a deal closed?'
    },
    tape: {
      match: /\b(order\s?book|market depth|thin book|bid.ask|bid and ask|slippage)\b/,
      source: {label: 'Mei and Alex’s order-book discussion', route: 'post', param: 'tape'},
      overview: 'Check the quantity beside the best ask. A buy order larger than that quantity may fill at several prices. The first displayed ask alone tells you little about the cost of the whole order.',
      evidence: 'The sample discussion looks at the sizes available at several price levels. Compare the intended quantity with the combined shares offered at or below a given price.',
      risks: 'A market order can reach higher offers as it fills. A buy limit caps the price per share, but some or all of the order can remain unfilled.',
      question: 'Which order-book evidence should I check?'
    }
  };

  function followupKind(text) {
    if (/\b(risks?|countercase|counter case|downside|weakness|uncertain|uncertainty|wrong|invalidate|challenge|change (your|that|the) (view|mind|conclusion)|bear case|bearish)\b/.test(text)) return 'risks';
    if (/\b(evidence|sources?|support(s|ing)?|verify|verification|checklist|show me (the )?data|back (it|that) up|prove|proof)\b/.test(text)) return 'evidence';
    return '';
  }

  function coverage() {
    return {
      topic: '',
      paragraphs: ['This preview draws on four sample research notes and a market snapshot. I can walk through BYD, Tencent, DL Holdings, Hong Kong markets or order-book depth. What would you like to explore?'],
      suggestions: [...startingQuestions]
    };
  }

  window.artiAnswer = function artiAnswer(question, previousTopic) {
    const text = String(question || '').normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/[-–—]/g,' ').trim();
    if (!text) return coverage();
    const explicit = Object.keys(notes).filter(key => notes[key].match.test(text));
    const followup = followupKind(text);
    const resume = followup || /\b(tell me more|explain that|say more|what else|go on|summarize (it|that)|sum it up|next step)\b/.test(text);
    const competingSubject = /\b(nvidia|nvda|alibaba|baba|apple|aapl|bitcoin|btc|tesla|tsla|amazon|google|microsoft|japan)\b/.test(text);
    if (competingSubject) return coverage();
    const topic = explicit.length === 1 ? explicit[0] : !explicit.length && resume && Object.hasOwn(notes, previousTopic) ? previousTopic : '';
    if (!topic) return coverage();
    const note = notes[topic];
    if (/\b(live|real time|price target|target price|share price|stock price|price today|dividend yield|buy or sell|should i (buy|sell))\b/.test(text)) {
      return {topic, paragraphs:['This preview uses sample research. I can show what the note covers, the evidence behind it and how to test the idea.'], source:{...note.source}, suggestions:[note.question,'What are the risks?']};
    }
    const kind = followup || 'overview';
    const suggestions = kind === 'risks' ? [note.question] : kind === 'evidence' ? ['What are the risks?'] : [note.question, 'What are the risks?'];
    return {topic, paragraphs:[note[kind]], source:{...note.source}, suggestions};
  };
})();
