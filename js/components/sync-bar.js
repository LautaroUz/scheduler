/* Sync banner and footer */
function syncBanner(){
  return wasSynced&&!sessionSynced?'<div class="banner"><span>Not synced since you opened the app.</span><button class="pri" data-act="sync">Sync now</button></div>':'';
}
function syncFooter(){
  return`<footer><button class="pri" data-act="sync">Sync with Drive</button><button data-act="export">Export backup</button><button data-act="import">Import backup</button><span id="syncmsg">${esc(syncMsg)}</span></footer>`;
}
