/* Timeline screen */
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
