/* Stacked status bar */
function stack(c){const n=c.ontime+c.late+c.missed+c.open;if(!n)return'<div class="bar"></div>';
  return'<div class="bar">'+['ontime','late','missed','open'].map(k=>c[k]?`<i class="c-${k}" style="width:${c[k]/n*100}%" title="${k}: ${c[k]}"></i>`:'').join('')+'</div>'}
