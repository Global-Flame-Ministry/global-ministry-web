import { useState, useEffect, useCallback } from 'react';
import { Trash2, Pencil, Calendar, MapPin, Ban, Building2, Star, Users } from 'lucide-react';
import EventRegistrationsDrawer from '../../components/admin/EventRegistrationsDrawer';
import { eventApi, type CreateEventDto, type UpdateEventDto } from '../../api/eventApi';
import { ministryApi } from '../../api/ministryApi';
import type { EventDto, MinistryResponseDto } from '../../types';
import toast from 'react-hot-toast';
import ImageUpload from '../../components/ImageUpload';
import { formatDate as lagosFormatDate, toLagosInputValue, fromLagosInputValue } from '../../utils/dates';
import { getErrorMessage } from '../../utils/apiError';
import { Switch } from '../../components/ui/Switch';
import { NotifyMembersSwitch } from '../../components/admin/NotifyMembersSwitch';
import {
  AdminButton, AdminDialog, AdminEmpty, AdminHeader, AdminList, AdminListItem, AdminListSkeleton, AdminPage,
  AdminPager, AdminToolbar, ConfirmDialog, FilterSelect, RowThumb, StatusTag,
} from '../../components/admin/AdminUI';

const MODULES = ['Ministry', 'Youth'];

const emptyForm = (): CreateEventDto => ({
  title: '', description: '', startDate: '', endDate: '',
  location: '', imageUrl: '', module: 'Ministry',
  ministryId: null,
  acceptsDonations: false, donationLabel: '',
  acceptsRegistrations: false,
  isFeaturedOnHome: false,
  conferenceTheme: '', anchorScripture: '', anchorScriptureReference: '',
});

const TEXT_FIELDS: { label: string; key: keyof CreateEventDto; placeholder: string }[] = [
  { label: 'Title',    key: 'title',    placeholder: 'Event title' },
  { label: 'Location', key: 'location', placeholder: 'e.g. Jos, Plateau State' },
];

