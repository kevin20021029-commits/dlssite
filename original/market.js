const STOCKS = {
  '1211': {name:'BYD', short:'BYD', price:96.8, bid:96.75, ask:96.85, change:2.24, sector:'Electric vehicles', exchange:'HKEX'},
  '0700': {name:'Tencent', short:'T', price:378.60, bid:378.40, ask:378.60, change:1.24, sector:'Internet services', exchange:'HKEX'},
  '9988': {name:'Alibaba', short:'A', price:78.45, bid:78.40, ask:78.50, change:0.77, sector:'Commerce & cloud', exchange:'HKEX'},
  '0941': {name:'China Mobile', short:'CM', price:72.10, bid:72.05, ask:72.15, change:0.42, sector:'Telecommunications', exchange:'HKEX'},
  '01709': {name:'DL Holdings', short:'DL', price:0.66, bid:0.65, ask:0.66, change:-2.94, sector:'Financial services', exchange:'HKEX'},
  'GOOGL': {name:'Alphabet', short:'G', price:169.20, bid:169.20, ask:169.22, change:0.58, sector:'Internet services', exchange:'NASDAQ'},
  'AAPL': {name:'Apple', short:'A', price:218.30, bid:218.29, ask:218.30, change:-0.68, sector:'Technology', exchange:'NASDAQ'}
};
const marketPeriods = {'1D':['09:30','12:00','16:00'], '1W':['Mon','Wed','Fri'], '1M':['Week 1','Week 2','Week 4']};
let marketPeriod='1D',marketSegment='All',marketSearch='',marketView='',marketSort=false,marketDraft=null,marketLastOrder=null;
function marketIsUS(id){return STOCKS[id].exchange==='NASDAQ'}
function marketFmt(x){return Number(x).toLocaleString('en-HK',{minimumFractionDigits:2,maximumFractionDigits:2})}
function marketCode(id){return marketIsUS(id)?id:id.padStart(5,'0')+'.HK'}
function marketAmount(id,num){return (marketIsUS(id)?'US$':'HK$')+marketFmt(num)}
// Sample top-of-book snapshots. Market-order simulation uses the separate last price.
function marketQuoteBook(symbol){
 if(!Object.hasOwn(STOCKS,symbol))return null;
 const {bid,ask}=STOCKS[symbol];
 const bidMils=Math.round(bid*1000),askMils=Math.round(ask*1000);
 const spread=(askMils-bidMils)/1000,mid=(askMils+bidMils)/2000;
 return {bid,ask,spread,mid,spreadBps:spread/mid*10000};
}
function marketBookPrice(symbol,price){
 if(!Object.hasOwn(STOCKS,symbol)||!Number.isFinite(price))return '—';
 const currency=marketIsUS(symbol)?'US$':'HK$';
 return currency+price.toLocaleString('en-HK',{minimumFractionDigits:2,maximumFractionDigits:3});
}
function marketBookMarkup(symbol){
 const book=marketQuoteBook(symbol);
 if(!book)return '';
 const note=marketIsUS(symbol)?'Illustrative quotes.':'Illustrative quotes. Demo market orders fill at the last price.';
 return `<section class="mk-book" aria-label="${STOCKS[symbol].name} sample quote">
   <dl><div><dt>Bid</dt><dd>${marketBookPrice(symbol,book.bid)}</dd></div><div><dt>Ask</dt><dd>${marketBookPrice(symbol,book.ask)}</dd></div><div><dt>Spread</dt><dd>${marketBookPrice(symbol,book.spread)}</dd></div></dl>
   <p>${note}</p></section>`;
}
function marketSign(n){return (n>=0?'+':'−')+Math.abs(n).toFixed(2)+'%'}
function marketTradingViewSymbol(id){
 if(!Object.hasOwn(STOCKS,id))return '';
 if(marketIsUS(id))return /^[A-Z]{1,5}$/.test(id)?'NASDAQ:'+id:'';
 return /^\d{1,5}$/.test(id)?'HKEX:'+Number(id):'';
}
function marketAdvancedChart(id){
 const symbol=marketTradingViewSymbol(id);
 if(!symbol)return '';
 const chartUrl='https://www.tradingview.com/chart/?symbol='+encodeURIComponent(symbol);
 if(!marketIsUS(id))return `<div class="mk-advanced mk-advanced-external"><a href="${chartUrl}" target="_blank" rel="noopener noreferrer" aria-label="Open ${symbol} chart on TradingView in a new tab">Open on TradingView ↗</a><small>External chart · brokerage quotes are illustrative.</small></div>`;
 return `<details class="mk-advanced" data-symbol="${id}" ontoggle="marketToggleAdvanced(this)">
   <summary>TradingView advanced chart</summary>
   <div class="mk-advanced-source"><span>Chart data from TradingView. Brokerage quotes and orders use demo data.</span>
   <a href="${chartUrl}" target="_blank" rel="noopener noreferrer" aria-label="Open ${symbol} chart on TradingView in a new tab">Open on TradingView ↗</a></div>
   <div class="mk-advanced-mount"></div>
 </details>`;
}
function marketProviderChart(raw){
 if(typeof raw!=='string')return null;
 try{
   const url=new URL(raw);
   const host=['s.tradingview.com','www.tradingview.com','www.tradingview-widget.com','widgets.tradingview-widget.com'].includes(url.hostname);
   const chart=/^\/(?:widgetembed|embed-widget\/advanced-chart)\/?$/.test(url.pathname);
   return host&&chart&&url.protocol==='https:'&&!url.username&&!url.password&&!url.port?url:null;
 }catch{return null;}
}
const marketChartCleanup=new WeakMap();
function marketToggleAdvanced(details){
 const mount=details.querySelector('.mk-advanced-mount');
 if(!mount)return;
 if(!details.open){marketChartCleanup.get(details)?.();mount.replaceChildren();delete mount.dataset.state;return;}
 const symbol=marketTradingViewSymbol(details.dataset.symbol);
 if(!details.isConnected||!symbol||!marketIsUS(details.dataset.symbol)||mount.firstElementChild)return;
 const message=document.createElement('p');
 message.setAttribute('role','status');message.textContent='Connecting to TradingView…';
 const bootstrap=document.createElement('iframe');
 bootstrap.title='TradingView chart loader';bootstrap.setAttribute('aria-hidden','true');bootstrap.tabIndex=-1;
 bootstrap.setAttribute('sandbox','allow-scripts');bootstrap.referrerPolicy='no-referrer';
 bootstrap.src='tradingview-frame.html#'+symbol;
 let chart=null,provider=null;
 const cleanup=()=>{
   clearTimeout(timer);window.removeEventListener('message',receive);marketChartCleanup.delete(details);
 };
 const fail=()=>{
   cleanup();
   if(!details.isConnected||!details.open)return;
   mount.dataset.state='unavailable';message.textContent='The embedded chart is unavailable here. Use the TradingView link above.';
   mount.replaceChildren(message);
 };
 function receive(event){
   if(!details.isConnected||!details.open){cleanup();return;}
   if(chart&&event.source===chart.contentWindow){
     if(event.origin!==provider.origin)return;
     // A message from the cross-origin widget establishes that provider code is running.
     mount.dataset.state='open';message.remove();cleanup();return;
   }
   if(chart||event.source!==bootstrap.contentWindow||event.origin!=='null')return;
   if(event.data?.type==='dls-tv-failed'){fail();return;}
   if(event.data?.type!=='dls-tv-frame')return;
   provider=marketProviderChart(event.data.url);
   if(!provider){fail();return;}
   // Use the exact URL generated by TradingView's loader. The provider frame
   // retains its own origin and cannot read the brokerage document.
   chart=document.createElement('iframe');chart.title=symbol+' advanced chart by TradingView';
   chart.setAttribute('sandbox','allow-scripts allow-same-origin');chart.referrerPolicy='no-referrer';
   chart.src=provider.href;chart.onerror=fail;bootstrap.remove();mount.append(chart);
 }
 const timer=setTimeout(fail,10000);
 marketChartCleanup.set(details,cleanup);window.addEventListener('message',receive);
 mount.dataset.state='connecting';mount.append(message,bootstrap);
}
function marketValues(id,period){
 const k=STOCKS[id],factor={'1D':1,'1W':2.2,'1M':3.8}[period];
 const start=k.price/(1+k.change*factor/100);const seed=id.split('').reduce((a,c)=>a+c.charCodeAt(0),0);
 return Array.from({length:42},(_,i)=>{const f=i/41;return start+(k.price-start)*f+k.price*(0.0045*factor)*Math.sin(f*Math.PI)*(Math.sin(i*.74+seed)+.65*Math.cos(i*1.7+seed*.3))});
}
function marketChart(id,small=false){
 const values=marketValues(id,small?'1D':marketPeriod),low=Math.min(...values),high=Math.max(...values),w=small?58:520,h=small?24:146;
 const pts=values.map((v,i)=>[(2+(w-4)*i/(values.length-1)).toFixed(2),(6+(h-12)*(high-v)/(high-low||1)).toFixed(2)]);
 const [lx,ly]=pts[pts.length-1],color=STOCKS[id].change>=0?'var(--up)':'var(--down)';
 const d=pts.map(([x,y],i)=>(i?'L':'M')+x+' '+y).join(' ');
 return '<svg class="'+(small?'mk-mini':'mk-chart')+'" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" role="img" aria-label="'+STOCKS[id].name+' illustrative '+(small?'intraday':marketPeriod)+' price trend">'+(small?'':'<path d="M0 24H520 M0 74H520 M0 124H520" stroke="currentColor" opacity=".12" stroke-dasharray="3 5"/><path d="'+d+' L'+lx+' '+h+' L2 '+h+'Z" fill="'+color+'" opacity=".07"/>')+'<path d="'+d+'" stroke="'+color+'" stroke-width="'+(small?1.7:2.4)+'" vector-effect="non-scaling-stroke" fill="none" stroke-linejoin="round" stroke-linecap="round"/>'+(small?'':'<circle cx="'+lx+'" cy="'+ly+'" r="3" fill="'+color+'"/>')+'</svg>';
}
function marketMark(id){return '<span class="mk-mark mk-'+id+'">'+STOCKS[id].short+'</span>'}
function marketBack(){return '<button class="mk-back" onclick="back()" aria-label="Go back">← Back</button>'}
function openQuote(id,tab='overview'){
 if(!Object.hasOwn(STOCKS,id))return;
 S.symbol=id;
 quoteTab=['news','discussion'].includes(tab)?tab:'overview';
 marketPeriod='1D';
 go('quote');
}
function marketToggle(id){const existing=S.list.includes(id);S.list=existing?S.list.filter(x=>x!==id):[...S.list,id];save();render();toast(existing?'Removed from watchlist':'Added to watchlist')}
function marketSetPeriod(p){marketPeriod=p;render()}
function marketStart(side){marketDraft={id:S.symbol,side,qty:'1',done:false};go('order')}
function marketOrderCapacity(side,id){
 if(side==='Buy')return typeof limitAvailableCash==='function'?limitAvailableCash():Number(S.cash)||0;
 return typeof limitAvailableShares==='function'?limitAvailableShares(id):Number(S.holdings?.[id])||0;
}
function marketCalc(d){
 const num=Number(d.qty),price=STOCKS[d.id].price,available=marketOrderCapacity(d.side,d.id);
 const gross=Math.round(num*price*100)/100,fee=0,total=gross;
 let error='';
 if(!/^\d+$/.test(d.qty)||!Number.isSafeInteger(num)||num<=0||num>10000000)error='Enter a whole number of shares between 1 and 10,000,000.';
 else if(d.side==='Buy'&&total>available)error='The order exceeds your available securities cash.';
 else if(d.side==='Sell'&&num>available)error='The order exceeds the shares available to sell.';
 return {num,price,total,fee,error,available};
}
function marketChangeQty(q){
 marketDraft.qty=q;const a=marketCalc(marketDraft);
 document.getElementById('mk-total').textContent=a.num>0&&Number.isFinite(a.total)?marketAmount(marketDraft.id,a.total):'—';
 document.getElementById('mk-error').textContent=a.error;
 document.getElementById('mk-review').disabled=!!a.error;
}
function marketReview(){if(marketDraft&&!marketDraft.done&&!marketCalc(marketDraft).error)go('review')}
function marketConfirm(showReceipt=true,agentIntent=null){
 if(!marketDraft||marketDraft.done)return;
 const d=marketDraft,a=marketCalc(d);if(a.error){toast(a.error);return}
 d.done=true;const delta=d.side==='Buy'?1:-1;
 S.cash=Math.round((S.cash-delta*a.total)*100)/100;S.holdings[d.id]=(S.holdings[d.id]||0)+delta*a.num;
 const trade={symbol:d.id,side:d.side,qty:a.num,price:a.price,total:a.total,fee:a.fee,date:new Date().toISOString(),id:'NF-'+Date.now().toString().slice(-7)};
 orderDecisionCapture(trade,'market',agentIntent,d.decisionNote);
 S.orders=S.orders||[];S.orders.unshift(trade);marketLastOrder=trade;save();
 if(showReceipt)go('receipt');
 return trade;
}
function marketKv(label,value){return '<div class="mk-kv"><span>'+label+'</span><strong>'+value+'</strong></div>'}
function marketBadge(id){const c=STOCKS[id].change;return '<span class="mk-change '+(c>=0?'mk-up':'mk-down')+'">'+marketSign(c)+'</span>'}
function marketRows(view){
 let ids=(view==='watchlist'?S.list:['1211','0700','9988','0941','01709','AAPL','GOOGL']).filter(id=>STOCKS[id]);
 if(marketSegment!=='All')ids=ids.filter(id=>marketSegment===(marketIsUS(id)?'US':'HK'));
 const term=marketSearch.trim().toLowerCase();if(term)ids=ids.filter(id=>(marketCode(id)+' '+STOCKS[id].name).toLowerCase().includes(term));
 if(marketSort)ids.sort((a,b)=>STOCKS[b].change-STOCKS[a].change);
 if(!ids.length)return '<div class="mk-empty">'+(view==='watchlist'&&!S.list.length?'Your watchlist is empty. Open Markets to follow a stock.':'No matching stocks.')+'</div>';
 return ids.map(id=>'<button class="mk-stock" onclick="openQuote(\''+id+'\')"><span class="mk-id">'+marketMark(id)+'<span><b>'+STOCKS[id].name+'</b><small>'+marketCode(id)+'</small></span></span>'+marketChart(id,true)+'<span class="mk-quotevalue"><b>'+marketFmt(STOCKS[id].price)+'</b>'+marketBadge(id)+'</span></button>').join('')
}
function marketEscape(x){return String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function marketFilter(term){marketSearch=term;document.getElementById('mk-rows').innerHTML=marketRows(marketView)}
const marketFilterMemory = {};
function marketRouteSwitch(view){
 const options={markets:'Markets',news:'News',watchlist:'Watchlist'};
 const buttons=Object.entries(options).map(([route,title])=>{
   const selected=route===view, action=selected?'':` onclick="go('${route}')"`;
   return `<button type="button" aria-pressed="${selected}"${action}>${title}</button>`;
 }).join('');
 return '<div class="mk-route-switch mk-market-switch" role="group" aria-label="Market view">'+buttons+'</div>';
}
function marketMarkets(view){
 if(marketView !== view){
   if(marketView)marketFilterMemory[currentSecuritiesAccount().id+'/'+marketView]={search:marketSearch,segment:marketSegment,sort:marketSort};
   const previous=marketFilterMemory[currentSecuritiesAccount().id+'/'+view];
   marketSearch=previous?.search||'';
   marketSegment=previous?.segment||'All';
   marketSort=previous?.sort||false;
   marketView=view;
 }
 const watch=view==='watchlist';
 const chooser=marketRouteSwitch(view);
 if(view==='news')return chooser+newsHub();
 return chooser+
 (watch?pulseWatchlist():pulseWidget())+
 '<div class="mk-search"><span aria-hidden="true">⌕</span><input id="mk-search" aria-label="Search stocks by name or symbol" placeholder="Search name or ticker" value="'+marketEscape(marketSearch)+'" oninput="marketFilter(this.value)"></div>'+
 '<div class="mk-controls"><div class="mk-tabs">'+['All','HK','US'].map(x=>'<button aria-pressed="'+(x===marketSegment)+'" class="'+(x===marketSegment?'sel':'')+'" onclick="marketSegment=\''+x+'\';render()">'+x+'</button>').join('')+'</div><button class="mk-text" onclick="marketSort=!marketSort;render()" aria-pressed="'+marketSort+'">'+(marketSort?'Day change ↓':'Sort by change')+'</button></div>'+
 '<div class="mk-tablehead"><span>Security</span><span></span><span>Price / day</span></div><div id="mk-rows">'+marketRows(view)+'</div>'+
 '<p class="mk-demo">Illustrative market data · prices in local currency.</p>'+
 (watch?`<div class="mk-actions"><button class="mk-pill agent-market-ask" onclick="ask('My watchlist')" ${agentAskAttributes('about my watchlist')}>${ic('arti')}${agentAskText()}</button></div>`:'')
}
function marketQuote(id){
 const k=STOCKS[id],watching=S.list.includes(id);
 const isOverview=quoteTab==='overview',sellable=marketOrderCapacity('Sell',id);
 const tabLabels={overview:'Overview',news:'Related news',discussion:'Discussion'};
 const tabs='<div class="mk-route-switch" role="group" aria-label="Quote view">'+
   Object.entries(tabLabels).map(([tab,label])=>`<button type="button" aria-pressed="${tab===quoteTab}" onclick="setQuoteTab('${tab}')">${label}</button>`).join('')+'</div>';
 const header='<div class="mk-hdr"><div><div class="mk-over">'+k.exchange+' · '+marketCode(id)+'</div><h1>'+k.name+'</h1><div class="mk-muted">'+k.sector+'</div></div><button type="button" class="mk-pill" aria-pressed="'+watching+'" onclick="marketToggle(\''+id+'\')">'+(watching?'✓ Watching':'+ Watch')+'</button></div>';
 const overview=!isOverview?'':'<section class="mk-box"><div class="mk-over">LAST PRICE</div><div class="mk-big">'+marketAmount(id,k.price)+'</div>'+marketBadge(id)+' <span class="mk-muted">Today</span>'+marketBookMarkup(id)+'<div>'+marketChart(id)+'</div><div class="mk-ticks">'+marketPeriods[marketPeriod].map(t=>'<span>'+t+'</span>').join('')+'</div><div class="mk-tabs mk-period">'+Object.keys(marketPeriods).map(p=>'<button aria-pressed="'+(p===marketPeriod)+'" class="'+(p===marketPeriod?'sel':'')+'" onclick="marketSetPeriod(\''+p+'\')">'+p+'</button>').join('')+'</div>'+marketAdvancedChart(id)+'</section>';
 const askControl=`<div class="mk-actions"><button class="mk-pill agent-market-ask" data-quote-subject="${esc(k.name+' · '+marketCode(id))}" onclick="ask(this.dataset.quoteSubject)">${ic('arti')}${agentAskText('about '+k.name)}</button></div>`;
 const tradeControls=marketIsUS(id)?'<p class="mk-demo">Demo trading is available for Hong Kong stocks.</p>':
   `<div class="mk-quote-trades" role="group" aria-label="Trade ${k.name}">
     <button type="button" id="quote-buy" class="mk-primary" onclick="tradeSheetOpen('Buy',{opener:this})">Buy</button>
     <button type="button" id="quote-sell" class="mk-secondary" ${sellable>0?'':'disabled title="No shares available to sell"'} onclick="tradeSheetOpen('Sell',{opener:this})">Sell</button>
   </div>`;
 const quoteContext='<div class="mk-actions"><strong>'+marketAmount(id,k.price)+'</strong>'+marketBadge(id)+' <span class="mk-muted">Demo quote</span></div>'+marketBookMarkup(id);
 const working=typeof limitQuoteOrders==='function'?limitQuoteOrders(id):'';
 const content=isOverview?overview+working+tradeControls+askControl+'<p class="mk-demo">Illustrative price and chart.</p>':
   quoteContext+working+tradeControls+(quoteTab==='news'?newsForQuote(id):quoteDiscussion(id));
 return marketBack()+header+tabs+content;
}
function marketOrderScreen(view){
 if(view!=='receipt'&&(!marketDraft||marketDraft.done)){return marketBack()+'<div class="mk-empty">This order ticket is closed.</div><button class="mk-secondary" onclick="go(\'quote\')">Back to quote</button>'}
 if(view==='receipt'){
 const o=marketLastOrder||S.orders?.[0];if(!o)return marketBack();
 return '<div class="mk-check">✓</div><div class="mk-over">DEMO ORDER</div><h1>Order filled</h1><p class="mk-muted">'+(o.side==='Buy'?'Bought':'Sold')+' '+o.qty+' '+STOCKS[o.symbol].name+' '+(o.qty===1?'share':'shares')+'.</p><section class="mk-box">'+marketKv('Fill price',marketAmount(o.symbol,o.price))+marketKv('Trade value',marketAmount(o.symbol,o.total))+marketKv('Order reference',o.id)+'</section>'+orderDecisionHistory(o)+'<button class="mk-primary" onclick="go(\'tradingAccount\')">View positions</button>'+tradeShareReceiptButton(o)+'<p class="mk-demo">Simulated execution. Your demo balances have been updated.</p>'
 }
 const d=marketDraft,a=marketCalc(d),k=STOCKS[d.id];
 const head=marketBack()+'<div class="mk-over">DEMO ORDER</div><h1>'+(view==='review'?'Review order':(d.side+' '+k.name))+'</h1><p class="mk-muted">'+marketCode(d.id)+' · '+k.exchange+'</p>';
 if(view==='review')return head+'<section class="mk-box">'+marketKv('Side and quantity',d.side+' '+a.num+' '+(a.num===1?'share':'shares'))+marketKv('Order type','Market · simulated')+marketKv('Price',marketAmount(d.id,a.price))+marketKv('Demo fees','HK$0.00')+marketKv('Order value',marketAmount(d.id,a.total))+'</section><button class="mk-primary" onclick="marketConfirm()">Confirm demo '+d.side.toLowerCase()+'</button><p class="mk-demo">This order uses illustrative prices and simulated execution.</p>';
 return head+'<section class="mk-box">'+marketKv('Order type','Market · simulated')+marketKv('Price per share',marketAmount(d.id,a.price))+'<label class="mk-label" for="mk-qty">Number of shares</label><input id="mk-qty" class="mk-qty" type="number" min="1" step="1" inputmode="numeric" value="'+(/^\d+$/.test(d.qty)?d.qty:'')+'" oninput="marketChangeQty(this.value)"><div class="mk-kv"><span>Estimated order value</span><strong id="mk-total">'+(a.num>0?marketAmount(d.id,a.total):'—')+'</strong></div><div id="mk-error" class="mk-error" aria-live="polite">'+a.error+'</div></section><button id="mk-review" class="mk-primary" '+(a.error?'disabled':'')+' onclick="marketReview()">Review order</button><p class="mk-demo">Whole-share quantities and zero fees for this demo.</p>'
}
function marketScreen(route,publicContent){
 const html=publicContent ?? (['markets','news','watchlist'].includes(route)?marketMarkets(route):route==='quote'?marketQuote(S.symbol):marketOrderScreen(route));
 const style='<style>.mk-advanced{margin:12px 0 0;border-top:1px solid var(--line)}.mk-advanced-external{display:flex;align-items:center;justify-content:space-between;gap:0 12px;flex-wrap:wrap}.mk-advanced-external a{display:inline-flex;align-items:center;min-height:44px;color:var(--gold);font-size:14px;font-weight:600;text-decoration:underline;text-underline-offset:3px}.mk-advanced-external small{color:var(--muted);font-size:12px}.mk-advanced summary{display:list-item;width:fit-content;max-width:100%;min-height:44px;align-content:center;color:var(--gold);font-size:14px;font-weight:600;cursor:pointer}.mk-advanced :is(summary,a):focus-visible{outline:2px solid var(--gold);outline-offset:2px}.mk-advanced-source{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:2px 12px;color:var(--muted);font-size:12px;line-height:1.4;margin-bottom:8px}.mk-advanced-source a{color:var(--gold);display:inline-flex;align-items:center;min-height:44px;text-decoration:underline;text-underline-offset:3px}.mk-advanced-mount{position:relative}.mk-advanced-mount p{color:var(--muted);font-size:13px;line-height:1.5;margin:4px 0 10px}.mk-advanced-mount[data-state=connecting]{overflow:hidden}.mk-advanced-mount[data-state=connecting] iframe:not([hidden]){position:absolute;top:0;left:0;opacity:0;pointer-events:none}.mk-advanced-mount iframe[hidden]{display:none}.mk-advanced-mount iframe{box-sizing:border-box;display:block;width:100%;max-width:100%;height:clamp(350px,52vh,550px);border:1px solid var(--line);border-radius:8px;background:var(--bg)}.mk .mk-route-switch{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:4px;margin:4px 0 19px}.mk .mk-route-switch button{min-height:44px;border:0;border-radius:10px;background:transparent;color:var(--muted);font-size:16px;font-weight:600;letter-spacing:-.02em}.mk .mk-route-switch button[aria-pressed=true]{background:var(--gold-wash);color:var(--gold);box-shadow:0 1px 4px #0003}.mk .mk-route-switch button:focus-visible{outline:2px solid var(--gold);outline-offset:1px}.mk{color:inherit;font-variant-numeric:tabular-nums}.mk button{font:inherit;cursor:pointer}.mk button:disabled{opacity:.37;cursor:default}.mk h1{font-size:clamp(30px,4vw,42px);line-height:1.12;letter-spacing:-.05em;margin:6px 0 7px}.mk h3{font-size:17px;margin:0 0 8px}.mk-over,.mk-tablehead,.mk-ticks,.mk-demo,.mk-muted,.mk-kv span{color:var(--muted)}.mk-over{font-size:10px;letter-spacing:.13em;font-weight:700}.mk-demo{font-size:11px;line-height:1.5;margin:13px 0}.mk-muted{font-size:13px}.mk-hdr,.mk-controls,.mk-actions,.mk-kv,.mk-ticks,.mk-id,.mk-stock,.mk-tablehead{display:flex;align-items:center;justify-content:space-between;gap:12px}.mk-hdr{margin:4px 0 22px}.mk-actions{margin:16px 0;justify-content:flex-start}.mk-quote-trades{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:16px 0}.mk-quote-trades .mk-limit-entry{grid-column:1/-1}@media(min-width:560px){.mk-quote-trades:has(.mk-limit-entry){grid-template-columns:repeat(3,minmax(0,1fr))}.mk-quote-trades .mk-limit-entry{grid-column:auto}}.mk-up{color:var(--up)}.mk-down,.mk-error{color:var(--down)}.mk-box,.mk-indices>div{background:var(--panel);border:1px solid var(--line);border-radius:15px}.mk-box{padding:19px;margin:16px 0}.mk-indices{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:18px 0}.mk-indices>div{padding:12px 10px}.mk-indices span,.mk-indices strong,.mk-indices small{display:block}.mk-indices span,.mk-ticks{font-size:11px}.mk-indices strong{margin:8px 0;font-size:clamp(14px,2.7vw,20px)}.mk-indices small{font-size:12px}.mk-search,.mk-tabs{display:flex;align-items:center;gap:6px}.mk-search{padding:9px 12px;background:var(--panel);border:1px solid var(--line);border-radius:11px}.mk-search span{font-size:22px}.mk-search input,.mk-qty{background:transparent;color:inherit;border:0;font:inherit;width:100%;min-width:0}.mk-search input:focus{outline:0}.mk-search:focus-within{outline:2px solid var(--gold)}.mk-controls{margin:16px 0 12px}.mk-tabs{padding:3px;background:var(--panel);border-radius:10px;width:max-content}.mk-tabs button,.mk-back,.mk-text{border:0;background:transparent;color:var(--muted)}.mk-tabs button{padding:6px 12px;font-size:13px;border-radius:7px}.mk-tabs button.sel{background:var(--gold-wash);color:var(--gold)}.mk-back{font-size:13px!important;margin:0 0 14px;padding:6px 0}.mk-text{font-size:12px!important}.mk-tablehead,.mk-stock{display:grid;grid-template-columns:minmax(0,1fr) 58px minmax(84px,auto);gap:10px}.mk-tablehead{font-size:11px;padding:10px 0;border-bottom:1px solid var(--line)}.mk-tablehead :last-child{text-align:right}.mk-stock{width:100%;background:transparent;border:0;border-bottom:1px solid var(--line);text-align:left;color:inherit;padding:13px 0}.mk-stock:hover{background:#f5f0e90a}.mk-id{justify-content:flex-start;gap:10px;min-width:0}.mk-id b,.mk-id small,.mk-quotevalue b{display:block}.mk-id b{font-size:15px}.mk-id small{color:var(--muted);font-size:11px;margin-top:3px}.mk-mark{flex:none;display:grid;place-items:center;background:var(--gold-wash);border-radius:11px;width:34px;height:34px;font-size:10px;font-weight:800;color:var(--gold)}.mk-1211{background:#372824;color:#f0b3a9}.mk-9988{background:#3d2e25;color:#f0c085}.mk-0700{background:#303138;color:#c8cee1}.mk-quotevalue{text-align:right}.mk-change{font-size:12px;font-weight:650}.mk-mini{width:58px;height:24px}.mk-chart{width:100%;height:146px;margin:18px 0 4px}.mk-period{margin:12px auto 0}.mk-big{font-size:34px;font-weight:650;letter-spacing:-.04em;margin:5px 0}.mk-pill,.mk-secondary,.mk-primary{border:1px solid var(--gold-dim);background:transparent;color:var(--gold);border-radius:12px;padding:10px 14px}.mk-pill{font-size:13px!important}.mk-primary,.mk-secondary{display:block;width:100%;min-height:44px;font-weight:650!important}.mk-primary{background:var(--gold);border-color:var(--gold);color:var(--accent-ink)}.mk-kv{padding:12px 0;border-bottom:1px solid var(--line);font-size:14px}.mk-kv:last-child{border:0}.mk-kv strong{text-align:right}.mk-label{display:block;margin:15px 0 7px;color:var(--muted);font-size:13px}.mk-qty{padding:12px;background:var(--bg);border:1px solid var(--line);border-radius:9px;box-sizing:border-box}.mk-error{font-size:13px;margin-top:4px}.mk-check{display:grid;place-items:center;width:45px;height:45px;background:var(--gold-wash);color:var(--gold);border-radius:50%;font-size:23px;margin-bottom:13px}.mk-pos{font-size:11px;text-align:right;color:var(--muted)}.mk-empty{padding:22px 0;color:var(--muted)}@media(max-width:350px){.mk-mini,.mk-pos{display:none}.mk-stock,.mk-tablehead{grid-template-columns:1fr 84px}.mk-tablehead span:nth-child(2){display:none}}</style>';
 return style+'<div class="mk">'+html+'</div>';
}
