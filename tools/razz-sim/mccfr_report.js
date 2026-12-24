// Summarize an MCCFR result. node mccfr_report.js <out.json> [grid door]
const fs=require('fs');const {classes}=require('./mccfr.js');
const R=['','A','2','3','4','5','6','7','8','9','T','J','Q','K'];
// several result files (same N and structure) can be merged by adding strategy sums: node mccfr_report.js a.json,b.json [door]
const files=process.argv[2].split(',');let J=null;const T={};
for(const f of files){const j=JSON.parse(fs.readFileSync(f));if(!J)J={...j,iters:0};J.iters+=j.iters;for(const k in j.o){if(!T[k])T[k]=[j.o[k][0].slice()];else j.o[k][0].forEach((x,i)=>T[k][0][i]+=x)}}
const K=(door,h,behind,bib,bets,callers,aggb,isBI,inn)=>((((((((door*91+h)*3+behind)*3+bib)*5+bets)*3+callers)*3+aggb)*2+isBI)*2+inn);
const get=k=>T[k];
// aggregate over a list of keys: returns [visits, freq per action]
function agg(keys){let tot=0,f=null;for(const k of keys){const e=get(k);if(!e)continue;const s=e[0],z=s.reduce((x,y)=>x+y,0);if(!f)f=new Array(s.length).fill(0);tot+=z;for(let i=0;i<s.length;i++)f[i]+=s[i]}return [tot,f?f.map(x=>tot?x/tot:0):null]}
const doors=[1,2,3,4,5,6,7,8],nB=J.N>2?[0,1,2]:[0];
console.log(`N=${J.N} 反復${J.iters} ${J.st.a===.1?'キャッシュ':'トーナメント'} / 情報集合 ${Object.keys(T).length}`);
console.log('\n最初に参加する時のコンプリート率（自分のドア × 後ろに残る7以下のドアの人数）');
console.log('ドア  '+nB.map(b=>['0人','1人','2人以上'][b].padStart(6)).join(''));
for(const d of doors){let s=R[d].padEnd(5);for(const b of nB){const keys=[];for(let h=0;h<91;h++)for(let bib=0;bib<3;bib++)keys.push(K(d,h,b,bib,0,0,0,0,0));const [v,f]=agg(keys);s+=(f?(f[1]*100).toFixed(0)+'%':'-').padStart(7)}console.log(s)}
console.log('\nブリングインがコンプリートに対して（BIのドアで集計、相手の人数は問わない）');
for(const bid of [9,11,13]){const keys=[];for(let h=0;h<91;h++)for(const bib of [2])for(const aggb of [0,1])for(const c of [0])keys.push(K(bid,h,0,bib,1,c,aggb,1,0));const [v,f]=agg(keys);if(f)console.log(`BIドア${R[bid]}: fold ${(f[0]*100).toFixed(0)}% call ${(f[1]*100).toFixed(0)}% raise ${(f[2]*100).toFixed(0)}%`)}
const gd=+process.argv[3];
if(gd){for(const b of nB){console.log(`\nドア${R[gd]}・後ろ${['0人','1人','2人以上'][b]}の伏せ札（C=コンプリート .=フォールド 小文字=混合 空白=データ少）`);
  console.log('    '+[...Array(13)].map((_,c)=>R[c+1]).join(' '));
  for(let y=1;y<=13;y++){let s=R[y].padStart(2)+'  ';for(let x=1;x<=y;x++){const h=classes.findIndex(c=>c[0]===x&&c[1]===y);const keys=[0,1,2].map(bib=>K(gd,h,b,bib,0,0,0,0,0));const [v,f]=agg(keys);
    s+=(!f||v<50?' ':f[1]>=.8?'C':f[1]<=.2?'.':f[1]>=.5?'c':':')+' '}console.log(s)}}}
