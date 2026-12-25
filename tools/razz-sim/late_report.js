// Summarize late.js results. node late_report.js a.json[,b.json..]
const fs=require('fs');const {EQB}=require('./late.js');
const T={};let iters=0;
for(const f of process.argv[2].split(',')){const j=JSON.parse(fs.readFileSync(f));iters+=j.iters;for(const k in j.o){if(!T[k])T[k]=j.o[k][0].slice();else j.o[k][0].forEach((x,i)=>T[k][i]+=x)}}
const K=(st,e,mb,ob,pos,multi,bets,acted,r)=>(((((((st-4)*EQB+e)*4+mb)*4+ob)*3+pos)*2+multi)*10+bets*2+acted)*8+r;
function agg(filter){let f=null,tot=0;for(let st=4;st<=7;st++)for(let e=0;e<EQB;e++)for(let mb=0;mb<4;mb++)for(let ob=0;ob<4;ob++)for(let pos=0;pos<3;pos++)for(let m=0;m<2;m++)for(let b=0;b<5;b++)for(let a=0;a<2;a++)for(let r=0;r<8;r++){
  if(!filter({st,e,mb,ob,pos,m,b,a,r}))continue;const s=T[K(st,e,mb,ob,pos,m,b,a,r)];if(!s)continue;const z=s.reduce((x,y)=>x+y,0);
  if(!f)f=new Array(s.length).fill(0);tot+=z;s.forEach((x,i)=>f[i]+=x)}
  return f&&tot>0?f.map(x=>x/tot):null}
const pct=x=>x==null?'   -':(x*100).toFixed(0).padStart(3)+'%';
console.log(`反復${iters} / 情報集合 ${Object.keys(T).length}`);
const eqLabel=e=>`${(e/EQB*100).toFixed(0)}-${((e+1)/EQB*100).toFixed(0)}%`.padEnd(8);
console.log('\n2人・先に動く人（最初の行動）のベット率  [自分の勝率の段階 × ストリート]');
console.log('勝率      4th   5th   6th   7th');
for(let e=0;e<EQB;e++){let s=eqLabel(e);for(let st=4;st<=7;st++){const f=agg(o=>o.st===st&&o.e===e&&o.pos===0&&o.m===0&&o.b===0&&o.a===0);s+='  '+pct(f&&f[1])}console.log(s)}
console.log('\n2人・後に動く人がチェックされた時のベット率');
console.log('勝率      4th   5th   6th   7th');
for(let e=0;e<EQB;e++){let s=eqLabel(e);for(let st=4;st<=7;st++){const f=agg(o=>o.st===st&&o.e===e&&o.pos===2&&o.m===0&&o.b===0&&o.a===0);s+='  '+pct(f&&f[1])}console.log(s)}
console.log('\n2人・ベットを受けた時（最初の行動） fold / call / raise');
console.log('勝率      4th              5th              6th              7th');
for(let e=0;e<EQB;e++){let s=eqLabel(e);for(let st=4;st<=7;st++){const f=agg(o=>o.st===st&&o.e===e&&o.pos===2&&o.m===0&&o.b===1&&o.a===0);s+='  '+(f?f.map(pct).join(''):'      -     ').padEnd(15)}console.log(s)}
console.log('\n7th・2人・ベットを受けた時のフォールド率  [自分の勝率 × 相手の見えているボード]');
const ob=['6以下','7-8','9-T','J+/ペア'];console.log('勝率     '+ob.map(x=>x.padStart(8)).join(''));
for(let e=0;e<EQB;e++){let s=eqLabel(e);for(let o2=0;o2<4;o2++){const f=agg(o=>o.st===7&&o.e===e&&o.ob===o2&&o.pos===2&&o.m===0&&o.b===1&&o.a===0);s+='    '+pct(f&&f[0])}console.log(s)}
console.log('\n3rdの履歴による違い（4th・2人）  先に動く人のベット率 / ベットを受けた時のフォールド率');
console.log('勝率      自分が3rdの攻め手        相手が3rdの攻め手');
for(let e=0;e<EQB;e++){let s=eqLabel(e);for(const bit of [4,2]){
  const b=agg(o=>o.st===4&&o.e===e&&o.pos===0&&o.m===0&&o.b===0&&o.a===0&&(o.r&bit)),f=agg(o=>o.st===4&&o.e===e&&o.pos===2&&o.m===0&&o.b===1&&o.a===0&&(o.r&bit));
  s+='   '+pct(b&&b[1])+' / '+pct(f&&f[0])+'      '}console.log(s)}
