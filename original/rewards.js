const rewardOpeningCredit = 55;
const rewardCatalog = [
  {
    id:'frame', name:'Field Notes frame', category:'Profile accessory', price:15,
    description:'A champagne-gold ring with a brushed bronze edge. Wear it on your profile and beside your posts and replies.'
  },
  {
    id:'notebook', name:'From headline to evidence', category:'Research notebook', price:25,
    description:'A short workbook on reading company announcements, with a worked example and space for your own notes.'
  }
];
function rewardReceipt(id) {
  return S.rewardRedemptions?.[id];
}
function rewardBalance() {
  const earned = Object.values(S.researchWeeks || {}).reduce((total, week) => total + questPoints(week), 0);
  const spent = rewardCatalog.reduce((total, item) => total + (rewardReceipt(item.id)?.points || 0), 0);
  return rewardOpeningCredit + earned - spent;
}
function rewardFrameActive() {
  return Boolean(rewardReceipt('frame') && S.rewardFrameApplied);
}
function rewardOpenDetails(id) {
  const details = document.getElementById('rw-'+id);
  if (details) {
    details.open = true;
    details.querySelector('summary')?.focus({preventScroll:true});
  }
}
function rewardReviewFromChat(id) {
  if (!rewardCatalog.some(item=>item.id===id)) return;
  closeArti();
  go('rewards');
  rewardOpenDetails(id);
  document.getElementById('rw-'+id)?.scrollIntoView({block:'nearest'});
}
function rewardRedeem(id) {
  const item = rewardCatalog.find(entry => entry.id===id);
  if (!item || rewardReceipt(id)) return;
  if (rewardBalance() < item.price) {
    toast('More research points needed.');
    return;
  }
  S.rewardRedemptions ||= {};
  S.rewardRedemptions[id] = {points:item.price, at:new Date().toISOString()};
  save();
  render();
  rewardOpenDetails(id);
  toast(item.name+' unlocked');
}
function rewardToggleFrame() {
  if (!rewardReceipt('frame')) return;
  S.rewardFrameApplied = !rewardFrameActive();
  save();
  render();
  rewardOpenDetails('frame');
  toast(rewardFrameActive()?'Profile frame applied':'Profile frame removed');
}
function rewardSaveNote(form) {
  if (!rewardReceipt('notebook')) return;
  S.rewardNotebookNote = form.elements.note.value.trim().slice(0,1200);
  save();
  toast('Notebook saved');
}
function rewardArt(id) {
  if (id==='frame') {
    return '<span class="rw-art rw-art-frame" aria-hidden="true">'+avatar('me',true)+'</span>';
  }
  return '<span class="rw-art rw-art-book" aria-hidden="true"><span class="rw-cover"><small>Field notes</small><span>Headline<br>to evidence</span><i></i></span></span>';
}
function rewardNotebook() {
  return `<div class="rw-reader"><h3>Reading a company announcement</h3>
    <p>A fictional ferry operator says it plans to add a second route. Before you share the headline, write down what the announcement establishes.</p>
    <ol><li><strong>Record the claim.</strong> “Plans to add a route” tells you management’s intention. Look for the exact wording and date.</li>
    <li><strong>Identify the missing evidence.</strong> Is there a signed berth agreement? Have the directors approved a vessel purchase? A press release alone leaves both questions open.</li>
    <li><strong>Choose a follow-up.</strong> In the next company filing, look for a vessel commitment or a dated service agreement. Record what would change your reading.</li></ol>
    <form onsubmit="event.preventDefault();rewardSaveNote(this)">
    <label for="rw-note">Your research note</label><textarea id="rw-note" name="note" maxlength="1200" placeholder="What did the company say? What would you check next?">${esc(S.rewardNotebookNote || '')}</textarea>
    <button class="rw-go" type="submit">Save note</button></form></div>`;
}
function rewardTile(item) {
  const owned=Boolean(rewardReceipt(item.id)), balance=rewardBalance();
  const action=owned?(item.id==='notebook'?'Read notebook':'Manage frame'):'Preview';
  let detail;
  if (owned) {
    detail=item.id==='notebook'?rewardNotebook():`<p>${rewardFrameActive()?'Your frame is applied.':'Your frame is ready to apply.'}</p><button class="rw-go" onclick="rewardToggleFrame()">${rewardFrameActive()?'Remove frame':'Apply frame'}</button>`;
  } else {
    const sample=item.id==='notebook'?'<blockquote>When a company says it plans to expand, what evidence would show it has committed to the expansion?</blockquote>':'';
    detail=`<p>${item.description}</p>${sample}<div class="rw-confirm"><div><strong>${item.price} points</strong><small>${balance>=item.price?(balance-item.price)+' points after redemption':(item.price-balance)+' more points needed'}</small></div>
      <button class="rw-go" ${balance<item.price?'disabled':''} onclick="rewardRedeem('${item.id}')">Confirm unlock</button></div>`;
  }
  return `<article class="rw-item"><details id="rw-${item.id}" class="rw-detail"><summary>${rewardArt(item.id)}<span class="rw-info"><span class="rw-type">${item.category}</span><strong>${item.name}</strong><span class="rw-price">${owned?(item.id==='frame'&&rewardFrameActive()?'Applied':'Unlocked'):item.price+' points'}</span></span><span class="rw-trigger">${action} <i aria-hidden="true">⌄</i></span></summary><div class="rw-detail-body">${detail}</div></details></article>`;
}
function rewardHistory() {
  const entries=Object.entries(S.researchWeeks||{}).filter(([week,record])=>/^\d{4}-\d{2}-\d{2}$/.test(week)&&questPoints(record)>0)
    .map(([week,record])=>({title:'Research activity',when:'Week of '+questLabel(week),date:week,points:questPoints(record)}));
  for (const item of rewardCatalog) {
    const receipt=rewardReceipt(item.id);
    if (receipt) entries.push({title:item.name,when:new Date(receipt.at).toLocaleDateString('en-HK',{day:'numeric',month:'short',year:'numeric'}),date:receipt.at,points:-receipt.points});
  }
  entries.sort((a,b)=>b.date.localeCompare(a.date));
  entries.push({title:'Demo opening credit',when:'Starting balance',points:rewardOpeningCredit});
  return '<details class="rw-history"><summary>Points activity</summary>'+entries.map(entry=>`<div><span><strong>${entry.title}</strong><small>${entry.when}</small></span><b class="${entry.points>0?'rw-plus':''}">${entry.points>0?'+':'−'}${Math.abs(entry.points)} pts</b></div>`).join('')+'</details>';
}
function rewardsScreen() {
  return homeBack()+heading('Rewards','Community')+`<div class="rw-screen">
    <section class="rw-balance"><div><span>Available points</span><strong>${rewardBalance().toLocaleString('en-HK')} <small>pts</small></strong><p class="rw-rank-note">Your weekly rank is based on points earned.</p></div><button onclick="go('journal')">Earn points <span aria-hidden="true">›</span></button></section>
    <h2>Rewards collection</h2><div class="rw-list">${rewardCatalog.map(rewardTile).join('')}</div>${rewardHistory()}</div>`;
}
