// Razz 7th street spot solved with river.js.
// Ranges: each player's 3rd street = door + two down cards, all distinct and <= 8 (a normal entering range);
// 7th card is anything. No street-by-street filtering on 4th-6th (simplification).
const {solve}=require('./river.js');const {key}=require('./razzsim.js');
const R=['','A','2','3','4','5','6','7','8','9','T','J','Q','K'];
const boardA=[4,3,6,9],boardB=[2,8,5,13]; // A shows 9-6-4-3 (acts first), B shows K-8-5-2
const P=+process.argv[2]||7,iters=+process.argv[3]||2000;
function tuples(door){const t=[];for(let x=1;x<=8;x++)for(let y=x+1;y<=8;y++){if(x===door||y===door)continue;for(let r=1;r<=13;r++)t.push([x,y,r])}return t}
const TA=tuples(boardA[0]),TB=tuples(boardB[0]);
const ck=h=>h.slice().sort((a,b)=>a-b).join(',');
const idxA=new Map(),idxB=new Map(),clsA=[],clsB=[];
const id=(m,c,h)=>{const k=ck(h);if(!m.has(k)){m.set(k,c.length);c.push(h.slice().sort((a,b)=>a-b))}return m.get(k)};
for(const t of TA)id(idxA,clsA,t);for(const t of TB)id(idxB,clsB,t);
const n0=clsA.length,n1=clsB.length;
const W=Array.from({length:n0},()=>new Float64Array(n1)),S=Array.from({length:n0},()=>new Float64Array(n1));
const base=new Array(14).fill(4);base[0]=0;for(const r of [...boardA,...boardB])base[r]--;
for(const ta of TA){const c=base.slice();let w=1;for(const r of ta){w*=c[r];c[r]--}if(w<=0)continue;
  const i=idxA.get(ck(ta)),kA=key([...boardA,...ta]);
  for(const tb of TB){const d=c.slice();let v=w;for(const r of tb){v*=d[r];d[r]--}if(v<=0)continue;
    const j=idxB.get(ck(tb));W[i][j]+=v;const kB=key([...boardB,...tb]);S[i][j]=kA<kB?1:kA===kB?.5:0;}}
const t0=Date.now();const res=solve({n0,n1,W,S},{P,iters});
console.log(`7th street: A ${boardA.map(r=>R[r]).join('')}(先に行動) vs B ${boardB.map(r=>R[r]).join('')} / ポット ${P}BB / 手の種類 A ${n0}, B ${n1} / ${((Date.now()-t0)/1000).toFixed(0)}s`);
for(const [it,e] of res.log)console.log(`  反復${String(it).padStart(5)}: exploitability ${e.toFixed(4)}BB = ポットの${(e/P*100).toFixed(3)}%`);
// categories by made low
const cat=k=>{if(k>=1e7)return 'ペア入り';const top=Math.floor(k/14**4),sec=Math.floor(k/14**3)%14;return top<=7?'7以下':top===8?(sec<=5?'スムーズ8':'ラフ8'):top===9?'9':top===10?'T':'J以上'};
const order=['7以下','スムーズ8','ラフ8','9','T','J以上','ペア入り'];
const catA=clsA.map(h=>cat(key([...boardA,...h]))),catB=clsB.map(h=>cat(key([...boardB,...h])));
const mA=clsA.map((_,i)=>W[i].reduce((a,b)=>a+b,0)),mB=clsB.map((_,j)=>W.reduce((a,r)=>a+r[j],0));
// reach under average strategies
function report(path,pl){
  let nd=res.root;const reach=[mA.slice(),mB.slice()];
  for(const a of path){const k=nd.acts.indexOf(a),r=reach[nd.pl];for(let i=0;i<r.length;i++)r[i]*=res.avg(nd,i)[k];nd=nd.kids[k]}
  if(nd.pl!==pl)throw 'pl';
  const cats=pl?catB:catA,r=reach[pl],rows=[];
  const tot={};for(const c of order){let w=0;const f=new Array(nd.acts.length).fill(0);
    for(let i=0;i<r.length;i++)if(cats[i]===c){w+=r[i];const s=res.avg(nd,i);for(let a=0;a<f.length;a++)f[a]+=r[i]*s[a]}
    if(w>0)rows.push(`    ${c.padEnd(5,'　')} 占有${(w/r.reduce((x,y)=>x+y,0)*100).toFixed(0).padStart(3)}% : `+nd.acts.map((a,k)=>`${a} ${(f[k]/w*100).toFixed(0)}%`).join(' / '));}
  const all=nd.acts.map((a,k)=>{let s=0,w=0;for(let i=0;i<r.length;i++){s+=r[i]*res.avg(nd,i)[k];w+=r[i]}return `${a} ${(s/w*100).toFixed(0)}%`}).join(' / ');
  console.log(`\n[${pl?'B':'A'}] ${path.length?path.join('→'):'最初の行動'} 全体: ${all}`);rows.forEach(x=>console.log(x));
}
report([],0);report(['bet'],1);report(['check'],1);report(['check','bet'],0);report(['bet','raise'],0);
const eqA=(()=>{let s=0,w=0;for(let i=0;i<n0;i++)for(let j=0;j<n1;j++){s+=W[i][j]*S[i][j];w+=W[i][j]}return s/w})();
console.log(`\nAのショーダウン勝率 ${(eqA*100).toFixed(1)}% / ゲーム価値: A ${(res.value).toFixed(3)}BB（ポット${P}中、勝率どおりなら ${(eqA*P).toFixed(3)}）`);
