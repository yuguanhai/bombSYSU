import * as T from 'three'
import {V,Q,paint,seeded,weather} from './graphics.js'
import {terrain} from './levels.js'
import {pharmacyEntry,pharmacyMaterials} from './pharmacy-entry.js'
import {computerCanopy,computerEntry,computerMaterials} from './computer-entry.js'
import {entranceTrim} from './approaches.js'

// The curtain-wall light, ceramic jointing, railings and lettering are drawn
// locally, so the same elevations work offline at both viewing distances.
export function academicMaterials(m){
  pharmacyMaterials(m)
  computerMaterials(m)
  const R=seeded(1117)
  const stone=paint(512,512,(g,w,h)=>{
    g.fillStyle='#faf9f7';g.fillRect(0,0,w,h)
    for(let x=0;x<4;x++)for(let y=0;y<4;y++){
      g.fillStyle='rgba(128,111,84,'+R(.01,.09)+')';g.fillRect(128*x,128*y,128,128)
      g.strokeStyle='#9a948c';g.lineWidth=1.5;g.strokeRect(x*128,y*128,128,128)
      g.strokeStyle='#fff';g.strokeRect(x*128+2,y*128+2,124,124)
    }
    weather(g,w,h,16200)
  })
  stone.wrapS=stone.wrapT=T.RepeatWrapping
  m.acStone=new T.MeshStandardMaterial({map:stone,roughness:.75})
  m.acStone.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
    #ifdef USE_INSTANCING
      vec3 ext=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      vec2 size=abs(normal.y)>.7?ext.xz:(abs(normal.x)>.7?ext.zy:ext.xy);
      vMapUv=uv*max(vec2(.25),floor(size/vec2(1.13,.82)+.5)*.25);
    #endif`)
  }
  const windows=paint(640,384,(g,w,h)=>{
    const a=g.createLinearGradient(0,0,12,h)
    for(const [p,c] of [[0,'#273d51'],[.07,'#b4cad4'],[.36,'#93a9b7'],[.69,'#738c94'],[1,'#253f45']])a.addColorStop(p,c)
    g.fillStyle=a;g.fillRect(0,0,w,h)
    for(let i=0;i<8;i++){
      const x=i*80
      g.fillStyle=i%3?'#ecfbff0c':'#0c26442e';g.fillRect(x,0,80,h)
      if(i===1||i===5||i===6){
        g.fillStyle='#d0d2c489';g.fillRect(x,88,80,153)
        g.fillStyle='#27384643'
        for(let j=0;j<19;j++)g.fillRect(x,89+j*8,80,2)
      }
      g.fillStyle='#172c38';g.fillRect(x,0,4,h)
      g.fillStyle='#aab8ba';g.fillRect(x+4,0,2,h)
      g.fillStyle='#1b2735';g.fillRect(x+7,86,72,9)
    }
    g.fillStyle='#ffffff0d'
    for(let p of [40,100,300,620]){
      g.beginPath();g.moveTo(p,0);g.lineTo(p+46,0);g.lineTo(p-137,h);g.lineTo(p-183,h);g.fill()
    }
    weather(g,w,h,5900)
  })
  m.acWindow=new T.MeshStandardMaterial({map:windows,roughness:.23,metalness:.23,envMap:m.clouds,envMapIntensity:.83})
  // A room behind the glazing, with a suspended ceiling, fluorescent tubes,
  // a dado and curtains partly pulled across the panes.
  const rooms=paint(640,384,(g,w,h)=>{
    const a=g.createLinearGradient(0,0,0,h)
    for(const [p,c] of [[0,'#826249'],[.23,'#f5dcab'],[.5,'#fff2c2'],[.81,'#d3ba8b'],[1,'#615444']])a.addColorStop(p,c)
    g.fillStyle=a;g.fillRect(0,0,w,h)
    g.fillStyle='#64584481';g.fillRect(0,115,w,5);g.fillRect(0,278,w,6)
    for(let i=-4;i<5;i++){
      g.beginPath();g.moveTo(320+i*160,0);g.lineTo(320+i*64,115);g.strokeStyle='#67544349';g.lineWidth=2;g.stroke()
    }
    g.fillStyle='#fffee6';g.shadowColor='#ffffee';g.shadowBlur=18
    for(let x of [113,418])g.fillRect(x,55,102,14)
    g.shadowBlur=0
    for(let i=0;i<8;i++){
      const x=i*80
      if(i===0||i===1||i===6){
        g.fillStyle='#a4b7b9dc';g.fillRect(x,0,80,h)
        for(let j=0;j<8;j++){
          g.fillStyle='rgba(37,55,61,'+R(.09,.56)+')';g.fillRect(x+10*j,0,6,h)
        }
      }
      g.fillStyle='#304456';g.fillRect(x,0,5,h)
      g.fillStyle='#c0bcaa';g.fillRect(x+5,0,2,h)
    }
    g.fillStyle='#243446';g.fillRect(0,89,w,8);g.fillRect(0,314,w,6)
    weather(g,w,h,5400)
  })
  m.acLit=new T.MeshStandardMaterial({map:rooms,emissiveMap:rooms,emissive:0xffedc3,emissiveIntensity:.66,roughness:.32,metalness:.08,envMap:m.clouds,envMapIntensity:.37})
  m.acArch=new T.MeshStandardMaterial({map:paint(384,512,(g,w,h)=>{
    g.beginPath();g.arc(192,198,181,Math.PI,Math.PI*2);g.lineTo(373,503);g.lineTo(11,503);g.closePath()
    g.strokeStyle='#b7ae9d';g.lineWidth=18;g.stroke();g.clip()
    const light=g.createLinearGradient(0,0,0,h)
    light.addColorStop(0,'#aec1cc');light.addColorStop(.6,'#516f7e');light.addColorStop(1,'#23323d')
    g.fillStyle=light;g.fillRect(0,0,w,h);g.fillStyle='#e4e0d6'
    for(let x=0;x<385;x+=64)g.fillRect(x-4,0,8,h)
    for(let y of [197,383])g.fillRect(0,y,w,14)
  }),alphaTest:.4,roughness:.37})
  m.acGrille=new T.MeshStandardMaterial({map:paint(384,192,(g,w,h)=>{
    g.fillStyle='#1b282f';g.fillRect(0,0,w,h)
    for(let i=0;i<17;i++){g.fillStyle='#859092';g.fillRect(0,i*12,w,6);g.fillStyle='#bac0bf';g.fillRect(0,i*12,w,1)}
    for(let i of [0,93,190,285,378]){g.fillStyle='#525b5d';g.fillRect(i,0,6,h)}
  }),roughness:.56})
  m.acRails=new T.MeshLambertMaterial({map:paint(512,128,(g,w,h)=>{
    g.fillStyle='#364446'
    for(let i=0;i<26;i++)g.fillRect(i*20,0,3,h)
    for(let y of [0,23,119])g.fillRect(0,y,w,5)
  }),alphaTest:.45,side:T.DoubleSide})
  for(const [key,value,ink] of [['acName','国 家 超 级 计 算 广 州 中 心','#173556'],['acChem','化 学 材 料 综 合 楼','#ffedb4']]){
    m[key]=new T.MeshStandardMaterial({map:paint(1536,144,(g,w,h)=>{
      g.fillStyle=ink;g.textAlign='center';g.font='bold 111px Microsoft YaHei'
      g.shadowBlur=3;g.shadowOffsetX=2;g.shadowOffsetY=3;g.shadowColor='#131819'
      g.fillText(value,w/2,111,w-42)
    }),alphaTest:.4})
  }
}

