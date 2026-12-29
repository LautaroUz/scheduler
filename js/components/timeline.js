/* Timeline screen: priority-coloured lines, hover for the name, click for details, drag to reschedule */
let tlShift=0;
const tlMode=()=>pref('tl.mode','weeks'),tlOn=k=>pref('tl.'+k,'0')==='1';
const dur=(s,e)=>{const n=dnum(e)-dnum(s)+1;return tx(n===1?'{0} day':'{0} days',n)};
const span=x=>x.start&&x.start<x.deadline?fmtY(x.start)+' → '+fmtY(x.deadline):fmtY(x.deadline);
const dayStr=n=>fmtY(fromNum(n));
/* The chart renders three windows side by side (before, current, after) inside a horizontally scrolling box */
function tlWindow(){
  const td=today();
  if(tlMode()==='months'||tlMode()==='quarter'){
    const q=tlMode()==='quarter',u=q?3:12,d=new Date(),y=d.getFullYear(),m=d.getMonth()+tlShift,w0=Date.UTC(y,m-1-u,1)/864e5,end=Date.UTC(y,m-1+2*u,1)/864e5;
    const ticks=Array.from({length:3*u},(_,i)=>{const t=new Date(Date.UTC(y,m-1-u+i,1));
      return{n:t/864e5,label:cap(t.toLocaleDateString(lang,{month:'short',timeZone:'UTC',...(i===0||t.getUTCMonth()===0?{year:'numeric'}:{})}))}});
    return{w0,N:end-w0,ticks,step:q?1:3,unit:u};
  }
  if(tlMode()==='days'){
    const w0=dnum(td)-3+tlShift-14;
    return{w0,N:42,step:7,unit:14,ticks:Array.from({length:42},(_,i)=>({n:w0+i,label:new Date((w0+i)*864e5).toLocaleDateString(lang,{weekday:'short',day:'numeric',timeZone:'UTC'})}))};
  }
  const dow=(new Date(dnum(td)*864e5).getUTCDay()+6)%7,w0=dnum(td)-dow-7+tlShift*7-70;
  return{w0,N:210,step:4,unit:10,ticks:Array.from({length:30},(_,i)=>({n:w0+i*7,label:fmt(fromNum(w0+i*7))}))};
}
function tlChart(){
  const td=today(),{w0,N,ticks}=tlWindow(),grouped=tlOn('group'),deps=tlOn('deps'),pc=n=>(n/N*100)+'%';
  const items=live(db.tasks).filter(passes).map(x=>({x,s:dnum(x.start&&x.start<x.deadline?x.start:x.deadline),e:dnum(x.deadline)})).filter(i=>i.e>=w0&&i.s<w0+N).sort((a,b)=>a.s-b.s||a.e-b.e);
  items.forEach(i=>{i.a=Math.max(i.s,w0);i.b=Math.min(i.e,w0+N-1)});
  let groups=[{items}];
  if(grouped){
    const gs=live(db.goals).sort((a,b)=>b.year-a.year||a.title.localeCompare(b.title));
    groups=[...gs.map(g=>({cap:g.title+' ('+g.year+')',items:items.filter(i=>i.x.goalId===g.id)})),{cap:tx('No goal'),items:items.filter(i=>!goalOf(i.x.goalId))}].filter(g=>g.items.length);
  }
  let row=0,caps='';
  groups.forEach(g=>{
    if(g.cap){caps+=`<div class="gcap" style="top:calc(${row} * var(--lh))"><span>${esc(g.cap)}</span></div>`;row++}
    const lanes=[];
    g.items.forEach(i=>{let k=lanes.findIndex(end=>end+1<i.a);if(k<0){k=lanes.length;lanes.push(0)}lanes[k]=i.b;i.r=row+k});
    row+=lanes.length;
  });
  const cw=(k,j)=>(j+1<ticks.length?ticks[j+1].n:w0+N)-k.n,t=dnum(td)-w0,showNow=t>=0&&t<N,nowX=pc(t+.5);
  const gl=`<div class="gcols" aria-hidden="true">${ticks.map(k=>`<i style="flex-grow:${cw(k,ticks.indexOf(k))}"></i>`).join('')}</div>`;
  const hd=`<div class="gcols">${ticks.map((k,j)=>`<i style="flex-grow:${cw(k,j)}"><span class="${t>=k.n-w0&&t<k.n-w0+cw(k,j)?'cur':''}">${k.label}</span></i>`).join('')}</div>`;
  const bars=items.map(i=>{
    const{x}=i,done=x.status==='done',late=!done&&x.deadline<td,clash=!done&&conflicts(x).length,one=i.s===i.e;
    const cls=(done?'b-done':'b-'+pr(x))+(late?' b-late':'')+(clash?' b-clash':'')+(one?' one':'')+(i.s<w0?' no-s':'')+(i.e>=w0+N?' no-e':'')+(done?' lock':'');
    return`<button type="button" class="tb ${cls}" data-act="tlInfo" data-id="${x.id}" aria-label="${esc(x.title)}, ${span(x)}" style="left:${pc(i.a-w0+(one?.5:0))};${one?'':`width:${pc(i.b-i.a+1)};`}top:calc(${i.r} * var(--lh))"><i class="ln"></i><i class="dt s"></i><i class="dt e"></i></button>`;
  }).join('');
  let lines='';
  if(deps){
    const idx=new Map(items.map(i=>[i.x.id,i])),X=(i,edge)=>Math.max(0,Math.min(100,i.s===i.e?(i.s-w0+.5)/N*100:((edge==='end'?i.e+1:i.s)-w0)/N*100));
    items.forEach(B=>depTasks(B.x).forEach(d=>{const A=idx.get(d.task.id);if(!A)return;
      lines+=connector(A.r,B.r,X(A,d.type[0]==='f'?'end':'start'),X(B,d.type[1]==='s'?'start':'end'),conflicts(B.x).includes(d.task))}));
  }
  const nConf=items.filter(i=>i.x.status!=='done'&&conflicts(i.x).length).length;
  return`<div class="tl-key"><span><i class="b-high"></i>${tx('High')}</span><span><i class="b-normal"></i>${tx('Normal')}</span><span><i class="b-low"></i>${tx('Low')}</span><span><i class="b-done"></i>${tx('Done')}</span><span><i class="b-late"></i>${tx('Overdue')}</span>${nConf?`<span><i class="b-clash b-normal"></i>${tx('Clashes with a requirement')}</span>`:''}</div>
  <div class="tl${tlOn('edit')?' edit':''}"><div class="tlin"><div class="tlh"><div class="trk">${hd}</div></div>
  <div class="tlb" style="--rows:${row}" data-w0="${w0}" data-n="${N}">${gl}${showNow?`<u style="left:${nowX}"></u>`:''}${caps}${deps?`<div class="deps" aria-hidden="true">${lines}</div>`:''}${bars}${items.length?'':`<p class="tl-empty">${tx('Nothing scheduled in this period.')}</p>`}</div></div></div>`;
}
function connector(ka,kb,xa,xb,bad){
  const G='.7rem',c=bad?' bad':'',cy=k=>`calc(.5rem + ${k} * var(--lh) + var(--lh) / 2)`,back=xb<=xa;
  const left2=back?`${xb}%`:`calc(${xa}% + ${G})`,w2=back?`calc(${xa-xb}% + ${G})`:`calc(${xb-xa}% - ${G})`;
  const arrow=back?`<b class="dc ah l${c}" style="left:${xb}%;top:${cy(kb)}"></b>`:`<b class="dc ah r${c}" style="left:calc(${xb}% - .45rem);top:${cy(kb)}"></b>`;
  return`<b class="dc h${c}" style="left:${xa}%;width:${G};top:${cy(ka)}"></b>`+
    `<b class="dc v${c}" style="left:calc(${xa}% + ${G});top:${cy(Math.min(ka,kb))};height:calc(${Math.abs(kb-ka)} * var(--lh))"></b>`+
    `<b class="dc h${c}" style="left:${left2};width:${w2};top:${cy(kb)}"></b>`+arrow;
}
function vTimeline(){
  const m=tlMode(),st=tlWindow().step,tg=(a,l,on)=>`<button type="button" class="tgl" role="switch" data-act="${a}" aria-checked="${on}"><span class="knob"><i></i></span>${l}</button>`;
  return head(tx('Timeline'),`<span class="tlnav"><button data-act="tl" data-d="-${st}" aria-label="${tx('Back')}" data-hint="${tx('Previous period')}">‹</button> <button data-act="tl" data-d="0">${tx('Today')}</button> <button data-act="tl" data-d="${st}" aria-label="${tx('Forward')}" data-hint="${tx('Next period')}">›</button></span>`)+
    filterBar()+
    `<div class="tl-opts"><div class="seg"><button data-act="tlMode" data-v="days" class="${m==='days'?'on':''}">${tx('Days')}</button><button data-act="tlMode" data-v="weeks" class="${m==='weeks'?'on':''}">${tx('Weeks')}</button><button data-act="tlMode" data-v="quarter" class="${m==='quarter'?'on':''}">${tx('Quarter')}</button><button data-act="tlMode" data-v="months" class="${m==='months'?'on':''}">${tx('Months')}</button></div>
    <div class="tgls">${tg('tlDeps',tx('Dependencies'),tlOn('deps'))}${tg('tlGroup',tx('Group by goal'),tlOn('group'))}</div><div class="tgls tl-edit">${tg('tlEdit',tx('Edit dates'),tlOn('edit'))}</div></div>
    <p class="hint"><span class="ohov">${tx('Hover a line to see the task, click it for details.')}</span><span class="otch">${tx('Tap a line for details.')}</span> ${tx('Turn on Edit dates to drag a line to move it, or its end dots to change the dates.')}</p>
    <div id="tlc">${tlChart()}</div>`+FAB();
}

