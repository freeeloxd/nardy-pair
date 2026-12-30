import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,play,legal,winner} from './public/game.js'
function roll(a,b){
 let dice=[a,b]
 return play(fresh(),'roll',()=>dice.shift())
}
test('opening doubles and head limit',()=>{
 for(const d of [1,2,3,4,5,6]){
  let g=roll(d,d)
  while(legal(g).length)g=play(g,legal(g)[0])
  assert.equal(g.taken,[3,4,6].includes(d)?2:1)
  assert.equal(g.left.length,d===6?2:0)
 }
})
test('undo, mandatory moves and blocked points',()=>{
 let g=roll(2,5)
 assert.deepEqual(play(play(g,legal(g)[0]),'undo'),g)
 assert.equal(play(g,'end'),undefined)
 g.board[1][19]=1
 assert.deepEqual(legal(g),[{i:0,j:5,d:5}])
})
test('six-point blockade',()=>{
 let g=roll(1,2)
 g.board[0].fill(0)
 g.board[0].fill(1,1,6)
 g.board[0][5]=11
 assert(!legal(g).some(m=>m.i===5&&m.j===6))
 g.board[1][20]=1
 assert(legal(g).some(m=>m.i===5&&m.j===6))
})
test('full games finish and conserve checkers',()=>{
 let seed=5
 const die=()=>1+((seed=seed*16807%2147483647)%6)
 for(let n=0;n<10;n++){
  let g=fresh()
  while(winner(g)<0){
   assert(g.turn<500)
   const m=legal(g)
   g=play(g,!g.dice.length?'roll':m[die()%m.length]||'end',die)
   for(const a of g.board)assert.equal(a.reduce((a,b)=>a+b),15)
   for(let i=0;i<24;i++)assert(!(g.board[0][i]&&g.board[1][(i+12)%24]))
  }
 }
})
