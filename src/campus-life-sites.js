import {inWorks} from './site-layout.js'
import {bankLevel,nearGrade} from './terraces.js'
import approaches from '../assets/approaches.json'
import {terrain,buildings} from './levels.js'
import map from '../assets/landscape.json'

// Local X follows the long edge of the pavement, local Z faces the visitor.
// Each short run is curated for that street. Small offsets leave space around
// the surveyed trees, entrances, lane markings and kerbs.
const streets=[
  // Gatehouse, sports hall approaches, stadium and ball courts.
  [-.25,'N -69 288 0; C -52 296 0; L -66 300 180; M -48 288 180; F -43 298 0; T -74 293 180'],
  [0,'B -35 270 180; C -20 266 180; F -11 264 180; N 4 266 180; C 26 265 180; M -39 249 0'],
  [0,'P -35 118 0; C -22 118 0; L -11 119 0; N 11 122 0; L 23 118 0; B 7 98 0; F -8 100 0; L -21 100 0; M 29 100 0'],
  [0,'L -31 144 180; C -23 139 180; C 13 139 180; L 23 145 180; N -32 134 180; T 15 123 0'],
  [0,'P 42 179 0; G 55 180 0; G 60 180 0; X 73 182 0; L 85 181 0; N 96 89 180; P 70 116 0; M 52 113 0'],
  [0,'L 55 223 180; N 69 223 180; X 90 223 180; A 118 269 180; G 106 269 180; G 100 269 180; L 84 269 180; C 55 267 180'],
  [0,'A -138 117 0; A -126 117 0; G -138 131 0; G -132 131 0; L -120 128 0; N -98 116 0; C -80 115 0; M -151 122 0'],
  [0,'P -189 141 0; C -174 142 0; L -162 144 0; N -209 145 0; X -128 145 0; X -83 157 90; X -234 282 0'],
  [0,'P -186 322 180; X -234 318 180; A -196 336 0; G -201 343 0; C -237 365 180; X -270 337 90; L -272 303 90'],
  [0,'L 229 181 90; X 133 174 90; C 94 254 90; P 61 283 180; L 75 284 180; T 64 278 180'],
  // Classroom courtyards and the two paths along the central lawn.
  [0,'N 53 -85 90; P 54 -121 90; C 54 -136 90; L 54 -154 90; M 54 -165 90; N 55 -209 90; P 54 -246 90; C 55 -231 90'],
  [0,'B 31 -151 -90; M 31 -194 -90; N 29 -91 -90; C 31 -174 -90; L 31 -217 -90; L 31 -241 -90; T 31 -139 -90'],
  [0,'B 87 -274 0; P 128 -276 0; N 115 -275 0; C 143 -275 0; L 155 -278 0; M 73 -276 0; F 99 -275 0; T 85 -281 0'],
  [0,'P 84 -64 0; C 102 -65 0; M 117 -61 0; N 132 -63 0; L 121 -49 180; C 80 -38 180; T 94 -62 0'],
  [0,'C 96 -231 180; N 122 -231 180; L 95 -188 0; C 121 -189 180; L 87 -147 180; C 122 -143 0; L 119 -102 180; N 89 -100 0'],
  [0,'N -49 -87 90; C -49 -106 90; B -47 -146 90; L -53 -181 90; M -51 -200 90; C -51 -228 90; P -49 -243 90; T -49 -135 90'],
  [0,'L 9 -122 90; F 9 -88 90; F -27 -105 -90; L -27 -156 -90; L 9 -226 90; F -27 -230 -90; F 9 -298 90; M -30 -248 -90'],
  [0,'C -34 88 0; N -48 89 0; C 13 88 0; L 25 88 0; F -21 88 0; F 1 89 0'],
  // Northern laboratories, gates and administration.
  [0,'M -42 -413 0; F -20 -421 0; F 1 -421 0; L 34 -424 0; N 53 -426 0; B 54 -461 0; C -54 -444 0; N -44 -464 0'],
  [0,'P 101 -459 0; C 118 -459 0; N 137 -460 0; M 156 -454 0; B 218 -478 180; C 243 -479 180; L 196 -479 180'],
  [0,'N 300 -478 90; C 292 -452 90; P 301 -424 90; L 295 -404 90; M 296 -379 90; P 204 -351 180; M 169 -369 90'],
  [.31,'B 152 -77 0; P 156 -130 0; C 174 -165 0; N 191 -208 0; L 167 -93 0; M 220 54 0; C 257 -102 90; N 273 -149 90; C 310 -253 0'],
  [-.61,'P -104 -355 0; N -150 -325 0; C -167 -343 0; B -216 -324 0; L -201 -285 0'],
  [0,'C -65 -277 0; N -79 -267 0; L -51 -286 0; C -86 -114 0; M -81 -83 0; C -142 -200 90; L -150 -192 90'],
  // The west bank and the detached engineering buildings.
  [-.66,'P -255 -105 0; C -300 -65 0; B -355 -22 0; N -371 -5 0; L -296 -46 0; H -254 -84 0; M -317 -47 0; C -400 -123 0'],
  [-.66,'C -470 123 0; N -430 91 0; M -364 80 0; H -411 66 0; L -458 94 0; P -524 142 0; C -581 197 0; B -544 168 0'],
  [-.66,'P -332 119 180; N -265 94 0; M -236 118 0; C -190 94 0; H -165 88 0; N -141 84 0; C -121 27 90; L -310 183 0'],
  [-.66,'P -389 236 0; L -445 288 0; N -509 306 0; C -450 299 0; M -420 267 0'],
  [0,'B -668 224 180; C -639 225 180; N -695 222 180; P -674 279 0; C -680 325 0; H -605 303 0; M -592 269 0; N -572 83 0; P -479 10 90'],
  // Residential side. Stalls follow each garden's actual long axis.
  [-.087,'P -122 438 0; C -98 442 0; N -88 432 0; M -78 459 90; C -110 496 0; L -92 498 0; T -88 494 0; N -82 523 90'],
  [-.087,'P -162 491 0; N -180 494 0; H -149 479 0; C -157 552 0; H -173 553 0; P -151 604 0; N -167 605 0; L -128 611 90'],
  [-.087,'P -106 548 0; C -85 550 0; H -96 598 0; L -113 598 0; N -73 577 90; B -65 606 -90; C -78 650 0; M -66 655 0; T -86 597 0'],
  [-.087,'C -210 467 0; N -216 474 0; L -206 531 0; H -194 550 0; M -231 484 0; P -202 574 0; C -219 623 0; B -206 655 0'],
  [-.765,'P -282 507 180; N -301 528 180; C -315 540 180; C -280 581 0; H -264 568 0; H -258 562 0; L -237 552 0; M -225 572 0'],
  [-.087,'P -105 651 180; N -72 654 180; C -57 683 90; H -89 716 0; H -95 716 0; L -105 718 0; T -79 719 0; M -46 724 0'],
  [-.087,'B -33 680 0; C -13 717 0; N 15 717 0; C 45 715 0; M 65 716 0; C -53 834 90; H -103 743 0; N -121 740 0; C -132 861 0'],
  [-.087,'P -14 779 0; N -39 768 0; H -31 830 0; C -8 830 0; C 59 769 0; H 83 765 0; P 72 821 0; N 49 818 0; L 96 822 0'],
  [-.087,'P 7 881 0; C 67 883 0; H 91 882 0; M 44 879 0; N -11 899 0; P 91 943 0; C 14 947 0; H 18 1005 0; N 57 1007 0'],
  [-.59,'C -173 881 0; P -147 866 0; N -160 870 0; C -183 922 0; P -128 924 0; L -85 917 0; H -74 934 0; C -61 962 0; C -123 986 0; N -161 1010 0; L -71 1030 0'],
  [-.75,'B -283 724 0; N -300 751 0; P -336 816 0; C -376 813 0; H -349 628 0; M -330 640 0; C -393 619 0; N -430 645 0; C -473 681 0; L -429 729 0']
]
streets.push(
  [0,'V -58 278 90; K -29 282 0; K 37 145 90; V -61 124 90; V -10 99 0; V 63 98 0; K 134 85 0'],
  [0,'V 53 -75 90; V 53 -186 90; K 70 -64 0; V 141 -301 19; K 35 -274 90; V -49 -180 0'],
  [0,'V 58 -412 0; K 93 -480 0; V 237 -467 0; K 294 -459 90; V -48 96 0'],
  [-.09,'V -208 476 0; K -184 478 0; V -71 496 90; V -59 576 90; K -71 727 0; V 21 717 0'],
  [-.7,'V -260 508 0; V -358 130 0; V -279 -83 0; K -502 161 0; V -653 225 45']
)
const sizes={B:[8.1,2.85],P:[8.4,3.14],C:[5.15,2.4],N:[3.9,1.08],L:[4.1,1.8],M:[2.24,.82],
  T:[1.45,.84],H:[3.96,3.96],F:[3.41,1.21],X:[2.22,1.12],G:[4,2.85],A:[4.7,1.92],V:[5.82,2.68],K:[5.57,5.46]}

