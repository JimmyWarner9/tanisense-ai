'use strict'
let connected=false
const hosted=location.protocol==='https:'
function hostedSession(active){
 if(!hosted)return
 connected=active
 el('taniCloud').checked=active
 window.refreshTani?.()
}
const unavailable='AI awan belum disambung. Gunakan pelayan tempatan dengan OPENAI_API_KEY.|Cloud AI is offline. Start the local server with OPENAI_API_KEY.'
const localMode='Mod tempatan · Jawapan berdasarkan rekod dan ramalan. AI foto memerlukan sambungan.|Local mode · Guided answers use records and forecasts. Photo AI needs a connection.'
function progressText(){
  const [a,b]=visits[selected]
  const prefix=names[selected]+' · '
  if(!b)return prefix+tr('Simpan dua lawatan untuk melihat perubahan warna.|Save two visits to track color changes.')
  const diff=+(a.score-b.score).toFixed(1)
  return prefix+b.score+'% → '+a.score+'% ('+(diff>0?'+':'')+diff+tr(' mata peratusan). Bahagian piksel kuning atau perang. Cahaya dan latar boleh mengubah bacaan.| percentage points). Share of yellow or brown pixels. Lighting and background can affect the reading.')
}
function outlook(){
  if(!weatherData)return tr('Ramalan belum tersedia.|Forecast unavailable.')
  const d=weatherData.daily, rain=d.precipitation_sum
  const peak=Math.max(...rain), day=rain.indexOf(peak)
  const early=rain.slice(0,3).reduce((a,b)=>a+b,0),late=rain.slice(-3).reduce((a,b)=>a+b,0)
  return tr('Hujan tiga hari pertama berbanding tiga hari terakhir: |Rainfall in the first vs last three days: ')+early.toFixed(1)+' / '+late.toFixed(1)+' mm. '+(peak?tr('Hujan paling banyak dijangka pada |Wettest forecast day: ')+d.time[day]+' ('+peak+' mm).':tr('Tiada hujan diramal.|No rain forecast.'))+tr(' Cuaca sahaja tidak mengesahkan penyakit.| Weather alone cannot confirm disease.')
}
function weekly(){
  const now=Date.now(),start=now-7*86400000
  const rows=visits.map(list=>list.filter(v=>v.time>=start&&v.time<=now))
  const count=rows.filter(r=>r.length).length
  const group=status=>rows.flatMap((r,i)=>r[0]?.status===status?[names[i]]:[]).join(', ')||'—'
  return [tr('Lawatan sebenar yang disimpan dalam pelayar ini sahaja|Only visits saved in this browser'),
    date(start,{dateStyle:'medium'})+' – '+date(now,{dateStyle:'medium'}),
    rows.flat().length+tr(' lawatan · | visits · ')+count+tr(' pokok| plants'),
    ...labels.map((l,i)=>tr(l)+' · '+group(i)),
    tr('Ramalan akan datang|Upcoming forecast')+' · '+outlook()].join('\n')
}
function refreshInsights(){
  window.skyUpdate?.()
  window.dailyBrief?.()
  el('outlook').textContent=outlook()
  el('weekly').textContent=weekly()
  el('mode').textContent=connected?tr('AI tersedia · Semua penghantaran perlu disahkan.|AI available · Confirm each upload.'):tr(localMode)
  if(window.inspectionQueue && window.refreshTani)refreshTani()
  el('commentary').textContent=''
}
refreshInsights()
setInterval(refreshInsights,3600000)
if(location.protocol==='http:' && location.hostname==='127.0.0.1'){
  fetch('/api/status').then(r=>r.json()).then(r=>{connected=r.ready;refreshInsights()}).catch(()=>{})
}
el('exportWeek').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([farm.name+'\n'+weekly()+'\n'+el('commentary').textContent],{type:'text/plain;charset=utf-8'}))
  a.download='TaniSense-7d.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
