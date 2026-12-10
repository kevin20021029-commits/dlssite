function openTickerComposer(id) {
  if (!Object.hasOwn(STOCKS, id)) return;
  go('compose',true,id);
  document.getElementById('asset').value = id;
  document.getElementById('headline').focus();
}

function quoteDiscussionPosts(id) {
  return news().filter(post => post.ticker === id);
}

function quoteDiscussion(id) {
  const stock = STOCKS[id];
  if (!stock) return '';
  const posts = quoteDiscussionPosts(id);
  const threads = posts.map(post => {
    const replies = [...post.comments, ...added(post.id)];
    const latest = replies.at(-1);
    const openStory = esc('openPost(' + JSON.stringify(post.id) + ')');
    const openDiscussion = esc('openPost(' + JSON.stringify(post.id) + ', "discussion")');
    const kind = post.kind === 'purchase' || post.kind === 'sale' ?
      (post.tradeOrigin === 'demo-order' ? 'Shared demo trade' : 'Self-reported trade') : post.publisher;
    const byline = [kind, post.audience === 'followers' ? 'Followers only' : '', postTime(post)].filter(Boolean).join(' · ');
    const previewId = 'qc-reply-' + encodeURIComponent(post.id);
    const preview = latest ? `<span id="${esc(previewId)}" class="qc-reply"><strong>${esc(latest[0] === 'me' ? 'You' : people[latest[0]][0])}</strong> ${esc(latest[1])}</span>` : '';
    const count = replies.length ? replies.length + (replies.length === 1 ? ' reply' : ' replies') : 'Be the first to reply';
    return `<article class="qc-thread">
      <div class="qc-byline">${by(post.who,byline)}</div>
      <h3 class="qc-title"><button type="button" onclick="${openStory}">${esc(post.title)}</button></h3>
      <p class="qc-text">${esc(post.text)}</p>
      <button type="button" class="qc-discuss" onclick="${openDiscussion}" aria-label="${esc('Open discussion on ' + post.title + ', ' + count)}" ${latest ? 'aria-describedby="' + esc(previewId) + '"' : ''}>
        ${preview}<span class="qc-count">${ic('comment')}${count}</span>
      </button>
    </article>`;
  }).join('');
  return `<section class="qc-community" aria-labelledby="quote-community-title">
    <div class="qc-header"><h2 id="quote-community-title">Investor discussion</h2><div class="qc-header-actions">
      ${posts.length ? `<button type="button" class="qc-ask" ${agentAskAttributes('about these discussions')} onclick="${esc('agentAskQuoteDiscussion(' + JSON.stringify(id) + ',this)')}">${ic('arti')}${agentAskText()}</button>` : ''}
      <button type="button" class="qc-compose" onclick="${esc('openTickerComposer(' + JSON.stringify(id) + ')')}" aria-label="${esc('Write a post about ' + stock.name)}">${ic('pen')} Write a post</button>
    </div></div>
    ${threads || '<p class="qc-empty">No posts about ' + esc(stock.name) + ' in your feed yet.</p>'}
  </section>`;
}
