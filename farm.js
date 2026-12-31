const el = id => document.getElementById(id)
let en = localStorage.getItem('tani-language')==='en', selected = 27, weatherData, loading = false, custom = false
const tr = s => s.split('|')[+en] || s.split('|')[0]
const labels = ['Sihat|Healthy','Periksa|Inspect','Hilang|Lost']
const farms=JSON.parse(localStorage.getItem('tani:farms')||'[{"name":"Kebun Ayah","count":250}]')
const farmId=Number(localStorage.getItem('tani:active'))||0
const farm=farms[farmId]
const prefix=farmId?'tani:'+farmId+':':'tani:'
selected=Math.min(selected,farm.count-1)
const names = Array.from({length:farm.count},(_,i)=>String.fromCharCode(65+Math.floor(i/25))+'-'+String(i%25+1).padStart(2,'0'))
const visits = names.map(name=>{
  try {return JSON.parse(localStorage.getItem(prefix+name)) || []} catch {return []}
})
const state = i => visits[i][0]?.status ?? (farmId?1:[27,29,50].includes(i) || i%12===0 ? 1 : i%31===1 ? 2 : 0)
const homePlace={name:'Kampung Bekor, Perak, Malaysia',lat:4.57688,lng:100.9285,zone:'Asia/Kuala_Lumpur'}
function validLocation(value){
  return typeof value?.name==='string' && !!value.name.trim() &&
    Number.isFinite(value.lat) && Math.abs(value.lat)<=90 &&
    Number.isFinite(value.lng) && Math.abs(value.lng)<=180
}
function withValidZone(value){
  if(!value.zone)return value
  try { Intl.DateTimeFormat('en',{timeZone:value.zone}); return value }
  catch { return {...value,zone:undefined} }
}
function restoredLocation(){
  try{
    const saved=JSON.parse(localStorage.getItem(prefix+'location'))
    if(validLocation(saved))return withValidZone(saved)
  }catch{ /* Leave the stored value intact for recovery. */ }
  return homePlace
}
let place=restoredLocation()
let placeSearchId=0
let requestId=0
function showPlace(){
  window.refreshFarmIdentity?.()
  const point=place.lat+', '+place.lng
  el('heroPlace').textContent='01 / '+place.name
  el('region').textContent='05 / '+place.name
  el('currentPlace').textContent=farm.name+' · '+place.name+' · '+point
  el('mapLink').href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(point)
  tick()
}
function savePlace(next){
  if(!validLocation(next))return
  next=withValidZone(next)
  try{localStorage.setItem(prefix+'location',JSON.stringify(next))}
  catch{el('placeMessage').textContent=tr('Gagal menyimpan lokasi.|Could not save location.');return}
  placeSearchId++
  place=next
  weatherData=null
  el('places').replaceChildren()
  el('placeQuery').value=''
  el('coords').open=false
  el('setCoords').reset()
  el('placeMessage').textContent=tr('Lokasi disimpan: |Location saved: ')+place.name
  showPlace()
  refresh()
  window.refreshInsights?.()
}
el('homePlace').onclick=()=>savePlace(homePlace)
el('setCoords').onsubmit=e=>{
  e.preventDefault()
  const lat=+el('lat').value,lng=+el('lng').value
  savePlace({lat,lng,name:el('placeLabel').value.trim()||lat.toFixed(4)+', '+lng.toFixed(4)})
}
el('gps').onclick=()=>{
  const fail=()=>{
    el('gps').disabled=false
    el('placeMessage').textContent=tr('GPS tidak tersedia. Cari tempat atau masukkan koordinat.|Location unavailable. Search or enter coordinates.')
  }
  if(!navigator.geolocation)return fail()
  el('gps').disabled=true
  navigator.geolocation.getCurrentPosition(({coords})=>{
    el('gps').disabled=false
    el('coords').open=true
    el('lat').value=coords.latitude.toFixed(4)
    el('lng').value=coords.longitude.toFixed(4)
    el('placeLabel').value=''
    el('placeMessage').textContent=tr('Semak koordinat dan simpan untuk ramalan.|Review the coordinates and save for a forecast.')
  },fail,{timeout:12000})
}
el('placeSearch').onsubmit=async e=>{
  e.preventDefault()
  const q=el('placeQuery').value.trim(),list=el('places'),msg=el('placeMessage')
  list.replaceChildren()
  msg.textContent=tr('Mencari…|Searching…')
  const searchId=++placeSearchId
  const valid=()=>searchId===placeSearchId && el('placeQuery').value.trim()===q
  try{
    const response=await fetch('https://geocoding-api.open-meteo.com/v1/search?'+new URLSearchParams({name:q,count:8,language:en?'en':'ms'}),{signal:AbortSignal.timeout(10000)})
    if(!response.ok)throw Error()
    const {results=[]}=await response.json()
    if(!valid())return
    const matches=results.filter(Boolean).map(r=>({name:[...new Set([r.name,r.admin1,r.country].filter(Boolean))].join(', '),lat:r.latitude,lng:r.longitude,zone:r.timezone})).filter(validLocation)
    if(/^(kampung |kampong )?bekor$/i.test(q))matches.unshift(homePlace)
    msg.textContent=matches.length?tr('Pilih lokasi untuk menyimpan.|Select a location to save it.'):tr('Tiada hasil. Gunakan koordinat.|No matches. Try coordinates.')
    for(const match of matches){
      const btn=document.createElement('button')
      btn.textContent=match.name+' · '+match.lat.toFixed(3)+', '+match.lng.toFixed(3)
      btn.onclick=()=>savePlace(match)
      list.append(btn)
    }
  }catch{if(valid())msg.textContent=tr('Carian tidak tersedia. Gunakan koordinat.|Search unavailable. Try coordinates.')}
}
el('placeQuery').oninput=()=>{placeSearchId++;el('places').replaceChildren();el('placeMessage').textContent=''}
const date = (ts,options) => new Date(ts).toLocaleString(en?'en-MY':'ms-MY',{timeZone:place.zone||undefined,...options})
function tick(){el('clock').textContent=date(Date.now(),{weekday:'short',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})+' · '+(place.zone||tr('Masa peranti|Device time'))}
setInterval(tick,10000)
names.forEach((n,i)=>el('plant').add(new Option(n,i)))
function dashboard(animate=false){
  const totals=[names.length,0,0,0]
  names.forEach((_,i)=>totals[state(i)+1]++)
  el('stats').replaceChildren()
  ;['Jumlah pokok|Total plants',...labels].forEach((label,i)=>{
    const item=document.createElement('div'), value=document.createElement('strong')
    item.append(value,tr(label))
    el('stats').append(item)
    const start=performance.now()
    function count(now){
      const progress=animate && !document.documentElement.classList.contains('still') ? Math.min(1,(now-start)/950) : 1
      value.textContent=Math.round(totals[i]*(1-(1-progress)**3))
      if(progress<1) requestAnimationFrame(count)
    }
    count(start)
  })
  el('legend').textContent=labels.map((l,i)=>['● ','▲ ','× '][i]+tr(l)).join('     ')
  el('grid').replaceChildren()
  names.forEach((name,i)=>{
    const btn=document.createElement('button')
    btn.className='s'+state(i)
    btn.textContent=['●','▲','×'][state(i)]
    btn.title=name+' · '+tr(labels[state(i)])
    btn.setAttribute('aria-label',btn.title)
    btn.onclick=()=>choose(i)
    el('grid').append(btn)
  })
}
function detail(){
  el('plant').value=selected
  const grid=el('grid'), btn=grid.children[selected]
  grid.querySelector('[aria-pressed]')?.removeAttribute('aria-pressed')
  btn.setAttribute('aria-pressed','true')
  const box=grid.parentElement
  box.scrollLeft=btn.offsetLeft-box.clientWidth/2
  const history=el('history')
  history.textContent=names[selected]+' · '+tr(labels[state(selected)])
  for(const visit of visits[selected]){
    const p=document.createElement('p')
    p.textContent=date(visit.time)+' · '+tr(labels[visit.status])+' · '+visit.score+'% · '+visit.note+' ' +leafText(visit.ml)+(visit.feedback?' · '+tr(visit.feedback==='agree'?'Setuju|Agree':'Semakan pakar|Expert review'):'')
    history.append(p)
  }
  if(!visits[selected].length) history.append(' · '+tr('Belum ada lawatan|No visits yet'))
  window.profileView?.()
  window.syncMapSelection?.()
  window.compareVisits?.()
  window.refreshInsights?.()
}
function choose(i){
  if(i!==selected){
    selected=i
    custom=false
    resetScan()
  }
  detail()
}
el('plant').onchange=e=>choose(+e.target.value)
const canvas=el('photo'),ctx=canvas.getContext('2d',{willReadFrequently:true})
let original, marked, score, show=true, generation=0
function resetScan(){
  generation++
  el('feedback').value=''
  clearLeaf()
  el("findings").textContent=""
  original=marked=null
  ctx.clearRect(0,0,canvas.width,canvas.height)
  el('frame').className=''
  el('review').hidden=true
  el('note').value=el('result').textContent=''
}
function draw(){
  if(!original)return
  ctx.putImageData(show?marked:original,0,0)
  if(window.paintWipe)paintWipe()
  el('overlay').textContent=show?tr('Lihat asal|Show original'):tr('Lihat tanda|Show highlights')
  el('result').textContent=score+tr('% piksel kuning atau perang. Tanda merah jambu menunjukkan warna sahaja.|% yellow or brown pixels. Pink marks show color only.')
}
// Learn a small color palette from this photo using k-means.
// The yellow/brown label is a heuristic, not a plant-health prediction.
function colorMask(pixels){
  const samples=[]
  const step=4*Math.max(1,Math.floor(pixels.length/16000))
  for(let i=0;i<pixels.length;i+=step) samples.push(i)
  const centers=Array.from({length:8},(_,j)=>{
    const start=samples[Math.floor(j*samples.length/8)]
    return Array.from(pixels.slice(start,start+3))
  })
  function nearest(i){
    let best=Infinity, index=0
    for(let j=0;j<centers.length;j++){
      const c=centers[j]
      const distance=(pixels[i]-c[0])**2+(pixels[i+1]-c[1])**2+(pixels[i+2]-c[2])**2
      if(distance<best){best=distance;index=j}
    }
    return index
  }
  for(let pass=0;pass<10;pass++){
    const sums=centers.map(()=>[0,0,0,0])
    for(const i of samples){
      const s=sums[nearest(i)]
      s[0]+=pixels[i];s[1]+=pixels[i+1];s[2]+=pixels[i+2];s[3]++
    }
    sums.forEach(([r,g,b,n],j)=>{if(n)centers[j]=[r/n,g/n,b/n]})
  }
  const warm=centers.map(([r,g,b])=>r>55 && r>=g*.97 && g>r*.48 && g>b*1.22 && r-b>32)
  let hits=0
  for(let i=0;i<pixels.length;i+=4){
    if(warm[nearest(i)]){
      hits++
      pixels[i]=255; pixels[i+1]*=.48; pixels[i+2]=139
    }
  }
  return +(400*hits/pixels.length).toFixed(1)
}
async function scan(file){
  if(!file)return
  resetScan()
  const id=generation
  let img
  try {
    img=await createImageBitmap(file)
    if(id!==generation)return
    const scale=Math.min(1,900/Math.max(img.width,img.height))
    canvas.width=Math.max(1,Math.round(img.width*scale))
    canvas.height=Math.max(1,Math.round(img.height*scale))
    ctx.drawImage(img,0,0,canvas.width,canvas.height)
    original=ctx.getImageData(0,0,canvas.width,canvas.height)
    marked=ctx.getImageData(0,0,canvas.width,canvas.height)
    score=colorMask(marked.data)
    show=true;el('wipe').value=100
    el('frame').className='loaded'
    el('status').value=1
    el('review').hidden=false
    draw()
    classifyLeaf(original,id)
  } catch {
    if(id===generation)el('result').textContent=tr('Cuba fail JPG atau PNG.|Try a JPG or PNG file.')
  } finally {
    img?.close()
  }
}
for(const [key,input] of [['pick','upload'],['snap','camera']]){
  el(key).onclick=()=>el(input).click()
  el(input).onchange=e=>{scan(e.target.files[0]);e.target.value=''}
}
el('overlay').onclick=()=>{show=!show;el('wipe').value=show?100:0;draw()}
function record(){
  return {feedback:el('feedback').value,time:Date.now(),status:+el('status').value,note:el('note').value.trim(),score,ml:prediction?.pending?null:prediction}
}
el('save').onclick=()=>{
  ctx.putImageData(original,0,0)
  const visit={...record(),image:canvas.toDataURL('image/jpeg',.76)}
  draw()
  const key=prefix+names[selected]
  const previous=visits[selected]
  let list
  try{
    // A second tab may have saved a visit or an adviser review since page load.
    const raw=localStorage.getItem(key)
    const stored=raw===null?[]:JSON.parse(raw)
    if(!Array.isArray(stored)||JSON.stringify(stored)!==JSON.stringify(previous)){
      el('result').textContent=tr('Sejarah berubah. Muat turun laporan sebelum memuat semula.|History changed. Download your report before reloading.')
      return
    }
    list=[visit,...previous].map((v,i)=>i<2?v:{...v,image:undefined})
    localStorage.setItem(key,JSON.stringify(list))
  }catch{
    el('result').textContent=tr('Tidak dapat menyimpan. Muat turun laporan.|Unable to save. Download the report.')
    return
  }
  visits[selected]=list
  custom=false
  dashboard();detail()
  window.toast?.(tr('Lawatan disimpan · |Visit saved · ')+names[selected])
  el('result').textContent=tr('Lawatan disimpan · |Visit saved · ')+names[selected]
}
el('report').onclick=()=>{
  const v=record()
  const text=['TaniSense AI · '+farm.name+' · '+names[selected],date(v.time),tr(labels[v.status]),score+tr('% piksel kuning/perang · bukan diagnosis|% yellow/brown pixels · no diagnosis'),v.note,leafText(v.ml)].join('\n')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}))
  a.download=names[selected]+'-TaniSense.txt';a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
