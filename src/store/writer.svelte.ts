export const LOCK_NAME = 'hfm-writer';

export const writer = $state({ owned: true, checked: false });

export function claimWriter(): Promise<void> {
  const locks = typeof navigator === 'undefined' ? undefined : navigator.locks;
  if (!locks) {
    writer.owned = true;
    writer.checked = true;
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    locks
      .request(LOCK_NAME, { ifAvailable: true }, (lock) => {
        writer.owned = lock !== null;
        writer.checked = true;
        resolve();
        return lock === null ? undefined : new Promise<void>(() => undefined);
      })
      .catch(() => {
        writer.owned = true;
        writer.checked = true;
        resolve();
      });
  });
}
