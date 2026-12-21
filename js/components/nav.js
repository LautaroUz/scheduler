/* Top navigation */
document.querySelector('nav').onclick=e=>{const b=e.target.closest('button[data-v]');if(b){view=b.dataset.v;render()}};
