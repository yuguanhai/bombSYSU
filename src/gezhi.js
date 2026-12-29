// Floor counts include the entrance storey. Keep the raw survey untouched.
// Its single polygon for No. 3 fills both passages between the four wings.
export function gezhiPlots(source){
  const plots=source.slice()
  for(const [id,plot] of source.entries()){
    if(plot.osm===1387922835||plot.osm===1387922836){
      plots[id]={...plot,levels:10}
    }
    if(plot.osm!==1387922834)continue

    const [ring]=plot.rings
    const c=Math.cos(plot.angle),s=Math.sin(plot.angle)
    const point=(u,v)=>[u*c-v*s,u*s+v*c]

    // Follow the recesses in the two long faces and the outer stairwells.
    // Close the missing corners on the west side in the local slab grid.
    // Only take complete bays on each side of the 13 m central opening.
    function wing(side,outline,left,front){
      const cells=[]
      for(let [l,t,r,d] of plot.cells){
        if(left?r> -757:l< -744)continue
        if(front?t>=289:d<=308)continue
        if(left&&r===-758.36)r=-757.72
        if(!left&&l===-743.13)l=-743.78
        if(front)d=Math.min(d,288.32)
        else t=Math.max(t,308.68)
        cells.push([l,t,r,d])
      }
      return {...plot,levels:6,name:plot.name+' · '+side+'翼',rings:[outline],cells}
    }

    // Append new plots so existing mission IDs and teleport stops stay valid.
    plots[id]=wing('北',[point(-744.3,288.81),...ring.slice(36,59)],false,true)
    plots.push(
      wing('西',[...ring.slice(61,82),point(-757.22,288.87)],true,true),
      wing('东',[...ring.slice(11,34),point(-744.3,307.89)],false,false),
      wing('南',[point(-757.08,308.06),...ring.slice(82),...ring.slice(0,9)],true,false)
    )
  }
  return plots
}
