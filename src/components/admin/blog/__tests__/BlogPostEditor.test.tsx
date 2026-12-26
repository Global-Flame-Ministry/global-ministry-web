// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const createBlogPost = vi.fn();
const updateBlogPost = vi.fn();
vi.mock('../../../../api/blogApi', () => ({
  blogApi: {
    createBlogPost: (...a: unknown[]) => createBlogPost(...a),
    updateBlogPost: (...a: unknown[]) => updateBlogPost(...a),
    getDepartments: vi.fn(async () => ({ data: { isSuccess: true, data: [] } })),
  },
}));

const campaignForPost = vi.fn(async () => null);
const preview = vi.fn();
vi.mock('../../../../api/newsletterApi', () => ({
  newsletterApi: {
    campaignForPost: (...a: unknown[]) => campaignForPost(...(a as [])),
    preview: (...a: unknown[]) => preview(...a),
    sendTest: vi.fn(),
  },
}));

import BlogPostEditor from '../BlogPostEditor';
import { installMemoryStorage } from './memoryStorage';

installMemoryStorage();
// The first test also loads the article view used by Preview; on a busy machine that can pass 5 s.
vi.setConfig({ testTimeout: 20_000 });

const renderEditor = (props: Partial<Parameters<typeof BlogPostEditor>[0]> = {}) => {
  const onClose = vi.fn();
  const onSaved = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <BlogPostEditor post={null} featuredPosts={[]} onClose={onClose} onSaved={onSaved} {...props} />
    </QueryClientProvider>,
  );
  return { onClose, onSaved };
};

beforeEach(() => {
  localStorage.clear();
  createBlogPost.mockReset();
  updateBlogPost.mockReset();
});
afterEach(cleanup);

describe('BlogPostEditor', () => {
  it('shows a missing title next to the field instead of saving', async () => {
    renderEditor();
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));
    expect(await screen.findByText('Give the post a title.')).toBeTruthy();
    expect(screen.getByLabelText('Title').getAttribute('aria-invalid')).toBe('true');
    expect(createBlogPost).not.toHaveBeenCalled();
  });

  it('publishes a new post with its content blocks', async () => {
    createBlogPost.mockResolvedValue({ data: { isSuccess: true, data: { id: 1 } } });
    const { onClose, onSaved } = renderEditor();
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Rivers of living water' } });
    fireEvent.click(screen.getByRole('button', { name: 'Paragraph' }));
    fireEvent.change(screen.getByLabelText('Paragraph 1'), { target: { value: 'Body text' } });
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    const dto = createBlogPost.mock.calls[0][0];
    expect(dto).toMatchObject({ title: 'Rivers of living water', isPublished: true });
    expect(dto.blocks).toEqual([expect.objectContaining({ blockType: 'Paragraph', content: 'Body text', displayOrder: 1 })]);
    expect(onSaved).toHaveBeenCalled();
  });

  it('emails subscribers only when the box is ticked and the post is published', async () => {
    createBlogPost.mockResolvedValue({ data: { isSuccess: true, data: { id: 1 } } });
    const { onClose } = renderEditor();
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Newsletter post' } });
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(createBlogPost.mock.calls[0][0].emailSubscribers).toBe(false);
    expect(createBlogPost.mock.calls[0][0]).not.toHaveProperty('notifyMembers');

    cleanup();
    createBlogPost.mockClear();
    const second = renderEditor();
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Newsletter post' } });
    const box = screen.getByRole('switch', { name: /Email this to subscribers/ });
    fireEvent.click(box);
    expect(box.getAttribute('aria-checked')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(createBlogPost).toHaveBeenCalled());
    expect(createBlogPost.mock.calls[0][0].emailSubscribers).toBe(false); // drafts never go out
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));
    await waitFor(() => expect(createBlogPost.mock.calls.length + updateBlogPost.mock.calls.length).toBe(2));
    const last = updateBlogPost.mock.calls[0]?.[1] ?? createBlogPost.mock.calls[1][0];
    expect(last.emailSubscribers).toBe(true);
    void second;
  });

  it('previews the email from what is in the editor, saved or not', async () => {
    preview.mockResolvedValue({ subject: 'Unsaved title', html: '<p>Email body</p>' });
    renderEditor();
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Unsaved title' } });
    fireEvent.click(screen.getByRole('button', { name: 'Preview email' }));
    expect(await screen.findByTitle('Email preview')).toBeTruthy();
    expect(preview).toHaveBeenCalledWith(expect.objectContaining({ title: 'Unsaved title' }));
    expect(screen.getByTitle('Email preview').getAttribute('sandbox')).toBe('');
  });

  it('says when a post was already emailed instead of offering the box again', async () => {
    campaignForPost.mockResolvedValueOnce({ id: 3, blogPostId: 9, subject: 'Old', postSlug: null, status: 'Sent', totalRecipients: 4, sentCount: 4, failedCount: 0, skippedCount: 0, createdByName: 'Admin', createdAt: '2026-12-20T10:00:00Z', completedAt: null } as never);
    renderEditor({ post: { id: 9, title: 'Old', slug: 'old', department: 'Ministry', isPublished: true, isFeaturedOnHero: false, blocks: [], createdOn: '2026-12-20T10:00:00Z' } as never });
    expect(await screen.findByText('Emailed to subscribers')).toBeTruthy();
    expect(screen.queryByRole('switch', { name: /Email this to subscribers/ })).toBeNull();
  });

  it('saving a draft never features it in the hero, and keeps the editor open', async () => {
    createBlogPost.mockResolvedValue({ data: { isSuccess: true, data: { id: 5, title: 'Draft', isPublished: false, isFeaturedOnHero: false, blocks: [] } } });
    const { onClose } = renderEditor();
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Draft' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));

    await waitFor(() => expect(createBlogPost).toHaveBeenCalled());
    expect(createBlogPost.mock.calls[0][0]).toMatchObject({ isPublished: false, isFeaturedOnHero: false });
    await waitFor(() => expect(screen.getByText('All changes saved')).toBeTruthy());
    expect(onClose).not.toHaveBeenCalled();
  });

  it('asks before closing with unsaved changes, and keeps a copy in the browser', () => {
    const { onClose } = renderEditor();
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Half written' } });
    fireEvent.click(screen.getByRole('button', { name: /back to blog posts|blog posts/i }));

    expect(screen.getByRole('dialog', { name: 'Leave without saving?' })).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    expect(onClose).toHaveBeenCalled();
    expect(JSON.parse(localStorage.getItem('gfm_blog_backup:new') ?? '{}').form.title).toBe('Half written');
  });

  it('offers to restore unsaved work found in the browser', () => {
    localStorage.setItem('gfm_blog_backup:new', JSON.stringify({ savedAt: Date.now(), form: { title: 'Recovered', excerpt: '', department: 'General' }, blocks: [] }));
    renderEditor();
    fireEvent.click(screen.getByRole('button', { name: 'Restore it' }));
    expect((screen.getByLabelText('Title') as HTMLTextAreaElement).value).toBe('Recovered');
  });

  it('closes straight away when nothing changed', () => {
    const { onClose } = renderEditor();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });
});

