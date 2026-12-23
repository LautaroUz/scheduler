/* Top navigation */
document.querySelector('nav').onclick=e=>{const b=e.target.closest('button[data-v]');if(b){view=b.dataset.v;render()}};
/* Phones: the header slides away while scrolling down and comes back on scroll up */
(()=>{
  const bar=document.querySelector('.appbar'),mq=matchMedia('(max-width:760px)'),root=document.documentElement;let y=scrollY;
  const set=a=>{bar.classList.toggle('away',a);root.classList.toggle('hdr-away',a)};
  addEventListener('scroll',()=>{const d=scrollY-y;if(Math.abs(d)<6)return;y=scrollY;set(mq.matches&&d>0&&scrollY>bar.offsetHeight&&!document.querySelector('#menu:not([hidden])'))},{passive:true});
  mq.addEventListener('change',()=>set(false));
})();
