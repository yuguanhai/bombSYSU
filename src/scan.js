import {hills} from './relief.js'
import {boundary} from './site-layout.js'
import {stops,stopKeys} from './journey.js'
import {terrain} from './levels.js'
import {equipment} from './equipment.js'
import * as T from 'three'
import {V,clamp} from './graphics.js'


const amber='#ffca3f',teal='#64ffec',red='#ff6949'
const names={post:'承重柱',wall:'墙体',window:'窗户',slab:'楼板',jamb:'窗间墙',chunk:'碎块'}
export class Survey{
  constructor(){
    this.canvas=document.getElementById('survey')
    this.ctx=this.canvas.getContext('2d')
    this.mat=new T.Matrix4()
    this.a=V();this.b=V()
    this.enabled=false
    // Build the road and building geometry once. Only the map transform and
    // the damage/mission colours change while the player is moving.
    const outline=loops=>{
      const p=new Path2D()
      for(const ring of loops){
        if(!ring.length)continue
        p.moveTo(...ring[0])
        for(let j=1;j<ring.length;j++)p.lineTo(...ring[j])
      }
      return p
    }
    this.shore=terrain.edges.map(ring=>outline([ring]))
    this.lakes=terrain.land.filter(([t])=>['soccer','swimming','water'].includes(t))
      .map(([t,ring])=>[t==='soccer'?'#508c55':'#226486',outline([ring])])
    this.roads=terrain.roads.map(([w,points])=>[w,outline([points])])
    this.plots=terrain.buildings.map(b=>outline(b.rings))
  }
  updateAim(c,cam,dir){
    const s=c.sim
    const hit=s.aim(cam.position,dir,s.vehicle&&!c.tool?212:equipment[c.tool].range,!c.tool&&c.heavy)
    const at=hit&&s.actors.get(hit.collider.handle)
    const plot=at?.state==='fixed'&&c.plots.find(b=>b.id===at.block)
    let floor=''
    if(plot){
      let level=(at.floor+1)+' 层'
      if(plot.minLevel){
        // Physics numbers the long piers from zero. Show the actual
        // storey under the reticle, including the slab at its feet.
        const y=cam.position.y+dir.y*hit.timeOfImpact-plot.ground
        const f=Math.floor((y+.25)/plot.H)
        level=f<plot.minLevel?'架空区':Math.min(f+1,plot.levels)+' 层'
      }
      floor=plot.name+' '+level+'  ·  '
    }
    const stress=at?.kind==='post'&&at.state==='fixed'?'  ·  负荷 '+Math.round(at.stress*100)+'%':''
    const kind=plot?.minLevel&&at.finish==='metal'?'栏杆':at?(at.stair?'楼梯':names[at.kind]):hit?'地面或场地':'射程外'
    document.getElementById('readout').textContent=floor+kind+stress+(hit?'  /  '+hit.timeOfImpact.toFixed(1)+' m':'')
    let report=at?'':'瞄准楼体查看预计损失'
    this.hot=new Set()
    this.panels=[]
    if(c.tool){
      report=this.touch?equipment[c.tool].name+(c.tool===2?' · 射程 45 米':''):equipment[c.tool].hint
    }else if(hit){
      const p=cam.position.clone().addScaledVector(dir,hit.timeOfImpact)
      const {direct,indirect,strained}=s.forecast(p,hit.normal,c.heavy)
      this.hot=new Set(strained)
      this.panels=direct.concat(indirect)

      if(at||this.panels.length){
        report=(s.fuse?'联动预估':'静态预估')+'  ·  连锁 '+indirect.length+' 块  ·  直击 '+direct.length+' 块'

        if(strained.length)report+='  ·  过载 '+strained.length+' 柱'
      }
    }
    document.getElementById('prediction').textContent=report
    document.getElementById('legend').textContent='橙柱高负荷 · 红柱过载风险 · 青线为目标残高'
  }
  map(c,cam,dir,w,h){
    const g=this.ctx,big=this.large,bounds=big?this.touchBounds:this.mini
    if(this.touch&&(!bounds||bounds.size<1)||!this.touch&&h<440&&!big)return
    const size=bounds?.size??(big?Math.min(h*.91,w*.86,h-(c.free?126:42)):w<680?99:158)
    const extra=big&&c.free&&!this.touch?112:0
    const x=bounds?.x??(big?w/2:w-Math.max(16,w*.0245)-size/2)
    const y=bounds?.y??(big?(h-extra)*.5:Math.max(16,w*.0245)+(w<=700?150:86)+size/2)
    if(big){g.fillStyle="#061a25ad";g.fillRect(0,0,w,h)}
    const cx=big?-153:cam.position.x,cz=big?241:cam.position.z
    const k=size/(big?1760:260),pt=([x,z])=>[(x-cx)*k,(z-cz)*k]
    g.save();g.translate(x,y)
    g.beginPath();g.roundRect(-size*.5,-size*.5,size,size+extra,8);g.fillStyle=big?'#091a23f7':'#091921da';g.fill()
    g.lineWidth=1;g.strokeStyle='#d1f2ff66';g.stroke();g.clip()
    g.save();g.scale(k,k);g.translate(-cx,-cz)
    g.fillStyle='#20453d'
    for(const p of this.shore)g.fill(p)
    for(const [color,p] of this.lakes){g.fillStyle=color;g.fill(p)}
    for(const {x,z,a,b,angle} of hills){
      for(const r of [1,.76,.51,.26]){
        g.fillStyle='#74a85044';g.strokeStyle='#a0d77e6b';g.lineWidth=.64/k
        g.beginPath();g.ellipse(x,z,a*r,b*r,angle,0,Math.PI*2);g.fill();g.stroke()
      }
    }
    g.strokeStyle='#789493'
    for(const [width,path] of this.roads){
      if(!big&&width<4)continue
      g.lineWidth=Math.max(.65/k,width);g.stroke(path)
    }
    g.setLineDash([4/k,2/k]);g.lineWidth=2/k;g.strokeStyle='#f8bc65'
    for(const [i,data] of terrain.roadInfo.entries())if(data.tunnel)g.stroke(this.roads[i][1])
    g.setLineDash([])
    g.beginPath();for(const p of boundary)g.lineTo(...p)
    g.closePath();g.fillStyle='#a36b35';g.fill()
    g.strokeStyle='#ffbd57';g.lineWidth=1.2/k;g.setLineDash([5/k,2/k]);g.stroke();g.setLineDash([])
    for(const b of c.plots){
      if(!big&&(Math.abs(b.cx-cx)>150+b.w*.5||Math.abs(b.cz-cz)>150+b.d*.5))continue
      g.fillStyle=b.pass?'#56c2a1':c.free?'#d1d5c8':b.protected?(b.fine?'#ff7c59':'#5489ad'):'#ffca3f'
      g.fill(this.plots[b.id],'evenodd')
    }
    g.restore()
    if(big){
      g.textAlign='center';g.font='bold 12px Microsoft YaHei'
      this.links=[]
      if(c.free&&this.touch){
        for(const [i,stop] of stops.slice(0,9).entries()){
          const [a,z]=pt(stop.slice(-2))
          g.beginPath();g.arc(a,z,10,0,Math.PI*2);g.fillStyle='#0c292c';g.fill()
          g.strokeStyle=teal;g.lineWidth=1.3;g.stroke()
          g.fillStyle=teal;g.fillText(String(i+1),a,z+4)
          this.links.push({i,x:x+a,y:y+z,w:14})
        }
      }else if(c.free){
        for(const [i,[name,...coords]] of stops.entries()){
          let [a,z]=i<9?pt(coords.slice(-2)):[0,0]
          const l=Math.min(91,Math.max(62,size*.15-5))
          // Make room for the shortcut rows and keep the nearby north
          // and academic markers individually tappable on small screens.
          if(i===0||i===2){
            const right=pt(stops[i+1].slice(-2))[0]
            a=Math.min(a,right-l-7)
          }
          if(i===5)z=Math.max(z,pt(stops[4].slice(-2))[1]+29)
          if(i===7||i===8){
            const top=size*.5-(i===7?108:78)
            if(z>top){
              g.strokeStyle='#71e9cd';g.beginPath()
              g.moveTo(a,z);g.lineTo(a,top);g.stroke();z=top
            }
          }
          if(i>=9){
            a=((i-9)%3-1)*Math.min(108,size*.30);z=size*.5-49+Math.floor((i-9)/3)*28
          }
          g.fillStyle=i===26?'#673e16':i>=15&&i<18?'#123339':'#0a262c';g.strokeStyle=i>=15&&i<18?'#acd5fb':i>=9?'#ebbb6a':'#71e9cd'
          g.lineWidth=1
          g.beginPath();g.roundRect(a-l/2,z-11,l,22,4);g.fill();g.stroke()
          g.fillStyle=i===26?'#ffefb8':i>=15&&i<18?'#c7e7ff':i>=9?'#ffdb95':'#91f7db';g.fillText(stopKeys[i]+'  '+name,a,z+4,l-6)
          this.links.push({i,x:x+a,y:y+z,w:l/2+2})
        }
      }else for(const i of [0,33,100,11,4,83,6,68,43,38,41]){
        const b=c.plots[i],[a,z]=pt([b.cx,b.cz])
        g.fillStyle='#061722d9';g.fillRect(a-33,z-8,66,16);g.fillStyle='#e7ebe1'
        g.fillText(b.name.replace('明德园11号楼 · 北餐厅','北餐厅').replace('公共教学楼E座','公共教学楼').replace('化学材料综合楼','化材楼').replace('行政会议中心B座','行政楼'),a,z+4,64)
      }
      g.fillStyle='#8aebce';g.textAlign='left'
      if(!this.touch)g.fillText(c.free?(size<430?'东校园　/　点选传送':'东校园　/　点选地名或按对应键传送'):'东校园　/　B 收起',-size/2+14,-size/2+23)
      g.fillText('北 ↑',size/2-47,-size/2+23)
    }
    for(const b of c.targets)if(!b.pass){
      const [a,z]=pt([b.cx,b.cz]),fac=Math.max(1,Math.abs(a)/(size*.46),Math.abs(z)/(size*.46))
      g.fillStyle=amber;g.beginPath();g.arc(a/fac,z/fac,5,0,Math.PI*2);g.fill()
      g.strokeStyle='#543214';g.lineWidth=1;g.stroke()
      if(big){g.textAlign='center';g.font='bold 13px Microsoft YaHei';g.fillText(b.name,a,z-13)}
    }
    const bike=c.sim.parked
    if(bike&&!c.sim.riding){
      const [u,v]=pt([bike.x,bike.z]);g.fillStyle=teal;g.fillRect(u-3,v-3,6,6)
    }
    g.translate(...pt([cam.position.x,cam.position.z]));g.rotate(Math.atan2(dir.z,dir.x))
    g.fillStyle='white';g.strokeStyle='#0e293a';g.lineWidth=1.1
    g.beginPath();g.moveTo(9,0);g.lineTo(-6,-5.5);g.lineTo(-3,0);g.lineTo(-6,5.5);g.closePath();g.fill();g.stroke()
    g.restore()
  }
  draw(c,cam,dir){
    const s=c.sim
    document.getElementById('listen').hidden=!this.enabled
    this.canvas.hidden=false
    const w=innerWidth,h=innerHeight,g=this.ctx,canvas=this.canvas
    const pixel=Math.min(devicePixelRatio,this.touch?1.3:1.6)
    if(canvas.width!==Math.round(w*pixel)||canvas.height!==Math.round(h*pixel)){
      canvas.width=Math.round(w*pixel);canvas.height=Math.round(h*pixel)
      g.setTransform(pixel,0,0,pixel,0,0)
    }
    g.clearRect(0,0,w,h)
    cam.updateMatrixWorld()
    this.mat.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    if(this.large){this.map(c,cam,dir,w,h);return}
    const project=(v,x,y,z)=>{
      v.set(x,y,z).applyMatrix4(this.mat)
      v.x=(.5+.5*v.x)*w;v.y=(.5-.5*v.y)*h
      return v.z<1&&v.z>0
    }
    const {a,b}=this
    if(this.enabled){
      const now=performance.now()
      if(!this.last||now-this.last>88||this.revision!==s.revision||this.pin!==s.fuse||this.precision!==c.heavy){
        this.updateAim(c,cam,dir)
        this.last=now;this.revision=s.revision;this.pin=s.fuse;this.precision=c.heavy
      }
      g.fillStyle='rgba(4,21,33,.34)';g.fillRect(0,0,w,h)
      const panel=(o,color,opacity)=>{
        const p=o.p,halfX=o.s.x*.49,halfZ=o.s.z*.49
        g.beginPath()
        for(const [x,z] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
          if(!project(a,p.x+x*halfX,p.y,p.z+z*halfZ))return
          g.lineTo(a.x,a.y)
        }
        g.closePath();g.fillStyle=g.strokeStyle=color
        g.globalAlpha=opacity;g.fill()
        g.globalAlpha=opacity*2;g.lineWidth=1.2;g.stroke()
      }
      for(const o of this.panels)if(o.state==='fixed')panel(o,amber,.32)
      for(const o of s.posts){
        if(o.state!=='fixed')continue
        const {x,y,z}=o.p,l=o.s.y*.467
        if(!project(a,x,y-l,z)||!project(b,x,y+l,z))continue
        const risky=this.hot.has(o)||o.stress>=1,warm=o.stress>.68
        const width=clamp(Math.hypot(a.x-b.x,a.y-b.y)*.104,2,16)
        g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y)
        g.lineWidth=width+2;g.strokeStyle='#112935';g.globalAlpha=risky?.9:.45;g.stroke()
        g.lineWidth=width;g.strokeStyle=risky?red:warm?'#ffa733':'#c3e6f0'
        g.globalAlpha=risky?1:warm?.88:.42;g.stroke()
        if(risky){
          g.beginPath();g.arc(.5*(a.x+b.x),.5*(a.y+b.y),width+2,0,Math.PI*2)
          g.lineWidth=1.8;g.strokeStyle='#ffd6bf';g.stroke()
        }
      }
      g.globalAlpha=1
    }
    if(this.enabled){
      g.save()
      for(const plot of c.targets){
        const {cx,cz,w:dx,d:dz,peak}=plot
        const y=plot.ground+c.spec.height
        if(!peak)continue
        g.strokeStyle=teal;g.lineWidth=1.65;g.setLineDash([7,5])
        const corners=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]]
        for(let i=0;i<4;i++){
          const [x1,z1]=corners[i],[x2,z2]=corners[i+1]
          if(!project(a,cx+x1*dx/2,y,cz+z1*dz/2)||!project(b,cx+x2*dx/2,y,cz+z2*dz/2))continue
          g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke()
        }
        g.setLineDash([])
        if(!project(a,peak.p.x,peak.topHeight,peak.p.z))continue
        const label=plot.height.toFixed(1)+' m'
        g.fillStyle='#0f1d26d9';g.fillRect(a.x-28,a.y-34,56,20)
        g.fillStyle=amber;g.textAlign='center';g.font='bold 12px Segoe UI'
        g.fillText(label,a.x,a.y-20)
        g.save();g.translate(a.x,a.y);g.rotate(Math.PI/4)
        g.strokeStyle=amber;g.strokeRect(-5,-5,10,10);g.restore()
      }
      g.restore()
    }
    if(c.city){
      g.save()
      const reach=s.vehicle&&!c.tool?212:equipment[c.tool].range
      const hit=s.aim(cam.position,dir,Math.max(reach,160),!c.tool&&c.heavy)
      const actor=hit&&s.actors.get(hit.collider.handle)
      const selected=actor?.state==='fixed'&&c.plots.find(b=>b.id===actor.block)
      const seen=[]
      for(const b of [...c.targets,...c.neighbors]){
        const metres=Math.round(Math.hypot(b.cx-cam.position.x,b.cz-cam.position.z))
        if(b.protected&&(metres>81||b.kind==='bridge'||b.kind==='roof'))continue
        if(!project(a,b.cx,b.ground+b.height+.68,b.cz)||a.y<25||a.x<56||a.x>w-56||a.y>h-80)continue
        if(this.touch?(a.y<80||a.x<182&&a.y<116||this.mini?.size&&a.x>w-128&&a.y<160):
          a.x<Math.max(240,w*.24)&&a.y<268||a.x>w-212&&a.y<245)continue
        // A sign on a hidden building must not appear to identify the facade in front of it.
        const line=V(b.cx,b.ground+b.height+.68,b.cz).sub(cam.position),distance=line.length()
        const obstruction=s.aim(cam.position,line.normalize(),distance)
        const other=obstruction&&s.actors.get(obstruction.collider.handle)
        if(other?.state==='fixed'&&other.block!==b.id&&b.protected)continue
        const protect=b.protected
        const text=(protect?'保  ':'拆  ')+b.name+(protect&&b.fine?' −¥'+b.fine:b.pass?' ✓':!protect?'  '+metres+'m':'')
        const color=b.pass?teal:protect?b.fine?'#ff977b':'#97dcff':amber
        g.font='bold '+(w<680?10:12)+'px Microsoft YaHei'
        const width=g.measureText(text).width+18
        if(Math.abs(a.x-w*.5)<width/2+18&&Math.abs(a.y-h*.5)<38)continue
        if(seen.some(([x,y,l])=>Math.abs(x-a.x)<(l+width)*.5&&Math.abs(y-a.y)<32))continue
        seen.push([a.x,a.y,width])
        g.fillStyle='#0c1820e6';g.strokeStyle=color;g.lineWidth=1
        g.beginPath();g.roundRect(a.x-width/2,a.y-22,width,23,4);g.fill();g.stroke()
        g.fillStyle=color;g.textAlign='center';g.fillText(text,a.x,a.y-6)
        g.beginPath();g.moveTo(a.x-4,a.y+1);g.lineTo(a.x+4,a.y+1);g.lineTo(a.x,a.y+7);g.fill()
      }
      const out=hit&&hit.timeOfImpact>reach
      const risk=!c.tool&&!selected?.protected&&hit&&s.atRisk(cam.position.clone().addScaledVector(dir,hit.timeOfImpact),c.heavy)
      const unstable=!c.tool&&selected?.damaged&&(selected.falling||s.time-s.lastBreak<.72)
      if(selected?.protected||out&&selected||risk||unstable){
        const text=selected?.protected?'保护 · '+selected.name+'  '+selected.damage+'%':risk?'爆炸可能波及 · '+risk:unstable&&!out?'楼体仍在掉落 · 留意后方邻楼':'超出射程 · '+hit.timeOfImpact.toFixed(1)+' m'
        g.font='bold 13px Microsoft YaHei';g.textAlign='center'
        const width=g.measureText(text).width+22
        g.fillStyle=selected?.protected||risk?'#892f23ec':'#0b2430e8'
        g.beginPath();g.roundRect((w-width)*.5,h*.5-59,width,27,4);g.fill()
        g.fillStyle='#fff';g.fillText(text,w*.5,h*.5-41)
      }
      g.restore()
    }
    this.map(c,cam,dir,w,h)
    if(c.free&&s.strikes.length){
      g.save()
      for(const call of s.strikes){
        const {p,left}=call
        if(!project(a,p.x,p.y,p.z))continue
        const r=21+13*left
        g.translate(a.x,a.y)
        g.lineWidth=2;g.strokeStyle='#ffb947';g.shadowColor='#1d1106';g.shadowBlur=3
        for(let i=0;i<4;i++){
          g.rotate(Math.PI*.5)
          g.beginPath();g.arc(0,0,r,-.55,.55);g.moveTo(r+6,0);g.lineTo(r-5,0);g.stroke()
        }
        g.fillStyle='#211d18e6';g.fillRect(-32,-r-29,64,20)
        g.fillStyle='#ffd988';g.font='bold 13px Consolas';g.textAlign='center'
        g.fillText(left.toFixed(2)+' s',0,-r-15)
        if(call.mach)g.fillText('M '+call.mach.toFixed(1),0,r+21)
        g.translate(-a.x,-a.y)
      }
      g.restore()
    }
    if(s.fuse&&!this.large){
      const p=s.fuse.p
      if(project(a,p.x,p.y,p.z)){
        g.strokeStyle=amber;g.lineWidth=2
        g.beginPath();g.arc(a.x,a.y,13,0,Math.PI*2);g.stroke()
        g.fillStyle='#18232aea';g.fillRect(a.x-37,a.y-43,74,22)
        g.fillStyle=amber;g.font='bold 12px Microsoft YaHei';g.textAlign='center'
        g.fillText('已挂弹',a.x,a.y-27)
      }
    }
  }
}
