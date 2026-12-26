import {dir,homeSettings} from './settings.mjs'
import fs from 'node:fs'
import https from 'node:https'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const host=execFileSync('/usr/sbin/ipconfig',['getifaddr',homeSettings().device],{encoding:'utf8'}).trim()
const html=await(await fetch('http://127.0.0.1:34953/android')).text()
const pin=html.match(/>(\d{6})</)?.[1]
assert.ok(pin)
const game={mode:'decision',game:'6-max cash €1/€2',seat:'UTG',cards:['9h','4c'],board:[],toCall:2,pot:3,stacks:[317,144,144,144,194,257],actions:[['Marcus','SB €1'],['Maya','BB €2']],legal:{actions:['fold','call','raise'],chipRange:{min:4,max:317}}}
function post(headers,hand=game){
 return new Promise((ok,fail)=>{
 const req=https.request({hostname:host,port:34954,path:'/coach',method:'POST',ca:fs.readFileSync(dir+'/home.pem'),headers:{'Content-Type':'application/json',...headers}},res=>{
 let data='';res.on('data',c=>data+=c);res.on('end',()=>ok({status:res.statusCode,session:res.headers['x-session'],data}))
 });req.on('error',fail);req.end(JSON.stringify(hand))
 })
}
assert.equal((await post({})).status,401)
const first=await post({'X-Pair':pin})
console.log(first.status,first.data)
assert.equal(first.status,200);assert.ok(first.session)
assert.equal((await post({'X-Pair':pin})).status,401)
const flop=await post({'X-Riverwise':first.session},{...game,seat:'BB',cards:['6h','6s'],board:['As','Tc','7h'],pot:10,toCall:0,actions:[['BTN','Raise €5'],['SB','Fold'],['You','Call €3']],legal:{actions:['check','bet'],chipRange:{min:2,max:312}}})
console.log(flop.status,flop.data);assert.equal(flop.status,200)
