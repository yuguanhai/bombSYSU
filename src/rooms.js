import {classroom,teachingKey} from './classroom.js'
import {doorMaterials,Doors} from './doors.js'
import {ceilingMaterials,Ceilings} from './ceiling.js'
import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {finishMaterials,finishBay,dressWall,soilFloor} from './finish.js'
import {Breakage,affected} from './room-breakage.js'
import {V,Q} from './graphics.js'
import {furnishings,roomLayout} from './furnish.js'

export function interiors(m){
  furnishings(m)
  ceilingMaterials(m);doorMaterials(m)
  finishMaterials(m)
  m.tubeLight=new T.MeshBasicMaterial({color:0xfffaeb})
}
const near=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z,(p.y-q.y)*1.6)
const present=o=>!o||o.state==='fixed'
const place=(v,p,q)=>v.applyQuaternion(q).add(p)
export class Rooms{
  constructor(s){
    this.s=s;this.cells=new Map();this.colliders=new Map()
    this.doors=s.doors=new Doors(s);this.ceilings=new Ceilings(s)
    this.lightPos=V();this.rel=V()
    this.last=V(-999,999,999);this.breakage=new Breakage(s)
  }
  illuminate(light,pos,dt){
    const center=this.lightPos.set(0,0,0)
    let weight=0,lum=0
    for(const g of this.ceilings.live){
      const dy=g.p.y-pos.y
      if(dy<.17||pos.y<g.cell.origin.y-.09||Math.abs(pos.x-g.p.x)>10||Math.abs(pos.z-g.p.z)>10)continue
      const local=this.rel.copy(pos).sub(g.p).applyQuaternion(g.inv)
      const fade=Math.min(1,g.w*.5+1.03-Math.abs(local.x),g.d*.5+1.03-Math.abs(local.z))
      if(fade<=0)continue
      for(const o of g.lamps){
        if(o.fan||o.status!=='lit')continue
        const k=fade/(2+(o.p.x-pos.x)**2+(o.p.z-pos.z)**2)
        center.addScaledVector(o.p,k);weight+=k
        lum+=k*(g.role==='stacks'?1.65:1)
      }
    }
    const blend=dt<=0?1:1-Math.exp(-22*dt)
    if(weight>0){
      center.multiplyScalar(1/weight);center.y-=.11
      light.position.lerp(center,light.intensity<.02||light.position.distanceToSquared(center)>49?1:blend)
    }
    light.intensity+=(Math.min(7.5,lum*18)-light.intensity)*blend
  }
  collider(o,on){
    if(on===!!o.collider)return
    const s=this.s
    if(on){
      const {x,y,z}=o.p,{x:w,y:h,z:d}=o.s
      const shape=R.ColliderDesc.cuboid(w*.43,h*.48,d*(o.tread?.498:.43)).setTranslation(x,y,z).setRotation(o.q)
      o.collider=s.world.createCollider(shape)
      this.colliders.set(o.collider.handle,o)
    }else{
      this.colliders.delete(o.collider.handle)
      s.world.removeCollider(o.collider,false)
      o.collider=null
    }
  }
  cell(tile){
    const s=this.s,b=s.plots[tile.block],q=tile.q,f=tile.floor
    const origin=tile.home.clone().setY(b.ground+f*b.H+.015)
    const cell={tile,base:tile.below,parts:[],lamps:[],stuff:[],origin}
    const teaching=classroom(b,f,tile.s.x,tile.s.z,tile.bay)
    const layout=teaching||roomLayout(b,f,tile.s.x,tile.s.z,tile.bay)
    if(!layout.length)return cell
    const w=tile.s.x,d=tile.s.z
    finishBay(s,cell,b,layout)
    for(const a of b.blasts||[])soilFloor(s,cell,a)
    if(present(tile))this.ceilings.mount(cell,b)
    let step
    for(let i=0;i<layout.length;i++){
      const key=teaching?teachingKey(tile.bay,i):tile.bay*10+i
      if(layout[i].shape==='riser')step=null
      if(b.empty?.has(key)||layout[i].rise&&!step)continue
      const {shape,x,z,yaw,w,h,d,tint}=layout[i]
      const p=place(V(x,h*.5+.013+(layout[i].rise||0),z),origin,q),turn=q.clone().multiply(Q(0,yaw))
      if(shape!=='riser'&&this.doors.blocksDoor(b,key,p,turn,w,h,d))continue
      if(b.blasts?.some(a=>affected(p,a,cell)))continue
      // Furniture assets use a bottom pivot. Store the centre of mass for
      // nearby collision and for a clean hand-over to moving debris.
      const o={key,shape,tint,p,s:V(w,h,d),q:turn,parts:[],block:b.id}
      if(shape==='riser'){
        o.shape='partition';o.tread=true;step=o;step.desks=[]
        s.batch.add(o,'cast',0xb6a690,o.s)
        s.batch.add(o,'wood',0xba8f63,V(w,.036,d),V(0,h/2,0))
        s.batch.add(o,'metal',0xe1bf75,V(w,.043,.044),V(0,h/2,-d/2))
        cell.stuff.push(o)
        continue
      }
      if(layout[i].rise)step.desks.push(o)
      o.shade={p,q:o.q,parts:[]}
      s.batch.add(o.shade,'ao',0xffffff,V(w*1.48,d*1.57,1),V(0,-h*.5+.004,0),Q(-Math.PI/2),'plane')
      s.batch.add(o,'room',tint,o.s,V(0,-h*.5,0),Q(),shape)
      cell.stuff.push(o)
    }
    // Shared room boundaries leave a doorway in the centre. One bay owns
    // each partition so that adjacent rooms never double up a colliding wall.
    const dorm=b.kind==='dormitory'&&f>0,isClass=b.id>=13&&b.id<=35
    const study=cell.style===4&&f>0
    if((dorm||isClass||cell.style<3||study)&&present(tile)){
      for(const joint of tile.joints){
        if(!present(joint))continue
        const v=joint.home.clone().sub(tile.home).applyQuaternion(q.clone().invert())
        const alongX=Math.abs(v.x)>Math.abs(v.z)
        if((alongX?v.x:v.z)<0||!teaching&&!dorm&&!alongX&&!(cell.style===1&&tile.bay%3===0))continue
        if(study&&tile.bay%5!==2||!teaching&&!dorm&&alongX&&!study&&(tile.bay%4===1&&b.cells.length>6))continue
        const len=(alongX?d:w)*.5-.96
        if(len<.75)continue
        const yaw=alongX?Math.PI/2:0,height=b.H-.304
        for(const sign of [-1,1]){
          const key=tile.bay*10+4+Number(alongX)*2+Number(sign>0)
          const u=sign*(.88+len*.5)
          const p=place(V(alongX?w*.5:u,height*.5,alongX?u:d*.5),origin,q)
          if(b.empty?.has(key)||b.blasts?.some(a=>affected(p,a,cell)))continue
          const o={key,shape:'partition',p,s:V(len,height,.127),q:q.clone().multiply(Q(0,yaw)),parts:[],block:b.id}
          if(this.doors.blocksDoor(b,key,p,o.q,len,height,.127))continue
          o.joint=joint
          dressWall(s.batch,o,cell.style,alongX?sign:-sign,tile.bay)
          cell.stuff.push(o)
        }
      }
    }
    return cell
  }
  drop(o,where,power){
    if(o.gone)return
    const s=this.s,b=s.plots[o.block]
    ;(b.empty??=new Set()).add(o.key)
    this.collider(o,false);o.gone=true
    if(o.desks)for(const desk of o.desks)this.drop(desk,where,power)
    if(o.shade)s.batch.erase(o.shade)
    this.breakage.release(o,where,power)
  }
  direct(c,p,strong,force=1,pull=false){
    if(this.doors.direct(c,p,strong)||this.ceilings.direct(c,p,strong))return true
    const o=this.colliders.get(c.handle)
    if(!o)return false
    const origin=pull?o.p.clone().multiplyScalar(2).sub(p):p
    this.drop(o,origin,pull?1.31:(strong?1.55:.72)*force)
    return true
  }
  blast(p,r,power){
    this.doors.blast(p,r,power);this.ceilings.blast(p,r,power)
    const rr=r*r*.82
    for(const b of this.s.plots){
      if(!b.pieces.length||Math.abs(b.cx-p.x)>b.w*.5+r||Math.abs(b.cz-p.z)>b.d*.5+r)continue
      const areas=b.blasts??=[]
      if(areas.some(a=>a.rr>=rr&&p.distanceToSquared(a.p)<2.5))continue
      if(areas.length<128)areas.push({p:p.clone(),rr})
    }
    const impact={p,rr},items=[]
    let floor
    for(const cell of this.cells.values())if(cell.style!=null){
      if(floor==null&&cell.ceiling&&p.y>cell.origin.y-.35&&p.y<=cell.tile.home.y+.19){
        const v=this.rel.copy(p).sub(cell.origin).applyQuaternion(cell.ceiling.inv)
        if(Math.abs(v.x)<=cell.tile.s.x*.5+.15&&Math.abs(v.z)<=cell.tile.s.z*.5+.15)floor=cell.origin.y
      }
      soilFloor(this.s,cell,impact)
      for(const o of cell.stuff)if(!o.gone&&affected(o.p,impact,cell))items.push(o)
    }
    items.sort((a,b)=>a.p.distanceToSquared(p)-b.p.distanceToSquared(p))
    const fuel=items.find(o=>!o.tread&&o.shape!=='partition')
    if(fuel)this.s.fx.fires?.add?.(this.s,fuel.p,1.16+power*.29,19,'interior')
    for(const o of items)this.drop(o,p,power*(1.31-.86*Math.min(1,o.p.distanceTo(p)/r)))
    return floor
  }
  erase(cell,fallen=false){
    const s=this.s
    for(const o of cell.stuff)if(!o.gone){
      if(fallen)this.drop(o,cell.origin,.22)
      else{this.collider(o,false);s.batch.erase(o);if(o.shade)s.batch.erase(o.shade)}
    }
    if(cell.ceiling)this.ceilings.release(cell,fallen)
    for(const a of cell.skins||[])s.batch.erase(a)
    s.batch.erase(cell)
    this.cells.delete(cell.tile)
  }
  tick(){
    this.ceilings.tick()
    this.breakage.reset()
    const s=this.s,pos=s.player.translation()
    if(s.round%4!==0&&this.last.y<998)return
    const refresh=near(pos,this.last)>2.7||this.count!==s.plates.length
    for(const cell of this.cells.values()){
      const tile=cell.tile
      for(const a of cell.skins||[])if(a.parts.length&&(!present(a.host)||a.host.hp<.59*a.host.maxHp))s.batch.erase(a)
      if(!present(cell.base)||!present(tile)&&!tile.floor||!this.s.plots[tile.block].pieces.length){
        this.erase(cell,!s.plots[tile.block].snapshot&&s.plots[tile.block].pieces.length>0)
      }else if(!present(tile)&&cell.ceiling){
        this.ceilings.release(cell,true)
        for(const o of cell.stuff)if(o.shape==='partition')this.drop(o,cell.origin,.1)
      }else for(const o of cell.stuff)if(o.joint&&!present(o.joint))this.drop(o,cell.origin,.13)
    }
    if(!refresh)return
    this.last.copy(pos);this.count=s.plates.length
    const list=[]
    for(const tile of s.plates){
      if(tile.bay==null||tile.block===10&&tile.s.x>19||!present(tile.below)||!tile.floor&&!present(tile))continue
      const b=s.plots[tile.block],p=tile.home
      const dist=(p.x-pos.x)**2+(p.z-pos.z)**2+((b.ground+b.H*tile.floor+1.5-pos.y)*1.72)**2
      if(dist<35*35)list.push({tile,dist})
    }
    list.sort((a,b)=>a.dist-b.dist)
    const active=new Set(list.slice(0,106).map(a=>a.tile))
    for(const cell of this.cells.values())if(!active.has(cell.tile))this.erase(cell)
    for(const tile of active){
      let cell=this.cells.get(tile)
      if(!cell)this.cells.set(tile,cell=this.cell(tile))
      for(const o of cell.stuff)if(!o.gone){
        const dist=near(o.p,pos)
        this.collider(o,dist<11&&Math.abs(o.p.y-pos.y)<3.5)
      }
    }
  }
}
