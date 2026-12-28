import * as T from 'three'
import {V,Q,paint} from './graphics.js'
import {terrain} from './levels.js'

const stone=0xf5efe2,bronze=0x986d40,steel=0x344f4e,light=0xfff1ca,
  glass=0xc4e6da,rail=0xb0bab6
const pi=Math.PI

export function courtMaterials(m){
  m.adminCeiling=new T.MeshStandardMaterial({map:paint(512,512,(g,w,h)=>{
    g.fillStyle='#847e73';g.fillRect(0,0,w,h)
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      g.fillStyle=(i+j)%3?'#ebe8dd':'#e9e6dc'
      g.fillRect(64*i+1,64*j+1,62.5,62.5)
      g.fillStyle='#fffcf2';g.fillRect(64*i+1,64*j+1,62.5,1)
    }
  }),roughness:.9,emissive:0x33312c})
  const sign=(text,sub)=>{
    const map=paint(1280,256,(g,w,h)=>{
      g.textBaseline='middle';g.textAlign='center'
      g.font='bold 168px KaiTi,STKaiti,serif'
      g.fillStyle='#684726';g.fillText(text,w/2+3,107,1230)
      const color=g.createLinearGradient(0,12,0,173)
      color.addColorStop(0,'#fff7d5');color.addColorStop(.44,'#ffde88');color.addColorStop(1,'#e3ae60')
      g.fillStyle=color;g.fillText(text,w/2,101,1230)
      g.font='bold 43px Georgia';g.fillStyle='#ffedbc';g.fillText(sub,w/2,221,1226)
    })
    return new T.MeshStandardMaterial({map,alphaTest:.4,roughness:.43,emissive:0x473012})
  }
  m.adminA=sign('行政楼  A 座','ADMINISTRATION   /   A')
  m.adminB=sign('行政楼  B 座','ADMINISTRATION   /   B')
  m.adminGlass=new T.MeshStandardMaterial({map:paint(512,256,(g,w,h)=>{
    const grad=g.createLinearGradient(0,0,0,h)
    for(const [p,c] of [[0,'#1e363c'],[.21,'#407881'],[.52,'#487077'],[.74,'#284f50'],[1,'#162e35']])grad.addColorStop(p,c)
    g.fillStyle=grad;g.fillRect(0,0,w,h)
    for(let i=0;i<8;i++){
      const x=i*64
      g.fillStyle=i%3?'#a8c6bf1e':'#0c2f2f25';g.fillRect(x,0,61,h)
      g.fillStyle='#ecf9ee84';g.fillRect(x+10,79,42,4);g.fillRect(x+10,87,42,1.5)
      g.fillStyle='#385153';g.fillRect(x,0,3,h);g.fillRect(x,48,64,3)
    }
    for(let i=0;i<26;i++){g.fillStyle='#2033382d';g.fillRect(2,i*10,w,1)}
  }),roughness:.24,metalness:.21,envMap:m.clouds,envMapIntensity:.59})
}

function glazed(add,o,panes=3,entrance=false){
  const {x:w,y:h,z:d}=o.s
  const z=d/2+.026
  o.finish='adminGlass'
  add(o,'adminGlass',glass,0,0,0,w,h,d)
  for(let j=0;j<=panes;j++)add(o,'metal',steel,(j/panes-.5)*w,0,z,.065,h,.128)
  for(const y of [-.49,.239,.49])add(o,'metal',steel,0,y*h,z,w,.068,.136)
  if(!entrance)return
  for(const y of [-.144,-.11])add(o,'solid',0xd0d8cb,0,y*h,z+.005,w,.04,.015)
  for(const a of [-1,1]){
    const x=.134*a
    add(o,'metal',bronze,x,-.331,z+.162,.037,.72,.039)
    for(const y of [-.608,-.056])add(o,'metal',bronze,x,y,z+.08,.039,.042,.191)
  }
  add(o,'metal',bronze,0,-h/2+.093,z,w,.171,.074)
}

