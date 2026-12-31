/* Goals screen: yearly goals with progress; click a goal to expand its tasks, swipe for delete / edit */
/* "✓ Done · 2/5 tasks · 40%": the tick is green; the progress turns amber (class partial) when the goal is done with tasks still open */
const gstat=(done,p)=>(done?'<span class="gtick">'+tx('✓ Done')+'</span> · ':'')+tx('{0}/{1} tasks',p.d,p.n)+' · '+(p.n?Math.round(p.d/p.n*100):0)+'%';
const gpart=(done,p)=>done&&p.d<p.n?' partial':'';
const goalOpen=new Set(),sumGoalOpen=new Set();
/* A goal is done when it is marked done (goal dialog, or Mark done in the selection bar), whatever its tasks say: tasks only show progress.
   Goals with auto!==false (all older goals) also count as done once every task is done; new goals start with auto off. */
const goalDone=g=>{if(g.done)return true;if(g.auto===false)return false;const p=goalProgress(g);return p.n>0&&p.d===p.n};
const GFAB=()=>`<button class="fab" data-act="newGoal" aria-label="${tx('Add goal')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>${tx('Add goal')}</span></button>`;
function vGoals(){
  const years=[...new Set(live(db.goals).map(g=>g.year))].sort((a,b)=>b-a);
  return head(tx('Goals'))+GFAB()+
    (years.length?years.map(y=>`<h2 class="sec sec-year">${y}</h2>`+goalRows(y)).join(''):`<p class="empty">${tx('No goals yet. Add a yearly goal, then link tasks to it when you create them.')}</p>`);
}
function goalTasks(g,plain){
  const ts=live(db.tasks).filter(t=>t.goalId===g.id);
  const add=plain?'':`<button type="button" class="addrow" data-act="addToGoal" data-id="${g.id}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>${tx('Add a task to this goal')}</button>`;
  if(!ts.length)return`<p class="empty gempty">${tx('No tasks linked to this goal yet.')}</p>${plain?'':`<div class="tgrid">${add}</div>`}`;
  const open=ts.filter(t=>t.status!=='done').sort((a,b)=>a.deadline.localeCompare(b.deadline)||PR[pr(b)]-PR[pr(a)]);
  const done=ts.filter(t=>t.status==='done').sort((a,b)=>b.doneAt.localeCompare(a.doneAt));
  const all=[...open,...done];if(ts.some(t=>t.gpos!=null))all.sort((a,b)=>(a.gpos??1e9)-(b.gpos??1e9));   // manual order (grip) wins; new tasks follow
  return`<div class="tgrid">${all.map(x=>row(x,{hideGoal:1,grip:!plain&&all.length>1})).join('')}${add}</div>`;
}
function goalRows(year,plain){
  const gs=live(db.goals).filter(g=>g.year===year);
  if(!gs.length)return`<p class="empty">${tx('No goals for {0}.',year)}</p>`;
  return gs.map(g=>{
    const p=goalProgress(g),o=goalOpen.has(g.id),cmp=goalDone(g);
    if(plain){const so=sumGoalOpen.has(g.id);return`<div class="gwrap"><div class="goal plain${cmp?' complete':''}${gpart(cmp,p)}${so?' open':''}" data-act="toggleSGoal" data-id="${g.id}"><div class="top"><button class="ttl" data-act="toggleSGoal" data-id="${g.id}" aria-expanded="${so}"><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>${esc(g.title)}</button><span class="dl">${gstat(cmp,p)}</span></div><div class="bar"><i class="c-goal" style="width:${p.n?p.d/p.n*100:0}%"></i></div></div>${so?`<div class="gtasks">${goalTasks(g,1)}</div>`:''}</div>`}
    return`<div class="gwrap"><div class="swipe${sel.ids.has(g.id)?' sel':''}" data-id="${g.id}">${swipeActs(g.id,'Goal')}<div class="goal${o?' open':''}${cmp?' complete':''}${gpart(cmp,p)}" data-act="toggleGoal" data-id="${g.id}"><div class="top"><button class="ttl" data-act="toggleGoal" data-id="${g.id}" aria-expanded="${o}"><svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>${esc(g.title)}</button><span class="dl">${gstat(goalDone(g),p)}</span><button type="button" class="gedit" data-act="editGoal" data-id="${g.id}" aria-label="${tx('Edit goal')}" data-hint="${tx('Edit')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/></svg></button></div><div class="bar"><i class="c-goal" style="width:${p.n?p.d/p.n*100:0}%"></i></div></div></div>${o?`<div class="gtasks">${goalTasks(g)}</div>`:''}</div>`;
  }).join('');
}

/* Drag the grip on a goal's task card to reorder that goal's tasks (saved as gpos) */
const gCommit=grid=>{[...grid.querySelectorAll(':scope>.swipe')].forEach((s,i)=>{const t=db.tasks.find(t=>t.id===s.dataset.id);if(t&&t.gpos!==i){t.gpos=i;t.updatedAt=now()}});save()};
(()=>{
  const main=$('#main');
  main.addEventListener('click',e=>{if(e.target.closest('.rgrip'))e.stopPropagation()},true);
  main.addEventListener('keydown',e=>{
    const g=e.target.closest('.rgrip');if(!g||!/^Arrow(Up|Down|Left|Right)$/.test(e.key))return;
    e.preventDefault();const it=g.closest('.swipe'),back=e.key==='ArrowUp'||e.key==='ArrowLeft',sib=back?it.previousElementSibling:it.nextElementSibling;if(!sib||!sib.matches('.swipe'))return;
    back?sib.before(it):sib.after(it);g.focus();gCommit(it.parentElement);
    const L=$('#live');if(L){const all=[...it.parentElement.querySelectorAll(':scope>.swipe')];L.textContent='';setTimeout(()=>{L.textContent=tx('Moved to position {0} of {1}',all.indexOf(it)+1,all.length)},60)}
  });
  main.addEventListener('pointerdown',e=>{
    const g=e.target.closest('.rgrip');if(!g||e.button>0)return;
    const it=g.closest('.swipe'),grid=it.parentElement;e.preventDefault();it.classList.add('lift');
    const items=()=>[...grid.querySelectorAll(':scope>.swipe')];
    const move=ev=>{
      if(ev.pointerId!==e.pointerId)return;
      const o=items().find(s=>{if(s===it)return false;const r=s.getBoundingClientRect();return ev.clientX>=r.left&&ev.clientX<=r.right&&ev.clientY>=r.top&&ev.clientY<=r.bottom});
      if(o)it.compareDocumentPosition(o)&Node.DOCUMENT_POSITION_FOLLOWING?o.after(it):o.before(it);
    };
    const up=ev=>{
      if(ev.pointerId!==e.pointerId)return;
      document.removeEventListener('pointermove',move);document.removeEventListener('pointerup',up);document.removeEventListener('pointercancel',up);
      it.classList.remove('lift');gCommit(grid);
    };
    document.addEventListener('pointermove',move);document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);
  });
})();
