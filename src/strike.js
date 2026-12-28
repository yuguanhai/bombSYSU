import * as T from 'three'
import {V,paint,clamp,rnd} from './graphics.js'

// A short-lived visual cue for the free-mode power-up. All launches share
// one set of meshes and textures, even during sustained input.
export function skyEffects(fx){
  const body=new T.Group(),up=V(0,1,0)
  const steel=new T.MeshStandardMaterial({color:0x535f63,metalness:.51,roughness:.47})
  const orange=new T.MeshStandardMaterial({color:0xf48923,roughness:.48})
  const glow=new T.MeshBasicMaterial({color:0xffcd71})
  function part(g,mat,y){
    const mesh=new T.Mesh(g,mat);body.add(mesh);mesh.position.y=y
    return mesh
  }
  part(new T.CylinderGeometry(.58,.56,4.36,16),steel,.15)
  part(new T.ConeGeometry(.56,1.8,16),orange,-2.92).rotation.z=Math.PI
  for(const y of [-1.51,1.74])part(new T.CylinderGeometry(.59,.59,.27,16),orange,y)
  for(let i=0;i<4;i++){
    const angle=i*Math.PI*.5
    const fin=part(new T.BoxGeometry(.096,1.43,1.02),steel,1.85)
    fin.position.x=Math.sin(angle)*.79;fin.position.z=Math.cos(angle)*.79
    fin.rotation.set(-.39,angle,0,'YXZ')
  }
  part(new T.ConeGeometry(.46,6.8,16),glow,5.39)
  const glowTex=paint(128,128,g=>{
    const f=g.createRadialGradient(64,64,0,64,64,64)
    f.addColorStop(0,'white');f.addColorStop(.11,'#fff5b5');f.addColorStop(.29,'#ff85337a');f.addColorStop(1,'#ff490000')
    g.fillStyle=f;g.fillRect(0,0,128,128)
  })
  const halo=new T.Sprite(new T.SpriteMaterial({map:glowTex,blending:T.AdditiveBlending,depthWrite:false}))
  halo.scale.setScalar(10.5);halo.position.y=2.88;body.add(halo)
  const tip=halo.clone();tip.material=halo.material.clone();tip.material.fog=false;tip.position.y=-2;body.add(tip)
  // Circular pressure front on the clicked game surface.
  const ringTex=paint(256,256,g=>{
    const f=g.createRadialGradient(128,128,0,128,128,128)
    for(const [r,c] of [[0,'#faeddc00'],[.67,'#ffeed800'],[.89,'#ffe1a34b'],[.926,'#fff4d285'],[1,'#fff2e000']])f.addColorStop(r,c)
    g.fillStyle=f;g.fillRect(0,0,256,256)
  })
  const waves=Array.from({length:3},()=>{
    const ring=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:ringTex,side:T.DoubleSide,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
    fx.scene.add(ring);ring.visible=false
    return {ring,age:1}
  })
  // Each streak is a single, curved, camera-facing strip. No detached
  // cylinders or separate interpolation for the bright core and its halo.
  const divisions=20,heading=V(),point=V()
  const streaks=Array.from({length:5},()=>{
    const geo=new T.BufferGeometry(),vertices=new Float32Array((divisions+1)*6)
    const uvs=[],indices=[]
    for(let i=0;i<=divisions;i++){
      uvs.push(-1,i/divisions,1,i/divisions)
      const j=i*2
      if(i)indices.push(j-2,j-1,j, j,j-1,j+1)
    }
    const attr=new T.BufferAttribute(vertices,3).setUsage(T.DynamicDrawUsage)
    geo.setAttribute('position',attr);geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
    geo.setIndex(indices)
    const mat=new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
      uniforms:{fade:{value:1}},
      vertexShader:`varying vec2 across;
        void main(){
          across=uv;
          gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`varying vec2 across;
        uniform float fade;
        void main(){
          float x=across.x*across.x;
          float f=1.-across.y;
          vec3 fire=vec3(1.,.19,.027)*.31*exp(-x*5.)+vec3(1.,.49,.084)*.85*exp(-x*47.);
          fire+=vec3(1.,.87,.62)*1.37*exp(-x*334.);
          gl_FragColor=vec4(fire,fade*f*sqrt(f));
        }`
    })
    mat.forceSinglePass=true
    const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=2
    fx.scene.add(mesh)
    return {mesh,attr,fade:mat.uniforms.fade,age:1}
  })
  // An arc with a single vertical plane, measured from the selected spot.
  // Its analytical tangent also drives the body, smoke and the after-image.
  const across=V(),offset=V()
  function sample(c,d,out){
    const a=c.pitch-d*c.bend
    const x=(c.sin-Math.sin(a))/c.bend,y=(Math.cos(a)-c.cos)/c.bend
    return out.copy(c.p).addScaledVector(c.side,x).addScaledVector(up,y)
  }
  function tangent(c,d,out){
    const a=c.pitch-d*c.bend
    return out.copy(c.side).multiplyScalar(Math.cos(a)).addScaledVector(up,Math.sin(a))
  }
  // Ease the final section in screen time to make a close pass readable at
  // 30/60 Hz. The rate and acceleration are continuous through the transition.
  function distance(c,t){
    t=Math.max(0,t)
    const f=clamp(t/.53),mix=.53*f*f*f*(1-.5*f)+Math.max(0,t-.53)
    return c.near*t+(c.speed-c.near)*mix
  }
  function strip(c,d){
    const {mesh,attr,fade}=c.streak
    mesh.visible=true
    fade.value=clamp((c.length-d)*.015)
    const length=clamp(47+d*.2,47,150)
    for(let i=0;i<=divisions;i++){
      const k=i/divisions,t=d+5.3+k*length
      sample(c,t,point);tangent(c,t,heading)
      across.crossVectors(heading,offset.copy(fx.eye).sub(point)).normalize()
      const w=(3.35+.0057*d)*(1-.78*k)
      for(const side of [0,1]){
        offset.copy(point).addScaledVector(across,side?w:-w)
        attr.setXYZ(2*i+side,offset.x,offset.y,offset.z)
      }
    }
    attr.needsUpdate=true
  }
  function present(c,subframe){
    const d=distance(c,c.left-subframe)
    if(d>c.length)return
    const m=c.mesh
    m.visible=true
    sample(c,d+3.82,m.position)
    m.quaternion.setFromUnitVectors(up,tangent(c,d+3.82,heading))
    m.children.at(-1).scale.setScalar(8+d*.045)
    strip(c,d)
  }
  let serial=0,sequence=0
  return {
    present,
    summon(){
      const mesh=body.clone();mesh.visible=false;fx.scene.add(mesh);fx.flying.add(mesh)
      fx.sound.play(904,640,.1,.18,0,false)
      fx.sound.play(1390,1420,.075,.129,.185,false)
      return mesh
    },
    route(c,eye,dir){
      const f=V(dir.x,0,dir.z)
      if(f.lengthSq()<.001)f.set(0,0,-1)
      f.normalize()
      const right=f.clone().cross(up)
      const n=V(c.n.x,0,c.n.z)
      if(n.lengthSq()<.12)n.copy(f).negate()
      n.normalize()
      // The approach stays on the visible side of the wall. Repeated calls
      // keep the same bearing instead of bouncing between left and right.
      if(right.dot(n)<-.16)right.negate()
      c.side=right.multiplyScalar(.82).addScaledVector(n,.53).normalize()
      c.pitch=1.017+(sequence%3)*.021
      c.cos=Math.cos(c.pitch);c.sin=Math.sin(c.pitch)
      c.bend=.000378
      c.mach=[6.3,7.8,6.7,8.4,5.8][sequence%5]
      c.speed=c.mach*343;c.near=clamp(eye.distanceTo(c.p)*1.77,53,345)
      c.length=distance(c,.69)
      c.streak=streaks[sequence++%streaks.length]
      c.streak.age=-1;c.streak.mesh.visible=false
      c.distance=c.length;c.nextPuff=c.length
      c.approach=tangent(c,c.length,V())
      fx.sound.play(580,3950,.56,.47,c.left-.68)
      fx.sound.play(2600,141,.3,.58,c.left-.28)
      fx.sound.play(1460,122,.78,.49,c.left-.18)
    },
    fly(c){
      const d=distance(c,c.left)
      if(d>c.length)return
      present(c,0)
      // Fixed spatial spacing keeps the plume continuous across frame rates.
      while(c.nextPuff>d+4){
        const u=c.nextPuff,k=1+u*.0029
        if(u<655)fx.cloud.add(sample(c,u,V()),V(rnd(-1.3,1.3),rnd(.11,1.55),rnd(-.87,.87)),0xf4eee6,.98*k,4.6*k,rnd(.73,1.35),.46)
        c.nextPuff-=(fx.busy?3.19:1.91)*k
      }
      c.distance=d
    },
    hit(c){
      const {p,n,mesh}=c
      fx.end(mesh)
      fx.sound.play(152,32,1.25,.82,0,false)
      strip(c,0);c.streak.age=0
      for(let j=0;j<9;j++){
        const spot=sample(c,j*Math.max(c.distance,13)/9,V())
        fx.cloud.add(spot,V(0,1,0),0xddd7cd,1.8,5.4,1.13,.61)
        fx.fire.add(spot,V(0,0,0),0xffbf6d,1.1,2.4,.105,.79)
      }
      const r=waves[serial++%waves.length]
      r.ring.visible=true;r.ring.position.copy(p).addScaledVector(n,.49);r.age=0
      r.ring.quaternion.setFromUnitVectors(V(0,0,1),n)
      fx.blast(p,n,100,true,true)
      fx.sound.play(82,18,.95,1.86,.185,false)
      fx.sound.play(733,54,1.95,2.35,.17)
      for(let i=0;i<16;i++){
        const a=i*2.4,v=V(Math.cos(a),rnd(.05,.21),Math.sin(a))
        fx.cloud.add(p,v.multiplyScalar(48),0xb7a58a,2.17,9.1,1.85,.86)
        fx.fire.add(p,v.clone().multiplyScalar(.66),0xff982b,3,6.3,.4,.78)
      }
    },
    tick(dt){
      for(const w of streaks)if(w.mesh.visible&&w.age>=0){
        w.age+=dt;w.fade.value=(1-clamp(w.age/.18))**2
        w.mesh.visible=w.age<.18
      }
      for(const w of waves)if(w.ring.visible){
        const f=clamp((w.age+=dt)/.66)
        w.ring.scale.setScalar(2+62*(1-(1-f)**2))
        w.ring.material.opacity=1-f;w.ring.visible=f<1
      }
    },
    reset(){for(const w of waves)w.ring.visible=false;for(const w of streaks)w.mesh.visible=false}
  }
}
