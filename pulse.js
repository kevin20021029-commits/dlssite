// Callouts use separate label positions to keep nearby exchanges legible on phones.
const pulseViews={
  World:{bounds:[-180,180,-57,84],first:'hsi',labels:[['sp500',21,28],['ftse',49,18],['hsi',78,42],['bovespa',35,77],['asx',84,82]]},
  'Asia Pacific':{bounds:[56,166,-47,57],first:'hsi',labels:[['sensex',15,43],['sse',40,18],['nikkei',80,18],['hsi',66,43],['sti',35,68],['asx',83,85]]},
  Europe:{bounds:[-15,26,36,63],first:'ftse',labels:[['ftse',23,29],['dax',71,42],['cac',42,75]]},
  Americas:{bounds:[-135,-25,-50,67],first:'sp500',labels:[['tsx',34,16],['dow',75,15],['nasdaq',28,45],['sp500',73,44],['bovespa',73,78]]}
};
const pulseFrames=new Map();
let pulseRegion='World', pulseSelected='hsi', pulseBreadthMarket='hk';
const pulseIndex=id=>pulseIndices.find(index=>index.id===id);
const pulseValue=n=>(n<0?'−':'+')+Math.abs(n).toFixed(2)+'%';
function pulsePoint(lon,lat,region){
  const [west,east,south,north]=pulseViews[region].bounds;
  let x=(lon-west)/(east-west);
  if(region==='World')x=.5+(x-.5)*(.8+.19*Math.cos(lat*Math.PI/180));
  return [100*x,100*(north-lat)/(north-south)];
}
function pulseBackdrop(region){
  if(pulseFrames.has(region))return pulseFrames.get(region);
  const [west,east,south,north]=pulseViews[region].bounds;
  const constellations=pulseLand.filter(([lon,lat])=>lon>=west&&lon<=east&&lat>=south&&lat<=north);
  const radius=region==='World'?1.65:region==='Europe'?2.55:2.1;
  // Batched subpaths draw the land dots with one rounded stroke.
  const dots=constellations.map(([lon,lat])=>{
    const [x,y]=pulsePoint(lon,lat,region);
    return 'M'+(8*x).toFixed(1)+' '+(3.4*y).toFixed(1)+'h.01';
  }).join('');
  const grid=[];
  const step=region==='World'?30:region==='Europe'?10:20;
  for(let lon=Math.ceil(west/step)*step;lon<=east;lon+=step){
    const line=[];
    for(let lat=south;lat<=north+4;lat+=4){
      const [x,y]=pulsePoint(lon,Math.min(north,lat),region);
      line.push((x*8).toFixed(1)+' '+(y*3.4).toFixed(1));
    }
    grid.push('M'+line.join(' L'));
  }
  for(let lat=Math.ceil(south/step)*step;lat<=north;lat+=step){
    const [,y]=pulsePoint(west,lat,region);
    grid.push('M0 '+(y*3.4).toFixed(1)+'h800');
  }
  const art='<path class="gp-graticule" d="'+grid.join('')+'"/><path class="gp-land" d="'+dots+'" stroke-width="'+(radius*2)+'"/>';
  pulseFrames.set(region,art);
  return art;
}
function pulseChooseRegion(region){
  if(!Object.hasOwn(pulseViews,region))return;
  pulseRegion=region;
  if(region!=='World'&&pulseIndex(pulseSelected).region!==region){
    pulseSelected=pulseViews[region].first;
    pulseAlignBreadth(pulseSelected);
  }
  pulseRefresh('scope-'+Object.keys(pulseViews).indexOf(region));
}
function pulseChooseIndex(id,focus='index'){
  const entry=pulseIndex(id);
  if(!entry||(pulseRegion!=='World'&&entry.region!==pulseRegion))return;
  pulseSelected=id;
  pulseAlignBreadth(id);
  pulseRefresh(focus==='pin'?'pin-'+id:'index');
}
function pulseToggleWatch(){
  S.pulseWatch=S.pulseWatch.includes(pulseSelected)?S.pulseWatch.filter(id=>id!==pulseSelected):[...S.pulseWatch,pulseSelected];
  save();pulseRefresh('watch');
}
function pulseRefresh(control){
  const mount=document.getElementById('global-pulse');
  if(!mount)return;
  mount.innerHTML=pulseContent();
  document.getElementById('gp-'+control)?.focus?.({preventScroll:true});
}
function pulseOpenWatched(id){
  const index=pulseIndex(id);if(!index)return;
  pulseSelected=id;pulseRegion=index.region;pulseAlignBreadth(id);go('markets');
}
function pulseLabelSlots(selected){
  const slots=pulseViews[pulseRegion].labels.map(label=>[...label]);
  if(!slots.some(([id])=>id===selected.id)){
    // Reuse the closest callout when multiple indices share a financial centre.
    const closest=slots.reduce((best,slot)=>{
      const index=pulseIndex(slot[0]);
      const distance=Math.hypot(index.lon-selected.lon,index.lat-selected.lat);
      return distance<best.distance?{slot,distance}:best;
    },{slot:slots[0],distance:Infinity});
    closest.slot[0]=selected.id;
  }
  return slots;
}
function pulseContent(){
  const selected=pulseIndex(pulseSelected);
  const visible=pulseIndices.filter(index=>pulseRegion==='World'||index.region===pulseRegion);
  const slots=pulseLabelSlots(selected);
  const connectors=slots.map(([id,lx,ly])=>{
    const index=pulseIndex(id), [x,y]=pulsePoint(index.lon,index.lat,pulseRegion), chosen=id===selected.id;
    return '<g class="'+(chosen?'gp-chosen':'gp-place')+'"><path d="M'+8*x+' '+3.4*y+' L'+8*lx+' '+3.4*ly+'"/><circle cx="'+8*x+'" cy="'+3.4*y+'" r="'+(chosen?5.3:3.7)+'"/></g>';
  }).join('');
  const pins=slots.map(([id,x,y])=>{
    const index=pulseIndex(id), name=id==='hsi'?'Hang Seng':index.short;
    return `<button id="gp-pin-${id}" type="button" class="gp-pin" style="left:${x}%;top:${y}%" aria-pressed="${id===selected.id}" aria-label="${esc(index.name+', '+index.city+', '+pulseValue(index.change))}" onclick="pulseChooseIndex('${id}','pin')"><span>${esc(name)}</span><b class="${index.change<0?'gp-fall':'gp-rise'}">${pulseValue(index.change)}</b></button>`;
  }).join('');
  const scopes=Object.keys(pulseViews).map((region,i)=>`<button id="gp-scope-${i}" type="button" aria-pressed="${region===pulseRegion}" onclick="pulseChooseRegion('${region}')">${region}</button>`).join('');
  const options=visible.map(i=>`<option value="${i.id}" ${i.id===selected.id?'selected':''}>${esc(i.name)}</option>`).join('');
  const watched=S.pulseWatch.includes(selected.id);
  return `<div class="gp-heading"><h1>Global Pulse</h1><span>Demo data</span></div>
    <div class="gp-atlas"><svg aria-hidden="true" viewBox="0 0 800 340" preserveAspectRatio="none">${pulseBackdrop(pulseRegion)}${connectors}</svg>${pins}</div>
    <nav class="gp-regions" aria-label="Map region">${scopes}</nav>
    <div class="gp-detail"><div class="gp-ident"><div class="gp-picker"><select id="gp-index" aria-label="Select a market index" onchange="pulseChooseIndex(this.value)">${options}</select></div><small>${esc(selected.city)}</small></div>
    <div class="gp-day"><strong class="${selected.change<0?'gp-fall':'gp-rise'}">${pulseValue(selected.change)}</strong><small>Day change</small></div>
    <button id="gp-watch" class="gp-watch" type="button" aria-pressed="${watched}" aria-label="${watched?'Remove from':'Add to'} index watchlist" title="${watched?'Remove from':'Add to'} index watchlist" onclick="pulseToggleWatch()">${ic('watchlist')}</button></div>`;
}
function pulseAlignBreadth(indexId){
  if(indexId==='hsi')pulseChooseBreadth('hk',false);
  if(['dow','nasdaq','sp500'].includes(indexId))pulseChooseBreadth('us',false);
}
function pulseChooseBreadth(market,focus=true){
  if(!Object.hasOwn(pulseBreadthSamples,market)||pulseBreadthMarket===market)return;
  pulseBreadthMarket=market;
  const mount=document.getElementById('gp-breadth');
  if(!mount)return;
  mount.innerHTML=pulseBreadthContent();
  if(focus)document.getElementById('gp-breadth-'+market)?.focus?.({preventScroll:true});
}
function pulseBreadthContent(){
  const sample=pulseBreadthSamples[pulseBreadthMarket];
  const ranked=[...sample.sectors].sort((a,b)=>b.average-a.average);
  const metrics=[['advancing','Advancing'],['declining','Declining'],['unchanged','Unchanged']].map(([key,label])=>({
    key,label,count:ranked.reduce((sum,sector)=>sum+sector[key],0)
  }));
  const total=metrics.reduce((sum,item)=>sum+item.count,0);
  const buttons=Object.entries(pulseBreadthSamples).map(([key,market])=>
    `<button type="button" id="gp-breadth-${key}" aria-pressed="${key===pulseBreadthMarket}" onclick="pulseChooseBreadth('${key}')">${market.name}</button>`).join('');
  const bar=metrics.map(m=>`<span class="gp-bar-${m.key}" style="flex-grow:${m.count}"></span>`).join('');
  const legend=metrics.map(m=>`<div><dt><i aria-hidden="true" class="gp-bar-${m.key}"></i>${m.label}</dt><dd>${m.count}</dd></div>`).join('');
  const change=sector=>`<strong class="${sector.average<0?'gp-fall':'gp-rise'}">${pulseValue(sector.average)}</strong>`;
  const extremes=[['Leading sector',ranked[0]],['Lagging sector',ranked[ranked.length-1]]].map(([label,sector])=>
    `<div><small>${label}</small><span>${esc(sector.name)} ${change(sector)}</span></div>`).join('');
  const rows=ranked.map(sector=>
    `<tr><th scope="row">${esc(sector.name)}</th><td>${sector.advancing}</td><td>${sector.declining}</td><td>${sector.unchanged}</td><td>${change(sector)}</td></tr>`).join('');
  return `<div class="gp-breadth-heading"><h2 id="gp-breadth-title">Market breadth</h2><div class="gp-breadth-switch" role="group" aria-label="Stock market for breadth">${buttons}</div></div>
    <p class="gp-sample">Illustrative sample of ${total} ${sample.name} stocks · day change</p>
    <div class="gp-bar" aria-hidden="true">${bar}</div><dl class="gp-breadth-counts">${legend}</dl>
    <div class="gp-extremes">${extremes}</div>
    <details class="gp-sector-detail"><summary>Sector breakdown</summary>
      <table><caption>Stocks by direction and average day change</caption><thead><tr><th scope="col">Sector</th><th scope="col">Up</th><th scope="col">Down</th><th scope="col">Flat</th><th scope="col">Avg. move</th></tr></thead><tbody>${rows}</tbody></table>
    </details>`;
}
function pulseWidget(){
  return '<section class="gp" aria-label="Global Pulse"><div id="global-pulse">'+pulseContent()+'</div><section class="gp-breadth" id="gp-breadth" aria-labelledby="gp-breadth-title">'+pulseBreadthContent()+'</section></section>';
}
function pulseWatchlist(){
  const rows=S.pulseWatch.map(pulseIndex).filter(Boolean).map(index=>`<button type="button" onclick="pulseOpenWatched('${index.id}')"><span>${esc(index.short)}</span><strong class="${index.change<0?'gp-fall':'gp-rise'}">${pulseValue(index.change)}</strong></button>`).join('');
  return `<section class="gp-saved"><div><h2>Market indices</h2><button class="gp-open" onclick="go('markets')">Global Pulse</button></div>${rows?'<div class="gp-strip">'+rows+'</div>':'<p>Save an index from Global Pulse to follow it here.</p>'}</section>`;
}
