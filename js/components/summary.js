/* Summary screen (reports) */
function range(){
  const{mode,y,m}=sum;
  if(mode==='month')return[y+'-'+pad(m+1)+'-01',y+'-'+pad(m+1)+'-'+pad(new Date(y,m+1,0).getDate())];
  if(mode==='year')return[y+'-01-01',y+'-12-31'];
  if(!sum.from)sum.from=addDays(today(),-29);
  if(!sum.to)sum.to=today();
  return sum.from<=sum.to?[sum.from,sum.to]:[sum.to,sum.from];
}
function vSummary(){
  const[a,b]=range(),mode=sum.mode,T=live(db.tasks),inR=within(a,b);
  const due=T.filter(t=>inR(t.deadline)),c=counts(due);
  const doneIn=T.filter(t=>t.status==='done'&&inR(t.doneAt)).sort((p,q)=>q.doneAt.localeCompare(p.doneAt));
  const missed=due.filter(t=>status(t)==='missed'),still=due.filter(t=>status(t)==='open');
  const fin=c.ontime+c.late,rate=(fin+c.missed)?Math.round(fin/(fin+c.missed)*100)+'%':'–';
  const label=mode==='month'?cap(new Date(sum.y,sum.m,1).toLocaleDateString(lang,{month:'long',year:'numeric'})):sum.y;
  const nav=mode==='custom'
    ?`<div class="nav2"><label class="dl">${tx('From')} <input type="date" data-f="from" value="${a}"></label><label class="dl">${tx('To')} <input type="date" data-f="to" value="${b}"></label></div><div class="nav2">${[['30d','Last 30 days'],['3m','Last 3 months'],['6m','Last 6 months'],['ytd','Year to date']].map(q=>`<button data-act="quick" data-q="${q[0]}">${tx(q[1])}</button>`).join('')}</div>`
    :`<div class="nav2"><button data-act="prev" aria-label="${tx('Previous')}">‹</button><strong>${label}</strong><button data-act="next" aria-label="${tx('Next')}">›</button></div>`;
  const byP=['high','normal','low'].map(p=>{const l=due.filter(t=>pr(t)===p),k=counts(l);return meterRow(tx(p[0].toUpperCase()+p.slice(1)),k,l.length)}).join('');
  let months='';
  if(dnum(b)-dnum(a)>45){
    let y=+a.slice(0,4),m=+a.slice(5,7)-1;const rows=[];
    while((y+'-'+pad(m+1))<=b.slice(0,7)&&rows.length<48){
      const p=y+'-'+pad(m+1),l=due.filter(t=>t.deadline.startsWith(p)),k=counts(l);
      rows.push(meterRow(cap(new Date(y,m,1).toLocaleDateString(lang,{month:'short',year:'2-digit'})),k,l.length));
      if(++m>11){m=0;y++}
    }
    months='<div class="panel">'+rows.join('')+'</div>';
  }
  const gm={};
  live(db.notes).filter(n=>inR(n.date)&&T.some(t=>t.id===n.taskId)).sort((p,q)=>q.date.localeCompare(p.date)).forEach(n=>(gm[n.taskId]=gm[n.taskId]||[]).push(n));
  const notesHTML=Object.keys(gm).map(id=>{
    const k='n:'+id,o=secOpen(k),ts=T.find(t=>t.id===id);
    return`<div class="ng"><div class="ngh"><button type="button" class="ngb" data-act="toggleSec" data-sec="${k}" aria-expanded="${o}"><svg class="chev${o?' open':''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>${esc(ts.title)}<span class="cnt">${gm[id].length}</span></button><button type="button" class="soft sm" data-act="editTask" data-id="${id}">${tx('Edit')}</button></div>${o?gm[id].map(noteLine).join(''):''}</div>`;
  }).join('');
  const y1=+a.slice(0,4),y2=+b.slice(0,4);
  const goals=Array.from({length:Math.min(5,y2-y1+1)},(_,i)=>y1+i).map(yy=>`<h3 class="gy">${yy}</h3>${goalRows(yy,true)}`).join('');
  const sec=(key,label,count,body,cls)=>secHead('s:'+key,label,count,cls)+(secOpen('s:'+key)?body:'');
  const list=l=>l.map(x=>row(x)).join('');
  const fabs=`<div class="fabs"><button class="fab fab-alt" data-act="print" aria-label="${tx('Print')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9V4h10v5M7 18H5a1 1 0 0 1-1-1v-6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v6a1 1 0 0 1-1 1h-2M7 14h10v6H7z"/></svg><span>${tx('Print')}</span></button><button class="fab" data-act="csv" aria-label="${tx('Export CSV')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 20h14"/></svg><span>${tx('Export CSV')}</span></button></div>`;
  return head(tx('Summary'))+fabs+`<p class="pt">${fmtY(a)} – ${fmtY(b)}</p>`+
   `<div class="nav2"><div class="seg">${[['month','Month'],['year','Year'],['custom','Custom']].map(s=>`<button data-act="mode" data-v="${s[0]}" class="${mode===s[0]?'on':''}" aria-pressed="${mode===s[0]}">${tx(s[1])}</button>`).join('')}</div></div>${nav}`+
   sec('summary','Summary',null,`<div class="stats"><div><b>${doneIn.length}</b><span>${tx('completed')}</span></div><div><b>${due.length}</b><span>${tx('due')}</span></div><div><b>${c.missed}</b><span>${tx('missed')}</span></div><div><b>${rate}</b><span>${tx('completion')}</span></div></div>
    <div class="panel">${stack(c)}<div class="lg"><span><i class="c-ontime"></i>${tx('On time')} ${c.ontime}</span><span><i class="c-late"></i>${tx('Done late')} ${c.late}</span><span><i class="c-missed"></i>${tx('Missed')} ${c.missed}</span><span><i class="c-open"></i>${tx('Still open')} ${c.open}</span></div></div>
    <p class="hint">${tx('“Completed” counts tasks finished inside the period. The other figures cover tasks whose due date falls inside it.')}</p>`)+
   (months?sec('months','By month',null,months):'')+
   sec('goals','Goals',null,goals||`<p class="hint">${tx('No goals for this period.')}</p>`)+
   sec('priority','By priority',null,`<div class="panel">${byP}</div>`)+
   (doneIn.length?sec('done','Completed',doneIn.length,list(doneIn)):'')+
   (missed.length?sec('missed','Missed',missed.length,list(missed),'sec-bad'):'')+
   (still.length?sec('open','Still open',still.length,list(still)):'')+
   sec('notes','Progress notes',Object.keys(gm).length||null,notesHTML||`<p class="hint">${tx('No notes in this period.')}</p>`);
}
