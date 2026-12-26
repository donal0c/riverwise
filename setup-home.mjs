// Run once on a trusted private /24 network. No local settings are tracked.
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import {dir,file,config} from './settings.mjs'
process.umask(0o077)
const run=(bin,args,input)=>execFileSync(bin,args,{encoding:'utf8',input}).trim()
const sc=command=>run('/usr/sbin/scutil',[],command+'\n')
if(process.platform!=='darwin')throw Error('The home relay requires macOS')
if(!fs.existsSync(file)){
 const network=sc('show State:/Network/Global/IPv4')
 const device=network.match(/PrimaryInterface : (en\d+)/)?.[1]
 const service=network.match(/PrimaryService : ([A-Fa-f0-9-]+)/)?.[1]
 const signature=sc('show State:/Network/Service/'+service+'/IPv4').match(/NetworkSignature : (.+)/)?.[1]
 if(!device||!service||!signature?.includes('RouterHardwareAddress='))throw Error('No verified home router')
 const address=run('/usr/sbin/ipconfig',['getifaddr',device])
 if(!/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(address))throw Error('Use a private network')
 const hostname=run('/usr/sbin/scutil',['--get','LocalHostName']).toLowerCase()+'.local'
 Object.assign(config,{interface:device,service,signature,address,hostname})
 fs.mkdirSync(dir,{recursive:true,mode:0o700})
 fs.writeFileSync(file,JSON.stringify(config,null,2),{flag:'wx'})
}
const key=dir+'/home.key',cert=dir+'/home.pem'
if(!fs.existsSync(key)&&!fs.existsSync(cert)){
 const {homeSettings}=await import('./settings.mjs')
 const {address,hostname}=homeSettings()
 run('openssl',['req','-x509','-newkey','ec','-pkeyopt','ec_paramgen_curve:prime256v1','-nodes','-days','1825','-keyout',key,'-out',cert,'-subj','/CN='+hostname,'-addext','subjectAltName=DNS:'+hostname+',IP:'+address,'-addext','basicConstraints=critical,CA:FALSE'])
}
if(!fs.existsSync(key)||!fs.existsSync(cert))throw Error('Incomplete certificate pair. Restore it from your backup.')
console.log('Home configuration ready.')
