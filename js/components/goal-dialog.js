/* Goal dialog (with the tasks that belong to it) and the "add a task to this goal" chooser */
function openGoal(id){
  const x=id?db.goals.find(g=>g.id===id):{title:'',year:new Date().getFullYear()};
  const gid=id||uid();
  let linked=id?live(db.tasks).filter(t=>t.goalId===id).map(t=>t.id):[];
  const T=tid=>db.tasks.find(t=>t.id===tid);
  const paint=()=>{
    $('#ct').textContent=linked.length||'';
    $('#gl').innerHTML=linked.length?linked.map(tid=>{const t=T(tid);return`<div class="item" data-i="${tid}"><div class="ib">${esc(t.title)} <span class="dl">${fmt(t.deadline)}</span> <span class="tag">${t.status==='done'?tx('done'):tx('open')}</span></div><button type="button" class="x" data-ux="${tid}" aria-label="${tx('Remove from goal')}">×</button></div>`}).join(''):`<p class="dl none">${tx('No tasks yet')}</p>`;
    const c=live(db.tasks).filter(t=>!linked.includes(t.id)).sort((a,b)=>a.deadline.localeCompare(b.deadline));
    $('#gc').innerHTML=c.map(t=>{const og=goalOf(t.goalId);return`<option value="${t.id}">${esc(t.title)} (${fmt(t.deadline)})${og&&t.goalId!==gid?' · '+esc(tx('in {0}',og.title)):''}</option>`}).join('');
    $('#ga').disabled=!c.length;
  };
  $('#dlg').innerHTML=`<form method="dialog" id="f" class="split"><div class="dlg-body"><h2 class="dlg-title" id="dlgt">${id?tx('Edit goal'):tx('New goal')}</h2><p class="reqnote">${REQ} ${tx('Required')}</p>
  <label>${tx('Goal')} ${REQ}<input name="title" required value="${esc(x.title)}"></label>
  <label>${tx('Year')} ${REQ}<input name="year" required inputmode="numeric" maxlength="4" pattern="20[0-9][0-9]|2100" title="${tx('A year between 2000 and 2100')}" autocomplete="off" value="${x.year}"></label>
  <label class="chk"><input type="checkbox" name="done"${x.done?' checked':''}><span>${tx('This goal is completed')}</span></label>
  <label class="chk"><input type="checkbox" name="auto"${x.auto!==false&&id?' checked':''}><span>${tx('Complete it automatically when all its tasks are done')}</span></label>
  <p class="hint">${tx('Tasks show your progress towards the goal, but you can complete the goal without finishing them all.')}</p>
  ${dsecHead('t',tx('Tasks'),tx('Add an existing task'))}<div class="addbox" id="bt" inert><div class="abi"><label>${tx('Existing task')}<select id="gc"></select></label><button type="button" id="ga" class="soft">${tx('Add to goal')}</button></div></div><div class="slist" id="gl"></div></section>
  </div><div class="btns">${id?`<button type="button" class="del" id="del">${tx('Delete')}</button>`:''}<span></span><button type="button" id="cx">${tx('Cancel')}</button><button class="pri">${tx('Save goal')}</button></div></form>`;
  $('#dlg').showModal();
  paint();wireBox('t');
  /* the year only accepts digits */
  $('#f').elements.year.addEventListener('input',e=>{const v=e.target.value.replace(/\D/g,'').slice(0,4);if(v!==e.target.value)e.target.value=v});
  $('#ga').onclick=()=>{const t=$('#gc').value;if(!t)return;linked.push(t);paint()};
  $('#gl').onclick=e=>{const b=e.target.closest('[data-ux]');if(!b)return;linked=linked.filter(t=>t!==b.dataset.ux);paint()};
  const snap=()=>JSON.stringify([Object.fromEntries(new FormData($('#f'))),linked]),base=snap();dlgDirty=()=>snap()!==base;
  $('#f').onsubmit=()=>{
    const d=Object.fromEntries(new FormData($('#f')));d.year=+d.year;d.done=!!d.done;d.auto=!!d.auto;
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
  dlg.innerHTML=dlgForm(esc(tx('Add a task to “{0}”',g.title)),`<button type="button" id="gn" class="pri wide">${tx('Create a new task')}</button>
  <p class="or">${tx('or add one that already exists')}</p>
  <label class="pick">${tx('Existing task')}<select id="gc" ${c.length?'':'disabled'}>${c.length?c.map(t=>{const og=goalOf(t.goalId);return`<option value="${t.id}">${esc(t.title)} (${fmt(t.deadline)})${og?' · '+esc(tx('in {0}',og.title)):''}</option>`}).join(''):`<option>${tx('No other tasks')}</option>`}</select></label>`,
  `<button type="button" id="cx">${tx('Close')}</button><span></span><button type="button" class="pri" id="ga" ${c.length?'':'disabled'}>${tx('Add to goal')}</button>`);
  dlg.showModal();
  $('#cx').onclick=()=>dlg.close();
  $('#ga').onclick=()=>{
    const t=db.tasks.find(x=>x.id===$('#gc').value);if(!t)return;
    const prev=t.goalId;dlg.close();
    t.goalId=gid;t.updatedAt=now();save();render();
    toast(tx('Added “{0}” to the goal',t.title),()=>{t.goalId=prev;t.updatedAt=now();save();render()});
  };
  $('#gn').onclick=()=>{dlg.close();openTask(null,{goalId:gid})};
}
