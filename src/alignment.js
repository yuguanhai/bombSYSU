import * as T from 'three'
import {Q} from './graphics.js'
import {nearGrade} from './terraces.js'
import landscape from '../assets/landscape.json'

// Coordinates and turns follow OSM ways 1387990362, 1387990369 and
// 1387990366. Widths follow the measured plan outline 1387990368.
// Vertical clearance and riser count are modelled, not survey heights.
export function campusOverpass(box,block){
  const [north,span,south]=landscape.overpass
  const [x,z]=span[1],[X,Z]=span[2],L=Math.hypot(X-x,Z-z)
  const u=(X-x)/L,v=(Z-z)/L,a=Math.atan2(v,u)
  const h=5.72,half=5,edge=3.06,bone=0xdcd7bd,slate=0x53635f
  const pos=(s,t)=>[x+s*u-t*v,z+s*v+t*u]
  function part(m,c,p,y,len,H,d,angle=a,solid=false){
    box(m,c,p[0],y,p[1],len,H,d,Q(0,-angle))
    if(solid)block(p[0],y,p[1],len,H,d,-angle,'overpass')
  }
  function rail(p,len,y,angle=a){
    const [X,Z]=p,dx=Math.cos(angle),dz=Math.sin(angle)
    block(X,y+.59,Z,len,1.18,.15,-angle,'rail')
    part('cast',bone,p,y+.081,len,.17,.28,angle)
    for(const above of [.31,.57,.85,1.16])part('metal',slate,p,y+above,len,.057,.08,angle)
    const n=Math.ceil(len/2.25)
    for(let i=0;i<=n;i++){
      const d=len*(i/n-.5)
      part('metal',slate,[X+dx*d,Z+dz*d],y+.58,.084,1.16,.113,angle)
    }
  }
  const middle=pos(L*.5,0),len=L+2*edge
  part('cast',bone,middle,h-.38,len,.76,half*2,a,true)
  for(const t of [-3.55,0,3.55])part('cast',0xaaa38c,pos(L/2,t),h-.937,len,.38,.58)
  // The middle support is on the median between the two carriageways.
  for(const s of [0,14,31.8,54,L]){
    part('cast',0xc0baa5,pos(s,0),h*.38,1.12,h*.76,2.24,a,true)
    part('cast',bone,pos(s,0),h-1.21,1.5,.64,7.88)
    part('cast',0x9e9a89,pos(s,0),.31,1.48,.62,2.58)
  }
  for(const t of [-1,1]){
    rail(pos(t<0?-edge:L+edge,0),half*2,h,a+Math.PI/2)
    rail(pos(L/2-t*edge,t*half),L,h)
  }
  // Both stairways rise from the pavement towards the deck. Treads and
  // hit boxes have the same dimensions so the player can walk the crossing.
  for(const [flight,s,side] of [[north,0,-1],[south,L,1]]){
    const [sx,sz]=flight[0],[ex,ez]=pos(s,side*(half-.03))
    const run=Math.hypot(ex-sx,ez-sz),angle=Math.atan2(ez-sz,ex-sx),count=40
    const dx=Math.cos(angle),dz=Math.sin(angle),step=run/count,rise=h/count
    const at=(i,t)=>[sx+dx*step*i-dz*t,sz+dz*step*i+dx*t]
    for(let i=0;i<count;i++){
      const y=(i+1)*rise,depth=Math.min(.54,y)
      part('cast',i%2?0xcac6b7:bone,at(i+.5,0),y-depth*.5,step,depth,5.94,angle,true)
      part('metal',slate,at(i+.08,0),y+.004,.04,.013,5.86,angle)
      for(const t of [-2.86,2.86]){
        const [X,Z]=at(i+.5,t)
        block(X,y+.57,Z,step,1.14,.13,-angle,'rail')
        if(i%3===0)part('metal',slate,[X,Z],y+.56,.078,1.15,.11,angle)
      }
    }
    for(const t of [-2.86,2.86]){
      const [X,Z]=at(count/2,t)
      for(const above of [.33,.71,1.12])box('metal',slate,X,h*.5+above+rise*.5,Z,Math.hypot(run,h),.078,.096,Q(0,-angle,Math.atan2(h,run)))
    }
    for(const i of [16,31]){
      const y=i*rise-.4
      part('cast',0xb2ae9e,at(i,0),y*.5,.72,y,2.2,angle,true)
    }
  }
}

export function lanePaint(plain,ground){
  // A single road marking can be over 100 m long. Drape its full outline
  // on the same facets as the asphalt instead of sampling just its centre.
  const markings=new Map()
  function box(mat,c,x,y,z,w,h,d,q){
    if(!ground||!nearGrade(x,z,(w+d)/2))return plain(mat,c,x,y,z,w,h,d,q)
    const u=1-2*q.y*q.y,v=-2*q.w*q.y
    if(!markings.has(c))markings.set(c,[])
    markings.get(c).push([[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[
      x+(a*w*u-b*d*v)/2,z+(a*w*v+b*d*u)/2
    ])])
  }
  for(const [style,line] of landscape.marks){
    let station=0
    for(let i=1;i<line.length;i++){
      const [x,z]=line[i-1],[X,Z]=line[i],L=Math.hypot(X-x,Z-z)
      if(L<.01)continue
      const q=Q(0,-Math.atan2(Z-z,X-x))
      if(style==='side')box('solid',0xdddace,(x+X)/2,.015,(z+Z)/2,L,.009,.095,q)
      else{
        // Carry the spacing across polyline nodes rather than restarting a
        // dash on each short segment of the curved campus roads.
        for(let d=-station;d<L;d+=6.4){
          const l=Math.max(0,d),r=Math.min(d+2.95,L)
          if(l>=r)continue
          const k=(l+r)*.5/L
          box('solid',style==='median'?0xefbd61:0xf3eacc,x+(X-x)*k,.017,z+(Z-z)*k,r-l,.009,.114,q)
        }
        station=(station+L)%6.4
      }
    }
  }
  for(const line of landscape.crossings){
    const [x,z]=line[0],[X,Z]=line.at(-1),L=Math.hypot(X-x,Z-z)
    if(L<1.1)continue
    const q=Q(0,-Math.atan2(Z-z,X-x))
    for(let d=.41;d<L-.28;d+=.81){
      box('solid',0xeae6d4,x+(X-x)*d/L,.026,z+(Z-z)*d/L,.39,.01,3.01,q)
    }
  }
  for(const [color,loops] of markings)
    ground(loops,new T.MeshLambertMaterial({color,side:T.DoubleSide}),.037)
}
