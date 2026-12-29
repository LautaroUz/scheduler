/* Merge two copies of the data: newest edit wins per record */
function mergeInto(local,remote){
  for(const k of['tasks','goals','notes']){
    local[k]=local[k]||[];
    const map=new Map(local[k].map(x=>[x.id,x]));
    for(const r of remote[k]||[]){const l=map.get(r.id);if(!l||(r.updatedAt||'')>(l.updatedAt||''))map.set(r.id,r)}
    local[k]=[...map.values()];
  }
  return local;
}
/* Importing a backup: like mergeInto, but a record that was deleted here comes back (with a fresh updatedAt so sync restores it everywhere).
   st gets the counts: tasks / goals taken from the file, and kept = tasks and goals whose version here is newer so the file's was ignored */
function importInto(local,remote,st){
  st=st||{};st.tasks=st.tasks||0;st.goals=st.goals||0;st.kept=st.kept||0;
  for(const k of['tasks','goals','notes']){
    const mine=new Map((local[k]||[]).map(x=>[x.id,x]));
    remote[k]=(remote[k]||[]).map(r=>{
      const l=mine.get(r.id);
      if(!r.deleted&&l&&l.deleted)r={...r,updatedAt:now()};
      if(!r.deleted&&k!=='notes'){
        if(!l||(r.updatedAt||'')>(l.updatedAt||''))st[k]++;else if(r.updatedAt!==l.updatedAt)st.kept++;
      }
      return r;
    });
  }
  return mergeInto(local,remote);
}
