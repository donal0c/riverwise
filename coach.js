import {cash,code,equity} from './game'
export function tip(g){
 if(g.done)return ['Hand complete',g.result+'. Review the decisions in History, or deal the next hand.']
 if(g.folded[0])return ['You folded','Watch how the hand plays out or skip to the result.']
 if(g.turn!==0)return ['Watch the table','Notice who bets first and how much they put in.']
 const [a,b]=g.cards[0],pair=a.rank===b.rank,price=g.cost,range=g.legal.chipRange
 const phrase=range?(g.legal.actions.includes('raise')?'Raise to ':'Bet ')+cash(Math.min(range.max,Math.max(range.min,5,Math.round(g.pot*.6)))):'Call '+cash(price)
 const high=[a,b].map(c=>'23456789TJQKA'.indexOf(c.rank)+2).sort((a,b)=>b-a)
 if(!g.board.length){
 if(!price)return ['Check','You can see the flop for free. Raising is another option with a strong starting hand.']
 if(price<=2&&range&&((pair&&high[0]>=6)||(high[0]>=13&&high[1]>=10)))return [phrase,pair?'You have a pair already. Raising can win the blinds now and gives fewer players a cheap chance to outdraw you.':'Two high cards give you a good chance to make a strong pair. Raising puts pressure on the blinds.']
 if(pair&&high[0]>=12)return [range?phrase:'Consider calling','A big pair is a strong starting hand. Consider the size of the raise and who made it.']
 if(pair||high[0]===14||high[1]>=10||a.suit===b.suit&&high[0]-high[1]<=2)return ['Close decision','Consider who raised and how many players can still act. A cheap flop is more attractive with deep stacks.']
 return ['Lean toward folding','Your cards have limited ways to make a strong hand. Save chips for a better spot.']
 }
 const n=5-g.folded.filter(Boolean).length
 const est=Math.round(equity(g.cards[0],g.board,n,1800)*100),need=Math.round(100*price/(price+g.pot))
 const strong=['Straight Flush','Four of a Kind','Full House','Flush','Straight','Three of a Kind'].includes(g.hand)
 const under=g.cards[0].rank===g.cards[1].rank&&g.board.every(c=>'23456789TJQKA'.indexOf(c.rank)>high[0]-2)
 const hint=!price?(strong&&range?'Consider betting':'Lean toward checking'):est<need-10?'Lean toward folding':'Weigh the call'
 return [hint,(under?'Every board card is higher than your pair. ':g.hand+'. ' )+(price?'Calling costs '+cash(price)+' for a '+cash(price+g.pot)+' pot ('+need+'% before further bets). ':'Checking is free. ' )+'Estimated share against '+n+' random hand'+(n>1?'s':'')+' is '+est+'%. Bettors may hold stronger cards.']
}
export function context(g){
 return {game:'6-max cash €1/€2',seat:g.position,seatsClockwise:['You','Lena','Finn','Sofia','Marcus','Maya'].map((name,i)=>({name,button:g.record.button===i,folded:!!g.folded[i],stack:g.seats[i].stack})),cards:g.cards[0].map(code),board:g.board.map(code),pot:g.pot,stacks:g.seats.map(s=>s.stack),actions:g.log,legal:g.turn===0?g.legal:null,toCall:g.turn===0?g.cost:null}
}
