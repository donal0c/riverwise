let draws=[],cursor=0
export function replay(list){draws=list;cursor=0}
const buffer=new Uint32Array(4096)
let left=0
function next(){
 if(!left){crypto.getRandomValues(buffer);left=buffer.length}
 return buffer[--left]
}
export function randomInt(n){
 if(cursor===draws.length){
 let x;do{x=next()}while(x>=Math.floor(4294967296/n)*n)
 draws.push(x%n)
 }
 return draws[cursor++]
}
