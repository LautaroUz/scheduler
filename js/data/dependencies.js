/* Task dependencies */
const DEP={fs:'Finish → Start',ss:'Start → Start',ff:'Finish → Finish',sf:'Start → Finish'};
const started=t=>t.status==='done'||!!t.startedAt;
function depTasks(t){
  return(t.deps||[]).map(d=>({...d,task:live(db.tasks).find(x=>x.id===d.id)})).filter(d=>d.task);
}
function blockers(t){
  const out={start:[],finish:[]};
  for(const d of depTasks(t)){
    const a=d.task,n=a.title;
    if(d.type==='fs'&&a.status!=='done'){out.start.push(n);out.finish.push(n)}
    if(d.type==='ss'&&!started(a)){out.start.push(n);out.finish.push(n)}
    if(d.type==='ff'&&a.status!=='done')out.finish.push(n);
    if(d.type==='sf'&&!started(a))out.finish.push(n);
  }
  return out;
}
function reaches(from,target,seen=new Set()){
  if(from===target)return true;
  if(seen.has(from))return false;
  seen.add(from);
  const t=db.tasks.find(x=>x.id===from);
  return !!t&&(t.deps||[]).some(d=>reaches(d.id,target,seen));
}
