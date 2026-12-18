import { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, Pencil, Users, Eye, EyeOff, Star } from 'lucide-react';
import { ministryApi } from '../../api/ministryApi';
import type { MinistryResponseDto, CreateMinistryDto, UpdateMinistryDto } from '../../types';
import {
  AdminButton, AdminDialog, AdminEmpty, AdminHeader, AdminList, AdminListItem, AdminListSkeleton, AdminPage,
  AdminPager, AdminToolbar, ConfirmDialog, FilterSelect, RowThumb, StatusTag,
} from '../../components/admin/AdminUI';
import toast from 'react-hot-toast';
import ImageUpload from '../../components/ImageUpload';
import { getErrorMessage } from '../../utils/apiError';
import { Switch } from '../../components/ui/Switch';

const emptyForm = (): CreateMinistryDto => ({
  name: '', shortDescription: '', description: '', coverImageUrl: '',
  leaderName: '', leaderTitle: '', leaderImageUrl: '', contactEmail: '',
  displayOrder: 0, isPublished: false,
});

const AdminMinistries = () => {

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
    skeleton:   'bg-subtle',
  };

  const [ministries, setMinistries]           = useState<MinistryResponseDto[]>([]);
  const [totalCount, setTotalCount]           = useState(0);
  const [isLoading, setIsLoading]             = useState(true);
  const [search, setSearch]                   = useState('');
  const [filterPublished, setFilterPublished] = useState('');
  const [pageNumber, setPageNumber]           = useState(1);
  const pageSize = 10;
  const [showForm, setShowForm]               = useState(false);
  const [editing, setEditing]                 = useState<MinistryResponseDto | null>(null);
  const [form, setForm]                       = useState<CreateMinistryDto>(emptyForm());
  const [isSaving, setIsSaving]               = useState(false);
  const [deleteTarget, setDeleteTarget]       = useState<MinistryResponseDto | null>(null);
  const [isDeleting, setIsDeleting]           = useState(false);

  const fetchMinistries = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await ministryApi.adminGetAll({
        name: search || undefined,
        isPublished: filterPublished === '' ? undefined : filterPublished === 'true',
        pageNumber, pageSize,
      });
      if (res.data.isSuccess && res.data.data) {
        setMinistries(res.data.data.items);
        setTotalCount(res.data.data.totalCount);
      }
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to load ministries')); }
    finally { setIsLoading(false); }
  }, [search, filterPublished, pageNumber]);

  useEffect(() => { fetchMinistries(); }, [fetchMinistries]);
  useEffect(() => { setPageNumber(1); }, [search, filterPublished]);

  const openCreate = () => { setEditing(null); setForm(emptyForm()); setShowForm(true); };
  const openEdit = (m: MinistryResponseDto) => {
    setEditing(m);
    setForm({
      name: m.name, shortDescription: m.shortDescription,
      description: m.description ?? '', coverImageUrl: m.coverImageUrl ?? '',
      leaderName: m.leaderName ?? '', leaderTitle: m.leaderTitle ?? '',
      leaderImageUrl: m.leaderImageUrl ?? '', contactEmail: m.contactEmail ?? '',
      displayOrder: m.displayOrder, isPublished: m.isPublished,
    });
    setShowForm(true);
  };

  const sanitize = (dto: CreateMinistryDto): CreateMinistryDto => ({
    ...dto,
    description:    dto.description?.trim()    || undefined,
    coverImageUrl:  dto.coverImageUrl?.trim()  || undefined,
    leaderName:     dto.leaderName?.trim()     || undefined,
    leaderTitle:    dto.leaderTitle?.trim()    || undefined,
    leaderImageUrl: dto.leaderImageUrl?.trim() || undefined,
    contactEmail:   dto.contactEmail?.trim()   || undefined,
  });

  const handleSave = async () => {
    if (!form.name.trim())             { toast.error('Name is required');              return; }
    if (!form.shortDescription.trim()) { toast.error('Short description is required'); return; }
    setIsSaving(true);
    try {
      const dto = sanitize(form);
      if (editing) {
        const res = await ministryApi.update(editing.id, dto as UpdateMinistryDto);
        if (res.data.isSuccess) { toast.success('Ministry updated'); setShowForm(false); fetchMinistries(); }
      } else {
        const res = await ministryApi.create(dto);
        if (res.data.isSuccess) { toast.success('Ministry created'); setShowForm(false); fetchMinistries(); }
      }
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to save ministry')); }
    finally { setIsSaving(false); }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await ministryApi.delete(deleteTarget.id);
      setMinistries(prev => prev.filter(m => m.id !== deleteTarget.id));
      setTotalCount(n => n - 1);
      setDeleteTarget(null);
      toast.success('Ministry deleted');
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to delete ministry')); }
    finally { setIsDeleting(false); }
  };

  const togglePublish = async (ministry: MinistryResponseDto) => {
    try {
      const dto: UpdateMinistryDto = {
        name: ministry.name, shortDescription: ministry.shortDescription,
        description: ministry.description ?? undefined,
        coverImageUrl: ministry.coverImageUrl ?? undefined,
        leaderName: ministry.leaderName ?? undefined,
        leaderTitle: ministry.leaderTitle ?? undefined,
        leaderImageUrl: ministry.leaderImageUrl ?? undefined,
        contactEmail: ministry.contactEmail ?? undefined,
        displayOrder: ministry.displayOrder, isPublished: !ministry.isPublished,
      };
      const res = await ministryApi.update(ministry.id, dto);
      if (res.data.isSuccess) {
        setMinistries(prev => prev.map(m =>
          m.id === ministry.id ? { ...m, isPublished: !m.isPublished } : m
        ));
        toast.success(ministry.isPublished ? 'Ministry unpublished' : 'Ministry published');
      }
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to update ministry')); }
  };

  const totalPages = Math.ceil(totalCount / pageSize);

  return (
    <AdminPage>

      <AdminHeader
        title="Ministries"
        count={`${totalCount} ${totalCount === 1 ? 'ministry' : 'ministries'}`}
        description="Shown on the website in display order."
        onRefresh={fetchMinistries}
        refreshing={isLoading}
        primary={{ label: 'New ministry', onClick: openCreate }}
      />

      <AdminToolbar search={{ value: search, onChange: setSearch, placeholder: 'Search ministries by name' }}>
        <FilterSelect label="Published or draft" value={filterPublished} onChange={setFilterPublished}
          options={[{ value: '', label: 'All ministries' }, { value: 'true', label: 'Published' }, { value: 'false', label: 'Drafts' }]} />
      </AdminToolbar>

      {isLoading ? (
        <AdminListSkeleton />
      ) : ministries.length === 0 ? (
        <AdminEmpty icon={Users} title="No ministries found"
          hint={search || filterPublished ? 'Try a different search or filter.' : undefined}
          action={<AdminButton onClick={openCreate}><Plus className="size-4" aria-hidden="true" />Add a ministry</AdminButton>} />
      ) : (
        <AdminList>
          {ministries.map((ministry) => (
            <AdminListItem
              key={ministry.id}
              media={<RowThumb src={ministry.coverImageUrl} icon={Users} />}
              title={ministry.name}
              tags={
                <>
                  <StatusTag tone={ministry.isPublished ? 'success' : 'warning'}>{ministry.isPublished ? 'Published' : 'Draft'}</StatusTag>
                  <StatusTag>Position {ministry.displayOrder}</StatusTag>
                </>
              }
              meta={[
                ministry.leaderName ? `Led by ${ministry.leaderName}${ministry.leaderTitle ? `, ${ministry.leaderTitle}` : ''}` : null,
                <span className="break-all">/ministries/{ministry.slug}</span>,
              ]}
              actions={[
                { label: ministry.isPublished ? 'Unpublish' : 'Publish', icon: ministry.isPublished ? EyeOff : Eye, onClick: () => togglePublish(ministry), ariaLabel: `${ministry.isPublished ? 'Unpublish' : 'Publish'} ${ministry.name}` },
                { label: 'Edit', icon: Pencil, onClick: () => openEdit(ministry), ariaLabel: `Edit ${ministry.name}` },
                { label: 'Delete', icon: Trash2, onClick: () => setDeleteTarget(ministry), tone: 'danger', ariaLabel: `Delete ${ministry.name}` },
              ]}
            >
              {!!ministry.shortDescription && <p className="mt-2 line-clamp-2 text-[0.9375rem] text-body">{ministry.shortDescription}</p>}
            </AdminListItem>
          ))}
        </AdminList>
      )}

      <AdminPager page={pageNumber} totalPages={totalPages} onChange={setPageNumber} />

      <AdminDialog
        open={showForm}
        onClose={() => setShowForm(false)}
        title={editing ? 'Edit ministry' : 'New ministry'}
        footer={
          <>
            <AdminButton variant="secondary" onClick={() => setShowForm(false)}>Cancel</AdminButton>
            <AdminButton onClick={handleSave} loading={isSaving}>{editing ? 'Save changes' : 'Create ministry'}</AdminButton>
          </>
        }
      >
            <div className="space-y-5">
              <div>
                <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>
                  Ministry Name *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Daughters of Honour"
                  className={`w-full px-4 py-3 border rounded-lg text-sm outline-none ${t.modalInput}`}
                />
              </div>
              <div>
                <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>
                  Short Description *
                </label>
                <input
                  type="text"
                  value={form.shortDescription}
                  onChange={e => setForm(p => ({ ...p, shortDescription: e.target.value }))}
                  placeholder="e.g. Empowering women to walk in their divine purpose"
                  className={`w-full px-4 py-3 border rounded-lg text-sm outline-none ${t.modalInput}`}
                />
              </div>
              <div>
                <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>
                  Full Description
                </label>
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                  placeholder="Detailed description of the ministry..."
                  className={`w-full px-4 py-3 border rounded-lg text-sm outline-none resize-none ${t.modalInput}`}
                />
              </div>

              <ImageUpload purpose="ministries"
                value={form.coverImageUrl || ''}
                onChange={url => setForm(p => ({ ...p, coverImageUrl: url ?? undefined }))}
                label="Cover Image"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>
                    Leader Name
                  </label>
                  <input
                    type="text"
                    value={form.leaderName}
                    onChange={e => setForm(p => ({ ...p, leaderName: e.target.value }))}
                    placeholder="e.g. Pastor Faith Danjuma"
                    className={`w-full px-4 py-3 border rounded-lg text-sm outline-none ${t.modalInput}`}
                  />
                </div>
                <div>
                  <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>
                    Leader Title
                  </label>
                  <input
                    type="text"
                    value={form.leaderTitle}
                    onChange={e => setForm(p => ({ ...p, leaderTitle: e.target.value }))}
                    placeholder="e.g. Co-Pastor"
                    className={`w-full px-4 py-3 border rounded-lg text-sm outline-none ${t.modalInput}`}
                  />
                </div>
              </div>

              <ImageUpload purpose="ministries"
                value={form.leaderImageUrl || ''}
                onChange={url => setForm(p => ({ ...p, leaderImageUrl: url ?? undefined }))}
                label="Leader Image"
              />

              <div>
                <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>
                  Contact Email
                </label>
                <input
                  type="email"
                  value={form.contactEmail}
                  onChange={e => setForm(p => ({ ...p, contactEmail: e.target.value }))}
                  placeholder="ministry@globalflame.org"
                  className={`w-full px-4 py-3 border rounded-lg text-sm outline-none ${t.modalInput}`}
                />
              </div>
              <div>
                <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>
                  Display Order (lower = first)
                </label>
                <input
                  type="number"
                  value={form.displayOrder}
                  min={0}
                  onChange={e => setForm(p => ({ ...p, displayOrder: Number(e.target.value) }))}
                  className={`w-full px-4 py-3 border rounded-lg text-sm outline-none ${t.modalInput}`}
                />
              </div>

              <Switch checked={form.isPublished} onToggle={() => setForm(p => ({ ...p, isPublished: !p.isPublished }))}><Star className="w-4 h-4 text-plum" />
                  {form.isPublished ? 'Published — visible on website' : 'Draft — hidden from website'}</Switch>
            </div>

      </AdminDialog>

      {/* Delete Confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete this ministry?"
        message={<>“{deleteTarget?.name}” will move to Recently deleted, where you can restore it.</>}
        busy={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminPage>
  );
};

export default AdminMinistries;