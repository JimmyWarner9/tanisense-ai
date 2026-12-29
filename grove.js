// One instanced banana crown per plant. The visible status rings come only from saved visits.
;(()=>{
const T=THREE,host=el('farmScene')
let renderer,scene,camera,sun,sky,crowns,trunks,rings,shadows,halo,sunDisc
let places=[],dates=[],cursor=0,angle=.58,pitch=.62,distance=24,wanted=24,target=new T.Vector3(),aim=new T.Vector3()
let size=18,flight=0,raf=0,last=0,drag,failed=false,previousStep=-1,wind={value:0}
const pinned=()=>el('layout').value==='pins'
let highlight,leafPlant=-1
for(let n=1;n<=10;n++)el('leafPick').add(new Option(n,n-1))
function selectBlade(k){
  const pick=el('leafPick')
  if(leafPlant!==selected||crowns?.instanceMatrix.array[k*16+5]<.1)pick.value=''
  leafPlant=selected
  if(!highlight)return
  highlight.visible=pick.value!==''
  el('leafPickInfo').textContent=highlight.visible?names[selected]+' · '+tr('Daun ilustrasi |Illustrated leaf ')+(+pick.value+1):''
  if(!highlight.visible)return
  crowns.getMatrixAt(k,highlight.matrix)
  highlight.matrixWorldNeedsUpdate=true
  highlight.geometry.setDrawRange(+pick.value*84,84)
}
el('leafPick').onchange=()=>{
  const k=places.findIndex(p=>p.i===selected)
  if(k<0||!highlight)return
  selectBlade(k)
  if(highlight.visible){
    flight=0;wanted=4.6;pitch=1.1
    aim.set(places[k].x,1.5,places[k].z)
  }
  wake()
}
function crown(){
  const positions=[],colors=[],indices=[],uv=[]
  for(let j=0;j<10;j++){
    const offset=positions.length/3,theta=j*2.4,stretch=1.15-.035*j
    const col=new T.Color(['#388647','#60a746','#a3c645','#419045','#76be4d'][j%5])
    for(let k=0;k<=14;k++){
      const t=k/14,r=stretch*t
      const y=.04+Math.sin(t*Math.PI*.91)*.39+t*(j*.12-.45)
      const width=Math.pow(Math.sin(Math.PI*t),.68)*.185*(k===0?.1:1)
      for(let edge=-1;edge<=1;edge++){
        const w=width*edge*((j*3+k+edge)%8===0?.48:1)
        positions.push(Math.cos(theta)*r-Math.sin(theta)*w,y-Math.abs(w)*.54,Math.sin(theta)*r+Math.cos(theta)*w)
        uv.push((edge+1)/2,t)
        const shade=edge===0?1.25:edge===1?.9:.68
        colors.push(col.r*shade,col.g*shade,col.b*shade)
      }
      if(k<14)for(let x=0;x<2;x++){
        const a=offset+k*3+x
        indices.push(a,a+1,a+3,a+1,a+4,a+3)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices);g.computeVertexNormals()
  return g
}
function setup(){
  renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})
  host.append(renderer.domElement)
  scene=new T.Scene();camera=new T.PerspectiveCamera(44,1,.07,550)
  sky=new T.HemisphereLight(0xfffce8,0x63815e,1.7)
  sun=new T.DirectionalLight(0xffdfaa,2.15);sun.position.set(12,16,-8)
  scene.add(sky,sun)
  function mesh(g,c,x,y,z){
    const m=new T.Mesh(g,new T.MeshLambertMaterial({color:c,flatShading:true}))
    m.position.set(x,y,z);scene.add(m);return m
  }
  mesh(new T.CylinderGeometry(32,33,1,64),0x789547,0,-.51,0)
  mesh(new T.CylinderGeometry(33,35,2,64),0x785332,0,-2,0)
  mesh(new T.CircleGeometry(210,80),0x355f43,0,-2.8,0).rotation.x=-Math.PI/2
  // Stylized scenery provides orientation only. It is not survey data.
  const scenery=new T.Group();scene.add(scenery)
  function block(w,h,d,color,x,y,z,tilt=0){
    const box=mesh(new T.BoxGeometry(w,h,d),color,x,y,z)
    box.rotation.z=tilt
    scenery.add(box)
    return box
  }
  for(let row=0;row<14;row++){
    const depth=(row-6.5)*2.05
    block(39,.025,1.46,row%2?0x4e7a38:0x608544,0,.003,depth)
  }
  block(44,.02,1.6,0xd4b06b,0,.015,15.3)
  block(1.4,.02,34,0xc39a59,-20,.015,-1)
  for(const side of [-1,1]){
    for(let j=-10;j<=10;j++)block(.14,1.05,.14,0xc49757,j*2,.5,side*17)
    block(40,.14,.12,0xb88448,0,.68,17*side)
  }
  const pond=mesh(new T.CircleGeometry(1,32),0x449ba0,9,.04,21)
  pond.rotation.x=-Math.PI/2;pond.scale.set(7,3.3,1);scenery.add(pond)
  const shore=mesh(new T.CircleGeometry(1,32),0xdaba75,9,.03,21)
  shore.rotation.x=-Math.PI/2;shore.scale.set(7.5,3.8,1);scenery.add(shore)
  block(4,2.8,5,0xf6d08d,-10,1.4,20.5)
  for(const side of [-1,1]){
    block(2.85,.23,6,0xbc5536,-10+side*1.17,3.16,20.5,-side*.46)
    block(.08,.95,1,0xffe194,-7.97,1.55,20.5+side*1.35)
  }
  block(1.25,2.1,.1,0x644831,-10,1.05,23)
  const trees=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshLambertMaterial({flatShading:true}),120)
  const shrub=new T.Object3D()
  for(let i=0;i<120;i++){
    const a=i*2.39996,r=27+3*Math.sin(i*4.29)
    shrub.position.set(r*Math.cos(a),.38,r*Math.sin(a))
    shrub.scale.set(1.5,1.5+Math.sin(i*7.5),1.7)
    shrub.rotation.y=a;shrub.updateMatrix()
    trees.setMatrixAt(i,shrub.matrix);trees.setColorAt(i,new T.Color([0x427537,0x76a647,0x205342][i%3]))
  }
  scenery.add(trees)
  host.setScenery=on=>scenery.visible=on
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16
    const hill=mesh(new T.IcosahedronGeometry(1,1),i%2?0x3c694f:0x56744d,Math.cos(a)*69,-4,Math.sin(a)*69)
    hill.scale.set(17,7+9*Math.sin(i*22.3)**2,17)
  }
  sunDisc=new T.Mesh(new T.SphereGeometry(5,24,12),new T.MeshBasicMaterial({color:0xffe4aa,fog:false}))
  sunDisc.position.set(-60,21,-90);scene.add(sunDisc)
  function batch(g,m){
    const b=new T.InstancedMesh(g,m,names.length)
    b.frustumCulled=false;scene.add(b);return b
  }
  const sheet=document.createElement('canvas')
  sheet.width=128;sheet.height=512
  const pen=sheet.getContext('2d')
  pen.fillStyle='#eeeedd';pen.fillRect(0,0,128,512)
  for(let j=0;j<64;j++){
    pen.strokeStyle=j%3?'#c4d6ba':'#abbf9e'
    pen.beginPath();pen.moveTo(0,j*8+24);pen.lineTo(64,j*8);pen.lineTo(128,j*8+24);pen.stroke()
  }
  pen.fillStyle='#fffbb6';pen.fillRect(62,0,4,512)
  const mat=new T.MeshLambertMaterial({map:new T.CanvasTexture(sheet),vertexColors:true,side:T.DoubleSide})
  mat.onBeforeCompile=shader=>{
    shader.uniforms.windTime=wind
    shader.vertexShader='uniform float windTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      'vec3 transformed=position; transformed.x+=0.08*length(position.xz)*sin(windTime*1.4+instanceMatrix[3].x*.44+position.z);')
  }
  crowns=batch(crown(),mat)
  highlight=new T.Mesh(crowns.geometry.clone(),new T.MeshBasicMaterial({color:0xffc348,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-4}))
  highlight.visible=false;highlight.matrixAutoUpdate=false;scene.add(highlight)
  trunks=batch(new T.CylinderGeometry(.085,.14,1,8),new T.MeshLambertMaterial({color:0x9a973e}))
  shadows=batch(new T.CircleGeometry(1,18),new T.MeshBasicMaterial({color:0x122c1b,transparent:true,opacity:.31,depthWrite:false}))
  rings=batch(new T.RingGeometry(.71,.86,32),new T.MeshBasicMaterial({side:T.DoubleSide}))
  rings.userData.circle=rings.geometry;rings.userData.disc=new T.CircleGeometry(.88,32)
  halo=new T.Mesh(new T.TorusGeometry(.31,.062,10,32),new T.MeshBasicMaterial({color:0xe6ff70,depthTest:false}))
  halo.renderOrder=5;scene.add(halo)
  addAtmosphere()
  new ResizeObserver(resize).observe(host)
  resize()
}
function resize(){
  if(!renderer||!host.clientWidth||!host.clientHeight)return
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,document.body.classList.contains('eco')?1:1.65))
  renderer.setSize(host.clientWidth,host.clientHeight)
  camera.aspect=host.clientWidth/host.clientHeight;camera.updateProjectionMatrix();wake()
}
function arrange(){
  host.setScenery?.(!pinned()&&names.length>90)
  const ids=names.map((_,i)=>i).filter(i=>!pinned()||geo.pins[i])
  const cols=Math.ceil(Math.sqrt(ids.length*1.3)),rows=Math.ceil(ids.length/cols)
  const origin=geo.pins[ids[0]]
  const raw=ids.map((i,k)=>pinned()?[(geo.pins[i][1]-origin[1])*Math.cos(origin[0]*Math.PI/180),origin[0]-geo.pins[i][0]]:[k%cols,Math.floor(k/cols)])
  const xy=([lat,lng])=>[(lng-origin[1])*Math.cos(origin[0]*Math.PI/180),origin[0]-lat]
  const extent=pinned()?raw.concat(geo.boundary.map(xy)):raw
  const bounds=[0,1].map(j=>{const v=extent.map(p=>p[j]);return [Math.min(...v),Math.max(...v)]})
  const span=Math.max(...bounds.map(([a,b])=>b-a))
  size=Math.min(34,Math.max(6,cols*2.1))
  if(!pinned())for(const p of Object.values(positions))size=Math.max(size,Math.abs(p.x)*2+3,Math.abs(p.z)*2+3)
  const scale=pinned()?size/(span||1):2.05
  places=raw.map(([x,z],k)=>({x:(x-(bounds[0][0]+bounds[0][1])/2)*scale,z:(z-(bounds[1][0]+bounds[1][1])/2)*scale,i:ids[k]}))
  project=point=>{const [x,z]=xy(point);return {x:(x-(bounds[0][0]+bounds[0][1])/2)*scale,z:(z-(bounds[1][0]+bounds[1][1])/2)*scale}}
  if(!pinned())for(const p of places)if(positions[p.i])Object.assign(p,positions[p.i])
  el('tree').replaceChildren(...ids.map(i=>new Option(names[i]+' '+(profiles[i]?.name||''),i)))
  const zones=[...new Set(ids.map(i=>profiles[i]?.zone).filter(Boolean))]
  el('zoneFocus').replaceChildren(new Option(tr('Semua zon|All zones'),''),...zones.map(z=>new Option(z,z)))
  el('zoneFocus').hidden=!zones.length
  if(!ids.includes(selected))choose(ids[0])
  dates=[...new Set(ids.flatMap(i=>visits[i].map(v=>v.time)))].sort((a,b)=>a-b)
  cursor=Math.max(0,dates.length-1)
  Object.assign(el('timeTravel'),{max:cursor,value:cursor,disabled:dates.length<2})
  const chart=el('bars');chart.replaceChildren()
  const daily=new Map()
  ids.forEach(i=>visits[i].forEach(v=>{
    const key=date(v.time,{dateStyle:'medium'})
    const group=daily.get(key)||{count:0,time:0}
    group.count++;group.time=Math.max(group.time,v.time);daily.set(key,group)
  }))
  const days=[...daily].sort((a,b)=>a[1].time-b[1].time).slice(-30)
  const peak=Math.max(1,...days.map(d=>d[1].count))
  for(const [day,g] of days){
    const b=document.createElement('button')
    b.title=day+' · '+g.count+tr(' lawatan| visits');b.setAttribute('aria-label',b.title)
    b.style.setProperty('--height',g.count/peak*100+'%')
    b.onclick=()=>{el('timeTravel').value=dates.indexOf(g.time);timeline()}
    chart.append(b)
  }
  chart.hidden=!days.length
  stopReplay();setupRecords();styleView()
}
function updateTrees(){
  const cutoff=dates[cursor],counts=[0,0,0]
  let recorded=0,newFlags=0
  const o=new T.Object3D()
  function set(b,k,x,y,z,w,h,d,rot=0,turn=0){
    if(!b)return
    o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rot,turn,0);o.updateMatrix()
    b.setMatrixAt(k,o.matrix)
  }
  places.forEach(({x,z,i},k)=>{
    const v=visits[i].find(v=>v.time<=cutoff),status=v?.status
    if(v)counts[status]++
    if(v&&date(v.time,{dateStyle:'short'})===date(cutoff,{dateStyle:'short'})){
      recorded++
      if(status===1)newFlags++
    }
    const h=1.2+.42*Math.sin(34*i)**2
    const visible=!isolate||i===selected
    const radius=!visible?0:status===2?.01:1
    bunch(k,{x,z},h,visible&&status!==2&&i%3===0)
    set(trunks,k,x,h/2,z,radius,h*radius,radius)
    set(crowns,k,x,h,z,radius,radius,radius,0,i*1.37)
    set(shadows,k,x-.21,.015,z,1.05*radius,.74*radius,1,-Math.PI/2)
    const heat=view==='heat'||view==='route'||ghost
    const r=visible&&(v||heat)?1:0
    set(rings,k,x,.055,z,r,r,1,-Math.PI/2)
    rings?.setColorAt(k,new T.Color(palette[status??3]))
    if(i===selected){
      selectBlade(k)
      halo?.position.set(x,status===2?.5:h+1.13,z)
      el('treeInfo').textContent=[names[i],profiles[i]?.name,profiles[i]?.zone,v?tr(labels[status])+' · '+date(v.time):tr('Tiada rekod|No visit recorded'),v?.note].filter(Boolean).join(' · ')
    }
  })
  for(const b of [crowns,trunks,rings,shadows])if(b){b.count=places.length;b.instanceMatrix.needsUpdate=true;b.boundingSphere=null}
  if(rings){
    rings.instanceColor.needsUpdate=true
    rings.geometry=view==='heat'||view==='route'||ghost?rings.userData.disc:rings.userData.circle
    fruit.count=places.length*12;fruit.instanceMatrix.needsUpdate=true
  }
  syncPanel();drawSplit();syncTime()
  el('tree').value=selected
  el('moment').textContent=cutoff?date(cutoff):tr('Simpan lawatan pertama|Save a first visit')
  el('timeStats').textContent=(cutoff?recorded+tr(' pokok dilawati hari itu · | plants visited that day · ')+newFlags+tr(' ditanda · | flagged · '):'')+labels.map((v,i)=>tr(v)+' '+counts[i]).join(' · ')+' · '+tr('Tiada rekod |Unrecorded ')+(places.length-counts.reduce((a,b)=>a+b))
  wake()
}
function timeline(){const next=+el('timeTravel').value;stopReplay();if(view!=='history')changeView('history');cursor=next;el('timeTravel').value=next;updateTrees()}
function overview(){flight=0;aim.set(0,.6,0);pitch=.83;angle=.58;wanted=Math.min(116,size*1.82/Math.min(1,camera?.aspect||1));wake()}
function focus(i){
  const point=places.find(p=>p.i===i)
  if(!point)return
  endFlight()
  walking=false;el('walkPad').hidden=true;pressed('walk',false)
  flight=0;choose(i);aim.set(point.x,1,point.z);wanted=6.8;pitch=.45;updateTrees()
}
function wake(){
  if(!raf&&renderer&&currentPage()==='twin'&&!document.hidden)raf=requestAnimationFrame(frame)
}
function frame(t){
  raf=0
  if(currentPage()!=='twin'||document.hidden)return
  const eco=document.body.classList.contains('eco'),still=paused||eco
  if(!still&&t-last<32){wake();return}
  last=t
  if(still&&flight){flight=0;if(view==='flight')changeView('explore')}
  if(flight){
    const s=Math.min(1,(t-flight)/11000)
    angle=.3+s*2.5;pitch=.23+.55*s;wanted=size*(.84+.99*s);aim.set(0,1,0)
    if(s>=1){flight=0;if(view==='flight')changeView('explore')}
  }
  target.lerp(aim,still?1:.16);distance+=(wanted-distance)*(still?1:.16)
  camera.position.set(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle)*Math.cos(pitch)).multiplyScalar(distance).add(target)
  camera.lookAt(target);halo.quaternion.copy(camera.quaternion);halo.scale.setScalar(Math.max(1,distance/24))
  halo.visible=!walking&&!isolate&&distance>5&&view!=='route'
  for(const marker of numbers)marker.scale.setScalar(Math.max(.26,Math.min(2.3,distance*.043)))
  if(walking){
    camera.position.copy(aim)
    camera.lookAt(aim.x-Math.sin(angle)*Math.cos(pitch),aim.y-Math.sin(pitch),aim.z-Math.cos(angle)*Math.cos(pitch))
  }
  if(!still){
    wind.value=t/1000;clouds.rotation.y=t*.000025
    rainfall.position.y=-(t*.012%14)
  }
  renderer.render(scene,camera)
  if(!still)wake()
}
function lighting(){
  if(!sun)return
  phase=el('skyMode').value==='auto'?document.body.dataset.sky:el('skyMode').value
  const night=phase==='night',rain=phase==='rain'
  rainfall.visible=rain;clouds.visible=!night
  scene.background=new T.Color(night?0x102b46:rain?0x859fad:phase==='evening'?0xffb77e:0x98d9f7)
  sun.position.set(12,phase==='evening'?5:16,-8)
  sunDisc.position.y=phase==='evening'?9:21
  sky.intensity=night?1.15:rain?1.45:1.8
  sun.intensity=night?1.12:rain?.9:2.1
  sun.color.set(night?0xc4dbff:phase==='evening'?0xffad6f:0xffdfaa)
  sunDisc.visible=!rain
  sunDisc.material.color.set(night?0xd6efff:0xffdb94)
  scene.fog=new T.FogExp2(night?0x18394a:rain?0x64847b:0xcddab2,night?.011:.008)
  wake()
}
el('tree').onchange=e=>focus(+e.target.value)
el('zoneFocus').onchange=e=>{
  const zone=e.target.value
  changeView('explore')
  if(!zone)return
  const points=places.filter(p=>profiles[p.i]?.zone===zone)
  if(!points.length)return
  flight=0;pitch=.8
  aim.set(points.reduce((s,p)=>s+p.x,0)/points.length,1,points.reduce((s,p)=>s+p.z,0)/points.length)
  wanted=Math.max(7,Math.max(...points.map(p=>Math.hypot(p.x-aim.x,p.z-aim.z)))*3.2/Math.min(1,camera?.aspect||1))
  choose(points[0].i);updateTrees()
}
el('layout').onchange=()=>{moving=false;arrange();changeView('explore')}
el('timeTravel').oninput=timeline
el('overview').onclick=()=>{el('zoneFocus').value='';ghost=false;changeView('explore')}
function endFlight(){
  flight=0
  if(view==='flight'){view='explore';styleView()}
}
el('near').onclick=()=>{endFlight();wanted=Math.max(3,wanted*.7);wake()}
el('far').onclick=()=>{endFlight();wanted=Math.min(120,wanted*1.4);wake()}
el('fly').onclick=()=>{
  if(paused||document.body.classList.contains('eco')){toast(tr('Aktifkan gerakan dahulu.|Enable motion and turn off battery saver first.'));return}
  changeView('flight');flight=performance.now();wake()
}
host.onpointerdown=e=>{if(!renderer)return;host.setPointerCapture(e.pointerId);endFlight();drag={x:e.clientX,y:e.clientY,angle,pitch}
  if(moving){
    const hit=rayFor(e).intersectObjects([trunks,crowns],false)[0]
    if(hit){drag.item=places[hit.instanceId];drag.start={...drag.item}}
  }
}
host.onpointermove=e=>{
  if(!drag)return
  if(drag.item){
    const point=rayFor(e).ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3())
    if(point){drag.item.x=T.MathUtils.clamp(point.x,-20,20);drag.item.z=T.MathUtils.clamp(point.z,-16,16);updateTrees()}
    return
  }
  angle=drag.angle-(e.clientX-drag.x)*.008
  pitch=Math.max(walking?-1.25:.12,Math.min(1.5,drag.pitch+(e.clientY-drag.y)*.006))
  wake()
}
host.onpointercancel=()=>{if(drag?.item){Object.assign(drag.item,drag.start);updateTrees()}drag=null}
host.onpointerup=e=>{
  const start=drag;drag=null
  if(start?.item){
    const {i,x,z}=start.item
    positions[i]={x,z}
    try{localStorage.setItem(prefix+'illustration',JSON.stringify(positions))}
    catch{toast(tr('Tidak disimpan|Position not saved'))}
    choose(i);updateTrees();return
  }
  if(moving||walking)return
  if(!start||Math.hypot(start.x-e.clientX,start.y-e.clientY)>6)return
  const marker=rayFor(e).intersectObjects(numbers,false)[0]
  if(marker){focus(marker.object.userData.index);return}
  const rect=host.getBoundingClientRect(),ray=new T.Raycaster()
  ray.setFromCamera(new T.Vector2(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height),camera)
  const hit=ray.intersectObjects(view==='heat'||view==='route'||ghost?[rings]:[trunks,crowns,rings],false)[0]
  if(hit){
    focus(places[hit.instanceId].i)
    el('leafPick').value=hit.object===crowns?String(Math.floor(hit.faceIndex/28)):''
    el('leafPick').onchange()
  }
}
// View controls share the farm's active plant and visit cursor.
let view='explore',walking=false,isolate=false,moving=false,ghost=false,playback
let fruit,clouds,rainfall,routeLine,border,ground,project,routeStops=[],phase='day'
const numbers=[]
const positions=JSON.parse(localStorage.getItem(prefix+'illustration')||'{}')
const palette=['#63e997','#ffb637','#ff695c','#879fa9']
const statusAt=(i,t)=>visits[i].find(v=>v.time<=t)
function addAtmosphere(){
 const banana=new T.SphereGeometry(1,7,10),vertices=banana.attributes.position
 for(let j=0;j<vertices.count;j++){
   const u=vertices.getY(j)
   vertices.setXYZ(j,.115*(1+u),.12*u*u+.046*u+.035*vertices.getX(j)-.06,.036*vertices.getZ(j))
 }
 banana.computeVertexNormals()
 fruit=new T.InstancedMesh(banana,new T.MeshLambertMaterial({color:0xc5d842}),names.length*12)
 fruit.frustumCulled=false;scene.add(fruit)
 clouds=new T.InstancedMesh(new T.SphereGeometry(1,10,7),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.42,depthWrite:false}),30)
 const o=new T.Object3D()
 for(let i=0;i<30;i++){
   const a=Math.floor(i/5)*1.04
   o.position.set(53*Math.cos(a)+i%5*3,13+Math.sin(i*7)*1.3,53*Math.sin(a))
   o.scale.set(5,2+(i%3),4);o.updateMatrix();clouds.setMatrixAt(i,o.matrix)
 }
 scene.add(clouds)
 const drops=[]
 for(let n=0;n<1900;n++){
   const x=Math.random()*60-30,y=Math.random()*32,z=Math.random()*60-30
   drops.push(x,y,z,x+.04,y-.45,z)
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(drops,3))
 rainfall=new T.LineSegments(geom,new T.LineBasicMaterial({color:0xe2f5ff,transparent:true,opacity:.45}))
 scene.add(rainfall)
}
function bunch(k,p,h,visible){
 if(!fruit)return
 const o=new T.Object3D()
 for(let j=0;j<12;j++){
   const a=j*Math.PI/3
   o.position.set(p.x+.21+.05*Math.cos(a),h-.23-.11*Math.floor(j/6),p.z-.05*Math.sin(a))
   o.rotation.y=a;o.scale.setScalar(visible?1:0);o.updateMatrix()
   fruit.setMatrixAt(k*12+j,o.matrix)
 }
}
function pathLine(old,points,color){
 if(old){scene.remove(old);old.geometry.dispose();old.material.dispose()}
 if(!scene||points.length<2)return
 const vertices=points.map(p=>new T.Vector3(p.x,.12,p.z))
 const line=new T.Line(new T.BufferGeometry().setFromPoints(vertices),new T.LineBasicMaterial({color,depthTest:false}))
 line.renderOrder=3;scene.add(line);return line
}
function redrawLines(){
 if(!scene)return
 const stops=view==='route'&&!isolate?routeStops.map(r=>r.point):[]
 for(const marker of numbers){
   scene.remove(marker);marker.material.map.dispose();marker.material.dispose()
 }
 numbers.length=0
 stops.slice(0,10).forEach(({x,z,i},n)=>{
   const canvas=document.createElement('canvas');canvas.width=canvas.height=96
   const ctx=canvas.getContext('2d')
   ctx.beginPath();ctx.arc(48,48,43,0,Math.PI*2);ctx.fillStyle='#102d23';ctx.fill()
   ctx.strokeStyle='#d6ff78';ctx.lineWidth=5;ctx.stroke()
   ctx.fillStyle='white';ctx.font='bold 49px Arial';ctx.textAlign='center';ctx.fillText(n+1,48,65)
   const sprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(canvas),depthTest:false,depthWrite:false}))
   sprite.position.set(x,.36,z);sprite.userData.index=i;sprite.renderOrder=8
   numbers.push(sprite);scene.add(sprite)
 })
 routeLine=pathLine(routeLine,stops,0xffef79)
 const fence=pinned()&&geo.boundary.length?geo.boundary.concat([geo.boundary[0]]).map(project):[]
 border=pathLine(border,fence,0xadfaff)
}
function syncPanel(){
 const v=statusAt(selected,dates[cursor]),photo=el('treePhoto')
 photo.hidden=!v?.image
 if(v?.image)photo.src=v.image
 else photo.removeAttribute('src')
 const reason=cursor===dates.length-1&&routeStops.find(r=>r.i===selected)
 el('treeWhy').textContent=[profiles[selected]?.zone,reason?tr(reason.reason):'',v?.ml?leafText(v.ml):'',!v?tr('Belum diperiksa. Status tidak diketahui.|Uninspected. Status unknown.'):''].filter(Boolean).join(' · ')
 if(document.activeElement!==el('treeZone'))el('treeZone').value=profiles[selected]?.zone||''
 for(const b of el('routeList').children)b.setAttribute('aria-pressed',String(+b.dataset.i===selected))
 el('sceneLabel').textContent=tr(failed?'WebGL tidak tersedia. Gunakan senarai pokok.|WebGL unavailable. Use the tree list.':moving?'Seret pokok ilustrasi · Pin GPS kekal|Drag illustrated trees · GPS pins stay fixed':walking?'Seret untuk melihat · WASD untuk berjalan|Drag to look · WASD to walk':view==='route'?'Keutamaan pemeriksaan · Bukan navigasi|Inspection priority · Not navigation':view==='history'?'Rekod lawatan · Gerakkan garis masa|Saved visits · Scrub the timeline':view==='heat'?'Status direkodkan · Kelabu belum diperiksa|Recorded status · Grey is uninspected':'Seret untuk memutar · Ketik daun|Drag to orbit · Tap a leaf')
}
function pressed(id,value){el(id).setAttribute('aria-pressed',String(value))}
function styleView(){
 for(const b of el('groveModes').children)b.setAttribute('aria-pressed',String(b.dataset.view===view))
 pressed('xray',ghost);pressed('walk',walking);pressed('solo',isolate);pressed('moveTree',moving)
 el('moveTree').disabled=pinned()||failed
 el('walkPad').hidden=!walking
  el('zoomTools').hidden=walking
  el('sceneTime').hidden=view!=='history'
 el('routeCard').hidden=view!=='route'
 el('groveLegend').hidden=view==='explore'&&!ghost||view==='flight'
 el('groveLegend').replaceChildren(...[...labels,'Tiada rekod|Unrecorded'].map((label,i)=>{
   const s=document.createElement('span');s.style.setProperty('--dot',palette[i]);s.textContent=tr(label);return s
 }))
 if(crowns){
   const faded=ghost||view==='heat'||view==='route'
   const mat=crowns.material
   mat.transparent=faded;mat.opacity=faded?.19:1;mat.depthWrite=!faded;mat.needsUpdate=true
   fruit.visible=!faded
 }
 redrawLines();updateTrees()
}
function setupRecords(){
 const index=new Map(places.map(p=>[p.i,p]))
 routeStops=inspectionQueue().entries.filter(r=>index.has(r.i)).map(r=>({...r,point:index.get(r.i)}))
 el('routeTitle').textContent=routeStops.length?tr('Pokok untuk disemak · |Trees to review · ')+routeStops.length+(routeStops.length>10?tr(' · 10 pertama bernombor| · First 10 numbered'):''):tr('Tiada pemeriksaan dijadualkan. Simpan lawatan untuk mula.|No queued inspections. Save a visit to begin.')
 el('routeList').replaceChildren(...routeStops.map(({i,reason},n)=>{
   const b=document.createElement('button');b.dataset.i=i;b.textContent=(n+1)+' · '+names[i]+' · '+tr(reason)
   b.onclick=()=>focus(i);return b
 }))
 for(const id of ['firstDate','lastDate']){
   el(id).replaceChildren(...dates.map((t,k)=>new Option(date(t,{dateStyle:'medium',timeStyle:'medium'}),k)))
 }
 el('lastDate').value=dates.length-1
 el('dateSplit').disabled=el('replay').disabled=dates.length<2
 if(dates.length<2)el('splitMaps').hidden=true
 drawSplit()
}
function drawSplit(){
 if(el('splitMaps').hidden)return
 const times=['firstDate','lastDate'].map(id=>dates[+el(id).value])
 const scale=365/Math.max(5,...places.flatMap(p=>[Math.abs(p.x)*2,Math.abs(p.z)*2]))
 document.querySelectorAll('#splitMaps canvas').forEach((canvas,k)=>{
   const ctx=canvas.getContext('2d')
   ctx.clearRect(0,0,600,410)
   for(const p of places){
     ctx.beginPath();ctx.arc(300+p.x*scale,205+p.z*scale,Math.min(13,scale*.75),0,Math.PI*2)
     ctx.fillStyle=palette[statusAt(p.i,times[k])?.status??3];ctx.fill()
     if(p.i===selected){ctx.lineWidth=3;ctx.strokeStyle='white';ctx.stroke()}
   }
 })
 const changed=places.filter(p=>statusAt(p.i,times[0])?.status!==statusAt(p.i,times[1])?.status).length
 el('splitNote').textContent=changed+tr(' perbezaan status termasuk rekod baharu. | status differences including new records. ')+names[selected]+' · '+times.map(t=>tr(labels[statusAt(selected,t)?.status]||'Tiada rekod|Unrecorded')).join(' → ')
}
el('landscape').append(el('sceneTime'))
function syncTime(){
 const slider=el('sceneSeek')
 slider.max=Math.max(0,dates.length-1);slider.value=cursor
 slider.disabled=el('scenePlay').disabled=dates.length<2
 el('sceneWhen').textContent=dates.length?date(dates[cursor],{dateStyle:'short',timeStyle:'short'}):tr('Simpan dua lawatan untuk membandingkan.|Save two visits to compare.')
 el('scenePlay').textContent=el('replay').textContent=tr(playback?'Jeda|Pause':'Main semula|Replay')
}
el('sceneSeek').oninput=e=>{el('timeTravel').value=e.target.value;timeline()}
el('scenePlay').onclick=()=>el('replay').click()
function stopReplay(){clearInterval(playback);playback=null;pressed('replay',false);syncTime()}
function changeView(next){
 stopReplay();flight=0;view=next;walking=moving=isolate=false
 if(next!=='history'){cursor=Math.max(0,dates.length-1);el('timeTravel').value=cursor}
 if(next==='heat'||next==='route'){overview();pitch=1.42}
 if(next==='explore')overview()
 styleView()
}
for(const b of el('groveModes').children)if(b.id!=='fly')b.onclick=()=>{
 changeView(b.dataset.view)
 if(view==='history')el('landscape').scrollIntoView({block:'center'})
}
el('xray').onclick=()=>{ghost=!ghost;styleView()}
el('solo').onclick=()=>{
 walking=moving=false;isolate=!isolate
 if(isolate){focus(selected);wanted=4.4}else overview()
 styleView()
}
el('moveTree').onclick=()=>{
 if(moving){moving=false;styleView();return}
 changeView('explore');moving=true;pitch=1.45;styleView()
}
el('walk').onclick=()=>{
 if(walking){changeView('explore');return}
 changeView('explore');walking=true
 const p=places.find(p=>p.i===selected)
 aim.set(p.x,1.2,p.z+2.1);angle=0;pitch=0;styleView()
}
function step(forward,side=0){
 aim.x=T.MathUtils.clamp(aim.x+.65*(side*Math.cos(angle)-forward*Math.sin(angle)),-21,21)
 aim.z=T.MathUtils.clamp(aim.z-.65*(side*Math.sin(angle)+forward*Math.cos(angle)),-21,21)
 wake()
}
for(const b of el('walkPad').children)b.onclick=()=>step(+b.dataset.step)
document.addEventListener('keydown',e=>{
 if(!walking||currentPage()!=='twin'||e.target.matches('input,select,textarea')||e.ctrlKey||e.metaKey||el('palette').open)return
 const delta={w:[1],s:[-1],a:[0,-1],d:[0,1]}[e.key.toLowerCase()]
 if(delta)step(...delta)
})
el('replay').onclick=()=>{
 if(playback){stopReplay();return}
 changeView('history');if(cursor>=dates.length-1)cursor=0;el('timeTravel').value=cursor;updateTrees();pressed('replay',true)
 el('landscape').scrollIntoView({block:'center'})
 playback=setInterval(()=>{
   if(currentPage()!=='twin'||document.hidden||cursor>=dates.length-1){stopReplay();return}
   el('timeTravel').value=++cursor;updateTrees()
   if(cursor===dates.length-1)stopReplay()
 },1250)
 syncTime()
}
el('dateSplit').onclick=()=>{
 changeView('history');el('splitMaps').hidden=!el('splitMaps').hidden
 pressed('dateSplit',!el('splitMaps').hidden);drawSplit()
}
el('firstDate').onchange=el('lastDate').onchange=drawSplit
el('skyMode').onchange=lighting
el('groveFarm').replaceChildren(...farms.map((f,i)=>new Option(f.name,i)))
el('groveFarm').value=farmId
el('groveFarm').onchange=e=>{put('active',+e.target.value);location.reload()}
el('zoneEditor').onsubmit=e=>{
 e.preventDefault()
 const next={...profiles,[selected]:{...profiles[selected],zone:el('treeZone').value.trim()}}
 try{localStorage.setItem(prefix+'profiles',JSON.stringify(next))}catch{toast(tr('Storan penuh|Storage full'));return}
 Object.assign(profiles,next);detail();arrange();toast(tr('Zon disimpan|Zone saved'))
}
function removeGround(){
 if(!ground)return
 scene.remove(ground);ground.material.map.dispose();ground.geometry.dispose();ground.material.dispose();ground=null;wake()
}
el('clearGround').onclick=()=>{removeGround();el('groundFile').value=''}
el('groundScale').oninput=()=>{if(ground){ground.scale.setScalar(+el('groundScale').value);wake()}}
el('groundFile').onchange=async e=>{
 const file=e.target.files[0]
 if(!file||!renderer)return
 try{
   const img=await createImageBitmap(file)
   const layer=document.createElement('canvas')
   const scale=Math.min(1,2048/Math.max(img.width,img.height))
   layer.width=Math.max(1,img.width*scale);layer.height=Math.max(1,img.height*scale)
   layer.getContext('2d').drawImage(img,0,0,layer.width,layer.height);img.close()
   if(el('groundFile').files[0]!==file)return
   removeGround()
   const tex=new T.CanvasTexture(layer);tex.colorSpace=T.SRGBColorSpace
   ground=new T.Mesh(new T.PlaneGeometry(1,layer.height/layer.width),new T.MeshBasicMaterial({map:tex}))
   ground.position.y=.027;ground.rotation.x=-Math.PI/2;scene.add(ground);el('groundScale').oninput()
 }catch{toast(tr('Imej tidak dapat dibuka|Cannot open image'))}
}
function rayFor(e){
 const rect=host.getBoundingClientRect(),ray=new T.Raycaster()
 ray.setFromCamera(new T.Vector2(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height),camera)
 return ray
}


window.groveWeather=lighting
window.groveOpen=()=>{
  if(currentPage()!=='twin'){previousStep=-1;stopReplay();flight=0;return}
  const count=Object.keys(geo.pins).length
  el('layout').options[1].disabled=!count
  if(!count)el('layout').value='rows'
  if(!renderer&&!failed){
    try{setup()}catch{failed=true;renderer=null}
  }
  for(const id of ['walk','solo','xray','groundFile','groundScale'])el(id).disabled=failed
  el('leafPick').disabled=el('fly').disabled=el('near').disabled=el('far').disabled=el('overview').disabled=failed
  el('sceneLabel').textContent=failed?tr('WebGL tidak tersedia. Gunakan senarai pokok.|WebGL unavailable. Use the tree list below.'):tr('Seret untuk memutar · Ketik daun|Drag to orbit · Tap a leaf')
  resize();arrange();overview();lighting()
  if(tourIndex===1&&previousStep!==1&&!paused&&!document.body.classList.contains('eco'))flight=performance.now()
  if(tourIndex===2)focus(selected)
  previousStep=tourIndex
}
document.addEventListener('visibilitychange',wake)
groveOpen()
})()
