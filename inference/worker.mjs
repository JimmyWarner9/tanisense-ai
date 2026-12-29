// Only signed requests from the production TaniSense server may use this binding.
let key
async function verify(body,sig){
  if(!key){
    key=await crypto.subtle.importKey('jwk',{"kty":"EC","x":"LUmdB-nX4iPbQ_nkZnR8IFX9bdQwur4pyVIQZ_wWihM","y":"RMJ8mBS0vsiNrUHwxOBfJVcfKOL4n9jaoUJajyNb2tk","crv":"P-256"},{name:'ECDSA',namedCurve:'P-256'},false,['verify'])
  }
  return crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,Uint8Array.from(atob(sig),c=>c.charCodeAt(0)),body)
}
export default {
  async fetch(request,env){
    const sig=request.headers.get('X-Tani-Signature')
    if(request.method!=='POST'||!sig||!/^[A-Za-z0-9+/]{86}==$/.test(sig)||Number(request.headers.get('content-length'))>2600000)return new Response(null,{status:403})
    const body=await request.arrayBuffer()
    if(!await verify(body,sig).catch(()=>null))return new Response(null,{status:403})
    const {time,messages}=JSON.parse(new TextDecoder().decode(body))
    if(Math.abs(Date.now()-time)>30000)return new Response(null,{status:403})
    const data=await env.AI.run('@cf/google/gemma-4-26b-a4b-it',{messages,max_tokens:850,chat_template_kwargs:{enable_thinking:false},temperature:0.3}).catch(()=>null)
    if(!data)return new Response(null,{status:503})
    const answer=data.choices?.[0]?.message?.content||data.response
    if(typeof answer!=='string'||!answer.trim())return new Response(null,{status:502})
    return Response.json({answer:answer.trim()},{headers:{'Cache-Control':'no-store'}})
  }
}
