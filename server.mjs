import {config,guest} from './settings.mjs'
import http from 'node:http'
import fs from 'node:fs'
import {promisify} from 'node:util'
import {execFile} from 'node:child_process'
const port=Number(process.env.PORT||34951), model=process.env.RIVERWISE_MODEL||'openai/gpt-6-luna'
let secret, count=0
setInterval(()=>count=0,60000).unref()
export async function serve(req,res,guestRequest=false,android=false){
 const send=(status,body,type='text/plain')=>{res.writeHead(status,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});res.end(body)}
 if(!guestRequest&&!['localhost','127.0.0.1'].includes(req.headers.host?.split(':')[0]))return send(403,'Local access only')
 if(req.url==='/coach'){
 if(req.method!=='POST'||(!android&&req.headers.origin!=='http://'+req.headers.host)||req.headers['content-type']!=='application/json')return send(403,'Denied')
 if(++count>12)return send(429,'Try again in a minute')
 try{
 let body='';for await(const chunk of req){body+=chunk;if(body.length>12000)return send(413,'Too long')}
 const input=JSON.parse(body)
 if(!secret&&!process.env.OPENROUTER_API_KEY&&!config.keyHelper)return send(503,'No model key configured. Local tips still work.')
 secret ||= process.env.OPENROUTER_API_KEY||(await promisify(execFile)('python3',[config.keyHelper,'OpenRouter','local-dev'],{timeout:25000})).stdout.trim()
 const automatic=input.mode==='decision'
 const rules=automatic?'You coach six-max practice poker. It is the turn of You. Return JSON only with action (exactly one lower-case legal action supplied), amount (integer total only for bet or raise, otherwise 0), and why (2 short sentences in plain English, max 50 words). Avoid poker shorthand. Explain the key cards, price or position and why the best alternative is less appealing. Check when free if you would fold. Never assume hidden cards or invent percentages. If marginal acknowledge uncertainty.':''
 const {conversation=[],recommendation,question,...facts}=input
 const seats=facts.seatsClockwise
 let order=''
 if(Array.isArray(seats)&&seats.length===6&&seats.some(s=>s.button)){
  const start=seats.findIndex(s=>s.button)+1
  const active=seats.slice(start).concat(seats.slice(0,start)).filter(s=>!s.folded&&s.stack>0).map(s=>s.name)
  order='Postflop order if remaining players continue, first to last: '+active.join(', ')+'. '
  if(active.at(-1)==='You')order+='You act LAST after the flop, in position against all remaining opponents. '
  if(active[0]==='You')order+='You act FIRST after the flop. '
 }
 const messages=[{role:'system',content:rules||'You are Riverwise, a patient coach for simulated six-handed no-limit holdem. Answer only poker questions in 2-4 short plain sentences, max 75 words. Reply directly to the latest question. Explain a term by quoting it first. For "last term" look at the END of your most recent reply. Use the actual price, cards and seats when relevant. Compare alternatives when asked and explain when you might change your mind. If checking is free, the alternative is a bet, not a raise. Correct mistakes openly. Never claim solver results or invent statistics or hidden cards. Avoid jargon and markdown.'},
 {role:'user',content:'My current decision in a practice hand: '+JSON.stringify(facts)+' '+order+'Use this order. A squeeze requires a raise and at least one caller before a re-raise. Pressure behind makes speculative calls less appealing.'}]
 if(!automatic){
  if(recommendation)messages.push({role:'assistant',content:recommendation.play+'. '+recommendation.why})
  for(const entry of conversation.slice(-5))messages.push({role:'user',content:entry.question},{role:'assistant',content:entry.answer})
  messages.push({role:'user',content:question})
 }
 const response=await fetch('https://openrouter.ai/api/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},body:JSON.stringify({model,...(automatic?{response_format:{type:'json_object'}}:{}),reasoning:{effort:'low'},max_tokens:800,messages}),signal:AbortSignal.timeout(25000)})
 const answer=(await response.json()).choices?.[0]?.message?.content
 if(!answer?.trim()){console.warn('Provider status',response.status);throw Error()}
 if(automatic){
 const {action,amount,why}=JSON.parse(answer)
 if(!input.legal?.actions?.includes(action)||typeof why!=='string'||!why.trim())throw Error()
 if(action==='fold'&&input.toCall===0)throw Error()
 if(['raise','bet'].includes(action)&&(!Number.isInteger(amount)||amount<input.legal.chipRange.min||amount>input.legal.chipRange.max))throw Error()
 return send(200,JSON.stringify({action,amount,why:why.trim().slice(0,600)}),'application/json')
 }
 return send(200,answer)
 }catch{secret=null;return send(503,'Online coach unavailable. Local tips still work.')}
 }
 const name=req.url.split('?')[0].slice(1)||'index.html'
 if(guestRequest&&name==='index.html')return send(200,fs.readFileSync('public/index.html','utf8').replace('<b>D</b>','<b>'+guest[0]+'</b>').replace('Riverwise · Poker','Riverwise · '+guest).replace('No-Limit Hold’em',guest+' · Hold’em'),'text/html')
 if(!/^[a-zA-Z0-9_.-]+$/.test(name)||name.startsWith('.'))return send(404,'Missing')
 fs.readFile('public/'+name,(err,data)=>err?send(404,'Missing'):send(200,data,({html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml',woff2:'font/woff2',json:'application/json',webmanifest:'application/manifest+json',png:'image/png'})[name.split('.').pop()]))
}
if(process.argv[1]===new URL(import.meta.url).pathname)http.createServer((req,res)=>serve(req,res)).listen(port,'127.0.0.1',()=>console.log('Riverwise http://127.0.0.1:'+port,model))
