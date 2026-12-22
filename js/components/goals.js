/* Goals screen */
function vGoals(){
  const years=[...new Set(live(db.goals).map(g=>g.year))].sort((a,b)=>b-a);
  return head('Goals','<button class="pri" data-act="newGoal">Add goal</button>')+
    (years.length?years.map(y=>`<h2 class="sec">${y}</h2>`+goalRows(y)).join(''):'<p class="empty">No goals yet. Add a yearly goal, then link tasks to it when you create them.</p>');
}
function goalRows(year){
  const gs=live(db.goals).filter(g=>g.year===year);
  if(!gs.length)return'<p class="empty">No goals for '+year+'.</p>';
  return gs.map(g=>{const p=goalProgress(g);return`<div class="goal"><div class="top"><button class="ttl" data-act="editGoal" data-id="${g.id}">${esc(g.title)}</button><span class="dl">${p.d}/${p.n} tasks · ${p.n?Math.round(p.d/p.n*100):0}%</span></div><div class="bar"><i class="c-goal" style="width:${p.n?p.d/p.n*100:0}%"></i></div></div>`}).join('');
}
