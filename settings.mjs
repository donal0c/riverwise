import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
export const dir=process.env.RIVERWISE_HOME||path.join(os.homedir(),'Library/Application Support/Riverwise')
export const file=path.join(dir,'settings.json')
export const config=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{}
export const guest=config.guest||'Guest'
export const sessionName=config.sessionName||'guest'
if(!/^[a-zA-Z0-9_-]+$/.test(sessionName)||!/^\p{L}[\p{L} -]{0,20}$/u.test(guest))throw Error('Invalid guest configuration')
export function homeSettings(){
 const {address,hostname,interface:device,service,signature}=config
 if(!/^\d+\.\d+\.\d+\.\d+$/.test(address)||!/^[-a-z0-9]+\.local$/.test(hostname)||!/^en\d+$/.test(device)||!/^[-A-Fa-f0-9]{36}$/.test(service)||!signature)throw Error('Run node setup-home.mjs on your home Wi-Fi first.')
 return {address,hostname,device,service,signature,prefix:address.slice(0,address.lastIndexOf('.')+1)}
}
