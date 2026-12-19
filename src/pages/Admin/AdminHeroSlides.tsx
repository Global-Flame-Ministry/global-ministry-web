import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, Pencil, Eye, EyeOff, ChevronUp, ChevronDown, Image as ImageIcon, Film, LayoutGrid, Star, FileText } from 'lucide-react';
import { heroApi } from '../../api/heroApi';
import type { CreateHeroSlideDto, HeroSlide } from '../../types';
import { AdminButton, AdminDialog, AdminEmpty, AdminHeader, AdminList, AdminListItem, AdminListSkeleton, AdminNote, AdminPage, ConfirmDialog, StatusTag } from '../../components/admin/AdminUI';
import toast from 'react-hot-toast';
import ImageUpload from '../../components/ImageUpload';
import { isYouTubeUrl, youTubeThumbnail } from '../../utils/youtube';
import { HERO_ROTATION_MS } from '../../components/home/HomeHero';
import { getPosterUrl } from '../../utils/media';
import { formatDate } from '../../utils/dates';
import { getErrorMessage } from '../../utils/apiError';
import { Switch } from '../../components/ui/Switch';

const MAX_FEATURED_CLIPS = 3;

/** Flattens a clip's write-up blocks into plain text for quick editing. */
const blocksToText = (blocks?: HeroSlide['contentBlocks']): string =>
  (blocks ?? [])
    .slice()
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .filter(b => b.blockType !== 'Image')
    .map(b => b.content ?? '')
    .filter(Boolean)
    .join('\n\n');

const emptyForm = (displayOrder = 0): CreateHeroSlideDto => ({
  mediaType: 'Image',
  url: '',
  title: '',
  subtitle: '',
  label: '',
  buttonText: '',
  targetUrl: '',
  displayOrder,
  isActive: true,
  isFeatured: false,
  featuredOrder: 0,
});

