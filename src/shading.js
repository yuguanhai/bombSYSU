import * as T from 'three'

// Short-range contact shading from the depth buffer. Keep the gun and HUD out of this pass.
export function contactShading(renderer,cam,samples=4){
  if(!renderer.extensions.has('EXT_color_buffer_float'))return null
  const buffer=new T.WebGLRenderTarget(1,1,{
    type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),samples
  })
  const screen=new T.Scene(),orthographic=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const resolution=new T.Vector2(),projection=new T.Vector2(),blast=new T.Vector4()
  const pass=new T.ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:{impulse:{value:0},image:{value:buffer.texture},depth:{value:buffer.depthTexture},blast:{value:blast},
      res:{value:resolution},proj:{value:projection},near:{value:cam.near},far:{value:cam.far}},
    vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
    uniform sampler2D image,depth;
    uniform vec2 res,proj;
    uniform vec4 blast;
    uniform float near,far,impulse;
    varying vec2 st;
    vec3 pointAt(vec2 uv){
      float d=textureLod(depth,uv,0.).x;
      float z=near*far/(far-d*(far-near));
      return vec3((uv*2.-1.)/proj,-1.)*z;
    }
    vec3 tangent(vec3 p,vec2 delta){
      vec3 a=pointAt(st+delta)-p,b=p-pointAt(st-delta);
      return abs(a.z)<abs(b.z)?a:b;
    }
    float occlusion(){
      vec3 p=pointAt(st);
      if(-p.z>60.)return 0.;
      vec2 pixel=1./res;
      vec3 N=normalize(cross(tangent(p,vec2(pixel.x,0.)),tangent(p,vec2(0.,pixel.y))));
      float turn=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      vec2 dir=vec2(cos(turn),sin(turn));
      float scale=min(80.,.59*res.y*proj.y/max(.5,-p.z));
      float ao=0.;
      for(int i=0;i<16;i++){
        float r=(float(i)+.5)/16.;
        vec2 pos=st+round(dir*(1.3+scale*r*r))*pixel;
        vec3 v=pointAt(pos)-p;
        float d=length(v);
        ao+=max(dot(N,v)/max(.001,d)-.075,0.)*(1.-smoothstep(.05,1.54,d));
        dir=mat2(-.737369,.675490,-.675490,-.737369)*dir;
      }
      return min(.7,ao*.16)*(1.-smoothstep(37.,60.,-p.z));
    }
    void main(){
      vec2 uv=st;
      vec2 delta=(uv-blast.xy)*vec2(res.x/res.y,1.);
      float dist=length(delta);
      float age=blast.z;
      if(age<.45){
        float band=(dist-blast.w*(.55+age*28.))/max(.003,blast.w*.67);
        uv+=(st-blast.xy)*.047*exp(-band*band)*(1.-smoothstep(.04,.44,age));
      }
      vec3 color=texture2D(image,uv).rgb;
      if(impulse>.008){
        vec2 d=uv-.5;
        vec2 flow=d*impulse*.041*smoothstep(.07,.56,length(d));
        color=(color*2.+texture2D(image,uv-flow).rgb+texture2D(image,uv-flow*2.).rgb+texture2D(image,uv-flow*3.).rgb)*.2;
      }
      if(age<.8&&dist<blast.w*10.){
        vec3 halo=vec3(0.);
        vec2 radius=vec2(res.y/res.x,1.)*blast.w;
        vec2 d=vec2(0.,1.);
        for(int i=0;i<12;i++){
          vec3 tap=textureLod(image,uv+d*radius*(.32+float(i)*.142),0.).rgb;
          halo+=max(tap-vec3(.92),vec3(0.));
          d=mat2(-.737369,.675490,-.675490,-.737369)*d;
        }
        color+=halo*.024+vec3(1.4,.47,.06)*exp(-dist/max(.01,blast.w*3.)-age*6.);
      }
      color*=1.-occlusion()*.87;
      color=pow(max(vec3(0.),color),vec3(1.09))*1.078;
      color=mix(color,color/(color+.27)*1.25,smoothstep(vec3(.7),vec3(1.45),color));
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`
  })
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),pass)
  quad.frustumCulled=false;screen.add(quad)
  return {
    draw(scene,fx){
      cam.updateMatrixWorld()
      pass.uniforms.impulse.value=fx.knock?fx.knock.amp*Math.exp(-fx.knock.age*29):0
      const pos=fx.blastAt.clone().project(cam)
      blast.set(pos.x*.5+.5,pos.y*.5+.5,pos.z<1.?fx.shock:5,.5*cam.projectionMatrix.elements[5]/Math.max(2,cam.position.distanceTo(fx.blastAt)))
      renderer.getDrawingBufferSize(resolution)
      buffer.setSize(resolution.x,resolution.y)
      projection.set(cam.projectionMatrix.elements[0],cam.projectionMatrix.elements[5])
      renderer.setRenderTarget(buffer);renderer.clear();renderer.render(scene,cam)
      renderer.setRenderTarget(null);renderer.clear();renderer.render(screen,orthographic)
    },
    dispose(){buffer.dispose();quad.geometry.dispose();pass.dispose()}
  }
}
