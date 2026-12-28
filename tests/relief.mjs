import {lab,V,bankLevel} from './lab.mjs'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
const code=(await build({stdin:{contents:`export {hills,grove} from './src/relief.js'
export {terrain} from './src/levels.js'`,resolveDir:process.cwd()},bundle:true,write:false,format:'cjs',platform:'node',loader:{'.webp':'empty'}})).outputFiles[0].text
const m={};new Function('module',code)(m)
const {hills,grove,terrain}=m.exports,s=lab()
let overlap=0
for(const [,line] of terrain.roads)for(let i=1;i<line.length;i++){
 const [x,z]=line[i-1],[a,b]=line[i],len=Math.hypot(a-x,b-z)
 for(let j=0;j<len;j++){
   const u=x+(a-x)*j/len,v=z+(b-z)*j/len
   if(u< -160&&bankLevel(u,v)>.04)overlap++
 }
}
console.log('roads',overlap,'grove',grove().length)
assert.equal(overlap,0)
for(const {x,z,a,angle,peak} of hills){
 const high=bankLevel(x,z)
 assert(high>peak*.7)
 // Cross the crest from both directions with the live character controller.
 for(const ride of [false,true]){
   const c=Math.cos(angle),t=Math.sin(angle),k=ride?-1:1
   const t0=(x===-435?.655:.847)*a*k,X=x-t0*c,Z=z-t0*t
   const pos=V(X,bankLevel(X,Z)+.914,Z)
   s.player.setTranslation(pos,true);s.player.setNextKinematicTranslation(pos)
   s.riding=ride;s.vel.setScalar(0);s.grounded=true
   const dir=V(k*c,0,k*t)
   let max=0,travel=0,low=999
   for(let j=0;j<2600;j++){
     s.drive=11
     s.step(dir,false,true)
     const p=s.player.translation()
     max=Math.max(max,p.y);low=Math.min(low,p.y-bankLevel(p.x,p.z))
     travel=((p.x-X)*dir.x+(p.z-Z)*dir.z)/a
     if(travel>(x===-435?1.29:1.62))break
   }
   console.log(x,z,ride,...[high,travel,max,low].map(n=>n.toFixed(2)))
   assert(max>peak*.7&&travel>(x===-435?1.28:1.61)&&low>.72)
 }
}
