/* Settings: cogwheel menu with theme, accent colour, Google account and data deletion */
const THEME_LABEL={auto:'Auto',light:'Light',dark:'Dark'};
const ACCENTS={lavender:'#6b52ae',rose:'#b23a5e',mint:'#2f7d62',peach:'#a8561d',sky:'#2b6cb0'};
const pref=(k,d)=>{try{return localStorage.getItem('plan.'+k)||d}catch(e){return d}};
const setPref=(k,v)=>{try{localStorage.setItem('plan.'+k,v)}catch(e){}};
function applyAppearance(){
  const r=document.documentElement,t=pref('theme','auto'),a=pref('accent','lavender');
  if(t==='auto')r.removeAttribute('data-theme');else r.setAttribute('data-theme',t);
  if(a==='lavender')r.removeAttribute('data-accent');else r.setAttribute('data-accent',a);
  const meta=document.querySelector('meta[name=theme-color]');
  if(meta)meta.content=getComputedStyle(r).getPropertyValue('--bg').trim()||meta.content;
}
function paintMenu(){
  const th=pref('theme','auto'),a=pref('accent','lavender'),linked=wasSynced||hasToken();
  $('#menu').innerHTML=`
  <div class="mn-sec"><div class="mn-lbl">${tx('Theme')}</div><div class="seg">${Object.keys(THEME_LABEL).map(k=>`<button data-set="theme" data-v="${k}" class="${th===k?'on':''}" aria-pressed="${th===k}">${tx(THEME_LABEL[k])}</button>`).join('')}</div></div>
  <div class="mn-sec"><div class="mn-lbl">${tx('Colour')}</div><div class="sw">${Object.entries(ACCENTS).map(([k,c])=>`<button data-set="accent" data-v="${k}" style="background:${c}" aria-label="${tx(k)}" title="${tx(k)}" aria-pressed="${a===k}"></button>`).join('')}</div></div>
  <div class="mn-sec"><div class="mn-lbl">Google Drive</div><p class="mn-txt">${hasToken()?tx('Connected.'):linked?tx('Signed in before. Reconnect to keep syncing.'):tx('Not connected. Sync your data across devices.')}</p>${hasToken()?`<button class="pri" data-set="sync">${tx('Sync now')}</button>`:`<button class="pri" data-set="connect">${linked?tx('Reconnect Google account'):tx('Connect Google account')}</button>`}<p class="mn-note" id="syncmsg">${esc(syncMsg)}</p>${linked?`<button data-set="disconnect">${tx('Disconnect Google account')}</button><p class="mn-note">${tx('Signs this device out and revokes access while the session is active. To remove it completely, use the permissions page of your Google Account.')}</p>`:''}</div>
  <div class="mn-sec"><div class="mn-lbl">${tx('Language')}</div><button data-set="lang" class="langbtn">${FLAGS[lang]} ${LANGS[lang]}</button></div>
  <div class="mn-sec"><div class="mn-lbl">${tx('Data')}</div><button data-set="export">${tx('Export backup')}</button><button data-set="import">${tx('Import backup')}</button><button class="del" data-set="wipe">${tx('Delete all data…')}</button><p class="mn-note"><a href="privacy.html" target="_blank" rel="noopener">${tx('Privacy policy')}</a></p></div>`;
}
function disconnectGoogle(){
  if(token&&window.google&&google.accounts)google.accounts.oauth2.revoke(token,()=>{});
  token=null;tokenExp=0;tokenClient=null;wasSynced=false;sessionSynced=false;
  try{localStorage.removeItem('plan.sync')}catch(e){}
  setSync(tx('Disconnected from Google'));render();
}
function confirmWipe(){
  const linked=wasSynced||hasToken();
  $('#dlg').innerHTML=dlgForm(tx('Delete all data?'),`<p class="dtext">${tx('Every task, goal and note on this device will be permanently removed. This can’t be undone.')}</p>
  ${linked?`<label class="chk"><input type="checkbox" id="wd"><span>${tx('Also delete the synced copy in Google Drive. Otherwise your next sync would bring everything back.')}</span></label>`:''}<p class="hint bad" id="werr" hidden></p>`,`<span></span><button type="button" id="cx">${tx('Cancel')}</button><button type="button" class="pri danger" id="ok">${tx('Delete everything')}</button>`);
  $('#dlg').showModal();
  $('#cx').onclick=()=>$('#dlg').close();
  $('#ok').onclick=async()=>{
    const drv=!!($('#wd')&&$('#wd').checked);
    $('#ok').disabled=true;
    if(drv){
      try{const id=await findFile();if(id)await drive('drive/v3/files/'+id,{method:'DELETE'})}
      catch(e){$('#werr').textContent=tx('Could not delete the Drive copy ({0}). Nothing was deleted.',e.message);$('#werr').hidden=false;$('#ok').disabled=false;return}
    }
    db.tasks=[];db.goals=[];db.notes=[];save(true);render();$('#dlg').close();
  };
}
const cog=$('#settings'),menu=$('#menu');
const mback=document.createElement('div');mback.id='menuback';mback.hidden=true;document.body.append(mback,menu);
function placeMenu(){const r=cog.getBoundingClientRect();menu.style.top=r.bottom+6+'px';menu.style.right=Math.max(8,innerWidth-r.right)+'px';menu.style.maxHeight=`calc(100dvh - ${r.bottom+6}px - .8rem)`}
function openMenu(o){menu.hidden=!o;mback.hidden=!o;cog.setAttribute('aria-expanded',String(o));if(o){paintMenu();placeMenu()}}
addEventListener('resize',()=>{if(!menu.hidden)placeMenu()});
cog.onclick=()=>openMenu(menu.hidden);
document.addEventListener('click',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!cog.contains(e.target))openMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){openMenu(false);cog.focus()}});
menu.onclick=e=>{
  const b=e.target.closest('[data-set]');if(!b)return;
  const k=b.dataset.set;
  if(k==='theme'||k==='accent'){setPref(k,b.dataset.v);applyAppearance();paintMenu()}
  else if(k==='sync'){b.disabled=true;syncNow().finally(()=>{if(!menu.hidden)paintMenu()})}
  else if(k==='export')download('plan-backup-'+today()+'.json',JSON.stringify(db,null,1),'application/json');
  else if(k==='import'){openMenu(false);$('#imp').click()}
  else if(k==='connect'){b.disabled=true;syncNow().finally(()=>{if(!menu.hidden)paintMenu()})}
  else if(k==='disconnect'){disconnectGoogle();paintMenu()}
  else if(k==='lang'){openMenu(false);openLanguage()}
  else if(k==='wipe'){openMenu(false);confirmWipe()}
};
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyAppearance);
applyAppearance();
/* Language picker: choose a language, then confirm (avoids accidental taps); the page reloads in the new language */
function openLanguage(){
  const dlg=$('#dlg');let pick=lang;
  const paint=()=>{dlg.innerHTML=dlgForm(esc(tx('Language')),`<p class="dtext">${tx('Choose the language of the app.')}</p><div class="langs" role="radiogroup">${Object.entries(LANGS).map(([c,n])=>`<button type="button" role="radio" class="lang${c===pick?' on':''}" data-lang="${c}" aria-checked="${c===pick}"><span><i class="flag">${FLAGS[c]}</i>${n}</span>${c===lang?`<em>${tx('Current')}</em>`:''}</button>`).join('')}</div>`,`<span></span><button type="button" id="cx">${tx('Cancel')}</button><button type="button" class="pri" id="ok" ${pick===lang?'disabled':''}>${tx('Confirm')}</button>`);
    $('#cx').onclick=()=>dlg.close();
    $('#ok').onclick=()=>{setPref('lang',pick);location.reload()};
    dlg.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>{pick=b.dataset.lang;paint()});
  };
  paint();dlg.showModal();
}
