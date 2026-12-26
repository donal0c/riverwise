import {build} from 'esbuild'
import {createAvatar} from '@dicebear/core'
import * as personas from '@dicebear/personas'
import fs from 'node:fs'
fs.mkdirSync('public',{recursive:true})
const opts={bundle:true,alias:{crypto:'./random.js',assert:'./assert.js'},loader:{'.woff2':'file'},define:{'process.env.NODE_ENV':'"production"'}}
await build({...opts,entryPoints:['app.js'],outdir:'public',minify:true,legalComments:'eof'})
await build({...opts,entryPoints:['test.js'],outfile:'tmp/test.cjs',platform:'node'})
;['shortCombover','curlyBun','beanie','bobCut','fade','straightBun'].forEach((hair,i)=>{
 const svg=createAvatar(personas,{seed:['D','Leah','Theo','Anna','Joe','Mai'][i],hair:[hair],backgroundColor:[['42796f','c78864','507995','ab727b','91744d','77769c'][i]],facialHairProbability:i===2?100:0,scale:106}).toString()
 fs.writeFileSync('public/'+i+'.svg',svg)
})
fs.writeFileSync('public/cache.json',JSON.stringify(fs.readdirSync('public').filter(x=>!['sw.js','cache.json'].includes(x))))
