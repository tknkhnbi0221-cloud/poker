// Run-to-run disagreement of first-in strategies between two result sets (noise / convergence measure).
// node mccfr_compare.js a1.json,a2.json b1.json,b2.json
const fs=require('fs');
const load=fl=>{const T={};for(const f of fl.split(',')){const j=JSON.parse(fs.readFileSync(f));for(const k in j.o){if(!T[k])T[k]=j.o[k][0].slice();else j.o[k][0].forEach((x,i)=>T[k][i]+=x)}}return T};
const A=load(process.argv[2]),B=load(process.argv[3]);
// first-in infosets: bets=0 -> decode: key = (((((((door*91+h)*3+behind)*3+bib)*5+bets)*3+callers)*3+aggb)*2+isBI)*2+inn
let wsum=0,dsum=0,n=0,big=0;
for(const k in A){if(!B[k])continue;const kk=+k;const bets=Math.floor(kk/36)%5;if(bets!==0)continue;
  const a=A[k],b=B[k],za=a[0]+a[1],zb=b[0]+b[1];if(za<=0||zb<=0)continue;
  const pa=a[1]/za,pb=b[1]/zb,w=za+zb;wsum+=w;dsum+=w*Math.abs(pa-pb);n++;if(Math.abs(pa-pb)>0.3)big++}
// mixing: share of (visit-weighted) first-in decisions with 0.2<p<0.8
let mw=0,mt=0;for(const k in A){const kk=+k;if(Math.floor(kk/36)%5!==0)continue;const a=A[k],z=a[0]+a[1];if(z<=0)continue;const p=a[1]/z;mt+=z;if(p>.2&&p<.8)mw+=z}
console.log(`最初に参加する判断: 2つの結果の差の平均 ${(dsum/wsum*100).toFixed(1)}ポイント / 差が30ポイント超の情報集合 ${big}/${n} / 20〜80%の混合が残る割合 ${(mw/mt*100).toFixed(0)}%`);
