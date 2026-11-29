'use strict';
const el=id=>document.getElementById(id);
const paper=el('paper'), W=21.59, formats={Carta:27.94,Oficio:34};
let page=0;
const totalPages=()=>items.reduce((n,i)=>Math.max(n,i.page+1),1);
let format='Carta', items=[], selected=null, serial=0, history=[], drag=null;
const H=()=>formats[format], current=()=>items.find(i=>i.id===selected);
const clamp=(n,max)=>Math.max(0,Math.min(n,max));
let moves=null, prepared=null, importing=false;
function invalidate(){revision++;prepared=null;el('share').hidden=true}
function save(){moves=null;invalidate();history.push({items:items.map(i=>({...i})),selected,format,page});if(history.length>50)history.shift()}
function fit(i){const factor=Math.min(1,W/i.w,H()/i.h);i.w*=factor;i.h*=factor;i.x=clamp(i.x,W-i.w);i.y=clamp(i.y,H()-i.h)}
function paint(ctx,i,x,y,w,h){
 ctx.save();ctx.translate(x+w/2,y+h/2);ctx.rotate(i.turn*Math.PI/2);
 const a=i.turn%2?h:w,b=i.turn%2?w:h;const scale=Math.max(a/i.image.width,b/i.image.height);
 const sw=a/scale,sh=b/scale;
 ctx.drawImage(i.image,(i.image.width-sw)*(i.cropX??.5),(i.image.height-sh)*(i.cropY??.5),sw,sh,-a/2,-b/2,a,b);ctx.restore();
}
function position(b,i){Object.assign(b.style,{left:i.x/W*100+'%',top:i.y/H()*100+'%',width:i.w/W*100+'%',height:i.h/H()*100+'%'})}
function controls(){
 const i=current();el('edit').disabled=!i;el('name').textContent=i?i.name:'Toca una imagen de la hoja.';
 el('width').value=i?Number(i.w.toFixed(2)):'';el('height').value=i?Number(i.h.toFixed(2)):'';
 el('nearDup').disabled=!i;el('nearUndo').disabled=!history.length;el('preset').value=i&&['2.5,3','3.5,4.5','5,5'].includes(i.w+','+i.h)?i.w+','+i.h:'';
 for(const axis of ['cropX','cropY'])el(axis).value=(i?.[axis]??.5)*100;
 el('undo').disabled=!history.length;for(const id of ['auto','onePerPage','pdf','quote'])el(id).disabled=!items.length;
 for(const b of paper.querySelectorAll('.tile'))b.classList.toggle('selected',Number(b.dataset.id)===selected);
}
function render(){
 drag=null;
 paper.querySelectorAll('.tile').forEach(n=>n.remove());paper.style.aspectRatio=W+'/'+H();
 el('size').value=format;el('dims').textContent=format+' · '+W+' × '+H()+' cm';el('empty').hidden=!!items.length;el('empty').style.display=items.length?'none':'grid';
 el('pageNumber').textContent='Hoja '+(page+1)+' de '+totalPages();
 el('previous').disabled=page===0;el('next').disabled=page+1>=totalPages();
 for(const i of items.filter(i=>i.page===page)){
 const b=document.createElement('button'),c=document.createElement('canvas');b.className='tile';b.dataset.id=i.id;b.setAttribute('aria-label',i.name);b.onclick=()=>{selected=i.id;controls()};b.onfocus=()=>{selected=i.id;controls()};
 const thumb=Math.min(600,Math.max(60,Math.ceil(Math.max(i.w,i.h)*28)));c.width=Math.max(1,Math.round(thumb*i.w/Math.max(i.w,i.h)));c.height=Math.max(1,Math.round(thumb*i.h/Math.max(i.w,i.h)));paint(c.getContext('2d'),i,0,0,c.width,c.height);b.append(c);position(b,i);paper.append(b);
 }controls();
}
function add(image,name){
 const w=8,i={id:++serial,page,image,name,w,h:w*image.height/image.width,x:1+items.length%5,y:1+items.length%5,turn:0};fit(i);Object.assign(i,freeSpot(i));items.push(i);page=i.page;selected=i.id;
}
function arrange(){
 let sheet=0,x=0,y=0,rowHeight=0;
 const gap=.2;
 for(const i of [...items].sort((a,b)=>a.id-b.id)){
  if(x+i.w>W+1e-8){x=0;y+=rowHeight+gap;rowHeight=0}
  if(y+i.h>H()+1e-8){sheet++;x=0;y=0;rowHeight=0}
  i.page=sheet;i.x=x;i.y=y;x+=i.w+gap;rowHeight=Math.max(rowHeight,i.h);
 }
 // Center each packed group within the available sheet.
 const extents=new Map();
 for(const i of items){const box=extents.get(i.page)||{w:0,h:0};box.w=Math.max(box.w,i.x+i.w);box.h=Math.max(box.h,i.y+i.h);extents.set(i.page,box)}
 for(const i of items){const box=extents.get(i.page);i.x+=(W-box.w)/2;i.y+=(H()-box.h)/2}
 page=current()?.page??0;

}
async function loadFiles(files){
 if(importing||!files.length)return;
 importing=true;el('files').disabled=true;
 let added=0,failed=[];
 const loaded=[];
 try{
 for(const f of files){el('loading').textContent='Preparando foto '+(loaded.length+failed.length+1)+' de '+files.length+'…';
 await new Promise(resolve=>setTimeout(resolve,20));
 const url=URL.createObjectURL(f);try{
 const img=new Image();img.src=url;await img.decode();
 const c=document.createElement('canvas'),k=Math.min(1,2400/Math.max(img.width,img.height));c.width=Math.max(1,Math.round(img.width*k));c.height=Math.max(1,Math.round(img.height*k));c.getContext('2d').drawImage(img,0,0,c.width,c.height);
 loaded.push({image:c,name:f.name});
 }catch{failed.push(f.name)}finally{URL.revokeObjectURL(url)}}
 if(loaded.length){save();for(const file of loaded)add(file.image,file.name);added=loaded.length}
 el('loading').textContent=added+' imagen(es) agregada(s).'+(failed.length?' No se pudieron abrir: '+failed.join(', ')+'. Prueba con JPG o PNG.':'');render();
 }finally{importing=false;el('files').disabled=false}

};
el('files').onchange=e=>{const files=[...e.target.files];e.target.value='';loadFiles(files)};
const mat=document.querySelector('.mat');
for(const event of ['dragover','drop'])window.addEventListener(event,e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()});
mat.ondragover=e=>{e.preventDefault();mat.classList.add('dragover')};
mat.ondragleave=()=>mat.classList.remove('dragover');
mat.ondrop=e=>{e.preventDefault();mat.classList.remove('dragover');loadFiles([...e.dataTransfer.files])};
el('sample').onclick=()=>{
 save();
 for(const [name,bg,fg,base] of [['Sierra','#e6c897','#204e50','#b45f38'],['Costa','#a7d5d6','#155e75','#ecd197'],['Valle','#f1c6bb','#59475c','#b7cb8d']]){
 const c=document.createElement('canvas');c.width=600;c.height=420;const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,600,420);g.fillStyle='#fff2c6';g.beginPath();g.arc(452,93,48,0,Math.PI*2);g.fill();g.fillStyle=fg;g.beginPath();g.moveTo(0,270);g.lineTo(180,105);g.lineTo(324,245);g.lineTo(410,160);g.lineTo(600,295);g.lineTo(600,420);g.lineTo(0,420);g.fill();g.fillStyle=base;g.beginPath();g.moveTo(0,280);g.quadraticCurveTo(240,180,600,310);g.lineTo(600,420);g.lineTo(0,420);g.fill();g.fillStyle='#172e32';g.font='bold 56px Georgia';g.fillText(name,28,385);add(c,name);
 }render();
};
function switchPage(to){page=to;selected=items.find(i=>i.page===page)?.id??null;render()}
el('previous').onclick=()=>switchPage(page-1);
el('next').onclick=()=>switchPage(page+1);
el('allSizes').onclick=()=>modify(source=>{
 for(const i of items){i.w=source.w;i.h=source.h}
 arrange();
});
el('onePerPage').onclick=()=>{
 if(!items.length||importing)return;
 save();
 // Use source proportions, including rotation, to remove any previous crop.
 [...items].sort((a,b)=>a.id-b.id).forEach((i,index)=>{
  const sw=i.turn%2?i.image.height:i.image.width;
  const sh=i.turn%2?i.image.width:i.image.height;
  const scale=Math.min(W/sw,H()/sh);
  i.w=sw*scale;i.h=sh*scale;i.x=(W-i.w)/2;i.y=(H()-i.h)/2;i.page=index;
  i.cropX=.5;i.cropY=.5;
 });
 page=0;selected=items.find(i=>i.page===0).id;render();
 el('status').textContent=items.length+' imagen(es) en '+items.length+' hoja(s), sin recortes. Revisa las hojas y descarga el PDF.';
};
el('auto').onclick=()=>{save();arrange();render()};
el('undo').onclick=()=>{const s=history.pop();if(s){moves=null;invalidate();items=s.items;selected=s.selected;format=s.format;page=s.page;render()}};
el('size').onchange=e=>{if(items.some(i=>i.h>formats[e.target.value])){e.target.value=format;el('status').textContent='Una imagen supera el alto de ese papel. Ajusta su medida antes de cambiar el formato.';return}
 save();format=e.target.value;arrange();render()};
