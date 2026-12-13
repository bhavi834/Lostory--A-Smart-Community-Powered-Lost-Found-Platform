import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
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
});
