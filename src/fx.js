import * as T from 'three'
import {V,Q,paint,clamp,rnd,seeded} from './graphics.js'
import {Fires} from './fire.js'
import {skyEffects} from './strike.js'
import {volume} from './volume.js'
const up=V(0,1,0),tmp=V(),m=new T.Matrix4()
function smokeMap(){
  const R=seeded(97)
  const a=Float32Array.from({length:65536},()=>R())
  const lerp=T.MathUtils.lerp,n=(x,y)=>a[(x&255)+(y&255)*256]
  function noise(x,y){
    const i=Math.floor(x),j=Math.floor(y)
    x-=i;y-=j;x*=x*(3-2*x);y*=y*(3-2*y)
    return lerp(lerp(n(i,j),n(i+1,j),x),lerp(n(i,j+1),n(i+1,j+1),x),y)
  }
  return paint(256,256,c=>{
    const out=c.createImageData(256,256)
    for(let y=0;y<256;y++)for(let x=0;x<256;x++){
      let val=0,amp=.58
      for(let f=1;f<=32;f*=2){val+=amp*noise(x*f/53,y*f/53);amp*=.56}
      const d=Math.hypot(x-128,y-128)/128,shade=clamp(.95+val*.4-y/490)
      out.data.set([shade*255,shade*255,shade*255,clamp((val-d*.76+.11)*1.5)*clamp(6*(1-d))*245],(x+y*256)*4)
    }
    c.putImageData(out,0,0)
  })
}
function cloudSystem(scene,map,additive){
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
  const data=new T.InstancedBufferAttribute(new Float32Array(512*4),4),tint=data.clone(),spin=new T.InstancedBufferAttribute(new Float32Array(512),1)
  const stretch=new T.InstancedBufferAttribute(new Float32Array(512),1)
  g.setAttribute('billboard',data);g.setAttribute('rgba',tint);g.setAttribute('angle',spin);g.setAttribute('stretch',stretch)
  g.instanceCount=0
  const mat=new T.ShaderMaterial({
    uniforms:{map:{value:map}},transparent:true,depthWrite:false,blending:additive?T.AdditiveBlending:T.NormalBlending,
    vertexShader:`attribute vec4 billboard,rgba;attribute float angle,stretch;varying vec4 v;varying vec2 st;
      void main(){v=rgba;st=uv;vec4 p=modelViewMatrix*vec4(billboard.xyz,1.);
      float c=cos(angle),s=sin(angle);
      p.xy+=mat2(c,s,-s,c)*(position.xy*vec2(1.,stretch))*billboard.w;
      gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec2 st;varying vec4 v;uniform sampler2D map;
      void main(){ gl_FragColor=texture2D(map,st)*v;
      #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;mesh.renderOrder=additive?6:5;scene.add(mesh)
  const list=[]
  return {
    add(p,v,color,start,end,life,opacity,surface=null){
      if(list.length>=500)list.shift()
      list.push({p:p.clone(),v,c:new T.Color(color),start,end,life,opacity,t:0,surface,
        a:surface?rnd(-.13,.13):rnd(0,6.28),spin:surface?rnd(-.085,.085):rnd(-.43,.43)})
    },
    reset(){list.length=0;g.instanceCount=0},
    tick(dt,eye,groundAt){
      let n=0
      for(let i=list.length-1;i>=0;i--){
        const a=list[i],f=(a.t+=dt)/a.life
        if(f>=1){list.splice(i,1);continue}
        a.p.addScaledVector(a.v,dt);a.v.multiplyScalar(Math.exp(-dt*(a.surface?2.19:1.64)));a.v.y+=dt*(additive?4:.52)
        if(a.surface){
          const y=a.surface.follow&&groundAt?groundAt(a.p.x,a.p.z):a.surface.floor
          const lift=(a.start+(a.end-a.start)*f)*(.085+.11*f)
          a.p.y=lerp(a.p.y,Math.max(y+.045,y+lift),clamp(dt*9.4))
        }else if(a.p.y<.16)a.v.y=Math.abs(a.v.y)*.17
        a.depth=eye.distanceToSquared(a.p)
      }
      if(!additive)list.sort((a,b)=>b.depth-a.depth)
      for(const a of list){
        const f=a.t/a.life,c=a.c
        data.setXYZW(n,a.p.x,a.p.y,a.p.z,lerp(a.start,a.end,1-(1-f)**2))
        tint.setXYZW(n,c.r,c.g,c.b,a.opacity*clamp((1-f)*1.52)*clamp(Math.sqrt(a.depth)*.6))
        stretch.setX(n,a.surface?lerp(.29,.674,Math.sqrt(f)):1)
        spin.setX(n++,a.a+a.t*a.spin)
      }
      g.instanceCount=n;stretch.needsUpdate=data.needsUpdate=tint.needsUpdate=spin.needsUpdate=true
    }
  }
}
const lerp=T.MathUtils.lerp
export class Effects {
  constructor(scene,sound){
    this.scene=scene;this.sound=sound;this.eye=V();this.volume=volume(scene);this.second=volume(scene)
    this.blastAt=V();this.shock=5
    const map=smokeMap()
    this.cloud=cloudSystem(scene,map,false);this.fire=cloudSystem(scene,map,true)
    this.fires=new Fires(scene)
    this.light=new T.PointLight(0xff9b32,0,14,1.6);scene.add(this.light)
    this.stones=new T.InstancedMesh(new T.DodecahedronGeometry(.68,0),new T.MeshLambertMaterial(),1500)
    this.stones.frustumCulled=false
    this.sparks=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),500);this.sparks.frustumCulled=false
    scene.add(this.stones,this.sparks)
    const tail=paint(128,128,c=>{
      const g=c.createRadialGradient(64,64,0,64,64,64)
      g.addColorStop(0,'white');g.addColorStop(.14,'#ffe5aa');g.addColorStop(.47,'#ff781b77');g.addColorStop(1,'#ff5d0000')
      c.fillStyle=g;c.fillRect(0,0,128,128)
    })
    // Three seconds of flight at 60 Hz, plus spare slots for manual clicks.
    // The casing and camera-facing exhaust share the same transform buffer.
    const casing=this.casings=new T.InstancedMesh(new T.CylinderGeometry(.078,.085,.55,10),new T.MeshStandardMaterial({color:0x474a39}),256)
    const ember=this.embers=new T.InstancedMesh(new T.PlaneGeometry(1.2,1.2),new T.ShaderMaterial({
      uniforms:{map:{value:tail}},blending:T.AdditiveBlending,transparent:true,depthWrite:false,
      vertexShader:`varying vec2 st;
        void main(){
          st=uv;
          vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,-.31,0.,1.);
          p.xy+=position.xy;
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader:`uniform sampler2D map; varying vec2 st;
        void main(){gl_FragColor=texture2D(map,st);
          #include <colorspace_fragment>
        }`
    }),256)
    ember.instanceMatrix=casing.instanceMatrix
    casing.instanceMatrix.setUsage(T.DynamicDrawUsage)
    casing.frustumCulled=ember.frustumCulled=false
    scene.add(casing,ember)
    this.beam=new T.Mesh(new T.CylinderGeometry(.018,.008,1,10),new T.MeshBasicMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
    this.scene.add(this.beam)
    this.flying=new Set();this.sky=skyEffects(this);this.reset()
  }
  reset(){
    this.beam.visible=false;this.beamLife=0;this.punch=0;this.knock=null
    this.sky.reset();this.fires.reset()
    this.volume.reset();this.second.reset();this.shock=5;this.cloud.reset();this.fire.reset()
    for(const mesh of this.flying)this.scene.remove(mesh)
    this.flying.clear();this.casings.count=this.embers.count=0
    this.bits=[];this.stones.count=this.sparks.count=0
    this.shake=this.flash=this.mark=this.light.intensity=0
  }
  tool(id,muzzle,p,hit,force,material='stone',normal=up){
    if(hit)this.mark=.24
    if(id!==2){
      this.knock=null
      if(!hit)return
      const heavy=id===3,glass=material==='glass',metal=material==='metal',wood=material==='wood'
      const hard=glass?.49:wood?.79:metal?1.04:1
      const amp=(heavy?1.34:.76)*hard*Math.sqrt(force)
      this.knock={age:0,fresh:true,amp,material,stop:clamp((heavy?.069:.038)*hard*Math.sqrt(force),.018,.089)}
      this.sound.hammer(material,heavy,force)
      // A fast cone of shards follows the surface normal, with grit and
      // shorter hot streaks at the steel face. No impact response on a miss.
      const n=V().copy(normal||up).normalize(),point=p.clone().addScaledVector(n,.034)
      this.bitsAt(point,Math.round((heavy?59:29)*force),heavy?.86:.59,.78*amp,glass,false,n)
      if(!wood&&!glass)this.bitsAt(point,Math.round((metal?38:11)*amp),.46,.85*amp,false,true,n)
      if(!glass){
        for(let j=0;j<(heavy?9:5);j++){
          const dir=V(rnd(-1,1),rnd(-.37,1.1),rnd(-1,1)).addScaledVector(n,.76).normalize()
          this.cloud.add(point,dir.multiplyScalar(rnd(1.3,6.8)*amp),wood?0xb68455:0xcbbda6,.1,rnd(.68,1.73)*amp,rnd(.23,.68),rnd(.44,.8))
        }
      }
      this.shake=Math.max(this.shake,.008*amp)
      this.flash=(metal?.139:.063)*amp
      return
    }
    const v=p.clone().sub(muzzle)
    this.beam.position.copy(muzzle).lerp(p,.5);this.beam.scale.set(1,v.length(),1)
    this.beam.quaternion.setFromUnitVectors(up,v.normalize())
    this.beam.material.color.setHex(0x53fff9);this.beamLife=.23;this.beam.visible=true
    if(this.sound.audible('nextHook',.115)){
      this.sound.play(174,970,.21,.35,0,false);this.sound.play(2840,380,.41,.42)
    }
    if(hit)this.bitsAt(p,18,.48,.5,false,true)
  }
  launch(p,v){
    this.sound.shot()
    const dense=this.busy||this.casings.count>3
    this.shake=Math.max(this.shake,dense?.009:.014);this.flash=Math.max(this.flash,dense?.045:.14)
    this.fire.add(p,V(),0xffb237,.39,.93,.082,dense?.26:.93)
    for(let j=0;j<(dense?1:8);j++)this.cloud.add(p,V(rnd(-1.3,1.1),rnd(-.9,.6),rnd(-.4,.6)),0xcac7be,.11,.78,rnd(.27,.66),.33)
    return {position:p.clone(),quaternion:Q().setFromUnitVectors(up,tmp.copy(v).normalize())}
  }
  presentRockets(rockets){
    const count=Math.min(rockets.length,this.casings.instanceMatrix.count)
    this.casings.count=this.embers.count=count
    for(let i=0;i<count;i++){
      const {position,quaternion}=rockets[rockets.length-i-1].mesh
      this.casings.setMatrixAt(i,m.compose(position,quaternion,tmp.setScalar(1)))
    }
    if(count)this.casings.instanceMatrix.needsUpdate=true
  }
  end(mesh){if(this.flying.delete(mesh))this.scene.remove(mesh)}
  trail(p){
    this.cloud.add(p,V(rnd(-.37,.37),.34,rnd(-.34,.34)),0xeee6d9,.31,rnd(.53,.89),rnd(.28,.82),.55)
    this.fire.add(p,V(),0xff8824,.21,.48,.073,.56)
  }
  bitsAt(p,count,scale,speed=1,glass=false,spark=false,outward=null){
    const floor=this.groundAt?.(p.x,p.z)??0
    for(let i=0;i<count;i++){
      const s=rnd(.03,.205)*scale
      const v=V(rnd(-1,1),rnd(-.6,1.09),rnd(-1,1)).normalize().multiplyScalar(rnd(2,14)*speed)
      if(outward){
        const normal=v.dot(outward)
        v.addScaledVector(outward,Math.max(.46,Math.abs(normal)*.47)-normal)
      }
      const col=glass?(rnd()<.47?0x92acb6:0xe1f6ff):spark?(rnd()<.4?0xffffac:0xffb427):[0xb67756,0x682f19,0x827467,0x504c43,0xb6afa4][i%5]
      this.bits.push({p:p.clone(),v,s,t:0,life:spark?rnd(.21,.99):rnd(1.62,4.28),col:new T.Color(col),spark,glass,floor,check:i%9,
        size:spark?V(.016,rnd(.074,.36),.016):V(s,s*rnd(.62,1.6),glass?.014:s*.72),q:Q(rnd(),rnd(),rnd()),spin:V(rnd(-9,9),rnd(-9,9),rnd(-9,9))})
    }
    const budget=this.busy?870:1400
    if(this.bits.length>budget)this.bits.splice(0,this.bits.length-budget)
  }
  glass(p,q){
    const time=performance.now()
    if(!this.lastGlass||time-this.lastGlass>280){this.sound.glass();this.lastGlass=time}
    for(let i=0;i<(this.busy?2:6);i++)this.bitsAt(p.clone().add(V(rnd(-1,1),rnd(-.7,.7),0).applyQuaternion(q)),4,1,.43,true)
  }
  dust(p,count,spread,scale=1){
    for(let i=0;i<count;i++){
      const v=V(rnd(-1,1),rnd(-.3,.85),rnd(-1,1)).multiplyScalar(rnd(.2,1)*spread)
      this.cloud.add(p.clone().addScaledVector(v,.088),v,[0x8f867a,0xbbb3a5,0x605b56,0xc6c3b5][i%4],rnd(.5,1.9)*scale,rnd(2.5,5.6)*scale,rnd(1.5,3.63),rnd(.36,.83))
    }
  }
  groundDust(p,floor,force=1,clay=false){
    if(this.eye.distanceToSquared(p)>170*170)return
    const follow=Math.abs(floor-(this.groundAt?.(p.x,p.z)??0))<.34
    const count=this.busy?3:force<.65?4:7,angle=rnd(0,6.28)
    const tones=clay?[0xb98f73,0x98684c,0xceb19b]:[0xb4a58f,0x8c8174,0xcfc5b1]
    for(let i=0;i<count;i++){
      const a=angle+(i+rnd(-.21,.23))*6.283/count,k=force*rnd(6.46,12.6)
      const v=V(Math.cos(a)*k,rnd(.24,1.29),Math.sin(a)*k)
      const o=p.clone().setY(floor+.105).addScaledVector(v,.038)
      this.cloud.add(o,v,tones[i%3],.69*force,rnd(3.77,6.41)*force,rnd(1.063,2.517),
        rnd(.38,.68),{floor,follow})
    }
  }
  ignite(...args){this.fires.ignite(...args)}
  blast(p,n,mass,heavy,major=false,roomFloor){
    const inside=roomFloor!=null&&this.eye.distanceToSquared(p)<118
    const k=(major?3.35:heavy?1.58:1)*(inside?.84:1)
    ;(this.shock===0?this.second:this.volume).blast(p,n,k)
    this.blastAt.copy(p);this.shock=0
    this.mark=mass>.01?.23:0
    const strength=clamp(31/(this.eye.distanceTo(p)+2),.27,1.39)
    this.shake=(major?.069:.041)*strength;this.flash=(major?.32:.19)*strength;this.sound.blast(strength)
    const o=p.clone().addScaledVector(n,.67)
    const floor=roomFloor??this.groundAt?.(p.x,p.z)??0
    if(p.y-floor<3.72*k)this.groundDust(o,floor,k*(inside?.89:1.295))
    this.light.position.copy(o);this.light.intensity=(inside?454:960)*k
    this.dust(o,Math.ceil((this.busy?13:25)*k),14*k,k)
    if(inside)this.sound.roomEcho?.(strength)
    for(let i=0;i<(this.busy?8:14)*k;i++){
      const v=V(rnd(-1,1),rnd(-.73,1),rnd(-1,1)).normalize().multiplyScalar(rnd(8,23))
      v.addScaledVector(n,2.9)
      this.fire.add(o.clone().addScaledVector(v,.036),v.clone(),i<7?0xff6411:0xffc558,rnd(.2,.81),rnd(.96,2.2),rnd(.13,.39),.88)
      for(let k=1;k<=7;k++){
        const f=k/7
        this.cloud.add(o.clone().addScaledVector(v,.034*f),v.clone().multiplyScalar(f),i%2?0x7d6958:0x534e47,.11+.19*f,.68+f*.99,rnd(.59,1.66),.81)
      }
    }
    this.bitsAt(o,(inside?55:this.busy?81:151)*k,inside?.6:1.11,1.33*k);this.bitsAt(o,(this.busy?57:106)*k,1,1.93*k,false,true)
  }
  collapse(p){
    const distance=this.eye.distanceTo(p)
    if(distance>145)return
    this.dust(p,5,5,.79)
    this.sound.fall(.29*clamp(21/(distance+3)))
  }
  impact(p,power=.65){
    const distance=this.eye.distanceTo(p)
    if(distance>145)return
    this.dust(p,this.busy?4:7,6,.89);this.bitsAt(p,11,.61,.63)
    const gain=power*clamp(26/(distance+4))
    this.sound.fall(.62*gain)
    this.shake=Math.max(this.shake,.0052*gain)
  }
  tick(dt,eye){
    this.sky.tick(dt)
    if(this.beam.visible){
      this.beamLife-=dt;this.beam.visible=this.beamLife>0
      this.beam.material.opacity=clamp(this.beamLife/.21)
    }
    if(this.knock){
      if(this.knock.fresh)this.knock.fresh=false
      else if((this.knock.age+=dt)>.43)this.knock=null
    }
    this.punch*=Math.exp(-dt*20)
    this.eye.copy(eye);this.volume.tick(dt,eye,this.busy);this.second.tick(dt,eye,this.busy);this.shock+=dt
    this.shake*=Math.exp(-dt*8);this.flash*=Math.exp(-dt*15);this.mark=Math.max(0,this.mark-dt)
    this.light.intensity*=Math.exp(-dt*7.8)
    if(this.light.intensity<.15)this.light.intensity=0
    this.fires.tick(dt,eye,this)
    this.cloud.tick(dt,eye,this.groundAt);this.fire.tick(dt,eye)
    this.stones.count=this.sparks.count=0
    for(let i=this.bits.length-1;i>=0;i--){
      const a=this.bits[i],f=(a.t+=dt)/a.life
      if(f>=1){this.bits.splice(i,1);continue}
      a.v.y-=9.81*dt;a.p.addScaledVector(a.v,dt)
      if(--a.check<=0){a.check=9;a.floor=this.groundAt?.(a.p.x,a.p.z)??0}
      if(a.p.y<a.floor+.032){a.p.y=a.floor+.032;a.v.y=Math.abs(a.v.y)*.31;a.v.multiplyScalar(.7);a.spin.multiplyScalar(.57)}
      if(a.spark)a.q.setFromUnitVectors(up,tmp.copy(a.v).normalize())
      else a.q.multiply(Q(a.spin.x*dt,a.spin.y*dt,a.spin.z*dt))
      const mesh=a.spark?this.sparks:this.stones
      if(mesh.count>=mesh.instanceMatrix.count)continue
      m.compose(a.p,a.q,tmp.copy(a.size).multiplyScalar(clamp(4-4*f)));mesh.setMatrixAt(mesh.count,m);mesh.setColorAt(mesh.count++,a.col)
    }
    for(let mesh of [this.stones,this.sparks])if(mesh.count)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
  }
}
