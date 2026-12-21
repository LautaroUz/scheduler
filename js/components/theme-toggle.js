/* Theme switch: auto (system), light or dark */
const THEMES=['auto','light','dark'],THEME_LABEL={auto:'◐ Auto',light:'☀ Light',dark:'☾ Dark'};
function getTheme(){try{const t=localStorage.getItem('plan.theme');return THEMES.includes(t)?t:'auto'}catch(e){return'auto'}}
function applyTheme(t){
  const r=document.documentElement;
  if(t==='auto')r.removeAttribute('data-theme');else r.setAttribute('data-theme',t);
  const meta=document.querySelector('meta[name=theme-color]');
  if(meta)meta.content=getComputedStyle(r).getPropertyValue('--bg').trim()||meta.content;
  const b=$('#theme');if(b){b.textContent=THEME_LABEL[t];b.title='Theme: '+t+' (click to change)'}
}
$('#theme').onclick=()=>{
  const t=THEMES[(THEMES.indexOf(getTheme())+1)%THEMES.length];
  try{localStorage.setItem('plan.theme',t)}catch(e){}
  applyTheme(t);
};
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>applyTheme(getTheme()));
applyTheme(getTheme());
