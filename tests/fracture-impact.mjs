import {lab,V,seeded,Contract} from './lab.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const before=process.argv.includes('--before'),s=lab(),report=[]
const log=data=>{console.log(JSON.stringify(data));report.push(data);writeFileSync('tests/fracture-impact-'+(before?'before':'now')+'.json',JSON.stringify(report,null,2))}
function sim(level,bombs,n,ticks){
 s.reset(level);const c=new Contract(s),b=c.targets[0]
 const panels=b.pieces.filter(o=>o.kind==='wall'&&o.floor===0),rng=seeded(145),eye=V(...[s.level.spawn[0],1.65,s.level.spawn[1]])
 panels.sort((p,q)=>p.p.distanceTo(eye)-q.p.distanceTo(eye))
 let hits=0,last=0,sounds=0
 const quiet=s.fx;s.fx=new Proxy(quiet,{get(t,k){if(k==='impact')return ()=>{sounds++;last=s.time};return t[k]}})
 const times=[],centres=panels.map(o=>o.p.clone()),count=Math.ceil(centres.length*.64)
 let peak=0,extras=0,slabs=0,peels=0,maxPending=0
 const start=performance.now()
 for(let i=0;i<ticks;i++){
   const a=performance.now()
   if(i%7===0&&hits<bombs){
     const pos=centres[hits===0?0:Math.floor(rng(0,count))].clone()
     if(hits>0)pos.y+=rng(0,b.h*.68)
     s.detonate(pos,V(0,0,1),n)
     hits++
   }
   s.advance(1);c.refresh()
   times.push(performance.now()-a)
   peak=Math.max(peak,s.dynamic.size);const bends=[...s.rubble.moving].filter(o=>!!o.peel);peels+=bends.length;maxPending=Math.max(maxPending,bends.length);extras=Math.max(extras,s.rubble?.moving?.size||0)
   slabs=Math.max(slabs,[...s.dynamic].filter(o=>o.kind==='slab').length)
   if(performance.now()-start>27000&&before)break
 }
 s.fx=quiet;times.sort((a,b)=>a-b)
 const timing=f=>+times[Math.floor((times.length-1)*f)].toFixed(2)
 const data={id:level+1,bombs:hits,heavy:n,steps:times.length,peak,extras,slabs,peels,maxPending,spalled:s.spalled,coherent:s.collapse.merged,largest:s.collapse.peak,remaining:s.collapse.size,sounds,lastSound:+last.toFixed(2),seconds:+s.time.toFixed(2),lost:b.damage,moving:s.dynamic.size,awake:[...s.dynamic].filter(o=>!o.body.isSleeping()).length,avg:+(times.reduce((a,b)=>a+b)/times.length).toFixed(2),p95:timing(.95),p99:timing(.99),max:timing(1)}
 log(data)
 if(!before){
   assert.ok(peak<=115&&slabs===0)
   if(bombs===1)assert.ok(b.damage<45)
   if(ticks>800)assert.ok(last<s.time-2)
 }
}
for(const i of [1,3,5])sim(i,1,true,540)
sim(3,46,true,1010);sim(5,70,true,1180)
