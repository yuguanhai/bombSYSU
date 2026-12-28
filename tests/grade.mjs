import {build} from 'esbuild'
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
const plan=JSON.parse(await readFile('assets/campus.json','utf8'))
const raised=id=>(id>=13&&id<=33)||[40,41,72,101].includes(id)
const probes=[]
for(const [id,b] of plan.buildings.entries())if(id!==100)for(const ring of b.rings){
  for(let j=0;j<ring.length;j++){
    const [x,z]=ring[j],[X,Z]=ring.at(j-1),n=Math.max(1,Math.ceil(Math.hypot(X-x,Z-z)))
    for(let i=0;i<n;i++){
      const a=x+(X-x)*i/n,c=z+(Z-z)*i/n
      if(a< -155||a>346||c< -319||c>86)continue
      probes.push([a,c,raised(id)?6.36:0,id])
    }
  }
}
const result=await build({entryPoints:['src/game.js'],bundle:true,write:false,minify:true,loader:{'.webp':'dataurl'},format:'iife',target:'es2022'})
const html=(await readFile('src/page.html','utf8')).replace('/*BUNDLE*/',()=>result.outputFiles[0].text.replaceAll('</script','<\\/script'))
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1056,height:608}}),errors=[]
 p.on('pageerror',e=>{errors.push(e.stack);console.error(e.message)})
 p.on('console',e=>{if(e.type()==='error')console.error(e.text().slice(0,350))})
 await p.route('http://localhost/**',route=>route.fulfill({status:200,contentType:'text/html',body:html}))
 await p.goto('http://localhost/?test&mode=free')
 await p.waitForFunction(()=>!!window.demo||document.querySelector('#loading').innerText.includes('失败'),undefined,{timeout:90000})
 if(!await p.evaluate(()=>!!window.demo))throw Error(await p.locator('#loading').textContent())
 await p.evaluate(()=>{demo.paused=true;demo.tick(2)})

 const snap=async(name,...coords)=>{
   const url=await p.evaluate(v=>{demo.from(...v);return demo.renderer.domElement.toDataURL('image/jpeg',.91)},coords)
   await writeFile('tests/grade-'+name+'.jpg',Buffer.from(url.split(',')[1],'base64'))
 }
 const out=await p.evaluate(probes=>{
   const {sim,bike,cam,strategy}=demo
   const ride=(route,walk=false)=>{
     const [x,z]=route[0]
     strategy.travel(['',x,z,x,2,z-25])
     if(!walk)bike.toggle(sim,0,()=>{})
     let dir=cam.position.clone(),visited=[],peak=0,hover=0,lift=0
     for(const [a,b] of route.slice(1)){
       let ok=false
       for(let i=0;i<800;i++){
         const pos=sim.player.translation(),d=Math.hypot(a-pos.x,b-pos.z)
         if(d<.5){ok=true;break}
         sim.drive=Math.min(walk?5:21,d*4);sim.step(dir.set(a-pos.x,0,b-pos.z).normalize(),false,false)
         if(sim.vaulting)lift=Math.max(lift,pos.y)
         if(pos.y>1.15)hover++
         peak=Math.max(peak,pos.y)
       }
       const pt=sim.player.translation()
       visited.push([ok,+pt.x.toFixed(2),+pt.y.toFixed(2),+pt.z.toFixed(2)])
       if(!ok)break
     }
     return {visited,peak,hover,lift}
   }
   const floor=(x,z)=>{
     const eye=cam.position.clone().set(x,4,z)
     return +(4-sim.aim(eye,eye.clone().set(0,-1,0),12)?.timeOfImpact).toFixed(3)
   }
   const checkProps=()=>{
     let trees=0,vehicles=0,pads=0,maxError=0
     for(const o of sim.scenery.items){
       const tree=o.kind==='tree',rec=tree?o.ranges[0]:o.parts[0],mesh=rec.mesh||rec.chunk||rec.pool.mesh
       const base=mesh.instanceMatrix.array[(rec.start??rec.slot??rec.idx)*16+13]-(tree?.28*o.h:0)
       const collision=o.bodyHit.translation().y-(tree?.24:.47)*o.h
       const land=sim.site.spawnY(o.x,o.z)-.9
       maxError=Math.max(maxError,Math.abs(base-o.y),Math.abs(collision-o.y),tree?Math.abs(base-land):Math.max(0,land-base))
       if(tree)trees++
       else vehicles++
     }
     for(const o of sim.site)if(o.kind==='foundation')pads++
     return {trees,vehicles,pads,maxError}
   }
   const height=(x,z)=>sim.site.spawnY(x,z)-.9
   for(const [x,z,y,id] of probes)if(Math.abs(height(x,z)-y)>1e-5)throw Error('Bad grade at #'+id+' '+x+' '+z)
   for(let x=-29;x<=12;x++)for(let z=-20;z>=-39;z--)
     if(Math.abs(height(x,z)-5.25)>1e-6)throw Error('Uneven court '+x+' '+z)
   for(let x=-63;x<=158;x+=1.1)for(let z=-60;z>=-266;z-=1.1)
     if(Math.abs(height(x,z)-6.36)>1e-6)throw Error('Uneven lawn '+x+' '+z)
   for(const x of [-71.94,54.055,-9]){
     let last=0
     for(let z=x===-9?-20:75;z>=-60;z-=.2){
       const y=height(x,z)
       if(y+1e-5<last)throw Error('Unexpected descent '+x+' '+z)
       last=y
     }
   }
   return {
    probes:probes.length,props:checkProps(),
    levels:[floor(-9,-380),floor(33.4,-367),floor(33.4,-332)],
    east:ride([[54,76],[54,20],[54,-49],[44.7,-53.2],[44.7,-184],[44.7,-252]]),
    west:ride([[-72,76],[-72,20],[-72,-49],[-60.5,-53.1],[-60.5,-184],[-60.5,-252]]),
    court:ride([[-9,-23],[-9,-38],[-9,-53],[-9,-61],[-9,-74]],true),
    chemistry:ride([[124.11,59.79],[139.6,27.3],[182.98,-109.76],[196.99,-154.01],[220.25,-227.5],[234.87,-274.76]]),
    perimeter:ride([[244,24],[248.25,-1.09],[259.16,-52.47],[270.86,-90.87],[283,-122.44],[298,-155.76],[311.24,-182.08],[319.47,-198.74]]),
    teaching:ride([[44.7,-102.48],[58.5,-102.48]],true),
    bridge:ride([[-9,-382],[34,-382]]),
    river:ride([[33.4,-332],[33.4,-368],[33.4,-404]])
   }
 },probes)
 console.log(JSON.stringify(out))
 if(!process.argv.includes('--quick')){
   await snap('lake',36,4,-347,-15,-1,-380)
   await snap('bridge',41,.5,-366,0,-2,-372)
   await snap('north',54,7.6,-30,53,6,-62)
   await snap('upper',44.8,7.8,-63,44.8,7.2,-139)
   await snap('terraces',81,75,-104,-9,2,-38)
   await snap('court',-9,8,-103,-9,17,-18)
   await snap('court-door',-16,6.94,-38,-9,10,-19)
   await snap('chemistry',169,8.12,-119,198,12,-107)
   await snap('chem-east',257,8.04,-43,286,8,-149)
   await snap('teaching',42,8.08,-104,60,9,-102.48)
 }
 assert.deepEqual(out.levels,[0,-2.5,0])
 assert.ok(out.props.maxError<.002&&out.props.pads>0)
 for(const r of [out.east,out.west,out.bridge,out.river,out.chemistry,out.perimeter,out.court,out.teaching])assert.ok(r.visited.every(p=>p[0]))
 for(const r of [out.east,out.west])assert.ok(r.visited[1][2]>6.5&&r.visited.at(-1)[2]>7)
 assert.ok(out.bridge.lift>2&&out.river.hover>30)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
