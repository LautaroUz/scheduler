/* Start-up prompt: if you synced before but not yet in this session, ask once whether to sync now (Not now / clicking outside dismisses it) */
function syncPrompt(){
  if(!wasSynced||sessionSynced)return;
  dlg.innerHTML=dlgForm(tx('Sync with Google Drive?'),`<p class="dtext">${tx('You haven’t synced since you opened the app. Sync now to bring in changes from your other devices. You can also sync later from the settings menu.')}</p>`,`<span></span><button type="button" id="cx">${tx('Not now')}</button><button type="button" class="pri" id="ok">${tx('Sync now')}</button>`);
  dlg.showModal();
  $('#cx').onclick=()=>dlg.close();
  $('#ok').onclick=()=>{dlg.close();syncNow()};
}
