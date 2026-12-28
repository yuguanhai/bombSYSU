import * as T from 'three'
import {V,Q,shapes} from './graphics.js'

// A shared mesh per trim keeps the entire parked car on one movable
// instance. Local -Z faces forwards and local Y=0 is the tyre contact line.
export function carModels(m){
  shapes.campusSedan??=coachwork(false)
  shapes.campusEstate??=coachwork(true)
  const paint=m.streetCar=new T.MeshStandardMaterial({
    vertexColors:true,metalness:.37,roughness:.3,side:T.DoubleSide,
    envMap:m.clouds,envMapIntensity:.77
  })
  paint.onBeforeCompile=m.streetCycle.onBeforeCompile
}
function coachwork(estate){
  const p=[],c=[],color=new T.Color(),pt=V(),m=new T.Matrix4()
  const black=0x1b2023,rubber=0x202224,silver=0xa5adae,steel=0x525655,
    glass=0x344957,light=0xe7f0f1,red=0xd6291e,paint=0xffffff
  const cube=new T.BoxGeometry().toNonIndexed().getAttribute('position')
  const cylinder=new T.CylinderGeometry(.5,.5,1,18).toNonIndexed().getAttribute('position')
  const vertex=(x,y,z)=>{p.push(x,y,z);c.push(color.r,color.g,color.b)}
  function face(t,a,b,d,e){
    color.set(t)
    for(const v of [a,b,d,d,e,a])vertex(...v)
  }
  function box(t,x,y,z,w,h,d,q=Q(),shape=cube){
    color.set(t);m.compose(V(x,y,z),q,V(w,h,d))
    for(let i=0;i<shape.count;i++){
      pt.fromBufferAttribute(shape,i).applyMatrix4(m)
      vertex(pt.x,pt.y,pt.z)
    }
  }
  function bar(t,a,b,r){
    const u=V(...a),v=V(...b).sub(u),n=v.length()
    box(t,...u.addScaledVector(v,.5).toArray(),r,n,r,new T.Quaternion().setFromUnitVectors(V(0,1,0),v.normalize()))
  }
  function ribbon(t,lines){
    for(let i=1;i<lines.length;i++)face(t,...lines[i-1],lines[i][1],lines[i][0])
  }
  const high=estate?1.617:1.443,front=estate?-.58:-.498,rear=estate?1.534:1.009
  const rim=estate?.335:.313,axle=1.37
  const cuts=[-2.221,-2.127,-1.848,0,1.848,2.127,2.221]
  for(let sign of [-1,1])for(let j=0;j<=10;j++)cuts.push(sign*axle+(rim+.057)*Math.cos(j*Math.PI/10))
  cuts.sort((a,b)=>a-b)
  const outline=cuts.map(z=>{
    const k=Math.abs(z),end=Math.max(0,(k-1.848)/.373),u=.917-.111*end**1.5
    const delta=Math.abs(k-axle),radius=rim+.057
    const arch=delta>radius+.001?.215:rim+Math.sqrt(Math.max(0,radius**2-delta**2))
    const waist=(estate?1.00:.939)+.026*z-.054*end
    return {z,u,waist,arch}
  })
  for(const side of [-1,1]){
    const edge=(dx,y)=>outline.map(q=>[(q.u+dx)*side,y(q),q.z])
    const e0=edge(-.028,q=>q.arch),e1=edge(.007,q=>q.arch+.062)
    const e2=edge(-.014,q=>q.waist-.109),e3=edge(-.049,q=>q.waist-.035)
    const e4=edge(-.108,q=>q.waist)
    for(const [col,start,end] of [[estate?rubber:paint,e0,e1],[paint,e1,e2],[paint,e2,e3],[paint,e3,e4]]){
      ribbon(col,start.map((a,i)=>[a,end[i]]))
    }
    ribbon(paint,e4.map(([x,y,z])=>[[x,y,z],[0,y+.042,z]]))
    box(black,side*.88,.228,0,.067,.075,1.963)
    box(silver,side*.92,.282,0,.016,.026,1.947)
    for(const z of [-.842,.185,.944]){
      bar(steel,[.903*side,.282,z],[.907*side,.775,z+.063],.009)
    }
    for(const z of [-.02,.796])box(silver,side*.91,.761,z,.032,.035,.196)
    const lower=estate?.962:.91,x=.827*side,xx=.683*side
    const n=[x,lower,-1.177],b=[xx,high-.077,front],g=[xx,high-.077,rear],e=[x,lower+.062,estate?1.891:1.633]
    face(black,n,b,g,e)
    bar(silver,n,b,.024);bar(silver,b,g,.025);bar(silver,g,e,.021);bar(silver,n,e,.023)
    const a1=[x*1.005,lower+.036,-1.106],b1=[xx*1.012,high-.114,front+.025],c1=[xx*1.012,high-.114,.108],d1=[x*1.005,lower+.064,.122]
    face(glass,a1,b1,c1,d1)
    face(glass,[x*1.005,lower+.064,.223],[xx*1.012,high-.114,.209],[xx*1.012,high-.114,rear-.083],[x*1.005,lower+.098,estate?1.778:1.437])
    bar(black,[x*1.006,lower+.037,.173],[xx*1.008,high-.072,.162],.061)
    bar(paint,n,b,.073);bar(paint,g,e,estate?.137:.164)
    face(paint,b,g,[0,high,rear],[0,high,front])
    if(estate){
      box(black,side*.516,high+.012,.441,.052,.057,1.979)
      box(silver,side*.516,high+.051,.441,.065,.032,1.998)
    }
    box(black,side*.898,lower+.064,-.84,.221,.055,.117)
    box(paint,side*.999,lower+.113,-.83,.166,.1,.164)
    box(silver,side*1.004,lower+.105,-.742,.157,.082,.017)
    for(let k of [-1,1]){
      const z=axle*k
      for(const [col,offset,r,width] of [[rubber,.802,rim,.238],[silver,.922,rim*.716,.014],[black,.931,rim*.616,.009],[steel,.943,rim*.217,.016]]){
        box(col,side*offset,rim,z,r*2,width,r*2,Q(0,0,Math.PI/2),cylinder)
      }
      for(let j=0;j<6;j++){
        const a=j*Math.PI/3
        box(silver,side*.94,rim+.115*Math.sin(a),z+.115*Math.cos(a),.018,.042,.169,Q(-a))
      }
    }
  }
  box(black,0,.296,0,1.531,.183,4.317)
  for(const side of [-1,1]){
    const topZ=side<0?front:rear,baseZ=side<0?-1.181:estate?1.894:1.634
    const low=estate?side<0?.97:1.034:side<0?.929:.98
    face(glass,[-.802,low,baseZ],[-.69,high-.068,topZ],[.69,high-.068,topZ],[.802,low,baseZ])
    face(paint,[-.683,high-.077,topZ],[0,high,topZ],[.683,high-.077,topZ],[0,high-.067,topZ])
    box(paint,0,(side<0?.604:.641)+(estate?.03:0),side*2.155,1.614,side<0?.421:.507,.144)
    box(paint,0,.371,side*2.156,1.606,.169,.164)
    box(black,0,.247,side*2.142,1.554,.097,.157)
    for(const k of [-1,1]){
      const a=Q(0,side*k*.193)
      box(black,k*.576,side<0?.703:.766,side*2.204,.482,.166,.066,a)
      box(side<0?light:red,k*.576,side<0?.712:.777,side*2.23,.447,.112,.041,a)
      box(side<0?0xe9b34a:light,k*.739,side<0?.708:.778,side*2.199,.083,.079,.042,a)
      box(black,k*.574,.391,side*2.237,.257,.113,.036)
      box(side<0?light:red,k*.583,.399,side*2.258,.15,.046,.027)
    }
    if(side<0){
      box(black,0,.636,-2.238,.711,.246,.044)
      for(let j=-1;j<=1;j++)box(silver,0,.661+j*.065,-2.264,.661,.013,.014)
      box(black,0,.359,-2.239,.829,.117,.044)
    }else box(silver,0,.752,2.235,.842,.031,.021)
    box(silver,0,.744,side*2.274,.082,.061,.027)
    box(estate?0x367581:0x205da4,0,.496,side*2.272,.441,.134,.027)
    for(let i=-3;i<=3;i++)box(light,i*.055,.5,side*2.291,.022,.064,.01)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  g.computeVertexNormals()
  return g
}
