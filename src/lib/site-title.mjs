// Preserve the complete search hook and avoid repeating an existing site-name suffix.
export function formatSiteTitle(title,siteName,noSuffix=false){
 const value=String(title).trim(),name=String(siteName).trim();
 if(noSuffix||value.toLowerCase()===name.toLowerCase())return value;
 const escaped=name.replace(/[.*+?^$${}()|[\]\\]/g,'\\$&');
 if(new RegExp('(?:^|[|—–:-]\\s*)'+escaped+'$','i').test(value))return value;
 // A title naming the site earlier in the same headline needs no second mention.
 if(value.toLowerCase().includes(name.toLowerCase()))return value;
 return value+' | '+name;
}
