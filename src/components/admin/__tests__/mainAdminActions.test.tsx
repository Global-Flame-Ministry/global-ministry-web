// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { Check, Pencil, Trash2 } from 'lucide-react';

const auth = vi.hoisted(() => ({ isMainAdmin: false }));
vi.mock('../../../context/useAuthContext', () => ({ useAuth: () => auth }));

import { AdminListItem } from '../AdminUI';

afterEach(cleanup);

const actions = [
  { label: 'Edit', icon: Pencil, onClick: () => {} },
  { label: 'Delete', icon: Trash2, onClick: () => {}, tone: 'danger' as const },
  { label: 'Unpublish', icon: Pencil, onClick: () => {} },
  { label: 'Mark as Read', icon: Check, onClick: () => {} },
];

describe('admin row actions by role', () => {
  it('other admins see status actions but not edit, delete or publish', () => {
    auth.isMainAdmin = false;
    render(<AdminListItem title="Item" actions={actions} />);
    expect(screen.getAllByText('Mark as Read').length).toBeGreaterThan(0);
    for (const hidden of ['Edit', 'Delete', 'Unpublish']) expect(screen.queryByText(hidden)).toBeNull();
  });

  it('the main admin sees every action', () => {
    auth.isMainAdmin = true;
    render(<AdminListItem title="Item" actions={actions} />);
    for (const shown of ['Edit', 'Delete', 'Unpublish', 'Mark as Read']) expect(screen.getAllByText(shown).length).toBeGreaterThan(0);
  });
});
