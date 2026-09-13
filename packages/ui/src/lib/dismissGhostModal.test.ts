import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  closeDialogIfOpen,
  dismissGhostModal,
  hasOpenModalDialog,
  isDialogVisiblyModal,
  recoverGhostModal,
  releaseOrphanedModals,
} from './dismissGhostModal';

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute('open');
  });
});

afterEach(() => {
  document.body.replaceChildren();
  document.body.removeAttribute('inert');
  document.documentElement.removeAttribute('inert');
  document.body.style.pointerEvents = '';
});

describe('closeDialogIfOpen', () => {
  it('closes an open dialog and reports true', () => {
    const dialog = document.createElement('dialog');
    dialog.setAttribute('open', '');
    expect(closeDialogIfOpen(dialog)).toBe(true);
    expect(dialog.close).toHaveBeenCalled();
  });

  it('is a no-op when the dialog is already closed', () => {
    const dialog = document.createElement('dialog');
    expect(closeDialogIfOpen(dialog)).toBe(false);
    expect(dialog.close).not.toHaveBeenCalled();
  });
});

describe('dismissGhostModal', () => {
  it('opens and closes a throwaway dialog to reset the top layer', () => {
    const showModal = HTMLDialogElement.prototype.showModal as ReturnType<typeof vi.fn>;
    const close = HTMLDialogElement.prototype.close as ReturnType<typeof vi.fn>;

    dismissGhostModal();

    expect(showModal).toHaveBeenCalled();
    expect(close).toHaveBeenCalled();
    expect(document.querySelector('[data-qhxh-ghost-modal-reset]')).toBeNull();
  });

  it('does not insert a probe while a real modal dialog is open', () => {
    const real = document.createElement('dialog');
    document.body.appendChild(real);
    real.showModal();

    const showCalls = (HTMLDialogElement.prototype.showModal as ReturnType<typeof vi.fn>).mock.calls
      .length;

    dismissGhostModal();

    expect(
      (HTMLDialogElement.prototype.showModal as ReturnType<typeof vi.fn>).mock.calls.length,
    ).toBe(showCalls);
    expect(hasOpenModalDialog()).toBe(true);
  });

  it('clears leftover inert and pointer-events', () => {
    document.body.setAttribute('inert', '');
    document.body.style.pointerEvents = 'none';

    dismissGhostModal();

    expect(document.body.hasAttribute('inert')).toBe(false);
    expect(document.body.style.pointerEvents).toBe('');
  });
});

describe('hidden / orphaned modal dialogs', () => {
  it('does not treat a display:none open dialog as a live modal', () => {
    const dialog = document.createElement('dialog');
    dialog.style.display = 'none';
    document.body.appendChild(dialog);
    dialog.showModal();

    expect(isDialogVisiblyModal(dialog)).toBe(false);
    expect(hasOpenModalDialog()).toBe(false);
  });

  it('closes hidden-but-open dialogs and resets the top layer', () => {
    const dialog = document.createElement('dialog');
    dialog.style.display = 'none';
    document.body.appendChild(dialog);
    dialog.showModal();
    expect(dialog.open).toBe(true);

    const close = HTMLDialogElement.prototype.close as ReturnType<typeof vi.fn>;
    const callsBefore = close.mock.calls.length;

    expect(releaseOrphanedModals()).toBe(true);
    expect(close.mock.calls.length).toBeGreaterThan(callsBefore);

    recoverGhostModal();
    expect(document.body.hasAttribute('inert')).toBe(false);
  });

  it('recoverGhostModal still resets leftover inert when no dialog remains', () => {
    document.body.setAttribute('inert', '');
    document.body.style.pointerEvents = 'none';

    recoverGhostModal();

    expect(document.body.hasAttribute('inert')).toBe(false);
    expect(document.body.style.pointerEvents).toBe('');
  });
});
