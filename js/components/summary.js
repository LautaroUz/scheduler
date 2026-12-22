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
  const label=mode==='month'?new Date(sum.y,sum.m,1).toLocaleDateString(undefined,{month:'long',year:'numeric'}):sum.y;
  const nav=mode==='custom'
    ?`<div class="nav2"><label class="dl">From <input type="date" data-f="from" value="${a}"></label><label class="dl">To <input type="date" data-f="to" value="${b}"></label></div><div class="nav2">${[['30d','Last 30 days'],['3m','Last 3 months'],['6m','Last 6 months'],['ytd','Year to date']].map(q=>`<button data-act="quick" data-q="${q[0]}">${q[1]}</button>`).join('')}</div>`
    :`<div class="nav2"><button data-act="prev" aria-label="Previous">‹</button><strong>${label}</strong><button data-act="next" aria-label="Next">›</button></div>`;
  const byP=['high','normal','low'].map(p=>{const l=due.filter(t=>pr(t)===p),k=counts(l);return meterRow(p,k,l.length)}).join('');
  let months='';
  if(dnum(b)-dnum(a)>45){
    let y=+a.slice(0,4),m=+a.slice(5,7)-1;const rows=[];
    while((y+'-'+pad(m+1))<=b.slice(0,7)&&rows.length<48){
      const p=y+'-'+pad(m+1),l=due.filter(t=>t.deadline.startsWith(p)),k=counts(l);
      rows.push(meterRow(new Date(y,m,1).toLocaleDateString(undefined,{month:'short',year:'2-digit'}),k,l.length));
      if(++m>11){m=0;y++}
    }
    months='<h2 class="sec">By month</h2><div class="panel">'+rows.join('')+'</div>';
  }
  const gm={};
  live(db.notes).filter(n=>inR(n.date)&&T.some(t=>t.id===n.taskId)).sort((p,q)=>q.date.localeCompare(p.date)).forEach(n=>(gm[n.taskId]=gm[n.taskId]||[]).push(n));
  const notesHTML=Object.keys(gm).map(id=>`<div class="ng"><button class="ttl" data-act="editTask" data-id="${id}">${esc(T.find(t=>t.id===id).title)}</button>${gm[id].map(noteLine).join('')}</div>`).join('');
  const y1=+a.slice(0,4),y2=+b.slice(0,4);
  const goals=Array.from({length:Math.min(5,y2-y1+1)},(_,i)=>y1+i).map(yy=>`<h2 class="sec">Goals ${yy}</h2>${goalRows(yy)}`).join('');
  return head('Summary','<span><button data-act="csv">Export CSV</button> <button data-act="print">Print</button></span>')+`<p class="pt">${fmtY(a)} – ${fmtY(b)}</p>`+
   `<div class="nav2"><div class="seg">${[['month','Month'],['year','Year'],['custom','Custom']].map(s=>`<button data-act="mode" data-v="${s[0]}" class="${mode===s[0]?'on':''}" aria-pressed="${mode===s[0]}">${s[1]}</button>`).join('')}</div></div>${nav}
    <div class="stats"><div><b>${doneIn.length}</b><span>completed</span></div><div><b>${due.length}</b><span>due</span></div><div><b>${c.missed}</b><span>missed</span></div><div><b>${rate}</b><span>completion</span></div></div>
    <div class="panel">${stack(c)}<div class="lg"><span><i class="c-ontime"></i>On time ${c.ontime}</span><span><i class="c-late"></i>Done late ${c.late}</span><span><i class="c-missed"></i>Missed ${c.missed}</span><span><i class="c-open"></i>Still open ${c.open}</span></div></div>
    <p class="hint">“Completed” counts tasks finished inside the period. The other figures cover tasks whose due date falls inside it.</p>
    ${months}<h2 class="sec">By priority</h2><div class="panel">${byP}</div>
    ${doneIn.length?'<h2 class="sec">Completed<span>'+doneIn.length+'</span></h2>'+doneIn.map(x=>row(x)).join(''):''}
    ${missed.length?'<h2 class="sec sec-bad">Missed<span>'+missed.length+'</span></h2>'+missed.map(x=>row(x)).join(''):''}
    ${still.length?'<h2 class="sec">Still open<span>'+still.length+'</span></h2>'+still.map(x=>row(x)).join(''):''}
    <h2 class="sec">Progress notes</h2>${notesHTML||'<p class="hint">No notes in this period.</p>'}
    ${goals}`;
}
