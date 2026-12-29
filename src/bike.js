import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {V,Q,clamp,paint} from './graphics.js'
import {scooterWake,onWater} from './scooter-water.js'
const pi=Math.PI
const topSpeed=120/3.6
// Reduce the parked vehicle and the independent cockpit to a handful of
// material batches. Keep the emissive display and the rider's arm separate.
function assemble(group){
  const materials=new Map()
  for(const mesh of [...group.children]){
    if(!mesh.isMesh)continue
    if(!materials.has(mesh.material))materials.set(mesh.material,[])
    materials.get(mesh.material).push(mesh)
  }
  for(const [m,list] of materials){
    if(list.length<2)continue
    const shapes=list.map(o=>{
      o.updateMatrix()
      group.remove(o)
      const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry
      return g.applyMatrix4(o.matrix)
    })
    const batch=new T.Mesh(mergeGeometries(shapes),m)
    batch.castShadow=batch.receiveShadow=true
    group.add(batch)
  }
}
export class Bike{
  constructor(scene,weapon,sound,mats){
    this.audio=sound
    this.wake=scooterWake(scene);this.camera=weapon.camera
    const chassis=this.parked=new T.Group(),bars=this.bars=new T.Group()
    const dark=0x1b282a,green=0x247467,chrome=0xc1c7bf,brass=0xbbae8e
    const paints=new Map()
    const part=(p,g,c,x,y,z,q=Q())=>{
      if(!c.isMaterial&&!paints.has(c))paints.set(c,new T.MeshStandardMaterial({
        color:c,metalness:c===chrome?.81:c===brass?.57:.18,roughness:c===green?.26:c===chrome?.25:.55,
        envMap:mats.clouds,envMapIntensity:c===green?.76:.44
      }))
      const mesh=new T.Mesh(g,c.isMaterial?c:paints.get(c))
      mesh.castShadow=mesh.receiveShadow=true
      p.add(mesh);mesh.position.set(x,y,z);mesh.quaternion.copy(q)
      return mesh
    }
    const box=(p,c,x,y,z,w,h,d,r=.01,q=Q())=>part(p,new RoundedBoxGeometry(w,h,d,2,r),c,x,y,z,q)
    const rod=(p,c,a,b,r=.018)=>part(p,new T.CylinderGeometry(r,r,a.distanceTo(b),14),c,...a.clone().lerp(b,.5).toArray(),new T.Quaternion().setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize()))
    for(const i of [-1,1]){
      const z=i*.608
      part(chassis,new T.TorusGeometry(.184,.051,12,40),0x161b1d,0,.235,z,Q(0,pi/2))
      rod(chassis,chrome,V(-.061,.235,z),V(.061,.235,z),.147)
      rod(chassis,dark,V(-.072,.235,z),V(.072,.235,z),.095)
      for(let k=0;k<6;k++){
        const a=k*pi/3
        rod(chassis,0x444849,V(-.065,.235+.11*Math.sin(a),z+.11*Math.cos(a)),V(.065,.235+.11*Math.sin(a),z+.11*Math.cos(a)),.023)
      }
      for(const u of [-1,1])rod(chassis,chrome,V(u*.08,.235,z),V(u*.08,.63,z-i*.14),.024)
      for(const u of [-1,1]){
        part(chassis,new T.TorusGeometry(.163,.011,8,32),dark,.055*u,.235,z,Q(0,pi/2))
        rod(chassis,dark,V(.08*u,.258,z),V(.08*u,.428,z-i*.061),.036)
        rod(chassis,chrome,V(.07*u,.235,z),V(.096*u,.235,z),.036)
      }
    }
    box(chassis,dark,0,.222,.02,.385,.145,1.12,.03)
    box(chassis,green,0,.46,.469,.402,.45,.64,.099)
    box(chassis,green,0,.568,-.48,.425,.723,.19,.073,Q(.249))
    box(chassis,dark,0,.741,.41,.45,.166,.76,.078)
    box(chassis,0x33332e,0,.78,.406,.458,.11,.757,.047)
    box(chassis,brass,0,.736,.403,.459,.017,.763,.008)
    for(const i of [-1,1]){
      rod(chassis,chrome,V(i*.188,.67,.785),V(i*.188,.802,.837),.017)
      rod(chassis,chrome,V(i*.19,.80,.84),V(i*.19,.762,.645),.016)
      box(chassis,dark,i*.199,.383,.408,.019,.145,.398,.009)
      for(let j=0;j<5;j++)box(chassis,0x49635a,i*.211,.385,.29+j*.052,.015,.111,.025,.005,Q(.32))
      box(chassis,brass,i*.21,.547,.465,.012,.015,.417,.006)
      box(chassis,0xe69a3a,i*.146,.655,.786,.076,.055,.064,.012)
      rod(chassis,dark,V(.17*i,.135,.201),V(.19*i,.037,.329),.011)
      rod(chassis,dark,V(.189*i,.037,.329),V(.2*i,.037,.399),.014)
    }
    rod(chassis,chrome,V(-.19,.8,.84),V(.19,.8,.84),.017)
    for(let j=0;j<7;j++)box(chassis,0x334041,(j-3)*.044,.295,-.084,.02,.011,.455,.004)
    box(chassis,0xa33322,0,.64,.799,.31,.087,.048)
    box(chassis,0xf4c037,0,.518,.813,.21,.11,.029)
    const plate=new T.MeshBasicMaterial({map:paint(256,118,g=>{
      g.fillStyle='#f2c45c';g.fillRect(0,0,256,118)
      g.fillStyle=g.strokeStyle='#152b2c';g.lineWidth=4;g.strokeRect(4,4,248,110)
      g.font='bold 33px Microsoft YaHei';g.textAlign='center';g.fillText('校 园 通 行',128,39)
      g.font='bold 64px Consolas';g.fillText('D 017',128,98)
    })})
    part(chassis,new T.PlaneGeometry(.207,.108),plate,0,.518,.83)
    box(chassis,green,0,.511,-.607,.193,.116,.484,.048)
    rod(chassis,chrome,V(0,.75,-.48),V(0,1.07,-.39),.045)
    for(let i=0;i<10;i++){
      const x=(i-4.5)*.044
      rod(chassis,dark,V(x,.659,-.89),V(x,.929,-.93),.005)
      rod(chassis,dark,V(x,.659,-.65),V(x,.929,-.612),.005)
    }
    for(const y of [.665,.74,.815,.923])for(const i of [-1,1]){
      rod(chassis,dark,V(i*.203,y,-.916),V(i*.203,y,-.636),.008)
      rod(chassis,dark,V(-.203,y,-.776+.14*i),V(.203,y,-.776+.14*i),.008)
    }
    for(let i of [-1,1])for(let j=1;j<6;j++){
      const z=-.928+j*.05
      rod(chassis,dark,V(i*.197,.659,z),V(i*.207,.927,z),.005)
    }
    for(const side of [-1,1]){
      rod(chassis,dark,V(side*.121,.651,-.409),V(side*.121,.651,-.856),.012)
      rod(chassis,chrome,V(side*.119,.509,-.467),V(side*.119,.651,-.746),.009)
      rod(chassis,dark,V(side*.103,.728,-.445),V(side*.103,.855,-.628),.011)
      rod(chassis,dark,V(side*.079,.653,-.648),V(side*.079,.796,-.628),.009)
    }
    box(chassis,dark,0,.663,-.777,.416,.024,.311)
    box(chassis,green,0,.815,-.932,.224,.107,.026)
    for(let j of [-1,0,1])box(chassis,brass,j*.041,.815,-.948,.019,.072,.009,.003,Q(0,0,-.45))
    const light=new T.MeshBasicMaterial({color:0xfff5ca})
    box(bars,green,0,0,0,.365,.162,.213,.069)
    box(bars,light,0,0,-.096,.224,.107,.056,.023)
    box(bars,chrome,0,0,-.077,.266,.127,.056,.026)
    box(bars,green,0,.027,.069,.309,.163,.15,.044,Q(-.37))
    box(bars,brass,0,.052,.119,.29,.167,.051,.025,Q(-.374))
    box(bars,dark,0,.055,.134,.281,.159,.041,.019,Q(-.374))
    const mirror=new T.MeshStandardMaterial({color:0xc9d4d8,roughness:.07,metalness:.94,envMap:mats.clouds,envMapIntensity:1.08})
    for(const sign of [-1,1]){
      rod(bars,dark,V(0,0,0),V(sign*.416,.016,.032),.024)
      rod(bars,0x111519,V(sign*.248,.016,.032),V(sign*.409,.016,.032),.032)
      for(let j=0;j<12;j++)rod(bars,0x323d3b,V(sign*(.25+j*.013),.016,.032),V(sign*(.254+j*.013),.016,.032),.033)
      rod(bars,chrome,V(sign*.213,.012,.01),V(sign*.4,.016,-.071),.011)
      rod(bars,chrome,V(sign*.23,.007,.01),V(sign*.301,.194,-.102),.008)
      rod(bars,dark,V(sign*.23,.007,.01),V(sign*.252,.065,-.024),.012)
      box(bars,dark,sign*.319,.21,-.102,.154,.084,.029,.018,Q(-.239,-sign*.3))
      box(bars,mirror,sign*.319,.21,-.084,.141,.072,.01,.005,Q(-.239,-sign*.3))
      box(bars,dark,sign*.206,.025,.041,.067,.079,.073,.014)
      box(bars,sign===1?0xc55326:0xa8b2ae,sign*.206,.036,.078,.041,.023,.018,.005)
      box(bars,0x667277,sign*.206,.006,.078,.044,.017,.015,.004)
      for(let k of [-1,1])rod(bars,chrome,V(sign*.129,k*.039+.066,.144-k*.016),V(sign*.129,k*.039+.066,.157-k*.016),.004)
      rod(bars,chrome,V(sign*.417,.016,.032),V(sign*.424,.016,.032),.026)
      rod(bars,dark,V(.153*sign,-.013,.036),V(.062*sign,-.138,.026),.006)
    }
    const display=this.display=paint(384,192,()=>{})
    this.screen=part(bars,new T.PlaneGeometry(.235,.1175),new T.MeshBasicMaterial({map:display,toneMapped:false}),0,.064,.157,Q(-.374))
    this.screen.castShadow=this.screen.receiveShadow=false
    assemble(chassis);assemble(bars)
    const parkedBars=bars.clone();parkedBars.position.set(0,1.065,-.393);chassis.add(parkedBars)
    // A fixed left grip keeps the other half of the cockpit clear for tools.
    const glove=0x333733,patch=0x535652
    rod(bars,0x505d57,V(-.519,-.267,.366),V(-.345,-.01,.103),.076)
    rod(bars,glove,V(-.378,-.042,.16),V(-.344,-.015,.105),.069)
    box(bars,glove,-.337,.027,.074,.138,.105,.121,.044,Q(.28,-.09,.106))
    for(let j=0;j<4;j++){
      const x=-.384+j*.032
      box(bars,glove,x,.061,.012,.036,.049,.096,.017,Q(-.228,.02,-.032*j))
      box(bars,patch,x,.082,.037,.031,.014,.041,.005,Q(-.23))
    }
    box(bars,patch,-.34,.058,.099,.103,.025,.068,.009,Q(.446,.05,.122))
    box(bars,glove,-.273,.021,.071,.05,.057,.102,.024,Q(.12,-.292,.207))
    assemble(bars)
    scene.add(chassis);weapon.scene.add(bars)
    this.meter(0);bars.visible=false
  }
  meter(n,wet=false,reverse=false){
    if(this.last===n&&wet===this.water&&reverse===this.reverse)return
    this.last=n
    this.water=wet;this.reverse=reverse
    const g=this.display.image.getContext('2d')
    g.fillStyle='#0f2026';g.fillRect(0,0,384,192);g.fillStyle='#82fcc8'
    g.textAlign='center';g.lineCap='round'
    const arc=(v,l)=>[156-l*Math.cos(v*pi/120),150-l*Math.sin(v*pi/120)]
    for(let i=0;i<=24;i++){
      g.strokeStyle=i*5>n?'#436069':i>19?'#ffbe66':'#82fdce'
      g.lineWidth=i%4?4:7;g.beginPath();g.moveTo(...arc(i*5,129));g.lineTo(...arc(i*5,i%4?120:113));g.stroke()
      if(i%4===0){
        g.fillStyle='#deece6';g.font='bold 19px Arial'
        const [x,y]=arc(5*i,92);g.fillText(5*i,x,y+6)
      }
    }
    g.lineWidth=6;g.beginPath();g.moveTo(156,150);g.lineTo(...arc(n,107));g.strokeStyle='#ff9b4f';g.stroke()
    g.beginPath();g.arc(156,150,11,0,2*pi);g.fillStyle='#90fedf';g.fill()
    g.fillStyle=reverse?'#f8bc58':'#86ffca';g.font='bold 61px Arial';g.fillText(reverse?'R':'D',338,82)
    g.fillStyle=wet?'#80dcff':'#b1cabc';g.font='bold 29px Microsoft YaHei';g.fillText(wet?'悬浮':'电驱',338,136)
    this.display.needsUpdate=true
  }
  park(s,angle){
    s.vaulting=false
    s.riding=false;s.drive=0;s.steer=0;s.wheelSpeed=0
    this.wake.reset();this.meter(0)
    this.parked.visible=true;this.bars.visible=false
    const pos=V().copy(s.player.translation())
    for(const offset of [1,-1,2.6,-2.6,0]){
      const dir=V(Math.sin(offset),0,-Math.cos(offset)).applyAxisAngle(V(0,1,0),angle)
      if(s.aim(pos,dir,3.7))continue
      const ground=pos.clone().addScaledVector(dir,2.9)
      const hit=s.aim(ground,V(0,-1,0),2.4)
      if(!hit)continue
      ground.y-=hit.timeOfImpact
      this.parked.position.copy(ground)
      const normal=V().copy(hit.normal)
      this.parked.quaternion.setFromUnitVectors(V(0,1,0),normal).multiply(Q(0,angle-.69))
      return
    }
    this.parked.position.copy(pos).setY(pos.y-.9)
    this.parked.rotation.set(0,angle-.69,0)
  }
  toggle(s,angle,notice,touch=false){
    if(s.riding&&onWater(s.player.translation()))return notice('驶回岸边再下车')
    if(s.riding&&s.vaulting)return notice('越过护栏再下车')
    if(s.riding){this.park(s,angle);notice(touch?'已下车':'已停车 · X 骑行');return}
    if(this.parked.position.distanceTo(s.player.translation())>5)return notice(touch?'请靠近电动车，或在载具中召回':'走近电动车，或按 H 召回')
    s.riding=true;s.wheelSpeed=0;s.drive=0;s.steer=0;this.parked.visible=false;this.bars.visible=true
    notice(touch?'上推加速 · 下拉刹车或倒车':'W 加速 · A D 转向 · S 刹车或倒车 · X 下车',2.3)
  }
  update(s,dt,forward,steer){
    const ratio=Math.abs(s.drive)/topSpeed
    const a=forward*s.drive<0?22.6:forward<0?6.9:11.9-4.8*ratio
    s.drive=clamp(s.drive+a*clamp(forward,-1,1)*dt,-5.5,topSpeed)
    if(!forward)s.drive=Math.sign(s.drive)*Math.max(0,Math.abs(s.drive)-(2.4+Math.abs(s.drive)*.36)*dt)
    s.steer+=(clamp(steer,-1,1)-s.steer)*(1-Math.exp(-9*dt))
    return -s.steer*dt*(s.drive<-.8?-1:1)*(2.1-.9*ratio)
  }
  view(s,aspect,zoom=0){
    if(!s.riding)return
    const k=Math.round(Math.min(s.wheelSpeed||0,topSpeed)*3.6)
    const wet=onWater(s.player.translation())
    if(wet&&!this.water&&k>3)this.audio.play(3400,350,.3,.46)
    this.meter(k,wet,s.drive<-.18)
    this.wake.step(s,wet)
    const ratio=k/120,lean=s.steer*(.5+.5*ratio)
    const shake=ratio*(Math.sin(s.time*34.1)*.0019+Math.cos(s.time*22.6)*.0014)
    const focus=zoom*zoom*(3-2*zoom)
    const d=.965,tan=Math.tan(this.camera.fov*pi/360),height=d*tan*2
    const size=clamp(aspect/1.63,.43,1.02)*height
    this.bars.position.set(-.122*height*aspect-.018*lean,-height*(.866-.5+.307*focus)+shake,-d)
    this.bars.rotation.set(.03+shake,-.11*lean,-.088*lean)
    this.bars.scale.setScalar(size)
    if(s.riding&&k>2&&s.time>(this.hum||0)){
      this.hum=s.time+.102
      this.audio.play(91+k*2.1,105+k*2.04,.028,.19,0,false)
      this.audio.play(310+k*7,260,.041+.047*ratio,.22)
      if(wet)this.audio.play(1260+k*13,570,.087+.071*ratio,.29)
    }
  }
}
