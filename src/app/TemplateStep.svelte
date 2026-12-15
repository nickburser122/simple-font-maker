<script lang="ts">
 import {SETS} from '../charset/sets';
 import {PAPERS,placeChars,cellRect} from '../template/layout';
 import {renderAllPages,esc} from '../template/render-svg';
 import {project} from '../store/project.svelte';
 import {nav} from '../store/nav.svelte';
 import Ink from './Ink.svelte';
 const pages=$derived(renderAllPages(project.setId,project.paper));
 const chars=$derived(SETS[project.setId].chars);
 let page=$state(0), sample=$state(true), zoom:HTMLDialogElement, pad:HTMLDialogElement;
 const example=$derived(placeChars(chars,project.paper).filter(c=>c.page===page+1).map((c,i)=>{
  const r=cellRect(project.paper,c.row,c.col), x=r.x+10.5,y=r.y+19+Math.sin(i*45)*.8;
  return `<text x="${x}" y="${y}" text-anchor="middle" transform="rotate(${Math.sin(i*9)*5} ${x} ${y})" style="font: ${19+Math.sin(i)*1.1}px Hand;fill:#192235">${esc(c.char)}</text>`
 }).join(''));
 const sheet=$derived((pages[page]||pages[0]).replace('</svg>',(sample?example:'')+'</svg>'));
 function download(){pages.forEach((svg,i)=>setTimeout(()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));a.download=`template-${project.setId}-${project.paper}-p${i+1}.svg`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
 },250*i))}
</script>
<section class="workspace" aria-labelledby="h-print">
 <div class="config">
  <div class="kicker">Step 01 / 04</div>
  <h1 id="h-print" tabindex="-1">Create your <em>font<svg viewBox="0 0 175 16" aria-hidden="true"><path d="M3 13Q74 -2 171 6Q90 5 41 14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg></em></h1>
  <p class="intro">Choose a character set, then draw on screen or print a sheet to fill in by hand.</p>
  <div class="group" role="group" aria-labelledby="l-set"><div class="label" id="l-set">Character set</div>
   <div class="sets">{#each Object.values(SETS) as set,i}
    <button aria-label={set.label.toLowerCase()} aria-pressed={project.setId===set.id} onclick={()=>{page=0;project.setId=set.id}}><strong>{['Aa','&?','Àß'][i]}</strong><b>{set.label}</b><small>{set.chars.length} glyphs</small></button>
   {/each}</div>
  </div>
  <div class="instead"><button onclick={()=>pad.showModal()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16 17 3a2 2 0 0 1 3 3L7 19l-5 2zM14 6l4 4M11 21q3-4 6-1t5-2"/></svg>Draw on screen<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7"/></svg></button></div>
  <div class="divider">or use paper</div>
  <div class="group" role="group" aria-labelledby="l-paper"><div class="label" id="l-paper">Paper size</div>
   <div class="sizes">{#each Object.values(PAPERS) as p}
    <button aria-label={p.label.toLowerCase()} aria-pressed={project.paper===p.id} onclick={()=>{page=0;project.paper=p.id}}><i></i><b>{p.label}</b><small>{p.id==='a4'?'210 × 297 mm':'8.5 × 11 in'}</small></button>
   {/each}</div>
  </div>
  <div class="outputs"><button class="printbtn" aria-label="print the sheet" onclick={()=>window.print()}><svg viewBox="0 0 24 24"><path d="M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11.5h1"/></svg>Print sheet</button><button onclick={download}><svg viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg>Download SVG</button></div>

 </div>
 <div class="desk">
  <div class="deskhead"><span>Sheet preview</span><button title="Enlarge sheet" aria-label="Enlarge sheet" onclick={()=>zoom.showModal()}><svg viewBox="0 0 24 24"><path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6"/></svg></button></div>
  <div class="stage"><div class="stationery"><div class="printout">{@html sheet}</div><div class="tape"></div></div><div class="pencil"><i></i></div></div>
  <div class="deskfoot"><button class="switch" role="switch" aria-checked={sample} onclick={()=>sample=!sample}><i></i>Show example</button><div class="pager">{#if pages.length>1}<button disabled={!page} onclick={()=>page--} aria-label="Previous page">‹</button>{/if}Page {page+1} of {pages.length}{#if pages.length>1}<button disabled={page===pages.length-1} onclick={()=>page++} aria-label="Next page">›</button>{/if}</div></div>
 </div>
</section>
<div class="advance"><span><svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3"/></svg>Everything stays on your device</span><button onclick={()=>nav.step=2}>Next: Capture <svg viewBox="0 0 24 24"><path d="M2 12h19m-7-7 7 7-7 7"/></svg></button></div>
<dialog class="zoom" bind:this={zoom} aria-label="Sheet preview"><button class="close" aria-label="Close" onclick={()=>zoom.close()}>×</button><div class="printout">{@html sheet}</div></dialog>
<dialog class="pad" bind:this={pad} aria-label="Draw on screen"><Ink {pages}/></dialog>