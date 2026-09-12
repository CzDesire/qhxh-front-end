/**
 * Native `<dialog>.showModal()` makes the rest of the document inert.
 * If React removes an open modal without `close()`, Chromium can leave that
 * inert state behind: the page still scrolls, but clicks never land.
 *
 * Opening and immediately closing a throwaway dialog resets the top layer.
 */
let resetting = false;

export function hasOpenModalDialog(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    if (document.querySelector('dialog:modal')) return true;
  } catch {
    /* :modal unsupported in jsdom */
  }
  return Array.from(document.querySelectorAll('dialog')).some((el) => el.open);
}

export function dismissGhostModal(): void {
  if (resetting || typeof document === 'undefined') return;
  if (hasOpenModalDialog()) return;

  resetting = true;
  try {
    const probe = document.createElement('dialog');
    probe.setAttribute('data-qhxh-ghost-modal-reset', '');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText =
      'position:fixed;width:0;height:0;padding:0;margin:0;border:0;overflow:hidden;visibility:hidden;';
    document.body.appendChild(probe);
    try {
      probe.showModal();
      probe.close();
    } catch {
      /* jsdom / browsers without <dialog> */
    }
    probe.remove();

    document.body.removeAttribute('inert');
    document.documentElement.removeAttribute('inert');
    if (document.body.style.pointerEvents === 'none') {
      document.body.style.pointerEvents = '';
    }
  } finally {
    resetting = false;
  }
}

export function closeDialogIfOpen(el: HTMLDialogElement | null | undefined): boolean {
  if (!el?.open) return false;
  try {
    el.close();
  } catch {
    /* already disconnected */
  }
  return true;
}
