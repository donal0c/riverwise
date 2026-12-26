import './style.css'
import {android,automatic,needsPairing,askLive,cancel,labels,controls} from './live'
let savedAI=false,state='LOCAL',requested=false,discussion=[],busy=false,problem='',lastQ=''
function rememberDecision(){
 if(state==='LIVE')save('coach-decision',{key:JSON.stringify(g.record),advice,discussion:discussion.slice(-5)})
}
function applyRecommendation(result){
 advice=result
 const proposed=result[0].match(/^(?:Bet|Raise to) €(\d+)$/)
 if(proposed&&!customSize)size(Number(proposed[1]),false)
}
function discuss(q){
 if(!q||busy||state==='WAIT'||(android&&state!=='LIVE'))return
 const chat={mode:'chat',question:q,recommendation:{play:advice[0],why:advice[1],source:labels[state]},conversation:discussion.slice(-5)}
 busy=true;problem='';lastQ=q;coach()
 askLive(g,'',(status,text)=>{
  busy=false
  if(status==='CHAT'){discussion.push({question:q,answer:text,street:g.street});lastQ='';rememberDecision()}
  else if(status==='PAIR'){state='PAIR';problem='Reconnect to ask again.'}
  else problem=status==='LIMIT'?'Please wait a minute and retry.':status==='OFFLINE'?'Connection lost. Check home Wi-Fi and the Mac.':'No AI reply came back. Please retry.'
  coach()
 },chat)
}
function renderConversation(){
 document.querySelectorAll('.answer').forEach(el=>{
  const line=(cls,str)=>{const item=document.createElement('div');item.className=cls;item.textContent=str;el.append(item)}
  for(const entry of discussion){line('asked',entry.question);line('replied',entry.answer)}
  if(lastQ)line('asked',lastQ)
  if(busy)line('replied','Thinking…')
  if(problem){line('replied',problem);if(state==='LIVE'){const retry=document.createElement('button');retry.dataset.do='retryQ';retry.textContent='Retry question';el.append(retry)}}
  el.scrollTop=el.scrollHeight
 })
}
function suggest(pin=''){
 if(!automatic||g.turn!==0||state==='WAIT')return
 requested=true
 if(!pin&&needsPairing()){state='PAIR';coach();return}
 state='WAIT';coach()
 askLive(g,pin,(status,result)=>{
  state=status
  if(result){savedAI=false;applyRecommendation(result);rememberDecision()}
  coach()
 })
}
import './table.css'
import {createIcons,Spade,GraduationCap,History,Settings,Volume2,VolumeX,Sparkles,SendHorizontal,ChevronRight,ChevronDown,X,Activity,Pause,Play,ArrowRight,MessageCircle,RotateCcw} from 'lucide'
import {create,restore,code,cash,names} from './game'
import {tip} from './coach'
const $=s=>document.querySelector(s), dialog=$('dialog')
const icon=s=>'<i data-lucide="'+s+'"></i>',icons=()=>createIcons({icons:{Spade,GraduationCap,History,Settings,Volume2,VolumeX,Sparkles,SendHorizontal,ChevronRight,ChevronDown,X,Activity,Pause,Play,ArrowRight,MessageCircle,RotateCcw}})
const load=(key,fallback)=>JSON.parse(localStorage.getItem(key)||'null')??fallback,save=(key,value)=>localStorage.setItem(key,JSON.stringify(value))
let prefs=load('prefs',{frequency:'Every decision',sound:true,speed:650}),past=load('past',[]),saved=load('current'),g=saved?restore(saved):create(1,undefined,true)
let timer,amount,customSize=false,muted=!!(prefs.mute||prefs.hand||sessionStorage.getItem('muted')),advice,ac
function ping(){
 if(!prefs.sound||!ac)return
 const osc=ac.createOscillator(),gain=ac.createGain()
 osc.frequency.value=720+Math.random()*180;gain.gain.setValueAtTime(.034,ac.currentTime);gain.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+.06)
 osc.connect(gain).connect(ac.destination);osc.start();osc.stop(ac.currentTime+.065)
}
function card(c){
 const suit={spades:'♠',clubs:'♣',diamonds:'♦',hearts:'♥'}[c.suit]
 return `<span class="card ${'♥♦'.includes(suit)?'red':''}"><b>${c.rank==='T'?'10':c.rank}</b><small>${suit}</small><strong>${suit}</strong></span>`
}
const backs='<div class="backs"><i></i><i></i></div>'
function chips(){return '<span class="pile"><i class="chip blue"></i><i class="chip"></i><i class="chip gold"></i></span>'}
function seat(s,i){
 const active=g.turn===i,fold=g.folded[i],dealer=g.record.button===i,show=g.done&&!fold&&g.folded.filter(Boolean).length<5
 return `<div class="seat s${i} ${fold?'fold':''} ${active?'active':''}">
 ${i?show?'<div class="reveal">'+g.cards[i].map(card).join('')+'</div>':fold?'':backs:'<div class="hero">'+g.cards[0].map(card).join('')+'</div>'}
 <div class="name">${i?'<img src="/'+i+'.svg" alt="">':''}<div>${names[i]}${!i?' <small>'+g.position+'</small>':''}<b>${cash(s.stack)}</b></div>${dealer?'<u>D</u>':''}</div>
 ${i?'<small class="tag">'+(g.payouts[i]?'Won '+cash(g.payouts[i]):fold?'Folded':active?'Thinking…':g.tags[i]||'')+'</small>':''}</div>`
}
function actArea(){
 if(g.done)return `<div class="end"><b>${g.result}</b><button data-do="retry">Replay</button><button class="gold" data-do="next">${!g.seats[0].stack?'Rebuy €200':'Next hand'} ${icon('arrow-right')}</button></div>`
 if(g.turn!==0)return `<div class="end">Waiting for ${names[g.turn]}… ${g.folded[0]?'<button data-do="skip">Skip to result</button>':''}</div>`
 const {actions,chipRange:r}=g.legal
 const clamp=n=>Math.min(r.max,Math.max(r.min,Math.round(n)))
 amount=r?clamp(g.board.length?g.pot*.6:5):0
 return `<div class="size">${r?`<input type="range" min="${r.min}" max="${r.max}" value="${amount}" aria-label="Bet amount"><div>${[['Min',r.min],['½ pot',g.seats[0].betSize+g.cost+(g.pot+g.cost)/2],['Pot',g.seats[0].betSize+g.cost+g.pot+g.cost],['All in',r.max]].map(([label,n])=>`<button data-size="${clamp(n)}">${label}</button>`).join('')}</div>`:''}</div>
 <div class="buttons"><button data-act="fold">Fold</button><button data-act="${g.cost?'call':'check'}">${g.cost?'Call '+cash(g.cost):'Check'}</button>${r?`<button class="gold" data-act="${actions.includes('bet')?'bet':'raise'}">${actions.includes('bet')?'Bet':'Raise to'} <span id="value">${cash(amount)}</span></button>`:''}</div>`
}
function coach(){
 const hide=!requested&&(muted||prefs.frequency==='On request'||(g.turn===0&&((prefs.frequency==='Occasional'&&g.board.length===3)||(prefs.frequency==='Big decisions'&&g.cost<g.seats[0].stack*.1))))
 if(automatic&&!hide&&g.turn===0&&state==='LOCAL')return suggest()
 const [title,why]=advice.map(v=>v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'))
 const chatAllowed=!hide&&state!=='WAIT'&&(!android||state==='LIVE')
 const alternative=advice[0].startsWith('Raise')?'Why not call?':advice[0].startsWith('Check')?'Why not bet?':advice[0].startsWith('Bet')?'Why not check?':g.turn===0&&g.legal.actions.includes('raise')?'Why not raise?':'Why not call?'
 const content=`<div class="coachhead">${icon('sparkles')} Riverwise Coach<button data-do="mute" aria-label="${muted?'Unmute':'Mute'} coach">${icon(muted?'play':'pause')}</button></div>
 ${hide?'<p>Tips '+(muted?'paused':'on standby')+'.</p><button data-do="hint">Show hint</button>':`<div class="advice"><small>${g.turn===0?(savedAI?'Saved AI · GPT-6 Luna':labels[state]):'Table note'}</small><h2>${title}</h2><p>${why}</p></div>`}
 ${automatic&&!hide&&g.turn===0?controls(state):''}
 ${chatAllowed?`<div class="answer" aria-live="polite"></div>
 ${!busy&&!problem&&!discussion.length&&g.turn===0?'<button class="quick" data-do="challenge">'+alternative+'</button>':''}
 <form class="question"><input placeholder="Ask about this play…" aria-label="Ask your coach" maxlength="400" required ${busy?'disabled':''}><button type="submit" aria-label="Send question" ${busy?'disabled':''}>${icon('send-horizontal')}</button></form>`:''}`
 const field=document.activeElement,writing=field?.matches('form input'),draft=writing?field.value:''
 $('#coach').innerHTML=content
 $('#mob').innerHTML=`<button data-do="coach" aria-label="Open coach">${icon('sparkles')} ${hide?'Coach':automatic&&g.turn===0?(state==='LIVE'?(savedAI?'Saved AI · ':'Live AI · ')+title:state==='WAIT'?'Asking AI…':state==='PAIR'?'Connect live AI':'Local · '+title):title} ${icon('chevron-right')}</button><button data-do="mute" aria-label="Toggle coaching">${icon(muted?'play':'pause')}</button>`
 if(dialog.open&&dialog.dataset.page==='coach')modal('coach',content)
 renderConversation()
 if(writing&&draft&&state!=='WAIT'){const target=$(dialog.open?'dialog form input':'#coach form input');if(target){target.value=draft;target.focus()}}
 icons()
}
function log(rows){return rows.map(([p,a])=>`<div class="row"><span>${p}</span><b>${a}</b></div>`).join('')}
function draw(){
 clearTimeout(timer);save('current',g.record)
 if(g.done&&past[0]?.number!==g.record.number){past.unshift(structuredClone(g.record));past=past.slice(0,100);save('past',past)}
 $('#number').textContent=(g.record.intro?'Guided hand':'Hand #'+g.record.number)+'  ·  '+g.street
 $('#sound').innerHTML=icon(prefs.sound?'volume-2':'volume-x')
 $('#play').innerHTML=`<div class="middle"><div class="pot">${chips()} Pot <b>${cash(g.pot)}</b></div><div class="board">${Array.from({length:5},(_,i)=>g.board[i]?card(g.board[i]):'<span class="slot"></span>').join('')}</div><div class="status">${g.done?'Hand complete':g.turn===0?'Your turn':g.street}</div></div>`+g.seats.map(seat).join('')
 $('#actions').innerHTML=actArea()
 $('#feed').innerHTML=`<div class="coachhead">${icon('activity')} Hand activity</div><div class="logs">${log(g.log.slice().reverse())}</div>`
 customSize=false;cancel();discussion=[];lastQ='';problem='';busy=false;requested=false;state='LOCAL';advice=tip(g);savedAI=false
 const previous=load('coach-decision',null)
 if(g.turn===0&&previous?.key===JSON.stringify(g.record)){
  state='LIVE';savedAI=true;discussion=previous.discussion;applyRecommendation(previous.advice)
 }else localStorage.removeItem('coach-decision')
 coach()
 if(g.turn>0)timer=setTimeout(()=>{g.bot();ping();draw()},prefs.speed)
}
function modal(page,html){
 dialog.dataset.page=page;dialog.innerHTML='<button data-do="close" aria-label="Close">'+icon('x')+'</button>'+html
 if(!dialog.open)dialog.showModal();icons()
}
const lessons=[
 ['Position','Acting later gives you more information. The dealer button acts last after the flop.','Which seat sees everyone else act first after the flop?',['Small blind','Button'],1,'The button can watch bets and checks before deciding.'],
 ['Pocket pairs','A small pair often wants a cheap flop. Even if you hit a third six, you still need an opponent willing to pay.','Does a deep stack alone guarantee a profitable call?',['Yes','No'],1,'Position, the price and the risk of a re-raise all matter.'],
 ['Pot odds','On the river, divide the cost to call by the pot including your call.','The pot is €30 after a bet. It costs €10 to call. How often must you win to break even, ignoring ties?',['25%','33%'],0,'€10 divided by the final €40 pot gives 25%.'],
 ['Reading a raise','A player who raises first with five opponents behind usually needs stronger cards than one who raises against just the blinds.','Who generally opens with more hands?',['First player','Button'],1,'Fewer players remain who could have a better hand.']]
function settings(){
 modal('settings',`<h2>Table settings</h2><label>Coach frequency<select id="freq">${['Every decision','Occasional','Big decisions','On request'].map(f=>`<option ${f===prefs.frequency?'selected':''}>${f}</option>`).join('')}</select></label><label>Opponent speed<select id="speed">${[[250,'Fast'],[650,'Normal'],[1500,'Relaxed']].map(([n,s])=>`<option value="${n}" ${n===prefs.speed?'selected':''}>${s}</option>`).join('')}</select></label><label>Mute coaching<select id="mute">${['Off','This hand','This session','Until enabled'].map((s,i)=>`<option value="${i}" ${(muted?prefs.mute?3:prefs.hand?1:2:0)===i?'selected':''}>${s}</option>`).join('')}</select></label><p>Practice chips only. Empty seats rebuy for €200. Your last 100 hands stay on this device.</p><p>Local tips are estimates. Live AI is labelled separately. ${location.hostname==='riverwise.invalid'?'Live advice requires home Wi-Fi and the Mac. Only your cards and public actions go to the model.':'Live coaching sends your cards, public table action and questions to OpenRouter.'}</p><small>Art by Personas by Draftbit · CC BY 4.0 via DiceBear</small>`)
}
document.onchange=e=>{
 const {id,value}=e.target
 if(!['freq','speed','mute'].includes(id))return
 if(id==='freq')prefs.frequency=value
 if(id==='speed')prefs.speed=+value
 requested=false
 if(id==='mute'){if(value==='2')sessionStorage.setItem('muted','1');else sessionStorage.removeItem('muted');muted=value!=='0';prefs.mute=value==='3';prefs.hand=value==='1'}
 save('prefs',prefs);coach()
}
function size(n,manual=true){customSize=manual;amount=+n;$('#value').textContent=cash(amount);$('input[type=range]').value=amount}
document.oninput=e=>{if(e.target.type==='range')size(e.target.value)}
document.onclick=e=>{
 const btn=e.target.closest('button');if(!btn)return
 if(prefs.sound&&!ac&&window.AudioContext)ac=new AudioContext()
 const {do:d,act,size:n,lesson,choice,review}=btn.dataset
 if(d==='retry'){const rec=structuredClone(g.record);rec.moves=rec.moves.slice(0,rec.intro?1:0);g=restore(rec);if(past[0]?.number===rec.number){past.shift();save('past',past)}draw()}
 if(n)return size(n)
 if(act&&g.turn===0){g.act(act,/raise|bet/.test(act)?amount:undefined);ping();draw();return}
 if(d==='next'){if(prefs.hand){muted=false;prefs.hand=false;save('prefs',prefs)}g=create(g.record.number+1,g.seats.map(s=>s.stack));draw()}
 if(d==='skip'){while(!g.done&&g.turn>0)g.bot();draw()}
 if(d==='sound'){prefs.sound=!prefs.sound;save('prefs',prefs);$('#sound').innerHTML=icon(prefs.sound?'volume-2':'volume-x');icons();ping()}
 if(d==='mute'){requested=false;muted=!muted;if(muted)sessionStorage.setItem('muted','1');else sessionStorage.removeItem('muted');prefs.mute=false;prefs.hand=false;save('prefs',prefs);coach()}
 if(d==='coach'){modal('coach',$('#coach').innerHTML);coach()}
 if(d==='challenge')return discuss(btn.textContent)
 if(d==='retryQ')return discuss(lastQ)
 if(d==='live'||(d==='hint'&&automatic&&g.turn===0&&state!=='LIVE'))return suggest()
 if(d==='hint'){requested=true;coach()}
 if(d==='settings')settings()
 if(d==='close'||d==='table')dialog.close()
 if(d==='history')modal('history','<h2>Hand history</h2><p>Current hand</p>'+log(g.log)+'<hr>'+past.map((r,i)=>`<button class="list" data-review="${i}">Hand #${r.number} ${icon('chevron-right')}</button>`).join(''))
 if(review!=null){const h=restore(structuredClone(past[review]));modal('review','<h2>Hand #'+h.record.number+'</h2><div class="board">'+h.cards[0].map(card).join('')+'</div>'+log(h.log)+'<button data-do="history">Back to history</button>')}
 if(d==='learn')modal('learn','<h2>Lessons</h2><p>Pick any topic. Your seat is saved.</p>'+lessons.map(([name],i)=>`<button class="list" data-lesson="${i}">${load('lesson'+i,false)?'✓ ':''}${name}${icon('chevron-right')}</button>`).join(''))
 if(lesson!=null){const [title,why,q,options,correct,reason]=lessons[lesson]
 if(+choice===correct)save('lesson'+lesson,true)
 modal('lesson',`<h2>${title}</h2><p>${why}</p><h3>${q}</h3>${options.map((v,i)=>`<button class="list" data-lesson="${lesson}" data-choice="${i}">${v}</button>`).join('')}${choice!=null?'<p>'+(+choice===correct?'Correct. ':'Try again. ')+reason+'</p>':''}<button data-do="learn">All lessons</button>`)}
}
document.addEventListener('submit',async e=>{
 e.preventDefault();if(e.target.id==='pairing'){suggest(e.target.querySelector('input').value);return}
 const input=e.target.querySelector('input'),q=input.value.trim()
 input.value='';discuss(q)
},true)
draw()
if('serviceWorker' in navigator&&location.protocol==='http:')navigator.serviceWorker.register('/sw.js')
