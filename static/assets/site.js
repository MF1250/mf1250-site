{
const $=id=>document.getElementById(id);

/* nav + hero motion */
const nav=$('nav'),hi=$('heroImg'),hc=$('heroCopy'),SUB=document.body.classList.contains('sub');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let tick=false;
const onScroll=()=>{tick=false;const y=scrollY,h=innerHeight;
  nav.classList.toggle('solid',SUB||y>h*.55||innerWidth<=700&&y>40);if(!hi||reduce||innerWidth<=700||y>h*1.3)return;
  const t=Math.min(y/h,1);hi.style.transform=`translateY(${t*5}%)`;hc.style.transform=`translateY(${t*70}px)`;hc.style.opacity=Math.max(0,1-t*1.5)};
addEventListener('scroll',()=>{if(!tick){tick=true;requestAnimationFrame(onScroll)}},{passive:true});
onScroll();
const store={get(k,d){try{return JSON.parse(localStorage.getItem('mf1250-'+k))??d}catch(_){return d}},set(k,v){try{localStorage.setItem('mf1250-'+k,JSON.stringify(v))}catch(_){}},del(k){try{localStorage.removeItem('mf1250-'+k)}catch(_){}}};
const money=n=>(n<0?'−':'')+'$'+Math.abs(Math.round(n)).toLocaleString('en-US');

/* days to go, counted in Montana time */
{const d=$('days');if(d){const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Denver'}).format(new Date()),n=Math.round((Date.parse(d.dataset.start)-Date.parse(today))/864e5);
  if(n>0){d.textContent=n===1?'1 day to go':n+' days to go';d.hidden=false}}}

/* terrain map: draws the loop as you scroll. Without this script the whole loop just shows. */
document.querySelectorAll('.terrain').forEach(t=>{
  const lines=[...t.querySelectorAll('.on path')],head=t.querySelector('.hd'),pins=[...t.querySelectorAll('.pin')],cards=[...document.querySelectorAll('.day')],byDay=t.dataset.draw==='days';
  const show=(day,k)=>{ /* day 0-3, k 0-1 along it */
    lines.forEach((l,i)=>{const f=i<day?1:i===day?k:0;l.style.strokeDashoffset=1-f;l.style.visibility=f?'visible':'hidden';l.classList.toggle('past',i<day)});
    const l=lines[day],p=l.getPointAtLength(l.getTotalLength()*k);head.setAttribute('cx',p.x);head.setAttribute('cy',p.y);
    if(byDay){pins.forEach(p=>p.classList.toggle('off',![day,day+1].includes(+p.dataset.d)&&!(day===3&&p.dataset.d==='0')));cards.forEach((c,i)=>c.classList.toggle('now',i===day))}};
  if(reduce)return;(byDay?document.querySelector('.days'):t).classList.add('live');
  const step=()=>{const h=innerHeight;
    if(byDay){const line=innerWidth>860?h*.62:h*.8;let d=0;cards.forEach((c,i)=>{if(c.getBoundingClientRect().top<line)d=i});
      const r=cards[d].getBoundingClientRect();show(d,Math.max(0,Math.min(1,(line-r.top)/(r.height*.7))))}
    else{const r=t.getBoundingClientRect(),k=Math.max(0,Math.min(.9999,(h*.85-r.top)/(r.height*.55+h*.3)))*4;show(Math.floor(k),k%1)}};
  let busy=false;const go=()=>{if(!busy){busy=true;requestAnimationFrame(()=>{busy=false;step()})}};
  addEventListener('scroll',go,{passive:true});addEventListener('resize',go);step();
});

if($('calc')){
/* scoring planner: four stages, remembered on this device. Point values live here. */
const MAX=1400,st=[0,1,2,3].map(()=>({p:90,d:160,w:[100,200],f:true}));
const old=store.get('plan',null);if(Array.isArray(old)&&old.length===4)old.forEach((x,i)=>{if(x&&Array.isArray(x.w))Object.assign(st[i],{p:+x.p||0,d:+x.d||0,w:x.w.filter(v=>[100,200,300].includes(v)),f:!!x.f})});
const PRE={best:{p:0,d:300,w:[100,200,300],f:true},solid:{p:90,d:160,w:[100,200],f:true},road:{p:260,d:20,w:[100],f:true},broke:{p:60,d:70,w:[100],f:false}};
const cols=['#8d6a45','#b9ab97','#5b92eb','#e9e1d3'],tabs=[...document.querySelectorAll('.tabs4 button')],wps=[...$('wps').children];let day=0;
const parts=s=>{const dc=Math.min(s.d,300),pc=Math.min(s.p,300-dc);return[['Dirt miles',dc],['Paved miles',pc*.5],['Waypoints',s.w.reduce((a,b)=>a+b,0)],['Stage completion',s.f?500:0]]};
const sum=s=>Math.round(parts(s).reduce((a,b)=>a+b[1],0));
const calc=()=>{const s=st[day],ps=parts(s),tot=sum(s),all=st.reduce((a,b)=>a+sum(b),0),over=s.p+s.d-300;
  $('paved').value=s.p;$('dirt').value=s.d;$('pavedO').textContent=s.p+' mi';$('dirtO').textContent=s.d+' mi';
  wps.forEach(b=>b.setAttribute('aria-pressed',s.w.includes(+b.dataset.v)));$('done').setAttribute('aria-pressed',s.f);
  $('which').textContent='Stage '+(day+1);$('total').textContent=tot.toLocaleString();$('four').textContent=all.toLocaleString();
  $('capnote').textContent=over>0?`points. ${over} miles past the 300-mile cap earn nothing (dirt counts first).`:'points';
  $('bar').innerHTML=ps.map((x,i)=>`<i style="width:${tot?x[1]/tot*100:0}%;background:${cols[i]}"></i>`).join('');
  $('rows').innerHTML=ps.map((x,i)=>`<div><i style="background:${cols[i]}"></i><span>${x[0]}</span><b>${Math.round(x[1]).toLocaleString()}</b></div>`).join('');
  $('wk').innerHTML=st.map((x,i)=>`<i class="${i===day?'on':''}" style="height:${sum(x)/MAX*100}%"></i>`).join('');
  $('ofmax').textContent=`${Math.round(all/MAX/4*100)}% of the most you can score (${(MAX*4).toLocaleString()}), before bonus awards`;
  tabs.forEach((b,i)=>{b.setAttribute('aria-pressed',i===day);b.querySelector('b').textContent=sum(st[i]).toLocaleString()});store.set('plan',st)};
tabs.forEach((b,i)=>b.addEventListener('click',()=>{day=i;calc()}));
$('paved').addEventListener('input',e=>{st[day].p=+e.target.value;calc()});
$('dirt').addEventListener('input',e=>{st[day].d=+e.target.value;calc()});
$('wps').addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;const v=+b.dataset.v,s=st[day];s.w=s.w.includes(v)?s.w.filter(x=>x!==v):[...s.w,v];calc()});
$('done').addEventListener('click',()=>{st[day].f=!st[day].f;calc()});
$('presets').addEventListener('click',e=>{const b=e.target.closest('.chip');if(b){st[day]=structuredClone(PRE[b.dataset.p]);calc()}});
$('copyAll').addEventListener('click',()=>{for(let i=0;i<4;i++)st[i]=structuredClone(st[day]);calc();$('copyAll').textContent='Done. All four stages match.';setTimeout(()=>$('copyAll').textContent='Use this day for all four stages',2200)});
calc();
}

