/* Tasks screen: search, filters and grouped list */
const filt={q:'',pri:'',goal:''};
function passes(t){
  if(filt.pri&&pr(t)!==filt.pri)return false;
  if(filt.goal&&t.goalId!==filt.goal)return false;
  const q=filt.q.trim().toLowerCase();
  return !q||t.title.toLowerCase().includes(q)||notesOf(t.id).some(n=>n.text.toLowerCase().includes(q));
}
function taskList(){
  const all=live(db.tasks),t=all.filter(passes),td=today(),wk=addDays(td,7);
  if(!all.length)return'<p class="empty">No tasks yet. Add one with a deadline and it will appear here.</p>';
  const open=t.filter(x=>x.status!=='done').sort((a,b)=>a.deadline.localeCompare(b.deadline)||PR[pr(b)]-PR[pr(a)]);
  const groups=[['Overdue',open.filter(x=>x.deadline<td)],['Next 7 days',open.filter(x=>x.deadline>=td&&x.deadline<=wk)],['Later',open.filter(x=>x.deadline>wk)],['Recently done',t.filter(x=>x.status==='done').sort((a,b)=>b.doneAt.localeCompare(a.doneAt)).slice(0,10)]].filter(g=>g[1].length);
  return groups.length?groups.map(g=>`<h2>${g[0]}</h2>`+g[1].map(row).join('')).join(''):'<p class="empty">No tasks match these filters.</p>';
}
function vTasks(){
  const goals=live(db.goals);
  return head('Tasks','<button class="pri" data-act="newTask">Add task</button>')+
  `<div class="fb"><input type="search" id="fq" placeholder="Search tasks and notes" aria-label="Search" value="${esc(filt.q)}">
  <select id="fp" aria-label="Priority"><option value="">Any priority</option>${['high','normal','low'].map(p=>`<option value="${p}" ${filt.pri===p?'selected':''}>${p[0].toUpperCase()+p.slice(1)}</option>`).join('')}</select>
  <select id="fg" aria-label="Goal"><option value="">Any goal</option>${goals.map(g=>`<option value="${g.id}" ${filt.goal===g.id?'selected':''}>${esc(g.title)} (${g.year})</option>`).join('')}</select></div>
  <div id="tl">${taskList()}</div>`;
}
$('#main').addEventListener('input',e=>{if(e.target.id==='fq'){filt.q=e.target.value;$('#tl').innerHTML=taskList()}});
$('#main').addEventListener('change',e=>{
  if(e.target.id==='fp'){filt.pri=e.target.value;render()}
  else if(e.target.id==='fg'){filt.goal=e.target.value;render()}
});
