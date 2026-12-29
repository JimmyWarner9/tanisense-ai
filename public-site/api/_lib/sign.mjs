import {generateKeyPairSync,createPrivateKey,createPublicKey,sign} from 'node:crypto'
import {read,write} from './store.mjs'
let cached
async function signingKey(){
  if(cached)return cached
  const path='system/relay-key-v1'
  let row=await read(path)
  if(!row){
    const {privateKey}=generateKeyPairSync('ec',{namedCurve:'P-256'})
    try{await write(path,privateKey.export({type:'pkcs8',format:'pem'}))}
    catch(e){if(!await read(path))throw e}
    row=await read(path)
  }
  return cached=createPrivateKey(row.value)
}
export async function verificationKey(){
  return createPublicKey(await signingKey()).export({format:'jwk'})
}
export async function signature(body){
  return sign('sha256',Buffer.from(body),{key:await signingKey(),dsaEncoding:'ieee-p1363'}).toString('base64')
}
