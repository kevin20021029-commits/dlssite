// Draft pointers and post links belong to the local account. The feed only gets social fields.
function shareOrderForDraft() {
  const draft = S.tradeShareDraft;
  if (!draft || draft.accountId !== currentSecuritiesAccount().id) return null;
  return (S.orders || []).find(order => order.id === draft.orderId && order.date === draft.orderDate && Object.hasOwn(STOCKS,order.symbol) && ['Buy','Sell'].includes(order.side)) || null;
}
function currentReceiptOrder() {
  const order = marketLastOrder || S.orders?.[0];
  return order && (S.orders || []).includes(order) ? order : null;
}
function sharedTradePost(order) {
  return order?.sharedPostId && S.posts.find(post => post.id === order.sharedPostId && post.who === 'me' && post.tradeOrigin === 'demo-order');
}
function tradeShareReceiptButton(order) {
  if (!order || !(S.orders || []).includes(order)) return '';
  const shared = sharedTradePost(order);
  return '<button type="button" class="mk-secondary" style="margin-top:10px" onclick="startTradeShare()">'+(shared?'View shared post':'Share trade')+'</button>';
}
function startTradeShare() {
  const order = currentReceiptOrder();
  if (!order) return;
  const shared = sharedTradePost(order);
  if (shared) { openPost(shared.id); return; }
  if (order !== shareOrderForDraft()) {
    S.tradeShareDraft = {accountId:currentSecuritiesAccount().id, orderId:order.id, orderDate:order.date, text:'', stage:'edit'};
    save();
  }
  go('sharetrade');
}
function changeTradeRationale(value) {
  if (route !== 'sharetrade' || !shareOrderForDraft() || S.tradeShareDraft.stage !== 'edit') return;
  S.tradeShareDraft.text = String(value).slice(0,600);
  save();
  const preview = document.getElementById('trade-preview-button');
  if (preview) preview.disabled = !S.tradeShareDraft.text.trim();
}
function previewTradeShare(event) {
  event.preventDefault();
  const order = shareOrderForDraft();
  if (route !== 'sharetrade' || !order || sharedTradePost(order)) return;
  const text = S.tradeShareDraft.text.trim();
  if (!text) { document.getElementById('trade-rationale')?.focus(); return; }
  S.tradeShareDraft.text = text;
  S.tradeShareDraft.stage = 'preview';
  save(); render();
  document.getElementById('trade-post-preview')?.focus();
}
function editTradeShare() {
  if (route !== 'sharetrade' || !shareOrderForDraft()) return;
  S.tradeShareDraft.stage='edit';
  save(); render();
  document.getElementById('trade-rationale')?.focus();
}
function cancelTradeShare() {
  const order=shareOrderForDraft();
  if (order) {
    S.tradeShareDraft=null;
    marketLastOrder=order;
    save();
    go('receipt');
  } else go('account');
}
function tradePostFields(order) {
  const bought=order.side==='Buy';
  const rationale=S.tradeShareDraft.text.trim();
  return {who:'me',kind:bought?'purchase':'sale',ticker:order.symbol,time:'now',title:(bought?'Bought ':'Sold ')+STOCKS[order.symbol].name,text:rationale,
    publisher:'Shared demo trade',source:rationale,reactions:0,comments:[],tradeOrigin:'demo-order',audience:'followers'};
}
function publishTradeShare() {
  const order=shareOrderForDraft();
  if (route!=='sharetrade'||!order||S.tradeShareDraft.stage!=='preview'||!S.tradeShareDraft.text.trim()) return;
  const existing=sharedTradePost(order);
  if (existing) { openPost(existing.id);return; }
  const post={...tradePostFields(order),id:'trade-'+crypto.randomUUID(),sharedAt:Date.now()};
  S.posts.unshift(post);
  order.sharedPostId=post.id;
  S.tradeShareDraft=null;
  save();
  openPost(post.id);
  toast('Shared with followers in this demo');
}
function tradeShareScreen() {
  const order=shareOrderForDraft();
  if (!order) return '<section class="panel"><h1>Share a trade</h1><p class="txt">Open a filled order in the current account to share it.</p><button class="btn" onclick="go(\'account\')">View account</button></section>';
  const existing=sharedTradePost(order);
  if(existing)return '<section class="panel"><h1>Trade already shared</h1><button class="btn" onclick="openPost(\''+esc(existing.id)+'\')">View shared post</button></section>';
  const draft=S.tradeShareDraft;
  const post=tradePostFields(order);
  const title=esc(post.title),code=esc(marketCode(order.symbol));
  const keep='<button type="button" class="chip" onclick="cancelTradeShare()">Keep private</button>';
  const stock='<span class="asset-tag">'+code+'</span>';
  const person=people.me[0];
  if(draft.stage==='preview')return '<section class="socialhead"><h1>Preview post</h1></section><article class="feedcard" id="trade-post-preview" tabindex="-1"><div class="cardtop"><div class="author">'+avatar('me')+'<span><strong>'+esc(person)+'</strong><small>Followers · now</small></span></div>'+stock+'</div><div class="eyeline">Shared demo trade</div><h2 class="feedtitle">'+title+'</h2><p class="txt" style="white-space:pre-wrap">'+esc(post.text)+'</p></article><p class="muted">This post will appear in your followers’ feed in this demo.</p><div class="actions"><button class="btn" onclick="publishTradeShare()">Publish to followers</button><button class="chip" onclick="editTradeShare()">Edit</button>'+keep+'</div>';
  return '<section class="socialhead"><h1>Share a trade</h1></section><form class="panel" onsubmit="previewTradeShare(event)"><div class="row"><strong>'+title+'</strong>'+stock+'</div><p class="muted">Your followers will see your name, trade direction, ticker and what you write.</p><div class="sp"><label for="trade-rationale">Why did you make this trade?</label><textarea id="trade-rationale" rows="5" maxlength="600" required oninput="changeTradeRationale(this.value)" placeholder="What informed your decision?">'+esc(draft.text)+'</textarea></div><div class="actions"><button type="submit" id="trade-preview-button" class="btn" '+(draft.text.trim()?'':'disabled')+'>Preview post</button>'+keep+'</div></form>';
}
function tradeShareOwnControl(post) {
  if (post?.who !== 'me' || post?.tradeOrigin !== 'demo-order' || !S.posts.includes(post)) return '';
  return '<div class="sp"><button type="button" class="chip" onclick="promptTradeWithdrawal(this)">Withdraw post</button></div>';
}
function promptTradeWithdrawal(button) {
  const own=S.posts.find(p=>p.id===pid&&p.who==='me'&&p.tradeOrigin==='demo-order');
  if (!own) return;
  button.parentElement.innerHTML='<p class="txt">Remove this trade post from your profile and followers’ feeds?</p><div class="actions"><button class="btn" type="button" id="trade-withdraw-confirm" onclick="withdrawTradePost()">Withdraw post</button><button type="button" class="chip" onclick="render()">Keep post</button></div>';
  document.getElementById('trade-withdraw-confirm')?.focus();
}
function withdrawTradePost() {
  const own=S.posts.find(p=>p.id===pid&&p.who==='me'&&p.tradeOrigin==='demo-order');
  if (!own||!document.getElementById('trade-withdraw-confirm')) return;
  S.posts=S.posts.filter(p=>p!==own);
  for (const field of ['likes','bookmarks']) if(Array.isArray(S[field])) S[field]=S[field].filter(id=>id!==own.id);
  if(S.replies)delete S.replies[own.id];
  const accounts=[S,...Object.values(S.accountBook||{})];
  for (const account of accounts) {
    for (const order of account.orders||[]) if(order.sharedPostId===own.id) delete order.sharedPostId;
  }
  save();openProfile('me');toast('Trade post withdrawn');
}
