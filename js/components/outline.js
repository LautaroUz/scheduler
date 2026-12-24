/* Page outline: edge button + side panel listing the sections of the current tab (like a doc's index); click to jump, follows the scroll */
const OLI='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h2M9 6h11M4 12h2M9 12h11M4 18h2M9 18h11"/></svg>';
const olEl=document.createElement('div');
olEl.innerHTML=`<button type="button" id="olbtn" class="olbtn" aria-label="${tx('Page outline')}" data-hint="${tx('Page outline')} (O)" aria-keyshortcuts="O" aria-controls="outline" aria-expanded="false">${OLI}</button><aside id="outline" class="outline" aria-label="${tx('Page outline')}"><button type="button" class="olclose" id="olclose" aria-label="${tx('Close outline')}">&times;</button><span class="brand olbrand" aria-hidden="true">Scheduler</span><h2>${tx('On this page')}</h2><div class="olacts" id="olacts" hidden><button type="button" data-ol="1">${tx('Expand all')}</button><button type="button" data-ol="0">${tx('Collapse all')}</button></div><div id="olist"></div></aside>`;
document.body.append(...olEl.children);
function olItems(){
  const out=[];
  [...($('#tl')||$('#main')).children].forEach(c=>{
    if(c.matches('h2.sec')){const sn=c.querySelector('.sn'),n=sn&&c.querySelector('.sec-btn>span');out.push({el:c,lvl:0,label:sn?sn.textContent:c.textContent,count:n?n.textContent:'',shut:!!c.querySelector('[aria-expanded=false]')})}
    else if(view==='goals'&&c.classList.contains('gwrap')){const t=c.querySelector('.ttl');if(t)out.push({el:c,lvl:1,label:t.textContent})}
  });
  return out;
}
/* Phone mode: narrow screens, and touch devices held in landscape (short screens) */
const OLMQ='(max-width:760px), (max-height:500px) and (pointer:coarse)';
const olMob=()=>matchMedia(OLMQ).matches;let olM=false;
const olOn=()=>olMob()?olM:pref('outline','0')==='1';
let olSig='',olRaf=0;
function olBuild(){
  olRaf=0;
  const items=view==='timeline'?[]:olItems(),sig=view+JSON.stringify(items.map(i=>[i.label,i.count,i.shut,i.lvl]));
  const on=olOn()&&items.length;
  $('#olbtn').hidden=!items.length;$('#olbtn').setAttribute('aria-expanded',String(!!on));
  document.documentElement.style.setProperty('--abh',document.querySelector('.appbar').offsetHeight+'px');document.body.classList.toggle('ol-open',!!on&&!olMob());document.documentElement.classList.toggle('ol-lock',!!on&&olMob());
  $('#outline').classList.toggle('open',!!on);$('#olbtn').classList.toggle('on',!!on);
  $('#olacts').hidden=!(on&&items.some(i=>view==='goals'?i.lvl:i.el.querySelector('.sec-btn')));
  if(sig!==olSig){olSig=sig;$('#olist').innerHTML=items.map((i,k)=>`<button type="button" class="ol l${i.lvl}${i.shut?' shut':''}" data-i="${k}"><span>${esc(i.label)}</span>${i.count?`<em>${esc(i.count)}</em>`:''}</button>`).join('')}
  olSpy();
}
function olSpy(){
  if(!olOn())return;
  const items=view==='timeline'?[]:olItems();let a=-1;
  items.forEach((i,k)=>{if(i.el.getBoundingClientRect().top<=130)a=k});
  if(a<0&&items.length)a=0;
  if(items.length&&scrollY>0&&innerHeight+scrollY>=docH()-4)a=items.length-1;
  document.querySelectorAll('#olist .ol').forEach((b,k)=>b.classList.toggle('cur',k===a));
}
const olQueue=()=>{if(!olRaf)olRaf=requestAnimationFrame(olBuild)};
new MutationObserver(olQueue).observe($('#main'),{childList:true,subtree:true});
addEventListener('scroll',()=>{if(olOn())requestAnimationFrame(olSpy)},{passive:true});
const olToggle=()=>{if(olMob())olM=!olM;else setPref('outline',olOn()?'0':'1');olBuild();if(olMob()){olM?$('#olclose').focus():$('#olbtn').focus()}};
$('#olbtn').onclick=olToggle;
$('#olclose').onclick=()=>{olM=false;olBuild();$('#olbtn').focus()};
matchMedia(OLMQ).addEventListener('change',()=>{olM=false;olBuild()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&olM&&olMob()){olM=false;olBuild();$('#olbtn').focus()}});
$('#olist').onclick=e=>{
  const b=e.target.closest('.ol');if(!b)return;
  const k=+b.dataset.i;let it=olItems()[k];if(!it)return;
  const tg=it.el.querySelector('.sec-btn[aria-expanded=false]');
  if(olMob()){olM=false;olBuild()}
  if(tg){tg.click();it=olItems()[k]||it}
  it.el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'});
  it.el.classList.remove('olflash');void it.el.offsetWidth;it.el.classList.add('olflash');
};
olBuild();
$('#olacts').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;const o=b.dataset.ol==='1';
  holdScroll(()=>{
    if(view==='goals'){live(db.goals).forEach(g=>o?goalOpen.add(g.id):goalOpen.delete(g.id));render()}
    else{document.querySelectorAll('#main .sec-btn').forEach(x=>secState[x.dataset.sec]=o);repaintList()}
  });
};
/* Press O (outside text fields and dialogs) to show or hide the outline */
addEventListener('keydown',e=>{
  if(e.key.toLowerCase()!=='o'||e.ctrlKey||e.metaKey||e.altKey||e.repeat||$('#dlg').open||$('#olbtn').hidden)return;
  const t=e.target;if(t.closest&&t.closest('input,textarea,select,[contenteditable]'))return;
  e.preventDefault();olToggle();
});
