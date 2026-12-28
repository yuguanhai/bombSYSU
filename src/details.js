import * as T from 'three'
import {paint,seeded,weather} from './graphics.js'
import brick from '../assets/red_brick_diff.webp'
import brickN from '../assets/red_brick_nor_gl.webp'
import lime from '../assets/plastered_wall_diff.webp'
import limeN from '../assets/plastered_wall_nor_gl.webp'
import crumbling from '../assets/rough_plaster_broken_diff.webp'
import steel from '../assets/metal_plate_02_diff.webp'
import steelN from '../assets/metal_plate_02_nor_gl.webp'
import steelR from '../assets/metal_plate_02_rough.webp'
import wood from '../assets/fine_grained_wood_col.webp'
import woodN from '../assets/fine_grained_wood_nor_gl.webp'
import denim from '../assets/denim_fabric_diff.webp'
import denimN from '../assets/denim_fabric_nor_gl.webp'
import leaves from '../assets/tree_small_02_leaves_diff.webp'
import alpha from '../assets/tree_small_02_leaves_alpha.webp'
import bark from '../assets/tree_small_02_diff.webp'

function plaque(w,h,back,lines,border=true){
  return paint(w,h,(c)=>{
    c.fillStyle=back;c.fillRect(0,0,w,h)
    c.lineWidth=Math.max(3,w*.008);c.strokeStyle='#fffae5'
    if(border)c.strokeRect(w*.03,w*.03,w*.94,h-w*.06)
    c.textAlign='center'
    for(const [txt,sz,y,col] of lines){
      c.font='900 '+sz+'px "Microsoft YaHei",Arial,sans-serif'
      c.fillStyle=col||'#fffbe8';c.fillText(txt,w/2,y,w*.87)
    }
    weather(c,w,h,w*h/23)
  })
}
const surface=options=>new T.MeshStandardMaterial(options)
export async function details(m){
  m.guard=surface({map:plaque(768,152,'#225453',[['南 门　值 班 室',88,108]])})
  m.gatePost=surface({map:plaque(224,356,'#a22e1c',[['门 岗',62,97],['01',117,241]])})
  m.hotelLobby=surface({map:plaque(768,186,'#183730',[['滨 江 大 饭 店',91,131,'#ffd678']])})
  ;[...'滨江大饭店'].forEach((t,i)=>m['hotel'+i]=surface({map:paint(256,256,(g,w,h)=>{
    g.font='900 218px Microsoft YaHei';g.textAlign='center'
    g.lineWidth=10;g.strokeStyle='#733225';g.strokeText(t,128,209)
    g.fillStyle='#cf392c';g.fillText(t,128,207)
  }),alphaTest:.5,side:T.DoubleSide}))
  const shops=['槐 荫 供 销 社','大 众 理 发','粮 油 副 食','新 华 书 店']
  const garage=['钣 金 喷 漆','槐 荫 汽 修','车 辆 检 修','轮 胎 养 护']
  for(let i=0;i<4;i++){
    m['stall'+i]=surface({map:plaque(768,152,['#175649','#8b2822','#984820','#2e4968'][i],[[shops[i],81,106]])})
    m['auto'+i]=surface({map:plaque(640,160,'#265556',[[garage[i],78,109]])})
  }
  ;[...'槐荫印刷总厂'].forEach((t,i)=>m['press'+i]=surface({map:plaque(256,224,'#993322',[[t,155,168]])}))
  const loader=new T.TextureLoader(),R=seeded(20163)
  const urls={brick,brickN,lime,limeN,crumbling,steel,steelN,steelR,wood,woodN,denim,denimN,leaves,alpha,bark}
  const tex=m.photo={}
  await Promise.all(Object.entries(urls).map(async ([k,url])=>{
    const t=tex[k]=await loader.loadAsync(url)
    if(!/(N|R)$/.test(k)&&k!=='alpha')t.colorSpace=T.SRGBColorSpace
    t.anisotropy=4;t.wrapS=t.wrapT=T.RepeatWrapping
  }))
  for(let name of ['brick','lime']){
    const wall=m[name]=surface({map:tex[name],normalMap:tex[name+'N'],roughness:.91})
    wall.onBeforeCompile=shader=>{
      shader.uniforms.patina={value:tex.crumbling}
      shader.vertexShader='attribute vec3 anchor;varying vec2 original;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        vec3 dims=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        vec3 local=dims*position;
        original=abs(normal.y)>.7?local.xz+anchor.xz:vec2((abs(normal.x)>.7?local.z:local.x)+anchor.x+anchor.z,local.y+anchor.y);
        vMapUv=original/vec2(${name==='brick'?'1.49,1.58':'3.1,3.1'});
        vNormalMapUv=vMapUv;
      `)
      shader.fragmentShader='uniform sampler2D patina; varying vec2 original;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        float y=fract(original.y/3.06);
        float grime=texture2D(patina,original*vec2(.41,.18)).r;
        float runs=texture2D(patina,original*vec2(2.1,.11)).r;
        float edge=smoothstep(.60,.98,y)*.56+(1.-smoothstep(.0,.16,y))*.36;
        float shade=.92+grime*.39-edge*(1.-runs*.9)-smoothstep(1.15,0.0,original.y)*.24;
        diffuseColor.rgb*=shade;
        ${name==='brick'?'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.4,.5,.1))),.23);':'diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(patina,original*.32).rgb*.45,clamp((.155-grime)*3.5,0.,.56));'}
      `)
    }
    wall.customProgramCacheKey=()=>name
  }
  const signs={
    address:plaque(512,576,'#175574',[['槐 荫 里',76,123],['6',340,433],['号 楼',61,527]]),
    hallA:plaque(720,216,'#185979',[['6 号楼 · 1 单元',88,140]]),
    hallB:plaque(720,216,'#185979',[['6 号楼 · 2 单元',88,140]]),
    luck:plaque(320,320,'#c62d17',[['福',244,250,'#ffca53']],false),
    leftPoem:plaque(100,980,'#b82818',[...'家和万事兴福地'].map((t,i)=>[t,84,108+i*133,'#ffce77']),false),
    rightPoem:plaque(100,980,'#b82512',[...'春到千门迎瑞气'].map((t,i)=>[t,84,108+i*133,'#ffd27b']),false),
    notice:paint(512,512,(c,w,h)=>{
      c.fillStyle='#164c48';c.fillRect(0,0,w,h);c.fillStyle='#ece8cf';c.font='bold 57px Microsoft YaHei';c.fillText('社 区 公 告 栏',68,77)
      for(let j=0;j<6;j++){
        const x=j%3*158+R(15,50),y=R(94,125)+Math.floor(j/3)*187
        c.save();c.translate(x,y);c.rotate(R(-.11,.08))
        c.fillStyle=['#eddec8','#ebbbb1','#f0e9db','#c2d6e2'][j%4];c.fillRect(0,0,134,177)
        c.fillStyle='#922c22';c.fillRect(26,17,76,9);c.fillStyle='#595653'
        for(let i=0;i<15;i++)c.fillRect(10,35+i*8,R(69,116),2.5)
        c.restore()
      }
      weather(c,w,h,16000)
    }),
    cooler:paint(512,298,(c,w,h)=>{
      c.fillStyle='#c5c3b4';c.fillRect(0,0,w,h)
      c.fillStyle='#252933';c.beginPath();c.arc(161,149,124,0,7);c.fill()
      c.fillStyle='#565850'
      for(let i=0;i<5;i++){
        c.save();c.translate(161,149);c.rotate(i*1.257);c.beginPath();c.ellipse(64,0,54,29,.48,0,7);c.fill();c.restore()}
      c.strokeStyle='#b5b4a9';c.lineWidth=4
      for(let i=16;i<=128;i+=8){c.beginPath();c.arc(161,149,i,0,7);c.stroke()}
      for(let i=0;i<12;i++){c.beginPath();c.moveTo(161,149);c.lineTo(161+Math.cos(i*.524)*129,149+Math.sin(i*.524)*129);c.stroke()}
      c.fillStyle='#adae9e';c.fillRect(334,0,4,h);c.fillStyle='#404947';c.fillRect(370,46,112,37)
      c.fillStyle='#babeb6';c.font='bold 20px Arial';c.fillText('AIR  35',392,72)
      for(let i=0;i<12;i++)c.fillRect(369,114+i*10,103,4)
      weather(c,w,h,18000)
    })
  }
  for(let i=0;i<5;i++)signs['level'+i]=plaque(276,276,'#165451',[[(i+1)+'F',156,195]])
  for(let [k,map] of Object.entries(signs))m[k]=surface({map})
  for(let i=0;i<4;i++){
    let map=paint(256,384,(c,w,h)=>{
      const base=['#e7d6c0','#aec2b8','#bd7261','#a69f83'][i]
      c.fillStyle=base;c.fillRect(0,0,w,h)
      for(let j=0;j<9;j++){
        let g=c.createLinearGradient(j*29,0,j*29+29,0)
        g.addColorStop(0,'#151211aa');g.addColorStop(.44,'#16151511');g.addColorStop(1,'#05090d93')
        c.fillStyle=g;c.fillRect(j*29,0,29,h)
      }
      let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#100e0ed9');g.addColorStop(.35,'#0e100b26');g.addColorStop(1,'#0f101158');c.fillStyle=g;c.fillRect(0,0,w,h)
      weather(c,w,h,3300)
    })
    m['drape'+i]=surface({map,envMap:m.clouds,envMapIntensity:.51,roughness:.28,metalness:.24})
  }
  m.bark=new T.MeshLambertMaterial({map:tex.bark})
  // The atlas has opaque UV padding. Cut out just the intact spray and branch it from one stem.
  const spray=paint(288,580,(ctx,w,h)=>{
    ctx.drawImage(tex.alpha.image,560,16,300,614,0,0,w,h)
    const a=ctx.getImageData(0,0,w,h).data
    ctx.drawImage(tex.leaves.image,560,16,300,614,0,0,w,h)
    const rgba=ctx.getImageData(0,0,w,h)
    for(let i=0;i<a.length;i+=4){
      let u=i/4%w,v=Math.floor(i/4/w)
      rgba.data[i+3]=u<4||u>w-6||v<97&&u<123||v>h-4?0:a[i]
    }
    ctx.putImageData(rgba,0,0)
  })
  const branch=paint(768,768,(c,w,h)=>{
    c.lineCap='round'
    c.strokeStyle='#564834';c.lineWidth=6
    c.beginPath();c.moveTo(368,764);c.lineTo(398,227);c.stroke()
    for(let j=0;j<8;j++){
      c.save();c.translate(371+j*3,683-j*56);c.rotate((j%2?1:-1)*(1.22-j*.128))
      const length=R(241,311)
      c.drawImage(spray.image,-length*.24,-length,length*.48,length)
      c.restore()
    }
  })
  spray.dispose()
  m.leaf=new T.MeshLambertMaterial({map:branch,alphaTest:.33,side:T.DoubleSide})
  m.leaf.shadowSide=T.DoubleSide
  m.tarnished=surface({map:tex.steel,roughness:.75,metalness:.19})
  m.wear=surface({map:tex.crumbling,normalMap:m.cast.normalMap,roughness:.95})
  const blind=paint(128,256,(c,w,h)=>{
    c.fillStyle='#595959';c.fillRect(0,0,w,h);c.fillStyle='#c7c6c5'
    for(let i=0;i<=256;i+=8)c.fillRect(0,i,w,6)
  })
  m.blind=surface({map:blind,metalness:.3})
  m.wood=surface({map:tex.wood,roughness:.51})
}
