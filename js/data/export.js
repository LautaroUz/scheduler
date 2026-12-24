/* Downloads: CSV report and JSON backup helpers */
function download(name,text,type){
  const u=URL.createObjectURL(new Blob([text],{type}));
  const l=document.createElement('a');l.href=u;l.download=name;l.click();
  setTimeout(()=>URL.revokeObjectURL(u),1000);
}
const csvCell=v=>{let s=String(v??'');if(/^[=+\-@]/.test(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"'};
/* Values are shown in the app's language (the JSON backup keeps the internal codes) */
const CSV_PR={high:'High',normal:'Normal',low:'Low'},CSV_ST={ontime:'On time',late:'Done late',missed:'Missed deadline',open:'Open'},CSV_RP={daily:'Daily',weekly:'Weekly',monthly:'Monthly',yearly:'Yearly'};
function exportCSV(){
  const[a,b]=range(),inR=within(a,b);
  const rows=live(db.tasks).filter(t=>inR(t.deadline)||inR(t.doneAt)).sort((p,q)=>p.deadline.localeCompare(q.deadline));
  const cols=tx('Title,Priority,Goal,Start,Due,Status,Completed,Repeats,Notes').split(',');
  const lines=[cols,...rows.map(t=>{const g=goalOf(t.goalId);
    return[t.title,tx(CSV_PR[pr(t)]),g?g.title:'',t.start||'',t.deadline,tx(CSV_ST[status(t)]),t.doneAt||'',t.repeat?tx(CSV_RP[t.repeat]||t.repeat):'',
      notesOf(t.id).reverse().map(n=>n.date+' ['+(n.kind==='needs'?tx('needed'):tx('progress'))+'] '+n.text).join(' | ')]})];
  download('plan-report-'+a+'_to_'+b+'.csv','\ufeff'+lines.map(r=>r.map(csvCell).join(',')).join('\r\n'),'text/csv;charset=utf-8');
}
