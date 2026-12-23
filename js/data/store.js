/* App state, local storage and basic queries */
const KEY='plan.v1';
let db=load(),view='tasks',sum={mode:'month',y:new Date().getFullYear(),m:new Date().getMonth()};
function load(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.tasks&&d.goals){d.notes=d.notes||[];return d}}catch(e){}return{tasks:[],goals:[],notes:[]}}
function save(quiet){try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){if(typeof toast==='function')toast(tx('Could not save: browser storage is unavailable.'));else alert(tx('Could not save: browser storage is unavailable.'))}if(!quiet)schedSync()}
const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36);
const now=()=>new Date().toISOString();
const live=a=>a.filter(x=>!x.deleted);
const goalOf=id=>db.goals.find(g=>g.id===id&&!g.deleted);
const pr=t=>t.priority||'normal',PR={high:2,normal:1,low:0};
const notesOf=id=>live(db.notes).filter(n=>n.taskId===id).sort((a,b)=>a.pos!=null&&b.pos!=null?a.pos-b.pos:b.date.localeCompare(a.date)||(b.updatedAt||'').localeCompare(a.updatedAt||''));
