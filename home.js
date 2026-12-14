(() => {
  const articles = {
    byd: {
      title: "The next chapter for China’s EV makers",
      category: "Autos", label: "Field notes", name: "Mei Chan", avatar: "sean-mei.webp", time: "4 min read",
      ticker: "01211", company: "BYD", intro: "A carmaker can ship a car overseas long before it can build one there. Which milestones tell investors the difference?",
      paragraphs: [
        "On the dock, the distinction is easy to miss. An export shipment can put cars in European showrooms. Building a local factory involves a different set of decisions about land, suppliers and capital.",
        "When I read a report about a possible new plant, I look for three things in the company’s own disclosures: a signed site agreement, an approved capital budget and a production timetable. A site visit is an interesting lead. Each of those milestones gives the story more substance.",
        "What would you want to see before counting overseas production in your own estimates?"
      ],
      comments: [["Alex Wong","The capital budget would be my starting point."],["Iris Lam","I’d follow local supplier announcements as well."]]
    },
    dl: {
      title: "What I look for in a DL Holdings filing",
      category: "Financials", label: "Company notes", name: "Alex Wong", avatar: "sean-alex.webp", time: "3 min read",
      ticker: "01709", company: "DL Holdings", intro: "A checklist for reading 01709.HK disclosures, from cash flow to the terms behind a headline.",
      paragraphs: ["I start with the original filing. The announcement date, transaction terms and conditions tell me which parts of a headline have actually happened.","My next stop is cash flow. I compare the amount actually paid with the amount still contingent on a future event. A discussion with another reader often turns up a footnote I missed."],
      comments: [["Mei Chan","Useful distinction between an agreement and a completed transaction."]]
    },
    tencent: {
      title: "The questions I’d take to Tencent’s next earnings call",
      category: "Technology", label: "Earnings notebook", name: "Iris Lam", avatar: "", time: "3 min read",
      ticker: "00700", company: "Tencent", intro: "Where would better disclosure help you understand the business?",
      paragraphs: ["I separate my questions into revenue, margins and reinvestment. A change in operating margin can mean different things depending on where the company is spending.","For the next call I’d like to hear how management weighs infrastructure spending against product development. Which question is at the top of your list?"],
      comments: [["Alex Wong","How should we think about the timing of infrastructure investment?"]]
    },
    tape: {
      title: "How to read a thin order book",
      category: "Market structure", label: "Audio notebook", name: "Mei Chan", avatar: "sean-mei.webp", time: "Episode transcript",
      ticker: "", company: "", intro: "Mei and Alex unpack the gap between a displayed price and the price at which an order can fill.",
      paragraphs: ["Mei — I can see a bid and an ask. What else should I look at?","Alex — Look at the quantity available at each price. The best ask might only cover a fraction of the order you have in mind.","Mei — That is where looking at several levels can help. A limit order lets you specify a price, although it might never fill."],
      comments: []
    }
  };
  const followingPosts = {
    "factory-floor": {
      title:"What I’d ask on a factory visit", name:"Mei Chan", avatar:"sean-mei.webp",
      label:"Field notes", category:"Autos", time:"2 min read", ticker:"01211", company:"BYD",
      theme:"ev", photo:"sean-byd-factory.webp",
      intro:"If I had five minutes with a plant manager, I’d ask about the bottleneck on an ordinary shift.",
      paragraphs:["A line can look busy on a tour. I’d ask how many cars reach final inspection, how many return for rework and whether those figures change on the night shift.","What would you ask to get past the headline capacity number?"],
      comments:[["Alex Wong","I’d ask whether they count production before or after final inspection."]]
    },
    "cash-terms": {
      title:"What counts as cash paid?", name:"Alex Wong", avatar:"sean-alex.webp",
      label:"Company notes", category:"Financials", time:"3 min read", ticker:"01709", company:"DL Holdings", theme:"ledger",
      intro:"I keep two columns beside a deal announcement. One records cash already paid. The other records payments that still depend on future events.",
      paragraphs:["A deposit, a completion payment and an earn-out can appear together in the headline price. Splitting them up makes it easier to see what the buyer has committed today.","When I come back to a filing, I check the payment dates against the latest cash-flow statement."],
      comments:[["Mei Chan","That would make the next announcement much easier to compare."]]
    },
    "opening-auction": {
      title:"The first print of the day", name:"Mei Chan", avatar:"sean-mei.webp",
      label:"Audio notebook", category:"Market structure", time:"Episode transcript", ticker:"", company:"", theme:"audio",
      intro:"Mei and Alex compare the opening auction with the first few minutes of continuous trading.",
      paragraphs:["Mei — I like to write down the first traded price alongside the quantity. One without the other leaves a lot out.","Alex — And a single print is just one observation. I’d want to see where the next trades take place before calling that price representative."],
      comments:[]
    },
    "capex-notebook": {
      title:"Where did the cash for servers go?", name:"Alex Wong", avatar:"sean-alex.webp",
      label:"Filing notebook", category:"Technology", time:"2 min read", ticker:"00700", company:"Tencent", theme:"tech",
      intro:"When a company discusses spending on servers, I look in two places before I try to understand its margins.",
      paragraphs:["The cash-flow statement can show when equipment purchases consumed cash. The income statement can spread part of that cost over the equipment’s useful life.","That difference in timing is a question to take to an earnings call, especially when several years of spending overlap."],
      comments:[["Iris Lam","Useful distinction. I’d also check what management says about utilisation."]]
    },
    "games-calendar": {
      title:"My questions for a game launch", name:"Iris Lam", avatar:"",
      label:"Earnings notebook", category:"Technology", time:"3 min read", ticker:"00700", company:"Tencent", theme:"tech",
      intro:"Launch-week attention is easy to see. The question I’d ask later is whether players come back.",
      paragraphs:["For my notebook, I split launch questions into early reach, repeat play and paying players. Each asks for a different piece of evidence.","I’d be interested in which measures management discloses consistently from one release to the next."],
      comments:[["Mei Chan","I’d come back to that list a month after launch."]]
    }
  };
  const creators=[["Mei Chan","sean-mei.webp","Autos and industry"],["Alex Wong","sean-alex.webp","Company filings"],["Iris Lam","","Technology"]];
  const sampleFollows=["Mei Chan","Alex Wong"];
  const paths = {
    feather: '<path d="m5 19 13-13M14 6l4-3 3 3-3 4M14 6l4 4-10 10-5 1 1-5Z"/>',
    heart: '<path d="M20 5c-2-2-6-2-8 2-2-4-6-4-8-2-3 3-2 6 1 9l7 7 7-7c3-3 4-6 1-9Z"/>',
    comment: '<path d="M20 16a7 7 0 0 0 1-4c0-5-4-8-9-8s-9 3-9 8c0 2 1 4 3 6l-1 3 5-2h2c3 0 6-1 8-3Z"/>',
    bookmark: '<path d="M6 4h12v17l-6-4-6 4z"/>',
    gift: '<rect x="3" y="9" width="18" height="4" rx="1"/><path d="M5 13v8h14v-8M12 9v12M12 9C3 10 5 1 9 4c2 1 3 5 3 5Zm0 0c9 1 7-8 3-5-2 1-3 5-3 5Z"/>',
    chevron: '<path d="m9 5 7 7-7 7"/>',
    back: '<path d="m15 5-7 7 7 7"/>',
    headphones: '<path d="M4 14V12a8 8 0 0 1 16 0v2"/><rect x="3" y="12" width="5" height="8" rx="2"/><rect x="16" y="12" width="5" height="8" rx="2"/>',
    check: '<path d="m4 12 5 5L20 6"/>',
    quote: '<path d="M3 19h18M4 15l5-5 4 3 7-8"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>'
  };
  const ico = (name,size=17) => '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>';
  const safe = value => esc(String(value ?? ""));
  let pending = null;
  const storeSocial = () => {
    if (!S.social) S.social = {liked:[], saved:[], followed:mode==="limited" && S.stage==="funded" && S.profile ? [...sampleFollows] : [], replies:[], posts:[]};
    return S.social;
  };
  function avatar(person,src) {
    return src ? '<img src="assets/'+src+'" class="nf-avatar" alt="">' : '<span class="nf-avatar nf-initial">'+safe((person||"U").substring(0,1))+'</span>';
  }
  function getStory(id) {
    const post = storeSocial().posts.find(p=>p.id===id);
    if (post) return {title:post.title,category:"Community",label:"Reader post",name:post.name,avatar:"",time:"Just posted",ticker:"",company:"",intro:post.body,paragraphs:[],comments:[]};
    return articles[id] || followingPosts[id];
  }
  function cover(id) {
    if (id==="byd") return '<div class="nf-cover ev"><img src="assets/harbour-ev.webp" alt="Electric vehicle at a shipping terminal"></div>';
    if (id==="dl") return '<div class="nf-cover holdings"><span>Company notebook</span><b>01709<span>.HK</span></b><svg aria-hidden="true" viewBox="0 0 400 90" preserveAspectRatio="none"><path d="m0 84 28-7 19-15 16 2 15-7 16 9 21-16 19 10 20-9 18 3 20-14 18 6 16-14 19 6 16-20 13 4 18-8 13 6 15-10 17 2 20-13 21 5 17-10"/></svg></div>';
    if (id==="tencent") return '<div class="nf-cover tech"><span>Earnings notebook</span><b>700<span>.HK</span></b></div>';
    if (id==="tape") return '<div class="nf-cover pod"><span>Audio notebook</span><b>'+ico("headphones",32)+' On the Tape</b><div class="nf-wave">'+Array.from({length:44},(_,i)=>'<i style="--v:'+(18+Math.abs(Math.sin(i*1.9)*Math.cos(i*.32))*76)+'%"></i>').join("")+'</div></div>';
    return '';
  }
  function count(id) { return (getStory(id)?.comments.length || 0)+storeSocial().replies.filter(r=>r.id===id).length; }
  function storyCard(id) {
    const a=getStory(id); if (!a) return "";
    return '<button class="nf-storycard" onclick="go(\'post\',\''+id+'\')">'+cover(id)+'<div class="nf-cardbody"><span class="nf-kicker">'+safe(a.category)+'</span><h3>'+safe(a.title)+'</h3><div class="nf-byline">'+avatar(a.name,a.avatar)+'<span>'+safe(a.name)+'</span><small>'+ico("comment",14)+' '+count(id)+'</small></div></div></button>';
  }
  function discoveryTile(id) {
    const a = getStory(id);
    if (!a) return "";
    const style = a.theme || ({byd:"ev", dl:"ledger", tencent:"tech", tape:"audio"})[id] || "reader";
    const image = a.photo || (id === "byd" ? "harbour-ev.webp" : "");
    const photo = image ? '<img class="nf-tile-photo" src="assets/'+image+'" alt="">' : "";
    const badge = a.ticker ? safe(a.ticker)+".HK" : style === "audio" ? ico("headphones", 16) : ico("feather",16);
    const byline = avatar(a.name, a.avatar) + '<span>'+safe(a.name)+'</span>';
    return '<button class="nf-tile nf-tile-'+style+'" onclick="go(\'post\',\''+id+'\')">'+photo+
      '<span class="nf-tile-art" aria-hidden="true"></span><span class="nf-tile-top"><span>'+safe(a.label)+'</span><b>'+badge+'</b></span>'+
      '<h2>'+safe(a.title)+'</h2><span class="nf-tile-meta">'+byline+'<small aria-label="'+count(id)+' comments">'+ico("comment",13)+' '+count(id)+'</small></span></button>';
  }
  function discoverFeed() {
    const ids = [...storeSocial().posts.map(p=>p.id), "byd", "dl", "tape", "tencent"];
    return '<div class="nf-squarefeed" aria-label="Discover posts">'+ids.map(discoveryTile).join("")+'</div>'+campaign()+(mode==='limited' ? window.discoverPulse() : '');
  }
  function storyList(id) {
    const a=getStory(id); if(!a)return '';
    return '<button class="nf-listrow" onclick="go(\'post\',\''+id+'\')"><span><small>'+safe(a.label)+'</small><b>'+safe(a.title)+'</b><em>'+safe(a.name)+' · '+safe(a.time)+'</em></span>'+ico("chevron")+'</button>';
  }
  function head(t,sub) { return '<div class="nf-heading"><div><h1>'+t+'</h1>'+(sub?'<p>'+sub+'</p>':'')+'</div></div>'; }
  function tabs(current) {
    const compose = mode === "limited" ? "" : '<button class="nf-write" aria-label="Write a post" onclick="nfAction(\'compose\')">'+ico("feather")+'<span>Post</span></button>';
    return '<div class="nf-toolbar"><div class="nf-tabs" role="navigation" aria-label="Community feeds">'+["Discover","Following","News","Podcasts"].map(t=>'<button '+(current===t.toLowerCase()?'aria-current="page"':'')+' onclick="go(\'home\',\''+t.toLowerCase()+'\')">'+t+'</button>').join('')+'</div>'+compose+'</div>';
  }
  function campaign(){
    return '<button class="nf-offer" onclick="go(\'offer\')"><span class="nf-present">'+ico("gift",23)+'</span><span class="nf-offercopy"><b>New client welcome offer</b><small>Up to HK$2,288 when you fund and hold for two months.</small></span><strong>View offer</strong>'+ico("chevron",16)+'</button>';
  }
  function creatorList(authors) {
    return '<div class="nf-creatorlist">'+creators.map(([name,src,focus])=>'<div class="nf-creator">'+avatar(name,src)+'<div><b>'+name+'</b><small>'+focus+'</small></div><button class="nf-pill" aria-pressed="'+authors.includes(name)+'" onclick="nfAction(\'follow\',\''+name+'\')">'+(authors.includes(name)?"Following":"Follow")+'</button></div>').join("")+'</div>';
  }
  function limitedFollowing() {
    const authors=S.profile ? storeSocial().followed : sampleFollows;
    const ids=Object.keys(followingPosts).filter(id=>authors.includes(followingPosts[id].name));
    const label=!S.profile ? "Sample following feed" : authors.length+" "+(authors.length===1?"creator":"creators")+" followed";
    const controls=`<div class="nf-follow-tools"><span>${label}</span><button type="button" onclick="go('following-people')">Manage follows</button></div>`;
    return controls+(ids.length ? '<div class="nf-squarefeed" aria-label="Posts from people you follow">'+ids.map(discoveryTile).join("")+'</div>' : '<div class="nf-empty">Follow a creator to see their posts here.</div>');
  }
  function manageFollowing() {
    return `<section class="nf-view"><button class="nf-back" onclick="go('home','following')">${ico("back",14)} Following</button>`+
      head("Manage follows",S.profile?"Choose the people in your feed.":"Create a community profile when you follow someone.")+
      creatorList(storeSocial().followed)+'</section>';
  }
  function home(filter){
    const f=["following","news","podcasts"].includes(filter)?filter:"discover";
    let body="";
    if (f==="discover") body=discoverFeed();
    if (f==="following" && mode==="limited") body=limitedFollowing();
    else if (f==="following") {
      let authors=storeSocial().followed;
      let matching=Object.keys(articles).filter(k=>authors.includes(articles[k].name));
      body=head("Following",authors.length?"Recent posts from people you follow.":"Choose whose research appears in your feed.")+creatorList(authors)+ (matching.length?'<div class="nf-sectionhead"><h2>From your network</h2></div><div class="nf-cardgrid">'+matching.map(storyCard).join("")+'</div>':'');
    }
    if(f==="news")body=head("News","The stories behind the tickers.")+'<div class="nf-news">'+["byd","dl","tencent"].map(storyList).join("")+'</div>';
    if(f==="podcasts")body=head("Podcasts","Conversations from the NeuralFin community.")+'<div class="nf-cardgrid">'+storyCard("tape")+'</div>';
    return '<section class="nf-view">'+body+'</section>';
  }
  function post(id) {
    const a=getStory(id);if(!a)return home("discover");
    const s=storeSocial(),isUser=s.posts.some(p=>p.id===id);
    const replies=[...a.comments,...s.replies.filter(r=>r.id===id).map(r=>[r.name,r.message])];
    return '<article class="nf-view nf-article"><button class="nf-back" onclick="back()">'+ico("back",14)+' Back</button><div class="nf-kicker">'+safe(a.label)+' &nbsp; / &nbsp; '+safe(a.category)+'</div><h1>'+safe(a.title)+'</h1><div class="nf-articleby">'+avatar(a.name,a.avatar)+'<span><b>'+safe(a.name)+'</b><small>'+safe(a.time)+'</small></span>'+(!isUser?'<button class="nf-pill" onclick="nfAction(\'follow\',\''+a.name+'\')">'+(s.followed.includes(a.name)?"Following":"Follow")+'</button>':'')+'</div>'+cover(id)+(a.ticker?'<button class="nf-stock" onclick="go(mode===\'merged\'?\'quote\':\'handoff\',\''+a.ticker+'\')">'+ico("quote",21)+'<span><b>'+a.company+'</b><small>'+a.ticker+'.HK</small></span><strong>View stock</strong>'+ico("chevron",16)+'</button>':'')+'<p class="nf-lede">'+safe(a.intro)+'</p>'+a.paragraphs.map(p=>'<p>'+safe(p)+'</p>').join("")+'<div class="nf-actions"><button class="'+(s.liked.includes(id)?"on":"")+'" aria-pressed="'+s.liked.includes(id)+'" onclick="nfAction(\'like\',\''+id+'\')">'+ico("heart")+' '+(s.liked.includes(id)?"Liked":"Like")+'</button><button class="'+(s.saved.includes(id)?"on":"")+'" aria-pressed="'+s.saved.includes(id)+'" onclick="nfAction(\'save\',\''+id+'\')">'+ico("bookmark")+' '+(s.saved.includes(id)?"Saved":"Save")+'</button></div><section class="nf-discussion"><h2>Discussion <small>'+replies.length+'</small></h2>'+replies.map(([n,m])=>'<div class="nf-comment">'+avatar(n,n==="Mei Chan"?"sean-mei.webp":n==="Alex Wong"?"sean-alex.webp":"")+'<div><b>'+safe(n)+'</b><p>'+safe(m)+'</p></div></div>').join("")+'<form onsubmit="nfReply(event,\''+id+'\')"><label for="nf-reply">Add your comment</label><textarea id="nf-reply" name="reply" required maxlength="500" placeholder="What do you think?"></textarea><button class="nf-cta">Post comment</button></form></section></article>';
  }
  function profile(tab) {
    const s=storeSocial(),t=["replies","posts"].includes(tab)?tab:"saved",hasName=!!S.profile;
    const rows=t==="saved"?s.saved.map(storyList).join(""):t==="posts"?s.posts.map(p=>storyList(p.id)).join(""):s.replies.map(r=>'<button class="nf-listrow" onclick="go(\'post\',\''+r.id+'\')"><span><small>'+safe(getStory(r.id)?.title || "Community")+'</small><b>'+safe(r.message)+'</b></span>'+ico("chevron")+'</button>').join("");
    return '<section class="nf-view"><div class="nf-person">'+avatar(S.profile||"Guest",hasName?"jamie.webp":"")+'<div><span class="nf-kicker">Community profile</span><h1>'+safe(S.profile||"Guest reader")+'</h1></div></div>'+(hasName?'<div class="nf-metrics"><div><b>'+s.posts.length+'</b> Posts</div><div><b>'+s.followed.length+'</b> Following</div><div><b>'+s.replies.length+'</b> Comments</div></div>':'<p class="nf-sub">Create a profile to post, follow people and save research.</p><button class="nf-cta" onclick="nfAction(\'join\')">Create profile</button>')+'<div class="nf-toolbar nf-personbar"><div class="nf-tabs">'+["saved","replies","posts"].map(i=>'<button onclick="go(\'me\',\''+i+'\')" '+(t===i?'aria-current="page"':'')+'>'+({saved:"Saved posts",replies:"Comments",posts:"My posts"})[i]+'</button>').join("")+'</div></div>'+(rows||'<div class="nf-empty">'+({saved:"Posts you save will appear here.",replies:"Your comments will appear here.",posts:"Your published posts will appear here."})[t]+'</div>')+'</section>';
  }
  function join(){
    return '<section class="nf-view nf-formpage"><button class="nf-back" onclick="nfCancelJoin()">'+ico("back",14)+' Back</button>'+head("Create your community profile","Choose the name people will see on your posts and comments.")+'<form onsubmit="nfJoin(event)"><label for="nf-name">Display name</label><input id="nf-name" name="name" required minlength="1" maxlength="32" placeholder="Jamie Lee" value="Jamie Lee" autocomplete="off"><button class="nf-cta">Create demo profile</button></form><p class="nf-sub">You can open a securities account separately when you’re ready to trade.</p></section>';
  }
  function compose(){
    return '<section class="nf-view nf-formpage"><button class="nf-back" onclick="back()">'+ico("back",14)+' Back</button>'+head("Write a post","Share a question or an observation with the community.")+'<form onsubmit="nfPublish(event)"><label for="nf-title">Title</label><input id="nf-title" name="title" required maxlength="90" placeholder="What’s on your watchlist?"><label for="nf-body">Your post</label><textarea id="nf-body" name="body" required maxlength="1400" placeholder="Add your perspective…"></textarea><button class="nf-cta">Publish demo post</button></form></section>';
  }
  function applyAction(action,id,message){
    const s=storeSocial();
    if(action==="reply")s.replies.push({id,message,name:S.profile});
    else if(["like","save","follow"].includes(action)){
      const key={like:"liked",save:"saved",follow:"followed"}[action],already=s[key].includes(id);
      s[key]=already?s[key].filter(x=>x!==id):[...s[key],id];
    }
    save();
  }
  window.nfAction=(action,id="",message="")=>{
    if(!S.profile){pending={action,id,message};go("social-join");return;}
    if(action==="compose"){go("compose");return;}
    applyAction(action,id,message);reRender();if(action==="reply")showToast("Comment posted");
  };
  window.nfReply=(e,id)=>{e.preventDefault();const field=e.target.elements.reply;const message=field.value.trim();if(!message){field.focus();return;}nfAction("reply",id,message);};
  window.nfCancelJoin=()=>{pending=null;back();};
  window.nfJoin=e=>{
    e.preventDefault();const name=e.target.elements.name.value.trim();if(!name)return;
    S.profile=name;const intent=pending;pending=null;
    if(intent)applyAction(intent.action,intent.id,intent.message);else save();
    if(intent?.action==="compose")go("compose");else back();
    showToast(intent?.action==="reply"?"Profile created · comment posted":"Community profile created");
  };
  window.nfPublish=e=>{
    e.preventDefault();
    const title=e.target.elements.title.value.trim(),body=e.target.elements.body.value.trim();
    if(!title||!body)return;
    if(!S.profile){pending={action:"compose"};go("social-join");return;}
    const id="reader-"+Date.now().toString(36);storeSocial().posts.unshift({id,title,body,name:S.profile});save();go("post",id);showToast("Post published");
  };
  window.homeFeedTabs = filter => tabs(['following','news','podcasts'].includes(filter) ? filter : 'discover');
  window.homeView=(route,param="")=>route==="following-people" && mode==="limited" ? manageFollowing() : route==="post"?post(param):route==="me"?profile(param):route==="social-join"?join():route==="compose"?(S.profile?compose():join()):home(param);
})();
