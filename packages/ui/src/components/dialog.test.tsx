import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Dialog } from './dialog';
import { ModalLeakGuard } from './ModalLeakGuard';

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute('open');
  });
});

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
});

describe('Dialog', () => {
  it('closes the native dialog on unmount so the document does not stay inert', async () => {
    const { unmount } = render(
      <Dialog isOpen onOpenChange={() => {}}>
        Content
      </Dialog>,
    );

    await waitFor(() => {
      expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled();
    });

    const close = HTMLDialogElement.prototype.close as ReturnType<typeof vi.fn>;
    const callsBeforeUnmount = close.mock.calls.length;

    unmount();

    expect(close.mock.calls.length).toBeGreaterThan(callsBeforeUnmount);
  });

  it('does not close the native dialog when children re-render', async () => {
    const { rerender } = render(
      <Dialog isOpen onOpenChange={() => {}}>
        <input value="a" readOnly />
      </Dialog>,
    );

    await waitFor(() => {
      expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled();
    });

    const close = HTMLDialogElement.prototype.close as ReturnType<typeof vi.fn>;
    const callsBeforeRerender = close.mock.calls.length;

    rerender(
      <Dialog isOpen onOpenChange={() => {}}>
        <input value="ab" readOnly />
      </Dialog>,
    );

    expect(close.mock.calls.length).toBe(callsBeforeRerender);
  });
});

describe('ModalLeakGuard', () => {
  it('closes a dialog that is removed from the DOM while still open', async () => {
    render(<ModalLeakGuard />);

    const dialog = document.createElement('dialog');
    document.body.appendChild(dialog);
    dialog.showModal();
    expect(dialog.open).toBe(true);

    dialog.remove();

    await waitFor(() => {
      expect(dialog.close).toHaveBeenCalled();
    });
  });

  it('resets leftover inert after a hidden modal dialog closes', async () => {
    HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close', { bubbles: false }));
    });

    render(<ModalLeakGuard />);

    const dialog = document.createElement('dialog');
    dialog.style.display = 'none';
    document.body.appendChild(dialog);
    dialog.showModal();
    document.body.setAttribute('inert', '');

    dialog.close();

    await waitFor(() => {
      expect(document.body.hasAttribute('inert')).toBe(false);
    });
  });
});
