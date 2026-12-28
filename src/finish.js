import * as T from 'three'
import {V,Q,paint,seeded,shapes} from './graphics.js'

const tau=Math.PI*2,flat=Q(-Math.PI/2),back=Q(0,Math.PI),ivory=0xfffdf9
const faces=['行政办公室','实验室','公共教室','学生宿舍','图书阅览室','学生餐厅']
const accents=['#855b3b','#28645d','#2b5669','#346d61','#804b33','#b2662d']
const dado=['#b38053','#bbd1ce','#b5c9bf','#c5d6cd','#bc9160','#d7c5ac']
const grain=(g,w,h,r,n)=>{
  const img=g.getImageData(0,0,w,h),a=img.data
  for(let i=0;i<a.length;i+=4){
    const v=r(-n,n)
    for(let j=0;j<3;j++)a[i+j]+=v
  }
  g.putImageData(img,0,0)
}
function rect(g,c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
function floorMap(type){
  const r=seeded(158+type)
  return paint(512,512,(g,w,h)=>{
    rect(g,'#988e80',0,0,w,h)
    if(type===4){
      // Warm ash strips, with ends staggered along each course.
      for(let x=0;x<w;x+=16)for(let y=r(-208,-16);y<h;y+=192){
        const k=r(174,204)
        rect(g,'rgb('+k+','+(k-31)+','+(k-71)+')',x+.4,y+.5,15.4,191.1)
        for(let i=0;i<19;i++)rect(g,r()<.5?'#78432724':'#ffefbc34',x+r(0,15),y,.54,r(44,185))
      }
    }else{
      const colors=[[157,162,159],[182,205,203],[216,213,199],[217,212,193],[0,0,0],[211,198,173]][type]
      const count=[9,4,9,11,8,9][type],span=w/count
      for(let i=0;i<count;i++)for(let j=0;j<count;j++){
        const dx=i*span,dy=j*span,k=r(-4,4)
        const col=colors.map(v=>v+k)
        rect(g,'rgb('+col.join(',')+')',dx+.36,dy+.36,span-.5,span-.5)
        if(type===0){
          g.save();g.translate(dx+span/2,dy+span/2);g.rotate((i+j)%2*tau*.25)
          for(let z=-span/2;z<span/2;z+=2)rect(g,'#252d3c20',z,-span/2,.81,span)
          g.restore()
        }else{
          rect(g,'#ffffff42',dx+1,dy+1,.81,span-2)
          rect(g,'#ffffff54',dx+1,dy+1,span-2,.8)
        }
      }
      if(type!==0)for(let i=0;i<14200;i++){
        const x=r(0,w),y=r(0,h),len=r(.44,1.8)
        rect(g,r()<.46?'#47311820':'#fffbf550',x,y,len,len*r(.43,1))
      }
      if(type===1||type===5||type===2){
        for(const border of [14,18]){
          g.lineWidth=border===14?3.5:.9;g.strokeStyle=['','#61938d','#7a877a','','','#866947'][type]
          g.strokeRect(border,border,w-2*border,h-2*border)
        }
      }
    }
    grain(g,w,h,r,type===0?14:5)
  })
}

function wallMap(type){
  return paint(256,384,(g,w,h)=>{
    const r=seeded(type*28+94),wood=type===0||type===4
    rect(g,['#f3efe6','#e9f2ef','#f5f2e8','#f6f2e5','#f5f0df','#faf6e6'][type],0,0,w,h)
    const top=type===0?269:258
    rect(g,dado[type],0,top,w,h-top)
    if(wood){
      for(let i=0;i<440;i++)rect(g,i%2?'#5634151e':'#ffe4bc26',r(0,w),top,r(.3,1.2),r(32,124))
      for(let x=0;x<w;x+=32){
        rect(g,'#56331f89',x,top,1,120)
        rect(g,'#ffd89871',x+1,top,1,120)
      }
    }else{
      for(let x=0;x<w;x+=32)rect(g,'#45464543',x,top,.63,h-top)
      for(let y=top;y<h;y+=18)rect(g,'#45464543',0,y,w,.59)
    }
    rect(g,accents[type],0,top-4,w,6)
    rect(g,'#2d231990',0,top+2,w,2.9);rect(g,'#ffffff7f',0,top-4,w,1.5)
    rect(g,'#4a4943',0,h-13,w,13);rect(g,'#a8a29a',0,h-13,w,1)
    for(const x of [46,57]){
      rect(g,'#645d4e65',x+1,332,10,10);rect(g,'#fcf9f4',x,331,10,10)
      for(const [a,b] of [[3,4],[6,4],[4.5,2]])rect(g,'#62645c',x+a,331+b,1,2)
    }
    const edge=g.createLinearGradient(0,0,0,h)
    for(const [f,c] of [[0,'#3e2a1b65'],[.097,'#66564905'],[.5,'#e7ebdd00'],[.89,'#3d342407'],[1,'#311e115b']])edge.addColorStop(f,c)
    rect(g,edge,0,0,w,h);grain(g,w,h,r,4)
  })
}
// Sheet of printed directory signs, pinboards and mechanical accessories.
// Pivots are centred; planar details leave the wall with their host.
function printSet(){
  const W=256,H=160
  return paint(W*4,H*4,(g,w,h)=>{
    const r=seeded(9723)
    function label(str,x,y,size,c,max=246){
      g.textAlign='center';g.fillStyle=c;g.font='bold '+size+'px "Microsoft YaHei",sans-serif';g.fillText(str,x,y,max)
    }
    for(let i=0;i<16;i++){
      g.save();g.translate(i%4*W,Math.floor(i/4)*H)
      if(i<6){
        rect(g,accents[i],0,0,W,H)
        rect(g,'#fbf6e7',9,15,W-18,3);rect(g,'#fbf6e7',9,H-18,W-18,3)
        label(faces[i],128,86,41,'#fffbe9',221)
        label(['OFFICE','LABORATORY','CLASSROOM','DORMITORY','READING ROOM','DINING HALL'][i],128,118,18,'#f7e6c6')
      }else if(i<11){
        const color=['#fbf6e7','#dde5d7','#eff2f3','#efe7d8','#ebd7ba'][i-6]
        rect(g,'#b9bcaf',0,0,W,H);rect(g,'#404b48',4,4,W-8,H-8)
        rect(g,'#ebe8d9',6,6,W-12,H-12);rect(g,accents[i-6],6,6,W-12,28)
        label(['信息公告栏','实验室安全须知','课程安排','宿舍公约','借阅指南'][i-6],128,27,17,'#fff8e4')
        for(let j=0;j<3;j++){
          const x=15+j*77,y=40+r(0,7)
          rect(g,'#46362d40',x+2,y+3,68,98);rect(g,j===0?color:'#fffffc',x,y,68,98)
          rect(g,accents[i-6],x+9,y+9,50,4)
          if(i===8){
            for(let k=1;k<6;k++)rect(g,'#29484981',x+5+k*10,y+21,.7,67)
            for(let k=0;k<9;k++)rect(g,'#29484980',x+4,y+20+k*8,60,.76)
            for(let k=0;k<8;k++)rect(g,k%2?'#acc7cb':'#e3b87a',x+6+10*Math.floor(r(0,5)),y+21+k*8,8,6)
          }else{
            if(j===1)rect(g,'#6e9898',x+6,y+20,56,24)
            for(let k=j===1?5:0;k<14;k++)rect(g,'#3f454aab',x+6,y+19+k*5,r(28,56),1.36)
          }
          rect(g,'#ab3921',x+32,y,4,4)
        }
      }else if(i===11){
        rect(g,'#a93228',0,0,W,H);rect(g,'#feece0',7,6,W-14,H-12);rect(g,'#a63327',10,9,W-20,H-18)
        label('消火栓',128,82,49,'white');label('消防电话  119',128,120,21,'white')
      }else if(i===12){
        rect(g,'#04785c',0,0,W,H);rect(g,'#f7ffde',6,8,W-12,H-16);rect(g,'#0a835f',10,12,W-20,H-24)
        label('安全出口',128,83,44,'#ecffdb');label('EXIT',128,123,28,'#edffdb')
      }else if(i===13){
        rect(g,'#f5f3ea',0,0,W,H);g.scale(1.6,1);g.translate(80,80)
        g.beginPath();g.arc(0,0,77,0,tau);g.lineWidth=6;g.strokeStyle='#263437';g.stroke()
        for(let j=0;j<60;j++){rect(g,'#384246',-1,-73,j%5===0?3:1,j%5===0?10:4);g.rotate(tau/60)}
        g.rotate(1.12);rect(g,'#1b252b',-2,-60,4,66);g.rotate(-2.05);rect(g,'#21292f',-3,-38,6,41)
        g.rotate(-1.85);rect(g,'#bc381f',-1,-67,2,76)
      }else if(i===14){
        rect(g,'#ebeae2',0,0,W,H)
        for(let k=0;k<13;k++)rect(g,k<9?'#899496':'#243237',12,15+10*k,232,7)
        rect(g,'#079276',227,6,14,4)
      }else{
        rect(g,'#fffef8',0,0,W,H);rect(g,'#9ca2a3',15,19,226,128)
        for(let j=0;j<3;j++)rect(g,'#ede9dd',17+j*75,18,72,118)
      }
      g.restore()
      const shape=shapes['paperFace'+i]=new T.PlaneGeometry(),uv=shape.attributes.uv
      for(let j=0;j<4;j++)uv.setXY(j,(i%4+.008+.984*uv.getX(j))/4,1-(Math.floor(i/4)+.01+.98*(1-uv.getY(j)))/4)
    }
  })
}
export function finishMaterials(m){
  for(let type=0;type<6;type++){
    m['bayFinish'+type]=new T.MeshStandardMaterial({map:floorMap(type),roughness:type===0?.98:.59})
    m['lining'+type]=new T.MeshStandardMaterial({map:wallMap(type),roughness:.86})
  }
  m.notices=new T.MeshStandardMaterial({map:printSet(),roughness:.74})
  m.innerPane=new T.MeshStandardMaterial({roughness:.53,metalness:.09,map:paint(512,384,(g,w,h)=>{
    const r=seeded(465),sky=g.createLinearGradient(0,0,0,h)
    for(const [k,c] of [[0,'#91bbc9'],[.56,'#cbdce0'],[.78,'#d8e0cb'],[1,'#829d86']])sky.addColorStop(k,c)
    rect(g,sky,0,0,w,h)
    for(let i=0;i<290;i++){
      const x=r(0,w),y=r(180,h)+36*Math.sin(x/56)
      g.beginPath();g.arc(x,y,r(11,36),0,tau);g.fillStyle='#455e3f0a';g.fill()
    }
    for(let y=12;y<111;y+=8){
      rect(g,'#cdcbbf',0,y,w,4.3);rect(g,'#817d7144',0,y+4.4,w,1.6)
    }
    for(const y of [0,108,375]){
      rect(g,'#626e6f',0,y,w,8);rect(g,'#ecf0e5',0,y,w,2)
    }
    for(let x=0;x<=w;x+=128){
      rect(g,'#72807f',x-5,0,10,h);rect(g,'#fcfbee',x-4,0,3,h)
    }
    for(const x of [117,267,373])rect(g,'#4d5456',x,259,5,21)
    grain(g,w,h,r,4)
  }),emissive:0x203033})
  m.smudge=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(256,256,(g,w,h)=>{
    const r=seeded(2479),f=g.createRadialGradient(128,128,1,128,128,127)
    for(const [k,c] of [[0,'#130f0bea'],[.37,'#2e251bc4'],[.64,'#3937376d'],[1,'#44403900']])f.addColorStop(k,c)
    rect(g,f,0,0,w,h)
    for(let i=0;i<3900;i++){
      const a=r(0,tau),d=r(22,118)
      rect(g,'#342f2c75',128+d*Math.sin(a),128+d*Math.cos(a),r(.5,2.4),r(.7,2.2))
    }
  })})
}
export function roomStyle(b,layout){
  if(b.kind==='dormitory'||b.id>=75&&b.id<=99)return 3
  if(b.id===100)return 4
  if(b.id===3||b.id===4)return 5
  if(layout.some(v=>v.shape==='scopeBench')||b.id===38||b.id===9)return 1
  if(layout.some(v=>v.shape==='classPair'||v.shape==='classRows'||v.shape==='blackboard'))return 2
  return 0
}
function panel(batch,o,i,x,y,z,w,h,d,side){
  const fill=i===11?0x93261e:i===12?0x1a3e34:i===13?0x384144:0xcccdc3
  const xp=V(x,y,side*(z+d*.5))
  batch.add(o,'iron',fill,V(w+.019,h+.018,d),xp)
  xp.z+=side*(d*.5+.003)
  batch.add(o,'notices',ivory,V(w,h,1),xp,side>0?Q():back,'paperFace'+i)
}
// The two posts on the aisle edges, transom and panels are all supported
// by the partition. Assign the transom to exactly one side of each opening.
export function dressWall(batch,o,style,edge,bay){
  const {x:w,y:h,z:d}=o.s
  const trim=style===0||style===4?0x5d3926:style===1?0x436e6c:0x4c5f59
  batch.add(o,'lining'+style,ivory,o.s)
  batch.add(o,'iron',trim,V(.091,h,.188),V(edge*(w*.5-.038),0,0))
  batch.add(o,'iron',trim,V(w,.099,.158),V(0,.049-h*.5,0))
  const r=seeded((o.block*739+bay)*17239+o.key)
  const wall=style===3?2.23:2.36
  if(edge>0&&h>wall+.09){
    const x=w*.5+.88
    batch.add(o,'solid',0xdad8ce,V(1.77,h-wall,d),V(x,wall*.5,0))
    batch.add(o,'iron',trim,V(1.79,.096,.175),V(x,wall-h*.5,0))
    if(bay%3===0)for(const side of [-1,1])panel(batch,o,12,x,wall+.24-h*.5,.076,.52,.204,.052,side)
  }
  const x=edge*(w*.5-.31)
  if(w>.93){
    panel(batch,o,style,x,1.74-h*.5,d*.5,.44,.217,.022,1)
    panel(batch,o,15,x,1.28-h*.5,d*.5,.15,.086,.016,-1)
  }
  if(w>1.5){
    const a=-edge*.23
    if(r()<.8)panel(batch,o,6+style%5,a,1.53-h*.5,d*.5,Math.min(w-.82,1.47),.79,.043,1)
    if(r()<.28)panel(batch,o,11,a,1.01-h*.5,d*.5,.586,.82,.145,-1)
    else if(r()<.63)panel(batch,o,13,a,2.15-h*.5,d*.5,.35,.35,.05,-1)
    if(w>1.97&&h>3.21&&r()<.61)panel(batch,o,14,-a,2.68-h*.5,d*.5,1.02,.33,.224,-1)
  }
}
// All reveals are back-face culled from outside. Keep them separate from
// the permanent structure, so unloading a room can't change damage saves.
export function fitOut(s,cell,b){
  const {tile,origin,style}=cell
  if(!tile.facings)return
  const skins=cell.skins=[]
  for(const o of tile.facings){
    if(o.state!=='fixed'||o.hp<.59*o.maxHp)continue
    const {x:w,y:h,z:d}=o.s,isGlass=o.kind==='window'
    if(w<.49||h<.21||d>.58||o.stair||o.overhead)continue
    const n=V(0,0,1).applyQuaternion(o.q)
    if(Math.abs(n.y)>.02)continue
    const offset=n.dot(origin.clone().sub(o.home))
    if(Math.abs(offset)<.3)continue
    const q=o.q.clone()
    if(offset<0)q.multiply(back)
    const skin={host:o,p:o.home,q,parts:[]},z=d*.5+.019
    skins.push(skin)
    const mat=isGlass?'innerPane':h>2.56?'lining'+style:'solid'
    s.batch.add(skin,mat,isGlass||h>2.56?ivory:0xdddace,V(w-.006,h-.005,1),V(0,0,z),Q(),'plane')
    if(isGlass&&h>.78){
      s.batch.add(skin,'iron',0xe1ddd3,V(w,.063,.168),V(0,-h*.5+.047,z+.08))
      s.batch.add(skin,'iron',0xa1a6a2,V(w,.14,.133),V(0,h*.5-.071,z+.064))
    }
  }
}
export function finishBay(s,cell,b,layout){
  const {tile,origin,parts}=cell,w=tile.s.x,d=tile.s.z
  const style=cell.style=roomStyle(b,layout)
  s.batch.add({p:origin,q:tile.q,parts},'bayFinish'+style,ivory,V(w-.008,d-.008,1),V(0,.009,0),flat,'plane')
  fitOut(s,cell,b)
}
export function soilFloor(s,cell,a){
  const f=cell.origin,t=cell.tile
  if(Math.abs(a.p.y-f.y)>Math.min(3,Math.sqrt(a.rr)*.37)||cell.charred)return
  const v=a.p.clone().sub(f).applyQuaternion(t.q.clone().invert())
  const dx=t.s.x*.5-Math.abs(v.x),dz=t.s.z*.5-Math.abs(v.z)
  if(dx<.05||dz<.05)return
  const w=Math.min(2*dx,Math.sqrt(a.rr)*.74),d=Math.min(2*dz,Math.sqrt(a.rr)*.76)
  v.y=.019
  s.batch.add({p:f,q:t.q,parts:cell.parts},'smudge',ivory,V(w,d,1),v,flat,'plane')
  cell.charred=true
}
