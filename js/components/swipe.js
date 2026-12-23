/* Swipe a task card: right reveals delete, left reveals edit (mouse and touch) */
(()=>{
  const W=88;let cur=null,open=null,moved=false,blockClick=false;
  const rowOf=w=>w.querySelector('.row,.goal');
  const setX=(w,x,snap)=>{const r=rowOf(w);r.classList.toggle('snap',!!snap);r.style.transform=x?`translateX(${x}px)`:'';w.classList.toggle('to-r',x>0);w.classList.toggle('to-l',x<0)};
  const close=()=>{if(open){setX(open,0,true);open=null}};
  const main=$('#main');
  main.addEventListener('pointerdown',e=>{
    if(e.button>0||e.target.closest('input,.st,.sw-act,.grip')||document.body.classList.contains('selecting'))return;
    const w=e.target.closest('.swipe');if(!w)return;
    if(open&&open!==w)close();
    const m=new DOMMatrix(getComputedStyle(rowOf(w)).transform);
    cur={w,id:e.pointerId,x0:e.clientX,y0:e.clientY,base:m.m41,live:false};moved=false;
  });
  main.addEventListener('pointermove',e=>{
    if(!cur||e.pointerId!==cur.id)return;
    const dx=e.clientX-cur.x0,dy=e.clientY-cur.y0;
    if(!cur.live){
      if(Math.abs(dy)>Math.abs(dx)&&Math.abs(dy)>8||e.pointerType==='touch'&&e.defaultPrevented){cur=null;return}
      if(Math.abs(dx)<6)return;
      cur.live=true;moved=true;try{cur.w.setPointerCapture(e.pointerId)}catch(_){}
      cur.w.classList.add('drag');
    }
    const x=Math.max(-W-24,Math.min(W+24,cur.base+dx));
    setX(cur.w,x,false);
  });
  const end=e=>{
    if(!cur||e.pointerId!==cur.id)return;
    const{w,live}=cur;cur=null;w.classList.remove('drag');
    if(!live)return;
    blockClick=true;setTimeout(()=>blockClick=false,80);
    const x=new DOMMatrix(getComputedStyle(rowOf(w)).transform).m41;
    const t=x>W/2?W:x<-W/2?-W:0;
    setX(w,t,true);open=t?w:null;
  };
  main.addEventListener('pointerup',end);
  main.addEventListener('pointercancel',end);
  main.addEventListener('click',e=>{if(blockClick){e.stopPropagation();e.preventDefault()}},true);
  document.addEventListener('click',e=>{if(open&&!e.target.closest('.sw-act'))close()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
})();
