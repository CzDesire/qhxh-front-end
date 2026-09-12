import { useEffect } from 'react';
import { closeDialogIfOpen, dismissGhostModal } from '../lib/dismissGhostModal';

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

/**
 * Catches native dialogs / popovers removed from the DOM while still open
 * (Astryx Dialog, AlertDialog, Lightbox, MobileNav, Selector).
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
      if (leaked) dismissGhostModal();
    });

    observer.observe(document.body, { childList: true, subtree: true });

    const onPointerDown = () => {
      if (document.body.hasAttribute('inert') || document.documentElement.hasAttribute('inert')) {
        dismissGhostModal();
      }
    };
    window.addEventListener('pointerdown', onPointerDown, true);

    return () => {
      observer.disconnect();
      window.removeEventListener('pointerdown', onPointerDown, true);
    };
  }, []);

  return null;
}
