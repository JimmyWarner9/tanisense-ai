const symbols={
  twin:'M12 2 2 7v10l10 5 10-5V7zM2 7l10 5 10-5m-10 5v10',
  feed:'M4 5h16v15H4zM7 9h5v4H7zM15 9h2m-2 4h2M7 16h10',
  rekod:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  scan:'M3 8V4h5m8 0h5v4M3 16v4h5m8 0h5v-4M2 12h20',
  map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',
  forecast:'M7 12a5 5 0 1 1 9-4M9 20a4 4 0 0 1 0-8 5 5 0 0 1 10 1 3.5 3.5 0 0 1-1 7Z',
  compare:'M12 2v20M8 5H3v14h5m8-14h5v14h-5',
  assistant:'M4 4h16v13H9l-5 4zM8 9h8m-8 4h5',
  summary:'M5 3h10l4 4v14H5zM8 10h8m-8 4h8m-8 4h5',
  money:'M3 7h17v13H3zM3 7l14-4v4m3 5h-6v4h6',
  lab:'M8 3h8m-6 0v7l-6 10h16l-6-10V3M8 14h8',
  sync:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',
  story:'M12 20V6Q8 2 3 4v14q5-2 9 2 4-4 9-2V4q-5-2-9 2',
  sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  moon:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z',
  leaf:'M4 20L16 8M6 18C0 6 14 6 20 3c0 13-4 19-14 15Z'
}
function glyph(id){
  return '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+symbols[id]+'"/></svg>'
}
function drawDock(){
  el('dock').replaceChildren(...['rekod','map','scan','forecast','assistant'].map(id=>{
    const link=document.createElement('a')
    link.href='#'+id
    link.innerHTML=glyph(id)+'<span>'+tr(pages[id])+'</span>'
    if(currentPage()===id)link.setAttribute('aria-current','page')
    return link
  }))
}
let timer
function toast(message){
  clearTimeout(timer);el('notice').textContent=message;el('notice').hidden=false
  timer=setTimeout(()=>el('notice').hidden=true,3200)
}
function themeLabel(){
  const dark=document.documentElement.classList.contains('dark')
  el('theme').innerHTML=glyph(dark?'sun':'moon')
  el('theme').title=tr(dark?'Mod cerah|Light mode':'Mod gelap|Dark mode')
  el('theme').setAttribute('aria-label',el('theme').title)
  if(document.body.classList.contains('cover'))document.body.append(control)
  else if(matchMedia('(max-width:999px)').matches)el('morePages').append(control)
  else el('appbar').insertBefore(control,el('collapse'))
  const mini=document.body.classList.contains('mini')
  el('collapse').textContent=mini?'»':'«'
  el('collapse').setAttribute('aria-label',tr(mini?'Buka bar sisi|Expand sidebar':'Kecilkan bar sisi|Collapse sidebar'))
}
matchMedia('(max-width:999px)').addEventListener('change',themeLabel)
el('theme').onclick=()=>{
  const dark=document.documentElement.classList.toggle('dark')
  localStorage.setItem('tani-theme',dark?'dark':'light');themeLabel()
}
document.body.classList.toggle('mini',localStorage.getItem('tani-mini')==='true')
el('collapse').onclick=()=>{
  localStorage.setItem('tani-mini',document.body.classList.toggle('mini'))
  themeLabel()
  requestAnimationFrame(()=>atlas?.invalidateSize())
}
function dashboardExtras(now){
  el('dayLine').textContent=date(now,{weekday:'long',day:'numeric',month:'long',year:'numeric'})
  el('skyPlace').textContent=place.name
  el('tempNow').textContent=weatherData?Math.round(weatherData.current.temperature_2m)+'°C':'—'
  el('pinCount').textContent=Object.keys(geo.pins).length+' / '+names.length+tr(' pokok dipetakan| plants mapped')
  const rows=visits.flatMap((list,i)=>list.slice(0,3).map(v=>({v,i}))).sort((a,b)=>b.v.time-a.v.time).slice(0,3)
  el('recent').replaceChildren()
  if(!rows.length){
    el('recent').textContent=tr('Tiada lawatan disimpan. Imbas daun untuk mula merekod.|No saved visits yet. Scan a leaf to start your journal.')
  }
  for(const {v,i} of rows){
    const a=document.createElement('a')
    a.href='#profile';a.onclick=()=>choose(i)
    const name=document.createElement('span'),stamp=document.createElement('time')
    name.textContent=names[i]+' · '+tr(labels[v.status])
    stamp.textContent=date(v.time,{day:'numeric',month:'short'})
    if(v.image){
      const img=new Image();img.src=v.image;img.alt='';a.append(img)
    }
    a.append(name,stamp);el('recent').append(a)
  }
}

