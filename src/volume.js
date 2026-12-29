import * as T from 'three'
import {V,clamp,seeded} from './graphics.js'
// Periodic noise is baked once. The volume shader advects three scales at different
// speeds, integrates emission and extinction, and writes the front depth of the plume.
function turbulence(){
  const size=64,mask=size-1,data=new Uint8Array(size**3),R=seeded(61588)
  const tile=new Float32Array(data.length)
  for(let n of [8,16,32,64]){
    const values=Float32Array.from({length:n**3},()=>R())
    const ix=i=>i&(n-1),v=(x,y,z)=>values[ix(x)+ix(y)*n+ix(z)*n*n]
    const lerp=(a,b,w)=>a+(b-a)*w
    const ease=x=>x*x*(3-2*x)
    for(let i=0;i<data.length;i++){
      const u=(i&mask)*n/size,t=((i>>6)&mask)*n/size,r=(i>>12)*n/size
      const x=u|0,y=t|0,z=r|0,dx=ease(u-x),dy=ease(t-y),dz=ease(r-z)
      const a=lerp(lerp(v(x,y,z),v(x+1,y,z),dx),lerp(v(x,y+1,z),v(x+1,y+1,z),dx),dy)
      const b=lerp(lerp(v(x,y,z+1),v(x+1,y,z+1),dx),lerp(v(x,y+1,z+1),v(x+1,y+1,z+1),dx),dy)
      tile[i]+=lerp(a,b,dz)*(.515*Math.pow(8/n,.89))
    }
  }
  for(let i=0;i<data.length;i++)data[i]=Math.round(clamp(tile[i])*255)
  const texture=new T.Data3DTexture(data,size,size,size)
  texture.format=T.RedFormat;texture.type=T.UnsignedByteType
  texture.wrapR=texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.minFilter=texture.magFilter=T.LinearFilter;texture.unpackAlignment=1;texture.needsUpdate=true
  return texture
}
export function volume(scene){
  const uniforms={noiseMap:{value:turbulence()},samples:{value:44},seconds:{value:0},radius:{value:1},seed:{value:0}}
  const mat=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.BackSide,
    vertexShader:`varying vec3 sight,center;
      void main(){center=modelViewMatrix[3].xyz;vec4 v=modelViewMatrix*vec4(position,1.);
      sight=v.xyz;gl_Position=projectionMatrix*v;}`,
    fragmentShader:`
      precision highp sampler3D;
      uniform sampler3D noiseMap;
      uniform mat4 projectionMatrix;
      uniform float samples,seconds,radius,seed;
      varying vec3 sight,center;
      float n(vec3 p){return texture(noiseMap,p).r;}
      void main(){
        vec3 ray=normalize(sight);
        float mid=dot(center,ray);
        float chord=sqrt(max(.0,radius*radius-dot(center,center)+mid*mid));
        float t=seconds;
        float stepSize=2.*chord/samples;
        float travel=max(mid-chord,0.)+stepSize*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
        float hit=10000.;
        vec3 color=vec3(0.);
        float trans=1.;
        float age=1.-smoothstep(.76,1.51,t);
        float cool=smoothstep(.045,.94,t);
        float flame=1.-smoothstep(.31,.88,t);
        for(int i=0;i<44;i++){
          if(float(i)>=samples)break;
          vec3 local=(ray*travel-center)/radius;
          // Keep the eddies fixed in the world when the helicopter banks.
          vec3 p=local*mat3(viewMatrix);
          p.y-=t*.147;
          p.x+=t*.042;
          vec3 u=p*(.59+t*.12)+vec3(seed,-t*.31,t*.07);
          float ripple=n(u*.53+vec3(0.,0.,.19))*2.-1.;
          u+=.137*sin(5.*p.yzx+6.*ripple+vec3(.5,-1.,.5)*t);
          float body=n(u);
          float fine=n(u*2.37+vec3(.03,t*.182,0.));
          float detail=n(u*5.6-vec3(0.,t*.29,.05));
          float cloud=body*.67+fine*.23+detail*.1;
          float edge=.547+1.59*(cloud-.47)+ripple*.155;
          // Several rolling lobes of different sizes around the hot centre.
          float rad=length(p*vec3(1.035,1.,1.03));
          vec3 warped=p+.083*(body-.5)+.054*sin(7.*p.zxy+seed+.8*t);
          float billow=min(length(warped-vec3(.275,.265,-.09))+.169,
                      min(length(warped-vec3(-.29,.127,.14))+.217,
                          length(warped-vec3(.054,-.167,.235))+.157));
          rad=min(rad,billow)-.044*smoothstep(.04,.4,t);
          float density=smoothstep(-.035,.22,edge-rad)*age*(1.-smoothstep(.83,.99,length(local)));
          if(density>.015){
            float optical=1.-pow(1.-density*.36,48./samples);
            float temp=(.87+.43*body+.26*ripple-rad*1.17-1.19*cool+(fine-.55)*.93+(detail-.5)*.43);
            float f=smoothstep(.153,.57,temp)*flame;
            float g=smoothstep(.355,.78,temp);
            float hot=smoothstep(.71,1.04,temp);
            float lighting=clamp(.41+p.y*.56-p.x*.4+(body-n(u+vec3(-.044,.065,.02)))*1.57,.0,1.);
            vec3 smoke=mix(vec3(.012,.011,.013),vec3(.23,.214,.196),lighting*lighting);
            vec3 emission=mix(vec3(1.03,.078,.004),vec3(3.16,.94,.062),g);
            emission=mix(emission,vec3(5.28,3.25,1.17),hot);
            color+=trans*optical*(smoke*(.65+.68*cool)+emission*f);
            trans*=1.-optical;
            if(hit>9999.&&trans<.93)hit=travel;
            if(trans<.012)break;
          }
          travel+=stepSize;
        }
        if(trans>.99)discard;
        if(hit>9999.)hit=mid;
        vec4 depth=projectionMatrix*vec4(ray*hit,1.);
        gl_FragDepth=depth.z/depth.w*.5+.5;
        gl_FragColor=vec4(color/max(.01,1.-trans),1.-trans);
        #include <colorspace_fragment>
      }`
  })
  const sphere=new T.Mesh(new T.SphereGeometry(1,32,24),mat)
  sphere.frustumCulled=false;sphere.renderOrder=7;scene.add(sphere)
  const start=V(),nor=V()
  let age=5,scale=1
  sphere.visible=false
  return {
    blast(p,n,k=1){age=0;scale=k;start.copy(p);nor.copy(n);uniforms.seed.value=Math.random()*12},
    tick(dt,eye,busy,compact=false){
      age+=dt;sphere.visible=age<1.49
      if(!sphere.visible)return
      const size=(.57+3.35*(1-Math.exp(-age*9.7))+age*1.08)*scale
      sphere.scale.setScalar(size);sphere.position.copy(start).addScaledVector(nor,.49+size*.26)
      sphere.position.y+=Math.max(0,age-.08)*1.72
      const ratio=size/Math.max(.1,eye.distanceTo(sphere.position))
      const samples=ratio>.35?16:busy?22:ratio>.16?32:44
      uniforms.samples.value=compact?Math.ceil(samples*.64):samples
      uniforms.radius.value=size;uniforms.seconds.value=age
    },
    reset(){age=5;sphere.visible=false}
  }
}
