/* MF1250 Montana route planner. All road, surface and Forest Service data is read live from public sources. */
{
'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MI=1609.344, FT=3.28084;
const fmt=(n,d=1)=>n==null||isNaN(n)?'–':n.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const RATES={'4WD':{p:.5,d:1},'2WD':{p:.6,d:1.25}};
const CAP=300, EVENT_DAYS=[512,513,514,515,516];
const STAGE_COL=['#c0532b','#2a7f62','#6a4fb3','#b8860b'];
const DEF_CAMPS={start:{name:'MF1250 Headquarters',tag:'HQ',sub:'Start and finish, Bozeman area (rules start point)',ll:[-111.1868,45.72657]}};
const MT_RING=[[-111.04427,45.00135],[-111.05621,44.9359],[-111.05563,44.93358],[-111.05689,44.86666],[-111.05549,44.66626],[-111.05521,44.62493],[-111.04897,44.47407],[-111.10657,44.48633],[-111.12265,44.49366],[-111.13138,44.49992],[-111.13945,44.51711],[-111.21924,44.62262],[-111.32367,44.72447],[-111.37768,44.75174],[-111.39481,44.75135],[-111.48154,44.70919],[-111.48901,44.70555],[-111.51659,44.64371],[-111.52576,44.60488],[-111.60125,44.55421],[-111.6175,44.55304],[-111.63151,44.55202],[-111.70422,44.56021],[-111.73719,44.54306],[-111.80653,44.51546],[-111.84329,44.52822],[-111.84929,44.53984],[-111.8705,44.56403],[-111.94794,44.55678],[-112.07847,44.53355],[-112.18712,44.53445],[-112.2217,44.54352],[-112.22948,44.54949],[-112.23586,44.55519],[-112.24666,44.56101],[-112.2583,44.56433],[-112.27408,44.56433],[-112.29901,44.55935],[-112.33972,44.53858],[-112.3472,44.5203],[-112.3566,44.49313],[-112.35893,44.48628],[-112.37129,44.47211],[-112.38708,44.46048],[-112.41035,44.46297],[-112.47321,44.48003],[-112.54422,44.48376],[-112.68816,44.49885],[-112.71911,44.50434],[-112.78129,44.48489],[-112.81209,44.45137],[-112.82205,44.43411],[-112.82205,44.42083],[-112.82337,44.40622],[-112.8247,44.39361],[-112.82925,44.38543],[-112.83134,44.38166],[-112.84927,44.37104],[-112.87582,44.37436],[-112.9703,44.42693],[-113.00354,44.45081],[-113.02715,44.49591],[-113.05677,44.61866],[-113.05353,44.62119],[-113.04935,44.62938],[-113.0515,44.63695],[-113.10108,44.71883],[-113.13462,44.76315],[-113.15821,44.78085],[-113.20788,44.80804],[-113.24717,44.82295],[-113.27838,44.81271],[-113.32949,44.78865],[-113.3417,44.78485],[-113.35363,44.7914],[-113.45507,44.86542],[-113.47584,44.89465],[-113.49874,44.94231],[-113.49445,44.9486],[-113.48084,44.95031],[-113.47271,44.94812],[-113.4472,44.97192],[-113.44591,44.97992],[-113.44575,45.01835],[-113.44935,45.04574],[-113.46396,45.06319],[-113.47377,45.0617],[-113.48528,45.06352],[-113.57645,45.13031],[-113.57636,45.13377],[-113.56618,45.14312],[-113.56598,45.14934],[-113.59951,45.19111],[-113.65006,45.23471],[-113.67441,45.24941],[-113.73873,45.32974],[-113.76092,45.4065],[-113.77416,45.46537],[-113.76576,45.48323],[-113.77291,45.51232],[-113.78627,45.52139],[-113.81012,45.53092],[-113.81346,45.55],[-113.80201,45.5791],[-113.80487,45.58911],[-113.81393,45.60056],[-113.8354,45.61296],[-113.89668,45.64145],[-113.93422,45.68223],[-113.9426,45.68636],[-113.97156,45.70064],[-113.98776,45.70525],[-114.01563,45.69613],[-114.01932,45.69294],[-114.02253,45.67962],[-114.03493,45.64797],[-114.13525,45.55747],[-114.18785,45.54215],[-114.24783,45.54549],[-114.30961,45.46943],[-114.35082,45.46854],[-114.36662,45.49162],[-114.46054,45.56128],[-114.47376,45.56328],[-114.5142,45.56473],[-114.55129,45.55901],[-114.56086,45.56457],[-114.56177,45.56511],[-114.56365,45.63741],[-114.56105,45.63991],[-114.55083,45.6426],[-114.54557,45.64293],[-114.54182,45.64131],[-114.51541,45.65284],[-114.50092,45.66672],[-114.49542,45.70332],[-114.49755,45.71068],[-114.50487,45.72218],[-114.52867,45.73164],[-114.54776,45.74331],[-114.56617,45.77386],[-114.5146,45.84078],[-114.5093,45.84553],[-114.49881,45.85068],[-114.44868,45.85889],[-114.39376,45.89402],[-114.40155,45.96319],[-114.41201,45.97806],[-114.42964,45.98664],[-114.46538,45.99608],[-114.48338,46.00805],[-114.49058,46.02287],[-114.4912,46.03406],[-114.4912,46.044],[-114.47628,46.06203],[-114.46758,46.08191],[-114.4682,46.09994],[-114.47628,46.11299],[-114.48312,46.12915],[-114.47264,46.1622],[-114.42688,46.28967],[-114.378,46.43537],[-114.3853,46.46716],[-114.34653,46.53579],[-114.33109,46.60765],[-114.33109,46.63025],[-114.33794,46.6412],[-114.34134,46.6428],[-114.34958,46.64668],[-114.37013,46.65422],[-114.42218,46.65216],[-114.44683,46.64531],[-114.46121,46.63915],[-114.48194,46.63199],[-114.59226,46.63286],[-114.59471,46.63356],[-114.61442,46.63919],[-114.63587,46.65951],[-114.64271,46.67314],[-114.64175,46.67929],[-114.64132,46.6864],[-114.64269,46.69462],[-114.64475,46.70215],[-114.6557,46.71174],[-114.66735,46.71928],[-114.67551,46.71952],[-114.69063,46.71996],[-114.71765,46.71399],[-114.73925,46.71517],[-114.76718,46.73883],[-114.82592,46.78195],[-114.85328,46.79979],[-114.88815,46.80857],[-114.92046,46.8277],[-114.92784,46.83599],[-114.93871,46.86902],[-114.93601,46.89976],[-114.97579,46.93286],[-115.07299,47.01376],[-115.09918,47.04813],[-115.19322,47.13303],[-115.20055,47.13915],[-115.26672,47.1811],[-115.29211,47.20986],[-115.29479,47.22091],[-115.32018,47.25572],[-115.3392,47.26162],[-115.42164,47.27174],[-115.47925,47.28209],[-115.52369,47.29892],[-115.55131,47.33386],[-115.56144,47.35189],[-115.57684,47.36682],[-115.66134,47.40266],[-115.69057,47.41506],[-115.72108,47.42235],[-115.72986,47.44729],[-115.72593,47.46693],[-115.71218,47.48855],[-115.72986,47.51802],[-115.73968,47.53766],[-115.73575,47.55535],[-115.72121,47.57632],[-115.71807,47.59267],[-115.70628,47.63786],[-115.72377,47.69667],[-115.72912,47.7031],[-115.91929,47.85741],[-116.00725,47.94497],[-116.04842,47.97682],[-116.04842,47.97713],[-116.04932,48.06664],[-116.04937,48.07213],[-116.0494,48.0754],[-116.04941,48.07722],[-116.04935,48.21546],[-116.04923,48.50206],[-116.04902,48.95795],[-116.04903,48.95835],[-116.04919,49.00091],[-115.25113,48.99956],[-114.72813,49.00062],[-114.67822,49.00073],[-114.6744,49.00068],[-114.43883,49.00108],[-114.06815,48.99936],[-113.69298,48.99763],[-113.11636,48.99846],[-113.11016,48.99855],[-113.10689,48.9985],[-113.10321,48.99853],[-113.09815,48.99849],[-113.09544,48.99853],[-113.09206,48.99854],[-113.08786,48.99856],[-113.08558,48.99858],[-113.01104,48.99864],[-113.0099,48.99862],[-112.19359,48.99823],[-111.85409,48.99807],[-111.85409,48.99804],[-111.76168,48.99761],[-111.76161,48.99765],[-111.2707,48.99789],[-110.88746,48.99809],[-110.88671,48.99812],[-110.74321,48.99836],[-110.21613,48.99924],[-110.21552,48.9992],[-110.17159,48.99926],[-109.99562,48.99964],[-109.48969,49.00027],[-109.38476,49.0004],[-109.38407,49.00037],[-109.06057,48.99967],[-109.06029,48.99962],[-109.00071,48.99923],[-108.99472,48.99924],[-108.54319,48.99938],[-108.48806,48.99937],[-108.2365,48.99941],[-107.17987,48.99956],[-106.6256,48.99964],[-106.61754,48.99958],[-106.5182,48.99956],[-106.50059,48.99976],[-106.37462,48.99962],[-106.36815,48.9995],[-106.27427,48.99931],[-106.24621,48.99926],[-106.24315,48.99937],[-106.23399,48.99942],[-106.11211,48.99928],[-106.05054,48.99921],[-105.9662,48.99945],[-105.83418,48.99971],[-105.77581,48.99964],[-105.65027,48.99944],[-105.61258,48.9997],[-105.60754,48.99962],[-105.57862,48.99967],[-105.52264,48.99959],[-105.41197,48.99958],[-105.40791,48.99948],[-105.39138,48.99947],[-105.38749,48.99938],[-105.35589,48.99936],[-105.27752,48.99946],[-105.26519,48.9995],[-105.05751,48.99945],[-104.64739,48.99934],[-104.54364,48.99954],[-104.04874,48.99988],[-104.04848,48.98701],[-104.04862,48.96674],[-104.04855,48.96377],[-104.0488,48.959],[-104.04863,48.95712],[-104.0487,48.95182],[-104.04887,48.94963],[-104.04877,48.9433],[-104.0487,48.94033],[-104.04881,48.93364],[-104.04874,48.91211],[-104.04875,48.90686],[-104.04864,48.90261],[-104.04872,48.87992],[-104.04889,48.87574],[-104.04888,48.87401],[-104.04882,48.86754],[-104.04865,48.86573],[-104.0489,48.84739],[-104.04857,48.79705],[-104.04854,48.78855],[-104.04855,48.75136],[-104.04834,48.74713],[-104.04788,48.66419],[-104.04785,48.66316],[-104.04786,48.65886],[-104.04787,48.65745],[-104.04789,48.64991],[-104.04782,48.64863],[-104.04758,48.63398],[-104.04758,48.63398],[-104.04762,48.62702],[-104.04759,48.62564],[-104.04793,48.62019],[-104.04821,48.59905],[-104.04797,48.59161],[-104.04781,48.56277],[-104.04778,48.53974],[-104.04765,48.53149],[-104.04788,48.5308],[-104.04751,48.52591],[-104.04767,48.51785],[-104.04756,48.49414],[-104.04739,48.46709],[-104.04726,48.45294],[-104.04729,48.45253],[-104.04719,48.44725],[-104.04709,48.4459],[-104.04696,48.42106],[-104.04713,48.41106],[-104.04697,48.39068],[-104.04691,48.38943],[-104.04691,48.38943],[-104.04665,48.37477],[-104.04637,48.37415],[-104.04633,48.34229],[-104.04604,48.25676],[-104.04586,48.2551],[-104.04564,48.24618],[-104.04573,48.24459],[-104.04569,48.24142],[-104.04556,48.19391],[-104.04542,48.19247],[-104.0455,48.17625],[-104.0454,48.16439],[-104.04412,47.99611],[-104.04416,47.99284],[-104.04393,47.97151],[-104.0435,47.95449],[-104.04333,47.94955],[-104.04223,47.89103],[-104.04166,47.86228],[-104.04187,47.8417],[-104.04257,47.80824],[-104.04243,47.80536],[-104.04238,47.80326],[-104.0432,47.74729],[-104.04324,47.74711],[-104.04462,47.45938],[-104.0448,47.43845],[-104.04507,47.39746],[-104.04533,47.34345],[-104.04531,47.33196],[-104.04531,47.33013],[-104.04512,47.27697],[-104.04515,47.27393],[-104.04509,47.27141],[-104.04506,47.26687],[-104.04509,47.26595],[-104.04516,47.26387],[-104.04508,47.09281],[-104.04502,47.0812],[-104.04535,47.07857],[-104.04526,47.0639],[-104.04523,47.0575],[-104.0452,47.05364],[-104.04505,47.04086],[-104.04508,47.03759],[-104.04557,46.94123],[-104.04554,46.93401],[-104.04554,46.93389],[-104.0454,46.72542],[-104.0454,46.72218],[-104.04537,46.72133],[-104.04557,46.71388],[-104.04547,46.70874],[-104.04527,46.64145],[-104.04527,46.64144],[-104.04533,46.54093],[-104.04546,46.3419],[-104.04547,46.32455],[-104.04563,46.28019],[-104.04667,46.0],[-104.04544,45.94531],[-104.04403,45.88197],[-104.04403,45.88197],[-104.04401,45.87197],[-104.04381,45.86839],[-104.04194,45.55792],[-104.04165,45.55069],[-104.04172,45.53912],[-104.04115,45.50337],[-104.04127,45.49999],[-104.04176,45.49079],[-104.04041,45.39347],[-104.04011,45.37421],[-104.04027,45.34536],[-104.04036,45.33595],[-104.04027,45.21289],[-104.04013,44.99999],[-104.0577,44.99743],[-104.47012,44.99845],[-104.47042,44.99845],[-104.66388,44.99887],[-104.66517,44.99862],[-104.75986,44.99907],[-104.76506,44.99918],[-105.01824,45.00044],[-105.01928,45.00033],[-105.02527,45.00029],[-105.0384,45.00035],[-105.07661,45.00035],[-105.84807,45.0004],[-105.91899,44.99777],[-105.92818,44.99365],[-106.02481,44.99369],[-106.26359,44.99379],[-106.88877,44.99589],[-106.89288,44.99595],[-107.08062,44.99679],[-107.13418,45.00011],[-107.60782,45.00093],[-107.60885,45.00086],[-107.9115,45.00095],[-108.12567,45.00101],[-108.24935,44.99946],[-108.56592,45.00058],[-108.57848,45.00048],[-108.62131,45.00041],[-109.06226,44.99962],[-109.08301,44.99961],[-109.10344,45.0059],[-109.26343,45.00534],[-109.26929,45.00528],[-109.79869,45.00219],[-110.02554,45.0036],[-110.02635,45.00366],[-110.1101,45.00391],[-110.22134,44.99618],[-110.54717,44.99246],[-110.55243,44.99224],[-110.70527,44.99232],[-110.75077,44.99795],[-110.87577,45.0021],[-111.04427,45.00135]];
const PROFILES={dirt:'Max dirt',bal:'Balanced',fast:'Fastest'};

/* ---------- surface classification (OpenStreetMap surface tag, no inference) ---------- */
const PAVED=new Set('paved asphalt chipseal concrete concrete:plates concrete:lanes cement paving_stones sett cobblestone unhewn_cobblestone metal wood brick bricks grass_paver'.split(' '));
const UNPAVED=new Set('unpaved unpaved_minor compacted fine_gravel gravel rock rocks rocky stone pebblestone ground soil dirt earth grass mud sand dirt/sand woodchips clay snow ice salt'.split(' '));
const surfCls=s=>!s?'u':PAVED.has(s)?'p':UNPAVED.has(s)?'d':'u';
const CLS_NAME={p:'Paved',d:'Dirt / gravel',u:'Unknown surface'};
const CLS_COL={p:'#2f6fd6',d:'#e27a00',u:'#9450b8'};

/* ---------- status line ---------- */
const stat={};
function status(k,msg,err){if(msg)stat[k]={msg,err};else delete stat[k];
  $('#status').innerHTML=Object.values(stat).map(s=>`<div class="${s.err?'err':''}">${esc(s.msg)}</div>`).join('')}
const flash=(k,msg,err,ms=6000)=>{status(k,msg,err);setTimeout(()=>{if(stat[k]&&stat[k].msg===msg)status(k)},ms)};

/* ---------- geometry helpers ---------- */
function hav(a,b){const R=6371008.8,r=Math.PI/180,dl=(b[1]-a[1])*r,dn=(b[0]-a[0])*r,x=Math.sin(dl/2)**2+Math.cos(a[1]*r)*Math.cos(b[1]*r)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(x))}
function segDist(p,a,b,k){const ax=(a[0]-p[0])*k,ay=a[1]-p[1],bx=(b[0]-p[0])*k,by=b[1]-p[1],dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy;let t=l?-(ax*dx+ay*dy)/l:0;t=Math.max(0,Math.min(1,t));const x=ax+t*dx,y=ay+t*dy;return Math.sqrt(x*x+y*y)*111320}
function simplify(pts,tolM){if(pts.length<3)return pts.slice();const k=Math.cos(pts[0][1]*Math.PI/180),keep=new Uint8Array(pts.length);keep[0]=keep[pts.length-1]=1;const st=[[0,pts.length-1]];
  while(st.length){const[i,j]=st.pop();let m=-1,md=0;for(let x=i+1;x<j;x++){const d=segDist(pts[x],pts[i],pts[j],k);if(d>md){md=d;m=x}}if(md>tolM){keep[m]=1;st.push([i,m],[m,j])}}
  return pts.filter((_,i)=>keep[i])}

