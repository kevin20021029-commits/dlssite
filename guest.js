(() => {
  'use strict';
  const key = 'dls-guest-journey-1';
  const base = {
    member: false, handle: 'jamie.lee', agentName: 'Atlas', interest: 'General markets', intent: 'general', manualOpening: false, draft: 'question', postedDraft: '', started: false,
    idSaved: false, addressSaved: false, detailsConfirmed: false, facePassed: false, profileConfirmed: false, submitted: false, demoApproved: false,
    nameVariant: 'short', employment: '', tax: ''
  };
  let s = {...base};
  const choices = {handle:['jamie.lee','jamie.notes'],agentName:['Atlas','Sol','Nova'],interest:['General markets','Gaming','Advertising'],intent:['general','social','trade'],draft:['question','observation'],postedDraft:['','question','observation'],nameVariant:['short','full'],employment:['','Employed','Self-employed','Other'],tax:['','Hong Kong only','Hong Kong and another jurisdiction']};
  try {
    const saved = JSON.parse(localStorage.getItem(key)) || {};
    for (const [k,v] of Object.entries(base)) {
      if (typeof v === 'boolean' && typeof saved[k] === 'boolean') s[k]=saved[k];
      if (choices[k]?.includes(saved[k])) s[k]=saved[k];
    }
  } catch {}
  function save(){try {localStorage.setItem(key,JSON.stringify(s))} catch {}}
  const shell=document.getElementById('shell'), dialog=document.getElementById('sheet'), body=document.getElementById('sheet-body');
  let panel='', origin='', transient={idMode:'',editingDetails:false,faceStage:'ready',consent:false};
  const routes = ['browse','quote','post','compose','join','published','agent','profile','apply'];
  const quoteNames = { '1211':'BYD', '0700':'Tencent', '9988':'Alibaba', '0941':'China Mobile', '01709':'DL Holdings', GOOGL:'Alphabet', AAPL:'Apple' };
  const approved = () => s.member && s.submitted && s.demoApproved;
  function originalUrl(dest, funded = approved()) {
    return 'original/index.html' + (funded ? '' : '?guest=1') + '#' + dest;
  }
  let tradingOrigin = 'quote';
  try {
    const savedOrigin = sessionStorage.getItem('dls-application-origin');
    if (savedOrigin === 'trade' || Object.hasOwn(quoteNames,savedOrigin)) tradingOrigin = savedOrigin;
  } catch {}
  function setTradingOrigin(value) {
    tradingOrigin = value;
    try { sessionStorage.setItem('dls-application-origin',value); } catch {}
  }
  function enterApplication() {
    if (location.hash==='#apply-manual') {
      s.manualOpening=true;
      save();
      window.history?.replaceState(null,'','#apply');
    }
    let incoming = '';
    try {
      incoming = sessionStorage.getItem('dls-guest-return-quote') || '';
      sessionStorage.removeItem('dls-guest-return-quote');
    } catch {}
    if (Object.hasOwn(quoteNames,incoming)) setTradingOrigin(incoming);
    else if (incoming || (tradingOrigin === 'quote' && s.intent !== 'trade')) setTradingOrigin('trade');
    chatMode='trade';
    if (s.intent!=='trade' || (s.member && !s.started)) {
      s.intent='trade'; s.started=s.member; save();
    }
  }
  function tradeReturnLabel() { return quoteNames[tradingOrigin] || (tradingOrigin==='trade'?'Trade':'Tencent'); }
  function tradeReturnAction() { return tradingOrigin==='quote'?'quote':'return-to-market'; }
  function originPage(){return tradingOrigin==='trade'?'trade':'quote/'+(Object.hasOwn(quoteNames,tradingOrigin)?tradingOrigin:'0700');}
  function route(){const r=location.hash.slice(1);return r==='apply-manual'?'apply':routes.includes(r)?r:'browse'}
  function go(v) {if(dialog.open) dialog.close();panel=''; if(route()===v){draw();return}location.hash=v}
  function announce(t){document.getElementById('live').textContent=t}
  const art={
    home:'<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/>',
    trades:'<path d="M3 8h17m-4-4 4 4-4 4m5 4H4m4-4-4 4 4 4"/>',
    person:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7v2"/>',
    write:'<path d="m15 5 4 4m-13 9 3.5-.7L20 6.8 17.2 4 6.7 14.5 6 18Z"/><path d="M13 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
    back:'<path d="m14 5-7 7 7 7"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',check:'<path d="m4 12 5 5L20 6"/>',
    chat:'<path d="M4 5h16v11H9l-5 4z"/>',doc:'<path d="M6 3h8l4 4v14H6zM13 3v5h5M9 12h6m-6 4h6"/>',
    stock:'<path d="m3 16 6-6 4 3 8-8"/><path d="M16 5h5v5"/>'
  };
  function ic(k){return '<svg class="ico" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+art[k]+'</svg>'}
  function b(act,title,cls='secondary'){return '<button class="'+cls+'" data-act="'+act+'" type="button">'+title+'</button>'}
  const logo='<img class="mark" src="logo.webp" alt="">';
  function chart() {
    const p=[48,47,45,46,42,44,43,44,39,40,35,34,36,32,33,37,35,39,38,33,35,31,30,33,28,31,26,25,24,26,27,23,22,19,23,21,22,17,18,16,19,14,15,13,15,11,9,12,10];
    const points=p.map((v,i)=>[3+i*7.2,v*1.6].join(',')).join(' ');
    return '<svg class="chart" viewBox="0 0 354 96" role="img" aria-label="Illustrative intraday Tencent share price, rising through the session" preserveAspectRatio="none"><defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#e7c88d" stop-opacity=".22"/><stop offset="1" stop-color="#e7c88d" stop-opacity="0"/></linearGradient></defs><g stroke="#48463f" stroke-dasharray="2 5"><path d="M0 17h354M0 45h354M0 75h354"/></g><polygon points="3,94 '+points+' 348.6,94" fill="url(#fill)"/><polyline points="'+points+'" fill="none" stroke="#edcb8c" stroke-linejoin="round" stroke-linecap="round" stroke-width="2"/><circle cx="348.6" cy="16" r="3.3" fill="#f4d593"/></svg>';
  }
  function snapshot(detail=false){return '<section class="quote-card"><div class="row spread"><span class="ticker">00700.HK</span><span class="sample-tag">Sample quote</span></div><h2>Tencent Holdings</h2><div class="price">378.60 <small>HKD</small></div><div class="change">+4.64 &nbsp;(+1.24%)</div>'+chart()+'<div class="times"><span>09:30 HKT</span><span>16:00</span></div><div class="quote-actions">'+(detail?b('buy',approved()?'Trade Tencent':s.submitted?'View application':s.started?'Continue application':'Buy Tencent','primary'):b('quote','View quote','secondary'))+'</div></section>'}
  function quoteStatus(){if(approved())return '<div class="note"><strong>Demo trading account ready</strong><p>Open the sample trading ticket to review an order.</p></div>';if(s.submitted)return '<div class="note"><strong>Application under review</strong><p>You can keep exploring while DLS reviews your application.</p></div>';if(s.started)return '<div class="note"><strong>Application saved</strong><p>Next up: '+step().title+'.</p></div>';return ''}
  function communityTeaser(){return '<article class="reading-card"><div class="row byline"><span class="initials">MC</span><span><strong>Maya Chan</strong><small>Community research · Sample post</small></span></div><h2>Two questions for Tencent’s next results</h2><p>Are players returning between game launches? And what’s driving changes in advertising revenue?</p>'+b('post','Read post &amp; discussion','story-link')+'</article>'}
  function homePrompt(text, label = text) {
    return '<button class="chat-chip" type="button" data-act="home-prompt" data-value="'+esc(text)+'">'+esc(label)+'</button>';
  }
  function browse() {
    const name = esc(agentName());
    const suggestions = homePrompt('Brief me on Tencent') +
      homePrompt('Write a post', custom ? 'Continue my draft' : 'Write a post') + homePrompt('Buy Tencent');
    const application = s.started && !approved()
      ? '<a class="home-resume" href="#apply">'+ic('lock')+(s.submitted?'View application status':'Resume account opening')+'</a>' : '';
    const agent = '<section class="home-agent" aria-labelledby="home-agent-title"><div class="home-agent-heading">'+
      '<span class="home-agent-mark">'+logo+'</span><div><p>'+(s.member?'Your personal Agent':'DLS investing Agent')+
      '</p><h1 id="home-agent-title">Ask '+name+'</h1></div></div>'+
      composer('Ask about a stock or give me a task…', true)+
      '<div class="home-suggestions" role="group" aria-label="Suggested requests">'+suggestions+'</div>'+application+'</section>';
    return agent+'<section class="home-discover" aria-labelledby="home-discover-title"><h2 id="home-discover-title">Discover</h2>'+
      '<div class="discover-grid">'+communityTeaser()+snapshot()+'</div>'+
      (s.postedDraft?'<div class="mine">'+b('mypost','View your demo post','secondary')+'</div>':'')+'</section>';
  }
  function quote(){return '<div class="page-title">'+b('browse',ic('back')+' Discover','back')+'<h1>Quote</h1></div><div class="discover-grid">'+snapshot(true)+'<div>'+quoteStatus()+communityTeaser()+'</div></div>'}
  const stages=[
    {k:'idSaved',title:'Add your ID',message:'Let’s start with your ID. Choose a sample in your Document Vault and I’ll fill in the details for you to check.',act:'open-vault',cta:'Open Document Vault',done:'Identity document saved'},
    {k:'detailsConfirmed',title:'Check your details',message:'Your ID is in the Vault. I’ve filled in two details from it. Open the private card and check that I read them correctly.',act:'open-details',cta:'Review ID details',done:'ID details confirmed'},
    {k:'facePassed',title:'Verify your face',message:'Your ID details are confirmed. Open the face check and I’ll pick up here when you finish.',act:'open-face',cta:'Start face check',done:'Face check complete'},
    {k:'addressSaved',title:'Add proof of address',message:'Your face check is complete. Add a sample address statement to the Vault for DLS to review.',act:'open-address',cta:'Add address statement',done:'Address statement saved'},
    {k:'profileConfirmed',title:'Add employment and tax details',message:'Your documents are in place. I still need your employment status and tax residence. You can choose both in one private card.',act:'open-profile',cta:'Add profile details',done:'Employment and tax details saved'},
    {k:'submitted',title:'Review and sign',message:'Your sample application is ready. Review the information and sign when you’re ready to send it to DLS.',act:'open-review',cta:'Review and sign',done:'Application sent for review'}
  ];
  function step(){if(approved())return {title:'Demo trading account ready', message:'You can continue to your sample trading account and explore order entry.',act:'enter-funded',cta:'Continue to '+tradeReturnLabel()};return stages.find(x=>!s[x.k])||{title:'Await DLS review',message:'DLS has your demo application for review. You can return to '+tradeReturnLabel()+' now. You’ll be able to decide whether to trade after approval.',act:tradeReturnAction(),cta:'Back to '+tradeReturnLabel()}}
  const socialDrafts={question:'When you read Tencent’s next results, which tells you more about its games business: repeat spending or new releases?',observation:'I’m comparing Tencent’s games and advertising businesses ahead of its next results.'};
  let custom='',publishedText='',chatMode='general',asked=false;
  try {custom=sessionStorage.getItem('dls-demo-draft')||'';publishedText=localStorage.getItem('dls-demo-post')||''}catch{}
  let exchanges=[];
  let setupState={}, setupExpanded=false;
  const agentName=()=>s.member?s.agentName:'Atlas';
  function setupOptions(label,key,values){return '<fieldset class="option-group"><legend>'+label+'</legend><div class="option-items">'+values.map(v=>'<button class="option" data-act="setup-choice" data-key="'+key+'" data-value="'+v+'" aria-pressed="'+(setupState[key]===v)+'">'+v+'</button>').join('')+'</div></fieldset>'}
  function setupForm(){
    const trade=chatMode==='trade',posting=chatMode==='social',existing=s.member;
    return '<div class="panel-stack"><p class="panel-copy">'+(existing?'Update your public handle and your Agent preferences.':trade?'Sign in with a demo profile to save your securities application.':posting?'Choose a handle for your post. Your draft will be waiting in this chat.':'A profile lets you publish and gives you your own Agent. You can set up trading whenever you choose.')+'</p><div class="row byline"><img src="jamie.webp" width="42" height="42" alt=""><span><strong>Jamie Lee</strong><small>Sample profile</small></span></div>'+(!trade||existing?setupOptions('Public handle','handle',choices.handle):'')+b('setup-expand',setupExpanded?'Hide Agent preferences':'Personalize my Agent (optional)','quiet')+(setupExpanded?setupOptions('Agent name','agentName',choices.agentName)+setupOptions('Reading interest','interest',choices.interest):'')+b('comm-join',existing?'Save preferences':'Continue as Jamie','primary')+'</div>'
  }

  const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function record(who,t){exchanges.push({who,t});if(exchanges.length>14)exchanges.shift()}
  function draft(){return custom||socialDrafts[s.draft]}
  function setDraft(t){custom=t;try{sessionStorage.setItem('dls-demo-draft',t)}catch{}}
  function chip(act,t){return b(act,t,'chat-chip')}
  function composer(placeholder, home = false) {
    const id = home ? 'home-chat' : 'chat';
    return '<form class="composer'+(home?' home-composer':'')+'" id="'+id+'-form">'+
      '<label class="sr-only" for="'+id+'-input">Message '+esc(agentName())+'</label>'+
      '<input id="'+id+'-input" name="prompt" autocomplete="off" enterkeyhint="send" maxlength="600" required placeholder="'+esc(placeholder)+'">'+
      '<button class="chat-send" type="submit">Send</button></form>';
  }
  function approvalPreview() {
    if (!s.submitted || approved()) return '';
    return '<div class="approval-preview"><span class="eyebrow">Demo control</span><p>Continue with a sample funded account.</p>'+
      b('preview-approval','Preview approval &amp; enter trading','secondary')+'</div>';
  }
  function chatContent(){
    if(chatMode==='brief')return {
      message:'Maya Chan’s community note asks two questions about Tencent’s next results. Are players coming back between game launches? And if ad revenue changes, how much comes from pricing versus more ads being shown? Those are questions to check against the next report.',
      cta:'<div class="chat-chips">'+chip('post','Read Maya’s note')+chip('quote','View Tencent quote')+'</div>'
    };
    if(chatMode==='setup')return {message:'Let’s set up your community profile. Choose a handle. You can also name your personal Agent and tell me what you like to read.',cta:b('setup-open','Set up my profile','primary main-cta')};
    if(chatMode==='trade'&&!s.member)return {message:(tradingOrigin==='trade'?'Let’s open your trading account.':'I’ve saved your place on '+tradeReturnLabel()+'.')+' First, sign in so I can keep your application with your profile.',cta:b('trade-join','Sign in to begin','primary main-cta')};
    if(chatMode==='trade'){const cur=step();return {message:cur.message,cta:b(cur.act,cur.cta,'primary main-cta')+(s.submitted?approvalPreview():b(tradeReturnAction(),'Save & return to '+tradeReturnLabel(),'quiet pause'))}}
    if(chatMode==='social')return {message:!asked?'What would you like to post about Tencent? Type your draft below or pick a sample.':s.member?'Here’s your draft. You can edit it in the chat or publish it under @'+s.handle+'.':'Your draft is ready. Choose a profile name and I’ll bring you right back here to publish.',cta:(asked?'<blockquote class="draft-preview">'+esc(draft())+'</blockquote>'+b(s.member?'publish-social':'social-join',s.member?'Publish demo post':'Create profile to post','primary main-cta'):'<div class="chat-chips">'+chip('draft-question','Try a question')+chip('draft-observation','Try an observation')+'</div>')};
    if(chatMode==='done')return {message:'Your demo post is published under @'+s.handle+'. You can open it or keep exploring as a community member.',cta:b('mypost','View my post','secondary')};
    return {message:s.member&&s.interest!=='General markets'?'I’ve saved '+s.interest.toLowerCase()+' as your reading interest. The Tencent discussion has a question on that topic. What would you like to do?':'What would you like to do? You can explore Tencent, write a community post, or start a trading application.',cta:'<div class="chat-chips">'+chip('post','Read the Tencent discussion')+chip('compose','Write a post')+chip('buy','Buy Tencent')+'</div>'};
  }
  function manualOpening() {
    const back=b(tradeReturnAction(),ic('back')+' '+esc(tradeReturnLabel()),'back');
    const heading='<div class="page-title compact">'+back+'<span class="eyebrow">Trading account</span>'+
      '<h1 id="manual-application-title" tabindex="-1">'+(s.submitted?'Application status':'Application form')+'</h1></div>';
    let content;
    if (!s.member) {
      content='<section class="card stack"><h2>Link your profile</h2><p>Sign in with your demo profile to save your application.</p>'+
        b('trade-join','Sign in to begin','primary')+'</section>';
    } else if (s.submitted) {
      const current=step();
      content='<section class="card stack"><h2>'+(approved()?'Demo trading account ready':'Under review')+'</h2>'+
        '<p>'+esc(current.message)+'</p>'+b('open-review','View submitted details','secondary')+
        b(current.act,esc(current.cta),'primary')+approvalPreview()+'</section>';
    } else {
      const current = step();
      const rows=stages.map(item=>{
        const panelName=item.k==='idSaved'?'id':item.act.slice(5);
        const done=s[item.k];
        const marker=item.k===current.k?' aria-current="step"':'';
        const available=canUse(panelName);
        const status=done?'Complete':available?'Ready':'Pending';
        return '<li><button type="button" class="form-step" data-act="open-'+panelName+'"'+marker+(available?'':' disabled')+'>'+
          '<span>'+esc(item.title)+'</span><small class="'+(done?'step-complete':'')+'">'+(done?ic('check'):'')+status+'</small></button></li>';
      }).join('');
      content='<section class="card stack"><div class="form-heading"><h2>Application steps</h2>'+
        b('open-vault',ic('lock')+' Document Vault','quiet')+'</div><ol class="form-checklist">'+rows+'</ol></section>';
    }
    const switcher=s.submitted?'':b('use-agent','Continue with '+esc(agentName()),'secondary');
    const pause=s.member&&!s.submitted?b(tradeReturnAction(),'Save & return to '+esc(tradeReturnLabel()),'quiet'):'';
    return '<div class="manual-opening">'+heading+content+'<div class="form-actions">'+switcher+pause+'</div></div>';
  }
  function agent(){
    if(chatMode==='trade'&&s.manualOpening)return manualOpening();
    const c=chatContent(),count=Number(s.idSaved)+Number(s.addressSaved);
    const vault=s.member&&s.started?b('open-vault',ic('lock')+' Vault <span class="vault-count">'+count+'</span>','vault-link'):'';
    const history=exchanges.map(m=>m.who==='you'?'<div class="user-bubble">'+esc(m.t)+'</div>':'<div class="agent-message"><strong>'+agentName()+'</strong><p>'+esc(m.t)+'</p></div>').join('');
    const trades=chatMode==='trade';const status=trades?(approved()?'Demo approved':s.submitted?'Under review':s.started?'In progress':'Guest'):'';
    const side=trades?'<aside class="trail"><span class="eyebrow">Trading account</span><h2>Application history</h2>'+(s.started?'<ol><li>'+ic('check')+' Profile linked</li>'+stages.filter(x=>s[x.k]).map(x=>'<li>'+ic('check')+x.done+'</li>').join('')+'</ol>':'<p>Your completed steps will appear here.</p>')+'<div class="trail-note">'+ic('lock')+'<span>Document images and identity details stay in the Vault.</span></div></aside>':'<aside class="trail"><span class="eyebrow">Community</span><h2>Tencent Holdings</h2><p>00700.HK · Hong Kong</p>'+b('quote','View quote','secondary')+'</aside>';
    return '<div class="page-title compact">'+b(trades?tradeReturnAction():'browse',ic('back')+' '+(trades?tradeReturnLabel():'Discover'),'back')+'<span class="eyebrow">'+(trades?'Trading account':['general','brief'].includes(chatMode)?'Personal Agent':'Community')+'</span><h1>'+(trades?'Open an account':['general','brief'].includes(chatMode)?'Ask '+agentName():chatMode==='setup'?'Your profile':'Your post')+'</h1></div><div class="agent-grid"><section class="thread"><div class="thread-head"><span class="agent-avatar">'+logo+'</span><div><strong>'+agentName()+'</strong><small>Your DLS Agent'+(status?' · '+status:'')+'</small></div>'+vault+'</div><div class="exchange"><div class="chat-log" aria-label="Conversation">'+history+'</div><div class="agent-message latest" tabindex="-1"><strong>'+agentName()+'</strong><p>'+esc(c.message)+'</p></div>'+c.cta+(trades&&!s.submitted?b('use-manual','Fill in the form myself','quiet form-switch'):'')+'</div>'+composer(chatMode==='social'?'Write or edit your post…':'Message '+agentName()+'…')+'</section>'+side+'</div>';
  }
  function mainNavigation(view) {
    const links = [
      ['home','Home','#browse',ic('home')],
      ['markets','Markets',originalUrl('markets'),ic('stock')],
      ['agent',agentName(),'#agent',logo],
      ['trade','Trade',originalUrl('trade'),ic('trades')],
      ['profile','Account','#profile',ic('person')]
    ];
    const active = view === 'profile' ? 'profile' : ['agent','apply','compose'].includes(view) ? 'agent' : view === 'quote' ? 'markets' : 'home';
    return '<nav class="guest-dock" aria-label="Main navigation">' + links.map(([key,label,url,image]) => {
      const current = key === active ? ' aria-current="page"' : '';
      const item = image + '<span>'+label+'</span>';
      if (key === 'agent') return '<button type="button" data-act="ask" aria-label="Ask '+label+'"'+current+'>'+item+'</button>';
      return '<a href="'+url+'"'+current+'>'+item+'</a>';
    }).join('')+'</nav>';
  }
  function accountProfile() {
    const identity = s.member ? '<div class="row byline"><img src="jamie.webp" width="46" height="46" alt=""><span><strong>Jamie Lee</strong><small>@'+esc(s.handle)+'</small></span></div><p class="muted">Your Agent is '+agentName()+'. Your reading interest is '+esc(s.interest.toLowerCase())+'.</p>' : '<p>Create a profile to publish posts and personalize your Agent.</p>';
    const application = s.started ? '<section class="card stack"><h2>Trading application</h2><p>'+ (approved()?'Demo approved':s.submitted?'Under review':'Next up: '+esc(step().title)+'.')+'</p><a href="#apply" class="secondary">'+(s.submitted?'View application':'Resume application')+'</a></section>' : '';
    return '<div class="page-title"><h1>My Account</h1></div><div class="account-overview"><section class="card stack"><h2>Community profile</h2>'+identity+b('profile-setup',s.member?'Manage profile':'Create profile','primary')+(s.postedDraft?b('mypost','View my post','secondary'):'')+'</section>'+application+'</div>';
  }
  function frame(view){
    if(view==='browse')return browse();
    if(view==='quote')return quote();
    if(view==='profile')return accountProfile();
    if(view==='agent'||view==='compose'||view==='apply')return agent();
    if(view==='published'&&s.postedDraft){
      const raw=CommunityBranch.render('published',s);return raw.replace(/<p>(When you read Tencent’s next results|I’m putting Tencent’s games)[\s\S]*?<\/p>/,()=>'<p>'+esc(publishedText||socialDrafts[s.postedDraft])+'</p>');
    }
    if(view==='post')return '<div class="page-title compact">'+b('browse',ic('back')+' Discover','back')+'</div><div class="reading-layout">'+CommunityBranch.render(view,s)+'</div>';
    return browse();
  }
  function draw(){let v=route();if(v==='apply')chatMode='trade';if(v==='compose'&&!['social','done'].includes(chatMode)){chatMode='social';asked=Boolean(custom)}
    const profile=s.member?b('account','<img src="jamie.webp" width="28" height="28" alt="">@'+esc(s.handle),'identity'):b('account','Create profile','nav-profile');
    shell.innerHTML='<header class="site-head"><div class="head-inner"><button class="brand" data-act="browse" aria-label="DLS Discover">'+logo+'<strong>DLS</strong></button><div class="head-actions">'+(v==='browse'?'':b('compose',ic('write')+'<span>Write a post</span>','nav-write'))+profile+'</div></div></header><main class="wrap" id="main" tabindex="-1">'+frame(v)+'</main><footer class="site-foot"><span>Interactive demo · Sample data</span>'+b('restart','Restart demo','quiet')+'</footer>'+mainNavigation(v);
    if(dialog.open&&panel)renderSheet();
    document.title='DLS · '+({browse:'Ask '+agentName(),quote:'Tencent',post:'Community research',compose:'Write a post',published:'Your demo post',agent:'Chat with '+agentName(),apply:'Trading application',profile:'My Account'}[v]||'Discover');
  }
  function begin(mode,text){chatMode=mode;s.intent=mode==='trade'?'trade':'social';if(mode==='trade'&&s.member)s.started=true;if(mode==='social')asked=Boolean(custom);save();record('you',text);go(mode==='social'?'compose':'agent')}
  function join(mode){s.intent=mode;save();openSheet('join')}
  function openSheet(p){
    if(!panel)origin=document.activeElement?.dataset?.act||'';
    panel=p;if(p==='join'){setupState={handle:s.handle,agentName:s.agentName,interest:s.interest};setupExpanded=false}transient.idMode='';transient.editingDetails=false;transient.faceStage='ready';transient.consent=false;
    renderSheet();if(!dialog.open)dialog.showModal();dialog.querySelector('.sheet-heading')?.focus();
  }
  function renderSheet(){
    let title,content;
    if(panel==='join'){
      title=s.member?'Your profile & Agent':chatMode==='trade'?'Sign in to DLS':'Set up your profile';
      content=setupForm();
    }else if(panel==='restart'){title='Restart the demo?';content='<p class="panel-copy">Clear this demo profile, application, watchlist, local post, and its simulated trading activity on this browser.</p>'+b('confirm-restart','Restart demo','primary')+b('close-panel','Keep exploring','secondary')}
    else {title=KycPanels.title(panel);content=KycPanels.render(panel,{...s,...transient})}
    body.innerHTML='<div class="sheet-bar"><span class="eyebrow">'+(panel==='restart'?'Preview settings':panel==='join'?'DLS profile':'Private handoff · Demo')+'</span>'+b('close-panel',ic('close')+'<span class="sr-only">Close panel</span>','close-icon')+'</div><h2 id="sheet-title" class="sheet-heading" tabindex="-1">'+title+'</h2><div class="sheet-content">'+content+'</div>';
  }
  function closeSheet(){panel='';if(dialog.open)dialog.close();if(origin){const target=Array.from(shell.querySelectorAll('[data-act]')).find(x=>x.dataset.act===origin);target?.focus()}origin=''}
  function refreshSheet(act,value){renderSheet();const target=Array.from(body.querySelectorAll('[data-act]')).find(el=>el.dataset.act===act&&(!value||el.dataset.value===value));(target||body.querySelector('.sheet-heading'))?.focus()}
  function complete(message){closeSheet();save();record('atlas',message);draw();const latest=(s.manualOpening&&chatMode==='trade' ? shell.querySelector('[aria-current=step]') || shell.querySelector('#manual-application-title') : shell.querySelector('.latest'));latest?.focus({preventScroll:true});latest?.scrollIntoView({block:'nearest'});announce(message)}
  function canUse(p){if(!s.member||!s.started)return false;if(['vault','address','id'].includes(p))return true;if(p==='details')return s.idSaved;if(p==='face')return s.detailsConfirmed;if(p==='profile')return s.facePassed&&s.addressSaved;if(p==='review')return s.profileConfirmed;return false}
  let homeQuestion='';
  function askFromHome(text) {
    if (!text.trim()) return;
    homeQuestion=text.trim();
    chatMode='general';
    go('agent');
  }
  function dispatch(a,v=''){
    if(a==='home-prompt'){askFromHome(v);return}
    if ((a==='use-manual'||a==='use-agent') && chatMode==='trade' && !s.submitted) {
      s.manualOpening=a==='use-manual';save();draw();
      shell.querySelector(s.manualOpening?'#manual-application-title':'.latest')?.focus();
      return;
    }
    if(['quote','browse','post'].includes(a)){go(a);return}
    if(a==='return-to-market'){location.assign(originalUrl(originPage()));return}
    if(a==='preview-approval'&&s.member&&s.submitted&&!s.demoApproved){s.demoApproved=true;save();location.assign(originalUrl(originPage()));return}
    if(a==='enter-funded'&&approved()){location.assign(originalUrl(originPage()));return}
    if(a==='profile-setup'){chatMode='setup';openSheet('join');return}
    if(a==='ask'){chatMode=s.started&&s.intent==='trade'?'trade':'general';go('agent');return}
    if(a==='compose'){begin('social','I’d like to post about Tencent.');return}
    if(a==='buy'){setTradingOrigin('quote');if(approved()){location.assign(originalUrl('quote/0700'));return}begin('trade',s.submitted?'Show my application status.':'I’d like to trade Tencent.');return}
    if(a==='mypost'){go(s.postedDraft?'published':'browse');return}
    if(a==='account'){
      if(!s.member){chatMode='setup';s.intent='general';record('you','I’d like to set up my profile.');save();if(route()!=='agent'){location.hash='agent';return}draw()}
      openSheet('join');return
    }
    if(a==='setup-open'){openSheet('join');return}
    if(a==='setup-expand'&&panel==='join'){setupExpanded=!setupExpanded;refreshSheet(a);return}
    if(a==='trade-join'||a==='social-join'){join(a==='trade-join'?'trade':'social');return}
    if(a==='comm-handle'&&panel==='join'&&choices.handle.includes(v)){s.handle=v;save();refreshSheet(a,v);return}
    if(a==='comm-join'&&panel==='join'){const existing=s.member;Object.assign(s,setupState);s.member=true;if(chatMode==='trade'&&!existing)s.started=true;if(chatMode==='setup')chatMode='general';complete(existing?'Your profile preferences are saved.':chatMode==='trade'?'You’re signed in. I’ve opened your sample application.':chatMode==='social'?'Your profile is ready. Your draft is still here.':'Your Agent is ready. You can read, post, or explore Tencent.');return}
    if(a.startsWith('draft-')){const k=a.slice(6);if(!Object.hasOwn(socialDrafts,k))return;s.draft=k;setDraft(socialDrafts[k]);asked=true;record('you',draft());save();draw();return}
    if(a==='publish-social'&&s.member&&asked&&chatMode==='social'){s.postedDraft=s.draft;publishedText=draft();try{localStorage.setItem('dls-demo-post',publishedText)}catch{}save();chatMode='done';asked=false;setDraft('');draw();announce('Demo post published on this browser.');return}
    if(a==='restart'){openSheet('restart');return}
    if(a==='confirm-restart'&&panel==='restart'){closeSheet();s={...base};exchanges=[];chatMode='general';asked=false;setTradingOrigin('quote');setDraft('');publishedText='';try{localStorage.removeItem('dls-demo-post');localStorage.removeItem('dls-onboarded-demo-account-v1');localStorage.removeItem('dls-guest-market-list-v1')}catch{}save();go('browse');return}
    if(a==='close-panel'){closeSheet();return}
    if(a.startsWith('open-')){const p=a.slice(5);if(canUse(p))openSheet(p);return}
    if(!panel||s.submitted)return;
    if(panel==='id'&&['id-upload','id-scan'].includes(a)){transient.idMode=a.slice(3);refreshSheet(a);return}
    if(panel==='id'&&a==='save-id'&&transient.idMode){if(s.idSaved){s.detailsConfirmed=false;s.facePassed=false} s.idSaved=true;complete('Identity document saved in your Vault.');return}
    if(panel==='address'&&a==='save-address'){s.addressSaved=true;complete('Address statement saved in your Vault.');return}
    if(panel==='details'&&s.idSaved){
      if(a==='edit-details'){transient.editingDetails=true;refreshSheet(a);return}
      if(a==='toggle-name'&&transient.editingDetails){s.nameVariant=s.nameVariant==='full'?'short':'full';s.detailsConfirmed=false;save();refreshSheet(a);return}
      if(a==='confirm-details'){s.detailsConfirmed=true;complete('You confirmed the details from your ID.');return}
    }
    if(panel==='face'&&s.detailsConfirmed){if(a==='start-face'){transient.faceStage='active';refreshSheet(a);return}if(transient.faceStage==='active'&&a==='retry-face'){transient.faceStage='retry';refreshSheet(a);return}if(transient.faceStage==='active'&&a==='pass-face'){s.facePassed=true;complete('The sample face check is complete.');return}}
    if(panel==='profile'){const k=a==='choose-employment'?'employment':a==='choose-tax'?'tax':'';if(k&&choices[k].includes(v)&&v){s[k]=v;s.profileConfirmed=false;save();refreshSheet(a,v);return}if(a==='save-profile'&&s.tax&&s.employment){s.profileConfirmed=true;complete('Your employment and tax details are saved.');return}}
    if(panel==='review'){if(a==='toggle-consent'){transient.consent=!transient.consent;refreshSheet(a);return}if(a==='submit'&&transient.consent&&stages.slice(0,-1).every(x=>s[x.k])){s.submitted=true;complete('You signed and sent the sample application to DLS.');return}}
  }
  function say(input){
    const t=input.trim();if(!t)return;
    const q=t.toLowerCase(),cmd=q.replace(/[.!?]+$/g,'').trim();
    const writing=chatMode==='social';
    if(/\btencent\b/.test(q)&&/\b(brief|summari[sz]e|summary)\b/.test(q)&&!writing){
      chatMode='brief';record('you',t);draw();return
    }
    if(/^(i (want|would like) to )?(set up|create|start|edit) (a |an |my )?(profile|agent|account to post|community account)\b/.test(q)){dispatch('account');return}
    if(/^(open|go to|back to|show)( the)? (trade|markets)( tab| screen)?$/.test(cmd)){location.assign(originalUrl(cmd.includes('markets')?'markets':'trade'));return}
    if(writing&&/^draft\s*:/i.test(t)){const copy=t.replace(/^draft\s*:\s*/i,'').trim();if(!copy)return;setDraft(copy);asked=true;record('you',copy);draw();return}
    if(/^(i (want|would like) to |i’d like to |i'd like to )?(buy|trade|open (a |my )?(brokerage|trading)|resume (my )?application)\b/.test(q)){if(/tencent/i.test(t))setTradingOrigin('quote');if(approved()){location.assign(originalUrl(originPage()));return}begin('trade',t);return}
    if(/^(write( a)? post|create( a)? post|i('d| would)? (like |want )?to post|start a post|post about)\b/.test(q)){begin('social',t);return}
    if(/^(view|show|open|back to) (the |my )?(quote|tencent)( quote)?$/.test(cmd)){go('quote');return}
    if(/^(read|show|open) (the )?(tencent )?(discussion|post)$/.test(cmd)){go('post');return}
    record('you',t);
    if(/why.*(id|face|tax|address|vault)/.test(q)){
      const result=/face/.test(q)?'The face check compares a capture with your ID. This demo uses a sample result.':/tax/.test(q)?'The application asks where you are tax resident. Choose the sample answer in the private profile card.':/address/.test(q)?'The application uses your statement to review your address. Add it through the private Vault.':'Your ID is used to review your identity and prefill the application. You confirm what was read in a private card.';
      record('atlas',result);draw();return
    }
    if(s.member&&s.started&&/\b(vault|upload|face check|face verification|facial recognition|verify my face|review my details|check my details|sign my application|employment)\b/.test(q)){
      chatMode='trade';s.intent='trade';save();const p=/face|facial/.test(q)?'face':/review my details|check my details/.test(q)?'details':/sign my application/.test(q)?'review':/employment/.test(q)?'profile':/address/.test(q)?'address':/upload.*id/.test(q)?'id':'vault';
      if(canUse(p)){draw();openSheet(p)}else{record('atlas','There’s an earlier step to finish first. I’ve brought it back here.');draw()}return
    }
    if(/^publish( my| the| this| demo)? post$/.test(cmd)&&writing){record('atlas',asked?'Use the button below to confirm publication.':'Write your draft or choose a sample first.');draw();return}
    if(/what.*(next|need|left|missing)|application status|show.*progress/.test(q)&&s.started){chatMode='trade';s.intent='trade';save();record('atlas','Your next step is '+step().title.toLowerCase()+'.');draw();return}
    if(writing){setDraft(t);asked=true;draw();return}
    if(/(vault|upload|face check|facial recognition)/.test(q)&&!s.started){chatMode='trade';s.intent='trade';if(s.member)s.started=true;save();record('atlas',s.member?'I’ve opened your demo application.':'Sign in first so I can link the private Vault to your application.');draw();return}
    record('atlas','In this preview I can open the Tencent quote, help you write a post, or guide your application. Try “Buy Tencent” or “Write a post”.');draw();
  }
  document.addEventListener('click',e=>{const el=e.target.closest?.('[data-act]');if(!el||el.disabled)return;if(el.dataset.act==='setup-choice'&&panel==='join'){const k=el.dataset.key,v=el.dataset.value;if(['handle','agentName','interest'].includes(k)&&choices[k].includes(v)){setupState[k]=v;refreshSheet('setup-choice',v)}return}dispatch(el.dataset.act,el.dataset.value||'')});
  document.addEventListener('submit',e=>{
    if(e.target.id==='home-chat-form'){e.preventDefault();askFromHome(document.getElementById('home-chat-input').value);return}
    if(e.target.id==='chat-form'){e.preventDefault();say(document.getElementById('chat-input').value);if(!dialog.open)shell.querySelector('.latest')?.scrollIntoView({block:'nearest'})}});
  dialog.addEventListener('cancel',e=>{e.preventDefault();closeSheet()});
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeSheet()}});
  window.addEventListener('pageshow',e=>{if(e.persisted){try{if(Boolean(JSON.parse(localStorage.getItem(key))?.demoApproved)!==s.demoApproved)location.reload()}catch{}}});
  window.addEventListener('hashchange',()=>{
    if(dialog.open)closeSheet();
    if(route()==='apply')enterApplication();
    draw();window.scrollTo(0,0);
    if(route()==='agent' && homeQuestion) {
      const text=homeQuestion;homeQuestion='';
      say(text);
      if(route()==='agent'&&!dialog.open)shell.querySelector('.latest')?.scrollIntoView({block:'nearest'});
    } else {
      homeQuestion='';
      if(chatMode==='setup'&&route()==='agent'&&!s.member)openSheet('join');
    }
  });
  if(route()==='agent'&&s.intent==='trade')chatMode='trade';
  if(route()==='apply')enterApplication();
  draw();
})();
