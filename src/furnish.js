import * as T from 'three'
import {shapes,seeded} from './graphics.js'
import {atlasUV,furnitureAtlas} from './furnish-atlas.js'

const pi=Math.PI
const white=0xf4f0de,ivory=0xe5ddc7,pine=0xd3aa74,oak=0x96633d,edge=0x674632
const steel=0x899799,light=0xc4cdca,rubber=0x303736,coal=0x151e24,teal=0x227b79
const blue=0x407596,indigo=0x3e5367,coral=0xc35b39,gold=0xd6a13b,mint=0x85ba9e
const spines=[indigo,coral,white,pine,teal,0x873e43,0x829667,gold,0x5999ba]
const dimensions=new Map()

// Build once per model. Single indexed geometry and linear vertex colours
// allow the renderer to instance every copy with one room material.
function compile(){
  if(dimensions.size)return
  const cube=new T.BoxGeometry(),drum=new T.CylinderGeometry(.5,.5,1,6)
  // Soft furnishings use a low-resolution superellipsoid. The book mesh omits
  // the two faces hidden against the shelf back and the supporting board.
  const soft=new T.SphereGeometry(.5,8,6),book=cube.clone(),label=new T.PlaneGeometry()
  const round=x=>.5*Math.sign(x)*Math.abs(2*x)**.426
  const attr=soft.attributes.position
  for(let i=0;i<attr.count;i++)attr.setXYZ(i,round(attr.getX(i)),round(attr.getY(i)),round(attr.getZ(i)))
  soft.computeVertexNormals()
  book.setIndex([...cube.index.array].filter((_,i)=>i<18||i>=24&&i<30))
  const c=new T.Color(),p=new T.Vector3(),q=new T.Quaternion(),angles=new T.Euler()
  function register(key,build){
    const points=[],normals=[],tones=[],indices=[],uvs=[],fields=[]
    function add(g,tint,x,y,z,w,h,d,rx=0,ry=0,rz=0,texture,part,count){
      const first=points.length/3,{position,normal,uv}=g.attributes
      fields.push(indices.length)
      texture??=tint===pine||tint===oak||tint===edge?'wood':g===soft?'cloth':'white'
      c.setHex(tint);q.setFromEuler(angles.set(rx,ry,rz))
      for(let i=0;i<position.count;i++){
        uvs.push(...atlasUV(texture,uv.getX(i),uv.getY(i),part,count))
        p.fromBufferAttribute(position,i)
        p.set(p.x*w,p.y*h,p.z*d).applyQuaternion(q)
        points.push(x+p.x,y+p.y,z+p.z)
        const occlusion=(p.y<0?.915:1)*(y+p.y<.15?.8:1)
        p.fromBufferAttribute(normal,i)
        p.set(p.x/w,p.y/h,p.z/d).normalize().applyQuaternion(q)
        normals.push(p.x,p.y,p.z);tones.push(c.r*occlusion,c.g*occlusion,c.b*occlusion)
      }
      for(const i of g.index.array)indices.push(i+first)
    }
    const box=add.bind(null,cube),cyl=add.bind(null,drum)
    box.soft=add.bind(null,soft);box.book=add.bind(null,book);box.label=add.bind(null,label)
    box.card=(id,x,y,z,w,h,rx=0,ry=0,rz=0,part,count)=>add(label,0xffffff,x,y,z,w,h,1,rx,ry,rz,id,part,count)
    build(box,cyl)
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
    geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(tones,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
    geo.setIndex(indices);geo.userData.components=fields;geo.computeBoundingBox()
    const bounds=geo.boundingBox,center=bounds.getCenter(new T.Vector3())
    const {x:w,y:h,z:d}=bounds.getSize(new T.Vector3())
    geo.translate(-center.x,-bounds.min.y,-center.z)
    geo.scale(1/w,1/h,1/d);geo.computeBoundingSphere()
    shapes[key]=geo;dimensions.set(key,{w,h,d})
  }
  register('studyPair',studyTable)
  register('bookStack',bookStack)
  register('facultyDesk',officeDesk)
  register('files',filing)
  register('classPair',classTable)
  register('blackboard',lecture)
  register('scopeBench',instruments)
  register('labCabinet',enclosure)
  register('serverPair',servers)
  register('dormBunk',(box,cyl)=>bed(box,cyl,false))
  register('dormLoft',(box,cyl)=>bed(box,cyl,true))
  register('wardrobe',wardrobe)
  register('cafeteria',dining)
  register('foodCounter',canteen)
  register('supplyShelf',stockroom)
  register('classRows',classRows)
  register('clinicBed',clinic)
  register('freeWeights',weights)
  register('lounge',lounge)
  for(const source of [cube,drum,soft,book,label])source.dispose()
}

export function furnishings(m){
  compile()
  m.room=new T.MeshStandardMaterial({map:furnitureAtlas(),vertexColors:true,roughness:.71,metalness:.048,emissive:0x121411})
}

const signs=[-1,1]
function table(box,x,z,w,d,top=pine,base=rubber){
  box(top,x,.748,z,w,.058,d)
  box(base,x,.683,z,w-.084,.077,d-.086)
  for(const i of signs)for(const j of signs)
    box(base,x+i*(w/2-.069),.329,z+j*(d/2-.063),.043,.658,.043)
}
function chair(box,x,z,face=1,color=teal){
  box(color,x,.459,z,.426,.056,.405)
  for(const i of signs)for(const k of signs)box(rubber,x+i*.171,.218,z+k*.159,.031,.447,.032)
  for(const i of signs)box(steel,x+i*.171,.641,z+face*.181,.033,.392,.033,.114*face)
  box(color,x,.803,z+.213*face,.426,.224,.048,.123*face)
}
function monitor(box,x,y,z,on=true){
  box(rubber,x,y+.017,z,.262,.034,.165)
  box(steel,x,y+.14,z,.065,.25,.059)
  box(coal,x,y+.328,z,.526,.343,.049)
  box(on?0x4586a8:0x304355,x,y+.332,z+.027,.481,.292,.011)
  if(on)box.card('monitor',x,y+.332,z+.034,.481,.292)
  box(rubber,x,y+.018,z+.291,.389,.029,.15)
  box.card('keys',x,y+.034,z+.291,.385,.148,-pi/2)
  box(coal,x+.259,y+.021,z+.297,.058,.039,.091)
}
function books(box,x,y,z,n=5,step=.063){
  for(let i=0;i<n;i++){
    const h=.254+((3*i+2)%7)*.013
    box(spines[i%spines.length],x+step*(i+.5),y+h/2,z,step-.004,h,.222-(i%2)*.023)
  }
}
function journal(box,x,y,z,col=coral){
  box(col,x,y+.017,z,.231,.034,.286,0,.133)
  box(white,x,y+.02,z+.01,.214,.016,.283,0,.133)
  box.card('book',x,y+.036,z,.209,.254,-pi/2,0,.133)
}
function notebook(box,x,y,z,angle=0){
  box(oak,x,y+.015,z,.426,.03,.283,0,angle)
  box(white,x,y+.034,z,.416,.018,.273,0,angle)
  box.card('book',x,y+.044,z,.414,.27,-pi/2,0,angle)
}
function plant(box,cyl,x,y,z){
  cyl(coral,x,y+.088,z,.222,.176,.222)
  for(let i=0;i<6;i++){
    const a=i*pi/3
    box(i%2?0x568558:0x6c9b5d,x+.064*Math.cos(a),y+.239+.035*(i%3),z+.064*Math.sin(a),.064,.258,.059,.54*Math.sin(a),0,-.54*Math.cos(a))
  }
}
function studyTable(box,cyl){
  table(box,0,0,1.97,.998,oak)
  box(pine,0,.785,0,1.956,.022,.984)
  chair(box,-.36,.606,1,0x70816b);chair(box,.356,-.606,-1,0x70816b)
  box(0xb8cebb,0,.974,0,1.713,.36,.037)
  for(const k of signs){
    box(bronzeColor,k*.397,1.022,0,.029,.457,.062)
    box(teal,k*.397,1.241,0,.413,.104,.157)
    box(0xffe6a0,k*.397,1.183,0,.366,.024,.132)
    notebook(box,-k*.381,.796,.264*k,k<0?pi+.04:-.106)
    box(indigo,k*.39,.812,.267*k,.244,.032,.311,0,k*.049)
    box(white,k*.39,.84,.267*k,.239,.024,.306,0,k*.049)
    box(oak,k*.39,.865,.267*k,.243,.024,.308,0,k*.049)
  }
  cyl(coral,.676,.887,.22,.092,.181,.092)
  box.card('directory',0,.962,.022,.361,.134)
}
const bronzeColor=0xa87943
function bookStack(box){
  const w=2.038
  box(edge,0,1.045,0,w,2.076,.04)
  for(const k of signs)box(oak,k*(w/2-.029),1.086,0,.058,2.172,.584)
  for(let i=0;i<=5;i++){
    const y=.101+i*.378
    box(i===0?edge:pine,0,y,0,w-.105,.044,.561)
    if(i===5)break
    // Five double-sided shelves. Split the long runs into boxes with
    // different heights and a few missing volumes for a broken silhouette.
    for(let j=0;j<6;j++){
      const x=(j-2.5)*.318,h=.266+.016*((i*3+j*7)%5),d=.42+.022*(j%3)
      const W=(i+j)%7===3?.25:.317
      box(0x94816c,x,y+.022+h/2,0,W,h,d)
      for(const t of signs)box.card('books'+((i+(t>0?0:2))%4),x,y+.022+h/2,t*(d/2+.0017),W,h,0,t>0?0:pi,0,j,6)
    }
  }
  box(oak,0,2.082,0,w-.05,.18,.572)
  for(const j of signs){
    box.card('directory',0,2.08,.288*j,.47,.168,0,j>0?0:pi)
    box.card('directory',1.021*j,1.73,0,.429,.156,0,j*pi/2)
  }
}
function officeDesk(box,cyl){
  table(box,0,0,1.697,.785,oak,indigo)
  monitor(box,.036,.777,-.15)
  box(light,-.544,.345,.023,.442,.678,.585)
  for(let j=0;j<3;j++){
    box(ivory,-.544,.143+.212*j,.32,.421,.202,.027)
    box(rubber,-.544,.193+.212*j,.342,.128,.024,.026)
  }
  box(coal,.593,.277,.046,.247,.554,.522)
  box(indigo,.593,.316,.317,.216,.396,.033)
  box(mint,.643,.453,.341,.06,.018,.012)
  books(box,-.773,.777,-.168,5);journal(box,-.55,.777,.169)
  plant(box,cyl,.622,.777,-.165)
  box.card('vents',.59,.316,.339,.191,.323)
  cyl(white,.533,.86,.186,.103,.167,.103)
  cyl(0x753f2a,.533,.945,.186,.085,.005,.085)
  cyl(steel,-.363,.839,-.154,.097,.124,.097)
  for(let i=0;i<3;i++)box([blue,gold,coral][i],-.391+i*.031,.921,-.146,.014,.197,.014,0,0,(1-i)*.17)
  for(const i of signs){
    box(rubber,.04+i*.259,.599,.684,.034,.216,.048)
    box(rubber,.04+i*.259,.712,.611,.066,.044,.238)
  }
  box.soft(indigo,.04,.486,.623,.489,.11,.446)
  box(rubber,.04,.696,.823,.496,.473,.094,.115)
  box(indigo,.04,.71,.785,.439,.403,.073,.115)
  cyl(steel,.04,.27,.623,.082,.413,.082)
  for(let i=0;i<5;i++){
    const a=i*2*pi/5
    box(rubber,.04+.123*Math.sin(a),.08,.623+.123*Math.cos(a),.039,.047,.262,0,a)
    box(coal,.04+.236*Math.sin(a),.035,.623+.236*Math.cos(a),.047,.069,.08,0,a)
  }
}
function filing(box){
  box(steel,0,.958,-.179,1.509,1.915,.098)
  for(let i=-1;i<=1;i++)box(light,i*.74,.959,0,.041,1.918,.447)
  for(let j=0;j<=5;j++)box(ivory,0,.049+.371*j,0,1.463,.042,.431)
  for(let i=0;i<2;i++){
    box(light,(i-.5)*.729,.427,.218,.686,.719,.044)
    box(rubber,(i-.5)*.157,.601,.251,.024,.165,.029)
  }
  for(let i=2;i<5;i++){
    books(box,-.673,.071+i*.371,.021,7,.086)
    for(let j=0;j<3;j++){
      box([white,blue,teal][(i+j)%3],.13+j*.198,.216+i*.371,.032,.187,.293,.311)
      box(ivory,.13+j*.198,.30+i*.371,.191,.131,.042,.015)
    }
  }
  box.card('notice',-.36,.465,.242,.287,.433)
  box.card('calendar',.331,1.37,-.234,.345,.519,0,pi)
  for(let i=0;i<3;i++)box.card('label',-.367,.941+i*.371,.145,.494,.078)
}
function classTable(box,cyl){
  table(box,0,0,1.591,.577,0xe0b576,0x535f60)
  box(oak,0,.601,-.24,1.544,.211,.047)
  for(const k of signs){
    chair(box,k*.404,.503,1,0x41667b)
    journal(box,k*.405,.778,.002,k>0?teal:coral)
    box(blue,k*.405+.184,.79,0,.018,.018,.207,0,-.099)
  }
  cyl(mint,-.692,.885,-.126,.077,.218,.077)
  cyl(blue,-.692,1.01,-.126,.047,.041,.047)
  box.soft(indigo,.51,.422,.803,.358,.433,.152,-.178)
  box(blue,.51,.401,.877,.287,.183,.041,-.178)
  box(steel,.51,.473,.889,.228,.018,.014,-.178)
  for(const k of signs)box(coal,.51+k*.128,.676,.765,.027,.178,.046,-.146)
}
function classRows(box){
  for(const z of [-.602,.602]){
    box(pine,0,.741,z-.239,1.83,.056,.511)
    box(oak,0,.569,z-.469,1.76,.268,.047)
    box(steel,0,.125,z,1.775,.047,.064)
    for(const t of signs){
      const x=t*.796
      box(steel,x,.067,z,.061,.076,.91)
      box(rubber,x,.378,z-.23,.057,.691,.07)
      box(steel,x,.284,z+.243,.064,.464,.074)
      box(blue,t*.433,.474,z+.203,.765,.056,.378)
      box(indigo,t*.433,.731,z+.378,.759,.291,.067,.106)
      box(steel,x,.647,z+.359,.052,.433,.047,.099)
    }
    notebook(box,z>0?.452:-.377,.77,z-.243,.071)
    box(blue,z>0?.17:-.09,.781,z-.244,.019,.02,.228,0,-.15)
  }
  box(indigo,-.475,.576,.999,.348,.411,.113,-.085,0,0,'cloth')
  box(blue,-.475,.496,1.05,.305,.179,.048,-.085)
  box(steel,-.475,.556,1.08,.256,.021,.01)
}
function lecture(box,cyl){
  for(const k of signs){
    box(steel,k*.894,1.161,-.348,.051,2.322,.066)
    box(rubber,k*.894,.041,-.343,.092,.081,.668)
  }
  box(rubber,0,1.704,-.333,2.22,1.227,.099)
  box(light,0,1.704,-.276,2.215,1.211,.046)
  box.card('chalk',0,1.704,-.25,2.151,1.151)
  box.card('notice',-.537,1.79,-.387,.41,.615,0,pi)
  box.card('calendar',.04,1.79,-.387,.41,.615,0,pi)
  box(steel,0,1.109,-.178,2.214,.048,.186)
  for(let i=0;i<3;i++)box([white,coral,gold][i],-.887+i*.208,1.145,-.144,.156,.022,.021,0,i*.092)
  box(oak,.835,1.152,-.18,.183,.047,.088)
  box(ivory,.835,1.18,-.18,.183,.024,.088)
  box(oak,.484,.516,.599,.897,1.034,.532)
  box(pine,.484,.545,.871,.806,.813,.02)
  for(let i=0;i<10;i++)box(edge,.139+i*.077,.383,.89,.018,.444,.023)
  box.card('school',.484,.748,.885,.651,.163)
  box(edge,.484,.062,.599,.934,.124,.586)
  box(pine,.484,1.066,.599,1.023,.099,.681,.078)
  notebook(box,.407,1.139,.461)
  cyl(steel,.807,1.273,.673,.024,.348,.024,.311)
  cyl(rubber,.807,1.447,.722,.059,.12,.059,.722)
}

function labBase(box){
  box(indigo,0,.414,0,1.802,.816,.739)
  box(coal,0,.851,0,1.942,.087,.829)
  for(let j=0;j<4;j++){
    const x=.442*(j-1.5)
    box(j%2?ivory:light,x,.45,.381,.423,.684,.037)
    box(steel,x,.684,.42,.211,.039,.052)
  }
}
function instruments(box,cyl){
  labBase(box)
  box(white,-.431,.93,.057,.452,.071,.396)
  box(white,-.431,1.175,-.056,.12,.468,.101)
  box(rubber,-.431,1.047,.109,.371,.047,.207)
  box(white,-.431,1.339,.089,.203,.125,.294)
  cyl(coal,-.431,1.453,.16,.087,.236,.087,.527)
  cyl(steel,-.431,1.239,.174,.106,.104,.106)
  cyl(rubber,-.352,1.17,-.058,.128,.083,.128,0,0,pi/2)
  box(ivory,.462,1.112,.004,.616,.429,.451)
  box.card('blue',.116,.242,.402,.198,.089)
  box.card('vents',.773,1.127,.004,.318,.247,0,pi/2)
  for(const x of [-.485,-.382]){
    cyl(coal,x,1.531,.208,.063,.132,.063,.527)
    cyl(steel,x,1.246,.194,.049,.142,.049,-.22)
  }
  box(indigo,.462,1.123,.232,.57,.347,.035)
  box(0x214134,.361,1.13,.257,.296,.207,.018)
  box.card('scope',.361,1.13,.271,.293,.196)
  for(const i of signs)cyl(white,.642,1.116+i*.069,.263,.071,.042,.071,pi/2)
  for(let j=0;j<3;j++){
    const x=.166*j-.154
    cyl([blue,teal,white][j],x,.982,-.266,.109,.177,.109)
    cyl(coral,x,1.097,-.266,.053,.06,.053)
  }
  box.card('blue',-.905,.453,.012,.416,.186,0,-pi/2)
  for(const y of [.917,1.024])box(light,-.782,y,-.022,.225,.03,.334)
  for(let j=0;j<3;j++){
    const z=-.129+j*.103
    cyl(0xbcdcd9,-.786,1.057,z,.069,.264,.069)
    cyl([teal,blue,coral][j],-.786,1.211,z,.078,.044,.078)
    box.card('label',-.822,1.097,z,.054,.061,0,-pi/2)
  }
  cyl(teal,.297,.529,.773,.396,.083,.396)
  for(const i of signs)for(const j of signs)box(steel,.297+i*.101,.246,.773+j*.101,.03,.492,.03)
}
function enclosure(box,cyl){
  labBase(box)
  box(light,0,1.523,-.332,1.866,1.264,.103)
  for(const k of signs)box(white,k*.887,1.5,0,.104,1.274,.744)
  box(white,0,2.045,0,1.908,.326,.835)
  box(indigo,0,2.069,.423,1.743,.156,.021)
  box(mint,.606,2.069,.44,.319,.09,.013)
  box(0xa5c6c5,0,1.701,.312,1.734,.34,.043)
  box(steel,0,1.536,.344,1.734,.043,.089)
  for(let i=0;i<4;i++){
    const x=-.46+.308*i
    cyl(i%2?teal:blue,x,1.021,-.039,.184,.244,.184)
    cyl(white,x,1.174,-.039,.076,.102,.076)
    cyl(i%2?gold:coral,x,1.245,-.039,.093,.042,.093)
  }
  for(const k of signs)box(steel,k*.74,1.172,.093,.029,.551,.031)
  box(steel,0,1.418,.093,1.51,.036,.042)
  box.card('blue',0,2.068,.442,.331,.139)
  box.card('bottles',0,1.517,-.273,1.74,.718)
  for(let i=0;i<4;i++)box.card('label',-.46+.308*i,1.021,.055,.126,.054)
  box.card('notice',.941,1.429,.03,.298,.442,0,pi/2)
}
function stockroom(box,cyl){
  box(indigo,0,.462,0,2.062,.921,.633)
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.501
    box(light,x,.488,.328,.479,.82,.032)
    box(rubber,x,.759,.362,.229,.031,.052)
    box.card('blue',x,.418,.348,.266,.116)
  }
  box(coal,0,.954,0,2.137,.068,.696)
  for(const t of signs){
    box(steel,t*.991,1.59,-.033,.078,1.217,.512)
    box.card('bottles',0,1.614,t*.048,1.916,1.133,0,t<0?pi:0)
  }
  for(let j=0;j<3;j++)box(ivory,0,1.045+j*.569,-.023,2.038,.048,.51)
  for(let j=0;j<8;j++){
    const x=(j%4-1.55)*.449+(j>3?.12:0),y=1.223+(j>3?.569:0)
    cyl(j%3?0xb5d6d4:0x95562e,x,y,.169,.197,.296,.197)
    cyl(j%3?blue:ivory,x,y+.18,.169,.109,.061,.109)
    box.card('label',x,y,.269,.137,.069)
  }
  box(indigo,0,2.274,0,2.113,.171,.593)
  box.card('blue',0,2.271,.299,.358,.166)
}
function servers(box){
  for(const k of signs){
    const x=k*.323
    box(rubber,x,1.094,0,.629,2.185,.835)
    for(const side of signs)box(steel,x+side*.291,1.094,.427,.029,2.168,.043)
    for(let j=0;j<12;j++){
      box(j%3?coal:indigo,x,.143+.171*j,.434,.54,.15,.048)
      box(j%4?mint:gold,x-.209,.143+.171*j,.462,.054,.027,.019)
      box.card('vents',x+.039,.143+.171*j,.46,.335,.119)
    }
    box(ivory,x,2.074,.427,.289,.053,.017)
  }
}
function bed(box,cyl,loft){
  for(const i of signs)for(const j of signs){
    box(steel,.972*i,1.052,.447*j,.054,2.103,.054)
    box(rubber,.972*i,.033,.447*j,.071,.066,.071)
  }
  for(const y of loft?[1.625]:[.351,1.625]){
    box(indigo,0,y,0,1.972,.088,.916)
    box(ivory,0,y+.122,0,1.891,.156,.868)
    box.soft(y>1?0x699cbd:0x71b18b,.229,y+.217,0,1.405,.112,.872,0,0,0,'plaid')
    box(y>1?0x87b5cc:0x96bca0,-.432,y+.263,0,.223,.052,.875)
    box.soft(white,-.72,y+.242,.014,.392,.163,.637)
  }
  for(const j of signs){
    box(steel,-.244,2,.44*j,1.493,.044,.031)
    box(steel,-.244,1.923,.44*j,1.493,.031,.031)
    box(steel,.493,1.79,.44*j,.039,.611,.041)
  }
  for(let k=0;k<6;k++)box(light,.731,.213+.261*k,.48,.481,.042,.04)
  for(const i of signs)box(steel,.731+i*.222,.897,.48,.035,1.796,.044)
  box(coral,-.091,1.81,.499,.332,.447,.026,0,0,0,'cloth')
  for(let j=0;j<2;j++)box.label(ivory,-.091,1.635+j*.028,.513,.332,.014,1)
  box(0x83b8be,-.641,1.831,.485,.448,.384,.031,0,0,0,'plaid')
  box(white,-.641,1.692,.501,.448,.021,.009)
  if(loft){
    table(box,-.133,0,1.434,.603)
    monitor(box,-.27,.78,-.14)
    books(box,.2,.78,-.109,4)
    box(blue,-.188,.441,.402,.414,.058,.361)
    for(const i of signs)for(const j of signs)box(steel,-.188+i*.154,.21,.402+j*.148,.039,.421,.041)
    box(0x6b7e91,-.669,1.146,-.391,.527,.642,.059)
    box.card('calendar',-.714,1.263,-.355,.291,.427)
    cyl(teal,.312,.871,.141,.097,.188,.097)
    box(pine,-.659,.357,-.12,.326,.631,.325)
    for(let i=0;i<3;i++){
      box(ivory,-.66,.152+i*.211,.053,.309,.196,.026)
      box(coal,-.66,.172+i*.211,.077,.122,.016,.023)
    }
  }else{
    box(0x34677d,-.268,.144,.064,.711,.266,.562)
    for(const i of signs)box(coal,-.268+.226*i,.144,.064,.049,.271,.576)
    for(const i of signs)box(teal,-.643+.083*i,.043,.623,.121,.086,.23,0,.128)
  }
}
function wardrobe(box,cyl){
  box(oak,-.28,1.011,0,1.004,2.024,.584)
  for(const i of signs){
    box(pine,-.28+.248*i,1.012,.301,.465,1.977,.047)
    box(steel,-.28+.063*i,1.04,.339,.027,.269,.045)
  }
  box(blue,.537,.368,0,.435,.671,.312)
  for(const i of signs){
    box(rubber,.537+i*.126,.768,0,.022,.549,.026)
    box(coal,.537+i*.148,.045,0,.084,.09,.117)
    box(indigo,.537+i*.143,.389,.16,.053,.58,.027)
  }
  box(coal,.537,1.043,0,.279,.043,.047)
  box(indigo,-.5,2.18,0,.413,.319,.327)
  box(white,-.5,2.227,.17,.143,.067,.027)
  box.card('calendar',-.53,1.493,.327,.312,.462)
  box.card('notice',-.022,1.556,.328,.21,.303)
  for(const t of signs){
    box(0x38687c,.521+t*.087,.054,.323,.153,.104,.256,0,.107)
    box(white,.521+t*.087,.029,.323,.162,.029,.268,0,.107)
  }
  box.soft(indigo,.52,.289,-.297,.394,.553,.24)
  for(let i=0;i<3;i++)box.soft([white,teal,pine][i],-.036,2.075+i*.097,-.017,.413,.098,.421)
}
function dining(box,cyl){
  table(box,0,0,1.706,.783,ivory,steel)
  for(const i of signs)for(const j of signs){
    const x=.428*i,z=.67*j
    cyl(j>0?0xd0874e:0x78ad88,x,.448,z,.387,.067,.387)
    box(steel,x,.211,z,.066,.423,.066)
    box(steel,x,.068,z/2,.049,.048,.691)
  }
  for(const j of signs){
    const x=-.435*j,z=.17*j
    box(steel,x,.798,z,.489,.035,.282)
    box.card('tray',x,.817,z,.457,.247,-pi/2,0,j<0?pi:0)
    for(const k of signs)box(edge,x+.063*k,.829,z+j*(.107+.012*k),.248,.01,.01,0,.03)
    cyl(white,x+.344*j,.852,z,.153,.129,.153)
    cyl(0xb77237,x+.344*j,.917,z,.132,.008,.132)
  }
  cyl(mint,.659,.874,-.17,.095,.187,.095)
  box(teal,0,.84,0,.151,.121,.125)
  box(white,0,.926,0,.106,.071,.012)
}
function canteen(box,cyl){
  box(steel,0,.482,0,2.284,.956,.817)
  box(0x276661,0,.48,.421,2.23,.794,.039)
  for(let i=0;i<13;i++)box(0x183d3e,(i-6)*.169,.48,.449,.028,.757,.023)
  box.card('school',0,.544,.466,.828,.203)
  box(white,0,.985,0,2.379,.077,.92)
  for(const i of signs)box(light,i*1.083,1.618,-.097,.077,1.232,.087)
  box(pine,0,1.559,.031,2.268,.043,.674)
  box(oak,0,2.032,-.091,2.343,.515,.537)
  box.card('menu',0,2.027,.183,1.361,.475)
  box.card('menu',0,2.027,-.362,1.361,.475,0,pi)
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.489
    box(steel,x,1.096,-.052,.469,.142,.486)
    box.card('tray',x,1.169,-.052,.45,.457,-pi/2)
    if(i<3){
      cyl(white,x,1.643,.031,.221,.121,.221)
      cyl(0xbd6c36,x,1.707,.031,.192,.01,.192)
    }
  }
  box(coal,.783,1.216,.268,.315,.236,.129)
  box.card('food',.783,1.212,.338,.296,.149)
  for(let i=0;i<4;i++){
    cyl(white,-.886,1.617+.042*i,.286,.077,.035,.077)
    cyl(i%2?white:ivory,.77,1.617+.045*i,-.102,.287,.039,.287)
    box(edge,-.91+.028*i,1.775,.288,.011,.242,.011,0,0,(1-i)*.064)
  }
}
function clinic(box,cyl){
  box(steel,0,.564,0,1.963,.114,.898)
  box(white,0,.708,0,1.922,.18,.853)
  box(0x9bced5,.273,.847,0,1.372,.097,.879)
  box.soft(white,-.684,.862,0,.457,.188,.674)
  for(const k of signs){
    box(mint,.978*k,.792,0,.062,.517,.905)
    for(const j of signs){
      box(light,.78*k,.337,.318*j,.086,.54,.082)
      cyl(rubber,.78*k,.091,.318*j,.171,.064,.177,pi/2)
    }
  }
  box(steel,-.627,1.209,-.415,.031,1.475,.031)
  box(steel,-.566,1.95,-.416,.225,.04,.052)
  box(0xc4e8df,-.48,1.814,-.415,.136,.214,.079)
}
function weights(box,cyl){
  for(const i of signs){
    box(rubber,i*.735,.57,0,.077,1.142,.372)
    box(coal,i*.735,.064,0,.131,.128,.661)
  }
  for(let k=0;k<3;k++){
    box(steel,0,.297+k*.349,0,1.572,.072,.289)
    for(const j of [-1,0,1]){
      box(light,j*.46,.431+k*.349,0,.371,.049,.058)
      for(const i of signs)cyl(k===2?indigo:rubber,.155*i+j*.46,.431+k*.349,0,.207,.1,.202,0,0,pi/2)
    }
  }
}
function lounge(box,cyl){
  for(const x of signs)for(const z of signs)box(oak,.749*x,.083,.253*z,.061,.166,.062)
  box(indigo,0,.275,0,1.826,.287,.783)
  for(const i of signs){
    box.soft(teal,.399*i,.447,.083,.802,.178,.64)
    box.soft(teal,.399*i,.688,-.258,.809,.612,.263,-.125)
    box(indigo,.846*i,.477,0,.143,.535,.806)
  }
  table(box,.469,.881,.735,.419)
  plant(box,cyl,.489,.778,.887)
}

