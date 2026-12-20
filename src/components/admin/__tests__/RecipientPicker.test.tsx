// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { RecipientPicker } from '../RecipientPicker';
import { addEmails, removeEmails, splitEmails } from '../recipientEmails';

afterEach(cleanup);

const members = [
  { email: 'ada@example.com', name: 'Ada Obi', module: 'Ministry' },
  { email: 'ben@example.com', name: 'Ben Musa', module: 'Youth' },
  { email: 'cy@example.com', name: '', module: null },
];

function Harness({ initial = '', noList = false }) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <RecipientPicker value={value} onChange={setValue} members={noList ? undefined : members} />
      <output data-testid="value">{value}</output>
    </>
  );
}

const value = () => screen.getByTestId('value').textContent;
const openList = () => fireEvent.focus(screen.getByRole('combobox'));

describe('recipient address helpers', () => {
  it('splits on commas, semicolons and new lines', () => {
    expect(splitEmails(' a@x.com, b@x.com;c@x.com\nd@x.com ,, ')).toEqual(['a@x.com', 'b@x.com', 'c@x.com', 'd@x.com']);
  });

  it('adds without duplicates (any case) and keeps typed addresses', () => {
    expect(addEmails('typed@x.com, A@x.com', ['a@x.com', 'b@x.com', 'b@x.com'])).toBe('typed@x.com, A@x.com, b@x.com');
  });

  it('removes regardless of case', () => {
    expect(removeEmails('A@x.com, b@x.com', ['a@x.com'])).toBe('b@x.com');
  });
});

describe('RecipientPicker', () => {
  it('picking a member puts the address in the box, picking again takes it out', () => {
    render(<Harness initial="typed@x.com" />);
    openList();
    fireEvent.mouseDown(screen.getByRole('option', { name: /Ada Obi/ }));
    expect(value()).toBe('typed@x.com, ada@example.com');
    expect(screen.getByRole('option', { name: /Ada Obi/ }).getAttribute('aria-selected')).toBe('true');
    fireEvent.mouseDown(screen.getByRole('option', { name: /Ada Obi/ }));
    expect(value()).toBe('typed@x.com');
  });

  it('search narrows the list and select all adds only what is shown', () => {
    render(<Harness />);
    openList();
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'youth' } });
    expect(screen.getAllByRole('option')).toHaveLength(1);
    fireEvent.mouseDown(screen.getByRole('button', { name: /Select all found \(1\)/ }));
    expect(value()).toBe('ben@example.com');
  });

  it('select all adds every member, then becomes remove all', () => {
    render(<Harness />);
    openList();
    fireEvent.mouseDown(screen.getByRole('button', { name: /Select all \(3\)/ }));
    expect(splitEmails(value())).toEqual(['ada@example.com', 'ben@example.com', 'cy@example.com']);
    expect(screen.getByText('3 recipients')).toBeTruthy();
    fireEvent.mouseDown(screen.getByRole('button', { name: /Remove all/ }));
    expect(value()).toBe('');
  });

  it('keyboard: arrows move, Enter picks', () => {
    render(<Harness />);
    const box = screen.getByRole('combobox');
    openList();
    fireEvent.keyDown(box, { key: 'ArrowDown' });
    fireEvent.keyDown(box, { key: 'Enter' });
    expect(value()).toBe('ben@example.com');
  });

  it('addresses can be typed straight into the box', () => {
    render(<Harness />);
    fireEvent.change(screen.getByLabelText(/Email addresses/), { target: { value: 'new@x.com' } });
    expect(value()).toBe('new@x.com');
  });

  it('without a member list (other admins) only the box is shown', () => {
    render(<Harness noList />);
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.getByLabelText(/Email addresses/)).toBeTruthy();
  });
});
