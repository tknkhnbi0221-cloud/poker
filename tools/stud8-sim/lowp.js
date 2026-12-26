// P(7 cards contain 5 distinct ranks among A..8); exact for random 7, MC for conditional starts
const rnd=k=>Math.floor(Math.random()*k);
function hasLow(cs){const s=new Set(cs.filter(r=>r<=8));return s.size>=5}
function deck(rm){const d=[];const c=new Array(14).fill(4);for(const r of rm)c[r]--;for(let r=1;r<=13;r++)for(let m=0;m<c[r];m++)d.push(r);return d}
function mc(start,T=1e6){const d=deck(start);let n=0;const need=7-start.length;for(let t=0;t<T;t++){for(let m=0;m<need;m++){const z=m+rnd(d.length-m),x=d[m];d[m]=d[z];d[z]=x}if(hasLow(start.concat(d.slice(0,need))))n++}return n/T}
const cases={'ランダム7枚':[], 'A-2-3':[1,2,3],'A-4-7':[1,4,7],'2-6-8':[2,6,8],'A-2-K':[1,2,13],'4枚 A-2-3-5(4th)':[1,2,3,5],'A-2-3-K(4th)':[1,2,3,13],'5枚 A-2-3-5-K(5th)':[1,2,3,5,13],'A-2-3-K-Q(5th)':[1,2,3,13,12],'6枚 A-2-3-5-K-Q(6th)':[1,2,3,5,13,12]};
for(const [k,v] of Object.entries(cases))console.log(k.padEnd(22),(mc(v)*100).toFixed(1)+'%');
// at least one of N random players (no conditioning, ignores folds) makes low
for(const N of [2,3,4,7]){let n=0;const T=3e5;const d=deck([]);for(let t=0;t<T;t++){for(let m=0;m<7*N;m++){const z=m+rnd(d.length-m),x=d[m];d[m]=d[z];d[z]=x}let ok=false;for(let p=0;p<N;p++)if(hasLow(d.slice(7*p,7*p+7)))ok=true;if(ok)n++}console.log(`${N}人のうち誰かがロー`,(n/T*100).toFixed(1)+'%')}
