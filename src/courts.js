import * as T from 'three'
import {Q,paint,weather,seeded} from './graphics.js'

// One painted surface per sport. Geometry follows the surveyed extent of each pitch.
export function courts(m,box,block,land){
  const half=Math.PI/2,pi=Math.PI,tau=2*pi,flat=Q(-half),white=0xece6d9
  const fields={soccer:[104,184,'#467e46'],basketball:[15,28,'#478983'],tennis:[13,26,'#51826a'],volleyball:[11,24,'#579780'],badminton:[9,18,'#638d74'],swimming:[20,50,'#259aac']}
  const R=seeded(917)
  for(const [sport,[w,h,color]] of Object.entries(fields)){
    const big=sport==='soccer',unit=big?16:32
    const map=paint(w*unit,h*unit,(g,width,height)=>{
      g.fillStyle=color;g.fillRect(0,0,width,height)
      g.save();g.translate(width/2,height/2);g.scale(unit,unit)
      const rect=(x,z,a,b,c)=>{g.fillStyle=c;g.fillRect(x,z,a,b)}
      const circle=(x,z,r,s=0,e=tau)=>{g.beginPath();g.arc(x,z,r,s,e);g.stroke()}
      const line=(x,y,a,b)=>{g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke()}
      const round=(x,y,a,b,r,c)=>{
        g.beginPath();g.roundRect(x,y,a,b,r)
        if(c){g.fillStyle=c;g.fill()}else g.stroke()
      }
      g.strokeStyle='#f2eee0';g.lineWidth=big?.156:.067
      if(big){
        rect(-52,-92,104,184,'#528775')
        round(-48,-90,96,180,48,'#ae4936')
        g.lineWidth=.09
        for(let j=0;j<=8;j++){
          const r=38+j*1.22
          round(-r,-42-r,r*2,84+2*r,r)
          line(-r,37-j*3,-r-1.2,37-j*3)
          g.fillStyle='#fff3d9';g.font='bold .77px Arial';g.fillText(8-j,-r-.91,36-j*3)
        }
        line(38,34,47.8,34)
        round(-37.9,-79.9,75.8,159.8,37.9,'#4a8746')
        for(let i=0;i<18;i++)rect(-34,-54+6*i,68,6,i%2?'#588f45':'#518743')
        g.lineWidth=.15
        g.strokeRect(-34,-52.5,68,105);line(-34,0,34,0);circle(0,0,9.15);circle(0,0,.16)
        for(let i=0;i<2;i++){
          g.strokeRect(-20.16,-52.5,40.32,16.5);g.strokeRect(-9.16,-52.5,18.32,5.5)
          circle(0,-41.5,9.15,.65,pi-.65);circle(0,-41.5,.13)
          circle(-34,-52.5,1,0,half);circle(34,-52.5,1,half,pi)
          g.rotate(pi)
        }
      }else if(sport==='swimming'){
        for(let i=-10;i<=10;i+=2.5){
          rect(i,-25,.064,50,'#f6e7ab')
          if(i<10){
            rect(i+1.18,-23,.17,46,'#0d6686')
            for(const z of [-23,23])rect(i+.7,z,1.1,.12,'#0d6686')
          }
        }
        for(let k=0;k<4300;k++)rect(R(-10,10),R(-25,25),R(.1,1),R(.01,.048),'#bcebed40')
      }else if(sport==='basketball'){
        g.strokeRect(-7.37,-13.87,14.74,27.74)
        line(-7.37,0,7.37,0);circle(0,0,1.8)
        for(let k=0;k<2;k++){
          for(const sign of [-1,1])line(sign*6.6,-13.87,sign*6.6,-10.9)
          circle(0,-12.3,6.75,.216,pi-.216)
          rect(-2.45,-13.87,4.9,5.8,'#bd6444')
          g.strokeRect(-2.45,-13.87,4.9,5.8);circle(0,-8.07,1.8)
          circle(0,-12.3,1.25,0,pi)
          g.rotate(pi)
        }
      }else{
        const a=sport==='badminton'?3.05:sport==='tennis'?5.49:4.5,b=sport==='badminton'?6.7:sport==='tennis'?11.88:9
        rect(-a,-b,2*a,2*b,sport==='tennis'?'#39728d':sport==='volleyball'?'#c27b52':'#468378')
        g.strokeRect(-a,-b,2*a,2*b);line(-a,0,a,0)
        const c=sport==='volleyball'?3:b*.54
        for(const sign of [-1,1]){
          line(-a,sign*c,a,sign*c)
          if(sport!=='volleyball')line(sign*a*.8,-b,sign*a*.8,b)
        }
        if(sport!=='volleyball')line(0,-c,0,c)
      }
      g.restore();weather(g,width,height,big?78000:11000)
    })
    m[sport+'Floor']=new T.MeshLambertMaterial({map})
  }
  m.courtNet=new T.MeshLambertMaterial({map:paint(256,256,g=>{
    g.strokeStyle='white';g.lineWidth=2.4
    for(let i=0;i<256;i+=12){g.strokeRect(i,0,12,256);g.strokeRect(0,i,256,12)}
  }),alphaTest:.43,side:T.DoubleSide})
  for(const [t,loop] of land){
    if(!(t in fields))continue
    const xs=loop.map(p=>p[0]),zs=loop.map(p=>p[1])
    const x=(Math.max(...xs)+Math.min(...xs))/2,z=(Math.max(...zs)+Math.min(...zs))/2
    const [w,h]=fields[t]
    box(t+'Floor',0xffffff,x,-.025,z,w,h,1,flat,'plane')
    if(t==='swimming'){
      for(let k=-10;k<=10;k+=2.5){
        box('solid',k===0?0xd55133:0xffcf43,x+k,.022,z,.062,.07,h)
        for(let sign of [-1,1])box('cast',white,x+k,.205,z+sign*25.5,.54,.41,.54)
      }
    }else if(t==='soccer'){
      for(const k of [-1,1]){
        const y=z+52.5*k
        for(const a of [x-3.66,x+3.66]){
          box('metal',white,a,1.22,y,.12,2.44,.12)
          box('metal',white,a,1.22,y+1.1*k,.074,2.44,.074)
          box('courtNet',white,a,1.22,y+.55*k,1.1,2.44,1,Q(0,half),'plane')
        }
        for(let i=-1;i<=1;i++)box('courtNet',white,x+i*2.44,1.22,y+1.1*k,2.44,2.44,1,Q(),'plane')
        box('metal',white,x,2.455,y,7.46,.13,.13)
      }
      for(const a of [-1,1])for(const b of [-1,1]){
        const u=x+a*50,v=z+b*39
        box('iron',0x70827b,u,9,v,.34,18,.34,Q(),'cylinder')
        for(let i=-2;i<=2;i++)for(let j=0;j<2;j++){
          box('iron',0x445055,u,17.4+j*.68,v+i*.81,.68,.6,.75)
          box('solid',white,u-.35*a,17.4+j*.68,v+i*.81,.09,.56,.67,Q(0,0,a*.51))
        }
      }
    }else if(t==='basketball'){
      for(let k of [-1,1]){
        const a=z+14.45*k,b=z+12.73*k
        box('iron',0x295e48,x,1.56,a,.12,3.12,.16)
        box('iron',0x305f4d,x,3.12,(a+b)/2,.116,.13,1.82)
        box('metal',white,x,3.46,b,1.8,1.06,.072)
        for(const p of [-1,1]){
          box('solid',0x963c20,x+p*.3,3.33,b-.05*k,.036,.45,.029)
          box('solid',0x963c20,x,3.33+p*.225,b-.05*k,.64,.036,.029)
        }
        for(let j=0;j<9;j++){
          const ang=j*tau/9
          box('metal',0xde481b,x+.24*Math.cos(ang),3.05,b-.34*k+.24*Math.sin(ang),.034,.034,.18,Q(0,-ang))
        }
      }
    }else{
      const y=t==='volleyball'?2.39:t==='tennis'?.98:1.55
      for(const k of [-1,1])box('metal',0xd2d2bc,x+k*(w/2-.3),y/2,z,.09,y,.09)
      box('solid',white,x,y,z,w-.6,.068,.07)
      for(let j=-1;j<=1;j++)box('courtNet',0x4c514c,x+j*(w-.6)/3,y-.44,z,(w-.6)/3,.88,1,Q(),'plane')
    }
  }
}
