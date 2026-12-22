/* Task dialog (with notes and requirements) */
function notesList(id){
  const ns=notesOf(id);
  return ns.length?ns.map(n=>`<div class="nl"><button type="button" class="x" data-nd="${n.id}" aria-label="Delete note">×</button><span class="dl">${fmtY(n.date)}</span> <span class="tag">${n.kind==='needs'?'needed':'progress'}</span><div class="nt">${esc(n.text)}</div></div>`).join(''):'<p class="dl">No notes yet.</p>';
}
function openTask(id){
  const x=id?db.tasks.find(t=>t.id===id):{title:'',start:'',deadline:today(),goalId:'',priority:'normal'};
  const goals=live(db.goals);
    let deps=(x.deps||[]).map(d=>({...d}));
  const paintDeps=()=>{
    $('#dp').innerHTML=deps.map((d,i)=>{const a=db.tasks.find(t=>t.id===d.id);
      return a&&!a.deleted?`<div class="nl"><button type="button" class="x" data-dx="${i}" aria-label="Remove">×</button><span class="tag">${DEP[d.type]}</span> ${esc(a.title)} <span class="dl">${a.status==='done'?'done':'open'}</span></div>`:''}).join('')||'<p class="dl">No requirements.</p>';
    const c=live(db.tasks).filter(t=>t.id!==id&&!deps.some(d=>d.id===t.id)&&!(id&&reaches(t.id,id)));
    $('#dc').innerHTML=c.map(t=>`<option value="${t.id}">${esc(t.title)} (${fmt(t.deadline)})</option>`).join('');
    $('#da').disabled=!c.length;
  };
  $('#dlg').innerHTML=`<form method="dialog" id="f"><h2 class="dlg-title">${id?'Edit task':'New task'}</h2>
  <label>Title<input name="title" required value="${esc(x.title)}"></label>
  <div class="two"><label>Starts (optional, for a period)<input type="date" name="start" value="${x.start||''}"></label><label>Due date<input type="date" name="deadline" required value="${x.deadline}"></label></div>
  <div class="two"><label>Priority<select name="priority">${['high','normal','low'].map(p=>`<option value="${p}" ${pr(x)===p?'selected':''}>${p[0].toUpperCase()+p.slice(1)}</option>`).join('')}</select></label>
  <label>Goal<select name="goalId"><option value="">None</option>${goals.map(g=>`<option value="${g.id}" ${g.id===x.goalId?'selected':''}>${esc(g.title)} (${g.year})</option>`).join('')}</select></label></div>
  <label>Repeats<select name="repeat">${[['','Never'],['daily','Daily'],['weekly','Weekly'],['monthly','Monthly'],['yearly','Yearly']].map(r=>`<option value="${r[0]}" ${(x.repeat||'')===r[0]?'selected':''}>${r[1]}</option>`).join('')}</select></label>
    <label>Started on (optional)<input type="date" name="startedAt" value="${x.startedAt||''}"></label>
  ${id?`<h2 class="sec">Notes</h2><div id="nl">${notesList(id)}</div>
  <div class="two"><label>Date<input type="date" id="nd" value="${today()}"></label><label>Type<select id="nk"><option value="progress">Progress</option><option value="needs">Needed to continue</option></select></label></div>
  <label>New note<textarea id="nt" rows="3"></textarea></label><button type="button" id="na" class="soft">Add note</button>`:'<p class="dl">You can add notes once the task is saved.</p>'}
    <h2 class="sec">Requirements</h2><p class="dl">This task depends on:</p><div id="dp"></div>
  <div class="two"><label>Task<select id="dc"></select></label><label>Type<select id="dt">${Object.entries(DEP).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label></div>
  <button type="button" id="da" class="soft">Add requirement</button>
  <div class="btns">${id?'<button type="button" class="del" id="del">Delete</button>':''}<span></span><button type="button" id="cx">Cancel</button><button class="pri">Save task</button></div></form>`;
  $('#dlg').showModal();
    paintDeps();
  $('#da').onclick=()=>{const tid=$('#dc').value;if(!tid)return;deps.push({id:tid,type:$('#dt').value});paintDeps()};
  $('#dp').onclick=e=>{const b=e.target.closest('[data-dx]');if(!b)return;deps.splice(+b.dataset.dx,1);paintDeps()};
  $('#f').onsubmit=()=>{const d=Object.fromEntries(new FormData($('#f')));
    if(d.start&&d.start>d.deadline)d.start='';
    d.deps=deps;
    const bs=blockers({...x,...d}).start;
    if(d.startedAt&&!x.startedAt&&bs.length){alert('Cannot mark as started yet. Waiting on: '+[...new Set(bs)].join(', ')+'.');d.startedAt=''}
    if(id)Object.assign(x,d,{updatedAt:now()});else db.tasks.push({id:uid(),status:'open',doneAt:'',...d,updatedAt:now()});
    save();render()};
  $('#cx').onclick=()=>$('#dlg').close();
  if(id){
    $('#del').onclick=()=>{x.deleted=true;x.updatedAt=now();save();render();$('#dlg').close()};
    $('#na').onclick=()=>{const t=$('#nt').value.trim();if(!t)return;
      db.notes.push({id:uid(),taskId:id,date:$('#nd').value||today(),kind:$('#nk').value,text:t,updatedAt:now()});
      save();$('#nt').value='';$('#nl').innerHTML=notesList(id);render()};
    $('#nl').onclick=e=>{const bt=e.target.closest('[data-nd]');if(!bt)return;
      const n=db.notes.find(n=>n.id===bt.dataset.nd);n.deleted=true;n.updatedAt=now();save();$('#nl').innerHTML=notesList(id);render()};
  }
}