export function sites(){
  const bins=new Map(),areas=[]
  const indices=(x,z)=>[Math.floor(x/20),Math.floor(z/20)]
  function line(x,z,a,b,r){
    const [left,top]=indices(Math.min(x,a)-r-5,Math.min(z,b)-r-5)
    const [right,bottom]=indices(Math.max(x,a)+r+5,Math.max(z,b)+r+5)
    const ob=[x,z,a-x,b-z,r]
    for(let u=left;u<=right;u++)for(let v=top;v<=bottom;v++){
      const k=4096*u+v
      if(!bins.has(k))bins.set(k,[])
      bins.get(k).push(ob)
    }
  }
  function path(points,r){
    for(let i=1;i<points.length;i++)line(...points[i-1],...points[i],r)
  }
  function exclude(ring,r){
    const xs=ring.map(t=>t[0]),zs=ring.map(t=>t[1])
    areas.push({ring,l:Math.min(...xs),u:Math.min(...zs),a:Math.max(...xs),d:Math.max(...zs)})
    path([...ring,ring[0]],r)
  }
  function rect(x,z,a,b,r=0){exclude([[x,z],[a,z],[a,b],[x,b]],r)}
  rect(-90,-63,-53,87);rect(36,-63,70,87);rect(-142,300,-83,400)
  rect(-428,357,-367,512);line(-392,494,-268,671,24)
  rect(-18,70,1,106);rect(-15,-282,-3,-44);rect(30,-413,37,-258)
  path([[-50.2,258],[-60.9,267],[-60.9,286],[-69,292],[-69,304.5],[-79.2,307.1],[-108.3,318.7]],2.1)
  path([[-135.2,471.6],[-190.5,475.7],[-197.5,474.7],[-208.9,471.1],[-214.7,468.4],[-223.6,461.7],[-246,483],[-280,515]],1.75)
  for(const [x,z] of [[-64,309],[35,-82],[44.7,-209],[100,-44],[111,-284],[-7,-93],[-9,-103]])line(x,z,x,z,5.4)
  for(const b of buildings)exclude(b.rings[0],b.id===1?1.7:3.75)
  // Keep bike bays and bins clear of the entrance stairs and open plazas.
  for(const [,x,z,u,v,w,d] of approaches.doors){
    const length=d+3
    line(x,z,x-v*length,z+u*length,Math.min(w*.43,3.35))
  }
  rect(-72,-202,-43,-176);rect(154,-507,215,-475)
  rect(-24,145,8,161)
  for(const [type,p] of terrain.land){
    if(type==='grass')continue
    if(type==='soccer'){
      const xs=p.map(q=>q[0]),zs=p.map(q=>q[1])
      const x=(Math.min(...xs)+Math.max(...xs))/2,z=(Math.min(...zs)+Math.max(...zs))/2
      rect(x-52,z-92,x+52,z+92,.55)
    }else exclude(p,type==='water'?3.4:.7)
  }
  for(const [i,[w,points]] of terrain.roads.entries())path(points,w*.5+(terrain.roadInfo[i]?.tunnel?12:.74))
  for(const p of [...map.rails,...map.banks,...map.bounds])path(p,2)
  for(const [x,z] of map.trees)line(x,z,x,z,.78)
  for(const [x,z] of map.lamps)line(x,z,x,z,.59)
  for(const [x,z] of map.bushes)line(x,z,x,z,1.16)
  for(const side of [-1,1])for(const z of [-80,-114,-149,-204,-242,-278,-311]){
    const x=-9+side*28.8
    line(x-2,z,x+2,z,1.25)
  }
  for(const [x,z] of [[-32,-42],[21,-61],[-55,271],[-38,-319],[25,127],[-93,401],[-98,659],[210,-317]])line(x-1,z,x+1,z,1)
  function clear(x,z,u,v,w,d){
    const [i,j]=indices(x,z)
    for(const [ox,oz,dx,dz,r] of bins.get(i*4096+j)||[]){
      const a=(ox-x)*u+(oz-z)*v,b=(oz-z)*u-(ox-x)*v,ex=dx*u+dz*v,ez=dz*u-dx*v
      const h=w/2+r,k=d/2+r
      if(Math.abs(2*a+ex)>2*h+Math.abs(ex)||Math.abs(2*b+ez)>2*k+Math.abs(ez))continue
      if(Math.abs(a*ez-b*ex)<=h*Math.abs(ez)+k*Math.abs(ex))return false
    }
    for(const o of areas){
      if(x<o.l||z<o.u||x>o.a||z>o.d)continue
      let inside=false
      for(let i=0,j=o.ring.length-1;i<o.ring.length;j=i++){
        const a=o.ring[i],b=o.ring[j]
        if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside
      }
      if(inside)return false
    }
    return true
  }
  const placed=[]
  const offsets=[[0,0]]
  for(let i=1;i<=8;i++)for(let j=0;j<8*i;j++){
    const a=Math.PI*j/(4*i)
    offsets.push([1.4*i*Math.cos(a),1.4*i*Math.sin(a)])
  }
  for(const [axis,row] of streets)for(const key of row.split('; ')){
    const [type,px,pz,angle]=key.split(' '),[w,d]=sizes[type]
    const a=axis+angle*Math.PI/180,u=Math.cos(a),v=Math.sin(a)
    for(const [dx,dz] of offsets){
      const x=+px+u*dx-v*dz,z=+pz+v*dx+u*dz
      if(inWorks(x,z,w*.5+1)||bankLevel(x,z)>0&&!nearGrade(x,z)||!clear(x,z,u,v,w,d))continue
      // A flat parking pad cannot be seated across a steep terrace.
      if(nearGrade(x,z,7)){
        const base=bankLevel(x,z)
        const slope=(du,dv)=>Math.abs(bankLevel(x+u*du-v*dv,z+v*du+u*dv)-base)>.21
        if(slope(w/2,d/2)||slope(-w/2,d/2)||slope(-w/2,-d/2)||slope(w/2,-d/2))continue
      }
      const half=(w-d)/2
      line(x-u*half,z-v*half,x+u*half,z+v*half,d*.5+.97)
      placed.push({type,x,z,a,w,d})
      break
    }
  }
  return placed
}
