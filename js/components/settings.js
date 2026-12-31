/* Settings: cogwheel menu with theme, accent colour, language, Google Drive sync, app updates, backups and data deletion */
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
  const fa=document.activeElement,fk=fa&&fa.closest&&fa.closest('#menu')&&fa.dataset&&fa.dataset.set?`[data-set="${fa.dataset.set}"]${fa.dataset.v?`[data-v="${fa.dataset.v}"]`:''}`:null;
  setTimeout(()=>{if(fk){const n=$('#menu').querySelector(fk);if(n&&!n.disabled)n.focus()}});
  const th=pref('theme','auto'),a=pref('accent','lavender'),linked=wasSynced||hasSession();
  $('#menu').innerHTML=`
  <div class="mn-sec"><div class="mn-lbl">${tx('Theme')}</div><div class="seg">${Object.keys(THEME_LABEL).map(k=>`<button data-set="theme" data-v="${k}" class="${th===k?'on':''}" aria-pressed="${th===k}">${tx(THEME_LABEL[k])}</button>`).join('')}</div></div>
  <div class="mn-sec"><div class="mn-lbl">${tx('Colour')}</div><div class="sw">${Object.entries(ACCENTS).map(([k,c])=>`<button data-set="accent" data-v="${k}" style="background:${c}" aria-label="${tx(k)}" title="${tx(k)}" aria-pressed="${a===k}"></button>`).join('')}</div></div>
  <div class="mn-sec"><div class="mn-lbl">Google Drive</div><p class="mn-txt">${hasSession()?tx('Connected.'):linked?tx('Signed in before. Reconnect to keep syncing.'):tx('Not connected. Sync your data across devices.')}</p>${hasSession()?`<button class="pri" data-set="sync">${tx('Sync now')}</button>`:`<button class="pri" data-set="connect">${linked?tx('Reconnect Google account'):tx('Connect Google account')}</button>`}<p class="mn-stat ${syncKind}" role="status"><i></i><span id="syncmsg">${esc(syncMsg)}</span></p>${linked?`<button data-set="disconnect">${tx('Disconnect Google account')}</button><p class="mn-note">${tx('Signs out of Google on this device only. Your synced data stays in Drive and your other devices stay connected.')}</p>`:''}</div>
  <div class="mn-sec"><div class="mn-lbl">${tx('Language')}</div><button data-set="lang" class="langbtn">${FLAGS[lang]} ${LANGS[lang]}</button></div>
  <div class="mn-sec"><div class="mn-lbl">${tx('Data')}</div><button data-set="export">${tx('Export backup')}</button><button data-set="import">${tx('Import backup')}</button><button class="del" data-set="wipe">${tx('Delete all data…')}</button><p class="mn-note"><a href="whatsnew.html" target="_blank" rel="noopener">${tx('What’s new')}</a> · <a href="privacy.html" target="_blank" rel="noopener">${tx('Privacy policy')}</a></p></div>
  <div class="mn-sec"><div class="mn-lbl">${tx('App')}</div>${swWait?`<p class="mn-txt">${tx('A new version is available')}</p><button class="pri" data-set="update">${tx('Update now')}</button>`:`<button data-set="checkupd">${tx('Check for updates')}</button>`}</div>`;
}
function disconnectGoogle(){
  logoutGoogle();wasSynced=false;sessionSynced=false;
  try{localStorage.removeItem('plan.sync')}catch(e){}
  setSync(tx('Disconnected from Google'));render();
}
function confirmWipe(){
  const linked=wasSynced||hasSession();
  $('#dlg').innerHTML=dlgForm(tx('Delete all data?'),`<p class="dtext">${tx('Every task, goal and note on this device will be permanently removed. This can’t be undone.')}</p>
  ${linked?`<label class="chk"><input type="checkbox" id="wd"><span>${tx('Also delete the synced copy in Google Drive. Otherwise your next sync would bring everything back.')}</span></label><label class="chk"><input type="checkbox" id="wc"><span>${tx('Also clear the data on your other devices the next time they sync. This keeps the Drive copy (it carries the deletion), so it can’t be combined with deleting it.')}</span></label><label class="chk"><input type="checkbox" id="wa"><span>${tx('Also sign out all your devices. This revokes the app’s access to your Drive everywhere.')}</span></label>`:''}<p class="hint" id="wnote" hidden>${tx('Your other devices will be signed out before they can receive the deletion. They keep their data until you reconnect them; the deletion arrives when they next sync.')}</p><p class="hint bad" id="werr" hidden></p>`,`<span></span><button type="button" id="cx">${tx('Cancel')}</button><button type="button" class="pri danger" id="ok">${tx('Delete everything')}</button>`);
  $('#dlg').showModal();
  $('#cx').onclick=()=>$('#dlg').close();
  if($('#wd'))for(const[a,b]of[['#wd','#wc'],['#wc','#wd']])$(a).onchange=()=>{if($(a).checked){$(b).checked=false}$(b).disabled=$(a).checked};
  if($('#wc')){const note=()=>{$('#wnote').hidden=!($('#wc').checked&&$('#wa').checked)};for(const s of['#wc','#wa','#wd'])$(s).addEventListener('change',note)}
  const run=async()=>{
    const drv=!!($('#wd')&&$('#wd').checked),clr=!!($('#wc')&&$('#wc').checked);
    $('#ok').disabled=true;
    if(clr){
      /* Deletion travels as blank "deleted" records, which win the merge on every other device */
      const fail=m=>{$('#werr').textContent=m;$('#werr').hidden=false;$('#ok').disabled=false};
      await syncNow();if(syncKind==='bad')return fail(tx('Could not sync first ({0}). Nothing was deleted.',syncMsg));
      const snap=JSON.stringify(db),tomb=a=>a.map(x=>({id:x.id,deleted:true,updatedAt:now()}));
      db.tasks=tomb(db.tasks);db.goals=tomb(db.goals);db.notes=tomb(db.notes);save(true);
      await syncNow();
      if(syncKind==='bad'){db=JSON.parse(snap);save(true);return fail(tx('Could not upload the deletion ({0}). Nothing was deleted.',syncMsg))}
    }
    if(drv){
      try{const id=await findFile();if(id)await drive('drive/v3/files/'+id,{method:'DELETE'})}
      catch(e){$('#werr').textContent=tx('Could not delete the Drive copy ({0}). Nothing was deleted.',e.message);$('#werr').hidden=false;$('#ok').disabled=false;return}
    }
    if($('#wa')&&$('#wa').checked){await logoutGoogle(true);wasSynced=false;sessionSynced=false;try{localStorage.removeItem('plan.sync');localStorage.removeItem('plan.lastsync')}catch(e){}setSync(tx('Disconnected from Google'))}
    if(!clr){db.tasks=[];db.goals=[];db.notes=[]}
    save(true);render();$('#dlg').close();
  };
  /* Deleting with Drive involved takes a while: show the loading pop-up */
  $('#ok').onclick=async()=>{
    const net=!!($('#wd')&&($('#wd').checked||$('#wc').checked||$('#wa').checked)),end=net?busy(tx('Deleting your data…')):()=>{};
    try{await run()}finally{end()}
  };
}
const cog=$('#settings'),menu=$('#menu');
const mback=document.createElement('div');mback.id='menuback';mback.hidden=true;document.body.append(mback,menu);
function placeMenu(){const r=cog.getBoundingClientRect();menu.style.top=r.bottom+6+'px';menu.style.right=Math.max(8,innerWidth-r.right)+'px';menu.style.maxHeight=`calc(100dvh - ${r.bottom+6}px - .8rem)`}
function openMenu(o){menu.hidden=!o;mback.hidden=!o;cog.setAttribute('aria-expanded',String(o));if(o){paintMenu();placeMenu();const f=menu.querySelector('button:not([disabled])');if(f)f.focus()}}
addEventListener('resize',()=>{if(!menu.hidden)placeMenu()});
cog.onclick=()=>openMenu(menu.hidden);
document.addEventListener('click',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!cog.contains(e.target))openMenu(false)});
document.addEventListener('keydown',e=>{
  if(menu.hidden)return;
  if(e.key==='Escape'){openMenu(false);cog.focus()}
  else if(e.key==='Tab'){const f=[...menu.querySelectorAll('button:not([disabled]),a[href]')];if(!f.length)return;const a=document.activeElement;
    if(!menu.contains(a)){e.preventDefault();f[0].focus()}
    else if(e.shiftKey&&a===f[0]){e.preventDefault();f[f.length-1].focus()}
    else if(!e.shiftKey&&a===f[f.length-1]){e.preventDefault();f[0].focus()}}
});
menu.onclick=e=>{
  const b=e.target.closest('[data-set]');if(!b)return;
  const k=b.dataset.set;
  if(k==='theme'||k==='accent'){setPref(k,b.dataset.v);applyAppearance();paintMenu()}
  else if(k==='sync'){b.disabled=true;const end=busy(tx('Syncing…'));syncNow().finally(()=>{end();if(!menu.hidden)paintMenu()})}
  else if(k==='export')download('plan-backup-'+today()+'.json',JSON.stringify(db,null,1),'application/json');
  else if(k==='import'){openMenu(false);$('#imp').click()}
  else if(k==='connect'){b.disabled=true;const end=busy(tx('Opening Google…'));login().catch(e=>{end();b.disabled=false;toast(e.message)})}
  else if(k==='disconnect'){disconnectGoogle();paintMenu()}
  else if(k==='lang'){openMenu(false);openLanguage()}
  else if(k==='update')applyUpdate();
  else if(k==='checkupd'){b.disabled=true;const end=busy(tx('Checking for updates…'));checkUpdate().finally(()=>{end();if(!menu.hidden)paintMenu()})}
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