async function consult(task,text,image,chat=false){
  if(!connected)return hosted?tr('Log masuk untuk AI awan.|Sign in for cloud AI.'):tr(unavailable)
  const message=image?'Hantar foto daun ini kepada OpenAI untuk semakan?|Send this leaf photo to OpenAI for review?':'Hantar soalan atau ringkasan rekod dan ramalan kepada OpenAI? Tiada foto atau nota.|Send the question or records summary and forecast to OpenAI? No photos or saved notes.'
  if(!confirm(tr(hosted?(image?message.replaceAll('OpenAI','Cloudflare Workers AI (Gemma)'):'Hantar soalan, soalan terdahulu jika berkaitan, ringkasan lawatan dan ramalan kepada Cloudflare Workers AI (Gemma)? Tiada foto atau nota.|Send the question, previous question if relevant, visit summary and forecast to Cloudflare Workers AI (Gemma)? No photos or notes.'):message)))return chat?null:tr('Dibatalkan.|Cancelled.')
  try{
    const response=await fetch('/api/ask',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({task,text,image,en}),signal:AbortSignal.timeout(45000)})
    if(response.status===401&&hosted)hostedSession(false)
    if(!response.ok){const msg=tr(response.status===429?'Had penggunaan dicapai. Cuba kemudian.|Usage limit reached. Try later.':response.status===401?'Sila log masuk semula.|Please sign in again.':'AI tidak tersedia. Cuba lagi.|AI unavailable. Try again.');if(chat){toast(msg);return null}return msg}
    return (await response.json()).answer
  }catch{return chat?null:tr('AI tidak dapat dihubungi. Cuba lagi.|AI request failed. Try again.')}
}
el('vision').onclick=async()=>{
  const id=generation
  const copy=document.createElement('canvas')
  copy.width=original.width;copy.height=original.height
  copy.getContext('2d').putImageData(original,0,0)
  el('vision').disabled=true
  el('findings').textContent='…'
  const answer=await consult('vision','',copy.toDataURL('image/jpeg',.86))
  if(generation===id)el('findings').textContent=answer
  el('vision').disabled=false
}
el('interpret').onclick=async()=>{
  const summary=weekly()
  el('interpret').disabled=true
  el('commentary').textContent='…'
  const answer=await consult('weekly',summary)
  el('commentary').textContent=summary===weekly()?answer:''
  el('interpret').disabled=false
}
let lastAnswer='',replyLanguage='',showingSaved=false,busy=false,genReady=false,genVersion=''
const genURL='http://127.0.0.1:4174'
const localPage=location.origin==='http://127.0.0.1:4173'
function genLabel(){
 if(hosted){
   const active=connected&&el('taniCloud').checked
   el('genStatus').textContent=tr(active?'Tani · AI generatif|Tani · Generative AI':'Tani · Mod panduan|Tani · Guided mode')
   el('genHint').textContent=tr(active?'Taip soalan anda. Semak jawapan AI dengan pegawai pertanian.|Type your question. Verify AI advice with an agricultural officer.':connected?'Pilih AI awan di bawah soalan untuk menjana jawapan.|Enable cloud AI below the question to generate answers.':'Log masuk untuk menjana jawapan. Panduan tempatan masih tersedia.|Sign in for generative AI. On-device guidance is available.')
   el('genBar').classList.toggle('ready',active)
   el('genConnect').hidden=true
   el('genLogin').hidden=connected
   return
 }
 el('genStatus').textContent=tr(genReady?'Tani BM · AI generatif tempatan|Tani BM · Local generative AI':'Tani BM · Mod panduan|Tani BM · Guided mode')
 if(genReady&&genVersion==='my-2')el('genStatus').textContent+=' · MY 2'
 el('genBar').classList.toggle('ready',genReady)
 el('genHint').textContent=tr(genReady?'Tanya tentang pisang dan gejala dalam Bahasa Melayu. Jawapan AI boleh tersilap.|Ask about banana farming in Malay. Generated answers can be wrong.':'Penjana tempatan tidak bersambung. Rekod dan panduan masih tersedia.|Local generator disconnected. Farm records and guides remain available.')
 el('genConnect').hidden=!localPage||genReady
}
async function checkGenerator(){
 if(!localPage){genLabel();return}
 try{
   const r=await fetch(genURL+'/status',{signal:AbortSignal.timeout(2500)})
   const status=await r.json()
   genReady=r.ok&&status.ready===true
   genVersion=status.version||''
 }catch{genReady=false}
 genLabel()
}
el('genConnect').onclick=checkGenerator
checkGenerator()
setInterval(()=>{if(!document.hidden&&location.hash==='#assistant'&&!busy)checkGenerator()},15000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&location.hash==='#assistant')checkGenerator()})
function answerSource(row){
 if(row.dest==='dosm')return 'OpenDOSM'
 return row.generated?'Tani BM · LoRA':tr(row.cloud?'AI awan|Cloud AI':row.topics?.length?'Panduan tempatan|Local guide':'Pada peranti|On device')
}
const conversation=[]
const shelfKey='ask-tani:'+farmId
let answerShelf=[]
try{
 const rows=JSON.parse(localStorage.getItem(shelfKey)||'[]')
 if(Array.isArray(rows))answerShelf=rows.filter(r=>r&&typeof r.text==='string'&&typeof r.question==='string')
}catch{}
// Same binary word and character features as train-bm.py.
function classifyBM(q){
 const features=new Set()
 for(const word of q.toLowerCase().match(/[a-z0-9]+/g)||[]){
   features.add('w'+word)
   const s='_'+word+'_'
   for(const n of [3,4])for(let i=0;i+n<=s.length;i++)features.add(s.slice(i,i+n))
 }
 const scores=taniBM.labels.map(()=>0)
 let count=0
 for(const key of features){
   if(!Object.hasOwn(taniBM.weights,key))continue
   count++
   taniBM.weights[key].forEach((w,i)=>scores[i]+=w)
 }
 if(!count)return 'help'
 const ranked=scores.map((s,i)=>[s/Math.sqrt(count)+taniBM.bias[i],taniBM.labels[i]]).sort((a,b)=>b[0]-a[0])
 return ranked[0][0]>-350&&ranked[0][0]-ranked[1][0]>90?ranked[0][1]:'help'
}
const bananaGuide={
 variety:'Untuk dimakan segar, antara pilihan ialah Mas, Berangan, Cavendish dan Rastali. Untuk dimasak atau dijadikan kerepek, pertimbangkan Tanduk, Nangka atau Nipah.|Mas, Berangan, Cavendish and Rastali are common choices for fresh fruit. Tanduk, Nangka and Nipah are options for cooking or making chips.',
 harvest:'Periksa kematangan buah dan tempoh penghantaran. Untuk jualan tempatan, panduan Jabatan Pertanian mencadangkan buah yang lebih matang. Untuk perjalanan jauh, pilih buah yang sudah matang tetapi masih pada peringkat awal. Foto daun sahaja tidak menentukan masa tuaian.|Consider fruit maturity and travel time. The Department of Agriculture suggests later maturity for local sales and earlier maturity for long journeys. A leaf photo alone cannot determine harvest readiness.',
 handling:'Alas tempat meletakkan tandan dengan bahan lembut seperti daun pisang. Turunkan tandan perlahan-lahan dan elakkan hentakan supaya buah kurang lebam.|Cushion the landing area with soft material such as banana leaves. Lower bunches gently and avoid impacts to reduce bruising.',
 grading:'Asingkan buah mengikut varieti dahulu. Kumpulkan buah yang seragam dari segi saiz dan kematangan. Periksa kesegaran, kebersihan dan kerosakan. Rujuk jadual varieti dalam panduan untuk ukuran khusus.|Separate varieties first. Group fruit by similar size and maturity, checking freshness, cleanliness and damage. Consult the variety tables in the guide for specific measurements.'
}
function taniTopic(q){
 const lower=q.toLowerCase()
 if(/harga|market price|price of|banana price/.test(lower))return 'price'
 if(/(?:hantar|bawa|angkut).*tandan/.test(lower))return 'handling'
 if(/(?:di mana|dimana|kat mana).*(kebun|ladang)/.test(lower))return 'map'
 if(/status.*(kebun|ladang)/.test(lower))return 'today'
 if(/pokok.*dilawat/.test(lower))return 'plant'
 if(/virus|disease|penyakit|sakit|layu|jangkit|bintik|racun|ubat/.test(lower))return 'disease'
 if(/\b(harvest|tuai|menuai|dituai|matang|petik|tuaian|penuaian)\b/.test(lower)&&!/lepas|selepas|after|post.harvest/.test(lower))return 'harvest'
 if(/lebam|bungkus|angkut|handling|bruis|lepas (tuai|petik)|selepas (tuai|menuai)|post.harvest/.test(lower))return 'handling'
 if(/gred|grading|grade fruit/.test(lower))return 'grading'
 if(/variet|kultivar|cultivar|jenis pisang|kerepek|berangan|tanduk/.test(lower))return 'variety'
 if(/kabur|blur|imbas|camera|kamera|foto ditolak|take a photo/.test(lower))return 'photo'
 if(/\b(hello|hai|salam|assalamualaikum)\b/.test(lower)&&lower.split(' ').length<=3)return 'today'
 const prediction=classifyBM(lower)
 if(prediction!=='help'&&(!en||/\b(pisang|kebun|pokok|tani|ladang|buah|daun|nak|apa|mana|bila|boleh|kat|saya|ni|ke|tak|hujan|cuaca)\b/.test(lower)))return prediction
 const rules=[
  ['disease',/virus|disease|penyakit|sakit/],
  ['visit',/visit time|masa lawatan|when.*(visit|inspect|go)|waktu|(?:bila|pukul|masa).*(kebun|ladang|periksa|lawatan)/],
  ['research',/research|kajian|paper|rujukan|library/],
  ['money',/income|expense|profit|cash|duit|belanja|jualan|kewangan|tunai/],
  ['map',/map|peta|lokasi|location|pin /],
  ['weather',/weather|rain|hujan|cuaca|humidity|kelembapan|suhu|temp|wind|angin/],
  ['weekly',/weekly|minggu|laporan|report|7 hari/],
  ['progress',/progress|change|warna|perubahan|compare|banding|beza (gambar|foto)|makin (kuning|perang)/],
  ['inspect',/inspect|periksa|check|susulan|tugas|dahulukan/],
  ['plant',/plant|pokok|leaf|daun|rekod|record|\b[a-j]-?\d{1,2}\b/],
  ['today',/keadaan|today|hari ini|farm status|hello|hai|summary|ringkasan/]
 ]
 return rules.find(([,re])=>re.test(q.toLowerCase()))?.[0]||'help'
}
function farmBrief(){
 const {entries,recorded}=inspectionQueue()
 const flagged=visits.filter(row=>row[0]?.status===1).length
 return recorded+' / '+names.length+tr(' pokok dilawati · | plants visited · ')+flagged+tr(' ditanda untuk diperiksa · | marked for inspection · ')+entries.length+tr(' dalam senarai tugas| in the queue')
}
function taniLocal(topic,i){
 if(topic==='price')return [tr('Saya tiada data harga pasaran semasa. Buku tunai hanya menunjukkan jualan yang anda rekodkan.|I do not have live market prices. The cash book shows only sales you recorded.'),'money']
 if(Object.hasOwn(bananaGuide,topic))return [tr(bananaGuide[topic]),'guide']
 if(topic==='photo')return [tr('Isi bingkai dengan satu daun. Gunakan cahaya sekata, elakkan silau dan pastikan urat daun jelas sebelum mengambil gambar. Untuk perbandingan, ulang sudut yang sama.|Fill the frame with one leaf. Use even light, avoid glare and make sure the veins are in focus. Repeat the same angle for comparisons.'),'scan']
 const v=visits[i][0],prev=visits[i][1],name=[names[i],profiles[i]?.name,profiles[i]?.zone].filter(Boolean).join(' · ')
 const queue=inspectionQueue().entries
 const reason=queue.find(item=>item.i===i)
 const visit=v?[name,date(v.time),tr(labels[v.status]),v.note,leafText(v.ml),reason&&tr(reason.reason)].filter(Boolean).join('\n'):name+' · '+tr('Belum ada lawatan. Simpan foto pertama untuk mula menjejak perubahan.|No visit yet. Save a first photo to start tracking changes.')
 switch(topic){
   case 'plant':return [visit,v?'profile':'scan']
   case 'progress':{
     if(!prev)return [name+' · '+tr('Dua lawatan diperlukan untuk membandingkan warna.|Two saved visits are needed to compare colour.'),'compare']
     const change=+(v.score-prev.score).toFixed(1)
     return [name+' · '+prev.score+'% → '+v.score+'% ('+(change>0?'+':'')+change+tr(' mata peratusan). Piksel kuning atau perang boleh berubah mengikut cahaya dan latar.| percentage points). Lighting and background can affect yellow or brown pixel readings.'),'compare']
   }
   case 'today':return [farmBrief()+'\n'+(queue.length?tr('Mulakan dengan |Start with ')+names[queue[0].i]+' · '+tr(queue[0].reason):tr('Tiada susulan dalam senarai.|No follow-ups in the queue.')),'rekod']
   case 'inspect':return [queue.length?queue.slice(0,5).map((r,k)=>(k+1)+'. '+names[r.i]+' · '+tr(r.reason)).join('\n')+(queue.length>5?'\n+'+(queue.length-5)+tr(' lagi di papan pemuka.| more on the dashboard.'):''):tr('Tiada susulan. Data contoh dikecualikan.|No follow-ups. Demo counts are excluded.'),'rekod']
   case 'visit':return [weatherData?[place.name,el('wxWindow').textContent,el('wxMethod').textContent].join('\n'):tr('Segarkan ramalan untuk merancang lawatan.|Refresh the forecast to plan a visit.'),'forecast']
   case 'weather':return [weatherData?[place.name,el('met').textContent,el('wxTemp').textContent+' · '+tr('Kelembapan |Humidity ')+weatherData.current.relative_humidity_2m+'%',outlook()].join('\n'):tr('Tiada ramalan semasa. Cuba segarkan cuaca.|No current forecast. Try refreshing the weather.'),'forecast']
   case 'weekly':return [weekly(),'summary']
   case 'map':return [place.name+' · '+Object.keys(geo.pins).length+' / '+names.length+tr(' pokok dipetakan. | plants mapped. ')+name+tr(geo.pins[i]?' mempunyai pin.| has a saved pin.':' belum dipetakan.| has no saved pin.'),'map']
   case 'money':{
     const sum=kind=>book.reduce((n,row)=>n+(row.kind===kind?row.amount:0),0)
     return [book.length?[tr('Jualan |Income ')+money(sum('income')),tr('Belanja |Expenses ')+money(sum('expense')),tr('Tunai bersih |Net cash ')+money(sum('income')-sum('expense')),tr('Anggaran kerugian berasingan |Separate loss estimate ')+money(sum('loss'))].join('\n'):tr('Belum ada rekod kewangan untuk kebun ini.|No cash book entries for this farm yet.'),'money']
   }
   case 'research':{
     const items=(window.libraryPapers||[]).filter(r=>r.topic.includes('farm')).slice(0,3)
     return [tr('Kajian pertanian dalam perpustakaan anda|Agriculture in your library')+'\n'+items.map(r=>'• '+r.title).join('\n'),'feed']
   }
   case 'disease':return [tr('TaniSense tidak dapat mengesahkan virus. Simpan foto daun dan keseluruhan pokok serta tarikh perubahan untuk semakan pegawai pertanian.|TaniSense cannot confirm a virus. Keep dated photos of the affected leaf and whole plant for an agricultural adviser.'),'scan']
   default:return [tr('Cuba “Rekod B-03”, “Bila boleh lawat kebun?” atau “Pokok mana perlu diperiksa?”|Try “Show B-03”, “When should I visit?” or “Which plants need inspection?”'),'rekod']
 }
}
function replyButton(text,fn){
 const b=document.createElement('button');b.textContent=text;b.onclick=fn;return b
}
function saveAnswer(row){
 const exists=answerShelf.some(a=>a.id===row.id)
 const next=exists?answerShelf.filter(a=>a.id!==row.id):[row,...answerShelf]
 try{localStorage.setItem(shelfKey,JSON.stringify(next));answerShelf=next}
 catch{toast(tr('Storan penuh.|Storage full.'));return}
 renderTani()
 toast(tr(exists?'Dibuang daripada simpanan|Removed from saved answers':'Jawapan disimpan pada peranti ini|Answer saved on this device'))
}
function renderTani(){
 const list=showingSaved?answerShelf:conversation
 el('taniChat').setAttribute('aria-pressed',String(!showingSaved))
 el('taniSaved').setAttribute('aria-pressed',String(showingSaved))
 el('taniSaved').textContent=tr('Disimpan|Saved')+' · '+answerShelf.length
 el('taniClear').disabled=busy||!conversation.length||showingSaved
 el('taniDownload').disabled=busy||!list.length
 el('taniShelf').hidden=!showingSaved;el('chat').hidden=showingSaved
 const box=showingSaved?el('taniShelf'):el('chat')
 const scroll=box.scrollTop
 box.replaceChildren()
 if(!list.length)box.textContent=tr(showingSaved?'Simpan jawapan untuk dibaca di sini.|Save an answer to read it here.':'Tanya tentang pokok, cuaca atau lawatan seterusnya.|Ask about a plant, the weather or your next visit.')
 for(const row of list){
   const q=document.createElement('p'),a=document.createElement('p'),meta=document.createElement('div')
   q.className='user';q.textContent=row.question;a.textContent=row.text
   meta.className='taniMeta'
   box.append(q,a)
   if(row.pending)continue
   const source=document.createElement('span')
   source.textContent=answerSource(row)+(row.dest==='dosm'?'':' · '+names[row.i])+' · '+date(row.time,{dateStyle:'short',timeStyle:'short'})
   meta.append(source)
   if(row.dest==='dosm'){
     for(const [key,label] of [['area','Keluasan|Area'],['production','Pengeluaran|Production']]){
       const link=document.createElement('a')
       link.href='https://open.dosm.gov.my/ms-MY/data-catalogue/crops_district_'+key
       link.textContent='DOSM · '+tr(label);link.target='_blank';link.rel='noreferrer';meta.append(link)
     }
   }
   if(row.dest==='guide'){
     const guide=document.createElement('a')
     guide.href='https://www.doa.gov.my/doa/resources/aktiviti_sumber/sumber_awam/penerbitan/pakej_teknologi/buah/pt_pisang_2009.pdf'
     guide.target='_blank';guide.rel='noreferrer';guide.textContent='Jabatan Pertanian · Pisang (2009)'
     const issue=['moko','nekrosis','buahgelap'].includes(row.topics?.[0])?'10':['vaskular','klorosis','pucuk','tisu','fusarium'].includes(row.topics?.[0])?'12':null
     if(issue){
       guide.href='https://www.doa.gov.my/doa/resources/aktiviti_sumber/sumber_awam/maklumat_biosekuriti/poster_info_diagnostik_edisi_'+issue+'2025.pdf'
       guide.textContent='Jabatan Pertanian · Info Diagnostik '+issue+'/2025'
     }
     meta.append(guide)
   }
   if(Object.hasOwn(pages,row.dest)||row.dest==='profile'){
     const jump=document.createElement('a')
     jump.textContent=tr(pages[row.dest]||'Rekod pokok|Plant record');jump.href='#'+row.dest
     jump.onclick=e=>{
       if(row.dest==='feed'){e.preventDefault();openLibrary('farm')}
       if(['scan','profile','compare','map'].includes(row.dest))choose(row.i)
     }
     meta.append(jump)
   }
   const saved=answerShelf.some(a=>a.id===row.id)
   const star=replyButton(tr(saved?'Buang simpanan|Unsave':'Simpan|Save'),()=>saveAnswer(row))
   star.className='cmd-saved';star.setAttribute('aria-pressed',String(saved))
   const copy=replyButton(tr('Salin|Copy'),async()=>{
     try{await navigator.clipboard.writeText(row.text);toast(tr('Disalin|Copied'))}
     catch{toast(tr('Pilih teks untuk disalin.|Select the text to copy it.'))}
   })
   copy.className='taniCopy'
   meta.append(star,copy);box.append(meta)
 }
 box.scrollTop=scroll
}
window.refreshTani=()=>{
 genLabel()
 el('taniFarm').textContent=farm.name+' · '+place.name
 el('taniHello').textContent=tr('Selamat datang|Welcome')+(farm.owner?', '+farm.owner:'')
 el('taniBrief').textContent=farmBrief()
 el('taniPlant').replaceChildren(...names.map((n,i)=>new Option([n,profiles[i]?.name].filter(Boolean).join(' · '),i)))
 el('taniPlant').value=selected
 el('question').placeholder=tr('Contoh: Pokok mana perlu diperiksa?|Which plants need inspection?')
 el('cloudOption').hidden=!connected
 if(!connected)el('taniCloud').checked=false
 el('mode').textContent=el('taniCloud').checked?tr('Sahkan sebelum menghantar.|Confirm before sending.'):tr('Jawapan tempatan berdasarkan rekod dan ramalan.|Local answers use farm records and forecasts.')
 renderTani()
}
el('taniCloud').onchange=()=>refreshTani()
el('taniPlant').onchange=e=>{choose(+e.target.value);refreshTani()}
el('taniChat').onclick=()=>{showingSaved=false;renderTani()}
el('taniSaved').onclick=()=>{showingSaved=true;renderTani()}
el('taniClear').onclick=()=>{
 if(!confirm(tr('Kosongkan perbualan? Jawapan disimpan kekal.|Clear chat? Saved answers will remain.')))return
 conversation.length=0;lastAnswer='';renderTani();window.assistantLinks?.()
}
el('taniDownload').onclick=()=>{
 const data=(showingSaved?answerShelf:conversation).map(r=>[date(r.time),names[r.i],answerSource(r),r.question,r.text].join('\n'))
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([[farm.name,...data].join('\n\n')],{type:'text/plain;charset=utf-8'}))
 link.download='TaniSense-chat.txt';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
}
function countQuestion(){el('questionLength').textContent=el('question').value.length+' / 900'}
el('question').oninput=countQuestion
el('question').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();el('ask').requestSubmit()}}
async function askTani(q,topic){
 if(!q||busy)return
 const token=q.match(/\b([a-z])[- ]?(\d{1,3})\b/i)
 const i=token?names.indexOf(token[1].toUpperCase()+'-'+token[2].padStart(2,'0')):selected
 const cloud=!topic&&connected&&el('taniCloud').checked
 const key=topic||taniTopic(q)
 const [text,dest]=i<0?[tr('ID pokok tidak dijumpai di kebun ini.|Plant ID not found on this farm.'),'map']:taniLocal(key,i)
 const row={id:Date.now(),time:Date.now(),question:q,i:i<0?selected:i,dest,text,cloud:false,lang:en?'en-MY':'ms-MY'}
 showingSaved=false;conversation.push(row)
 const malay=!en||/\b(pisang|kebun|tandan|tanah|buah|pokok|daun|bagaimana|macam|saya|apa|bila|kenapa|boleh|nak|pula|tuai)\b/i.test(q)
 const grounded=/sigatoka|panama|fusarium|tr4|virus|penyakit|moko|racun|ubat|bintik|layu|tompok|saliran|takung|kuning|lembap.*penyakit|terkulai|sulur|tandan|tuai|gred|kerepek|varieti|lebam|tanah|kering|baja|klorosis|nekrosis|vaskular|nematod|sisir|jejari|rumpai|jantung pisang|pisang embun|layu bakteria|isi buah|daun muda|rondaan/i.test(q)
 const lookup=['today','inspect','map','plant','progress','weekly','research','weather','money','visit'].includes(key)
 const follow=/^(?:dan |jadi |tapi )?(?:lepas tu|apa lagi|kemudian|seterusnya|yang tadi|macam mana pula|boleh (?:jelaskan|terangkan|ringkaskan)|kenapa|ringkas)[ ?.!,]*$/i.test(q)
 const stats=!topic&&malaysiaStatistics(q)
 if(stats){
   row.text=stats;row.dest='dosm'
 }else if(!topic&&!cloud&&genReady&&(malay||grounded||follow)&&i>=0&&(!lookup||grounded||follow)){
   busy=row.pending=el('send').disabled=true
   row.text=tr('Tani sedang menjana jawapan…|Tani is generating an answer…')
   renderTani();el('chat').scrollTop=el('chat').scrollHeight
   try{
     const prior=conversation.at(-2)
     const r=await fetch(genURL+'/answer',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(45000),
       body:JSON.stringify({question:/ringkas/i.test(q)?q.slice(0,870)+' Jawab dalam satu ayat.':q,previous:follow&&prior?.i===i?prior.topics||[]:[]})})
     if(!r.ok)throw Error()
     const result=await r.json()
     row.text=result.answer||text
     if(result.answer){
       row.lang='ms-MY';row.generated=result.generated;row.topics=result.topics
       row.dest=result.topics.some(t=>['sigatoka','fusarium','saliran','tapak','sulur','kerepek','varieti','tandan','tuai','lebam','gred','moko','nekrosis','buahgelap','vaskular','klorosis','pucuk','tisu','sigatokamatang','pantau','nematod','sisir','embun','rumpai','jantung','waktutuai'].includes(t))?'guide':dest
     }
   }catch{row.text=text;checkGenerator();toast(tr('Menggunakan panduan tempatan.|Using local guidance.'))}
   finally{busy=row.pending=el('send').disabled=false}
 }else if(cloud&&i>=0){
   busy=row.pending=el('send').disabled=true;row.text=tr('Menunggu jawapan…|Waiting for an answer…')
   renderTani()
   const answer=await consult('chat',(q+'\n'+(hosted&&follow&&conversation.at(-2)?.i===i?'Previous question: '+conversation.at(-2).question+'\n':'')+names[i]+'\n'+(i===selected?progressText():'')+'\n'+weekly()).slice(0,4400),null,true)
   busy=row.pending=el('send').disabled=false
   row.text=answer||text;row.cloud=!!answer
   if(answer&&dest==='guide')row.dest='feed'
   if(!answer)toast(tr('Jawapan tempatan digunakan.|Using an on-device answer.'))
 }
 lastAnswer=row.text;replyLanguage=row.lang
 renderTani();el('chat').scrollTop=el('chat').scrollHeight
 window.assistantLinks?.()
}
document.querySelectorAll('[data-topic]').forEach(btn=>btn.onclick=()=>askTani(btn.textContent,btn.dataset.topic))
el('malaysiaExamples').onclick=el('bmExamples').onclick=e=>{
 const button=e.target.closest('button')
 if(button)askTani(button.textContent)
}
el('ask').onsubmit=e=>{
 e.preventDefault()
 if(busy)return
 const q=el('question').value.trim()
 el('question').value='';countQuestion();askTani(q)
}