if($('bud')){
/* budget tool. Which costs count follows the Cars section of the rules. */
const KIND=[['part','Upgrade, or part not on the free list',1],['paid','Paid labor',1],['safe','Free-list part, or paid labor for one',0],['gear','Safety equipment or cosmetics',0],['reg','Registration or insurance',0],['sold','Aftermarket part sold (25% back)',-.25]];
const s=store.get('budget',null)||{};s.price=+s.price||0;s.items=Array.isArray(s.items)?s.items:[];const box=$('items');
const calc=()=>{let used=s.price,free=0,back=0;s.items.forEach(i=>{const k=KIND.find(k=>k[0]===i.k)||KIND[0];const v=+i.c||0;k[2]<0?back-=v*k[2]:k[2]?used+=v:free+=v});back=Math.min(750,back);const left=1250-used+back,over=left<0;
  $('left').textContent=money(Math.abs(left));$('leftNote').textContent=over?'over the $1,250 limit':'left to spend';$('bud').querySelector('.meter').classList.toggle('over',over);
  $('gauge').style.width=Math.max(0,Math.min(100,(used-back)/12.5))+'%';
  $('budRows').innerHTML=[['Counts toward the $1,250',used],["Doesn't count",free],...(back?[['Sold parts credit, 25% up to $750',-back]]:[])].map(r=>`<div><span>${r[0]}</span><b>${money(r[1])}</b></div>`).join('');store.set('budget',s)};
const row=(it,focus)=>{const d=document.createElement('div');d.className='item';
  d.innerHTML=`<input aria-label="What is it?" placeholder="What is it?" maxlength="60"><span class="dol"><input type="number" aria-label="Cost in dollars" placeholder="0" min="0" step="1" inputmode="numeric"></span><button type="button" class="x" aria-label="Remove">×</button><select aria-label="Kind of cost">${KIND.map(k=>`<option value="${k[0]}">${k[1]}</option>`).join('')}</select>`;
  const [n,c]=d.querySelectorAll('input'),k=d.querySelector('select');n.value=it.n||'';c.value=it.c||'';k.value=it.k||'part';
  n.addEventListener('input',()=>{it.n=n.value;calc()});c.addEventListener('input',()=>{it.c=Math.max(0,+c.value||0);calc()});k.addEventListener('change',()=>{it.k=k.value;calc()});
  d.querySelector('.x').addEventListener('click',()=>{s.items.splice(s.items.indexOf(it),1);d.remove();calc()});box.append(d);if(focus)n.focus()};
$('price').value=s.price||'';$('price').addEventListener('input',e=>{s.price=Math.max(0,+e.target.value||0);calc()});
s.items.forEach(i=>row(i));$('addItem').addEventListener('click',()=>{const i={n:'',c:0,k:'part'};s.items.push(i);row(i,true);calc()});calc();
/* gear checklist */
const g=[...document.querySelectorAll('#gear input')],have=new Set(store.get('gear',[]));
const count=()=>{const n=g.filter(x=>x.checked).length;$('gearCount').textContent=n===g.length?'All packed':`${n} of ${g.length} packed`};
g.forEach(x=>{x.checked=have.has(x.dataset.g);x.addEventListener('change',()=>{store.set('gear',g.filter(y=>y.checked).map(y=>y.dataset.g));count()})});count();
}

