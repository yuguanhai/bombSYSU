import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {V,Q,clamp,paint} from './graphics.js'
import {onWater} from './scooter-water.js'

const pi=Math.PI,up=V(0,1,0),nose=a=>V(-Math.sin(a),0,-Math.cos(a))
const alloy=0x535a48,light=0x777b5f,gun=0x252c2e,tyre=0x181e1f,brass=0xd8a249,trim=0xa3a78a,glass=0x194156
const $=id=>document.getElementById(id)
const chaseLift=sine=>3.35+4.85*Math.abs(sine)
function factory(mats){
  const steel=new T.MeshStandardMaterial({vertexColors:true,metalness:.32,roughness:.72,envMap:mats.clouds,envMapIntensity:.46})
  const glassMat=new T.MeshStandardMaterial({vertexColors:true,metalness:.67,roughness:.19,envMap:mats.clouds,envMapIntensity:1.4})
  const parts=new Map()
  function draw(g,c,x,y,z,q=Q()){
    const mat=c===glass?glassMat:steel
    const col=new T.Color(c),a=new Float32Array(g.attributes.position.count*3)
    for(let i=0;i<a.length;i+=3)col.toArray(a,i)
    g.setAttribute('color',new T.BufferAttribute(a,3))
    g.applyQuaternion(q);g.translate(x,y,z)
    if(!parts.has(mat))parts.set(mat,[])
    parts.get(mat).push(g.index?g.toNonIndexed():g)
  }
  const box=(c,x,y,z,w,h,d,q,r=.0)=>draw(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),c,x,y,z,q)
  const cyl=(c,x,y,z,r,h,q,t=r,n=14)=>draw(new T.CylinderGeometry(r,t,h,n),c,x,y,z,q)
  const ell=(c,x,y,z,w,h,d,q)=>draw(new T.SphereGeometry(1,20,11).scale(w,h,d),c,x,y,z,q)
  function rod(c,x,y,z,a,b,d,r){
    const dir=V(a-x,b-y,d-z),len=dir.length()
    cyl(c,(x+a)*.5,(y+b)*.5,(z+d)*.5,r,len,Q().setFromUnitVectors(up,dir.normalize()),r,8)
  }
  function finish(parent){
    const root=new T.Group()
    for(const [mat,list] of parts){
      const mesh=new T.Mesh(mergeGeometries(list),mat)
      mesh.castShadow=mesh.receiveShadow=true;root.add(mesh)
      list.forEach(g=>g.dispose())
    }
    parts.clear();parent.add(root);return root
  }
  return {box,cyl,ell,rod,finish}
}
function machines(scene,weapon,mats){
  const {box,cyl,ell,rod,finish}=factory(mats),front=Q(pi/2)
  // Tandem bubble canopy, rotor hubs, tail drive, skids and two rocket pods.
  ell(alloy,0,0,0,1.14,1.065,2.88);ell(gun,0,-.5,-.12,.975,.685,2.34)
  ell(glass,0,.42,-1.1,.948,.93,1.83,Q(.23))
  for(const sign of [-1,1]){
    const x=sign*.89
    rod(gun,0,1.303,-.3,x,.24,-.48,.065)
    rod(alloy,x,.06,-1.99,sign*.49,.82,-2.2,.066)
    rod(gun,x,.02,-1.96,x,.35,.1,.06)
    rod(light,0,1.24,-.34,0,.64,-2.46,.06)
    ell(light,sign*.68,.743,.93,.517,.49,1.47)
    cyl(gun,sign*.697,.777,2.158,.352,.677,front,.42)
    cyl(tyre,sign*.697,.777,2.509,.304,.055,front)
    box(light,x*1.86,-.159,-.35,2.42,.185,1.23,Q(0,-.08*sign,.07*sign),.05)
    for(const offset of [1.68,2.46]){
      cyl(alloy,sign*offset,-.527,-.33,.293,1.886,front)
      cyl(gun,sign*offset,-.527,-1.298,.275,.06,front)
      for(let i=0;i<7;i++)cyl(tyre,sign*offset+Math.sin(i*.898)*.182,-.527+Math.cos(i*.898)*.182,-1.337,.058,.035,front,.058,7)
      cyl(brass,sign*offset,-.527,-1.13,.31,.061,front)
    }
    for(const z of [-1.1,1.44])rod(gun,sign*.78,-.53,z,x*1.34,-1.63,z-.12,.077)
    rod(gun,x*1.34,-1.63,1.87,x*1.34,-1.63,-1.94,.078)
    rod(gun,x*1.34,-1.63,-1.94,x*1.34,-1.35,-2.394,.078)
    box(sign>0?0x9ffcc0:0xff624f,sign*2.878,-.09,-.23,.082,.136,.276)
  }
  cyl(alloy,0,.27,4.298,.193,5.59,Q(1.445),.718,14)
  box(alloy,0,1.22,6.788,.21,2.34,.73,Q(.37),.065)
  box(brass,0,2.14,7.138,.22,.173,.74,Q(.37))
  box(light,0,.52,5.64,2.68,.083,.64,Q(.16))
  cyl(tyre,0,1.383,.34,.158,.945);cyl(light,0,1.88,.34,.4,.174)
  ell(gun,0,-.633,-2.188,.45,.425,.434)
  const heli=finish(scene)
  for(let j=0;j<4;j++){
    const a=j*pi/2
    box(gun,3.31*Math.cos(a),0,3.31*Math.sin(a),6.52,.037,.218,Q(0,-a))
    box(brass,6.31*Math.cos(a),.022,6.31*Math.sin(a),.263,.032,.22,Q(0,-a))
  }
  const rotor=finish(heli);rotor.position.set(0,1.965,.34)
  const blur=new T.Mesh(new T.RingGeometry(.41,6.58,64),new T.MeshBasicMaterial({color:0xbcc5bc,side:T.DoubleSide,transparent:true,opacity:.073,depthWrite:false}))
  blur.rotation.x=pi*.5;rotor.add(blur)
  for(let i=0;i<3;i++){
    const a=i*pi*2/3
    box(tyre,0,.59*Math.cos(a),.59*Math.sin(a),.042,1.23,.128,Q(a))
  }
  const fan=finish(heli);fan.position.set(.21,1.49,6.91)
  // A separate foreground layer has a near plane of 12 mm.
  function cockpit(){
    const x=.62
    for(const j of [-1,1]){
      rod(gun,j*x,-.49,-.817,j*.789,.54,-.771,.033)
      rod(light,j*(x+.045),-.49,-.817,j*.826,.54,-.771,.022)
    }
    box(gun,0,-.48,-.804,1.94,.267,.422,Q(.17),.04)
    box(tyre,0,-.43,-.762,.797,.31,.29,Q(-.169),.04)
    for(const j of [-1,1]){
      for(let k=0;k<3;k++)box(k===1?brass:alloy,j*(.303+.029*k),-.318,-.656,.02,.022,.048)
      cyl(gun,j*.248,-.345,-.658,.046,.08,front)
      cyl(trim,j*.248,-.345,-.61,.036,.013,front)
    }
    return finish(weapon.scene)
  }
  const pit=cockpit()
  const display=paint(512,128,g=>{g.fillStyle='#061b1c';g.fillRect(0,0,512,128)})
  const gauge=new T.Mesh(new T.PlaneGeometry(.333,.083),new T.MeshBasicMaterial({map:display}))
  gauge.position.set(0,-.313,-.604)
  for(const m of [pit,gauge])m.position.y+=.087;weapon.scene.add(gauge)
  return {heli,rotor,fan,pit,gauge,display}
}
export class Motorpool{
  constructor(scene,weapon,mats,sound,notice){
    this.build=()=>machines(scene,weapon,mats)
    this.sound=sound;this.notice=notice
  }
  reset(s){
    if(this.model)for(const k of ['heli','pit','gauge'])this.model[k].visible=false
    this.lift=this.thrust=this.steer=this.hum=this.auto=this.speed=this.roll=this.bank=0
    this.chase=this.land=this.boundary=false;this.reading=''
    s.vehicle='';s.pilot=null
  }
  enter(s,yaw){
    if(s.vehicle){this.notice('已在驾驶直升机 · X 自动降落');return false}
    if(s.riding){this.notice('请按 X 下车后再呼叫直升机');return false}
    const p=s.player.translation()
    if(!s.permitted(p)||onWater(p)){this.notice('请在校园内空地呼叫直升机');return false}
    if(s.aim(p,up,6)){this.notice('上方有遮挡 · 请到开阔处');return false}
    this.model??=this.build();this.reset(s)
    s.pilot=this;s.vehicle='heli';s.vel.set(0,0,0)
    this.yaw=yaw;this.chase=true
    this.auto=p.y+14
    this.notice(this.touch?'自动起飞 · 长按升降键控制高度':s.level.free?'自动起飞 · 左键发射火箭弹 · 4 切换对地导弹':'自动起飞 · 机载火箭弹按发计费 · 注意保护邻楼',3)
    return true
  }
  initialPitch(s){
    if(s.level.free)return -.196
    const p=s.player.translation(),[x,z]=s.level.focus
    const dy=s.level.look-this.auto-1.11,dist=Math.hypot(x-p.x,z-p.z)
    const aim=Math.atan2(dy,dist),range=Math.max(1,Math.hypot(dy,dist))
    let pitch=aim
    for(let i=0;i<3;i++)pitch=aim-Math.asin(Math.min(.65,chaseLift(Math.sin(pitch))/range))
    return clamp(pitch,-1.19,-.06)
  }
  leave(s){
    if(onWater(s.player.translation())){this.auto=0;this.land=false;this.notice('请飞回陆地降落');return false}
    if(!s.grounded){
      this.land=!this.land;this.auto=0
      this.notice(this.land?(this.touch?'自动降落中 · 可在载具中取消':'自动降落中 · X 取消'):'已取消降落')
      return false
    }
    this.reset(s);s.vel.set(0,0,0);this.notice('已返回步行')
    return true
  }
  inputs(yaw,forward,side,rise){
    this.yaw=yaw;this.thrust=forward;this.steer=side;this.lift=rise
    if(rise){this.auto=0;this.land=false}
  }
  move(s,dt){
    const p=V().copy(s.player.translation())
    const target=nose(this.yaw).multiplyScalar(this.thrust*32)
    target.addScaledVector(nose(this.yaw-pi/2),this.steer*19).clampLength(0,34)
    if(this.auto&&p.y>=this.auto-.15)this.auto=0
    if(this.land&&onWater(p)){
      this.land=false;s.vel.y=2;this.notice('请飞回陆地降落')
    }
    target.y=this.auto?clamp((this.auto-p.y)*2.15,0,13):this.land?-10:this.lift*16
    s.vel.lerp(target,1-Math.exp(-dt*3.42))
    if(p.y>108&&s.vel.y>0)s.vel.y=Math.max(0,Math.min(s.vel.y,(113-p.y)*2))
    const v=s.vel.clone().multiplyScalar(dt)
    const travel=V(v.x,0,v.z)
    if(travel.lengthSq()>.000001){
      const length=travel.length(),axis=travel.normalize(),clearance=1.24
      for(const lateral of [-1,0,1]){
        const o=p.clone().add(V(axis.z*lateral*.94,0,-axis.x*lateral*.94))
        const h=s.aim(o,axis,clearance+length)
        if(!h||h.normal.y>.52)continue
        const scale=clamp((h.timeOfImpact-clearance)/length)
        v.x*=scale;v.z*=scale
      }
    }
    s.controller.computeColliderMovement(s.capsule,v)
    const shift=s.controller.computedMovement()
    const to=p.clone().add(shift)
    if(!s.permitted(to)){
      to.x=p.x;to.z=p.z;s.vel.x=s.vel.z=0
      if(!this.boundary)this.notice('已到作业区边界')
      this.boundary=true
    }else this.boundary=false
    s.grounded=s.controller.computedGrounded()
    if(s.grounded&&s.vel.y<0||s.vel.y>0&&shift.y<v.y*.61)s.vel.y=0
    to.y=Math.max(to.y,s.site.minHeight?.(to.x,to.z)??.9)
    this.speed=3.6*Math.hypot(to.x-p.x,to.z-p.z)/dt
    s.player.setNextKinematicTranslation(to)
    if(this.land&&s.grounded)this.leave(s)
  }
  // A chase camera sits above the airframe. Use its centre ray to converge
  // the two pods on the same target as the first-person sight.
  aim(s,eye,dir){
    const origin=V().copy(s.player.translation()).addScaledVector(up,.06)
    const barrel=origin.clone().addScaledVector(nose(this.yaw-pi/2),s.shots%2?1.68:-1.68)
    barrel.addScaledVector(nose(this.yaw),1.36);barrel.y+=.29
    const sweep=barrel.clone().sub(origin)
    if(s.aim(origin,sweep.clone().normalize(),sweep.length()))barrel.copy(origin)
    const focus=s.aim(eye,dir,212)
    const dest=eye.clone().addScaledVector(dir,focus?.timeOfImpact??155)
    return [origin,dest.sub(origin).normalize(),barrel]
  }
  display(s,cam,yaw,zoom,dt){
    const {heli,rotor,fan,pit,gauge,display}=this.model
    const third=this.chase&&zoom<.35
    const p=V().copy(s.player.translation())
    heli.visible=third;pit.visible=!third&&zoom<.62
    gauge.visible=pit.visible&&!this.chase&&innerWidth>=965&&innerHeight>=530
    const n=Math.round(this.speed)
    const height=Math.max(0,Math.round(p.y-(s.site.spawnY?.(p.x,p.z)??.9)))
    const label=(this.land?'降落中':this.auto?'起飞中':'直升机')+'  '+height+' m  '+n+' km/h'
    if(this.reading!==label){
      this.reading=label;$('speed').textContent=label
      const g=display.image.getContext('2d')
      g.fillStyle='#0c2122';g.fillRect(0,0,512,128)
      g.strokeStyle='#427771';g.lineWidth=3;g.strokeRect(4,4,504,120)
      g.fillStyle='#8dbdb8';g.font='bold 28px Consolas';g.fillText('AIRSPEED',27,42);g.fillText('ALTITUDE',282,42)
      g.fillStyle='#90f5bf';g.font='bold 49px Consolas';g.fillText(n+' KM/H',25,101);g.fillText(height+' M',280,101)
      display.needsUpdate=true
    }
    const ease=1-Math.exp(-dt*5)
    this.bank+=(-.12*this.thrust-this.bank)*ease
    this.roll+=(-.16*this.steer-this.roll)*ease
    heli.position.copy(p);heli.position.y+=.89
    heli.rotation.set(this.bank,yaw,this.roll-.014*Math.sin(s.time*3),'YXZ')
    rotor.rotation.y=s.time*29;fan.rotation.x=-s.time*43
    cam.position.copy(p);cam.position.y+=1.11
    if(third){
      // Keep the rotor below the reticle even when looking straight down.
      const offset=cam.getWorldDirection(V()),sine=offset.y
      offset.multiplyScalar(-15.95-7.8*Math.abs(sine))
      offset.addScaledVector(up.clone().applyQuaternion(cam.quaternion),chaseLift(sine))
      const ray=offset.clone().normalize()
      const obstacle=s.aim(cam.position,ray,offset.length()+.16)
      if(obstacle)offset.setLength(Math.max(0,obstacle.timeOfImpact-.28))
      cam.position.add(offset)
      if(offset.length()<7.6)heli.visible=false
    }
    if(s.time>this.hum){
      this.hum=s.time+.087
      this.sound.play(120,48,.055,.18,0,false)
      this.sound.play(548,87,.075,.19)
    }
  }
}
