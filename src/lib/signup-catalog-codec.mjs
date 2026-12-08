// Lossless, versioned encoding of the JSON checkout catalog; no additional HTTP request.
const providerKeys=['slug','name','logo','plans'];
const planKeys=['name','speed','uploadSpeed','price','regularPrice','contract','dataCap','features','priceNote','priceScope','speedEvidence'];
function pack(obj,keys,transform=(k,v)=>v){
 let mask=0;const values=[];
 for(const k of Object.keys(obj))if(obj[k]!==undefined&&!keys.includes(k))throw Error('Unexpected checkout catalog field: '+k);
 keys.forEach((k,i)=>{if(Object.hasOwn(obj,k)&&obj[k]!==undefined){mask|=1<<i;values.push(transform(k,obj[k]));}});
 return [mask,...values];
}
function unpack(row,keys,transform=(k,v)=>v){
 if(!Array.isArray(row)||!Number.isInteger(row[0])||row[0]<0||row[0]>=(1<<keys.length))throw Error('Invalid checkout catalog record');
 const out={};let j=1;
 keys.forEach((k,i)=>{if(row[0]&(1<<i)){if(j>=row.length)throw Error('Truncated checkout catalog');out[k]=transform(k,row[j++]);}});
 if(j!==row.length)throw Error('Unexpected checkout catalog values');
 return out;
}
export function packSignupCatalog(catalog){
 return [1,...catalog.map(p=>pack(p,providerKeys,(k,v)=>k==='plans'?v.map(o=>pack(o,planKeys)):v))];
}
export function unpackSignupCatalog(encoded){
 if(!Array.isArray(encoded))throw Error('Invalid checkout catalog');
 if(encoded.length===0)return [];
 if(encoded[0]!==1)throw Error('Unsupported checkout catalog encoding');
 return encoded.slice(1).map(p=>unpack(p,providerKeys,(k,v)=>k==='plans'?v.map(o=>unpack(o,planKeys)):v));
}