let savedWeather,wxDay=''
function weather(){
  el('week').replaceChildren()
  const snapshot=weatherData||savedWeather
  el('wxPanel').hidden=!snapshot
  if(!snapshot){
    el('met').textContent=loading?tr('Memuatkan…|Loading…'):tr('Cuaca tidak tersedia. Cuba lagi.|Weather unavailable. Try again.')
    el('now').textContent=loading?tr('Memuatkan…|Loading…'):tr('Cuaca tidak tersedia|Weather unavailable')
    return
  }
  const {current:c,daily:d,hourly:h}=snapshot
  const measure=(value,unit='')=>Number.isFinite(value)?value+unit:'—'
  const reading=measure(c.temperature_2m,'°C')+' · '+tr('Kelembapan |Humidity ')+measure(c.relative_humidity_2m,'%')
  el('now').textContent=weatherData?reading:tr('Cuaca tersimpan|Saved weather')
  el('met').textContent=[loading?tr('Mengemas kini…|Updating…'):'',weatherData?tr('Anggaran semasa|Current estimate'):tr('Salinan tersimpan · bukan cuaca semasa|Saved snapshot · may be outdated'),c.time.replace('T',' '),snapshot.timezone].filter(Boolean).join(' · ')
  renderForecast(snapshot)
  const rain=d.precipitation_sum, max=Math.max(1,...rain.filter(Number.isFinite))
  const heading=document.createElement('p')
  heading.textContent=tr('Purata kelembapan (%) · Hujan (mm) · Suhu tertinggi|Mean humidity (%) · Rain (mm) · High temperature')
  el('week').append(heading)
  d.time.forEach((day,i)=>{
    const samples=h.relative_humidity_2m.filter((value,index)=>
      Number.isFinite(value) && h.time[index].startsWith(day))
    const hum=samples.length?Math.round(samples.reduce((a,b)=>a+b,0)/samples.length):null
    const row=document.createElement('div')
    const icon=!Number.isFinite(d.weather_code[i])?'—':d.weather_code[i]>=51?'☂':d.weather_code[i]?'☁':'☀'
    row.innerHTML='<span>'+date(day+'T12:00:00Z',{timeZone:'UTC',weekday:'short',day:'numeric'})+'</span><i>'+icon+'</i><span class="bar" style="--width:'+(hum??0)+'%">'+measure(hum,'%')+'</span><span class="bar rain" style="--width:'+(rain[i]??0)/max*100+'%">'+measure(rain[i])+'</span><span>'+measure(d.temperature_2m_max[i],'°')+'</span>'
    el('week').append(row)
  })
  const trend=document.createElement('p')
  trend.textContent=rain.length===7 && rain.every(Number.isFinite)
    ? tr('Jumlah hujan 7 hari · |7-day rainfall · ')+rain.reduce((a,b)=>a+b,0).toFixed(1)+' mm'
    : tr('Jumlah hujan 7 hari tidak lengkap|7-day rainfall data incomplete')
  el('week').append(trend)
}
function usableForecast(data){
  const {current, hourly, daily, timezone} = data || {}
  const times = values => Array.isArray(values) && values.length > 0 &&
    values.every(value => typeof value === 'string' && Number.isFinite(Date.parse(value)))
  if (!times([current?.time]) || !times(hourly?.time) || !times(daily?.time)) return false
  if (typeof timezone !== 'string' || !timezone) return false
  try { Intl.DateTimeFormat('en', {timeZone: timezone}) } catch { return false }
  const series = (group, keys) => keys.every(key =>
    Array.isArray(group[key]) && group[key].length === group.time.length)
  return series(hourly, ['relative_humidity_2m','temperature_2m','precipitation_probability','wind_speed_10m','is_day']) &&
    series(daily, ['weather_code','temperature_2m_max','temperature_2m_min','precipitation_sum','sunrise','sunset']) &&
    [...daily.sunrise, ...daily.sunset].every(value => value === null || typeof value === 'string') &&
    daily.precipitation_sum.every(value => value === null || Number.isFinite(value))
}

