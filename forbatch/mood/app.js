const $ = selector => document.querySelector(selector)
const names = ['Chico','Mediano','Grande','Plato']
const colors = ['Terracota','Coral','Rosa polvo','Mostaza','Salvia','Azul','Arena','Nogal']
const palette = ['#d3542b','#db5c4b','#e8a598','#d89927','#729b79','#3a56a8','#d8c7a8','#5c3a21']
const sets = [
  ['Sol de patio',6,[6,1,0,5],[1,0,0,0],'flores amarillas'],
  ['Eucalipto',5,[2,3,4,6],[1,0,0,1],'ramas de eucalipto'],
  ['Bugambilia',3,[5,3,0,4],[0,1,0,0],'flores moradas'],
  ['Trigal',0,[4,6,2,4],[0,1,0,0],'espigas secas']
]
let current=1,active=0,design={tones:[3,0,4,5],ribs:[0,1,0,0]}
let collection=[]
try {collection=JSON.parse(localStorage.getItem('mood.v1')||'[]')}catch{}
const button=(title,fn,parent)=>{
  const node=document.createElement('button')
  node.textContent=title
  node.onclick=fn
  parent.append(node)
  return node
}
function show(index){
  current=(index+sets.length)%sets.length
  const [name,id,,,plant]=sets[current]
  $('#cover').src='img/'+id+'.jpg'
  $('#cover').alt='Florero con '+plant
  $('#use').textContent=name
}
function apply(data){
  design=structuredClone(data)
  active=0
  update()
  $('#crear').scrollIntoView()
}
function use(i){
  const [,,tones,ribs]=sets[i]
  apply({tones,ribs})
}
sets.forEach(([name,id],i)=>{
  const card=button(name,()=>use(i),$('.cards'))
  const img=new Image()
  img.src='img/'+id+'.jpg'
  img.alt=''
  card.prepend(img)
})
$('#prev').onclick=()=>show(current-1)
$('#next').onclick=()=>show(current+1)
$('#use').onclick=()=>use(current)
$('#menu').onclick=()=>$('#menu').setAttribute('aria-expanded',$('nav').classList.toggle('open'))
$('nav').onclick=()=>{ $('nav').classList.remove('open'); $('#menu').setAttribute('aria-expanded','false') }
const canvas=$('.studio canvas'),ctx=canvas.getContext('2d')
let separation=0,animation,radial=true
const layers=[]
const atlas=[]
const references=['cad0','cad1','cad2','cad3','cad4','cad5','cad6']
const ready=Promise.all(references.map((file,i)=>new Promise((resolve,reject)=>{
  const image=new Image()
  image.onload=()=>{
    const sheet=document.createElement('canvas')
    sheet.width=800
    sheet.height=700
    const brush=sheet.getContext('2d')
    brush.drawImage(image,0,0)
    brush.globalCompositeOperation='source-atop'
    brush.filter='blur(1.35px)'
    brush.globalAlpha=.84
    brush.drawImage(image,0,0)
    atlas[i]=brush.getImageData(0,0,800,700)
    resolve()
  }
  image.onerror=reject
  image.src='img/'+file+'.png'
})))
const cache=new Map()
function glazed(model,tone){
  const key=model+':'+tone
  if(cache.has(key))return cache.get(key)
  const tile=document.createElement('canvas')
  tile.width=800
  tile.height=700
  const brush=tile.getContext('2d')
  const frame=brush.createImageData(800,700)
  const rgb=palette[tone].slice(1).match(/../g).map(c=>parseInt(c,16))
  const source=atlas[model].data
  const profile=[63.47,46.97,63.47,90.97,17.7,46.97,90.97][model]
  const radius=model===4?332:362
  const fluted=[0,5,6].includes(model)
  const shine=new Float32Array(800)
  for(let x=0;x<800;x++){
    const u=(x-400)/radius
    const facet=fluted?Math.sin(34*Math.asin(Math.min(1,Math.max(-1,u))))*.18:0
    const strip=(mid,width)=>Math.exp(-(((u+facet-mid)/width)**2))
    shine[x]=.22*strip(-.55,.058)+.08*strip(-.43,.023)+.11*strip(.81,.048)+.05*strip(-.52,.27)
  }
  for(let j=0;j<source.length;j+=4){
    if(!source[j+3])continue
    const x=j/4%800
    const y=Math.floor(j/3200)
    const u=(x-400)/radius
    const arc=Math.sqrt(Math.max(0,1-u*u))
    const top=origin-profile*5*projection+radius*.225*arc
    const depth=(y-top)/(profile*5*projection)
    const wall=depth>0&&depth<1
    const highlight=wall?shine[x]*Math.exp(-(((depth-.28)/.52)**2)):0
    const falloff=wall?1-.13*depth:0.83
    const shade=Math.pow(source[j]/163,1.8)*falloff
    const gloss=Math.min(.8,highlight+Math.max(0,shade-1)*.32)
    for(let k=0;k<3;k++){
      const clay=rgb[k]*shade+Math.max(0,shade-.58)*13
      frame.data[j+k]=clay*(1-gloss)+[255,249,234][k]*gloss
    }
    frame.data[j+3]=source[j+3]
  }
  brush.putImageData(frame,0,0)
  if(cache.size>=12)cache.delete(cache.keys().next().value)
  cache.set(key,tile)
  return tile
}
function paint(){
  if(atlas.filter(Boolean).length!==7)return
  const [small,medium,large]=design.ribs
  const models=[small?5:1,medium?0:2,large?6:3,4]
  models.forEach((model,i)=>{
    layers[i]={model,tile:glazed(model,design.tones[i])}
  })
  drawStack()
}
ready.then(paint).catch(()=>$('.studio small').textContent='Vuelve a cargar la página para ver las piezas.')
names.forEach((name,i)=>button(name,()=>{active=i;update()},$('#tabs')))
palette.forEach((color,i)=>{
  const sw=button('',()=>{design.tones[active]=i;update()},$('#colors'))
  sw.className='swatch'
  sw.style.setProperty('--color',color)
  sw.title=colors[i]
  sw.setAttribute('aria-label',colors[i])
})
const finish=$('#finish')
Array.from(finish.children).forEach((node,i)=>node.onclick=()=>{design.ribs[active]=i;update()})
function update(){
  finish.style.display=active===3?'none':'flex'
  $('#plateNote').hidden=active!==3
  $('#finish').style.setProperty('--glaze',palette[design.tones[active]])
  drawPrint()
  for(const [row,chosen] of [[$('#tabs'),active],[$('#colors'),design.tones[active]],[finish,design.ribs[active]]]){
    Array.from(row.children).forEach((n,i)=>n.setAttribute('aria-pressed',chosen===i))
  }
  $('#choice').textContent=(active===3?'Plato':'Aro '+names[active].toLowerCase())+' · '+colors[design.tones[active]]
  canvas.setAttribute('aria-label',describe(design))
  $('#keep').textContent='Guardar diseño'
  paint()
}
function describe(item){
  return item.tones.map((t,i)=>(i===3?'Plato '+colors[t]:colors[t]+(item.ribs[i]?' acanalado':' liso'))).join(', ')
}
$('#random').onclick=()=>{
  design.tones=names.map(()=>Math.floor(Math.random()*8))
  design.ribs=names.map((_,i)=>i===3?0:Math.round(Math.random()))
  update()
}
const dialog=$('dialog'),content=$('#content')
function save(){
  try{localStorage.setItem('mood.v1',JSON.stringify(collection));return true}catch{return false}
}
$('#keep').onclick=()=>{
  if(!collection.some(d=>describe(d)===describe(design)))collection.unshift(structuredClone(design))
  $('#keep').textContent=save()?'Guardado ♥':'Guardado en esta sesión'
}
function saved(){
  content.innerHTML='<h2>Mis diseños</h2>'
  if(!collection.length)content.innerHTML+='<p>Arma tu primer florero y elige “Guardar diseño”.</p>'
  collection.forEach((d,i)=>{
    const p=document.createElement('p')
    p.textContent=describe(d)
    content.append(p)
    button('Abrir',()=>{dialog.close();apply(d)},content)
    button('Eliminar',()=>{collection.splice(i,1);save();saved()},content)
  })
  button('Volver al configurador',()=>{dialog.close();$('#crear').scrollIntoView()},content)
  dialog.showModal()
}
$('#saved').onclick=saved
document.querySelectorAll('.gallery button').forEach(node=>{
  node.onclick=()=>{
    const image=node.querySelector('img').cloneNode()
    image.style.width='100%'
    content.replaceChildren(image)
    dialog.showModal()
  }
})