const cream=0xe9e7d9,white=0xf5f5ec,stone=0xc8c5b8,basalt=0x454744,slate=0x3c525a,bronze=0x8a7255
const terracotta=0xb6654e,clay=0xd18160,charcoal=0x253b42
const lecture=[13,30,31,32,33]
const pavilions=[14,15,16,17,18,19,22,23]
const tech=[36,38,73,74,101,102,103,104]
const shells=[0xc57355,0xb66649,0xbe7055,0xbd694c,0xc07759]
const tints=[0xcad7dc,0xa2bbca,0xc3cac1,0xd4ccba,0xafc7cb,0xa6b4b3]
const side=(a,b,c)=>({x:a,z:b,span:c})

// Outward facade normals come from the oriented contour, including the
// courtyard rings. Each window, parapet and spandrel has a local support.
export function academics(s,b,tiles,posts){
  const {id,H,levels}=b,link=b.kind==='bridge'||b.kind==='roof'
  const start=tiles.findIndex(Boolean)
  if(start<0||!tiles[start].length)return
  const teaching=lecture.includes(id),annex=pavilions.includes(id),lan=id===36
  const lab=tech.includes(id),northern=id>=67&&id<=70
  const workshop=id>=43&&id<=50||id>=61&&id<=66
  const college=id>=54&&id<=59
  const twin=id===102||id===103
  const institute=id===73||id===74
  const brick=shells[id%shells.length],R=seeded(7001+id*29)
  const add=(owner,mat,color,x,y,z,w,h,d,q=Q(),shape='box')=>{
    if(w<=.002||h<=.002||d<=.002)return
    return s.batch.add(owner,mat,color,V(w,h,d),V(x,y,z),q,shape)
  }
  const surface=(o,mat,color)=>{
    o.finish=mat==='acStone'?'cast':mat
    add(o,mat,color,0,0,0,o.s.x,o.s.y,o.s.z)
  }
  if(id===39)return computerCanopy(s,b,tiles,posts,add)
  const edges=[]
  for(let ri=0;ri<b.rings.length;ri++){
    const ring=b.rings[ri]
    for(let e=0;e<ring.length;e++){
      const [x,z]=ring[e],[X,Z]=ring[(e+1)%ring.length]
      const dx=X-x,dz=Z-z,L=Math.hypot(dx,dz)
      if(L<.38)continue
      const ux=dx/L,uz=dz/L
      edges.push({x,z,ux,uz,L,e,ri,normal:Math.atan2(-uz,ux)})
    }
  }
  const portals={38:10,101:3,73:1,74:19,104:0,36:1,102:11,103:14,51:15,34:0,35:10,14:2,15:2,16:2,17:2}
  const entry=edges.find(e=>!e.ri&&e.e===portals[id])||edges.filter(e=>!e.ri).sort((a,b)=>b.L-a.L)[0]
  const baseTiles=tiles[start]
  const columns=Array.from(new Set(posts[start].values()),o=>o.p)
  const roof=tiles[levels-1],flat=Q(-Math.PI/2)
  for(const tile of roof){
    // Each waterproofing panel belongs to one slab. The joints continue
    // across the parapet but a hole in the slab also opens the roof.
    add(tile,'acStone',link?stone:lab?0xdcdad0:0xc7c6bd,0,tile.s.y/2+.012,0,tile.s.x-.025,tile.s.z-.025,1,flat,'plane')
  }
  for(const edge of edges){
    const {ux,uz,L,e,ri,normal}=edge,q=Q(0,normal)
    const entrance=!link&&entry===edge
    const computer=!ri&&id===38&&e===10,chemistry=!ri&&id===101&&e===3
    const auditorium=id===51&&e>=18&&e<=29
    const flank=id===38&&[7,13,21,27].includes(e)
    const portico=computer||chemistry
    const curvedWing=id===104&&e>=5&&e<=21
    const twinEdge=id===102?e:e-2
    const twinFront=twin&&!ri&&twinEdge===34
    const roundEnd=curvedWing||id===104&&e>=24&&e<=45||twin&&!ri&&(twinEdge>=13&&twinEdge<=21||twinEdge>=35&&twinEdge<=44)
    const arcade=(teaching&&L>20||annex&&L>=12||college&&L>28)&&!ri&&ux>.72
    const screen=!ri&&(id===73&&(e===11||e===20)||id===74&&(e===8||e===23)||id===101&&(e===9||e===13))
    const chemWing=!ri&&id===101&&[8,10,11,12,14].includes(e)
    const labFront=workshop&&!ri&&L>=31&&ux<-.9
    const scienceArcade=!ri&&id===34&&L>22
    const width=lab?6.15:teaching?5.42:workshop?5.31:annex?4.67:5.19
    let bays=Math.max(1,Math.round(L/width))
    if(entrance&&bays%2===0&&bays>=2)bays++
    if(computer)bays=7
    if(chemistry)bays=7
    if(twinFront)bays=12
    const step=L/bays
    if(id===102&&!ri&&computerEntry({s,b,edge,tiles,posts,add,surface}))continue
    if(id===103&&pharmacyEntry({s,b,edge,step,bays,tiles,posts,add,surface,start,columns}))continue
    for(let k=0;k<bays;k++){
      const cx=edge.x+ux*(k+.5)*step,cz=edge.z+uz*(k+.5)*step
      const along=k-(bays-1)*.5,band=Math.abs(along),terminal=k===0||k===bays-1
      const door=entrance&&L>4&&band<=(chemistry?1:0)
      const endCore=(teaching&&L<15.1&&L>5.9)||(workshop&&L<12&&L>5)
      const wall=!(roundEnd||auditorium)&&(step<2.28||endCore||lab&&!ri&&L<9.2)
      // The survey grid is independent of the outer wall. Keep a clearance
      // even at an oblique stairwell where a corner post touches the contour.
      let recess=computer||chemistry?.04:.135
      for(const p of columns){
        const dx=p.x-cx,dz=p.z-cz,depth=dx*uz-dz*ux
        if(depth>-.36&&depth<.5&&Math.abs(dx*ux+dz*uz)<step*.5+.13)recess=Math.min(recess,depth-.362)
      }
      const trimA=k===0?Math.min(.255,step*.19):.02,trimB=k===bays-1?Math.min(.255,step*.19):.02
      const center=side(cx+uz*recess+ux*(trimA-trimB)/2,cz-ux*recess+uz*(trimA-trimB)/2,step-trimA-trimB)
      const dist=o=>(o.p.x-cx)**2+(o.p.z-cz)**2
      const idx=baseTiles.reduce((best,t,i)=>dist(t)<dist(baseTiles[best])?i:best,0)
      for(let f=start;f<levels;f++){
        const top=tiles[f][idx],base=tiles[f-1]?.[idx],last=f===levels-1
        const corners=top.pillars.slice().sort((a,b)=>dist(a)-dist(b)).slice(0,2)
        const panel=(kind,lo,ht,d=.208)=>{
          const o=s.fixed(kind,f-start,V(center.x,f*H+lo+ht/2,center.z),V(center.span,ht,d),q)
          return Object.assign(o,{top,base,corners})
        }
        const section=(o,mat,c,x,y,z,w,h,d,rotation=Q(),shape='box')=>
          add(o,mat,c,x+(trimB-trimA)*.5,y+f*H+b.ground-o.p.y,z,w,h,d,rotation,shape)
        const strip=(o,mat,c,y,z,h,d)=>section(o,mat,c,0,y,z,step,h,d)
        const pier=(o,mat,c,x,w,z,d)=>section(o,mat,c,x,H/2,z,w,H,d)
        const ribbon=(o,mat,c,y,h,z,w=step-.02)=>section(o,mat,c,0,y,z,w,h,1,Q(),'plane')
        if(link){
          // Tall connectors retain air between the railings. Only the covered
          // west laboratory link and the data-centre gallery are glazed.
          if(step<1.1||L<5.15)continue
          const gallery=id===37||id===42
          const upper=panel('wall',H-.42,.42,.19)
          upper.overhead=true;surface(upper,'acStone',gallery?stone:cream)
          strip(upper,'acStone',cream,H-.22,.11,.47,.54)
          pier(upper,'acStone',white,-step*.5+.092,.32,.15,.47)
          if(last)strip(upper,'metal',slate,H+.034,.165,.095,.67)
          const low=panel('wall',0,.68,.18)
          surface(low,'acStone',gallery?terracotta:cream)
          strip(low,'metal',slate,.68,.13,.068,.29)
          strip(low,'iron',bronze,1.1,.095,.053,.059)
          if(gallery){
            const win=panel('window',.68,H-1.1,.071)
            win.sill=low;win.lintel=upper;surface(win,'acWindow',0xd1e0df)
            section(win,'metal',slate,0,(H+.26)/2,.09,.081,H-1.1,.094)
          }else if(b.kind!=='roof')ribbon(low,'acRails',0xb6ada5,.87,.42,.1)
          continue
        }
        const entryFloor=!f&&(door||arcade&&!terminal&&k%3!==0||scienceArcade&&!terminal&&k%3!==1)
        const openGallery=!ri&&f>0&&!wall&&((teaching&&ux>.88&&L>18&&k%4!==0)||(northern&&ux>.8&&L>25)||(annex&&L>10&&e===0))
        const blank=wall&&!entryFloor
        const salon=lan&&f>=2&&!ri
        const lobby=computer&&f<2||flank&&f<2
        const glass=portico||auditorium||roundEnd||id===38||lab&&id!==104&&L>18&&!salon
        const head=blank?H:lobby?.29:entryFloor?.83:roundEnd?.31:glass?.44:teaching?.52:northern?.68:.71
        const foot=blank||entryFloor?0:lobby?.19:openGallery?.73:roundEnd?.24:glass?.45:teaching?.97:workshop?1.24:1.08
        const topStrip=panel('wall',H-head,head)
        topStrip.overhead=!blank
        const pale=teaching||annex&&e%2===0||northern||endCore
        const bodyTint=computer||curvedWing?white:roundEnd?slate:glass?brick:pale?cream:workshop?0xc47860:brick
        const facing=lab||pale||workshop?'acStone':'brick'
        if(facing==='brick'){
          surface(topStrip,facing,0xf9ddd0)
          strip(topStrip,'acStone',bodyTint,H-head*.5,.073,head,.113)
        }else{
          topStrip.finish='cast'
          strip(topStrip,'acStone',bodyTint,H-head*.5,.013,head,.234)
        }
        if(terminal||!lab||f===0)strip(topStrip,'acStone',teaching||northern?cream:stone,H-.085,.145,.17,.27)
        if(last){
          strip(topStrip,'acStone',teaching||endCore||northern?cream:brick,H+.23,.083,.46,.42)
          strip(topStrip,'metal',lab?0x82534a:slate,H+.508,.122,.085,.57)
          if((id===38||twin)&&L>9&&!computer){
            for(const a of [-.375,-.125,.125,.375])section(topStrip,'acStone',brick,step*a,H+1.05,.06,.43,1.12,.39)
            strip(topStrip,'acStone',brick,H+1.56,.08,.22,.52)
          }else if(northern||college||workshop||roundEnd){
            strip(topStrip,'cast',cream,H-.17,.53,.15,1.34)
            strip(topStrip,'metal',slate,H-.24,1.188,.115,.091)
          }
        }
        if(blank){
          if(step>1.4){
            if(endCore){
              for(const t of [-1,1]){
                section(topStrip,'glass',0x8aa6ad,t*step*.191,H*.53,.16,step*.16,1.15,.052)
                section(topStrip,'cast',white,t*step*.191,H*.53-.609,.24,step*.19,.086,.265)
              }
            }else if(f>0&&step>2.55&&k%2===0){
              section(topStrip,'acGrille',0xaaa698,0,H*.62,.15,step*.55,.72,.057)
            }
          }
          if(f===0)strip(topStrip,'cast',basalt,.26,.14,.52,.11)
          continue
        }
        const pierWidth=roundEnd?.135:computer?terminal?1.43:.44:chemistry?.69:teaching?.39:college?.48:northern?.25:salon?1.47:lab?.67:.42
        const pierTint=roundEnd?slate:computer||screen||lobby?white:chemistry?clay:teaching||northern||college?cream:brick
        pier(topStrip,'acStone',pierTint,-step*.5+.04,pierWidth,.193,teaching?.69:.47)
        if(terminal&&k&&L>12)pier(topStrip,'acStone',pierTint,step*.5-.08,pierWidth,.19,.43)
        if(door&&!f&&!portico){
          if(id!==102&&id!==103)entranceTrim(b,step,topStrip,section)
          const canopy=annex?1.9:2.6
          strip(topStrip,'acStone',cream,H-head+.055,canopy*.5,.21,canopy)
          strip(topStrip,'metal',charcoal,H-head+.01,canopy,.085,.066)
          for(const t of [-1,1])section(topStrip,'solid',0xffedb6,t*step*.269,H-head-.064,canopy*.53,.68,.025,.105)
          const sign=Math.min(5.3,step-.45)
          const shade=workshop?0x394344:teaching||annex?0x285652:northern?0x73422d:0x103d35
          const high=H-head+(workshop?.12:.225)
          section(topStrip,'metal',shade,0,high,canopy+.025,sign,.564,.12)
          ribbon(topStrip,'plaque'+id,0xffffff,high,.558,canopy+.093,sign-.055)
          section(topStrip,'metal',0xc6ae79,0,high-.273,canopy+.09,sign,.022,.024)
          if(lecture.includes(id)||northern||workshop){
            for(const end of [-1,1]){
              const line=end*(step*.5-.14)
              section(topStrip,'metal',shade,line,H-head-.041,canopy*.5,.111,.209,canopy+.064)
              section(topStrip,'metal',slate,line,H-head+.349,canopy*.457,.053,.061,canopy*.994,Q(.246))
            }
          }
        }
        if(!entryFloor){
          const sill=panel('wall',0,foot,.193)
          surface(sill,lab||northern||endCore||openGallery?'acStone':'brick',roundEnd?slate:computer||lobby?white:lab?brick:openGallery||northern?cream:0xffdecd)
          const h=H-foot-head
          strip(sill,'acStone',teaching||northern?white:stone,foot-.045,.116,.094,.341)
          if(openGallery){
            ribbon(sill,'acRails',0xa6aba7,.91,.43,.118)
            strip(sill,'metal',slate,1.14,.125,.058,.086)
            if(teaching){
              if(k%2===0)pier(topStrip,'acStone',white,-step*.5+.45,.16,.245,.44)
              section(topStrip,'solid',0xffedba,0,H-.257,-1.47,1.26,.036,.38)
            }
          }else{
            const win=panel('window',foot,h,.067)
            win.sill=sill;win.lintel=topStrip
            const lit=lobby||!ri&&R()<(teaching?.23:annex?.18:college?.13:lan?.11:workshop?.086:.038)
            surface(win,lit?'acLit':'acWindow',lit?0xfdfbee:tints[Math.floor(R(0,tints.length))])
            const y=foot+h*.5
            section(win,'metal',glass?slate:0x879293,0,y,.081,.084,h,.117)
            strip(win,'metal',glass?charcoal:slate,foot+h*.76,.072,.063,.087)
            if(teaching||northern){
              for(let u of [-.25,.25])section(win,'metal',0xb2b7b1,step*u,y,.08,.059,h,.082)
              if(R()<.19){
                const sash=h*.23,rot=Q(-.38)
                section(win,'glass',0x7d8f92,step*.125,H-head-sash*.5,.177,step*.24,sash,.064,rot)
                section(win,'metal',slate,step*.125,H-head-sash,.285,step*.25,.064,.059)
              }
            }
            if(salon){
              pier(topStrip,'acStone',brick,0,.59,.183,.31)
              for(const u of [-.202,.202]){
                section(sill,'acStone',cream,step*u,foot-.07,.241,step*.36,.13,.43)
                section(topStrip,'acStone',cream,step*u,H-head+.03,.192,step*.36,.12,.29)
              }
            }
            if(workshop&&k%4===1&&f>0){
              section(sill,'metal',0xe2dcc8,.65,.529,.36,1.1,.635,.446)
              section(sill,'cooler',white,.65,.529,.595,1.084,.627,1,Q(),'plane')
              section(sill,'iron',slate,.65,.175,.36,1.21,.084,.686)
            }
            if(college&&f>0&&L>17)strip(sill,'cast',cream,foot-.073,.427,.128,.94)
            if((twin||id===104)&&!ri&&L>8&&!roundEnd){
              for(let u of [-.25,0,.25])pier(topStrip,'acStone',id===104?white:brick,step*u,.194,.39,twinFront?.73:.41)
            }
            if(screen&&(institute||band<bays*.33)&&f>0&&(institute||f<levels-1)){
              for(let u of [-.375,-.125,.125,.375])section(win,'acStone',white,step*u,y,.31,.269,h,.54)
              strip(win,'acStone',white,y,.275,.256,.41)
              strip(sill,'acStone',white,foot*.5,.274,foot,.43)
              strip(topStrip,'acStone',white,H-head*.5,.26,head,.436)
            }
            if(labFront&&f&&k%3!==1){
              strip(topStrip,'cast',cream,H-.13,.618,.156,1.41)
              for(let u of [-.35,.35])section(topStrip,'iron',slate,step*u,H-.39,.772,.066,.072,1.34,Q(-.31))
            }
            if(northern&&f>0&&!ri&&L>14){
              strip(sill,'acStone',terracotta,.45,.113,.78,.15)
              strip(topStrip,'iron',bronze,H-.7,.36,.06,.74)
            }
            if(id===51&&auditorium)strip(topStrip,'acStone',cream,H-.33,.67,.31,1.58)
          }
        }
        if(twinFront){
          // Three recessed vertical grids along the road, bounded by full
          // height red piers and a continuous openwork crown.
          if(k%4===0)pier(topStrip,'acStone',brick,-step*.5,1.67,.782,1.86)
          if(k===bays-1)pier(topStrip,'acStone',brick,step*.5,1.67,.782,1.86)
          if(last)strip(topStrip,'acStone',brick,H-.46,.782,1.13,1.83)
        }
        if(curvedWing&&last){
          strip(topStrip,'acStone',white,H-.05,1.17,.43,2.72)
          strip(topStrip,'metal',slate,H+.179,2.46,.16,.17)
        }
        if(chemWing){
          if(k%3===0)pier(topStrip,'acStone',brick,-step*.5,1.21,.618,1.43)
          if(f===1||f===5||last)strip(topStrip,'acStone',cream,H-.22,.255,.49,.76)
        }
        if(screen&&institute){
          if(terminal)pier(topStrip,'acStone',brick,Math.sign(along)*(step*.5-.36),1.52,.95,2.03)
          if(last)strip(topStrip,'acStone',brick,H-.38,1.02,1.31,2.28)
        }
        if(scienceArcade){
          pier(topStrip,'acStone',cream,-step*.5,.63,.53,1.08)
          if(!f)strip(topStrip,'cast',cream,H-.165,.77,.32,1.76)
        }
        if(computer){
          if(terminal)pier(topStrip,'acStone',white,Math.sign(along)*(step*.5-1.31),2.88,1.065,2.37)
          if(f<2&&k>1&&k<6){
            pier(topStrip,'acStone',white,-step*.5,.84,2.91,.94)
            if(!f)section(topStrip,'cast',basalt,-step*.5,.21,2.91,.92,.42,1.03)
          }
          if(f===1){
            strip(topStrip,'acStone',white,H-.249,1.76,.46,3.95)
            for(let x of [-1.84,-.59,.59,1.84])section(topStrip,'metal',stone,x,H-.51,1.86,.127,.18,3.86)
            section(topStrip,'solid',0xffedbd,0,H-.493,1.89,.86,.039,.53)
          }
          if(last){
            strip(topStrip,'acStone',white,H-.85,1.178,2.61,1.84)
            if(k===3)ribbon(topStrip,'acName',0xffffff,H-.875,2.15,2.124,25.3)
          }
          if(!terminal&&f>=2)for(let x of [-.25,.25])pier(topStrip,'acStone',white,x*step,.231,.421,.6)
        }
        if(flank&&f<2)pier(topStrip,'acStone',white,0,.59,.78,.66)
        if(chemistry){
          if(terminal){
            pier(topStrip,'acStone',clay,0,step,1.67,3.63)
            if(!f)for(let y of [.44,1.36,2.28])strip(topStrip,'acStone',cream,y,3.51,.31,.091)
          }
          else if(f>=2){
            for(const x of [-.25,.25])pier(topStrip,'acStone',clay,step*x,.97,.292,.72)
          }else if(k!==1)for(let x of [-.39,-.61])pier(topStrip,'acStone',clay,step*x,.53,2.86,.67)
          if(last)strip(topStrip,'acStone',clay,H-.83,1.71,2.32,3.76)
          if(f===1){
            strip(topStrip,'acStone',clay,H-.28,1.979,.62,4.06)
            if(k===3)ribbon(topStrip,'acChem',0xffffff,H+.801,1.57,3.79,16.38)
          }
        }
      }
    }
  }
  // Mechanical penthouses, stair heads and small solar shade arrays are
  // anchored to individual roof panels, never left behind after collapse.
  if(link)return
  // Lan Yuan's white lantern is offset towards the corner of the projecting
  // wing. Give each face its own backing cell, with a supported circular cap.
  const lanternX=132.1,lanternZ=-392.8
  if(lan){
    // OSM has two very narrow attached footprints with no storey height.
    // Model them as overhangs, cut to the existing ground floor slab bays.
    for(const annex of terrain.attachments||[]){
      if(annex.owner!==b.osm)continue
      const points=annex.ring.map(([x,z])=>V(x,0,z).applyQuaternion(Q(0,b.angle)))
      const sizes=axis=>{
        const a=points.map(p=>p[axis]),low=Math.min(...a),high=Math.max(...a)
        return [low,high]
      }
      const [xmin,xmax]=sizes('x'),[zmin,zmax]=sizes('z')
      for(const tile of tiles[0]){
        const p=tile.p.clone().applyQuaternion(Q(0,b.angle))
        const alongX=xmax-xmin>zmax-zmin
        const x0=alongX?Math.max(xmin,p.x-tile.s.x*.5):xmin,x1=alongX?Math.min(xmax,p.x+tile.s.x*.5):xmax
        const z0=alongX?zmin:Math.max(zmin,p.z-tile.s.z*.5),z1=alongX?zmax:Math.min(zmax,p.z+tile.s.z*.5)
        const gap=alongX?z0-p.z-tile.s.z*.5:x0-p.x-tile.s.x*.5
        if(gap>1.1||gap<0||x1-x0<.05||z1-z0<.05)continue
        const x=(x0+x1)*.5-p.x,z=(z0+z1)*.5-p.z
        add(tile,'acStone',cream,x,-.14,z,x1-x0,.31,z1-z0)
        add(tile,'metal',slate,x,.039,z,x1-x0,.053,z1-z0)
      }
    }
    const drum=[]
    const cell=(x,z)=>roof.reduce((a,t)=>{
      const d=o=>(o.p.x-x)**2+(o.p.z-z)**2
      return d(t)<d(a)?t:a
    })
    for(let j=0;j<4;j++){
      const a=j*Math.PI*.5,x=lanternX+Math.sin(a)*5.43,z=lanternZ+Math.cos(a)*5.43
      const tile=cell(x,z)
      const face=s.fixed('wall',levels,V(x,levels*H+2.74,z),V(10.48,5.44,.32),Q(0,a))
      face.corners=tile.pillars;face.base=tile
      surface(face,'acStone',white)
      add(face,'acStone',stone,0,2.49,.18,11.31,.44,.41)
      add(face,'cast',white,0,2.79,.19,11.64,.21,.88)
      add(face,'acArch',white,0,-.12,.201,3.28,4.24,1,Q(),'plane')
      for(const u of [-1,1]){
        for(const v of [-1,1])add(face,'glass',0xb8c4cc,3.55*u,-.19+1.14*v,.189,.79,1.65,.11)
        add(face,'acStone',cream,5.27*u,0,0,.58,5.41,.51)
      }
      drum.push(face)
    }
    const base=cell(lanternX,lanternZ)
    const deck=s.fixed('wall',levels,V(lanternX,levels*H+5.88,lanternZ),V(11.06,.29,11.06),Q())
    deck.corners=drum;deck.base=base
    surface(deck,'acStone',cream)
    add(deck,'acStone',white,0,.35,0,6.11,.41,6.11,Q(),'cylinder')
    const pillars=[]
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6,x=lanternX+Math.sin(a)*2.28,z=lanternZ+Math.cos(a)*2.28
      const column=s.fixed('wall',levels,V(x,levels*H+8.22,z),V(.46,4.01,.46),Q(0,a))
      column.corners=[deck];column.base=deck
      add(column,'acStone',white,0,0,0,.5,4.01,.5,Q(),'cylinder')
      add(column,'cast',cream,0,1.78,0,.69,.34,.69,Q(),'cylinder')
      pillars.push(column)
    }
    const cap=s.fixed('wall',levels,V(lanternX,levels*H+10.52,lanternZ),V(5.49,.38,5.49),Q())
    cap.corners=pillars;cap.base=deck
    for(const [width,h,y,tint] of [[5.72,.39,0,cream],[6.11,.16,.24,white],[4.23,.8,.71,stone],[4.66,.21,1.19,white]]){
      add(cap,'acStone',tint,0,y,0,width,h,width,Q(),'cylinder')
    }
  }
  for(const [i,tile] of roof.entries()){
    if(tile.s.x<3.2||tile.s.z<3.2)continue
    if(lan&&Math.abs(tile.p.x-lanternX)<8&&Math.abs(tile.p.z-lanternZ)<8)continue
    const ratio=i/roof.length
    if((i===Math.floor(roof.length*.24)||i===Math.floor(roof.length*.77))&&roof.length>6){
      const w=Math.min(tile.s.x-.21,5.32),d=Math.min(tile.s.z-.21,4.27)
      add(tile,'acStone',teaching?white:brick,0,1.31,0,w,2.39,d)
      add(tile,'cast',cream,0,2.55,0,w+.27,.22,d+.28)
      add(tile,'acGrille',0xb0b5b5,0,1.43,d/2+.044,w*.61,.91,.075)
      add(tile,'acGrille',stone,0,1.43,-d/2-.044,w*.61,.91,.075)
      add(tile,'metal',slate,-w/2-.035,1.15,.16,.091,2.07,1.19)
      add(tile,'metal',stone,-w/2-.26,2.27,.16,.72,.073,1.56)
      add(tile,'acStone',stone,0,2.67,0,w+.17,d+.18,1,flat,'plane')
    }else if(lab&&ratio>.22&&ratio<.59&&i%3===1){
      add(tile,'cast',stone,0,.22,0,3.08,.2,2.29)
      for(const x of [-.72,.72]){
        add(tile,'metal',0xe2dfd3,x,.91,0,1.16,1.18,1.6)
        add(tile,'acGrille',0xd0d3cb,x,.88,.817,1.01,.87,.063)
        add(tile,'iron',slate,x,1.51,0,.82,.07,.82,Q(),'cylinder')
      }
    }else if((teaching||workshop||college)&&tile.s.x>4&&tile.s.z>4&&i%5===id%5){
      add(tile,'metal',stone,0,.34,0,3.63,.43,2.08)
      add(tile,'acWindow',0x9faeb6,0,.58,0,3.47,.073,1.96)
      add(tile,'metal',stone,0,.64,0,.082,.07,2.03)
    }
  }
}