/* Sideways scrolling: wheel, drag on the background, and the arrow buttons; the window re-centres near either end */
let tlScroll=null,tlT=0;
const tlBox=()=>$('.tl');
function tlRestore(){const el=tlBox();if(el)el.scrollLeft=tlScroll==null?el.scrollWidth/3:tlScroll}
function tlNav(d){
  if(d===0){tlShift=0;tlScroll=null;render();return}
  const el=tlBox(),w=tlWindow();if(!el)return;
  el.scrollBy({left:d/w.unit*el.scrollWidth/3,behavior:'smooth'});
}
function tlRecentre(){
  const el=tlBox();if(!el||view!=='timeline')return;
  const u=el.scrollWidth/3,x=el.scrollLeft,unit=tlWindow().unit;
  if(x<u*.25){tlShift-=unit;tlScroll=x+u;render()}
  else if(x>u*1.75){tlShift+=unit;tlScroll=x-u;render()}
}
$('#main').addEventListener('scroll',e=>{
  if(!e.target.classList||!e.target.classList.contains('tl'))return;
  tlScroll=e.target.scrollLeft;clearTimeout(tlT);tlT=setTimeout(tlRecentre,120);
},true);
let pan=null;
$('#main').addEventListener('pointerdown',e=>{
  if(e.button>0||!e.target.closest('.tlb')||(tlOn('edit')&&e.target.closest('.tb'))||drag)return;
  pan={el:tlBox(),x0:e.clientX,s0:tlBox().scrollLeft,id:e.pointerId,live:false};
});
$('#main').addEventListener('pointermove',e=>{
  if(!pan||e.pointerId!==pan.id)return;
  const dx=e.clientX-pan.x0;
  if(!pan.live){if(Math.abs(dx)<4)return;pan.live=true;pan.el.classList.add('panning');try{pan.el.setPointerCapture(e.pointerId)}catch(_){}}
  pan.el.scrollLeft=pan.s0-dx;
});
const endPan=()=>{if(pan){if(pan.live){tlBlock=true;setTimeout(()=>tlBlock=false,80)}pan.el.classList.remove('panning');pan=null}};
$('#main').addEventListener('pointerup',endPan);
$('#main').addEventListener('pointercancel',endPan);