async function refresh(){
  const id=++requestId
  savedWeather=null
  try{
    const cached=JSON.parse(localStorage.getItem(prefix+'weather-v1'))
    const age = Date.now() - cached?.at
    if (cached?.lat === place.lat && cached.lng === place.lng &&
        age >= 0 && age < 86400000 && usableForecast(cached.data)) savedWeather = cached.data
  }catch{}
  loading=true;weather();el('refresh').disabled=true
  try{
    const params=new URLSearchParams({latitude:place.lat,longitude:place.lng,timezone:'auto',forecast_days:7,
      current:'temperature_2m,relative_humidity_2m,weather_code,is_day,apparent_temperature,wind_speed_10m,precipitation',
      hourly:'relative_humidity_2m,temperature_2m,precipitation_probability,wind_speed_10m,is_day',
      daily:'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,sunrise,sunset'})
    const response=await fetch('https://api.open-meteo.com/v1/forecast?'+params,{signal:AbortSignal.timeout(10000)})
    if(!response.ok)throw Error()
    const data=await response.json()
    if(id!==requestId)return
    if (!usableForecast(data)) throw Error('Incomplete forecast')
    weatherData=data
    try{localStorage.setItem(prefix+'weather-v1',JSON.stringify({lat:place.lat,lng:place.lng,at:Date.now(),data}))}catch{}
    place={...place,zone:data.timezone}
    tick()
    try{localStorage.setItem(prefix+'location',JSON.stringify(place))}catch{}
  }catch{if(id!==requestId)return;weatherData=null}
  loading=false;weather();window.refreshInsights?.();el('refresh').disabled=false
}
el('refresh').onclick=refresh
function translate(){
  document.documentElement.lang=en?'en':'ms'
  el('lang').textContent=en?'BM':'EN'
  document.querySelectorAll('[data-t]').forEach(node=>node.textContent=tr(node.dataset.t))
  const prior=el('status').value
  el('status').replaceChildren(...labels.map((label,i)=>new Option(tr(label),i)))
  el('status').value=prior||1

  tick();dashboard();detail();weather();draw();renderLeaf();window.refreshInsights?.()
}
el('lang').onclick=()=>{
  en=!en;localStorage.setItem('tani-language',en?'en':'ms');translate();window.refreshTools?.();window.refreshWorkspace?.()

  update()
}
showPlace()
translate()
refresh()
setInterval(refresh,1800000)
const counters=new IntersectionObserver(entries=>{
  if(entries[0].isIntersecting){dashboard(true);detail();counters.disconnect()}
})
counters.observe(el('stats'))


