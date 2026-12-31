/* Multi-select (hold a card ~1s), bulk start / mark done / mark open / delete, and delete confirmation with undo */
const sel={kind:'',ids:new Set()};
const HOLD=1000;
const selBar=document.createElement('div');
selBar.id='selbar';selBar.className='selbar';selBar.hidden=true;
selBar.innerHTML=`<span id="selcount"></span><button type="button" data-sel="all">${tx('Select all')}</button><button type="button" data-sel="start">${tx('Start')}</button><button type="button" class="pri" data-sel="done">${tx('Mark done')}</button><button type="button" data-sel="reopen">${tx('Mark open')}</button><button type="button" class="dangerbtn" data-sel="del">${tx('Delete')}</button><button type="button" class="selx" data-sel="x" aria-label="${tx('Cancel selection')}" data-hint="${tx('Cancel')}">✕</button>`;
document.body.appendChild(selBar);
const plural=(n,w)=>tx(n===1?'{0} '+w:'{0} '+w+'s',n);
function selUpdate(){
  const ok=sel.ids.size&&((sel.kind==='task'&&(view==='tasks'||view==='goals'))||(sel.kind==='goal'&&view==='goals'));
  if(!ok){sel.ids.clear();sel.kind=''}
  document.body.classList.toggle('selecting',!!sel.ids.size);
  selBar.hidden=!sel.ids.size;
  $('#selcount').textContent=tx('{0} selected',plural(sel.ids.size,sel.kind));
  const total=[...document.querySelectorAll('.swipe[data-id]')].filter(w=>kindOf(w)===sel.kind).length;
  selBar.querySelector('[data-sel=all]').hidden=sel.ids.size>=total;
  selBar.querySelector('[data-sel=start]').hidden=sel.kind!=='task';
  const its=[...sel.ids].map(i=>sel.kind==='task'?db.tasks.find(t=>t.id===i):db.goals.find(g=>g.id===i)).filter(Boolean);
  const dn=its.map(i=>sel.kind==='task'?i.status==='done':goalDone(i));
  selBar.querySelector('[data-sel=done]').hidden=!dn.some(d=>!d);
  selBar.querySelector('[data-sel=reopen]').hidden=!dn.some(d=>d);
}
function selClear(){sel.ids.clear();sel.kind='';render()}
function selToggle(id){
  sel.ids.has(id)?sel.ids.delete(id):sel.ids.add(id);
  if(!sel.ids.size)sel.kind='';
  document.querySelectorAll('.swipe[data-id]').forEach(w=>w.classList.toggle('sel',sel.ids.has(w.dataset.id)));
  selUpdate();
}
const kindOf=w=>w.querySelector('.row')?'task':'goal';

/* Long press to start selecting */
let lp=null,lpFired=false;
const main=$('#main');
main.addEventListener('pointerdown',e=>{
  lpFired=false;
  if(e.button>0||sel.ids.size||e.target.closest('input,.st,.sw-act,.grip'))return;
  const w=e.target.closest('.swipe[data-id]');if(!w)return;
  lp={x:e.clientX,y:e.clientY,id:e.pointerId,t:setTimeout(()=>{
    lp=null;lpFired=true;sel.kind=kindOf(w);sel.ids.add(w.dataset.id);render();
  },HOLD)};
});
const lpCancel=e=>{if(lp&&(!e||e.pointerId===lp.id)){clearTimeout(lp.t);lp=null}};
main.addEventListener('pointermove',e=>{if(lp&&Math.hypot(e.clientX-lp.x,e.clientY-lp.y)>8)lpCancel(e)});
main.addEventListener('pointerup',lpCancel);
main.addEventListener('pointercancel',lpCancel);
main.addEventListener('keydown',e=>{
  if(e.key!=='Delete'||e.target.closest('input[type=text],input[type=search],textarea'))return;
  const b=e.target.closest('.swipe[data-id]')&&e.target.closest('.swipe[data-id]').querySelector('.sw-del button');if(b){e.preventDefault();b.click()}
});
main.addEventListener('contextmenu',e=>{if(e.target.closest('.swipe[data-id]')&&(lp||lpFired||sel.ids.size))e.preventDefault()});
/* While selecting, a click toggles the card instead of its normal action */
main.addEventListener('click',e=>{
  if(lpFired){lpFired=false;e.stopPropagation();e.preventDefault();return}
  if(!sel.ids.size)return;
  const w=e.target.closest('.swipe[data-id]');
  e.stopPropagation();e.preventDefault();
  if(w&&kindOf(w)===sel.kind)selToggle(w.dataset.id);
},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sel.ids.size&&!$('#dlg').open)selClear()});

selBar.onclick=e=>{
  const b=e.target.closest('[data-sel]');if(!b)return;
  const k=b.dataset.sel,ids=[...sel.ids];
  if(k==='x')selClear();
  else if(k==='all'){document.querySelectorAll('.swipe[data-id]').forEach(w=>{if(kindOf(w)===sel.kind)sel.ids.add(w.dataset.id)});selToggleRefresh()}
  else if(k==='del')askDelete(sel.kind,ids);
  else if(k==='done')bulkDone(sel.kind,ids);
  else if(k==='start')bulkStart(ids);
  else if(k==='reopen')bulkOpen(sel.kind,ids);
};
function selToggleRefresh(){document.querySelectorAll('.swipe[data-id]').forEach(w=>w.classList.toggle('sel',sel.ids.has(w.dataset.id)));selUpdate()}

