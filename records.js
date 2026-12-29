const book=JSON.parse(localStorage.getItem(prefix+'book')||'[]')
const profiles=JSON.parse(localStorage.getItem(prefix+'profiles')||'{}')
const money=n=>new Intl.NumberFormat('en-MY',{style:'currency',currency:'MYR'}).format(n/100)
const put=(key,value)=>localStorage.setItem('tani:'+key,JSON.stringify(value))
farms.forEach((f,i)=>el('farms').add(new Option(f.name,i)))
el('farms').value=farmId
el('farms').onchange=e=>{put('active',+e.target.value);location.reload()}
const farmEditor=el('farmEditor')
let editingFarm=false
function refreshFarmIdentity(){
  el('grower').textContent=farmId?[farm.owner,farm.name].filter(Boolean).join(' · '):tr('Tambah kebun anda untuk mula merekod.|Add your own farm to start recording.')
  el('editFarm').hidden=!farmId
  el('farmArea').textContent=place.name
  el('currentArea').textContent=place.name
  el('editorTitle').textContent=editingFarm?tr('Edit profil kebun|Edit farm profile'):tr('Kebun baharu|New farm')
}
function toggleFarmEditor(button){
  editingFarm=button===el('editFarm')
  farmEditor.reset()
  farmEditor.hidden=!button
  for(const id of ['addFarm','editFarm'])el(id).setAttribute('aria-expanded',String(button===el(id)))
  el('estateError').textContent=''
  el('estateCount').disabled=editingFarm
  el('estateCount').value=editingFarm?farm.count:25
  el('estateArea').selectedIndex=editingFarm?0:1
  if(editingFarm){
    el('growerName').value=farm.owner||''
    el('estateName').value=farm.name
  }
  refreshFarmIdentity()
  if(button)el('growerName').focus()
}
for(const id of ['addFarm','editFarm'])el(id).onclick=()=>toggleFarmEditor(el(id).getAttribute('aria-expanded')==='true'?null:el(id))
el('cancelFarm').onclick=()=>toggleFarmEditor(null)
farmEditor.onsubmit=e=>{
  e.preventDefault()
  const name=el('estateName').value.trim(),owner=el('growerName').value.trim()
  const index=editingFarm?farmId:farms.length
  if(farms.some((f,i)=>i!==index&&f.name.toLowerCase()===name.toLowerCase())){
    el('estateError').textContent=tr('Nama kebun sudah digunakan.|That farm name is already in use.')
    return
  }
  const next=farms.slice()
  next[index]={...(editingFarm?farm:{}),name,owner,count:editingFarm?farm.count:Number(el('estateCount').value)}
  const change=el('estateArea').value==='change'
  try{
    if(!editingFarm&&!change)put(index+':location',place)
    put('farms',next)
    put('active',index)
  }catch{
    el('estateError').textContent=tr('Gagal menyimpan. Semak storan pelayar.|Could not save. Check browser storage.')
    return
  }
  history.replaceState(null,'',change?'#location':'#rekod')
  location.reload()
}
function profileView(){
  const id='TANI-'+farmId+'-'+names[selected]
  const code=qrcode(0,'M')
  code.addData(id);code.make()
  const tag=el('tag')
  tag.href=code.createDataURL(8,32)
  tag.download=id+'.gif'
  tag.firstElementChild.src=tag.href
  el('farmHeading').textContent=farm.name

  const p=profiles[selected]||{}
  el('nickname').value=p.name||''
  el('zone').value=p.zone||''
  el('plant').options[selected].text=names[selected]+' '+(p.name||'')
  el('grid').children[selected].title=[names[selected],p.name,p.zone].filter(Boolean).join(' · ')
  el('history').prepend([p.name,p.zone].filter(Boolean).join(' · ')+(p.name||p.zone?' — ':''))
}
el('profile').onsubmit=e=>{
  e.preventDefault()
  profiles[selected]={name:el('nickname').value.trim(),zone:el('zone').value.trim()}
  localStorage.setItem(prefix+'profiles',JSON.stringify(profiles));detail()
}
const categories={income:'Jualan|Income',expense:'Belanja|Expenses',loss:'Anggaran kerugian|Estimated losses'}
function drawBook(){
  const sums={income:0,expense:0,loss:0}
  el('entries').replaceChildren();el('balance').replaceChildren()
  book.forEach((v,i)=>{
    sums[v.kind]+=v.amount
    const row=document.createElement('p'),del=document.createElement('button')
    row.textContent=[date(v.time,{dateStyle:'medium'}),tr(categories[v.kind]),v.memo,money(v.amount)].join(' · ')
    del.textContent=tr('Buang|Remove')
    del.onclick=()=>{
      if(confirm(tr('Buang rekod ini?|Remove this entry?'))){
        localStorage.setItem(prefix+'book',JSON.stringify(book.filter((_,j)=>j!==i)))
        book.splice(i,1);drawBook()
      }
    }
    row.append(del);el('entries').append(row)
  })
  for(const [key,v] of Object.entries({...sums,net:sums.income-sums.expense})){
    const row=document.createElement('p')
    row.textContent=tr(categories[key]||'Tunai bersih|Net cash')+' · '+money(v)
    const bar=document.createElement('meter')
    bar.max=Math.max(1,...Object.values(sums));bar.value=Math.abs(v)
    row.append(bar);el('balance').append(row)
  }
}
el('ledger').onsubmit=e=>{
  e.preventDefault()
  const item={kind:el('kind').value,amount:Math.round(+el('amount').value*100),memo:el('memo').value.trim(),time:Date.now()}
  localStorage.setItem(prefix+'book',JSON.stringify([item,...book]))
  book.unshift(item);el('ledger').reset();drawBook()
}
el('print').onclick=()=>window.print()
function refreshTools(){
  refreshFarmIdentity()
  drawBook()
  if(farmId){
    document.querySelector('#rekod>small').textContent='02 / '+farm.name
    document.querySelector('#map small').textContent=tr('04 / Satelit|04 / Satellite')
    document.querySelector('label[for=plant]').textContent=tr('Pokok|Plant')
    document.querySelector('h1').style.fontSize='min(10vw,11svh)'
    document.querySelector('h1').textContent=farm.name
    document.querySelector('h1').setAttribute('aria-label',farm.name)
  }
  el('offline').textContent=location.protocol==='file:'?tr('Buka pelayan tempatan untuk pemasangan dan akaun.|Open the local server for installation and accounts.'):tr('Pasang melalui menu pelayar. Ramalan memerlukan internet.|Install from the browser menu. Forecasts need internet.')
}
refreshTools()
Object.keys(profiles).forEach(i=>{el('plant').options[i].text=names[i]+' '+profiles[i].name})
profileView()
if(location.protocol!=='file:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js')
window.addEventListener('beforeinstallprompt',e=>{
  e.preventDefault();el('install').hidden=false
  el('install').onclick=()=>{e.prompt();el('install').hidden=true}
})
const snapshot=()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('tani:')).map(k=>[k,localStorage.getItem(k)]))
function replaceLocal(data){
  for(const key of Object.keys(snapshot()))localStorage.removeItem(key)
  for(const [k,v] of Object.entries(data))localStorage.setItem(k,v)
}
async function accountRequest(action){
  const status=el('accountStatus')
  if(action==='backup'&&!confirm(tr('Gantikan sandaran akaun dengan semua rekod tempatan?|Replace this account’s backup with all local records?')))return
  if(action==='restore'&&!confirm(tr('Gantikan semua rekod pelayar dengan sandaran?|Replace all browser records with the backup?')))return
  try{
    const body={action}
    if(['register','login'].includes(action)){
      body.name=el('username').value;body.password=el('password').value
      el('password').value=''
    }
    if(action==='backup')body.data=snapshot()
    const r=await fetch('/api/account',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
    if(!r.ok){
      if(r.status===401){hostedSession(false);el('account').hidden=false;el('signed').hidden=true}
      if([401,404,413,429].includes(r.status)){status.textContent=tr(({401:'Semak nama pengguna dan kata laluan atau log masuk semula.|Check your username and password or sign in again.',404:'Tiada sandaran.|No backup yet.',413:'Sandaran terlalu besar (maksimum 4 MB).|Backup too large (4 MB limit).',429:'Terlalu banyak cubaan. Cuba kemudian.|Too many requests. Try later.'})[r.status]);return}
      throw Error()
    }
    const {name,data}=await r.json()
    if(['status','login','register','logout'].includes(action))hostedSession(!!name)
    el('account').hidden=!!name;el('signed').hidden=!name
    status.textContent=name?name+(action==='backup'?tr(' · Sandaran disimpan| · Backup saved'):''):''
    if(action==='restore'){
      const old=snapshot()
      try{replaceLocal(data)}catch(e){replaceLocal(old);throw e}
      location.reload()
    }
  }catch{if(action==='status')el('account').hidden=false;status.textContent=tr('Tidak berjaya. Semak pelayan, akaun atau sandaran.|Could not complete request. Check server, account or backup.')}
}
if(hosted||location.hostname==='127.0.0.1')accountRequest('status')
el('account').onsubmit=e=>{e.preventDefault();accountRequest(e.submitter.value)}
for(const id of ['backup','restore','logout'])el(id).onclick=()=>accountRequest(id)
el('findTag').onclick=()=>{
  const raw=prompt('TANI-'+farmId+'-A-01 / A-01')
  if(!raw)return
  const i=names.indexOf(raw.trim().toUpperCase().replace('TANI-'+farmId+'-',''))
  if(i<0)return alert(tr('Semak ID dan kebun.|Check the ID and selected farm.'))
  choose(i)
}


