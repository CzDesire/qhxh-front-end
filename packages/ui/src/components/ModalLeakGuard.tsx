import { useEffect } from 'react';
import {
  closeDialogIfOpen,
  dismissGhostModal,
  hasLeftoverInert,
  hasOpenModalDialog,
  recoverGhostModal,
} from '../lib/dismissGhostModal';

function hidePopoverIfOpen(el: Element): void {
  if (!(el instanceof HTMLElement)) return;
  if (typeof el.hidePopover !== 'function') return;
  try {
    if (el.matches(':popover-open')) {
      el.hidePopover();
    }
  } catch {
    /* :popover-open unsupported */
  }
}

function releaseRemovedTopLayer(node: Node): boolean {
  let leaked = false;

  const visit = (el: Element) => {
    if (el instanceof HTMLDialogElement && closeDialogIfOpen(el)) {
      leaked = true;
    }
    hidePopoverIfOpen(el);
  };

  if (node instanceof Element) {
    visit(node);
    node.querySelectorAll('dialog, [popover]').forEach(visit);
  }

  return leaked;
}

function scheduleRecover() {
  const run = () => recoverGhostModal();
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(run);
  } else {
    run();
  }
}

/**
 * Catches native dialogs / popovers removed or hidden while still open
 * (Astryx Dialog, AlertDialog, Lightbox, MobileNav, Selector).
 *
 * AppShell's mobile sidebar is a `<dialog showModal()>`. React 19 Activity
 * hides it with `display: none` instead of unmounting; Chromium then leaves
 * the document inert so sidebar clicks eventually freeze the whole page.
 */
export function ModalLeakGuard() {
  useEffect(() => {
    const observer = new MutationObserver((mutations) => {
      let leaked = false;
      for (const mutation of mutations) {
        mutation.removedNodes.forEach((node) => {
          if (releaseRemovedTopLayer(node)) leaked = true;
        });
      }
      if (leaked) scheduleRecover();
    });

    observer.observe(document.body, { childList: true, subtree: true });

    const onPointerDown = () => {
      if (hasLeftoverInert()) scheduleRecover();
    };
    window.addEventListener('pointerdown', onPointerDown, true);

    const onDialogClose = (event: Event) => {
      const target = event.target;
      if (!(target instanceof HTMLDialogElement)) return;
      if (target.hasAttribute('data-qhxh-ghost-modal-reset')) return;
      const run = () => {
        recoverGhostModal();
        if (!hasOpenModalDialog()) dismissGhostModal();
      };
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(run);
      } else {
        run();
      }
    };
    document.addEventListener('close', onDialogClose, true);

    const onNavigate = () => scheduleRecover();
    window.addEventListener('popstate', onNavigate);
    const origPush = history.pushState;
    const origReplace = history.replaceState;
    history.pushState = function (this: History, ...args: Parameters<History['pushState']>) {
      const result = origPush.apply(this, args);
      onNavigate();
      return result;
    };
    history.replaceState = function (this: History, ...args: Parameters<History['replaceState']>) {
      const result = origReplace.apply(this, args);
      onNavigate();
      return result;
    };

    return () => {
      observer.disconnect();
      window.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('close', onDialogClose, true);
      window.removeEventListener('popstate', onNavigate);
      history.pushState = origPush;
      history.replaceState = origReplace;
    };
  }, []);

  return null;
}
