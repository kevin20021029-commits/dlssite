(() => {
  'use strict';
  const demoNames = ['Jamie Lee', 'Jamie Alex Lee'];
  const jobs = ['Employed', 'Self-employed', 'Retired', 'Student', 'Other'];
  const taxLocations = ['Hong Kong only', 'Hong Kong and another jurisdiction'];
  let panel = '';
  let vaultFromAccount = false;
  let faceStage = 'ready';

  const steps = [
    { id: 'id', title: 'Add an identity document', ask: 'I’ll use the ID in your private Vault to prepare your details. You get to check them next.', next: 'Open Document Vault' },
    { id: 'details', title: 'Check the details I read', ask: 'I’ve filled in the name and birth date from the sample ID. Please check the details before we continue.', next: 'Review ID details' },
    { id: 'face', title: 'Verify your face', ask: 'We’ll match a face capture to the ID in your Vault. The demo uses a sample capture, so your camera stays off.', next: 'Open face check' },
    { id: 'address', title: 'Add proof of address', ask: 'Add the sample address statement to your Vault. Your documents stay separate from your public investing profile.', next: 'Open Document Vault' },
    { id: 'declarations', title: 'Complete two declarations', ask: 'Choose the sample employment and tax details for this application.', next: 'Add declarations' },
    { id: 'review', title: 'Review your application', ask: 'Check the application and give your consent to send it for simulated review.', next: 'Review application' }
  ];
  const api = () => window.Sean;
  const state = () => api().state;
  const kyc = () => state().kyc;
  const esc = x => api().esc(String(x ?? ''));
  const nextIndex = () => steps.findIndex(step => !kyc()[step.id]);
  const locked = () => ['pending','approved'].includes(kyc().status);
  function button(action, label, secondary = false, attrs = '') {
    return '<button type="button" class="sa-action'+(secondary?' sa-action-secondary':'')+'" data-act="auth-'+action+'" '+attrs+'>'+label+'</button>';
  }
  function command(action, name) {
    return '<button type="button" class="sa-link" data-act="auth-'+action+'">'+name+'</button>';
  }
  function frame(title, body, eyebrow, icon = 'lock') {
    return '<section class="sa-flow" aria-label="'+esc(title)+'"><div class="sa-kicker">'+api().icon(icon)+'<span>'+eyebrow+'</span></div><h2 class="sa-title" tabindex="-1">'+esc(title)+'</h2>'+body+'</section>';
  }
  const prose = text => '<p class="sa-copy">'+text+'</p>';
  const actions = body => '<div class="sa-actions">'+body+'</div>';
  function facts(pairs) {
    return '<dl class="sa-facts">'+pairs.map(([key,value])=>'<div><dt>'+esc(key)+'</dt><dd>'+esc(value)+'</dd></div>').join('')+'</dl>';
  }
  function record(body) {
    return '<div class="sa-record">'+body+'</div>';
  }
  function input(name, text, value, extra) {
    return '<label class="sa-field"><span>'+text+'</span><input name="'+name+'" value="'+esc(value)+'" '+extra+'></label>';
  }
  function options(name, text, values, selected) {
    return '<label class="sa-field"><span>'+text+'</span><select name="'+name+'" required><option value="">Choose an option</option>'+values.map(value=>'<option'+(value===selected?' selected':'')+'>'+esc(value)+'</option>').join('')+'</select></label>';
  }
  function submitButton(label) {
    return '<button type="submit" class="sa-action">'+label+'</button>';
  }
  function back() {return command('back','Back to Agent');}
  function pendingLevel() {return state().pending?.level;}
  function intentName() {
    const intent=state().pending?.intent;
    const labels = {'social-like':'like this post','social-post':'publish a post','social-comment':'join this discussion','social-save':'save this post'};
    return labels[intent?.kind] || (pendingLevel()==='trade'?'continue to trading':'join the community');
  }
  function redraw(){api().save();api().render();}
  function returnToIntent(){
    const task=state().pending;
    if(!task) {api().closeAgent();return;}
    if(task.level==='trade'&&kyc().status!=='approved')return;
    if(!state().profile)return;
    state().pending=null;
    if(task.level==='trade')delete kyc().returnIntent;
    panel='';vaultFromAccount=false;
    api().save();
    api().closeAgent();
    if(task.intent)api().resume(task.intent);
  }
  function start(level, intent){
    if(!['trade','social'].includes(level))return false;
    panel='';vaultFromAccount=false;faceStage='ready';
    const k=kyc();
    const target=intent || (level==='trade'?k.returnIntent:null) || null;
    state().pending={level,intent:target};
    if(level==='trade'){
      k.returnIntent=target;
      if(!k.status||k.status==='none')k.status='in-progress';
    }
    api().save();api().openGate();
    return false;
  }
  function nextStepTitle(){
    if(kyc().status !== 'in-progress' || !state().profile)return '';
    return steps[nextIndex()]?.title || '';
  }
  function openVault(){
    panel='vault'; vaultFromAccount=true;
    api().openGate();
  }

  function profileForm(){
    const trading=pendingLevel()==='trade';
    const explanation=trading
      ? 'Start with a demo profile. Then I’ll guide you through opening a trading account here and bring you back to your request.'
      : 'Create a community profile to '+intentName()+'. I’ll bring you straight back to it. You can participate without opening a trading account.';
    const form='<form data-form="auth-profile" class="sa-form">' +
      input('name','Display name','Jamie Lee','required maxlength="36" autocomplete="off"')+
      input('handle','Public handle','jamie.lee','required minlength="2" maxlength="24" pattern="[A-Za-z0-9._]{2,24}" title="2–24 letters, numbers, dots or underscores" autocomplete="off" spellcheck="false" autocapitalize="none"')+
      '<details class="sa-personalize"><summary>Personalize your Agent</summary>'+
      input('agentName','Agent name','Atlas','maxlength="24" autocomplete="off"')+'</details>'+
      submitButton('Create demo profile')+'</form>';
    return frame('Create your profile',prose(explanation)+form+command('later','Keep browsing'),'Community profile','account');
  }
  function chat(){
    const k=kyc();
    if(!state().profile)return profileForm();
    if(pendingLevel()==='social')return frame('Your profile is ready',prose('You can '+intentName()+' now.')+actions(button('return','Continue')),'Community profile','account');
    if(k.status==='pending') return frame('Your application is under review',
      prose('Your demo application has been submitted. You can keep browsing while it is pending.')+
      record(facts([['Application','Submitted'],['Documents','2 saved in Vault'],['Status','Awaiting review']]))+
      actions(button('approve','Simulate approval')+button('later','Keep browsing',true))+
      '<small class="sa-note">Preview control · This simulates a separate reviewer’s decision.</small>','Trading account','shield');
    if(k.status==='approved') return frame('Your trading account is ready',
      prose('Your demo application has been approved. You can now return to the action you started.')+
      actions(button('return','Continue')+button('later','Keep browsing',true)),'Trading account','check');
    const index=Math.max(nextIndex(),0), step=steps[index];
    const chips=steps.map((_,i)=>'<i class="'+(i<index?'done':i===index?'current':'')+'"></i>').join('');
    return frame(step.title, '<div class="sa-progress" aria-label="Step '+(index+1)+' of '+steps.length+'">'+chips+'</div>'+prose(step.ask)+
      actions(button('next',step.next)+button('later','Save & keep browsing',true))+
      (['id','address'].includes(step.id)?'':command('vault','Open Document Vault')),'Trading account · '+(index+1)+' of '+steps.length,'shield');
  }
  function vaultRow(id, title, saved, description) {
    return '<button type="button" data-act="auth-doc-'+id+'" class="sa-vault-row"><span class="sa-file-icon">'+api().icon('file')+'</span><span><strong>'+title+'</strong><small>'+description+'</small></span><span class="sa-status">'+(saved?'Saved':vaultFromAccount?'Empty':'Add')+'</span></button>';
  }
  function vault(){
    const k=kyc();
    return frame('Document Vault', prose('These sample documents are private to your demo application.')+
      '<div class="sa-vault-files">'+vaultRow('id','Identity document',k.id,'Sample ID · front and back')+vaultRow('address','Proof of address',k.address,'Sample utility statement')+'</div>'+
      (vaultFromAccount?command('later','Close Vault'):back()),'Private workspace','lock');
  }
  function doc(id){
    const k=kyc(),isId=id==='id', saved=!!k[id];
    const label=isId?'Identity document':'Proof of address';
    const rows=isId?[['Document','Sample identity card'],['Name','Jamie Lee'],['Date of birth','14 May 1992']]:
      [['Document','Sample utility statement'],['Account holder','Jamie Lee'],['Address','Demo residence, Hong Kong']];
    const description=saved?'This sample is saved in your Vault.':(vaultFromAccount?'This document slot is empty.':'Use this sample file to try the upload. You can review it before saving.');
    return frame(label,prose(description)+((!vaultFromAccount||saved)?record(facts(rows)):'')+
      actions(!locked()&&!saved&&!vaultFromAccount?button('save-'+id,'Upload sample to Vault'):'')+
      command('vault','Back to Vault')+(!vaultFromAccount?back():''),'Document Vault · private');
  }
  function detail(){
    return frame('Review ID details',prose('Check the details extracted from the sample ID. Choose the corrected sample name to try an edit.')+
      '<form data-form="auth-details" class="sa-form">'+options('legalName','Name on application',demoNames,kyc().legalName||demoNames[0])+
      facts([['Date of birth','14 May 1992']])+submitButton('Confirm these details')+'</form>'+back(),'Private identity check');
  }
  function face(){
    const body=faceStage==='capture'?
      prose('The sample face is centered. Choose a result to finish this simulated check.')+actions(button('face-pass','Use successful match')+button('face-retry','Try an unclear capture',true)):
      prose(faceStage==='retry'?'The sample capture was unclear. Center the sample face and try again.':'Use the sample capture to try the liveness check. No camera access is required.')+
      actions(button('face-start',faceStage==='retry'?'Retry sample capture':'Start sample capture'));
    return frame('Face verification','<div class="sa-face" aria-hidden="true"><svg viewBox="0 0 100 100" fill="none"><path d="M12 32V16q0-5 5-5h16m34 0h16q5 0 5 5v16m0 36v16q0 5-5 5H67m-34 0H17q-5 0-5-5V68"/><ellipse cx="50" cy="43" rx="16" ry="21"/><path d="M23 77c7-18 19-18 27-18s20 0 27 18"/></svg></div>'+body+back(),'Private face check','camera');
  }
  function declarations(){
    return frame('Employment and tax',prose('Use sample answers to complete this walkthrough.')+
      '<form data-form="auth-declarations" class="sa-form">'+options('employment','Employment status',jobs,kyc().employment)+
      options('tax','Tax residence',taxLocations,kyc().tax)+submitButton('Save declarations')+'</form>'+back(),'Private declarations');
  }
  function review(){
    const k=kyc();
    return frame('Review and submit',prose('Check your sample application. Your trade will still need its own review and confirmation.')+
      record(facts([['Legal name',k.legalName],['Vault','ID and address statement'],['Face check','Matched'],['Employment',k.employment],['Tax residence',k.tax]]))+
      '<form data-form="auth-review" class="sa-form"><label class="sa-consent"><input type="checkbox" name="consent" required> <span>I confirm these sample details and agree to submit the demo application.</span></label>'+submitButton('Submit demo application')+'</form>'+back(),'Trading account · review','shield');
  }
  function render(){
    if(panel==='vault')return vault();
    if(['id','address'].includes(panel))return doc(panel);
    if(panel==='details')return detail();
    if(panel==='face')return face();
    if(panel==='declarations')return declarations();
    if(panel==='review')return review();
    return chat();
  }
  function act(action){
    if(!action?.startsWith('auth-'))return false;
    const key=action.slice(5),k=kyc();
    if(key==='later'){
      panel='';vaultFromAccount=false;faceStage='ready';api().closeAgent();return true;
    }
    if(key==='return'){returnToIntent();return true;}
    if(key==='vault'){panel='vault';api().render();return true;}
    if(key==='back'){panel='';vaultFromAccount=false;faceStage='ready';api().render();return true;}
    if(key==='doc-id'||key==='doc-address'){if(panel==='vault')panel=key.slice(4);api().render();return true;}
    if(key==='approve'){
      if(state().profile&&k.status==='pending'){
        k.status='approved';k.approvedAt=new Date().toISOString();api().save();
        api().toast('Demo trading account approved.');
        returnToIntent();
      }
      return true;
    }
    if(!state().profile || locked() || vaultFromAccount || pendingLevel()!=='trade')return true;
    if(key==='next'){
      const step=steps[nextIndex()];
      if(step)panel=['id','address'].includes(step.id)?'vault':step.id;
    }
    if((key==='save-id'||key==='save-address')&&panel===key.slice(5)){
      const doc=key.slice(5);k[doc]=true;panel='';
    }
    if(panel==='face'&&k.details){
      if(key==='face-start')faceStage='capture';
      if(key==='face-retry'&&faceStage==='capture')faceStage='retry';
      if(key==='face-pass'&&faceStage==='capture'){k.face=true;faceStage='ready';panel='';}
    }
    redraw();return true;
  }
  function submit(action,form){
    if(!action?.startsWith('auth-'))return false;
    if(typeof form.reportValidity==='function'&&!form.reportValidity())return true;
    const values=new FormData(form),read=k=>String(values.get(k)||'').trim();
    const k=kyc();
    if(action==='auth-profile'&&!state().profile&&state().pending){
      const name=read('name'),handle=read('handle').replace(/^@/,'').toLowerCase(),agentName=read('agentName')||'Atlas';
      if(!name||name.length>36||!/^[a-z0-9._]{2,24}$/.test(handle)||agentName.length>24){api().toast('Check your display name and public handle.');return true;}
      state().profile={name,handle,agentName};api().save();
      if(pendingLevel()==='social'){api().toast('Community profile ready.');returnToIntent();return true;}
      panel='';api().render();return true;
    }
    if(!state().profile||locked()||pendingLevel()!=='trade')return true;
    if(action==='auth-details'&&panel==='details'&&k.id&&demoNames.includes(read('legalName'))){
      k.legalName=read('legalName');k.details=true;panel='';
    }
    if(action==='auth-declarations'&&panel==='declarations'&&k.face&&k.address&&jobs.includes(read('employment'))&&taxLocations.includes(read('tax'))){
      k.employment=read('employment');k.tax=read('tax');k.declarations=true;panel='';
    }
    if(action==='auth-review'&&panel==='review'&&nextIndex()===5&&read('consent')==='on'){
      k.review=true;k.status='pending';k.submittedAt=new Date().toISOString();panel='';
    }
    redraw();return true;
  }
  window.SeanAuth={start,render,act,submit,openVault,nextStepTitle};
})();
