/* Tasks screen: search, filters and grouped list */
const filt={q:'',pri:new Set(),st:new Set(),goal:new Set(),due:'',from:'',to:'',rep:false,nts:false,hasReq:false,reqBy:false};
let presetNaming=false;
const presets=()=>{try{return JSON.parse(pref('presets','[]'))}catch(e){return[]}};
const filtObj=()=>({pri:[...filt.pri],st:[...filt.st],goal:[...filt.goal],due:filt.due,from:filt.from,to:filt.to,rep:filt.rep,nts:filt.nts,hasReq:filt.hasReq,reqBy:filt.reqBy});
function filtSet(o){filt.pri=new Set(o.pri);filt.st=new Set(o.st);filt.goal=new Set(o.goal);filt.due=o.due||'';filt.from=o.from||'';filt.to=o.to||'';filt.rep=!!o.rep;filt.nts=!!o.nts;filt.hasReq=!!o.hasReq;filt.reqBy=!!o.reqBy}
let fOpen=false;
const STAT={open:'Open',progress:'In progress',overdue:'Overdue',blocked:'Blocked',done:'Done'};
const DUE={today:'Today',week:'Next 7 days',month:'This month',far:'30+ days away'};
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
    if(filt.due==='month'&&t.deadline.slice(0,7)!==td.slice(0,7))return false;
    if(filt.due==='far'&&!(t.deadline>addDays(td,30)))return false}
  if(filt.from&&t.deadline<filt.from)return false;
  if(filt.to&&t.deadline>filt.to)return false;
  if(filt.hasReq&&!depTasks(t).length)return false;
  if(filt.reqBy&&!live(db.tasks).some(o=>(o.deps||[]).some(d=>d.id===t.id)))return false;
  if(filt.rep&&!t.repeat)return false;
  if(filt.nts&&!notesOf(t.id).length)return false;
  const q=filt.q.trim().toLowerCase();
  return !q||t.title.toLowerCase().includes(q)||notesOf(t.id).some(n=>n.text.toLowerCase().includes(q));
}
const fCount=()=>filt.pri.size+filt.st.size+filt.goal.size+(filt.due?1:0)+(filt.from?1:0)+(filt.to?1:0)+(filt.rep?1:0)+(filt.nts?1:0)+(filt.hasReq?1:0)+(filt.reqBy?1:0);
function filterMenu(){
  const chip=(k,v,label,on)=>`<button type="button" data-fk="${k}" data-fv="${esc(v)}" aria-pressed="${on}">${esc(label)}</button>`;
  const goals=live(db.goals).sort((a,b)=>b.year-a.year||a.title.localeCompare(b.title));
  const ps=presets(),n=fCount();
  const pre=(ps.length||n)?`<div class="fsec"><div class="flbl">${tx('Saved filters')}</div><div class="fchips">${ps.map((p,i)=>`<span class="pset"><button type="button" data-fk="preset" data-fv="${i}">${esc(p.name)}</button><button type="button" class="pdel" data-fk="presetdel" data-fv="${i}" aria-label="${esc(tx('Delete saved filter {0}',p.name))}">×</button></span>`).join('')}${n&&!presetNaming?`<button type="button" class="padd" data-fk="presetnew">${tx('+ Save current')}</button>`:''}</div>${presetNaming?`<div class="pname"><input id="pname" maxlength="30" placeholder="${tx('Name this filter')}" aria-label="${tx('Name')}"><button type="button" class="pri" data-fk="presetsave">${tx('Save')}</button></div>`:''}</div>`:'';
  return pre+`<div class="fsec"><div class="flbl">${tx('Priority')}</div><div class="fchips">${['high','normal','low'].map(p=>chip('pri',p,tx(p[0].toUpperCase()+p.slice(1)),filt.pri.has(p))).join('')}</div></div>
  <div class="fsec"><div class="flbl">${tx('Status')}</div><div class="fchips">${Object.entries(STAT).map(([k,l])=>chip('st',k,tx(l),filt.st.has(k))).join('')}</div></div>
  <div class="fsec"><div class="flbl">${tx('Due')}</div><div class="fchips">${Object.entries(DUE).map(([k,l])=>chip('due',k,tx(l),filt.due===k)).join('')}</div><div class="frange"><input type="date" data-ff="from" value="${filt.from}" aria-label="${tx('Due from')}"><span>${tx('to')}</span><input type="date" data-ff="to" value="${filt.to}" aria-label="${tx('Due until')}"></div></div>
  <div class="fsec"><div class="flbl">${tx('Goal')}</div><div class="fchips">${goals.map(g=>chip('goal',g.id,g.title+' ('+g.year+')',filt.goal.has(g.id))).join('')}${chip('goal','none',tx('No goal'),filt.goal.has('none'))}</div></div>
  <div class="fsec"><div class="flbl">${tx('Other')}</div><div class="fchips">${chip('rep','1',tx('Repeating'),filt.rep)}${chip('nts','1',tx('Has notes'),filt.nts)}${chip('hasReq','1',tx('Has requirements'),filt.hasReq)}${chip('reqBy','1',tx('Required by others'),filt.reqBy)}</div></div>
  <button type="button" class="fclr" data-fk="clear" ${n?'':'disabled'}>${tx('Clear filters')}</button>`;
}
function paintFilters(){
  $('#fmenu').innerHTML=filterMenu();$('#fmenu').hidden=!fOpen;
  const b=$('#fbtn'),n=fCount();b.classList.toggle('on',n>0);b.setAttribute('aria-expanded',String(fOpen));
  b.innerHTML=FICON+(n?`<b>${n}</b>`:'');
  if(presetNaming&&$('#pname'))$('#pname').focus();
  repaintList();
}
const FICON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 6l1.5 1.5L8 4.5M3.5 12.5L5 14l3-3M3.5 19l1.5 1.5L8 17.5M12 6h9M12 12.5h9M12 19h9"/></svg>';
/* Collapsible categories: Recently done (Tasks) and every Summary section except Summary start collapsed */
const secState={};
const secOpen=n=>n in secState?secState[n]:n==='Recently done'?(fCount()>0||!!filt.q.trim()):!(n.startsWith('s:')&&n!=='s:summary');
function secHead(key,label,count,cls){
  const o=secOpen(key);
  return`<h2 class="sec sec-t ${cls||''}"><button type="button" class="sec-btn" data-act="toggleSec" data-sec="${esc(key)}" aria-expanded="${o}"><svg class="chev${o?' open':''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg><b class="sn">${tx(label)}</b>${count==null?'':`<span>${count}</span>`}</button></h2>`;
}
function taskList(){
  const all=live(db.tasks),t=all.filter(passes),td=today(),wk=addDays(td,7);
  if(!all.length)return`<p class="empty">${tx('No tasks yet. Add one with a deadline and it will appear here.')}</p>`;
  const open=t.filter(x=>x.status!=='done').sort((a,b)=>a.deadline.localeCompare(b.deadline)||PR[pr(b)]-PR[pr(a)]);
  const groups=[['Overdue',open.filter(x=>x.deadline<td)],['Next 7 days',open.filter(x=>x.deadline>=td&&x.deadline<=wk)],['Later',open.filter(x=>x.deadline>wk)],['Recently done',t.filter(x=>x.status==='done').sort((a,b)=>b.doneAt.localeCompare(a.doneAt)).slice(0,filt.st.has('done')?1e9:10)]].filter(g=>g[1].length);
  return groups.length?groups.map(g=>{
    const o=secOpen(g[0]);
    return secHead(g[0],g[0],g[1].length,g[0]==='Overdue'?'sec-bad':'')+(o?`<div class="tgrid">${g[1].map(x=>row(x)).join('')}</div>`:'');
  }).join(''):`<p class="empty">${tx('No tasks match these filters.')}</p>`;
}
const FAB=()=>`<button class="fab" data-act="newTask" aria-label="${tx('Add task')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>${tx('Add task')}</span></button>`;
function filterBar(){
  return`<div class="fb"><input type="search" id="fq" placeholder="${tx('Search tasks and notes')}" aria-label="${tx('Search')}" value="${esc(filt.q)}">
  <button type="button" id="fbtn" class="fbtn${fCount()?' on':''}" aria-label="${tx('Filters')}" data-hint="${tx('Filters')}" aria-haspopup="true" aria-expanded="${fOpen}" aria-controls="fmenu">${FICON}${fCount()?`<b>${fCount()}</b>`:''}</button>
  <div id="fmenu" class="fmenu" ${fOpen?'':'hidden'}>${filterMenu()}</div></div>`;
}
const repaintList=()=>{if(view==='summary')render();else if(view==='timeline'){$('#tlc').innerHTML=tlChart();tlRestore()}else $('#tl').innerHTML=taskList()};
function vTasks(){
  return head(tx('Tasks'))+filterBar()+
  FAB()+`
  <div id="tl">${taskList()}</div>`;
}
$('#main').addEventListener('input',e=>{if(e.target.id==='fq'){filt.q=e.target.value;repaintList()}});
$('#main').addEventListener('click',e=>{
  if(e.target.closest('#fbtn')){fOpen=!fOpen;paintFilters();return}
  const c=e.target.closest('[data-fk]');if(!c)return;
  const k=c.dataset.fk,v=c.dataset.fv;
  if(k==='clear'){filtSet({pri:[],st:[],goal:[]});presetNaming=false}
  else if(k==='preset')filtSet(presets()[+v].f);
  else if(k==='presetdel'){const ps=presets();ps.splice(+v,1);setPref('presets',JSON.stringify(ps))}
  else if(k==='presetnew')presetNaming=true;
  else if(k==='presetsave')savePreset();
  else if(k==='due')filt.due=filt.due===v?'':v;
  else if(k==='rep'||k==='nts'||k==='hasReq'||k==='reqBy')filt[k]=!filt[k];
  else filt[k].has(v)?filt[k].delete(v):filt[k].add(v);
  paintFilters();
});
function savePreset(){
  const name=($('#pname')?.value||'').trim();if(!name){$('#pname')?.focus();return}
  const ps=presets().filter(p=>p.name!==name);ps.push({name,f:filtObj()});setPref('presets',JSON.stringify(ps));presetNaming=false;
}
$('#main').addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.ff;if(!k)return;filt[k]=e.target.value;paintFilters()});
$('#main').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='pname'){e.preventDefault();savePreset();paintFilters()}});
document.addEventListener('click',e=>{if(fOpen&&$('#fmenu')&&!e.composedPath().some(n=>n.id==='fmenu'||n.id==='fbtn')){fOpen=false;paintFilters()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&fOpen&&$('#fmenu')){fOpen=false;paintFilters();$('#fbtn').focus()}});
