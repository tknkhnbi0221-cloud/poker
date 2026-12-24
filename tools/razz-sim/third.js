// Razz 3rd street heads-up solver.
// Spot: everyone before has folded; the opener (player 0, door d0) is first in; one defender (player 1, door d1) remains.
//   defender = 'bi'   : the defender is the bring-in (posted b).
//   defender = 'seat' : a player behind; the bring-in will fold, its bring-in is dead money.
// Opener: fold / complete. Then fold / call / raise up to a cap of 4 bets (complete = 1st bet).
// Money in small bets (SB = complete size). Antes a each, 7 players, bring-in b.
const {solveTree}=require('./cfr_tree.js');const {key}=require('./razzsim.js');const {equityRealization}=require('./leaf.js');
const R=['','A','2','3','4','5','6','7','8','9','T','J','Q','K'];
const classes=[];for(let x=1;x<=13;x++)for(let y=x;y<=13;y++)classes.push([x,y]);
function rnd(n){return Math.floor(Math.random()*n)}
function counts(removed){const c=new Array(14).fill(4);c[0]=0;for(const r of removed)c[r]--;return c}
function wPair(c,[x,y]){return x===y?c[x]*(c[x]-1)/2:c[x]*c[y]}
function matrix(d0,d1,trials,dead=[]){
  const n=classes.length,W=[],E=[];
  for(let i=0;i<n;i++){W.push(new Float64Array(n));E.push(new Float64Array(n))}
  for(let i=0;i<n;i++){const c0=counts([d0,d1,...dead]),w0=wPair(c0,classes[i]);if(w0<=0)continue;
    for(let j=0;j<n;j++){const c1=counts([d0,d1,...dead,...classes[i]]),w1=wPair(c1,classes[j]);if(w1<=0)continue;
      W[i][j]=w0*w1;
      const cc=counts([d0,d1,...dead,...classes[i],...classes[j]]);const deck=[];for(let r=1;r<=13;r++)for(let k=0;k<cc[r];k++)deck.push(r);
      let s=0;for(let t=0;t<trials;t++){const d=deck.slice(),L=d.length;
        for(let k=0;k<8;k++){const m=k+rnd(L-k);const tmp=d[k];d[k]=d[m];d[m]=tmp}
        const a=key([d0,...classes[i],d[0],d[1],d[2],d[3]]),b=key([d1,...classes[j],d[4],d[5],d[6],d[7]]);s+=a<b?1:a===b?.5:0}
      E[i][j]=s/trials;}}
  return {W,E};
}
function tree({defender,b,S=1,cap=4}){
  const c1init=defender==='bi'?b:0;
  const T=(type,c0,c1)=>({term:true,type,c0,c1});
  function node(pl,c0,c1,bets){
    const nd={pl,acts:[],kids:[],c0,c1,bets};const add=(a,k)=>{nd.acts.push(a);nd.kids.push(k)};
    const top=Math.max(c0,c1);
    add('fold',T(pl?'f1':'f0',c0,c1));
    if(top>0||pl===1)add('call',T('leaf',top,top));
    if(bets<cap){const t=(bets+1)*S;add(bets===0?'complete':'raise',node(1-pl,pl?c0:t,pl?t:c1,bets+1))}
    return nd;
  }
  // opener faces the bring-in (limp not modelled): fold / complete
  const root={pl:0,acts:[],kids:[],c0:0,c1:c1init,bets:0};
  root.acts.push('fold');root.kids.push(T('f0',0,c1init));
  root.acts.push('complete');root.kids.push(node(1,S,c1init,1));
  return root;
}
function solveSpot({d0,d1,defender="bi",a=.25,b=.25,r=.85,g=1,iters=1500,M}){
  const D=defender==='bi'?5*a:5*a+b; // dead money from folded players (incl. dead bring-in when the defender is a seat)
  const share0=equityRealization({r,g}),n=classes.length;
  const util=t=>{const U=new Float64Array(n*n),pot=D+2*a+t.c0+t.c1;
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){let u;
      if(t.type==='f0')u=-a-t.c0;else if(t.type==='f1')u=pot-a-t.c0;else if(M.L)u=pot*M.L.w0[i][j]+M.L.X0[i][j]-a-t.c0;else u=pot*share0(M.E[i][j],d0,d1)-a-t.c0;U[i*n+j]=u}
    return U};
  const res=solveTree(tree({defender,b}),{n0:n,n1:n,W:M.W},util,D,{iters});
  res.pot=D+2*a+(defender==='bi'?b:0);return res;
}
module.exports={classes,matrix,tree,solveSpot,R};
