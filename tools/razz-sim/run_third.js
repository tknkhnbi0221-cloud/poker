// Usage: node run_third.js <openerDoor> <defenderDoor> <bi|seat> [trials] [cacheDir]
const {classes,matrix,solveSpot,R}=require('./third.js');const fs=require('fs'),path=require('path');
const [d0,d1]=[+process.argv[2],+process.argv[3]],defender=process.argv[4]||'bi',trials=+process.argv[5]||2000,dir=process.argv[6]||'.';
const f=path.join(dir,`m3_${d0}_${d1}_${trials}.json`);let M;
if(fs.existsSync(f)){const j=JSON.parse(fs.readFileSync(f));M={W:j.W.map(r=>Float64Array.from(r)),E:j.E.map(r=>Float64Array.from(r))}}
else{const t=Date.now();M=matrix(d0,d1,trials);fs.writeFileSync(f,JSON.stringify({W:M.W.map(r=>Array.from(r)),E:M.E.map(r=>Array.from(r))}));console.error(`matrix ${((Date.now()-t)/1000).toFixed(0)}s`)}
const n=classes.length,idx=(x,y)=>classes.findIndex(c=>c[0]===Math.min(x,y)&&c[1]===Math.max(x,y));
const wS=classes.map((_,i)=>M.W[i].reduce((p,q)=>p+q,0)),wB=classes.map((_,j)=>M.W.reduce((p,row)=>p+row[j],0));
function grid(title,fn){ // rows: higher hole card, cols: lower
  console.log(title);console.log('    '+[1,2,3,4,5,6,7,8,9,10,11,12,13].map(c=>R[c]).join(' '));
  for(let y=1;y<=13;y++){let s=R[y].padStart(2)+'  ';for(let x=1;x<=y;x++)s+=fn(idx(x,y))+' ';console.log(s)}}
const act=(p,acts)=>{let k=0;for(let a=1;a<p.length;a++)if(p[a]>p[k])k=a;const L={fold:'.',call:'C',complete:'C',raise:'R'}[acts[k]];return p[k]>=0.8?L:(L==='.'?':':L.toLowerCase())};
const rs=[{g:1.3,r:.9},{g:1.6,r:.8}];const ST=process.env.STRUCT==="cash"?{a:.1,b:1/3}:{a:.25,b:.25};const sols=rs.map(o=>solveSpot({d0,d1,defender,...ST,...o,M}));
const fr=(res,nd,w,k)=>{let s=0,t=0;for(let i=0;i<n;i++){s+=w[i]*res.avg(nd,i)[k];t+=w[i]}return s/t};
console.log(`\n=== オープナー ドア${R[d0]} vs ${defender==='bi'?'ブリングイン':'後ろの人'} ドア${R[d1]}`);
sols.forEach((res,q)=>{const dn=res.root.kids[1],last=res.log[res.log.length-1][1];
  console.log(`g=${rs[q].g},r=${rs[q].r}: exploitability ポットの${(last/res.pot*100).toFixed(3)}% | コンプリート ${(fr(res,res.root,wS,1)*100).toFixed(0)}% | 相手: `+dn.acts.map((a,k)=>`${a} ${(fr(res,dn,wB,k)*100).toFixed(0)}%`).join(' ')+` | 3ベットへのオープナー: `+(()=>{const rn=dn.kids[dn.acts.indexOf('raise')];const w=classes.map((_,i)=>wS[i]*res.avg(res.root,i)[1]);return rn.acts.map((a,k)=>`${a} ${(fr(res,rn,w,k)*100).toFixed(0)}%`).join(' ')})())});
const both=(get)=>i=>{const a=get(sols[0],i),b=get(sols[1],i);return a===b?a:'?'};
grid('オープナーの伏せ札（C=コンプリート .=フォールド 小文字=混合 ?=設定で変わる）',both((res,i)=>act(res.avg(res.root,i),res.root.acts)));
grid('相手の伏せ札（C=コール R=レイズ .=フォールド 小文字=混合 ?=設定で変わる）',both((res,j)=>{const dn=res.root.kids[1];return act(res.avg(dn,j),dn.acts)}));
