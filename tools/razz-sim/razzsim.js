// Razz (A-5) Monte Carlo. Cards: rank 1..13 (A=1), suit irrelevant -> deck as 4 copies of each rank.
function key(rs){ // rs: array of 7 ranks; lower key = better low
  const c=new Array(14).fill(0); for(const r of rs)c[r]++;
  const d=[];for(let r=1;r<=13;r++)if(c[r])d.push(r);
  if(d.length>=5){const h=d.slice(0,5);return ((h[4]*14+h[3])*14+h[2])*14*14+h[1]*14+h[0];}
  // pairs needed: category by number of extra cards
  const need=5-d.length; let pairs=[];for(let r=1;r<=13;r++)for(let k=1;k<c[r];k++)pairs.push(r);
  pairs=pairs.slice(0,need);
  const all=[...d,...pairs].sort((a,b)=>b-a);
  let v=0;for(const x of all)v=v*14+x;
  return need*1e7+v;
}
function makeDeck(removed){const d=[];for(let r=1;r<=13;r++)for(let k=0;k<4;k++)d.push(r);for(const r of removed){const i=d.indexOf(r);if(i<0)throw 'rm '+r;d.splice(i,1)}return d}
function rnd(n){return Math.floor(Math.random()*n)}
// equity of hero 3 cards vs villain drawn from rangeFn, extra removed cards (dead), heads-up to showdown
function equity(hero,{vill=null,rangeFilter=null,dead=[],trials=40000}={}){
  let win=0,tie=0;const base=makeDeck([...hero,...dead,...(vill||[])]);
  for(let t=0;t<trials;t++){
    const d=base.slice();const draw=()=>d.splice(rnd(d.length),1)[0];
    let v=vill;
    if(!v){for(;;){const a=[draw(),draw(),draw()];if(!rangeFilter||rangeFilter(a)){v=a;break}d.push(...a)}}
    const h=[...hero,draw(),draw(),draw(),draw()],w=[...v,draw(),draw(),draw(),draw()];
    const kh=key(h),kv=key(w);if(kh<kv)win++;else if(kh===kv)tie++;
  }
  return (win+tie/2)/trials;
}
module.exports={equity,key};
if(require.main===module){
  const R=['','A','2','3','4','5','6','7','8','9','T','J','Q','K'];
  const nm=h=>h.slice().sort((a,b)=>b-a).map(r=>R[r]).join('-');
  const low8=a=>new Set(a).size===3&&Math.max(...a)<=8;
  // sanity checks vs published numbers
  console.log('A23 vs 678',equity([1,2,3],{vill:[6,7,8]}).toFixed(3),'(pub 0.596)');
  console.log('A2K vs 678',equity([1,2,13],{vill:[6,7,8]}).toFixed(3),'(pub 0.326)');
  console.log('456 vs A23',equity([4,5,6],{vill:[1,2,3]}).toFixed(3),'(pub ~0.45)');
  console.log('A26 vs 456',equity([1,2,6],{vill:[4,5,6]}).toFixed(3),'(pub 0.53)');
  const hands=[];
  for(let a=1;a<=11;a++)for(let b=a+1;b<=11;b++)for(let c=b+1;c<=11;c++)hands.push([a,b,c]);
  hands.push([1,2,13],[1,1,2],[2,2,3],[1,2,2]);
  const rows=hands.map(h=>({h:nm(h),any:equity(h,{trials:12000}),vs8:equity(h,{rangeFilter:low8,trials:12000})}));
  rows.sort((x,y)=>y.vs8-x.vs8);
  require('fs').writeFileSync('equity.json',JSON.stringify(rows));
  rows.forEach((r,i)=>console.log(String(i+1).padStart(3),r.h.padEnd(8),(r.any*100).toFixed(1).padStart(5),(r.vs8*100).toFixed(1).padStart(5)));
}