// Separate, inset A/B vestibules with a passable centre and impact glass.
export function adminEntry(kit,b,f,x0,z0,x1,z1,upper){
  const {fixed,add,fill}=kit,w=Math.hypot(x1-x0,z1-z0),H=b.H
  const q=Q(0,-Math.atan2(z1-z0,x1-x0)),centre=V((x0+x1)/2,H*f,(z0+z1)/2)
  const at=(x,y,z,a,h,d,kind='wall')=>fixed(kind,f,V(x,y,z).applyQuaternion(q).add(centre),V(a,h,d),q)
  const cap=.897,offset=upper ? .244 : 0
  const head=at(0,H-cap/2-offset,-.13,w-.32,cap,.187)
  head.overhead=true;fill(head,'axisClay')
  add(head,'metal',steel,0,-.012,.054,w-.11,.776,.239)
  add(head,b.id===72?'adminA':'adminB',0xffffff,0,.002,.185,Math.min(3.88,w-.371),.614,1,Q(),'plane')
  const clear=Math.min(w*.561,2.998)
  for(const a of [-1,1]){
    const wing=(w-clear)/2
    const panel=at(a*(w+clear)/4,(H-cap-offset)/2,-.13,wing-.259,H-cap-offset-.012,.084,'window')
    panel.lintel=head;glazed(add,panel,wing>1?2:1,wing>1)
    add(panel,'libStone',stone,a*(wing/2-.121),0,.142,.254,H-cap-offset,.475)
    add(panel,'metal',steel,-a*wing/2,0,.056,.13,H-cap-offset,.154)
  }
  for(const a of [-1,1]){
    add(head,'metal',bronze,0,a*.415,.169,w,.049,.094)
    add(head,'solid',light,a*w*.282,-.491,.228,.63,.033,.127)
  }
  // Keep the projecting drip edge below the name at eye height.
  add(head,'libStone',stone,0,-.427,.156,w+.017,.094,.369)
  if(!upper){
    add(head,'metal',steel,0,.435,1.044,w+.212,.185,2.25)
    add(head,'metal',bronze,0,.42,2.181,w+.211,.069,.069)
    for(const a of [-1,1]){
      add(head,'metal',steel,a*w*.404,.347,1.006,.057,.071,2.16)
      add(head,'solid',light,a*w*.283,.309,1.324,.824,.039,.187)
    }
    add(head,'libStep',stone,0,cap*.5-H+.067,.437,w-.166,.134,1.193)
  }
}

// OSM way 1388410635 spans the covered footway 1388426384. The original
// cells split the deck at the path centreline. Use one clear span there,
// with the two flanking rows set out symmetrically about the path.
export const linkBase=terrain.buildings[40].minLevel
const east=-74.31,west=-100.83
const strips=[
  [west,-95.08,-203.77,-175.12],
  [-95.08,-87.73,-199.2,-178.2],
  [-87.73,-80.79,-203.04,-170.91],
  [-80.79,east,-203.04,-173.4]
]
export const bridgeBays=strips.flatMap(([a,b,n,s])=>[
  [a,n,b,-194.25],[a,-194.25,b,-183.65],[a,-183.65,b,s]
]).concat([[-78.87,-173.4,east,-165.69],[-75.78,-165.69,east,-157.98],[-75.78,-157.98,east,-151.08]])

