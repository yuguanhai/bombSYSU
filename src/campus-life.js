import {Q,seeded} from './graphics.js'
import {terrain,buildings} from './levels.js'
import {sites} from './campus-life-sites.js'
import {streetMaterials,panelTint} from './campus-life-models.js'
import {carModels} from './campus-life-cars.js'

const pi=Math.PI,half=pi/2,plain=Q(),flat=Q(-half),white=0xf1f0df,
  green=0x245e50,steel=0x474f4f,cream=0xd5cbb5,brass=0xd1b16e
const parkingColors=[0xffc02a,0x287b92,0x328b9d,0xe38933,0x535760,0x4a9882,0xf6c22c]
const scooterColors=[0xf0edda,0x277e70,0xc15443,0x393f4c,0xabc3be,0x8193ba]
const carColors=[0xdce6e6,0x435461,0x753a36,0x216778,0xd3cbc1,0x353e4b,0xf3f0e8,0x7c909d]
const poi=[100,11,31,8,4,3,96,72,1,12,38,9]

// A short paved apron joins each pad to the nearest path. The new ground
// stays below the mapped paving and carries no additional collision.
function approach({x,z,type},paths){
  let dist=type==='B'?16:type==='P'?14:type==='C'?9:21,link
  for(const [w,road] of terrain.roads){
    if(w<3.7&&type==='K')continue
    for(let i=1;i<road.length;i++){
      const [u,v]=road[i-1],[a,b]=road[i],dx=a-u,dz=b-v
      const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz)))
      const l=u+dx*t-x,h=v+dz*t-z,L=Math.hypot(l,h)
      if(L-w/2>=dist||L<.5||!Number.isFinite(L))continue
      const ux=l/L,uz=h/L
      dist=L-w/2
      const ww=Math.min(type==='V'||type==='K'?1.66:type==='B'?1.2:.844,w*.45)
      const X=x+ux*(dist+.25),Z=z+uz*(dist+.25)
      link=[[[x-uz*ww,z+ux*ww],[x+uz*ww,z-ux*ww],[X+uz*ww,Z-ux*ww],[X-uz*ww,Z+ux*ww]]]
    }
  }
  if(link&&!link[0].some(([u,v])=>v>=-63&&v<=87&&(u>=-90&&u<=-53||u>=36&&u<=70)
    ||v>=300&&v<=400&&u>=-142&&u<=-83))paths.push(link)
}
export function campusLife(m,box,block,ground,label,registerVehicle){
  streetMaterials(m)
  carModels(m)
  const paths=[]
  for(const site of sites()){
    const {type,x,z,a,w,d}=site
    if('CPBVK'.includes(type))approach(site,paths)
    const c=Math.cos(a),s=Math.sin(a),rotation=Q(0,-a)
    const rand=seeded(Math.floor((x+1100)*6277+(z+1100)*9851))
    let group=null
    function begin(kind,u,v,w,h,d){
      group={kind,fixture:true,x:x+u*c-v*s,z:z+u*s+v*c,y:0,yaw:-a,w,h,d,parts:[],boxes:[]}
    }
    function commit(){
      if(group&&group.parts.length&&registerVehicle)registerVehicle(group)
      group=null
    }
    function add(mat,tint,u,y,v,width,height,depth,q=plain,shape='box'){
      const part=box(mat,tint,x+u*c-v*s,y,z+u*s+v*c,width,height,depth,q===plain?rotation:rotation.clone().multiply(q),shape)
      if(group&&part&&y>.04){part.pool.movable=true;group.parts.push(part)}
      return part
    }
    const solid=(...args)=>add('solid',...args)
    const metal=(...args)=>add('metal',...args)
    const pier=(u,y,v,width,height,depth)=>{
      const args=[x+u*c-v*s,y,z+u*s+v*c,width,height,depth,-a]
      if(group&&registerVehicle)group.boxes.push(args)
      else block(...args,'furniture')
    }
    function vehicle(kind,u,v,angle,width,height,depth,parts){
      if(!registerVehicle)return
      for(const p of parts)if(p)p.pool.movable=true
      registerVehicle({kind,x:x+u*c-v*s,y:.024,z:z+u*s+v*c,yaw:angle-a,w:width,h:height,d:depth,parts})
    }
    const panel=(id,u,y,v,width,height,reverse=false)=>add('streetPanel',panelTint(id),u,y,v,width,height,1,reverse?Q(0,pi):plain,'plane')
    const pad=(width=w,depth=d)=>{
      add('cast',0xdad3be,0,-.037,0,width,.105,depth)
      add('ao',0xffffff,0,.021,0,width*1.06,depth*1.07,1,flat,'plane')
    }
    const bench=(u,v,width)=>{
      for(let k of [-1,1]){
        add('cast',cream,u+k*width*.375,.237,v,.154,.439,.491)
        metal(steel,u+k*width*.375,.62,v-.244,.06,.59,.057,Q(-.11))
      }
      for(let k of [-1,0,1])solid(0xa97248,u,.47,v+k*.166,width,.065,.153)
      for(let y of [.687,.851])solid(0x9f6e49,u,y,v-.237,width,.136,.059,Q(-.11))
      pier(u,.261,v,width-.11,.511,.445)
    }
    const cover=(span,dep,transport)=>{
      const roof=transport?0x306656:0x637c78
      for(const side of [-1,1]){
        const u=side*(span/2-.41)
        metal(green,u,1.34,-.78,.137,2.67,.144)
        add('cast',cream,u,.156,-.78,.286,.32,.291)
        metal(steel,u,2.334,-.181,.083,.088,1.42,Q(-.42))
        metal(green,u,2.61,0,.091,.122,dep-.17)
        pier(u,1.28,-.78,.15,2.56,.15)
      }
      const num=transport?5:7
      for(let i=0;i<num;i++){
        const u=span*((i+.5)/num-.5)
        metal(i%2?roof:transport?0x3e7262:0x748c86,u,2.762,0,span/num-.006,.11,dep,Q(-.062))
        metal(cream,u+span/(2*num)-.029,2.825,0,.042,.052,dep,Q(-.062))
      }
      metal(green,0,2.75,dep*.5,span,.25,.095)
      metal(brass,0,2.663,dep*.5+.052,span,.024,.021)
      metal(green,0,2.615,-dep*.5,span,.231,.106)
      for(let u of [-2,2])solid(0xfff3d5,u,2.65,.16,1.27,.058,.152)
    }
    const kinds={N:'board',M:'guide',L:'bench',F:'planter',T:'bin',H:'parasol',G:'table',A:'bars',X:'sign'}
    if(kinds[type])begin(kinds[type],0,0,w,type==='M'?3.45:2.4,d)
    if(type==='V'||type==='K'){
      const paired=type==='K'
      solid(0x858988,0,-.035,0,w,.105,d)
      for(let sign of [-1,1]){
        solid(white,sign*(w/2-.14),.024,0,.083,.012,d-.234)
        solid(white,0,.024,sign*(d/2-.14),w-.231,.012,.083)
      }
      if(paired)solid(white,0,.024,0,.081,.012,d-.22)
      for(let i=0;i<(paired?2:1);i++){
        const dx=(paired?i*2.684-1.342:0)+rand(-.057,.057)
        const dz=rand(-.091,.091)
        const angle=(paired?0:half)+(rand()<.43?0:pi)+rand(-.029,.029)
        const estate=rand()<.41,tint=carColors[Math.floor(rand(0,carColors.length))]
        const mesh=add('streetCar',tint,dx,.024,dz,1,1,1,Q(0,angle),estate?'campusEstate':'campusSedan')
        const shade=add('ao',0xffffff,dx,.036,dz,3.23,6.122,1,Q(0,angle).multiply(flat),'plane')
        vehicle('car',dx,dz,angle,1.825,estate?1.616:1.422,4.497,[mesh,shade])
      }
    }else if(type==='C'||type==='P'){
      const indoor=type==='P'
      pad()
      if(indoor){
        begin('shed',0,0,8.21,2.94,2.93)
        cover(8.21,2.93,false)
        metal(green,0,2.435,-.76,3.139,.491,.107)
        panel(18,0,2.435,-.701,3.07,.46)
        metal(steel,0,1.134,-.921,7.55,.122,.103)
        for(let u of [-2.8,-1.4,0,1.4,2.8]){
          solid(white,u,1.16,-.842,.26,.21,.096)
          solid(green,u,1.151,-.784,.193,.067,.036)
        }
      }
      if(indoor){pier(0,2.77,0,8.21,.18,2.93);commit()}
      const n=indoor?9:6,l=n*.803
      for(let k of [-1,1])solid(0xe5debc,0,.025,k*1.055,l,.013,.049)
      const empty=Math.floor(rand(0,n))
      for(let i=0;i<=n;i++){
        const u=i*.803-l*.5
        solid(white,u,.025,0,.037,.014,2.1)
        if(i===n||i===empty||indoor&&i===((empty+4)%n))continue
        const bike=rand()<(indoor?.39:.74)
        const palette=bike?parkingColors:scooterColors
        const tint=palette[Math.floor(rand(0,palette.length))]
        const lean=bike?rand(-.055,.055):0,angle=rand(-.143,.147)+(rand()<.23?pi:0)
        const dx=u+.402+rand(-.033,.033),dz=rand(-.098,.087)+(i%2?.043:-.041)
        const mesh=add('streetCycle',tint,dx,.024,dz,1,1,1,Q(0,angle,lean),bike?'cityBike':'cityScooter')
        const shade=add('ao',0xffffff,dx,.038,dz,1.13,2.21,1,flat,'plane')
        vehicle(bike?'cycle':'scooter',dx,dz,angle,bike?.36:.443,bike?1.023:1.072,bike?1.61:1.546,[mesh,shade])
      }
    }else if(type==='B'){
      pad();begin('bus',0,0,7.96,2.97,2.62);cover(7.96,2.57,true)
      add('streetLite',white,0,1.196,-.815,7.016,2.13,.063)
      for(let k of [-1,1]){
        const u=k*2.39
        metal(steel,u,1.421,-.75,2.269,1.201,.109)
        panel(k===1?16:24+Math.floor(rand(0,4)),u,1.421,-.689,2.138,1.088)
        panel(17,u,1.421,-.875,2.158,1.094,true)
      }
      metal(green,0,2.43,1.298,3.4,.498,.106)
      panel(19,0,2.432,1.36,3.27,.462)
      pier(0,1.184,-.8,7.1,2.34,.197)
      pier(0,2.764,0,7.96,.19,2.57)
      pier(0,2.43,1.3,3.4,.51,.143)
      commit()
      for(let i=-1;i<=1;i++){
        begin('bench',i*2.18,.096,2.06,.98,.61);bench(i*2.18,.096,2.06);commit()
      }
      for(let i=-2;i<=2;i++)solid(0xe9ca72,i*1.393,.027,1.121,1.24,.021,.103)
    }else if(type==='N'){
      pad()
      for(let u of [-1.62,1.62]){
        metal(green,u,1.167,0,.113,2.291,.12)
        add('cast',cream,u,.182,0,.245,.368,.254)
      }
      metal(green,0,1.469,0,3.36,1.464,.172)
      metal(brass,0,1.485,.087,3.141,1.246,.03)
      panel(z>390?15:z>99?14:x>40?13:12,0,1.485,.108,3.075,1.193)
      panel(24+Math.floor(rand(0,4)),0,1.485,-.094,3.076,1.202,true)
      metal(0x397260,0,2.257,0,3.76,.1,.81,Q(.054))
      metal(brass,0,2.193,.4,3.78,.042,.033)
      pier(0,1.14,0,3.306,2.28,.18)
    }else if(type==='M'){
      add('cast',cream,0,.176,0,.36,.395,.36)
      metal(green,0,1.698,0,.135,3.414,.135)
      metal(brass,0,3.419,0,.203,.085,.197)
      const nearest=poi.map((id,i)=>{
        const b=buildings[id],dx=b.cx-x,dz=b.cz-z
        return {i,dist:Math.hypot(dx,dz),side:Math.sign(dx*c+dz*s)}
      }).filter(p=>p.dist>19&&p.i!==8).sort((a,b)=>a.dist-b.dist)
      for(let j=0;j<3;j++){
        const {i,side}=nearest[j],h=3.07-.483*j
        metal(j===1?0x487062:green,0,h,0,1.92,.452,.124)
        for(let k of [-1,1]){
          panel(i,-side*.128,h,.071*k,1.46,.395,k<0)
          for(let r of [-1,1])solid(white,.763*side,h+.045*r,.068*k,.149,.037,.014,Q(0,0,-r*side*.672))
        }
      }
      pier(0,1.66,0,.17,3.32,.17);pier(0,2.6,0,1.93,1.43,.141)
    }else if(type==='L'||type==='F'){
      pad()
      const u=type==='L'?1.254:0,W=type==='L'?1.364:3.264
      if(type==='L')bench(-.734,.06,2.202)
      add('cast',0xc5b4a1,u,.289,0,W,.545,1.052)
      add('cast',cream,u,.566,0,W+.084,.094,1.104)
      solid(0x635343,u,.622,0,W-.119,.061,.908)
      for(let i=0;i<Math.ceil(W*2.42);i++){
        const v=u+(i+.5)*W/Math.ceil(W*2.42)-W/2
        add('hedge',0x809344,v,.83,0,.799,rand(.51,.83),1.081,Q(0,rand(-.25,.25)),'rock')
        for(let j of [-1,1])solid(rand()<.46?0xc75864:0xf4b563,v+rand(-.086,.086),rand(.93,1.078),j*.337,.167,.16,.139,plain,'rock')
      }
      pier(u,.325,0,W,.65,1.01)
    }else if(type==='T'){
      pad()
      for(let k of [-1,1]){
        const u=k*.299
        metal(k<0?0x32678a:0x475055,u,.481,0,.552,.951,.49)
        solid(0x191f21,u,.771,.251,.421,.164,.026)
        panel(k<0?21:22,u,.459,.254,.455,.19)
      }
      metal(steel,0,.991,0,1.36,.084,.627,Q(.095))
      pier(0,.51,0,1.193,1,.53)
    }else if(type==='H'){
      pad()
      metal(steel,0,1.391,0,.061,2.77,.061,plain,'cylinder')
      solid(cream,0,.745,0,1.321,.084,1.321,plain,'cylinder')
      const tint=rand()<.53?0xd2a365:0x317561
      solid(tint,0,2.563,0,3.58,.577,3.58,plain,'cone')
      solid(white,0,2.247,0,3.57,.087,3.57,plain,'cylinder')
      solid(tint,0,2.175,0,3.57,.091,3.57,plain,'cylinder')
      pier(0,.399,0,1,.792,1);pier(0,2.315,0,3.5,.196,3.5)
      for(let k=0;k<4;k++){
        const u=1.075*Math.sin(k*half),v=1.075*Math.cos(k*half)
        add('cast',cream,u,.207,v,.318,.396,.32,plain,'cylinder')
        solid(0x957651,u,.438,v,.514,.092,.514,plain,'cylinder')
      }
    }else if(type==='G'){
      pad()
      solid(0x25657d,0,.73,0,2.74,.079,1.523)
      for(let k of [-1,1]){
        metal(steel,.992*k,.359,0,.142,.703,1.051)
        solid(white,0,.775,.746*k,2.74,.013,.023)
        solid(white,1.351*k,.775,0,.022,.013,1.51)
      }
      solid(white,0,.775,0,2.733,.014,.019)
      add('courtNet',steel,0,.848,0,1.625,.154,1,Q(0,half),'plane')
      solid(white,0,.93,0,.032,.022,1.626)
      pier(0,.394,0,2.716,.759,1.5)
    }else if(type==='A'){
      pad()
      for(let k=-1;k<=1;k++){
        const h=k<0?1.836:2.373
        metal(0x357d7f,k*1.931,h*.5,0,.118,h,.118,plain,'cylinder')
        solid(0xe2b04c,k*1.931,h+.031,0,.144,.088,.144,plain,'cylinder')
        if(k!==0)metal(0xefbf57,k*.965,k===1?2.27:1.72,0,.061,1.948,.061,Q(0,0,half),'cylinder')
        pier(k*1.931,h*.5,0,.15,h,.15)
      }
    }else if(type==='X'){
      pad()
      for(const k of [-1,1])metal(green,k*.746,1.161,0,.089,2.322,.099)
      solid(steel,0,1.848,0,2.113,1.102,.132)
      panel(20,0,1.848,.071,2.009,.986)
      panel(26,0,1.848,-.071,2.009,.986,true)
      pier(0,1.184,0,1.962,2.38,.142)
    }
    commit()
  }
  ground(paths,m.road,-.022)
}
