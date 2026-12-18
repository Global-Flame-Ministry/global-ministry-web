import { useState, useEffect, useCallback } from 'react';
import { enumLabel, SERMON_CATEGORY_LABELS } from '../../enums';
import { Plus, Trash2, Pencil, BookOpen, Eye, EyeOff, Play, Music, Download, Star } from 'lucide-react';
import { sermonApi, type CreateSermonDto, type UpdateSermonDto } from '../../api/sermonApi';
import type { SermonDto } from '../../types';
import toast from 'react-hot-toast';
import AudioUpload from '../../components/AudioUpload';
import ImageUpload from '../../components/ImageUpload';
import { formatDate as lagosFormatDate, toDateInputValue } from '../../utils/dates';
import { getErrorMessage } from '../../utils/apiError';
import { Switch } from '../../components/ui/Switch';
import { Calendar, Layers, Mic } from 'lucide-react';
import {
  AdminButton, AdminDialog, AdminEmpty, AdminHeader, AdminList, AdminListItem, AdminListSkeleton, AdminPage,
  AdminPager, AdminToolbar, ConfirmDialog, FilterSelect, RowThumb, StatusTag,
} from '../../components/admin/AdminUI';

const emptyForm = (): CreateSermonDto => ({
  title: '', speaker: '', series: '', theme: '', description: '',
  speakerImageUrl: '',
  imageUrl: '', videoUrl: '', audioUrl: '', sermonDate: '',
  isPublished: false, isFeatured: false,
  category: 'Conference' as const,
});

