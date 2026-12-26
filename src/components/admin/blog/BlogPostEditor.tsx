import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ChevronDown, Eye, PencilLine } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { blogApi } from '../../../api/blogApi';
import type { BlogPostResponseDto, CreateBlogPostDto } from '../../../types';
import { buildBlockDtos, type EditorBlock } from '../../blog/contentBlocks';
import ContentBlockEditor from '../../ContentBlockEditor';
import ArticleView from '../../blog/ArticleView';
import ImageUpload from '../../ImageUpload';
import YouTubeLinkInput from '../../YouTubeLinkInput';
import { Button } from '../../ui/Button';
import { TextField } from '../../ui/Field';
import { Modal } from '../../ui/Modal';
import { Switch } from '../../ui/Switch';
import { SubscriberEmailSwitch } from './SubscriberEmailSwitch';
import { notify } from '../../ui/notify';
import { cn } from '../../ui/cn';
import { getErrorMessage } from '../../../utils/apiError';
import { fromLagosInputValue } from '../../../utils/dates';
import { AutoGrowTextarea } from './AutoGrowTextarea';
import {
  clearBackup, countWords, emptyForm, formFromPost, readBackup, snapshot, validatePost, writeBackup,
  type Backup, type PostErrors, type PostForm,
} from './postForm';

const DEPARTMENTS = ['Daughters of honour', 'Royal Priesthood', 'House of Opera', 'Home of Love', 'Flame Stars', 'Tuesday Service', 'Testimony', 'General'];
const MAX_FEATURED = 2;

type Props = {
  /** The post being edited, or null for a new post. */
  post: BlogPostResponseDto | null;
  /** Posts currently featured in the home hero (for the "maximum 2" rule). */
  featuredPosts: BlogPostResponseDto[];
  onClose: () => void;
  /** Called after every successful save so the list can refresh. */
  onSaved: () => void;
};