export function administration(kit,b,tiles){
  const {fixed,add}=kit,{H,minLevel,levels}=b
  // The piers are the structural bodies themselves. Stone bases and caps
  // belong to their own pier, so a broken support leaves no casing behind.
  for(let f=minLevel-1;f<levels;f++){
    const tall=f===minLevel-1,roof=f===levels-1
    for(const post of new Set(tiles[f].flatMap(o=>o.pillars))){
      const {x:w,y:h}=post.s
      post.finish='libStone'
      add(post,'libStone',stone,0,0,0,w,h,w,Q(),tall?'cylinder':'box')
      if(tall){
        add(post,'axisStone',0xbbbbb0,0,.47-h/2,0,.83,.94,.83,Q(),'cylinder')
        add(post,'libStone',0xcac3b2,0,.96-h/2,0,.86,.085,.86,Q(),'cylinder')
        add(post,'libStone',stone,0,h/2-.36,0,.85,.72,.85,Q(),'cylinder')
      }
    }
    for(const [i,deck] of tiles[f].entries()){
      const [l,t,r,d]=bridgeBays[i],w=r-l,h=d-t
      // Rest the transverse beams, ceiling finish and light fittings on
      // individual panels, including at the two recessed ends.
      add(deck,'adminCeiling',0xfffdf6,0,-.137,0,w-.02,.034,h-.02)
      add(deck,'libStep',roof?0xb4b0a5:stone,0,.12,0,w-.01,.023,h-.01)
      for(const side of [-1,1]){
        add(deck,'libStone',stone,0,-.25,side*(h*.5-.15),w,.31,.3)
        add(deck,'libStone',stone,side*(w*.5-.128),-.34,0,.256,.48,h)
      }
      if(w>3)for(const z of [-h*.242,h*.242]){
        add(deck,'metal',steel,0,-.185,z,1.63,.07,.28)
        add(deck,'tubeLight',light,0,-.226,z,1.54,.017,.211)
      }
      if(r!==east&&l!==west)continue
      const side=r===east?1:-1,edgeX=side*(w/2+.11)
      // Exposed horizontal brick bands and pale coping follow the two
      // straight edges of the mapped span. The galleries stay open.
      add(deck,'axisClay',0xfbf2e3,edgeX,-.126,0,.57,.74,h+.002)
      add(deck,'libStone',stone,edgeX+.071*side,-.48,0,.68,.142,h)
      add(deck,'libStone',stone,edgeX+.1*side,.244,0,.783,.123,h)
      add(deck,'metal',steel,edgeX+.387*side,-.355,0,.033,.036,h)
      if(roof){
        add(deck,'axisClay',0xfaf1dd,edgeX,.5,0,.364,.61,h)
        add(deck,'libStone',stone,edgeX,.83,0,.578,.105,h)
        continue
      }
      const n=Math.ceil(h/5.6),length=h/n
      for(let k=0;k<n;k++){
        const z=t+(k+.5)*length
        const panel=fixed('wall',f+1,V((side>0?r:l)+.036*side,(f+1)*H+.721,z),V(length-.455,.924,.115),Q(0,side*pi/2))
        panel.finish='metal'
        // Nearest bay can be ambiguous at the dogleg. Tie each railing
        // to the deck actually under it and the two posts bordering it.
        panel.base=deck;panel.top=tiles[f+1][i]
        const p=panel.top.pillars
        panel.corners=side>0?[p[1],p[3]]:[p[0],p[2]]
        const runs=Math.ceil(length/1.18)
        for(let j=0;j<=runs;j++)add(panel,'metal',steel,length*(j/runs-.5),-.08,0,.054,1.06,.065)
        for(const y of [-.301,-.087,.134,.402])
          add(panel,'metal',y>.3?steel:rail,0,y,0,length,y>.3?.077:.041,.075)
        add(panel,'libStone',stone,0,-.489,0,length,.22,.242)
      }
    }
    // A and B use slightly rotated structural grids. Short returns close
    // their curved wall recesses, meeting the inset slabs inside each door.
    // Keep a small contact margin so joined blocks can fracture independently.
    const landing=(i,l,r,t,d)=>{
      const o=fixed('wall',f,V((l+r)/2,(f+1)*H-.121,(t+d)/2),V(r-l-.02,.232,d-t-.02),Q())
      const owner=tiles[f][i]
      o.overhead=true;o.top=owner
      o.corners=d<=owner.p.z?owner.pillars.slice(0,2):owner.pillars.slice(2)
      o.finish='libStep'
      add(o,'libStep',roof?0xb4b0a5:stone,0,.01,0,r-l,.245,d-t)
    }
    landing(0,west,-95.08,-204.48,-203.77)
    landing(3,-95.08,-87.73,-204.42,-199.2)
    landing(6,-87.73,-80.79,-204.21,-203.04)
    landing(9,-80.79,east,-204.032,-203.04)
    landing(2,west,-95.08,-175.12,-174.2)
    landing(5,-95.08,-89.3,-178.2,-174)
    landing(5,-89.3,-87.73,-178.2,-170.01)
    landing(8,-87.73,-81.35,-170.91,-166.86)
    landing(12,-81.35,-80.79,-170.91,-167.03)
    landing(12,-80.79,-78.87,-173.4,-165.69)
    landing(12,-80.79,-77.64,-165.69,-161.82)
    landing(13,-77.64,-75.78,-165.69,-157.98)
    landing(13,-76.24,-75.78,-157.98,-151.08)
  }
}
