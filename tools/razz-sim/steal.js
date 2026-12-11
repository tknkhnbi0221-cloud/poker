const {equity}=require('./razzsim.js');
// steal range: door card <=5 (third card), downs anything; we model as 'at least one card <=5'
const steal=a=>a.some(x=>x<=5);
const low7=a=>new Set(a).size===3&&Math.max(...a)<=7;
const hs=[[1,2,3],[2,4,7],[3,5,8],[6,7,8],[2,5,9],[1,3,10],[2,4,13],[1,1,3]];
for(const h of hs)console.log(h.join('-').padEnd(8),'vs steal',(equity(h,{rangeFilter:steal,trials:30000})*100).toFixed(1),' vs 3-to-7',(equity(h,{rangeFilter:low7,trials:30000})*100).toFixed(1));
