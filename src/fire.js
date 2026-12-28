import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {V,rnd,clamp} from './graphics.js'

// Three slightly staggered flame fronts per seat of fire, sharing one draw
// and one nearby flicker light. Only smoke enters the general particle pool.
const limit=28
function ribbons(scene){
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
  const base=new T.InstancedBufferAttribute(new Float32Array(limit*12),4)
  const state=new T.InstancedBufferAttribute(new Float32Array(limit*12),4)
  g.setAttribute('seat',base);g.setAttribute('flicker',state);g.instanceCount=0
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      attribute vec4 seat,flicker;
      varying vec2 st;
      varying vec4 variation;
      void main(){
        st=uv;variation=flicker;
        vec3 right=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]);
        right=normalize(right+vec3(.00001,0.,0.));
        vec3 p=seat.xyz+right*position.x*seat.w;
        p.y+=(uv.y-.045)*seat.w*1.59;
        p.x+=seat.w*uv.y*uv.y*.23;
        p.z+=seat.w*uv.y*.08;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      varying vec4 variation;
      float hash(vec2 p){
        vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        float t=variation.x,seed=variation.y,y=st.y;
        float x=(st.x-.5)*2.;
        vec2 flow=vec2(x*2.85+seed,y*3.45-t*3.73);
        float s=noise(flow*.63);
        flow.x+=y*(s-.5)*3.9;
        float roll=noise(flow*1.56+vec2(0,t*.55));
        float crackle=noise(flow*3.61+roll);
        float turb=s*.61+roll*.31+crackle*.08-.5;
        float curl=x+(s-.5)*(.11+y)*.67;
        float body=.75-y-abs(curl)*.71+turb*(.56+y*.91)+.21*(roll-.5);
        float hot=smoothstep(-.04,.62,body);
        float edge=smoothstep(-.145,.106,body)*smoothstep(0.,.115,y)*smoothstep(0.,.09,1.-y);
        edge*=1.-smoothstep(.67,1.,abs(x));
        vec3 flame=mix(vec3(.69,.034,.001),vec3(1.9,.322,.009),smoothstep(.0,.46,hot));
        flame=mix(flame,vec3(2.25,1.21,.22),smoothstep(.45,.92,hot));
        float glow=pow(max(0.,1.-length(vec2(x,y*1.7-.39))),2.);
        gl_FragColor=vec4(flame*(.92+variation.w*.29),min(.995,edge+glow*.56)*variation.z);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(g,material);mesh.frustumCulled=false;mesh.renderOrder=5.2
  scene.add(mesh)
  return {g,base,state}
}
export class Fires{
  constructor(scene){
    this.flame=ribbons(scene);this.list=[]
    this.ray=new R.Ray(V(),V(0,-1,0))
    this.glow=new T.PointLight(0xff670e,0,10,1.72)
    scene.add(this.glow)
    this.reset()
  }
  reset(){
    this.list.length=0;this.sim=null;this.flame.g.instanceCount=0;this.glow.intensity=0
  }
  add(sim,p,size,life,fuel='debris'){
    if(!sim.permitted(p)||p.y< -1.9)return
    this.sim=sim
    const a=this.list.find(a=>a.p.distanceToSquared(p)<.84*size*size)
    if(a){
      a.left=Math.max(a.left,life);a.size=Math.max(a.size,size);a.sample=0
      return
    }
    if(this.list.length>=limit){
      let i=0
      for(let k=1;k<this.list.length;k++)if(this.list[k].left*this.list[k].size<this.list[i].left*this.list[i].size)i=k
      if(this.list[i].left*this.list[i].size>life*size*1.44)return
      this.list.splice(i,1)
    }
    this.list.push({p:p.clone(),size,start:p.y+(fuel==='ledge'?.047:.57),left:life,seed:rnd(0,127),age:0,smoke:0,sample:0,fuel})
  }
  ignite(s,p,n,level,building){
    const k=level===3?2.18:level===2?1.37:1
    const count=building?level*2+2:level+1
    // When glazing blows out, keep a flame on the nearest intact sill
    // instead of letting every burning fragment fall to the pavement.
    if(building&&Math.abs(n.y)<.57&&p.y>s.fx.groundAt(p.x,p.z)+2.2){
      let ledge,near=6.9*level
      for(const o of s.structure){
        if(o.state!=='fixed'||o.kind!=='wall'||o.s.y>1.56||o.s.x<.76||o.p.y>p.y+1.62||o.p.y<p.y-4.6)continue
        const d=p.distanceTo(o.p)
        if(d<near){near=d;ledge=o}
      }
      if(ledge){
        const lip=ledge.p.clone().setY(ledge.topHeight+.049)
        this.add(s,lip,1.54*Math.sqrt(k),16+level*2,'ledge')
      }
    }
    const yaw=Math.atan2(n.x,n.z)
    for(let j=0;j<count;j++){
      const a=j*2.399+yaw,r=j?rnd(.75,1.67)*k*Math.sqrt(j):0
      const point=p.clone().add(V(r*Math.cos(a),0,r*Math.sin(a))).addScaledVector(n,j%2===0?.32:-.55)
      point.y=Math.min(point.y,p.y+.32)
      const magnitude=k*(building?1.43:1.09)*rnd(.72,1.34)
      this.add(s,point,magnitude,building?rnd(10,17)+level*1.88:rnd(3.9,6.4)+level)
    }
  }
  tick(dt,eye,fx){
    const {base,state,g}=this.flame,s=this.sim
    let n=0,nearest=null,brightness=0
    for(let j=this.list.length-1;j>=0;j--){
      const a=this.list[j],p=a.p
      a.age+=dt;a.left-=dt
      if(a.left<0){this.list.splice(j,1);continue}
      const dist=eye.distanceToSquared(p)
      if(dist>230*230)continue
      if((a.sample-=dt)<=0){
        a.sample=rnd(.18,.32)
        const floor=fx.groundAt(p.x,p.z)
        this.ray.origin.set(p.x,Math.max(floor+.31,a.start),p.z)
        const hit=s.world.castRay(this.ray,Math.max(1,this.ray.origin.y-floor+1.2),true,R.QueryFilterFlags.ONLY_FIXED)
        const landing=hit?Math.max(floor,this.ray.origin.y-hit.timeOfImpact):floor
        if(!hit&&floor===0&&a.start<1.65){a.left=0;continue}
        p.y=landing+.055+Math.min(1.23,s.spoil?.lift(p,landing)||0)
      }
      const fade=clamp(a.left/2.54)*clamp(a.age*6)
      const size=a.size*(.36+.64*fade)
      const flicker=a.age*9+a.seed
      const light=size*fade*(1+.104*Math.sin(flicker*2.37)+.09*Math.sin(flicker*.9))
      const score=light/(4+dist)
      if(score>brightness){brightness=score;nearest=a;this.glow.intensity=light*22}
      const opacity=fade*clamp(Math.sqrt(dist)*.68)
      const fronts=fx.busy||dist>84*84?2:3
      for(let i=0;i<fronts;i++){
        const t=flicker+i*2.13,l=i?.55:1,theta=i*3.5+a.seed
        const r=i?.345*size:0
        base.setXYZW(n,p.x+r*Math.sin(theta),p.y,p.z+r*Math.cos(theta),size*l*(1+.096*Math.sin(t*1.2)))
        state.setXYZW(n++,a.age*(1.09+i*.15),a.seed+i*3,opacity,Math.sin(t))
      }
      if((a.smoke-=dt)<=0){
        a.smoke=rnd(.091,.16)*(fx.busy?1.69:1)
        const puff=V(p.x+rnd(-.27,.27)*size,p.y+size*.75,p.z+rnd(-.25,.25)*size)
        const v=V(rnd(1.01,2.56),rnd(4.33,7.19)+size*.77,rnd(.24,1.17))
        fx.cloud.add(puff,v,a.left<2.7?0x74675e:0x2c2623,size*.63,2.6+size*1.79,rnd(1.65,2.85),.62*fade)
        fx.fire.add(p,V(rnd(-.21,.71),4.9,.16),0xff8015,size*.85,size*.41,.33,.69*fade)
        if(dist<65*65&&!fx.busy)for(let i=0;i<2;i++)fx.fire.add(puff,V(rnd(-1.6,2.7),rnd(2,6),rnd(-1.38,1.55)),0xff9e29,rnd(.055,.121),.016,rnd(.46,1.06),.96*fade)
      }
    }
    if(nearest){
      this.glow.position.copy(nearest.p);this.glow.position.y+=nearest.size*.71
      if(brightness>.009&&fx.sound.audible('nextCrackle',rnd(.24,.68))){
        fx.sound.play(336,147,Math.min(.24,brightness*2.1),.72)
        fx.sound.play(1817,524,Math.min(.078,brightness*.42),.067,.013)
      }
    }else this.glow.intensity=0
    g.instanceCount=n
    if(n)base.needsUpdate=state.needsUpdate=true
  }
}
