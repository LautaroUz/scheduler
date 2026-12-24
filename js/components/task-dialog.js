/* Task dialog: fields, notes and requirements (both expandable with +, drag to reorder). Everything is saved with Save task. */
const GRIP=()=>`<span class="grip" role="button" tabindex="0" aria-label="${tx('Reorder: use the up and down arrow keys')}" data-hint="${tx('Drag to reorder')}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg></span>`;
const REQ='<span class="req" aria-hidden="true">*</span>';
/* Hold the grip and drag to reorder the .item children of a list; done(ids) gets the new order */
function sortable(list,done){
  list.addEventListener('keydown',e=>{
    const g=e.target.closest('.grip');if(!g||(e.key!=='ArrowUp'&&e.key!=='ArrowDown'))return;
    e.preventDefault();const it=g.closest('.item'),sib=e.key==='ArrowUp'?it.previousElementSibling:it.nextElementSibling;if(!sib)return;
    e.key==='ArrowUp'?sib.before(it):sib.after(it);g.focus();done([...list.querySelectorAll('.item')].map(i=>i.dataset.i));
    const L=$('#live');if(L){L.textContent='';setTimeout(()=>{L.textContent=tx('Moved to position {0} of {1}',[...list.querySelectorAll('.item')].indexOf(it)+1,list.querySelectorAll('.item').length)},60)}
  });
  list.addEventListener('pointerdown',e=>{
    const g=e.target.closest('.grip');if(!g||e.button>0)return;
    const it=g.closest('.item');e.preventDefault();
    it.classList.add('lift');
    const move=ev=>{
      if(ev.pointerId!==e.pointerId)return;
      const others=[...list.querySelectorAll('.item:not(.lift)')];
      const before=others.find(o=>{const r=o.getBoundingClientRect();return ev.clientY<r.top+r.height/2});
      if(before){if(it.nextElementSibling!==before)list.insertBefore(it,before)}else if(list.lastElementChild!==it)list.appendChild(it);
    };
    const up=ev=>{
      if(ev.pointerId!==e.pointerId)return;
      document.removeEventListener('pointermove',move);document.removeEventListener('pointerup',up);document.removeEventListener('pointercancel',up);
      it.classList.remove('lift');done([...list.querySelectorAll('.item')].map(i=>i.dataset.i));
    };
    document.addEventListener('pointermove',move);document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);
  });
}
/* Heading with a + button that expands the add box (#b<k>) below it, shared by the task and goal dialogs */
const dsecHead=(k,title,btn)=>`<section class="dsec"><div class="dsh"><h2 class="sec">${title}<span id="c${k}"></span></h2><button type="button" class="addbtn" id="p${k}" aria-expanded="false" aria-controls="b${k}" aria-label="${btn}" data-hint="${btn}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div>`;
function wireBox(k){
  $('#p'+k).onclick=()=>{
    const b=$('#b'+k),open=!b.classList.contains('open');
    b.classList.toggle('open',open);b.inert=!open;$('#p'+k).setAttribute('aria-expanded',String(open));
    if(open)setTimeout(()=>b.querySelector('textarea,select')?.focus(),200);
  };
}
function openTask(id,def){
  const x=id?db.tasks.find(t=>t.id===id):{title:'',start:'',deadline:today(),goalId:(def&&def.goalId)||'',priority:'normal'};
  const tid=id||uid(),goals=live(db.goals);
  let deps=(x.deps||[]).map(d=>({...d}));
  let ns=id?notesOf(id).map(n=>({...n})):[];
  const depTask=d=>{const a=db.tasks.find(t=>t.id===d.id);return a&&!a.deleted?a:null};
  const paintNotes=()=>{
    $('#cn').textContent=ns.length||'';
    $('#nl').innerHTML=ns.length?ns.map(n=>`<div class="item" data-i="${n.id}">${GRIP()}<div class="ib"><span class="dl">${fmtY(n.date)}</span> <span class="tag">${n.kind==='needs'?tx('needed'):tx('progress')}</span><div class="nt">${esc(n.text)}</div></div><button type="button" class="x" data-nd="${n.id}" aria-label="${tx('Delete note')}">×</button></div>`).join(''):`<p class="dl none">${tx('No notes yet')}</p>`;
  };
  const paintDeps=()=>{
    const shown=deps.filter(depTask);
    $('#cr').textContent=shown.length||'';
    $('#dp').innerHTML=shown.length?shown.map(d=>{const a=depTask(d);return`<div class="item" data-i="${d.id}">${GRIP()}<div class="ib"><span class="tag">${depLabel(d.type)}</span> ${esc(a.title)} <span class="dl">${a.status==='done'?tx('done'):tx('open')}</span></div><button type="button" class="x" data-dx="${d.id}" aria-label="${tx('Remove requirement')}">×</button></div>`}).join(''):`<p class="dl none">${tx('No requirements')}</p>`;
    const c=live(db.tasks).filter(t=>t.id!==id&&!deps.some(d=>d.id===t.id)&&!(id&&reaches(t.id,id)));
    $('#dc').innerHTML=c.map(t=>`<option value="${t.id}">${esc(t.title)} (${fmt(t.deadline)})</option>`).join('');
    $('#da').disabled=!c.length;
  };
  const box=dsecHead;
  $('#dlg').innerHTML=`<form method="dialog" id="f" class="split"><div class="dlg-body"><h2 class="dlg-title" id="dlgt">${id?tx('Edit task'):tx('New task')}</h2><p class="reqnote">${REQ} ${tx('Required')}</p>
  <label>${tx('Title')} ${REQ}<input name="title" required value="${esc(x.title)}"></label>
  <div class="two"><label>${tx('Starts (optional, for a period)')}<input type="date" name="start" value="${x.start||''}"></label><label>${tx('Due date')} ${REQ}<input type="date" name="deadline" required value="${x.deadline}"></label></div>
  <div class="two"><label>${tx('Priority')}<select name="priority">${['high','normal','low'].map(p=>`<option value="${p}" ${pr(x)===p?'selected':''}>${tx(p[0].toUpperCase()+p.slice(1))}</option>`).join('')}</select></label>
  <label>${tx('Goal')}<select name="goalId"><option value="">${tx('None')}</option>${goals.map(g=>`<option value="${g.id}" ${g.id===x.goalId?'selected':''}>${esc(g.title)} (${g.year})</option>`).join('')}</select></label></div>
  <label>${tx('Repeats')}<select name="repeat">${[['','Never'],['daily','Daily'],['weekly','Weekly'],['monthly','Monthly'],['yearly','Yearly']].map(r=>`<option value="${r[0]}" ${(x.repeat||'')===r[0]?'selected':''}>${tx(r[1])}</option>`).join('')}</select></label>
  <label>${tx('Started on (optional)')}<input type="date" name="startedAt" value="${x.startedAt||''}"></label>
  ${box('n',tx('Notes'),tx('Add a note'))}<div class="addbox" id="bn" inert><div class="abi"><div class="two"><label>${tx('Date')}<input type="date" id="nd" value="${today()}"></label><label>${tx('Type')}<select id="nk"><option value="progress">${tx('Progress')}</option><option value="needs">${tx('Needed to continue')}</option></select></label></div>
  <label>${tx('Note')}<textarea id="nt" rows="3"></textarea></label><button type="button" id="na" class="soft">${tx('Add note')}</button></div></div><div class="slist" id="nl"></div></section>
  ${box('r',tx('Requirements'),tx('Add a requirement'))}<div class="addbox" id="br" inert><div class="abi"><div class="two"><label>${tx('This task depends on')}<select id="dc"></select></label><label>${tx('Type')}<select id="dt">${Object.keys(DEP).map(k=>`<option value="${k}">${depLabel(k)}</option>`).join('')}</select></label></div>
  <button type="button" id="da" class="soft">${tx('Add requirement')}</button></div></div><div class="slist" id="dp"></div></section>
  </div><div class="btns">${id?`<button type="button" class="del" id="del">${tx('Delete')}</button>`:''}<span></span><button type="button" id="cx">${tx('Cancel')}</button><button class="pri">${tx('Save task')}</button></div></form>`;
  $('#dlg').showModal();
  paintNotes();paintDeps();
  /* expandable add boxes */
  wireBox('n');wireBox('r');
  $('#na').onclick=()=>{const t=$('#nt').value.trim();if(!t){$('#nt').focus();return}
    ns.unshift({id:uid(),taskId:tid,date:$('#nd').value||today(),kind:$('#nk').value,text:t});$('#nt').value='';paintNotes()};
  $('#nl').onclick=e=>{const b=e.target.closest('[data-nd]');if(!b)return;ns=ns.filter(n=>n.id!==b.dataset.nd);paintNotes()};
  $('#da').onclick=()=>{const t=$('#dc').value;if(!t)return;deps.push({id:t,type:$('#dt').value});paintDeps()};
  $('#dp').onclick=e=>{const b=e.target.closest('[data-dx]');if(!b)return;deps=deps.filter(d=>d.id!==b.dataset.dx);paintDeps()};
  sortable($('#nl'),ids=>{ns=ids.map(i=>ns.find(n=>n.id===i))});
  sortable($('#dp'),ids=>{const hidden=deps.filter(d=>!depTask(d));deps=[...ids.map(i=>deps.find(d=>d.id===i)),...hidden]});
  /* discard guard */
  const snap=()=>JSON.stringify([Object.fromEntries(new FormData($('#f'))),deps,ns.map(n=>n.id),$('#nt').value.trim()]);
  const base=snap();dlgDirty=()=>snap()!==base;
  $('#f').onsubmit=()=>{
    const d=Object.fromEntries(new FormData($('#f')));
    const pend=$('#nt').value.trim();if(pend)ns.unshift({id:uid(),taskId:tid,date:$('#nd').value||today(),kind:$('#nk').value,text:pend});
    if(d.start&&d.start>d.deadline)d.start='';
    d.deps=deps;
    const bs=blockers({...x,...d}).start;
    let warn='';
    if(d.startedAt&&!x.startedAt&&bs.length){warn=tx('Not marked as started: waiting on {0}.',[...new Set(bs)].join(', '));d.startedAt=''}
    if(id)Object.assign(x,d,{updatedAt:now()});else db.tasks.push({id:tid,status:'open',doneAt:'',...d,updatedAt:now()});
    const keep=new Set(ns.map(n=>n.id));
    db.notes.forEach(n=>{if(n.taskId===tid&&!n.deleted&&!keep.has(n.id)){n.deleted=true;n.updatedAt=now()}});
    ns.forEach((n,i)=>{const o=db.notes.find(z=>z.id===n.id);
      if(o){if(o.pos!==i){o.pos=i;o.updatedAt=now()}}
      else db.notes.push({id:n.id,taskId:tid,date:n.date,kind:n.kind,text:n.text,pos:i,updatedAt:now()})});
    save();render();if(warn)toast(warn)};
  $('#cx').onclick=closeDlg;
  if(id)$('#del').onclick=()=>askDelete('task',[id],()=>openTask(id));
}