const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition
el('mic').onclick=()=>{
  const info=el('voiceInfo')
  if(!Recognition){info.textContent=tr('Gunakan mikrofon papan kekunci.|Use keyboard dictation.');return}
  if(!confirm(tr('Pelayar mungkin menghantar audio untuk transkripsi. Teruskan?|Your browser may send audio for transcription. Continue?')))return
  const rec=new Recognition()
  window.voicePulse?.('listen')
  rec.lang=en?'en-MY':'ms-MY'
  rec.onresult=e=>{el('question').value=e.results[0][0].transcript.slice(0,900);countQuestion();info.textContent=tr('Semak sebelum bertanya.|Review before asking.')}
  rec.onerror=()=>info.textContent=tr('Cuba mikrofon papan kekunci.|Try keyboard dictation.')
  rec.onend=()=>{el('mic').disabled=false;window.voicePulse?.('idle')}
  el('mic').disabled=true
  info.textContent=tr('Mendengar…|Listening…')
  try{rec.start()}catch{rec.onerror();rec.onend()}
}
el('speak').onclick=()=>{
  if(!window.speechSynthesis){el('voiceInfo').textContent=tr('Audio tidak tersedia.|Speech unavailable.');return}
  speechSynthesis.cancel()
  const u=new SpeechSynthesisUtterance(lastAnswer||weekly())
  u.lang=lastAnswer?replyLanguage:(en?'en-MY':'ms-MY')
  u.onstart=()=>window.voicePulse?.('speak')
  u.onend=u.onerror=()=>window.voicePulse?.('idle')
  speechSynthesis.speak(u)
}



