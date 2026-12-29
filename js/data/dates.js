/* Date helpers. Dates are plain YYYY-MM-DD strings. */
const pad=n=>String(n).padStart(2,'0');
const dnum=s=>{const[a,b,c]=s.split('-');return Date.UTC(+a,+b-1,+c)/864e5};
const fromNum=n=>{const d=new Date(n*864e5);return d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate())};
const today=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const addDays=(s,n)=>fromNum(dnum(s)+n);
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const fmt=(s,year)=>{const[a,b,c]=s.split('-');return new Date(+a,+b-1,+c).toLocaleDateString(lang,year?{day:'numeric',month:'short',year:'numeric'}:{day:'numeric',month:'short'})};
const fmtY=s=>fmt(s,true);
const within=(a,b)=>d=>!!d&&d>=a&&d<=b;
