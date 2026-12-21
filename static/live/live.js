/* Live team map. Public mode reads /api/live; organizer mode reads /api/organizer with the password. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const box=$('live'),ROOT=box.dataset.root,ORG=box.dataset.mode==='organizer';
const DEMO=!ORG&&new URLSearchParams(location.search).has('demo');
const COLORS=['#c0392b','#1f5fbf','#1e7d4a','#8e3fae','#b35400','#0b7a83','#b0246a','#5a5f1c','#4a3fb0','#7a3b1e'];
const color=no=>COLORS[(no-1)%COLORS.length];
const LATE=15*60;
const clock=t=>new Intl.DateTimeFormat('en-US',{timeZone:'America/Denver',hour:'numeric',minute:'2-digit'}).format(new Date(t*1000));
const el=(tag,props={},...kids)=>{const n=Object.assign(document.createElement(tag),props);n.append(...kids);return n};
let key='',day='',picked=null,data=null,plan=null,map=null,ready=false,fitted='',request=0;
const markers=new Map(),places=[];

/* ---------- map ---------- */
const lerp=stops=>['interpolate',['linear'],['zoom'],...stops];
const roads=['motorway','trunk','primary'];
const kind=list=>['in',['get','class'],['literal',list]];
const line=(id,list,paint,minzoom=5)=>({id,type:'line',source:'omt','source-layer':'transportation',minzoom,filter:kind(list),layout:{'line-cap':'round','line-join':'round'},paint});
const style={version:8,glyphs:'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
 sources:{
  omt:{type:'vector',url:'https://tiles.openfreemap.org/planet',attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors · <a href="https://openfreemap.org">OpenFreeMap</a>'},
  dem:{type:'raster-dem',encoding:'terrarium',tiles:['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],maxzoom:13,tileSize:256,attribution:'Terrain: AWS Terrain Tiles'},
  trails:{type:'geojson',data:{type:'FeatureCollection',features:[]}}},
 layers:[
  {id:'bg',type:'background',paint:{'background-color':'#d6c9ae'}},
  {id:'wood',type:'fill',source:'omt','source-layer':'landcover',filter:['==',['get','class'],'wood'],paint:{'fill-color':'#a3b384','fill-opacity':.55}},
  {id:'water',type:'fill',source:'omt','source-layer':'water',paint:{'fill-color':'#6e9bb2'}},
  {id:'hill',type:'hillshade',source:'dem',paint:{'hillshade-exaggeration':.55,'hillshade-shadow-color':'#2e251c','hillshade-highlight-color':'#f6ecd8'}},
  {id:'state',type:'line',source:'omt','source-layer':'boundary',filter:['all',['<=',['get','admin_level'],4],['!=',['get','maritime'],1]],paint:{'line-color':'#5a4a3a','line-width':1.4,'line-dasharray':[4,2]}},
  line('minor',['minor','service','track'],{'line-color':'#8a6a48','line-width':lerp([10,.6,14,2.4]),'line-opacity':.8},10),
  line('mid',['secondary','tertiary'],{'line-color':'#6b533c','line-width':lerp([7,.7,10,1.8,14,5])},7),
  line('major-case',roads,{'line-color':'#7a5a3a','line-width':lerp([5,2,10,4.6,14,12])}),
  line('major',roads,{'line-color':'#f3dfae','line-width':lerp([5,.9,10,2.6,14,9])}),
  {id:'trail-case',type:'line',source:'trails',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#fff','line-width':['case',['get','on'],8,5],'line-opacity':['case',['get','dim'],.15,.85]}},
  {id:'trail',type:'line',source:'trails',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['get','color'],'line-width':['case',['get','on'],5,3],'line-opacity':['case',['get','dim'],.25,1]}},
  {id:'towns',type:'symbol',source:'omt','source-layer':'place',filter:kind(['city','town','village']),layout:{'text-field':['get','name'],'text-font':['Noto Sans Regular'],'text-size':['match',['get','class'],'city',16,'town',14,12]},paint:{'text-color':'#1a1714','text-halo-color':'#f4ead6','text-halo-width':2}}]};

function startMap(){
  if(map)return;
  if(!window.maplibregl||!document.createElement('canvas').getContext('webgl2')){$('liveMap').textContent='This browser cannot show the map. The team list still works.';return}
  map=new maplibregl.Map({container:'liveMap',style,bounds:[[-115.9,44.3],[-110.6,48.3]],maxBounds:[[-120,42],[-100,51.5]],minZoom:4.5,attributionControl:{compact:true},cooperativeGestures:matchMedia('(pointer:coarse)').matches});
  map.addControl(new maplibregl.NavigationControl({showCompass:false}),'top-left');
  map.addControl(new maplibregl.FullscreenControl(),'top-left');
  /* style.load, not load: teams must still show if the background map's service is down */
  map.on('style.load',()=>{ready=true;draw()});
}

function drawPlaces(){
  places.splice(0).forEach(m=>m.remove());
  const number=data.days.find(d=>d.date===data.day)?.number;
  for(const w of plan?.waypoints??[]){
    if(number&&w.day!==number&&!(w.kind==='hideout'&&w.day===number-1))continue;
    const n=el('div',{className:'live-place',textContent:w.code,title:w.name});
    places.push(new maplibregl.Marker({element:n}).setLngLat(w.ll).addTo(map));
  }
}

function draw(){
  if(!data||!map||!ready)return;
  map.getSource('trails').setData({type:'FeatureCollection',features:data.teams.filter(t=>t.last).map(t=>({type:'Feature',
    properties:{color:color(t.no),on:t.no===picked,dim:picked!=null&&t.no!==picked},
    geometry:{type:'MultiLineString',coordinates:t.trail.filter(s=>s.length>1)}}))});
  for(const t of data.teams){
    let m=markers.get(t.no);
    if(!t.last){m?.remove();markers.delete(t.no);continue}
    if(!m){
      const n=el('button',{type:'button',className:'live-marker',textContent:t.no});
      n.style.setProperty('--c',color(t.no));n.addEventListener('click',()=>pick(t.no));
      m=new maplibregl.Marker({element:n}).setLngLat(t.last.ll).addTo(map);markers.set(t.no,m);
    }
    const n=m.getElement();m.setLngLat(t.last.ll);
    n.classList.toggle('late',isLate(t));n.classList.toggle('on',t.no===picked);
    n.setAttribute('aria-label',`Team ${t.no}, ${t.team}`);
  }
  drawPlaces();
  if(fitted!==data.day){
    const b=new maplibregl.LngLatBounds();
    data.teams.forEach(t=>t.trail.flat().forEach(p=>b.extend(p)));
    if(!b.isEmpty()){fitted=data.day;map.fitBounds(b,{padding:60,maxZoom:11,duration:0})}
  }
}

/* ---------- list ---------- */
const isToday=()=>data.day===data.today;
const isLate=t=>isToday()&&data.asOf-t.last.t>LATE;
function pick(no){
  picked=picked===no?null:no;
  const t=data.teams.find(x=>x.no===picked);
  if(t?.last&&map)map.easeTo({center:t.last.ll,zoom:Math.max(map.getZoom(),9)});
  list();draw();
}
function list(){
  const seen=data.teams.filter(t=>t.last),rest=data.teams.filter(t=>!t.last);
  const focused=document.activeElement?.dataset?.no;
  $('liveTeams').replaceChildren(...[...seen,...rest].map(t=>{
    const badge=el('span',{className:'live-no',textContent:t.no});
    const n=el('button',{type:'button',className:'live-team'},badge,el('b',{textContent:t.team}),el('small',{textContent:t.vehicle}));
    n.dataset.no=t.no;badge.style.setProperty('--c',color(t.no));n.setAttribute('aria-pressed',t.no===picked);
    const info=el('small');
    if(!t.last)info.textContent='No location yet';
    else{
      info.append(el('span',{className:isLate(t)?'late':'',textContent:isLate(t)?`No signal since ${clock(t.last.t)}`:`Last seen ${clock(t.last.t)}`}),
        ` · about ${t.miles} mi${t.passed.length?' · reached '+t.passed.join(', '):''}`);
      if(t.battery!=null)info.append(` · phone ${t.battery}%`);
    }
    n.append(info);n.addEventListener('click',()=>pick(t.no));return n;
  }));
  if(focused)$('liveTeams').querySelector(`[data-no="${focused}"]`)?.focus({preventScroll:true});
}

function days(){
  const kids=data.days.map(d=>{
    const b=el('button',{type:'button',textContent:d.label});b.setAttribute('aria-pressed',d.date===data.day);
    b.addEventListener('click',()=>choose(d.date));return b});
  if(ORG){
    const i=el('input',{type:'date',value:data.day});i.setAttribute('aria-label','Other date');
    i.addEventListener('change',()=>{if(i.value)choose(i.value)});kids.push(i);
  }
  $('liveDays').replaceChildren(...kids);
}
function choose(d){day=d;picked=null;load()}

function status(){
  let s;
  if(DEMO)s='Demo with pretend teams and made-up routes. None of this is real.';
  else if(!data.started)s=box.dataset.before;
  else if(!isToday())s=`Showing ${data.days.find(d=>d.date===data.day)?.label??data.day}.`;
  else if(data.delay)s=`Positions as of ${clock(data.asOf)}, Montana time. The map runs ${data.delay} minutes behind.`;
  else s=`Live. Updated ${clock(data.asOf)}, Montana time.`;
  if(ORG)s+=` The public map runs ${data.publicDelay} minutes behind.`;
  $('liveStatus').textContent=s;
}

/* ---------- loading ---------- */
async function fetchData(){
  if(DEMO)return window.MF1250_DEMO(day);
  const q=day?`?day=${encodeURIComponent(day)}`:'';
  const r=await fetch((ORG?'/api/organizer':'/api/live')+q,ORG?{headers:{authorization:`Bearer ${key}`}}:{});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw Object.assign(new Error(d.error||'The tracking service did not answer.'),{status:r.status});
  return d;
}
async function load(){
  const mine=++request;
  try{
    const d=await fetchData();if(mine!==request)return;
    data=d;status();days();list();startMap();draw();if(ORG)codes();
    return true;
  }catch(e){
    if(mine!==request)return;
    if(ORG&&!data)throw e;
    $('liveStatus').textContent=data?`Can't update right now. Showing what we had at ${clock(data.asOf)}.`:'Live tracking is not available right now. Try again in a minute.';
  }
}
const loadPlan=fetch(ROOT+'planner/event-plan.json').then(r=>r.json()).then(p=>{plan=p;draw()}).catch(()=>{});
const keepUpdating=()=>{setInterval(()=>{if(!document.hidden)load()},30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()})};

/* ---------- organizer extras ---------- */
let shownCodes='';
function codes(){
  const sig=data.teams.map(t=>t.code+t.team).join();if(sig===shownCodes)return;shownCodes=sig;
  $('liveCodes').replaceChildren(...data.teams.map(t=>{
    const link=`${location.origin}/live/connect/#${t.code}`,qr=qrcode(0,'M');qr.addData(link);qr.make();
    const card=el('div',{className:'live-code'},el('b',{textContent:`${t.no}. ${t.team}`}));
    card.insertAdjacentHTML('beforeend',qr.createSvgTag({cellSize:4,margin:16,scalable:true}));
    const b=el('button',{type:'button',className:'btn ghost',textContent:'Copy link'});
    b.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(link);b.textContent='Copied'}catch{b.textContent='Copy failed'}setTimeout(()=>b.textContent='Copy link',2000)});
    card.append(b);return card}));
}
function organizer(){
  const err=$('liveLoginError');
  const open=async k=>{
    key=k;err.hidden=true;
    try{
      $('liveInside').hidden=false;await load();
      $('liveLogin').hidden=true;map?.resize();
      try{sessionStorage.setItem('mf1250-live',k)}catch{}
      keepUpdating();
    }catch(e){$('liveInside').hidden=true;err.textContent=e.message;err.hidden=false;try{sessionStorage.removeItem('mf1250-live')}catch{}}
  };
  $('liveLogin').addEventListener('submit',e=>{e.preventDefault();open($('liveKey').value.trim())});
  const erase=$('liveErase');let armed='';
  erase.addEventListener('click',async()=>{
    if(armed!==data.day){armed=data.day;erase.textContent=`Tap again to erase ${data.day} for every team`;setTimeout(()=>{armed='';erase.textContent='Erase this day'},6000);return}
    armed='';
    const r=await fetch(`/api/organizer?day=${data.day}`,{method:'DELETE',headers:{authorization:`Bearer ${key}`}}).catch(()=>null);
    const d=await r?.json().catch(()=>null);
    erase.textContent=r?.ok?'Erased':d?.error||'Could not erase. Try again.';load();
  });
  let saved='';try{saved=sessionStorage.getItem('mf1250-live')||''}catch{}
  if(saved)open(saved);
}

if(ORG)organizer();
else if(DEMO){const s=el('script',{src:ROOT+'live/demo.js'});s.onload=load;document.body.append(s)}
else{load();keepUpdating()}
})();
