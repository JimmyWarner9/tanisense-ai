// Hash navigation preserves the selected plant and camera state across pages.
const pages={
  rekod:'Utama|Dashboard',scan:'Imbas|Scan',twin:'Kebun 3D|3D farm',map:'Peta|Map',forecast:'Cuaca|Weather',
  compare:'Perbandingan|Compare',assistant:'Tanya Tani|Ask Tani',summary:'Laporan|Reports',
  money:'Kewangan|Finances',lab:'Kajian|Research Lab',feed:'Berita kajian|Research feed',sync:'Akaun|Account',story:'Cerita kami|Our story'
}
function currentPage(){
  const id=location.hash.slice(1)
  return ({location:'forecast',profile:'map',outcomes:'rekod',eval:'lab',bench:'lab',impact:'money'})[id]|| (Object.hasOwn(pages,id)?id:'rekod')
}
function menu(open){
  el('morePages').hidden=!open
  el('openMenu').setAttribute('aria-expanded',String(open))
}
function renderNav(){
  for(const key of ['navList','morePages']){
    const links=Object.entries(pages)
    el(key).replaceChildren(...links.map(([id,label])=>{
      const a=document.createElement('a')
      a.href='#'+id;a.title=tr(label);a.setAttribute('aria-label',tr(label));a.innerHTML=glyph(id)+'<span>'+tr(label)+'</span>'
      if(id===currentPage())a.setAttribute('aria-current','page')
      a.onclick=()=>menu(false)
      return a
    }))
  }
  drawDock();themeLabel()
  el('switchLanguage').textContent=en?'BM':'EN'
}
el('switchLanguage').onclick=()=>el('lang').click()
el('openMenu').onclick=()=>menu(el('morePages').hidden)
document.addEventListener('click',e=>{if(!e.target.closest('#appbar'))menu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
function route(){
  const page=currentPage()
  if(page==='assistant')window.refreshTani?.()
  if(page!=='scan')stopPreview()
  const cover=!location.hash||location.hash==='#top'
  el('top').hidden=!cover
  document.body.classList.toggle('cover',cover)
  document.querySelectorAll('main>section').forEach(s=>s.classList.toggle('inactive',s.id!==page))
  menu(false);renderNav()
  document.title='TaniSense AI · '+(cover?farm.name:tr(pages[page]))
  if(page==='map')openSatellite()
  if(page==='forecast'){
    const chart=el('wxHours')
    chart.scrollLeft=chart.children[chart.dataset.first]?.offsetLeft||0
  }
  if(page==='feed')window.openResearch?.()
  if(page==='compare'||page==='map')detail()
  if(page==='rekod')dailyBrief()
  renderTour()
  window.fieldRefresh?.()
  window.refreshScene?.()
  requestAnimationFrame(()=>{
    if(['#profile','#location','#outcomes','#eval','#bench','#impact'].includes(location.hash)){
      const target=el(location.hash.slice(1))
      if(target.matches('details'))target.open=true
      target.scrollIntoView({behavior:'instant'})
    }
    else window.scrollTo({top:0,behavior:'instant'})
  })
}
function inspectionQueue(){
  const entries=[]
  let recorded=0
  const now=Date.now()
  visits.forEach(([v,prev],i)=>{
    if(!v){
      if(farmId)entries.push({i,priority:5,time:0,reason:'Lawatan pertama|First visit'})
      return
    }
    recorded++
    if(v.status===2)return
    const days=Math.floor((now-v.time)/86400000)
    const match=v.ml&&!v.ml.reason&&!v.ml.error&&!v.ml.uncertain&&v.ml.index>0
    const diff=prev?v.score-prev.score:0
    let priority,reason
    if(v.feedback==='review'){priority=0;reason='Semakan pakar diminta|Expert review requested'}
    else if(v.status===1){priority=1;reason='Ditanda untuk pemeriksaan|Marked for inspection'}
    else if(match&&!v.feedback){priority=2;reason='Semak padanan imej|Review image match'}
    else if(diff>=10){priority=3;reason='Bandingkan warna daun|Compare leaf color'}
    else if(days>=7){priority=4;reason='Susulan mingguan|Weekly follow-up'}
    else return
    entries.push({i,priority,reason,time:v.time})
  })
  entries.sort((a,b)=>a.priority-b.priority||a.time-b.time)
  return {entries,recorded}
}
function dailyBrief(){
  const now=Date.now()
  const {entries,recorded}=inspectionQueue()
  el('today').textContent=tr('Hari ini|Today')+' / '+farm.name
  dashboardExtras(now)
  el('lead').textContent=!recorded&&!farmId?tr('Mulakan dengan satu pokok|Start with one plant'):
    entries.length?entries.length+tr(entries.length===1?' pokok untuk disemak| plant to review':' pokok untuk disemak| plants to review'):tr('Tiada susulan hari ini|No follow-ups today')
  const queue=el('queue')
  el('totalLabel').textContent=farmId?tr('Ringkasan kebun|Farm totals'):tr('Angka contoh dan rekod tersimpan|Demo totals with saved updates')
  const expanded=!!queue.querySelector('details[open]')
  queue.replaceChildren()
  const info=document.createElement('p')
  info.textContent=recorded+tr(recorded===1?' pokok direkodkan. | plant recorded. ':' pokok direkodkan. | plants recorded. ')+(farmId?'':tr('Angka contoh tidak digunakan di sini.|Demo counts are excluded here.'))
  queue.append(info)
  const makeLink=({i,reason})=>{
    const a=document.createElement('a')
    a.href=visits[i].length?'#profile':'#scan'
    a.textContent=[names[i],profiles[i]?.name,tr(reason)].filter(Boolean).join(' · ')
    a.onclick=()=>choose(i)
    return a
  }
  entries.slice(0,3).forEach(item=>queue.append(makeLink(item)))
  if(entries.length>3){
    const more=document.createElement('details'),label=document.createElement('summary')
    label.textContent=tr('Lihat semua baki|View remaining')+' ('+(entries.length-3)+')'
    more.open=expanded
    more.append(label,...entries.slice(3).map(makeLink));queue.append(more)
  }
  if(!entries.length){
    const a=makeLink({i:selected,reason:'Tambah lawatan|Record visit'})
    a.href='#scan';queue.append(a)
  }
  const d=weatherData?.daily
  const index=d?.time.findIndex(day=>day===weatherData.current.time.slice(0,10))
  const localToday=new Intl.DateTimeFormat('sv-SE',{timeZone:place.zone||undefined}).format(now)
  el('briefWeather').textContent=(index>=0&&d.time[index]===localToday?
    tr('Hujan hari ini |Rain forecast today ')+d.precipitation_sum[index]+' mm · '+tr('Suhu tertinggi |High ')+d.temperature_2m_max[index]+'°C':
    tr('Ramalan belum tersedia|Forecast unavailable'))
}
setInterval(dailyBrief,60000)

// Coordinates are stored per farm. Editing a boundary never moves saved pins.
let atlas,overlay,mode='',draft=[],lastLocation='',imagery
let geo=JSON.parse(localStorage.getItem(prefix+'geo')||'{"boundary":[],"pins":{}}')
function storeGeo(next){
  try{localStorage.setItem(prefix+'geo',JSON.stringify(next));geo=next;return true}
  catch{alert(tr('Storan penuh. Perubahan tidak disimpan.|Storage full. Changes were not saved.'));return false}
}
function groundArea(points){
  if(points.length<3)return 0
  const r=Math.PI/180
  return Math.abs(points.reduce((sum,[lat,lng],i)=>{
    const [nextLat,nextLng]=points[(i+1)%points.length]
    return sum+(((nextLng-lng+540)%360)-180)*r*(Math.sin(lat*r)+Math.sin(nextLat*r))
  },0))*6371008.8**2/2
}
function validPlot(points){
  if(groundArea(points)<1)return false
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
  const n=points.length
  for(let i=0;i<n;i++){
    const a=points[i],b=points[(i+1)%n]
    if(L.latLng(a).distanceTo(b)<.1)return false
    for(let j=i+2;j<n;j++){
      if(!i&&j===n-1)continue
      const c=points[j],d=points[(j+1)%n]
      if(cross(a,b,c)*cross(a,b,d)<=0&&cross(c,d,a)*cross(c,d,b)<=0&&
        L.latLngBounds(a,b).intersects(L.latLngBounds(c,d)))return false
    }
  }
  return true
}
function paintMap(){
  if(!atlas)return
  overlay.clearLayers()
  const drawing=mode==='draw',points=drawing?draft:geo.boundary
  const m=groundArea(points)
  el('area').textContent=points.length>=3?'≈ '+(m/10000).toFixed(3)+' ha · '+(m/4046.8564224).toFixed(3)+' '+tr('ekar|acres'):
    drawing?points.length+tr(' titik| points'):tr('Belum ada sempadan|No boundary yet')
  if(points.length>1){
    const shape=points.length>2?L.polygon:L.polyline
    shape(points,{color:'#dcff72',weight:3,fillOpacity:.18,interactive:false,dashArray:drawing?'6 5':null}).addTo(overlay)
  }
  if(drawing)points.forEach(p=>L.circleMarker(p,{radius:5,color:'#163629',fillColor:'white',fillOpacity:1,interactive:false}).addTo(overlay))
  for(const [key,point] of Object.entries(geo.pins)){
    const i=Number(key)
    if(!mapMatch(i))continue
    const status=mapStatus(i)
    const label=names[i]+' · '+tr(mapLabels[status])
    const icon=L.divIcon({className:'plantDot pin'+status+(i===selected?' chosen':''),html:names[i],iconSize:[44,32]})
    const marker=L.marker(point,{icon,title:label,interactive:!mode,keyboard:!mode,zIndexOffset:i===selected?500:0}).addTo(overlay)
    marker.on('click',()=>choose(i))
  }
  el('plantPin').value=selected
  el('pinPlant').textContent=tr('Letak pin |Pin ')+names[selected]
  el('mapPlace').textContent=place.name
  el('fitFarm').disabled=!geo.boundary.length&&!Object.keys(geo.pins).length
  el('removePin').hidden=!!mode||!geo.pins[selected]
  el('trace').hidden=el('pinPlant').hidden=!!mode
  el('finishPlot').hidden=el('undoPoint').hidden=!drawing
  el('finishPlot').disabled=!validPlot(points)
  el('undoPoint').disabled=!points.length
  el('cancelEdit').hidden=!mode
  el('deletePlot').hidden=!!mode||!geo.boundary.length
  el('satellite').classList.toggle('editing',!!mode)
  renderMapTools(points)
  el('mapAdvice').textContent=drawing?tr('Ketik sekurang-kurangnya tiga penjuru mengikut turutan. Elakkan garis bersilang.|Tap at least three corners in order. Avoid crossing edges.'):
    mode==='pin'?tr('Ketik peta untuk menyimpan kedudukan |Tap the map to save the position of ')+names[selected]:
    tr('Imej Esri. Luas anggaran sahaja. Pilih pokok dan letak pin atau ketik pin untuk melihat rekod.|Esri imagery. Area is approximate. Select a plant to place its pin, or tap a pin to view its record.')
}
function syncMapSelection(){
  if(!atlas)return
  if(mode==='pin'&&el('plantPin').value!==String(selected))mode=''
  const point=geo.pins[selected]
  if(point&&!mode&&currentPage()==='map'&&!atlas.getBounds().contains(point)&&!atlas.justRecentered)atlas.panTo(point)
  atlas.justRecentered=false
  paintMap()
}
function openSatellite(){
  if(!atlas){
    atlas=L.map('satellite',{scrollWheelZoom:false,doubleClickZoom:false,maxZoom:21,minZoom:2}).setView([place.lat,place.lng],17)
    L.control.scale({imperial:false}).addTo(atlas)
    imagery=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{
      maxNativeZoom:19,maxZoom:21,attribution:'<a href="https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9" target="_blank" rel="noreferrer">Esri World Imagery</a> · Maxar, Earthstar Geographics, GIS User Community'
    }).addTo(atlas)
    imagery.on('tileerror',()=>{
      const hint=el('tileNotice'),rows=document.createElement('button')
      rows.textContent=tr('Buka pelan baris|Open row plan')
      rows.disabled=!!mode
      rows.onclick=()=>{if(!mode)showMapRows(true)}
      hint.replaceChildren(tr('Imej tidak tersedia. Semak sambungan atau zum keluar. |Imagery unavailable. Check connection or zoom out. '),rows)
    })
    imagery.on('tileload',()=>{el('tileNotice').textContent=''})
    window.addEventListener('online',()=>imagery.redraw())
    overlay=L.layerGroup().addTo(atlas)
    atlas.on('click',({latlng})=>{
      const point=[latlng.lat,latlng.wrap().lng]
      if(mode==='draw')draft.push(point)
      if(mode==='pin'&&storeGeo({...geo,pins:{...geo.pins,[selected]:point}}))mode=''
      paintMap()
    })

  }
  atlas.invalidateSize()
  const key=[place.lat,place.lng].join(',')
  if(key!==lastLocation){
    mode='';draft=[]
    if(!lastLocation&&(geo.boundary.length||Object.keys(geo.pins).length))fitPlot()
    else atlas.setView([place.lat,place.lng],17)
    lastLocation=key
    atlas.justRecentered=true
  }
  paintMap()
}
function fitPlot(){
  const points=[...geo.boundary,...Object.values(geo.pins)]
  if(points.length)atlas.fitBounds(points,{padding:[32,32],maxZoom:19})
}
el('fitFarm').onclick=fitPlot
el('centerMap').onclick=()=>atlas.setView([place.lat,place.lng],17)
el('trace').onclick=()=>{draft=[];mode='draw';paintMap()}
el('undoPoint').onclick=()=>{draft.pop();paintMap()}
el('finishPlot').onclick=()=>{
  if(!validPlot(draft))return
  if(geo.boundary.length&&!confirm(tr('Gantikan sempadan lama?|Replace the saved boundary?')))return
  if(storeGeo({...geo,boundary:draft})){mode='';paintMap()}
}
el('cancelEdit').onclick=()=>{mode='';draft=[];paintMap()}
el('deletePlot').onclick=()=>{
  if(confirm(tr('Padam sempadan ini?|Clear this boundary?'))&&storeGeo({...geo,boundary:[]}))paintMap()
}
el('pinPlant').onclick=()=>{mode='pin';paintMap()}
el('removePin').onclick=()=>{
  if(!confirm(tr('Buang pin ini?|Remove this pin?')))return
  const pins={...geo.pins};delete pins[selected]
  if(storeGeo({...geo,pins}))paintMap()
}
el('plantPin').onchange=e=>{if(mode==='pin')mode='';choose(+e.target.value)}
function refreshWorkspace(){
  window.refreshTani?.()
  window.fieldRefresh?.()
  renderNav();dailyBrief();renderTour();window.refreshScene?.();window.renderResearch?.();scanState(prediction)
  el('plantPin').replaceChildren(...names.map((name,i)=>new Option(name+' '+(profiles[i]?.name||''),i)))
  el('plantPin').value=selected
  paintMap()
}
el('profile').addEventListener('submit',refreshWorkspace)
window.addEventListener('hashchange',route)


// Farm map filters only use recorded visits, including on the sample farm.
const mapLabels=[...labels,'Belum diperiksa|Uninspected']
const mapStatus=i=>visits[i]?.[0]?.status??3
let mapFilter=-1
function mapMatch(i,ignoreStatus=false){
  const q=el('mapQuery').value.trim().toLowerCase(),zone=el('mapZone').value,pins=el('mapPins').value
  return (ignoreStatus||mapFilter<0||mapStatus(i)===mapFilter)&&
    (!zone||profiles[i]?.zone===zone)&&(pins==='all'||!!geo.pins[i]===(pins==='yes'))&&
    (!q||[names[i],profiles[i]?.name].some(v=>v?.toLowerCase().includes(q)))
}
function showMapRows(rows){
  el('satView').hidden=rows;el('rowView').hidden=!rows
  el('showSatellite').setAttribute('aria-pressed',String(!rows))
  el('showRows').setAttribute('aria-pressed',String(rows))
  if(rows)detail()
  else requestAnimationFrame(()=>atlas?.invalidateSize())
}
function resetMapFilters(){
  el('mapQuery').value=el('mapZone').value=''
  el('mapPins').value='all';mapFilter=-1
  paintMap()
}
function renderMapTools(points){
 const set=(id,value)=>el(id).textContent=value
 const zones=[...new Set(Object.values(profiles).map(p=>p.zone).filter(Boolean))].sort()
 const zone=el('mapZone').value
 el('mapZone').replaceChildren(new Option(tr('Semua zon|All zones'),''),...zones.map(z=>new Option(z,z)))
 if(zones.includes(zone))el('mapZone').value=zone
 el('mapQuery').placeholder=tr('Cari ID atau nama pokok|Search plant ID or name')
 const ids=names.map((_,i)=>i),base=ids.filter(i=>mapMatch(i,true)),matches=base.filter(i=>mapMatch(i))
 const statuses=el('mapStatuses')
 if(!statuses.children.length)for(let k=-1;k<4;k++){
   const b=document.createElement('button');b.dataset.status=k
   b.onclick=()=>{mapFilter=k;paintMap()};statuses.append(b)
 }
 for(const b of statuses.children){
   const k=+b.dataset.status
   b.setAttribute('aria-pressed',String(mapFilter===k))
   b.textContent=tr(mapLabels[k]||'Semua|All')+' · '+(k<0?base.length:base.filter(i=>mapStatus(i)===k).length)
 }
 const filtered=mapFilter!==-1||base.length!==ids.length||el('mapQuery').value.trim()
 set('mapMatches',matches.length+' / '+names.length+tr(' pokok · | plants · ')+matches.filter(i=>geo.pins[i]).length+tr(' pin dalam pilihan| mapped in selection'))
 const results=el('mapResults')
 results.replaceChildren()
 if(filtered)for(const i of matches){
   const b=document.createElement('button')
   b.textContent=[names[i],profiles[i]?.name,profiles[i]?.zone].filter(Boolean).join(' · ')
   b.setAttribute('aria-pressed',String(selected===i))
   b.onclick=()=>{choose(i);if(geo.pins[i]&&!el('satView').hidden)atlas.setView(geo.pins[i],19)}
   results.append(b)
 }
 const visible=new Set(matches)
 set('legend',mapLabels.map((l,k)=>['● ','▲ ','× ','○ '][k]+tr(l)).join('   '))
 Array.from(el('grid').children).forEach((b,i)=>{
   const k=mapStatus(i)
   b.className='s'+k;b.textContent=['●','▲','×','○'][k]
   b.disabled=!visible.has(i)
   b.title=[names[i],profiles[i]?.name,tr(mapLabels[k])].filter(Boolean).join(' · ')
   b.setAttribute('aria-label',b.title)
 })
 const v=visits[selected][0],point=geo.pins[selected],photo=el('mapPhoto')
 photo.hidden=!v?.image
 if(v?.image)photo.src=v.image
 else photo.removeAttribute('src')
 const task=inspectionQueue().entries.find(r=>r.i===selected)
 set('mapDetails',[names[selected],profiles[selected]?.name,profiles[selected]?.zone,tr(mapLabels[mapStatus(selected)])].filter(Boolean).join(' · '))
 set('mapLast',[v?date(v.time):'',v?.note,point?point.map(n=>n.toFixed(5)).join(', '):tr('Tiada pin|No saved pin')].filter(Boolean).join(' · '))
 set('mapReason',!visible.has(selected)?tr('Pokok terpilih di luar penapis semasa.|Selected plant is outside the current filters.'):task?tr(task.reason):'')
 set('locateTree',tr(point?'Lihat pin|Show pin':'Letak pin|Place pin'))
 const count=Object.keys(geo.pins).length
 set('mapCoverage',farm.name+' · '+count+' / '+names.length+tr(' dipetakan · | mapped · ')+zones.length+tr(' zon| zones'))
 el('geoExport').disabled=!count&&!geo.boundary.length
 const length=points.reduce((d,p,i)=>d+L.latLng(p).distanceTo(points[(i+1)%points.length]),0)
 set('perimeter',points.length>=3?tr('Perimeter anggaran |Approx. perimeter ')+Math.round(length)+' m':'')
 el('showRows').disabled=!!mode
 const fallback=el('tileNotice').querySelector('button')
 if(fallback)fallback.disabled=!!mode
 el('locateTree').disabled=!!mode
}
el('showSatellite').onclick=()=>showMapRows(false)
el('showRows').onclick=()=>showMapRows(true)
el('mapQuery').oninput=el('mapPins').onchange=el('mapZone').onchange=paintMap
el('mapQuery').onkeydown=e=>{if(e.key==='Enter')el('mapResults').firstElementChild?.click()}
el('mapReset').onclick=resetMapFilters
el('locateTree').onclick=()=>{
 resetMapFilters();showMapRows(false)
 if(geo.pins[selected])atlas.setView(geo.pins[selected],19)
 else el('pinPlant').click()
 el('satellite').scrollIntoView({block:'center'})
}
el('geoExport').onclick=()=>{
 const coord=([lat,lng])=>[lng,lat]
 const features=Object.entries(geo.pins).map(([i,p])=>({
   type:'Feature',properties:{id:names[i],name:profiles[i]?.name||'',zone:profiles[i]?.zone||'',status:mapLabels[mapStatus(i)].split('|')[1]},
   geometry:{type:'Point',coordinates:coord(p)}
 }))
 if(geo.boundary.length>=3){
   const ring=geo.boundary.map(coord)
   ring.push(ring[0])
   if(ring.slice(1).reduce((sum,[x,y],i)=>sum+ring[i][0]*y-x*ring[i][1],0)<0)ring.reverse()
   features.push({type:'Feature',properties:{farm:farm.name},geometry:{type:'Polygon',coordinates:[ring]}})
 }
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify({type:'FeatureCollection',features})],{type:'application/geo+json'}))
 link.download='TaniSense-'+farmId+'.geojson';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
}