const AdminSermons = () => {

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

  const [sermons, setSermons]                 = useState<SermonDto[]>([]);
  const [totalCount, setTotalCount]           = useState(0);
  const [isLoading, setIsLoading]             = useState(true);
  const [search, setSearch]                   = useState('');
  const [filterPublished, setFilterPublished] = useState('');
  const [filterCategory, setFilterCategory]   = useState('');
  const [pageNumber, setPageNumber]           = useState(1);
  const pageSize = 10;
  const [showForm, setShowForm]               = useState(false);
  const [editing, setEditing]                 = useState<SermonDto | null>(null);
  const [form, setForm]                       = useState<CreateSermonDto>(emptyForm());
  const [isSaving, setIsSaving]               = useState(false);
  const [deleteTarget, setDeleteTarget]       = useState<SermonDto | null>(null);
  const [isDeleting, setIsDeleting]           = useState(false);

  const fetchSermons = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await sermonApi.adminGetAll({
        title: search || undefined,
        isPublished: filterPublished === '' ? undefined : filterPublished === 'true',
        category: filterCategory === '' ? undefined : filterCategory as 'Conference' | 'PowerService' | 'MorningGlory',
        pageNumber, pageSize,
      });
      if (res.data.isSuccess && res.data.data) {
        setSermons(res.data.data.items);
        setTotalCount(res.data.data.totalCount);
      }
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to load sermons')); }
    finally { setIsLoading(false); }
  }, [search, filterPublished, filterCategory, pageNumber]);

  useEffect(() => { fetchSermons(); }, [fetchSermons]);
  useEffect(() => { setPageNumber(1); }, [search, filterPublished, filterCategory]);

  const openCreate = () => { setEditing(null); setForm(emptyForm()); setShowForm(true); };

  const openEdit = (s: SermonDto) => {
    setEditing(s);
    setForm({
      title:           s.title,
      speaker:         s.speaker,
      series:          s.series,
      theme:           s.theme ?? '', 
      description:     s.description,
      speakerImageUrl: s.speakerImageUrl ?? '',
      imageUrl:        s.imageUrl ?? '',
      videoUrl:        s.videoUrl ?? '',
      audioUrl:        s.audioUrl ?? '',
      sermonDate:      toDateInputValue(s.sermonDate),
      isPublished:     s.isPublished,
      isFeatured:      s.isFeatured,
      category:        s.category,
    });
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.title.trim())   { toast.error('Title is required');       return; }
    if (!form.speaker.trim()) { toast.error('Speaker is required');     return; }
    if (!form.sermonDate)     { toast.error('Sermon date is required'); return; }
    setIsSaving(true);
    try {
      if (editing) {
        const res = await sermonApi.update(editing.id, { ...form } as UpdateSermonDto);
        if (res.data.isSuccess) { toast.success('Sermon updated'); setShowForm(false); fetchSermons(); }
      } else {
        const res = await sermonApi.create(form);
        if (res.data.isSuccess) { toast.success('Sermon created'); setShowForm(false); fetchSermons(); }
      }
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to save sermon')); }
    finally { setIsSaving(false); }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await sermonApi.delete(deleteTarget.id);
      setSermons(prev => prev.filter(s => s.id !== deleteTarget.id));
      setTotalCount(n => n - 1);
      setDeleteTarget(null);
      toast.success('Sermon deleted');
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status === 204 || status === 404) {
        setSermons(prev => prev.filter(s => s.id !== deleteTarget!.id));
        setTotalCount(n => n - 1);
        setDeleteTarget(null);
        toast.success('Sermon deleted');
      } else {
        toast.error('Failed to delete sermon');
      }
    }
    finally { setIsDeleting(false); }
  };

  const togglePublish = async (sermon: SermonDto) => {
    try {
      const dto: UpdateSermonDto = {
        title:           sermon.title,
        speaker:         sermon.speaker,
        series:          sermon.series,
        description:     sermon.description,
        speakerImageUrl: sermon.speakerImageUrl ?? '',
        imageUrl:        sermon.imageUrl ?? '',
        videoUrl:        sermon.videoUrl ?? '',
        audioUrl:        sermon.audioUrl ?? '',
        sermonDate:      toDateInputValue(sermon.sermonDate),
        isPublished:     !sermon.isPublished,
        isFeatured:      sermon.isFeatured,
        category:        sermon.category,
      };
      const res = await sermonApi.update(sermon.id, dto);
      if (res.data.isSuccess) {
        setSermons(prev => prev.map(s =>
          s.id === sermon.id ? { ...s, isPublished: !s.isPublished } : s
        ));
        toast.success(sermon.isPublished ? 'Sermon unpublished' : 'Sermon published');
      }
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to update sermon')); }
  };

  const toggleFeatured = async (sermon: SermonDto) => {
    try {
      const dto: UpdateSermonDto = { ...sermon, isFeatured: !sermon.isFeatured } as UpdateSermonDto;
      const res = await sermonApi.update(sermon.id, dto);
      if (res.data.isSuccess) {
        setSermons(prev => prev.map(s =>
          s.id === sermon.id ? { ...s, isFeatured: !s.isFeatured } : s
        ));
        toast.success(sermon.isFeatured ? 'Removed from home page' : 'Featured on home page');
      }
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to update sermon')); }
  };

  const formatDate = (d: string) =>
    lagosFormatDate(d, 'en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const totalPages = Math.ceil(totalCount / pageSize);

  return (
    <AdminPage>
      <AdminHeader
        title="Sermons"
        count={`${totalCount} ${totalCount === 1 ? 'sermon' : 'sermons'}`}
        onRefresh={fetchSermons}
        refreshing={isLoading}
        primary={{ label: 'New sermon', onClick: openCreate }}
      />

      <AdminToolbar search={{ value: search, onChange: setSearch, placeholder: 'Search by title, speaker or series' }}>
        <FilterSelect
          label="Published or draft"
          value={filterPublished}
          onChange={setFilterPublished}
          options={[{ value: '', label: 'All sermons' }, { value: 'true', label: 'Published' }, { value: 'false', label: 'Drafts' }]}
        />
        <FilterSelect
          label="Category"
          value={filterCategory}
          onChange={setFilterCategory}
          options={[{ value: '', label: 'All categories' }, { value: 'Conference', label: 'Conference' }, { value: 'PowerService', label: 'Power Service' }, { value: 'MorningGlory', label: 'Morning Glory' }]}
        />
      </AdminToolbar>

      {isLoading ? (
        <AdminListSkeleton />
      ) : sermons.length === 0 ? (
        <AdminEmpty
          icon={BookOpen}
          title="No sermons found"
          hint={search || filterPublished || filterCategory ? 'Try a different search or filter.' : undefined}
          action={<AdminButton onClick={openCreate}><Plus className="size-4" aria-hidden="true" />Add a sermon</AdminButton>}
        />
      ) : (
        <AdminList>
          {sermons.map((sermon) => (
            <AdminListItem
              key={sermon.id}
              media={<RowThumb src={sermon.imageUrl} icon={BookOpen} />}
              title={sermon.title}
              tags={
                <>
                  <StatusTag tone={sermon.isPublished ? 'success' : 'warning'}>{sermon.isPublished ? 'Published' : 'Draft'}</StatusTag>
                  {!!sermon.isFeatured && <StatusTag tone="warning"><Star className="size-3.5" aria-hidden="true" />Featured</StatusTag>}
                  <StatusTag tone="accent">{enumLabel(sermon.category, SERMON_CATEGORY_LABELS)}</StatusTag>
                </>
              }
              meta={[
                <><Mic aria-hidden="true" />{sermon.speaker}</>,
                sermon.series ? <><Layers aria-hidden="true" />{sermon.series}</> : null,
                <><Calendar aria-hidden="true" />{formatDate(sermon.sermonDate)}</>,
                sermon.videoUrl ? <><Play aria-hidden="true" />Video</> : null,
                sermon.audioUrl ? <><Music aria-hidden="true" />Audio</> : null,
              ]}
              actions={[
                { label: sermon.isFeatured ? 'Unfeature' : 'Feature', icon: Star, onClick: () => toggleFeatured(sermon), tone: sermon.isFeatured ? 'active' : undefined, ariaLabel: sermon.isFeatured ? `Remove ${sermon.title} from the home page` : `Feature ${sermon.title} on the home page` },
                { label: sermon.isPublished ? 'Unpublish' : 'Publish', icon: sermon.isPublished ? EyeOff : Eye, onClick: () => togglePublish(sermon), ariaLabel: `${sermon.isPublished ? 'Unpublish' : 'Publish'} ${sermon.title}` },
                { label: 'Edit', icon: Pencil, onClick: () => openEdit(sermon), ariaLabel: `Edit ${sermon.title}` },
                { label: 'Delete', icon: Trash2, onClick: () => setDeleteTarget(sermon), tone: 'danger', ariaLabel: `Delete ${sermon.title}` },
              ]}
            />
          ))}
        </AdminList>
      )}

      <AdminPager page={pageNumber} totalPages={totalPages} onChange={setPageNumber} />

      <AdminDialog
        open={showForm}
        onClose={() => setShowForm(false)}
        title={editing ? 'Edit sermon' : 'New sermon'}
        footer={
          <>
            <AdminButton variant="secondary" onClick={() => setShowForm(false)}>Cancel</AdminButton>
            <AdminButton onClick={handleSave} loading={isSaving}>{editing ? 'Save changes' : 'Create sermon'}</AdminButton>
          </>
        }
      >
            <div className="space-y-5">
              <div>
                <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Title *</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
                  placeholder="e.g. Sounds of the Spirit"
                  className={`w-full px-4 py-3 border rounded-lg text-sm outline-none ${t.modalInput}`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Speaker *</label>
                  <input
                    type="text"
                    value={form.speaker}
                    onChange={e => setForm(p => ({ ...p, speaker: e.target.value }))}
                    placeholder="Apostle Danjuma Musa"
                    className={`w-full px-4 py-3 border rounded-lg text-sm outline-none ${t.modalInput}`}
                  />
                </div>
                <div>
                  <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Series</label>
                  <input
                    type="text"
                    value={form.series}
                    onChange={e => setForm(p => ({ ...p, series: e.target.value }))}
                    placeholder="e.g. Firm Foundation"
                    className={`w-full px-4 py-3 border rounded-lg text-sm outline-none ${t.modalInput}`}
                  />
                </div>
              </div>

              <div>
  <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>
    Series Theme <span className={t.mutedtext}>(optional)</span>
  </label>
  <input
    type="text"
    value={form.theme ?? ''}
    onChange={e => setForm(p => ({ ...p, theme: e.target.value }))}
    placeholder="e.g. Rivers of Living Water"
    className={`w-full px-4 py-3 border rounded-lg text-sm outline-none ${t.modalInput}`}
  />
  <p className={`text-xs mt-1 ${t.mutedtext}`}>
    Shown as a subtitle under the series name across the site.
  </p>
</div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <div>
                  <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Sermon Date *</label>
                  <input
                    type="date"
                    value={form.sermonDate}
                    onChange={e => setForm(p => ({ ...p, sermonDate: e.target.value }))}
                    className={`w-full px-4 py-3 border rounded-lg text-sm outline-none ${t.modalInput}`}
                  />
                </div>
                <div>
                  <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Category *</label>
                  <select
                    value={form.category}
                    onChange={e => setForm(p => ({ ...p, category: e.target.value as 'Conference' | 'PowerService' | 'MorningGlory' }))}
                    className={`w-full px-4 py-3 border rounded-lg text-sm outline-none ${t.modalInput}`}
                  >
                    <option value="Conference">Conference</option>
                    <option value="PowerService">Power Service</option>
                    <option value="MorningGlory">Morning Glory</option>
                  </select>
                </div>
                <div className="pb-1">
                  <Switch checked={form.isPublished} onToggle={() => setForm(p => ({ ...p, isPublished: !p.isPublished }))}>{form.isPublished ? 'Published' : 'Draft'}</Switch>
                </div>
                <div className="pb-1">
                  <Switch checked={form.isFeatured} onToggle={() => setForm(p => ({ ...p, isFeatured: !p.isFeatured }))} tone="warning">Featured on Home</Switch>
                </div>
              </div>

              <div>
                <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                  placeholder="Brief summary of the sermon..."
                  className={`w-full px-4 py-3 border rounded-lg text-sm outline-none resize-none ${t.modalInput}`}
                />
              </div>

              <ImageUpload purpose="sermons"
                value={form.imageUrl || ''}
                onChange={url => setForm(p => ({ ...p, imageUrl: url ?? undefined }))}
                label="Sermon Cover Image"
              />

              <ImageUpload purpose="sermons"
                value={form.speakerImageUrl || ''}
                onChange={url => setForm(p => ({ ...p, speakerImageUrl: url ?? undefined }))}
                label="Speaker Photo (shown on sermon detail page)"
              />

              <div>
                <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>
                  <Play className="w-3.5 h-3.5 inline mr-1" /> Video URL
                </label>
                <input
                  type="url"
                  value={form.videoUrl}
                  onChange={e => setForm(p => ({ ...p, videoUrl: e.target.value }))}
                  placeholder="https://youtube.com/embed/VIDEO_ID"
                  className={`w-full px-4 py-3 border rounded-lg text-sm outline-none ${t.modalInput}`}
                />
                <p className={`text-xs mt-1 ${t.mutedtext}`}>
                  Use YouTube embed URL: youtube.com/embed/VIDEO_ID
                </p>
              </div>

              {/* Sermon audio is YouTube-only for now: new sermons have no audio field,
                  existing audio can be kept or removed. */}
              {!!editing?.audioUrl && (
                <AudioUpload
                  value={form.audioUrl || ''}
                  onChange={url => setForm(p => ({ ...p, audioUrl: url || undefined }))}
                  label="Sermon Audio (existing)"
                />
              )}

              {!!form.audioUrl && (
                <div className={`p-4 rounded-lg border ${t.border} space-y-3`}>
                  <p className={`text-xs font-bold   ${t.subtext}`}>
                    Audio Preview
                  </p>
                  <audio controls className="w-full">
                    <source src={form.audioUrl} />
                  </audio>
                  <a
                    href={form.audioUrl}
                    download
                    className="flex items-center gap-2 text-xs font-bold text-plum hover:text-plum"
                  >
                    <Download className="w-3.5 h-3.5" /> Test Download
                  </a>
                </div>
              )}
            </div>

      </AdminDialog>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete this sermon?"
        message={<>“{deleteTarget?.title}” will move to Recently deleted, where you can restore it.</>}
        busy={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminPage>
  );
};

export default AdminSermons;