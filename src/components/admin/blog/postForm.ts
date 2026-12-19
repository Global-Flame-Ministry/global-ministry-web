import type { BlogPostResponseDto, CreateBlogPostDto } from '../../../types';
import type { EditorBlock } from '../../blog/contentBlocks';
import { fromLagosInputValue, toLagosInputValue } from '../../../utils/dates';

/** What the editor holds. Event times are Lagos wall-clock input values ("2026-10-16T09:00"). */
export type PostForm = Omit<CreateBlogPostDto, 'blocks' | 'isPublished'> & { excerpt: string };

export type PostErrors = Partial<Record<'title' | 'department' | 'cover' | 'dates', string>>;

export const DEFAULT_DEPARTMENT = 'Daughters of honour';

export const emptyForm = (): PostForm => ({
  title: '',
  excerpt: '',
  department: DEFAULT_DEPARTMENT,
  coverImageUrl: undefined,
  videoUrl: undefined,
  isFeaturedOnHero: false,
  pinnedOrder: null,
  conferenceTheme: undefined,
  themeScripture: undefined,
  eventStartsAt: undefined,
  eventEndsAt: undefined,
});

export const formFromPost = (post: BlogPostResponseDto): { form: PostForm; blocks: EditorBlock[] } => ({
  form: {
    title: post.title,
    excerpt: post.excerpt ?? '',
    department: post.department ?? DEFAULT_DEPARTMENT,
    coverImageUrl: post.coverImageUrl ?? undefined,
    videoUrl: post.videoUrl ?? undefined,
    isFeaturedOnHero: post.isFeaturedOnHero,
    pinnedOrder: post.pinnedOrder ?? null,
    conferenceTheme: post.conferenceTheme ?? undefined,
    themeScripture: post.themeScripture ?? undefined,
    eventStartsAt: toLagosInputValue(post.eventStartsAt) || undefined,
    eventEndsAt: toLagosInputValue(post.eventEndsAt) || undefined,
  },
  blocks: [...post.blocks]
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((b, i) => ({
      id: `${b.id}-${i}`,
      blockType: b.blockType,
      content: b.content ?? '',
      imageUrl: b.imageUrl ?? undefined,
      displayOrder: i + 1,
    })),
});

/** Field problems, in the order they appear on screen. Empty object = ready to save. */
export function validatePost(form: PostForm): PostErrors {
  const errors: PostErrors = {};
  if (!form.title.trim()) errors.title = 'Give the post a title.';
  if (!form.department?.trim()) errors.department = 'Choose or type a department.';
  if (form.videoUrl?.trim() && !form.coverImageUrl) {
    errors.cover = 'Add a cover image. It is the video poster and the picture on blog cards.';
  }
  const start = fromLagosInputValue(form.eventStartsAt);
  const end = fromLagosInputValue(form.eventEndsAt);
  if (start && end && new Date(end) < new Date(start)) errors.dates = 'The end must be on or after the start.';
  return errors;
}

/** Words in the title, summary and text blocks (quotes without their author). */
export function countWords(form: PostForm, blocks: EditorBlock[]): number {
  const text = [
    form.title,
    form.excerpt,
    ...blocks.map((b) => (b.blockType === 'Quote' ? (b.content ?? '').split('|')[0] : b.blockType === 'Image' ? '' : b.content ?? '')),
  ].join(' ');
  return text.split(/\s+/).filter(Boolean).length;
}

/** Comparable snapshot of everything the admin can change, for "unsaved changes". */
export const snapshot = (form: PostForm, blocks: EditorBlock[]) =>
  JSON.stringify({ form, blocks: blocks.map(({ blockType, content, imageUrl }) => ({ blockType, content: content ?? '', imageUrl: imageUrl ?? null })) });

/* ── Local backup: survives a closed tab, a crash or an expired session until the post is saved ── */

export type Backup = { savedAt: number; form: PostForm; blocks: EditorBlock[] };

export const backupKey = (postId?: number) => `gfm_blog_backup:${postId ?? 'new'}`;

export function readBackup(postId?: number): Backup | null {
  try {
    const raw = localStorage.getItem(backupKey(postId));
    if (!raw) return null;
    const b = JSON.parse(raw) as Backup;
    return b && typeof b.savedAt === 'number' && b.form && Array.isArray(b.blocks) ? b : null;
  } catch {
    return null;
  }
}

export function writeBackup(postId: number | undefined, form: PostForm, blocks: EditorBlock[]) {
  try {
    localStorage.setItem(backupKey(postId), JSON.stringify({ savedAt: Date.now(), form, blocks } satisfies Backup));
  } catch {
    /* storage full or blocked: the editor still works, just without a backup */
  }
}

export function clearBackup(postId?: number) {
  try { localStorage.removeItem(backupKey(postId)); } catch { /* ignore */ }
}