const AdminHeroSlides = () => {
  const navigate = useNavigate();

  const t = {
    bg:         'bg-canvas text-ink',
    border:     'border-line',
    subtext:    'text-muted',
    mutedtext:  'text-muted',
    input:      'bg-surface border-control text-ink placeholder:text-muted focus:border-plum',
    row:        'bg-surface hover:bg-canvas border-line',
    btnGhost:   'bg-subtle hover:bg-line',
    modal:      'bg-surface border-line text-ink',
    modalInput: 'bg-canvas border-control text-ink placeholder:text-muted focus:border-plum',
    label:      'text-body',
    toggle:     'bg-control',
    skeleton:   'bg-subtle',
  };

  const [slides, setSlides] = useState<HeroSlide[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<HeroSlide | null>(null);
  const [form, setForm] = useState<CreateHeroSlideDto>(emptyForm());
  const [initialForm, setInitialForm] = useState<CreateHeroSlideDto | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<HeroSlide | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [writeUp, setWriteUp] = useState('');
  const [initialWriteUp, setInitialWriteUp] = useState('');
  const [writeUpHasRichBlocks, setWriteUpHasRichBlocks] = useState(false);
  const [isLoadingWriteUp, setIsLoadingWriteUp] = useState(false);
  const writeUpTouchedRef = useRef(false);

  const isDirty = initialForm != null && (
    JSON.stringify(form) !== JSON.stringify(initialForm) ||
    writeUp !== initialWriteUp
  );
  const isBusy  = isSaving || isUploading;

  const featuredClips = useMemo(
    () => slides.filter(s => s.mediaType === 'Video' && s.isFeatured && s.isActive),
    [slides]
  );
  const isCurrentSlideFeatured = editing != null && featuredClips.some(f => f.id === editing.id);
  const featuredLimitReached = featuredClips.length >= MAX_FEATURED_CLIPS;
  const featureToggleDisabled =
    form.mediaType === 'Video' && featuredLimitReached && !isCurrentSlideFeatured;

  const fetchSlides = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await heroApi.getAllSlides();
      if (res.data.isSuccess && res.data.data) {
        setSlides([...res.data.data].sort((a, b) => a.displayOrder - b.displayOrder));
      }
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to load hero slides')); }
    finally { setIsLoading(false); }
  }, []);

  useEffect(() => { fetchSlides(); }, [fetchSlides]);

  const closeForm = useCallback(() => {
    setShowForm(false);
    setEditing(null);
    setInitialForm(null);
    setIsUploading(false);
    setSaveError(null);
  }, []);

  // Default new slides to the end of the list
  const nextDisplayOrder = () =>
    slides.length === 0 ? 0 : Math.max(...slides.map(s => s.displayOrder)) + 1;

  const openCreate = () => {
    const f = emptyForm(nextDisplayOrder());
    setEditing(null);
    setForm(f);
    setInitialForm(f);
    setIsUploading(false);
    setSaveError(null);
    setWriteUp('');
    setInitialWriteUp('');
    setWriteUpHasRichBlocks(false);
    setIsLoadingWriteUp(false);
    writeUpTouchedRef.current = false;
    setShowForm(true);
  };

  const openEdit = (s: HeroSlide) => {
    const f: CreateHeroSlideDto = {
      mediaType: s.mediaType,
      url: s.url,
      title: s.title ?? '',
      subtitle: s.subtitle ?? '',
      label: s.label ?? '',
      buttonText: s.buttonText ?? '',
      targetUrl: s.targetUrl ?? '',
      displayOrder: s.displayOrder,
      isActive: s.isActive,
      isFeatured: s.isFeatured,
      featuredOrder: s.featuredOrder,
    };
    setEditing(s);
    setForm(f);
    setInitialForm(f);
    setIsUploading(false);
    setSaveError(null);
    setWriteUp('');
    setInitialWriteUp('');
    setWriteUpHasRichBlocks(false);
    writeUpTouchedRef.current = false;
    setShowForm(true);

    if (s.mediaType === 'Video') {
      setIsLoadingWriteUp(true);
      heroApi.getSlideById(s.id)
        .then(res => {
          if (writeUpTouchedRef.current) return;
          const blocks = res.data.data?.contentBlocks ?? [];
          const text = blocksToText(blocks);
          setWriteUp(text);
          setInitialWriteUp(text);
          setWriteUpHasRichBlocks(blocks.some(b => b.blockType !== 'Image' && b.blockType !== 'Paragraph'));
        })
        .catch(() => { /* leave the field blank if the write-up cannot be loaded */ })
        .finally(() => setIsLoadingWriteUp(false));
    } else {
      setIsLoadingWriteUp(false);
    }
  };

  // Lock body scroll while the modal is open
  useEffect(() => {
    if (!showForm) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [showForm]);

  // Close on Escape
  useEffect(() => {
    if (!showForm) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeForm(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showForm, closeForm]);

  // Close on backdrop click only when the form is pristine

  const handleSave = async () => {
    if (!form.url.trim()) { toast.error('Please upload media first'); return; }
    if (form.mediaType === 'Video' && !form.title?.trim()) {
      toast.error('A title is required for a video clip.');
      return;
    }
    setIsSaving(true);
    setSaveError(null);
    try {
      // Only touch the write-up when the admin actually edited it. An empty
      // list clears it; leaving it untouched (undefined) preserves the blocks.
      const writeUpChanged = writeUp !== initialWriteUp;
      const contentBlocks: CreateHeroSlideDto['contentBlocks'] =
        form.mediaType === 'Video' && writeUpChanged
          ? (writeUp.trim()
              ? [{ blockType: 'Paragraph', content: writeUp.trim(), displayOrder: 1 }]
              : [])
          : undefined;
      const payload: CreateHeroSlideDto = { ...form, contentBlocks };

      if (editing) {
        const res = await heroApi.updateSlide(editing.id, payload);
        if (res.data.isSuccess) { toast.success('Updated'); closeForm(); fetchSlides(); }
      } else {
        const res = await heroApi.createSlide(payload);
        if (res.data.isSuccess) {
          toast.success('Created');
          const created = res.data.data;
          closeForm();
          fetchSlides();
          // Only open the write-up editor when the admin did not write anything here.
          if (form.mediaType === 'Video' && !writeUp.trim() && created?.id) {
            navigate(`/admin/clips/${created.id}/write-up`);
          }
        }
      }
    } catch (err: unknown) {
      const data = (err as {
        response?: { data?: { message?: string; title?: string; errors?: Record<string, string[]> } };
      })?.response?.data;
      const firstValidationError = data?.errors
        ? Object.values(data.errors).flat().find(Boolean)
        : undefined;
      const message = data?.message || firstValidationError || data?.title || 'Failed to save';
      setSaveError(message);
      toast.error(message);
    }
    finally { setIsSaving(false); }
  };

  const handleToggleActive = async (s: HeroSlide) => {
    try {
      const res = await heroApi.updateSlide(s.id, {
        mediaType: s.mediaType,
        url: s.url,
        title: s.title ?? undefined,
        subtitle: s.subtitle ?? undefined,
        label: s.label ?? undefined,
        buttonText: s.buttonText ?? undefined,
        targetUrl: s.targetUrl ?? undefined,
        displayOrder: s.displayOrder,
        isActive: !s.isActive,
        isFeatured: s.isFeatured,
        featuredOrder: s.featuredOrder,
      });
      if (res.data.isSuccess && res.data.data) {
        setSlides(prev => prev.map(x => x.id === s.id ? res.data.data! : x));
        toast.success(s.isActive ? 'Deactivated' : 'Activated');
      }
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to update')); }
  };

  // Reorder: swap display orders with the neighbouring slide
  const handleReorder = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= slides.length) return;
    const a = slides[index];
    const b = slides[target];
    if (!a || !b) return;

    try {
      await Promise.all([
        heroApi.updateSlide(a.id, {
          mediaType: a.mediaType, url: a.url, title: a.title ?? undefined,
          subtitle: a.subtitle ?? undefined, label: a.label ?? undefined,
          buttonText: a.buttonText ?? undefined, targetUrl: a.targetUrl ?? undefined,
          displayOrder: b.displayOrder, isActive: a.isActive,
          isFeatured: a.isFeatured, featuredOrder: a.featuredOrder,
        }),
        heroApi.updateSlide(b.id, {
          mediaType: b.mediaType, url: b.url, title: b.title ?? undefined,
          subtitle: b.subtitle ?? undefined, label: b.label ?? undefined,
          buttonText: b.buttonText ?? undefined, targetUrl: b.targetUrl ?? undefined,
          displayOrder: a.displayOrder, isActive: b.isActive,
          isFeatured: b.isFeatured, featuredOrder: b.featuredOrder,
        }),
      ]);
      toast.success('Order updated');
      fetchSlides();
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to reorder')); }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await heroApi.deleteSlide(deleteTarget.id);
      setSlides(prev => prev.filter(s => s.id !== deleteTarget.id));
      setDeleteTarget(null);
      toast.success('Deleted');
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to delete')); }
    finally { setIsDeleting(false); }
  };

  return (
    <AdminPage>

      <AdminHeader
        title="Home hero"
        count={`${slides.length} ${slides.length === 1 ? 'slide' : 'slides'}`}
        onRefresh={fetchSlides}
        refreshing={isLoading}
        primary={{ label: 'New slide', onClick: openCreate }}
      />

      <AdminNote>
        The hero at the top of the home page rotates every {HERO_ROTATION_MS / 1000} seconds. It shows the welcome and our
        pastors, then only what you switch on: an event with “Show in the home hero” on (Events page), up to 2 blog posts with
        “Show in the home hero” on (Blog page), and the photos below with “Show in the home hero” on, in this order. Video
        clips never appear in the hero; “Feature in Short Clips” puts them in the home page Short Clips section.
      </AdminNote>

      {isLoading ? (
        <AdminListSkeleton />
      ) : slides.length === 0 ? (
        <AdminEmpty icon={LayoutGrid} title="No slides yet"
          action={<AdminButton onClick={openCreate}><Plus className="size-4" aria-hidden="true" />Add a slide</AdminButton>} />
      ) : (
        <AdminList>
          {slides.map((s, index) => (
            <AdminListItem
              key={s.id}
              media={
                <div className="relative h-16 w-24 overflow-hidden rounded-lg bg-ink sm:h-20 sm:w-32">
                  {s.mediaType === 'Image' ? (
                    <img src={s.url} alt="" loading="lazy" className="size-full object-cover" />
                  ) : isYouTubeUrl(s.url) ? (
                    <img src={youTubeThumbnail(s.url)} alt="" loading="lazy" className="size-full object-cover" />
                  ) : (
                    <video src={s.url} poster={getPosterUrl(s.url)} muted preload="metadata" className="size-full object-cover" />
                  )}
                </div>
              }
              title={s.title || 'Untitled slide'}
              tags={
                <>
                  <StatusTag tone={s.isActive ? 'success' : 'neutral'}>{s.isActive ? 'Showing' : 'Hidden'}</StatusTag>
                  <StatusTag tone="accent">{s.mediaType === 'Image' ? <ImageIcon className="size-3.5" aria-hidden="true" /> : <Film className="size-3.5" aria-hidden="true" />}{s.mediaType === 'Image' ? 'Photo' : 'Video'}</StatusTag>
                  <StatusTag>Position {index + 1}</StatusTag>
                  {s.mediaType === 'Video' && !!s.isFeatured && <StatusTag tone="warning"><Star className="size-3.5" aria-hidden="true" />Featured</StatusTag>}
                  {s.mediaType === 'Video' && !!s.hasWriteUp && <StatusTag tone="accent"><FileText className="size-3.5" aria-hidden="true" />Write-up</StatusTag>}
                </>
              }
              meta={[
                s.subtitle || null,
                s.targetUrl ? <span className="break-all">Button goes to {s.targetUrl}</span> : null,
                `Added ${formatDate(s.createdOn, 'en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`,
              ]}
              actions={[
                { label: 'Up', icon: ChevronUp, onClick: () => handleReorder(index, -1), disabled: index === 0, ariaLabel: `Move ${s.title || 'slide'} up` },
                { label: 'Down', icon: ChevronDown, onClick: () => handleReorder(index, 1), disabled: index === slides.length - 1, ariaLabel: `Move ${s.title || 'slide'} down` },
                ...(s.mediaType === 'Video' ? [{ label: 'Write-up', icon: FileText, onClick: () => navigate(`/admin/clips/${s.id}/write-up`), ariaLabel: `Edit the write-up for ${s.title || 'this clip'}` }] : []),
                { label: s.isActive ? 'Hide' : 'Show', icon: s.isActive ? EyeOff : Eye, onClick: () => handleToggleActive(s), ariaLabel: `${s.isActive ? 'Hide' : 'Show'} ${s.title || 'slide'}` },
                { label: 'Edit', icon: Pencil, onClick: () => openEdit(s), ariaLabel: `Edit ${s.title || 'slide'}` },
                { label: 'Delete', icon: Trash2, onClick: () => setDeleteTarget(s), tone: 'danger' as const, ariaLabel: `Delete ${s.title || 'slide'}` },
              ]}
            />
          ))}
        </AdminList>
      )}

      <AdminDialog
        open={showForm}
        onClose={closeForm}
        title={editing ? 'Edit hero slide' : 'New hero slide'}
        dismissible={!isDirty}
        footer={
          <>
            <AdminButton variant="secondary" onClick={closeForm}>Cancel</AdminButton>
            <AdminButton onClick={handleSave} loading={isBusy}>{isUploading ? 'Uploading…' : editing ? 'Save changes' : 'Create slide'}</AdminButton>
          </>
        }
      >
            <div className="space-y-5">
              <div>
                <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Media Type</label>
                <div className="grid grid-cols-2 gap-2">
                  {/* New slides are images only; the Video option appears only when editing an existing video slide. */}
                  {(editing?.mediaType === 'Video' ? (['Image', 'Video'] as const) : (['Image'] as const)).map(type => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setForm(f => ({
                        ...f,
                        mediaType: type,
                        url: '',
                        isFeatured: type === 'Video' ? f.isFeatured : false,
                        ...(type === 'Video' ? { label: '', buttonText: '' } : {}),
                      }))}
                      className={`flex items-center justify-center gap-2 px-4 py-2.5 border rounded-lg text-sm font-bold   transition-all ${
                        form.mediaType === type
                          ? 'bg-plum text-on-accent border-plum'
                          : `${t.modalInput} hover:border-plum`
                      }`}
                    >
                      {type === 'Image' ? <ImageIcon className="w-4 h-4" /> : <Film className="w-4 h-4" />}
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>
                  {form.mediaType === 'Image'
                    ? `Photo — rotates with the others every ${HERO_ROTATION_MS / 1000} seconds`
                    : 'Video Clip'}
                </label>
                {form.mediaType === 'Image' ? (
                  <ImageUpload purpose="hero"
                    label=""
                    compact
                    value={form.url || null}
                    onChange={url => setForm(f => ({ ...f, url: url ?? '' }))}
                    onUploadingChange={setIsUploading}
                  />
                ) : (
                  <>
                    {/* Existing video slides keep their clip; new video slides can't be added. */}
                    {form.url ? (
                      <video src={form.url} poster={getPosterUrl(form.url)} controls muted preload="metadata" className="w-full max-h-48 rounded-lg bg-ink" />
                    ) : null}
                    <p className={`text-xs mt-2 ${t.label}`}>
                      This existing clip can't be replaced (new slides are images only).
                      Add the write-up below (you can also fine-tune it later from the clip row).
                    </p>
                  </>
                )}
              </div>

              {form.mediaType === 'Image' && (
                <div>
                  <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Label (small text above the title)</label>
                  <input type="text" value={form.label ?? ''} onChange={e => setForm(f => ({ ...f, label: e.target.value }))}
                    placeholder="Small text above the title (optional)" maxLength={60}
                    className={`w-full px-4 py-3 border rounded-lg text-sm outline-none transition-all ${t.modalInput}`} />
                  <p className={`text-xs mt-1 ${t.label}`}>Small text shown above the title on the homepage hero. Falls back to the subtitle when empty.</p>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2 sm:gap-3">
                <div>
                  <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>
                    Title{form.mediaType === 'Video' && <span className="text-plum"> *</span>}
                  </label>
                  <input type="text" value={form.title ?? ''} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                    maxLength={200}
                    placeholder={form.mediaType === 'Video' ? 'Clip title (required)' : 'Slide headline (optional)'}
                    className={`w-full px-4 py-3 border rounded-lg text-sm outline-none transition-all ${t.modalInput}`} />
                  <p className={`text-xs mt-1 ${t.label}`}>
                    {form.mediaType === 'Video'
                      ? 'Clip title (shown on the clips page and in cards)'
                      : 'Headline shown over the image on the homepage hero.'}
                  </p>
                </div>
                <div>
                  <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Display Order</label>
                  <input type="number" value={form.displayOrder} onChange={e => setForm(f => ({ ...f, displayOrder: Number(e.target.value) }))}
                    className={`w-full px-4 py-3 border rounded-lg text-sm outline-none transition-all ${t.modalInput}`} />
                </div>
              </div>

              <div>
                <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Subtitle</label>
                <input type="text" value={form.subtitle ?? ''} onChange={e => setForm(f => ({ ...f, subtitle: e.target.value }))}
                  maxLength={300}
                  placeholder={form.mediaType === 'Video' ? 'Short summary (optional)' : 'Short caption (optional)'}
                  className={`w-full px-4 py-3 border rounded-lg text-sm outline-none transition-all ${t.modalInput}`} />
                <p className={`text-xs mt-1 ${t.label}`}>
                  {form.mediaType === 'Video'
                    ? 'Short summary shown on cards. For the full story, use the write-up below.'
                    : 'Used as the small label above the headline only when Label is empty.'}
                </p>
              </div>

              {form.mediaType === 'Video' && (
                <div>
                  <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Write-up / Content</label>
                  <textarea
                    value={writeUp}
                    onChange={e => { writeUpTouchedRef.current = true; setWriteUp(e.target.value); }}
                    rows={6}
                    maxLength={10000}
                    disabled={isLoadingWriteUp}
                    placeholder={isLoadingWriteUp
                      ? 'Loading the existing write-up…'
                      : 'Paste the full write-up for this clip — it appears on the clip’s own page when visitors click it.'}
                    className={`w-full px-4 py-3 border rounded-lg text-sm outline-none transition-all resize-y disabled:opacity-60 ${t.modalInput}`}
                  />
                  <p className={`text-xs mt-1 ${t.label}`}>
                    Shown on the clip’s public page (opening the clip in the Short Clips section).
                    {writeUpHasRichBlocks ? ' Saving here replaces the existing formatted write-up with this text.' : ''}
                    {editing ? ' Leave blank to keep it unchanged.' : ''}
                  </p>
                </div>
              )}

              <div>
                <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Target Link</label>
                <input type="text" value={form.targetUrl ?? ''} onChange={e => setForm(f => ({ ...f, targetUrl: e.target.value }))}
                  maxLength={500}
                  placeholder="https://... (optional)"
                  className={`w-full px-4 py-3 border rounded-lg text-sm outline-none transition-all ${t.modalInput}`} />
                <p className={`text-xs mt-1 ${t.label}`}>Where the hero button and slide link to (e.g. /plan-your-visit).</p>
              </div>

              {form.mediaType === 'Image' && (
                <div>
                  <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Button Text</label>
                  <input type="text" value={form.buttonText ?? ''} onChange={e => setForm(f => ({ ...f, buttonText: e.target.value }))}
                    placeholder="e.g. Learn more (optional)" maxLength={40}
                    className={`w-full px-4 py-3 border rounded-lg text-sm outline-none transition-all ${t.modalInput}`} />
                  <p className={`text-xs mt-1 ${t.label}`}>Text for the hero button. Shown only when a Target Link is set.</p>
                </div>
              )}

              <Switch checked={form.isActive} onToggle={() => setForm(f => ({ ...f, isActive: !f.isActive }))}>{form.mediaType === 'Image' ? 'Show in the home hero' : 'Show on the website'}</Switch>

              {form.mediaType === 'Video' && (
                <div className="space-y-1">
                  <Switch checked={form.isFeatured} disabled={featureToggleDisabled}
                    onToggle={() => setForm(f => ({ ...f, isFeatured: !f.isFeatured }))} tone="warning">
                    <Star className="w-4 h-4 text-warning" /> Feature in Short Clips</Switch>
                  {featureToggleDisabled ? (
                    <div className={`text-xs pl-14 space-y-1 ${t.label}`}>
                      <p>Maximum of 3 featured clips. Unfeature one first.</p>
                      {featuredClips.length > 0 && (
                        <p>
                          Currently featured:{' '}
                          {featuredClips.map(f => f.title || 'Untitled clip').join(', ')}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className={`text-xs pl-14 ${t.label}`}>
                      Featured clips appear in the home Short Clips section
                    </p>
                  )}
                </div>
              )}
              {!!saveError && (
                <p role="alert" className="rounded-lg border border-danger bg-danger-tint px-3 py-2 text-sm text-danger">{saveError}</p>
              )}
            </div>
      </AdminDialog>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete this slide?"
        message={<>“{deleteTarget?.title || 'Untitled slide'}” will be removed from the home page.</>}
        busy={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminPage>
  );
};

export default AdminHeroSlides;
