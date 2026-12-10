// A single social profile owns two independent local demonstration accounts.
// The active account lives in the familiar top-level S fields used by the demo.
const SECURITIES_ACCOUNTS = Object.freeze({
  'NF-DEMO-01': {id:'NF-DEMO-01',name:'Jamie Lee',label:'Personal',cardLast4:'4821'},
  'NF-DEMO-02': {id:'NF-DEMO-02',name:'Jamie Lee',label:'Long-term',cardLast4:'6933'}
});
const ACCOUNT_FIELDS = ['cash','card','usdc','holdings','symbol','list','pulseWatch','showPositions','frozen','orders','activity','agentIntents','agentConversations','agentBrief','agentName'];
function currentSecuritiesAccount() {
  return SECURITIES_ACCOUNTS[S.activeSecuritiesId] || SECURITIES_ACCOUNTS['NF-DEMO-01'];
}
function securitiesSeed(id) {
  if(id==='NF-DEMO-02')return {cash:42000,card:800,usdc:25,holdings:{'0941':240,'01709':1000},
    symbol:'0941',list:['0941','01709','AAPL'],pulseWatch:['hsi','ftse'],showPositions:false,frozen:false,orders:[],activity:[],agentIntents:[],agentConversations:[],agentBrief:null,agentName:''};
  return {cash:8600,card:2400,usdc:150,holdings:{'0700':40,'9988':75,'1211':10,'0941':50},
    symbol:'1211',list:['0700','9988','1211','0941'],pulseWatch:['hsi','sse','nikkei'],showPositions:false,frozen:false,orders:[],activity:[],agentIntents:[],agentConversations:[],agentBrief:null,agentName:''};
}
function initSecuritiesAccounts() {
  S.activeSecuritiesId=currentSecuritiesAccount().id;
  if(!S.accountBook || typeof S.accountBook!=='object' || Array.isArray(S.accountBook)) S.accountBook={};
  const defaults=securitiesSeed(S.activeSecuritiesId);
  for(const f of ACCOUNT_FIELDS)if(S[f]==null)S[f]=defaults[f];
}
function switchSecuritiesAccount(id) {
  if(!Object.hasOwn(SECURITIES_ACCOUNTS,id)||currentSecuritiesAccount().id===id)return;
  initSecuritiesAccounts();
  if(typeof closeAgentName==='function')closeAgentName(false);
  if(typeof tradeSheetClose==='function')tradeSheetClose(false);
  closeArti();
  if(typeof nfAgentClarify!=='undefined') nfAgentClarify=null;
  if(typeof nfArti!=='undefined'){
    nfArti.turns=[];nfArti.context=null;nfArti.opener=null;nfArti.evidence=false;
  }
  marketDraft=null;marketLastOrder=null;marketSegment='All';marketSearch='';marketView='';marketSort=false;marketPeriod='1D';
  walletPending=null;walletReceipt=null;walletDraft={source:'cash',input:'',merchant:'Central Coffee'};
  contactlessReset();
  const current=currentSecuritiesAccount().id;
  S.accountBook[current]=Object.fromEntries(ACCOUNT_FIELDS.map(k=>[k,S[k]]));
  const next={...securitiesSeed(id),...(S.accountBook[id]||{})};
  for(const f of ACCOUNT_FIELDS)S[f]=next[f];
  delete S.accountBook[id];
  S.activeSecuritiesId=id;save();go('tradingAccount');toast(SECURITIES_ACCOUNTS[id].label+' account selected');
}
function securitiesSwitcher() {
  const current=currentSecuritiesAccount();
  return '<div class="wbox" style="padding:14px"><h2 class="wsect" style="margin:0 0 9px">Securities account</h2><div class="wchips">'+Object.values(SECURITIES_ACCOUNTS).map(a=>'<button class="wchip '+(a.id===current.id?'chon':'')+'" aria-pressed="'+(a.id===current.id)+'" onclick="switchSecuritiesAccount(\''+a.id+'\')">'+a.label+'</button>').join('')+'</div><p class="wfine" style="margin:10px 0 0">Jamie Lee · '+current.id+'</p></div>';
}
function securitiesViewOrder(index) {
  const order=S.orders[index];if(!order)return;marketDraft=null;marketLastOrder=order;go('receipt');
}
function securitiesRecentOrders() {
  const list=(S.orders||[]).slice(0,5);
  return '<h3 id="account-recent-orders" tabindex="-1" class="wsect">Recent orders</h3><div class="wbox">'+(list.length?list.map((o,i)=>{
    const name=STOCKS[o.symbol]?.name || o.symbol;
    return walletItem(walletSafe(o.side)+' '+walletSafe(name),walletSafe(o.qty)+' shares · Simulated fill',walletHK(o.total),'securitiesViewOrder('+i+')','↗');
  }).join(''):'<p class="wfine">Orders confirmed in this account appear here.</p>')+'</div>';
}
