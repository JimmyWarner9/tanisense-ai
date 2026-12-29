import {get,put} from '@vercel/blob'
import {createHash} from 'node:crypto'
export const hash=s=>createHash('sha256').update(s).digest('hex')
export const fail=status=>{throw Object.assign(new Error('Request rejected'),{status})}
export async function read(path){
  const file=await get(path,{access:'private',useCache:false})
  if(!file)return null
  return {value:await new Response(file.stream).json(),etag:file.blob.etag}
}
export async function write(path,value,etag,expires=false){
  await put(path,JSON.stringify(value),{access:'private',addRandomSuffix:false,
    ...(etag?{allowOverwrite:true,ifMatch:etag}:{}),...(expires?{ttlDays:1}:{})})
}
// Fail closed on concurrent writes. Private counters have a one-day TTL.
export async function limit(key,max,period){
  const path='limits/'+hash(key+':'+Math.floor(Date.now()/period))
  const prev=await read(path)
  if(prev?.value>=max)fail(429)
  try{await write(path,(prev?.value||0)+1,prev?.etag,true)}
  catch(e){if(/exist|precondition|conflict/i.test(e.message))fail(429);throw e}
}
export const userPath=name=>'users/'+hash(name)
export async function session(req){
  const cookie=req.cookies?.['__Host-tani']
  if(!cookie||!/^\w{3,32}\.[a-f0-9]{128}$/.test(cookie))return null
  const name=cookie.split('.')[0],row=await read(userPath(name))
  if(!row||row.value.until<=Date.now()||row.value.session!==hash(cookie))return null
  return {name,row,key:Buffer.from(cookie.slice(-64),'hex')}
}
export function endpoint(fn){
  return async(req,res)=>{
    res.setHeader('Cache-Control','private, no-store')
    try{
      if(req.method!=='POST'||req.headers.origin!=='https://'+req.headers.host||
         req.headers['content-type']?.split(';')[0]!=='application/json')fail(403)
      if(!req.body||typeof req.body!=='object')fail(400)
      res.status(200).json(await fn(req,res))
    }catch(e){
      if(!e.status)console.error('Tani API',e.name,e.constructor.name)
      res.status(e.status||503).json({error:true})
    }
  }
}
