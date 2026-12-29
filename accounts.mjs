import {DatabaseSync} from 'node:sqlite'
import {randomBytes,scryptSync,timingSafeEqual,createCipheriv,createDecipheriv} from 'node:crypto'

import {join} from 'node:path'
const db=new DatabaseSync(process.env.TANI_DB||join(process.cwd(),'.tanisense.sqlite'))
db.exec('CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY,salt BLOB,checkkey BLOB,backup BLOB)')
const sessions=new Map()
const cookie='tani_session'
export async function accounts(req,res,end){
  let raw=''
  req.setEncoding('utf8')
  for await(const part of req){raw+=part;if(raw.length>12000000)return end(413)}
  const {action,name,password,data}=JSON.parse(raw)
  const token=req.headers.cookie?.match(/(?:^|; )tani_session=([a-f0-9]+)/)?.[1]
  for(const [k,v] of sessions)if(v.until<Date.now())sessions.delete(k)
  if(action==='register'||action==='login'){
    if(typeof name!=='string'||!/^[a-z0-9_]{3,32}$/i.test(name)||typeof password!=='string'||password.length<12||password.length>128)return end(400)
    const row=db.prepare('SELECT salt,checkkey FROM users WHERE name=?').get(name)
    if((action==='register')===Boolean(row))return end(401)
    const salt=row?.salt||randomBytes(16)
    const bytes=scryptSync(password,salt,64,{N:65536,maxmem:128*1024*1024})
    const check=bytes.subarray(0,32)
    if(row&&!timingSafeEqual(row.checkkey,check))return end(401)
    if(!row)db.prepare('INSERT INTO users(name,salt,checkkey) VALUES(?,?,?)').run(name,salt,check)
    const id=randomBytes(32).toString('hex')
    sessions.delete(token)
    sessions.set(id,{name,key:bytes.subarray(32),until:Date.now()+3600000})
    res.setHeader('Set-Cookie',cookie+'='+id+'; HttpOnly; SameSite=Strict; Path=/api; Max-Age=3600')
    return end(200,{name})
  }
  const user=sessions.get(token)
  if(action==='status')return end(200,{name:user?.name})
  if(!user)return end(401)
  if(action==='logout'){sessions.delete(token);return end(200)}
  if(action==='backup'){
    if(!data||Object.keys(data).some(k=>!k.startsWith('tani:')||typeof data[k]!=='string'))return end(400)
    const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',user.key,iv)
    const encrypted=Buffer.concat([iv,cipher.update(JSON.stringify(data)),cipher.final(),cipher.getAuthTag()])
    db.prepare('UPDATE users SET backup=? WHERE name=?').run(encrypted,user.name)
    return end(200,{name:user.name})
  }
  if(action==='restore'){
    const {backup}=db.prepare('SELECT backup FROM users WHERE name=?').get(user.name)
    if(!backup)return end(404)
    const cipher=createDecipheriv('aes-256-gcm',user.key,backup.slice(0,12))
    cipher.setAuthTag(backup.slice(-16))
    return end(200,{name:user.name,data:JSON.parse(Buffer.concat([cipher.update(backup.slice(12,-16)),cipher.final()]).toString())})
  }
  return end(400)
}

