import {guest,homeSettings} from './settings.mjs'
const {device,hostname}=homeSettings()
import jsQR from 'jsqr'
import {PNG} from 'pngjs'
import assert from 'node:assert/strict'
import http from 'node:http'
import {execFileSync} from 'node:child_process'
const ip=execFileSync('/usr/sbin/ipconfig',['getifaddr',device],{encoding:'utf8'}).trim()
const html=await (await fetch('http://127.0.0.1:34953/')).text()
const img=PNG.sync.read(Buffer.from(html.match(/base64,([^"]+)/)[1],'base64'))
const link=new URL(jsQR(img.data,img.width,img.height).data)
assert.equal(link.hostname,hostname)
function get(path,headers={},body){
 return new Promise((resolve,reject)=>{
 const req=http.request({hostname:ip,port:34952,path,method:body?'POST':'GET',headers:{Host:link.host,...headers}},res=>{
 let data='';res.on('data',c=>data+=c);res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,data}))
 });req.on('error',reject);req.end(body)
 })
}
assert.equal((await get('/')).status,403)
assert.equal((await get('/join')).status,200)
const pair=()=>get('/pair',{Origin:link.origin,'X-Riverwise':link.hash.slice(1)},'pair')
const r=await pair()
assert.equal(r.status,204)
assert.equal((await pair()).status,403)
const Cookie=r.headers['set-cookie'][0].split(';')[0]
assert.ok((await get('/',{Cookie})).data.includes(guest+' · Hold’em'))
assert.equal((await get('/app.js',{Cookie})).status,200)
assert.equal((await get('/coach',{Cookie,Origin:'http://example.org','Content-Type':'application/json'},'{}')).status,403)
assert.ok((await (await fetch('http://127.0.0.1:34951/')).text()).includes('<b>D</b>'))
console.log('QR decoded, access control, single-use, guest, assets, origin and host checks passed')
const response=await get('/coach',{Cookie,Origin:link.origin,'Content-Type':'application/json'},JSON.stringify({question:'What is the dealer button in poker?'}))
console.log('Coach status',response.status,'length',response.data.length)
assert.equal(response.status,200)
