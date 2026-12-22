/* Runs before first paint so the saved theme and accent never flash */
(function(){try{var r=document.documentElement,t=localStorage.getItem('plan.theme'),a=localStorage.getItem('plan.accent');if(t==='light'||t==='dark')r.setAttribute('data-theme',t);if(a&&a!=='lavender')r.setAttribute('data-accent',a)}catch(e){}})();
