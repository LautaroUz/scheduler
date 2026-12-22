/* Goal dialog (with the tasks that belong to it) and the "add a task to this goal" chooser */
function openGoal(id){
  const x=id?db.goals.find(g=>g.id===id):{title:'',year:new Date().getFullYear()};
  const gid=id||uid();
  let linked=id?live(db.tasks).filter(t=>t.goalId===id).map(t=>t.id):[];
  const T=tid=>db.tasks.find(t=>t.id===tid);
  const paint=()=>{
    $('#ct').textContent=linked.length||'';
    $('#gl').innerHTML=linked.length?linked.map(tid=>{const t=T(tid);return`<div class="item" data-i="${tid}"><div class="ib">${esc(t.title)} <span class="dl">${fmt(t.deadline)}</span> <span class="tag">${t.status==='done'?'done':'open'}</span></div><button type="button" class="x" data-ux="${tid}" aria-label="Remove from goal">×</button></div>`}).join(''):'<p class="dl none">No tasks yet</p>';
    const c=live(db.tasks).filter(t=>!linked.includes(t.id)).sort((a,b)=>a.deadline.localeCompare(b.deadline));
    $('#gc').innerHTML=c.map(t=>{const og=goalOf(t.goalId);return`<option value="${t.id}">${esc(t.title)} (${fmt(t.deadline)})${og&&t.goalId!==gid?' · in '+esc(og.title):''}</option>`}).join('');
    $('#ga').disabled=!c.length;
  };
  $('#dlg').innerHTML=`<form method="dialog" id="f" class="split"><div class="dlg-body"><h2 class="dlg-title">${id?'Edit goal':'New goal'}</h2><p class="reqnote">${REQ} Required</p>
  <label>Goal ${REQ}<input name="title" required value="${esc(x.title)}"></label>
  <label>Year ${REQ}<input name="year" required inputmode="numeric" maxlength="4" pattern="20[0-9][0-9]|2100" title="A year between 2000 and 2100" autocomplete="off" value="${x.year}"></label>
  ${dsecHead('t','Tasks','Add an existing task')}<div class="addbox" id="bt" inert><div class="abi"><label>Existing task<select id="gc"></select></label><button type="button" id="ga" class="soft">Add to goal</button></div></div><div class="slist" id="gl"></div></section>
  </div><div class="btns">${id?'<button type="button" class="del" id="del">Delete</button>':''}<span></span><button type="button" id="cx">Cancel</button><button class="pri">Save goal</button></div></form>`;
  $('#dlg').showModal();
  paint();wireBox('t');
  /* the year only accepts digits */
  $('#f').elements.year.addEventListener('input',e=>{const v=e.target.value.replace(/\D/g,'').slice(0,4);if(v!==e.target.value)e.target.value=v});
  $('#ga').onclick=()=>{const t=$('#gc').value;if(!t)return;linked.push(t);paint()};
  $('#gl').onclick=e=>{const b=e.target.closest('[data-ux]');if(!b)return;linked=linked.filter(t=>t!==b.dataset.ux);paint()};
  const snap=()=>JSON.stringify([Object.fromEntries(new FormData($('#f'))),linked]),base=snap();dlgDirty=()=>snap()!==base;
  $('#f').onsubmit=()=>{
    const d=Object.fromEntries(new FormData($('#f')));d.year=+d.year;
    if(id)Object.assign(x,d,{updatedAt:now()});else db.goals.push({id:gid,...d,updatedAt:now()});
    live(db.tasks).forEach(t=>{
      if(linked.includes(t.id)&&t.goalId!==gid){t.goalId=gid;t.updatedAt=now()}
      else if(!linked.includes(t.id)&&t.goalId===gid){t.goalId='';t.updatedAt=now()}
    });
    save();render()};
  $('#cx').onclick=closeDlg;
  if(id)$('#del').onclick=()=>askDelete('goal',[id],()=>openGoal(id));
}
/* The "+ Add task to this goal" card: pick an existing task or create a new one */
function openAddToGoal(gid){
  const g=db.goals.find(x=>x.id===gid);if(!g)return;
  const c=live(db.tasks).filter(t=>t.goalId!==gid).sort((a,b)=>a.deadline.localeCompare(b.deadline));
  const dlg=$('#dlg');
  dlg.innerHTML=`<form method="dialog" id="f"><h2 class="dlg-title">Add a task to “${esc(g.title)}”</h2>
  <label>Existing task<select id="gc" ${c.length?'':'disabled'}>${c.length?c.map(t=>{const og=goalOf(t.goalId);return`<option value="${t.id}">${esc(t.title)} (${fmt(t.deadline)})${og?' · in '+esc(og.title):''}</option>`}).join(''):'<option>No other tasks</option>'}</select></label>
  <button type="button" id="ga" class="soft" ${c.length?'':'disabled'}>Add to goal</button>
  <p class="or">or</p>
  <button type="button" id="gn" class="pri wide">Create a new task</button>
  <div class="btns"><span></span><button type="button" id="cx">Close</button></div></form>`;
  dlg.showModal();
  $('#cx').onclick=()=>dlg.close();
  $('#ga').onclick=()=>{
    const t=db.tasks.find(x=>x.id===$('#gc').value);if(!t)return;
    const prev=t.goalId;dlg.close();
    t.goalId=gid;t.updatedAt=now();save();render();
    toast('Added “'+t.title+'” to the goal',()=>{t.goalId=prev;t.updatedAt=now();save();render()});
  };
  $('#gn').onclick=()=>{dlg.close();openTask(null,{goalId:gid})};
}
