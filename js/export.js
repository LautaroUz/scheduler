/* CSV export of the report period currently shown in Summary */
function download(name,text,type){
  const u=URL.createObjectURL(new Blob([text],{type}));
  const l=document.createElement('a');l.href=u;l.download=name;l.click();
  setTimeout(()=>URL.revokeObjectURL(u),1000);
}
const csvCell=v=>{let s=String(v??'');if(/^[=+\-@]/.test(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"'};
function exportCSV(){
  const[a,b]=range(),inR=d=>!!d&&d>=a&&d<=b;
  const rows=live(db.tasks).filter(t=>inR(t.deadline)||inR(t.doneAt)).sort((p,q)=>p.deadline.localeCompare(q.deadline));
  const cols=['Title','Priority','Goal','Start','Due','Status','Completed','Repeats','Notes'];
  const lines=[cols,...rows.map(t=>{const g=goalOf(t.goalId);
    return[t.title,pr(t),g?g.title:'',t.start||'',t.deadline,status(t),t.doneAt||'',t.repeat||'',
      notesOf(t.id).reverse().map(n=>n.date+' ['+n.kind+'] '+n.text).join(' | ')]})];
  download('plan-report-'+a+'_to_'+b+'.csv','\ufeff'+lines.map(r=>r.map(csvCell).join(',')).join('\r\n'),'text/csv;charset=utf-8');
}