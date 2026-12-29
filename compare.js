;(()=>{
const viewer=el('viewer'),slider=el('slider')
let plant=-1,latest=null,older=1,newer=0,split=false,zoom=1,x=50,y=50,drag=null
const manual=[null,null],tickets=[0,0]
const stamp=v=>date(v.time,{dateStyle:'medium',timeStyle:'short'})
function press(id,on){el(id).setAttribute('aria-pressed',String(on))}
function setZoom(n){
  zoom=Math.min(4,Math.max(1,n))
  if(zoom===1)x=y=50
  viewer.style.setProperty('--zoom',zoom)
  viewer.style.setProperty('--origin',x+'% '+y+'%')
  el('resetZoom').textContent=zoom+'×'
  el('lessZoom').disabled=zoom===1
  el('moreZoom').disabled=zoom===4
}
function divider(n){
  slider.value=Math.max(0,Math.min(100,n))
  viewer.style.setProperty('--cut',slider.value+'%')
}
function layout(){
  viewer.classList.toggle('splitView',split)
  slider.hidden=split
  press('wipeMode',!split);press('sideMode',split)
}
function reset(){setZoom(1);divider(50)}
el('wipeMode').onclick=()=>{split=false;layout()}
el('sideMode').onclick=()=>{split=true;layout()}
el('lessZoom').onclick=()=>setZoom(zoom-.5)
el('moreZoom').onclick=()=>setZoom(zoom+.5)
el('resetZoom').onclick=reset
slider.oninput=()=>divider(slider.value)
function move(e){
  const box=viewer.getBoundingClientRect()
  if(drag.pan){
    const step=100/(zoom-1)
    x=Math.max(0,Math.min(100,drag.x-(e.clientX-drag.left)*step*(split?2:1)/box.width))
    y=Math.max(0,Math.min(100,drag.y-(e.clientY-drag.top)*step/box.height))
    setZoom(zoom)
  }else if(!split)divider((e.clientX-box.left)*100/box.width)
}
viewer.onpointerdown=e=>{
  if(e.button!==0)return
  const box=viewer.getBoundingClientRect()
  const near=Math.abs(e.clientX-box.left-box.width*slider.value/100)<26
  drag={id:e.pointerId,left:e.clientX,top:e.clientY,x,y,pan:zoom>1&&(split||!near)}
  viewer.setPointerCapture(e.pointerId);move(e)
}
viewer.onpointermove=e=>{if(drag?.id===e.pointerId)move(e)}
viewer.onlostpointercapture=()=>drag=null
viewer.ondblclick=()=>setZoom(zoom===1?2:1)
function render(){
  const list=visits[selected]
  const demo=!custom&&!list.length
  const pair=custom?manual:[list[older],list[newer]]
  press('visitMode',!custom);press('uploadMode',custom)
  el('comparePlant').hidden=el('compareTimeline').hidden=custom
  el('visitPick').hidden=custom||list.length<2
  el('uploadPick').hidden=!custom
  viewer.classList.toggle('example',demo)
  if(!custom&&list.length>1){
    for(const [id,left] of [['visitBefore',true],['visitAfter',false]]){
      const select=el(id)
      select.replaceChildren(...list.map((v,i)=>{
        const o=new Option(stamp(v)+' · '+tr(labels[v.status])+(v.image?'':tr(' · Rekod sahaja| · Record only')),i)
        o.disabled=left?i<=newer:i>=older
        return o
      }))
      select.value=left?older:newer
    }
  }
  const valid=pair.every(v=>Number.isFinite(v?.score))
  const photos=pair.every(v=>v?.image)
  el('compareReadings').hidden=!pair.some(v=>v?.image||Number.isFinite(v?.score))
  el('exportComparison').disabled=!valid
  el('pair').textContent=custom?tr('Pilih dua foto pokok yang sama. Foto ini hanya dianalisis pada peranti dan tidak disimpan sebagai lawatan.|Choose two photos of the same plant. Images are analysed on this device and do not create visits.'):
    names[selected]+' · '+(demo?tr('Contoh ilustrasi sahaja. Imbas daun atau muat naik dua foto.|Illustrated example only. Scan a leaf or upload two photos.'):list.length===1?tr('Satu foto disimpan. Tambah lawatan kedua untuk membandingkan.|One visit saved. Add another visit to compare.'):photos?stamp(pair[0])+' → '+stamp(pair[1]):tr('Hanya dua foto terkini disimpan. Rekod lama masih boleh dibandingkan.|Only the two latest photos are retained. Earlier readings are still available.'))
  for(let k=0;k<2;k++){
    const v=pair[k],img=el(k?'after':'before'),info=el(k?'afterInfo':'beforeInfo')
    img.hidden=!demo&&!v?.image
    const src=demo?'leaves.jpg':v?.image
    if(!src)img.removeAttribute('src')
    else if(img.getAttribute('src')!==src)img.src=src
    img.alt=tr(k?'Foto terkini|After photo':'Foto dahulu|Before photo')
    img.nextElementSibling.textContent=img.hidden?(v?.error?tr('Fail tidak sah|Invalid file'):v?.pending?tr('Memproses…|Processing…'):v?tr('Rekod tanpa foto|Record only'):tr('Tiada foto|No photo')):''
    info.replaceChildren()
    if(!Number.isFinite(v?.score)){info.textContent=img.nextElementSibling.textContent;continue}
    const metric=document.createElement('strong')
    metric.textContent=v.score+'%'
    info.append(custom?v.name:stamp(v),metric,tr('Piksel kuning atau perang|Yellow or brown pixels'))
    if(!custom){
      const note=document.createElement('p')
      note.textContent=[tr(labels[v.status]),v.note,leafText(v.ml),v.adviser?.note].filter(Boolean).join(' · ')
      info.append(note)
    }
  }
  const delta=valid?+(pair[1].score-pair[0].score).toFixed(1):0
  el('colourDelta').textContent=valid?(delta>0?'+':'')+delta+tr(' mata peratusan| percentage points'):''
  if(!photos&&!demo)split=true
  el('wipeMode').disabled=!photos&&!demo
  layout()
}
window.compareVisits=()=>{
  if(plant!==selected||latest!==visits[selected][0]){
    plant=selected;latest=visits[selected][0];older=1;newer=0;split=false;reset()
    for(const [k,id] of ['old','new'].entries()){tickets[k]++;manual[k]=null;el(id).value=''}
  }
  el('comparePlant').replaceChildren(...names.map((n,i)=>new Option([n,profiles[i]?.name,'('+visits[i].length+')'].filter(Boolean).join(' '),i)))
  el('comparePlant').value=selected
  render()
}
el('comparePlant').onchange=e=>{choose(+e.target.value);window.fieldRefresh?.()}
el('visitBefore').onchange=e=>{older=+e.target.value;reset();render()}
el('visitAfter').onchange=e=>{newer=+e.target.value;reset();render()}
el('visitMode').onclick=()=>{custom=false;split=false;reset();render()}
el('uploadMode').onclick=()=>{custom=true;split=false;reset();render()}
for(const [k,id] of ['old','new'].entries()){
  el(id).onchange=async e=>{
    const file=e.target.files[0],ticket=++tickets[k]
    manual[k]=file?{pending:true}:null;reset();render()
    if(!file)return
    try{
      const bitmap=await createImageBitmap(file)
      if(ticket!==tickets[k]){bitmap.close();return}
      const scale=Math.min(1,900/Math.max(bitmap.width,bitmap.height))
      const canvas=document.createElement('canvas')
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale))
      const ctx=canvas.getContext('2d')
      ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close()
      manual[k]={name:file.name,image:canvas.toDataURL('image/jpeg',.9),score:colorMask(ctx.getImageData(0,0,canvas.width,canvas.height).data)}
      if(custom)split=false
    }catch{if(ticket===tickets[k])manual[k]={error:true}}
    if(ticket===tickets[k]&&custom)render()
  }
}
el('exportComparison').onclick=()=>{
  const lines=[custom?tr('Foto dimuat naik|Uploaded photos'):farm.name+' · '+names[selected],el('pair').textContent,
    ...['beforeInfo','afterInfo'].map((id,i)=>tr(i?'Kini|After':'Dulu|Before')+'\n'+el(id).innerText),
    el('colourDelta').textContent,el('compareReadings').lastElementChild.textContent]
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([lines.join('\n\n')],{type:'text/plain;charset=utf-8'}))
  link.download='TaniSense-'+(custom?'photos':names[selected])+'-comparison.txt'
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000)
}
compareVisits()
})()
