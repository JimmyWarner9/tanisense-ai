// Run "node start-tani.mjs" to start both loopback services on this computer.
import {spawn} from 'node:child_process'
import {existsSync} from 'node:fs'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
const cwd=fileURLToPath(new URL('.',import.meta.url))
const runtime=join(homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','python','python.exe')
const python=process.env.TANI_PYTHON || (existsSync(runtime)?runtime:'python')
const children=new Set()
function launch(cmd,args){
  const child=spawn(cmd,args,{cwd,stdio:'inherit',windowsHide:true})
  children.add(child)
  child.on('error',err=>console.error(err.message))
  child.on('exit',()=>children.delete(child))
}
async function running(url){
  try{return (await fetch(url,{headers:{Origin:'http://127.0.0.1:4173'},signal:AbortSignal.timeout(3000)})).ok}
  catch{return false}
}
if(!await running('http://127.0.0.1:4173/api/status'))launch(process.execPath,['server.mjs'])
if(!await running('http://127.0.0.1:4174/status')){
  if(existsSync(join(cwd,'.training','tani-adapter.safetensors')))launch(python,['-u','tani-gen.py','serve'])
  else console.log('No trained adapter found. Guided mode available.')
}
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{for(const child of children)child.kill()})
