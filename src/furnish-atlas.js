import {paint,seeded} from './graphics.js'

// One atlas for the entire campus. Unpainted hardware samples a white patch.
// The renderer keeps instancing and the debris pass uses the same material.
const width=2048,height=1536
const rects={
  chalk:[0,0,1024,512],wood:[1024,0,512,256],cloth:[1024,256,512,256],
  book:[1536,0,512,320],keys:[1536,320,512,192],
  monitor:[1024,512,512,320],scope:[1536,512,512,320],
  directory:[1024,832,512,192],menu:[1536,832,512,192],
  label:[0,1024,256,128],blue:[256,1024,256,128],school:[512,1024,512,128],
  bottles:[0,1152,768,384],notice:[768,1152,256,384],plaid:[1024,1024,512,512],
  calendar:[1536,1024,256,384],vents:[1792,1024,256,256],
  food:[1792,1280,256,128],tray:[1536,1408,256,128],white:[1880,1438,80,66]
}
for(let i=0;i<4;i++)rects['books'+i]=[0,512+i*128,1024,128]
export function atlasUV(key,u,v,part=0,count=1){
  if(key==='white')return [.9375,.042]
  const [x,y,w,h]=rects[key]
  return [(x+3+(w-6)*(part+u)/count)/width,1-(y+3+(h-6)*(1-v))/height]
}

