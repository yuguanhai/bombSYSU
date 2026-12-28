import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {V,Q,clamp,paint,seeded,weather} from './graphics.js'

const pi=Math.PI,tau=pi*2

// Keys describe the steel head, never the end of the handle. Negative camera Z
// is forward. The first two channels are screen-space offsets from the sight.
// The other channels are reach, shaft roll, pitch and head twist (in radians).
const rest=[.525,.021,.665,.11,.19,.53]
const sweep=[
  [0,...rest],
  [.083,.674,.015,.614,.45,.19,.78],
  [.173,.846,-.012,.612,1.14,.33,1.06],
  [.228,.811,-.021,.656,1.31,.4,1.14],
  [.304,.56,-.017,.754,1.36,.34,1.19],
  [.353,.239,-.004,.824,1.32,.28,1.42],
  [.39,0,0,.89,1.27,.23,1.52],
  [.431,0,0,.89,1.27,.23,1.52],
  [.502,-.432,-.016,.84,1.34,.24,1.79],
  [.596,-.777,-.004,.681,1.46,.36,2.13],
  [.661,-.704,-.056,.631,1.47,.39,2.025],
  [.765,-.194,-.31,.561,1.24,.67,1.64],
  [.888,.392,-.264,.61,.59,.51,.96],
  [1,...rest]
]
const overhead=[
  [0,...rest],
  [.114,.304,.611,.628,.283,-.145,.662],
  [.199,.066,1.005,.653,.105,-.542,.513],
  [.242,.016,.96,.684,.072,-.592,.641],
  [.31,.005,.664,.788,.096,-.387,.954],
  [.39,0,0,.887,.113,.172,1.398],
  [.431,0,0,.887,.113,.172,1.398],
  [.508,.011,-.377,.833,.146,.65,1.591],
  [.581,.035,-.594,.797,.208,.846,1.741],
  [.69,.173,-.372,.737,.474,.707,1.294],
  [.817,.467,-.095,.663,.287,.283,.754],
  [.919,.547,.075,.646,.043,.119,.491],
  [1,...rest]
]
// Monotone cubic interpolation keeps the winding arc continuous but lets the
// hammer stop dead for the short interval in which the contact is resolved.
function motion(keys){
  const slopes=keys.map((p,i)=>p.map((v,j)=>{
    if(!i||i===keys.length-1)return 0
    const a=keys[i-1],b=keys[i+1]
    const l=(v-a[j])/(p[0]-a[0]),r=(b[j]-v)/(b[0]-p[0])
    if(p[0]===.39)return l
    return l*r<=0?0:2*l*r/(l+r)
  }))
  return (t,out)=>{
    let i=0
    while(i<keys.length-2&&t>keys[i+1][0])i++
    const a=keys[i],b=keys[i+1],h=b[0]-a[0],u=clamp((t-a[0])/h),v=1-u
    for(let j=1;j<a.length;j++)
      out[j-1]=a[j]+(b[j]-a[j])*u*u*(1+2*v)+h*u*v*(slopes[i][j]*v-slopes[i+1][j]*u)
  }
}
const lateral=motion(sweep),downward=motion(overhead)

