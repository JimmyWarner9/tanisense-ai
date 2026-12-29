let ready, prediction
const classes=['Daun kelihatan sihat|Healthy-looking leaf','Sigatoka','Xanthomonas']
function loadScript(path){
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    script.src=path;script.onload=resolve;script.onerror=reject
    document.head.append(script)
  })
}
function decode(data){return Uint8Array.from(atob(data),c=>c.charCodeAt(0))}
async function loadModel(){
  await Promise.all(['ml/ort.js','ml/weights.js'].map(loadScript))
  const url=URL.createObjectURL(new Blob([decode(leafModel.wasm)],{type:'application/wasm'}))
  ort.env.wasm.numThreads=1
  ort.env.wasm.simd=false
  ort.env.wasm.wasmPaths={'ort-wasm.wasm':url}
  try{
    const session=await ort.InferenceSession.create(decode(leafModel.model),{executionProviders:['wasm']})
    delete leafModel.model;delete leafModel.wasm
    return session
  }finally{URL.revokeObjectURL(url)}
}
function leafText(p){
  if(!p)return ''
  if(p.reason)return tr(p.reason)
  if(p.error)return tr('Model tidak tersedia.|Model unavailable.')
  if(p.pending)return tr('Menganalisis pada peranti…|Analyzing on device…')
  if(p.index===0&&!p.uncertain)return tr('Tidak pasti. Tiada padanan penyakit yang boleh dipercayai. Kesihatan pokok belum disahkan. Periksa semula.|Inconclusive. No reliable disease match. Plant health is unconfirmed. Inspect again.')
  if(p.uncertain)return tr('Tidak pasti. Cuba foto satu daun dalam cahaya sekata.|Uncertain. Try a single leaf in even light.')
  return tr('Corak paling serupa: |Closest visual match: ')+tr(classes[p.index])+' · '+tr('skor model |model score ')+p.score+'%'
}
function renderLeaf(){
  el('leafResult').textContent=leafText(prediction)
  window.scanState?.(prediction)
  for(const key of ['save','report'])el(key).disabled=Boolean(prediction?.pending)
}
function clearLeaf(){
  prediction=null;renderLeaf()
  el('heat').hidden=el('explain').hidden=true
  el('explain').disabled=false
}
async function classifyLeaf(img,id){
  prediction={pending:true};renderLeaf()
  try{
    ready??=loadModel()
    const session=await ready
    if(id!==generation)return
    const src=document.createElement('canvas'),dst=document.createElement('canvas')
    src.width=img.width;src.height=img.height
    src.getContext('2d').putImageData(img,0,0)
    dst.width=dst.height=224
    const c=dst.getContext('2d')
    c.imageSmoothingQuality='high'
    c.drawImage(src,0,0,224,224)
    const data=c.getImageData(0,0,224,224).data
    const reason=quality(data,img)
    if(reason){prediction={reason};renderLeaf();return}
    const {probs,score,similarity,high}=await infer(session,data)
    if(id!==generation)return
    const reviewOnly=probs.indexOf(high)===0
    el('explain').hidden=reviewOnly||score<.75||similarity<leafModel.floor
    el('explain').onclick=()=>explain(session,data,probs.indexOf(high),score,id,src)
    prediction={index:probs.indexOf(high),score:score>=.995?">99":Math.round(score*100),reviewOnly,uncertain:score<.75||similarity<leafModel.floor}
  }catch(error){
    console.error(error)
    if(id!==generation)return
    prediction={error:true}
  }
  renderLeaf()
}

async function infer(session,data){
    const size=224*224, pixels=new Float32Array(size*3)
    for(let k=0;k<3;k++)for(let i=0;i<size;i++){
      pixels[k*size+i]=(data[i*4+k]/255-[.485,.456,.406][k])/[.229,.224,.225][k]
    }
    const result=await session.run({pixel_values:new ort.Tensor('float32',pixels,[1,3,224,224])})
    const x=result[session.outputNames[0]].data
    const norm=Math.hypot(...x)||1
    const dot=w=>w.reduce((sum,v,i)=>sum+v*x[i],0)/norm
    const probs=leafModel.w.map((w,i)=>Math.exp(dot(w)+leafModel.bias[i]))
    const high=Math.max(...probs),score=high/probs.reduce((a,b)=>a+b)
    const similarity=Math.max(...leafModel.centers.map(dot))
  return {probs,score,similarity,high}
}
function quality(data,img){
  if(Math.min(img.width,img.height)<100)return 'Foto terlalu kecil.|Photo too small.'
  let light=0,edges=0,leaf=0
  for(let i=0;i<data.length;i+=4){
    const r=data[i],g=data[i+1],b=data[i+2]
    light+=(r+g+b)/3
    if(g>b*1.08&&g>r*.65&&Math.max(r,g)-b>12)leaf++
    if(i>=900&&i<data.length-900)edges+=(4*g-data[i-3]-data[i+5]-data[i-895]-data[i+897])**2
  }
  const n=data.length/4
  if(light/n<32||light/n>231)return 'Semak pencahayaan dan cuba lagi.|Check exposure and retake.'
  if(edges/n<10)return 'Butiran tidak jelas. Fokus semula.|Too little detail. Refocus and retry.'
  if(leaf/n<.08)return 'Tidak pasti. Isi bingkai dengan daun.|Uncertain. Fill the frame with a leaf.'
}
async function explain(session,data,index,score,id,src){
  const btn=el('explain'),out=el('mask')
  btn.disabled=true
  out.width=src.width;out.height=src.height
  const c=out.getContext('2d')
  c.drawImage(src,0,0)
  el('heat').hidden=false
  const slide=el('heatSlide')
  slide.value=100;slide.disabled=true
  try{
    for(let k=0;k<16;k++){
      const a=k%4,b=Math.floor(k/4),copy=data.slice()
      for(let j=0;j<56;j++)for(let i=0;i<56;i++)copy.set([124,116,104],4*((b*56+j)*224+a*56+i))
      const {probs}=await infer(session,copy)
      if(generation!==id)return
      const drop=score-probs[index]/probs.reduce((x,y)=>x+y)
      c.fillStyle='rgba(255,118,0,'+Math.min(.8,Math.max(0,drop*4))+')'
      c.fillRect(a*out.width/4,b*out.height/4,out.width/4,out.height/4)
      await new Promise(r=>setTimeout(r,0))
    }
    if(id!==generation)return
    const overlay=c.getImageData(0,0,out.width,out.height)
    slide.disabled=false
    slide.oninput=()=>{
      const x=Math.round(out.width*(1-slide.value/100))
      c.drawImage(src,0,0)
      if(x<out.width)c.putImageData(overlay,0,0,x,0,out.width-x,out.height)
    }
  }finally{if(id===generation)btn.disabled=false}
}
