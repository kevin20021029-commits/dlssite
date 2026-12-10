(() => {
  'use strict';
  const storeKey = 'dls-sean-idea-v1';
  const pages = ['home','markets','trade','account'];
  const fresh = () => ({tab:'home',profile:null,kyc:{status:'none'},pending:null,thread:[]});
  let state = fresh();
  try {
    const previous = JSON.parse(localStorage.getItem(storeKey) || 'null');
    if (previous && typeof previous === 'object') state = Object.assign(state,previous);
  } catch {}
  if (!state.kyc || typeof state.kyc !== 'object') state.kyc={status:'none'};
  if (!Array.isArray(state.thread)) state.thread=[];
  const route = () => location.hash.slice(1).split('/')[0];
  state.tab = pages.includes(route()) ? route() : 'home';
  let mode='', context=null, inlineNote='', ticketFocus=false, toastTimer, chatReturnFocus;
  const $ = id => document.getElementById(id);
  const dialog = $('sean-dialog');
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const name = () => state.profile?.agentName || 'Atlas';
  const save = () => {try { localStorage.setItem(storeKey,JSON.stringify(state)); } catch {}};
  const icons = {
    home:'<path d="m3 10 9-7 9 7v10h-6v-7H9v7H3z"/>',markets:'<path d="M3 3v17h18M6 14l4-5 4 3 6-8"/>',
    trade:'<path d="M3 7h16m-5-5 5 5-5 5m7 5H5m5-5-5 5 5 5"/>',account:'<circle cx="12" cy="8" r="3.5"/><path d="M3.5 21c.7-7.5 16.3-7.5 17 0"/>',
    send:'<path d="M12 20V4m-7 7 7-7 7 7"/>',close:'<path d="m5 5 14 14M19 5 5 19"/>',news:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8m-8 4h5"/>',
    note:'<path d="M5 3h9l5 5v13H5zM14 3v5h5M9 13h6m-6 4h4"/>',watch:'<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/>',
    compare:'<path d="M3 7h12m-3-3 3 3-3 3m9 7H9m3-3-3 3 3 3"/>',profile:'<circle cx="12" cy="8" r="3.5"/><path d="M3 21c1-8 17-8 18 0"/>',
    layers:'<path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',doc:'<path d="M5 3h8l6 6v12H5zM13 3v6h6M9 14h6m-6 3h4"/>',
    shield:'<path d="m12 3 8 3v6c0 4-4 7-8 9-4-2-8-5-8-9V6z"/><path d="m8 12 3 3 5-6"/>',lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    check:'<path d="m4 12 5 5L20 6"/>',chat:'<path d="M21 11a8.5 8.5 0 0 1-9 8H5l-3 2 1.5-6A8.5 8.5 0 1 1 21 11z"/>',
    camera:'<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="3"/>',book:'<path d="M3 4h7l2 2 2-2h7v15h-7l-2 2-2-2H3zM12 6v14"/>',
   chevron:'<path d="m9 5 7 7-7 7"/>',back:'<path d="M20 12H4m7-7-7 7 7 7"/>',plus:'<path d="M12 4v16M4 12h16"/>',
    eye:'<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.5"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
    spread:'<path d="m3 8 9-5 9 5-9 5zM3 14l9 5 9-5"/>'
  };
  const icon = k => '<svg class="s-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[k]||icons.note)+'</svg>';
  const mark = '<img alt="" src="logo.webp">';
  function btn(label, action, cls='', glyph='', val='') {
    return '<button type="button" class="'+cls+'" data-act="'+action+'" data-id="'+esc(val)+'">'+(glyph?icon(glyph):'')+esc(label)+'</button>';
  }
  function nav(){
    return [['home','Home'],['markets','Markets'],['agent',name()],['trade','Trade'],['account','Account']].map(([key,title])=>
      '<button type="button" class="s-link" data-act="shell-'+(key==='agent'?'agent':'tab')+'" data-id="'+key+'"'+(state.tab===key?' aria-current="page"':'')+'>'+(key==='agent'?mark:icon(key))+'<span>'+esc(title)+'</span></button>').join('');
  }
  function renderShell() {
    $('sean-mobile').innerHTML=nav();
    $('sean-rail').innerHTML='<div class="s-brand">'+mark+'<div><strong>DLS</strong><small>Powered by Neuralfin</small></div></div><nav aria-label="Primary navigation">'+nav()+'</nav><div class="s-railfoot"><button class="s-version" data-act="shell-versions">'+icon('layers')+'<span>Compare designs<strong>Sean\'s new idea</strong></span></button><small>Interactive demo · Sample data</small></div>';
    $('sean-aside').innerHTML='<section><h2>Market snapshot</h2>'+[['hsi','Hang Seng','Hong Kong','−0.02%'],['sp500','S&amp;P 500','New York','−1.47%'],['ftse','FTSE 100','London','+0.46%']].map(([id,title,city,move])=>'<button class="s-side-row" data-act="shell-index" data-id="'+id+'"><span class="s-mark">'+icon('markets')+'</span><span><b>'+title+'</b><small>'+city+'</small></span><i>'+move+'</i></button>').join('')+'</section><section><h2>From the community</h2><button class="s-side-row" data-act="shell-story" data-id="byd"><img class="s-side-photo" src="byd.webp" alt=""><span><b>What would make BYD’s Europe plans real?</b><small>Mei Chan · BYD</small></span></button><button class="s-side-row" data-act="shell-story" data-id="waymo"><img class="s-side-photo" src="waymo.webp" alt=""><span><b>Looking past the robotaxi headline</b><small>Investor discussion</small></span></button></section><p class="s-footnote">Illustrative quotes and orders</p>';
  }
  function composer(place, form='shell-prompt'){
    return '<form class="s-ask" data-form="'+form+'"><input aria-label="'+esc(place)+'" name="prompt" maxlength="480" required autocomplete="off" placeholder="'+esc(place)+'"><button type="submit" class="s-send" aria-label="Send to '+esc(name())+'">'+icon('send')+'</button></form>';
  }
  function hero(){
    const tab=state.tab, agent=esc(name()), person=state.profile?.name || '', first=person.split(/\s+/)[0];
    const mast='<div class="s-mast"><button type="button" class="s-persona" data-act="shell-agent" aria-label="Open conversation with '+agent+'">'+mark+'<span><b>'+agent+'</b><small>Your agent</small></span></button><button type="button" class="s-mini-restore" data-act="shell-expand">Expand</button><button type="button" class="s-avatar" data-act="shell-tab" data-id="account" aria-label="Open account">'+(person?(person==='Jamie Lee'?'<img alt="" src="jamie.webp">':esc(person.match(/\p{L}|\p{N}/u)?.[0]?.toUpperCase()||'•')):icon('account'))+'</button></div>';
    const h=$('sean-hero'); h.dataset.tab=tab;
    h.hidden=tab==='account';
    if(h.hidden){h.innerHTML='';return}
    let title='', line='', place='Ask '+name()+' anything…', chips=[];
    if(tab==='home'){
      title=first?'Welcome back, '+first+'.':'Welcome to DLS.';
      line=first?'Catch up with the investors you follow.':'See what investors are reading and talking about.';
      chips=[['Portfolio today','markets'],['Important news','news']];
    }else if(tab==='markets'){
      const market=SeanMarkets.context(); title=market.title; place=market.prompt;
      chips=market.kind==='market-story'?[['Summarize this article','news'],['Compare indices','compare']]:market.kind==='market-quote'?[['Explain this move','markets'],['Check spread','spread']]:market.kind==='market-watch'?[['Summarize my watchlist','watch'],['Compare indices','compare']]:[['Explain the move','markets'],['Compare indices','compare']];
    }else{
      place= state.trade?.product==='Funds'?'Ask about these funds…':state.trade?.product==='FCNs'?'Ask about fixed coupon notes…':'Buy 1,000 shares of 1709 at HK$0.66';
      chips=state.trade?.product==='Funds'?[['Browse funds','layers'],['Important news','news']]:state.trade?.product==='FCNs'?[['Fixed coupon notes','note'],['Important news','news']]:[['Try a limit order','trade'],['Check spread','spread']];
    }
    const resumable=state.pending && tab==='home';
    const reentry=resumable?btn(state.pending.level==='trade'?'Continue trading setup':'Continue profile setup','shell-resume','s-reentry','clock'):'';
    const header=title?'<div class="s-hero-copy"><h1>'+esc(title)+'</h1>'+(line?'<p>'+esc(line)+'</p>':'')+'</div>':'';
    h.innerHTML=mast+header+'<div class="s-input-zone">'+composer(place)+(tab==='trade'&&inlineNote?'<p class="s-trade-reply" role="status">'+icon('check')+esc(inlineNote)+'</p>':'')+'<div class="s-prompts">'+chips.map(([label,ic])=>btn(label,'shell-prompt','s-prompt',ic,label)).join('')+'</div>'+reentry+'</div>';
  }
  function render(){
    renderShell();hero();
    const mod={home:window.SeanSocial,markets:window.SeanMarkets,trade:window.SeanTrade,account:window.SeanAccount}[state.tab];
    $('sean-content').innerHTML=mod.render();
    const mini=$('sean-mini');mini.innerHTML=mark+'Ask '+esc(name());
    $('sean-main').classList.toggle('s-editing',state.tab==='trade'&&ticketFocus);
    if(mode)renderDialog();
    updateMini();
    document.title=({home:'Home',markets:'Markets',trade:'Trade',account:'Account'}[state.tab])+" · Sean's new idea · DLS";
  }
  function updateMini(){
    const h=$('sean-hero');
    $('sean-mini').hidden=state.tab==='account'||h.getBoundingClientRect().bottom>64;
  }
  function go(tab){
    if(!pages.includes(tab))return;
    if(mode)closeAgent();
    const changed=tab!==state.tab;
    if(changed){inlineNote='';ticketFocus=false;}
    state.tab=tab;save();
    if(location.hash!=='#'+tab)history.pushState(null,'','#'+tab);
    render();if(changed)window.scrollTo(0,0);
  }
  function toast(message){
    const live=$('sean-toast');live.textContent=message;live.classList.add('show');
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>live.classList.remove('show'),2300);
  }
  function feedback(text){inlineNote=String(text||'');hero();updateMini();}
  function auth(level,intent){
    const ok=level==='social'?!!state.profile:level==='trade'&&!!state.profile&&state.kyc.status==='approved';
    if(ok)return true;
    return SeanAuth.start(level,intent);
  }
  function resume(intent){
    if(!intent)return;
    if(intent.module==='trade')return SeanTrade.resume(intent);
    if(intent.module==='account'||String(intent.kind).startsWith('account-'))return SeanAccount.resume(intent);
    if(String(intent.kind).startsWith('social-'))return SeanSocial.resume(intent);
  }
  const modules=()=>[window.SeanAuth,window.SeanSocial,window.SeanTrade,window.SeanMarkets,window.SeanAccount];
  function show(next){
    mode=next;renderDialog();
    if(!dialog.open){chatReturnFocus=document.activeElement;dialog.showModal();document.documentElement.classList.add('s-locked');}
    if(next==='chat')scrollChat();else dialog.scrollTop=0;
  }
  function closeAgent(){
    if(dialog.open)dialog.close();
    mode='';document.documentElement.classList.remove('s-locked');
    if(chatReturnFocus?.isConnected)chatReturnFocus.focus({preventScroll:true});
  }
  function scrollChat(){const foot=dialog.querySelector('.s-dialog-footer'); if(foot)dialog.scrollTop=dialog.scrollHeight;}
  function addMessage(who,text){
    state.thread.push({who,text:String(text).slice(0,2400)});state.thread=state.thread.slice(-40);save();
  }
  function say(text){addMessage('agent',text);show('chat');}
  function openAgent(text='',nextContext){
    context=nextContext || (state.tab==='markets'?SeanMarkets.context():{kind:state.tab,type:state.tab});
    if(text){prompt(text,context);return;}
    show('chat');
  }
  function prompt(raw,ctx){
    const text=String(raw||'').trim();if(!text)return;
    context=ctx || context || {kind:state.tab,type:state.tab};addMessage('user',text);
    if(context.kind==='account' && SeanAccount.ask(text))return;
    const q=text.toLowerCase();
    const command=q.replace(/^(?:(?:please|can you|could you)\s+)+/,'').trim();
    const wantsLike=/^like(?:\s+(?:this|that|the)(?:\s+post)?|\s+it)?[.!?]*$/.test(command);
    const wantsComment=/^(?:reply|comment|leave a comment|add a comment|write a reply)\b/.test(command);
    if(context.kind==='post' && (wantsLike||wantsComment)){
      if(mode)closeAgent();
      SeanSocial.act(wantsLike?'social-like':'social-comment',{dataset:{id:context.id}});return;
    }
    if(/\b(?:buy|sell)\b/.test(q) && SeanTrade.ask(text,context))return;
    if(/\b(write|publish|create|compose|draft)\b.*\bpost\b/.test(q)){if(mode)closeAgent();go('home');SeanSocial.act('social-write',{dataset:{}});return;}
    if(/(creat|set up|make|open|resume|continue).*(profile|trading account|account opening|onboarding|application)/.test(q)){
      const social=/profile/.test(q)&&!/trading/.test(q);
      if(social&&!state.profile)auth('social',{module:'account',kind:'account-profile'});
      else if(!social&&state.kyc.status!=='approved')auth('trade',state.kyc.returnIntent||{module:'account',kind:'account-trade-ready'});
      else say(social?'Your community profile is ready. You can post, like and comment.':'Your demo trading account is ready. Open Trade to review an order.');
      return;
    }
    if(/\b(?:portfolio|buying power)\b|\b(?:my|our|account) holdings\b|^holdings[?!.]*$/.test(q)){
      const s=state.kyc.status==='approved'?SeanTrade.accountSummary():null;
      say(!s?'You can explore the public markets now. A portfolio appears after your trading account is open.':s.orders.length?'You have '+s.orders.length+' submitted demo order'+(s.orders.length===1?'':'s')+'. You can review the details under Account. A submitted order is separate from a filled position.':'Your demo trading account is open. You have no submitted orders or portfolio positions yet.');return;
    }
    if(/news|watch\s?list|indices|compare|explain|summary|summari|move|headline|quote|spread/.test(q)){
      const reply=SeanMarkets.ask(text,context);
      if(reply){say(reply);return;}
    }
    if(context.kind==='post' && !/\b(buy|sell)\b/.test(q)){const reply=SeanSocial.ask(text,context);if(reply){say(reply);return;}}
    if(SeanTrade.ask(text,context))return;
    say('I can summarize the market or a post, manage your watchlist, prepare an order, or guide you through account setup. Try “Important news” or “Buy 1,000 shares of 1709 at HK$0.66”.');
  }
  function renderDialog(){
    const agent=(mode==='chat'||mode==='auth'), title=agent?name():mode==='versions'?'Compare designs':'Restart this version?';
    $('sean-dialog-head').innerHTML=(agent?mark:icon('layers'))+'<div><h2 id="sean-dialog-title">'+esc(title)+'</h2>'+(agent?'<small>Your personal agent</small>':'')+'</div><button class="s-x" type="button" data-act="shell-close" aria-label="Close">'+icon('close')+'</button>';
    let view='';
    if(mode==='auth')view=SeanAuth.render();
    if(mode==='chat'){
      const welcome='<div class="s-message"><small class="s-speaker">'+esc(name())+'</small>What would you like to explore?</div>';
      const chat=state.thread.map(m=>'<div class="s-message '+(m.who==='user'?'user':'agent')+'"><small class="s-speaker">'+(m.who==='user'?'You':esc(name()))+'</small>'+esc(m.text)+'</div>').join('');
      let action='';
      if(state.pending && context?.kind!=='account')action=btn(state.pending.level==='trade'?'Continue trading setup':'Continue profile setup','shell-resume','s-reentry','clock');
      else if(state.thread.length&&/portfolio appears/.test(state.thread.at(-1).text))action=btn('Open trading account','shell-open-account','s-reentry','lock');
      view=(context?.title?'<div class="s-context">'+icon('book')+esc(context.title)+'</div>':'')+'<div class="s-history">'+(chat||welcome)+'</div>'+action+(context?.kind==='account'?SeanAccount.promptButtons():'')+'<div class="s-dialog-footer">'+composer('Message '+name()+'…','shell-chat')+'</div>';
    }
    if(mode==='versions'){
      const home=location.protocol==='file:'?'index.html':'./';
      view=[['original','Original'],['A','Agent-first'],['B','Proactive']].map(([v,label])=>'<a class="s-choice" href="'+home+'?layout='+v+'#home">'+label+icon('chevron')+'</a>').join('')+'<button type="button" class="s-choice" data-act="shell-close" aria-current="true">Sean\'s new idea'+icon('check')+'</button>';
    }
    if(mode==='reset')view='<p>This clears your demo profile, posts, application and orders from Sean\'s new idea on this device.</p>'+btn('Restart as a guest','shell-reset-confirm','s-primary')+' '+btn('Keep my progress','shell-close','s-prompt');
    $('sean-dialog-body').innerHTML=view;
  }
  function reset(){
    closeAgent();state=fresh();window.Sean.state=state;context=null;inlineNote='';ticketFocus=false;save();history.replaceState(null,'','#home');render();window.scrollTo(0,0);toast('You’re browsing as a guest.');
  }
  window.Sean={state,esc,icon,name,save,render,go,toast,feedback,auth,resume,intent:resume,say,openAgent,openGate:()=>show('auth'),closeAgent};
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-act]');if(!el||el.disabled)return;
    const a=el.dataset.act,v=el.dataset.id;
    if(a.startsWith('shell-')){
      if(a==='shell-tab')go(v);
      else if(a==='shell-close')closeAgent();
      else if(a==='shell-versions')show('versions');
      else if(a==='shell-agent')openAgent();
      else if(a==='shell-reset')show('reset');
      else if(a==='shell-reset-confirm')reset();
      else if(a==='shell-resume'&&state.pending)SeanAuth.start(state.pending.level,state.pending.intent);
      else if(a==='shell-open-account')auth('trade',state.kyc.returnIntent||{module:'account',kind:'account-trade-ready'});
      else if(a==='shell-prompt')openAgent(v==='Try a limit order'?'Buy 1,000 shares of 1709 at HK$0.66':v);
      else if(a==='shell-expand'){ticketFocus=false;render();window.scrollTo(0,0);}
      else if(a==='shell-index'){go('markets');SeanMarkets.act('markets-index',el);}
      else if(a==='shell-story'){go('home');SeanSocial.openPost(v);}
      return;
    }
    for(const m of modules())if(m?.act?.(a,el))return;
  });
  document.addEventListener('submit',e=>{
    const form=e.target;if(!form.dataset.form)return;e.preventDefault();
    const a=form.dataset.form;
    if(a==='shell-prompt'||a==='shell-chat'){
      const field=form.elements.namedItem('prompt'),txt=field.value;field.value='';
      if(a==='shell-chat')prompt(txt,context);else openAgent(txt);
      return;
    }
    for(const m of modules())if(m?.submit?.(a,form))return;
  });
  document.addEventListener('input',e=>SeanTrade.input?.(e.target));
  document.addEventListener('change',e=>SeanTrade.change?.(e.target));
  document.addEventListener('focusin',e=>{
    if(state.tab==='trade'&&e.target.matches('#sean-content input, #sean-content select, #sean-content textarea')){
      ticketFocus=true;$('sean-main').classList.add('s-editing');updateMini();
    }
  });
  dialog.addEventListener('cancel',e=>{e.preventDefault();closeAgent();});
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeAgent();}});
  window.addEventListener('scroll',updateMini,{passive:true});
  window.addEventListener('hashchange',()=>{if(pages.includes(route())&&route()!==state.tab)go(route());});
  render();
})();