export function launcher(mats){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.012,4)
  const root=new T.Group(),round=new T.Group(),sight=new T.Group(),hand=new T.Group()
  scene.add(root);root.add(round,sight,hand)
  const R=seeded(73),photo=mats.photo
  const sky=new T.HemisphereLight(0xe3f0ff,0xb49e78,1.03)
  const sun=new T.DirectionalLight(0xffe3bc,3.84)
  sun.position.set(-1.4,2,1);sun.target.position.set(0,0,-.55);sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-1.16,right:1.16,bottom:-1.14,top:1.14,near:.4,far:5})
  sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.0016;sun.shadow.bias=-.00054
  const rim=new T.DirectionalLight(0xc6dfff,2.58);rim.position.set(1,1.1,-2.4)
  scene.add(sky,sun,sun.target,rim)
  const brushed=paint(1024,1024,(c,w,h)=>{
    c.filter='grayscale(95%) brightness(224%) contrast(124%)'
    c.drawImage(photo.steel.image,0,0,w,h);c.filter='none'
    for(let i=0;i<4900;i++){
      const x=R(0,w),y=R(0,h),l=R(2,19)
      c.strokeStyle=R()<.72?'rgba(255,250,226,.39)':'rgba(30,22,13,.35)';c.lineWidth=R(.3,1.55)
      c.beginPath();c.moveTo(x,y);c.lineTo(x+R(-l,l),y+R(-l,l));c.stroke()
    }
    weather(c,w,h,97000)
  })
  const grain=paint(1024,1024,(c,w,h)=>{
    c.filter='brightness(230%) saturate(150%)';c.drawImage(photo.wood.image,0,0,w,h);c.filter='none'
    for(let i=0;i<820;i++){
      const x=R(0,w)
      c.strokeStyle=R()>.55?'rgba(23,4,1,.24)':'rgba(241,154,91,.11)'
      c.lineWidth=R(.4,2.3)
      c.beginPath();c.moveTo(x,-10);c.bezierCurveTo(x+19,210,x-25,435,x+R(-12,12),1032);c.stroke()
    }
  })
  const material=(color,metalness,roughness,map=brushed,n=photo.steelN,amount=.37)=>new T.MeshStandardMaterial({
    color,metalness,roughness,map,normalMap:n,normalScale:new T.Vector2(amount,amount),
    roughnessMap:map===brushed?photo.steelR:null,envMap:mats.clouds,envMapIntensity:.59})
  const gun=material(0x535a5b,.77,.88),blue=material(0x323939,.68,.88),iron=material(0x686862,.71,.77)
  const bare=material(0xc4c0ad,.84,.52),olive=material(0x838542,.32,.85),dark=material(0x424526,.49,.67)
  const brass=material(0xc99e56,.73,.64),red=material(0xc33f17,.24,.73),yellow=material(0xffcd42,.26,.7)
  const rubber=material(0x1c1c19,.05,.91,brushed,photo.steelN,.15)
  const wood=material(0xb98859,.16,.58,grain,photo.woodN,.66)
  const weave=paint(384,512,(c,w,h)=>{
    const scatter=seeded(8132)
    c.fillStyle='#eeeae2';c.fillRect(0,0,w,h)
    for(let y=0;y<h;y+=3){
      c.fillStyle='rgba(20,15,8,'+scatter(.064,.19)+')';c.fillRect(0,y,w,1)
    }
    for(let x=0;x<w;x+=3){
      c.fillStyle='rgba(23,27,25,'+scatter(.03,.16)+')';c.fillRect(x,0,1,h)
    }
    for(let x of [1,w/2]){
      c.fillStyle='#28292140';c.fillRect(x,0,7,h)
      c.fillStyle='#fffcdfc0'
      for(let y=0;y<h;y+=8)c.fillRect(x+3,y,1.5,5.4)
    }
    weather(c,w,h,23800)
  })
  const fabric=material(0xaa9467,.014,.98,weave,photo.denimN,.66)
  const sleeveCloth=material(0x5d6459,.009,.99,weave,photo.denimN,.65)
  const leather=material(0x534432,.042,.86,weave,photo.denimN,.32)
  const pad=material(0x252726,.02,.79,brushed,photo.steelN,.35)
  const black=new T.MeshBasicMaterial({color:0x0c0e0f})
  function part(parent,g,m,x=0,y=0,z=0,q=Q()){
    const mesh=new T.Mesh(g,m)
    mesh.position.set(x,y,z);mesh.quaternion.copy(q)
    mesh.castShadow=mesh.receiveShadow=!m.transparent;parent.add(mesh);return mesh
  }
  const box=(p,m,x,y,z,w,h,d,b=.002,q=Q())=>part(p,new RoundedBoxGeometry(w,h,d,2,b),m,x,y,z,q)
  const tube=(parent,m,z,length,r,R=r,x=0,y=0,n=64,open=false)=>part(parent,new T.CylinderGeometry(r,R,length,n,1,open),m,x,y,z,Q(-pi/2))
  const band=(p,m,z,r,width=.002)=>part(p,new T.TorusGeometry(r,width,8,72),m,0,0,z)
  const rail=(p,m,z,r,a,w,h,d,b=.001)=>box(p,m,r*Math.sin(a),r*Math.cos(a),z,w,h,d,b,Q(0,0,-a))
  function screw(p,x,y,z,angle=0,r=.006){
    for(const [m,rad,ofs] of [[blue,1.37,0],[bare,1,.002],[gun,.58,.003]]){
      part(p,new T.CylinderGeometry(r*rad,r*rad,.003,6),m,x+Math.sin(angle)*ofs,y+Math.cos(angle)*ofs,z,Q(0,0,-angle))
    }
  }
  function stamp(p,map,r,z0,z1,a0,a1){
    const g=new T.PlaneGeometry(1,1,1,40),attr=g.attributes.position
    for(let i=0;i<attr.count;i++){
      const a=T.MathUtils.lerp(a0,a1,attr.getY(i)+.5)
      attr.setXYZ(i,Math.sin(a)*r,Math.cos(a)*r,T.MathUtils.lerp(z0,z1,attr.getX(i)+.5))
    }
    g.computeVertexNormals()
    part(p,g,new T.MeshStandardMaterial({map,side:T.DoubleSide,transparent:true,depthWrite:false,roughness:.8}))
  }
  // Turned steel receiver and lacquered split wooden heat shield.
  tube(root,blue,-.51,.756,.069)
  tube(root,wood,-.308,.426,.083)
  for(let z of [-.543,-.513,-.297,-.176]){
    tube(root,gun,z,.024,.087)
    band(root,bare,z-.012,.086,.0012);band(root,blue,z+.012,.086,.0021)
    for(let a of [-1.32,-.27,.77,1.81])screw(root,.087*Math.sin(a),.087*Math.cos(a),z,a)
  }
  for(let a of [-1.08,-.47,.16,.89]){
    rail(root,blue,-.409,.082,a,.006,.004,.187)
    rail(root,wood,-.407,.084,a+.08,.009,.004,.184)
  }
  for(let i=0;i<8;i++)rail(root,gun,-.392,.086,-.91+i*.033,.002,.002,.117)
  tube(root,gun,-.635,.176,.074)
  tube(root,iron,-.784,.109,.071)
  tube(root,blue,-.869,.057,.081)
  tube(root,rubber,-.904,.034,.086)
  for(let z of [-.92,-.886,-.839,-.732,-.711,-.587,-.558])band(root,iron,z,z<-.88?.084:.075,.0026)
  for(let i=0;i<28;i++)rail(root,blue,-.903,.086,i*tau/28,.009,.005,.026)
  box(root,gun,-.061,-.008,-.624,.051,.081,.252,.012)
  box(root,iron,-.087,.006,-.63,.009,.038,.213)
  box(root,blue,-.093,.009,-.628,.007,.022,.147)
  for(let z of [-.729,-.703,-.608,-.535,-.515])screw(root,-.095,.005,z,-pi/2,.0054)
  box(root,gun,-.037,-.117,-.68,.063,.168,.069,.012,Q(-.18))
  box(root,wood,-.059,-.126,-.68,.035,.157,.065,.01,Q(-.18))
  for(let j=0;j<7;j++)box(root,blue,-.076,-.085-j*.013,-.68,.006,.005,.055)
  // Segmented projectile, crimped coupling and engraved identification band.
  tube(round,iron,-.924,.344,.048)
  tube(round,dark,-1.053,.179,.093,.048)
  tube(round,olive,-1.164,.129,.102,.092)
  tube(round,olive,-1.339,.231,.059,.102)
  tube(round,dark,-1.483,.067,.044,.059)
  tube(round,brass,-1.537,.058,.032,.045)
  tube(round,gun,-1.58,.043,.022,.032)
  tube(round,red,-1.605,.015,.021)
  for(let [z,r,m,l] of [[-.974,.055,blue,.019],[-.997,.061,iron,.004],[-1.088,.082,iron,.007],[-1.14,.099,dark,.037],[-1.129,.1,yellow,.014],[-1.153,.101,yellow,.004],[-1.225,.1035,dark,.008],[-1.238,.102,bare,.002],[-1.445,.063,red,.021],[-1.503,.051,gun,.016],[-1.543,.04,bare,.004],[-1.563,.036,iron,.004]]){
    tube(round,m,z,l,r)
  }
  for(let i=0;i<20;i++){
    rail(round,gun,-1.144,.099,tau*i/20,.014,.004,.006)
    rail(round,dark,-1.013,.061,tau*i/20,.014,.009,.031)
  }
  stamp(round,paint(1024,438,(c,w,h)=>{
    c.fillStyle='#f8da8f';c.font='bold 110px monospace';c.fillText('PG 7   /   84',36,124)
    c.font='bold 76px monospace';c.fillText('LOT  36 - 02',30,235)
    c.fillRect(40,265,790,9);c.font='bold 65px Arial';c.fillText('HE     7  1428',42,365)
    for(let i=0;i<1440;i++)c.clearRect(R(0,w),R(0,h),R(0,10),R(0,6))
  }),.1033,-1.218,-1.163,-1.6,-.33)
  stamp(root,paint(512,152,c=>{
    c.fillStyle='#ded8bf';c.font='bold 69px monospace';c.fillText('N° 06728',44,82)
    c.fillRect(35,101,421,5);c.fillRect(36,116,127,10)
  }),.075,-.712,-.587,-1.14,-.592)
  box(root,gun,0,.072,-.834,.048,.048,.075)
  for(let a of [-1,1])box(root,iron,a*.026,.121,-.844,.007,.066,.013)
  box(root,blue,0,.109,-.841,.006,.046,.017)
  box(root,yellow,0,.131,-.843,.006,.009,.012)
  // Hollow optic with actual parallel lens planes. The magnified world remains visible through the bore.
  const sx=.021,sy=.155
  sight.position.set(sx,sy,0)
  box(root,gun,.014,.085,-.561,.097,.051,.205,.006)
  for(let j=0;j<12;j++)box(root,iron,-.031,.091,-.646+j*.016,.016,.026,.007)
  for(let z of [-.599,-.498]){
    box(root,blue,sx,.112,z,.123,.049,.046,.004)
    box(root,iron,sx-.062,.114,z,.024,.05,.045,.003)
    screw(root,sx-.076,.114,z,-pi/2,.013)
  }
  const hollow=(m,z,l,w,r=w)=>tube(sight,m,z,l,w,r,0,0,76,true)
  hollow(gun,-.541,.281,.064);hollow(blue,-.689,.074,.079,.066)
  hollow(rubber,-.403,.111,.075,.087)
  const inside=new T.MeshBasicMaterial({color:0x0c1010,side:T.BackSide})
  hollow(inside,-.538,.368,.060,.064)
  hollow(inside,-.39,.087,.063,.081)
  for(let [z,r,m,b] of [[-.72,.077,iron,.006],[-.66,.067,iron,.004],[-.634,.065,bare,.002],[-.611,.065,iron,.007],[-.494,.066,blue,.009],[-.46,.067,bare,.002],[-.44,.074,gun,.004],[-.35,.084,rubber,.008],[-.352,.079,gun,.003],[-.357,.069,rubber,.009],[-.364,.062,blue,.004]]){
    band(sight,m,z,r,b)
  }
  for(let i=0;i<36;i++)rail(sight,gun,-.416,.079,tau*i/36,.006,.006,.039)
  for(let i=0;i<6;i++)band(sight,rubber,-.363-.008*i,.085-i*.001,.0025)
  for(let a of [0,-pi*.5]){
    const p=new T.Group();p.rotation.z=-a;sight.add(p)
    for(const [m,y,h,r] of [[blue,.062,.029,.036],[bare,.076,.005,.033],[gun,.092,.027,.039],[iron,.106,.003,.036],[blue,.109,.004,.033]]){
      part(p,new T.CylinderGeometry(r,r,h,48),m,0,y,-.546)
    }
    for(let j=0;j<34;j++){
      const theta=tau*j/34
      box(p,iron,Math.cos(theta)*.039,.092,-.546+Math.sin(theta)*.039,.0026,.023,.004,.0004,Q(0,-theta))
    }
    screw(p,0,.111,-.546,0,.012)
    box(p,bare,-.009,.114,-.546,.039,.0017,.003)
  }
  const glassMap=paint(512,512,c=>{
    const g=c.createLinearGradient(0,0,193,509)
    for(let [a,col] of [[0,'#16232a'],[.22,'#568b85'],[.36,'#123437'],[.53,'#0b1f25'],[.71,'#212634'],[1,'#742c19']])g.addColorStop(a,col)
    c.fillStyle=g;c.fillRect(0,0,512,512)
    const k=c.createRadialGradient(242,252,80,256,256,265)
    k.addColorStop(0,'#03070800');k.addColorStop(1,'#030708e6');c.fillStyle=k;c.fillRect(0,0,512,512)
    c.strokeStyle='#f5faf9a8';c.lineWidth=5;c.beginPath();c.arc(254,254,231,3.57,4.28);c.stroke()
    c.fillStyle='#f4f8e70c';c.beginPath();c.arc(305,37,152,0,tau);c.fill()
    weather(c,512,512,1200)
  })
  const lens=new T.MeshBasicMaterial({map:glassMap,transparent:true,depthWrite:false})
  part(sight,new T.CircleGeometry(.064,88),lens,0,0,-.345)
  const dial=paint(1024,1024,(c,w,h)=>{
    c.translate(512,512);c.fillStyle='#140f0b'
    for(let k=-10;k<=10;k++){
      let y=k*37,len=k%5===0?32:13
      if(Math.abs(k)>0){
        c.fillRect(-len/2,y-1, len,2.4);c.fillRect(y-1,-len/2,2.4,len)
        if(k%5===0){c.font='600 21px Arial';c.fillText(String(Math.abs(k)),y-5,36)}
      }
    }
    for(let a of [-1,1]){
      c.fillRect(19*a,-1,a*227,2);c.fillRect(-1,19*a,2,a*227)
      c.fillRect(246*a,-4,a*266,8);c.fillRect(-4,246*a,8,a*266)
    }
    c.strokeStyle='#e34420';c.lineWidth=4;c.beginPath();c.moveTo(-16,15);c.lineTo(0,0);c.lineTo(16,15);c.stroke()
  })
  const reticle=new T.MeshBasicMaterial({map:dial,transparent:true,depthWrite:false})
  part(sight,new T.CircleGeometry(.063,96),reticle,0,0,-.344).renderOrder=30
  // Articulated support hand and cuff. The same grip lifts the replacement round.
  const limb=(m,a,b,rad,other=rad)=>{
    const v=b.clone().sub(a),p=a.clone().lerp(b,.5)
    part(hand,new T.CylinderGeometry(other,rad,v.length(),14),m,...p.toArray(),new T.Quaternion().setFromUnitVectors(V(0,1),v.normalize()))
    part(hand,new T.SphereGeometry(rad,14,10),m,...a.toArray())
    part(hand,new T.SphereGeometry(other,14,10),m,...b.toArray())
  }
  limb(fabric,V(-.359,-.298,-.338),V(-.204,-.139,-.595),.096,.078)
  limb(pad,V(-.215,-.149,-.563),V(-.186,-.128,-.608),.083,.077)
  limb(leather,V(-.162,-.108,-.648),V(-.119,-.068,-.692),.077,.072)
  box(hand,fabric,-.18,-.092,-.666,.053,.121,.133,.023,Q(0,-.21,.31))
  for(let i=0;i<4;i++){
    let z=-.755+i*.041,x=-.136-(i===0||i===3?0:.008),y=-.052+(i===3?-.014:0)
    limb(pad,V(x-.017,y-.025,z),V(x+.006,y+.013,z),.023,.024)
    limb(fabric,V(x+.003,y+.011,z),V(x+.044,y+.031,z),.022,.019)
    limb(leather,V(x+.042,y+.031,z),V(x+.076,y+.013,z),.019,.018)
    box(hand,pad,x+.008,y+.029,z,.029,.013,.028,.004,Q(0,0,.42))
    box(hand,fabric,x-.038,y-.015,z,.017,.044,.024,.006,Q(0,0,.38))
  }
  limb(leather,V(-.158,-.089,-.56),V(-.108,-.015,-.594),.036,.03)
  limb(fabric,V(-.108,-.015,-.594),V(-.096,.007,-.643),.03,.025)
  box(hand,pad,-.112,-.002,-.63,.022,.034,.041,.008)
  for(let j=0;j<6;j++)box(hand,leather,-.121,-.003-j*.007,-.631,.006,.003,.042,.001)
  // Batch rigid detail while retaining separate transforms for animation.
  function batch(parent){
    const groups=new Map()
    parent.traverse(o=>{
      if(!o.isMesh||o.material.transparent)return
      let a=o.parent
      while(a!==parent){if(a===hand||a===sight||a===round)return;a=a.parent}
      let list=groups.get(o.material)
      if(!list)groups.set(o.material,list=[])
      list.push(o)
    })
    parent.updateWorldMatrix(true,true)
    const inverse=parent.matrixWorld.clone().invert()
    for(let [mat,list] of groups){
      const all=list.map(o=>{
        const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry
        g.applyMatrix4(inverse.clone().multiply(o.matrixWorld));o.removeFromParent();return g
      })
      part(parent,mergeGeometries(all),mat)
    }
  }
  for(let p of [hand,round,sight,root])batch(p)
  // Block the inner tube in the depth pass, so the magnified camera fills the entire ocular.
  const clearLens=part(sight,new T.CircleGeometry(.065,96),new T.MeshBasicMaterial({colorWrite:false}),0,0,-.346)
  clearLens.renderOrder=-20;clearLens.castShadow=false
  const lensEdge=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(512,512,c=>{
    const g=c.createRadialGradient(256,256,0,256,256,256)
    g.addColorStop(0,'#0b294400');g.addColorStop(.58,'#14453807');g.addColorStop(.83,'#10222c38');g.addColorStop(.98,'#071516ab');g.addColorStop(1,'#0c1113ef')
    c.fillStyle=g;c.fillRect(0,0,512,512)
  })})
  part(sight,new T.CircleGeometry(.065,96),lensEdge,0,0,-.3448).renderOrder=29
  const flare=new T.PointLight(0xffba53,0,2);root.add(flare);flare.position.set(-.24,.25,-1.24)
  const lerp=T.MathUtils.lerp,smooth=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
  // Separate first-person meshes share the launcher's worn steel and glove materials.
  const hammer=new T.Group(),hook=new T.Group(),rack=[root,hammer,hook]
  scene.add(hammer,hook)
  hammer.name='hammer'
  const faces=[.139,.197]
  // Forged club hammer and two-handed sledge. Each face is perpendicular to
  // local X, with the negative X cap used as the actual point of contact.
  function buildHammer(heavy){
    const p=new T.Group(),length=heavy?.656:.414,r=heavy?.076:.054
    const tip=faces[+heavy],accent=heavy?yellow:red
    p.name=heavy?'sledge':'club'
    hammer.add(p)
    box(p,wood,0,-length/2,0,.046,length,.055,.017)
    box(p,blue,0,0,0,tip*1.56,r*1.65,r*1.7,.019)
    box(p,accent,0,0,0,tip*.844,r*1.85,r*1.86,.014)
    box(p,gun,0,r*.91,0,.072,.012,.076,.005)
    box(p,wood,0,r*.966,0,.058,.011,.064,.005)
    box(p,bare,0,r*1.034,0,.041,.006,.007,.003,Q(0,-.34))
    const axis=Q(0,0,pi/2)
    const octagon=(x,len,rad,m)=>part(p,new T.CylinderGeometry(rad,rad,len,8,1,false,pi/8),m,x,0,0,axis)
    for(const sign of [-1,1]){
      octagon(sign*tip*.717,.375*tip,r,iron)
      octagon(sign*tip*.566,.056*tip,r*1.015,gun)
      octagon(sign*tip*.877,.027*tip,r*1.01,blue)
      octagon(sign*tip*.947,.106*tip,r*.932,bare)
      octagon(sign*tip*.904,.023*tip,r*.959,iron)
      for(const k of [-1,1]){
        const x=tip*.291*k
        tube(p,gun,sign*r*.951,.008,.011,.011,x,0,8)
        tube(p,bare,sign*r*1.005,.004,.0058,.0058,x,0,6)
      }
      for(let j=-1;j<=1;j++)box(p,blue,j*.018,0,sign*(r*.93+.001),.01,r*.57,.003,.001,Q(0,0,-.458))
    }
    box(p,gun,0,-r-.017,0,.064,.052,.069,.012)
    for(let i=0;i<(heavy?6:3);i++)box(p,i===0||i===2?accent:rubber,0,-r-.052-i*.012,0,.054,.012,.062,.005)
    const grip=heavy?.322:.221
    box(p,rubber,0,-length+grip/2,0,.053,grip,.063,.017)
    for(let j=0;j<(heavy?17:11);j++)box(p,j===0?accent:pad,0,-length+.025+j*.017,0,.057,.008,.066,.004,Q(.09,0,-.077))
    box(p,gun,0,-length,0,.068,.024,.076,.009)
    box(p,accent,0,-length-.012,0,.062,.011,.069,.005)
    batch(p)
    return p
  }
  const club=buildHammer(false),sledge=buildHammer(true)

  // Fingers remain wrapped around the moving shaft. Separate forearms connect
  // the wrist joints to elbows outside the frame instead of rotating in lockstep.
  const up=V(0,1,0)
  const gloves=[1,-1].map(sign=>{
    const palm=new T.Group(),sleeve=new T.Group()
    hammer.add(palm);scene.add(sleeve)
    box(palm,leather,.036,-.005,.004,.081,.136,.093,.035)
    box(palm,fabric,.061,.006,.013,.061,.124,.092,.024)
    box(palm,pad,.083,.009,.022,.024,.105,.072,.012,Q(0,-.27,0))
    for(let j=0;j<4;j++){
      const y=.045-j*.03,d=j>2?.009:0
      box(palm,pad,-.008,y,-.031,.093-d,.031,.044,.014,Q(0,-.068,-.045))
      box(palm,fabric,-.047+d,y,.001,.034,.031,.058,.014,Q(0,-.11,.007))
      box(palm,leather,-.031+d,y,.039,.051,.028,.031,.013,Q(0,.24,0))
      box(palm,pad,-.056+d,y,.012,.019,.017,.025,.006)
    }
    box(palm,leather,.033,.009,.06,.071,.062,.049,.021,Q(0,-.026,-.44))
    box(palm,fabric,-.001,.033,.068,.078,.041,.041,.017,Q(0,.04,-.48))
    box(palm,pad,-.038,.048,.069,.035,.037,.035,.015)
    box(palm,leather,.063,-.054,.036,.095,.083,.089,.033)
    batch(palm);palm.scale.x=sign
    // Local +Y runs from the wrist into the sleeve.
    const section=(m,start,end,r0,r1=r0)=>part(sleeve,new T.CylinderGeometry(r1,r0,end-start,18),m,0,(start+end)*.5)
    section(pad,-.025,.125,.055,.067)
    const cloth=new T.CylinderGeometry(.114,.069,.698,32,74,true)
    const pos=cloth.attributes.position
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i)+.349,theta=Math.atan2(z,x)
      const fold=Math.sin(15*y+theta*2)+.41*Math.cos(12*y-theta)
      const wave=Math.cos(97*y+1.37*fold)
      const radial=1+.052*fold+.086*wave*Math.exp(-3.7*y)+.047*Math.sin(7*theta+18*y)
      pos.setXYZ(i,x*radial,y+.078,z*radial)
    }
    cloth.computeVertexNormals()
    part(sleeve,cloth,sleeveCloth)
    section(leather,.007,.094,.063,.071)
    section(pad,.023,.06,.067,.072)
    section(sleeveCloth,.07,.112,.075,.079)
    section(leather,.092,.102,.08,.081)
    box(sleeve,pad,0,.041,.065,.057,.035,.023,.007)
    box(sleeve,sign>0?yellow:olive,0,.041,.078,.04,.011,.004,.001)
    batch(sleeve)
    return {sign,palm,sleeve,joint:V(.061*sign,-.061,.039)}
  })
  const hookGrip=new T.Group()
  for(const p of [hook]){
    const lit=new T.MeshBasicMaterial({color:0x54fff2}),painted=yellow
    tube(p,rubber,-.44,.52,.086)
    tube(p,painted,-.33,.236,.094,.1,0,0,12)
    for(let j=0;j<12;j++){
      const a=j*pi/6
      rail(p,iron,-.36,.095,a,.024,.012,.178)
      rail(p,blue,-.36,.101,a,.014,.008,.13)
      rail(p,lit,-.388,.106,a,.006,.002,.053)
      screw(p,Math.sin(a)*.101,Math.cos(a)*.101,-.291,a,.005)
    }
    for(let j=0;j<10;j++)tube(p,j%2?brass:lit,-.48-j*.017,.017,j%2?.084:.079)
    for(let z of [-.22,-.44,-.65]){
      tube(p,blue,z,.032,.105)
      band(p,bare,z-.016,.103,.003)
      band(p,lit,z+.018,.098,.004)
    }
    for(let j=0;j<3;j++){
      const a=(j+.5)*tau/3
      rail(p,gun,-.705,.104,a,.057,.047,.217,.008)
      rail(p,painted,-.726,.132,a,.047,.016,.149)
      rail(p,lit,-.747,.143,a,.024,.007,.081)
      rail(p,bare,-.812,.126,a,.053,.06,.035)
      rail(p,iron,-.84,.094,a,.041,.085,.031)
    }
    box(p,blue,-.007,.11,-.426,.124,.068,.146,.009)
    box(p,rubber,-.007,.115,-.349,.109,.051,.008)
    for(let k=0;k<6;k++)box(p,lit,-.047+k*.016,.115,-.344,.009,.031,.003)
    for(let i=0;i<4;i++)box(hookGrip,leather,-.069,-.064-i*.021,-.496,.115,.03,.125,.014)
    box(hookGrip,fabric,-.144,-.137,-.467,.118,.118,.29,.037,Q(.45,.47,0))
    batch(hookGrip)
    batch(p)
    hook.add(hookGrip)
  }
  const throttle=gloves[0].palm.clone(),rightSleeve=gloves[0].sleeve.clone(),forearm=V()
  scene.add(throttle,rightSleeve)
  function arm(sleeve,sign,size){
    forearm.set(sign>0?.335:-.122,-.325,-.051).sub(sleeve.position)
    sleeve.scale.set(size,forearm.length()/.75,size)
    sleeve.quaternion.setFromUnitVectors(up,forearm.normalize())
  }
  function carryGrip(p){
    const size=p.scale.x
    throttle.visible=rightSleeve.visible=true
    if(p===hook)throttle.position.set(.018,-.111,-.445)
    else throttle.position.set(-.052,-.137,-.679)
    throttle.position.multiplyScalar(size).applyQuaternion(p.quaternion).add(p.position)
    throttle.quaternion.copy(p.quaternion)
    throttle.rotateX(p===hook?.21:-.18)
    throttle.scale.setScalar(size)
    rightSleeve.position.copy(gloves[0].joint).multiplyScalar(size).applyQuaternion(throttle.quaternion).add(throttle.position)
    arm(rightSleeve,1,size)
  }
  // Approximate a short shutter exposure with a single instanced draw. Sample
  // only fast changes of the steel head, and stop completely on the contact.
  const shutterShape=new T.CylinderGeometry(1,1,2,8,8,false,pi/8).rotateZ(pi/2)
  const ink=new T.Color(),tone=new T.BufferAttribute(new Float32Array(shutterShape.attributes.position.count*3),3)
  for(let i=0;i<tone.count;i++){
    const x=Math.abs(shutterShape.attributes.position.getX(i))
    ink.setHex(x<.49?0xfdb558:x<.86?0x4e5253:0xc9c6b9)
    tone.setXYZ(i,ink.r,ink.g,ink.b)
  }
  shutterShape.setAttribute('color',tone)
  const exposure=new T.InstancedMesh(shutterShape,new T.MeshBasicMaterial({
    transparent:true,opacity:.04,depthWrite:false,vertexColors:true
  }),6)
  exposure.frustumCulled=false;exposure.visible=false;scene.add(exposure)
  const previous=new T.Object3D(),sample=new T.Object3D()
  let prevTime=-1
  function blur(heavy,t,size){
    const delta=t-prevTime
    if(delta>0&&delta<.19&&(t>.235&&t<.39||t>.437&&t<.687)){
      const window=Math.min(1,(heavy?.033:.05)/delta)
      const velocity=previous.position.distanceTo(hammer.position)*window
      if(velocity>.033){
        const r=size*(heavy?.075:.054)
        sample.scale.set(faces[+heavy]*size,r,r)
        exposure.visible=true
        exposure.material.opacity=.047*smooth(velocity,.033,.122)
        for(let j=0;j<6;j++){
          const offset=window*((j+1)/6)**1.42
          sample.position.lerpVectors(hammer.position,previous.position,offset)
          sample.quaternion.slerpQuaternions(hammer.quaternion,previous.quaternion,offset)
          sample.updateMatrix();exposure.setMatrixAt(j,sample.matrix)
        }
        exposure.instanceMatrix.needsUpdate=true
      }
    }
    previous.position.copy(hammer.position);previous.quaternion.copy(hammer.quaternion);prevTime=t
  }
  const samples=new Float32Array(6),face=V()
  function swing({tool,contact,vertical=false,riding=false,t,force=1,bob,walk,breathe,swayX,swayY,run}){
    const heavy=tool===3,power=clamp((force-.5)/1.25)
    const weight=heavy?1:.54
    sledge.visible=heavy;club.visible=!heavy
    const t0=clamp(t)
    // A heavy strike takes longer to reverse and a strong stroke winds farther.
    const retract=clamp((t0-.431)/.569)
    let phase=t0+Math.sin(pi*retract)*(heavy?-.048:.039)
    if(contact&&phase>=.39){
      // A solid strike checks the follow-through, rolls the wrist back and
      // brings the grip towards the viewer before the arms recover.
      const k=clamp((phase-.39)/.61)
      phase=.39+.61*(k-.84*k*(1-k)*(1-k))
    }else if(!contact&&phase>.39)phase+=.041*(1-smooth(phase,.39,.78))
    const reach=smooth(phase,0,.188)*(1-smooth(phase,.22,.39))
    const recover=smooth(phase,.43,.569)*(1-smooth(phase,.62,.9))
    const aimLock=smooth(phase,.304,.39)*(1-smooth(phase,.431,.535))
    const ready=1-smooth(phase,.001,.217)+smooth(phase,.785,1)
    const stress=(power-.4)*.18+(heavy?.014:-.077)
    const pulse=Math.max(0,phase-.431)
    const ring=(contact?1:.13)*weight*(.62+.52*power)*Math.exp(-16*pulse)*Math.sin(78*pulse)*(1-retract)
    const size=(riding?.712:1)*clamp(.26+.462*camera.aspect,.482,1)
    const {position,rotation}=hammer
    hammer.scale.setScalar(size)
    const track=vertical?downward:lateral
    track(phase,samples)
    let [x,y,z,roll,pitch,twist]=samples
    if(vertical){
      y+=stress*reach*.86-.115*ring-recover*(power-.4)*.29
      pitch-=.23*stress*reach
    }else{
      x+=stress*reach-.046*ring-recover*(power-.4)*.052
      y+=stress*reach*.085
      roll-=.97*stress*reach
    }
    pitch+=.103*ring
    twist+=.066*ring
    z-=.043*ring
    if(contact){
      const age=contact.age,g=contact.amp,delay=Math.max(0,age-contact.stop*.74)
      const snap=Math.sin(Math.min(pi,delay*(heavy?17:25)))*Math.exp(-delay*5)*g
      const shock=Math.sin(age*139)*Math.exp(-age*29)*g
      z+=.026*shock-.174*snap
      x+=vertical?.014*shock:.16*snap+.029*shock
      y+=(vertical?.328:.092)*snap-.033*shock
      pitch-=.34*snap+.051*shock
      roll+=(vertical?.029:-.24)*snap-.036*shock
      twist+=.13*snap
    }
    if(riding){
      x+=.149*ready
      y+=.044*ready
    }
    const ndc=z*Math.tan(camera.fov*pi/360)
    rotation.set(-pitch,-twist,roll,'ZXY')
    // Place the striking face on the crosshair, compensating for head length,
    // orientation, aspect ratio and the smaller one-handed riding grip.
    face.set(faces[+heavy]*size*aimLock,0,0).applyQuaternion(hammer.quaternion)
    position.set(x*ndc*Math.min(2.22,camera.aspect),y*ndc,-z).add(face)
    position.x+=ready*(swayX+.009*walk*Math.cos(.5*bob))
    position.y+=ready*(breathe+.013*walk*Math.sin(bob)-swayY-.038*run)
    blur(heavy,t0,size)
    for(const {sign,palm,sleeve,joint} of gloves){
      sleeve.visible=palm.visible=sign>0||heavy&&!riding
      if(!palm.visible)continue
      const grip=sign<0?.226+.088*smooth(phase,.196,.4)*(1-smooth(phase,.6,.91)):heavy&&!riding?.476:heavy?.32:.259
      palm.position.y=-grip
      sleeve.position.copy(joint).add(palm.position).multiplyScalar(size)
        .applyQuaternion(hammer.quaternion).add(position)
      arm(sleeve,sign,size)
    }
  }
  // Field terminal for the sandbox call-in. The animated scan line and
  // status lamp are separate from the batched rubber casing.
  const terminal=new T.Group()
  scene.add(terminal);terminal.name='terminal'
  box(terminal,rubber,0,0,0,.208,.188,.053,.015)
  box(terminal,blue,0,0,.02,.194,.176,.03,.013)
  box(terminal,rubber,.035,-.129,0,.058,.108,.057,.012)
  for(const sign of [-1,1]){
    box(terminal,iron,.097*sign,0,.004,.018,.14,.056,.009)
    for(let i=0;i<6;i++)box(terminal,rubber,.097*sign,.048-.02*i,.009,.019,.01,.052,.003)
    for(const y of [-.079,.079])tube(terminal,bare,.035,.007,.0035,.0035,sign*.082,y,10)
    box(terminal,yellow,sign*.058,.075,.037,.037,.006,.005)
  }
  for(let i=0;i<5;i++)box(terminal,i===4?red:rubber,-.066+.033*i,-.065,.039,.025,.016,.01,.003)
  for(let i=0;i<3;i++)box(terminal,black,.008,.077+.004*i,.035,.035,.002,.004)
  for(const [y,h,r,mat] of [[.103,.023,.011,iron],[.157,.088,.006,rubber],[.205,.012,.0065,yellow]])
    part(terminal,new T.CylinderGeometry(r,r,h,12),mat,-.077,y,0)
  const screen=paint(512,310,(g,w,h)=>{
    g.fillStyle='#09252f';g.fillRect(0,0,w,h);g.strokeStyle='#1b4753';g.lineWidth=1
    for(let j=0;j<512;j+=22){g.fillRect(j,0,1,h);g.beginPath();g.moveTo(j,0);g.lineTo(j,h);g.moveTo(0,j);g.lineTo(w,j);g.stroke()}
    for(let i=0;i<26;i++){
      const x=R(0,540),y=R(50,315)
      g.fillStyle='#2a5664';g.fillRect(x,y,R(15,68),R(8,19))
    }
    g.strokeStyle='#93f7ef';g.lineWidth=3
    for(const r of [46,91]){g.beginPath();g.arc(200,171,r,0,tau);g.stroke()}
    g.beginPath();g.moveTo(200,58);g.lineTo(200,284);g.moveTo(83,171);g.lineTo(313,171);g.stroke()
    g.fillStyle='#ffc657';g.fillRect(193,164,14,14)
    g.fillStyle='#081b21';g.fillRect(0,0,w,46);g.fillRect(342,51,170,235)
    g.font='bold 26px Consolas';g.fillStyle='#8ffff2';g.fillText('SKY / 05',17,33)
    g.fillStyle='#ffa546';g.font='bold 26px Microsoft YaHei';g.fillText('对地导弹',371,32)
    g.font='bold 20px Consolas';g.fillStyle='#bfffe9';g.fillText('LINK   ON',367,90);g.fillText('STANDBY',367,131)
    for(let j=0;j<9;j++)g.fillRect(368+j*12,169,8,20)
    g.fillStyle='#ffc348';g.font='bold 24px Microsoft YaHei';g.fillText('自由模式',370,248)
  })
  part(terminal,new T.PlaneGeometry(.162,.101),new T.MeshBasicMaterial({map:screen}),0,.008,.036)
  batch(terminal)
  const lamp=new T.MeshBasicMaterial({color:0x63ffcb})
  const scan=box(terminal,lamp,-.019,0,.0367,.117,.0012,.001,.0003)
  box(terminal,lamp,.076,.071,.037,.007,.007,.004)
  function pose(params){
    const {he,tool,t,zoom,kick,breathe,run,bob,walk,aspect,swayX,swayY,riding=false}=params
    for(let i=0;i<rack.length;i++)rack[i].visible=i===(tool===3?1:tool)
    for(const {sleeve} of gloves)sleeve.visible=false
    throttle.visible=rightSleeve.visible=false
    exposure.visible=false
    if(!hammer.visible)prevTime=-1
    terminal.visible=tool===4
    if(tool<0){flare.intensity=0;return 0}
    if(tool===4){
      flare.intensity=0
      terminal.scale.setScalar((riding?.72:1)*(.74+.26*aspect))
      terminal.position.set(((riding?.303:.234)-.051*zoom)*aspect+swayX,-.158+.013*zoom+breathe+.011*walk*Math.sin(bob)+kick*.079-swayY,riding?-.632:-.584)
      terminal.rotation.set(-.31+kick*.24,-.34,.083+kick*.2)
      scan.position.y=.008+.045*Math.sin(params.clock*3.75)
      lamp.color.setHex(params.pending?0xff6611:0x55ffe1)
      throttle.visible=rightSleeve.visible=true
      throttle.position.set(.036,-.127,0).multiplyScalar(terminal.scale.x).applyQuaternion(terminal.quaternion).add(terminal.position)
      throttle.quaternion.copy(terminal.quaternion);throttle.scale.copy(terminal.scale)
      rightSleeve.position.copy(gloves[0].joint).multiplyScalar(terminal.scale.x).applyQuaternion(throttle.quaternion).add(throttle.position)
      arm(rightSleeve,1,terminal.scale.x)
      return 0
    }
    if(tool){
      flare.intensity=0
      const heavy=tool===3,p=rack[heavy?1:tool]
      if(tool===1||heavy){
        swing(params)
      }else{
        hookGrip.visible=!riding
        p.scale.setScalar(riding?.69:1)
        p.position.set((.318-.102*zoom)*aspect+swayX,-.282+breathe+.016*walk*Math.sin(bob)+kick*.036-swayY,-.121+kick*.066)
        p.rotation.set(.135+kick*.11,.217-.078*zoom,-.16+.09*kick)
        if(riding){
          p.position.x+=.116*aspect
          p.position.y+=.049
          p.position.z-=.096
          carryGrip(p)
        }
      }
      return 0
    }
    let dip=smooth(t,.05,.29)*(1-smooth(t,.77,1)),seat=smooth(t,.58,.83)
    const focus=zoom*(1-dip)
    const move=(1-focus)*walk
    root.position.set(lerp(Math.min(.358,.345*aspect),-sx,focus)+move*.012*Math.cos(bob*.5)+swayX*(1-focus)+.022*dip,
      lerp(-.306,-sy,focus)+move*.012*Math.sin(bob)+breathe*(1-focus)+kick*.024-.018*dip-swayY*(1-focus)-.05*run,
      lerp(-.089,.202,focus)+.047*kick-.052*run+.056*dip)
    root.rotation.set(.098*(1-focus)+.061*kick+.031*dip-.1*run,.157*(1-focus)-.116*dip+.034*run,-.081*(1-focus)+.583*dip+.148*run-.034*move*Math.cos(bob*.5))
    const carry=riding?1-focus:0
    hand.visible=!riding
    root.scale.setScalar(1-.297*carry)
    root.position.x+=.115*carry*aspect
    root.position.y+=.061*carry
    root.position.z-=.126*carry
    if(riding)carryGrip(root)
    olive.color.setHex(he?0xb64a24:0x838542)
    round.visible=t>.295
    const rise=1-smooth(t,.315,.592)
    round.position.set((riding?.138:-.54)*rise,-.65*rise,-.279*(1-seat)+.34*rise)
    round.rotation.set(.46*rise,.17*rise,-.18*rise)
    const reach=smooth(t,.14,.32)*(1-smooth(t,.77,.97))
    hand.position.set(reach*(round.position.x+.012),reach*(round.position.y+.059)-Math.sin(dip*pi)*.024,reach*(-.417+round.position.z))
    hand.rotation.set(0,0,.15*reach)
    flare.intensity=kick*kick*1.88
    clearLens.visible=focus>.86
    lensEdge.opacity=smooth(focus,.8,.99)
    lens.opacity=1-.96*smooth(focus,.83,.96)
    reticle.opacity=smooth(focus,.82,.986)
    return reticle.opacity
  }
  return {scene,camera,root,pose}
}