/* Hover tooltip */
const tip=document.createElement('div');tip.className='tip';tip.hidden=true;document.body.appendChild(tip);
function placeTip(e){
  const r=tip.getBoundingClientRect();
  tip.style.left=Math.max(8,Math.min(innerWidth-r.width-8,e.clientX+14))+'px';
  tip.style.top=(e.clientY+r.height+22>innerHeight?e.clientY-r.height-12:e.clientY+18)+'px';
}
function showTip(e){
  if(drag&&drag.live){placeTip(e);return}
  const b=e.target.closest&&e.target.closest('.tb');
  if(!b){tip.hidden=true;return}
  const x=db.tasks.find(t=>t.id===b.dataset.id);if(!x)return;
  tip.innerHTML=`<b>${esc(x.title)}</b><span>${span(x)}</span>`;tip.hidden=false;placeTip(e);
}
$('#main').addEventListener('mousemove',showTip);
$('#main').addEventListener('mouseleave',()=>{if(!drag)tip.hidden=true});
document.addEventListener('scroll',()=>{tip.hidden=true},true);

/* Drag to reschedule: the line moves the task, the end dots change its start or deadline */
let drag=null,tlBlock=false;
$('#main').addEventListener('pointerdown',e=>{
  if(e.button>0||!tlOn('edit'))return;
  const b=e.target.closest('.tb');if(!b||b.classList.contains('lock'))return;
  const x=db.tasks.find(t=>t.id===b.dataset.id),box=b.closest('.tlb');if(!x||!box)return;
  const one=b.classList.contains('one'),mode=one?'move':e.target.closest('.dt.e')?'end':e.target.closest('.dt.s')?'start':'move';
  const w0=+box.dataset.w0,N=+box.dataset.n;
  drag={b,x,mode,w0,N,dayW:box.getBoundingClientRect().width/N,x0:e.clientX,id:e.pointerId,live:false,d:0,
    s0:dnum(x.start&&x.start<x.deadline?x.start:x.deadline),e0:dnum(x.deadline),ranged:!!(x.start&&x.start<x.deadline)};
});
$('#main').addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const dx=e.clientX-drag.x0;
  if(!drag.live){if(Math.abs(dx)<5)return;drag.live=true;try{drag.b.setPointerCapture(e.pointerId)}catch(_){}drag.b.classList.add('dragging')}
  const d=Math.round(dx/drag.dayW),{s0,e0,mode,w0,N,b}=drag;
  let s=s0,en=e0;
  if(mode==='move'){s+=d;en+=d}else if(mode==='start')s=Math.min(s0+d,e0);else en=Math.max(e0+d,s0);
  drag.d=d;drag.s=s;drag.en=en;
  const a=Math.max(s,w0),z=Math.min(en,w0+N-1);
  const one=b.classList.contains('one');b.style.left=(a-w0+(one?.5:0))/N*100+'%';if(!one)b.style.width=Math.max(0,(z-a+1)/N*100)+'%';
  b.classList.toggle('no-s',s<w0);b.classList.toggle('no-e',en>=w0+N);
  tip.innerHTML=`<b>${esc(drag.x.title)}</b><span>${s===en?dayStr(en):dayStr(s)+' → '+dayStr(en)}</span>`;tip.hidden=false;placeTip(e);
});
function endDrag(e,cancel){
  if(!drag||e.pointerId!==drag.id)return;
  const D=drag;drag=null;tip.hidden=true;
  if(!D.live)return;
  tlBlock=true;setTimeout(()=>tlBlock=false,80);
  D.b.classList.remove('dragging');
  if(cancel||!D.d){render();return}
  const x=D.x,prev={start:x.start||'',deadline:x.deadline};
  if(D.mode==='move'){x.deadline=fromNum(D.en);if(D.ranged)x.start=fromNum(D.s)}
  else if(D.mode==='start')x.start=fromNum(D.s);
  else x.deadline=fromNum(D.en);
  x.updatedAt=now();save();render();
  toast(tx('Rescheduled “{0}”',x.title),()=>{x.start=prev.start;x.deadline=prev.deadline;x.updatedAt=now();save();render()});
}
$('#main').addEventListener('pointerup',e=>endDrag(e,false));
$('#main').addEventListener('pointercancel',e=>endDrag(e,true));
$('#main').addEventListener('click',e=>{if(tlBlock){e.stopPropagation();e.preventDefault()}},true);

