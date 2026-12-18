import { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, Pencil, Eye, EyeOff, Megaphone } from 'lucide-react';
import {
  announcementApi,
  type CreateAnnouncementDto,
  type UpdateAnnouncementDto
} from '../../api/announcementApi';
import type { AnnouncementDto } from '../../types';
import { AdminButton, AdminDialog, AdminEmpty, AdminHeader, AdminList, AdminListItem, AdminListSkeleton, AdminPage, AdminPager, AdminToolbar, ConfirmDialog, FilterSelect, StatusTag } from '../../components/admin/AdminUI';
import toast from 'react-hot-toast';
import { formatDate } from '../../utils/dates';
import { getErrorMessage } from '../../utils/apiError';
import { Switch } from '../../components/ui/Switch';

const MODULES    = ['Ministry', 'Youth'];
const CATEGORIES = ['General', 'Service', 'Event', 'Outreach', 'Finance', 'Prayer'];

const emptyForm = (): CreateAnnouncementDto => ({
  title: '', content: '', module: 'Ministry', category: 'General', isPublished: false,
});

const AdminAnnouncements = () => {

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

  const [announcements, setAnnouncements] = useState<AnnouncementDto[]>([]);
  const [totalCount, setTotalCount]       = useState(0);
  const [isLoading, setIsLoading]         = useState(true);
  const [search, setSearch]               = useState('');
  const [filterModule, setFilterModule]   = useState('');
  const [filterPublished, setFilterPublished] = useState('');
  const [pageNumber, setPageNumber]       = useState(1);
  const pageSize = 10;
  const [showForm, setShowForm]           = useState(false);
  const [editing, setEditing]             = useState<AnnouncementDto | null>(null);
  const [form, setForm]                   = useState<CreateAnnouncementDto>(emptyForm());
  const [isSaving, setIsSaving]           = useState(false);
  const [deleteTarget, setDeleteTarget]   = useState<AnnouncementDto | null>(null);
  const [isDeleting, setIsDeleting]       = useState(false);

  const fetchAnnouncements = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await announcementApi.adminGetAll({
        title: search || undefined, module: filterModule || undefined,
        isPublished: filterPublished === '' ? undefined : filterPublished === 'true',
        pageNumber, pageSize,
      });
      if (res.data.isSuccess && res.data.data) {
        setAnnouncements(res.data.data.items);
        setTotalCount(res.data.data.totalCount);
      }
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to load announcements')); }
    finally { setIsLoading(false); }
  }, [search, filterModule, filterPublished, pageNumber]);

  useEffect(() => { fetchAnnouncements(); }, [fetchAnnouncements]);
  useEffect(() => { setPageNumber(1); }, [search, filterModule, filterPublished]);

  const openCreate = () => { setEditing(null); setForm(emptyForm()); setShowForm(true); };
  const openEdit = (a: AnnouncementDto) => {
    setEditing(a);
    setForm({ title: a.title, content: a.content, module: a.module, category: a.category, isPublished: a.isPublished });
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.title.trim())   { toast.error('Title is required');   return; }
    if (!form.content.trim()) { toast.error('Content is required'); return; }
    setIsSaving(true);
    try {
      if (editing) {
        const updateDto: UpdateAnnouncementDto = {
          title: form.title, content: form.content, category: form.category, isPublished: form.isPublished,
        };
        const res = await announcementApi.update(editing.id, updateDto);
        if (res.data.isSuccess) { toast.success('Updated'); setShowForm(false); fetchAnnouncements(); }
      } else {
        const res = await announcementApi.create(form);
        if (res.data.isSuccess) { toast.success('Created'); setShowForm(false); fetchAnnouncements(); }
      }
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to save')); }
    finally { setIsSaving(false); }
  };

  const handleTogglePublish = async (a: AnnouncementDto) => {
    try {
      const res = await announcementApi.update(a.id, {
        title: a.title, content: a.content, category: a.category, isPublished: !a.isPublished,
      });
      if (res.data.isSuccess && res.data.data) {
        setAnnouncements(prev => prev.map(x => x.id === a.id ? res.data.data! : x));
        toast.success(a.isPublished ? 'Unpublished' : 'Published');
      }
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to update')); }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await announcementApi.delete(deleteTarget.id);
      setAnnouncements(prev => prev.filter(a => a.id !== deleteTarget.id));
      setTotalCount(n => n - 1);
      setDeleteTarget(null);
      toast.success('Deleted');
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to delete')); }
    finally { setIsDeleting(false); }
  };

  const totalPages = Math.ceil(totalCount / pageSize);

  return (
    <AdminPage>

      <AdminHeader
        title="Announcements"
        count={`${totalCount} ${totalCount === 1 ? 'announcement' : 'announcements'}`}
        onRefresh={fetchAnnouncements}
        refreshing={isLoading}
        primary={{ label: 'New announcement', onClick: openCreate }}
      />

      <AdminToolbar search={{ value: search, onChange: setSearch, placeholder: 'Search announcements by title' }}>
        <FilterSelect label="Website section" value={filterModule} onChange={setFilterModule}
          options={[{ value: '', label: 'All sections' }, ...MODULES.map((m) => ({ value: m, label: m }))]} />
        <FilterSelect label="Published or draft" value={filterPublished} onChange={setFilterPublished}
          options={[{ value: '', label: 'All' }, { value: 'true', label: 'Published' }, { value: 'false', label: 'Drafts' }]} />
      </AdminToolbar>

      {isLoading ? (
        <AdminListSkeleton />
      ) : announcements.length === 0 ? (
        <AdminEmpty icon={Megaphone} title="No announcements found"
          hint={search || filterModule || filterPublished ? 'Try a different search or filter.' : undefined}
          action={<AdminButton onClick={openCreate}><Plus className="size-4" aria-hidden="true" />Add an announcement</AdminButton>} />
      ) : (
        <AdminList>
          {announcements.map((a) => (
            <AdminListItem
              key={a.id}
              title={a.title}
              tags={
                <>
                  <StatusTag tone={a.isPublished ? 'success' : 'neutral'}>{a.isPublished ? 'Published' : 'Draft'}</StatusTag>
                  <StatusTag tone="accent">{a.module}</StatusTag>
                  {!!a.category && <StatusTag>{a.category}</StatusTag>}
                </>
              }
              meta={[formatDate(a.createdOn, 'en-US', { month: 'short', day: 'numeric', year: 'numeric' })]}
              actions={[
                { label: a.isPublished ? 'Unpublish' : 'Publish', icon: a.isPublished ? EyeOff : Eye, onClick: () => handleTogglePublish(a), ariaLabel: `${a.isPublished ? 'Unpublish' : 'Publish'} ${a.title}` },
                { label: 'Edit', icon: Pencil, onClick: () => openEdit(a), ariaLabel: `Edit ${a.title}` },
                { label: 'Delete', icon: Trash2, onClick: () => setDeleteTarget(a), tone: 'danger', ariaLabel: `Delete ${a.title}` },
              ]}
            >
              {!!a.content && <p className="mt-2 line-clamp-2 text-[0.9375rem] text-body">{a.content}</p>}
            </AdminListItem>
          ))}
        </AdminList>
      )}

      <AdminPager page={pageNumber} totalPages={totalPages} onChange={setPageNumber} />

      <AdminDialog
        open={showForm}
        onClose={() => setShowForm(false)}
        title={editing ? 'Edit announcement' : 'New announcement'}
        footer={
          <>
            <AdminButton variant="secondary" onClick={() => setShowForm(false)}>Cancel</AdminButton>
            <AdminButton onClick={handleSave} loading={isSaving}>{editing ? 'Save changes' : 'Create announcement'}</AdminButton>
          </>
        }
      >
            <div className="space-y-5">
              <div>
                <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Title</label>
                <input type="text" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  placeholder="Announcement title"
                  className={`w-full px-4 py-3 border rounded-lg text-sm outline-none transition-all ${t.modalInput}`} />
              </div>
              <div>
                <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Content</label>
                <textarea rows={4} value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
                  placeholder="Announcement content..."
                  className={`w-full px-4 py-3 border rounded-lg text-sm outline-none transition-all resize-none ${t.modalInput}`} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2 sm:gap-3">
                <div>
                  <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>
                    Module {!!editing && <span className="normal-case font-normal opacity-50">(cannot change)</span>}
                  </label>
                  <select value={form.module} onChange={e => setForm(f => ({ ...f, module: e.target.value }))}
                    disabled={!!editing}
                    className={`w-full px-4 py-3 border rounded-lg text-sm outline-none appearance-none disabled:opacity-40 disabled:cursor-not-allowed ${t.modalInput}`}>
                    {MODULES.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Category</label>
                  <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                    className={`w-full px-4 py-3 border rounded-lg text-sm outline-none appearance-none ${t.modalInput}`}>
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <Switch checked={form.isPublished} onToggle={() => setForm(f => ({ ...f, isPublished: !f.isPublished }))}>Publish immediately</Switch>
            </div>
      </AdminDialog>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete this announcement?"
        message={<>“{deleteTarget?.title}” will move to Recently deleted, where you can restore it.</>}
        busy={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminPage>
  );
};

export default AdminAnnouncements;