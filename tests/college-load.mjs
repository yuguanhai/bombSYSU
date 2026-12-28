import {play} from './browser.mjs'
import assert from 'node:assert/strict'

await play(async({p,tick,key,aim,errors})=>{
  p.on('console',m=>{if(m.text().startsWith('stage'))console.log(m.text())})
  p.on('crash',()=>console.log('tab crashed'))
  await key('b');await key('c');await key('q')
  await p.evaluate(()=>{
    const sim=demo.sim, times=window.times={},worst=window.worst={}
    function watch(obj,k){
       const f=obj?.[k];if(!f)return
       obj[k]=function(...args){
         const start=performance.now(),result=f.apply(this,args),ms=performance.now()-start
         times[k]=(times[k]||0)+ms;worst[k]=Math.max(worst[k]||0,ms)
         return result
       }
    }
    for(const k of ['detonate','propagate','collisions','move','strikesStep','fly','fracture','release'])watch(sim,k)
    for(const obj of [sim.world,sim.collapse,sim.rooms,sim.rubble])for(const k of ['step','tick','begin','blast','destroy','hit'])watch(obj,k)
    console.log('stage at C '+JSON.stringify(demo.state.pos)+' actors '+sim.actors.size)
  })
  let peak=0,total=0
  for(const [stage,x,z,tx,tz,n] of [['corner',168,-477,152,-494,88],['south',94,-441,95,-471,100],['east',178,-508,149,-508,80],['north',112,-555,112,-525,94],['inside',115,-483,115,-515,58]]){
   await p.evaluate(([x,z,tx,tz])=>{demo.strategy.travel(['测试',x,z,tx,8,tz]);demo.tick(2)},[x,z,tx,tz])
   if(stage==='south')await key('5')
   if(stage==='east'){await key('1');if(!await p.evaluate(()=>demo.strategy.contract.heavy))await key('q')}
   if(stage==='north')await key('5')
   if(stage==='inside')await key('1')
   await aim(tx,8,tz)
   await p.keyboard.down('Enter')
   const info=await p.evaluate(([stage,x,z,tx,tz,n])=>{
     const {sim:s}=demo
     for(const k in times)times[k]=worst[k]=0
     let high=0,start=performance.now(),steps=[],count=0
     for(let i=0;i<n;i++){
       if(i%25===0)console.log('stage '+stage+' '+i+' shots '+s.shots+' hits '+s.hits+' actors '+s.actors.size+' lost '+demo.strategy.contract.broken)
       const side=23*Math.sin(i*.44),wide=Math.abs(x-tx)<Math.abs(z-tz)
       demo.target(tx+(wide?side:0),9+7*Math.sin(i*.26),tz+(wide?0:side),false)
       const t=performance.now()
       demo.tick(7)
       steps.push(Math.round(performance.now()-t))
       high=Math.max(s.dynamic.size,high); count=Math.max(count,s.collapse.size)
     }
     steps.sort((a,b)=>b-a)
     for(const k in times){times[k]=Math.round(times[k]);worst[k]=Math.round(worst[k])}
     return {stage,ms:Math.round(performance.now()-start),peaks:steps.slice(0,4),high,count,shots:s.shots,hits:s.hits,broken:demo.strategy.contract.broken,heap:Math.round(performance.memory.usedJSHeapSize/1e6),times,worst}
   },[stage,x,z,tx,tz,n])
   console.log(JSON.stringify(info));total+=info.ms;peak=Math.max(peak,info.peaks[0])
   await p.keyboard.up('Enter');await tick(118)
  }
  await tick(750)
  const end=await p.evaluate(()=>[demo.sim.dynamic.size,demo.sim.rubble.moving.size,demo.sim.collapse.size,demo.sim.waves.length,demo.sim.actors.size,demo.strategy.contract.broken,demo.renderer.getContext().isContextLost()])
  console.log('end',JSON.stringify({end,total,peak}));assert.deepEqual(end.slice(0,4),[0,0,0,0]);assert.ok(end[5]>350&&!end[6]);assert.deepEqual(errors,[])
},{width:928,height:522})