/* Details dialog */
function openTaskInfo(id){
  const x=db.tasks.find(t=>t.id===id&&!t.deleted);if(!x)return;
  tip.hidden=true;
  const g=goalOf(x.goalId),done=x.status==='done',st=tx(done?(x.doneAt<=x.deadline?'Done on time':'Done late'):x.deadline<today()?'Overdue':x.startedAt?'In progress':'Open');
  const dp=depTasks(x),bl=blockers(x),cf=conflicts(x),ns=notesOf(id);
  $('#dlg').innerHTML=`<form method="dialog" id="f" class="split"><div class="dlg-body"><h2 class="dlg-title" id="dlgt">${esc(x.title)}</h2>
  <div class="chips"><span class="chip">${st}</span><span class="chip">${tx('{0} priority',tx(pr(x)[0].toUpperCase()+pr(x).slice(1)))}</span>${g?`<span class="chip chip-goal">${esc(g.title)}</span>`:''}${x.repeat?`<span class="chip">↻ ${tx(x.repeat)}</span>`:''}</div>
  <p class="mn-txt" style="margin-top:.8rem">${span(x)} · ${dur(x.start&&x.start<x.deadline?x.start:x.deadline,x.deadline)}${x.startedAt?`<br><span class="dl">${tx('Started {0}',fmtY(x.startedAt))}</span>`:''}${done?`<br><span class="dl">${tx('Done {0}',fmtY(x.doneAt))}</span>`:''}</p>
  ${!done&&bl.finish.length?`<p class="hint bad">${esc(tx('Blocked by {0}',[...new Set(bl.finish)].join(', ')))}</p>`:''}
  ${cf.length?`<p class="hint bad">⚠ ${esc(tx('Scheduled before {0} allows.',cf.map(t=>t.title).join(', ')))}</p>`:''}
  ${dp.length?`<h2 class="sec">${tx('Requirements')}</h2>${dp.map(d=>`<div class="nl"><span class="tag">${depLabel(d.type)}</span> ${esc(d.task.title)} <span class="dl">${d.task.status==='done'?tx('done'):tx('open')}</span></div>`).join('')}`:''}
  ${ns.length?`<h2 class="sec">${tx('Notes')}</h2>${ns.slice(0,3).map(noteLine).join('')}${ns.length>3?`<p class="dl">${tx('+ {0} more in the editor',ns.length-3)}</p>`:''}`:''}
  </div><div class="btns"><span></span><button type="button" id="cx">${tx('Close')}</button><button type="button" class="pri" id="ed">${tx('Edit task')}</button></div></form>`;
  $('#dlg').showModal();
  $('#cx').onclick=()=>$('#dlg').close();
  $('#ed').onclick=()=>{$('#dlg').close();openTask(id)};
}
