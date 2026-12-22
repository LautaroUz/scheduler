/* Tasks screen: search, filters and grouped list */
const filt={q:'',pri:new Set(),st:new Set(),goal:new Set(),due:'',rep:false,nts:false};
let fOpen=false;
const STAT={open:'Open',progress:'In progress',overdue:'Overdue',blocked:'Blocked',done:'Done'};
const DUE={today:'Today',week:'Next 7 days',month:'This month'};
function statOf(t){
  const s=new Set(),open=t.status!=='done';
  if(!open)s.add('done');else{s.add('open');if(t.startedAt)s.add('progress');if(t.deadline<today())s.add('overdue');if(blockers(t).finish.length)s.add('blocked')}
  return s;
}
function passes(t){
  if(filt.pri.size&&!filt.pri.has(pr(t)))return false;
  if(filt.goal.size&&!filt.goal.has(t.goalId||'none'))return false;
  if(filt.st.size){const s=statOf(t);if(![...filt.st].some(k=>s.has(k)))return false}
  if(filt.due){const td=today();
    if(filt.due==='today'&&t.deadline!==td)return false;
    if(filt.due==='week'&&!(t.deadline>=td&&t.deadline<=addDays(td,7)))return false;
    if(filt.due==='month'&&t.deadline.slice(0,7)!==td.slice(0,7))return false}
  if(filt.rep&&!t.repeat)return false;
  if(filt.nts&&!notesOf(t.id).length)return false;
  const q=filt.q.trim().toLowerCase();
  return !q||t.title.toLowerCase().includes(q)||notesOf(t.id).some(n=>n.text.toLowerCase().includes(q));
}
const fCount=()=>filt.pri.size+filt.st.size+filt.goal.size+(filt.due?1:0)+(filt.rep?1:0)+(filt.nts?1:0);
function filterMenu(){
  const chip=(k,v,label,on)=>`<button type="button" data-fk="${k}" data-fv="${esc(v)}" aria-pressed="${on}">${esc(label)}</button>`;
  const goals=live(db.goals).sort((a,b)=>b.year-a.year||a.title.localeCompare(b.title));
  return`<div class="fsec"><div class="flbl">Priority</div><div class="fchips">${['high','normal','low'].map(p=>chip('pri',p,p[0].toUpperCase()+p.slice(1),filt.pri.has(p))).join('')}</div></div>
  <div class="fsec"><div class="flbl">Status</div><div class="fchips">${Object.entries(STAT).map(([k,l])=>chip('st',k,l,filt.st.has(k))).join('')}</div></div>
  <div class="fsec"><div class="flbl">Due</div><div class="fchips">${Object.entries(DUE).map(([k,l])=>chip('due',k,l,filt.due===k)).join('')}</div></div>
  <div class="fsec"><div class="flbl">Goal</div><div class="fchips">${goals.map(g=>chip('goal',g.id,g.title+' ('+g.year+')',filt.goal.has(g.id))).join('')}${chip('goal','none','No goal',filt.goal.has('none'))}</div></div>
  <div class="fsec"><div class="flbl">Other</div><div class="fchips">${chip('rep','1','Repeating',filt.rep)}${chip('nts','1','Has notes',filt.nts)}</div></div>
  <button type="button" class="fclr" data-fk="clear" ${fCount()?'':'disabled'}>Clear filters</button>`;
}
function paintFilters(){
  $('#fmenu').innerHTML=filterMenu();$('#fmenu').hidden=!fOpen;
  const b=$('#fbtn'),n=fCount();b.classList.toggle('on',n>0);b.setAttribute('aria-expanded',String(fOpen));
  b.innerHTML=FICON+(n?`<b>${n}</b>`:'');
  repaintList();
}
const FICON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 6l1.5 1.5L8 4.5M3.5 12.5L5 14l3-3M3.5 19l1.5 1.5L8 17.5M12 6h9M12 12.5h9M12 19h9"/></svg>';
/* Collapsible categories: Recently done (Tasks) and every Summary section except Summary start collapsed */
const secState={};
const secOpen=n=>n in secState?secState[n]:n==='Recently done'?(fCount()>0||!!filt.q.trim()):!(n.startsWith('s:')&&n!=='s:summary');
function secHead(key,label,count,cls){
  const o=secOpen(key);
  return`<h2 class="sec sec-t ${cls||''}"><button type="button" class="sec-btn" data-act="toggleSec" data-sec="${esc(key)}" aria-expanded="${o}"><svg class="chev${o?' open':''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg><b class="sn">${label}</b>${count==null?'':`<span>${count}</span>`}</button></h2>`;
}
function taskList(){
  const all=live(db.tasks),t=all.filter(passes),td=today(),wk=addDays(td,7);
  if(!all.length)return'<p class="empty">No tasks yet. Add one with a deadline and it will appear here.</p>';
  const open=t.filter(x=>x.status!=='done').sort((a,b)=>a.deadline.localeCompare(b.deadline)||PR[pr(b)]-PR[pr(a)]);
  const groups=[['Overdue',open.filter(x=>x.deadline<td)],['Next 7 days',open.filter(x=>x.deadline>=td&&x.deadline<=wk)],['Later',open.filter(x=>x.deadline>wk)],['Recently done',t.filter(x=>x.status==='done').sort((a,b)=>b.doneAt.localeCompare(a.doneAt)).slice(0,filt.st.has('done')?1e9:10)]].filter(g=>g[1].length);
  return groups.length?groups.map(g=>{
    const o=secOpen(g[0]);
    return secHead(g[0],g[0],g[1].length,g[0]==='Overdue'?'sec-bad':'')+(o?`<div class="tgrid">${g[1].map(x=>row(x)).join('')}</div>`:'');
  }).join(''):'<p class="empty">No tasks match these filters.</p>';
}
const FAB='<button class="fab" data-act="newTask" aria-label="Add task"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>Add task</span></button>';
function filterBar(){
  return`<div class="fb"><input type="search" id="fq" placeholder="Search tasks and notes" aria-label="Search" value="${esc(filt.q)}">
  <button type="button" id="fbtn" class="fbtn${fCount()?' on':''}" aria-label="Filters" data-hint="Filters" aria-haspopup="true" aria-expanded="${fOpen}" aria-controls="fmenu">${FICON}${fCount()?`<b>${fCount()}</b>`:''}</button>
  <div id="fmenu" class="fmenu" ${fOpen?'':'hidden'}>${filterMenu()}</div></div>`;
}
const repaintList=()=>{if(view==='summary')render();else if(view==='timeline'){$('#tlc').innerHTML=tlChart();tlRestore()}else $('#tl').innerHTML=taskList()};
function vTasks(){
  return head('Tasks')+filterBar()+
  FAB+`
  <div id="tl">${taskList()}</div>`;
}
$('#main').addEventListener('input',e=>{if(e.target.id==='fq'){filt.q=e.target.value;repaintList()}});
$('#main').addEventListener('click',e=>{
  if(e.target.closest('#fbtn')){fOpen=!fOpen;paintFilters();return}
  const c=e.target.closest('[data-fk]');if(!c)return;
  const k=c.dataset.fk,v=c.dataset.fv;
  if(k==='clear'){filt.pri.clear();filt.st.clear();filt.goal.clear();filt.due='';filt.rep=false;filt.nts=false}
  else if(k==='due')filt.due=filt.due===v?'':v;
  else if(k==='rep'||k==='nts')filt[k]=!filt[k];
  else filt[k].has(v)?filt[k].delete(v):filt[k].add(v);
  paintFilters();
});
document.addEventListener('click',e=>{if(fOpen&&$('#fmenu')&&!e.composedPath().some(n=>n.id==='fmenu'||n.id==='fbtn')){fOpen=false;paintFilters()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&fOpen&&$('#fmenu')){fOpen=false;paintFilters();$('#fbtn').focus()}});
