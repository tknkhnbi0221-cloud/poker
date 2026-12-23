// Value of a hand that continues to 4th street: player 0's share of the 3rd-street pot.
// This is the piece to swap out later (replace with values from 4th-7th street solvers).
// Model: start from showdown equity e0 (Monte Carlo), then
//   1) sharpen by g (>1): the stronger hand wins more than its equity (the weaker one folds when behind);
//   2) the player whose door is worse (higher) keeps only r of its share.
function equityRealization({r=1,g=1}){
  return function share0(e0,door0,door1){
    const p=e0**g,q=(1-e0)**g;let s=p+q>0?p/(p+q):.5;
    if(door0===door1||r===1)return s;
    return door0<door1?1-(1-s)*r:s*r;
  };
}
module.exports={equityRealization};
