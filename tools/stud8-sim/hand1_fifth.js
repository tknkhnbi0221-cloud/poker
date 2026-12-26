// 2026-12-26 hand 1, 5th street: 3-way pot share (showdown, no folds). node tools/stud8-sim/hand1_fifth.js
const {hi,lo}=require('./eq8.js');
const rnd=k=>Math.floor(Math.random()*k);
// suits arbitrary but distinct; hero 2-5-6 two suited variant ignored (flush irrelevant mostly)
const H=[[6,0],[2,1],[5,2],[4,3],[2,2]], F=[[7,1],[2,0],[10,0],[8,1],[6,2]], Mknown=[[13,0],[13,1]];
// M unknown: 2 downs + 1 upcard (4th). Case A: random. Case B: M's downs are 8-8 (showdown), x random.
function run(Mfixed,T=300000){let sh=[0,0,0];
 for(let t=0;t<T;t++){const used=[...H,...F,...Mknown,...Mfixed];const d=[];for(let r=1;r<=13;r++)for(let s=0;s<4;s++)if(!used.some(c=>c[0]===r&&c[1]===s))d.push([r,s]);
  for(let m=0;m<9;m++){const z=m+rnd(d.length-m),x=d[m];d[m]=d[z];d[z]=x}let p=0;
  const M=[...Mknown,...Mfixed];while(M.length<5)M.push(d[p++]);
  const hands=[H.concat(d.slice(p,p+2)),F.concat(d.slice(p+2,p+4)),M.concat(d.slice(p+4,p+6))];
  const his=hands.map(hi),los=hands.map(lo);const mh=Math.max(...his),ml=Math.min(...los);
  const hw=[0,1,2].filter(i=>his[i]===mh);
  if(ml===Infinity){hw.forEach(i=>sh[i]+=1/hw.length)}else{const lw=[0,1,2].filter(i=>los[i]===ml);hw.forEach(i=>sh[i]+=.5/hw.length);lw.forEach(i=>sh[i]+=.5/lw.length)}}
 return sh.map(x=>(x/T*100).toFixed(1)+'%')}
console.log('Mの伏せ札・4th不明     Hero/F/M',run([]).join(' '));
console.log('Mの伏せ札に8-8         Hero/F/M',run([[8,2],[8,3]]).join(' '));
// Hero's view: F's hole cards unknown too
function runHeroView(T=300000){let sh=[0,0,0];const Fup=[[10,0],[8,1],[6,2]];
 for(let t=0;t<T;t++){const used=[...H,...Fup,...Mknown];const d=[];for(let r=1;r<=13;r++)for(let s=0;s<4;s++)if(!used.some(c=>c[0]===r&&c[1]===s))d.push([r,s]);
  for(let m=0;m<11;m++){const z=m+rnd(d.length-m),x=d[m];d[m]=d[z];d[z]=x}
  const hands=[H.concat(d.slice(0,2)),Fup.concat(d.slice(2,6)),Mknown.concat(d.slice(6,11))];
  const his=hands.map(hi),los=hands.map(lo);const mh=Math.max(...his),ml=Math.min(...los);const hw=[0,1,2].filter(i=>his[i]===mh);
  if(ml===Infinity)hw.forEach(i=>sh[i]+=1/hw.length);else{const lw=[0,1,2].filter(i=>los[i]===ml);hw.forEach(i=>sh[i]+=.5/hw.length);lw.forEach(i=>sh[i]+=.5/lw.length)}}
 return sh.map(x=>(x/T*100).toFixed(1)+'%')}
console.log('Heroから見た(Fも伏せ札ランダム) Hero/F/M',runHeroView().join(' '));
