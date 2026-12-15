import {sources} from './build.js'
import * as runtime from './runtime.js'
function loader(code,packages){
 const cache={}
 function load(id,parent=''){
  if(packages[id])return packages[id]
  const base=new URL(id,'https://local/'+parent).pathname.slice(1)
  const name=[base,base+'.ts'].find(p=>code[p])
  if(!name)throw Error('Missing '+id+' in '+parent)
  if(cache[name])return cache[name]
  const exports=cache[name]={}
  Function('require','exports',code[name])(p=>load(p,name),exports)
  return exports
 }
 return load
}
async function start(){
 const files=await (window.prepared||sources()),code={}
 const text=k=>fflate.strFromU8(files[k])
 const url=p=>new URL(p,location.href).href
 const style=document.createElement('style')
 style.textContent=['tokens','base','components','studio','pad'].map(k=>text('src/styles/'+k+'.css')).join('\n').replace(/\/fonts\/([\w.-]+)/g,(_,p)=>URL.createObjectURL(new Blob([files['public/fonts/'+p]],{type:'font/woff2'})))
 document.head.append(style)
 const transform=(s,plugins)=>Babel.transform(s,{plugins,comments:false,compact:true}).code
 for(const p of Object.keys(files)){
  if(!/^src\/.*\.(ts|svelte)$/.test(p)||/\.d\.ts|src\/(main|sw)\.ts/.test(p))continue
  let s=text(p).replace("new URL('./pipeline.worker.ts', import.meta.url)",'window.inkWorker').replace("import('brotli')",`import('${url('br.js')}')`)
  if(p.endsWith('.svelte'))s=svelte.compile(s,{filename:p,runes:true,generate:'client',css:'injected'}).js.code
  else {s=transform(s,['transform-typescript']);if(p.endsWith('.svelte.ts'))s=svelte.compileModule(s,{filename:p}).js.code}
  code[p]=transform(s,['transform-modules-commonjs'])
 }
 const workerCode=Object.fromEntries(Object.entries(code).filter(([p])=>!/^src\/(app|store)\//.test(p)))
 const worker=`const inbox=[];self.onmessage=e=>inbox.push(e);try{const [ot,trace]=await Promise.all([import('${url('ot.js')}'),import('${url('trace.js')}')]);(${loader})(${JSON.stringify(workerCode)},{'opentype.js':{...ot,__esModule:true,default:ot.default||ot},'esm-potrace-wasm':trace})('src/worker/pipeline.worker.ts')}catch(e){console.error(e.stack||e.message);self.onmessage=({data})=>postMessage({rid:data.rid,type:'error',message:e.message})}for(const e of inbox)self.onmessage(e)`
 window.inkWorker=URL.createObjectURL(new Blob([worker],{type:'text/javascript'}))
 const load=loader(code,{'svelte/internal/client':new Proxy(runtime,{get:(t,k)=>k==='__esModule'?true:t[k]}),'svelte/internal/disclose-version':{},'svelte/internal/flags/legacy':{}})
 load('src/store/theme.svelte').initTheme()
 const app=load('src/app/App.svelte').default
 customElements.define('ink-app',runtime.create_custom_element(app,{},[],[],false))
 document.querySelector('#boot').remove()
 const source=document.createElement('button')
 source.className='link'
 source.textContent='Download source ZIP'
 source.onclick=async()=>{
  source.disabled=true
  source.textContent='Preparing source…'
  try{
   const project=await sources(true)
   const bytes=fflate.zipSync(project)
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([bytes],{type:'application/zip'}))
   a.download='simple-font-maker-0.3.0.zip'
   a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),10000)
   source.textContent='Download source ZIP'
  }catch(e){source.textContent='Retry source download';console.error(e)}finally{source.disabled=false}
 }
 await runtime.tick()
 document.querySelector('.foot')?.append(source)
}
start().catch(e=>{console.error(e.stack||e.message,e.frame||'');document.querySelector('#boot').textContent='Could not load Inkwell. Reload to retry.'})