/* Task classification and goal progress */
function status(t){
  if(t.status==='done')return t.doneAt<=t.deadline?'ontime':'late';
  return t.deadline<today()?'missed':'open';
}
function counts(list){const c={ontime:0,late:0,missed:0,open:0};list.forEach(t=>c[status(t)]++);return c}
function goalProgress(g){const ts=live(db.tasks).filter(t=>t.goalId===g.id);const d=ts.filter(t=>t.status==='done').length;return{d,n:ts.length}}
