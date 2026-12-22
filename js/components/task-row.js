/* Task row */
function row(x){
  const g=goalOf(x.goalId),open=x.status!=='done',bad=open&&x.deadline<today(),ns=notesOf(x.id),n=ns[0],bl=blockers(x);
  const lockF=open&&bl.finish.length,lockS=bl.start.length,p=pr(x),cf=open?conflicts(x):[];
  const when=x.start&&x.start<x.deadline?fmt(x.start)+' → '+fmt(x.deadline):fmt(x.deadline);
  const chips=[
    `<span class="chip ${bad?'chip-bad':''}">${when}</span>`,
    p!=='normal'?`<span class="chip ${p==='high'?'chip-bad':''}">${p==='high'?'High':'Low'} priority</span>`:'',
    g?`<span class="chip chip-goal">${esc(g.title)}</span>`:'',
    cf.length?`<span class="chip chip-bad" title="Scheduled earlier than a requirement allows">⚠ Clashes with ${esc(cf.map(t=>t.title).join(', '))}</span>`:'',
    x.repeat?`<span class="chip">↻ ${x.repeat}</span>`:'',
    open&&x.startedAt?'<span class="chip chip-go">In progress</span>':''
  ].join('');
  const start=open&&!x.startedAt?`<button class="st" data-act="start" data-id="${x.id}" ${lockS?'disabled':''} title="${lockS?'Blocked':'Mark as started'}" aria-label="Mark as started">▶</button>`:'';
  return`<div class="row ${x.status} p-${p}${lockF?' locked':''}"><input type="checkbox" aria-label="Mark ${esc(x.title)} as done" data-act="toggle" data-id="${x.id}" ${x.status==='done'?'checked':''} ${lockF?'disabled':''}><div class="mid"><button class="ttl" data-act="editTask" data-id="${x.id}">${esc(x.title)}</button><div class="chips">${chips}</div>${lockF?`<div class="pv blk">Blocked by ${esc([...new Set(bl.finish)].join(', '))}</div>`:''}${n?`<div class="pv">${fmt(n.date)}: ${esc(n.text.slice(0,90))}${ns.length>1?' · '+ns.length+' notes':''}</div>`:''}</div>${start}</div>`;
}