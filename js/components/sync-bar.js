/* Sync banner */
function syncBanner(){
  return wasSynced&&!sessionSynced?'<div class="banner"><span>Not synced since you opened the app.</span><button class="pri" data-act="sync">Sync now</button></div>':'';
}