/* ---------- network helpers ---------- */
async function getJSON(url,opt={},ms=45000){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);
  try{const r=await fetch(url,{...opt,signal:c.signal});const tx=await r.text();if(!r.ok)throw new Error(`${r.status} ${tx.slice(0,160)}`);return JSON.parse(tx)}finally{clearTimeout(t)}}
let jpN=0;
function jsonp(url,ms=30000){return new Promise((res,rej)=>{const cb='__mfjp'+(++jpN),s=document.createElement('script');const done=()=>{delete window[cb];s.remove();clearTimeout(t)};
  const t=setTimeout(()=>{done();rej(new Error('timeout'))},ms);window[cb]=d=>{done();res(d)};s.onerror=()=>{done();rej(new Error('blocked'))};s.src=url+(url.includes('?')?'&':'?')+'callback='+cb;document.head.appendChild(s)})}
const qs=o=>Object.entries(o).map(([k,v])=>k+'='+encodeURIComponent(v)).join('&');
async function arcgis(url,params,post){
  let d;
  try{d=post?await getJSON(url,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:qs({...params,f:'json'})}):await getJSON(url+'?'+qs({...params,f:'json'}))}
  catch(e){if(post)throw e;d=await jsonp(url+'?'+qs({...params,f:'json'}))}
  if(d&&d.error)throw new Error(d.error.message||'ArcGIS error');return d}
