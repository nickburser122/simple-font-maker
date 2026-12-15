export async function sources(distribution=false){
 const read=async path=>{
  const response=await fetch(path)
  if(!response.ok)throw Error(path)
  return new Uint8Array(await response.arrayBuffer())
 }
 const paths=['src/app/TemplateStep.svelte','src/app/Ink.svelte','src/styles/studio.css','src/styles/pad.css']
 if(distribution)paths.push('README.md','e2e/ink.spec.ts','src/main.ts')
 const [zip,...assets]=await Promise.all(['upstream.zip',...paths].map(read))
 const files={}
 for(const [key,data] of Object.entries(fflate.unzipSync(zip))){
  const path=key.slice(key.indexOf('/')+1)
  if(!path.endsWith('/')&&(/^(src|public|tests|e2e|\.github)\//.test(path)||/^(package(-lock)?\.json|.*\.config\.(ts|js)|tsconfig.json|index.html|\.gitignore)$/.test(path)))files[path]=data
 }
 paths.forEach((path,i)=>files[path]=assets[i])
 const ci='.github/workflows/ci.yml'
 files[ci]=fflate.strToU8(fflate.strFromU8(files[ci]).replaceAll('ubuntu-latest','ubuntu-24.04'))
 return files
}
