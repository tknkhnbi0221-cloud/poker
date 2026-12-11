const {equity}=require('./razzsim.js');
const low8=a=>new Set(a).size===3&&Math.max(...a)<=8;
const out={};
for(let a=1;a<=13;a++)for(let b=a;b<=13;b++)for(let c=b;c<=13;c++){
  const k=[c,b,a].map(x=>x.toString(16)).join('');
  out[k]=Math.round(equity([a,b,c],{rangeFilter:low8,trials:10000})*1000)/10;
}
require('fs').writeFileSync('table.json',JSON.stringify(out));
console.log(Object.keys(out).length, out['321'],out['876'],out['d21'],out['211'],out['ddd']);
