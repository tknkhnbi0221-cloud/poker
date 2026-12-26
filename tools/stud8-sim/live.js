// cards as [rank,suit]; 4 more cards to 7th; 6 other upcards dead
const rnd=k=>Math.floor(Math.random()*k);
function full(){const d=[];for(let r=1;r<=13;r++)for(let s=0;s<4;s++)d.push([r,s]);return d}
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
function pool(rm){return full().filter(c=>!rm.some(x=>same(x,c)))}
const lowOK=cs=>new Set(cs.map(c=>c[0]).filter(r=>r<=8)).size>=5;
function straight(cs){const s=new Set(cs.map(c=>c[0]));if(s.has(1))s.add(14);for(let lo=1;lo<=10;lo++){let ok=true;for(let i=0;i<5;i++)if(!s.has(lo+i)){ok=false;break}if(ok)return true}return false}
function flush(cs){const n=[0,0,0,0];for(const c of cs)n[c[1]]++;return Math.max(...n)>=5}
function mc(hand,dead,T=3e5){const d=pool(hand.concat(dead));let L=0,H=0,B=0;
 for(let t=0;t<T;t++){for(let m=0;m<4;m++){const z=m+rnd(d.length-m),x=d[m];d[m]=d[z];d[z]=x}const cs=hand.concat(d.slice(0,4));const l=lowOK(cs),h=straight(cs)||flush(cs);if(l)L++;if(h)H++;if(l&&h)B++}
 return [L,H,B].map(x=>(x/T*100).toFixed(0).padStart(3)+'%').join(' ')}
const irrelevant=[[13,1],[12,2],[11,3],[10,1],[9,2],[13,3]]; // not hearts(0)
function deadSet(lowRanks,suitN){ // lowRanks: list of low ranks dead (offsuit), suitN: number of hearts dead (high hearts)
  const out=[];let i=0;for(const r of lowRanks)out.push([r,1+(i++%3)]);const hh=[13,12,11,10,9,13];for(let j=0;j<suitN;j++)out.push([hh[j],0]);
  // hearts beyond 13 duplicates fix
  const uniq=[];for(const c of out)if(!uniq.some(x=>same(x,c)))uniq.push(c);let k=0;while(uniq.length<6){const c=irrelevant[k++];if(!uniq.some(x=>same(x,c)))uniq.push(c)}return uniq.slice(0,6)}
console.log('列: ロー完成 / ハイ(ストレートかフラッシュ) / 両方');
const H257=[[2,0],[5,0],[7,0]];
console.log('\n2-5-7 全部ハート');
for(const [lab,lows,hn] of [['関係する札が見えていない',[],0],['ローの札1枚',[3],0],['ローの札2枚',[3,6],0],['ローの札3枚',[3,6,8],0],['ハート1枚',[],1],['ハート2枚',[],2],['ハート3枚',[],3],['ロー2枚＋ハート2枚',[3,6],2]])console.log(' '+lab.padEnd(16),mc(H257,deadSet(lows,hn)));
for(const [name,hand] of [['4-5-6 (スートばらばら)',[[4,0],[5,1],[6,2]]],['5-6-7 (スートばらばら)',[[5,0],[6,1],[7,2]]]]){
 console.log('\n'+name);
 const pref=name.startsWith('4')?[3,7,2,8,1]:[4,8,3,1,2];
 for(let k=0;k<=4;k++)console.log(` ストレートにもローにも使う札が${k}枚見えている(${pref.slice(0,k).join(',')||'-'})`.padEnd(40),mc(hand,deadSet(pref.slice(0,k),0)));
}
