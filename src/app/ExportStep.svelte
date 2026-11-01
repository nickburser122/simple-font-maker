<script lang="ts">
  import { SETS, missingChars } from '../charset/sets';
  import { toWoff, woffSupported } from '../font/woff';
  import { tracedGlyphs } from '../font/traced';
  import { toWoff2 } from '../font/woff2';
  import { project } from '../store/project.svelte';
  import { preview } from '../store/preview.svelte';
  import { captures } from '../store/captures.svelte';
  import { isValidVersion } from '../store/meta';
  import { fontSettings } from '../store/font.svelte';
  import { buildSettings, settings } from '../store/settings.svelte';
  import { collectGlyphs } from '../store/glyphs';
  import { build } from '../worker/client';
  import { exportProject, importProject, projectFileName } from '../store/persist.svelte';

  const glyphs = $derived(collectGlyphs());
  const total = $derived(SETS[project.setId].chars.length);
  const ready = $derived(tracedGlyphs(glyphs, preview.outlines, preview.count));
  const missing = $derived(missingChars(SETS[project.setId].chars, ready.map((g) => g.unicode)));
  const altCount = $derived(ready.filter((g) => g.alts).length);
  const SHOWN = 24;
  const canWoff = woffSupported();
  let busy = $state(false);
  const versionOk = $derived(isValidVersion(fontSettings.fontVersion));
  const blocked = $derived(busy || glyphs.length === 0 || !versionOk);
  let status = $state('');
  let error = $state('');
  let input: HTMLInputElement | undefined = $state();
  let pending: File | null = $state(null);

  function saveFile(): void {
    error = '';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([exportProject()], { type: 'application/json' }));
    a.download = projectFileName();
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function chooseFile(): void {
    const f = input?.files?.[0];
    if (input) input.value = '';
    if (!f) return;
    error = '';
    if (captures.items.length > 0) pending = f;
    else void openFile(f);
  }

  async function openFile(f: File): Promise<void> {
    pending = null;
    error = '';
    try {
      await importProject(await f.text());
    } catch (e) {
      error = e instanceof Error ? e.message : 'could not open the project.';
    }
  }

  function failure(e: unknown): string {
    const msg = e instanceof Error ? e.message : '';
    if (/dynamically imported module|importing a module script/i.test(msg)) {
      return 'part of the app is out of date. reload the page and try again.';
    }
    return msg || 'could not build the font.';
  }

  type Format = 'otf' | 'ttf' | 'woff' | 'woff2';
  const MIME: Record<Format, string> = { otf: 'font/otf', ttf: 'font/ttf', woff: 'font/woff', woff2: 'font/woff2' };

  function fileName(family: string, ext: Format): string {
    const base = family.replace(/[\\/:*?"<>|]+/g, '').trim().replace(/\s+/g, '-') || 'Handwriting';
    return `${base}-Regular.${ext}`;
  }

  async function download(format: Format): Promise<void> {
    busy = true;
    error = '';
    status = '';
    try {
      const request = { ...buildSettings(), format: format === 'ttf' ? ('ttf' as const) : ('otf' as const) };
      const { buffer: buf } = await build(glyphs, request, (d, t) => (status = `tracing ${d}/${t}`));
      const name = fileName(fontSettings.family, format);
      if (format === 'woff' || format === 'woff2') status = 'compressing';
      const data = format === 'woff' ? await toWoff(buf) : format === 'woff2' ? await toWoff2(buf) : buf;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([data], { type: MIME[format] }));
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      status = `${name} saved.`;
    } catch (e) {
      error = failure(e);
      status = '';
    } finally {
      busy = false;
    }
  }
</script>

<div class="tpl">
  <div class="opts">
    <label class="field">
      <span class="meta">family name</span>
      <input type="text" bind:value={fontSettings.family} maxlength="64" spellcheck="false" />
    </label>
    <label class="field">
      <span class="meta">designer (optional)</span>
      <input type="text" bind:value={fontSettings.designer} maxlength="64" spellcheck="false" />
    </label>
    <label class="field">
      <span class="meta">version</span>
      <input
        type="text"
        bind:value={fontSettings.fontVersion}
        maxlength="8"
        spellcheck="false"
        inputmode="decimal"
        aria-invalid={!versionOk}
        aria-describedby={versionOk ? undefined : 'version-hint'}
      />
      {#if !versionOk}<span class="meta danger" id="version-hint">use a number like 1.000</span>{/if}
    </label>
    <label class="field">
      <span class="meta">copyright (optional)</span>
      <input type="text" bind:value={fontSettings.copyright} maxlength="200" spellcheck="false" />
    </label>
    <label class="field">
      <span class="meta">license (optional)</span>
      <input type="text" bind:value={fontSettings.license} maxlength="200" spellcheck="false" />
    </label>
    <p class="meta count">{ready.length} of {total} glyphs ready. missing ones are left out.{settings.alternates && altCount > 0 ? ` ${altCount} have an alternate shape.` : ''}</p>
    {#if missing.length > 0}
      <p class="meta missing" aria-label="glyphs not in the font">
        left out: {missing.slice(0, SHOWN).join(' ')}{missing.length > SHOWN ? ` +${missing.length - SHOWN} more` : ''}
      </p>
    {/if}
  </div>
  <div class="actions">
    <button type="button" class="primary" disabled={blocked} onclick={() => download('otf')}>
      download .otf
    </button>
    <button type="button" class="link" disabled={blocked} onclick={() => download('ttf')}>
      download .ttf
    </button>
    {#if canWoff}
      <button type="button" class="link" disabled={blocked} onclick={() => download('woff')}>
        download .woff
      </button>
    {/if}
    <button type="button" class="link" disabled={blocked} onclick={() => download('woff2')}>
      download .woff2
    </button>
    <button type="button" class="link" onclick={saveFile}>save project</button>
    <input type="file" accept=".fontproject,application/json" hidden bind:this={input} onchange={chooseFile} />
    <button type="button" class="link" onclick={() => input?.click()}>open project</button>
    {#if pending}
      <span class="meta">replace the current photos and glyphs with {pending.name}?</span>
      <button type="button" class="link danger" onclick={() => pending && openFile(pending)}>yes, replace</button>
      <button type="button" class="link" onclick={() => (pending = null)}>cancel</button>
    {/if}
    {#if status}<span class="meta">{status}</span>{/if}
    {#if error}<span class="meta danger">{error}</span>{/if}
  </div>
</div>
