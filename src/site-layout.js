// Fit the two red areas in SYSU General Affairs notice 943 to the campus
// coordinates. The strip between them follows the former through road.
// The drawing is schematic; the fence is inset at the outside pavements.
const c=.792623989,s=.609710761
export const turn=Math.atan2(s,c)
export const coord=(u,v)=>[-235+c*u+s*v,829-s*u+c*v]
export const boundary=[[-94,-89],[70,-89],[94,89],[-70,89]].map(([u,v])=>coord(u,v))
export function inWorks(x,z,pad=0){
  if(x> -93+pad||x< -373-pad||z<704-pad||z>951+pad)return false
  const u=(x+235)*c-(z-829)*s,v=(z-829)*c+(x+235)*s
  return Math.abs(u-v*12/89)<82+pad&&Math.abs(v)<89+pad
}
// Shallow foundation cuts. Centres and dimensions are local to the site.
// Each edge blends down into the bed across a 3.2 m sloping bank.
export const beds=[[-3,-69,33,6.7,1.87],[-25,12,22.1,6.8,1.72],[33,12,20.8,6.8,1.87],[-20,60,24.9,6.8,1.68]]
export const corners=([u,v,w,d],i=0)=>
  [[u-w+i,v-d+i],[u+w-i,v-d+i],[u+w-i,v+d-i],[u-w+i,v+d-i]].map(p=>coord(...p))
export const holes=beds.map(b=>corners(b))
export function bedHeight(x,z){
  if(x< -360||x> -105||z<706||z>948)return 0
  const u=(x+235)*c-(z-829)*s,v=(z-829)*c+(x+235)*s
  for(const [l,t,w,d,h] of beds){
    const e=Math.min(w-Math.abs(u-l),d-Math.abs(v-t))
    if(e>0)return -h*Math.min(1,e/3.2)
  }
  return 0
}
