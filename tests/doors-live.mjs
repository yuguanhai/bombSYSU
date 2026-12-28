import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {readFile,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const result=await build({entryPoints:['src/game.js'],bundle:true,write:false,minify:true,loader:{'.webp':'dataurl'},format:'iife',target:'es2022'})
const html=(await readFile('src/page.html','utf8')).replace('/*BUNDLE*/',()=>result.outputFiles[0].text.replaceAll('</script','<\\/script'))
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1080,height:638}}),errors=[]
 p.on('pageerror',e=>{errors.push(e.stack);console.error(e.message)})
 p.on('console',e=>{if(e.type()==='error')console.error(e.text().slice(0,350))})
 await p.route('http://localhost/**',route=>route.fulfill({status:200,contentType:'text/html',body:html}))
 await p.goto('http://localhost/?test&mode=free')
 await p.waitForFunction(()=>!!window.demo||document.querySelector('#loading').innerText.includes('失败'),undefined,{timeout:90000})
 if(!await p.evaluate(()=>!!window.demo))throw Error(await p.locator('#loading').textContent())
 await p.evaluate(()=>{demo.paused=true;demo.tick(2)})

 const screens=!process.argv.includes('--quick')
 const results=await p.evaluate(screens=>{
   const {strategy,sim:s,cam,bike,fx}=demo,shots={},report=[]
   const V=(...args)=>cam.position.clone().set(...args)
   const step=(d=V(0,0,0),n=1)=>{for(let j=0;j<n;j++)s.step(d,false,false)}
   function snap(name,d,dist=5,side=0){
     if(!screens)return
     const at=V(side,1.64,dist).applyQuaternion(d.q).add(d.p)
     demo.from(at.x,at.y,at.z,d.p.x,d.p.y+1.43,d.p.z)
     shots[name]=demo.renderer.domElement.toDataURL('image/jpeg',.91)
   }
   const enter=(id,x,z)=>{
     strategy.travel(['',x,z,x,1,z-10])
     step()
     const d=Array.from(s.doors.active.values()).filter(d=>d.block===id)
       .sort((a,b)=>Math.hypot(a.p.x-x,a.p.z-z)-Math.hypot(b.p.x-x,b.p.z-z))[0]
     if(!d)throw Error('missing door #'+id)
     return d
   }
   const move=(d,u)=>{
     const p=V(0,.93,u).applyQuaternion(d.q).add(d.p)
     s.player.setTranslation(p,true);s.player.setNextKinematicTranslation(p)
     s.vel.set(0,0,0);s.grounded=true
   }
   const anchor=(d,x,y,z)=>V(x,y,z).applyQuaternion(d.q).add(d.p)
   const local=d=>V(0,0,0).copy(s.player.translation()).sub(d.p).applyQuaternion(d.inv)
   const test=(id,x,z,name,ride=false,start=4)=>{
     const d=enter(id,x,z)
     move(d,start)
     d.hold=0
     step(V(0,0,0),37)
     const ray=s.aim(anchor(d,-.28,1.31,2.1),V(0,0,-1).applyQuaternion(d.q),2.8)
     const hit=ray&&s.doors.colliders.has(ray.collider.handle)
     if(name)snap(name,d,4.4,.46)
     if(ride){bike.toggle(s,0,()=>{});if(!s.riding)throw Error('Bike unavailable');s.drive=29}
     const dir=V(0,0,-1).applyQuaternion(d.q)
     let progress=0,half=false
     for(let i=0;i<180&&local(d).z> -1.43;i++){
       if(ride)s.drive=29
       step(dir)
       progress=Math.max(progress,d.progress)
       if(name==='teaching'&&d.progress>.52&&!half){snap(name+'-moving',d);half=true}
     }
     const inside=local(d)
     if(name==='teaching'||name==='north')snap(name+'-open',d,4.3,.46)
     dir.negate()
     for(let j=0;j<145&&local(d).z<3.52;j++){if(ride)s.drive=23;step(dir)}
     const back=local(d)
     if(!ride){step(V(0,0,0),114);if(d.progress>.01)throw Error('Door did not close '+name)}
     report.push({name,id,hit,progress,inside:+inside.z.toFixed(2),back:+back.z.toFixed(2),height:+inside.y.toFixed(2),ride})
   }
   test(100,-9,-18,'north')
   test(100,-9,68,'south')
   test(100,42,22.7,'side')
   test(100,-62,22.7,'west')
   test(14,55,-231.62,'wing14')
   test(15,55,-192.37,'wing15')
   test(16,55,-145.39,'wing16')
   test(17,55,-102.48,'teaching')
   test(17,50,-102.48,'fast',true,9)
   test(30,118,-245,'public')
   test(32,115,-178,'wing32')
   test(33,109,-70,'wing33')
   test(101,199,-106.43,'chemistry')
   test(102,161,-508.1,'computer')
   test(103,204,-498,'pharmacy')
   strategy.travel(['',-76,-189,-92,8,-189]);step()
   if(s.doors.portals(s.plots[40]).length)throw Error('Unexpected door under elevated walkway')
   test(72,-78,-199,'admin')
   test(72,-108,-200,'wing72')
   test(41,-108,-178,'wing41')
   test(3,-119,763,'southHall')
   test(4,-91,702,'dining')
   test(96,-108,451,'dorm')
   const d=enter(17,55,-102.48)
   move(d,3);step(V(0,0,0),4)
   const eye=anchor(d,-.3,1.3,2.7)
   const hit=s.aim(eye,V(0,0,-1).applyQuaternion(d.q),3.5)
   const direct=!!hit&&s.rooms.direct(hit.collider,eye,false)
   const before=s.doors.broken,shards=[...s.rubble.moving].filter(o=>o.doorDebris).length
   step(V(0,0,0),6);fx.tick(.035,eye);snap('hammer',d,3.4)
   enter(4,-91,702)
   const back=enter(17,55,-102.48)
   const remains=back.panels.filter(o=>!o.gone&&o.side).length
   const p=anchor(back,.3,1.3,.05)
   s.detonate(p,V(-1,0,0),true)
   step(V(0,0,0),2)
   const after=s.doors.broken
   const stale=Array.from(s.doors.colliders.values()).some(o=>o.door.head===back.head)
   demo.reset()
   const fresh=enter(17,55,-102.48).panels.filter(o=>!o.gone&&o.side).length
   const over=enter(100,-9,-18)
   const landing=over.other
   if(!landing)throw Error('Missing landing')
   s.release(landing,landing.home,.63,'hammer')
   step(V(0,0,0),3)
   const landingSafe=!s.doors.active.has(over.head)&&over.panels.every(o=>!o.collider&&!o.parts.length)
   const publicDoor=enter(17,55,-102.48)
   const side=publicDoor.panels.find(o=>!o.side)
   const sideHit=s.rooms.direct(side.collider,eye,false)
   s.detonate(publicDoor.head.top.home,V(0,1,0),true)
   step(V(0,0,0),4)
   const slabSafe=publicDoor.head.top.state!=='fixed'&&publicDoor.panels.every(o=>!o.collider&&!o.parts.length)
   demo.reset()
   const door=enter(17,48,-102.48)
   move(door,8);step(V(0,0,0),3)
   const start=anchor(door,0,1.35,7.7),direction=V(0,0,-1).applyQuaternion(door.q)
   const center=s.aim(start,direction,8.2)
   const seamHit=!!center&&s.doors.colliders.has(center.collider.handle)
   s.launch(start,direction,start.clone().addScaledVector(direction,.48),true)
   for(let j=0;j<15&&s.rockets.length;j++)step()
   step(V(0,0,0),2)
   const rocketOk=!s.rockets.length&&door.panels.every(o=>o.gone)&&s.doors.broken>=2
   return {report,direct,before,shards,remains,after,stale,fresh,landingSafe,slabSafe,sideHit,seamHit,rocketOk,shots}
 },screens)
 for(const [key,value] of Object.entries(results.shots))
   await writeFile('tests/doors-'+key+'.jpg',Buffer.from(value.split(',')[1],'base64'))
 delete results.shots
 console.log(JSON.stringify(results))
 assert.ok(results.report.every(r=>r.hit&&r.progress>.74&&r.inside<-.86&&r.back>2.46))
 assert.ok(results.seamHit&&results.rocketOk&&results.landingSafe&&results.slabSafe&&results.sideHit&&results.direct&&results.shards>0&&results.remains===1&&results.after>results.before&&!results.stale&&results.fresh===2)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
