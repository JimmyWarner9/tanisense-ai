;(()=>{
const body=document.body,dialog=el('palette')
let eco=localStorage.getItem('tani-eco')==='1',audio=null,chirps,voice='idle',focusMode=false
const skyLayer=document.createElement('div')
skyLayer.id='air';skyLayer.setAttribute('aria-hidden','true')
for(let i=0;i<38;i++){
 const flake=document.createElement('i')
 flake.style.cssText='left:'+((i*31)%100)+'%;top:'+((i*7)%100)+'%;animation-delay:-'+(i*.59)+'s;--speed:'+(i%6+5)+'s'
 skyLayer.append(flake)
}
body.append(skyLayer)
window.skyUpdate=()=>{
 const c=weatherData?.current
 const h=Number(new Intl.DateTimeFormat('en-GB',{hour:'2-digit',hourCycle:'h23',timeZone:place.zone||undefined}).format(new Date()))
 const phase=c?.weather_code>=51?'rain':c?.is_day===0||(!c&&(h<6||h>=20))?'night':h<10?'dawn':h>=17?'evening':'day'
 body.dataset.sky=phase
 for(const v of document.querySelectorAll('#top video,#skyCard video')){
   const src=phase==='night'||phase==='evening'?'dusk':'dawn'
   if(v.getAttribute('src')!==src+'.mp4'){
     v.poster=src+'.jpg';v.src=src+'.mp4';update()
   }
 }
 window.groveWeather?.()
}
window.applyMotion=()=>{
 body.classList.toggle('eco',eco)
 if(eco)document.querySelectorAll('video:not(#preview)').forEach(v=>v.pause())
 window.groveWeather?.()
}
function focusExit(){
 focusMode=false;body.classList.remove('focusMode')
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
 if(atlas)requestAnimationFrame(()=>atlas.invalidateSize())
}
function full(){
 if(focusMode||document.fullscreenElement){focusExit();return}
 focusMode=true;body.classList.add('focusMode')
 if(document.fullscreenEnabled)document.documentElement.requestFullscreen().catch(()=>{})
 if(atlas)requestAnimationFrame(()=>atlas.invalidateSize())
}
el('focus').onclick=el('tourFull').onclick=full
const exit=document.createElement('button')
exit.id='exitFocus';exit.textContent='×';exit.setAttribute('aria-label','Exit focus');exit.onclick=focusExit;body.append(exit)
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)focusExit()})
async function sound(){
 if(audio){clearInterval(chirps);await audio.close();audio=null;preferences();return}
 try{
  audio=new AudioContext();await audio.resume()
  const noise=audio.createBuffer(1,audio.sampleRate*4,audio.sampleRate)
  const a=noise.getChannelData(0)
  for(let i=1;i<a.length;i++)a[i]=a[i-1]*.96+(Math.random()-.5)*.045
  const n=audio.createBufferSource(),amp=audio.createGain()
  amp.gain.value=.28;n.buffer=noise;n.loop=true;n.connect(amp).connect(audio.destination);n.start()
  chirps=setInterval(()=>{
    if(!audio||document.hidden)return
    const osc=audio.createOscillator(),vol=audio.createGain(),t=audio.currentTime
    osc.frequency.setValueAtTime(1600+Math.random()*400,t)
    osc.frequency.exponentialRampToValueAtTime(2950,t+.13)
    vol.gain.setValueAtTime(0,t);vol.gain.linearRampToValueAtTime(.022,t+.04);vol.gain.linearRampToValueAtTime(0,t+.19)
    osc.connect(vol).connect(audio.destination);osc.start(t);osc.stop(t+.2)
  },3900)
 }catch{audio=null;toast(tr('Audio tidak tersedia|Audio unavailable'))}
 preferences()
}
document.addEventListener('visibilitychange',()=>{if(audio)document.hidden?audio.suspend():audio.resume()})
function toggleEco(){
 eco=!eco;localStorage.setItem('tani-eco',eco?'1':'0')
 update();preferences();window.groveOpen?.()
}
function watchTutorial(){
 el('taniTutorial').showModal()
 el('tutorialVideo').play().catch(()=>{})
}
el('watchTani').onclick=watchTutorial
el('taniTutorial').onclose=()=>el('tutorialVideo').pause()
function commands(){
 return [
  [tr('Mod fokus|Focus mode'),full,'full'],
  [tr(eco?'Matikan jimat bateri|Disable battery saver':'Jimat bateri|Battery saver'),toggleEco,'battery'],
  [tr(audio?'Hentikan bunyi alam|Stop nature sounds':'Bunyi alam|Nature sounds'),sound,'audio'],
  [tr('Mula demo|Start demo'),()=>document.querySelector('.launch').click(),'play'],
  [tr('Panduan video · TaniSense AI|Video tutorial · TaniSense AI'),watchTutorial,'play'],
  [tr('Perpustakaan · Semua kajian|Library · Browse research'),()=>openLibrary('all'),'story'],
  [tr('Perpustakaan · Kajian disimpan|Library · Saved papers'),()=>openLibrary('saved'),'saved'],
  [tr('Perpustakaan · Pertanian|Library · Agriculture'),()=>openLibrary('farm'),'leaf'],
  ...Object.entries(pages).map(([k,v])=>[tr(v),()=>location.hash=k,k])
 ]
}
function action(label,fn,icon){
 const b=document.createElement('button');b.textContent=label
 if(icon&&symbols[icon])b.insertAdjacentHTML('afterbegin',glyph(icon))
 else if(icon)b.classList.add('cmd-'+icon)
 b.onclick=()=>{if(dialog.open)dialog.close();fn()}
 return b
}
function preferences(){el('preferences').replaceChildren(...commands().slice(0,3).map(args=>action(...args)))}
function filter(){
 const q=el('findPage').value.toLowerCase().trim()
 el('commands').replaceChildren(...commands().filter(([s])=>s.toLowerCase().includes(q)).map(args=>action(...args)))
}
el('paletteButton').onclick=()=>{el('findPage').value='';filter();dialog.showModal();el('findPage').focus()}
el('dismiss').onclick=()=>dialog.close()
el('findPage').oninput=filter
el('findPage').onkeydown=e=>{
 if(e.key==='Enter'&&!e.isComposing){
   e.preventDefault()
   el('commands').firstElementChild?.click()
 }
}
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();el('paletteButton').click()}
 if(e.key==='Escape'&&focusMode)focusExit()
})
window.paintWipe=()=>{
 if(!original||!marked)return
 const x=Math.round(original.width*(1-el('wipe').value/100))
 ctx.putImageData(original,0,0)
 if(x<original.width)ctx.putImageData(marked,0,0,x,0,original.width-x,original.height)
}
el('wipe').oninput=()=>{show=+el('wipe').value>0;draw()}
window.scanExtras=p=>{
 el('sweepTools').hidden=!p
 const meter=el('scanGauge')
 meter.replaceChildren()
 if(!p||p.pending||p.reason||p.error)return
 if(p.uncertain||p.reviewOnly){meter.textContent=tr('Perlu semakan · tiada padanan pasti|Review needed · no reliable match');return}
 const bar=document.createElement('meter')
 bar.max=100;bar.value=parseFloat(String(p.score).replace('>',''))||0
 meter.append(tr('Skor model |Model score ')+p.score+'%',bar)
}
window.voicePulse=mode=>{
 voice=mode;el('orb').dataset.voice=mode
 el('orbState').textContent=tr(mode==='listen'?'Mendengar…|Listening…':mode==='speak'?'Bercakap…|Speaking…':'Ketik untuk bercakap|Tap to speak')
}
el('orb').onclick=()=>{if(voice==='speak'){speechSynthesis.cancel();voicePulse('idle')}else el('mic').click()}
window.assistantLinks=()=>{
 const dest=conversation.at(-1)?.dest
 el('suggestions').replaceChildren()
 if(dest==='feed'){
   const paper=window.libraryPapers?.find(p=>p.topic.includes('farm')&&!p.url.startsWith('#'))
   if(paper){
     const a=document.createElement('a')
     a.href=paper.url;a.textContent=paper.title;a.target='_blank';a.rel='noreferrer'
     el('suggestions').append(a)
   }
 }
 const first=inspectionQueue().entries[0]
 if(first)el('suggestions').append(action(names[first.i],()=>{choose(first.i);location.hash='profile'}))
}
window.drawGalaxy=(items,topics,card)=>{
 const holder=el('network'),panel=el('paperFocus')
 holder.replaceChildren();panel.replaceChildren()
 if(!items.length){holder.textContent=tr('Tiada hasil|No results');return}
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');holder.append(svg)
 function line(p,q){
  const l=document.createElementNS(svg.namespaceURI,'line')
  for(const [key,n] of Object.entries({x1:p[0],y1:p[1],x2:q[0],y2:q[1]}))l.setAttribute(key,n)
  svg.append(l)
 }
 const center=[50,50],anchors={foundation:[25,25],vision:[75,25],farm:[25,75],evaluation:[75,75]}
 function dot(p,label,fn,cls){
   const btn=action(label,fn)
   btn.style.left=p[0]+'%';btn.style.top=p[1]+'%';btn.className=cls;holder.append(btn);return btn
 }
 dot(center,'TaniSense',()=>el('clearFeed').click(),'hub')
 for(const [topic,point] of Object.entries(anchors)){
   const group=items.filter(item=>item.topic.split(' ').includes(topic))
   if(!group.length)continue
   line(point,center)
   dot(point,tr(topics[topic]),()=>el('topics').children[Object.keys(topics).indexOf(topic)].click(),'hub')
   group.forEach((item,i)=>{
     const a=i*2*Math.PI/group.length
     const p=[point[0]+18*Math.cos(a),point[1]+16*Math.sin(a)]
     line(point,p)
     const node=dot(p,'',()=>{
       holder.querySelectorAll('.node').forEach(n=>n.classList.remove('lit'));node.classList.add('lit')
       const article=card(item);panel.replaceChildren(article)
       article.scrollIntoView({block:'nearest'})
     },'node')
     node.title=item.type==='remote'?item.title:tr(item.title);node.setAttribute('aria-label',node.title)
   })
 }
}
window.refreshScene=()=>{
 skyUpdate();preferences();voicePulse(voice);assistantLinks()
 window.groveOpen?.()
 if(currentPage()==='feed')renderResearch()
}
document.querySelectorAll('.action,.launch,#snap,.scanCTA').forEach(b=>{
 b.onpointermove=e=>{
   if(paused||eco||e.pointerType!=='mouse')return
   const r=b.getBoundingClientRect()
   b.style.translate=((e.clientX-r.left-r.width/2)*.055)+'px '+((e.clientY-r.top-r.height/2)*.1)+'px'
 }
 b.onpointerleave=()=>b.style.translate=''
})
window.addEventListener('hashchange',()=>{if(tourIndex<0&&focusMode)focusExit()})
renderResearch()
refreshScene();applyMotion()
el('boot').remove()
setInterval(skyUpdate,60000)
})()
