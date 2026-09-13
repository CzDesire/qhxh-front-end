/**
 * Native `<dialog>.showModal()` makes the rest of the document inert.
 * If React removes an open modal without `close()`, Chromium can leave that
 * inert state behind: the page still scrolls, but clicks never land.
 *
 * Astryx MobileNav / Dialog do this when React 19 Activity hides a still-open
 * `<dialog>` (`display: none` while `.open` is true). `hasOpenModalDialog()`
 * used to treat those hidden nodes as a live modal, so recovery no-op'd.
 *
 * Opening and immediately closing a throwaway dialog resets the top layer.
 */
const RESET_ATTR = 'data-qhxh-ghost-modal-reset';

let resetting = false;

function isResetProbe(el: Element): boolean {
  return el.hasAttribute(RESET_ATTR);
}

/** Open, connected, and actually visible — not Activity-hidden / display:none. */
export function isDialogVisiblyModal(el: HTMLDialogElement): boolean {
  if (!el.open || !el.isConnected || isResetProbe(el)) return false;
  const style = getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  return true;
}

export function hasOpenModalDialog(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const modal = document.querySelector('dialog:modal');
    if (modal instanceof HTMLDialogElement && isDialogVisiblyModal(modal)) return true;
  } catch {
    /* :modal unsupported in jsdom */
  }
  return Array.from(document.querySelectorAll('dialog')).some(
    (el) => el instanceof HTMLDialogElement && isDialogVisiblyModal(el),
  );
}

export function hasLeftoverInert(): boolean {
  if (typeof document === 'undefined') return false;
  return (
    document.body.hasAttribute('inert') ||
    document.documentElement.hasAttribute('inert') ||
    document.body.style.pointerEvents === 'none'
  );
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

/** Close dialogs that are still `.open` but hidden or detached. */
export function releaseOrphanedModals(): boolean {
  if (typeof document === 'undefined') return false;
  let leaked = false;
  for (const node of document.querySelectorAll('dialog')) {
    if (!(node instanceof HTMLDialogElement) || !node.open || isResetProbe(node)) continue;
    if (!isDialogVisiblyModal(node) && closeDialogIfOpen(node)) leaked = true;
  }
  return leaked;
}

export function dismissGhostModal(): void {
  if (resetting || typeof document === 'undefined') return;
  if (hasOpenModalDialog()) return;

  resetting = true;
  try {
    const probe = document.createElement('dialog');
    probe.setAttribute(RESET_ATTR, '');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText =
      'position:fixed;width:0;height:0;padding:0;margin:0;border:0;overflow:hidden;visibility:hidden;opacity:0;pointer-events:none;';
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
    document.documentElement.style.removeProperty('overflow');
  } finally {
    resetting = false;
  }
}

/**
 * Close hidden-but-open dialogs, then reset the top layer if we actually
 * released one or leftover inert/pointer-events remain.
 *
 * Do not probe on every SPA navigation — showModal()+close() of the probe
 * can steal focus. Callers that just saw a dialog `close` should also call
 * `dismissGhostModal()` when no visible modal remains.
 */
export function recoverGhostModal(): void {
  if (resetting || typeof document === 'undefined') return;
  const leaked = releaseOrphanedModals();
  if (leaked || hasLeftoverInert()) {
    dismissGhostModal();
  }
}