function program(b,f,r){
  const {id,kind,name=''}=b
  if(!id||['roof','gatehouse','bridge','grandstand'].includes(kind)||id===11)return null
  if(kind==='dormitory'||id>=75&&id<=99){
    if(!f)return r()<.64?['lounge']:['facultyDesk','lounge']
    return r()<.62?['dormLoft','dormLoft','wardrobe','dormBunk']:['dormBunk','wardrobe','dormLoft','facultyDesk']
  }
  if(id===100){
    if(f<2&&r()<.18)return ['lounge','studyPair','bookStack']
    return r()<.35?['bookStack','bookStack','bookStack','bookStack']:['studyPair','bookStack','bookStack','studyPair']
  }
  if(id===3||id===4)return r()<.26?['cafeteria','foodCounter','foodCounter','cafeteria']:['cafeteria','cafeteria','cafeteria','cafeteria']
  if(id===9)return ['clinicBed','facultyDesk','files']
  if(id===10)return f?['freeWeights','freeWeights','lounge']:['wardrobe','lounge']
  if(id===8)return ['lounge','facultyDesk','files']
  if(id===38)return f&&r()<.67?['serverPair','serverPair','serverPair','serverPair']:['facultyDesk','serverPair','files']
  if(id===41||id===72||id===104||name.includes('行政'))return ['facultyDesk','files','facultyDesk',r()<.6?'lounge':'files']
  if(/实验|化学|环科|工学院/.test(name)||[48,49,50,61,62,64,66,73,74,101,102,103].includes(id)){
    return ['scopeBench','labCabinet',r()<.45?'facultyDesk':'scopeBench','supplyShelf']
  }
  if(id>=13&&id<=35||id===51||name.includes('教学'))return ['classRows',r()<.60?'blackboard':'classPair','classPair','classRows']
  return r()<.58?['facultyDesk','files','facultyDesk']:['classPair','blackboard','classPair']
}

