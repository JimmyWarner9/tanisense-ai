const fs=require('fs'),{chromium}=require('playwright'),{pathToFileURL}=require('url')
const dir='.training/audit/',cases=JSON.parse(fs.readFileSync(dir+'cases.json'))
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 const p=await b.newPage({viewport:{width:390,height:844}})
 await p.route('https://**',r=>r.abort())
 await p.goto(pathToFileURL(process.cwd()+'/index.html').href)
 const stats={browser:b.version(),cases:[],blur:[],dark:[],controls:[]}
 async function run(file,y){
  const encoded=fs.readFileSync(file).toString('base64')
  return p.evaluate(async({encoded,y})=>{
   const file=new Blob([Uint8Array.from(atob(encoded),v=>v.charCodeAt(0))])
   const t=performance.now()
   await scan(file)
   while(prediction?.pending)await new Promise(r=>setTimeout(r,5))
   if(!prediction||prediction.error)throw Error('scan failed')
   return [y,prediction.reason?-2:prediction.reviewOnly&&!prediction.uncertain?-3:prediction.uncertain?-1:prediction.index,Math.round(performance.now()-t)]
  },{encoded,y})
 }
 for(const [i,[idx,y]] of cases.entries()){
  stats.cases.push(await run(dir+i+'.jpg',y))
  if(i%10===0)for(const k of ['blur','dark'])stats[k].push(await run(dir+k+i+'.png',y))
 }
 for(const file of ['leaves.jpg','dawn.jpg','dusk.jpg','icon-192.png'])stats.controls.push(await run(file,file))
 stats.weather=await p.innerText('#met')
 fs.writeFileSync('research/browser.json',JSON.stringify(stats))
 for(const k of ['cases','blur','dark','controls']){
 const a=stats[k];console.log(k,a.length,'matches',a.filter(([y,p])=>y===p).length,'returned',a.filter(([y,p])=>p>=0).length,'quality',a.filter(([y,p])=>p===-2).length)
 }
 console.log(stats.controls,stats.weather)
 }finally{await b.close()}
})()
