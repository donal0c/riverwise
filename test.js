import {create,restore,equity} from './game'
let g=create(1,undefined,true)
if(g.turn!==0||g.pot!==3)throw Error('Intro')
for(let k=1;k<=300;k++){
 g=create(k,Array.from({length:6},()=>1+Math.floor(Math.random()*250)))
 while(!g.done){
 const l=g.legal
 if(k%3===0&&l.chipRange)g.act(l.actions.includes('raise')?'raise':'bet',l.chipRange.max)
 else if(!g.turn)g.act(g.cost?'call':'check')
 else g.bot()
 }
 if(g.seats.reduce((a,s)=>a+s.stack,0)!==g.record.stacks.reduce((a,b)=>a+b,0)){console.log(g.record.stacks,g.seats,g.log,g.payouts);throw Error('chips')}
 const copy=restore(JSON.parse(JSON.stringify(g.record)))
 if(JSON.stringify([copy.cards,copy.board,copy.seats])!==JSON.stringify([g.cards,g.board,g.seats]))throw Error('Replay')
}
console.log('300 hands, chip balances and replays passed')
