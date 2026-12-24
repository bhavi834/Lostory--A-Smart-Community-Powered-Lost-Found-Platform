import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from './ConfirmDialog.jsx';

function renderDialog(props = {}) {
  const view = (extra) => (
    <ConfirmDialog
      open
      title="Reject claim"
      description="The claimant will be told."
      confirmLabel="Reject"
      withNote
      noteLabel="Reason"
      onConfirm={vi.fn()}
      // A fresh function on every render, as parent pages pass it.
      onCancel={() => {}}
      {...props}
      {...extra}
    />
  );
  const result = render(view());
  return { ...result, rerenderDialog: (extra) => result.rerender(view(extra)) };
}

describe('ConfirmDialog', () => {
  afterEach(() => {
    document.body.style.overflow = '';
  });

  it('keeps focus in the note when the parent re-renders', async () => {
    const user = userEvent.setup();
    const { rerenderDialog } = renderDialog();
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();

    const note = screen.getByLabelText('Reason');
    await user.click(note);
    await user.keyboard('Not enough detail');
    rerenderDialog({ description: 'A background refetch re-rendered the page.' });

    expect(note).toHaveFocus();
    expect(note).toHaveValue('Not enough detail');
  });

  it('keeps Tab and Shift+Tab inside the dialog', async () => {
    const user = userEvent.setup();
    render(<button type="button">Outside</button>);
    renderDialog();
    const close = screen.getByRole('button', { name: 'Close dialog' });
    const confirm = screen.getByRole('button', { name: 'Reject' });

    confirm.focus();
    await user.tab();
    expect(close).toHaveFocus();
    await user.tab({ shift: true });
    expect(confirm).toHaveFocus();
  });

  it('closes on Escape and returns focus to the opener', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(<button type="button">Open dialog</button>);
    const opener = screen.getByRole('button', { name: 'Open dialog' });
    opener.focus();
    const { unmount } = renderDialog({ onCancel });

    await user.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledTimes(1);
    unmount();
    expect(opener).toHaveFocus();
  });

  it('links aria-describedby, exposes a 44px close button target, and restores body scroll lock', () => {
    document.body.style.overflow = 'auto';
    const { rerenderDialog, unmount } = renderDialog();

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-describedby', 'confirm-dialog-description');
    expect(document.getElementById('confirm-dialog-description')).toHaveTextContent(
      'The claimant will be told.',
    );

    const closeButton = screen.getByRole('button', { name: 'Close dialog' });
    expect(closeButton.className).toContain('min-h-11');
    expect(closeButton.className).toContain('min-w-11');

    expect(document.body.style.overflow).toBe('hidden');

    rerenderDialog({ open: false });
    expect(document.body.style.overflow).toBe('auto');

    rerenderDialog({ open: true });
    expect(document.body.style.overflow).toBe('hidden');

    unmount();
    expect(document.body.style.overflow).toBe('auto');
  });

  it('keeps focus inside while every control is disabled during submission', async () => {
    const user = userEvent.setup();
    render(<button type="button">Behind the modal</button>);
    const { rerenderDialog } = renderDialog({ withNote: false });
    const panel = screen.getByRole('dialog').firstElementChild;

    // The focused button becomes disabled, which drops focus to <body> in a real browser.
    rerenderDialog({ withNote: false, isSubmitting: true });
    expect(panel).toHaveFocus();

    await user.tab();
    expect(panel).toHaveFocus();
    await user.tab({ shift: true });
    expect(panel).toHaveFocus();

    // Focus forced onto the page behind is pulled back into the dialog.
    screen.getByRole('button', { name: 'Behind the modal' }).focus();
    expect(panel).toHaveFocus();
  });

  it('returns focus to the first control once submission ends', async () => {
    const user = userEvent.setup();
    const { rerenderDialog } = renderDialog({ withNote: false, isSubmitting: true });
    rerenderDialog({ withNote: false, isSubmitting: false });

    await user.tab();
    expect(screen.getByRole('button', { name: 'Close dialog' })).toHaveFocus();
  });
});

