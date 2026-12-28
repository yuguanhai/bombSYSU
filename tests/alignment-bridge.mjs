// Walk both flights and the elevated deck in both directions, then cross
// underneath it along each carriageway. All movement uses the live controller.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:900,height:560},offline:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL(resolve(process.argv[2]||'index.html')).href+'?test')
  await page.waitForFunction(()=>!!window.demo)
  const runs=await page.evaluate(()=>{
    demo.paused=true
    demo.reset(0);demo.tick(3)
    const s=demo.sim,dir=demo.cam.position.clone()
    const walk=[[-96.7,302.6],[-127.82,315.81],[-113.58,348.38],[-99.34,380.95],[-125.7,393.3]]
    const test=path=>{
      const [x,z]=path[0]
      const y=s.site.spawnY(x,z)+.01
      s.player.setTranslation({x,y,z},true)
      s.player.setNextKinematicTranslation({x,y,z})
      s.vel.set(0,0,0)
      const points=[]
      for(const [a,b] of path.slice(1)){
        for(let i=0;i<1800;i++){
          const p=s.player.translation()
          if(Math.hypot(a-p.x,b-p.z)<.26)break
          dir.set(a-p.x,0,b-p.z).normalize()
          s.step(dir,false,false)
        }
        const p=s.player.translation()
        points.push([Math.hypot(a-p.x,b-p.z)<.3,...[p.x,p.y,p.z].map(x=>Math.round(x*100)/100)])
        if(!points.at(-1)[0])break
      }
      return points
    }
    const results=[test(walk),test(walk.reverse())]
    s.riding=true
    const ride=path=>{s.drive=12;return test(path)}
    results.push(ride([[-95.4,328.1],[-113.7,335.8],[-144.3,350.6]]),
        ride([[-137.1,364.3],[-107.3,349.9],[-80.79,338.94]]))
    const lane=[[-64.5,-188.82],[-92,-189.08],[-119.5,-189.32]]
    results.push(ride(lane),ride(lane.reverse()))
    return results
  })
  console.log(JSON.stringify(runs))
  assert.deepEqual(errors,[])
  for(const run of runs)assert.ok(run.every(([hit])=>hit))
  for(const walk of runs.slice(0,2)){
    assert.equal(walk.length,4)
    assert.ok(walk.slice(0,3).every(([,x,y])=>y>6.5))
    assert.ok(walk[3][2]<1.1)
  }
  for(const road of runs.slice(2,4))assert.ok(road.every(([,x,y])=>y<1.1))
  // Both directions pass through the administration link at campus grade.
  // Only the stretch west of the link descends toward the lake.
  for(const road of runs.slice(4)){
    assert.equal(road.length,2)
    assert.ok(road.every(([,x,y])=>x< -105 ? y>4&&y<5.1 : Math.abs(y-7.26)<.08))
  }
}finally{await browser.close()}
