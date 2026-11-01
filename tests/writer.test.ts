import { afterEach, describe, expect, it, vi } from 'vitest';

type Cb = (lock: { name: string } | null) => unknown;

function locks(grant: boolean) {
  const calls: { name: string; opts: unknown }[] = [];
  let held: Promise<unknown> | undefined;
  return {
    calls,
    held: () => held,
    api: {
      request: (name: string, opts: unknown, cb: Cb) => {
        calls.push({ name, opts });
        const out = cb(grant ? { name } : null);
        if (grant) held = out as Promise<unknown>;
        return Promise.resolve(out);
      },
    },
  };
}

async function boot(nav: unknown) {
  vi.resetModules();
  vi.stubGlobal('navigator', nav);
  return import('../src/store/writer.svelte');
}

describe('writer lock', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('owns the project when the lock is free, and keeps holding it', async () => {
    const l = locks(true);
    const { claimWriter, writer, LOCK_NAME } = await boot({ locks: l.api });
    await claimWriter();
    expect(writer.owned).toBe(true);
    expect(writer.checked).toBe(true);
    expect(l.calls).toEqual([{ name: LOCK_NAME, opts: { ifAvailable: true } }]);
    let settled = false;
    void l.held()?.then(() => (settled = true));
    await Promise.resolve();
    expect(settled).toBe(false);
  });

  it('becomes a read-only tab when another tab already holds the lock', async () => {
    const l = locks(false);
    const { claimWriter, writer } = await boot({ locks: l.api });
    await claimWriter();
    expect(writer.owned).toBe(false);
    expect(writer.checked).toBe(true);
  });

  it('keeps saving where the Web Locks API does not exist', async () => {
    const { claimWriter, writer } = await boot({});
    await claimWriter();
    expect(writer.owned).toBe(true);
    expect(writer.checked).toBe(true);
  });

  it('keeps saving if requesting the lock fails', async () => {
    const { claimWriter, writer } = await boot({ locks: { request: () => Promise.reject(new Error('denied')) } });
    await claimWriter();
    expect(writer.owned).toBe(true);
    expect(writer.checked).toBe(true);
  });
});