// Orthographic projection shared by the seven renders, in millimeters.
const projection=Math.cos(13*Math.PI/180)
const origin=350+45*5*projection
const heights=[46.97,63.47,90.97,17.7]
const lip=8.47
function drawStack(){
  if(!layers.length)return
  const gap=51*separation
  const bottoms=[0,0,8+gap,0]
  for(let i=1;i>=0;i--)bottoms[i]=bottoms[i+1]+heights[i+1]-lip+gap
  const scale=784/(projection*(bottoms[0]+heights[0])+33)
  const floor=450+projection*(bottoms[0]+heights[0])*scale/2
  ctx.clearRect(0,0,900,900)
  ctx.save()
  ctx.filter='blur(16px)'
  ctx.fillStyle='#532d1e4a'
  ctx.beginPath()
  ctx.ellipse(465,floor+10,64*scale,14*scale,0,0,Math.PI*2)
  ctx.fill()
  ctx.restore()
  for(let i=3;i>=0;i--){
    const layer=layers[i]
    layer.x=450-80*scale
    layer.y=floor-bottoms[i]*scale*projection-origin*scale/5
    layer.factor=scale/5
    ctx.save()
    // Hide the seated portion behind the front rim of the piece below.
    layer.clip=null
    if(i<3 && gap<lip){
      const radius=72.4*scale
      const seam=floor-(bottoms[i+1]+heights[i+1]-(i===2?1.4:0))*scale*projection
      layer.clip={radius,seam}
      ctx.beginPath()
      ctx.moveTo(0,0);ctx.lineTo(900,0);ctx.lineTo(900,seam)
      ctx.ellipse(450,seam,radius,radius*Math.sin(13*Math.PI/180),0,0,Math.PI)
      ctx.lineTo(0,seam);ctx.closePath();ctx.clip()
    }
    ctx.drawImage(layer.tile,layer.x,layer.y,160*scale,140*scale)
    ctx.restore()
  }
  const plate=active===3
  const y=floor-(bottoms[active]+heights[active]/2)*scale*projection+(plate?13*scale:0)
  const x=450+scale*(plate?32:73)
  ctx.strokeStyle='#4e3828'
  ctx.lineWidth=2
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(813,y);ctx.stroke()
  ctx.fillStyle='#fffaf2'
  ctx.beginPath();ctx.arc(821,y,8,0,Math.PI*2);ctx.fill();ctx.stroke()
}
function separate(goal){
  cancelAnimationFrame(animation)
  $('#apart').setAttribute('aria-pressed',!!goal)
  $('#together').setAttribute('aria-pressed',!goal)
  const start=performance.now(),from=separation
  function tick(now){
    const t=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,(now-start)/430)
    separation=from+(goal-from)*(1-(1-t)**3)
    drawStack()
    if(t<1)animation=requestAnimationFrame(tick)
  }
  animation=requestAnimationFrame(tick)
}
$('#apart').onclick=()=>separate(1)
$('#together').onclick=()=>separate(0)
canvas.onclick=e=>{
  const rect=canvas.getBoundingClientRect()
  const x=(e.clientX-rect.left)*900/rect.width,y=(e.clientY-rect.top)*900/rect.height
  for(let i=0;i<4;i++){
    const layer=layers[i]
    if(!layer)continue
    if(layer.clip){
      const {radius,seam}=layer.clip
      const arc=Math.sqrt(Math.max(0,radius**2-(x-450)**2))
      if(y>seam+arc*Math.sin(13*Math.PI/180))continue
    }
    const u=Math.floor((x-layer.x)/layer.factor)
    const v=Math.floor((y-layer.y)/layer.factor)
    const selected=u>=0&&v>=0&&u<800&&v<700&&atlas[layer.model].data[(v*800+u)*4+3]>100
    if(selected){active=i;update();break}
  }
}
const printCanvas=$('#print'),pen=printCanvas.getContext('2d')
function drawPrint(){
  pen.fillStyle='#fcf3df'
  pen.fillRect(0,0,1200,1200)
  pen.globalCompositeOperation='multiply'
  // Match the first ö in img/mood.svg. Only position, uniform scale and ink vary.
  function ring(x,y,scale,i){
    if(x<160*scale || x>1200-160*scale || y<208*scale || y>1200-208*scale)return
    pen.save()
    pen.translate(x,y)
    pen.scale(scale,scale)
    pen.translate(-999,-618)
    pen.strokeStyle=pen.fillStyle=palette[design.tones[i%4]]
    pen.lineWidth=66
    pen.beginPath()
    pen.arc(999,666,127,0,2*Math.PI)
    pen.stroke()
    for(const center of [952,1048]){
      pen.beginPath()
      pen.arc(center,442,32,0,2*Math.PI)
      pen.fill()
    }
    pen.restore()
  }
  if(radial){
    for(let row=1;row<=5;row++){
      const count=row*6
      for(let i=0;i<count;i++){
        const a=(i+row*.35)*2*Math.PI/count
        ring(600+row*138*Math.sin(a),600-row*138*Math.cos(a),.25,row+i)
      }
    }
    ring(600,600,.34,0)
  }else{
    for(let y=0;y<6;y++)for(let x=0;x<7;x++){
      ring(90+x*170,y*200+100,.42,x+2*y)
    }
  }
  pen.globalCompositeOperation='source-over'
}
$('#motif').onclick=()=>{radial=!radial;drawPrint()}
$('#download').onclick=e=>{e.currentTarget.href=printCanvas.toDataURL('image/png')}
update()
