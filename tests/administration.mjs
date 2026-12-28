import {play} from './browser.mjs'
import assert from 'node:assert/strict'

await play(async({p,tick})=>{
  const before=process.argv.includes('--before')
  const result=await p.evaluate(before=>{
     const {sim:s,strategy,bike,cam}=demo
     const point=(x=0,y=0,z=0)=>cam.position.clone().set(x,y,z)
     const results=[]
     function route(title,drive,pts,floor=0){
       const [p,...rest]=pts
       strategy.travel([title,p[0],p[1],rest[0][0],8,rest[0][1]])
       const b=s.plots[40],height=b.ground+floor*b.H+.9
       if(floor){
         const spawn=point(p[0],height+.03,p[1])
         s.player.setTranslation(spawn,true);s.player.setNextKinematicTranslation(spawn);s.vel.setScalar(0)
       }
       demo.tick(12)
       if(drive)bike.toggle(s,0,()=>{})
       const ok=s.riding===drive
       const log=[],d=point()
       let hi=-100,lo=100,step=0,gradeError=0
       for(const [x,z] of rest){
         let done=false
         for(let i=0;i<1100;i++){
           const a=s.player.translation(),dist=Math.hypot(x-a.x,z-a.z)
           if(dist<.33){done=true;break}
           d.set(x-a.x,0,z-a.z).normalize()
           if(drive)s.drive=Math.min(11,dist*4.1)
           s.step(d,false,false)
           const b=s.player.translation()
           if(Math.abs(a.z+189)<3&&a.x> -102&&a.x< -73)gradeError=Math.max(gradeError,Math.abs(b.y-height))
           hi=Math.max(hi,b.y);lo=Math.min(lo,b.y);step=Math.max(step,Math.abs(a.y-b.y))
         }
         const a=s.player.translation()
         log.push([done,+a.x.toFixed(2),+a.y.toFixed(2),+a.z.toFixed(2)])
         if(!done)break
       }
       results.push({title,drive,ok,lo,hi,step,gradeError,height,floor,log})
       if(s.riding)bike.toggle(s,0,()=>{})
     }
     route('B door',true,[[-67.8,-163],[-67.8,-139.28],[-74.24,-139.28],[-60.6,-139.28]])
     if(before)return results
     route('B walk',false,[[-60.6,-139.28],[-74.3,-139.28],[-67,-139.28],[-67,-156]])
     route('A door',true,[[-60.61,-260.46],[-97.87,-260.34],[-97.87,-249.85],[-97.87,-259.56]])
     route('main walk',false,[[-47,-188.91],[-78,-188.91],[-114.5,-188.91],[-78,-188.91],[-47,-188.91]])
     route('main ride',true,[[-47,-188.91],[-78,-188.91],[-119,-188.91],[-78,-188.91],[-47,-188.91]])
     for(const f of [3,4]){
       route('A link '+f,false,[[-77.97,-188.91],[-77.97,-205.4],[-77.97,-188.91]],f)
       route('B link '+f,false,[[-79.79,-188.91],[-79.79,-164.15],[-79.79,-188.91]],f)
     }
     route('side lane',true,[[-60.5,-53.2],[-60.5,-130],[-60.58,-188.9],[-60.65,-260.41]])
     route('rear bridge',true,[[-108.2,-189.2],[-140.84,-189.53],[-155,-178.55],[-140.84,-189.53],[-108.2,-189.2]])
     route('northwest',true,[[-60.65,-260.4],[-85.61,-260.34],[-94.27,-273.04],[-107.58,-292.56],[-94.27,-273.04],[-85.61,-260.34],[-60.65,-260.4]])
     route('lake walk',true,[[-71.92,-53.08],[-89.72,-53.09],[-106,-53],[-71.92,-53.08]])
     return results
  },before)
  for(const a of result)console.log(a.title,a.ok,a.lo.toFixed(2),a.hi.toFixed(2),a.step.toFixed(2),a.gradeError.toFixed(3),a.log.at(-1))
  if(!before){
    assert.ok(result.every(a=>a.ok&&a.log.every(x=>x[0])),'Unreachable door or ramp')
    for(const a of result.slice(0,3))assert.ok(a.lo>7.16&&a.hi<7.68,'Sunken path: '+a.title)
    for(const a of result.filter(r=>r.title.startsWith('main ')))
      assert.ok(a.gradeError<.11&&a.hi<7.53,'Walkway blocked at grade: '+a.title)
    for(const a of result.filter(r=>r.floor))
      assert.ok(a.lo>a.height-.19&&a.hi<a.height+.19,'Discontinuity on aerial link: '+a.title)
    assert.ok(result.every(a=>a.step<.31),'Unexpected jump')
  }
},{width:1360,height:944})