const OVERPASS=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter'];
let opQ=Promise.resolve();
function overpass(q){const run=async()=>{let err;for(const u of OVERPASS){try{return await getJSON(u,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'data='+encodeURIComponent(q)},60000)}catch(e){err=e}}throw err};
  const p=opQ.then(run,run);opQ=p.catch(()=>{});return p}

/* ---------- USFS services (discovered at load, nothing hard-coded about layer ids) ---------- */
const USFS={mvum:{bases:['https://apps.fs.usda.gov/arcx/rest/services/EDW/EDW_MVUM_02/MapServer','https://apps.fs.usda.gov/arcx/rest/services/EDW/EDW_MVUM_01/MapServer'],re:/road/i},
            fsr:{bases:['https://apps.fs.usda.gov/arcx/rest/services/EDW/EDW_RoadBasic_01/MapServer'],re:/road/i}};
async function discover(k){const sv=USFS[k];for(const b of sv.bases){try{const d=await arcgis(b,{});const ls=(d.layers||[]).filter(l=>!l.subLayerIds);
  const l=ls.find(l=>sv.re.test(l.name)&&!/trail/i.test(l.name))||(ls.length===1?ls[0]:null);if(l){sv.base=b;sv.layer=l.id;sv.lname=l.name;return sv}}catch(e){}}
  throw new Error('service unreachable')}
const A=(a,k)=>{if(!a)return undefined;if(k in a)return a[k];const K=Object.keys(a).find(x=>x.toUpperCase()===k);return K===undefined?undefined:a[K]};
const isOpen=v=>typeof v==='string'&&/^\s*open/i.test(v);
const md=(m,d)=>+m*100+ +d;
function parseRanges(s){const out=[];String(s||'').replace(/(\d{1,2})\/(\d{1,2})\s*-\s*(\d{1,2})\/(\d{1,2})/g,(_,a,b,c,d)=>{out.push([md(a,b),md(c,d)])});return out}
const inR=(x,[a,b])=>a<=b?x>=a&&x<=b:x>=a||x<=b;
/* Status of an MVUM road for a street-legal car during May 12–16, from the designation fields only. */
function mvumStatus(a){
  const pv=A(a,'PASSENGERVEHICLE'),hc=A(a,'HIGHCLEARANCEVEHICLE');
  if(pv===undefined&&hc===undefined)return{s:'u',why:'Vehicle-class fields not found in this record'};
  let cls,dates;
  if(isOpen(pv)){cls='Passenger vehicles';dates=A(a,'PASSENGERVEHICLE_DATESOPEN')}
  else if(isOpen(hc)){cls='High-clearance vehicles';dates=A(a,'HIGHCLEARANCEVEHICLE_DATESOPEN')}
  else return{s:'c',why:'Not designated for passenger or high-clearance vehicles'};
  const R=parseRanges(dates),seas=A(a,'SEASONAL');
  if(!R.length){if(/year/i.test(seas||''))return{s:'o',cls,dates:'Yearlong',why:`${cls}: yearlong`};
    return{s:'u',cls,dates:dates||'none listed',why:`${cls}: open, but no dates listed${seas?` (seasonal: ${seas})`:''}`}}
  const n=EVENT_DAYS.filter(x=>R.some(r=>inR(x,r))).length;
  return{s:n===5?'o':n?'h':'c',cls,dates,why:`${cls}: ${dates}${n===5?' — open all event days':n?` — open ${n} of 5 event days`:' — closed during the event'}`}}
const ST_NAME={o:'Open May 12–16',h:'Open some event days',c:'Closed to cars May 12–16',u:'Dates unknown'};
const ST_COL={o:'#1d9a52',h:'#e0a800',c:'#d0342c',u:'#7a7a7a'};
function esriToGeo(f,extra){const ps=f.geometry&&f.geometry.paths;if(!ps)return null;return{type:'Feature',properties:{...f.attributes,...extra},geometry:{type:'MultiLineString',coordinates:ps}}}

