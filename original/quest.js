// The local calendar week starts on Monday. Older entries remain in the journal.
const questTasks = [
  {key:'source', name:'Check a source', description:'Open the source passage behind a research note.', post:'byd', route:'story', link:'Open BYD research'},
  {key:'save', name:'Save an idea', description:'Bookmark a post you want to revisit.', post:'chips', route:'story', link:'Explore an idea'},
  {key:'comment', name:'Join a discussion', description:'Post a question or a perspective on a research thread.', post:'byd', route:'discussion', link:'Open discussion'}
];
const questRules = [
  ['Publish an original note',10,'First note each week'],
  ['Contribute to a discussion',5,'Up to two different threads'],
  ['Check a source',3,'First source each week'],
  ['Save a research idea',2,'First save each week']
];
const questPeers = [{who:'mei',points:23},{who:'jun',points:15},{who:'alex',points:10}];
function questWeek(date = new Date()) {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  return [monday.getFullYear(),String(monday.getMonth()+1).padStart(2,'0'),String(monday.getDate()).padStart(2,'0')].join('-');
}
function questLabel(key) {
  return new Date(key+'T12:00:00').toLocaleDateString('en-HK',{day:'numeric',month:'short',year:'numeric'});
}
function questTrack(action,id) {
  if (!['source','save','comment','publish'].includes(action) || !id) return false;
  const target=String(id);
  if(news().some(p=>p.id===target&&(p.kind==='purchase'||p.kind==='sale')))return false;
  S.researchWeeks ||= {};
  const record = S.researchWeeks[questWeek()] ||= {};
  // Keep the first comment in its original field for existing journals.
  const key=action==='comment' && record.comment && record.comment!==target?'comment2':action;
  if (record[key]) return false;
  record[key]=target;
  save();
  return true;
}
function questCount(record) {return questTasks.filter(task=>record[task.key]).length}
function questPoints(record) {
  return (record.publish?10:0)+(record.comment?5:0)+(record.comment2?5:0)+(record.source?3:0)+(record.save?2:0);
}
function questBoard(record) {
  const rows=[...questPeers,{who:'me',points:questPoints(record)}].sort((a,b)=>b.points-a.points);
  return rows.map(row=>({...row,rank:rows.findIndex(other=>other.points===row.points)+1}));
}
function questSegments(record) {
  return '<span class="qsegments" aria-hidden="true">'+questTasks.map(task=>'<i class="'+(record[task.key]?'qon':'')+'"></i>').join('')+'</span>';
}
const questStyle=`<style>
.qwidget{display:flex;align-items:center;gap:12px;text-align:left;width:100%;padding:12px 14px;margin:0 0 15px;border:1px solid var(--gold-dim);border-radius:12px;background:var(--gold-wash)}
.qicon{flex-shrink:0;display:grid;place-items:center;width:36px;height:36px;border-radius:11px;background:var(--panel);color:var(--gold)}
.qname{flex:1;font-weight:650;font-size:14px;color:var(--ink)}.qwidget small{display:block;font-size:12px;font-weight:400;color:var(--muted)}.qwidget .qname small{margin-top:2px}
.qcount{flex-shrink:0;font:600 14px ui-monospace,monospace;color:var(--gold);text-align:right}
.qsegments{display:flex;gap:4px;margin-top:5px}.qsegments i{display:block;flex:1;min-width:9px;height:5px;background:var(--line);border-radius:5px}.qsegments i.qon{background:var(--gold)}
.qcard{padding:16px;margin:15px 0;border:1px solid var(--line);border-radius:13px;background:var(--panel)}.qcard .qsegments{margin:13px 0 8px}
.qentry{display:grid;grid-template-columns:auto 1fr;align-items:start;gap:12px;border-bottom:1px solid var(--line);padding:14px 0}.qentry:last-child{border-bottom:0}
.qcheck[aria-label="Complete"]{background:var(--gold);color:var(--accent-ink);border-color:var(--gold)}
.qcheck{display:inline-grid;place-items:center;color:var(--gold);border:1px solid var(--gold-dim);border-radius:50%;width:23px;height:23px;line-height:1;margin-top:2px}.qentry p{font-size:14px;color:var(--muted);margin:4px 0 6px}
.qhistory,.qrule{padding:10px 0;display:flex;gap:8px;justify-content:space-between;border-bottom:1px solid var(--line)}
.qrule small,.qboardintro{color:var(--muted);font-size:13px}.qrule small{display:block;margin-top:2px}
.qrank{display:grid;grid-template-columns:28px 1fr auto;gap:6px;align-items:center;width:100%;min-height:49px;text-align:left;padding:5px 10px;border-radius:8px}
.qrankme{background:var(--gold-wash);box-shadow:inset 2px 0 var(--gold-dim)}.qrank .author{min-width:0}.qrank>strong,.qrank>span:first-child,.qrule strong{font:600 13px ui-monospace,monospace;white-space:nowrap}
.qrankme>strong,.qrankme>span:first-child,.qrule strong{color:var(--gold)}.qrules summary{cursor:pointer;min-height:44px;display:list-item;align-content:center;font-weight:650}
.qsub{font-size:13px;color:var(--muted)}.qboardintro{margin:3px 0 12px}.qcard h2{margin:6px 0}.qcard .rowbtn{margin:3px 0 0}
</style>`;
function questWidget() {
  const record=S.researchWeeks?.[questWeek()]||{}, mine=questBoard(record).find(row=>row.who==='me');
  return questStyle+`<button class="qwidget" onclick="go('journal')"><span class="qicon">${ic('markets')}</span><span class="qname">Weekly leaderboard<small>View research points and challenges</small></span><span class="qcount">#${mine.rank}<small>${mine.points} pts</small></span></button>`;
}
function questScreen() {
  const key=questWeek(), weeks=S.researchWeeks||{}, record=weeks[key]||{}, count=questCount(record);
  const rankRows=questBoard(record).map(row=>{
    const own=row.who==='me';
    return '<div class="qrank '+(own?'qrankme':'')+'"><span>#'+row.rank+'</span>'+by(row.who,own?'You':people[row.who][1])+'<strong>'+row.points+' pts</strong></div>';
  }).join('');
  const rules=questRules.map(([label,value,limit])=>'<div class="qrule"><span>'+label+'<small>'+limit+'</small></span><strong>+'+value+' pts</strong></div>').join('');
  const rows=questTasks.map(task=>{
    const completed=record[task.key];
    const target=completed&&news().some(p=>p.id===completed)?completed:task.post;
    const detail=news().find(p=>p.id===target);
    const launch='openPost('+JSON.stringify(target)+','+JSON.stringify(task.route)+')';
    return '<div class="qentry"><span class="qcheck" aria-label="'+(completed?'Complete':'Open')+'">'+(completed?'✓':'')+'</span><div><strong>'+task.name+'</strong><p>'+task.description+'</p><button class="rowbtn" onclick="'+esc(launch)+'">'+esc(completed&&detail?'Revisit · '+detail.title:task.link)+'</button></div></div>';
  }).join('');
  const history=Object.keys(weeks).filter(k=>k!==key&&/^\d{4}-\d{2}-\d{2}$/.test(k)).sort().reverse().map(k=>'<div class="qhistory"><span>Week of '+questLabel(k)+'</span><strong>'+questPoints(weeks[k])+' pts · '+(questCount(weeks[k])===3?'Field Notes badge':questCount(weeks[k])+' / 3 activities')+'</strong></div>').join('');
  return questStyle+homeBack()+heading('Weekly leaderboard','Research journal')+
    '<section class="qcard"><div class="eyeline">Week of '+questLabel(key)+'</div><h2>Community standings</h2><p class="qboardintro">Research contributions set your weekly rank. Other investors have sample scores.</p>'+rankRows+
    '<details class="qrules"><summary>How to earn points</summary>'+rules+'<p class="qboardintro">Up to 25 points each week. Equal scores share a rank.</p></details><button class="rowbtn" onclick="go(\'compose\')">Write a research note</button></section>'+
    '<section class="qcard"><div class="eyeline">Weekly challenge</div><h2>'+(count===3?'Field Notes badge earned':'Earn your Field Notes badge')+'</h2>'+questSegments(record)+'<small class="qsub">'+count+' of 3 research activities complete</small>'+rows+'</section><button class="profile-rewards" onclick="go(\'rewards\')"><span><b>Rewards</b><small>Use points from any week</small></span><span class="rewards-balance">'+rewardBalance()+' pts <span aria-hidden="true">›</span></span></button><h3 class="sp">Past weeks</h3>'+(history||'<p class="hint">Your weekly scores and badges will appear here.</p>');
}
