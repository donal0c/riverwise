import {dir,guest,sessionName,homeSettings} from './settings.mjs'
const {hostname,device,service,signature,prefix}=homeSettings()
import {serve} from './server.mjs'
import http from 'node:http'
import https from 'node:https'
import {randomInt} from 'node:crypto'
import fs from 'node:fs'
import {randomBytes} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import QRCode from 'qrcode'
const host=hostname+':34952',base='http://'+host
const run=(bin,...args)=>execFileSync('/usr/sbin/'+bin,args,{encoding:'utf8',timeout:1500,stdio:['ignore','pipe','ignore']}).trim()
function network(){
 try{
 const ip=run('ipconfig','getifaddr',device)
 const info=execFileSync('/usr/sbin/scutil',[],{encoding:'utf8',timeout:1500,input:'show State:/Network/Service/'+service+'/IPv4\n'})
 if(ip.startsWith(prefix)&&info.includes(signature))return ip
 }catch{}
}
const token=()=>randomBytes(24).toString('hex')
fs.mkdirSync(dir,{recursive:true,mode:0o700})
const keyfile=dir+'/'+sessionName+'-session'
if(!fs.existsSync(keyfile))fs.writeFileSync(keyfile,token(),{mode:0o600,flag:'wx'})
const cookie='rw_'+sessionName+'='+fs.readFileSync(keyfile,'utf8').trim()
let invite='',expiry=0,ip,listener
let download='',secure,pin='',validUntil=0,attempts=0
const androidFile=dir+'/android-session'
if(!fs.existsSync(androidFile))fs.writeFileSync(androidFile,token(),{mode:0o600,flag:'wx'})
const androidSession=fs.readFileSync(androidFile,'utf8').trim()
function androidHandler(req,res){
 res.setHeader('Cache-Control','no-store')
 if(req.url!=='/coach'||req.method!=='POST'||!req.socket.remoteAddress.startsWith(prefix)){res.writeHead(403);return res.end()}
 if(req.headers['x-riverwise']!==androidSession){
  if(!pin||Date.now()>validUntil||attempts>=5||req.headers['x-pair']!==pin){
   if(req.headers['x-pair'])attempts++
   res.writeHead(401);return res.end()
  }
  pin='';validUntil=0
  res.setHeader('X-Session',androidSession)
 }
 return serve(req,res,true,true)
}
function page(html){return '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><meta charset="utf-8"><title>Riverwise · Guest</title><style>body{background:#0e1518;color:#f8eed9;text-align:center;font:17px/1.5 system-ui;margin:9vh auto;padding:16px;max-width:480px}h1{font:36px Georgia;color:#efc888}img{border-radius:16px;width:min(86%,330px)}p{color:#c0d7d4}</style><h1>Riverwise ♠</h1>'+html}
function headers(res){
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Type','text/html; charset=utf-8')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('X-Frame-Options','DENY')
}
function deny(res){res.writeHead(403);res.end(page('<p>Scan a fresh invite from the Mac to open the guest table.</p>'))}
http.createServer(async(req,res)=>{
 headers(res)
 if(req.headers.host!=='127.0.0.1:34953'||!['/','/android'].includes(req.url)||req.method!=='GET')return deny(res)
 if(!listener?.listening)return res.end(page('<p>Waiting for the home network. Reload when connected.</p>'))
 if(req.url==='/android'){
  if(!secure?.listening)return res.end(page('<p>Home coach unavailable.</p>'))
  if(!pin||Date.now()>validUntil||attempts>=5){download=token();pin=String(randomInt(100000,1000000));attempts=0;validUntil=Date.now()+600000}
  const qr=await QRCode.toDataURL('http://'+ip+':34952/update/'+download+'/Riverwise.apk',{width:480,margin:4})
  return res.end(page('<h2>Android · Riverwise 0.2</h2><img style="max-width:235px" alt="Android installer" src="'+qr+'"><p>Scan on home Wi-Fi to download the update. Install over Riverwise to keep your hands.</p><h1 style="letter-spacing:8px">'+pin+'</h1><p>Tap Connect live AI in Riverwise and enter this code. Valid until '+new Date(validUntil).toLocaleTimeString('en-IE')+'. Refresh for a new code after use or expiry.</p>').replace('Riverwise · Guest','Riverwise · Android'))
 }
 if(Date.now()>expiry){invite=token();expiry=Date.now()+600000}
 const qr=await QRCode.toDataURL(base+'/join#'+invite,{width:500,margin:4})
 res.end(page('<h2>'+guest+'’s table</h2><img alt="Scan to play" src="'+qr+'"><p>Scan with the iPhone camera while on home Wi-Fi. Open in Safari and bookmark the table after it loads.</p><p>Single use · Valid until '+new Date(expiry).toLocaleTimeString('en-IE')+'<br>Reload for another invite after use or expiry.</p>'))
}).listen(34953,'127.0.0.1')
function handle(req,res){
 headers(res)
 if(!req.socket.remoteAddress.startsWith(prefix)||![host,ip+':34952'].includes(req.headers.host?.toLowerCase()))return deny(res)
 if(download&&validUntil>Date.now()&&req.url==='/update/'+download+'/Riverwise.apk'&&['GET','HEAD'].includes(req.method)){
  const file='installers/Riverwise.apk'
  if(!fs.existsSync(file))return deny(res)
  res.writeHead(200,{'Content-Type':'application/vnd.android.package-archive','Content-Disposition':'attachment; filename="Riverwise.apk"','Content-Length':fs.statSync(file).size})
  if(req.method==='HEAD')return res.end()
  return fs.createReadStream(file).pipe(res)
 }
 if(req.url==='/join'&&req.method==='GET'){
 return res.end(page(`<p>Opening the guest table…</p><script>
 const code=location.hash.slice(1);history.replaceState(null,'','/join');
 fetch('/pair',{method:'POST',headers:{'X-Riverwise':code}}).then(r=>{if(r.ok)location.replace('/');else document.querySelector('p').textContent='Scan a fresh code from the Mac.'}).catch(()=>document.querySelector('p').textContent='Reconnect to home Wi-Fi and scan again.')
 </script>`))
 }
 if(req.url==='/pair'&&req.method==='POST'&&req.headers.origin==='http://'+req.headers.host&&invite&&expiry>Date.now()&&req.headers['x-riverwise']===invite){
 invite='';expiry=0
 res.setHeader('Set-Cookie',cookie+'; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax')
 res.writeHead(204);return res.end()
 }
 if(!req.headers.cookie?.split('; ').includes(cookie))return deny(res)
 return serve(req,res,true)
}
function update(){
 const next=network()
 if(ip===next)return
 if(listener){listener.close();listener.closeAllConnections();listener=null}
 if(secure){secure.close();secure.closeAllConnections();secure=null}
 ip=next
 if(ip){
 secure=https.createServer({key:fs.readFileSync(dir+'/home.key'),cert:fs.readFileSync(dir+'/home.pem')},androidHandler)
 secure.listen(34954,ip)
 listener=http.createServer(handle);listener.listen(34952,ip)}
}
update();setInterval(update,15000)
