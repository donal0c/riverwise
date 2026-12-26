import {context} from './coach'
let serial=0,pending
export const android=location.hostname==='riverwise.invalid'
export const automatic=android||['127.0.0.1','localhost'].includes(location.hostname)
export const needsPairing=()=>android&&!window.RiverwiseAndroid?.paired()
export function cancel(){serial++;clearTimeout(pending?.timer);pending=null}
export function askLive(game,pin,finish,chat=null){
 cancel()
 const id=serial,body=JSON.stringify({...context(game),...(chat||{mode:'decision'})})
 pending={id,game,finish,chat,timer:setTimeout(()=>window.onCoachReply(id,'OFFLINE'),63000)}
 if(!android){
  fetch('/coach',{method:'POST',headers:{'Content-Type':'application/json'},body}).then(async res=>window.onCoachReply(id,res.ok?await res.text():res.status===429?'LIMIT':'PROVIDER')).catch(()=>window.onCoachReply(id,'OFFLINE'))
  return
 }
 try{window.RiverwiseAndroid.advise(id,body,pin)}catch{window.onCoachReply(id,'OFFLINE')}
}
window.onCoachReply=(id,raw)=>{
 if(!pending||id!==serial)return
 const {game,finish,chat}=pending
 cancel()
 if(['PAIR','LIMIT','OFFLINE','PROVIDER'].includes(raw))return finish(raw)
 if(chat)return finish('CHAT',raw)
 let suggestion
 try{
  const {action,amount,why}=JSON.parse(raw)
  if(!game.legal.actions.includes(action)||typeof why!=='string'||!why.trim())throw Error()
  const r=game.legal.chipRange
  if(['bet','raise'].includes(action)&&(!r||!Number.isInteger(amount)||amount<r.min||amount>r.max))throw Error()
  const title={fold:'Fold',check:'Check',call:'Call €'+game.cost,bet:'Bet €'+amount,raise:'Raise to €'+amount}[action]
  suggestion=[title,why]
 }catch{return finish('PROVIDER')}
 finish('LIVE',suggestion)
}
export const labels={
 LIVE:'Live AI · GPT-6 Luna',PAIR:'Local tip · Connect live AI',WAIT:'Local tip · Asking AI…',OFFLINE:'Local tip · Mac unreachable',LIMIT:'Local tip · Please wait a minute',PROVIDER:'Local tip · AI unavailable',LOCAL:'Local tip'
}
export function controls(state){
 if(state==='LIVE'||state==='WAIT')return ''
 if(state==='PAIR')return '<p>On home Wi-Fi, enter the six-digit code from your Mac. Live AI sends your cards and the public table action to OpenRouter through your Mac.</p><form id="pairing"><input required type="password" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="off" placeholder="Pairing code" aria-label="Pairing code"><button type="submit">Connect</button></form>'

 return (state==='OFFLINE'?'<p>Use home Wi-Fi and keep your Mac awake.</p>':'')+'<button data-do="live">Ask live AI</button>'
}
