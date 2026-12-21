/* Shared UI helpers */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const head=(t,btn)=>`<div class="head"><h1>${t}</h1>${btn||''}</div>`;
const noteLine=n=>`<div class="nl"><span class="dl">${fmtY(n.date)}</span> <span class="tag">${n.kind==='needs'?'needed':'progress'}</span><div class="nt">${esc(n.text)}</div></div>`;
