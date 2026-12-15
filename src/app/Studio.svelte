<script lang="ts">
 import StepBar from './StepBar.svelte';
 let guide: HTMLDialogElement;
</script>
<header class="mast">
 <div class="brand"><svg width="49" height="43" viewBox="0 0 54 44" fill="none" aria-hidden="true"><path d="M4 32C15 29 41 7 34 4C27 0 2 37 10 39C16 41 38 15 42 12C48 7 21 43 30 37C40 29 40 23 44 26C46 28 42 33 51 29" stroke="#fa5521" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/></svg>Inkwell</div>
 <StepBar />
 <button class="help" onclick={()=>guide.showModal()}><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 5 2.3c-1.3 1-2 1.2-2 3M12 16v2"/></svg> How it works</button>
</header>
<dialog bind:this={guide} aria-label="How it works"><button class="close" aria-label="Close" onclick={()=>guide.close()}>×</button><h2>How it works</h2>
 <ol><li><b>Print</b> at actual size. Use a dark pen, follow the blue guides and leave the black markers untouched. Or draw on screen instead.</li><li><b>Capture</b> in even light. Include all four corners. Check the detected page and adjust the corner handles if needed.</li><li><b>Refine</b> your outlines, check missing letters and test spacing. Add another sheet of the same page for alternate shapes.</li><li><b>Export</b> OTF or TTF for desktop, WOFF or WOFF2 for the web. Save a project file for a portable backup. Projects can also be opened from Export.</li></ol>
</dialog>