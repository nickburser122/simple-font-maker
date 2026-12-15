<script lang="ts">
  import { preview } from '../store/preview.svelte';

  let text = $state('The quick brown fox jumps over the lazy dog 0123456789');
  let tracking = $state(0);
  let inverse = $state(false);
  let size = $state(48);
  const sizes = [12, 18, 24, 36, 60, 96];
  const face = $derived(preview.family ? `font-family:'${preview.family}',serif;` : '');
</script>

<div class="prev" class:inverse>
  <div class="proofbar"><button class="link" onclick={() => text = 'Pack my box with five dozen liquor jugs.'}>Pangram</button><button class="link" onclick={() => text = 'AV AW To Ty Ta Wa Vo Yo LT OO HH nn oo fi fl'}>Spacing pairs</button><button class="link" onclick={() => text = '0123456789  11:48  2026  3.14159'}>Numbers</button><button class="link" aria-pressed={inverse} onclick={() => inverse = !inverse}>Invert</button><label>Tracking {tracking}px <input type="range" min="-4" max="12" bind:value={tracking}/></label></div>
  <textarea bind:value={text} rows="2" aria-label="preview text" style="{face}letter-spacing:{tracking}px;font-size:{size}px"></textarea>
  <div class="row">
    <label class="slider">
      <span class="meta">size {size}px</span>
      <input type="range" min="12" max="160" bind:value={size} />
    </label>
    <p class="meta">
      {preview.progress ||
        preview.error ||
        (preview.family ? `${preview.count} glyphs in the preview.` : 'no glyphs yet. add a photo in step 02.')}
    </p>
  </div>
  <div class="waterfall">
    {#each sizes as s}
      <div class="wf">
        <span class="meta">{s} px</span>
        <span class="wft" style="{face}letter-spacing:{tracking}px;font-size:{s}px">{text}</span>
      </div>
    {/each}
  </div>
</div>
