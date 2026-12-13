(() => {
'use strict';
const q=id=>document.getElementById(id);
const {hotels=[],startMonth='2026-12',historyThrough=''}=window.PLAN||{};
const byId=new Map(hotels.map(h=>[h.id,h]));
const tf=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',weekday:'short',day:'numeric',month:'short'});
const mf=new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',month:'long',year:'numeric'});
const bangkok=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'});
const localDay=()=>bangkok.format(new Date());
let today=localDay(),midnightTimer;
function refreshDay(){
 clearTimeout(midnightTimer);
 const now=localDay();
 if(today!==now){
  today=now;
  for(const cell of document.querySelectorAll('#calendar [data-date]')){
   cell.classList.toggle('past',cell.dataset.date<today);
   cell.querySelector('.number')?.classList.toggle('today',cell.dataset.date===today);
  }
 }
 const midnight=Date.parse(today+'T00:00:00+07:00')+86400000;
 midnightTimer=setTimeout(refreshDay,Math.max(100,midnight-Date.now()));
}
document.addEventListener('visibilitychange',refreshDay);
window.addEventListener('pageshow',refreshDay);
refreshDay();
const stamp=(y,m,d)=>new Date(Date.UTC(y,m,d)).toISOString().slice(0,10);
const urlMonth=new URLSearchParams(location.search).get('month');
const [year,month]=(urlMonth&&/^\d{4}-(0[1-9]|1[0-2])$/.test(urlMonth)?urlMonth:localDay().slice(0,7)).split('-').map(Number);
let date=new Date(Date.UTC(year,month-1,1)),focus='',query='',mode=matchMedia('(max-width: 680px)').matches?'list':'grid';
const el=(t,c,txt)=>{const e=document.createElement(t);if(c)e.className=c;if(txt!=null)e.textContent=txt;return e};
const dayLabel=d=>tf.format(new Date(d+'T00:00:00Z'));

const matches=p=>{if(!query)return true;const h=byId.get(p.hotel);return [p.title,p.format,p.objective,h?.name,h?.short].join(' ').toLowerCase().includes(query);};
const setHash=id=>{const u=new URL(location.href);u.hash=id||'';history.replaceState(null,'',u);};
let trigger;
q('detail').addEventListener('close',()=>{trigger?.focus();setHash('');});
q('lightbox').addEventListener('click',e=>{if(e.target===q('lightbox'))q('lightbox').close();});
q('detail').addEventListener('click',e=>{if(e.target===q('detail')) {const r=e.target.getBoundingClientRect(); if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});
function art(p){return (Array.isArray(p.images)?p.images:[]).filter(x=>typeof x==='string'&&/^content\/\d{4}\/[a-z]+\/images\/[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(x));}
function image(path,alt,cls){const im=el('img',cls);im.alt=alt;im.src=path;im.loading='lazy';return im;}
function approved(){return el('span','approved-label','Approved');}
function details(p,h,b){trigger=b;q('post-hotel').textContent=h.name;q('post-title').textContent=p.title;q('post-date').textContent=dayLabel(p.date)+' '+p.date.slice(0,4)+' at '+p.time+' ICT';q('post-format').textContent=p.format||'Format pending';q('post-objective').replaceChildren(document.createTextNode(p.objective||'Planned post'));if(p.approved===true)q('post-objective').append(approved());q('post-note').textContent=p.note||'';q('post-note').hidden=!p.note;const gallery=q('post-gallery');gallery.replaceChildren();const a=art(p);if(a.length){a.forEach((path,i)=>{const item=el('figure'),zoom=el('button','zoom'),alt=p.title+' artwork '+(i+1);zoom.type='button';zoom.setAttribute('aria-label','View '+(i===0?'cover':'slide '+(i+1))+' larger');zoom.append(image(path,alt));zoom.onclick=()=>{q('lightbox-img').src=path;q('lightbox-img').alt=alt;q('lightbox').showModal();};item.append(zoom,el('figcaption','',i===0?'Cover':'Slide '+(i+1)));gallery.append(item);});}else gallery.append(el('p','art-pending','Artwork pending'));const cc=q('post-captions');cc.replaceChildren();if(Array.isArray(p.captions))for(const caption of p.captions){if(typeof caption?.platform==='string'&&typeof caption?.text==='string')cc.append(window.PlatformCaptions.card(caption));}setHash(p.id);q('detail').showModal();}
function event(p){const h=byId.get(p.hotel),b=el('button','event brand-'+h.id);b.type='button';b.dataset.post=p.id;b.ariaLabel=p.time+' '+h.short+': '+p.title;const sub=el('small','',p.time);sub.append(el('span','code',' · '+h.short));const files=art(p);if(files.length&&(mode==='list'||p.approved===true))b.append(image(files[0],'','event-art'));b.append(sub,el('strong','',p.title));if(p.approved===true){b.append(approved());b.ariaLabel+=', Approved';}b.addEventListener('click',()=>details(p,h,b));return b;}
function initFilters(){
 const ff=q('filters');
 for(const h of [{id:'',name:'All properties'},...hotels]){
  const b=el('button','filter'+(h.id?' brand-'+h.id:''),h.name);b.type='button';b.dataset.hotel=h.id;if(h.id)b.prepend(el('span','dot'));b.addEventListener('click',()=>{focus=h.id;draw();});ff.append(b);
 }
}
let posts=[],notes={},index,request=0;
function draw(){
 const y=date.getUTCFullYear(),m=date.getUTCMonth(), prefix=stamp(y,m,1).slice(0,7);
 const visible=posts.filter(p=>p.date.startsWith(prefix)&&byId.has(p.hotel)&&(!focus||p.hotel===focus)&&matches(p)).sort(Archive.comparePosts);
 const days=new Map();for(const p of visible){if(!days.has(p.date))days.set(p.date,[]);days.get(p.date).push(p);}
 const url=new URL(location.href);url.searchParams.set('month',prefix);history.replaceState(null,'',url);
 q('month').textContent=mf.format(date);
 q('count').textContent=visible.length+(query?' matching ':' planned ')+(visible.length===1?'post':'posts')+(!focus&&!query?' across four properties':'')+(prefix===historyThrough.slice(0,7)?' · Earlier dates not backfilled':'');
 for(const b of q('filters').children)b.setAttribute('aria-pressed',String(b.dataset.hotel===focus));
 for(const id of ['grid','list'])q(id).setAttribute('aria-pressed',String(mode===id));
 const out=q('calendar');out.replaceChildren();
 if(mode==='list'){
  const a=el('div','agenda'),dates=[...new Set([...days.keys(),...(query?[]:Object.keys(notes).filter(s=>s.startsWith(prefix)))])].sort();
  if(dates.length===0)a.append(el('p','empty',query?'No posts match this search.':'No planned posts for this selection.'));
  for(const key of dates){const row=el('section','agenda-day'+(key<today?' past':'')), list=el('div');row.dataset.date=key;row.append(el('h3','',dayLabel(key)),list);if(notes[key])list.append(el('p','day-note',notes[key]));for(const p of days.get(key)||[])list.append(event(p));a.append(row);}out.append(a);return;
 }
 const wrap=el('div','month-grid'),week=el('div','week'),grid=el('div','days');
 for(const label of ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'])week.append(el('div','',label));
 const first=(date.getUTCDay()+6)%7,total=new Date(Date.UTC(y,m+1,0)).getUTCDate();
 for(let n=0;n<Math.ceil((first+total)/7)*7;n++){
  const d=n-first+1;
  if(d<1||d>total){const blank=el('div','day blank');blank.setAttribute('aria-hidden','true');grid.append(blank);continue;}
  const key=stamp(y,m,d), box=el('div','day'+(key<today?' past':''));box.dataset.date=key;
  const num=el('time','number'+(key===today?' today':''),d);num.dateTime=key;num.title=dayLabel(key);box.append(num);
  if(notes[key])box.append(el('small','day-note',notes[key]));for(const p of days.get(key)||[])box.append(event(p));grid.append(box);
 }
 wrap.append(week,grid);out.append(wrap);
}
const months=q('choose-month'), years=q('choose-year');
for(let m=0;m<12;m++){
 const label=new Intl.DateTimeFormat('en-GB',{month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(2000,m,1)));
 months.add(new Option(label,String(m)));
}
async function navigate(key,id=''){
 const serial=++request;
 date=new Date(key+'-01T00:00:00Z');
 const y=date.getUTCFullYear();
 const options=new Set([y,Number(localDay().slice(0,7).slice(0,4))]);
 for(let i=-5;i<=5;i++)if(y+i>=1900&&y+i<=9999)options.add(y+i);
 for(const row of index.months)options.add(Number(row.month.slice(0,4)));
 years.replaceChildren(...[...options].sort((a,b)=>a-b).map(v=>new Option(v,v)));
 years.value=y;months.value=date.getUTCMonth();
 posts=[];notes={};draw();
 q('count').textContent='Loading calendar…';
 try{
  const data=await Archive.load(index,key);
  if(serial!==request)return;
  posts=data.posts;notes=data.notes;draw();
  if(id){
   const target=posts.find(p=>p.id===id);
   if(target)document.querySelector('.event[data-post="'+CSS.escape(id)+'"]')?.click();
  }
 }catch(error){
  if(serial===request)q('count').textContent=error.message;
 }
}
function jump(offset=0){
 const next=new Date(Date.UTC(Number(years.value),Number(months.value)+offset,1));
 if(next.getUTCFullYear()>=1900&&next.getUTCFullYear()<=9999)navigate(next.toISOString().slice(0,7));
}
async function start(){
 try{
  index=await Archive.manifest();
  initFilters();
  q('prev').onclick=()=>jump(-1);q('next').onclick=()=>jump(1);
  months.onchange=years.onchange=()=>jump();
  q('today').onclick=()=>navigate(localDay().slice(0,7));
  q('grid').onclick=()=>{mode='grid';draw();};q('list').onclick=()=>{mode='list';draw();};
  q('search').oninput=()=>{query=q('search').value.trim().toLowerCase();draw();};
  const id=location.hash.slice(1);
  const row=index.months.find(item=>item.ids.includes(id));
  await navigate(row?.month||date.toISOString().slice(0,7),id);
 }catch(error){q('count').textContent=error.message;}
}
start();
})();
