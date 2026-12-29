import {verificationKey} from './_lib/sign.mjs'
export default async function handler(req,res){
  if(req.method!=='GET')return res.status(405).end()
  res.setHeader('Cache-Control','public, max-age=3600')
  res.json(await verificationKey())
}
