// The account agent uses the same wallet forms, confirmation controls and balance checks as direct navigation.
function agentMoneyButton(label, action, {account=currentSecuritiesAccount().id, input='', merchant='', source='cash', target=''}={}) {
  const attrs={account,action,input,merchant,source,target};
  return '<button type="button" '+Object.entries(attrs).map(([k,v])=>'data-'+k+'="'+walletSafe(v)+'"').join(' ')+' onclick="agentMoneyOpen(this)">'+walletSafe(label)+'</button>';
}
function agentMoneyOpen(button) {
  const {action,account,input,merchant,source,target}=button.dataset;
  if(account!==currentSecuritiesAccount().id){toast('This request belongs to a different account.');return;}
  if(action==='switch'){
    if(Object.hasOwn(SECURITIES_ACCOUNTS,target))switchSecuritiesAccount(target);
    return;
  }
  if(!['pay','topup','card','wallet','account','activity','orders'].includes(action))return;
  closeArti();
  if(action==='pay'||action==='topup'){
    walletPending=null;
    walletDraft={source:source==='usdc'&&action==='topup'?'usdc':'cash',input:input||'',merchant:walletMerchants.includes(merchant)?merchant:''};
    if(action==='pay')walletDraft.source='cash';
    go(action);
    if(input&&(action==='topup'||walletDraft.merchant))walletReview(action==='pay'?'payment':'topup');
    return;
  }
  if(action==='orders'||action==='activity'){
    go(action==='orders'?'tradingAccount':'wallet');
    const heading=document.getElementById(action==='orders'?'account-recent-orders':'wallet-recent-activity');
    heading?.focus({preventScroll:true});heading?.scrollIntoView({block:'center'});
    return;
  }
  go(action==='account'?'tradingAccount':action);
}
function agentMoneyReply(text, buttons=[], extra={}) {
  return {body:'<p>'+text+'</p>'+(buttons.length?'<div class="nfarti-actions">'+buttons.join('')+'</div>':''),actions:[],...extra};
}
function agentMoneyAmount(text){
  if(/[-−]\s*(?:hk\$|hkd|usdc|\$)\s*\d/i.test(text))return null;
  const raw=text.match(/[-+−]?\s*(?:\d[\d,]*(?:\.\d+)?|\.\d+)(?:\s*k\b)?/ig)||[];
  if(!raw.length)return '';
  const word=raw[0].trim().replace(/\s+/g,'');
  if(raw.length!==1 || !/^\+?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?k?$/i.test(word))return null;
  const value=Number(word.replace(/[,k]/ig,''))*(/k$/i.test(word)?1000:1);
  return value>0&&value<=999999999?String(walletRound(value)):null;
}
function agentMoneyMerchant(text) {
  return walletMerchants.find(m=>text.includes(m.toLowerCase()) || (m==='Harbour Market'&&text.includes('harbor market'))) || '';
}
function agentMoneyHistory(orders) {
  if(orders&&!securitiesBalanceVisible())return agentMoneyReply('Open Trading Account to see recent orders.',[agentMoneyButton('View account orders','orders')]);
  if(!orders&&!walletBalanceVisible())return agentMoneyReply('Open Wallet to see recent transactions.',[agentMoneyButton('View wallet activity','activity')]);
  if(balancesHidden())return agentHiddenBalanceReply();
  const account=currentSecuritiesAccount(), records=(orders?S.orders:S.activity)||[];
  const title=orders?'orders':'wallet transactions';
  const summary=records.length?account.label+' · '+Math.min(records.length,5)+' most recent '+title+'.':account.label+' has no demo '+title+' yet.';
  const rows=records.slice(0,5).map(r=>orders?[r.side+' '+(STOCKS[r.symbol]?.name||r.symbol),r.qty+' shares · '+walletHK(r.total)]:[r.title,(r.amount<0?'−':'+')+walletHK(Math.abs(r.amount))]);
  const list=rows.length?'<dl class="nfarti-data">'+rows.map(([name,value])=>'<div><dt>'+walletSafe(name)+'</dt><dd>'+walletSafe(value)+'</dd></div>').join('')+'</dl>':'';
  const button=agentMoneyButton(orders?'View account orders':'View wallet activity',orders?'orders':'activity');
  return {body:'<p>'+walletSafe(summary)+'</p>'+list+'<div class="nfarti-actions">'+button+'</div>',actions:[]};
}
function agentMoneyTarget(q) {
  return Object.values(SECURITIES_ACCOUNTS).find(a=>q.includes(a.id.toLowerCase())||(a.label==='Long-term'?/\blong[\s-]?term\b/.test(q):/\bpersonal\b/.test(q)));
}
function agentMoneyAccountChoice(target){
  const account=currentSecuritiesAccount(),other=Object.values(SECURITIES_ACCOUNTS).filter(a=>a.id!==account.id);
  if(target?.id===account.id)return agentMoneyReply('Your '+walletSafe(account.label)+' account is already selected.',[agentMoneyButton('View account','account')]);
  return agentMoneyReply('You’re using the '+walletSafe(account.label)+' account. Select '+(target?'the '+walletSafe(target.label)+' account':'another account')+' to use its balances, card and Agent history.',(target?[target]:other).map(a=>agentMoneyButton('Switch to '+a.label,'switch',{target:a.id})));
}
function agentMoneyRequest(msg) {
  let q=String(msg).toLowerCase().trim();
  const availableCash=typeof limitAvailableCash==='function'?limitAvailableCash():Number(S.cash)||0;
  const account=currentSecuritiesAccount(),last=typeof nfArti!=='undefined'?nfArti.turns.at(-1)?.a?.moneyDraft:null;
  const prior=last?.account===account.id?last:null;
  if(prior&&/^(?:cancel|never ?mind|forget it|stop)[.!]?$/i.test(q))return agentMoneyReply('Draft cancelled.');
  if(/\b(?:do not|don’t|don't|never|cancel|avoid)\b/.test(q))return null;
  const following=prior&&(/^(?:hk\$|hkd|usdc|\$)?\s*[+−-]?\s*\d[\d,.]*(?:\s*k)?\s*(?:hkd|usdc|dollars)?[.!]?$/i.test(q)||walletMerchants.some(m=>q===m.toLowerCase())||q==='harbor market');
  if(following)q=prior.request+' '+q.replace(/[.!]$/,'');
  const target=agentMoneyTarget(q);
  if(/\b(?:accounts|account selector|account switcher)\b/.test(q)&&/\b(?:show|list|view|see|which|what|open)\b/.test(q)&&!/\b(?:orders|history|activity|holdings|exposure|balance|balances|portfolio)\b/.test(q)){
    const others=Object.values(SECURITIES_ACCOUNTS).filter(a=>a.id!==account.id);
    return agentMoneyReply('Your '+walletSafe(account.label)+' account is selected. You can view its portfolio or switch to '+walletSafe(others[0].label)+'.',[agentMoneyButton('View account','account'),...others.map(a=>agentMoneyButton('Switch to '+a.label,'switch',{target:a.id}))]);
  }
  const switchAccount=/\b(?:switch|change|select|use|open|choose)\b/.test(q)&&/\baccount(?:s)?\b/.test(q)&&!/(?:pay\b|add\b|transfer|top[ -]?up|mov(?:e|ing)|buy|sell|trade|balance|activity|recent|history)/.test(q);
  if(switchAccount&&(target||/switch|change|select|choose|another|other/.test(q)))return agentMoneyAccountChoice(target);
  const orders=/\borders?\b/.test(q)&&/\b(recent|past|last|history|completed|filled|previous|status|mine|my|show|view|check|list)\b/.test(q)&&!/\b(buy|sell|draft|place|create|submit|cancel|edit|limit|market|stop)\b/.test(q);
  const activity=/\b(?:wallet|account|card) activity\b|\b(?:recent|past|last|history of|show my|see my|view my)\s+(?:card |wallet )?(?:transactions?|payments?|transfers?|spending)\b|\b(?:transactions?|payments?|transfers?|spending) history\b/.test(q);
  if(/\b(?:manage|open|show|view|check)\b/.test(q)&&/\b(?:debit card|card controls|card settings|card status)\b|\bmanage (?:my |the )?card\b/.test(q)&&!/\b(?:balance|spend|spending|activity|transactions)\b/.test(q)){
    if(target&&target.id!==account.id)return agentMoneyAccountChoice(target);
    return agentMoneyReply('Your '+walletSafe(account.label)+' debit card ending '+account.cardLast4+' is '+(S.frozen?'frozen.':'active.'),[agentMoneyButton('Open card controls','card')]);
  }
  const cardControl=/\b(?:unfreeze|freeze|unlock|lock|block|unblock|pause|unpause)\b/.test(q)&&/card/.test(q);
  const pay=/\b(?:pay|purchase|spend)\b/.test(q)&&!/\b(?:shared|share|discuss|discussed|read|reading|post|write|story|points?|rewards?)\b/.test(q)&&!(/\b(?:can i spend|available|able to spend|how much|balance|buying power|paid|points?|rewards?|dividend|interest|yield|tax(?:es)?|fees?)\b/.test(q));
  const topup=/\b(?:top[ -]?up|load|reload)\b/.test(q)||(/\b(?:move|transfer|add|fund|convert|put|send)\b/.test(q)&&/\b(?:card|debit)\b/.test(q));
  const balance=/\b(?:balance|balances|funds available|available to spend|can i spend)\b/.test(q)&&/\b(?:card|wallet|cash|usdc|spend|account)\b/.test(q);
  if(!orders&&!activity&&!cardControl&&!pay&&!topup&&!balance)return null;
  if(target&&target.id!==account.id)return agentMoneyAccountChoice(target);
  if(orders||activity)return agentMoneyHistory(orders);
  if(cardControl){
    const enabled=!/\b(unfreeze|unlock|unblock|unpause)\b/.test(q);
    return agentMoneyReply('Your '+walletSafe(account.label)+' card ending '+account.cardLast4+' is '+(S.frozen?'frozen.':'active.')+(Boolean(S.frozen)===enabled?'':' Select <b>'+(enabled?'Freeze card':'Unfreeze card')+'</b> in Card controls to confirm.'),[agentMoneyButton('Open card controls','card')]);
  }
  if(balance&&!topup&&!pay){
    if(!/\b(?:card|wallet|usdc|spend)\b/.test(q)){
      if(!securitiesBalanceVisible())return agentTradingAccountReply();
      if(balancesHidden())return agentHiddenBalanceReply();
      return agentMoneyReply('Your available securities cash is <b>'+walletHK(availableCash)+'</b>.',[agentMoneyButton('Trading Account','account')]);
    }
    if(!walletBalanceVisible())return agentMoneyReply('Open Wallet to see your card and crypto balances.',[agentMoneyButton('Open Wallet','wallet')]);
    if(balancesHidden())return agentHiddenBalanceReply();
    return agentMoneyReply('Your card has <b>'+walletHK(S.card)+'</b>. Your crypto wallet has '+walletNumber(S.usdc)+' USDC.',[agentMoneyButton('Open Wallet','wallet')]);
  }
  const form=topup?'topup':'pay',merchant=agentMoneyMerchant(q);
  const source=topup&&/\b(?:usdc|crypto|stablecoin)\b/.test(q)?'usdc':'cash';
  const draft={account:account.id,request:q};
  const fields={merchant,source};
  if((/\b(?:from|off) (?:my |the )?(?:debit )?card\b/.test(q)&&topup)||(/\b(?:withdraw|bank|fps|external)\b|\b(?:top[ -]?up|fund|transfer to|add money to) (?:my |the )?(?:securities|trading|brokerage) account\b/.test(q)&&topup)){
    return agentMoneyReply('Card top-ups in this demo move securities cash or USDC onto your debit card. Open Wallet to see the available sources.',[agentMoneyButton('Open wallet','wallet')]);
  }
  if(/\b(?:eur|usd|gbp|btc|eth|rmb|cny|yuan|euros|bitcoin|ether|dai|usdt)\b|us\$|[€£¥]/i.test(q)||(!topup&&/\b(?:usdc|crypto)\b/.test(q))){
    return agentMoneyReply(topup?'Use HKD from securities cash or USDC from the crypto wallet. Choose a supported source and amount.':'Demo merchants take HKD from your card. Choose an HKD payment amount.',[agentMoneyButton(topup?'Choose funding source':'Open payment',form,fields)]);
  }
  const input=agentMoneyAmount(q);
  if(input===null)return agentMoneyReply('Enter one positive amount with up to two decimal places.',[agentMoneyButton(topup?'Enter top-up amount':'Enter payment amount',form,fields)]);
  if(source==='usdc'&&/hk\$|\bhkd\b|\bdollars\b|\$/.test(q)){
    return agentMoneyReply('Crypto top-ups take an amount in USDC. At the demo rate, each USDC adds HK$7.80 to the card. Enter the amount of USDC to convert.',[agentMoneyButton('Enter USDC amount','topup',fields)]);
  }
  if(!topup&&S.frozen)return agentMoneyReply('Your '+walletSafe(account.label)+' card is frozen. Open Card controls to unfreeze it before paying.',[agentMoneyButton('Open card controls','card')]);
  if(!input||(!topup&&!merchant)){
    const missing=[];
    if(!topup&&!merchant)missing.push('a demo merchant (Central Coffee, Harbour Market or Studio Books)');
    if(!input)missing.push(source==='usdc'?'an amount in USDC':'an HKD amount');
    return agentMoneyReply('I need '+missing.join(' and ')+' to prepare your '+(topup?'card top-up':'payment')+'.',[agentMoneyButton(topup?'Open top-up':'Choose payment details',form,{...fields,input:input||''})],{moneyDraft:draft});
  }
  const amount=Number(input),available=topup?(source==='cash'?availableCash:S.usdc):S.card,value=source==='usdc'?walletNumber(amount)+' USDC':walletHK(amount);
  if(amount>available){
    const fromSecurities=topup&&source==='cash';
    const location=fromSecurities?'securities cash':topup?'crypto wallet':'card balance';
    const showAmount=!balancesHidden()&&(fromSecurities?securitiesBalanceVisible():walletBalanceVisible());
    const avail=showAmount?(source==='usdc'?walletNumber(available)+' USDC':walletHK(available))+' available in':'amount available in';
    return agentMoneyReply('This exceeds the '+avail+' your '+location+'.',[agentMoneyButton('Edit amount',form,fields)]);
  }
  let explanation;
  if(topup){
    explanation='Move <b>'+value+'</b> from '+(source==='usdc'?'your crypto wallet':'securities cash')+' to your debit card ending '+account.cardLast4+'.';
    if(source==='usdc')explanation+=' At the demo rate, the card receives '+walletHK(walletRound(amount*walletFX))+'.';
  }else{
    explanation='Pay <b>'+value+'</b> to '+walletSafe(merchant)+' with your debit card ending '+account.cardLast4+'.';
  }
  return agentMoneyReply(explanation+' Confirm in Wallet when ready.',[agentMoneyButton(topup?'Review transfer':'Review payment',form,{...fields,input})]);
}