function modify(fn){const i=current();if(!i)return;save();fn(i);render()}
for(const [id,key] of [['width','w'],['height','h']])el(id).onchange=e=>{
 const n=e.target.valueAsNumber;if(!Number.isFinite(n)||n<.1){controls();return}
 const i=current(),locked=el('lock').checked;
 const w=key==='w'?n:locked?i.w*n/i.h:i.w;
 const h=key==='h'?n:locked?i.h*n/i.w:i.h;
 if(w>W+1e-8||h>H()+1e-8){el('status').textContent='Esa medida supera la hoja '+format+'. Elige una medida menor o cambia el formato.';controls();return}
 modify(i=>{i.w=w;i.h=h;fit(i);el('status').textContent=''});

};
el('rotate').onclick=()=>{if(current().h>W||current().w>H()){el('status').textContent='La imagen girada supera el tamaño del papel.';return}modify(i=>{i.turn=(i.turn+1)%4;[i.w,i.h]=[i.h,i.w];fit(i)})};
function freeSpot(size, pages=Array.from({length:totalPages()},(_,k)=>k)){
 const gap=.2,eps=1e-8;
 for(const sheet of pages){
  const group=items.filter(i=>i.page===sheet);
  const xs=[0,...group.map(i=>i.x+i.w+gap)].sort((a,b)=>a-b);
  const ys=[0,...group.map(i=>i.y+i.h+gap)].sort((a,b)=>a-b);
  for(const y of ys)for(const x of xs){
   if(x+size.w>W+eps||y+size.h>H()+eps)continue;
   if(group.every(i=>x+size.w+gap<=i.x+eps||x>=i.x+i.w+gap-eps||y+size.h+gap<=i.y+eps||y>=i.y+i.h+gap-eps))return {x,y,page:sheet};
  }
 }
 return {x:0,y:0,page:items.length?totalPages():0};
}
function gridFor(source){
 const cols=Math.floor((W+.2+1e-8)/(source.w+.2)),rows=Math.floor((H()+.2+1e-8)/(source.h+.2));
 const left=(W-cols*source.w-(cols-1)*.2)/2,top=(H()-rows*source.h-(rows-1)*.2)/2;
 return {capacity:cols*rows,position:k=>({x:left+(k%cols)*(source.w+.2),y:top+Math.floor(k/cols)*(source.h+.2)})};
}
function duplicate(source){
 let dest=freeSpot(source);
 if(dest.page>=totalPages()){
  const grid=gridFor(source);
  const group=items.filter(i=>i.page===source.page);
  if(group.length<grid.capacity&&group.every(i=>i.image===source.image&&i.w===source.w&&i.h===source.h)){
   group.forEach((i,k)=>Object.assign(i,grid.position(k)));dest={page:source.page,...grid.position(group.length)};
  }
 }
 const copy={...source,...dest,id:++serial};items.push(copy);page=copy.page;selected=copy.id;
 el('status').textContent='Copia seleccionada en la hoja '+(page+1)+'.';
}
el('dup').onclick=()=>modify(duplicate);
el('nearDup').onclick=()=>el('dup').click();
el('nearUndo').onclick=()=>el('undo').click();
el('preset').onchange=e=>{if(!e.target.value)return;const [w,h]=e.target.value.split(',').map(Number);modify(i=>{i.w=w;i.h=h;fit(i)})};
for(const axis of ['cropX','cropY']){
 el(axis).onchange=e=>modify(i=>{i[axis]=Number(e.target.value)/100});
}
el('fill').onclick=()=>{
 const source=current(),grid=gridFor(source);
 if(grid.capacity>150){el('status').textContent='Elige un tamaño mayor para generar hasta 150 fotos por hoja.';return}
 const group=items.filter(i=>i.page===page);
 let added=0;
 if(group.length===1){
  save();Object.assign(source,grid.position(0));
  for(let n=1;n<grid.capacity;n++){const copy={...source,...grid.position(n),id:++serial};items.push(copy);selected=copy.id;added++}
 }else{
  for(let n=0;n<grid.capacity;n++){
   const dest=freeSpot(source,[page]);if(dest.page!==page)break;
   if(!added)save();const copy={...source,...dest,id:++serial};items.push(copy);selected=copy.id;added++;
  }
 }
 render();el('status').textContent=added?'Se agregaron '+added+' copias en esta hoja.':'Ya no cabe otra copia en esta hoja.';
};
el('front').onclick=()=>modify(i=>{items=items.filter(j=>j!==i);items.push(i)});
el('del').onclick=()=>modify(i=>{items=items.filter(j=>j!==i);const pages=[...new Set(items.map(j=>j.page))].sort((a,b)=>a-b);for(const j of items)j.page=pages.indexOf(j.page);page=Math.min(page,totalPages()-1);selected=items.find(j=>j.page===page)?.id??null});
paper.onpointerdown=e=>{const b=e.target.closest('.tile');if(!b||drag)return;selected=Number(b.dataset.id);controls();const i=current();try{b.setPointerCapture(e.pointerId)}catch{return}drag={i,b,id:e.pointerId,x:i.x,y:i.y,px:e.clientX,py:e.clientY,saved:false}};
paper.onpointermove=e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag,r=paper.getBoundingClientRect(),dx=e.clientX-d.px,dy=e.clientY-d.py;if(!d.saved){if(Math.hypot(dx,dy)<2)return;save();d.saved=true;controls()}d.i.x=clamp(d.x+dx*W/r.width,W-d.i.w);d.i.y=clamp(d.y+dy*H()/r.height,H()-d.i.h);position(d.b,d.i)};
window.addEventListener('blur',()=>{drag=null;moves=null});
window.addEventListener('beforeunload',e=>{if(items.length||importing){e.preventDefault();e.returnValue=''}});
paper.onlostpointercapture=paper.onpointerup=paper.onpointercancel=e=>{if(drag?.id===e.pointerId)drag=null};
paper.onkeydown=e=>{const m={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key],i=current();if(m&&i){e.preventDefault();const x=clamp(i.x+m[0]*.1,W-i.w),y=clamp(i.y+m[1]*.1,H()-i.h);if(x===i.x&&y===i.y)return;if(!moves||moves.id!==i.id||Date.now()-moves.time>550)save();else invalidate();moves={id:i.id,time:Date.now()};i.x=x;i.y=y;position(paper.querySelector('[data-id="'+i.id+'"]'),i);controls()}};
el('quote').onclick=()=>window.open('./pedido.html?taller=1&tam='+encodeURIComponent(format)+'&paginas='+totalPages(),'_blank','noopener');
// One flattened JPEG on a page whose MediaBox uses physical PDF points.
function makePDF(pages,pixelsX,pixelsY,cmX,cmY){
 const chunks=[], offsets=[0],encoder=new TextEncoder();let length=0;
 function append(data){const bytes=typeof data==='string'?encoder.encode(data):data;chunks.push(bytes);length+=bytes.length}
 function object(id,parts){offsets[id]=length;append(id+' 0 obj\n');parts.forEach(append);append('\nendobj\n')}
 const w=(cmX*72/2.54).toFixed(4),h=(cmY*72/2.54).toFixed(4),draw='q '+w+' 0 0 '+h+' 0 0 cm /Photo Do Q\n';
 append('%PDF-1.4\n');object(1,['<< /Type /Catalog /Pages 2 0 R >>']);const ids=pages.map((_,k)=>3+k*3);
 object(2,['<< /Type /Pages /Count '+pages.length+' /Kids ['+ids.map(n=>n+' 0 R').join(' ')+'] >>']);
 pages.forEach((jpeg,k)=>{
 const n=ids[k];
 object(n,['<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+w+' '+h+'] /Resources << /XObject << /Photo '+(n+1)+' 0 R >> >> /Contents '+(n+2)+' 0 R >>']);
 object(n+1,['<< /Type /XObject /Subtype /Image /Width '+pixelsX+' /Height '+pixelsY+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpeg.length+' >>\nstream\n',jpeg,'\nendstream']);
 object(n+2,['<< /Length '+draw.length+' >>\nstream\n',draw,'endstream']);
 });
 const start=length,size=offsets.length;
 append('xref\n0 '+size+'\n0000000000 65535 f \n');for(const n of offsets.slice(1))append(String(n).padStart(10,'0')+' 00000 n \n');
 append('trailer\n<< /Size '+size+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF');return new Blob(chunks,{type:'application/pdf'});
}
let revision=0;
el('pdf').onclick=async()=>{
 const version=revision;
 const h=H(),name=format,c=document.createElement('canvas'),snapshot=items.map(i=>({...i})),count=totalPages(),pages=[];try{
 c.width=Math.round(W*100);c.height=Math.round(h*100);const g=c.getContext('2d');
 for(let p=0;p<count;p++){
 g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
 for(const i of snapshot.filter(i=>i.page===p))paint(g,i,i.x*100,i.y*100,i.w*100,i.h*100);
 const jpg=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.95));pages.push(new Uint8Array(await jpg.arrayBuffer()));
 }
 const file=makePDF(pages,c.width,c.height,W,h);
 if(version===revision && typeof File==='function'){
 const pdf=new File([file],businessName().replace(/[^\p{L}\p{N}_-]+/gu,'-')+'-'+name+'.pdf',{type:'application/pdf'});
 const payload={files:[pdf],text:'Hola, '+businessName()+'. Adjunto un PDF de '+count+' página(s) tamaño '+name+'. ¿Me confirman precio y horario de recolección?'};
 if(navigator.canShare?.(payload)){prepared=payload;el('share').hidden=false}
 }
 const url=URL.createObjectURL(file),link=document.createElement('a');link.href=url;link.download=businessName().replace(/[^\p{L}\p{N}_-]+/gu,'-')+'-'+name+'.pdf';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),120000);el('status').textContent='PDF preparado. Puedes adjuntarlo a tu solicitud de cotización.';
 }catch{el('status').textContent='No se pudo generar el PDF. Intenta con imágenes más pequeñas.'}
};render();
document.addEventListener('keydown',event=>{
 if(event.target.matches('input,select,textarea')||event.isComposing)return;
 if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'&&!event.shiftKey&&history.length){
 event.preventDefault();el('undo').click();paper.focus();
 }
 if(event.key==='Delete'&&current()&&paper.contains(document.activeElement)){
 event.preventDefault();el('del').click();paper.focus();
 }
});

el('share').onclick=async()=>{if(!prepared)return;try{await navigator.share(prepared)}catch(error){if(error.name!=='AbortError')el('status').textContent='Usa el PDF descargado y adjúntalo al chat.'}};
