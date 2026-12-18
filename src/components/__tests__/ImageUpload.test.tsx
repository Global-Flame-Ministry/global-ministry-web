// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';

vi.mock('../../api/mediaApi', () => ({ mediaApi: { uploadFile: vi.fn() } }));

import ImageUpload from '../ImageUpload';

function Harness({ initial, compact }: { initial: string | null; compact?: boolean }) {
  const [value, setValue] = useState<string | null>(initial);
  return (
    <>
      <ImageUpload purpose="blog" value={value} onChange={setValue} compact={compact} />
      <output data-testid="value">{value ?? 'none'}</output>
    </>
  );
}

afterEach(cleanup);

describe('ImageUpload', () => {
  it.each([false, true])('always shows Change, Preview and Remove for a chosen image (compact: %s)', (compact) => {
    render(<Harness initial="https://example.test/a.jpg" compact={compact} />);
    expect(screen.getByRole('button', { name: /Change image/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Preview$/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Remove image' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Remove$/ })).toBeTruthy();
  });

  it('a removed image can be brought back with Undo', () => {
    render(<Harness initial="https://example.test/a.jpg" />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove image' }));
    expect(screen.getByTestId('value').textContent).toBe('none');
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByTestId('value').textContent).toBe('https://example.test/a.jpg');
  });

  it('opens the image at full size', () => {
    render(<Harness initial="https://example.test/a.jpg" />);
    fireEvent.click(screen.getByRole('button', { name: /^Preview$/ }));
    expect(screen.getByRole('dialog', { name: 'Image preview' })).toBeTruthy();
  });
});
