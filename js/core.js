const KEY='plan.v1',$=s=>document.querySelector(s);
function load(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.tasks&&d.goals){d.notes=d.notes||[];return d}}catch(e){}return{tasks:[],goals:[],notes:[]}}
function load(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.tasks&&d.goals)return d}catch(e){}return{tasks:[],goals:[]}}
function save(quiet){try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){alert('Could not save: browser storage is unavailable.')}if(!quiet)schedSync()}
const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36);
const now=()=>new Date().toISOString();
const pad=n=>String(n).padStart(2,'0');
const dnum=s=>{const[a,b,c]=s.split('-');return Date.UTC(+a,+b-1,+c)/864e5};
const fromNum=n=>{const d=new Date(n*864e5);return d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate())};
const today=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const addDays=(s,n)=>fromNum(dnum(s)+n);
const fmt=s=>{const[a,b,c]=s.split('-');return new Date(+a,+b-1,+c).toLocaleDateString(undefined,{day:'numeric',month:'short'})};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const live=a=>a.filter(x=>!x.deleted);
const goalOf=id=>db.goals.find(g=>g.id===id&&!g.deleted);
const head=(t,btn)=>`<div class="head"><h1>${t}</h1>${btn||''}</div>`;
const pr=t=>t.priority||'normal',PR={high:2,normal:1,low:0};
const notesOf=id=>live(db.notes).filter(n=>n.taskId===id).sort((a,b)=>b.date.localeCompare(a.date)||(b.updatedAt||'').localeCompare(a.updatedAt||''));
const fmtY=s=>{const[a,b,c]=s.split('-');return new Date(+a,+b-1,+c).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})};
const noteLine=n=>`<div class="nl"><span class="dl">${fmtY(n.date)}</span> <span class="tag">${n.kind==='needs'?'needed':'progress'}</span><div class="nt">${esc(n.text)}</div></div>`;
