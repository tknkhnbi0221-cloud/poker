// Stud/8 heads-up showdown equity (share of pot), no folding. cards [rank 1..13 (A=1), suit 0..3]
const rnd=k=>Math.floor(Math.random()*k);
function hi(cs){ // higher = better
  const R=cs.map(c=>c[0]===1?14:c[0]);const cnt={};for(const r of R)cnt[r]=(cnt[r]||0)+1;
  const bySuit=[[],[],[],[]];cs.forEach((c,i)=>bySuit[c[1]].push(R[i]));
  const st=rs=>{const s=new Set(rs);if(s.has(14))s.add(1);for(let t=14;t>=5;t--){let ok=true;for(let i=0;i<5;i++)if(!s.has(t-i)){ok=false;break}if(ok)return t}return 0};
  for(const s of bySuit)if(s.length>=5){const t=st(s);if(t)return 8e10+t}
  const g=Object.entries(cnt).map(([r,n])=>[n,+r]).sort((a,b)=>b[0]-a[0]||b[1]-a[1]);
  const kick=(ex,n)=>R.filter(r=>!ex.includes(r)).sort((a,b)=>b-a).filter((r,i,a)=>true).slice(0,n);
  const enc=(cat,arr)=>{let v=cat;for(const x of arr)v=v*15+x;for(let i=arr.length;i<5;i++)v=v*15;return v};
  if(g[0][0]===4)return enc(7,[g[0][1],...kick([g[0][1]],1)]);
  if(g[0][0]===3&&g[1]&&g[1][0]>=2)return enc(6,[g[0][1],g[1][1]]);
  for(const s of bySuit)if(s.length>=5)return enc(5,s.sort((a,b)=>b-a).slice(0,5));
  const t=st(R);if(t)return enc(4,[t]);
  if(g[0][0]===3)return enc(3,[g[0][1],...kick([g[0][1]],2)]);
  if(g[0][0]===2&&g[1][0]===2){const p=[g[0][1],g[1][1]];return enc(2,[...p,...kick(p,1)])}
  if(g[0][0]===2)return enc(1,[g[0][1],...kick([g[0][1]],3)]);
  return enc(0,kick([],5));
}
function lo(cs){ // lower better; Infinity if no 8-low
  const s=[...new Set(cs.map(c=>c[0]))].filter(r=>r<=8).sort((a,b)=>a-b);if(s.length<5)return Infinity;
  const h=s.slice(0,5);return (((h[4]*9+h[3])*9+h[2])*9+h[1])*9+h[0];
}
function eq(hero,vill,dead,T=200000){
  const used=hero.concat(vill,dead);const d=[];for(let r=1;r<=13;r++)for(let s=0;s<4;s++)if(!used.some(c=>c[0]===r&&c[1]===s))d.push([r,s]);
  let tot=0;for(let t=0;t<T;t++){for(let m=0;m<8;m++){const z=m+rnd(d.length-m),x=d[m];d[m]=d[z];d[z]=x}
    const a=hero.concat(d.slice(0,4)),b=vill.concat(d.slice(4,8));
    const ha=hi(a),hb=hi(b),la=lo(a),lb=lo(b);const hs=ha>hb?1:ha===hb?.5:0;
    if(la===Infinity&&lb===Infinity)tot+=hs;else{const ls=la<lb?1:la===lb?.5:0;tot+=hs/2+ls/2}}
  return tot/T;
}
module.exports={eq,hi,lo};
if(require.main===module){
  const KK=[[13,1],[13,2],[9,3]], A28=[[1,3],[2,3],[8,0]];
  const fill=d=>{const extra=[[12,0],[11,1],[10,2],[12,3],[11,0],[10,3]];const u=d.slice();let k=0;while(u.length<5)u.push(extra[k++]);return u}; // 5 other upcards (villain's door is separate)
  const H456=[[4,0],[5,1],[6,2]],H567=[[5,0],[6,1],[7,2]],H257=[[2,0],[5,0],[7,0]],H268=[[2,0],[6,1],[8,2]];
  const sets={
    '4-5-6':[H456,[['なし',[]],['3が2枚',[[3,1],[3,2]]],['3が2枚+7が2枚',[[3,1],[3,2],[7,0],[7,1]]],['3,7,2,8が各1枚',[[3,1],[7,3],[2,1],[8,1]]],['A,2,3,7,8が各1枚',[[1,1],[2,1],[3,1],[7,3],[8,1]]]]],
    '2-5-7 全部ハート':[H257,[['なし',[]],['ハート3枚',[[12,0],[11,0],[10,0]]],['ロー札3枚',[[3,1],[4,1],[6,2]]],['ハート2枚+ロー札2枚',[[12,0],[11,0],[3,1],[6,2]]],['ロー札(ハート)3枚',[[3,0],[4,0],[6,0]]]]],
    '2-6-8 バラバラ':[H268,[['なし',[]],['ロー札2枚',[[3,1],[4,1]]]]],
  };
  for(const [name,[hero,cases]] of Object.entries(sets)){console.log(`\n${name}    vs (K-K)-9    vs (A-2)-8(同スート)`);
    for(const [lab,d] of cases){const dd=fill(d);console.log(' '+lab.padEnd(20),(eq(hero,KK,dd)*100).toFixed(0).padStart(4)+'%','        '+(eq(hero,A28,dd)*100).toFixed(0).padStart(4)+'%')}}
}
