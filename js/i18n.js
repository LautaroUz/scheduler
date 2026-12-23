/* Translations: tx('English text', ...args) looks the text up in the dictionary of the current language (js/lang/<code>.js) and fills {0}, {1}…
   English is the source language, so a missing entry simply shows the English text. */
const LANGS={en:'English',es:'Español'},FLAGS={en:'🇬🇧',es:'🇪🇸'};
const D={};
const lang=(()=>{
  let s='';try{s=localStorage.getItem('plan.lang')||''}catch(e){}
  if(LANGS[s])return s;
  const n=(navigator.languages&&navigator.languages[0]||navigator.language||'en').slice(0,2).toLowerCase();
  return LANGS[n]?n:'en';
})();
document.documentElement.lang=lang;
const tx=(s,...a)=>{let r=(D[lang]&&D[lang][s])||s;a.forEach((v,i)=>{r=r.split('{'+i+'}').join(v)});return r};
/* Static text in index.html */
document.addEventListener('DOMContentLoaded',()=>{
  document.querySelectorAll('[data-tx]').forEach(e=>{e.textContent=tx(e.dataset.tx)});
  document.querySelectorAll('[data-tx-aria]').forEach(e=>{e.setAttribute('aria-label',tx(e.dataset.txAria));if(e.dataset.hint)e.dataset.hint=tx(e.dataset.hint)});
});
