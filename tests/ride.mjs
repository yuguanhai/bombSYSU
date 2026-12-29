import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

// Exercise the current tree in memory without touching the release bundle.
const js=(await build({entryPoints:['src/game.js'],bundle:true,write:false,minify:true,
  loader:{'.webp':'dataurl'},format:'iife',target:'es2022'})).outputFiles[0].text
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']})
try{
  const p=await browser.newPage({viewport:{width:1100,height:620},offline:true}),errors=[]
  p.on('pageerror',e=>{errors.push(e.stack);console.error(e.message)})
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,370))}})
  await p.goto(pathToFileURL(resolve('src/page.html')).href+'?test&mode=free')
  await p.addScriptTag({content:js})
  await p.waitForFunction(()=>!!window.demo||document.querySelector('#loading').innerText.includes('失败'))
  assert.ok(await p.evaluate(()=>!!window.demo),errors.join().slice(0,600))
  await p.evaluate(()=>{demo.paused=true;demo.tick(1)})
  const shot=async name=>{if(process.argv.includes('--snapshot'))await p.screenshot({path:'tests/ride-'+name+'.jpg',quality:88})}
  const tick=n=>p.evaluate(n=>demo.tick(n),n)
  const read=()=>p.evaluate(()=>{
    const {bike,sim}=demo
    return {pos:demo.state.pos,speed:bike.last,actual:sim.wheelSpeed*3.6,
      wet:bike.water,riding:sim.riding,spray:bike.wake.drops.count,
      wake:bike.wake.rings.count,shots:sim.shots,tool:demo.strategy.contract.tool}
  })
  const place=async (z,x=33.4)=>p.evaluate(([x,z])=>{
    const {sim:s}=demo
    const pos={x,y:.9,z}
    s.player.setTranslation(pos,true);s.player.setNextKinematicTranslation(pos)
    s.vel.set(0,0,0)
    demo.tick(1);demo.target(x,1.42,-440)
  },[x,z])
  await place(-328)
  await p.keyboard.down('w');await tick(185);await p.keyboard.up('w')
  const walking=await read()
  console.log('walking',walking.pos)
  assert.ok(walking.pos.z>-343&&walking.pos.z<-335,'shore must block walking')
  await place(-257)
  await p.keyboard.press('h');await tick(3)
  await p.evaluate(()=>{const {x,y,z}=demo.bike.parked.position;demo.from(x+1.7,y+1.1,z+1.23,x,y+.6,z)})
  await shot('parked')
  await tick(1)
  await p.evaluate(()=>demo.target(33.4,1.42,-440))
  await p.keyboard.press('x');await tick(5);await shot('cockpit')
  assert.ok((await read()).riding)
  await p.keyboard.down('w');await tick(270)
  const start=await read()
  const frames=Math.max(1,Math.round((start.pos.z+367)*1.8))
  await tick(frames)
  const river=await read()
  console.log('on water',river)
  await shot('water')
  assert.ok(river.wet&&river.spray>5&&river.wake>0)
  assert.equal(river.speed,120)
  const measured=(start.pos.z-river.pos.z)*60*3.6/frames
  console.log('distance / time',measured.toFixed(3),'km/h')
  assert.ok(Math.abs(measured-120)<.35)
  await p.keyboard.press('x');await tick(1)
  assert.ok((await read()).riding,'cannot switch to walking on water')
  await tick(79);await p.keyboard.up('w')
  const ashore=await read()
  console.log('ashore',ashore.pos)
  assert.ok(!ashore.wet&&ashore.pos.z<-402)
  await p.keyboard.down('s');await tick(88);await p.keyboard.up('s')
  await tick(38)
  await place(-380,-9)
  assert.ok(!(await read()).wet,'riding across the main bridge should not create spray')
  await p.keyboard.press('1');await tick(3)
  const fov=await p.evaluate(()=>demo.cam.fov)
  await p.mouse.move(550,310);await p.mouse.down({button:'right'});await tick(35)
  assert.ok(await p.evaluate(()=>demo.cam.fov)<fov-20,'riding scope should zoom')
  await shot('scope')
  await p.keyboard.press('Enter');await tick(4)
  await p.mouse.up({button:'right'})
  assert.equal((await read()).shots,1)
  await tick(67)
  await shot('driving')
  await p.keyboard.press('2');await tick(3);await shot('hammer')
  await p.keyboard.press('x');await tick(2)
  assert.ok(!(await read()).riding)
  assert.deepEqual(errors,[])
  console.log('ride passed')
}finally{await browser.close()}