/* ---------- map ---------- */
const DEM='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';
const demSource=new mlcontour.DemSource({url:DEM,encoding:'terrarium',maxzoom:13,worker:true});
demSource.setupMaplibre(maplibregl);
const tl=(z)=>['interpolate',['exponential',1.5],['zoom'],...z];
const roadColor=['match',['get','surface'],'paved','#221d19','unpaved','#8a4512','#5f5f5f'];
const MAJOR=['motorway','trunk','primary'];
const style={version:8,glyphs:'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
 sources:{
  omt:{type:'vector',url:'https://tiles.openfreemap.org/planet',attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors · <a href="https://openfreemap.org">OpenFreeMap</a>'},
  dem:{type:'raster-dem',encoding:'terrarium',tiles:[demSource.sharedDemProtocolUrl],maxzoom:13,tileSize:256,attribution:'Terrain: AWS Terrain Tiles (USGS 3DEP, SRTM)'},
  dem3d:{type:'raster-dem',encoding:'terrarium',tiles:[DEM],maxzoom:13,tileSize:256},
  cont:{type:'vector',tiles:[demSource.contourProtocolUrl({multiplier:FT,thresholds:{10:[500,2000],11:[200,1000],12:[100,500],13:[40,200],14:[40,200],15:[20,100]},elevationKey:'ele',levelKey:'level',contourLayer:'contours'})],maxzoom:15},
  usgs:{type:'raster',tiles:['https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/tile/{z}/{y}/{x}'],tileSize:256,maxzoom:16,attribution:'USGS The National Map'},
  img:{type:'raster',tiles:['https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryTopo/MapServer/tile/{z}/{y}/{x}'],tileSize:256,maxzoom:16,attribution:'USGS The National Map'},
  sma:{type:'raster',tiles:['https://gis.blm.gov/arcgis/rest/services/lands/BLM_Natl_SMA_Cached_without_PriUnk/MapServer/tile/{z}/{y}/{x}'],tileSize:256,maxzoom:14,attribution:'BLM Surface Management Agency'},
  osm:{type:'geojson',data:{type:'FeatureCollection',features:[]}},
  mvum:{type:'geojson',data:{type:'FeatureCollection',features:[]},attribution:'USFS MVUM'},
  fsr:{type:'geojson',data:{type:'FeatureCollection',features:[]}},
  routes:{type:'geojson',data:{type:'FeatureCollection',features:[]}},
  gates:{type:'geojson',data:{type:'FeatureCollection',features:[]}},
  hl:{type:'geojson',data:{type:'FeatureCollection',features:[]}},
  wpl:{type:'geojson',data:{type:'FeatureCollection',features:[]}},
  mask:{type:'geojson',data:{type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[[[-180,-85],[180,-85],[180,85],[-180,85],[-180,-85]],MT_RING]}}},
  mt:{type:'geojson',data:{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:MT_RING}}}},
 layers:[
  {id:'bg',type:'background',paint:{'background-color':'#d6c9ae'}},
  {id:'wood',type:'fill',source:'omt','source-layer':'landcover',filter:['==',['get','class'],'wood'],paint:{'fill-color':'#a3b384','fill-opacity':.55}},
  {id:'rockice',type:'fill',source:'omt','source-layer':'landcover',filter:['in',['get','class'],['literal',['rock','ice']]],paint:{'fill-color':['match',['get','class'],'ice','#eef3f5','#c9bea8'],'fill-opacity':.75}},
  {id:'park',type:'line',source:'omt','source-layer':'park',paint:{'line-color':'#5f8a4a','line-width':1.2,'line-opacity':.55,'line-dasharray':[3,2]}},
  {id:'water',type:'fill',source:'omt','source-layer':'water',paint:{'fill-color':'#6e9bb2'}},
  {id:'waterway',type:'line',source:'omt','source-layer':'waterway',minzoom:8,paint:{'line-color':'#6e9bb2','line-width':tl([8,.5,14,2.2])}},
  {id:'usgs',type:'raster',source:'usgs',layout:{visibility:'none'}},
  {id:'img',type:'raster',source:'img',layout:{visibility:'none'}},
  {id:'hill',type:'hillshade',source:'dem',paint:{'hillshade-exaggeration':.7,'hillshade-shadow-color':'#2e251c','hillshade-highlight-color':'#f6ecd8','hillshade-accent-color':'#5a4632','hillshade-illumination-direction':315}},
  {id:'cont',type:'line',source:'cont','source-layer':'contours',minzoom:10,paint:{'line-color':'#6e4c2a','line-opacity':['match',['get','level'],1,.55,.3],'line-width':['match',['get','level'],1,1,.5]}},
  {id:'cont-l',type:'symbol',source:'cont','source-layer':'contours',minzoom:11,filter:['>',['get','level'],0],layout:{'symbol-placement':'line','text-size':10,'text-field':['concat',['number-format',['get','ele'],{}],'′'],'text-font':['Noto Sans Regular']},paint:{'text-color':'#5e4128','text-halo-color':'#e6dbc4','text-halo-width':1.2}},
  {id:'sma',type:'raster',source:'sma',paint:{'raster-opacity':.45},layout:{visibility:'none'}},
  {id:'state',type:'line',source:'omt','source-layer':'boundary',filter:['all',['<=',['get','admin_level'],4],['!=',['get','maritime'],1]],paint:{'line-color':'#5a4a3a','line-width':tl([4,1,10,2.5]),'line-dasharray':[4,2],'line-opacity':.7}},
  {id:'r-minor-c',type:'line',source:'omt','source-layer':'transportation',filter:['in',['get','class'],['literal',['minor','service','track']]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#f3e9d4','line-opacity':.85,'line-width':tl([11,1.8,14,4.2,16,8])}},
  {id:'r-mid-c',type:'line',source:'omt','source-layer':'transportation',filter:['in',['get','class'],['literal',['secondary','tertiary']]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#f3e9d4','line-opacity':.9,'line-width':tl([7,2,10,3.6,14,8])}},
  {id:'r-case',type:'line',source:'omt','source-layer':'transportation',filter:['in',['get','class'],['literal',MAJOR]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#9e3a17','line-width':tl([5,2.6,10,5,14,13])}},
  {id:'r-minor',type:'line',source:'omt','source-layer':'transportation',filter:['in',['get','class'],['literal',['minor','service','track','raceway','busway']]],layout:{'line-cap':'round','line-join':'round'},
    paint:{'line-color':roadColor,'line-width':tl([11,1,14,2.4,16,5]),'line-dasharray':['case',['==',['get','class'],'track'],['literal',[3,1.2]],['literal',[1,0]]]}},
  {id:'r-mid',type:'line',source:'omt','source-layer':'transportation',filter:['in',['get','class'],['literal',['secondary','tertiary']]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':roadColor,'line-width':tl([7,1.1,10,2.2,14,5.5])}},
  {id:'r-major',type:'line',source:'omt','source-layer':'transportation',filter:['in',['get','class'],['literal',MAJOR]],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['match',['get','surface'],'unpaved','#8a4512','#f6c86a'],'line-width':tl([5,1.2,10,2.8,14,9])}},
  {id:'fsr-l',type:'line',source:'fsr',minzoom:10,layout:{'line-cap':'round'},paint:{'line-color':'#2e5e2a','line-width':tl([10,1,14,2.5]),'line-opacity':.8,'line-dasharray':[2,1]}},
  {id:'osm-c',type:'line',source:'osm',minzoom:11,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#f3e9d4','line-opacity':.85,'line-width':tl([11,2,14,4.4,16,8])}},
  {id:'osm-l',type:'line',source:'osm',minzoom:11,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['match',['get','_c'],'p','#221d19','d','#8a4512','#5f5f5f'],'line-width':tl([11,1.1,14,2.6,16,5.5])}},
  {id:'mvum-l',type:'line',source:'mvum',minzoom:9,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['match',['get','_s'],'o',ST_COL.o,'h',ST_COL.h,'c',ST_COL.c,ST_COL.u],'line-width':tl([9,1.2,12,2.4,15,5]),'line-opacity':.92}},
  {id:'hl',type:'line',source:'hl',paint:{'line-color':'#00e5ff','line-width':8,'line-opacity':.55}},
  {id:'rt-case',type:'line',source:'routes',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#fff','line-width':tl([5,5,12,10])}},
  {id:'rt',type:'line',source:'routes',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['get','color'],'line-width':tl([5,2.6,12,5.5])}},
  {id:'gates',type:'circle',source:'gates',minzoom:9,paint:{'circle-radius':5,'circle-color':'#fff','circle-stroke-color':'#d0342c','circle-stroke-width':3}},
  {id:'rname',type:'symbol',source:'omt','source-layer':'transportation_name',minzoom:10,layout:{'symbol-placement':'line','text-field':['coalesce',['get','name'],['get','ref']],'text-font':['Noto Sans Regular'],'text-size':tl([10,10,15,13])},paint:{'text-color':'#2a2019','text-halo-color':'#efe4cd','text-halo-width':1.8}},
  {id:'peaks',type:'symbol',source:'omt','source-layer':'mountain_peak',minzoom:10,layout:{'text-field':['concat',['get','name'],'\n',['to-string',['get','ele_ft']],'′'],'text-font':['Noto Sans Italic'],'text-size':11,'text-anchor':'top','text-offset':[0,.3]},paint:{'text-color':'#4a3523','text-halo-color':'#e6dbc4','text-halo-width':1.3}},
  {id:'places',type:'symbol',source:'omt','source-layer':'place',filter:['in',['get','class'],['literal',['city','town','village','hamlet']]],
    layout:{'text-field':['get','name'],'text-font':['match',['get','class'],['city','town'],['literal',['Noto Sans Bold']],['literal',['Noto Sans Regular']]],
      'text-size':['match',['get','class'],'city',17,'town',14,'village',12,11],'symbol-sort-key':['match',['get','class'],'city',0,'town',1,'village',2,3]},
    paint:{'text-color':'#1a1714','text-halo-color':'#f4ead6','text-halo-width':2}},
  {id:'wpl',type:'symbol',source:'wpl',minzoom:6.5,layout:{'text-field':['get','name'],'text-font':['Noto Sans Bold'],'text-size':12,'text-anchor':'left','text-offset':[1.3,0],'text-optional':true},paint:{'text-color':'#0d1b33','text-halo-color':'#f4ead6','text-halo-width':2}},
  {id:'mask',type:'fill',source:'mask',paint:{'fill-color':'#14120f','fill-opacity':.94}},
  {id:'mt-glow',type:'line',source:'mt',paint:{'line-color':'#3b7be0','line-width':tl([5,5,10,9]),'line-opacity':.3,'line-blur':3}},
  {id:'mt',type:'line',source:'mt',paint:{'line-color':'#3b7be0','line-width':tl([5,1.6,10,3])}}]};

const map=new maplibregl.Map({container:'map',style,bounds:[[-116.05,44.36],[-104.04,49.0]],fitBoundsOptions:{padding:20},maxBounds:[[-118.6,43.2],[-101.5,50.2]],minZoom:5,maxPitch:75,hash:false,attributionControl:{compact:true}});
map.addControl(new maplibregl.NavigationControl({visualizePitch:true}),'top-left');
map.addControl(new maplibregl.ScaleControl({unit:'imperial'}),'bottom-left');
map.on('error',e=>{const id=e.sourceId;if(['usgs','img','sma','omt'].includes(id))flash('src-'+id,`${({usgs:'USGS topo',img:'USGS imagery',sma:'Land ownership',omt:'Road tiles'})[id]} failed to load some tiles`,true)});

/* ---------- layer toggles ---------- */
const OV={roads:['r-minor-c','r-mid-c','r-case','r-minor','r-mid','r-major'],osm:['osm-c','osm-l'],mvum:['mvum-l'],fsr:['fsr-l'],sma:['sma'],hill:['hill'],cont:['cont','cont-l']};
const vis=(ids,on)=>ids.forEach(i=>map.getLayer(i)&&map.setLayoutProperty(i,'visibility',on?'visible':'none'));
const ovOn=k=>$(`#ovl input[data-l="${k}"]`).checked;
$$('#ovl input').forEach(i=>i.addEventListener('change',()=>{const k=i.dataset.l;
  if(k==='terrain'){map.setTerrain(i.checked?{source:'dem3d',exaggeration:1.4}:null);if(i.checked&&map.getPitch()<30)map.easeTo({pitch:55});return}
  vis(OV[k],i.checked);if(i.checked)refreshData()}));
$$('input[name=base]').forEach(i=>i.addEventListener('change',()=>{const v=i.value;vis(['usgs'],v==='usgs');vis(['img'],v==='img');
  vis(['wood','rockice','water','waterway','park'],v==='vec');map.setPaintProperty('hill','hillshade-exaggeration',v==='vec'?.7:.25)}));

/* ---------- live data in view: USFS layers and OSM detail ---------- */
const cache={mvum:new Map(),fsr:new Map(),osm:new Map()};
const TZ={mvum:10,fsr:10,osm:12};
const MINZ={mvum:9,fsr:10,osm:12.5};
const lon2x=(l,z)=>Math.floor((l+180)/360*2**z), lat2y=(a,z)=>{const r=a*Math.PI/180;return Math.floor((1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*2**z)};
const x2lon=(x,z)=>x/2**z*360-180, y2lat=(y,z)=>{const n=Math.PI-2*Math.PI*y/2**z;return 180/Math.PI*Math.atan(.5*(Math.exp(n)-Math.exp(-n)))};
function tilesInView(z,max){const b=map.getBounds(),x0=lon2x(b.getWest(),z),x1=lon2x(b.getEast(),z),y0=lat2y(b.getNorth(),z),y1=lat2y(b.getSouth(),z),c=map.getCenter(),cx=lon2x(c.lng,z),cy=lat2y(c.lat,z),t=[];
  for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)t.push([x,y]);t.sort((a,b)=>Math.hypot(a[0]-cx,a[1]-cy)-Math.hypot(b[0]-cx,b[1]-cy));return t.slice(0,max)}
const tb=(x,y,z)=>[x2lon(x,z),y2lat(y+1,z),x2lon(x+1,z),y2lat(y,z)];
function pushSrc(k){const fs=[];const seen=new Set();for(const arr of cache[k].values())if(Array.isArray(arr))for(const f of arr){const id=f.id??f.properties.OBJECTID;if(id!=null){if(seen.has(id))continue;seen.add(id)}fs.push(f)}
  map.getSource(k).setData({type:'FeatureCollection',features:fs})}
const loading={mvum:0,fsr:0,osm:0};
async function loadUSFS(k){
  if(!ovOn(k)||map.getZoom()<MINZ[k])return;const sv=USFS[k];if(sv.failed)return;
  if(sv.layer==null){try{status(k,`Connecting to Forest Service ${k==='mvum'?'MVUM':'road'} service…`);await discover(k);status(k)}catch(e){sv.failed=1;status(k,`Forest Service ${k==='mvum'?'MVUM':'roads'} service unreachable from this browser`,true);return}}
  const z=TZ[k],todo=tilesInView(z,30).filter(([x,y])=>!cache[k].has(`${x}/${y}`));if(!todo.length)return;
  loading[k]+=todo.length;status(k,`Loading Forest Service ${k==='mvum'?'MVUM':'roads'}: ${loading[k]} areas`);
  await Promise.all(todo.map(async([x,y])=>{const key=`${x}/${y}`;cache[k].set(key,'…');
    try{const[w,s,e,n]=tb(x,y,z);let fs=[],off=0;
      for(let pg=0;pg<5;pg++){const d=await arcgis(`${sv.base}/${sv.layer}/query`,{where:'1=1',geometry:`${w},${s},${e},${n}`,geometryType:'esriGeometryEnvelope',inSR:4326,spatialRel:'esriSpatialRelIntersects',outFields:'*',returnGeometry:true,outSR:4326,resultOffset:off,resultRecordCount:1000});
        for(const f of d.features||[]){const g=esriToGeo(f,k==='mvum'?{_s:mvumStatus(f.attributes).s}:{});if(g){g.id=A(f.attributes,'OBJECTID');fs.push(g)}}
        if(!d.exceededTransferLimit)break;off+=(d.features||[]).length}
      cache[k].set(key,fs)}catch(e){cache[k].delete(key);flash(k+'e',`Forest Service data failed for part of the view (${e.message.slice(0,60)})`,true)}
    loading[k]--;status(k,loading[k]?`Loading Forest Service ${k==='mvum'?'MVUM':'roads'}: ${loading[k]} areas`:null)}));
  pushSrc(k)}
const OSMQ=(s,w,n,e)=>`[out:json][timeout:40];way["highway"]["highway"!~"^(footway|path|cycleway|steps|bridleway|pedestrian|corridor|elevator|proposed|construction|platform|abandoned|razed|via_ferrata|bus_stop)$"](${s},${w},${n},${e});out tags geom;`;
async function loadOSM(){
  if(!ovOn('osm')||map.getZoom()<MINZ.osm)return;const z=TZ.osm,todo=tilesInView(z,9).filter(([x,y])=>!cache.osm.has(`${x}/${y}`));
  for(const[x,y]of todo){const key=`${x}/${y}`;cache.osm.set(key,'…');loading.osm++;status('osm',`Loading road detail from OpenStreetMap: ${loading.osm} areas`);
    try{const[w,s,e,n]=tb(x,y,z);const d=await overpass(OSMQ(s,w,n,e));
      cache.osm.set(key,(d.elements||[]).filter(el=>el.geometry).map(el=>({type:'Feature',id:el.id,properties:{...el.tags,_id:el.id,_c:surfCls(el.tags.surface)},geometry:{type:'LineString',coordinates:el.geometry.map(p=>[p.lon,p.lat])}})));
      if(cache.osm.size>60){const k0=cache.osm.keys().next().value;cache.osm.delete(k0)}pushSrc('osm')}
    catch(e){cache.osm.delete(key);flash('osme','OpenStreetMap detail is busy; road colors still show, click a road to retry',true)}
    loading.osm--;status('osm',loading.osm?`Loading road detail from OpenStreetMap: ${loading.osm} areas`:null)}}
let rdT;function refreshData(){clearTimeout(rdT);rdT=setTimeout(()=>{loadUSFS('mvum');loadUSFS('fsr');loadOSM()},350)}
map.on('moveend',refreshData);

/* ---------- click a road: everything known about it ---------- */
const ROADL=['osm-l','mvum-l','fsr-l','r-minor','r-mid','r-major','r-case','rt'];
map.on('mousemove',e=>{const f=map.queryRenderedFeatures([[e.point.x-4,e.point.y-4],[e.point.x+4,e.point.y+4]],{layers:ROADL.filter(l=>map.getLayer(l))});map.getCanvas().style.cursor=f.length?'pointer':''});
const LL=e=>[+e.lngLat.lng.toFixed(6),+e.lngLat.lat.toFixed(6)];
function inMT(p){let c=false;for(let i=0,j=MT_RING.length-1;i<MT_RING.length;j=i++){const a=MT_RING[i],b=MT_RING[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
map.on('click',e=>{hideCtx();if(!inMT(LL(e)))return;inspect(e)});
map.on('contextmenu',e=>{const c=$('#ctx');c.innerHTML=`<button data-a="info">What road is this?</button><button data-a="ll">Copy ${e.lngLat.lat.toFixed(5)}, ${e.lngLat.lng.toFixed(5)}</button>`;
  c.style.left=Math.min(e.point.x,map.getCanvas().clientWidth-260)+'px';c.style.top=e.point.y+'px';c.style.display='block';
  c.onclick=ev=>{const a=ev.target.dataset.a;hideCtx();if(a==='info')inspect(e);if(a==='ll')navigator.clipboard?.writeText(`${e.lngLat.lat.toFixed(5)}, ${e.lngLat.lng.toFixed(5)}`).then(()=>flash('cp','Coordinates copied'),()=>{})}});
const hideCtx=()=>$('#ctx').style.display='none';
$('#info .x').onclick=()=>{$('#info').style.display='none';map.getSource('hl').setData({type:'FeatureCollection',features:[]})};
const KNOWN_OSM=[['name','Name'],['ref','Route number'],['highway','OSM road class'],['surface','Surface'],['tracktype','Track grade'],['smoothness','Smoothness'],['4wd_only','4WD only'],['access','Access'],['motor_vehicle','Motor vehicles'],['motorcar','Cars'],['seasonal','Seasonal'],['maxspeed','Speed limit'],['lanes','Lanes'],['operator','Operator'],['ownership','Ownership'],['bridge','Bridge'],['ford','Ford'],['oneway','One-way']];
const TRACK={grade1:'grade1 (solid, usually paved or heavily compacted)',grade2:'grade2 (gravel, solid)',grade3:'grade3 (mixed hard and soft)',grade4:'grade4 (mostly soft, grass/dirt)',grade5:'grade5 (soft, no hard surface)'};
function osmBlock(t,meta){const c=surfCls(t.surface);
  const rows=KNOWN_OSM.map(([k,l])=>`<dt>${l}</dt><dd>${t[k]!=null?esc(k==='tracktype'?TRACK[t[k]]||t[k]:t[k]):k==='surface'?'<b>unknown (not tagged)</b>':'unknown'}</dd>`).filter((r,i)=>t[KNOWN_OSM[i][0]]!=null||['name','highway','surface','access'].includes(KNOWN_OSM[i][0])).join('');
  const other=Object.keys(t).filter(k=>!k.startsWith('_')&&!KNOWN_OSM.some(([x])=>x===k)).sort();
  return `<h4>OpenStreetMap</h4><div style="margin-bottom:6px"><span class="pill" style="--c:${CLS_COL[c]}">Scores as: ${CLS_NAME[c]}</span></div><dl>${rows}</dl>
  ${other.length?`<details><summary>All ${other.length} other tags</summary><dl>${other.map(k=>`<dt>${esc(k)}</dt><dd>${esc(t[k])}</dd>`).join('')}</dl></details>`:''}
  <div class="note" style="margin-top:6px">${t._id?`Way <a href="https://www.openstreetmap.org/way/${+t._id}" target="_blank" rel="noopener">${+t._id}</a>`:''}${meta?` · last edited ${esc(meta.timestamp.slice(0,10))} (version ${+meta.version})`:''}</div>`}
function usfsBlock(title,a,isM){const st=isM?mvumStatus(a):null;
  const pick=[['NAME','Name'],['ID','Forest road number'],['FORESTNAME','Forest'],['DISTRICTNAME','Ranger district'],['OPERATIONALMAINTLEVEL','Maintenance level'],['OPER_MAINT_LEVEL','Maintenance level'],['SURFACETYPE','Surface (USFS)'],['SURFACE_TYPE','Surface (USFS)'],['SEASONAL','Seasonal'],['PASSENGERVEHICLE','Passenger vehicles'],['PASSENGERVEHICLE_DATESOPEN','Passenger dates open'],['HIGHCLEARANCEVEHICLE','High-clearance vehicles'],['HIGHCLEARANCEVEHICLE_DATESOPEN','High-clearance dates open'],['JURISDICTION','Jurisdiction'],['SYSTEM','System'],['SBS_SYMBOL_NAME','MVUM symbol'],['GIS_MILES','Segment miles (GIS)']];
  const rows=pick.filter(([k])=>A(a,k)!==undefined).map(([k,l])=>`<dt>${l}</dt><dd>${A(a,k)==null||A(a,k)===''?'none listed':esc(A(a,k))}</dd>`).join('');
  const raw=Object.entries(a).filter(([k,v])=>v!=null&&v!==''&&!k.startsWith('_')&&!/shape|objectid/i.test(k));
  return `<h4>${title}</h4>${st?`<div style="margin-bottom:6px"><span class="pill" style="--c:${ST_COL[st.s]}">${ST_NAME[st.s]}</span><div class="note">${esc(st.why)}</div></div>`:''}<dl>${rows}</dl>
   <details><summary>All ${raw.length} fields</summary><dl>${raw.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></details>`}
function nearest(feats,ll){const k=Math.cos(ll[1]*Math.PI/180);let best=null,bd=1e9;for(const f of feats){const g=f.geometry,ls=g.type==='LineString'?[g.coordinates]:g.coordinates;for(const l of ls)for(let i=1;i<l.length;i++){const d=segDist(ll,l[i-1],l[i],k);if(d<bd){bd=d;best=f}}}return best?{f:best,d:bd}:null}
let inspN=0;
async function inspect(e){
  const n=++inspN,ll=[e.lngLat.lng,e.lngLat.lat],box=[[e.point.x-6,e.point.y-6],[e.point.x+6,e.point.y+6]];
  const q=l=>map.getLayer(l)?map.queryRenderedFeatures(box,{layers:[l]}):[];
  const rt=q('rt'),osm=q('osm-l'),mv=q('mvum-l'),fs=q('fsr-l'),omt=[...q('r-minor'),...q('r-mid'),...q('r-major')];
  const nm=map.queryRenderedFeatures([[e.point.x-12,e.point.y-12],[e.point.x+12,e.point.y+12]],{layers:['rname']})[0];
  if(!rt.length&&!osm.length&&!mv.length&&!fs.length&&!omt.length){$('#info').style.display='none';return}
  const body=$('#infoBody'),el=$('#info');el.style.display='block';
  let head='Road',parts=[];
  if(rt.length){const p=rt[0].properties,r=PLAN.routes[p.ri]||{};head=r.name||"Event route";parts.push(`<h4>Event route</h4><dl><dt>Route</dt><dd>${esc(r.name||'')}</dd>${r.stage?`<dt>Stage</dt><dd>${esc(r.stage)}</dd>`:''}<dt>Length</dt><dd>${fmt(r.mi)} mi</dd></dl>`)}
  let osmP=null;
  if(osm.length){const nb=nearest(osm,ll);osmP=nb.f.properties;head=osmP.name||osmP.ref||osmP.highway}
  else if(omt.length){const p=omt[0].properties;head=(nm&&(nm.properties.name||nm.properties.ref))||p.class;
    parts.push(`<h4>Map tiles</h4><dl><dt>Class</dt><dd>${esc(p.class)}${p.subclass?' · '+esc(p.subclass):''}</dd><dt>Surface</dt><dd>${p.surface?esc(p.surface):'<b>unknown (not tagged)</b>'}</dd></dl><div class="note" id="osmw">Loading full OpenStreetMap record…</div>`)}
  const mvP=mv.length?nearest(mv,ll).f.properties:null,fsP=fs.length?nearest(fs,ll).f.properties:null;
  if(!osmP&&mvP)head=A(mvP,'NAME')||('FS road '+A(mvP,'ID'));
  const render=(extra='')=>{if(n!==inspN)return;body.innerHTML=`<h3>${esc(head||'Road')}</h3><div class="note">${ll[1].toFixed(5)}, ${ll[0].toFixed(5)}</div>${parts.join('')}${osmP?osmBlock(osmP):''}${mvP?usfsBlock('Forest Service MVUM',mvP,1):''}${fsP?usfsBlock('Forest Service road inventory',fsP,0):''}${extra}`};
  const hl=[osmP&&osm.length?nearest(osm,ll).f:null,mv.length?nearest(mv,ll).f:null].filter(Boolean);
  map.getSource('hl').setData({type:'FeatureCollection',features:hl.map(f=>({type:'Feature',properties:{},geometry:f.geometry}))});
  render();
  // fetch what is not already on screen
  const tasks=[];
  if(!osmP)tasks.push(overpass(`[out:json][timeout:20];way(around:35,${ll[1]},${ll[0]})["highway"];out meta geom;`).then(d=>{const fs2=(d.elements||[]).filter(x=>x.geometry).map(x=>({type:'Feature',properties:{...x.tags,_id:x.id},meta:x,geometry:{type:'LineString',coordinates:x.geometry.map(p=>[p.lon,p.lat])}}));
    const nb=nearest(fs2,ll);if(nb){osmP=nb.f.properties;head=osmP.name||osmP.ref||head;parts=parts.filter(p=>!p.includes('id="osmw"'));map.getSource('hl').setData({type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:nb.f.geometry}]});render()}
    else{parts=parts.map(p=>p.replace('Loading full OpenStreetMap record…','No OpenStreetMap road within 35 m of this point.'));render()}}).catch(()=>{parts=parts.map(p=>p.replace('Loading full OpenStreetMap record…','OpenStreetMap (Overpass) did not answer; try again in a moment.'));render()}));
  const pt={geometry:`${ll[0]},${ll[1]}`,geometryType:'esriGeometryPoint',inSR:4326,spatialRel:'esriSpatialRelIntersects',distance:40,units:'esriSRUnit_Meter',outFields:'*',returnGeometry:true,outSR:4326};
  for(const k of['mvum','fsr']){if((k==='mvum'?mvP:fsP)||USFS[k].failed)continue;
    tasks.push((USFS[k].layer==null?discover(k):Promise.resolve()).then(()=>arcgis(`${USFS[k].base}/${USFS[k].layer}/query`,pt)).then(d=>{const g=(d.features||[]).map(f=>esriToGeo(f,{})).filter(Boolean);const nb=nearest(g,ll);if(nb){if(k==='mvum')mvP=nb.f.properties;else fsP=nb.f.properties;if(!osmP&&k==='mvum'&&head==='Road')head=A(mvP,'NAME');render()}}).catch(()=>{}))}
  await Promise.all(tasks);
  if(n===inspN&&!mvP&&!fsP)render('<h4>Forest Service</h4><div class="note">No Forest Service system road within 40 m. That means this is not a USFS road in the national data (or the service did not answer); it is not a statement about access.</div>')}

/* ---------- event plan: Hall's routes and waypoints from onX, published in event-plan.json ---------- */
const BRAND='#003478';
let PLAN={routes:[],waypoints:[]},sel=null;const wpMk=[];
const lenMi=co=>{let m=0;for(let i=1;i<co.length;i++)m+=hav(co[i-1],co[i]);return m/MI};
async function loadPlan(){try{const d=await getJSON('event-plan.json?v='+Date.now(),{},20000);PLAN={routes:Array.isArray(d.routes)?d.routes:[],waypoints:Array.isArray(d.waypoints)?d.waypoints:[],days:Array.isArray(d.days)?d.days:[],hqPts:+d.hq_finish_points||0,updated:d.updated||''}}
  catch(e){PLAN={routes:[],waypoints:[],err:1}}
  drawPlan();renderPlan();if(PLAN.waypoints.length&&!PLAN.fit){PLAN.fit=1;const b=new maplibregl.LngLatBounds();PLAN.waypoints.forEach(w=>b.extend(w.ll));b.extend(DEF_CAMPS.start.ll);map.fitBounds(b,{padding:isPh()?{top:30,bottom:30,left:30,right:60}:{top:50,left:50,bottom:50,right:50},duration:0})}}
const DCOL={Easy:'#84d400',Medium:'#ffd400',Hard:'#ff2a1a'};
function badge(w,sz){sz=sz||30;const h=sz/2,t=esc(w.code||'');
  if(w.kind==='hideout')return`<svg width="${sz}" height="${sz}" viewBox="${-h} ${-h} ${sz} ${sz}"><path d="M0,${-h+1} L${h-1},${h-3} L${-h+1},${h-3} Z" fill="#fff" stroke="#111" stroke-width="2" stroke-linejoin="round"/><text y="${h-6}" text-anchor="middle" font-size="${sz*.3}" font-weight="900" fill="#111">${t}</text></svg>`;
  const c=DCOL[w.difficulty]||BRAND,r=h-3,sh=w.difficulty==='Hard'?`<rect x="${-r*.74}" y="${-r*.74}" width="${r*1.48}" height="${r*1.48}" transform="rotate(45)" rx="2"`:w.difficulty==='Medium'?`<rect x="${-r*.86}" y="${-r*.86}" width="${r*1.72}" height="${r*1.72}" rx="3"`:`<circle r="${r}"`;
  return`<svg width="${sz}" height="${sz}" viewBox="${-h} ${-h} ${sz} ${sz}">${sh} fill="${c}" stroke="#111" stroke-width="2"/><text y="${sz*.11}" text-anchor="middle" font-size="${sz*.3}" font-weight="900" fill="${w.difficulty==='Hard'?'#fff':'#111'}">${t}</text></svg>`}
const gps=w=>`${(+w.ll[1]).toFixed(5)}, ${(+w.ll[0]).toFixed(5)}`;
function wpPop(w){return`<b>${esc(w.name)}</b>${w.points?` · ${w.points} pts`:''}<br>${w.near?esc(w.near)+'<br>':''}${w.ele_ft?fmt(w.ele_ft,0)+' ft<br>':''}<small>${gps(w)}</small>`}
function drawPlan(){map.getSource('routes').setData({type:'FeatureCollection',features:[]});
  wpMk.forEach(m=>m.remove());wpMk.length=0;
  map.getSource('wpl').setData({type:'FeatureCollection',features:PLAN.waypoints.map(w=>({type:'Feature',properties:{name:w.name||''},geometry:{type:'Point',coordinates:w.ll}}))});
  PLAN.waypoints.forEach(w=>{const el=document.createElement('div');el.className='bd';el.innerHTML=badge(w,30);el.title=w.name||'Waypoint';
    const pp=new maplibregl.Popup({offset:18}).setHTML(wpPop(w)),i=wpMk.length;pp.on('open',()=>{if(isPh()){pp.remove();showPt(i)}});const m=new maplibregl.Marker({element:el,anchor:'center'}).setLngLat(w.ll).setPopup(pp).addTo(map);wpMk.push(m)})}
function renderPlan(){const W=PLAN.waypoints,DY=PLAN.days||[];
  if(!W.length){$('#plan').innerHTML=`<div class="card"><b>No bonus waypoints loaded yet.</b><p class="note" style="margin:4px 0 0">${PLAN.err?'The event plan file could not be read.':'Bonus waypoints and Hideouts will show here and on the map once they are added.'} Until then, explore the roads: click any road for its surface, class and Forest Service dates.</p></div>`;return}
  const bon=W.filter(w=>w.kind==='bonus'),bt=bon.reduce((a,w)=>a+(w.points||0),0),ht=W.filter(w=>w.kind==='hideout').reduce((a,w)=>a+(w.points||0),0)+(PLAN.hqPts||0),tot=bt+ht,est=DY.reduce((a,d)=>a+(d.est_mi||0),0);
  const days=[...new Set(W.map(w=>w.day))].sort((a,b)=>a-b);
  const card=w=>{const i=W.indexOf(w),c=DCOL[w.difficulty];return`<div class="sc" data-wi="${i}" style="--dc:${c}"><div class="sch">${badge(w,34)}<div><b>Day ${esc(w.day)} · ${esc(w.difficulty)}</b><small>${esc((DY.find(d=>d.day===w.day)||{}).date||'')}</small></div><span class="scp">${esc(w.points||'')}</span></div>
    <dl><dt>Near</dt><dd>${esc(w.near||'–')}</dd><dt>Elevation</dt><dd>${w.ele_ft?fmt(w.ele_ft,0)+' ft':'–'}</dd></dl><div class="gl"><span class="glb">GPS</span><span class="mono">${gps(w)}</span><button class="cp" data-gps="${gps(w)}">Copy GPS</button></div></div>`};
  $('#plan').innerHTML=`<div class="scsum"><div><b>${bon.length}</b><small>bonus waypoints</small></div><div><b>${fmt(tot,0)}</b><small>points available</small>${ht?`<small class="sub">${fmt(bt,0)} bonus + ${fmt(ht,0)} Hideouts/HQ</small>`:''}</div>${est?`<div><b>≈${fmt(est,0)}</b><small>miles to hit every one</small></div>`:''}</div>
   <div class="dchips">${days.map(dn=>`<button data-day="${dn}">Day ${dn}</button>`).join('')}</div><p class="note">There is no set route. Each day starts where the last one ended (Day 1 at HQ) and ends at that day's Hideout. How you get to the bonuses in between is up to you. Tap a card to fly to it on the map.</p>
   ${days.map(dn=>{const dd=DY.find(d=>d.day===dn)||{},h=W.find(w=>w.kind==='hideout'&&w.day===dn),bs=bon.filter(w=>w.day===dn).sort((a,b)=>(a.points||0)-(b.points||0));
    return`<section class="scday" id="day-${dn}"><div class="scdh"><b>Day ${dn}</b><small>${esc(dd.date||'')}</small>${dd.est_mi?`<span>≈${fmt(dd.est_mi,0)} mi with all three bonuses</span>`:''}</div>
     <div class="scg">${bs.map(card).join('')}</div>
     ${h?`<div class="sc hide" data-wi="${W.indexOf(h)}">${badge(h,30)}<div style="flex:1;min-width:0"><b>Ends at ${esc(h.name)}</b><small>${esc(h.near||'')}${h.ele_ft?' · '+fmt(h.ele_ft,0)+' ft':''}</small><small class="mono" style="display:block">${gps(h)}</small></div>${h.points?`<span class="scp hp">${h.points}</span>`:''}<button class="cp sm" data-gps="${gps(h)}">Copy</button></div>`:dn===days[days.length-1]?`<div class="sc hide" data-hq="1"><span class="pill" style="--c:#12110f">HQ</span><div style="flex:1"><b>Ends at HQ</b><small>Finish, Bozeman area</small></div>${PLAN.hqPts?`<span class="scp hp">${PLAN.hqPts}</span>`:''}</div>`:''}</section>`}).join('')}
   ${PLAN.updated?`<div class="note">Points from the organizers' onX Offroad plan, updated ${esc(PLAN.updated)}. Mileage is an estimate along the roads the organizers used in onX; your own roads may be shorter or longer. "Near" is the straight-line distance to the closest larger town.</div>`:''}`}
$('#plan').addEventListener('click',e=>{const cp=e.target.closest('.cp');
  if(cp){e.stopPropagation();const lab=cp.textContent;if(navigator.clipboard)navigator.clipboard.writeText(cp.dataset.gps).then(()=>{cp.textContent='Copied';setTimeout(()=>cp.textContent=lab,1500)}).catch(()=>{});return}
  if(e.target.closest('[data-hq]')){map.flyTo({center:DEF_CAMPS.start.ll,zoom:12});return}
  const dc=e.target.closest('[data-day]');if(dc){const t=$('#day-'+dc.dataset.day);if(t)$('#panel').scrollTo({top:t.offsetTop-(isPh()?50:96),behavior:'smooth'});return}
  const w=e.target.closest('[data-wi]');if(!w)return;const i=+w.dataset.wi,p=PLAN.waypoints[i];if(isPh()){setM('map');map.flyTo({center:p.ll,zoom:Math.max(map.getZoom(),10.5)});showPt(i);return}
  $$('#plan .sc').forEach(x=>x.classList.toggle('on',x===w));map.flyTo({center:p.ll,zoom:Math.max(map.getZoom(),11.5)});const m=wpMk[i];if(m&&!m.getPopup().isOpen())m.togglePopup()});

/* ---------- headquarters ---------- */
function mkHQ(){const c=DEF_CAMPS.start,el=document.createElement('div');el.className='mk start';el.innerHTML='<i><span>HQ</span></i>';el.title=c.name;
  new maplibregl.Marker({element:el,anchor:'bottom-left',offset:[-4,4]}).setLngLat(c.ll).setPopup(new maplibregl.Popup({offset:24}).setHTML(`<b>${esc(c.name)}</b><br><small>${esc(c.sub)}</small><br><small>${c.ll[1]}, ${c.ll[0]}</small>`)).addTo(map)}
$('#hq').onclick=()=>map.flyTo({center:DEF_CAMPS.start.ll,zoom:13});

/* ---------- search (Nominatim) ---------- */
let qT,qRes=[];
$('#q').addEventListener('input',()=>{clearTimeout(qT);const v=$('#q').value.trim();if(v.length<3){$('#qr').hidden=true;return}
  qT=setTimeout(async()=>{try{const d=await getJSON(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=8&countrycodes=us&viewbox=-116.2,49.1,-103.9,44.3&bounded=1&q=${encodeURIComponent(v)}`);qRes=d;
    $('#qr').innerHTML=d.length?d.map((r,i)=>`<li data-i="${i}">${esc(r.display_name)}</li>`).join(''):'<li>No match in Montana</li>';$('#qr').hidden=false}catch(e){$('#qr').innerHTML='<li>Search is unavailable right now</li>';$('#qr').hidden=false}},450)});
$('#qr').onclick=e=>{const r=qRes[+e.target.dataset.i];if(!r)return;$('#qr').hidden=true;if(r.boundingbox){const b=r.boundingbox.map(Number);map.fitBounds([[b[2],b[0]],[b[3],b[1]]],{maxZoom:14,padding:40})}else map.flyTo({center:[+r.lon,+r.lat],zoom:13})};
document.addEventListener('click',e=>{if(!e.target.closest('.search'))$('#qr').hidden=true});

/* ---------- panel chrome ---------- */
$$('.tabs button').forEach(b=>b.onclick=()=>{$$('.tabs button').forEach(x=>x.classList.toggle('on',x===b));$$('.tab').forEach(t=>t.classList.toggle('on',t.id==='t-'+b.dataset.t));document.body.classList.toggle('wide',b.dataset.t==='route');setTimeout(()=>map.resize(),50)});
document.body.classList.add('wide');map.resize();
$('#sheet').onclick=()=>{$('#panel').classList.toggle('min');setTimeout(()=>map.resize(),300)};
document.addEventListener('keydown',e=>{if(e.key==='Escape'){hideCtx();$('#info').style.display='none'}});
$('#legBtn').onclick=()=>{const l=$('#legend'),o=l.classList.toggle('min');$('#legBtn').setAttribute('aria-expanded',!o);$('#legBtn').textContent=o?'Legend':'Hide legend'};
$('#legBtn').click();

/* ---------- phone layout: bottom nav, full-screen lists, point sheet ---------- */
function isPh(){return matchMedia('(max-width:820px)').matches}
function setM(t){$$('#mnav button').forEach(b=>b.classList.toggle('on',b.dataset.m===t));document.body.classList.toggle('m-list',t!=='map');
  if(t!=='map'){const tb=$(`.tabs button[data-t="${t}"]`);if(tb)tb.click();hidePt()}else setTimeout(()=>map.resize(),30)}
$$('#mnav button').forEach(b=>b.onclick=()=>setM(b.dataset.m));
let ptI=null;
function hidePt(){ptI=null;$('#pt').classList.remove('on');document.body.classList.remove('pt-on')}
function showPt(i){const W=PLAN.waypoints,w=W[i];if(!w)return;ptI=i;const DY=PLAN.days||[],el=$('#pt');
  el.style.setProperty('--dc',w.kind==='hideout'?'#fff':DCOL[w.difficulty]);
  el.innerHTML=`<button class="x" aria-label="Close">×</button><div class="sch">${badge(w,36)}<div><b>${esc(w.name)}</b><small>${esc((DY.find(d=>d.day===w.day)||{}).date||'')}${w.kind==='hideout'?' · end of day '+esc(w.day):''}</small></div>${w.points?`<span class="scp${w.kind==='hideout'?' hp':''}" style="--dc:${DCOL[w.difficulty]||'inherit'};margin-right:34px">${w.points}</span>`:''}</div>
   <dl><dt>Near</dt><dd>${esc(w.near||'–')}</dd><dt>Elevation</dt><dd>${w.ele_ft?fmt(w.ele_ft,0)+' ft':'–'}</dd><dt>GPS</dt><dd class="mono">${gps(w)}</dd></dl>
   <div class="row"><button data-a="prev" aria-label="Previous point">‹</button><button data-a="copy" class="pri">Copy GPS</button><button data-a="list">List</button><button data-a="next" aria-label="Next point">›</button></div>`;
  el.classList.add('on');document.body.classList.add('pt-on')}
$('#pt').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const W=PLAN.waypoints;
  if(b.classList.contains('x'))return hidePt();
  const a=b.dataset.a;if(a==='list'){setM('route');const c=$(`#plan [data-wi="${ptI}"]`);if(c)setTimeout(()=>c.scrollIntoView({block:'center'}),50);return}
  if(a==='copy'){const w=W[ptI];if(navigator.clipboard)navigator.clipboard.writeText(gps(w)).then(()=>{b.textContent='Copied';setTimeout(()=>b.textContent='Copy GPS',1500)}).catch(()=>{});return}
  if(a==='prev'||a==='next'){const n=(ptI+(a==='next'?1:-1)+W.length)%W.length;map.flyTo({center:W[n].ll,zoom:Math.max(map.getZoom(),10.5)});showPt(n)}});
/* ---------- start ---------- */
renderPlan();
map.on('load',()=>{mkHQ();for(const[k,ids]of Object.entries(OV))vis(ids,ovOn(k));refreshData();loadPlan()});
window.__mf={map,mvumStatus,surfCls,get PLAN(){return PLAN}};
}
