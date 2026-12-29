// Curated research notes and separate bibliographic discovery. Never send farm data.
;(()=>{
const topics={all:'Semua|All',foundation:'Model asas|Foundation models',vision:'Penglihatan komputer|Computer vision',farm:'Pertanian|Agriculture',evaluation:'Penilaian|Evaluation'}
const types={selected:'PiPress → arXiv',paper:'arXiv',local:'TaniSense',remote:'Crossref'}
const notes=[
  ['2607.18695','2026-07-21','foundation vision','selected','Gare et al.',
    'Adakah model melihat imej atau hanya membaca nama kelas?|Does the model see the image or rely on the class name?',
    'Dalam ujian ImageNet ini, ketepatan jatuh daripada 59.5% kepada 15.5% apabila nama kelas dibuang daripada arahan.|In one ImageNet experiment, accuracy dropped from 59.5% to 15.5% when the authors removed class names from text prompts.',
    'Uji penerangan AI tanpa membocorkan label sebenar.|Test AI explanations without revealing the reference label.',
    'Kajian ini menggunakan model bahasa dan imej. Pengimbas kami menggunakan pengelas imej sahaja.|The paper tests vision-language prompts. Our local scanner uses an image classifier without text prompts.'],
  ['2607.18773','2026-07-21','vision','selected','Rahi et al.',
    'Panduan visual semasa latihan sahaja|Teaching a classifier where to look during training',
    'Model guru menerima topeng kawasan semasa latihan. Model pelajar hanya memerlukan imej untuk membuat ramalan.|The researchers train a teacher with annotated regions, then transfer its behavior to a student that only needs an image at inference.',
    'Bandingkan prestasi dengan dan tanpa anotasi daun pada data berasingan.|A possible experiment would compare leaf classifiers trained with and without region annotations.',
    'Kajian ini menggunakan imej kulit manusia. Keberkesanan pada daun belum diuji.|The study concerns skin images. It provides no evidence of effectiveness on banana leaves.'],
  ['2304.07193','2023-04-14','foundation vision','paper','Oquab et al.',
    'DINOv2 dan ciri visual serba guna|DINOv2 and reusable visual features',
    'DINOv2 mempelajari ciri visual melalui latihan kendiri untuk pelbagai tugas imej.|DINOv2 learns visual representations through self-supervision for reuse across image tasks.',
    'Uji ciri DINOv2 dan MobileNetV3 pada pembahagian data yang sama.|Compare DINOv2 and MobileNetV3 features using identical data splits.',
    'Tiada keputusan DINOv2 tempatan. Masa inferens telefon belum diukur.|TaniSense has no DINOv2 benchmark or phone latency measurements.'],
  ['1905.02244','2019-05-06','vision','paper','Howard et al.',
    'Mengapa memilih MobileNetV3?|Why choose MobileNetV3?',
    'Penulis mereka bentuk rangkaian visual dengan mengambil kira masa pemprosesan CPU mudah alih.|The authors optimized visual network designs around mobile CPU latency.',
    'TaniSense menggunakan pengekod Small dengan pengelas linear.|TaniSense uses the Small encoder with a fitted linear classifier.',
    'Prestasi peranti sebenar bergantung pada pelayar dan perkakasan.|Our desktop browser timing cannot establish performance on a farmer’s phone.'],
  ['#lab','2026-12-24','farm evaluation','local','TaniSense · Chrome',
    'Mengapa pengimbas tidak mengesahkan pokok sihat|Why the scanner withholds healthy-looking matches',
    '10 daripada 25 padanan sihat dalam ujian pelayar mempunyai label penyakit.|In our browser test, 10 of the 25 healthy-looking matches had disease labels.',
    'Kami kini menahan semua 25 padanan tersebut. Ini turut menahan 15 padanan yang betul.|We withheld all 25 results, including 15 correct ones. This changes what the user sees.',
    'Kami menggunakan semula set ujian. Ujian ladang bebas masih diperlukan.|The same test set informed and evaluated the decision. Independent farm testing is still pending.'],
  ['ml/README.txt','2026-12-24','farm evaluation vision','local','TaniSense · Python',
    'Model daun dan batasan set data|What the banana leaf model can measure',
    'Pengelas memilih label yang betul untuk 204 daripada 258 foto ujian.|The classifier matched 204 of 258 held-out labels before filtering.',
    'Data meliputi tiga kelas sahaja. Bandingkan ketepatan mengikut kelas.|The dataset covers three classes. Check class-level results alongside overall accuracy.',
    'Tiada kelas virus. Penjimatan hasil belum diukur.|No class covers viruses, and the test did not measure crop savings.']
].map(([id,day,topic,type,author,title,summary,meaning,limit])=>({id,day,topic,type,author,title,summary,meaning,limit,url:type==='local'?id:'https://arxiv.org/abs/'+id}))
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem('library-'+k))||f}catch{return f}}
const cache=read('cache-v2',{items:[],time:0}),stars=read('stars',{})
let selectedTopic='foundation',savedOnly=false,limit=8,pending=false,failed=[],storageError=false
const searches={
  foundation:['foundation models artificial intelligence',/foundation models?|large language models?/i],
  vision:['computer vision image classification',/computer vision|image classification|object detection/i],
  farm:['banana plant disease detection',/banana|plant disease|crop disease/i],
  evaluation:['machine learning model evaluation benchmark',/benchmark|evaluation|validation/i]
}
const readingGuides={
  foundation:['Bandingkan ciri terlatih dengan pengekod MobileNetV3 pada foto yang sama.|Compare the representation with the MobileNetV3 encoder on identical photos.',
    'Ujian umum tidak mengukur masa pemprosesan pada telefon petani.|General benchmarks do not establish latency on a farmer’s phone.'],
  vision:['Semak cara model mengendalikan cahaya, latar dan daun yang terlindung.|Look for tests with uneven lighting, distracting backgrounds and partially hidden leaves.',
    'Prestasi pada gambar bersih mungkin berbeza di ladang.|Results on clean images may not transfer to field photos.'],
  farm:['Semak tanaman, lokasi dan kaedah pengesahan label sebelum membandingkan keputusan.|Check crop, region and how the authors confirmed labels before comparing results.',
    'Keputusan daripada varieti lain tidak mengesahkan prestasi di Kampung Bekor.|Results for other cultivars cannot verify performance in Kampung Bekor.'],
  evaluation:['Semak pemisahan data mengikut pokok dan ladang serta kadar penolakan keputusan.|Check whether plants and farms were separated across splits and how abstentions were counted.',
    'Ketepatan bagi keputusan terpilih sahaja tidak mengukur liputan.|Accuracy on accepted predictions alone leaves coverage unknown.']
}
const expanded=new Set()
function save(k,data){
  try{localStorage.setItem('library-'+k,JSON.stringify(data));storageError=false;return true}
  catch{storageError=true;return false}
}
function excerpt(raw){
  const text=String(raw||'').replace(/<[^>]*>/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/\s+/g,' ').trim().replace(/^abstract\b[:. ]*/i,'')
  if(!text)return ''
  const words=text.split(' ')
  return words.slice(0,24).join(' ')+(words.length>24?'…':'')
}
function summaryFor(item){
  if(item.type!=='remote')return tr(item.summary)
  if(item.preview)return tr('Petikan abstrak · |Abstract excerpt · ')+item.preview
  return tr('Tiada abstrak dalam Crossref. Buka sumber untuk membaca hasil kajian.|Crossref supplied no abstract. Open the source to read the findings.')
}
function analysisFor(item){
  if(item.type!=='remote')return [tr(item.meaning),tr(item.limit)]
  const guide=readingGuides[item.topic.split(' ')[0]]||readingGuides.evaluation
  const text=item.title+' '+(item.preview||'')
  const checks=[
    [/systematic review|survey|meta-analysis/i,'Semak tarikh carian dan kriteria pemilihan kajian.|Check search dates and study inclusion criteria.'],
    [/segmentation|localization/i,'Adakah kawasan ditanda oleh pakar dan dinilai pada foto baharu?|Were the regions marked by experts and evaluated on new photos?'],
    [/lightweight|mobile|edge device/i,'Semak saiz model dan masa inferens pada perkakasan sebenar.|Check model size and measured inference time on real hardware.'],
    [/accuracy|classification|detection/i,'Cari ralat setiap kelas, termasuk kes yang terlepas.|Look for per-class errors, including missed cases.']
  ]
  const check=checks.find(([pattern])=>pattern.test(text))
  return [tr(guide[0])+(check?' '+tr(check[1]):''),tr(guide[1])+' '+tr('Panduan bacaan berdasarkan metadata sahaja.|Reading guidance is based on metadata only.')]
}
function tag(name,text,cls){
  const node=document.createElement(name)
  node.textContent=text
  if(cls)node.className=cls
  return node
}
function safeLink(item){
  if(item.type==='remote')return 'https://doi.org/'+encodeURI(item.id).replaceAll('#','%23').replaceAll('?','%3F')
  return item.id==='#lab'||item.id==='ml/README.txt'?item.id:'https://arxiv.org/abs/'+encodeURIComponent(item.id)
}
function card(item){
  const article=tag('article',''),head=tag('div','','paperMeta')
  const star=tag('button',stars[item.id]?'★':'☆')
  star.setAttribute('aria-label',tr(stars[item.id]?'Buang simpanan|Remove bookmark':'Simpan|Bookmark')+' '+item.title)
  star.setAttribute('aria-pressed',String(!!stars[item.id]))
  star.onclick=()=>{
    const before=stars[item.id]
    if(before)delete stars[item.id];else stars[item.id]=item
    if(!save('stars',stars)){
      if(before)stars[item.id]=before;else delete stars[item.id]
      toast(tr('Storan penuh. Perubahan tidak disimpan.|Storage full. Bookmark change not saved.'))
      return
    }
    toast(before?tr('Simpanan dibuang|Bookmark removed'):tr('Disimpan untuk bacaan luar talian|Saved for offline reading'))
    if(savedOnly)render()
    else{
      const updated=card(item)
      article.replaceWith(updated)
      updated.querySelector('button').focus({preventScroll:true})
      updateSaved()
    }
  }
  const stamp=tag('time',item.day);stamp.dateTime=item.day
  head.append(tag('small',types[item.type]),stamp,star)
  article.append(head,tag('h3',item.type==='remote'?item.title:tr(item.title)),tag('p',item.author,'byline'))
  article.append(tag('p',summaryFor(item),'paperText'))
  const sections=analysisFor(item)
  const headings=[item.type==='remote'?'Panduan analisis|Analysis guide':'Implikasi untuk kebun|What this means for the farm','Batasan|Limitations']
  sections.forEach((text,i)=>{
    const d=tag('details',''),key=item.id+':'+i
    d.open=expanded.has(key)
    d.ontoggle=()=>{if(d.isConnected){if(d.open)expanded.add(key);else expanded.delete(key)}}
    d.append(tag('summary',tr(headings[i])),tag('p',text))
    article.append(d)
  })
  const a=tag('a',tr(item.type==='local'?'Lihat bukti|Inspect evidence':'Sumber asal|Original source'))
  a.href=safeLink(item)
  if(item.type==='remote')a.title=item.id
  if(!item.id.startsWith('#')){a.target='_blank';a.rel='noreferrer'}
  article.append(a)
  return article
}
function updateSaved(){
  const n=Object.keys(stars).length
  el('shelfCount').textContent=n?n+tr(n===1?' kajian disimpan| saved paper':' kajian disimpan| saved papers'):tr('Bintang untuk baca kemudian|Star papers to read later')
  el('savedShelf').textContent=tr('Disimpan|Saved')+' · '+n
  el('exportShelf').disabled=!n
  el('bookmarks').setAttribute('aria-pressed',String(savedOnly))
  el('bookmarks').textContent=tr(savedOnly?'Semua kajian|All papers':'Disimpan|Saved')
}
window.openLibrary=mode=>{
  el('clearFeed').click()
  savedOnly=mode==='saved'
  selectedTopic=mode==='farm'?'farm':'all'
  resetLimit()
  if(location.hash!=='#feed')location.hash='feed'
  else el('feedCount').scrollIntoView({block:'center'})
}
for(const button of document.querySelectorAll('[data-library]'))button.onclick=()=>openLibrary(button.dataset.library)
el('libraryCommands').onclick=()=>el('paletteButton').click()
el('exportShelf').onclick=()=>{
  const entries=Object.values(stars).map(item=>[
    item.type==='remote'?item.title:tr(item.title),item.author,item.day,
    new URL(safeLink(item),location.href).href
  ].filter(Boolean).join('\n'))
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([entries.join('\n\n')],{type:'text/plain;charset=utf-8'}))
  a.download='TaniSense-library.txt'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function render(){
  const byId=new Map()
  for(const item of [...Object.values(stars),...notes,...cache.items]){
    const prev=byId.get(item.id)
    byId.set(item.id,prev?{...item,topic:[...new Set((prev.topic+' '+item.topic).split(' '))].join(' '),preview:item.preview||prev.preview}:item)
  }
  const all=[...byId.values()]
  const query=el('paperQuery').value.toLowerCase().trim(),kind=el('paperType').value
  const start=el('paperFrom').value,end=el('paperTo').value,order=el('paperOrder').value
  const filtered=all.filter(x=>(!savedOnly||stars[x.id])&&(!kind||kind===x.type)&&(!start||x.day>=start)&&(!end||x.day<=end)&&[x.title,x.author,x.summary,x.preview,x.id,x.meaning,x.limit,types[x.type]].join(' ').toLowerCase().includes(query))
  const matches=(x,k)=>k==='all'||x.topic.split(' ').includes(k)
  el('topics').replaceChildren(...Object.keys(topics).map(k=>{
    const b=tag('button',tr(topics[k])+' · '+filtered.filter(x=>matches(x,k)).length)
    b.setAttribute('aria-pressed',String(k===selectedTopic))
    b.onclick=()=>{selectedTopic=k;resetLimit()}
    return b
  }))
  const items=filtered.filter(x=>matches(x,selectedTopic))
  items.sort((a,b)=>(order==='review'?Number(!!b.meaning)-Number(!!a.meaning):0)||(order==='early'?1:-1)*a.day.localeCompare(b.day))
  updateSaved()
  el('pullPapers').disabled=pending
  el('feedSource').textContent=(navigator.onLine?'':tr('Luar talian · |Offline · '))+tr('Pilihan PiPress dikurasi secara manual. |PiPress selections are curated manually. ')+(pending?tr('Memuatkan Crossref…|Checking Crossref…'):failed.length?tr('Gagal menyegar semula: |Refresh failed: ')+failed.map(k=>tr(topics[k])).join(', ')+'. ':'')+(cache.time?tr('Crossref dikemas kini |Crossref updated ')+new Date(cache.time).toLocaleString(en?'en-MY':'ms-MY'):'')+(storageError?tr(' Storan penuh.| Storage unavailable.'):'')
  el('feedCount').textContent=start&&end&&start>end?tr('Tarikh mula mesti lebih awal.|Start date must precede the end date.'):items.length?items.length+tr(items.length===1?' hasil| result':' hasil| results'):tr('Tiada hasil. Cuba tetapkan semula penapis.|No results. Try resetting filters.')
  window.libraryPapers=all.map(x=>({title:x.type==='remote'?x.title:tr(x.title),url:safeLink(x),topic:x.topic}))
  window.drawGalaxy?.(items,topics,card)
  el('articles').replaceChildren(...items.slice(0,limit).map(card))
  el('pageMore').hidden=items.length<=limit
  if(savedOnly&&!Object.keys(stars).length)el('feedCount').textContent=tr('Tiada simpanan. Pilih Semua kajian dan tekan ☆ untuk menyimpan.|No saved papers yet. Choose All papers and tap ☆ to save one.')
}
function resetLimit(){limit=8;render()}
async function refresh(){
  if(pending)return
  if(!navigator.onLine){render();return}
  pending=true;failed=[];render()
  const keys=Object.keys(searches)
  async function discover(topic){
    const [q,relevant]=searches[topic]
    const params=new URLSearchParams({'query.title':q,rows:24,filter:'type:journal-article,from-pub-date:2023-01-01,until-pub-date:'+new Date().toISOString().slice(0,10),select:'title,DOI,author,published,container-title,abstract'})
    const response=await fetch('https://api.crossref.org/works?'+params,{signal:AbortSignal.timeout(14000)})
    if(!response.ok)throw Error('Crossref unavailable')
    const {message}=await response.json()
    const items=[]
    for(const paper of message.items){
      const title=paper.title?.[0]?.replace(/<[^>]+>/g,'').trim()
      const d=paper.published?.['date-parts']?.[0]
      if(!title||!d?.[2]||!/^10\.\d+\//.test(paper.DOI))continue
      if(!relevant.test(title))continue
      const author=[paper.author?.[0]?.family,paper['container-title']?.[0]].filter(Boolean).join(' · ')
      items.push({id:paper.DOI.toLowerCase(),title,author,preview:excerpt(paper.abstract),day:d.map(n=>String(n).padStart(2,'0')).join('-'),topic,type:'remote'})
    }
    if(!items.length)throw Error('No records')
    return {topic,items}
  }
  // Limit concurrency and preserve unaffected topics after partial outages.
  for(let i=0;i<keys.length;i+=2){
    const batch=keys.slice(i,i+2)
    const results=await Promise.allSettled(batch.map(discover))
    for(const [index,job] of results.entries()){
      if(job.status==='rejected'){failed.push(batch[index]);continue}
      const {topic,items}=job.value
      cache.items=cache.items.filter(x=>x.topic!==topic).concat(items)
    }
  }
  if(!failed.length)cache.time=Date.now()
  if(cache.items.length)save('cache-v2',cache)
  pending=false;render()
}
for(const key of ['paperQuery','paperType','paperOrder','paperFrom','paperTo'])el(key).oninput=resetLimit
el('bookmarks').onclick=()=>{
  if(!savedOnly){el('clearFeed').click();savedOnly=true}else savedOnly=false
  resetLimit()
}
el('clearFeed').onclick=()=>{
  for(const k of ['paperQuery','paperFrom','paperTo','paperType'])el(k).value=''
  el('paperOrder').value='recent';selectedTopic='all';savedOnly=false;resetLimit()
}
el('pageMore').onclick=()=>{limit+=8;render()}
el('pullPapers').onclick=refresh
window.renderResearch=render
window.openResearch=()=>{render();if(Date.now()-cache.time>3600000)refresh()}
window.addEventListener('offline',render)
window.addEventListener('online',()=>{if(currentPage()==='feed')openResearch()})
if(currentPage()==='feed')openResearch()
setInterval(()=>{if(currentPage()==='feed'&&!document.hidden)openResearch()},3600000)
})()

