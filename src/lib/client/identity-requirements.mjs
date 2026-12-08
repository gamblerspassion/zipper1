/** A service request is not a completed provider order. Require the original identity field only for the specified provider families. */
export function requiresProviderSsn(slug){
 const v=String(slug??'').trim().toLowerCase().replace(/&/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 return /^(?:verizon|fios|kinetic|windstream|spectrum|charter|att|at-t|t-?mobile-(?:5g|home-internet))(?:-|$)/.test(v);
}
export function isAdultDob(value,now=new Date()){
 const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value??''));
 if(!m)return false;
 const y=+m[1],month=+m[2],day=+m[3],d=new Date(y,month-1,day);
 if(y<1900||d.getFullYear()!==y||d.getMonth()!==month-1||d.getDate()!==day)return false;
 const cutoff=new Date(now.getFullYear()-18,now.getMonth(),now.getDate());
 return d<=cutoff;
}
