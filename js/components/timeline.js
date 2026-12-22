/* Timeline screen: 10-week window, priority-coloured bars, dependency arrows */
let tlShift=0;
function connector(ka,kb,xa,xb,bad){
  const G='.7rem',c=bad?' bad':'',cy=k=>`calc(${k} * var(--rh) + var(--rh) / 2)`,back=xb<=xa;
  const left2=back?`${xb}%`:`calc(${xa}% + ${G})`,w2=back?`calc(${xa-xb}% + ${G})`:`calc(${xb-xa}% - ${G})`;
  const arrow=back?`<b class="dc ah l${c}" style="left:${xb}%;top:${cy(kb)}"></b>`:`<b class="dc ah r${c}" style="left:calc(${xb}% - .45rem);top:${cy(kb)}"></b>`;
  return`<b class="dc h${c}" style="left:${xa}%;width:${G};top:${cy(ka)}"></b>`+
    `<b class="dc v${c}" style="left:calc(${xa}% + ${G});top:${cy(Math.min(ka,kb))};height:calc(${Math.abs(kb-ka)} * var(--rh))"></b>`+
    `<b class="dc h${c}" style="left:${left2};width:${w2};top:${cy(kb)}"></b>`+arrow;
}
function vTimeline(){
  const td=today(),dow=(new Date(dnum(td)*864e5).getUTCDay()+6)%7,w0=dnum(td)-dow-7+tlShift*7,N=70;
  const items=live(db.tasks).map(x=>({x,s:dnum(x.start||x.deadline),e:dnum(x.deadline)})).filter(i=>i.e>=w0&&i.s<w0+N).sort((a,b)=>a.s-b.s||a.e-b.e);
  const clamp=n=>Math.max(0,Math.min(100,n));
  const px=(i,edge)=>i.s===i.e?clamp((i.s-w0+.5)/N*100):clamp((edge==='end'?i.e-w0+1:i.s-w0)/N*100);
  const idx=new Map(items.map((i,k)=>[i.x.id,k]));
  const weeks=Array.from({length:10},(_,i)=>`<span style="left:${i*10}%">${fmt(fromNum(w0+i*7))}</span>`).join('');
  const t=dnum(td)-w0,showNow=t>=0&&t<N,nowX=(t+.5)/N*100;
  const rows=items.map(({x,s,e})=>{
    const a=Math.max(s,w0),b=Math.min(e,w0+N-1),late=x.status!=='done'&&x.deadline<td;
    const cls=(x.status==='done'?'b-done':'b-'+pr(x))+(late?' b-late':'');
    const mark=s===e?`<i class="dot ${cls}" style="left:${(a-w0+.5)/N*100}%"></i>`:`<i class="bar ${cls}" style="left:${(a-w0)/N*100}%;width:${(b-a+1)/N*100}%"></i>`;
    const warn=conflicts(x).length?'<span class="warn" title="Schedule conflict">⚠</span> ':'';
    return`<div class="tlr"><button class="lb" data-act="editTask" data-id="${x.id}" title="${esc(x.title)}">${warn}${esc(x.title)}</button><div class="trk">${mark}${showNow?`<u style="left:${nowX}%"></u>`:''}</div></div>`;
  }).join('');
  let lines='';
  items.forEach((B,kb)=>depTasks(B.x).forEach(d=>{
    const ka=idx.get(d.task.id);if(ka===undefined)return;
    lines+=connector(ka,kb,px(items[ka],d.type[0]==='f'?'end':'start'),px(B,d.type[1]==='s'?'start':'end'),conflicts(B.x).includes(d.task));
  }));
  const nConf=items.filter(i=>conflicts(i.x).length).length;
  return head('Timeline','<span><button data-act="tl" data-d="-4" aria-label="Back 4 weeks">‹</button> <button data-act="tl" data-d="0">Today</button> <button data-act="tl" data-d="4" aria-label="Forward 4 weeks">›</button></span>')+
    '<p class="hint">Bars are coloured by priority. Arrows run from a requirement to the task that depends on it.</p>'+
    (nConf?`<p class="hint bad">⚠ ${nConf} task${nConf>1?'s are':' is'} scheduled before a requirement allows. Those arrows are red.</p>`:'')+
    (items.length?`<div class="tl"><div class="tlin"><div class="tlr tlh"><span></span><div class="trk">${weeks}${showNow?`<b class="now" style="left:${nowX}%">Today</b>`:''}</div></div>${rows}<div class="deps" aria-hidden="true">${lines}</div></div></div>`:'<p class="empty">Nothing scheduled in this window.</p>');
}