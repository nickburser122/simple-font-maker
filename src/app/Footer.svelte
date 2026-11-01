<script lang="ts">
  import { captures } from '../store/captures.svelte';
  import { eraseEverything, persistState } from '../store/persist.svelte';
  import { writer } from '../store/writer.svelte';
  import ThemeSwitch from './ThemeSwitch.svelte';

  let confirming = $state(false);

  const unsaved = $derived(captures.items.filter((c) => c.unsaved).length);
  const notes = $derived(
    [
      !writer.owned
        ? "this project is open in another tab. changes here won't be saved. close the other tab and reload to continue there."
        : '',
      writer.owned && persistState.saveFailed
        ? "your work couldn't be saved in this browser. storage may be full. save the project file to keep it."
        : '',
      writer.owned && unsaved > 0
        ? `${unsaved} ${unsaved === 1 ? 'photo' : 'photos'} couldn't be stored in this browser. the glyphs are kept, but the photo will be gone after a reload.`
        : '',
    ].filter(Boolean),
  );

  async function erase(): Promise<void> {
    await eraseEverything();
    confirming = false;
  }
</script>

<footer class="foot">
  {#if notes.length > 0}
    <div class="notes" role="status">
      {#each notes as n}<p class="meta danger">{n}</p>{/each}
    </div>
  {/if}
  <p class="meta">
    Runs entirely in this tab. Nothing is uploaded. You can check: open your browser's network panel.
  </p>
  <div class="tools">
    <ThemeSwitch />
    <div class="erase">
      {#if confirming}
        <span class="meta">erase photos, glyphs and settings?</span>
        <button type="button" class="link danger" onclick={erase}>yes, erase</button>
        <button type="button" class="link" onclick={() => (confirming = false)}>cancel</button>
      {:else}
        <button type="button" class="link danger" onclick={() => (confirming = true)}>erase everything</button>
      {/if}
    </div>
  </div>
</footer>