/* Delete with confirmation and undo. back() reopens the editor if the user cancels. */
function askDelete(kind,ids,back){
  const list=kind==='task'?db.tasks:db.goals,items=ids.map(id=>list.find(x=>x.id===id)).filter(Boolean);
  if(!items.length)return;
  const dlg=$('#dlg');if(dlg.open)dlg.close();
  const one=items.length===1,what=one?'“'+items[0].title+'”':plural(items.length,kind);
  dlg.innerHTML=dlgForm(esc(tx('Delete {0}?',what)),`<p class="dtext">${kind==='goal'?tx('The goal will be removed. Its tasks stay, but no longer belong to a goal.'):one?tx('This removes the task from your list.'):tx('This removes these tasks from your list.')} ${tx('You can undo it right afterwards.')}</p>`,`<span></span><button type="button" id="cx">${tx('Cancel')}</button><button type="button" class="pri danger" id="ok">${tx('Delete')}</button>`);
  dlg.showModal();
  $('#cx').onclick=()=>{dlg.close();if(back)back()};
  $('#ok').onclick=()=>{
    dlg.close();
    items.forEach(x=>{x.deleted=true;x.updatedAt=now()});
    sel.ids.clear();sel.kind='';save();render();
    toast(tx('Deleted {0}',one?'“'+items[0].title+'”':plural(items.length,kind)),()=>{items.forEach(x=>{x.deleted=false;x.updatedAt=now()});save();render()});
  };
}

/* Mark done: tasks directly; goals are only flagged done, their tasks stay as they are (tasks show progress, they don't complete the goal) */
function finishTask(t){t.status='done';t.doneAt=today();t.updatedAt=now();spawnNext(t)}
function bulkDone(kind,ids){
  const gs=kind==='goal'?ids.map(id=>db.goals.find(g=>g.id===id)).filter(g=>g&&!goalDone(g)):[];
  let targets=kind==='task'?ids.map(id=>db.tasks.find(t=>t.id===id)).filter(t=>t&&!t.deleted):[];
  targets=targets.filter(t=>t.status!=='done');
  const changed=[];
  for(let pass=0;pass<targets.length+1;pass++){
    let any=false;
    targets.forEach(t=>{if(t.status!=='done'&&!blockers(t).finish.length){finishTask(t);changed.push(t);any=true}});
    if(!any)break;
  }
  const skipped=targets.length-changed.length;
  gs.forEach(g=>{g.done=true;g.updatedAt=now()});
  if(!changed.length&&!gs.length){toast(targets.length?tx('Blocked by requirements, nothing was marked done'):tx('Nothing to mark done'),()=>{});return}
  sel.ids.clear();sel.kind='';save();render();
  const msg=(kind==='goal'?tx('{0} marked done',plural(gs.length,'goal')):tx('{0} marked done',plural(changed.length,'task')))+(skipped?', '+tx('{0} blocked skipped',skipped):'');
  toast(msg,()=>{
    changed.forEach(t=>{undoNext(t);t.status='open';t.doneAt='';t.updatedAt=now()});
    gs.forEach(g=>{g.done=false;g.updatedAt=now()});save();render();
  });
}
/* Mark open: reopens done tasks; goals just lose their done flag, except goals that complete themselves when all tasks are done, whose tasks are reopened too */
function bulkOpen(kind,ids){
  const gs=kind==='goal'?ids.map(id=>db.goals.find(g=>g.id===id)).filter(g=>g&&goalDone(g)):[];
  const flags=gs.map(g=>[g,g.done]);gs.forEach(g=>{g.done=false});
  const still=gs.filter(goalDone).map(g=>g.id);   // automatic goals with every task done stay done unless a task is reopened
  const ts=(kind==='task'?ids.map(id=>db.tasks.find(t=>t.id===id)).filter(t=>t&&!t.deleted):live(db.tasks).filter(t=>still.includes(t.goalId))).filter(t=>t.status==='done');
  const prev=ts.map(t=>{const nx=t.nextId&&db.tasks.find(x=>x.id===t.nextId);return{t,doneAt:t.doneAt,nextId:t.nextId,nx,wasLive:!!(nx&&!nx.deleted)}});
  ts.forEach(t=>{undoNext(t);t.status='open';t.doneAt='';t.updatedAt=now()});
  gs.forEach(g=>{g.updatedAt=now()});
  if(!ts.length&&!gs.length){toast(tx('Nothing to reopen'),()=>{});return}
  sel.ids.clear();sel.kind='';save();render();
  toast((kind==='goal'?tx('{0} reopened',plural(gs.length,'goal'))+(ts.length?' · '+tx('{0} reopened',plural(ts.length,'task')):''):tx('{0} reopened',plural(ts.length,'task'))),()=>{
    prev.forEach(p=>{p.t.status='done';p.t.doneAt=p.doneAt;p.t.nextId=p.nextId;p.t.updatedAt=now();if(p.nx&&p.wasLive&&p.nx.deleted){p.nx.deleted=false;p.nx.updatedAt=now()}});
    flags.forEach(([g,f])=>{g.done=f;g.updatedAt=now()});save();render();
  });
}

/* Start: marks every selected open task that is not started yet; started ones are ignored, blocked ones skipped */
function bulkStart(ids){
  const ts=ids.map(id=>db.tasks.find(t=>t.id===id)).filter(t=>t&&!t.deleted&&t.status!=='done'&&!t.startedAt);
  const ok=ts.filter(t=>!blockers(t).start.length),blocked=ts.length-ok.length;
  if(!ok.length){toast(ts.length?tx('Blocked by requirements, nothing was started'):tx('Nothing to start, they are already started'),()=>{});return}
  ok.forEach(t=>{t.startedAt=today();t.updatedAt=now()});
  sel.ids.clear();sel.kind='';save();render();
  toast(tx('{0} started',plural(ok.length,'task'))+(blocked?', '+tx('{0} blocked skipped',blocked):''),()=>{ok.forEach(t=>{t.startedAt='';t.updatedAt=now()});save();render()});
}
