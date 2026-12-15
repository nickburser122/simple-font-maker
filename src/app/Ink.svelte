<script lang="ts">
 import {SETS} from '../charset/sets';
 import {PAPERS,placeChars,cellRect} from '../template/layout';
 import {project} from '../store/project.svelte';
 import {nav} from '../store/nav.svelte';
 import {addFile} from '../store/captures.svelte';
 let {pages}:{pages:string[]}=$props();
 let drawings=$state<Record<string,{d:string,w:number}[]>>({});
 let index=$state(0), width=$state(1.1),busy=$state(false),error=$state('');
 let pointer:number|null=null;
 const chars=$derived(SETS[project.setId].chars);
 const ch=$derived(chars[Math.min(index,chars.length-1)]);
 const done=$derived(chars.filter(c=>drawings[c]?.length).length);
 function draw(e:PointerEvent,start=false){
  const node=e.currentTarget as SVGSVGElement;
  if(start){if(pointer!==null||busy)return;node.setPointerCapture(e.pointerId);pointer=e.pointerId}
  if(pointer!==e.pointerId)return;
  const r=node.getBoundingClientRect();
  const x=Math.max(1.6,Math.min(19.4,21*(e.clientX-r.left)/r.width)).toFixed(2),y=Math.max(2,Math.min(24,26*(e.clientY-r.top)/r.height)).toFixed(2);
  drawings[ch]??=[];
  if(start)drawings[ch].push({d:`M${x} ${y}l0.01 0`,w:width});
  else {const a=drawings[ch];if(a.length)a[a.length-1].d+=`L${x} ${y}`}
 }
 async function save(){
  busy=true;error='';
  try{
   const p=PAPERS[project.paper];
   for(let i=0;i<pages.length;i++){
    let ink='';
    for(const c of placeChars(chars,project.paper)){
     if(c.page!==i+1)continue;
     const r=cellRect(project.paper,c.row,c.col);
     for(const line of drawings[c.char]||[])ink+=`<path transform="translate(${r.x} ${r.y})" d="${line.d}" stroke="black" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-width="${line.w}"/>`;
    }
    if(!ink)continue;
    const svg=pages[i].replace('</svg>',ink+'</svg>').replace(/width="[\d.]+mm" height="[\d.]+mm"/,`width="${p.w*10}" height="${p.h*10}"`);
    const img=new Image();img.src=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
    try{await img.decode();const cv=document.createElement('canvas');cv.width=p.w*10;cv.height=p.h*10;cv.getContext('2d')!.drawImage(img,0,0);
     const blob=await new Promise<Blob>((ok,fail)=>cv.toBlob(b=>b?ok(b):fail()));
     await addFile(blob,{name:`Ink · page ${i+1}`,page:i+1});
    }finally{URL.revokeObjectURL(img.src)}
   }
   nav.step=2;
  }catch{error='Unable to create a sheet. Please try again.'}finally{busy=false}
 }
</script>
<form method="dialog"><button class="close" disabled={busy} aria-label="Close">×</button></form>
<h2>Draw on screen</h2><p>{done} of {chars.length} drawn · Add to Capture to save.</p>
<div class="inkrow"><button aria-label="Previous character" disabled={!index||busy} onclick={()=>index=Math.min(index,chars.length-1)-1}>‹</button>
<svg class="drawing" viewBox="0 0 21 26" role="img" aria-label={'Draw '+ch} onpointerdown={e=>draw(e,true)} onpointermove={e=>draw(e)} onlostpointercapture={()=>pointer=null}>
 <text x="10.5" y="19.24" font-size="18" font-family="Georgia" fill="#ededed" text-anchor="middle">{ch}</text>
 <path d="M0 5.72H21M0 10.92H21M0 23.1H21" stroke="#8ec5f0" stroke-dasharray=".4 .3" stroke-width=".07"/><path d="M0 19.24H21" stroke="#79b7ea" stroke-width=".1"/>
 {#each drawings[ch]||[] as line}<path d={line.d} fill="none" stroke="black" stroke-width={line.w} stroke-linejoin="round" stroke-linecap="round"/>{/each}
</svg><button aria-label="Next character" disabled={index>=chars.length-1||busy} onclick={()=>index++}>›</button></div>
<div class="proofbar"><select aria-label="Character" disabled={busy} bind:value={index}>{#each chars as c,i}<option value={i}>{c}{drawings[c]?.length?' ✓':''}</option>{/each}</select><label>Pen <input aria-label="Pen width" type="range" min="0.5" max="2.6" step="0.1" bind:value={width}/></label><button disabled={!drawings[ch]?.length||busy} onclick={()=>drawings[ch].pop()}>Undo</button><button disabled={!drawings[ch]?.length||busy} onclick={()=>drawings[ch]=[]}>Clear</button></div>
<p role="status">{error}</p><button class="primary" disabled={!done||busy} onclick={save}>{busy?'Adding…':'Add to Capture →'}</button>