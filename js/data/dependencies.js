/* Task dependencies */
const DEP={fs:'Finish → Start',ss:'Start → Start',ff:'Finish → Finish',sf:'Start → Finish'};
const depLabel=k=>tx(DEP[k]);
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

/* Open prerequisites whose dates clash with this task's schedule */
function conflicts(t){
  if(t.status==='done')return[];
  const s=t.start||t.deadline,e=t.deadline;
  return depTasks(t).filter(d=>{
    const a=d.task;if(a.status==='done')return false;
    const as=a.start||a.deadline,ae=a.deadline;
    return d.type==='fs'?s<ae:d.type==='ss'?s<as:d.type==='ff'?e<ae:e<as;
  }).map(d=>d.task);
}