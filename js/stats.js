/* ---- classification for summaries ---- */
function status(t){
  if(t.status==='done')return t.doneAt<=t.deadline?'ontime':'late';
  return t.deadline<today()?'missed':'open';
}
function counts(list){const c={ontime:0,late:0,missed:0,open:0};list.forEach(t=>c[status(t)]++);return c}
function stack(c){const n=c.ontime+c.late+c.missed+c.open;if(!n)return'<div class="bar"></div>';
  return'<div class="bar">'+['ontime','late','missed','open'].map(k=>c[k]?`<i class="c-${k}" style="width:${c[k]/n*100}%" title="${k}: ${c[k]}"></i>`:'').join('')+'</div>'}
function goalProgress(g){const ts=live(db.tasks).filter(t=>t.goalId===g.id);const d=ts.filter(t=>t.status==='done').length;return{d,n:ts.length}}
function goalRows(year){
  const gs=live(db.goals).filter(g=>g.year===year);
  if(!gs.length)return'<p class="empty">No goals for '+year+'.</p>';
  return gs.map(g=>{const p=goalProgress(g);return`<div class="goal"><div class="top"><button class="ttl" data-act="editGoal" data-id="${g.id}">${esc(g.title)}</button><span class="dl">${p.d} of ${p.n} tasks</span></div><div class="bar"><i class="c-goal" style="width:${p.n?p.d/p.n*100:0}%"></i></div></div>`}).join('');
}
