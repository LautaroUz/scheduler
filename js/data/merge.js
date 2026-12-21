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