function renderForecast(snapshot){
  const {current:c,hourly:h,daily:d}=snapshot
  const val=(v,unit)=>Number.isFinite(v)?v+unit:'—'
  const dayName=day=>date(day+'T12:00:00Z',{timeZone:'UTC',weekday:'short',day:'numeric',month:'short'})
  const code=c.weather_code
  const [symbol,condition,sky]=code==null?['—','Tiada data|Unavailable','cloud']:
    code>=95?['ϟ','Ribut petir|Thunderstorms','rain']:
    (code>=71&&code<=77)||code===85||code===86?['❄','Salji|Snow','cloud']:
    code>=51?['☂',code<60?'Gerimis|Drizzle':'Hujan|Rain','rain']:
    code>=45?['≋','Kabus|Fog','cloud']:code>=2?['☁',code===2?'Separa mendung|Partly cloudy':'Mendung|Overcast','cloud']:
    c.is_day?['☀','Cerah|Clear skies','sun']:['☾','Malam cerah|Clear night','night']
  el('wxHero').dataset.weather=sky
  el('wxPlace').textContent=farm.name+' · '+place.name
  el('wxTemp').textContent=val(c.temperature_2m,'°C')
  el('wxCondition').textContent=tr(condition)
  el('wxSymbol').textContent=symbol
  el('wxMetrics').replaceChildren(...[
    ['Terasa seperti|Feels like',c.apparent_temperature,'°C'],
    ['Kelembapan|Humidity',c.relative_humidity_2m,'%'],
    ['Angin|Wind',c.wind_speed_10m,' km/h'],
    ['Kerpasan|Precipitation',c.precipitation,' mm']
  ].map(([label,n,unit])=>{
    const box=document.createElement('div'),value=document.createElement('strong')
    value.textContent=val(n,unit);box.append(tr(label),value);return box
  }))
  const windows=[]
  for(let i=0;i<Math.min(48,h.time.length-2);i++){
    const start=h.time[i],end=h.time[i+2]
    const rain=h.precipitation_probability.slice(i,i+2)
    if(start<=c.time||!h.is_day[i]||!h.is_day[i+1]||!rain.every(Number.isFinite)||rain.length<2)continue
    windows.push({start,end,peak:Math.max(...rain)})
  }
  const best=windows.sort((a,b)=>a.peak-b.peak)[0]
  el('wxWindow').textContent=!weatherData?tr('Segarkan untuk merancang lawatan.|Refresh to plan a visit.'):best?
    dayName(best.start.slice(0,10))+' · '+best.start.slice(11)+'–'+best.end.slice(11)+' · '+best.peak+tr('% maksimum setiap jam|% peak hourly rain chance'):
    tr('Data siang tidak mencukupi.|Insufficient daylight forecast data.')
  el('wxMethod').textContent=tr('Dua jam siang berturut-turut dengan peluang hujan maksimum paling rendah hari ini atau esok. Masa tempatan kebun. Semak keadaan sebelum keluar.|The two daylight hours in a row with the lowest peak rain chance today or tomorrow. Times are local to the farm. Check conditions before leaving.')
  if(!d.time.includes(wxDay))wxDay=d.time[0]
  const j=d.time.indexOf(wxDay)
  el('wxDays').replaceChildren(...d.time.map(day=>{
    const b=document.createElement('button')
    b.textContent=dayName(day)
    b.setAttribute('aria-pressed',String(day===wxDay))
    b.onclick=()=>{wxDay=day;renderForecast(snapshot);el('wxDays').children[d.time.indexOf(day)].focus({preventScroll:true})}
    return b
  }))
  const metric=el('wxMetric').value
  const values=h[metric],unit=metric==='temperature_2m'?'°C':metric==='wind_speed_10m'?' km/h':'%'
  const min=unit==='°C'?Math.min(0,...values.filter(Number.isFinite)):0
  const max=unit==='%'?100:Math.max(1,...values.filter(Number.isFinite))
  const chart=el('wxHours')
  chart.replaceChildren()
  let first=0
  h.time.forEach((time,i)=>{
    if(!time.startsWith(wxDay))return
    const col=document.createElement('div'),bar=document.createElement('i'),label=document.createElement('span')
    label.textContent=time.slice(11)
    if(time.slice(0,13)===c.time.slice(0,13)){first=chart.children.length;col.className='wxCurrent'}
    bar.style.height=(Number.isFinite(values[i])?100*(values[i]-min)/(max-min):0)+'px'
    col.append(val(values[i],unit),bar,label);chart.append(col)
  })
  chart.dataset.first=first;chart.scrollLeft=chart.children[first]?.offsetLeft||0
  el('wxDayInfo').textContent=[val(d.temperature_2m_min[j],'°C')+' – '+val(d.temperature_2m_max[j],'°C'),
    tr('Matahari terbit |Sunrise ')+(d.sunrise[j]?.slice(11)||'—'),tr('Matahari terbenam |Sunset ')+(d.sunset[j]?.slice(11)||'—')].join(' · ')
}
el('wxMetric').onchange=()=>{if(weatherData||savedWeather)renderForecast(weatherData||savedWeather)}


