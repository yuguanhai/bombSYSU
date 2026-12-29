import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'

const js=(await build({entryPoints:['src/game.js'],bundle:true,write:false,minify:true,
  loader:{'.webp':'dataurl'},format:'iife',target:'es2022'})).outputFiles[0].text
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1080,height:660},offline:true}),errors=[]
 p.on('pageerror',e=>{errors.push(e.stack);console.error(e.message)})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.goto(pathToFileURL(resolve('src/page.html')).href+'?test&mode=free')
 await p.addScriptTag({content:js})
 await p.waitForFunction(()=>!!window.demo||document.querySelector('#loading').innerText.includes('失败'))
 if(!await p.evaluate(()=>!!window.demo))throw Error((await p.locator('#loading').textContent())+errors.join().slice(0,300))
 await p.evaluate(()=>{demo.paused=true;demo.tick(3)})
 const tick=n=>p.evaluate(n=>demo.tick(n),n)
 const snap=async name=>{
   if(process.env.DRIVE_IMAGES)console.log('data:image/jpeg;base64,'+(await p.screenshot({type:'jpeg',quality:78})).toString('base64'))
   else if(process.env.DRIVE_SCREENSHOTS)await p.screenshot({path:'tests/'+name+'.jpg',quality:86})
 }
 const key=async k=>{await p.keyboard.press(k);await tick(1)}
 const aim=(...xyz)=>p.evaluate(v=>demo.target(...v),xyz)
 const state=()=>p.evaluate(()=>{
   const s=demo.sim,c=demo.strategy.contract
   return {v:s.vehicle,shots:s.shots,hits:s.hits,height:demo.state.pos.y,tool:c.tool,ammo:c.ammo,marked:s.strikes.length,rockets:s.rockets.length,reload:demo.state.reload,
     kit:[...document.querySelectorAll('#kit button')].filter(b=>!b.hidden).map(b=>b.textContent)}
 })
 await key('6');await tick(104)
 const launch=await state();console.log('takeoff',launch)
 assert.equal(launch.v,'heli');assert.ok(launch.height>10)
 assert.deepEqual(launch.kit,['1火箭弹','4对地导弹'])
 await snap('drive-heli')
 await key('v');await tick(2);await snap('drive-pilot');await key('v')
 await p.keyboard.down('Space');await p.keyboard.down('d');await tick(79);await p.keyboard.up('d');await p.keyboard.up('Space')
 await tick(29);assert.ok((await state()).height>28)
 await aim(-9,11,-16)
 await key('4')
 assert.equal((await state()).tool,3);assert.equal((await state()).shots,0)
 await p.keyboard.down('Enter');await tick(56)
 const missiles=await state();console.log('guided',missiles)
 assert.equal(missiles.marked,3);assert.equal(missiles.shots,3);assert.equal(missiles.rockets,0)
 await snap('drive-guided')
 await key('1');await tick(2)
 assert.equal((await state()).shots,3)
 await p.keyboard.up('Enter');await key('Enter')
 assert.equal((await state()).rockets,1)
 await key('4');await key('Enter')
 assert.equal((await state()).shots,4)
 await key('1')
 await p.keyboard.down('Enter');await tick(49);await p.keyboard.up('Enter');await tick(93)
 const volley=await state();console.log('salvo',volley)
 assert.ok(volley.hits>=4);assert.equal(volley.ammo,0)
 await key('x');await tick(340);assert.equal((await state()).v,'')
 await key('7');await tick(48);await key('b');await key('5');await tick(5)
 assert.equal((await state()).v,'')
 await key('6');await key('r');assert.equal((await state()).v,'')
 await p.evaluate(()=>{demo.reset(0);demo.tick(5)})
 await key('7');await tick(88);await key('4');await key('2')
 const job=await state();console.log('mission',job)
 assert.equal(job.v,'heli');assert.equal(job.tool,0);assert.deepEqual(job.kit,['1火箭弹'])
 await key('Enter');await tick(12);await key('q');await key('Enter')
 const spent=await state();assert.equal(spent.ammo,830);assert.equal(spent.marked,0)
 await snap('drive-job')
 assert.deepEqual(errors,[])
 console.log('passed')
}finally{await browser.close()}
