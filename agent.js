// The demo account uses a local intent interpreter and the existing simulated order ticket.
const NF_AGENT_EXAMPLE='Buy me 100 shares of 1709';
const nfAgentAccount=()=>typeof currentSecuritiesAccount==='function' ? currentSecuritiesAccount() : {id:'NF-DEMO-01',name:'Jamie Lee',label:'Personal'};
function nfAvailableCash(){
  return typeof limitAvailableCash==='function'?limitAvailableCash():Number(S.cash)||0;
}
function nfAvailableShares(id){
  return typeof limitAvailableShares==='function'?limitAvailableShares(id):Number(S.holdings?.[id])||0;
}
let nfAgentClarify=null;
function nfAgentInstrument(label){
  const value=String(label).trim().toLowerCase().replace(/^(?:(?:the|some)\s+)?shares?\s+(?:(?:of|in)\s+)?/,'').replace(/\s+(?:stocks?|shares?)$/,'').replace(/^hk(?:ex)?:\s*/,'').replace(/\.hk$/,'').trim();
  return Object.keys(STOCKS).find(k=>
    k.toLowerCase()===value || STOCKS[k].name.toLowerCase()===value ||
    (/^\d+$/.test(k)&&/^\d+$/.test(value)&&Number(k)===Number(value)) ||
    ({'baba':'9988','dl':'01709','china mobile ltd':'0941','tencent holdings':'0700'})[value]===k
  );
}
function nfAgentBook(){return Array.isArray(S.agentIntents)?S.agentIntents:[];}
function nfAgentContextStock(){
  const ctx=nfArti.context;
  return ['quote','research','tickerDiscussion'].includes(ctx?.type)&&Object.hasOwn(STOCKS,ctx.symbol)?ctx.symbol:null;
}
function nfAgentOrderShortcut(raw){
  const text=raw.trim().replace(/[.!?]+$/,'');
  const limit=/^(?:(?:set|place|prepare|draft|create) (?:a )?)?limit order$/i.test(text);
  const side=text.match(/^(buy|sell)(?:\s+(?:(?:this|a)\s+)?(?:stock|shares?))?$/i);
  if(!limit&&!side)return null;
  const choosingSide=nfAgentClarify?.guided&&!nfAgentClarify.side&&/^(?:buy|sell)$/i.test(text);
  const intent={guided:true,orderType:limit||choosingSide?'limit':'market',side:side?.[1].toLowerCase()==='buy'?'Buy':side?'Sell':undefined};
  const say=body=>({body:'<p>'+body+'</p>',actions:[]});
  const symbol=nfAgentContextStock();
  intent.request=orderDecisionMessages(choosingSide ? nfAgentClarify.request : [], raw);
  intent.requestedAt=(choosingSide && nfAgentClarify.requestedAt) || new Date().toISOString();
  nfAgentClarify=intent;
  if(!intent.side)return say('Would you like to buy or sell with this limit order?');
  if(symbol&&!marketIsUS(symbol)){
    intent.id=symbol;
    return say('How many shares of '+nfArtiEscape(STOCKS[symbol].name)+' would you like to '+intent.side.toLowerCase()+'?');
  }
  if(symbol)return say(nfArtiEscape(STOCKS[symbol].name)+' is available for research. Which Hong Kong stock would you like to '+intent.side.toLowerCase()+'? Enter its ticker or company name.');
  return say('Which Hong Kong stock would you like to '+intent.side.toLowerCase()+'? Enter its ticker or company name.');
}
function nfAgentTypedSyntax(raw){
  let text=raw.replace(/^(?:(?:please|can you|could you|i(?:’d|'d) like to|i want to)\s+)*/i,'').trim();
  const error=message=>({error:message});
  if(!/^(?:buy|sell|place|prepare|draft|submit|create|market|limit|vwap)\b/i.test(text))return null;
  const explicit=/\b(?:market|limit|vwap)\b/i.test(text);
  if(!explicit&&!/^(?:buy|sell)\b.*\s+at\s+(?:hk[d$]|\$)?\s*\d/i.test(text))return null;
  const types=[...new Set([...text.toLowerCase().matchAll(/\b(market|limit|vwap)\b/g)].map(m=>m[1]))];
  if(types.length>1)return error('Specify one order type: market, limit or VWAP.');
  const orderType=types[0]||'limit';
  const intent={orderType};
  const matchPrice='((?:[1-9]\\d{0,2}(?:,\\d{3})+|\\d+)(?:\\.\\d{1,3})?)';
  const currency='(?:HK\\$|HKD\\s*|\\$)?\\s*';
  if(orderType==='vwap'){
    const duration=/\s+(?:over|for|across)\s+(\d+)\s*(?:mins?|minutes?)\b/i.exec(text);
    if(duration){
      intent.window=Number(duration[1]);
      if(![15,30,60,120].includes(intent.window))return error('Choose a demo VWAP window of 15, 30, 60 or 120 minutes.');
      text=text.replace(duration[0],'');
    }else intent.window=30;
    const cap=new RegExp('\\s+(?:(?:with|at)\\s+(?:a\\s+)?)?(?:price\\s+)?cap(?:ped)?(?:\\s+(?:of|at))?\\s+'+currency+matchPrice+'(?=\\s|$)','i').exec(text);
    if(cap){intent.limitPrice=Number(cap[1].replace(/,/g,''));text=text.replace(cap[0],'');}
  }
  text=text.replace(/^(?:place|prepare|draft|submit|create)\s+(?:me\s+)?(?:(?:a|an)\s+)?/i,'');
  text=text.replace(/^(?:limit|market|vwap)(?:\s+order)?\s+(?:(?:to|for)\s+)?/i,'');
  text=text.replace(/^(buy|sell)\s+(?:limit|market|vwap)(?:\s+order)?(?:\s+(?:for|to))?\s+/i,'$1 ');
  text=text.replace(/\s+(?:via|using|as|with)\s+(?:(?:a|an)\s+)?(?:limit|market|vwap)(?:\s+order)?\b/i,'');
  text=text.replace(/\s+at(?:\s+the)?\s+market(?:\s+price)?$/i,'');
  if(orderType==='limit'){
    const price=new RegExp('\\s+(?:at|@)(?:\\s+(?:a\\s+)?limit(?:\\s+(?:price|of))?)?\\s*'+currency+matchPrice+'$','i').exec(text);
    if(price){intent.limitPrice=Number(price[1].replace(/,/g,''));text=text.slice(0,price.index);}
  }
  if(intent.limitPrice!=null&&(intent.limitPrice<=0||intent.limitPrice>999999.999)){
    return error('Enter a positive HKD price up to 999,999.999, with at most three decimal places.');
  }
  if(!/^(buy|sell)\b/i.test(text)||/\b(?:market|limit|vwap|stop|tomorrow|unless|cancel|execute|or|and|over|cap|hours?|minutes?)\b|[$@]/i.test(text)){
    return error('Use one side, quantity and ticker. For example, “Place a limit order to buy 100 shares of 1709 at HK$0.65”.');
  }
  if(orderType==='vwap'&&/^sell\b/i.test(text))return error('VWAP in this demo supports Hong Kong buy orders. Use a market or limit order for a sale.');
  return {text,intent};
}
function nfAgentDraftCalc(intent){
  if(!intent.orderType||intent.orderType==='market')return marketCalc(intent);
  const price=intent.limitPrice??(typeof vwapDefaultCap==='function'?vwapDefaultCap(intent.id):STOCKS[intent.id].price);
  const total=Math.round(Number(intent.qty)*Number(price)*100)/100;
  let error='';
  if(!Number.isFinite(total)||total<0.01)error='The demo order value must reach HK$0.01.';
  else if(intent.side==='Buy'&&total>nfAvailableCash())error='The order exceeds your available securities cash.';
  else if(intent.side==='Sell'&&Number(intent.qty)>nfAvailableShares(intent.id))error='The order exceeds your available shares.';
  // An unspecified VWAP cap is editable before review; the ticket validates its actual reservation.
  if(intent.orderType==='vwap'&&intent.limitPrice==null)error='';
  return {price,total,error};
}
function nfAgentMarkWorking(key,order,{persist=false}={}){
  const account=nfAgentAccount().id,item=nfAgentBook().find(i=>i.key===key&&i.account===account);
  if(!item||!order||order.account!==account||!order.ref)return false;
  const type=String(order.type||'limit').toLowerCase();
  if(!['limit','vwap'].includes(type)||item.orderType!==type||item.id!==order.symbol||item.side!==order.side||Number(item.qty)!==Number(order.qty))return false;
  if(type==='limit'&&Number(item.limitPrice)!==Number(order.price))return false;
  if(item.status!=='Draft')return item.status==='Submitted'&&item.ref===order.ref;
  item.status='Submitted';item.ref=order.ref;
  if(type==='vwap'){item.limitPrice=Number(order.cap);item.window=Number(order.window);}
  if(persist)save();
  return true;
}
function nfAgentBookRequest(raw){
  const text=String(raw).trim(), ctx=nfArti.context;
  const pending=nfArti.turns.at(-1)?.a.bookPrompt;
  const request=/^(?:what|how|show|tell|check|give|quote|bid|ask price|spread|order book|best (?:bid|ask|offer)|can you show)\b/i.test(text)&&
    /\b(?:bid|spread|order book|ask price|best (?:ask|offer)|ask(?=\s*(?:[?/]|for\b|on\b|$)))\b/i.test(text);
  const direct=pending?nfAgentInstrument(text):null;
  if(!request&&!direct){
    if(pending&&/^[a-z0-9. ]{1,22}$/i.test(text)&&!/^buy|^sell|^show|^cancel|^manage|^compare/i.test(text)){
      return {body:'<p>I couldn’t match that security. Enter one supported ticker or company name, such as 1709 or Tencent.</p>',actions:[],bookPrompt:true};
    }
    return null;
  }
  const words=text.toLowerCase().replace(/[’']/g,' ').match(/[a-z0-9]+/g)||[];
  const named=Object.keys(STOCKS).filter(id=>(' '+words.join(' ')+' ').includes(' '+STOCKS[id].name.toLowerCase()+' ')||words.some(w=>nfAgentInstrument(w)===id));
  // Only use the active quote when the question contains no separate security reference.
  const contextWords=new Set('what whats s is are the a an how wide big much show tell me please give can you check quote current right now today for on of in to at this that its it stock security selected bid best ask offer spread price prices order book bidask and versus vs basis points bps midpoint market top'.split(' '));
  const contextual=words.every(word=>contextWords.has(word));
  const symbol=direct||named[0]||(contextual&&['quote','order','research','tickerDiscussion'].includes(ctx?.type)?ctx.symbol:null);
  if(!symbol||named.length>1)return {body:'<p>Which security? Enter one ticker or company name, such as 1709 or Tencent.</p>',actions:[],bookPrompt:true};
  const book=marketQuoteBook(symbol),format=p=>marketBookPrice(symbol,p);
  const row=(label,value)=>'<div><dt>'+nfArtiEscape(label)+'</dt><dd>'+nfArtiEscape(value)+'</dd></div>';
  return {body:'<p><b>'+nfArtiEscape(STOCKS[symbol].name)+' · '+marketCode(symbol)+'</b></p><dl class="nfarti-data">'+
    row('Best bid',format(book.bid))+row('Best ask',format(book.ask))+row('Spread',format(book.spread)+' · '+book.spreadBps.toFixed(1)+' bps')+
    '</dl><small>Sample bid and ask. Demo market fills use the illustrative last price.</small>',actions:['quote/'+symbol]};
}
function nfAgentCommand(raw){
  let msg=raw.trim().replace(/[.!?]+$/,'');
  const syntax=nfAgentTypedSyntax(msg);
  if(syntax?.error){nfAgentClarify=null;return {body:'<p>'+nfArtiEscape(syntax.error)+'</p>',actions:[]};}
  if(syntax)msg=syntax.text;
  if (/^(?:cancel|forget it|never mind)$/i.test(msg)&&nfAgentClarify){nfAgentClarify=null;return {body:'<p>Order request cancelled.</p>',actions:[]};}
  const match=msg.match(/^(?:(?:please|can you|could you|i(?:’d|'d) like to|i want to)\s+)*(buy|sell)\b\s*(?:me\s+)?(.*)$/i);
  let intent=syntax?.intent||{};let part='';
  if(match){nfAgentClarify=null;intent.side=match[1].toLowerCase()==='buy'?'Buy':'Sell';part=match[2];intent.request=orderDecisionMessages([],raw);intent.requestedAt=new Date().toISOString();}
  else if(nfAgentClarify){
    if (/^(?:what|how|which|compare|show|tell|why|when|who|do|can|could|manage|open|view|check|help)\b|\b(?:watch\s?list|portfolio|wallet|buying power|my holdings)\b/i.test(msg)){nfAgentClarify=null;return null;}
    intent={...nfAgentClarify,request:orderDecisionMessages(nfAgentClarify.request,raw)};part=msg;
    if(intent.guided&&!intent.side)return {body:'<p>Choose Buy or Sell to start your limit order.</p>',actions:[]};
    if(intent.guided&&!intent.id){
      const code=nfAgentInstrument(msg.replace(/^(?:(?:the )?ticker(?: is)?|stock code(?: is)?)\s+/i,''));
      if(!code||marketIsUS(code))return {body:'<p>'+(code?nfArtiEscape(STOCKS[code].name)+' is available for research. ':'I couldn’t match that stock. ')+'Enter a supported Hong Kong ticker or company name.</p>',actions:[]};
      nfAgentClarify={...intent,id:code};
      return {body:'<p>How many shares of '+nfArtiEscape(STOCKS[code].name)+' would you like to '+intent.side.toLowerCase()+'?</p>',actions:[]};
    }
    if(intent.guided&&intent.id&&!intent.qty&&!/^(?:make it\s+)?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\s+shares?)?(?:,?\s+please)?$/i.test(part)){
      return {body:'<p>Enter a whole number of shares for '+nfArtiEscape(STOCKS[intent.id].name)+'.</p>',actions:[]};
    }
    if(intent.orderType==='limit'&&intent.id&&intent.qty&&intent.limitPrice==null){
      const price=/^(?:at\s+)?(?:HK\$|HKD\s*|\$)?(\d{1,6}(?:\.\d{1,3})?)$/i.exec(msg);
      if(!price||Number(price[1])<=0)return {body:'<p>Enter one positive HKD limit price, such as HK$0.65.</p>',actions:[]};
      intent.limitPrice=Number(price[1]);part='';
    }
  }else return null;
  const say=message=>({body:'<p>'+message+'</p>',actions:[]});
  if(/\b(limit|stop|when|if|unless|market open|tomorrow|later|worth|up to|around|at|below|above|every|and|or)\b|[$@;:](?!$)/i.test(part.replace(/HK(EX)?:/gi,''))){nfAgentClarify=null;return say('I can prepare one immediate, simulated market order in whole HK shares. Include the side, quantity and stock, for example “Buy 100 shares of 1709”.');}
  if(/(?:^|\s)[-+]\s*\d|\d\.\d|\d[eE][+-]?\d/.test(part)){nfAgentClarify=null;return say('Please enter a positive, whole number of shares and the stock name or ticker.');}
  const missingQuantity=part.match(/^(?:x|some)\s+shares?\s+(?:of|in)\s+(.+)$/i);
  if(missingQuantity&&nfAgentInstrument(missingQuantity[1]))part=missingQuantity[1];
  const activeContext=nfArti.context;
  if(activeContext&&['quote','research'].includes(activeContext.type)&&STOCKS[activeContext.symbol]){
    part=part.replace(/^(\d+\s+shares?\s+(?:of|in)\s+)(?:it|this(?: stock| company)?)$/i,(_,prefix)=>prefix+activeContext.symbol);
  }
  part=part.replace(/(^|\s)(\d{1,3}(?:,\d{3})+)(?=\s|$)/g,(_,s,n)=>s+n.replace(/,/g,'')).trim();
  if(!match&&intent.id&&!intent.qty){
    const m=part.match(/^(?:make it\s+)?(\d+)(?:\s+shares?)?(?:,?\s+please)?$/i);
    if(m)intent.qty=m[1];else return say('How many whole shares of '+nfArtiEscape(STOCKS[intent.id].name)+'?');
  }else if(!match&&intent.qty&&!intent.id){
    intent.id=nfAgentInstrument(part);
    if(!intent.id)return say('Which supported Hong Kong stock? You can enter a ticker, for example 1709, or a name such as DL Holdings.');
  }else if(part){
    const qtyFirst=part.match(/^(\d+)\s+(?:(?:shares?|units?)(?:\s+(?:of|in))?\s*)?(.+)$/i),qtyLast=part.match(/^(.+?)\s+(?:x\s*)?(\d+)(?:\s+shares?)?$/i);
    const quantityOnly=part.match(/^(\d+)\s+shares?$/i),symbolOnly=nfAgentInstrument(part);
    if(quantityOnly){
      intent.qty=quantityOnly[1];
      if(['quote','tickerDiscussion','research','order'].includes(activeContext?.type)&&Object.hasOwn(STOCKS,activeContext.symbol))intent.id=activeContext.symbol;
    }
    else if(symbolOnly){intent.id=symbolOnly;}
    else if(qtyFirst&&nfAgentInstrument(qtyFirst[2])){intent.qty=qtyFirst[1];intent.id=nfAgentInstrument(qtyFirst[2]);}
    else if(qtyLast&&nfAgentInstrument(qtyLast[1])){intent.qty=qtyLast[2];intent.id=nfAgentInstrument(qtyLast[1]);}
    else if(/^\d+$/.test(part)){intent.qty=part;}
    else {return say('I couldn’t identify a single supported stock and quantity. Try “Buy 100 shares of 1709” or “Sell 5 Tencent shares”.');}
  }
  if(intent.qty && (!Number.isSafeInteger(Number(intent.qty))||Number(intent.qty)<=0||Number(intent.qty)>10000000)){if(!intent.guided)nfAgentClarify=null;return say('Enter 1 to 10,000,000 whole shares.');}
  if(!intent.id||!intent.qty){nfAgentClarify=intent;return say(intent.id?'How many shares of '+nfArtiEscape(STOCKS[intent.id].name)+'?':intent.qty?'Which stock would you like to '+intent.side.toLowerCase()+'? Enter its ticker or company name.':'Enter the number of whole shares and the HK ticker. For example, “100 shares of 1709”.');}
  nfAgentClarify=null;
  if(marketIsUS(intent.id))return say('This demo account supports simulated orders in Hong Kong stocks. '+nfArtiEscape(STOCKS[intent.id].name)+' is available for research.');
  if(intent.orderType==='limit'&&intent.limitPrice==null){nfAgentClarify=intent;return say('What HKD limit price should I use for '+nfArtiEscape(STOCKS[intent.id].name)+'?');}
  const calc=nfAgentDraftCalc(intent);
  if(calc.error){
    let retry='';
    if(intent.guided){
      const changeStock=intent.side==='Sell'&&nfAvailableShares(intent.id)<1;
      nfAgentClarify={...intent,qty:undefined,id:changeStock?undefined:intent.id,limitPrice:changeStock?undefined:intent.limitPrice};
      retry=changeStock?' Enter another Hong Kong ticker.':' Enter a revised quantity.';
    }
    return say(nfArtiEscape(calc.error)+' '+(securitiesBalanceVisible()&&!balancesHidden()?(intent.side==='Buy'?'Available securities cash: '+nfArtiHKD(nfAvailableCash())+'.':'Available: '+nfAvailableShares(intent.id).toLocaleString()+' shares.'):'Check available cash or shares in Trading Account.')+retry);
  }
  delete intent.guided;
  const item={...intent,source:orderDecisionSource(intent.id),key:Date.now().toString(36)+Math.random().toString(36).slice(2,8),account:nfAgentAccount().id,status:'Draft',created:new Date().toISOString()};
  S.agentIntents=[item,...nfAgentBook()].slice(0,12);save();
  return nfAgentAnswer(item);
}
function nfAgentAnswer(item){
 const c=nfAgentDraftCalc(item),id=item.id,name=STOCKS[id].name,terminal=item.status!=='Draft';
 const type=item.orderType||'market',label={market:'Market',limit:'Limit · DAY',vwap:'VWAP · '+(item.window||30)+' minutes'}[type];
 const row=(k,v)=>'<div><dt>'+nfArtiEscape(k)+'</dt><dd>'+nfArtiEscape(v)+'</dd></div>';
 const priceLabel=type==='market'?'Illustrative last price':type==='limit'?'Limit price':item.limitPrice==null?'Suggested price cap':'Price cap';
 const price=typeof marketBookPrice==='function'?marketBookPrice(id,c.price):nfArtiHKD(c.price);
 const amountLabel=type==='market'?'Estimated order value':type==='vwap'?'Maximum at cap':'Value at limit';
 const caption=item.status==='Filled'?'SIMULATED FILL':item.status==='Submitted'?'ORDER SUBMITTED':'ORDER DRAFT';
 const card='<div class="nfarti-source"><div class="nfarti-tag">'+caption+'</div><p><b>'+item.side+' '+Number(item.qty).toLocaleString()+(Number(item.qty)===1?' share':' shares')+' of '+nfArtiEscape(name)+'</b></p><dl class="nfarti-data">'+
   row('Account',nfAgentAccount().name+' · '+nfAgentAccount().label+' · '+item.account)+row('Market',marketCode(id)+' · HKEX')+row('Order type',label)+row(priceLabel,price)+row(amountLabel,nfArtiHKD(c.total))+'</dl>'+
   (terminal?'<small>'+nfArtiEscape(item.status+' · '+(item.ref||'Demo order'))+'</small>':c.error?'<small>'+nfArtiEscape(c.error)+'</small>':'<div class="nfarti-actions"><button type="button" onclick="nfAgentReview(\''+item.key+'\')">Review demo order</button></div><small>'+((type==='vwap'&&item.limitPrice==null)?'Set or accept a price cap in the ticket, then review and confirm.':'Your confirmation is required on the order ticket.')+'</small>')+'</div>';
 return {body:card,actions:[]};
}
function nfAgentReview(key){
 const intent=nfAgentBook().find(x=>x.key===key&&x.account===nfAgentAccount().id);if(!intent||intent.status!=='Draft'){toast('This order ticket is closed');return;}
 const check=nfAgentDraftCalc(intent);if(check.error){toast(check.error);return;}
 const opener=nfArti.opener;
 closeArti();
 if(typeof tradeSheetOpen==='function'){
   tradeSheetOpen(intent.side,{
     symbol:intent.id,quantity:String(intent.qty),agentKey:key,
     orderType:intent.orderType||'market',limitPrice:intent.limitPrice,window:intent.window,
     review:!(intent.orderType==='vwap'&&intent.limitPrice==null),
     opener:opener?.isConnected?opener:document.activeElement
   });
   return;
 }
 if(intent.orderType&&intent.orderType!=='market'){toast('The order ticket is unavailable.');return;}
 S.symbol=intent.id;marketStart(intent.side);marketDraft.qty=intent.qty;marketDraft.agentKey=key;marketReview();
}
function nfAgentHistory(){
 const items=nfAgentBook().filter(a=>a.account===nfAgentAccount().id&&STOCKS[a.id]);
 if(!items.length)return '';
 return '<details class="nfarti-history"><summary>Recent account requests ('+items.length+')</summary><div class="nfarti-actions">'+items.slice(0,5).map(i=>'<button type="button" onclick="nfAgentRecall(\''+nfArtiEscape(i.key)+'\')">'+nfArtiEscape(i.side+' '+Number(i.qty).toLocaleString()+' '+STOCKS[i.id].name+' · '+i.status)+'</button>').join('')+'</div></details>';
}
function nfAgentRecall(key){
 const item=nfAgentBook().find(x=>x.key===key&&x.account===nfAgentAccount().id);if(!item)return;
 nfArti.turns.push({q:'Open my '+item.side.toLowerCase()+' request',a:nfAgentAnswer(item)});nfChatRemember();nfArtiRefresh();
}
const nfAgentOriginalConfirm=marketConfirm;
marketConfirm=function(receipt=true){
 const key=marketDraft?.agentKey;
 if(!key)return nfAgentOriginalConfirm(receipt);
 const item=nfAgentBook().find(x=>x.key===key&&x.account===nfAgentAccount().id);
 if(!item||item.status!=='Draft'||marketDraft.done||(item.orderType&&item.orderType!=='market'))return;
 if(item.id!==marketDraft.id||item.side!==marketDraft.side){
   toast('The order no longer matches this Agent request. Reopen the draft.');return;
 }
 const calc=marketCalc(marketDraft);if(calc.error){toast(calc.error);return;}
 // Save the request status together with the simulated cash and position changes.
 item.status='Filled';item.qty=marketDraft.qty;
 const order=nfAgentOriginalConfirm(receipt,item);
 if(order){item.ref=order.id;save();}
 return order;
};

const nfAgentTicketMarkup=marketOrderScreen;
marketOrderScreen=function(view){
 const ticket=nfAgentTicketMarkup(view), entry=marketDraft?.agentKey;
 if(!entry)return ticket;
 const current=nfAgentAccount(),record=nfAgentBook().find(i=>i.key===entry&&i.account===current.id);
 if(!record)return '<p class="mk-demo">This agent draft belongs to another account.</p><button class="mk-secondary" onclick="go(\'account\')">View account</button>';
 return '<div class="nf-agent-account">'+agentMark()+nfArtiEscape(agentDisplayName()+' · '+current.name+' / '+current.label+' · '+current.id)+'</div>'+ticket;
};

function agentOrderGuideRequest(msg) {
  const q=String(msg).trim().toLowerCase();
  if (/\b(?:share|post|publish)\b/.test(q)&&/\b(?:last|latest|recent|most recent|completed|filled)\s+(?:demo\s+)?(?:trade|order)\b/.test(q)) {
    const order=(S.orders||[]).find(o=>o&&Object.hasOwn(STOCKS,o.symbol)&&['Buy','Sell'].includes(o.side));
    if (!order) return {body:'<p>Your '+nfArtiEscape(nfAgentAccount().label)+' account has no filled demo orders to share.</p>',actions:[]};
    const traded=order.side==='Buy'?'Bought ':'Sold ';
    const control='<button type="button" data-account="'+nfArtiEscape(nfAgentAccount().id)+'" data-order="'+nfArtiEscape(order.id)+'" data-date="'+nfArtiEscape(order.date)+'" onclick="agentOpenShareReceipt(this)">Open trade receipt</button>';
    const next=sharedTradePost(order)?'Open the receipt and choose <b>View shared post</b> to read your existing note.':'Open the receipt and choose <b>Share trade</b> to write a note and preview it for followers.';
    return {body:'<p>Latest fill · <b>'+traded+nfArtiEscape(STOCKS[order.symbol].name)+' · '+marketCode(order.symbol)+'</b></p><p>'+next+'</p><div class="nfarti-actions">'+control+'</div>',actions:[]};
  }
  const guide=/\b(?:how (?:do|can|would|should) (?:i|we|you)|how to|help me|show me how to) (?:place|submit|make|create|prepare|draft) (?:an? |my |demo |market |buy |sell |stock )*(?:order|trade)\b/.test(q)||
    /\b(?:how (?:do|can) i|how to) (?:buy|sell|trade) (?:stocks?|shares?)\b/.test(q);
  if (!guide) return null;
  return {body:'<p>Tell me the Hong Kong ticker, quantity and order type. For a limit order, include a price. For a VWAP buy, you can set the cap in the ticket. For example, “Buy 100 shares of 1709”. You can also give me the ticker first and I’ll ask for the quantity.</p><p>Open <b>Review demo order</b> to check the amount and account. Select <b>Confirm demo buy</b> or <b>Confirm demo sell</b> to fill it.</p><div class="nfarti-actions"><button type="button" onclick="nfArtiSubmit(\'Buy shares of 1709\')">Buy shares of 1709</button></div>',actions:[]};
}
function agentOpenShareReceipt(button) {
  const {account,order,date}=button.dataset;
  if (!nfArti.open||account!==nfAgentAccount().id) return;
  const index=(S.orders||[]).findIndex(o=>o.id===order&&o.date===date);
  if (index<0){toast('This receipt is unavailable');return;}
  closeArti();securitiesViewOrder(index);
}
