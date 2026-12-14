const $=s=>document.querySelector(s),sky=$('#sky'),wall=$('#wall'),photo=new Image()
const colors=['Índigo','Laguna','Jade','Oro','Coral','Orquídea','Lavanda']
const hue=[0,-39,-83,-174,147,91,48]
const sizes=['Chica','Mediana','Grande'],tips=[4,5,6,7,8],kits=[3,5,7]
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const TAU=Math.PI*2,cache=new Map()
let loaded=false
// Fotografía frontal de Jesús, coordenadas en una referencia de 450 px de ancho.
const border=[[222,42],[262,219],[390,188],[303,284],[398,383],[264,355],[215,563],[177,354],[47,382],[141,283],[56,190],[182,218]]
function sprite(n,col){
 const key=n+'-'+col
 if(cache.has(key))return cache.get(key)
 const c=document.createElement('canvas'),S=1024
 c.width=c.height=S
 const g=c.getContext('2d',{willReadFrequently:true})
 g.translate(512,512);g.scale(1.8,1.8)
 const paint=()=>g.drawImage(photo,0,0,450,450*photo.height/photo.width)
 if(n===6){
  g.translate(-221,-300);g.beginPath();border.forEach(p=>g.lineTo(...p));g.closePath();g.clip();paint()
 }else{
  for(let j=0;j<n;j++){
   g.save();g.rotate(TAU*j/n)
   const w=108*Math.tan(Math.PI/n)
   g.scale(w/40,1);g.beginPath();g.moveTo(0,1);g.lineTo(-39,-108);g.lineTo(1,-278);g.lineTo(40,-108);g.closePath();g.clip()
   g.translate(-222,-319);g.scale(1.08,.96);g.translate(-16.5,0);paint();g.restore()
  }
  g.beginPath();g.arc(0,0,11,0,TAU);g.fillStyle='#272339';g.fill();g.strokeStyle='#bdbad5';g.lineWidth=3;g.stroke()
 }
 // Cambiar el matiz conservando el detalle óptico de la foto, también en Safari.
 const img=g.getImageData(0,0,S,S),d=img.data
 for(let i=0;i<d.length;i+=4){
  if(!d[i+3])continue
  let r=d[i],b=d[i+2],v=d[i+1],hi=Math.max(r,v,b),lo=Math.min(r,v,b),delta=hi-lo
  let h=(delta?(hi===r?(v-b)/delta:hi===v?2+(b-r)/delta:4+(r-v)/delta):0)+hue[col]/60+12
  for(let j=0;j<3;j++){
   const t=(h+6-2*j)%6
   d[i+j]=(lo+delta*clamp(Math.abs(t-3)-1,0,1))*1.19
  }
 }
 g.putImageData(img,0,0)
 if(cache.size>16)cache.delete(cache.keys().next().value)
 cache.set(key,c);return c
}
function frame(el){
 const w=el.clientWidth,h=el.clientHeight,d=Math.min(devicePixelRatio,2)
 if(el.width!==Math.round(w*d)||el.height!==Math.round(h*d)){el.width=w*d;el.height=h*d}
 const g=el.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);return [g,w,h]
}
function halo(g,x,y,r,col,alpha){
 const grad=g.createRadialGradient(x,y,0,x,y,r)
 grad.addColorStop(0,'hsla('+col+',95%,63%,'+alpha+')');grad.addColorStop(1,'hsla('+col+',95%,54%,0)')
 g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r)
}
function star(g,x,y,r,c,n,angle,lit=true){
 if(!loaded)return
 g.save();g.translate(x,y);g.rotate(angle)
 const tone=233+hue[c]
 if(lit){
  g.globalCompositeOperation='screen'
  halo(g,0,0,r*1.46,tone,.55)
  for(let i=0;i<n;i++){
   g.rotate(TAU/n);g.save();g.transform(1,.2,.12,1,0,0)
   g.scale(.28,1);halo(g,0,-r*.67,r*.93,tone-(i%3)*28,.43)
   g.scale(.32,1);halo(g,0,-r*.95,r*.64,tone+35,.46);g.restore()
  }
  g.globalCompositeOperation='source-over'
 }
 g.shadowColor='#02011ba1';g.shadowOffsetY=.055*r;g.shadowBlur=.1*r
 g.imageSmoothingQuality="high";g.drawImage(sprite(n,c),-r,-r,2*r,2*r);g.restore()
}
function path(g,pts){g.beginPath();pts.forEach(([x,y])=>g.lineTo(x,y));g.strokeStyle='#c7d3ff62';g.lineWidth=.85;g.stroke()}
function glint(g,x,y,s){
 g.save();g.translate(x,y);g.beginPath()
 for(let i=0;i<4;i++){g.lineTo(0,-s);g.quadraticCurveTo(0,0,s,0);g.rotate(Math.PI/2)}
 g.fillStyle='white';g.fill();g.restore()
}
let slide=0,mx=0,my=0,raf
function hero(){
 const [g,w,h]=frame(sky),mobile=w<=730
 let seed=12
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let i=0;i<w*h/3200;i++){
  const x=w*rand(),y=h*rand(),a=rand()
  g.fillStyle='rgba(223,231,255,'+(a*.63)+')';g.beginPath();g.arc(x,y,.35+a*.76,0,TAU);g.fill()
 }
 const R=mobile?Math.min(w*.33,(h-335)*.39):Math.min(w*.199,h*.355)
 const x=mobile?w*.5:w*.731,y=mobile?(h-328)*.52:h*.466
 const coord=(a,b)=>[x+R*a,y+R*b]
 const pts=[[-1.33,-.52],[-.82,-.99],[0,0],[.74,-.82],[1.32,-.36],[.97,.61],[.27,1.09],[-.74,.78],[-1.08,.92]].map(([a,b])=>coord(a,b))
 path(g,pts.slice(0,7));path(g,[pts[2],...pts.slice(7)])
 for(let i of [0,1,4,6,8]){glint(g,...pts[i],i===1||i===6?8:4)}
 const a=[0,3,5][slide],turn=slide*.43+mx*.08
 star(g,...pts[3],R*.32,[5,1,3][slide],6,.32-turn)
 star(g,...pts[7],R*.29,[1,5,0][slide],6,-.6+turn)
 star(g,...pts[5],R*.18,[3,0,2][slide],6,-.19)
 star(g,x,y,R,a,6,-.24+turn)
 g.save();g.translate(x,y);g.rotate(-.24+turn);g.globalCompositeOperation='screen'
 halo(g,R*(.14+mx*.33),R*(-.29+my*.3),R*.45,186+hue[a],.6)
 halo(g,-R*.34,R*.11,R*.42,293+hue[a],.52)
 glint(g,R*.15,-R*.3,9);glint(g,-R*.35,R*.12,6);g.restore()
}
function schedule(){cancelAnimationFrame(raf);raf=requestAnimationFrame(hero)}
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)sky.onpointermove=e=>{
 const box=sky.getBoundingClientRect();mx=2*e.offsetX/box.width-1;my=2*e.offsetY/box.height-1;schedule()
}
function cycle(dir){
 slide=(slide+dir+3)%3;$('#number').textContent='0'+(slide+1);$('.line div').style.width=(slide+1)*100/3+'%';hero()
}
$('#prev').onclick=()=>cycle(-1);$('#next').onclick=()=>cycle(1)
let kit=5,sel=0,light=false,lines=false,drag=null
const slots=[[.48,.47],[.19,.34],[.78,.64],[.34,.71],[.71,.28],[.86,.4],[.14,.61]]
const make=i=>({x:slots[i][0],y:slots[i][1],s:[2,1,1,0,0,0,0][i],c:[0,5,1,3,6,2,4][i],n:6,a:i*.71-.18})
let items=Array.from({length:kit},(_,i)=>make(i))
const historyStack=[]
function remember(){historyStack.push(JSON.stringify({items,kit,sel}));if(historyStack.length>40)historyStack.shift()}
const radius=(it,w,h)=>Math.min(w,h)*[.071,.115,.166][it.s]
function position(it,w,h){
 const r=radius(it,w,h)
 it.x=clamp(it.x,(r+4)/w,1-(r+4)/w);it.y=clamp(it.y,(r+62)/h,1-(r+54)/h)
 return [it.x*w,it.y*h,r]
}
function draw(clean=false){
 const [g,w,h]=frame(wall)
 g.fillStyle=light?'#e6dfd7':'#090a19';g.fillRect(0,0,w,h)
 const pos=items.map(it=>position(it,w,h))
 if(lines){
  const seq=pos.slice().sort((a,b)=>a[0]-b[0])
  g.setLineDash([4,5]);path(g,seq);if(light){g.strokeStyle='#40334488';g.stroke()}g.setLineDash([])
 }
 items.forEach((it,i)=>star(g,...pos[i],it.c,it.n,it.a,!light))
 if(!clean&&items[sel]){
  const [x,y,r]=pos[sel]
  g.strokeStyle=light?'#343046':'#efeaffbd';g.lineWidth=1;g.setLineDash([3,4]);g.beginPath();g.arc(x,y,r+6,0,TAU);g.stroke()
 }
}
function group(id,options,fn){
 return options.map((value,i)=>{
  const b=document.createElement('button');b.textContent=value;b.onclick=()=>fn(i);$(id).append(b);return b
 })
}
const kc=group('#kits',kits,i=>{
 remember();kit=kits[i];items.length=Math.min(items.length,kit)
 while(items.length<kit)items.push(make(items.length))
 sel=0;render()
})
function edit(k,v){if(!items[sel])return;remember();items[sel][k]=v;render()}
const sc=group('#sizes',sizes,i=>edit('s',i)),tc=group('#tips',tips,i=>edit('n',tips[i])),cc=group('#colors',colors,i=>edit('c',i))
cc.forEach((b,i)=>{b.title=colors[i];b.setAttribute('aria-label',colors[i]);b.textContent='';b.style.background='linear-gradient(130deg,hsl('+(185+hue[i])+' 96% 73%),hsl('+(245+hue[i])+' 86% 49%) 65%,#191830)'})
function mark(arr,index,disabled=false){arr.forEach((b,i)=>{b.setAttribute('aria-pressed',i===index);b.disabled=disabled})}
function render(){
 const it=items[sel]
 mark(kc,kits.indexOf(kit));mark(sc,it?.s,!it);mark(tc,tips.indexOf(it?.n),!it);mark(cc,it?.c,!it)
 $('#which').textContent=it?'Estrella '+(sel+1)+' de '+items.length:'Muro vacío'
 $('#tone').textContent=it?colors[it.c]:''
 $('#hint').textContent=items.length<kit?'Toca el muro para agregar otra estrella':'Selecciona y arrastra cada estrella'
 $('#light').textContent=light?'Fondo oscuro':'Fondo claro'
 $('#lines').textContent=lines?'Ocultar líneas':'Unir puntos'
 $('#undo').disabled=!historyStack.length
 $('#remove').disabled=!it;$('#save').disabled=!it||!loaded
 draw()
}
$('#light').onclick=()=>{light=!light;render()}
$('#lines').onclick=()=>{lines=!lines;render()}
$('#undo').onclick=()=>{if(historyStack.length){({items,sel,kit}=JSON.parse(historyStack.pop()));render()}}
$('#remove').onclick=()=>{remember();items.splice(sel,1);sel=Math.max(0,sel-1);render()}
$('#mix').onclick=()=>{
 remember()
 const offset=Math.floor(Math.random()*7)
 items=Array.from({length:kit},(_,i)=>({...make(i),x:slots[i][0]+Math.random()*.06-.03,y:slots[i][1]+Math.random()*.08-.04,c:(offset+i*3)%7,a:Math.random()*2}))
 sel=0;render()
}
wall.onpointerdown=e=>{
 if(drag)return
 const w=wall.clientWidth,h=wall.clientHeight
 const hit=items.map((it,i)=>({i,d:Math.hypot(e.offsetX-w*it.x,e.offsetY-h*it.y)/radius(it,w,h)})).sort((a,b)=>a.d-b.d)[0]
 if(hit&&hit.d<=1.08)sel=hit.i
 else if(items.length<kit){
  remember();sel=items.length;items.push({...make(sel),x:e.offsetX/w,y:e.offsetY/h})
 }else{$('#hint').textContent='Kit completo · Quita una estrella o cambia de kit';return}
 wall.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,ox:items[sel].x,oy:items[sel].y};render()
}
wall.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId||!items[sel])return
 if(!drag.moved){remember();drag.moved=true}
 items[sel].x=drag.ox+(e.clientX-drag.x)/wall.clientWidth
 items[sel].y=drag.oy+(e.clientY-drag.y)/wall.clientHeight;draw()
}
wall.onlostpointercapture=()=>{drag=null;render()}
wall.onkeydown=e=>{
 if(e.key==='Enter'){if(items.length)sel=(sel+1)%items.length;else $('#mix').click();render();return}
 if(!items.length||!e.key.startsWith('Arrow'))return
 e.preventDefault();remember();const it=items[sel]
 it.x+=.02*((e.key==='ArrowRight')-(e.key==='ArrowLeft'));it.y+=.02*((e.key==='ArrowDown')-(e.key==='ArrowUp'));render()
}
$('#save').onclick=()=>{
 draw(true);const a=document.createElement('a');a.href=wall.toDataURL();a.download='Constelations.png';a.click();draw()
}
const dialog=$('dialog'),video=$('dialog video')
const films=group('#films',['Muro completo','Reflejos','Piezas'],showFilm)
function showFilm(i){
 mark(films,i);const name=[38,39,48][i];video.poster=name+'.webp';video.src=name+'.mp4';video.play().catch(()=>{})
}
document.querySelectorAll('.play').forEach(b=>b.onclick=()=>{dialog.showModal();showFilm(0)})
$('#close').onclick=()=>dialog.close();dialog.onclose=()=>video.pause()
$('#shops').onclick=()=>{$('#menu').hidden=!$('#menu').hidden;$('#shops').setAttribute('aria-expanded',!$('#menu').hidden)}
document.addEventListener('click',e=>{if(!e.target.closest('header'))$('#menu').hidden=true})
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('#menu').hidden=true})
photo.onload=()=>{loaded=true;hero();render()}
photo.src='estrella.webp'
window.onresize=()=>{schedule();draw()}
render()
if(!matchMedia('(prefers-reduced-motion: reduce)').matches) $('.clip').play().catch(()=>{})
