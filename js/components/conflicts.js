/* Sync conflicts: records edited here and on another device since the last sync; ask which version to keep */
const CF_KIND={tasks:'Task',goals:'Goal',notes:'Note'};
const stab=v=>v&&typeof v==='object'?Array.isArray(v)?'['+v.map(stab)+']':'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+stab(v[k])).join(',')+'}':JSON.stringify(v);
const sameRec=(a,b)=>{const x={...a},y={...b};delete x.updatedAt;delete y.updatedAt;return stab(x)===stab(y)};
function syncConflicts(a,b,last){
  if(!last)return[];const out=[];
  for(const k of['tasks','goals','notes']){const m=new Map((a[k]||[]).map(x=>[x.id,x]));
    for(const r of b[k]||[]){const l=m.get(r.id);if(l&&(l.updatedAt||'')>last&&(r.updatedAt||'')>last&&!sameRec(l,r))out.push({k,l,r})}}
  return out;
}
const cfName=c=>c.k==='notes'?(c.l.text||c.r.text||'').slice(0,50):c.l.title||c.r.title||'';
const cfBrief=(x,k)=>x.deleted?tx('Deleted'):k==='tasks'?[x.title,x.deadline&&fmt(x.deadline,1),x.status==='done'?tx('Done'):tx('Open')].filter(Boolean).join(' · '):k==='goals'?[x.title,x.year].filter(Boolean).join(' · '):(x.text||'').slice(0,60);
/* pick[i] is 'l' (keep this device) or 'r' (keep the other device); the kept version gets a fresh updatedAt so the merge keeps it */
function resolveConflicts(cf,pick){
  cf.forEach((c,i)=>{if(pick[i]==='r'){for(const key of Object.keys(c.l))delete c.l[key];Object.assign(c.l,c.r)}c.l.updatedAt=now()});
}
function askConflicts(cf){
  return new Promise(res=>{
    const d=$('#dlg');let done=false;
    const settle=v=>{if(done)return;done=true;res(v);if(d.open)d.close()};
    const opt=(c,i,v,checked)=>{const x=v==='l'?c.l:c.r;return`<label class="cfo"><input type="radio" name="c${i}" value="${v}"${checked?' checked':''}><span><b>${tx(v==='l'?'This device':'Other device')}</b><em>${whenStr(x.updatedAt)}</em><small>${esc(cfBrief(x,c.k))}</small></span></label>`};
    d.innerHTML=dlgForm(tx('Sync conflict'),`<p class="dtext">${tx('These items changed on this device and on another device since your last sync. Choose which version to keep.')}</p>${cf.map((c,i)=>{const lNew=(c.l.updatedAt||'')>=(c.r.updatedAt||'');return`<fieldset class="cf"><legend><span class="tag">${tx(CF_KIND[c.k])}</span> ${esc(cfName(c))}</legend>${opt(c,i,'l',lNew)}${opt(c,i,'r',!lNew)}</fieldset>`}).join('')}`,`<span></span><button type="button" id="cx">${tx('Decide later')}</button><button type="button" class="pri" id="ok">${tx('Keep selection')}</button>`);
    dlgDirty=null;d.showModal();
    d.addEventListener('close',()=>settle(null),{once:true});
    $('#cx').onclick=()=>settle(null);
    $('#ok').onclick=()=>settle(cf.map((c,i)=>d.querySelector(`input[name=c${i}]:checked`).value));
  });
}
