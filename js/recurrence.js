/* Recurring tasks: completing one creates the next occurrence */
function advance(s,r){
  const[y,m,d]=s.split('-').map(Number);
  if(r==='daily')return addDays(s,1);
  if(r==='weekly')return addDays(s,7);
  const t=r==='yearly'?new Date(y+1,m-1,1):new Date(y,m,1);
  const last=new Date(t.getFullYear(),t.getMonth()+1,0).getDate();
  return t.getFullYear()+'-'+pad(t.getMonth()+1)+'-'+pad(Math.min(d,last));
}
function spawnNext(t){
  if(!t.repeat||t.nextId)return;
  const span=t.start?dnum(t.deadline)-dnum(t.start):0;
  let d=advance(t.deadline,t.repeat);
  while(d<today())d=advance(d,t.repeat);
  const n={id:uid(),title:t.title,start:t.start?addDays(d,-span):'',deadline:d,priority:t.priority,goalId:t.goalId,repeat:t.repeat,status:'open',doneAt:'',updatedAt:now()};
  db.tasks.push(n);t.nextId=n.id;
}
function undoNext(t){
  if(!t.nextId)return;
  const n=db.tasks.find(x=>x.id===t.nextId);
  if(n&&n.status==='open'){n.deleted=true;n.updatedAt=now()}
  t.nextId='';
}