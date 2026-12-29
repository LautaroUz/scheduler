/* Views, render loop, global click handlers and startup */
const views={tasks:vTasks,timeline:vTimeline,goals:vGoals,summary:vSummary};
/* Collapsing a section near the bottom shortens the page, and the browser would jump up to fit.
   holdScroll keeps the old height for a moment, then shrinks it smoothly so the content slides instead of jumping. */
let holdH=false,shrink=0;
const docH=()=>document.documentElement.scrollHeight;
function holdScroll(fn){
  const m=$('#main'),y=scrollY,off=m.offsetTop;
  cancelAnimationFrame(shrink);
  const from=Math.max(parseFloat(m.style.minHeight)||0,docH()-off);
  m.style.minHeight=from+'px';
  holdH=true;fn();holdH=false;scrollTo(0,y);
  m.style.minHeight='';const nat=docH()-off;           // natural height after the change
  m.style.minHeight=from+'px';scrollTo(0,y);
  if(nat>=from||y+innerHeight<=docH()-from+nat||matchMedia('(prefers-reduced-motion:reduce)').matches){m.style.minHeight='';return}
  const t0=performance.now(),D=320;
  const step=t=>{
    const k=Math.min(1,(t-t0)/D),e=1-Math.pow(1-k,3);
    m.style.minHeight=(from+(nat-from)*e)+'px';
    if(k<1)shrink=requestAnimationFrame(step);else m.style.minHeight='';
  };
  shrink=requestAnimationFrame(step);
}
addEventListener('scroll',()=>{
  const m=$('#main'),last=m.lastElementChild;if(!m.style.minHeight||!last||shrink&&false)return;
  if(scrollY+innerHeight<last.getBoundingClientRect().bottom+scrollY+96-8)m.style.minHeight='';
},{passive:true});
function render(){
  if(!holdH)$('#main').style.minHeight='';
  document.querySelectorAll('nav button[data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===view));
  const fa=document.activeElement,fk=fa&&fa.closest&&fa.closest('#main')&&fa.dataset&&fa.dataset.act?`[data-act="${fa.dataset.act}"]${fa.dataset.id?`[data-id="${fa.dataset.id}"]`:''}${fa.dataset.sec?`[data-sec="${fa.dataset.sec}"]`:''}`:null;
  $("#main").innerHTML=views[view]();
  if(fk){const n=$('#main').querySelector(fk);if(n)n.focus({preventScroll:true})}
  if(view==='timeline')tlRestore();
  selUpdate();
}
$('#main').onclick=e=>{
  const el=e.target.closest('[data-act]');if(!el)return;
  const a=el.dataset.act,id=el.dataset.id;
  if(a==='newTask')openTask();
  else if(a==='editTask')openTask(id);
  else if(a==='tlInfo')openTaskInfo(id);
  else if(a==='tlMode'){setPref('tl.mode',el.dataset.v);tlShift=0;tlScroll=null;render()}
  else if(a==='tlDeps'||a==='tlGroup'||a==='tlEdit'){const k={tlDeps:'tl.deps',tlGroup:'tl.group',tlEdit:'tl.edit'}[a];const on=pref(k,'0')!=='1';setPref(k,on?'1':'0');el.setAttribute('aria-checked',String(on));setTimeout(render,matchMedia('(prefers-reduced-motion:reduce)').matches?0:180)}
  else if(a==='newGoal')openGoal();
  else if(a==='editGoal')openGoal(id);
  else if(a==='addToGoal')openAddToGoal(id);
  else if(a==='toggleSec')holdScroll(()=>{const n=el.dataset.sec;secState[n]=!secOpen(n);repaintList()});
  else if(a==='toggleSGoal')holdScroll(()=>{sumGoalOpen.has(id)?sumGoalOpen.delete(id):sumGoalOpen.add(id);render()});
  else if(a==='toggleGoal')holdScroll(()=>{goalOpen.has(id)?goalOpen.delete(id):goalOpen.add(id);render()});
  else if(a==='delGoal')askDelete('goal',[id]);
  else if(a==='toggle'){const t=db.tasks.find(t=>t.id===id),done=el.checked;if(done&&blockers(t).finish.length){render();return}t.status=done?'done':'open';t.doneAt=done?today():'';t.updatedAt=now();done?spawnNext(t):undoNext(t);save();render()}
  else if(a==='delTask')askDelete('task',[id]);
  else if(a==='mode'){sum.mode=el.dataset.v;render()}
  else if(a==='prev'||a==='next'){const s=a==='next'?1:-1;if(sum.mode==='year')sum.y+=s;else{sum.m+=s;if(sum.m<0){sum.m=11;sum.y--}if(sum.m>11){sum.m=0;sum.y++}}render()}
  else if(a==='sync')syncNow();
  else if(a==='tl')tlNav(Number(el.dataset.d))
  else if(a==='quick'){
    const q=el.dataset.q,d=new Date();sum.to=today();
    if(q==='30d')sum.from=addDays(sum.to,-29);
    else if(q==='ytd')sum.from=d.getFullYear()+'-01-01';
    else{d.setDate(1);d.setMonth(d.getMonth()-(q==='6m'?5:2));sum.from=d.getFullYear()+'-'+pad(d.getMonth()+1)+'-01'}
    render()
  }
  else if(a==='csv')exportCSV();
  else if(a==='print')window.print();
  else if(a==='start'){const t=db.tasks.find(t=>t.id===id);if(!blockers(t).start.length){t.startedAt=today();t.updatedAt=now();save();render()}}
};
$('#main').onchange=e=>{const k=e.target.dataset.f;if(k&&e.target.value){sum[k]=e.target.value;render()}};
$('#imp').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  let txt;try{txt=await f.text()}catch(err){e.target.value='';return toast(tx('Could not read the file.'))}
  e.target.value='';   /* cleared only after reading: some phones drop the file as soon as the input is reset */
  try{const r=JSON.parse(txt);if(!Array.isArray(r.tasks)||!Array.isArray(r.goals))throw 0;const st={};db=importInto(db,r,st);save();render();
    toast(st.tasks||st.goals?tx('Backup imported: {0}, {1}',plural(st.tasks,'task'),plural(st.goals,'goal'))+(st.kept?' · '+tx('{0} left as they are (newer here)',st.kept):''):st.kept?tx('Nothing imported: this device has newer versions of everything'):tx('Nothing new to import'))}
  catch(err){toast(tx('The file is not a Scheduler backup.'))}
};
render();startSync();
/* App updates: a new service worker waits until the user taps Update (toast or settings) */
let swReg=null,swWait=null;
function upReady(w){swWait=w;toast(tx('A new version is available'),applyUpdate,tx('Update'),12000);if(!$('#menu').hidden)paintMenu()}
function applyUpdate(){if(!swWait)return;busy(tx('Updating…'));let done=false;const go=()=>{if(!done){done=true;location.reload()}};navigator.serviceWorker.addEventListener('controllerchange',go,{once:true});swWait.postMessage('skip');setTimeout(go,4000)}
function watchUpdate(w){w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)upReady(w)})}
async function checkUpdate(){
  if(!swReg)return toast(tx('Updates are not available here'));
  try{await swReg.update()}catch(e){return toast(tx('Could not check for updates'))}
  if(swReg.waiting)return upReady(swReg.waiting);
  if(swReg.installing){const w=swReg.installing;await new Promise(r=>w.addEventListener('statechange',()=>{if(w.state!=='installing')r()}));if(swReg.waiting)return upReady(swReg.waiting)}
  toast(tx('You’re up to date'));
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').then(r=>{
  swReg=r;if(r.waiting&&navigator.serviceWorker.controller)upReady(r.waiting);
  r.addEventListener('updatefound',()=>watchUpdate(r.installing));
}).catch(()=>{});
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;if(hasSession())syncNow(true);if(swReg)swReg.update().catch(()=>{})});
