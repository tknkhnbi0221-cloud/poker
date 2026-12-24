// Later-street (4th-7th) value by simulating a simple, information-limited policy (not an equilibrium).
// Each street, each player estimates equity q = own cards vs opponent's visible board + random hidden cards.
//   - If the higher q >= BET_T, that player bets; the other raises if q >= RAISE_T, calls if q >= pot odds, else folds.
//   - Otherwise both check.
// Bets: 4th = 1 small bet, 5th-7th = 2. Output per hole-class pair: w0 = P(player 0 wins the 3rd-street pot),
// X0 = expected net later-street chips for player 0. Leaf value for player 0 = pot3 * w0 + X0.
const {key}=require('./razzsim.js');
const rnd=k=>Math.floor(Math.random()*k);
function makeLeaf({d0,d1,classes,trials=150,roll=16,P3=4,BET_T=.55,RAISE_T=.65,CALL_M=0}){
  const memo=new Map();
  function q(own,oppBoard,nOppHidden,nOwnLeft,nOppLeft){ // equity estimate by small rollout
    const k=own.slice().sort((a,b)=>a-b).join('')+'|'+oppBoard.slice().sort((a,b)=>a-b).join('')+'|'+nOwnLeft;
    let v=memo.get(k);if(v!==undefined)return v;
    const c=new Array(14).fill(4);c[0]=0;for(const r of own)c[r]--;for(const r of oppBoard)c[r]--;
    const deck=[];for(let r=1;r<=13;r++)for(let m=0;m<c[r];m++)deck.push(r);
    const need=nOppHidden+nOwnLeft+nOppLeft;let s=0;
    for(let t=0;t<roll;t++){for(let m=0;m<need;m++){const z=m+rnd(deck.length-m),tmp=deck[m];deck[m]=deck[z];deck[z]=tmp}
      const a=key([...own,...deck.slice(0,nOwnLeft)]),b=key([...oppBoard,...deck.slice(nOwnLeft,need)]);s+=a<b?1:a===b?.5:0}
    v=s/roll;memo.set(k,v);return v;
  }
  const n=classes.length,w0=Array.from({length:n},()=>new Float64Array(n)),X0=Array.from({length:n},()=>new Float64Array(n));
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const c=new Array(14).fill(4);c[0]=0;for(const r of [d0,d1,...classes[i],...classes[j]])c[r]--;
    if(c.some(x=>x<0))continue;
    const deck=[];for(let r=1;r<=13;r++)for(let m=0;m<c[r];m++)deck.push(r);
    let sw=0,sx=0;
    for(let t=0;t<trials;t++){
      for(let m=0;m<8;m++){const z=m+rnd(deck.length-m),tmp=deck[m];deck[m]=deck[z];deck[z]=tmp}
      const own=[[...classes[i],d0],[...classes[j],d1]],board=[[d0],[d1]];
      const k=[0,0];let winner=-1;
      for(let st=4;st<=7&&winner<0;st++){
        const cA=deck[st-4],cB=deck[st];own[0].push(cA);own[1].push(cB);if(st<7){board[0].push(cA);board[1].push(cB)}
        const left=7-st,hidOpp=p=>own[1-p].length-board[1-p].length;
        const qs=[0,1].map(p=>q(own[p],board[1-p],hidOpp(p),left,left));
        const B=st===4?1:2,L=qs[0]>=qs[1]?0:1,O=1-L,pot=P3+k[0]+k[1];
        if(qs[L]>=BET_T){
          if(qs[O]>=RAISE_T){k[0]+=2*B;k[1]+=2*B}
          else if(qs[O]>=B/(pot+2*B)+(st<7?CALL_M:0)){k[0]+=B;k[1]+=B}
          else winner=L;
        }
      }
      let tie=false;if(winner<0){const a=key(own[0]),b=key(own[1]);if(a===b)tie=true;else winner=a<b?0:1}
      if(tie){sw+=.5}else if(winner===0){sw+=1;sx+=k[1]}else sx-=k[0];
    }
    w0[i][j]=sw/trials;X0[i][j]=sx/trials;
  }
  return {w0,X0,memoSize:memo.size};
}
module.exports={makeLeaf};
