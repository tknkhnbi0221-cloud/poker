// node run_multi3.js <openerDoor> <behindDoor> <biDoor> [trials] [cacheDir]
const {classes,SYM,build,solve}=require('./multi3.js');const fs=require('fs'),path=require('path');
const doors=[+process.argv[2],+process.argv[3],+process.argv[4]],trials=+process.argv[5]||200,dir=process.argv[6]||'.';
const R=['','A','2','3','4','5','6','7','8','9','T','J','Q','K'],n=classes.length;
const f=path.join(dir,`m3way_${doors.join('_')}_${trials}.bin`);let M;
if(fs.existsSync(f)){const buf=fs.readFileSync(f);const W=new Float64Array(buf.buffer.slice(buf.byteOffset,buf.byteOffset+8*n**3));const EQ=new Float32Array(buf.buffer.slice(buf.byteOffset+8*n**3,buf.byteOffset+8*n**3+4*6*n**3));M={W,EQ}}
else{const t=Date.now();M=build(doors,trials);fs.writeFileSync(f,Buffer.concat([Buffer.from(M.W.buffer),Buffer.from(M.EQ.buffer)]));console.error(`matrix ${((Date.now()-t)/1000).toFixed(0)}s`)}
const marg=p=>{const m=new Float64Array(n);for(let i=0;i<n;i++)for(let j=0;j<n;j++)for(let k=0;k<n;k++){const w=M.W[(i*n+j)*n+k];if(w)m[[i,j,k][p]]+=w}return m};
const mg=[0,1,2].map(marg);
const ST=process.env.STRUCT==='cash'?{a:.1,b:1/3}:{a:.25,b:.25};
const sets=[{g:1.3,r:.9},{g:1.6,r:.8}];
const act=(p,acts)=>{let k=0;for(let a=1;a<p.length;a++)if(p[a]>p[k])k=a;const L={fold:'.',call:'C',check:'C',complete:'C',raise:'R'}[acts[k]];return p[k]>=0.8?L:(L==='.'?':':L.toLowerCase())};
function grid(title,fn){console.log(title);console.log('    '+SYM.slice(1).join(' '));for(let y=1;y<=10;y++){let s=SYM[y].padStart(2)+'  ';for(let x=1;x<=y;x++)s+=fn(classes.findIndex(c=>c[0]===x&&c[1]===y))+' ';console.log(s)}}
console.log(`=== 自分 ドア${R[doors[0]]} / 後ろ ドア${R[doors[1]]} / ブリングイン ドア${R[doors[2]]} / ${process.env.STRUCT==='cash'?'キャッシュ':'トーナメント'}`);
const sols=sets.map(o=>{const t=Date.now(),s=solve({doors,M,...ST,...o});s.time=(Date.now()-t)/1000;return s});
const freq=(s,nd,p,reach)=>nd.acts.map((a,k)=>{let x=0,z=0;for(let i=0;i<n;i++){x+=reach[i]*s.avg(nd,i)[k];z+=reach[i]}return `${a} ${(x/z*100).toFixed(0)}%`}).join(' ');
sols.forEach((s,q)=>{const g=s.log[s.log.length-1][1];
  const n1=s.root.kids[1]; // P1 facing completion
  const r0=Array.from(mg[0],(w,i)=>w*s.avg(s.root,i)[1]);
  const fold1=n1.kids[n1.acts.indexOf('fold')]; // P2 facing completion after P1 folds
  console.log(`g=${sets[q].g},r=${sets[q].r} (${s.time.toFixed(0)}s): 1人で変えて得られる量 自分${(g[0]/s.pot*100).toFixed(2)}% 後ろ${(g[1]/s.pot*100).toFixed(2)}% BI${(g[2]/s.pot*100).toFixed(2)}%（ポット比）`);
  console.log(`  自分: ${freq(s,s.root,0,mg[0])} | 後ろ: ${freq(s,n1,1,mg[1])} | 後ろが降りた後のBI: ${freq(s,fold1,2,mg[2])}`);
});
const both=get=>i=>{const a=get(sols[0],i),b=get(sols[1],i);return a===b?a:'?'};
grid('自分の伏せ札（C=コンプリート .=フォールド ?=設定で変わる）',both((s,i)=>act(s.avg(s.root,i),s.root.acts)));
grid('後ろの人の伏せ札（C=コール R=レイズ .=フォールド）',both((s,i)=>{const nd=s.root.kids[1];return act(s.avg(nd,i),nd.acts)}));