const timeAgo = (ms: number) => {
  const min = Math.round((Date.now() - ms) / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  return h < 24 ? `${h} h ago` : new Date(ms).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
};

/**
 * Full-screen writing view for blog posts. The article (title, summary, body) gets the space;
 * settings sit in a side column. Problems are shown next to their field, work is backed up in
 * the browser until it is saved, and closing with unsaved changes asks first.
 */
export default function BlogPostEditor({ post: initialPost, featuredPosts, onClose, onSaved }: Props) {
  const [post, setPost] = useState(initialPost);
  const initial = useMemo(() => (initialPost ? formFromPost(initialPost) : { form: emptyForm(), blocks: [] as EditorBlock[] }), [initialPost]);
  const [form, setForm] = useState<PostForm>(initial.form);
  const [blocks, setBlocks] = useState<EditorBlock[]>(initial.blocks);
  const [baseline, setBaseline] = useState(() => snapshot(initial.form, initial.blocks));
  const [errors, setErrors] = useState<PostErrors>({});
  const [saving, setSaving] = useState<null | 'draft' | 'publish'>(null);
  const [uploads, setUploads] = useState(0);
  const [confirmClose, setConfirmClose] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  // Not part of the post: a one-off choice for this save, so it never marks the form unsaved.
  const [emailSubscribers, setEmailSubscribers] = useState(false);
  const [backup, setBackup] = useState<Backup | null>(() => {
    const b = readBackup(initialPost?.id);
    return b && snapshot(b.form, b.blocks) !== snapshot(initial.form, initial.blocks) ? b : null;
  });

  const titleRef = useRef<HTMLTextAreaElement>(null);
  const titleId = useId();
  const deptList = useId();
  const isPublished = post?.isPublished ?? false;
  const dirty = snapshot(form, blocks) !== baseline;
  const words = countWords(form, blocks);

  const departments = useQuery({
    queryKey: ['blog', 'departments'],
    queryFn: () => blogApi.getDepartments().then((r) => r.data.data ?? []),
    staleTime: 5 * 60_000,
  });
  const deptOptions = useMemo(
    () => Array.from(new Set([...DEPARTMENTS, ...(departments.data ?? []).map((d) => d.name)])),
    [departments.data],
  );

  const set = <K extends keyof PostForm>(key: K, value: PostForm[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => {
      const map: Partial<Record<keyof PostForm, keyof PostErrors>> = {
        title: 'title', department: 'department', coverImageUrl: 'cover', videoUrl: 'cover', eventStartsAt: 'dates', eventEndsAt: 'dates',
      };
      const k = map[key];
      if (!k || !e[k]) return e;
      const next = { ...e };
      delete next[k];
      return next;
    });
  };

  // Back up unsaved work in this browser (a second after typing stops).
  useEffect(() => {
    if (!dirty) return;
    const t = setTimeout(() => writeBackup(post?.id, form, blocks), 1000);
    return () => clearTimeout(t);
  }, [dirty, form, blocks, post?.id]);

  // Warn before the tab closes with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const onUnload = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, [dirty]);

  // Page behind does not scroll; focus starts in the title.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    titleRef.current?.focus();
    return () => { document.body.style.overflow = prev; };
  }, []);

  const requestClose = useCallback(() => {
    if (dirty) setConfirmClose(true);
    else onClose();
  }, [dirty, onClose]);

  const save = useCallback(async (publish: boolean) => {
    const problems = validatePost(form);
    setErrors(problems);
    const first = (['title', 'department', 'cover', 'dates'] as const).find((k) => problems[k]);
    if (first) {
      notify.error('Some details need attention before saving.');
      document.querySelector<HTMLElement>(`[data-field="${first}"]`)?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
      if (first === 'title') titleRef.current?.focus();
      return;
    }

    const payload: CreateBlogPostDto = {
      title: form.title.trim(),
      excerpt: form.excerpt.trim() || undefined,
      coverImageUrl: form.coverImageUrl || undefined,
      videoUrl: form.videoUrl?.trim() || undefined,
      department: form.department.trim(),
      isPublished: publish,
      // Only a published post can be in the hero; drafts keep the wish for when they are published.
      isFeaturedOnHero: publish ? !!form.isFeaturedOnHero : false,
      pinnedOrder: form.pinnedOrder ?? null,
      blocks: buildBlockDtos(blocks),
      conferenceTheme: form.conferenceTheme?.trim() || undefined,
      themeScripture: form.conferenceTheme?.trim() ? form.themeScripture?.trim() || undefined : undefined,
      eventStartsAt: fromLagosInputValue(form.eventStartsAt),
      eventEndsAt: fromLagosInputValue(form.eventEndsAt),
      emailSubscribers: publish && emailSubscribers,
    };

    setSaving(publish ? 'publish' : 'draft');
    try {
      const res = post ? await blogApi.updateBlogPost(post.id, payload) : await blogApi.createBlogPost(payload);
      if (!res.data.isSuccess) {
        notify.error(res.data.message || 'The post could not be saved.');
        return;
      }
      clearBackup(post?.id);
      onSaved();
      const saved = res.data.data;
      if (publish || !saved) {
        notify.success(publish ? (isPublished ? 'Post updated' : 'Post published') : 'Draft saved');
        onClose();
        return;
      }
      // Saved as a draft: stay in the editor, now editing the saved post.
      notify.success('Draft saved');
      setPost(saved);
      setBaseline(snapshot(form, blocks));
    } catch (err) {
      notify.error(getErrorMessage(err, 'The post could not be saved. Your work is still here.'));
    } finally {
      setSaving(null);
    }
  }, [form, blocks, post, isPublished, emailSubscribers, onSaved, onClose]);

  // Escape closes (asking first if needed); Ctrl/Cmd+S saves without changing the published state.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (confirmClose) return;
      if (e.key === 'Escape') { e.preventDefault(); requestClose(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); if (!saving && uploads === 0) save(isPublished); }
    };
    // On window, not document: a dialog opened on top (image preview, Leave?) stops Escape at the
    // document, so closing it doesn't also close the editor.
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmClose, requestClose, save, saving, uploads, isPublished]);

  const restoreBackup = () => {
    if (!backup) return;
    setForm(backup.form);
    setBlocks(backup.blocks);
    setBackup(null);
  };
  const dropBackup = () => { clearBackup(post?.id); setBackup(null); };

  const otherFeatured = featuredPosts.filter((p) => p.id !== post?.id);
  const wasFeatured = !!initialPost?.isFeaturedOnHero;
  const featureBlock = !form.coverImageUrl
    ? 'Add a cover image first. The hero shows it.'
    : otherFeatured.length >= MAX_FEATURED
      ? `Two posts are already featured (${otherFeatured.map((p) => `“${p.title}”`).join(', ')}). Remove one of them first.`
      : null;
  const featureDisabled = !wasFeatured && !form.isFeaturedOnHero && !!featureBlock;

  const uploading = uploads > 0;
  const busy = !!saving || uploading;
  const status = saving ? 'Saving…' : uploading ? 'Uploading image…' : dirty ? 'Unsaved changes' : post ? 'All changes saved' : 'Not saved yet';
  const onUploadingChange = useCallback((u: boolean) => setUploads((n) => Math.max(0, n + (u ? 1 : -1))), []);

  const section = 'border-b border-line px-5 py-5 last:border-b-0';
  const sectionTitle = 'mb-3 text-sm font-semibold text-ink';

  return createPortal(
    <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="fixed inset-0 z-[90] flex flex-col bg-canvas">
      {/* Top bar */}
      <header className="flex h-16 shrink-0 items-center gap-2 border-b border-line bg-surface px-3 sm:gap-3 sm:px-5">
        <button
          type="button"
          onClick={requestClose}
          className="inline-flex min-h-11 items-center gap-2 rounded-md px-2.5 text-sm font-semibold text-body hover:bg-subtle hover:text-ink"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">Blog posts</span>
          <span className="sr-only sm:hidden">Back to blog posts</span>
        </button>
        <div className="min-w-0 border-l border-line pl-3">
          <h2 id={titleId} className="truncate text-sm font-semibold text-ink">
            {post ? 'Edit post' : 'New post'}
            <span className={cn('ml-2 inline-block rounded-full px-2 py-0.5 align-middle text-xs font-semibold', isPublished ? 'bg-success-tint text-success' : 'bg-subtle text-muted')}>
              {isPublished ? 'Published' : 'Draft'}
            </span>
          </h2>
          <p className="hidden truncate text-xs text-muted sm:block" aria-live="polite">{status}</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setPreviewing((p) => !p)}
            aria-pressed={previewing}
            icon={previewing ? <PencilLine className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
          >
            {/* One label: hidden visually on phones (icon only), always read by screen readers. */}
            <span className="sr-only sm:not-sr-only">{previewing ? 'Back to editing' : 'Preview'}</span>
          </Button>
          {isPublished ? (
            <>
              <Button variant="ghost" size="sm" onClick={() => save(false)} disabled={busy} loading={saving === 'draft'} className="hidden sm:inline-flex">
                Unpublish
              </Button>
              <Button size="sm" onClick={() => save(true)} disabled={busy} loading={saving === 'publish'}>Update</Button>
            </>
          ) : (
            <>
              <Button variant="secondary" size="sm" onClick={() => save(false)} disabled={busy} loading={saving === 'draft'}>
                Save draft
              </Button>
              <Button size="sm" onClick={() => save(true)} disabled={busy} loading={saving === 'publish'}>Publish</Button>
            </>
          )}
        </div>
      </header>

      {!!previewing && (
        <div className="min-h-0 flex-1 overflow-y-auto bg-canvas" aria-label="Preview">
          <p className="border-b border-warning/30 bg-warning-tint px-5 py-2.5 text-center text-sm text-ink">
            Preview: this is how the post will look on the website{isPublished ? ' once you press Update' : '. It is not published yet'}.
          </p>
          <ArticleView
            article={{
              title: form.title.trim() || 'Untitled post',
              excerpt: form.excerpt.trim() || null,
              department: form.department.trim() || null,
              authorName: post?.authorName ?? null,
              date: post?.createdOn ?? new Date().toISOString(),
              coverImageUrl: form.coverImageUrl || null,
              videoUrl: form.videoUrl?.trim() || null,
              eventStartsAt: fromLagosInputValue(form.eventStartsAt) ?? null,
              eventEndsAt: fromLagosInputValue(form.eventEndsAt) ?? null,
              blocks: buildBlockDtos(blocks).map((b, i) => ({
                id: i + 1,
                blockType: b.blockType,
                content: b.content ?? null,
                imageUrl: b.imageUrl ?? null,
                displayOrder: b.displayOrder,
              })),
            }}
          />
        </div>
      )}

      <div className={cn('min-h-0 flex-1 overflow-y-auto lg:flex lg:overflow-hidden', previewing && 'hidden lg:hidden')}>
        {/* Writing column */}
        <main className="lg:min-w-0 lg:flex-1 lg:overflow-y-auto">
          <div className="mx-auto w-full max-w-3xl px-5 py-8 sm:px-8 sm:py-10">
            {!!backup && (
              <div role="status" className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-warning/40 bg-warning-tint px-4 py-3 text-sm text-ink">
                <span className="mr-auto">Unsaved work from {timeAgo(backup.savedAt)} was found in this browser.</span>
                <button type="button" onClick={restoreBackup} className="font-semibold text-plum underline-offset-2 hover:underline">Restore it</button>
                <button type="button" onClick={dropBackup} className="font-semibold text-muted underline-offset-2 hover:underline">Discard</button>
              </div>
            )}

            <div data-field="title">
              <label htmlFor="post-title" className="sr-only">Title</label>
              <AutoGrowTextarea
                id="post-title"
                ref={titleRef}
                value={form.title}
                onChange={(e) => set('title', e.target.value.replace(/\n/g, ' '))}
                placeholder="Post title"
                aria-invalid={errors.title ? true : undefined}
                aria-describedby={errors.title ? 'post-title-error' : undefined}
                className="w-full border-0 bg-transparent p-0 text-[2rem] font-semibold leading-tight tracking-[-0.015em] text-ink placeholder:text-muted/70 focus:outline-none sm:text-[2.5rem]"
              />
              {!!errors.title && <p id="post-title-error" role="alert" className="mt-1 text-sm font-medium text-danger">{errors.title}</p>}
            </div>

            <div className="mt-5">
              <label htmlFor="post-summary" className="text-sm font-semibold text-ink">Summary</label>
              <p className="text-sm text-muted">One or two sentences. Shown on blog cards and in the home hero.</p>
              <AutoGrowTextarea
                id="post-summary"
                value={form.excerpt}
                onChange={(e) => set('excerpt', e.target.value)}
                rows={2}
                maxLength={500}
                placeholder="What is this post about?"
                className="mt-2 w-full rounded-md border border-control bg-surface px-3.5 py-2.5 text-base leading-relaxed text-ink placeholder:text-muted/80 focus:border-plum focus:outline-none focus:ring-2 focus:ring-plum/25"
              />
              <p className="mt-1 text-right text-xs text-muted tnum">{form.excerpt.length}/500</p>
            </div>

            <div className="mt-8">
              <h3 className="mb-3 text-sm font-semibold text-ink">Article</h3>
              <ContentBlockEditor
                blocks={blocks}
                onChange={setBlocks}
                onUploadingChange={onUploadingChange}
                emptyHint="Start with a paragraph, or add a heading, quote or image."
              />
            </div>

            <p className="mt-10 text-xs text-muted tnum">
              {words.toLocaleString()} words · about {Math.max(1, Math.round(words / 200))} min read
              <span className="hidden sm:inline"> · Ctrl+S saves</span>
            </p>
          </div>
        </main>

        {/* Settings column */}
        <aside aria-label="Post settings" className="border-t border-line bg-surface lg:w-[22rem] lg:shrink-0 lg:overflow-y-auto lg:border-l lg:border-t-0">
          <div className={section} data-field="department">
            <TextField
              label="Department"
              required
              list={deptList}
              value={form.department}
              onChange={(e) => set('department', e.target.value)}
              placeholder="Choose or type"
              error={errors.department}
            />
            <datalist id={deptList}>{deptOptions.map((d) => <option key={d} value={d} />)}</datalist>
          </div>

          <div className={section} data-field="cover">
            <p className={sectionTitle}>Cover image</p>
            <p className="-mt-2 mb-3 text-sm text-muted">Used on blog cards, as the video poster and in the hero.</p>
            <ImageUpload
              purpose="blog"
              label=""
              value={form.coverImageUrl ?? null}
              onChange={(url) => set('coverImageUrl', url ?? undefined)}
              onUploadingChange={onUploadingChange}
            />
            {!!errors.cover && <p role="alert" className="mt-2 text-sm font-medium text-danger">{errors.cover}</p>}
          </div>

          <div className={section}>
            <p className={sectionTitle}>Header video <span className="font-normal text-muted">(optional)</span></p>
            <YouTubeLinkInput label="" value={form.videoUrl ?? null} onChange={(url) => set('videoUrl', url ?? undefined)} />
          </div>

          <div className={section}>
            <Switch
              checked={!!form.isFeaturedOnHero}
              disabled={featureDisabled}
              onToggle={() => set('isFeaturedOnHero', !form.isFeaturedOnHero)}
            >
              <span className="font-semibold text-ink">Show in the home hero</span>
            </Switch>
            <p className="mt-2 text-sm text-muted">
              On: the cover, title and summary rotate in the big hero at the top of the home page. Up to {MAX_FEATURED} posts at a time
              {isPublished ? '.' : ', from when this post is published.'} Off: the post stays out of the hero but still shows in
              “From the blog” on the home page and on the blog page.
            </p>
            {!!featureDisabled && !!featureBlock && <p className="mt-2 text-sm text-muted">{featureBlock}</p>}
          </div>

          <div className={section}>
            <SubscriberEmailSwitch
              checked={emailSubscribers}
              onToggle={() => setEmailSubscribers((v) => !v)}
              postId={post?.id}
              isPublished={isPublished}
              content={{ title: form.title, excerpt: form.excerpt, coverImageUrl: form.coverImageUrl || undefined, slug: post?.slug }}
            />
          </div>

          <div className={section}>
            <p className={sectionTitle}>Order on the blog</p>
            <TextField
              label="Pin position (optional)"
              type="number"
              inputMode="numeric"
              min={1}
              max={99}
              value={form.pinnedOrder ?? ''}
              onChange={(e) => {
                const n = Number.parseInt(e.target.value, 10);
                set('pinnedOrder', Number.isFinite(n) ? Math.min(99, Math.max(1, n)) : null);
              }}
              placeholder="Not pinned"
              hint="1 shows this post first on the blog, 2 second, and so on. Leave empty and posts show newest first, after any pinned ones."
            />
          </div>

          <details className={cn(section, 'group')} open={!!(form.conferenceTheme || form.eventStartsAt || form.eventEndsAt) || undefined}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
              Conference or event details
              <ChevronDown className="size-4 text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <p className="mt-1 text-sm text-muted">Only for posts about a conference or event. Adds its theme and a live “happening now” badge.</p>
            <div className="mt-4 space-y-4" data-field="dates">
              <TextField
                label="Conference theme"
                value={form.conferenceTheme ?? ''}
                onChange={(e) => set('conferenceTheme', e.target.value || undefined)}
                placeholder="e.g. Rivers of Living Water"
              />
              {!!form.conferenceTheme && (
                <TextField
                  label="Anchor scripture"
                  value={form.themeScripture ?? ''}
                  onChange={(e) => set('themeScripture', e.target.value || undefined)}
                  placeholder="e.g. John 7:37"
                />
              )}
              <TextField
                label="Starts"
                type="datetime-local"
                hint="West Africa Time (Lagos)"
                value={form.eventStartsAt ?? ''}
                onChange={(e) => set('eventStartsAt', e.target.value || undefined)}
              />
              <TextField
                label="Ends"
                type="datetime-local"
                value={form.eventEndsAt ?? ''}
                onChange={(e) => set('eventEndsAt', e.target.value || undefined)}
                error={errors.dates}
              />
            </div>
          </details>
        </aside>
      </div>

      <Modal
        open={confirmClose}
        onClose={() => setConfirmClose(false)}
        title="Leave without saving?"
        description="Your changes have not been saved. A copy stays in this browser, so you can restore it next time you open this post."
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmClose(false)}>Keep editing</Button>
            <Button variant="danger" onClick={() => { writeBackup(post?.id, form, blocks); setConfirmClose(false); onClose(); }}>Leave</Button>
          </>
        }
      />
    </div>,
    document.body,
  );
}
