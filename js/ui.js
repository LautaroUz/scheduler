/* Shared UI helpers */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const head=(t,btn)=>`<div class="head"><h1>${t}</h1>${btn||''}</div>`;
const noteLine=n=>`<div class="nl"><span class="dl">${fmtY(n.date)}</span> <span class="tag">${n.kind==='needs'?'needed':'progress'}</span><div class="nt">${esc(n.text)}</div></div>`;

/* Hover hints: elements with data-hint show a small label after the pointer rests on them */
(()=>{
  const h=document.createElement('div');h.className='htip';h.hidden=true;document.body.appendChild(h);
  let timer=0,cur=null;
  const hide=()=>{clearTimeout(timer);cur=null;h.hidden=true};
  document.addEventListener('mouseover',e=>{
    const el=e.target.closest&&e.target.closest('[data-hint]');
    if(el===cur)return;
    hide();if(!el)return;cur=el;
    timer=setTimeout(()=>{
      h.textContent=el.dataset.hint;h.hidden=false;
      const r=el.getBoundingClientRect(),w=h.offsetWidth;
      h.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';
      h.style.top=(r.bottom+8+h.offsetHeight>innerHeight?r.top-h.offsetHeight-8:r.bottom+8)+'px';
    },1000);
  });
  for(const t of['pointerdown','keydown','wheel'])document.addEventListener(t,hide,true);
  document.addEventListener('scroll',hide,true);
})();

/* Undo toast shared by timeline drags, deletes and bulk actions */
let toastT=0;
function toast(msg,undo){
  let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';t.className='toast';document.body.appendChild(t)}
  t.innerHTML=`<span>${esc(msg)}</span><button type="button">Undo</button>`;t.hidden=false;
  t.querySelector('button').onclick=()=>{undo();t.hidden=true};
  clearTimeout(toastT);toastT=setTimeout(()=>{t.hidden=true},8000);
}
