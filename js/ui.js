/* Shared UI helpers */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const head=(t,btn)=>`<div class="head"><h1>${t}</h1>${btn||''}</div>`;
const noteLine=n=>`<div class="nl"><span class="dl">${fmtY(n.date)}</span> <span class="tag">${n.kind==='needs'?tx('needed'):tx('progress')}</span><div class="nt">${esc(n.text)}</div></div>`;

/* Hover hints: elements with data-hint show a small label after the pointer rests on them */
(()=>{
  const h=document.createElement('div');h.className='htip';h.hidden=true;document.body.appendChild(h);
  let timer=0,cur=null;
  const hide=()=>{clearTimeout(timer);cur=null;h.hidden=true};
  let touchT=0;document.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')touchT=Date.now()},true);
  document.addEventListener('mouseover',e=>{
    if(matchMedia('(hover:none)').matches||Date.now()-touchT<1000)return;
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
function toast(msg,undo,label,ms){
  let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';t.className='toast';document.body.appendChild(t)}
  t.innerHTML=`<span>${esc(msg)}</span>${undo?`<button type="button">${esc(label||tx('Undo'))}</button>`:''}`;t.hidden=false;t.classList.remove('out');
  const hide=()=>{clearTimeout(toastT);t.classList.add('out');toastT=setTimeout(()=>{t.hidden=true},220)};
  if(undo)t.querySelector('button').onclick=()=>{undo();hide()};
  const L=$('#live');if(L){L.textContent='';setTimeout(()=>{L.textContent=msg},60)}
  clearTimeout(toastT);toastT=setTimeout(hide,ms||(undo?5000:3000));
}

/* Every dialog closes when you click or tap outside its card, press Escape, or use Cancel.
   If the dialog registered dlgDirty() and it reports changes, a "Discard changes?" bar asks first. */
let dlgDirty=null;
function closeDlg(){
  const d=$('#dlg');if(!d.open||busyN)return;
  if(!(dlgDirty&&dlgDirty())){d.close();return}
  const f=d.querySelector('form'),btns=f&&f.querySelector('.btns');
  if(!btns||f.querySelector('.discard'))return;
  btns.hidden=true;
  const bar=document.createElement('div');bar.className='btns discard';bar.setAttribute('role','alert');
  bar.innerHTML=`<strong>${tx('Discard your changes?')}</strong><span></span><button type="button" id="dk">${tx('Keep editing')}</button><button type="button" class="pri danger" id="dd">${tx('Discard')}</button>`;
  btns.after(bar);
  $('#dk').onclick=()=>{bar.remove();btns.hidden=false};
  $('#dd').onclick=()=>d.close();
}
(()=>{
  const d=$('#dlg');let down=false;
  const outside=e=>{const r=d.getBoundingClientRect();return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom};
  d.addEventListener('pointerdown',e=>{down=e.target===d&&outside(e)});
  d.addEventListener('click',e=>{if(down&&e.target===d&&outside(e))closeDlg();down=false});
  d.addEventListener('cancel',e=>{e.preventDefault();closeDlg()});
  d.addEventListener('close',()=>{dlgDirty=null;d.style.cssText=''});
  /* On-screen keyboard: keep the dialog inside the visible area so its body can be scrolled without closing the keyboard */
  const vv=window.visualViewport,fit=()=>{
    if(!vv||!d.open)return;
    if(vv.scale>1.01||vv.height>=innerHeight-1){d.style.cssText='';return}
    d.style.top=vv.offsetTop+'px';d.style.bottom=Math.max(0,innerHeight-vv.offsetTop-vv.height)+'px';d.style.maxHeight=Math.max(200,vv.height-16)+'px';
  };
  if(vv){vv.addEventListener('resize',fit);vv.addEventListener('scroll',fit)}
})();

/* Uniform small dialog: title and body scroll above a footer strip (same look as the task and goal dialogs) */
const dlgForm=(title,body,foot)=>`<form method="dialog" id="f" class="split"><div class="dlg-body"><h2 class="dlg-title" id="dlgt">${title}</h2>${body}</div><div class="btns">${foot}</div></form>`;

/* Loading pop-up for slow actions the user starts: const end=busy('Message'); … end(). It appears only if the action takes over 250 ms
   (no flash on quick ones) and then stays for at least half a second. busyPause() hides it while another dialog needs the user. */
let busyN=0,busyMsg='',busyAt=0,busyPaused=0;
function busyPaint(){
  let d=$('#busy');
  if(!d){
    d=document.createElement('dialog');d.id='busy';d.setAttribute('aria-labelledby','busymsg');d.setAttribute('aria-busy','true');
    d.innerHTML='<div class="spin" aria-hidden="true"></div><p id="busymsg" role="status"></p>';
    d.addEventListener('cancel',e=>e.preventDefault());
    d.addEventListener('close',()=>{if(busyN&&!busyPaused)setTimeout(busyPaint,0)});   /* a second Esc can't be blocked by the browser: put it back */
    document.body.appendChild(d);
  }
  if(busyN&&!busyPaused){$('#busymsg').textContent=busyMsg;if(!d.open){d.showModal();busyAt=Date.now()}}
  else if(d.open)d.close();
}
function busy(msg){
  busyN++;busyMsg=msg;let done=false;const t=setTimeout(busyPaint,250);
  return()=>{
    if(done)return;done=true;clearTimeout(t);busyN--;
    const d=$('#busy');if(!d||!d.open)return;
    if(busyN)return busyPaint();
    setTimeout(()=>{if(!busyN&&d.open)d.close()},Math.max(0,500-(Date.now()-busyAt)));
  };
}
function busyPause(){busyPaused++;busyPaint();let done=false;return()=>{if(done)return;done=true;busyPaused--;busyPaint()}}