if($('ruleQ')){
/* rules: search, and light up the section you're reading */
const q=$('ruleQ'),note=$('ruleN'),secs=[...document.querySelectorAll('.rules section')],jump=[...document.querySelectorAll('.jump a')];
const bits=secs.flatMap(s=>[...s.querySelectorAll('.intro p,.intro li,ol li')]).map(el=>({el,html:el.innerHTML,txt:el.textContent.toLowerCase()}));
const mark=(el,words)=>{const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),ns=[];while(w.nextNode())ns.push(w.currentNode);
  const re=new RegExp('('+words.map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','gi');
  ns.forEach(n=>{const a=n.data.split(re);if(a.length<2)return;const f=document.createDocumentFragment();a.forEach((t,i)=>{if(i%2){const m=document.createElement('mark');m.textContent=t;f.append(m)}else f.append(t)});n.replaceWith(f)})};
const run=()=>{const words=q.value.trim().toLowerCase().split(/\s+/).filter(x=>x.length>1);let n=0;
  bits.forEach(b=>{b.el.innerHTML=b.html;const hit=words.every(w=>b.txt.includes(w));b.el.hidden=!hit;if(hit&&words.length){n++;mark(b.el,words)}});
  secs.forEach(s=>s.hidden=words.length>0&&!s.querySelector('.intro p:not([hidden]),.intro li:not([hidden]),ol li:not([hidden])'));
  note.hidden=!words.length;note.textContent=n?`${n} ${n===1?'match':'matches'}`:'Nothing in the rules matches that. Try another word, or ask the organizers.'};
q.addEventListener('input',run);q.addEventListener('search',run);
jump.forEach(a=>a.addEventListener('click',()=>{if(q.value){q.value='';run()}}));
let cur=null;const here=()=>{let c=null;secs.forEach(s=>{if(s.getBoundingClientRect().top<innerHeight*.4)c=s});if(c===cur)return;cur=c;
  jump.forEach(a=>{const on=c&&a.hash==='#'+c.id;on?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current');if(on){const j=a.parentElement;j.scrollTo({left:a.offsetLeft-j.offsetLeft-20,behavior:reduce?'auto':'smooth'})}})};
addEventListener('scroll',()=>requestAnimationFrame(here),{passive:true});here();
}

if($('glovebox')){
document.addEventListener('click',async e=>{const b=e.target.closest('[data-copy]');if(!b)return;try{await navigator.clipboard.writeText(b.dataset.copy);b.textContent='Copied'}catch(_){b.textContent='Copy failed'}setTimeout(()=>b.textContent='Copy',1600)});
$('printIt').addEventListener('click',()=>print());
if('serviceWorker'in navigator&&'caches'in self)navigator.serviceWorker.ready.then(async()=>{if(await caches.match(location.pathname)){$('saved').textContent='Saved on this device. Works with no signal.';$('saved').hidden=false}}).catch(()=>{});
}

/* keep a copy on the phone for places with no signal */
if('serviceWorker'in navigator&&/(^|\.)mf1250\.com$|netlify\.app$|^localhost$/.test(location.hostname))addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));

if($('teams')){
/* pot */
const pot=()=>{const n=+$('teams').value;$('teamsO').textContent=n;$('potV').textContent='$'+(n*200).toLocaleString();
[60,25,15].forEach((p,i)=>{$('pot'+(i+1)).textContent='$'+(n*2*p).toLocaleString()})};
$('teams').addEventListener('input',pot);pot();

}
}

