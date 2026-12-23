/* Google Drive sync */
const CLIENT_ID='33692043447-2bk5pel408flupmttknos4d90tphcavk.apps.googleusercontent.com';
const SCOPE='https://www.googleapis.com/auth/drive.appdata';
const FILE_NAME='plan-data.json';
const WORKER_URL='https://scheduler-auth.lautarouzeltinger.workers.dev'; // the relay in worker/worker.js (see README)
const REDIRECT_URI=location.origin+location.pathname.replace(/[^/]*$/,''); // must be an authorised redirect URI in Google Cloud
let sessionSynced=false;
let wasSynced=(()=>{try{return localStorage.getItem('plan.sync')==='1'}catch(e){return false}})();
let token=null,tokenExp=0,refreshing=null,syncing=false,syncTimer=null,syncMsg=tx('Not synced yet');
function setSync(m){syncMsg=m;const el=$('#syncmsg');if(el)el.textContent=m}
const getSession=()=>{try{return localStorage.getItem('plan.session')}catch(e){return null}};
const hasSession=()=>!!getSession();
const hasToken=()=>token&&Date.now()<tokenExp-60000;
const b64url=b=>btoa(String.fromCharCode(...b)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
const rnd=()=>b64url(crypto.getRandomValues(new Uint8Array(32)));
const callWorker=(path,body)=>fetch(WORKER_URL+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).catch(()=>{throw new Error(tx('Could not reach the sync service'))});
/* Login: sends the whole page to Google (code flow + PKCE); the Worker swaps the code for tokens and returns an encrypted session */
async function login(){
  const state=rnd(),verifier=rnd();
  localStorage.setItem('plan.login',JSON.stringify({state,verifier}));
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier));
  const u=new URL('https://accounts.google.com/o/oauth2/v2/auth');
  u.search=new URLSearchParams({client_id:CLIENT_ID,redirect_uri:REDIRECT_URI,response_type:'code',scope:SCOPE,access_type:'offline',prompt:'consent',state,code_challenge:b64url(new Uint8Array(digest)),code_challenge_method:'S256'});
  location.assign(u);
}
/* Call once at start-up: finishes a login if the page was just opened by Google's redirect */
async function finishLogin(){
  const p=new URLSearchParams(location.search);let pend=null;
  try{pend=JSON.parse(localStorage.getItem('plan.login')||'null')}catch(e){}
  if(!pend||!p.has('state'))return false;
  localStorage.removeItem('plan.login');history.replaceState(null,'',location.pathname+location.hash);
  if(p.get('state')!==pend.state)throw new Error(tx('Login state does not match'));
  if(p.get('error')==='access_denied')return false;
  if(p.has('error'))throw new Error(tx('Google login failed: {0}',p.get('error')));
  const r=await callWorker('/exchange',{code:p.get('code'),code_verifier:pend.verifier,redirect_uri:REDIRECT_URI}),d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(tx('Google login failed: {0}',d.error||r.status));
  localStorage.setItem('plan.session',d.session);setToken(d);return true;
}
function setToken(d){token=d.access_token;tokenExp=Date.now()+d.expires_in*1000}
async function renew(){
  const session=getSession();
  if(!session)throw new Error(tx('Not connected to Google'));
  const r=await callWorker('/refresh',{session});
  if(r.status===401){localStorage.removeItem('plan.session');throw new Error(tx('Google access expired or was revoked. Reconnect from the settings menu.'))}
  if(!r.ok)throw new Error(tx('Could not renew the Google token, try again later'));
  setToken(await r.json());return token;
}
function getToken(){
  if(hasToken())return Promise.resolve(token);
  return refreshing??=renew().finally(()=>{refreshing=null});
}
async function drive(path,opts={}){
  const t=await getToken();
  let r=await fetch('https://www.googleapis.com/'+path,{...opts,headers:{Authorization:'Bearer '+t,...(opts.headers||{})}});
  if(r.status===401){token=null;const t2=await getToken();r=await fetch('https://www.googleapis.com/'+path,{...opts,headers:{Authorization:'Bearer '+t2,...(opts.headers||{})}})}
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
  if(!hasSession())return;
  clearTimeout(syncTimer);
  syncTimer=setTimeout(syncNow,3000);
}
/* Start-up: finish a login that just came back from Google, then sync silently if connected */
async function startSync(){
  try{if(await finishLogin())toast(tx('Connected to Google Drive'))}catch(e){toast(e.message)}
  if(hasSession())syncNow();
}
async function logoutGoogle(){
  const session=getSession();
  localStorage.removeItem('plan.session');token=null;tokenExp=0;
  if(session)await callWorker('/logout',{session}).catch(()=>{});
}
