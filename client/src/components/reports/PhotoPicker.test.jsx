import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PhotoPicker } from './PhotoPicker.jsx';

const image = (name, { type = 'image/png', size = 100, lastModified = 1 } = {}) => {
  const file = new File([new Uint8Array(size)], name, { type, lastModified });
  return file;
};

function Harness({ onFiles }) {
  const [files, setFiles] = useState([]);
  onFiles?.(files);
  return <PhotoPicker files={files} onChange={setFiles} />;
}

describe('PhotoPicker', () => {
  const originalCreate = URL.createObjectURL;
  const originalRevoke = URL.revokeObjectURL;
  let created;

  beforeEach(() => {
    created = 0;
    URL.createObjectURL = vi.fn(() => `blob:preview-${created++}`);
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
  });

  const input = () => document.querySelector('input[type=file]');

  it('keeps photos in the order they were chosen', async () => {
    let latest = [];
    render(<Harness onFiles={(files) => (latest = files)} />);
    const user = userEvent.setup();

    await user.upload(input(), [image('first.png'), image('second.png', { lastModified: 2 })]);
    await user.upload(input(), image('third.png', { lastModified: 3 }));

    expect(latest.map((file) => file.name)).toEqual(['first.png', 'second.png', 'third.png']);
  });

  it('ignores a photo that is already selected and says so', async () => {
    let latest = [];
    render(<Harness onFiles={(files) => (latest = files)} />);
    const user = userEvent.setup();

    await user.upload(input(), image('wallet.png'));
    await user.upload(input(), image('wallet.png'));

    expect(latest).toHaveLength(1);
    expect(screen.getByRole('alert')).toHaveTextContent('wallet.png is already selected.');
  });

  it('rejects unsupported types, oversized files and anything past four photos', async () => {
    let latest = [];
    render(<Harness onFiles={(files) => (latest = files)} />);
    const user = userEvent.setup({ applyAccept: false });

    await user.upload(input(), [
      image('notes.gif', { type: 'image/gif' }),
      image('huge.png', { size: 5 * 1024 * 1024 + 1 }),
      ...[1, 2, 3, 4, 5].map((n) => image(`ok-${n}.png`, { lastModified: n })),
    ]);

    expect(latest.map((file) => file.name)).toEqual([
      'ok-1.png',
      'ok-2.png',
      'ok-3.png',
      'ok-4.png',
    ]);
    const message = screen.getByRole('alert').textContent;
    expect(message).toContain('notes.gif');
    expect(message).toContain('huge.png');
    expect(message).toContain('at most 4 photos');
  });

  it('revokes preview URLs when a photo is removed and on unmount', async () => {
    const { unmount } = render(<Harness />);
    const user = userEvent.setup();

    await user.upload(input(), image('keys.png'));
    await user.click(screen.getByRole('button', { name: 'Remove keys.png' }));
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview-0');

    await user.upload(input(), image('bag.png', { lastModified: 2 }));
    unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(expect.stringMatching(/^blob:preview-/));
  });
});
