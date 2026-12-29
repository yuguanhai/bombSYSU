import {arenaBay} from './arena.js'
import {indexProjections} from './projections.js'
import {poolGrid} from './aquatics.js'
import {entrancePier} from './doors.js'
import {scorch} from './wreckage.js'
import {library,libraryMaterials} from './library.js'
import {bridgeBays} from './axis-court.js'
import {axis,axisMaterials} from './axis.js'
import {life,lifeMaterials} from './life.js'
import {academics,academicMaterials} from './academics.js'
import {V,Q} from './graphics.js'
import {connectBays,gravityLoads} from './building.js'
import {buildings,distance} from './levels.js'

export function parcels(level){
  return buildings.map(b=>({...b,protected:!level.free&&!level.targets.includes(b.id),pieces:[],total:0,damage:0,height:b.h,fine:0,pass:false}))
}
export function facadeMaterials(m){
  for(const material of [libraryMaterials,axisMaterials,lifeMaterials,academicMaterials])material(m)
}
export function frame(world,b){
  // Use the same transform for frozen and streamed buildings. Keep owner
  // coordinates in world space, including for Rapier and damage snapshots.
  const s=b.ground?{
    batch:world.batch,
    fixed(kind,floor,p,size,q){
      return world.fixed(kind,floor,V(p.x,p.y+b.ground,p.z),size,q)
    }
  }:world
  const {id,angle,levels,H}=b,rot=Q(0,-angle),P=.24,B=H-P
  const tiles=[],posts=[],cream=0xe3ded1
  const add=(o,m,c,x,y,z,w,h,d,q=Q(),shape='box')=>s.batch.add(o,m,c,V(w,h,d),V(x,y,z),q,shape)
  const fill=(o,m,c)=>{o.finish=m;add(o,m,c,0,0,0,...o.s.toArray())}
  if(!id)return axis(s,b,[],[])
  const raised=b.kind==='bridge'||b.kind==='roof'
  const cells=id===40?bridgeBays:id===10?poolGrid():id===100?b.cells.filter(c=>c[1]>-15&&c[1]<57):b.cells.length?b.cells:[[-650.91,532.49,-649.58,535.14]]
  const local=(x,y,z)=>V(x,y,z).applyQuaternion(rot)
  // The first slab of a raised span is the floor of its lowest occupied
  // level. building:levels includes the skipped storeys, counted from zero.
  const start=raised?Math.min(levels-1,Math.max(0,(b.minLevel??2)-1)):0
  for(let f=start;f<levels;f++){
    const y=f*H,grid=new Map()
    posts[f]=grid;tiles[f]=[]
    function corner(x,z){
      const key=x+','+z
      if(grid.has(key))return grid.get(key)
      // Survey polygons can put the same bay corner several centimetres apart.
      // Share one physical column at these joints, including the storey above.
      // Keep the round pier beside the east entrance off the stair landing.
      const pierZ=id===39&&x<159&&z===-504.92?z+1.54:z
      const world=local(x,0,pierZ)
      ;[world.x,world.z]=entrancePier(id,world.x,world.z)
      for(const near of grid.values())if(Math.abs(near.p.x-world.x)<.43&&Math.abs(near.p.z-world.z)<.43){
        grid.set(key,near);return near
      }
      const low=posts[f-1]?.get(key)
      const h=!low&&raised?B+y:B
      const size=id===40&&!low ? .63 : .37
      const o=s.fixed('post',f-start,world.clone().setY(y+B-h/2),V(size,h,size),rot)
      o.lower=low;o.bases=low?low.support.slice():[];o.support=[]
      grid.set(key,o)
      if(id!==39&&id!==40){
        fill(o,'cast',cream)
        if(!low)add(o,'cast',0x9f9787,0,.41-h/2,0,.44,.82,.44)
      }
      return o
    }
    for(const [index,[l,t,r,d]] of cells.entries()){
      const span=id===11&&arenaBay(l,t,r,d)
      if(span&&f>0&&f<levels-1)continue
      if(id===10&&!f&&r-l>19)continue
      const o=s.fixed('slab',f-start,local((l+r)/2,y+B+P/2,(d+t)/2),V(r-l,P,d-t),rot)
      o.bay=(f-start)*cells.length+index
      o.below=id===10||id===11?tiles[f-1]?.find(t=>t.bay===o.bay-cells.length):tiles[f-1]?.[tiles[f].length]
      o.span=span&&f===levels-1
      o.pillars=o.span?[corner(-35.71,t),corner(20.12,t),corner(-35.71,d),corner(20.12,d)]:[corner(l,t),corner(r,t),corner(l,d),corner(r,d)]
      for(const p of o.pillars)p.support.push(o)
      tiles[f].push(o);fill(o,'cast',0xccc6b6)
    }
  }
  if(id===100)return library(s,b,tiles,posts)
  if(id===40||id===41||id===72)return axis(s,b,tiles,posts)
  if(id<13||b.kind==='dormitory')return life(s,b,tiles,posts)
  return academics(s,b,tiles,posts)
}
// Free play can leave dozens of damaged sites. Once a site has settled, save
// member health and fracture marks in generation order, without its physics
// world. The distant renderer uses the same mask, so holes stay visible.
function sleepSite(s,b){
  const hp=new Float64Array(b.pieces.length),marks=new Map()
  let broken=0
  for(const [i,o] of b.pieces.entries()){
    if(o.state!=='fixed'){hp[i]=-1;broken++;continue}
    hp[i]=o.hp
    if(o.parts.length>o.originalParts||o.cracked||o.scars){
      marks.set(i,{cracked:o.cracked,scars:o.scars,extra:s.batch.saveParts(o,o.originalParts)})
    }
  }
  for(const o of s.rubble.supported())if(o.on?.block===b.id){
    o.savedFloor={block:b.id,index:b.pieces.indexOf(o.on)}
    o.on=null
  }
  b.snapshot={hp,marks,broken}
}
function wakeSite(s,b){
  const {hp,marks}=b.snapshot
  if(b.pieces.length!==hp.length)throw Error('Inconsistent facade for '+b.name)
  for(const [i,o] of b.pieces.entries()){
    if(hp[i]===-1){
      if(o.kind==='slab')s.slabs--
      s.remove(o);continue
    }
    o.hp=hp[i];scorch(o)
    const mark=marks.get(i)
    if(mark){
      o.cracked=mark.cracked;o.scars=mark.scars
      s.batch.restoreParts(o,mark.extra)
    }
  }
  for(const o of s.rubble.supported())if(o.savedFloor?.block===b.id){
    o.on=b.pieces[o.savedFloor.index];o.savedFloor=null
  }
  b.needsSolve=s.dirty=true;b.snapshot=null
}
function load(s,b){
  if(b.snapshot){s.total-=b.total;b.total=0}
  const first=s.structure.length
  s.block=b.id;frame(s,b)
  b.pieces=s.structure.slice(first)
  connectBays(b.pieces)
  indexProjections(b)
  for(const p of gravityLoads(b.pieces)){
    p.rating=p.load*2.02+6200;p.stress=p.load/p.rating
    s.posts.push(p)
  }
  for(const o of b.pieces){
    if(o.kind==='slab')s.plates.push(o)
    if(s.rooms&&o.top?.kind==='slab'&&(o.kind==='wall'||o.kind==='window'))(o.top.facings??=[]).push(o)
    const {x,y,z,w}=o.q
    o.topHeight=o.home.y+.5*(Math.abs(2*(x*y+w*z))*o.s.x+Math.abs(1-2*(x*x+z*z))*o.s.y+Math.abs(2*(y*z-w*x))*o.s.z)
    b.total+=o.weight;o.originalParts=o.parts.length
  }
  if(b.snapshot)wakeSite(s,b)
  s.site.distant?.(b.id,false)
  s.model=null;s.revision++
}
// Dense clusters can have six large plots inside a 55 m circle. Let the
// static, ray-testable facade handle the outer ring during free play. An
// eight metre movement step still leaves 16 m of clearance before contact.
export function stream(s,x,z,r=s.level.free&&!s.wideReach?24:55,prune=true,low=-Infinity){
  // Prefetch immediate neighbours with the job so a protected building cannot
  // enter the blast area between the last scan and the projectile arriving.
  const jobs=s.level.targets.map(i=>s.plots[i]).filter(b=>distance(b,x,z)<100)
  for(const b of s.plots){
    const d=distance(b,x,z)
    const nearbyJob=jobs.some(t=>Math.abs(t.cx-b.cx)<(t.w+b.w)/2+13&&Math.abs(t.cz-b.cz)<(t.d+b.d)/2+13)
    if(!b.pieces.length){
      if((d<r||b.id===100&&d<99||nearbyJob)&&low<=b.ground+b.h+(b.id===41?23:10))load(s,b)
    }else if(prune&&d>(s.level.free&&!s.wideReach?(b.damaged?92:58):(b.damaged?153:110))&&!nearbyJob&&s.fuse?.actor?.block!==b.id&&!s.rockets.some(q=>distance(b,q.p.x,q.p.z)<41)&&!s.strikes.some(q=>distance(b,q.p.x,q.p.z)<34)&&!s.waves.some(q=>distance(b,q.origin.x,q.origin.z)<32)){
      if(b.damaged){
        if(!s.level.free||b.falling||b.needsSolve||Number.isFinite(b.recheck))continue
        if([...s.dynamic,...s.rubble.moving,...s.rubble.coasting].some(o=>o.block===b.id||distance(b,o.p.x,o.p.z)<12))continue
        sleepSite(s,b)
      }
      for(const o of b.pieces)if(o.state==='fixed'){
        if(o.kind==='slab')s.slabs--
        s.remove(o)
      }
      if(!b.snapshot){s.total-=b.total;b.total=0}
      const keep=o=>o.block!==b.id
      s.structure=s.structure.filter(keep);s.posts=s.posts.filter(keep);s.plates=s.plates.filter(keep)
      b.projections=null;b.pieces=[];b.peak=null;s.model=null;s.revision++
      s.site.distant?.(b.id,true,b.snapshot||undefined)
    }
  }
}
