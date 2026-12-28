import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'

// Build entirely in memory, without replacing the playable bundle.
const js=(await build({entryPoints:['src/game.js'],bundle:true,write:false,minify:true,
  loader:{'.webp':'dataurl'},format:'iife',target:'es2022'})).outputFiles[0].text
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']})
try{
  const p=await browser.newPage({viewport:{width:1000,height:600},offline:true}),errors=[]
  p.on('pageerror',e=>{errors.push(e.stack);console.error(e.message)})
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,200))}})
  await p.goto(pathToFileURL(resolve('src/page.html')).href+'?test&mode=free')
  await p.addScriptTag({content:js})
  await p.waitForFunction(()=>!!window.demo||document.querySelector('#loading').innerText.includes('失败'))
  assert.ok(await p.evaluate(()=>!!window.demo),errors.join().slice(0,500))
  await p.evaluate(()=>{demo.paused=true;demo.tick(4)})
  const views=[[66,'scopeBench','j'],[41,'facultyDesk','k'],[94,'dormLoft','u'],
    [35,'blackboard'],[100,'bookStack'],[4,'foodCounter'],[48,'supplyShelf'],[13,'classRows'],[100,'studyPair']]
  for(const [id,shape,key] of views){
    if(key){
      await p.keyboard.press('b')
      await p.keyboard.press(key)
    }
    const shot=await p.evaluate(([id,shape,key])=>{
      const s=demo.sim,b=s.plots[id],zero=demo.cam.up.clone().setScalar(0)
      function place(pos){
        s.player.setTranslation(pos,true);s.player.setNextKinematicTranslation(pos)
        s.vel.copy(zero)
        for(let n=0;n<8;n++)s.step(zero,false,false)
      }
      const floor=shape==='dormLoft'?1:0
      if(!key)place({x:b.cx,z:b.cz,y:(b.ground||0)+floor*b.H+.9})
      else for(let n=0;n<8;n++)s.step(zero,false,false)
      const pos=s.player.translation()
      const rooms=[...s.rooms.cells.values()].filter(c=>c.tile.block===id&&c.tile.floor===floor&&c.stuff.some(o=>o.shape===shape))
      const room=rooms.sort((a,b)=>a.origin.distanceToSquared(pos)-b.origin.distanceToSquared(pos))[0]
      if(!room)throw Error('Missing '+shape+' in '+b.name)
      if(!key){
        const v=room.origin.clone()
        const target=room.stuff.find(o=>o.shape===shape)
        const offset=target.p.clone().sub(v);offset.y=0
        if(shape==='classRows'||shape==='blackboard')v.addScaledVector(demo.cam.up.clone().set(0,0,1).applyQuaternion(room.tile.q),2.48)
        else if(shape==='studyPair')v.addScaledVector(offset.normalize(),-.78)
        v.y+=.91;place(v)
      }
      const o=room.stuff.find(o=>o.shape===shape)
      const mesh=o.parts[0].pool.mesh.geometry
      const fields=mesh.userData.components
      if(fields[0]!==0||!fields.every((n,i)=>n%3===0&&n<mesh.index.count&&(!i||n>fields[i-1])))
        throw Error('Invalid furniture part offsets for '+shape)
      const eye=zero.clone().copy(s.player.translation());eye.y+=.755
      const focus=o.p.clone();focus.y=room.origin.y+(shape==='blackboard'?1.466:shape==='foodCounter'?1.351:1.08)
      if(key){demo.tick(1);focus.copy(demo.cam.getWorldDirection(focus)).multiplyScalar(3).add(eye)}
      demo.from(...eye.toArray(),...focus.toArray())
      const el=document.createElement('canvas')
      el.width=650;el.height=390
      el.getContext('2d').drawImage(demo.renderer.domElement,0,0,el.width,el.height)
      return {image:el.toDataURL('image/jpeg',.88),v:[...eye.toArray(),...focus.toArray()].map(a=>+a.toFixed(2)),
        id,shape,cell:room.tile.bay,present:!!o.collider,near:s.rooms.colliders.size,components:fields.length}
    },[id,shape,key])
    const {image,...details}=shot
    console.log(JSON.stringify(details))
    if(process.argv.includes('--images'))console.log(image)
    assert.ok(details.present,shape)
  }
  const removed=await p.evaluate(()=>{
    const s=demo.sim,cell=[...s.rooms.cells.values()].find(c=>c.tile.block===100&&c.stuff.some(o=>o.shape==='studyPair'&&o.collider))
    const desk=cell.stuff.find(o=>o.shape==='studyPair'&&o.collider)
    s.detonate(desk.p.clone(),demo.cam.up.clone(),false);demo.tick(8)
    return [!!desk.gone,!!desk.collider,s.plots[100].empty.has(desk.key)]
  })
  assert.deepEqual(removed,[true,false,true])
  assert.deepEqual(errors,[])
}finally{await browser.close()}
