const {equity}=require('./razzsim.js');
const low8=a=>new Set(a).size===3&&Math.max(...a)<=8;
const T=40000;
const tests=[['A-3-6',[1,3,6],[2,4,5,7,8,2,4]],['3-5-7',[3,5,7],[1,2,4,6,8,1,2]],['2-5-8',[2,5,8],[1,3,4,6,7,1,3]]];
for(const [n,h,need] of tests){
  let line=n+' dead needed: ';
  for(let k=0;k<=6;k+=1)line+=k+':'+(equity(h,{rangeFilter:low8,dead:need.slice(0,k),trials:T})*100).toFixed(1)+' ';
  console.log(line);
  let l2=n+' duplicates (own ranks exposed): ';
  const dup=[h[0],h[1],h[2],h[0],h[1],h[2]];
  for(let k=0;k<=6;k+=2)l2+=k+':'+(equity(h,{rangeFilter:low8,dead:dup.slice(0,k),trials:T})*100).toFixed(1)+' ';
  console.log(l2);
  let l3=n+' high cards exposed (9-K): ';
  const hi=[9,10,11,12,13,13];
  for(let k=0;k<=6;k+=2)l3+=k+':'+(equity(h,{rangeFilter:low8,dead:hi.slice(0,k),trials:T})*100).toFixed(1)+' ';
  console.log(l3);
}
// Krieger example: 7-5-A vs 4-2-5 with duplicates of hero's ranks exposed
for(let k=0;k<=3;k++){const dup=[7,5,1].slice(0,k);console.log('7-5-A vs 2-4-5, hero duplicates exposed',k,(equity([1,5,7],{vill:[2,4,5],dead:dup,trials:T})*100).toFixed(1))}
// bring-in defense: K up with two small downs vs completer range
const R=[[1,2,13],[2,4,13],[3,5,13],[1,6,13],[4,7,13]];
for(const h of R)console.log('bring-in',h.join('-'),'vs low8',(equity(h,{rangeFilter:low8,trials:T})*100).toFixed(1),' vs any',(equity(h,{trials:T})*100).toFixed(1));
// steal range: completer range any hand with low door -- equity of 8-7-6 vs random
