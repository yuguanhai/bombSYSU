import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1280,height:720},offline:true}),errors=[]
 p.on('pageerror',e=>{errors.push(e.stack);console.error(e.message)})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.goto(pathToFileURL(resolve('index.html')).href+'?test')
 await p.waitForFunction(()=>!!window.demo)
 await p.evaluate(()=>{demo.paused=true;demo.tick(3)})
 const tick=n=>p.evaluate(n=>demo.tick(n),n)
 const key=async k=>{await p.keyboard.press(k);await tick(1)}
 const aim=(...xyz)=>p.evaluate(v=>demo.target(...v),xyz)
 const read=()=>p.evaluate(()=>{let c=demo.strategy.contract,s=demo.sim;return {id:c.id,value:c.value,fine:c.fine,net:c.net,shots:s.shots,hits:s.hits,tool:c.tool,result:c.result,done:c.done,modal:demo.strategy.modal,pin:!!s.fuse,heights:c.targets.map(b=>b.height)}})
 const reset=async i=>{await p.evaluate(i=>{demo.reset(i);demo.tick(3)},i)}

 // Current contracts put the six campus jobs at 0..5 and free play at 6.
 assert.equal((await read()).id,0)
 await p.mouse.click(640,360);await tick(1)
 assert.equal((await read()).shots,0)
 await key('2');await key('Enter');await tick(32)
 assert.equal((await read()).hits,0)
 for(const k of ['2','3','4']){
   await reset(0)
   await p.evaluate(()=>{
     const s=demo.sim,v={x:-60.5,y:.9,z:298.2}
     s.player.setTranslation(v,true);s.player.setNextKinematicTranslation(v);demo.tick(3)
   })
   await aim(-61,1.8,294);await key(k)
   assert.equal((await read()).tool,Number(k)-1)
   await key('Enter');await tick(39)
   const a=await read()
   assert.equal(a.hits,1)
   assert.ok(a.value>0)
   assert.equal(await p.evaluate(()=>demo.sim.wells),undefined)
 }
 await reset(0);await key('e');await tick(2)
 assert.ok(await p.evaluate(()=>demo.strategy.survey.enabled))
 await key('Tab');assert.equal((await read()).modal,'board')
 assert.equal(await p.locator('.job').count(),6)
 await key('0');assert.equal((await read()).id,6)
 await key('q');await key('c');await aim(-9,14,-19);await key('Enter');await tick(109)
 assert.ok((await read()).pin)
 await aim(-6,14,-19);await key('Enter');await tick(140)
 const hit=await read()
 assert.ok(!hit.pin&&hit.hits===2&&hit.value>0)
 assert.equal(hit.fine,0)
 await key('r');assert.equal((await read()).value,0)
 for(const k of [6,2,1]){
   await key('Tab');await key(String(k))
   const job=await read()
   assert.equal(job.id,k-1)
   assert.ok(job.heights.length&&job.heights.every(x=>x>0))
 }
 assert.deepEqual(errors,[])
 console.log('Both hammers, gravity hook, scanner, selection and linked rockets passed')
}finally{await browser.close()}