// A pair of crossing corridors stays clear even in small bays and doorways.
// Rotate longer objects into the larger dimension before reducing their scale.
export function roomLayout(b,f,dx,dz,seed=0){
  if(f<0||!(dx>4.38&&dz>4.38))return []
  // Consecutive bay numbers must not turn a whole floor into identical
  // service counters, otherwise no tables or counters appear on some floors.
  const r=seeded(Math.imul(seed+17,1597334677)^Math.imul(b.id+1,374761393)^Math.imul(f+1,668265263))
  const list=program(b,f,r)
  if(!list)return []
  compile()
  const result=[],ax=dx/2-.41,az=dz/2-.41
  const lane=.755,wx=ax-lane,wz=az-lane
  const classroom=list.includes('classPair'),reading=b.id===100
  const mirror=classroom||r()<.5?1:-1
  for(let i=0;i<list.length;i++){
    const sx=i%2?1:-1,sz=(i===0||i===3?1:-1)*mirror
    let shape=list[i],v=dimensions.get(shape)
    if(shape==='classRows'&&Math.min(wx/v.w,wz/v.d)<.896){shape='classPair';v=dimensions.get(shape)}
    const fitZ=Math.min(wx/v.w,wz/v.d),fitX=Math.min(wz/v.w,wx/v.d)
    const rack=shape==='bookStack'||shape==='files'||shape==='wardrobe'||shape==='labCabinet'||shape==='supplyShelf'
    const aligned=classroom||reading||shape==='foodCounter'||shape==='cafeteria'
    const lateral=fitZ<.962?fitX>fitZ:!aligned&&fitX>=.98&&r()<.39
    const k=Math.min(1,lateral?fitX:fitZ)
    if(k<.836)continue
    const w=v.w*k,h=v.h*k,d=v.d*k
    const yaw=lateral?-sx*pi/2:classroom?0:sz>0?pi:0
    const gapX=wx-(lateral?d:w),gapZ=wz-(lateral?w:d)
    const wall=rack||shape==='blackboard'||shape==='foodCounter'
    const x=sx*(ax-(lateral?d:w)/2-gapX*(wall&&lateral?.065:aligned?.49:r(.29,.58)))
    const z=sz*(az-(lateral?w:d)/2-gapZ*(wall&&!lateral?.065:aligned?.48:r(.23,.52)))
    const tint=[0xfff8ed,0xe5efe9,0xfdfdfd,0xfff2e9][Math.floor(r(0,4))]
    result.push({shape,x,z,yaw,w,h,d,tint})
  }
  return result
}