export function furnitureAtlas(){
  if(typeof document==='undefined')return null
  const r=seeded(17765)
  return paint(width,height,g=>{
    const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
    const text=(s,x,y,n,c,font='Microsoft YaHei',limit=1200)=>{
      g.font='bold '+n+'px "'+font+'",sans-serif';g.fillStyle=c;g.fillText(s,x,y,limit)
    }
    function draw(id,bg,fn){
      const [x,y,w,h]=rects[id]
      g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip()
      fill(0,0,w,h,bg);fn(w,h);g.restore()
    }
    function stroke(color,p,width=2){
      g.strokeStyle=color;g.lineWidth=width;g.beginPath()
      for(const [x,y] of p)g.lineTo(x,y)
      g.stroke()
    }
    function dots(n,w,h){
      for(let i=0;i<n;i++)fill(r(0,w),r(0,h),r(1,3),r(.5,2),i%2?'#00152019':'#fffdeb1b')
    }
    fill(0,0,width,height,'white')
    draw('wood','#f9efdc',()=>{
      for(let j=0;j<330;j++){
        const y=r(0,256),x=r(-90,475)
        stroke(j%6?'#69321112':'#ffffff44',Array.from({length:16},(_,i)=>[x+i*15,y+Math.sin(i*.64+j)*.9]),r(.5,2))
      }
    })
    draw('cloth','#fcfcfc',()=>{
      for(let i=0;i<512;i+=5){fill(i,0,2,256,'#6f758d42');fill(0,i,512,2,'#9496a549')}
      for(let x=8;x<512;x+=9){fill(x,9,5,2,'#716b655e');fill(x,245,5,2,'#716b655e')}
    })
    draw('plaid','#e9f3fa',()=>{
      for(let j=0;j<512;j+=64){
        fill(j,0,22,512,'#57718d5e');fill(0,j,512,22,'#57718d5e')
        for(const k of [12,44]){fill(j+k,0,3,512,'#677a9b77');fill(0,j+k,512,3,'#677a9b77')}
        fill(0,j+17,512,3,'#faf7db8e')
      }
    })
    draw('chalk','#183f35',(w,h)=>{
      const white='#f7f4dc',yellow='#ffe496',blue='#a6e3ec'
      for(let j=0;j<105;j++)fill(r(-80,w),r(0,h),r(50,250),r(5,46),'#fffef807')
      text('高等数学    第三讲     导数与切线',48,78,48,white,'KaiTi')
      stroke(yellow,[[44,98],[392,93],[755,96]],3)
      text('一   曲线在一点处的切线',52,158,36,yellow,'KaiTi')
      text('设  f (x) = x²  ,   x₀ = 1',73,231,39,white,'KaiTi')
      text('f ′(x) = 2x     →     f ′(1) = 2',73,302,39,white,'KaiTi')
      text('y − 1 = 2 (x − 1)',71,372,40,white,'KaiTi')
      text('所以   y = 2x − 1',71,449,42,blue,'KaiTi')
      stroke(blue,[[169,463],[420,460]],3)
      stroke(white,[[585,334],[961,334],[950,328]],3)
      stroke(white,[[752,469],[752,120],[747,132]],3)
      const pt=x=>[752+104*x,334-62*x*x]
      stroke(blue,Array.from({length:80},(_,i)=>pt(-1.55+i*.041)),4)
      stroke(yellow,[[703,455],[948,162]],4)
      fill(851,267,10,10,white)
      text('O',719,369,25,white);text('x',966,345,29,white);text('y',774,143,29,white)
      text('P (1, 1)',861,254,27,white)
      for(let i=0;i<6;i++)fill(855,278+i*10,2,5,white)
      dots(22000,w,h)
    })
    const titles=['古代文学','中国通史','世界地理','数学分析','艺术导论','物理学','岭南文化','语言学','广州志','哲学','光学']
    const colors=['#41555d','#785844','#c4b7a0','#9a4235','#b4aca0','#71565c','#d6b889','#b0936c','#244f5d','#7f977d','#a9b7bf','#586b7d']
    for(let i=0;i<4;i++)draw('books'+i,'#302926',()=>{
      for(let j=0;j<36;j++){
        const x=1024*j/36,w=27.5,c=colors[Math.floor(r(0,colors.length))]
        fill(x,0,w,128,c);fill(x,0,3,128,'#ffffff30');fill(x+w-4,0,4,128,'#10101230')
        if(j%3)fill(x+1,11,w-3,2,'#f8e6b3')
        const ink=j%3?'#fff8da':'#1d3340'
        if(j%3===0)fill(x+5,12,17,63,'#f3eccd')
        for(const [k,s] of [...titles[(i*7+j)%titles.length]].entries())text(s,x+7,26+13*k,12,ink)
        fill(x+3,96,21,19,'#f7f4e7');fill(x+3,97,21,2,'#b14d43')
        text(String(120+13*j),x+5,110,9,'#1c2b36','Arial')
      }
    })
    draw('book','#f8f2d9',()=>{
      for(let i=0;i<2;i++){
        const x=i*252+29
        text(i?'课堂练习':'第三章　微积分',x,38,19,'#204766')
        for(let j=0;j<24;j++)fill(x,53+j*10,r(145,200),3,'#686358')
      }
      fill(250,0,11,320,'#968e7547');fill(71,137,152,88,'#ebe7d5')
      stroke('#517b91',[[87,214],[87,148],[199,211],[87,211]],4)
      fill(287,114,141,8,'#ecb75a7d')
      text('∑',383,243,42,'#b04f35')
    })
    draw('keys','#28343a',()=>{
      for(let j=0;j<6;j++)for(let i=0;i<16;i++){
        const x=i*31+9,y=j*29+12
        fill(x,y,27,24,'#455056');fill(x+2,y+1,22,2,'#67747a')
        text('1234567890QWERTYASDFGHJKLZXCVBNM'[(i+j*9)%32],x+7,y+18,11,'#d3d6ce')
      }
      fill(138,157,159,23,'#53585c')
    })
    draw('monitor','#e1e7eb',()=>{
      fill(0,0,512,43,'#174f4e');text('中山大学   教学工作台',23,31,23,'#fffefa')
      fill(0,43,106,285,'#325b62')
      for(const [j,v] of ['教务管理','我的课表','工作日程','通知公告'].entries())text(v,15,78+j*42,15,'#c2e7df')
      fill(121,56,379,243,'white');text('本周课程安排',135,84,17,'#38505a')
      for(let j=0;j<5;j++)for(let i=0;i<5;i++){
        const x=134+i*71,y=100+j*37
        fill(x,y,68,33,(i+j)%3?'#e4edf1':'#83bfb8')
        if((i+j)%3===0){fill(x+5,y+8,48,4,'#357078');fill(x+5,y+17,35,4,'#357078')}
      }
    })
    draw('scope','#082e38',()=>{
      for(let i=0;i<22;i++){fill(i*25,0,1,320,'#39757d');fill(0,i*25,512,1,'#39757d')}
      text('CH 1     100 mV       1.00 ms',19,35,24,'#e2bb4d','Consolas')
      for(let i=0;i<2;i++)stroke(i?'#79e1ef':'#f2cf5d',Array.from({length:244},(_,j)=>[12+2*j,105+i*108+38*Math.sin(j*.122+i*2.28)]),4)
      text('RUN      1.000 kHz',220,298,23,'#b2eb89','Consolas')
    })
    for(const [key,txt,bg,sub] of [
      ['directory','自然科学    N · 12','#175148','NATURAL SCIENCES'],
      ['menu','岭 南 风 味','#954737','叉烧饭   12 元       鲜虾云吞   9 元'],
      ['school','中 山 大 学','#195146','SUN YAT-SEN UNIVERSITY'],
      ['label','样 品    A 03','#94592e','LABORATORY'],
      ['blue','实 验 用 品','#266e89','LAB SUPPLIES'],
      ['food','请 刷 卡','#286565','CAMPUS CARD']
    ])draw(key,bg,(w,h)=>{
      g.textAlign='center'
      text(txt,w/2,h*.52,Math.round(h*.36),'#fff3cc','Microsoft YaHei',w*.89)
      text(sub,w/2,h*.85,Math.round(h*.147),'#e1ede2','Microsoft YaHei',w*.91)
    })
    draw('bottles','#4f676c',()=>{
      for(let j=0;j<2;j++)for(let i=0;i<10;i++){
        const x=19+i*74,y=12+j*185+10*(i%3),h=161-10*(i%3)
        fill(x+12,y,32,32,'#856251');fill(x,y+22,55,h-22,i%3?'#c7e3e3':'#b36633')
        fill(x+11,y+3,35,18,i%2?'#245b89':'#d9dccc')
        fill(x,y+h-86,55,59,'#f9f3e5');fill(x,y+h-84,55,8,'#26557b')
        text('L-'+(10*i+j),x+5,y+h-48,14,'#24424a','Arial');fill(x+5,y+27,6,h-30,'#ffffff50')
        fill(0,175+j*185,768,16,'#d2dcdb')
      }
    })
    for(const id of ['calendar','notice'])draw(id,'#f5f4ec',()=>{
      fill(0,0,256,76,id==='notice'?'#266956':'#a54d4a')
      text(id==='notice'?'值 日 表':'十 二 月',43,57,38,'#f7f4e3')
      for(let j=0;j<5;j++)for(let i=0;i<7;i++){
        const x=15+i*33,y=94+52*j
        fill(x,y,31,49,i>4?'#e9d8ce':'#e1e7e4')
        if(i+j*7<31)text(String(1+i+j*7),x+3,y+31,20,'#304454','Arial')
      }
    })
    draw('vents','#28353a',()=>{
      for(let y=8;y<256;y+=10)for(let x=6;x<256;x+=12)fill(x,y,9,6,'#121d22')
      for(let y=11;y<256;y+=29)fill(14,y,9,6,y%2?'#85e6bb':'#f2ca54')
    })
    draw('tray','#c0cccf',()=>{
      fill(9,8,235,112,'#85989f')
      for(let i=0;i<3;i++)fill(16+i*75,13,66,99,'#dce5de')
      for(let j=0;j<115;j++){
        const t=j%3
        fill(24+74*t+r(0,41),21+r(0,68),r(7,17),r(6,18),['#fff6e1',j%2?'#387145':'#679552',j%2?'#a14a23':'#de8e43'][t])
      }
    })
  })
}
