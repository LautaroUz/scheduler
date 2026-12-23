/* Stacked status bar */
function stack(c){const n=c.ontime+c.late+c.missed+c.open;if(!n)return'<div class="bar"></div>';
  return'<div class="bar">'+['ontime','late','missed','open'].map(k=>c[k]?`<i class="c-${k}" style="width:${c[k]/n*100}%" title="${tx({ontime:'On time',late:'Done late',missed:'Missed',open:'Still open'}[k])}: ${c[k]}"></i>`:'').join('')+'</div>'}
/* One labelled status bar: label, bar, "done/total" */
function meterRow(label,k,total){return`<div class="mrow"><span>${esc(label)}</span>${stack(k)}<span>${k.ontime+k.late}/${total}</span></div>`}