const AdminEvents = () => {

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

  const [events, setEvents]                   = useState<EventDto[]>([]);
  const [registrationsFor, setRegistrationsFor] = useState<EventDto | null>(null);
  const [totalCount, setTotalCount]           = useState(0);
  const [isLoading, setIsLoading]             = useState(true);
  const [search, setSearch]                   = useState('');
  const [filterModule, setFilterModule]       = useState('');
  const [filterCancelled, setFilterCancelled] = useState('');
  const [pageNumber, setPageNumber]           = useState(1);
  const pageSize = 10;
  const [showForm, setShowForm]               = useState(false);
  const [editing, setEditing]                 = useState<EventDto | null>(null);
  const [form, setForm]                       = useState<CreateEventDto>(emptyForm());
  const [isCancelledForm, setIsCancelledForm] = useState(false);
  const [isSaving, setIsSaving]               = useState(false);
  const [deleteTarget, setDeleteTarget]       = useState<EventDto | null>(null);
  const [isDeleting, setIsDeleting]           = useState(false);
  const [ministries, setMinistries]           = useState<MinistryResponseDto[]>([]);

  const fetchEvents = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await eventApi.adminGetAll({
        title: search || undefined,
        module: filterModule || undefined,
        isCancelled: filterCancelled === '' ? undefined : filterCancelled === 'true',
        pageNumber,
        pageSize,
      });
      if (res.data.isSuccess && res.data.data) {
        setEvents(res.data.data.items);
        setTotalCount(res.data.data.totalCount);
      }
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to load events')); }
    finally { setIsLoading(false); }
  }, [search, filterModule, filterCancelled, pageNumber]);

  useEffect(() => {
    ministryApi.adminGetAll({ pageSize: 100 })
      .then(res => {
        if (res.data.isSuccess && res.data.data)
          setMinistries(res.data.data.items);
      })
      .catch(() => {});
  }, []);

  useEffect(() => { fetchEvents(); }, [fetchEvents]);
  useEffect(() => { setPageNumber(1); }, [search, filterModule, filterCancelled]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setIsCancelledForm(false);
    setShowForm(true);
  };

  const openEdit = (e: EventDto) => {
    setEditing(e);
    setForm({
      title:                e.title,
      description:          e.description ?? '',
      module:               e.module,
      // ADM-005: the API gives UTC; the pickers show Lagos time.
      startDate:            toLagosInputValue(e.startDate),
      endDate:              toLagosInputValue(e.endDate),
      location:             e.location,
      imageUrl:             e.imageUrl ?? '',
      ministryId:           e.ministryId ?? null,
      acceptsDonations:     e.acceptsDonations,
      donationLabel:        e.donationLabel ?? '',
      acceptsRegistrations: e.acceptsRegistrations,
      isFeaturedOnHome:     e.isFeaturedOnHome,
      conferenceTheme:          e.conferenceTheme ?? '',
      anchorScripture:          e.anchorScripture ?? '',
      anchorScriptureReference: e.anchorScriptureReference ?? '',
    });
    setIsCancelledForm(e.isCancelled);
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.title.trim())    { toast.error('Title is required');      return; }
    if (!form.startDate)       { toast.error('Start date is required'); return; }
    if (!form.endDate)         { toast.error('End date is required');   return; }
    if (!form.location.trim()) { toast.error('Location is required');   return; }

    setIsSaving(true);
    try {
      const sanitized = {
        ...form,
        imageUrl:      form.imageUrl?.trim()      || undefined,
        description:   form.description?.trim()   || undefined,
        donationLabel: form.donationLabel?.trim() || undefined,
        ministryId:    form.ministryId || null,
        // ADM-005: the pickers hold Lagos time; send exact UTC instants.
        startDate:     fromLagosInputValue(form.startDate) ?? form.startDate,
        endDate:       fromLagosInputValue(form.endDate) ?? form.endDate,
        conferenceTheme:          form.conferenceTheme?.trim()          || undefined,
        anchorScripture:          form.anchorScripture?.trim()          || undefined,
        anchorScriptureReference: form.anchorScriptureReference?.trim() || undefined,
      };

      if (editing) {
        const updateDto: UpdateEventDto = {
          title:                sanitized.title,
          description:          sanitized.description,
          startDate:            sanitized.startDate,
          endDate:              sanitized.endDate,
          location:             sanitized.location,
          imageUrl:             sanitized.imageUrl,
          isCancelled:          isCancelledForm,
          ministryId:           sanitized.ministryId,
          acceptsDonations:     sanitized.acceptsDonations,
          donationLabel:        sanitized.donationLabel,
          acceptsRegistrations: sanitized.acceptsRegistrations,
          isFeaturedOnHome:     sanitized.isFeaturedOnHome,
          conferenceTheme:          sanitized.conferenceTheme,
          anchorScripture:          sanitized.anchorScripture,
          anchorScriptureReference: sanitized.anchorScriptureReference,
          notifyMembers:            !!form.notifyMembers,
        };
        const res = await eventApi.update(editing.id, updateDto);
        if (res.data.isSuccess) { toast.success('Event updated'); setShowForm(false); fetchEvents(); }
      } else {
        const res = await eventApi.create(sanitized);
        if (res.data.isSuccess) { toast.success('Event created'); setShowForm(false); fetchEvents(); }
      }
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to save event')); }
    finally { setIsSaving(false); }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await eventApi.delete(deleteTarget.id);
      setEvents(prev => prev.filter(e => e.id !== deleteTarget.id));
      setTotalCount(n => n - 1);
      setDeleteTarget(null);
      toast.success('Event deleted');
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to delete event')); }
    finally { setIsDeleting(false); }
  };

  const totalPages = Math.ceil(totalCount / pageSize);
  const formatDate = (d: string) =>
    lagosFormatDate(d, 'en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <AdminPage>
      <AdminHeader
        title="Events"
        count={`${totalCount} ${totalCount === 1 ? 'event' : 'events'}`}
        onRefresh={fetchEvents}
        refreshing={isLoading}
        primary={{ label: 'New event', onClick: openCreate }}
      />

      <AdminToolbar search={{ value: search, onChange: setSearch, placeholder: 'Search events by title' }}>
        <FilterSelect
          label="Website section"
          value={filterModule}
          onChange={setFilterModule}
          options={[{ value: '', label: 'All sections' }, ...MODULES.map((m) => ({ value: m, label: m }))]}
        />
        <FilterSelect
          label="Status"
          value={filterCancelled}
          onChange={setFilterCancelled}
          options={[{ value: '', label: 'All events' }, { value: 'false', label: 'Active' }, { value: 'true', label: 'Cancelled' }]}
        />
      </AdminToolbar>

      {isLoading ? (
        <AdminListSkeleton />
      ) : events.length === 0 ? (
        <AdminEmpty icon={Calendar} title="No events found" hint={search || filterModule || filterCancelled ? 'Try a different search or filter.' : 'Create the first event with “New event”.'} />
      ) : (
        <AdminList>
          {events.map((e) => (
            <AdminListItem
              key={e.id}
              media={<RowThumb src={e.imageUrl} icon={Calendar} />}
              title={e.title}
              tags={
                <>
                  {!!e.isCancelled && <StatusTag tone="danger">Cancelled</StatusTag>}
                  {!!e.isFeaturedOnHome && <StatusTag tone="warning"><Star className="size-3.5" aria-hidden="true" />In home hero</StatusTag>}
                  <StatusTag tone="accent">{e.module}</StatusTag>
                  {!!e.ministryName && <StatusTag><Building2 className="size-3.5" aria-hidden="true" />{e.ministryName}</StatusTag>}
                </>
              }
              meta={[
                <><Calendar aria-hidden="true" />{formatDate(e.startDate)}</>,
                <><MapPin aria-hidden="true" />{e.location}</>,
              ]}
              actions={[
                { label: 'Registrations', icon: Users, onClick: () => setRegistrationsFor(e), ariaLabel: `Registrations for ${e.title}` },
                { label: 'Edit', icon: Pencil, onClick: () => openEdit(e), ariaLabel: `Edit ${e.title}` },
                { label: 'Delete', icon: Trash2, onClick: () => setDeleteTarget(e), tone: 'danger', ariaLabel: `Delete ${e.title}` },
              ]}
            />
          ))}
        </AdminList>
      )}

      <AdminPager page={pageNumber} totalPages={totalPages} onChange={setPageNumber} />

      <AdminDialog
        open={showForm}
        onClose={() => setShowForm(false)}
        title={editing ? 'Edit event' : 'New event'}
        footer={
          <>
            <AdminButton variant="secondary" onClick={() => setShowForm(false)}>Cancel</AdminButton>
            <AdminButton onClick={handleSave} loading={isSaving}>{editing ? 'Save changes' : 'Create event'}</AdminButton>
          </>
        }
      >
              {TEXT_FIELDS.map(f => (
                <div key={f.key}>
                  <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>{f.label}</label>
                  <input type="text" value={form[f.key] as string}
                    onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                    placeholder={f.placeholder}
                    className={`w-full px-4 py-3 border rounded-lg text-sm outline-none ${t.modalInput}`} />
                </div>
              ))}

              <ImageUpload purpose="events" value={form.imageUrl || ''} onChange={url => setForm(p => ({ ...p, imageUrl: url ?? undefined }))} label="Event Image" />

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Start Date</label>
                  <input type="datetime-local" value={form.startDate}
                    onChange={e => setForm(p => ({ ...p, startDate: e.target.value }))}
                    className={`w-full px-4 py-3 border rounded-lg text-sm outline-none ${t.modalInput}`} />
                </div>
                <div>
                  <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>End Date</label>
                  <input type="datetime-local" value={form.endDate}
                    onChange={e => setForm(p => ({ ...p, endDate: e.target.value }))}
                    className={`w-full px-4 py-3 border rounded-lg text-sm outline-none ${t.modalInput}`} />
                </div>
              </div>

              <div>
                <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Description</label>
                <textarea rows={3} value={form.description}
                  onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                  placeholder="Event description..."
                  className={`w-full px-4 py-3 border rounded-lg text-sm outline-none resize-none ${t.modalInput}`} />
              </div>

              <div>
                <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Module</label>
                <select value={form.module} onChange={e => setForm(p => ({ ...p, module: e.target.value }))}
                  className={`w-full px-4 py-3 border rounded-lg text-sm outline-none appearance-none ${t.modalInput}`}>
                  {MODULES.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>

              <div>
                <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Ministry (optional)</label>
                <select value={form.ministryId ?? ''} onChange={e => setForm(p => ({ ...p, ministryId: e.target.value ? Number(e.target.value) : null }))}
                  className={`w-full px-4 py-3 border rounded-lg text-sm outline-none appearance-none ${t.modalInput}`}>
                  <option value="">— No ministry (general event) —</option>
                  {ministries.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
                <p className={`text-xs mt-1 ${t.label}`}>Link this event to a ministry so it appears on that ministry's page.</p>
              </div>

              <Switch checked={form.acceptsRegistrations} onToggle={() => setForm(p => ({ ...p, acceptsRegistrations: !p.acceptsRegistrations }))}>Accepts registrations</Switch>

              <Switch checked={form.acceptsDonations} onToggle={() => setForm(p => ({ ...p, acceptsDonations: !p.acceptsDonations }))}>Accepts donations</Switch>

              {!!form.acceptsDonations && (
                  <input type="text" value={form.donationLabel}
                  onChange={e => setForm(p => ({ ...p, donationLabel: e.target.value }))}
                  placeholder="Donation button label (optional)"
                  className={`w-full px-4 py-3 border rounded-lg text-sm outline-none ${t.modalInput}`} />
                )}

              <div className={`rounded-lg border p-4 space-y-4 ${t.border}`}>
                <div className={'bg-canvas -m-4 mb-0 p-4 rounded-t-xl'}>
                  <p className={`text-xs font-bold   ${t.label}`}>Conference Details</p>
                  <p className={`text-xs mt-1 ${t.subtext}`}>Shown in the home hero when “Show in the home hero” is on.</p>
                </div>

                <div>
                  <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Conference Theme</label>
                  <input type="text" value={form.conferenceTheme}
                    onChange={e => setForm(p => ({ ...p, conferenceTheme: e.target.value }))}
                    placeholder="e.g. The Wealth of the Nations"
                    className={`w-full px-4 py-3 border rounded-lg text-sm outline-none ${t.modalInput}`} />
                </div>

                <div>
                  <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Anchor Scripture</label>
                  <textarea rows={3} value={form.anchorScripture}
                    onChange={e => setForm(p => ({ ...p, anchorScripture: e.target.value }))}
                    placeholder="The anchor scripture text..."
                    className={`w-full px-4 py-3 border rounded-lg text-sm outline-none resize-none ${t.modalInput}`} />
                </div>

                <div>
                  <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>Scripture Reference</label>
                  <input type="text" value={form.anchorScriptureReference}
                    onChange={e => setForm(p => ({ ...p, anchorScriptureReference: e.target.value }))}
                    placeholder="e.g. Isaiah 60:5"
                    className={`w-full px-4 py-3 border rounded-lg text-sm outline-none ${t.modalInput}`} />
                </div>

                {!!(form.conferenceTheme || form.anchorScripture) && (
                  <div className="rounded-lg bg-night p-4 text-on-night">
                    <p className="text-xs font-bold text-gold mb-2">Banner preview</p>
                    {!!form.conferenceTheme && <p className="text-sm mb-1">Theme: {form.conferenceTheme}</p>}
                    {!!form.anchorScripture && (
                      <blockquote className="border-l-2 border-gold pl-3">
                        <p className="text-xs text-on-night-muted line-clamp-3">&ldquo;{form.anchorScripture}&rdquo;</p>
                        {!!form.anchorScriptureReference && (
                          <cite className="not-italic block mt-1 text-xs font-bold text-gold">
                            {form.anchorScriptureReference}
                          </cite>
                        )}
                      </blockquote>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <Switch checked={!!form.isFeaturedOnHome} onToggle={() => setForm(p => ({ ...p, isFeaturedOnHome: !p.isFeaturedOnHome }))}><Star className="w-4 h-4 text-warning" /> Show in the home hero</Switch>
                <p className={`text-xs pl-14 ${t.label}`}>On: appears in the big hero at the top of the home page until the event ends. Off: stays out of the hero but still shows in the home page events list and on the Events page.</p>
              </div>

              <NotifyMembersSwitch
                checked={!!form.notifyMembers}
                onToggle={() => setForm(p => ({ ...p, notifyMembers: !p.notifyMembers }))}
                note="Not for cancelled or past events."
              />

              {!!editing && (
                <Switch checked={isCancelledForm} onToggle={() => setIsCancelledForm(v => !v)} tone="danger"><Ban className="w-4 h-4 text-danger" /> Mark as cancelled</Switch>
              )}
      </AdminDialog>

      {!!registrationsFor && (
        <EventRegistrationsDrawer event={registrationsFor} onClose={() => setRegistrationsFor(null)} />
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete this event?"
        message={<>“{deleteTarget?.title}” will move to Recently deleted, where you can restore it.</>}
        busy={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminPage>
  );
};

export default AdminEvents;