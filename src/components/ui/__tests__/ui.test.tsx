// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Button, LinkButton } from '../Button';
import { Checkbox, SelectField, TextField } from '../Field';
import { Modal } from '../Modal';
import { Pagination } from '../Pagination';
import { pageWindow } from '../pageWindow';
import { EmptyState, ErrorState, LoadingRegion, SuccessState } from '../States';
import { DataTable } from '../DataTable';

afterEach(cleanup);

describe('Button', () => {
  it('is a real button that defaults to type="button"', () => {
    render(<Button>Save</Button>);
    expect(screen.getByRole('button', { name: 'Save' }).getAttribute('type')).toBe('button');
  });

  it('disables itself and announces busy while loading', () => {
    const onClick = vi.fn();
    render(<Button loading onClick={onClick}>Saving</Button>);
    const b = screen.getByRole('button', { name: 'Saving' }) as HTMLButtonElement;
    expect(b.disabled).toBe(true);
    expect(b.getAttribute('aria-busy')).toBe('true');
    fireEvent.click(b);
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('LinkButton', () => {
  it('uses the router for in-app routes', () => {
    render(<MemoryRouter><LinkButton to="/give">Give</LinkButton></MemoryRouter>);
    const a = screen.getByRole('link', { name: 'Give' });
    expect(a.getAttribute('href')).toBe('/give');
    expect(a.getAttribute('target')).toBeNull();
  });

  it('opens external links in a new tab safely', () => {
    render(<LinkButton href="https://www.youtube.com/@globalflame273">YouTube</LinkButton>);
    const a = screen.getByRole('link', { name: 'YouTube' });
    expect(a.getAttribute('target')).toBe('_blank');
    expect(a.getAttribute('rel')).toContain('noopener');
  });

  it('keeps tel: links in the same tab', () => {
    render(<LinkButton href="tel:+2348138163685">Call</LinkButton>);
    expect(screen.getByRole('link', { name: 'Call' }).getAttribute('target')).toBeNull();
  });
});

describe('form fields', () => {
  it('labels the input and links its hint', () => {
    render(<TextField label="Phone" hint="Optional" />);
    const input = screen.getByLabelText('Phone');
    const hintId = input.getAttribute('aria-describedby')!;
    expect(document.getElementById(hintId)?.textContent).toBe('Optional');
    expect(input.getAttribute('aria-invalid')).toBeNull();
  });

  it('marks an error, links it and announces it', () => {
    render(<TextField label="Email" error="Enter a full email address" />);
    const input = screen.getByLabelText('Email');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain('Enter a full email address');
    expect(input.getAttribute('aria-describedby')).toContain(alert.id);
  });

  it('shows the required mark without reading "star" aloud', () => {
    render(<TextField label="Full name" required />);
    const input = screen.getByLabelText(/Full name/) as HTMLInputElement;
    expect(input.required).toBe(true);
    expect(screen.getByText('*').getAttribute('aria-hidden')).toBe('true');
  });

  it('labels selects and checkboxes', () => {
    render(<><SelectField label="Speaker"><option>All</option></SelectField><Checkbox label="Keep private" /></>);
    expect(screen.getByLabelText('Speaker').tagName).toBe('SELECT');
    expect((screen.getByLabelText('Keep private') as HTMLInputElement).type).toBe('checkbox');
  });
});

describe('Modal', () => {
  it('renders nothing when closed', () => {
    render(<Modal open={false} onClose={() => {}} title="Hello" />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('is a labelled modal dialog that takes focus and locks scroll', () => {
    render(<Modal open onClose={() => {}} title="Share a testimony"><input aria-label="Name" /></Modal>);
    const dialog = screen.getByRole('dialog', { name: 'Share a testimony' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(document.body.style.overflow).toBe('hidden');
  });

  it('closes on Escape, on the close button and on the backdrop', () => {
    const onClose = vi.fn();
    render(<Modal open onClose={onClose} title="T" />);
    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    fireEvent.click(screen.getByTestId('modal-backdrop'));
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('keeps Tab inside the dialog', () => {
    render(<Modal open onClose={() => {}} title="T" footer={<button>Send</button>} />);
    const close = screen.getByRole('button', { name: 'Close' });
    const send = screen.getByRole('button', { name: 'Send' });
    send.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(close);
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(send);
  });

  it('returns focus to the opener when it closes', () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();
    const { rerender } = render(<Modal open onClose={() => {}} title="T" />);
    rerender(<Modal open={false} onClose={() => {}} title="T" />);
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });
});

describe('Pagination', () => {
  it('windows long page lists with gaps', () => {
    expect(pageWindow(1, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(pageWindow(6, 12)).toEqual([1, 'gap', 5, 6, 7, 'gap', 12]);
    expect(pageWindow(1, 12)).toEqual([1, 2, 'gap', 12]);
    expect(pageWindow(12, 12)).toEqual([1, 'gap', 11, 12]);
  });

  it('marks the current page and disables Previous on page 1', () => {
    const onChange = vi.fn();
    render(<Pagination page={1} totalPages={3} onChange={onChange} label="Messages pages" />);
    expect(screen.getByRole('navigation', { name: 'Messages pages' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Page 1' }).getAttribute('aria-current')).toBe('page');
    expect((screen.getByRole('button', { name: /Previous/ }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /Next/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Page 3' }));
    expect(onChange.mock.calls).toEqual([[2], [3]]);
  });

  it('hides itself when there is one page', () => {
    const { container } = render(<Pagination page={1} totalPages={1} onChange={() => {}} />);
    expect(container.innerHTML).toBe('');
  });
});

describe('states', () => {
  it('empty state offers a next step', () => {
    render(<EmptyState title="No messages match “grace”." action={<button>Clear filters</button>} />);
    expect(screen.getByText('No messages match “grace”.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Clear filters' })).toBeTruthy();
  });

  it('error state is announced, with plain-words defaults', () => {
    render(<ErrorState />);
    expect(screen.getByRole('alert').textContent).toContain('couldn’t load this');
  });

  it('loading and success regions are announced politely', () => {
    render(<><LoadingRegion label="Loading messages"><div /></LoadingRegion><SuccessState title="You’re registered." /></>);
    const statuses = screen.getAllByRole('status');
    expect(statuses[0].getAttribute('aria-busy')).toBe('true');
    expect(statuses[0].textContent).toContain('Loading messages');
    expect(statuses[1].textContent).toContain('You’re registered.');
  });
});

describe('DataTable', () => {
  const cols = [{ key: 'n', header: 'Name', cell: (r: { id: number; n: string }) => r.n }];

  it('shows skeletons while loading, then the empty state', () => {
    const { rerender } = render(<DataTable caption="Users" columns={cols} rows={undefined} rowKey={(r) => r.id} />);
    expect(screen.getByRole('status').textContent).toContain('Loading users');
    rerender(<DataTable caption="Users" columns={cols} rows={[]} rowKey={(r) => r.id} empty={{ title: 'No users yet.' }} />);
    expect(screen.getByText('No users yet.')).toBeTruthy();
  });

  it('renders a captioned table with column headers and row actions', () => {
    render(
      <DataTable caption="Users" columns={cols} rows={[{ id: 1, n: 'Grace' }]} rowKey={(r) => r.id}
        actions={(r) => <button>Edit {r.n}</button>} />,
    );
    const table = screen.getByRole('table', { name: 'Users' });
    expect(table.querySelector('th[scope="col"]')?.textContent).toBe('Name');
    expect(screen.getAllByRole('button', { name: 'Edit Grace' }).length).toBe(2); // table + phone card
  });

  it('offers a retry when loading failed', () => {
    const retry = vi.fn();
    render(<DataTable caption="Users" columns={cols} rows={undefined} error onRetry={retry} rowKey={(r) => r.id} />);
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalled();
  });
});
