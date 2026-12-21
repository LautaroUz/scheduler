/* Task row */
function row(x){
  const g=goalOf(x.goalId),open=x.status!=='done',bad=open&&x.deadline<today(),ns=notesOf(x.id),n=ns[0],bl=blockers(x);
  const lockF=open&&bl.finish.length,lockS=bl.start.length;
  const when=x.start&&x.start<x.deadline?fmt(x.start)+' → '+fmt(x.deadline):fmt(x.deadline);
  const startUI=open?(x.startedAt?'<span class="tag">in progress</span>':`<button class="st" data-act="start" data-id="${x.id}" ${lockS?'disabled':''} title="${lockS?'Blocked':'Mark as started'}">▶</button>`):'';
  return`<div class="row ${x.status}"><input type="checkbox" aria-label="Done" data-act="toggle" data-id="${x.id}" ${x.status==='done'?'checked':''} ${lockF?'disabled':''}><div class="mid"><button class="ttl" data-act="editTask" data-id="${x.id}"><i class="pd p-${pr(x)}" title="${pr(x)} priority"></i>${esc(x.title)}</button>${lockF?`<div class="pv blk">Blocked by ${esc([...new Set(bl.finish)].join(', '))}</div>`:''}${n?`<div class="pv">${fmt(n.date)}: ${esc(n.text.slice(0,90))}${ns.length>1?' · '+ns.length+' notes':''}</div>`:''}</div>${g?`<span class="tag">${esc(g.title)}</span>`:''}${startUI}${x.repeat?'<span class="dl" title="Repeats '+x.repeat+'">↻</span>':''}<span class="dl ${bad?'bad':''}">${when}</span></div>`;
}
