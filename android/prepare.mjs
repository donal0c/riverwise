import fs from 'node:fs'
import {dir,homeSettings} from '../settings.mjs'
const {address,hostname}=homeSettings()
fs.mkdirSync('tmp/res/raw',{recursive:true})
fs.cpSync('android/res','tmp/res',{recursive:true,filter:file=>!file.endsWith('.pem')})
fs.copyFileSync(dir+'/home.pem','tmp/res/raw/home.pem')
fs.writeFileSync('tmp/HomeHosts.java',`package ie.riverwise.practice;
final class HomeHosts {
 static final String NAME="${hostname}";
 static final String ADDRESS="${address}";
}
`)
