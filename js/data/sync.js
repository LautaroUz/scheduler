/* Google Drive sync */
const CLIENT_ID='33692043447-2bk5pel408flupmttknos4d90tphcavk.apps.googleusercontent.com';
const SCOPE='https://www.googleapis.com/auth/drive.appdata';
const FILE_NAME='plan-data.json';
let sessionSynced=false;
let wasSynced=(()=>{try{return localStorage.getItem('plan.sync')==='1'}catch(e){return false}})();
let token=null,tokenExp=0,tokenClient=null,pending=null,syncing=false,syncTimer=null,syncMsg=tx('Not synced yet');
function setSync(m){syncMsg=m;const el=$('#syncmsg');if(el)el.textContent=m}
function hasToken(){return token&&Date.now()<tokenExp-60000}
function getToken(){
  return new Promise((res,rej)=>{
    if(hasToken())return res(token);
    if(!window.google||!google.accounts)return rej(new Error(tx('Google script not loaded (offline?)')));
    if(!tokenClient)tokenClient=google.accounts.oauth2.initTokenClient({
      client_id:CLIENT_ID,scope:SCOPE,
      callback:r=>{const p=pending;pending=null;if(!p)return;
        if(r.error)p.rej(new Error(r.error));
        else{token=r.access_token;tokenExp=Date.now()+r.expires_in*1000;p.res(token)}},
      error_callback:e=>{const p=pending;pending=null;if(p)p.rej(new Error(e.type||tx('sign-in cancelled')))}
    });
    pending={res,rej};
    tokenClient.requestAccessToken({prompt:''});
  });
}
async function drive(path,opts={}){
  const t=await getToken();
  const r=await fetch('https://www.googleapis.com/'+path,{...opts,headers:{Authorization:'Bearer '+t,...(opts.headers||{})}});
  if(r.status===401)token=null;
  if(!r.ok)throw new Error(tx('Drive error {0}',r.status));
  return r;
}
async function findFile(){
  const q=encodeURIComponent("name='"+FILE_NAME+"'");
  const j=await(await drive(`drive/v3/files?spaces=appDataFolder&q=${q}&orderBy=createdTime&fields=files(id)`)).json();
  return j.files.length?j.files[0].id:null;
}
async function createFile(data){
  const b='plan'+uid();
  const body=`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({name:FILE_NAME,parents:['appDataFolder']})}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${JSON.stringify(data)}\r\n--${b}--`;
  await drive('upload/drive/v3/files?uploadType=multipart',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+b},body});
}
async function syncNow(){
  if(syncing)return;
  syncing=true;setSync(tx('Syncing…'));
  try{
    const id=await findFile();
    if(id){
      const remote=await(await drive(`drive/v3/files/${id}?alt=media`)).json();
      if(Array.isArray(remote.tasks)&&Array.isArray(remote.goals))db=mergeInto(db,remote);
    }
    save(true);
    if(id)await drive(`upload/drive/v3/files/${id}?uploadType=media`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(db)});
    else await createFile(db);
    sessionSynced=true;try{localStorage.setItem('plan.sync','1')}catch(e){}
    render();
    setSync(tx('Synced at {0}',new Date().toLocaleTimeString(lang,{hour:'2-digit',minute:'2-digit'})));
  }catch(e){setSync(tx('Sync failed: {0}',e.message))}
  finally{syncing=false}
}
function schedSync(){
  if(!hasToken())return;
  clearTimeout(syncTimer);
  syncTimer=setTimeout(syncNow,3000);
}
