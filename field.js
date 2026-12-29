(()=>{
const txt=(id,s)=>el(id).textContent=s
const dayKey=t=>new Intl.DateTimeFormat('sv-SE',{timeZone:place.zone||undefined}).format(t)
let chosenDay=''
function dashboardTools(){
 const now=new Date(),hour=Number(date(now,{hour:'2-digit',hourCycle:'h23'}))
 const hello=hour<12?'Selamat pagi|Good morning':hour<18?'Selamat petang|Good afternoon':'Selamat malam|Good evening'
 txt('salute',tr(hello)+(farm.owner?', '+farm.owner:''))
 const checked=visits.filter(v=>v.length),healthy=checked.filter(v=>v[0].status===0).length
 const rate=checked.length?Math.round(100*healthy/checked.length):0
 txt('farmDial',checked.length?rate+'%':'—')
 el('farmDial').style.setProperty('--rate',rate+'%')
 txt('healthCaption',checked.length?healthy+' / '+checked.length+tr(' pokok direkodkan sebagai sihat pada lawatan terakhir.| visited plants marked healthy at their last visit.'):tr('Imbas dan simpan lawatan pertama anda.|Scan and save your first visit.'))
 const days=el('visitDays'),log=new Map()
 visits.forEach((list,i)=>list.forEach(v=>{
   const key=dayKey(v.time)
   if(!log.has(key))log.set(key,[])
   log.get(key).push({v,i})
 }))
 days.replaceChildren()
 const today=dayKey(now),base=Date.parse(today+'T12:00Z')
 chosenDay ||= today
 for(let back=27;back>=0;back--){
   const t=base-back*86400000,key=new Date(t).toISOString().slice(0,10),rows=log.get(key)||[]
   const button=document.createElement('button')
   button.textContent=date(t,{timeZone:'UTC',weekday:'short',day:'numeric'})
   const status=Math.max(-1,...rows.map(r=>r.v.status))
   button.dataset.state=status
   button.setAttribute('aria-label',key+' · '+rows.length+tr(' lawatan| visits'))
   button.onclick=()=>{
     chosenDay=key
     for(const b of days.children)b.setAttribute('aria-pressed',String(b===button))
     txt('dayResults',key+' · '+(rows.map(({i,v})=>names[i]+' '+tr(labels[v.status])).join(', ')||tr('Tiada lawatan|No visits')))
   }
   days.append(button)
   if(chosenDay===key)button.click()
 }
}
el('passportOpen').onclick=()=>{
 const count=names.length+tr(' pokok| plants')
 const qr=qrcode(0,'M')
 const data=['TaniSense AI',farm.name,place.name,count].join('\n')
 qr.addData(unescape(encodeURIComponent(data)));qr.make()
 el('passportCode').src=el('passportDownload').href=qr.createDataURL(6,24)
 el('passportDownload').download='TaniSense-'+farmId+'.gif'
 txt('passportName',farm.name)
 txt('passportDetail',[farm.owner,place.name,count].filter(Boolean).join(' · '))
 el('passport').showModal()
}
el('atRisk').max=names.length
el('atRisk').value=Math.min(10,names.length)
function estimate(){
 const fields=Array.from(el('scenario').elements)
 if(!fields.every(f=>f.validity.valid)){
   txt('netSaving','—');txt('formula',tr('Semak nilai. Had pokok |Check inputs. Plant limit ')+names.length);return
 }
 const [n,value,rate,cost]=fields.map(f=>Number(f.value))
 txt('netSaving',money(Math.round(n*value*rate)-Math.round(cost*100)))
 txt('formula',n+' × '+money(value*100)+' × '+rate+'% − '+money(cost*100))
}
el('scenario').oninput=estimate
el('scenario').onsubmit=e=>e.preventDefault()
el('whatsapp').onclick=()=>{
 const text=farm.name+'\n'+weekly()
 window.open('https://wa.me/?text='+encodeURIComponent(text),'_blank','noopener,noreferrer')
}
const probe=document.createElement('canvas')
probe.width=probe.height=224
const ctx=probe.getContext('2d',{willReadFrequently:true})
function coach(source,dimensions){
 ctx.drawImage(source,0,0,224,224)
 const issue=quality(ctx.getImageData(0,0,224,224).data,dimensions)
 txt('coachTip',tr(issue||'Pencahayaan dan butiran memadai. Pastikan hanya satu daun memenuhi bingkai.|Light and detail look adequate. Keep one leaf filling the frame.'))
}
window.coachUpdate=()=>{
 if(original){
   const src=document.createElement('canvas')
   src.width=original.width;src.height=original.height
   src.getContext('2d').putImageData(original,0,0)
   coach(src,original)
 }else txt('coachTip',tr('Gunakan cahaya sekata. Pegang telefon dengan stabil dan fokus pada satu daun.|Use even light. Hold the phone steady and focus on one leaf.'))
}
setInterval(()=>{
 const v=el('preview')
 if(!document.hidden&&currentPage()==='scan'&&!v.hidden&&v.readyState>=2)coach(v,{width:v.videoWidth,height:v.videoHeight})
},650)
function historyChart(){
 const list=visits[selected],chart=el('colourHistory')
 chart.replaceChildren()
 txt('colourCaption',names[selected]+' · '+tr('Piksel kuning atau perang dalam foto tersimpan. Cahaya dan latar boleh mengubah bacaan.|Yellow or brown pixels in saved photos. Lighting and background can change the reading.'))
 if(!list.length)chart.textContent=tr('Simpan foto untuk mula membandingkan.|Save a photo to start comparing.')
 for(const v of list.slice(0,10).reverse()){
   const row=document.createElement('div'),bar=document.createElement('meter')
   bar.max=100;bar.value=v.score
   row.append(date(v.time,{day:'numeric',month:'short'}),bar,v.score+'%')
   chart.append(row)
 }
}
let rows=[]
function showReview(){
 const item=rows[+el('reviewVisit').value]
 el('assessment').value=item?.v.adviser?.type||'unknown'
 el('correction').value=item?.v.adviser?.note||''
 txt('reviewMsg',item?leafText(item.v.ml):'')
}
function validation(){
 const sel=el('reviewVisit'),prior=rows[+sel.value]?.v
 rows=visits.flatMap((list,i)=>list.map(v=>({v,i}))).sort((a,b)=>b.v.time-a.v.time)
 const n=rows.filter(r=>r.v.adviser).length
 txt('fieldCounts',farm.name+' · '+n+' / '+rows.length+tr(' lawatan dengan catatan pakar.| visits with adviser notes.')+(!rows.length?tr(' Simpan lawatan dahulu.| Save a visit first.'):''))
 el('adviser').hidden=!rows.length
 el('reviewExport').disabled=!n
 sel.replaceChildren(...rows.map(({v,i},k)=>new Option((v.adviser?'✓ ':'')+names[i]+' · '+date(v.time),k)))
 sel.selectedIndex=Math.max(0,rows.findIndex(r=>r.v===prior))
 showReview()
}
el('reviewVisit').onchange=showReview
el('adviser').onsubmit=e=>{
 e.preventDefault()
 const {v,i}=rows[+el('reviewVisit').value]
 const adviser={type:el('assessment').value,note:el('correction').value.trim(),time:Date.now()}
 const updated=visits[i].map(item=>item===v?{...item,adviser}:item)
 try{localStorage.setItem(prefix+names[i],JSON.stringify(updated))}
 catch{txt('reviewMsg',tr('Storan penuh.|Storage full.'));return}
 visits[i]=updated
 const k=el('reviewVisit').selectedIndex
 validation();el('reviewVisit').selectedIndex=k;showReview()
 txt('reviewMsg',tr('Semakan disimpan.|Review saved.'))
}
el('reviewExport').onclick=()=>{
 const list=rows.filter(r=>r.v.adviser).map(({v,i})=>({plant:names[i],visit:v.time,model:v.ml,adviser:v.adviser}))
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(list,null,2)],{type:'application/json'}))
 a.download='TaniSense-reviews.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
let timed=false,running=false,left=15,lastStep=-1,deadline=0
function clockLabel(){
 txt('timerToggle',(running?'Ⅱ ':'▷ ')+Math.ceil(left)+'s')
}
window.judgeStep=()=>{
 if(tourIndex<0){timed=running=false;lastStep=-1}
 el('timerToggle').hidden=!timed
 if(timed&&lastStep!==tourIndex){
   lastStep=tourIndex;left=90/stops.length;deadline=performance.now()+left*1000;clockLabel()
 }
}
el('judge').onclick=()=>{timed=running=true;lastStep=-1;document.querySelector('.launch').click()}
el('timerToggle').onclick=()=>{
 running=!running
 if(running)deadline=performance.now()+left*1000
 clockLabel()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)el('timerToggle').click()})
setInterval(()=>{
 if(!running)return
 left=Math.max(0,(deadline-performance.now())/1000)
 if(left<=0)tourTo(tourIndex+1)
 else clockLabel()
},200)
window.fieldRefresh=()=>{
 dashboardTools();estimate();historyChart();validation();coachUpdate()
}
fieldRefresh()
})()

