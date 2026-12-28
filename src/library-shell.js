import {Q} from './graphics.js'

const white=0xfbf9f3,aluminium=0x98aaaa,bronze=0x665240,teal=0x478987
const deep=0x244347,glass=0xe3eeec,ink=0x1e3336

// All dimensions use the north portal's local frame. The outer southern face
// is at z=84.37. The last internal floor bay ends at z=76.71.
export function southAndSides(b,kit,put,face,origin){
  const {add,fill}=kit,{H,levels}=b
  const total=H*levels,top=levels-1
  function finish(o,material,tint=0xffffff,extra=.043){
    o.finish=material
    add(o,material,tint,0,0,0,o.s.x+extra,o.s.y,o.s.z)
    return o
  }
  function mullions(o,count,color=aluminium,sash=true){
    const {x:w,y:h,z:d}=o.s,z=d/2+.049
    for(let i=0;i<=count;i++)add(o,'metal',color,(i/count-.5)*w,0,z,.062,h,.102)
    if(sash)add(o,'metal',color,0,-h*.241,z+.012,w,.071,.102)
  }
  function doors(o){
    const {x:w,y:h}=o.s
    for(const k of [-1,1])add(o,'metal',0xf2ead3,k*.12,-h*.084,.158,.039,.83,.059)
    add(o,'libStone',white,0,-.057,.119,w,.107,.023)
    add(o,'metal',deep,0,-h/2+.14,.092,w,.244,.064)
  }
  function curtain(f,x,z,X,Z,{foot=1.02,header=.79,clad='libStone',sill=clad,
    color=glass,panes=4,bar=aluminium,door=false,open=false,trim=.065}={}){
    const {section,L}=face(f,x,z,X,Z,trim)
    const y=f*H
    const beam=section('wall',y+H-header/2,header,.247)
    beam.overhead=true;finish(beam,clad)
    add(beam,'metal',deep,0,-header/2+.042,.143,L,.094,.087)
    if(open)return {beam,L}
    let low
    if(foot>0){
      low=section('wall',y+foot/2,foot,.252)
      finish(low,sill)
      add(low,'metal',bar,0,foot/2-.045,.147,L,.085,.161)
    }
    const height=H-header-foot
    const pane=section('window',y+foot+height/2,height,.091)
    pane.sill=low||beam;pane.lintel=beam
    finish(pane,'libJade',color);mullions(pane,panes,bar,!door)
    if(door)doors(pane)
    return {beam,low,pane,L}
  }
  // South elevation. Two deep clay-clad returns carry a roof that projects
  // beyond the reading-room fronts. A faceted glass volume fills the middle.
  for(const side of [-1,1])for(let f=0;f<levels;f++){
    const h=f===top?H-1.48:H
    const pier=put(f,43.88*side,f*H+h/2,80.605,3.04,h,7.45)
    fill(pier,'libRust')
    add(pier,'metal',bronze,0,h/2-.026,3.735,3.04,.049,.024)
    add(pier,'metal',bronze,1.516*side,h/2-.026,0,.021,.047,7.45)
  }
  const pitch=90.86/14
  for(let k=0;k<14;k++){
    const x=(k-6.5)*pitch,o=put(top,x,total-.568,80.87,pitch-.02,1.78,8.04)
    o.overhead=true;fill(o,'libRust')
    add(o,'metal',0x755844,0,.912,0,pitch,.097,8.17)
    add(o,'libRust',0xb48b76,0,-.913,0,pitch,.067,7.98)
    for(const z of [-1.85,1.95]){
      add(o,'metal',bronze,0,-.946,z,.585,.086,.585)
      add(o,'solid',0xffecd2,0,-1,z,.43,.036,.43)
    }
  }
  function canopy(o,w,depth,offset=0){
    const dy=-o.s.y/2-.055+offset
    add(o,'libRoofGlass',0xaec4c8,0,dy,.12+depth/2,w,.105,depth)
    add(o,'metal',deep,0,dy-.094,.12+depth,w,.284,.142)
    add(o,'metal',aluminium,0,dy+.059,.16+depth,w,.057,.115)
    const ribs=Math.ceil(w/1.53)
    for(let k=0;k<=ribs;k++)add(o,'metal',deep,w*(k/ribs-.5),dy-.102,.108+depth/2,.082,.164,depth)
    for(const sign of [-1,1]){
      add(o,'metal',aluminium,sign*w*.403,dy+.59,.123+depth/2,.048,.062,Math.hypot(1.22,depth),Q(Math.atan2(1.22,depth)))
      add(o,'metal',bronze,sign*w*.403,dy+1.181,.154,.191,.284,.202)
    }
  }
  const half=11.65,outer=15.54
  for(const sign of [-1,1]){
    // The end glazing stays behind the frame. The horizontal bands in the two
    // reading rooms are interrupted by deep, paired bays in pale stone.
    for(let f=0;f<levels;f++){
      const h=f===top?H-1.56:H
      const g=put(f,39.684*sign,f*H+h/2,77.256,5.193,h,.173)
      fill(g,'libJade',0x91a1a4);mullions(g,4,deep)
      add(g,'metal',ink,0,h/2-.173,.103,5.263,.353,.113)
      const pier=put(f,sign*13.15,f*H+h/2,82.48,1.42,h,1.42)
      pier.finish='libStone'
      add(pier,'libStone',white,0,0,0,1.605,h,1.605,Q(),'cylinder')
      for(let i=0;i<3;i++)add(pier,'metal',0xb2b7ad,0,h*(i/3-.5),0,1.627,.047,1.627,Q(),'cylinder')
      if(f===top)for(let j=0;j<9;j++)add(pier,'libStone',white,0,h/2-1.014+j*.119,0,1.6+j*.129,.122,1.6+j*.129,Q(),'cylinder')
      if(!f)add(pier,'libRust',white,0,.31-h/2,0,1.89,.62,1.89,Q(),'cylinder')
      const cut=face(f,sign>0?half+.09:-outer+.084,81.12,sign>0?outer-.084:-half-.09,81.12)
      const end=cut.section('wall',f*H+h/2,h,.248)
      fill(end,'libJade',0x91a8a7);mullions(end,3,deep)
      add(end,'libStone',white,0,h/2-.203,.178,end.s.x+.11,.416,.28)
    }
    const start=outer+.035,end=37.01
    for(let i=0;i<4;i++){
      const a=start+(end-start)*i/4,b=a+(end-start)/4
      const x=sign>0?a:-b,X=sign>0?b:-a
      for(let f=0;f<levels;f++){
        if(f===top){
          const g=face(f,x,77.31,X,77.31).section('wall',f*H+2.079,4.158,.19)
          finish(g,'libJade',0x768c90);mullions(g,4,deep)
          add(g,'cast',0xc0c1b6,g.s.x/2,0,.283,.344,4.16,.39)
        }else if(!f){
          const {beam,L}=curtain(f,x,77.65,X,77.65,{foot:.56,header:1.39,clad:'libRust',panes:4,bar:deep})
          add(beam,'libRust',0xfbede8,0,-.055,.83,L,1.45,1.55)
          add(beam,'libStone',white,-L/2+.31,-2.892,.767,.641,4.366,.641,Q(),'cylinder')
          add(beam,'metal',0xafa397,0,.709,.916,L,.066,1.577)
        }else{
          const z=79.07+.243*f
          const {beam,pane,low,L}=curtain(f,x,z,X,z,{foot:1.29,header:f===4?1.56:1.09,panes:4,bar:deep})
          const h=pane.s.y
          for(const k of [-1,0,1]){
            const col=k===0?.433:.781
            add(pane,'libStone',white,k*(L-col)/2,0,.335,col,h,.66)
          }
          for(const k of [-1,1])add(pane,'libStone',white,k*.227*L,0,.281,.197,h,.547)
          add(pane,'libStone',white,0,.161,.33,L,.317,.656)
          add(low,'libStone',white,0,.468,.345,L,.375,.692)
          add(beam,'libStone',white,0,-beam.s.y/2+.102,.319,L,.216,.661)
          if(f===4)add(beam,'metal',0xbdc1ba,0,beam.s.y/2,.21,L,.113,.611)
        }
      }
    }
  }
  // Entrance at ground level, with a central unglazed passage. Individual
  // panels of the bay project progressively past the wings on the upper floors.
  const width=2*half/5
  for(let k=-2;k<=2;k++){
    const x=(k-.5)*width,X=x+width
    const z=81.26
    const entry=curtain(0,x,z,X,z,{foot:0,header:2.27,panes:4,bar:deep,door:true,open:k===0})
    const beam=entry.beam
    canopy(beam,width,4.352)
    const brow=Math.max(.48,3.04-.515*k*k)
    add(beam,'libStone',white,0,beam.s.y/2-.145,(brow-4.51)/2,width,.302,brow+4.51)
    add(beam,'metal',deep,0,.047,.288,width,1.557,.283)
    if(!k)add(beam,'libLetter',white,0,.047,.459,8.31,1.354,1,Q(),'plane')
    add(beam,'metal',ink,0,-1.066,.347,width,.087,.28)
    if(k){
      const dir=Math.sign(k)
      add(entry.pane,'metal',aluminium,-dir*width*.438,0,.082,.127,3.53,.186)
    }
    for(let f=1;f<=4;f++){
      const projection=u=>84.043-2.76*(u/half)**2
      const {beam,pane,low,L}=curtain(f,x,projection(x),X,projection(X),
        {foot:1.043,header:.8,clad:'libJade',panes:4,bar:deep,trim:.116})
      add(low,'solid',teal,0,-.203,.159,L,.368,.088)
      add(low,'metal',0xb9c6c4,0,.487,.209,L,.071,.151)
      add(beam,'metal',0x356d6e,0,.277,.141,L,.237,.14)
      add(pane,'metal',0x73a4a4,0,pane.s.y*.267,.096,L,.057,.106)
      add(pane,'metal',aluminium,-L/2+.058,0,.146,.174,pane.s.y,.179)
      if(f===4&&!k)add(beam,'libRoundel',white,0,-.896,.295,2.64,2.64,1,Q(),'plane')
    }
    const g=face(top,x,77.33,X,77.33).section('wall',31.139,4.278,.187)
    finish(g,'libJade',0x849c9e);mullions(g,3,deep)
    if(k%2)add(g,'libStone',white,0,0,.27,.533,4.298,.56)
  }
  // Side gateways line up with the raised walks at the midpoints of the
  // east and west slopes. Their angled fins cast real shadows into the glazing.
  for(const sign of [-1,1]){
    const x=sign*45.39
    const mid=(22.7-origin.z-Math.sin(b.angle)*x)/Math.cos(b.angle)
    const a=mid-3.09,c=mid+3.09
    const cuts=[7.439,11.299]
    for(let i=1;i<=5;i++)cuts.push(11.299+(a-11.299)*i/5)
    cuts.push(c)
    for(let i=1;i<=5;i++)cuts.push(c+(72.942-c)*i/5)
    cuts.push(76.813)
    for(let j=0;j<cuts.length-1;j++){
      const z=sign>0?cuts[j+1]:cuts[j],Z=sign>0?cuts[j]:cuts[j+1]
      const corner=j===0||j===cuts.length-2,entry=j===6
      const L=Math.abs(z-Z)
      for(let f=0;f<levels;f++){
        if(corner||!f||f===top){
          const o=face(f,x,z,x,Z).section('wall',f*H+H/2,H,.214)
          finish(o,'libRust')
          if(f===top){
            add(o,'libRust',white,0,H/2-.64,.735,L,1.64,1.615)
            add(o,'metal',bronze,0,H/2+.217,.721,L,.103,1.669)
            if(!corner){
              add(o,'libJade',0x818d91,0,-.757,.127,L,4.1,.052)
              for(let i=0;i<4;i++)add(o,'metal',deep,L*(i/4-.5),-.76,.209,.091,4.171,.123)
            }
          }
          if(corner){
            add(o,'libRust',white,0,0,.823,L,H,1.401)
            add(o,'metal',bronze,0,H/2-.029,1.517,L,.04,.037)
          }else if(f===0){
            add(o,'metal',bronze,0,H/2-.035,.11,L,.068,.112)
            if(entry)add(o,'libStep',white,0,H/2-.068,.727,6.99,.217,2.612)
          }
          continue
        }
        if(entry&&f===1){
          const {beam}=curtain(f,x,z,x,Z,{open:true,header:2.23})
          canopy(beam,7.15,2.79)
          add(beam,'metal',deep,0,.138,.212,5.56,1.075,.142)
          add(beam,'libLetter',white,0,.138,.314,5.07,.825,1,Q(),'plane')
          for(const k of [-1,1]){
            add(beam,'libStone',white,3.036*k,-1.793,.241,.328,H,.567)
            add(beam,'metal',bronze,3.036*k,-3.961,.262,.392,1.443,.612)
          }
          continue
        }
        const {beam,pane,low}=curtain(f,x,z,x,Z,{foot:1.016,header:.992,panes:4,bar:deep})
        const tilt=sign*.616
        for(let k=0;k<4;k++){
          const dx=L*((k+.5)/4-.5)
          add(pane,'libStone',white,dx,0,.677,.18,pane.s.y,1.252,Q(0,tilt))
          add(pane,'metal',aluminium,dx+Math.sin(tilt)*.635,0,.677+Math.cos(tilt)*.635,
            .205,pane.s.y,.048,Q(0,tilt))
        }
        add(beam,'libStone',white,0,-.334,.661,L,.322,1.36)
        add(low,'libStone',white,0,.388,.661,L,.273,1.36)
        add(low,'metal',aluminium,0,.514,1.38,L,.075,.09)
      }
    }
  }
}
