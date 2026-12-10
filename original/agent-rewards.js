// Community points belong to the investor's social profile across securities accounts.
function agentRewardsRequest(msg) {
  const text=String(msg || '').trim().toLowerCase().replace(/[’']/g,"'");
  const frame=!/\btime frame\b/.test(text)&&/\b(?:field notes frame|(?:profile|avatar) (?:picture )?frame|frame)\b/.test(text);
  const notebook=/\b(?:research (?:notebook|workbook)|from headline to evidence|notebook|workbook)\b/.test(text);
  const rank=/\bleaderboard\b|\b(?:my|weekly|community|current|research) (?:rank(?:ing)?|standing)s?\b|\bwhere (?:do i|am i) (?:rank(?:ed)?|stand)\b|^rank(?:ing)?[?!.]*$/.test(text);
  const communityPoints=/\brewards?\b|\b(?:my|available|current|community|research|loyalty|earned|with my) points?\b|\bpoints? (?:balance|earned|available|left)\b|\b(?:earn|spend|use|redeem|collect)(?:\s+more|\s+some|\s+my|\s+the|\s+these)? points?\b|\bhow many points (?:do|have|can|did|will|would) i\b|^points?[?!.]*$/.test(text);
  const earning=/\b(?:earn(?:ing|s)?|gain|award(?:s|ed)?|give(?:s)?|collect)(?: (?:me|you|more|extra|research|reward))* points?\b|\bhow many points can i (?:earn|get|collect)\b/.test(text)&&!/\b(?:did i|how many (?:have i|did i)|have i|earned)\b/.test(text);
  const itemIntent=/^(?:the |my )?(?:research |profile |field notes )?(?:notebook|workbook|frame)[?.!]*$|\b(?:research notebook|from headline to evidence|field notes frame)\b|\b(?:open|read|unlock|claim|review|redeem|apply|remove|manage|use|want|own|cost|much|buy|get|show|points?|rewards?)\b/.test(text);
  if (!rank && !earning && !communityPoints && !((frame||notebook) && itemIntent)) return null;
  const balance=rewardBalance();
  const record=S.researchWeeks?.[questWeek()]||{};
  const weekly=questBoard(record).find(row=>row.who==='me');
  const points=n=>n.toLocaleString('en-HK')+' '+(n===1?'point':'points');
  const answer=(copy,buttons)=>({body:copy+'<div class="nfarti-actions">'+buttons+'</div>',actions:[]});
  const spendable='Your community profile has <b>'+points(balance)+'</b> available.';
  const itemButton=item=>{
    const owned=Boolean(rewardReceipt(item.id));
    const label=item.id==='frame'?(owned?'Manage frame':'Review frame'):(owned?'Read notebook':'Review notebook');
    return '<button type="button" onclick="rewardReviewFromChat(\''+item.id+'\')">'+label+'</button>';
  };
  const requested=rewardCatalog.filter(item=>item.id==='frame'?frame:notebook);
  if (requested.length===1) {
    const item=requested[0], receipt=rewardReceipt(item.id);
    let detail;
    if (receipt) {
      detail='You unlocked it for '+points(receipt.points)+'. '+(item.id==='frame'?(rewardFrameActive()?'Your frame is applied.':'You can apply it to your profile.'):'Your workbook and saved notes are available to open.');
    } else if (balance<item.price) {
      detail='It costs '+points(item.price)+'. You need '+points(item.price-balance)+' more to unlock it.';
    } else {
      detail='It costs '+points(item.price)+'. Confirming in Rewards would leave '+points(balance-item.price)+'.';
    }
    const more=!receipt&&balance<item.price?agentActionButton('Earn points','journal'):'';
    return answer('<p><b>'+esc(item.name)+'</b></p><p>'+spendable+' '+detail+'</p>',itemButton(item)+more);
  }
  const improveRank=rank&&/\b(?:improve|increase|climb|raise)\b/.test(text);
  if (rank || earning || /\b(?:this week|weekly)\b/.test(text)) {
    const standing='<p>You’re ranked <b>#'+weekly.rank+'</b> this week with <b>'+points(weekly.points)+'</b> from research activity.</p>';
    const rules=earning||improveRank?'<ul>'+questRules.map(([label,value,limit])=>'<li>'+esc(label)+' · '+points(value)+' ('+esc(limit.toLowerCase())+')</li>').join('')+'</ul>':'';
    return answer(standing+rules+'<p>'+spendable+'</p>',agentActionButton('View weekly leaderboard','journal'));
  }
  const overview=requested.length>1 || /\b(?:use|spend|redeem|unlock|claim|browse|shop|available rewards|what rewards|my rewards|show.{0,20}rewards|collection|catalog)\b/.test(text) || /\bwhat (?:can|could) i (?:do|get) with\b|^rewards?[?!.]*$/.test(text);
  if (overview) {
    const options=rewardCatalog.map(item=>{
      const receipt=rewardReceipt(item.id);
      return '<li>'+esc(item.name)+' · '+(receipt?'unlocked for '+points(receipt.points):points(item.price)+(balance<item.price?' ('+points(item.price-balance)+' more needed)':''))+'</li>';
    }).join('');
    return answer('<p>'+spendable+'</p><ul>'+options+'</ul>',rewardCatalog.map(itemButton).join(''));
  }
  return answer('<p>'+spendable+' You earned '+points(weekly.points)+' in this week’s leaderboard.</p>',agentActionButton('View rewards','rewards'));
}