/* menu */
{const b=document.getElementById('menuBtn'),n=document.getElementById('nav');if(b&&n){
 const set=o=>{n.classList.toggle('menu-open',o);b.setAttribute('aria-expanded',o)};
 b.addEventListener('click',()=>set(!n.classList.contains('menu-open')));
 n.querySelectorAll('.pages a').forEach(a=>a.addEventListener('click',()=>set(false)));
 document.addEventListener('keydown',e=>{if(e.key==='Escape')set(false)});
 document.addEventListener('click',e=>{if(!n.contains(e.target))set(false)});
}}

/* team registration */
{const f=document.getElementById('regForm');if(f){
 const q=s=>f.querySelector(s);
 const add=q('#addMember');
 add.addEventListener('click',()=>{const h=f.querySelector('.member[hidden]');if(h){h.hidden=false;h.querySelector('input').focus()}if(!f.querySelector('.member[hidden]'))add.hidden=true});
 const money=n=>(n<0?'−':'')+'$'+Math.abs(Math.round(n)).toLocaleString();
 /* unfinished answers stay on this device; files, signature and agreement don't */
 const KEY='mf1250-entry',SKIP=['form-name','company','signature','signed_date','agree','total_cost'],keep=q('#keep');
 const each=fn=>[...f.elements].forEach(x=>{if(x.name&&x.type!=='file'&&!SKIP.includes(x.name))fn(x)});
 try{const d=JSON.parse(localStorage.getItem(KEY)||'null');if(d){each(x=>{if(!(x.name in d))return;if(x.type==='radio')x.checked=d[x.name]===x.value;else if(x.type==='checkbox')x.checked=!!d[x.name];else x.value=d[x.name]});keep.hidden=false;
  f.querySelectorAll('.member[hidden]').forEach(m=>{if([...m.querySelectorAll('input')].some(i=>i.value))m.hidden=false})}}catch(_){}
 const save=()=>{const d={};each(x=>{if(x.type==='radio'){if(x.checked)d[x.name]=x.value}else if(x.type==='checkbox'){if(x.checked)d[x.name]=1}else if(x.value)d[x.name]=x.value});try{localStorage.setItem(KEY,JSON.stringify(d));keep.hidden=false}catch(_){}};
 const steps=()=>f.querySelectorAll('fieldset').forEach((s,i)=>{const b=s.querySelector('legend span'),need=[...s.querySelectorAll('[required]')],ok=need.length?need.every(x=>x.validity.valid):[...s.querySelectorAll('input')].some(x=>x.value);b.classList.toggle('ok',ok);b.textContent=ok?'✓':i+1});
 f.addEventListener('input',()=>{save();steps()});f.addEventListener('change',()=>{save();steps()});
 q('#wipe').addEventListener('click',()=>{try{localStorage.removeItem(KEY)}catch(_){}f.reset();location.reload()});
 const pic=q('[name=vehicle_photo]'),prev=q('.prev');pic.addEventListener('change',()=>{const x=pic.files[0];if(prev.src)URL.revokeObjectURL(prev.src);prev.hidden=!x;if(x)prev.src=URL.createObjectURL(x)});prev.addEventListener('error',()=>prev.hidden=true);
 const tot=()=>{const t=(+q('[name=purchase_price]').value||0)+(+q('[name=parts_cost]').value||0)-Math.min(750,(+q('[name=parts_sold]').value||0)*.25);q('#totalCost').value=money(t);q('#overBudget').hidden=t<=1250;const g=q('#regGauge');g.style.width=Math.max(0,Math.min(100,t/12.5))+'%';g.classList.toggle('over',t>1250)};
 ['purchase_price','parts_cost','parts_sold'].forEach(n=>q(`[name=${n}]`).addEventListener('input',tot));tot();
 const own=q('#ownedBox'),proof=q('[name=proof_of_purchase]'),vd=q('#valueDetails');
 const ownSet=()=>{vd.hidden=!own.checked;proof.required=!own.checked;vd.querySelector('textarea').required=own.checked};
 own.addEventListener('change',ownSet);ownSet();
 const dt=q('[name=signed_date]');if(!dt.value){const d=new Date();dt.value=new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)}
 const shrink=async file=>{
  if(!file||!file.size||!/^image\//.test(file.type)||file.size<350e3)return file;
  try{
   let src;try{src=await createImageBitmap(file,{imageOrientation:'from-image'})}catch(_){src=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=URL.createObjectURL(file)})}
   const w=src.width,h=src.height,k=Math.min(1,1600/Math.max(w,h)),c=document.createElement('canvas');
   c.width=Math.round(w*k);c.height=Math.round(h*k);c.getContext('2d').drawImage(src,0,0,c.width,c.height);
   const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.8));
   return b&&b.size<file.size?new File([b],file.name.replace(/\.\w+$/,'')+'.jpg',{type:'image/jpeg'}):file
  }catch(_){return file}};
 steps();
 const err=q('#regError'),btn=q('#regSubmit'),label=btn.textContent;
 f.addEventListener('submit',async ev=>{
  ev.preventDefault();err.hidden=true;btn.disabled=true;btn.textContent='Sending…';
  try{
   const fd=new FormData(f);let bytes=0;
   for(const inp of f.querySelectorAll('input[type=file]')){const file=inp.files[0];if(!file){fd.delete(inp.name);continue}const s=await shrink(file);fd.set(inp.name,s,s.name);bytes+=s.size}
   if(bytes>7.5e6)throw new Error('Your files add up to more than 7.5 MB. Try a smaller receipt file or fewer photos.');
   const r=await fetch('/',{method:'POST',body:fd});
   if(!r.ok)throw new Error('Something went wrong sending your registration. Please try again, or use the Contact page.');
   try{localStorage.removeItem(KEY)}catch(_){}
   location.href='/enter/thanks/';
  }catch(x){err.textContent=x instanceof TypeError?"Couldn't reach the server. Your answers are still here. Check your signal and press the button again.":x.message;err.hidden=false;btn.disabled=false;btn.textContent=label}
 });
}}

