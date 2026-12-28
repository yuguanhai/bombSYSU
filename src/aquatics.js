import * as T from 'three'
import {Q,paint,seeded} from './graphics.js'

// The two surveyed pools share the building footprint. Their roof spans
// clear the full width of each pool. The service galleries are two storeys.
export function poolGrid(){
  const xs=[-222,-213.3,-189.1,-183.4,-159.5,-151.3]
  const zs=[153.72,157.06,163.57,170.1,176.62,183.14,189.66,196.18,202.7,209.22,213.53]
  const cells=[]
  for(let j=1;j<zs.length;j++)for(let i=1;i<xs.length;i++){
    if(j===1||j===10){
      if(xs[i]-xs[i-1]>20){
        const w=(xs[i]-xs[i-1])/3
        for(let k=0;k<3;k++)cells.push([xs[i-1]+k*w,zs[j-1],xs[i-1]+(k+1)*w,zs[j]])
        continue
      }
    }
    cells.push([xs[i-1],zs[j-1],xs[i],zs[j]])
  }
  for(let i=0;i<6;i++)cells.push([-229.7,162.8+i*6.9,-222,162.8+(i+1)*6.9])
  return cells
}

// Ground finish stays with the pool basin if the surrounding hall is lost.
// Lane markings and subsurface ripples are baked once for both basins.
export function poolFloor(terrain,box,m){
  const R=seeded(34567)
  const map=paint(768,1536,(g,w,h)=>{
    const gradient=g.createLinearGradient(0,0,0,h)
    gradient.addColorStop(0,'#71ced7');gradient.addColorStop(.42,'#189ac0');gradient.addColorStop(1,'#46b7c4')
    g.fillStyle=gradient;g.fillRect(0,0,w,h)
    for(let i=0;i<=w;i+=12){g.fillStyle='#e3ffff2c';g.fillRect(i,0,.88,h)}
    for(let i=0;i<=h;i+=12)g.fillRect(0,i,w,.88)
    g.fillStyle='#074974'
    for(let k=0;k<8;k++){
      const x=(k+.5)*w/8
      g.fillRect(x-4,56,8,h-112)
      for(let a of [56,h-56])g.fillRect(x-23,a-4,46,8)
    }
    for(let i=0;i<9200;i++){
      const x=R(0,w),y=R(0,h)
      g.strokeStyle=i%3?'#c6ffff38':'#d8ffff6e'
      g.lineWidth=R(.6,2.3);g.beginPath();g.moveTo(x,y)
      g.quadraticCurveTo(x+R(3,13),y+R(-9,8),x+R(11,25),y+R(-3,4));g.stroke()
    }
    for(let k=1;k<8;k++)for(let j=0;j<h;j+=8){
      g.fillStyle=j%16?'#fffcde':j<153||j>h-153?'#f64b26':k===4?'#ffbb17':'#123896'
      g.fillRect(k*w/8-2,j,4,7)
    }
  })
  map.anisotropy=8
  m.poolSurface=new T.MeshStandardMaterial({map,roughness:.18,metalness:.11,emissive:0x08313d})
  for(const [type,ring] of terrain.land){
    if(type!=='swimming')continue
    const x=(ring[0][0]+ring[2][0])/2,z=(ring[0][1]+ring[2][1])/2
    const w=ring[2][0]-ring[0][0],d=ring[2][1]-ring[0][1]
    box('lifeTile',0xebeada,x,.018,z,w+1.75,.041,d+1.74)
    box('poolSurface',0xffffff,x,.046,z,w,d,1,Q(-Math.PI/2),'plane')
    for(const s of [-1,1]){
      box('metal',0x347e8a,x+s*(w*.5+.08),.055,z,.14,.04,d)
      box('cast',0xffffff,x,.058,z+s*(d*.5+.13),w+.32,.073,.26)
      for(let k=0;k<8;k++){
        const a=x+w*((k+.5)/8-.5),b=z+s*(d*.5+.43)
        box('cast',0xebeae4,a,.31,b,.43,.53,.53)
        box('metal',0x216da5,a,.618,b,.63,.094,.682,Q(-s*.091))
      }
    }
  }
}

export function poolRoof(K){
  const {tiles,add}=K
  for(const o of tiles[1]){
    const w=o.s.x
    if(w<19)continue
    const z=-o.s.z/2+.13
    add(o,'lifeClad',0xf8fcff,0,-.138,0,w,.038,o.s.z)
    for(const h of [-.21,-1.21])add(o,'metal',0xe1e6dd,0,h,z,w,.158,.238)
    const dx=w/12
    for(let j=0;j<12;j++){
      const x=(j-5.5)*dx
      add(o,'metal',0xc2d2d1,x,-.71,z,Math.hypot(dx,1),.106,.118,Q(0,0,(j%2?1:-1)*Math.atan(1/dx)))
      if(j%3===1){
        add(o,'metal',0x4c686e,x,-1.31,z,1.71,.16,.48)
        add(o,'tubeLight',0xffffff,x,-1.407,z,1.56,.05,.39)
      }
    }
    for(const s of [-1,1]){
      add(o,'metal',0xc6dbdf,s*6.13,-.445,0,1.93,.33,o.s.z)
      add(o,'metal',0x365a6c,s*6.13,-.615,0,1.29,.018,o.s.z)
    }
  }
}
