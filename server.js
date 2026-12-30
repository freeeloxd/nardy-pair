import {createServer} from 'node:http'
import {randomUUID,randomInt} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {fresh,play,winner} from './public/game.js'
const files=new Map(['index.html','app.js','game.js','style.css','grain.svg'].map(name=>['/'+name,readFileSync('public/'+name)]))
const rooms=new Map()
setInterval(()=>{for(const [id,r] of rooms)if(Date.now()-r.time>7200000)rooms.delete(id)},60000).unref()
createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  const url=req.url.split('?')[0]
  if(url==='/healthz')return res.end('ok')
  if(url!=='/api'){
    const path=url==='/'?'/index.html':url
    if(!files.has(path)){res.writeHead(404);return res.end()}
    res.setHeader('Content-Type',({'js':'text/javascript','css':'text/css','html':'text/html','svg':'image/svg+xml'})[path.split('.').pop()]+'; charset=utf-8')
    return res.end(files.get(path))
  }
  res.setHeader('Content-Type','application/json')
  const fail=error=>res.end(JSON.stringify({error}))
  try{
    if(req.method!=='POST'||req.headers['content-type']!=='application/json')return fail('Формат запроса')
    let data=''
    for await(const part of req){data+=part;if(data.length>1500)return fail('Слишком длинный запрос')}
    let {id,key,action,version}=JSON.parse(data)
    if(typeof key!=='string'||!/^[-a-f0-9]{36}$/.test(key))return fail('Нет ключа')
    if(action==='create'){
      if(rooms.size>=3000)return fail('Сервер занят')
      id=randomUUID()
      rooms.set(id,{keys:[key],game:fresh(),version:0})
    }
    const r=rooms.get(id)
    if(!r)return fail('Комната закрыта. Создайте новую игру.')
    if(action==='join'&&r.keys.length===1&&key!==r.keys[0]){r.keys.push(key);r.version++}
    const seat=r.keys.indexOf(key)
    if(seat<0)return fail('Оба места уже заняты')
    r.time=Date.now()
    const ready=r.keys.length===2
    if(ready&&version===r.version&&action){
      if(action==='again'&&winner(r.game)>=0){r.game=fresh();r.keys.reverse();r.version++}
      else if(seat===r.game.turn%2){
        const next=play(r.game,action,()=>randomInt(1,7))
        if(next){r.game=next;r.version++}
      }
    }
    res.end(JSON.stringify({id,ready,seat:r.keys.indexOf(key),version:r.version,game:r.game}))
  }catch{fail('Ошибка запроса')}
}).listen(process.env.PORT||3000,'0.0.0.0')
