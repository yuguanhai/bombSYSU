import {play} from './browser.mjs'
import assert from 'node:assert/strict'

await play(async({p,tick,snap})=>{
  const label=process.argv[2]||'latest'
  await p.evaluate(()=>{
    demo.reset(6)
    demo.paused=true
    demo.renderer.info.autoReset=false
    demo.strategy.action('swap')
    demo.tick(4)
  })
  await p.keyboard.down('Enter')
  const count=Number(process.argv[3]||54),times=[]
  for(let i=0;i<count+17;i++){
    if(i===count)await p.keyboard.up('Enter')
    const r=await p.evaluate(i=>{
      const {sim,renderer}=demo
      renderer.info.reset()
      const t=performance.now()
      demo.target(-9+29*Math.sin(i*.32),13+8*Math.sin(i*.55),-14,false)
      demo.tick(7)
      const gl=renderer.getContext()
      const pixels=new Uint8Array(4);gl.readPixels(45,45,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
      return [i,sim.shots,sim.hits,sim.dynamic.size,sim.rubble.moving.size,renderer.info.render.calls,Math.round(renderer.info.render.triangles/1000),Math.round(performance.now()-t)]
    },i)
    times.push(r[7])
    if(i%10===0||i===count+16)console.log(r.join(' '))
    if([3,12,26,count-1,count+15].includes(i))await snap('volley-'+label+'-'+i)
  }
  await tick(550)
  console.log('after 9s',await p.evaluate(()=>[demo.sim.time,demo.sim.lastBreak,demo.sim.lastThud,demo.sim.nextCheck,demo.sim.dynamic.size,demo.sim.overloads,demo.sim.crushed]))
  await tick(650)
  const info=await p.evaluate(()=>({bodies:demo.sim.dynamic.size,resting:demo.sim.rubble.resting.size,shots:demo.sim.shots,hits:demo.sim.hits,broken:demo.strategy.contract.broken,mem:performance.memory?.usedJSHeapSize,lastSound:demo.sim.time-demo.sim.lastThud}))
  times.sort((a,b)=>a-b)
  console.log('render+7ticks+GPU readback (ms)',times[~~(times.length*.5)],times[~~(times.length*.95)],info)
  assert.ok(info.shots>=count&&info.hits>=count*.85&&info.broken>0&&info.lastSound>1&&info.bodies<22)
},{free:false})
