// Run from the project root with node tests/scenery-test.mjs.
import {build} from 'esbuild'
import {readFile,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'

const [source,result]=await Promise.all([
  readFile('src/page.html','utf8'),
  build({entryPoints:['src/game.js'],bundle:true,write:false,minify:true,loader:{'.webp':'dataurl'},format:'iife',target:'es2022'})
])
const html=source.replace('/*BUNDLE*/',()=>result.outputFiles[0].text.replaceAll('</script','<\\/script'))
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1104,height:640}}),errors=[]
  page.on('pageerror',e=>{errors.push(e.stack);console.error(e.message)})
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,300))})
  await page.route('http://localhost/**',r=>r.fulfill({status:200,contentType:'text/html',body:html}))
  await page.goto('http://localhost/?test&mode=free')
  await page.waitForFunction(()=>!!window.demo||document.querySelector('#loading').innerText.includes('失败'),undefined,{timeout:90000})
  assert.ok(await page.evaluate(()=>!!window.demo),errors.join('\n'))
  const snap=async(name,n=0)=>{
    const url=await page.evaluate(n=>{
      if(n)demo.tick(n)
      else demo.render()
      return demo.renderer.domElement.toDataURL('image/jpeg',.92)
    },n)
    await writeFile('tests/scenery-'+name+'.jpg',Buffer.from(url.split(',')[1],'base64'))
  }
  // The eastern parking bay has trees near a pair of cars in direct daylight.
  const counts=await page.evaluate(()=>{
    demo.paused=true
    const {sim,cam,strategy}=demo,{items}=sim.scenery
    const near=(kind,x,z)=>items.filter(o=>o.kind===kind).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0]
    const car=near('car',287,-459),tree=near('tree',car.x,car.z)
    const scooter=near('scooter',0,0),cycle=near('cycle',scooter.x,scooter.z)
    const visit=()=>{strategy.travel(['',car.x-2,car.z-8.6,car.x,.94,car.z]);demo.tick(3)}
    visit()
    const target=()=>!!car.bodyHit&&sim.aim(cam.position,cam.getWorldDirection(cam.position.clone()))?.collider?.handle===car.bodyHit.handle
    const sample=o=>{
      const tree=o.kind==='tree',p=tree?o.ranges[0]:o.parts[0]
      const mesh=p.mesh||p.chunk||p.pool.mesh,id=p.start??p.slot??p.idx
      const mat=Array.from(mesh.instanceMatrix.array.slice(16*id,16*id+16))
      const rgb=Array.from(mesh.instanceColor.array.slice(id*3,id*3+3))
      return {mat,rgb,up:mat[5]/Math.hypot(...mat.slice(4,7)),hit:!!o.bodyHit?.isValid()}
    }
    // Capture every part, including secondary shadows and all foliage ranges.
    const objects={car,tree,scooter,cycle}
    const read=()=>Object.fromEntries(Object.entries(objects).map(([k,o])=>[k,(o.ranges||o.parts).map(p=>{
      const mesh=p.mesh||p.chunk||p.pool.mesh,start=p.start??p.slot??p.idx,end=start+(p.n??1)
      return [mesh.instanceMatrix,mesh.instanceColor].map(a=>a&&Array.from(a.array.slice(start*a.itemSize,end*a.itemSize)))
    })]))
    const original=read()
    const stump=()=>!!sim.batch.pools.get('bark_cylinder')?.slots.some(({local:{elements:m}})=>
      Math.hypot(m[12]-tree.x,m[14]-tree.z)<.25&&m[13]-tree.y<.75)
    window.check={...objects,visit,target,read,original,sample,stump}
    return {items:items.reduce((a,o)=>(a[o.kind]=(a[o.kind]||0)+1,a),{}),road:[car.x,car.z],tree:[tree.x,tree.z],rgb:sample(car).rgb,target:target(),allBound:items.every(o=>o.bodyHit?.isValid())}
  })
  console.log('loaded',counts)
  assert.ok(counts.target&&counts.allBound)
  await page.keyboard.press('q')
  await snap('01-aim',1)
  await page.keyboard.press('Enter')
  assert.ok(await page.evaluate(()=>demo.sim.rockets.length===1&&demo.sim.rockets[0].heavy))
  // One fixed frame at a time around contact, to distinguish a color ramp
  // from a one-frame color change hidden by the flash.
  const impact=await page.evaluate(()=>{
    const {sim}=demo,{car,sample}=check
    let frames=5
    demo.tick(frames)
    while(!sim.hits&&frames<18){demo.tick(1);frames++}
    return {frames,hits:sim.hits,shots:sim.shots,car:car.charred,remaining:sim.rockets.length,rgb:sample(car).rgb}
  })
  console.log('impact',impact)
  assert.ok(impact.hits===1&&impact.shots===1&&impact.car&&!impact.remaining)
  await snap('02-blast',6)
  const observe=()=>page.evaluate(()=>{
    const {sim}=demo,{car,tree,sample}=check,{fires,broken}=sim.scenery
    const {mat,rgb,up}=sample(car),{mat:trunk,up:treeUp}=sample(tree)
    // Offset of the fallen trunk's lower end from the remaining stump.
    const offset=((trunk[12]-.5*trunk[4]-tree.x)*trunk[4]+(trunk[14]-.5*trunk[6]-tree.z)*trunk[6])/Math.hypot(trunk[4],trunk[6])
    return {sec:sim.time,burning:fires.has(car),burn:car.burn,lastFire:Math.max(0,...Array.from(fires,o=>o.burn)),rgb,
      lift:mat[13]-car.y,up,treeUp,offset,stump:check.stump(),removed:!car.bodyHit&&!tree.bodyHit,broken:[...broken].map(o=>o.kind)}
  })
  const start=await observe()
  console.log('start',start)
  await snap('03-fire',113)
  const burning=await observe()
  console.log('burning',burning)
  assert.ok(start.burning&&burning.burning&&burning.burn<start.burn)
  assert.ok(burning.removed&&burning.treeUp<.14&&burning.stump)
  await snap('04-wreck',Math.ceil((burning.lastFire+3)*60))
  const wreck=await observe()
  console.log('cooled',wreck)
  assert.ok(!wreck.burning&&!wreck.lastFire&&wreck.rgb.every((v,i)=>v<counts.rgb[i]))
  const gradual=[counts.rgb,impact.rgb,start.rgb,burning.rgb,wreck.rgb].every((a,i,arr)=>!i||a.every((v,j)=>v<arr[i-1][j]-.0001))
  console.log('gradual darkening after impact',gradual)
  const others=await page.evaluate(()=>{
    const {sim,cam}=demo
    for(const o of [check.scooter,check.cycle]){
      if(!o.charred)sim.detonate(cam.position.clone().set(o.x,o.y+.4,o.z),cam.position.clone().set(0,1,0),true)
    }
    demo.tick(80)
    return [check.scooter,check.cycle].map(o=>({kind:o.kind,burn:sim.scenery.fires.has(o),tilt:check.sample(o).up,broken:!!o.charred,removed:!o.bodyHit}))
  })
  console.log('parked bikes',others)
  assert.ok(others.every(o=>o.broken&&o.removed&&o.tilt<.2))
  assert.ok(others[0].burn&&!others[1].burn)
  await page.keyboard.press('r')
  const restored=await page.evaluate(()=>{
    check.visit()
    const {items,broken,moving,fires}=demo.sim.scenery
    const current=check.read()
    return {same:Object.keys(current).filter(k=>JSON.stringify(current[k])===JSON.stringify(check.original[k])),
      bound:items.every(o=>!o.charred&&o.bodyHit?.isValid()),hit:check.target(),damaged:broken.size+moving.size+fires.size,stump:check.stump()}
  })
  console.log('reset',restored)
  await snap('05-reset')
  assert.deepEqual(restored,{same:['car','tree','scooter','cycle'],bound:true,hit:true,damaged:0,stump:false})
  assert.deepEqual(errors,[])
  assert.ok(gradual,'expected progressive darkening between impact and cooldown')
  assert.ok(start.lift>.01&&Math.abs(wreck.lift)<.002&&wreck.up>.999,'expected the car to lift and return to ground')
  assert.ok(wreck.offset>.2,'expected the fallen trunk to clear the stump')
}finally{await browser.close()}
