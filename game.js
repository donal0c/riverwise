import {Table} from 'poker-ts'
import {replay} from './random'
import {rankCards,rankDescription,evaluateCards} from 'phe'
export const names=['You','Lena','Finn','Sofia','Marcus','Maya']
export const code=c=>c.rank+c.suit[0]
export const cash=n=>'€'+n
const ranks='23456789TJQKA', deck=[...ranks].flatMap(r=>[...'shdc'].map(s=>r+s))
const sum=arr=>arr.reduce((a,b)=>a+b,0)
export function equity(cards,board,n,samples=400){
 const known=[...cards,...board].map(code), pack=deck.filter(c=>!known.includes(c))
 let total=0
 for(let k=0;k<samples;k++){
 for(let i=0;i<5-board.length+2*n;i++){let j=i+Math.floor(Math.random()*(pack.length-i));[pack[i],pack[j]]=[pack[j],pack[i]]}
 const b=known.slice(2).concat(pack.slice(0,5-board.length)),score=evaluateCards(known.slice(0,2).concat(b))
 let ties=1
 for(let i=5-board.length;i<5-board.length+2*n;i+=2){
 let v=evaluateCards(b.concat(pack[i],pack[i+1]))
 if(v<score){ties=0;break}if(v===score)ties++
 }
 if(ties)total+=1/ties
 }
 return total/samples
}
export function create(number=1,stacks=Array(6).fill(200),intro=false){
 let g
 do{g=restore({number,stacks:stacks.map(x=>x||200),button:(number+1)%6,draws:[],moves:[],intro})}
 while(intro&&g.cards[0].map(code).sort().join()!=='6h,6s')
 if(intro)g.act('fold')
 return g
}
export function restore(record){
 replay(record.draws)
 const t=new Table({smallBlind:1,bigBlind:2},6)
 record.stacks.forEach((v,i)=>t.sitDown(i,v));t.startHand(record.button)
 let g={record,t,cards:t.holeCards().slice(0,6),board:[],street:'Preflop',log:[],tags:[],folded:[],payouts:[],done:false,
 get turn(){return this.done?-1:t.playerToAct()},
 get seats(){return this.finalSeats||t.seats().map(s=>s||{stack:0,betSize:0})},
 get pot(){return this.done?this.finalPot:sum(record.stacks)-sum(this.seats.map(s=>s.stack))},
 get cost(){let s=this.seats,p=s[this.turn];return Math.min(p.stack,Math.max(...s.map(x=>x.betSize))-p.betSize)},
 get position(){return ['BTN','SB','BB','UTG','HJ','CO'][(6-record.button)%6]},
 get legal(){const l=t.legalActions();if(!l.chipRange?.max)delete l.chipRange;return l},
 get hand(){return this.board.length?rankDescription[rankCards([...this.cards[0],...this.board].map(code))]:this.cards[0][0].rank===this.cards[0][1].rank?'Pocket '+this.cards[0][0].rank+'s':'High card'},
 act(a,v){
 const i=this.turn,paid=a==='call'?this.cost:v
 try{t.actionTaken(a,v)}catch(e){console.error(i,a,v,this.legal,this.seats,this.log);throw e}record.moves.push([a,v])
 if(a==='fold')this.folded[i]=true
 this.tags[i]=a[0].toUpperCase()+a.slice(1)+(paid?' '+cash(paid):'')
 this.log.push([names[i],this.tags[i]])
 while(!t.isBettingRoundInProgress()){
 this.finalPot=this.pot
 t.endBettingRound();this.board=t.communityCards().slice()
 if(t.areBettingRoundsCompleted()){
 const before=this.seats.map(x=>x.stack)
 const paid=record.stacks.map((x,j)=>x-before[j])
 this.payouts=Array(6).fill(0)
 let prev=0
 for(const level of [...new Set(paid)].sort((a,b)=>a-b)){
 const pool=paid.map((x,j)=>j).filter(j=>paid[j]>=level)
 const amount=(level-prev)*pool.length;prev=level
 if(!amount)continue
 if(pool.length===1){before[pool[0]]+=amount;this.finalPot-=amount;continue}
 const eligible=pool.filter(j=>!this.folded[j])
 const scores=eligible.map(j=>eligible.length===1?0:evaluateCards(this.cards[j].concat(this.board).map(code)))
 const winners=eligible.filter((j,k)=>scores[k]===Math.min(...scores)).sort((a,b)=>(a-record.button+5)%6-(b-record.button+5)%6)
 winners.forEach((j,k)=>this.payouts[j]+=Math.floor(amount/winners.length)+(k<amount%winners.length?1:0))
 }
 this.finalSeats=before.map((stack,j)=>({stack:stack+this.payouts[j],betSize:0}))
 this.done=true
 this.result=this.payouts.map((x,j)=>x>0?names[j]+(j?' wins ':' win ')+cash(x):'').filter(Boolean).join(' · ')
 this.log.push(['Result',this.result]);break
 }
 this.tags=[];this.street=['','','','Flop','Turn','River'][this.board.length]
 this.log.push([this.street,this.board.map(code).join(' ')])
 }
 },
 bot(){
 const i=this.turn,{actions,chipRange:r}=this.legal
 const odds=equity(this.cards[i],this.board,5-this.folded.filter(Boolean).length,100)
 const bias=[0,-.025,.06,-.035,.04,.01][i],strength=odds+bias,price=this.cost/(this.pot+this.cost)
 const base=1/(6-this.folded.filter(Boolean).length)
 const aggressive=Math.random()<[.4,.45,.75,.35,.2,.6][i]
 if(r&&aggressive&&(strength>base*1.35||Math.random()<.07)&&this.cost<Math.max(6,this.pot*.36))
 return this.act(actions.includes('bet')?'bet':'raise',Math.min(r.max,Math.max(r.min,Math.round(this.pot*.65)+this.cost+this.seats[i].betSize)))
 this.act(!this.cost?'check':strength>=price*(this.board.length?1:.74)||Math.random()<.08?'call':'fold')
 }}
 for(let k=1;k<=2;k++){let i=(record.button+k)%6;g.tags[i]=(k===1?'SB ':'BB ')+cash(k);g.log.push([names[i],g.tags[i]])}
 const moves=record.moves;record.moves=[]
 moves.forEach(([a,v])=>g.act(a,v??undefined))
 return g
}
