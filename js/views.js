/* ---- views ---- */
function row(x){
  const g=goalOf(x.goalId),bad=x.status!=='done'&&x.deadline<today(),ns=notesOf(x.id),n=ns[0];
  const when=x.start&&x.start<x.deadline?fmt(x.start)+' → '+fmt(x.deadline):fmt(x.deadline);
  return`<div class="row ${x.status}"><input type="checkbox" aria-label="Done" data-act="toggle" data-id="${x.id}" ${x.status==='done'?'checked':''}><div class="mid"><button class="ttl" data-act="editTask" data-id="${x.id}"><i class="pd p-${pr(x)}" title="${pr(x)} priority"></i>${esc(x.title)}</button>${n?`<div class="pv">${fmt(n.date)}: ${esc(n.text.slice(0,90))}${ns.length>1?' · '+ns.length+' notes':''}</div>`:''}</div>${g?`${x.repeat?'<span class="dl" title="Repeats '+x.repeat+'">↻</span>':''}<span class="dl ${bad?'bad':''}">${when}</span>`:''}<span class="dl ${bad?'bad':''}">${when}</span></div>`;
}
function vTimeline(){
  const td=today(),dow=(new Date(dnum(td)*864e5).getUTCDay()+6)%7,w0=dnum(td)-dow-7,N=70;
  const items=live(db.tasks).map(x=>({x,s:dnum(x.start||x.deadline),e:dnum(x.deadline)})).filter(i=>i.e>=w0&&i.s<w0+N).sort((a,b)=>a.s-b.s||a.e-b.e);
  const weeks=Array.from({length:10},(_,i)=>`<span style="left:${i*10}%">${fmt(fromNum(w0+i*7))}</span>`).join('');
  const tl=(dnum(td)-w0+.5)/N*100;
  const rows=items.map(({x,s,e})=>{
    const a=Math.max(s,w0),b=Math.min(e,w0+N-1),cls=x.status==='done'?'d':(x.deadline<td?'o':'');
    return`<div class="tlr"><button class="lb" data-act="editTask" data-id="${x.id}" title="${esc(x.title)}">${esc(x.title)}</button><div class="trk"><i class="${cls}" style="left:${(a-w0)/N*100}%;width:${(b-a+1)/N*100}%"></i><u style="left:${tl}%"></u></div></div>`}).join('');
  return head('Timeline')+'<p class="dl">10 weeks, starting last Monday. Tasks without a start date show as a short mark on their deadline.</p>'+
    (items.length?`<div class="tl"><div class="tlin"><div class="tlr tlh"><span></span><div class="trk">${weeks}</div></div>${rows}</div></div>`:'<p class="empty">Nothing scheduled in this window.</p>');
}
function vGoals(){
  const years=[...new Set(live(db.goals).map(g=>g.year))].sort((a,b)=>b-a);
  return head('Goals','<button class="pri" data-act="newGoal">Add goal</button>')+
    (years.length?years.map(y=>`<h2>${y}</h2>`+goalRows(y)).join(''):'<p class="empty">No goals yet. Add a yearly goal, then link tasks to it when you create them.</p>');
}
function range(){
  const{mode,y,m}=sum;
  if(mode==='month')return[y+'-'+pad(m+1)+'-01',y+'-'+pad(m+1)+'-'+pad(new Date(y,m+1,0).getDate())];
  if(mode==='year')return[y+'-01-01',y+'-12-31'];
  if(!sum.from)sum.from=addDays(today(),-29);
  if(!sum.to)sum.to=today();
  return sum.from<=sum.to?[sum.from,sum.to]:[sum.to,sum.from];
}
function vSummary(){
  const[a,b]=range(),mode=sum.mode,T=live(db.tasks),inR=d=>!!d&&d>=a&&d<=b;
  const due=T.filter(t=>inR(t.deadline)),c=counts(due);
  const doneIn=T.filter(t=>t.status==='done'&&inR(t.doneAt)).sort((p,q)=>q.doneAt.localeCompare(p.doneAt));
  const missed=due.filter(t=>status(t)==='missed'),still=due.filter(t=>status(t)==='open');
  const fin=c.ontime+c.late,rate=(fin+c.missed)?Math.round(fin/(fin+c.missed)*100)+'%':'–';
  const label=mode==='month'?new Date(sum.y,sum.m,1).toLocaleDateString(undefined,{month:'long',year:'numeric'}):sum.y;
  const nav=mode==='custom'
    ?`<div class="nav2"><label class="dl">From <input type="date" data-f="from" value="${a}"></label><label class="dl">To <input type="date" data-f="to" value="${b}"></label></div><div class="nav2">${[['30d','Last 30 days'],['3m','Last 3 months'],['6m','Last 6 months'],['ytd','Year to date']].map(q=>`<button data-act="quick" data-q="${q[0]}">${q[1]}</button>`).join('')}</div>`
    :`<div class="nav2"><button data-act="prev" aria-label="Previous">‹</button><strong>${label}</strong><button data-act="next" aria-label="Next">›</button></div>`;
  const byP=['high','normal','low'].map(p=>{const l=due.filter(t=>pr(t)===p),k=counts(l);return`<div class="mrow"><span>${p}</span>${stack(k)}<span>${k.ontime+k.late}/${l.length}</span></div>`}).join('');
  let months='';
  if(dnum(b)-dnum(a)>45){
    let y=+a.slice(0,4),m=+a.slice(5,7)-1;const rows=[];
    while((y+'-'+pad(m+1))<=b.slice(0,7)&&rows.length<48){
      const p=y+'-'+pad(m+1),l=due.filter(t=>t.deadline.startsWith(p)),k=counts(l);
      rows.push(`<div class="mrow"><span>${new Date(y,m,1).toLocaleDateString(undefined,{month:'short',year:'2-digit'})}</span>${stack(k)}<span>${k.ontime+k.late}/${l.length}</span></div>`);
      if(++m>11){m=0;y++}
    }
    months='<h2>By month</h2>'+rows.join('');
  }
  const gm={};
  live(db.notes).filter(n=>inR(n.date)&&T.some(t=>t.id===n.taskId)).sort((p,q)=>q.date.localeCompare(p.date)).forEach(n=>(gm[n.taskId]=gm[n.taskId]||[]).push(n));
  const notesHTML=Object.keys(gm).map(id=>`<div class="ng"><button class="ttl" data-act="editTask" data-id="${id}">${esc(T.find(t=>t.id===id).title)}</button>${gm[id].map(noteLine).join('')}</div>`).join('');
  const y1=+a.slice(0,4),y2=+b.slice(0,4);
  const goals=Array.from({length:Math.min(5,y2-y1+1)},(_,i)=>y1+i).map(yy=>`<h2>Goals ${yy}</h2>${goalRows(yy)}`).join('');
  return head('Summary','<span><button data-act="csv">Export CSV</button> <button data-act="print">Print</button></span>')+`<p class="pt">${fmtY(a)} – ${fmtY(b)}</p>`+
   `<div class="nav2"><div class="seg">${[['month','Month'],['year','Year'],['custom','Custom']].map(s=>`<button data-act="mode" data-v="${s[0]}" class="${mode===s[0]?'on':''}">${s[1]}</button>`).join('')}</div></div>${nav}
    ${stack(c)}
    <div class="lg"><span><i class="c-ontime"></i>On time ${c.ontime}</span><span><i class="c-late"></i>Done late ${c.late}</span><span><i class="c-missed"></i>Missed ${c.missed}</span><span><i class="c-open"></i>Still open ${c.open}</span></div>
    <div class="stats"><div><b>${doneIn.length}</b><span>completed in period</span></div><div><b>${due.length}</b><span>due in period</span></div><div><b>${c.missed}</b><span>missed</span></div><div><b>${rate}</b><span>completion rate</span></div></div>
    <p class="dl">"Completed" counts tasks finished inside the period. The other figures cover tasks whose due date falls inside it.</p>
    ${months}<h2>By priority</h2>${byP}
    ${doneIn.length?'<h2>Completed</h2>'+doneIn.map(row).join(''):''}
    ${missed.length?'<h2>Missed</h2>'+missed.map(row).join(''):''}
    ${still.length?'<h2>Still open</h2>'+still.map(row).join(''):''}
    <h2>Progress notes</h2>${notesHTML||'<p class="dl">No notes in this period.</p>'}
    ${goals}`;
}
const views={tasks:vTasks,timeline:vTimeline,goals:vGoals,summary:vSummary};
function render(){
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===view));
  const banner=wasSynced&&!sessionSynced?'<div class="banner"><span>Not synced since you opened the app.</span><button class="pri" data-act="sync">Sync now</button></div>':'';
  $('#main').innerHTML=banner+views[view]()+`<footer><button class="pri" data-act="sync">Sync with Drive</button><button data-act="export">Export backup</button><button data-act="import">Import backup</button><span id="syncmsg">${esc(syncMsg)}</span></footer>`;
}
