export async function sources(distribution=false){
 const read=async p=>{const r=await fetch(p);if(!r.ok)throw Error(p);return new Uint8Array(await r.arrayBuffer())}
 const [zip,...assets]=await Promise.all(['source.zip','TemplateStep.svelte','Studio.svelte','Ink.svelte','studio.css','hand.woff2','sans.woff2'].map(read))
 const files=Object.fromEntries(Object.entries(fflate.unzipSync(zip)).filter(([k])=>!k.endsWith('/')).map(([k,v])=>[k.slice(k.indexOf('/')+1),v]))
 const edit=(path,fn)=>files[path]=fflate.strToU8(fn(fflate.strFromU8(files[path])))
 ;['src/app/TemplateStep.svelte','src/app/Studio.svelte','src/app/Ink.svelte','src/styles/studio.css','public/fonts/hand.woff2','public/fonts/sans.woff2'].forEach((p,i)=>files[p]=assets[i])
 edit('src/app/App.svelte',s=>s.replace("import StepBar from './StepBar.svelte';","import Studio from './Studio.svelte';\n  import TemplateStep from './TemplateStep.svelte';").replace(/<header class="top">[\s\S]*?<\/header>/,'<Studio />').replace('<StepPage step={current} />','{#if nav.step === 1}<TemplateStep />{:else}<StepPage step={current} />{/if}'))
 edit('src/app/StepPage.svelte',s=>s.replace(/  import TemplateStep.*\n/,'').replace(/\{#if step.n === 1\}[\s\S]*?\{:else if step.n === 2\}/,'{#if step.n === 2}'))
 edit('src/app/StepBar.svelte',s=>s.replace("String(s.n).padStart(2, '0')",'s.n'))
 edit('src/app/Footer.svelte',s=>s.replace(/Runs entirely.*panel\./,'Private by design. Your files stay in this browser.'))
 edit('src/app/Preview.svelte',s=>s.replace('let size =',`let tracking = $state(0);
  let inverse = $state(false);
  let size =`).replace('<div class="prev">',`<div class="prev" class:inverse>
  <div class="proofbar"><button class="link" onclick={() => text = 'Pack my box with five dozen liquor jugs.'}>Pangram</button><button class="link" onclick={() => text = 'AV AW To Ty Ta Wa Vo Yo LT OO HH nn oo fi fl'}>Spacing pairs</button><button class="link" onclick={() => text = '0123456789  11:48  2026  3.14159'}>Numbers</button><button class="link" aria-pressed={inverse} onclick={() => inverse = !inverse}>Invert</button><label>Tracking {tracking}px <input type="range" min="-4" max="12" bind:value={tracking}/></label></div>`).replaceAll('style="{face}', 'style="{face}letter-spacing:{tracking}px;'))
 edit('src/main.ts',s=>s.replace("import './styles/components.css';", "import './styles/components.css';\nimport './styles/studio.css';"))
 edit('e2e/smoke.spec.ts',s=>s.replaceAll('.paper svg','.printroot .sheet svg').replace("page.locator('.toggle', { hasText: /^extended$/ })","page.getByRole('button', { name: 'extended', exact: true })").replace("page.locator('.toggle', { hasText: /^latin$/ })","page.getByRole('button', { name: 'latin', exact: true })"))
 edit('src/app/steps.ts',s=>s.replace('photograph or scan','Photograph or scan').replace('sheet. add','sheet. Add').replace('check every','Check every').replace('preview. adjust','preview. Adjust').replace('name the font','Name the font').replace('woff2. save','woff2. Save'))
 if(distribution){
  await Promise.all(['Caveat-OFL.txt','DM-Sans-OFL.txt'].map(async file=>files['public/fonts/'+file]=await read(file)))
  for(const path of ['package.json','package-lock.json'])if(files[path])edit(path,s=>{const pkg=JSON.parse(s);pkg.version='0.3.0';if(pkg.packages?.[''])pkg.packages[''].version='0.3.0';return JSON.stringify(pkg,null,2)+'\n'})
  files['e2e/ink.spec.ts']=await read('ink.spec.ts')
 }
 edit('index.html',s=>s.replace(/<title>.*?<\/title>/,'<title>Inkwell — Handwriting Font Maker</title>'))
 edit('README.md',s=>'# Inkwell\n\nChoose Print → Draw on screen for on-screen lettering. The pad holds temporary strokes while you stay in Print. Add drawings to Capture to save them as regular sheets before leaving the step. Refine includes proof presets, tracking and inverse previews.\n\n'+s)
 return files
}