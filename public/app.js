import {fresh,legal,winner,play} from './game.js'
const $=id=>document.getElementById(id)
const icons={
 book:'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
 link:'M10 14L14 10M8 11L5 14A4 4 0 0 0 11 20L14 17M10 7L13 4A4 4 0 0 1 19 10L16 13',
 bot:'M5 7H19Q21 7 21 9V18Q21 20 19 20H5Q3 20 3 18V9Q3 7 5 7M12 7V3M10 3H14M8 12V15M16 12V15',
 undo:'M9 5L3 11L9 17M3 11H14Q21 11 21 19',
 plus:'M12 4V20M4 12H20',sound:'M3 9H7L12 5V19L7 15H3ZM16 9Q19 12 16 15M19 5Q25 12 19 19',
 mute:'M3 9H7L12 5V19L7 15H3ZM16 10L21 15M21 10L16 15',
 dice:'M5 3H19Q21 3 21 5V19Q21 21 19 21H5Q3 21 3 19V5Q3 3 5 3M7 7h1M12 12h1M16 17h1',
 people:'M12 20V18C12 12 2 12 2 18V20M22 20V18Q22 14 16 14M10 7A3 3 0 1 1 4 7A3 3 0 1 1 10 7M15 4A3 3 0 0 1 15 10'
}
const icon=k=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(b=>b.innerHTML=icon(b.dataset.icon)+b.innerHTML)
let g=fresh(),mode='bot',room=null,selected=-1,timer,toastTimer,busy=false,epoch=0,ctx
let sound=localStorage.sound!=='off'
function volume(){
 $('sound').innerHTML=icon(sound?'sound':'mute')
 $('sound').ariaPressed=sound
}
volume()
document.addEventListener('click',()=>{if(sound&&window.AudioContext)ctx??=new AudioContext()},true)
function tick(){
 if(!sound||!ctx)return
 const o=ctx.createOscillator(),v=ctx.createGain(),t=ctx.currentTime
 o.frequency.setValueAtTime(660,t);o.frequency.exponentialRampToValueAtTime(160,t+.05)
 v.gain.setValueAtTime(.13,t);v.gain.exponentialRampToValueAtTime(.001,t+.08)
 o.connect(v).connect(ctx.destination);o.start();o.stop(t+.09)
}
$('sound').onclick=()=>{sound=!sound;localStorage.sound=sound?'on':'off';volume();tick()}
function toast(t){clearTimeout(toastTimer);$('toast').textContent=t;toastTimer=setTimeout(()=>$('toast').textContent='',2900)}
function modal(html){
 $('content').innerHTML=html
 $('dialog').showModal()
}
const close=()=>$('dialog').close()
$('close').onclick=close
$('rules').ariaLabel='Правила'
$('rules').onclick=()=>modal(`<h2>Как играть</h2>
<p>Белые начинают справа сверху и идут влево, затем по нижнему ряду вправо. Чёрные начинают слева внизу и тоже идут против часовой стрелки. Выигрывает тот, кто первым выведет все 15 шашек.</p>
<p>Бросьте кости, выберите шашку и нажмите на отмеченный пункт. Каждая кость даёт отдельный шаг, дубль даёт четыре. Игра требует использовать максимум шагов, а при выборе одной кости — большую.</p>
<p>С начального пункта (головы) за ход берут одну шашку. При первом броске 3–3, 4–4 или 6–6 можно взять две. Нельзя вставать на чужие шашки или закрывать шесть пунктов подряд, если впереди нет шашки соперника.</p>
<p>Когда все шашки в последней четверти пути, их можно выводить точным броском. Большей костью можно вывести самую дальнюю от выхода шашку. После хода нажмите «Завершить ход».</p>`)
const turn=()=>g.turn%2
const mine=()=>mode==='local'||(mode==='bot'?turn()===0:room?.ready&&room.seat===turn())
const names=()=>mode==='local'?['Белые','Чёрные']:mode==='bot'?['Вы','Компьютер']:room?.seat?['Соперник','Вы']:['Вы',room?.ready?'Соперник':'Ожидание…']
const dots=['','5','19','159','1379','13579','134679']
function render(rolled=false){
 clearTimeout(timer)
 const t=turn(),moves=legal(g),win=winner(g),active=mine()&&win<0,waiting=mode==='online'&&!room?.ready
 const choices=active?moves.filter(m=>m.i===selected):[]
 $('points').replaceChildren()
 for(let p=0;p<24;p++){
   const b=document.createElement('button'),bottom=p>=12,x=bottom?p-12:11-p
   const i=(p+12*t)%24,white=g.board[0][p],n=white||g.board[1][(p+12)%24]
   const source=active&&moves.some(m=>m.i===i),target=choices.find(m=>m.j===i)
   b.className=['point',bottom?'bottom':'',p%2?'pale':'',source?'source':'',target?'target':'',selected===i?'chosen':''].join(' ')
   b.style.left=(x*8+(x>=6?4:0))+'%';b.style[bottom?'bottom':'top']=0
   b.disabled=!source&&!target
   b.ariaLabel='Пункт '+(24-p)+(n?(white?', белые ':', чёрные ')+n:'')+(target?', перейти':'')
   b.innerHTML='<small>'+(24-p)+'</small>'
   for(let k=0;k<Math.min(n,5);k++){
     const piece=document.createElement('span')
     piece.className='stone'+(white?'':' dark')
     piece.style[bottom?'bottom':'top']=(1+18.9*k)+'%'
     if(k===4&&n>5)piece.textContent=n
     b.append(piece)
   }
   b.onclick=()=>{if(target)act(target);else{selected=selected===i?-1:i;render()}}
   $('points').append(b)
 }
 const dice=g.dice.length?g.dice:[5,3],left=g.left.slice()
 $('dice').innerHTML=dice.map(d=>{
   const used=g.dice.length&&!left.includes(d)
   if(!used)left.splice(left.indexOf(d),1)
   return '<div class="die '+(used?'used ':'')+(rolled?'roll':'')+'" aria-label="'+d+'">'+[...dots[d]].map(x=>'<b style="grid-area:'+Math.ceil(x/3)+'/'+((x-1)%3+1)+'"></b>').join('')+'</div>'
 }).join('')
 $('mode').innerHTML=icon(mode==='bot'?'bot':'people')+({bot:'С компьютером',local:'На одном устройстве',online:'Вдвоём онлайн'})[mode]
 $('players').innerHTML=names().map((name,k)=>'<div class="player '+(k===t?'active':'')+'"><span class="stone '+(k?'dark':'')+'"></span>'+name+'<small title="Выведено шашек">'+g.board[k][24]+' / 15</small></div>').join('')
 const off=choices.find(m=>m.j===24)
 const label=mode==='local'?(t?'Ход чёрных':'Ход белых'):'Ваш ход'
 $('status').textContent=win>=0?(mode==='local'?names()[win]+' победили!':names()[win]==='Вы'?'Вы победили!':'Победил соперник'):waiting?'Отправьте ссылку второму игроку':!active?(mode==='bot'?'Компьютер думает…':'Ход соперника'):!g.dice.length?label:!moves.length?(g.left.length?'Больше нет ходов':'Ход сделан'):selected<0?'Выберите шашку · '+g.left.join(' · '):'Выберите пункт · '+g.left.join(' · ')
 const a=$('act')
 a.disabled=win<0&&(!active||!!(g.dice.length&&moves.length&&!off))
 a.innerHTML=win>=0?'Сыграть ещё':waiting?'Ждём подключения':!active?'Ожидание…':!g.dice.length?icon('dice')+'Бросить кости':off?'Вывести шашку':moves.length?'Сделайте ход':'Завершить ход'
 a.onclick=()=>act(win>=0?'again':!g.dice.length?'roll':off||'end')
 $('undo').disabled=!active||!g.history.length
 $('inviteTitle').textContent=mode==='online'?'Вдвоём онлайн':'Игра вдвоём'
 $('subtitle').textContent=room?.ready?'Игрок подключился':room?'Комната создана':'На разных устройствах'
 $('invite').innerHTML=icon('link')+(room?'Ссылка на игру':'Пригласить по ссылке')
 if(mode==='bot'&&t&&win<0){
   const score=m=>Number(m.j===24)*10+Number(!g.board[1][m.j])*2+Number(m.i===0)*3+Math.random()
   timer=setTimeout(()=>act(!g.dice.length?'roll':moves.sort((a,b)=>score(b)-score(a))[0]||'end'),650)
 }
}
function update(next){
 const rolled=!g.dice.length&&next.dice.length
 g=next;selected=-1;tick();render(rolled)
}
function act(action){
 if(room)return sync(action)
 const next=action==='again'?fresh():play(g,action)
 if(next)update(next)
}
$('undo').onclick=()=>act('undo')
function start(m){
 epoch++;room=null;mode=m;busy=false
 history.replaceState(null,'','/')
 close();update(fresh())
}
function menu(){
 modal('<h2>Новая игра</h2><p>Выберите режим. Новая партия заменит текущую на этом экране.</p><button id="net">Пригласить по ссылке</button><button id="local">На одном устройстве</button><button id="bot">С компьютером</button>')
 $('net').onclick=create
 for(const m of ['local','bot'])$(m).onclick=()=>start(m)
}
$('mode').onclick=$('reset').onclick=menu
function share(){
 modal('<h2>Ссылка на игру</h2><p>Отправьте ссылку тому, с кем хотите сыграть. Оставьте эту вкладку открытой.</p><input readonly id="url"><button id="copy">Скопировать ссылку</button>')
 $('url').value=location.href
 $('copy').onclick=async()=>{
   try{await navigator.clipboard.writeText(location.href);close();toast('Ссылка скопирована')}
   catch{$('url').select();$('copy').textContent='Скопируйте выделенную ссылку'}
 }
}
async function request(data){
 const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(20000)})
 return r.json()
}
async function enter(action,id){
 const token=++epoch
 const key=localStorage['seat-'+id]||crypto.randomUUID()
 modal('<h2>Подключение…</h2>')
 try{
   const r=await request({id,key,action})
   if(token!==epoch)return
   if(r.error){close();toast(r.error);return}
   localStorage['seat-'+r.id]=key
   history.replaceState(null,'','/#'+r.id)
   room={...r,key};mode='online';busy=false;close();update(r.game)
   if(action==='create')share()
 }catch{close();toast('Нет связи. Попробуйте ещё раз.')}
}
function create(){enter('create')}
$('invite').onclick=()=>room?share():create()
async function sync(action){
 if(!room)return
 if(busy){
   if(action&&busy==='poll'){
     const prev=room
     setTimeout(()=>{if(room===prev)sync(action)},80)
   }
   return
 }
 const {key,id,version}=room,token=epoch
 busy=action?'move':'poll'
 try{
   const r=await request({key,id,version,action})
   if(token!==epoch)return
   if(r.error){start('bot');toast(r.error);return}
   if(version!==r.version){if(!room.ready&&r.ready&&$('copy'))close();room={...r,key};update(r.game)}
   else if($('status').textContent.startsWith('Восстанавливаем'))render()
 }catch{if(token===epoch)$('status').textContent='Восстанавливаем связь…'}
 finally{if(token===epoch)busy=false}
}
setInterval(()=>{if(room&&!busy&&!document.hidden)sync()},1500)
render()
const id=location.hash.slice(1)
if(id){
 if(localStorage['seat-'+id])enter('join',id)
 else{
   modal('<h2>Вас пригласили в нарды</h2><p>Вы играете чёрными. Первый ход у белых.</p><button id="join">Присоединиться</button>')
   $('join').onclick=()=>enter('join',id)
 }
}
