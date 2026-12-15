<script module lang="ts">
 type Line={d:string,w:number,solid:boolean,dx:number,dy:number,shade:boolean};
 type Sheet={lines:Line[],past:Line[][],future:Line[][]};
 const book=$state<Record<string,Sheet>>({});
 const linked=new Map<string,string[]>();
</script>
<script lang="ts">
 import {SETS} from '../charset/sets';
 import {PAPERS,placeChars,cellRect} from '../template/layout';
 import {project} from '../store/project.svelte';
 import {nav} from '../store/nav.svelte';
 import {addFile,captures,removeCapture} from '../store/captures.svelte';
 let {pages}:{pages:string[]}=$props();
 const tools=[['Pen','M4 16 17 3l4 4L8 20l-6 2zM14 6l4 4'],['Line','M4 20 20 4'],['Box','M4 4h16v16H4z'],['Oval','M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0'],['Triangle','M12 3 22 20H2z'],['Erase','M3 14 14 3l7 7-10 10H9zM8 9l7 7M10 20h12']];
 let index=$state(0), width=$state(1.1), busy=$state(false), error=$state('');
 let tool=$state('Pen'), smooth=$state(true), solid=$state(false), guide=$state(true), grid=$state(false);
 let offset=$state(1.5), direction=$state('Right'), copies=$state(2), filter=$state('All');
 let clipboard=$state<Line[]>([]), preview=$state<Line|null>(null), picking=$state(false);
 let pointer:number|null=null, points:number[][]=[];
 const chars=$derived(SETS[project.setId].chars);
 const pos=$derived(Math.min(index,chars.length-1));
 const ch=$derived(chars[pos]);
 const lines=$derived(book[ch]?.lines??[]);
 const done=$derived(chars.filter(c=>book[c]?.lines.length).length);
 const key=$derived(project.setId+project.paper);
 const updating=$derived(captures.items.some(c=>linked.get(key)?.includes(c.uid)));
 const shaped=$derived(['Box','Oval','Triangle'].includes(tool));
 function commit(next:Line[]){
  book[ch]??={lines:[],past:[],future:[]};
  const sheet=book[ch];
  sheet.past=[...sheet.past.slice(-49),sheet.lines];
  sheet.lines=next;sheet.future=[];
 }
 function undo(redo=false){
  const sheet=book[ch];if(!sheet||busy||pointer!==null)return;
  const previous=(redo?sheet.future:sheet.past).pop();if(!previous)return;
  (redo?sheet.past:sheet.future).push(sheet.lines);sheet.lines=previous;
 }
 function jump(i:number){
  if(busy||pointer!==null||i<0||i>=chars.length)return;
  index=i;picking=false;
  requestAnimationFrame(()=>document.querySelector('.glyphs [aria-current=true]')?.scrollIntoView({block:'nearest'}));
 }
 function shortcut(e:KeyboardEvent){
  if(!document.querySelector('.pad[open]')||busy||e.altKey)return;
  if(e.ctrlKey||e.metaKey){if(e.key.toLowerCase()==='z'){e.preventDefault();undo(e.shiftKey)}return}
  if(e.target instanceof HTMLSelectElement)return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   if(e.target instanceof HTMLInputElement)return;
   e.preventDefault();jump(pos+(e.key==='ArrowLeft'?-1:1));
  }else if(chars.includes(e.key)){e.preventDefault();jump(chars.indexOf(e.key))}
 }
 function draw(e:PointerEvent,start=false){
  const node=e.currentTarget as SVGSVGElement;
  if(start){
   if(pointer!==null||busy||e.button!==0)return;
   if(tool==='Erase'){
    const target=(e.target as Element).closest('[data-index]');
    if(target)commit(lines.filter((_,i)=>i!==Number(target.getAttribute('data-index'))));
    return;
   }
   node.setPointerCapture(e.pointerId);pointer=e.pointerId;points=[];
  }
  if(pointer!==e.pointerId)return;
  const r=node.getBoundingClientRect();
  const x=+Math.max(1.6,Math.min(19.4,21*(e.clientX-r.left)/r.width)).toFixed(2);
  const y=+Math.max(2,Math.min(24,26*(e.clientY-r.top)/r.height)).toFixed(2);
  points.push([x,y]);
  const [a,b]=points[0];let d=`M${a} ${b}`;
  if(tool==='Line')d+=`L${x} ${y}`;
  else if(tool==='Box')d+=`H${x}V${y}H${a}Z`;
  else if(tool==='Triangle')d=`M${(a+x)/2} ${b}L${x} ${y}H${a}Z`;
  else if(tool==='Oval'){
   const arc=`A${Math.abs(x-a)/2} ${Math.abs(y-b)/2} 0 1 0 `,m=(b+y)/2;
   d=`M${a} ${m}${arc}${x} ${m}${arc}${a} ${m}Z`;
  }else{
   for(let i=1;i<points.length;i++){
    const [u,v]=points[i],[s,t]=points[i-1];
    d+=smooth&&i>1?`Q${s} ${t} ${(s+u)/2} ${(t+v)/2}`:`L${u} ${v}`;
   }
   d+=`L${x} ${y}l.001 0`;
  }
  preview={d,w:width,solid:shaped&&solid,dx:0,dy:0,shade:false};
 }
 function finish(e:PointerEvent,cancel=false){
  if(pointer!==e.pointerId)return;
  if(!cancel&&preview&&(tool==='Pen'||points.length>1))commit([...lines,preview]);
  preview=null;pointer=null;
 }
 function repeat(){
  const last=lines.at(-1);if(!last)return;
  const dx=direction==='Down'?0:offset,dy=direction==='Right'?0:offset;
  commit([...lines,...Array.from({length:copies},(_,i)=>({...last,dx:last.dx+dx*(i+1),dy:last.dy+dy*(i+1)}))]);
 }
 function paint(line:Line,i:number){
  const path=(x:number,y:number,w:number,color:string)=>`<path transform="translate(${line.dx+x} ${line.dy+y})" d="${line.d}" stroke="${color}" fill="${line.solid?color:'none'}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  return `<g data-index="${i}">${line.shade?path(.86,.86,line.w,'black')+path(0,0,line.w+.42,'white'):''}${path(0,0,line.w,'black')}</g>`;
 }
 async function save(){
  busy=true;error='';
  const added:string[]=[];
  try{
   const p=PAPERS[project.paper];
   for(let i=0;i<pages.length;i++){
    let ink='';
    for(const c of placeChars(chars,project.paper)){
     if(c.page!==i+1||!book[c.char]?.lines.length)continue;
     const r=cellRect(project.paper,c.row,c.col);
     ink+=`<svg x="${r.x+.45}" y="${r.y+.5}" width="20.1" height="25" viewBox="0.45 0.5 20.1 25" overflow="hidden">${book[c.char].lines.map(paint).join('')}</svg>`;
    }
    if(!ink)continue;
    const svg=pages[i].replace('</svg>',ink+'</svg>').replace(/width="[\d.]+mm" height="[\d.]+mm"/,`width="${p.w*10}" height="${p.h*10}"`);
    const img=new Image();img.src=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
    try{await img.decode();const cv=document.createElement('canvas');cv.width=p.w*10;cv.height=p.h*10;cv.getContext('2d')!.drawImage(img,0,0);
     const blob=await new Promise<Blob>((ok,fail)=>cv.toBlob(b=>b?ok(b):fail()));
     const uid=crypto.randomUUID();added.push(uid);
     await addFile(blob,{uid,name:`Ink · page ${i+1}`,page:i+1});
     const result=captures.items.find(c=>c.uid===uid);
     if(!result||result.status==='failed'||result.error)throw Error();
    }finally{URL.revokeObjectURL(img.src)}
   }
   const old=linked.get(key)??[];
   for(const item of [...captures.items])if(old.includes(item.uid))removeCapture(item.id);
   linked.set(key,added);nav.step=2;
  }catch{
   for(const item of [...captures.items])if(added.includes(item.uid))removeCapture(item.id);
   error='Unable to create a sheet. Please try again.';
  }finally{busy=false}
 }
</script>
<svelte:window onkeydown={shortcut}/>
<div class="padhead"><h2>Draw on screen</h2><span aria-live="polite">{done} of {chars.length} drawn</span><progress value={done} max={chars.length} aria-label="Drawing progress"></progress><form method="dialog"><button class="close" disabled={busy} aria-label="Close">×</button></form></div>
<fieldset class="workbench" disabled={busy}>
 <section class="library" class:picking>
  <div class="tooltitle">Characters <button class="mobilepick" onclick={()=>picking=false}>Done</button></div>
  <div class="filters">{#each ['All','Drawn','Empty'] as f}<button aria-pressed={filter===f} onclick={()=>filter=f}>{f}</button>{/each}</div>
  <div class="glyphs">{#each chars as c,i}
   {#if filter==='All'||(filter==='Drawn')===!!book[c]?.lines.length}
    <button aria-label={'Draw '+c} aria-current={i===pos?'true':undefined} class:filled={!!book[c]?.lines.length} onclick={()=>jump(i)}>{c}</button>
   {/if}
  {/each}</div>
  <small>Type a character to jump to it.</small>
 </section>
 <section class="easel">
  <div class="navigate"><button aria-label="Previous character" disabled={!pos} onclick={()=>jump(pos-1)}>‹</button><button class="selectchar" onclick={()=>{filter='All';picking=!picking;requestAnimationFrame(()=>document.querySelector<HTMLButtonElement>('.glyphs [aria-current=true]')?.focus())}}>Glyph <b>{ch}</b> <span>▾</span></button><button aria-label="Next character" disabled={pos===chars.length-1} onclick={()=>jump(pos+1)}>›</button></div>
  <svg class="drawing" class:erase={tool==='Erase'} viewBox="0 0 21 26" role="img" aria-label={'Draw '+ch} onpointerdown={e=>draw(e,true)} onpointermove={e=>draw(e)} onpointerup={e=>finish(e)} onpointercancel={e=>finish(e,true)} onlostpointercapture={e=>finish(e,true)}>
   {#if grid}<defs><pattern id="squares" width="1" height="1" patternUnits="userSpaceOnUse"><path d="M1 0H0V1" stroke="#dedede" fill="none" stroke-width=".06"/></pattern></defs><rect width="21" height="26" fill="url(#squares)"/>{/if}
   {#if guide}<text x="10.5" y="19.24" font-size="18" font-family="Georgia" fill="#eaeaea" text-anchor="middle">{ch}</text>{/if}
   <path d="M0 5.72H21M0 10.92H21M0 23.1H21" stroke="#8ec5f0" stroke-dasharray=".4 .3" stroke-width=".07"/><path d="M0 19.24H21" stroke="#79b7ea" stroke-width=".1"/>
   <svg x=".45" y=".5" width="20.1" height="25" viewBox="0.45 0.5 20.1 25" overflow="hidden">{@html lines.map(paint).join('')}{@html preview?paint(preview,lines.length):''}</svg>
  </svg>
  <small>{tool==='Erase'?'Tap a stroke to remove it.':tool==='Pen'?'Draw over the guide or use your own style.':'Drag across the pad to draw a '+tool.toLowerCase()+'.'}</small>
  <div class="history"><button disabled={!book[ch]?.past.length} onclick={()=>undo()}>↶ Undo</button><button disabled={!book[ch]?.future.length} onclick={()=>undo(true)}>↷ Redo</button><button disabled={!lines.length} onclick={()=>commit([])}>Clear</button></div>
  <div class="checks"><label><input type="checkbox" bind:checked={guide}/> Guide</label><label><input type="checkbox" bind:checked={grid}/> Grid</label></div>
 </section>
 <section class="drawingtools">
  <div class="tooltitle">Tools</div>
  <div class="toolgrid">{#each tools as t}<button aria-pressed={tool===t[0]} onclick={()=>tool=t[0]}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={t[1]}/></svg>{t[0]}</button>{/each}</div>
  <div class="options"><label>Width <input aria-label="Pen width" type="range" min="0.4" max="2.6" step="0.1" bind:value={width}/>{width.toFixed(1)}</label>
  {#if tool==='Pen'}<label><input type="checkbox" bind:checked={smooth}/> Smooth strokes</label>{:else if shaped}<label><input type="checkbox" bind:checked={solid}/> Filled shape</label>{/if}</div>
  <div class="tooltitle">Last stroke</div>
  <div class="effects"><button disabled={!lines.length} aria-pressed={!!lines.at(-1)?.shade} onclick={()=>commit(lines.map((l,i)=>i===lines.length-1?{...l,shade:!l.shade}:l))}>Shadow</button><button disabled={!lines.length} onclick={repeat}>Repeat ×{copies}</button></div>
  <label>Copies <input type="range" min="1" max="6" bind:value={copies}/>{copies}</label>
  <label>Gap <input type="range" min="0.5" max="6" step="0.25" bind:value={offset}/>{offset}</label>
  <label>Direction <select bind:value={direction}><option>Right</option><option>Down</option><option>Diagonal</option></select></label>
  <div class="effects clip"><button disabled={!lines.length} onclick={()=>clipboard=[...lines]}>Copy glyph</button><button disabled={!clipboard.length} onclick={()=>commit([...lines,...clipboard])}>Paste</button></div>
 </section>
</fieldset>
<div class="padfoot"><small role="status">{error||'Editable until reload. Save your drawings to Capture.'}</small><button class="primary" disabled={!done||busy} onclick={save}>{busy?'Adding…':updating?'Update Capture →':'Add to Capture →'}</button></div>