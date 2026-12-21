/* ---- merge (used by import now, Drive sync later) ---- */
function mergeInto(local,remote){
  for(const k of['tasks','goals','notes']){
    local[k]=local[k]||[];
    const map=new Map(local[k].map(x=>[x.id,x]));
    for(const r of remote[k]||[]){const l=map.get(r.id);if(!l||(r.updatedAt||'')>(l.updatedAt||''))map.set(r.id,r)}
    local[k]=[...map.values()];
  }
  return local;
}

/* ---- Google Drive sync ---- */
const CLIENT_ID='33692043447-2bk5pel408flupmttknos4d90tphcavk.apps.googleusercontent.com';
const SCOPE='https://www.googleapis.com/auth/drive.appdata';
const FILE_NAME='plan-data.json';
let sessionSynced=false;
const wasSynced=(()=>{try{return localStorage.getItem('plan.sync')==='1'}catch(e){return false}})();
let token=null,tokenExp=0,tokenClient=null,pending=null,syncing=false,syncTimer=null,syncMsg='Not synced yet';
function setSync(m){syncMsg=m;const el=$('#syncmsg');if(el)el.textContent=m}
function hasToken(){return token&&Date.now()<tokenExp-60000}
function getToken(){
  return new Promise((res,rej)=>{
    if(hasToken())return res(token);
    if(!window.google||!google.accounts)return rej(new Error('Google script not loaded (offline?)'));
    if(!tokenClient)tokenClient=google.accounts.oauth2.initTokenClient({
      client_id:CLIENT_ID,scope:SCOPE,
      callback:r=>{const p=pending;pending=null;if(!p)return;
        if(r.error)p.rej(new Error(r.error));
        else{token=r.access_token;tokenExp=Date.now()+r.expires_in*1000;p.res(token)}},
      error_callback:e=>{const p=pending;pending=null;if(p)p.rej(new Error(e.type||'sign-in cancelled'))}
    });
    pending={res,rej};
    tokenClient.requestAccessToken({prompt:''});
  });
}
async function drive(path,opts={}){
  const t=await getToken();
  const r=await fetch('https://www.googleapis.com/'+path,{...opts,headers:{Authorization:'Bearer '+t,...(opts.headers||{})}});
  if(r.status===401)token=null;
  if(!r.ok)throw new Error('Drive error '+r.status);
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
  syncing=true;setSync('Syncing…');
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
    setSync('Synced at '+new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}));
  }catch(e){setSync('Sync failed: '+e.message)}
  finally{syncing=false}
}
function schedSync(){
  if(!hasToken())return;
  clearTimeout(syncTimer);
  syncTimer=setTimeout(syncNow,3000);
}
