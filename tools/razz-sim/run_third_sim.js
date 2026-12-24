// 3rd street HU solver with the simulated later-street leaf (leaf_sim.js).
// node run_third_sim.js <openerDoor> <defenderDoor> <bi|seat> [cacheDir]   (STRUCT=cash for small antes)
const {classes,matrix,solveSpot,R}=require('./third.js');const {makeLeaf}=require('./leaf_sim.js');const fs=require('fs'),path=require('path');
const [d0,d1]=[+process.argv[2],+process.argv[3]],defender=process.argv[4]||'bi',dir=process.argv[5]||'.';
const n=classes.length,ST=process.env.STRUCT==='cash'?{a:.1,b:1/3}:{a:.25,b:.25};
const W=matrix(d0,d1,1).W; // weights only
const variants=[{BET_T:.55,RAISE_T:.65,CALL_M:0},{BET_T:.55,RAISE_T:.65,CALL_M:.12}];
const sols=variants.map(v=>{const f=path.join(dir,`leaf_${d0}_${d1}_${v.BET_T}_${v.CALL_M}.json`);let L;
  if(fs.existsSync(f))L=JSON.parse(fs.readFileSync(f));else{const t=Date.now();L=makeLeaf({d0,d1,classes,...v});L={w0:L.w0.map(r=>Array.from(r)),X0:L.X0.map(r=>Array.from(r))};fs.writeFileSync(f,JSON.stringify(L));console.error(`leaf ${((Date.now()-t)/1000).toFixed(0)}s`)}
  return solveSpot({d0,d1,defender,...ST,M:{W,L},iters:1500})});
const wS=classes.map((_,i)=>W[i].reduce((p,q)=>p+q,0)),wB=classes.map((_,j)=>W.reduce((p,row)=>p+row[j],0));
const fr=(res,nd,w,k)=>{let s=0,t=0;for(let i=0;i<n;i++){s+=w[i]*res.avg(nd,i)[k];t+=w[i]}return s/t};
const act=(p,acts)=>{let k=0;for(let a=1;a<p.length;a++)if(p[a]>p[k])k=a;const L={fold:'.',call:'C',complete:'C',raise:'R'}[acts[k]];return p[k]>=0.8?L:(L==='.'?':':L.toLowerCase())};
const idx=(x,y)=>classes.findIndex(c=>c[0]===x&&c[1]===y);
function grid(title,fn){console.log(title);console.log('    '+[...Array(13)].map((_,c)=>R[c+1]).join(' '));for(let y=1;y<=13;y++){let s=R[y].padStart(2)+'  ';for(let x=1;x<=y;x++)s+=fn(idx(x,y))+' ';console.log(s)}}
console.log(`=== オープナー ドア${R[d0]} vs ${defender==='bi'?'ブリングイン':'後ろの人'} ドア${R[d1]} / ${process.env.STRUCT==='cash'?'キャッシュ':'トーナメント'} / 4th以降はシミュレーション`);
sols.forEach((res,q)=>{const dn=res.root.kids[1],e=res.log[res.log.length-1][1];
  console.log(`設定${q+1}(${variants[q].CALL_M?'後のストリートで降りやすい':'ポットオッズどおりにコール'}): exploitability ポットの${(e/res.pot*100).toFixed(3)}% | コンプリート ${(fr(res,res.root,wS,1)*100).toFixed(0)}% | 相手: `+dn.acts.map((a,k)=>`${a} ${(fr(res,dn,wB,k)*100).toFixed(0)}%`).join(' '))});
const both=get=>i=>{const a=get(sols[0],i),b=get(sols[1],i);return a===b?a:'?'};
grid('オープナー（C=コンプリート .=フォールド ?=設定で変わる）',both((s,i)=>act(s.avg(s.root,i),s.root.acts)));
grid('相手（C=コール R=レイズ .=フォールド）',both((s,j)=>{const dn=s.root.kids[1];return act(s.avg(dn,j),dn.acts)}));