describe('content blocks', () => {
  it('a new block puts the cursor in its text box, not on its move/remove buttons', async () => {
    renderEditor();
    fireEvent.click(screen.getByRole('button', { name: 'Paragraph' }));
    fireEvent.click(screen.getByRole('button', { name: 'Quote' }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Quote 2')));
  });

  it('a removed block can be brought back', () => {
    renderEditor();
    fireEvent.click(screen.getByRole('button', { name: 'Heading' }));
    fireEvent.change(screen.getByLabelText('Heading 1'), { target: { value: 'Keep me' } });
    fireEvent.click(screen.getByRole('button', { name: 'Remove heading 1' }));
    expect(screen.queryByLabelText('Heading 1')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect((screen.getByLabelText('Heading 1') as HTMLInputElement).value).toBe('Keep me');
  });

  it('stores a quote and its author in the format the public page reads', async () => {
    createBlogPost.mockResolvedValue({ data: { isSuccess: true, data: { id: 1 } } });
    renderEditor();
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'T' } });
    fireEvent.click(screen.getByRole('button', { name: 'Quote' }));
    fireEvent.change(screen.getByLabelText('Quote 1'), { target: { value: 'Come and drink' } });
    fireEvent.change(screen.getByLabelText('Quote 1: who said it'), { target: { value: 'John 7:37' } });
    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));
    await waitFor(() => expect(createBlogPost).toHaveBeenCalled());
    expect(createBlogPost.mock.calls[0][0].blocks[0].content).toBe('Come and drink | John 7:37');
  });
});

it('keeps spaces typed in a quote and its author, one keystroke at a time', () => {
  renderEditor();
  fireEvent.click(screen.getByRole('button', { name: 'Quote' }));
  const quote = () => screen.getByLabelText('Quote 1') as HTMLTextAreaElement;
  const author = () => screen.getByLabelText('Quote 1: who said it') as HTMLInputElement;
  for (const v of ['If', 'If ', 'If a']) fireEvent.change(quote(), { target: { value: v } });
  for (const v of ['John', 'John ', 'John 7']) fireEvent.change(author(), { target: { value: v } });
  for (const v of ['If a ', 'If a b']) fireEvent.change(quote(), { target: { value: v } });
  expect(quote().value).toBe('If a b');
  expect(author().value).toBe('John 7');
});

describe('BlogPostEditor: always-visible add buttons and preview', () => {
  it('keeps the add-block buttons pinned to the bottom while writing', () => {
    renderEditor();
    const bar = screen.getByRole('group', { name: 'Add a block' });
    expect(bar.className).toMatch(/\bsticky\b/);
    expect(bar.className).toMatch(/\bbottom-0\b/);
  });

  it('previews the post as it will look on the website, then goes back to editing', () => {
    renderEditor();
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Rivers of living water' } });
    fireEvent.click(screen.getByRole('button', { name: 'Paragraph' }));
    fireEvent.change(screen.getByLabelText('Paragraph 1'), { target: { value: 'Out of his belly shall flow rivers.' } });

    fireEvent.click(screen.getByRole('button', { name: 'Preview' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Rivers of living water' })).toBeTruthy();
    expect(screen.getAllByText('Out of his belly shall flow rivers.').some((el) => el.tagName === 'P')).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Back to editing' }));
    expect((screen.getByLabelText('Paragraph 1') as HTMLTextAreaElement).value).toBe('Out of his belly shall flow rivers.');
  });
});
