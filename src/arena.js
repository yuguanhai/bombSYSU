import * as T from 'three'
import {paint,V,Q,seeded,shapes} from './graphics.js'

// The public entrance opens onto a raised sports floor. Keep the rooms
// under it and the peripheral galleries, with a clear span to the trusses.
export const arenaBay=(l,t,r,d)=>l>=-35.72&&r<=20.13&&t>=166.22&&d<=220.86
export function arenaMaterials(m){
  const random=seeded(744)
  const oak=paint(2048,1024,(g,w,h)=>{
    g.fillStyle='#136d69';g.fillRect(0,0,w,h)
    g.translate(w/2,h/2);g.scale(64,64)
    for(let i=0;i<109;i++)for(let j=-12;j<=11;j++){
      const u=130+Math.floor(random(0,41))
      g.fillStyle='rgb('+(u+59)+','+u+','+(u-55)+')'
      g.fillRect(i%3*.5+j*1.5,-7.5+i*.139,1.499,.138)
    }
    g.fillStyle='#005f624d'
    for(let i=-15;i<15;i+=2)g.fillRect(i,-7.5,1,15)
    g.strokeStyle='#fff9dd';g.lineWidth=.064;g.strokeRect(-14,-7.5,28,15)
    g.beginPath();g.moveTo(0,-7.5);g.lineTo(0,7.5);g.stroke()
    const circle=(x,r,a=0,b=2*Math.PI)=>{g.beginPath();g.arc(x,0,r,a,b);g.stroke()}
    circle(0,1.81)
    for(let i=0;i<2;i++){
      g.rotate(Math.PI)
      g.fillStyle='#197975';g.fillRect(8.2,-2.45,5.8,4.9);g.strokeRect(8.2,-2.45,5.8,4.9)
      circle(8.2,1.8);circle(12.42,1.28,Math.PI/2,Math.PI*1.5)
      circle(12.42,6.75,1.75,4.53)
      for(const k of [-1,1])g.strokeRect(11.2,k*6.64,2.77,.021)
    }
  })
  m.arenaOak=new T.MeshStandardMaterial({map:oak,roughness:.48,emissive:0x281a10})
  m.arenaClock=new T.MeshBasicMaterial({map:paint(640,288,g=>{
    g.fillStyle='#13202a';g.fillRect(0,0,640,288)
    g.textAlign='center';g.fillStyle='#d4ded3';g.font='bold 39px Microsoft YaHei'
    g.fillText('主 队             节 次             客 队',320,60)
    g.font='bold 92px Consolas';g.fillStyle='#f69f50';g.fillText('58   3   52',320,158)
    g.fillStyle='#91efb7';g.font='bold 73px Consolas';g.fillText('04:24',320,250)
  })})
}
export function arena(K){
  const {s,b,H,tiles,add}=K,rot=Q(0,-b.angle),cx=-7.8,cz=193.54
  const local=(x,y,z)=>V(x,y,z).applyQuaternion(rot)
  const frame=(x,y,z,w,h,d,turn=Q())=>{
    const p=local(x,H+y,z)
    const dist=t=>(t.p.x-p.x)**2+(t.p.z-p.z)**2
    const base=tiles[0].reduce((a,t)=>dist(a)<dist(t)?a:t)
    const o=s.fixed('wall',1,p,V(w,h,d),rot.clone().multiply(turn))
    o.base=base;o.top=base;o.corners=[base];o.finish='cast'
    return o
  }
  // Floor lines, grain and finish are carried by the individual deck panels.
  for(const tile of tiles[0]){
    const c=tile.p.clone().applyQuaternion(rot.clone().invert())
    if(!arenaBay(c.x-.5*tile.s.x,c.z-.5*tile.s.z,c.x+.5*tile.s.x,c.z+.5*tile.s.z))continue
    add(tile,'solid',0x328f88,0,.132,0,tile.s.x,.023,tile.s.z)
  }
  // Slice the court graphic into the same bays as the load-bearing deck.
  for(const tile of tiles[0]){
    const c=tile.p.clone().applyQuaternion(rot.clone().invert())
    const l=Math.max(-8,c.x-cx-tile.s.x/2),r=Math.min(8,c.x-cx+tile.s.x/2)
    const t=Math.max(-16,c.z-cz-tile.s.z/2),d=Math.min(16,c.z-cz+tile.s.z/2)
    if(l>=r-.02||t>=d-.02)continue
    const key='courtTile'+tile.bay
    if(!shapes[key]){
      const sheet=shapes[key]=new T.PlaneGeometry()
      const uv=sheet.attributes.uv
      for(let j=0;j<4;j++){
        const x=l+(r-l)*uv.getX(j),z=d-(d-t)*uv.getY(j)
        uv.setXY(j,.5-z/32,.5-x/16)
      }
    }
    add(tile,'arenaOak',0xffffff,cx-c.x+(l+r)/2,.158,cz-c.z+(t+d)/2,r-l,d-t,1,Q(-Math.PI/2),key)
  }
  for(const o of tiles.at(-1))if(o.span){
    const w=o.s.x
    for(const y of [-.21,-1.57])add(o,'metal',0xc5d2d1,0,y,0,w+.03,.17,.28)
    for(let k=0;k<6;k++)add(o,'metal',0xc0c7c7,(k-2.5)*w/6,-.89,0,.109,Math.hypot(1.36,w/6),.106,Q(0,0,(k%2?-1:1)*Math.atan(w/8.16)))
    add(o,'metal',0x394851,0,-1.74,0,2.87,.204,.94)
    add(o,'tubeLight',0xfffaed,0,-1.87,0,2.68,.117,.87)
  }
  for(const side of [-1,1]){
    const hoop=frame(cx,1.89,cz+side*15.57,1.94,3.72,1.45,Q(0,side>0?0:Math.PI))
    add(hoop,'solid',0x15445b,0,-1.31,.28,1.34,1.09,2.04)
    add(hoop,'metal',0xf3f0e0,0,.14,0,.22,3.15,.26)
    add(hoop,'metal',0xf3f0e0,0,1.34,-1.06,.22,.204,2.22)
    const glass=frame(cx,3.5,cz+side*13.45,1.87,1.09,.079,Q(0,side>0?0:Math.PI))
    glass.base=hoop;glass.top=hoop;glass.corners=[hoop]
    add(glass,'glass',0xf1ebdd,0,0,0,1.87,1.09,.079)
    for(const k of [-1,1]){
      add(glass,'metal',0xfdfeef,.92*k,0,-.04,.055,1.11,.065)
      add(glass,'metal',0xfdfeef,0,.54*k,-.04,1.87,.054,.066)
    }
    for(let i=0;i<14;i++){
      const a=i*Math.PI/7,x=.239*Math.cos(a),z=.239*Math.sin(a)
      add(glass,'metal',0xe35926,x,-.45,z-.36,.125,.039,.039,Q(0,-a+Math.PI/2))
      add(glass,'solid',0xf8eed8,x*.855,-.654,z*.855-.36,.013,.406,.013)
    }
    const board=frame(cx,9.4,cz+side*25.78,8.31,3.86,.26,Q(0,side<0?0:Math.PI))
    add(board,'metal',0x213439,0,0,0,8.3,3.86,.252)
    for(const k of [-1,1])add(board,'metal',0x3b444c,k*3.21,6,0,.114,8.22,.117)
    add(board,'arenaClock',0xffffff,0,0,.133,8.04,3.61,1,Q(),'plane')
    for(let j=-3;j<=3;j++)for(let k=0;k<9;k++){
      const h=.46*(k+1),w=6.92,step=frame(cx+side*(11.73+k*1.237),h*.5+.043,cz+j*7.07,w,h,1.17,Q(0,-side*Math.PI/2))
      const color=k<3?0x176467:k<6?0x24587a:0xcb763b
      add(step,'cast',0xb1b8af,0,0,0,w,h,1.21)
      add(step,'metal',0xe9cd90,0,h/2,.553,w,.047,.082)
      for(let u=-4;u<=4;u++){
        add(step,'solid',color,u*.618,h/2+.33,-.15,.562,.102,.493)
        add(step,'solid',color,u*.618,h/2+.55,-.36,.562,.433,.09,Q(.11))
        add(step,'iron',0x354144,u*.618,h/2+.154,-.15,.081,.31,.221)
      }
    }
  }
}
