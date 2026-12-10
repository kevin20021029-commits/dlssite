(() => {
  'use strict';

  const articles = [
    {id:'byd', topic:'BYD’s European expansion', author:'Mei Chan', initials:'MC', tone:'sage', time:'12m', title:'What would make BYD’s Europe plans real?',
      body:'I’m watching for a signed agreement, an investment amount and a production timetable. Which piece of evidence would change your view first?',
      cover:'byd', source:'Neuralfin Research', headline:'BYD’s Europe expansion: key facts', ticker:'01211.HK', category:'Research', likes:24,
      note:'The sample research note describes a potential French manufacturing site. It gives no signed agreement, investment amount or production date.',
      replies:[['Alex Wong','I’d start with the investment amount. It gives us something measurable.'],['Sofia Lau','A site announcement and the first production date can be a long way apart.'],['Leo Ng','I’ve added the next filing to my reading list.']]},
    {id:'tencent', topic:'Tencent’s gaming earnings', author:'Alex Wong', initials:'AW', tone:'lilac', time:'42m', title:'What will you look for in Tencent’s next earnings?',
      body:'I’m comparing repeat spending in existing games with revenue from new titles. Both can lift sales, but they tell different stories about player loyalty.',
      category:'Investor notes', ticker:'00700.HK', likes:17, cover:'games', source:'Alex’s notebook', headline:'Tencent’s results checklist',
      note:'Alex’s checklist tracks returning players, in-game spending and the mix of old and new titles. These are questions for the next release.',
      replies:[['Mei Chan','Repeat spending is my first stop. Then I look at the release calendar.']]},
    {id:'waymo', topic:'Waymo’s robotaxi economics', author:'JurnWall', initials:'JW', tone:'sand', time:'1h', title:'What can one city tell us about robotaxi economics?',
      body:'Before comparing fleets, I’d like to see trips per vehicle, paid utilisation and cost per mile for the same city.',
      category:'Research', ticker:'GOOGL', likes:19, cover:'waymo', source:'JurnWall', headline:'Waymo’s rollout, city by city',
      note:'The sample article flags rollout challenges. It supplies no city-level margins or cost-per-ride figures.',
      replies:[['Sofia Lau','Paid miles divided by total miles would be a useful starting point.']]},
    {id:'dividend', topic:'dividend dates', author:'Sofia Lau', initials:'SL', tone:'rose', time:'2h', title:'My checklist before an ex-dividend date',
      body:'I put the ex-date, record date and payment date on one line before looking at the yield. They answer three different questions.',
      category:'Investor notes', ticker:'00941.HK', likes:11, cover:'calendar', source:'Sofia’s notebook', headline:'Reading a dividend calendar',
      note:'Sofia distinguishes when a share trades without the dividend, when the register is checked and when the payment is made.',
      replies:[]}
  ];
  const variants = {
    like:'<path d="M20.8 4.7a5.3 5.3 0 0 0-7.5 0L12 6l-1.3-1.3a5.3 5.3 0 0 0-7.5 7.5L12 21l8.8-8.8a5.3 5.3 0 0 0 0-7.5Z"/>',
    comment:'<path d="M20.5 11a8 8 0 0 1-8.5 8H9l-5.5 2 1.4-4.3A7.4 7.4 0 0 1 3.5 11a8.5 8.5 0 0 1 17 0Z"/>',
    write:'<path d="M13 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V11M10 14l1-4L18.5 2.5l3 3L14 13z"/>',
    save:'<path d="M6 3h12v18l-6-4-6 4z"/>',back:'<path d="m15 5-7 7 7 7"/>',
    note:'<path d="M6 3h9l3 3v15H6zM14 3v4h4M9 12h6m-6 4h5"/>'
  };
  const icon = name => '<svg class="ss-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+variants[name]+'</svg>';
  const esc = str => Sean.esc(String(str ?? ''));
  const app = () => {
    if (!Sean.state.social) Sean.state.social={feed:'following',view:'feed',filter:'All',likes:{},saved:{},follows:{},posts:[],comments:[],drafts:{},reads:{}};
    Sean.state.social.reads ||= {};
    return Sean.state.social;
  };
  const uid = () => typeof crypto!=='undefined' && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36)+Math.random().toString(36).slice(2,8);
  const allPosts = () => [...app().posts,...articles];
  const get = id => allPosts().find(p=>p.id===id);
  const authorName = () => Sean.state.profile?.name || Sean.state.profile?.handle || 'You';
  const initial = name => [...name.trim().split(/\s+/).filter(Boolean).slice(0,2)].map(word=>[...word][0]).join('').toUpperCase()||'Y';
  const agent = () => Sean.name();
  const commentsFor = post => [
    ...(post.replies||[]).map(([author,text])=>({author,text})),
    ...app().comments.filter(c=>c.postId===post.id)
  ];
  function change(patch) {Object.assign(app(),patch); Sean.save(); Sean.render();}
  function button(action,label,extra='',visible=esc(label)) {
    return '<button type="button" data-act="social-'+action+'" aria-label="'+esc(label)+'" '+extra+'>'+visible+'</button>';
  }
  const idAttr = id => 'data-id="'+esc(id)+'"';
  const marks = (css,pressed) => 'class="'+css+'" aria-pressed="'+String(pressed)+'"';
  function avatar(post) {
    const portrait = post.mine ? '' : ({'Mei Chan':'sean-mei.webp','Alex Wong':'sean-alex.webp'})[post.author];
    if(portrait)return '<img class="ss-avatar" src="'+portrait+'" alt="">';
    const tone = ['sage','lilac','sand','rose'].includes(post.tone)?post.tone:'self';
    return '<span class="ss-avatar ss-'+tone+'" aria-hidden="true">'+esc(post.initials||initial(post.author))+'</span>';
  }
  function art(post,full=false) {
    if(post.cover==='byd'&&!full)return '<span class="ss-art ss-factory"><img src="sean-byd-factory.webp" alt="Car on a factory assembly line"></span>';
    if (post.cover==='byd'||post.cover==='waymo') return '<span class="ss-art ss-photo ss-photo-'+post.cover+(full?' ss-cover':'')+'"><img src="'+post.cover+'.webp" alt="'+(post.cover==='byd'?'Neuralfin Research cover on BYD’s potential site in France':'JurnWall cover about Waymo’s rollout')+'"></span>';
    if(post.cover==='games')return '<span class="ss-art ss-print ss-games"><span class="ss-print-top">Earnings notebook</span><b>Gaming</b><span class="ss-spot">00700.HK</span></span>';
    if(post.cover==='calendar')return '<span class="ss-art ss-print ss-calendar"><span class="ss-print-top">Field notes</span><b>Dividend<br>calendar</b><span class="ss-spot">00941.HK</span></span>';
    return '<span class="ss-art ss-authored">'+icon('note')+'<span>Community post</span></span>';
  }
  function reference(post) {
    if(!post.source)return '';
    return button('source','Read '+post.headline,idAttr(post.id)+' class="ss-source"',
      art(post)+'<span><small>'+esc(post.source)+'</small><strong>'+esc(post.headline)+'</strong></span>');
  }
  function actions(post) {
    const id=idAttr(post.id), loved=!!app().likes[post.id], saved=!!app().saved[post.id], n=commentsFor(post).length;
    return '<div class="ss-actions">'+
    button('thread','Read '+n+(n===1?' reply to ':' replies to ')+post.title,id+' class="ss-secondary"',icon('comment')+'<span>'+n+' '+(n===1?'reply':'replies')+'</span>')+
    button('ask','Ask '+agent()+' about '+post.title,id+' class="ss-ask"','<img src="logo.webp" alt=""><span>Ask '+esc(agent())+'</span>')+
    '<span class="ss-spacer"></span>'+button('like',(loved?'Unlike ':'Like ')+post.title,id+' '+marks('ss-secondary ss-like',loved),icon('like')+'<span>'+((post.likes||0)+(loved?1:0))+'</span>')+
    button('save',(saved?'Unsave ':'Save ')+post.title,id+' '+marks('ss-secondary ss-bookmark',saved),icon('save'))+'</div>';
  }
  function byline(post){return '<div class="ss-byline">'+avatar(post)+'<strong>'+esc(post.author)+'</strong><span>· '+esc(post.time||'Just now')+'</span></div>'}
  function feedPost(post){return '<article class="ss-post">'+byline(post)+
    button('thread','Open '+post.title,idAttr(post.id)+' class="ss-headline"',esc(post.title))+
    (post.source?reference(post):'<p class="ss-excerpt">'+esc(post.body)+'</p>')+actions(post)+'</article>'}
  function discoverPost(post){
    const loved=!!app().likes[post.id];
    return '<article class="ss-discover-card">'+button('thread','Open '+post.title,idAttr(post.id)+' class="ss-card-open"',
      art(post,true)+'<strong>'+esc(post.title)+'</strong>')+'<div class="ss-card-meta"><span>'+esc(post.author)+'</span>'+
      button('like',(loved?'Unlike ':'Like ')+post.title,idAttr(post.id)+' '+marks('ss-secondary ss-like',loved),icon('like')+'<span>'+((post.likes||0)+(loved?1:0))+'</span>')+'</div></article>';
  }
  function feed(){
    const state=app(),discover=state.feed==='discover';
    const nav='<div class="ss-tabs" role="group" aria-label="Community feed">'+
      ['following','discover'].map(key=>button('feed',key==='following'?'Following':'Discover',idAttr(key)+' '+marks('ss-tab',state.feed===key))).join('')+
      '<span class="ss-spacer"></span>'+button('write','Write a post','class="ss-write"',icon('write'))+'</div>';
    if(discover){
      const chips='<div class="ss-chips" aria-label="Discover filters">'+['All','Research','Investor notes'].map(f=>button('filter',f,idAttr(f)+' '+marks('ss-chip',state.filter===f))).join('')+'</div>';
      const visible=allPosts().filter(p=>state.filter==='All'||p.category===state.filter);
      return nav+chips+'<div class="ss-discover-grid">'+visible.map(discoverPost).join('')+'</div>';
    }
    const followNames=Object.keys(state.follows).filter(k=>state.follows[k]);
    const following=allPosts().filter(p=>p.mine||!followNames.length||state.follows[p.author]);
    return nav+following.map(feedPost).join('');
  }
  function back(label='Back to feed') {return button('back',label,'class="ss-back"',icon('back')+esc(label))}
  function thread(post) {
    const on=!!app().follows[post.author], follows=post.mine?'':button('follow',(on?'Following ':'Follow ')+post.author,idAttr(post.id)+' '+marks('ss-follow',on),on?'Following':'+ Follow');
    const comments=commentsFor(post),replyButton=button('comment','Write a comment',idAttr(post.id)+' class="ss-button"',icon('comment')+' Write a comment');
    return back()+'<article class="ss-thread"><div class="ss-row">'+byline(post)+follows+'</div><h2>'+esc(post.title)+'</h2>'+
      '<p>'+esc(post.body)+'</p>'+reference(post)+actions(post)+'<div class="ss-replies-heading"><h3>Discussion <span>'+comments.length+'</span></h3>'+replyButton+'</div>'+
      (comments.length?comments.map(c=>'<div class="ss-reply"><strong>'+esc(c.author)+'</strong><p>'+esc(c.text)+'</p></div>').join(''):'<p class="ss-muted">Start the discussion.</p>')+'</article>';
  }
  function source(post){
    return back('Back to discussion')+'<article class="ss-reading"><div class="ss-source-by">'+esc(post.source)+' · Sample coverage</div><h2>'+esc(post.headline)+'</h2><p>'+esc(post.note)+'</p>'+
      button('ask','Ask '+agent()+' about this source',idAttr(post.id)+' class="ss-button ss-ask"','<img src="logo.webp" alt=""> Ask '+esc(agent()))+'</article>';
  }
  function draftKey(type,id){return type==='post'?'post':'comment:'+id}
  function editor(type,post){
    const reply=type==='comment',key=draftKey(type,post?.id);
    const old=app().drafts[key]||{};
    return back(reply?'Back to discussion':'Back to feed')+'<form class="ss-editor" data-form="social-publish" data-mode="'+type+'" '+idAttr(post?.id||'')+'><h2>'+(reply?'Write a comment':'Write a post')+'</h2>'+
      (reply?'<blockquote>'+esc(post.title)+'</blockquote>':'<label>Title<input name="title" maxlength="100" required data-social-draft placeholder="Give your post a title" value="'+esc(old.title||'')+'"></label>')+
      '<label>'+(reply?'Your comment':'Your post')+'<textarea name="text" maxlength="'+(reply?600:1600)+'" required data-social-draft placeholder="'+(reply?'Join the discussion…':'Share your thinking…')+'">'+esc(old.text||'')+'</textarea></label>'+
      '<div class="ss-form-foot"><span>Posting as '+esc(authorName())+'</span><button class="ss-publish" type="submit">'+(reply?'Post comment':'Publish post')+'</button></div></form>';
  }
  function render(){
    const state=app(), post=get(state.selected);
    let body='';
    if(state.view==='thread'&&post)body=thread(post);
    else if(state.view==='source'&&post?.source)body=source(post);
    else if(state.view==='comment'&&post&&Sean.state.profile)body=editor('comment',post);
    else if(state.view==='post'&&Sean.state.profile)body=editor('post');
    else body=feed();
    return '<section class="ss-community" aria-label="Community">'+body+'</section>';
  }
  function gated(intent) {
    if(Sean.auth('social',intent)) resume(intent);
  }
  function openPost(id) {
    const post=get(id);
    if(!post)return false;
    const state=app();state.view='thread';state.selected=id;
    if(Sean.state.profile&&!post.mine)state.reads[id]=true;
    Sean.save();
    if(Sean.state.tab!=='home')Sean.go('home');else Sean.render();
    return true;
  }
  function resume(intent) {
    if(!intent?.kind?.startsWith('social-')||!Sean.state.profile)return false;
    const type=intent.kind.slice(7),state=app(),post=get(intent.id);
    if(type!=='post'&&!post)return false;
    if(type==='like'||type==='save'||type==='follow'){
      const target=type==='like'?state.likes:type==='save'?state.saved:state.follows;
      const id=type==='follow'?post.author:post.id;
      if(intent.enabled)target[id]=true;else delete target[id];
    } else if(type==='comment'||type==='post'){
      state.view=type;state.selected=post?.id||'';
    } else return false;
    Sean.save();
    if(Sean.state.tab!=='home')Sean.go('home');else Sean.render();
    if(type==='like')Sean.toast(intent.enabled?'Post liked.':'Like removed.');
    if(type==='save')Sean.toast(intent.enabled?'Post saved.':'Post removed from Saved.');
    if(type==='follow')Sean.toast(intent.enabled?'Following '+post.author+'.':'Unfollowed '+post.author+'.');
    return true;
  }
  function act(action,el){
    if(!action.startsWith('social-'))return false;
    const type=action.slice(7), id=el.dataset.id||'',post=get(id),state=app();
    if(type==='feed')change({feed:id==='discover'?'discover':'following',view:'feed'});
    else if(type==='filter'&&['All','Research','Investor notes'].includes(id))change({filter:id});
    else if(type==='thread'&&post)openPost(id);
    else if(type==='source'&&post?.source){
      if(Sean.state.profile&&!post.mine)state.reads[id]=true;
      change({selected:id,view:'source'});
    }
    else if(type==='back')change({view:['source','comment'].includes(state.view)?'thread':'feed'});
    else if(type==='ask'&&post)Sean.openAgent('Summarize this post.',{kind:'post',id,title:post.title});
    else if(type==='write')gated({kind:'social-post',label:'write a post'});
    else if(type==='comment'&&post)gated({kind:'social-comment',id,label:'comment on “'+post.title+'”'});
    else if(type==='like'&&post)gated({kind:'social-like',id,enabled:!state.likes[id],label:'like '+post.author+'’s post'});
    else if(type==='save'&&post)gated({kind:'social-save',id,enabled:!state.saved[id],label:'save '+post.author+'’s post'});
    else if(type==='follow'&&post&&!post.mine)gated({kind:'social-follow',id,enabled:!state.follows[post.author],label:'follow '+post.author});
    return true;
  }
  function submit(action,form){
    if(action!=='social-publish')return false;
    const state=app(),type=form.dataset.mode,id=form.dataset.id,reply=type==='comment',post=get(id);
    if(!['comment','post'].includes(type)||state.view!==type||(reply&&(!post||state.selected!==id)))return true;
    const values=new FormData(form),text=String(values.get('text')||'').trim().slice(0,reply?600:1600),title=String(values.get('title')||'').trim().slice(0,100);
    if(!text||(!reply&&!title)){Sean.toast(reply?'Enter a comment first.':'Add a title and some text.');return true}
    if(!Sean.state.profile){gated({kind:'social-'+type,id,label:reply?'comment on this post':'publish your post'});return true}
    const author=authorName();
    if(reply)state.comments.push({id:uid(),postId:id,text,author});
    else{const owned={id:'post-'+uid(),author,initials:initial(author),title,body:text,mine:true,time:'Just now',category:'Investor notes',likes:0,replies:[]};
      state.posts.unshift(owned);state.selected=owned.id}
    delete state.drafts[draftKey(type,id)];state.view='thread';Sean.save();Sean.render();Sean.toast(reply?'Comment posted.':'Post published.');return true;
  }
  document.addEventListener('input',event=>{
    const field=event.target;if(!field.matches?.('[data-social-draft]'))return;
    const form=field.closest('form[data-form="social-publish"]');if(!form)return;
    const drafts=app().drafts,key=draftKey(form.dataset.mode,form.dataset.id);
    drafts[key]={...(drafts[key]||{}),[field.name]:field.value.slice(0,field.maxLength)};Sean.save();
  });
  function ask(text,context){
    const post=context?.kind==='post'&&get(context.id);
    if(!post)return '';
    if(!post.note)return post.author+' wrote “'+post.title+'”. '+post.body;
    return post.note+' '+post.author+' asks: “'+post.title+'”';
  }
  function activity(){
    const s=app();return {posts:s.posts.length,comments:s.comments.length,likes:Object.keys(s.likes).length,saved:Object.keys(s.saved).length,read:Object.keys(s.reads).length};
  }
  function readingSummary(){
    if(!Sean.state.profile)return 'You can browse the community as a guest. A profile lets you keep your reading history.';
    const reads=app().reads, seen=allPosts().filter(p=>!p.mine&&reads[p.id]);
    if(!seen.length)return 'You haven’t opened any community posts with this profile yet. Open a post in Following or Discover to start your reading history.';
    const topics=[...new Set(seen.map(p=>p.topic||p.title))];
    return 'You’ve opened '+seen.length+' distinct community '+(seen.length===1?'post':'posts')+'. Your reading has covered '+new Intl.ListFormat('en',{type:'conjunction'}).format(topics)+'.';
  }
  function savedSummary(){
    if(!Sean.state.profile)return 'A profile lets you save posts and see them together in Account.';
    const saved=Object.keys(app().saved).reverse().filter(id=>app().saved[id]).map(get).filter(Boolean);
    if(!saved.length)return 'Your saved list is empty. Tap the bookmark on a community post to keep it in Account.';
    const titles=saved.slice(0,3).map(p=>'“'+p.title+'”');
    return 'You have '+saved.length+' saved '+(saved.length===1?'post':'posts')+'. '+new Intl.ListFormat('en',{type:'conjunction'}).format(titles)+(saved.length>3?' are among them.':'');
  }
  function activityHTML(){
    const s=app(), entries=[...s.posts.map(p=>[p.id,'Your post',p.title]),...s.comments.map(c=>[c.postId,'Your comment',c.text]),...Object.keys(s.saved).map(id=>[id,'Saved',get(id)?.title])].filter(e=>e[2]);
    return '<div class="ss-activity">'+(entries.length?entries.map(([id,label,text])=>button('thread','Open '+label,idAttr(id)+' class="ss-activity-item"','<small>'+esc(label)+'</small><strong>'+esc(text)+'</strong>')).join(''):'<p class="ss-muted">Your posts, comments and saved research appear here.</p>')+'</div>';
  }
  window.SeanSocial={render,act,submit,resume,ask,openPost,activity,activityHTML,readingSummary,savedSummary};
})();
