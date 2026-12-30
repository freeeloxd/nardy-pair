// Each side counts from its own head (0) to the exit (24).
export function fresh(){
  return {board:[0,1].map(()=>[15,...Array(24).fill(0)]),turn:0,dice:[],left:[],history:[],taken:0}
}
function steps(g,d){
  const own=g.board[g.turn%2], other=g.board[1-g.turn%2], result=[]
  const limit=g.turn<2 && g.dice[0]===g.dice[1] && [3,4,6].includes(d)?2:1
  const rear=own.findIndex(Boolean)
  for(let i=rear;i<24;i++){
    if(!own[i] || (!i && g.taken>=limit))continue
    let j=i+d
    if(j>=24){
      if(rear<18 || (j>24 && i!==rear))continue
      j=24
    }else if(other[(j+12)%24])continue
    const next=own.slice()
    next[i]--;next[j]++
    // A six-point blockade needs an opponent beyond it on their route.
    if(j<24 && !own[j]){
      let k=(j+12)%24
      while(k>0 && next[(k+11)%24])k--
      let end=k
      while(end<24 && next[(end+12)%24])end++
      if(end-k>=6 && !other.slice(end).some(Boolean))continue
    }
    result.push({i,j,d})
  }
  return result
}
function advance(g,{i,j,d}){
  let board=g.board.slice(), left=g.left.slice()
  const a=board[g.turn%2]=board[g.turn%2].slice()
  a[i]--; a[j]++;left.splice(left.indexOf(d),1)
  return {...g,board,left,taken:g.taken+Number(i===0)}
}
function search(g,root=false){
  let best=0, moves=[]
  for(const d of new Set(g.left)){
    for(const m of steps(g,d)){
      const n=1+search(advance(g,m))
      if(!root && n===g.left.length)return n
      if(n>best){best=n;moves=[]}
      if(n===best)moves.push(m)
    }
  }
  if(!root)return best
  return best===1?moves.filter(m=>m.d===Math.max(...moves.map(x=>x.d))):moves
}
export const legal=g=>search(g,true)
export const winner=g=>g.board.findIndex(a=>a[24]===15)
export function play(g,action,die=()=>1+Math.floor(Math.random()*6)){
  if(winner(g)>=0)return
  if(action==='roll'&&!g.dice.length){
    const dice=[die(),die()]
    return {...g,dice,left:dice[0]===dice[1]?Array(4).fill(dice[0]):dice}
  }
  if(action==='undo'&&g.history.length){
    return {...g,...g.history.at(-1),history:g.history.slice(0,-1)}
  }
  if(!g.dice.length)return
  const options=legal(g)
  if(action==='end'&&!options.length)return {...g,turn:g.turn+1,dice:[],left:[],history:[],taken:0}
  const move=options.find(m=>m.i===action?.i && m.d===action?.d)
  if(move){
    const {board,left,taken,history}=g
    return {...advance(g,move),history:[...history,{board,left,taken}]}
  }
}
