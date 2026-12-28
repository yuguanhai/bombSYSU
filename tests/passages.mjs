// Verify entrances with a walking capsule and full scenery, including the
// approach grade, rather than using clearance against the wall alone.
import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {readFile,writeFile} from 'node:fs/promises'
const src=await build({entryPoints:['src/game.js'],bundle:true,write:false,minify:true,loader:{'.webp':'dataurl'},target:'es2022'})
const html=(await readFile('src/page.html','utf8')).replace('/*BUNDLE*/',()=>src.outputFiles[0].text.replaceAll('</script','<\\/script'))
const {doors}=JSON.parse(await readFile('assets/approaches.json','utf-8'))
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1104,height:621},offline:true}),errors=[]
 p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,330))})
 p.on('pageerror',e=>{errors.push(e.stack);console.error(e.message)})
 await p.route('**/*',r=>r.fulfill({contentType:'text/html',body:html}))
 await p.goto('https://entrances.local/?test&mode=free')
 await p.waitForFunction(()=>window.demo||document.getElementById('loading').innerText.includes('失败'))
 if(!await p.evaluate(()=>!!window.demo))throw Error(await p.locator('#loading').textContent())
 await p.evaluate(()=>{demo.paused=true;demo.tick(2)})
 const results=[]
 for(const door of doors){
   const result=await p.evaluate(door=>{
     const [id,x,z,u,v]=door,{sim:s,cam,strategy:c}=demo,n=cam.position.clone().set(v,0,-u)
     function enter(offset){
       const a=x+u*offset,b=z+v*offset
       c.travel(['',a-v*4.38,b+u*4.38,a,1.31,b])
       s.step(n,false,false)
       for(let t=0;t<122;t++){
         const pos=s.player.translation()
         if((pos.x-a)*v-(pos.z-b)*u>1.02)return true
         s.step(n,false,false)
       }
       return false
     }
     const ok=enter(0)||enter(.56)||enter(-.56)
     const pos=s.player.translation()
     return {id,ok,depth:+((pos.x-x)*v-(pos.z-z)*u).toFixed(2)}
   },door)
   results.push(result)
   if(!result.ok||[14,16,30,34,36,38,45,51,61,64,66,67,101,104].includes(result.id)){
     const url=await p.evaluate(([id,x,z,u,v])=>{
       const a=x-v*9.4,b=z+u*9.4
       demo.from(a,demo.sim.site.spawnY(a,b)+.78,b,x,demo.sim.site.spawnY(x,z)+1.77,z)
       return demo.renderer.domElement.toDataURL('image/jpeg',.91)
     },door)
     await writeFile('tests/entry'+door[0]+'.jpg',Buffer.from(url.split(',')[1],'base64'))
   }
 }
 console.log(results.length,'door checks',results.filter(t=>!t.ok))
 assert.deepEqual(errors,[])
 await writeFile('tests/doors.json',JSON.stringify(results))
 assert.ok(results.every(t=>t.ok))
}finally{await b.close()}
