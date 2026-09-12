import { useCallback, useLayoutEffect, useRef, type Ref } from 'react';
import { Dialog as AstryxDialog, type DialogProps } from '@astryxdesign/core';
import { closeDialogIfOpen, dismissGhostModal } from '../lib/dismissGhostModal';

function assignRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (!ref) return;
  if (typeof ref === 'function') ref(value);
  else ref.current = value;
}

function releaseDialog(el: HTMLDialogElement | null | undefined) {
  if (closeDialogIfOpen(el)) {
    dismissGhostModal();
  }
}

/**
 * Astryx Dialog uses native `<dialog>.showModal()`. Removing an open modal
 * without close() leaves the document inert (page still scrolls, clicks die).
 *
 * Close on unmount only. An inline ref callback would get a new identity every
 * render; React 19 then runs the previous cleanup, which closed the dialog
 * (and flashed a ghost modal) on every keystroke inside the dialog.
 */
export function Dialog({ ref, ...props }: DialogProps) {
  const nodeRef = useRef<HTMLDialogElement | null>(null);
  const userRef = useRef(ref);
  userRef.current = ref;

  const setNode = useCallback((node: HTMLDialogElement | null) => {
    if (node) {
      nodeRef.current = node;
      assignRef(userRef.current, node);
      return;
    }
    const prev = nodeRef.current;
    // Astryx `mergeRefs()` is a new function every render. React 19 then
    // detaches the previous callback with null while the <dialog> is still
    // mounted. Closing here made the dialog vanish on every keystroke and
    // flashed the ghost-modal reset.
    if (prev?.isConnected) return;
    releaseDialog(prev);
    nodeRef.current = null;
    assignRef(userRef.current, null);
  }, []);

  useLayoutEffect(() => {
    return () => {
      releaseDialog(nodeRef.current);
    };
  }, []);

  return <AstryxDialog {...props} ref={setNode} />;
}

export type { DialogProps };
