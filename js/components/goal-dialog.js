/* Goal dialog */
function openGoal(id){
  const x=id?db.goals.find(g=>g.id===id):{title:'',year:new Date().getFullYear()};
  $('#dlg').innerHTML=`<form method="dialog" id="f"><h2 class="dlg-title">${id?'Edit goal':'New goal'}</h2>
  <label>Goal <span class="req" aria-hidden="true">*</span><input name="title" required value="${esc(x.title)}"></label>
  <label>Year <span class="req" aria-hidden="true">*</span><input type="number" name="year" min="2000" max="2100" required value="${x.year}"></label>
  <div class="btns">${id?'<button type="button" class="del" id="del">Delete</button>':''}<span></span><button type="button" id="cx">Cancel</button><button class="pri">Save goal</button></div></form>`;
  $('#dlg').showModal();
  $('#f').onsubmit=()=>{const d=Object.fromEntries(new FormData($('#f')));d.year=+d.year;
    if(id)Object.assign(x,d,{updatedAt:now()});else db.goals.push({id:uid(),...d,updatedAt:now()});
    save();render()};
  const snap=()=>JSON.stringify(Object.fromEntries(new FormData($('#f')))),base=snap();dlgDirty=()=>snap()!==base;
  $('#cx').onclick=closeDlg;
  if(id)$('#del').onclick=()=>askDelete('goal',[id],()=>openGoal(id));
}
