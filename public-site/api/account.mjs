import {scrypt,randomBytes,timingSafeEqual,createCipheriv,createDecipheriv} from 'node:crypto'
import {promisify} from 'node:util'
import {endpoint,read,write,limit,hash,userPath,session,fail} from './_lib/store.mjs'
const cookie=(res,value)=>res.setHeader('Set-Cookie','__Host-tani='+value+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age='+(value?3600:0))
export default endpoint(async(req,res)=>{
  const {action,name,password,data}=req.body
  if(action==='register'||action==='login'){
    if(typeof name!=='string'||!/^\w{3,32}$/.test(name)||typeof password!=='string'||password.length<12||password.length>128)fail(400)
    await limit('auth:'+req.headers['x-vercel-forwarded-for'],15,600000)
    const path=userPath(name),row=await read(path)
    const salt=row?.value.salt||randomBytes(16).toString('hex')
    const bytes=await promisify(scrypt)(password,salt,64,{N:65536,maxmem:128*1024*1024})
    const check=bytes.subarray(0,32)
    if(action==='register'?row:(!row||!timingSafeEqual(check,Buffer.from(row.value.check,'hex'))))fail(401)
    const id=name+'.'+randomBytes(32).toString('hex')+bytes.subarray(32).toString('hex')
    await write(path,{salt,check:check.toString('hex'),session:hash(id),until:Date.now()+3600000},row?.etag)
    cookie(res,id)
    return {name}
  }
  const user=await session(req)
  if(action==='status')return {name:user?.name}
  if(action==='logout'){
    cookie(res,'')
    if(user)await write(userPath(user.name),{...user.row.value,session:null,until:0},user.row.etag)
    return {}
  }
  if(!user)fail(401)
  const path='backups/'+hash(user.name)
  if(action==='backup'){
    if(!data||typeof data!=='object'||Array.isArray(data)||Object.keys(data).some(k=>!k.startsWith('tani:')||typeof data[k]!=='string'))fail(400)
    const raw=JSON.stringify(data)
    if(Buffer.byteLength(raw)>4000000)fail(413)
    await limit('save:'+user.name,10,3600000)
    const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',user.key,iv)
    const body=Buffer.concat([iv,cipher.update(raw),cipher.final(),cipher.getAuthTag()])
    await write(path,body.toString('base64'),(await read(path))?.etag)
    return {name:user.name}
  }
  if(action==='restore'){
    const row=await read(path)
    if(!row)fail(404)
    const b=Buffer.from(row.value,'base64'),dec=createDecipheriv('aes-256-gcm',user.key,b.subarray(0,12))
    dec.setAuthTag(b.subarray(-16))
    return {name:user.name,data:JSON.parse(Buffer.concat([dec.update(b.subarray(12,-16)),dec.final()]).toString())}
  }
  fail(400)
})
