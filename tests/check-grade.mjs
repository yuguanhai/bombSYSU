import {build} from 'esbuild'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const code=(await build({stdin:{contents:`export {bankLevel} from './src/terraces.js'
export {buildings,terrain} from './src/levels.js'`,resolveDir:process.cwd()},bundle:true,write:false,loader:{'.webp':'empty'},platform:'node',format:'cjs'})).outputFiles[0].text
const mod={};new Function('module','require',code)(mod,createRequire(import.meta.url))
const {buildings,terrain,bankLevel:h}=mod.exports
const rows=[],short=(...v)=>v.map(a=>Math.round(a*100)/100)
function along(points,fn,closed=false){
  for(let i=closed?0:1;i<points.length;i++){
    const [x,z]=points.at(i-1),[u,v]=points[i],n=Math.ceil(Math.hypot(x-u,z-v)*8)
    for(let k=0;k<n;k++)fn(x+(u-x)*k/n,z+(v-z)*k/n)
  }
}
const offsets=[]
for(const b of buildings){
  if(b.id===100)continue
  const target=b.ground
  for(const ring of b.rings)along(ring,(x,z)=>{
    const dy=Math.abs(h(x,z)-target)
    if(dy>.01)rows.push([b.id,...short(x,z,dy)])
    if([40,41,72].includes(b.id))for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
      if(Math.abs(h(x+u,z+v)-6.36)>.05)offsets.push([b.id,...short(x+u,z+v,h(x+u,z+v))])
    }
  },true)
}
for(const list of [rows,offsets])for(const id of new Set(list.map(a=>a[0]))){
  const q=list.filter(a=>a[0]===id),z=q.map(a=>a[2])
  console.log(id,q.length,Math.min(...z),Math.max(...z),q.sort((a,b)=>a[3]-b[3]).at(list===rows?-1:0))
}
const wet=[]
for(const [name,ring] of terrain.land)if(name==='water')along(ring,(x,z)=>{if(h(x,z)>.02)wet.push(short(x,z,h(x,z)))},true)
console.log('bases',rows.length,rows.slice(0,4),'metre perimeter',offsets.length,offsets.slice(0,4),'water',wet.length,wet.slice(0,3))
for(const i of [144,145,146,148,188,189,190,202,203,204,205,206,207,285]){
  const p=terrain.roads[i][1]
  let a,peak=0,where
  along(p,(x,z)=>{
    const y=h(x,z)
    if(a){
      const grade=Math.abs(a.y-y)/Math.hypot(x-a.x,z-a.z)
      if(grade>peak){peak=grade;where=short(x,z,y)}
    }
    a={x,y,z}
  })
  if(peak>.005)console.log('road',i,'max grade',peak.toFixed(3),where)
}
assert.equal(rows.length+wet.length+offsets.length,0)