// Use a separate preview stream so a cancelled capture preserves the previous review.
const live=el('preview')
let cameraTicket=0
function stopPreview(){
  cameraTicket++
  live.srcObject?.getTracks().forEach(track=>track.stop())
  live.srcObject=null
  live.hidden=el('captureBar').hidden=true
  el('frame').classList.remove('live')
  el('pick').hidden=el('snap').hidden=false
  el('snap').disabled=false
  scanState(prediction)
}
function scanState(p){
  window.coachUpdate?.()
  window.scanExtras?.(p)
  el('inference').hidden=!p?.pending
  el('frame').classList.toggle('pending',!!p?.pending)
  el('lensState').textContent=!live.hidden?tr('Letakkan satu daun dalam bingkai.|Position one leaf inside the frame.'):
    !p?'':p.pending?tr('Menganalisis pada peranti…|Analyzing on device…'):p.reason?tr(p.reason):
    p.error?tr('Model tidak tersedia.|Model unavailable.'):tr('✓ Semakan foto selesai|✓ Photo checks complete')
}
el('snap').onclick=async()=>{
  if(!navigator.mediaDevices?.getUserMedia){el('camera').click();return}
  const ticket=++cameraTicket
  el('snap').disabled=true
  try{
    const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280}},audio:false})
    if(cameraTicket!==ticket){stream.getTracks().forEach(t=>t.stop());return}
    live.srcObject=stream
    live.hidden=el('captureBar').hidden=false
    el('pick').hidden=el('snap').hidden=true
    el('frame').classList.add('live')
    el('capture').disabled=true
    scanState(prediction)
    await live.play()
    if(ticket===cameraTicket)el('capture').disabled=false
  }catch{
    if(ticket!==cameraTicket)return
    stopPreview()
    el('lensState').textContent=tr('Kamera tidak tersedia. Gunakan muat naik atau benarkan akses.|Camera unavailable. Upload a photo or allow camera access.')
  }
}
el('capture').onclick=()=>{
  if(!live.videoWidth)return
  const img=document.createElement('canvas')
  img.width=live.videoWidth;img.height=live.videoHeight
  img.getContext('2d').drawImage(live,0,0)
  stopPreview()
  const ticket=cameraTicket
  img.toBlob(blob=>{if(ticket===cameraTicket&&blob)scan(blob)},'image/jpeg',.94)
}
el('closeCamera').onclick=stopPreview
window.addEventListener('pagehide',stopPreview)
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopPreview()})

const stops=[
 ['story','Kebun keluarga di Perak menjadi titik permulaan TaniSense.|The story begins on a family banana farm in Perak.'],
 ['twin','Terbang di atas kebun ilustrasi. Saiz pokok bukan ukuran sebenar.|Fly over the illustrative grove. Tree sizes are simulated.'],
 ['rekod','Semak senarai pemeriksaan berdasarkan lawatan tersimpan.|Review the inspection queue built from saved visits.'],
 ['scan','Muat naik foto daun. Model ini boleh menolak padanan dan tidak mengesan virus.|Upload a leaf photo. The model can withhold a match and cannot detect viruses.'],
 ['lab','10 daripada 25 padanan sihat dahulu salah. Kini semua 25 memerlukan pemeriksaan semula.|10 of 25 healthy-looking matches were wrong. All 25 now prompt another look.'],
 ['summary','Laporan tujuh hari menggunakan rekod disimpan. Kesan terhadap hasil belum diuji.|The seven-day report uses saved visits. The effect on crop losses remains untested.']
]
let tourIndex=-1,returnHash=''
function renderTour(){
  if(tourIndex>=0&&currentPage()!==stops[tourIndex][0])tourIndex=-1
  window.judgeStep?.()
  el('tour').hidden=tourIndex<0
  document.body.classList.toggle('touring',tourIndex>=0)
  if(tourIndex<0)return
  el('tourStep').textContent='DEMO · '+(tourIndex+1)+' / '+stops.length
  el('tourCopy').textContent=tr(stops[tourIndex][1])
  el('previous').disabled=tourIndex===0
  el('advance').textContent=tr(tourIndex===stops.length-1?'Tamat|Finish':'Seterusnya|Next')
}
function tourTo(i){
  tourIndex=i>=stops.length?-1:i
  const hash=tourIndex<0?returnHash:'#'+stops[tourIndex][0]
  if(location.hash!==hash)history.pushState(null,'',hash)
  route()
  if(tourIndex<0&&document.body.classList.contains('focusMode'))el('exitFocus').click()
}
document.querySelectorAll('.launch').forEach(btn=>btn.onclick=()=>{
  if(tourIndex<0)returnHash=location.hash||'#top'
  tourTo(0)
})
el('previous').onclick=()=>tourTo(tourIndex-1)
el('advance').onclick=()=>tourTo(tourIndex+1)
el('exitTour').onclick=()=>tourTo(-1)
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&tourIndex>=0)tourTo(-1)})
refreshWorkspace()
route()


;(()=>{
  const box=el('contactBox'),body=el('contactBody'),hint=el('contactHint')
  el('contactOpen').onclick=()=>{hint.textContent='';box.showModal();body.focus()}
  el('contactClose').onclick=()=>box.close()
  body.oninput=()=>{hint.textContent='';body.setCustomValidity('')}
  function valid(){
    body.setCustomValidity(body.value.trim()?'':tr('Masukkan mesej dahulu.|Enter a message first.'))
    return body.reportValidity()
  }
  el('contactForm').onsubmit=e=>{
    e.preventDefault()
    if(!valid())return
    hint.textContent=tr('Jika aplikasi e-mel tidak dibuka, salin mesej anda.|If no email app opens, use Copy message.')
    const subject=tr('Maklum balas TaniSense AI|TaniSense AI feedback')
    location.href='mailto:?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body.value.trim())
  }
  el('contactCopy').onclick=async()=>{
    if(!valid())return
    try{
      await navigator.clipboard.writeText(body.value.trim())
      hint.textContent=tr('Mesej disalin.|Message copied.')
    }catch{
      body.focus();body.select()
      hint.textContent=tr('Salin teks yang dipilih secara manual.|Copy the selected text manually.')
    }
  }
})()
