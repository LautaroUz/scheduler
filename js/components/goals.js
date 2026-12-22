/* Goals screen: yearly goals with progress; click a goal to expand its tasks, swipe for delete / edit */
const goalOpen=new Set();
/* A goal is done when marked done (Mark done in the selection bar) or when all of its tasks are done */
const goalDone=g=>{const p=goalProgress(g);return !!g.done||(p.n>0&&p.d===p.n)};
const GFAB='<button class="fab" data-act="newGoal" aria-label="Add goal"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>Add goal</span></button>';
function vGoals(){
  const years=[...new Set(live(db.goals).map(g=>g.year))].sort((a,b)=>b-a);
  return head('Goals')+GFAB+
    (years.length?years.map(y=>`<h2 class="sec sec-year">${y}</h2>`+goalRows(y)).join(''):'<p class="empty">No goals yet. Add a yearly goal, then link tasks to it when you create them.</p>');
}
function goalTasks(g){
  const ts=live(db.tasks).filter(t=>t.goalId===g.id);
  const add=`<button type="button" class="addrow" data-act="addToGoal" data-id="${g.id}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Add a task to this goal</button>`;
  if(!ts.length)return`<p class="empty gempty">No tasks linked to this goal yet.</p><div class="tgrid">${add}</div>`;
  const open=ts.filter(t=>t.status!=='done').sort((a,b)=>a.deadline.localeCompare(b.deadline)||PR[pr(b)]-PR[pr(a)]);
  const done=ts.filter(t=>t.status==='done').sort((a,b)=>b.doneAt.localeCompare(a.doneAt));
  return`<div class="tgrid">${[...open,...done].map(x=>row(x,{hideGoal:1})).join('')}${add}</div>`;
}
function goalRows(year,plain){
  const gs=live(db.goals).filter(g=>g.year===year);
  if(!gs.length)return'<p class="empty">No goals for '+year+'.</p>';
  return gs.map(g=>{
    const p=goalProgress(g),o=goalOpen.has(g.id),cmp=goalDone(g);
    if(plain)return`<div class="gwrap"><div class="goal plain${cmp?' complete':''}"><div class="top"><span class="ttl">${esc(g.title)}</span><span class="dl">${cmp?'✓ Done · ':''}${p.d}/${p.n} tasks · ${p.n?Math.round(p.d/p.n*100):0}%</span></div><div class="bar"><i class="c-goal" style="width:${p.n?p.d/p.n*100:0}%"></i></div></div></div>`;
    return`<div class="gwrap"><div class="swipe${sel.ids.has(g.id)?' sel':''}" data-id="${g.id}">${swipeActs(g.id,'Goal')}<div class="goal${o?' open':''}${goalDone(g)?' complete':''}" data-act="toggleGoal" data-id="${g.id}"><div class="top"><button class="ttl" data-act="toggleGoal" data-id="${g.id}" aria-expanded="${o}"><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>${esc(g.title)}</button><span class="dl">${goalDone(g)?'✓ Done · ':''}${p.d}/${p.n} tasks · ${p.n?Math.round(p.d/p.n*100):0}%</span><button type="button" class="gedit" data-act="editGoal" data-id="${g.id}" aria-label="Edit goal" data-hint="Edit"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/></svg></button></div><div class="bar"><i class="c-goal" style="width:${p.n?p.d/p.n*100:0}%"></i></div></div></div>${o?`<div class="gtasks">${goalTasks(g)}</div>`:''}</div>`;
  }).join('');
}
