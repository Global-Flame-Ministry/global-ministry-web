// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { clearBackup, countWords, emptyForm, readBackup, snapshot, validatePost, writeBackup } from '../postForm';
import type { EditorBlock } from '../../../blog/contentBlocks';
import { installMemoryStorage } from './memoryStorage';

installMemoryStorage();

const block = (blockType: EditorBlock['blockType'], content = '', imageUrl?: string): EditorBlock =>
  ({ id: `${blockType}-${content}`, blockType, content, imageUrl, displayOrder: 1 });

describe('validatePost', () => {
  it('needs a title and a department', () => {
    const errors = validatePost({ ...emptyForm(), title: '  ', department: '' });
    expect(errors.title).toBeTruthy();
    expect(errors.department).toBeTruthy();
  });

  it('needs a cover image when there is a header video', () => {
    expect(validatePost({ ...emptyForm(), title: 'T', videoUrl: 'https://youtu.be/x' }).cover).toBeTruthy();
    expect(validatePost({ ...emptyForm(), title: 'T', videoUrl: 'https://youtu.be/x', coverImageUrl: 'c.jpg' }).cover).toBeUndefined();
  });

  it('rejects an event that ends before it starts', () => {
    const f = { ...emptyForm(), title: 'T', eventStartsAt: '2026-10-17T09:00', eventEndsAt: '2026-10-16T09:00' };
    expect(validatePost(f).dates).toBeTruthy();
    expect(validatePost({ ...f, eventEndsAt: '2026-10-17T18:00' }).dates).toBeUndefined();
  });
});

describe('countWords', () => {
  it('counts title, summary and text blocks, not image blocks or quote authors', () => {
    const f = { ...emptyForm(), title: 'Two words', excerpt: 'three more words' };
    const n = countWords(f, [block('Paragraph', 'one two'), block('Quote', 'a b | Author Name'), block('Image', '', 'x.jpg')]);
    expect(n).toBe(2 + 3 + 2 + 2);
  });
});

describe('local backup', () => {
  beforeEach(() => localStorage.clear());

  it('round-trips per post and clears', () => {
    const f = { ...emptyForm(), title: 'Unsaved' };
    writeBackup(7, f, [block('Paragraph', 'hello')]);
    expect(readBackup(7)?.form.title).toBe('Unsaved');
    expect(readBackup()).toBeNull(); // the new-post slot is separate
    clearBackup(7);
    expect(readBackup(7)).toBeNull();
  });

  it('ignores a damaged backup', () => {
    localStorage.setItem('gfm_blog_backup:new', '{not json');
    expect(readBackup()).toBeNull();
  });
});

it('snapshot changes when content changes and not when block ids do', () => {
  const f = emptyForm();
  expect(snapshot(f, [block('Paragraph', 'a')])).toBe(snapshot(f, [{ ...block('Paragraph', 'a'), id: 'other' }]));
  expect(snapshot(f, [block('Paragraph', 'a')])).not.toBe(snapshot(f, [block('Paragraph', 'b')]));
});
