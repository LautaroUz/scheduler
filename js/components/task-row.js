/* Task row */
function row(x,o){
  const g=goalOf(x.goalId),open=x.status!=='done',bad=open&&x.deadline<today(),ns=notesOf(x.id),n=ns[0],bl=blockers(x);
  const lockF=open&&bl.finish.length,lockS=bl.start.length,p=pr(x),cf=open?conflicts(x):[];
  const when=x.start&&x.start<x.deadline?fmt(x.start)+' → '+fmt(x.deadline):fmt(x.deadline);
  const chips=[
    `<span class="chip ${bad?'chip-bad':''}">${when}</span>`,
    p!=='normal'?`<span class="chip ${p==='high'?'chip-bad':''}">${tx('{0} priority',p==='high'?tx('High'):tx('Low'))}</span>`:'',
    g&&!(o&&o.hideGoal)?`<span class="chip chip-goal">${esc(g.title)}</span>`:'',
    cf.length?`<span class="chip chip-bad" title="${tx('Scheduled earlier than a requirement allows')}">⚠ ${esc(tx('Clashes with {0}',cf.map(t=>t.title).join(', ')))}</span>`:'',
    x.repeat?`<span class="chip">↻ ${tx(x.repeat)}</span>`:'',
    open&&x.startedAt?`<span class="chip chip-go">${tx('In progress')}</span>`:''
  ].join('');
  const start=open&&!x.startedAt?`<button class="st" data-act="start" data-id="${x.id}" ${lockS?'disabled':''} data-hint="${lockS?tx('Blocked by a requirement'):tx('Mark as started')}" aria-label="${tx('Mark as started')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg></button>`:'';
  return`<div class="swipe${sel.ids.has(x.id)?' sel':''}" data-id="${x.id}">${swipeActs(x.id,'Task')}<div class="row ${x.status} p-${p}${lockF?' locked':''}" data-act="editTask" data-id="${x.id}">${o&&o.grip?GRIP().replace('class="grip"','class="grip rgrip"'):''}<input type="checkbox" aria-label="${esc(tx('Mark {0} as done',x.title))}" data-act="toggle" data-id="${x.id}" ${x.status==='done'?'checked':''} ${lockF?'disabled':''}><div class="mid"><button class="ttl" data-act="editTask" data-id="${x.id}">${esc(x.title)}</button><div class="chips">${chips}</div>${lockF?`<div class="pv blk">${esc(tx('Blocked by {0}',[...new Set(bl.finish)].join(', ')))}</div>`:''}${n?`<div class="pv">${fmt(n.date)}: ${esc(n.text.slice(0,90))}${ns.length>1?' · '+tx('{0} notes',ns.length):''}</div>`:''}</div>${start}</div></div>`;
}
/* Hidden buttons behind a swipeable card: right reveals delete, left reveals edit */
function swipeActs(id,what){
  const ic=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`,w=what.toLowerCase();
  return`<div class="sw-act sw-del"><button type="button" data-act="del${what}" data-id="${id}" aria-label="${tx('Delete '+w)}" data-hint="${tx('Delete')}" tabindex="-1">${ic('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>')}</button></div><div class="sw-act sw-edit"><button type="button" data-act="edit${what}" data-id="${id}" aria-label="${tx('Edit '+w)}" data-hint="${tx('Edit')}" tabindex="-1">${ic('<path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/>')}</button></div>`;
}
