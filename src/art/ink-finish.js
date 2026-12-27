// Display-only lighting. Never write the lit bitmap back to a save or to
// the canvas where the player paints. These are 640px or smaller PNGs.
const finished = new Map();
export function illustratedInk(image,art) {
  const key=art?.body;
  if(!image || art?.fitting?.ink==='original' || !key?.startsWith('data:image/png;base64,') ||
    !image.naturalWidth || !image.naturalHeight || typeof document==='undefined')return image;
  if(finished.has(key)) return finished.get(key);
  const size=Math.min(640,Math.max(image.naturalWidth,image.naturalHeight));
  const w=Math.round(image.naturalWidth*size/Math.max(image.naturalWidth,image.naturalHeight));
  const h=Math.round(image.naturalHeight*size/Math.max(image.naturalWidth,image.naturalHeight));
  if(w<4||h<4) return image;
  const make=()=>{
    const layer=document.createElement('canvas'); layer.width=w;layer.height=h;
    return layer.getContext('2d');
  };
  const ctx=make(),mask=make();
  if(!ctx||!mask)return image;
  // One silhouette, two offset cuts. The light hits the upper left edge
  // while the lower edge carries a soft, warm shadow. Holes stay open.
  const stamp=(layer,x=0,y=0)=>layer.drawImage(image,x,y,w,h);
  stamp(ctx);
  const cut=(offset,color)=>{
    mask.globalCompositeOperation='source-over';
    mask.clearRect(0,0,w,h);
    stamp(mask);
    mask.globalCompositeOperation='destination-out';
    stamp(mask,offset*.63,offset);
    mask.globalCompositeOperation='source-in';
    mask.fillStyle=color;mask.fillRect(0,0,w,h);
    ctx.drawImage(mask.canvas,0,0);
  };
  cut(-size*.022,'rgba(69,19,41,.25)');
  cut(size*.009,'rgba(255,222,164,.38)');
  const beam=ctx.createLinearGradient(w*.19,0,w*.82,h);
  beam.addColorStop(0,'rgba(255,237,183,.22)');
  beam.addColorStop(.46,'rgba(255,234,209,.015)');
  beam.addColorStop(1,'rgba(66,18,54,.23)');
  ctx.globalCompositeOperation='source-atop';ctx.fillStyle=beam;ctx.fillRect(0,0,w,h);
  mask.globalCompositeOperation='source-over';mask.clearRect(0,0,w,h);stamp(mask);
  mask.globalCompositeOperation='source-in';mask.fillStyle='#391c2a';mask.fillRect(0,0,w,h);
  ctx.globalCompositeOperation='destination-over';
  for(let i=0;i<8;i++) {
    const angle=i*Math.PI/4;
    ctx.drawImage(mask.canvas,Math.cos(angle)*size*.0035,Math.sin(angle)*size*.0035);
  }
  if (finished.size>=8) finished.delete(finished.keys().next().value);
  finished.set(key,ctx.canvas);
  return ctx.canvas;
}

// No two portraits share a DOM node. Refit and animate the same layers
// as the original drawing, including clothing and movable facial stamps.
export function lightDrawing(img,art) {
  const lit=illustratedInk(img,art);
  if(lit===img || !img.parentNode)return;
  const canvas=document.createElement('canvas');
  canvas.width=lit.width;canvas.height=lit.height;
  canvas.className='sprite-body ink-lit';
  canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d');
  if(ctx){ctx.drawImage(lit,0,0);img.replaceWith(canvas);}
}
