(() => {
  const sendIcon = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6"/></svg>';
  const thread = () => Array.isArray(S.artiQuestions) ? S.artiQuestions.filter(q => typeof q === 'string' && q.trim()) : [];
  let draft = '';
  function promptButtons(questions, className){
    return questions.map(question => `<button class="${className}" type="button" onclick="artiPrompt(this.textContent.trim())">${esc(question)}</button>`).join('');
  }
  function composer(){
    return `<form class="arti-composer" onsubmit="artiSend(event)">
      <label class="arti-sr-only" for="arti-input">Your research question for ARTi</label>
      <textarea id="arti-input" name="question" rows="2" maxlength="900" placeholder="Ask ARTi about a stock or market…" oninput="artiDraft(this)" onkeydown="artiKey(event)">${esc(draft)}</textarea>
      <button class="arti-send" type="submit" aria-label="Send question" title="Send question"${draft.trim()?'':' disabled'}>${sendIcon}</button></form>`;
  }
  function turnView(question, response, isLast) {
    const source=response.source;
    const sourceButton=source ? `<button type="button" class="arti-source" data-route="${esc(source.route)}" data-param="${esc(source.param||'')}" onclick="go(this.dataset.route,this.dataset.param)">${icon('article',15)}<span>${esc(source.label)}</span></button>` : '';
    return `<article class="arti-turn"${isLast?' id="arti-latest" tabindex="-1"':''}><div class="arti-question">${esc(question)}</div>
      <div class="arti-answer"><strong class="arti-speaker">ARTi</strong>${response.paragraphs.map(p=>`<p>${esc(p)}</p>`).join('')}${sourceButton}</div></article>`;
  }
  const demoNote = '<small class="arti-demo">Demo chat · Sample research</small>';
  window.artiChatView = () => {
    const questions=thread();
    let response;
    const turns=questions.map((question,idx)=>{
      response=artiAnswer(question,response?.topic);
      return turnView(question,response,idx===questions.length-1);
    });
    const brand='<span class="arti-wordmark"><img src="assets/arti-mark.svg" alt="" class="arti-logo">ARTi</span>';
    const head=`<header class="arti-head"><div class="arti-id">${brand}<span class="arti-product">Investment research</span></div>
      ${questions.length?'<button type="button" class="arti-new" onclick="artiNewChat()">New chat</button>':''}</header>`;
    if(!questions.length) return `<section class="arti-chat is-empty" aria-label="ARTi research chat">${head}
      <div class="arti-welcome"><h1>What are you researching?</h1>${composer()}
      <div class="arti-starters" aria-label="Suggested questions">${promptButtons(artiAnswer('').suggestions,'arti-starter')}</div>${demoNote}</div></section>`;
    const followups=response.suggestions?.length ? `<div class="arti-followups" aria-label="Suggested follow-ups">${promptButtons(response.suggestions,'arti-starter')}</div>` : '';
    return `<section class="arti-chat has-thread" aria-label="ARTi research chat">${head}
      <div class="arti-scroll" tabindex="0" aria-label="Research conversation"><div class="arti-thread" role="log" aria-label="Messages">${turns.join('')}</div>${followups}</div>
      <div class="arti-foot">${composer()}${demoNote}</div></section>`;
  };
  window.artiShowLatest = (focus=false) => {
    const last=document.getElementById('arti-latest');
    if(!last) return;
    const area=last.closest('.arti-scroll');
    if(!area) return;
    area.scrollTop+=last.getBoundingClientRect().top-area.getBoundingClientRect().top-10;
    if(focus) last.focus({preventScroll:true});
  };
  window.artiPrompt = (text) => {
    if(mode!=='limited' || !['agent','research'].includes(route)) return;
    const question=text.trim().slice(0,900);
    if(!question) return;
    S.artiQuestions=[...thread(),question];
    draft='';
    save();
    document.getElementById('content').innerHTML=artiChatView();
    artiShowLatest(true);
  };
  window.artiDraft = input => {
    draft=input.value;
    input.form.querySelector('button[type=submit]').disabled=!draft.trim();
  };
  window.artiKey = event => {
    if(event.key==='Enter' && !event.shiftKey && !event.isComposing && event.keyCode!==229) {
      event.preventDefault();
      event.currentTarget.form.requestSubmit();
    }
  };
  window.artiSend = event => {
    event.preventDefault();
    artiPrompt(event.currentTarget.elements.question.value);
  };
  window.artiResetDraft = () => { draft=''; };
  window.artiNewChat = () => {
    S.artiQuestions=[];
    draft='';
    save();
    document.getElementById('content').innerHTML=artiChatView();
    document.getElementById('arti-input').focus({preventScroll:true});
  };
})();
