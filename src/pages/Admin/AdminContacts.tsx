import React, { useState, useEffect, useCallback } from 'react';
import { Mail, Trash2, ChevronRight, Clock, Inbox } from 'lucide-react';
import { contactApi } from '../../api/contactApi';
import type { ContactDto } from '../../types';
import type { ContactMessageStatus, ContactMessageType } from '../../enums';
import toast from 'react-hot-toast';
import { formatDate as lagosFormatDate, formatTime as lagosFormatTime } from '../../utils/dates';
import { getErrorMessage } from '../../utils/apiError';
import { Archive } from 'lucide-react';
import {
  AdminButton, AdminDrawer, AdminEmpty, AdminHeader, AdminList, AdminListItem, AdminListSkeleton, AdminPage, AdminPager,
  AdminToolbar, ConfirmDialog, DetailField, DetailText, FilterSelect, StatusTag,
} from '../../components/admin/AdminUI';

const STATUS_OPTIONS = [
  { label: 'All Statuses', value: '' },
  { label: 'New',          value: 'New' },
  { label: 'Read',         value: 'Read' },
  { label: 'Responded',    value: 'Responded' },
  { label: 'Closed',       value: 'Closed' },
];

const TYPE_OPTIONS = [
  { label: 'All Types',    value: '' },
  { label: 'General',      value: 'General' },
  { label: 'Join Request', value: 'JoinRequest' },
  { label: 'Counselling',  value: 'Counselling' },
  { label: 'Feedback',     value: 'Feedback' },
];

const NEXT_STATUS: Record<string, { label: string; value: ContactMessageStatus }> = {
  New:       { label: 'Mark as Read',      value: 'Read' },
  Read:      { label: 'Mark as Responded', value: 'Responded' },
  Responded: { label: 'Mark as Closed',    value: 'Closed' },
  Closed:    { label: 'Re-open',           value: 'New' },
};

const formatDate = (iso: string) =>
  lagosFormatDate(iso, 'en-US', { year: 'numeric', month: 'short', day: 'numeric' });
const formatTime = (iso: string) =>
  lagosFormatTime(iso, 'en-US', { hour: '2-digit', minute: '2-digit' });

const AdminContacts: React.FC = () => {

  const [contacts, setContacts]         = useState<ContactDto[]>([]);
  const [totalCount, setTotalCount]     = useState(0);
  const [isLoading, setIsLoading]       = useState(true);
  const [search, setSearch]             = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterType, setFilterType]     = useState('');
  const [pageNumber, setPageNumber]     = useState(1);
  const pageSize = 10;
  const [selected, setSelected]         = useState<ContactDto | null>(null);
  const [isUpdating, setIsUpdating]     = useState(false);
  const [isDeleting, setIsDeleting]     = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const fetchContacts = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await contactApi.getAll({
        fullName: search || undefined,
        status: filterStatus ? filterStatus as ContactMessageStatus : undefined,
        type: filterType ? filterType as ContactMessageType : undefined,
        pageNumber,
        pageSize,
        sortBy: 'createdat',
        isDescending: true,
      });

      if (res.data.isSuccess && res.data.data) {
        const items = filterStatus === '4'
          ? res.data.data.items
          : res.data.data.items.filter(c => c.status !== 'Closed');

        setContacts(items);
        setTotalCount(res.data.data.totalCount);
      }
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to load messages')); }
    finally { setIsLoading(false); }
  }, [search, filterStatus, filterType, pageNumber]);

  useEffect(() => { fetchContacts(); }, [fetchContacts]);
  useEffect(() => { setPageNumber(1); }, [search, filterStatus, filterType]);

  const openDetail = async (contact: ContactDto) => {
    setSelected(contact);
    if (contact.status === 'New') {
      try {
        const res = await contactApi.updateStatus(contact.id, { status: 'Read' });
        if (res.data.isSuccess && res.data.data) {
          const updated = res.data.data;
          setContacts(prev => prev.map(c => c.id === updated.id ? updated : c));
          setSelected(updated);
        }
      } catch { /* silent */ }
    }
  };

  const advanceStatus = async () => {
    if (!selected) return;
    const next = NEXT_STATUS[selected.status];
    if (!next) return;
    setIsUpdating(true);
    try {
      const res = await contactApi.updateStatus(selected.id, { status: next.value });
      if (res.data.isSuccess && res.data.data) {
        const updated = res.data.data;
        setContacts(prev => prev.map(c => c.id === updated.id ? updated : c));
        setSelected(updated);
        toast.success(`Status updated to ${updated.status}`);
      }
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to update status')); }
    finally { setIsUpdating(false); }
  };

  const handleDelete = async () => {
    if (!selected) return;
    setIsDeleting(true);
    try {
      await contactApi.delete(selected.id);
      setContacts(prev => prev.filter(c => c.id !== selected.id));
      setTotalCount(n => n - 1);
      setSelected(null);
      setShowDeleteConfirm(false);
      toast.success('Message deleted');
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to delete message')); }
    finally { setIsDeleting(false); }
  };

  const totalPages = Math.ceil(totalCount / pageSize);

  const archive = filterStatus === '4';
  const TYPE_LABEL: Record<string, string> = { General: 'General', JoinRequest: 'Wants to join', Counselling: 'Counselling', Feedback: 'Feedback' };
  const STATUS_TONE: Record<string, 'accent' | 'success' | 'neutral'> = { New: 'accent', Read: 'neutral', Responded: 'success', Closed: 'neutral' };

  return (
    <AdminPage>
      <AdminHeader
        title={archive ? 'Messages: archive' : 'Messages'}
        count={`${totalCount} ${totalCount === 1 ? 'message' : 'messages'}`}
        description={archive ? 'Closed messages.' : 'From the website’s contact form.'}
        onRefresh={fetchContacts}
        refreshing={isLoading}
        actions={
          archive
            ? <AdminButton variant="secondary" onClick={() => setFilterStatus('')}><Inbox className="size-4" aria-hidden="true" />Back to inbox</AdminButton>
            : <AdminButton variant="secondary" onClick={() => setFilterStatus('4')}><Archive className="size-4" aria-hidden="true" />View archive</AdminButton>
        }
      />

      <AdminToolbar search={{ value: search, onChange: setSearch, placeholder: 'Search by name or email' }}>
        {!archive && (
          <FilterSelect label="Status" value={filterStatus} onChange={setFilterStatus}
            options={STATUS_OPTIONS.filter((o) => o.value !== 'Closed').map((o) => ({ value: o.value, label: o.value ? o.label : 'All statuses' }))} />
        )}
        <FilterSelect label="Type" value={filterType} onChange={setFilterType}
          options={TYPE_OPTIONS.map((o) => ({ value: o.value, label: o.value ? TYPE_LABEL[o.value] ?? o.label : 'All types' }))} className={archive ? 'col-span-2' : undefined} />
      </AdminToolbar>

      {isLoading ? (
        <AdminListSkeleton />
      ) : contacts.length === 0 ? (
        <AdminEmpty icon={Inbox} title={archive ? 'The archive is empty' : 'No messages'} hint={search || filterType || (filterStatus && !archive) ? 'Try a different search or filter.' : archive ? undefined : 'New messages from the contact form appear here.'} />
      ) : (
        <AdminList>
          {contacts.map((contact) => (
            <AdminListItem
              key={contact.id}
              onOpen={() => openDetail(contact)}
              selected={selected?.id === contact.id}
              className={contact.status === 'New' ? 'border-l-4 border-l-plum' : undefined}
              title={<>{contact.fullName}{contact.status === 'New' && <span className="sr-only"> (new)</span>}</>}
              tags={
                <>
                  <StatusTag tone={STATUS_TONE[contact.status] ?? 'neutral'}>{contact.status}</StatusTag>
                  <StatusTag>{TYPE_LABEL[contact.type] ?? contact.type}</StatusTag>
                </>
              }
              meta={[<span className="break-all">{contact.email}</span>, <><Clock aria-hidden="true" />{formatDate(contact.createdAt)}, {formatTime(contact.createdAt)}</>]}
            >
              <p className="mt-2 line-clamp-2 text-[0.9375rem] text-body">{contact.message}</p>
            </AdminListItem>
          ))}
        </AdminList>
      )}

      <AdminPager page={pageNumber} totalPages={totalPages} onChange={setPageNumber} />

      <AdminDrawer
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.fullName ?? ''}
        subtitle={
          !!selected && (
            <>
              <StatusTag tone={STATUS_TONE[selected.status] ?? 'neutral'}>{selected.status}</StatusTag>
              <StatusTag>{TYPE_LABEL[selected.type] ?? selected.type}</StatusTag>
              <span className="inline-flex items-center gap-1"><Clock className="size-4" aria-hidden="true" />{formatDate(selected.createdAt)}, {formatTime(selected.createdAt)}</span>
            </>
          )
        }
        footer={
          !!selected && (
            <>
              {!!NEXT_STATUS[selected.status] && (
                <AdminButton onClick={advanceStatus} loading={isUpdating}>{NEXT_STATUS[selected.status].label}</AdminButton>
              )}
              <a href={`mailto:${selected.email}?subject=Re: Your message to Global Flame Ministry`}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line-strong bg-surface px-4 text-[0.9375rem] font-semibold text-ink hover:border-plum hover:text-plum">
                <Mail className="size-4" aria-hidden="true" /> Reply by email
              </a>
              <AdminButton variant="ghost" onClick={() => setShowDeleteConfirm(true)} className="text-danger hover:bg-danger-tint hover:text-danger sm:ml-auto">
                <Trash2 className="size-4" aria-hidden="true" /> Delete
              </AdminButton>
            </>
          )
        }
      >
        {!!selected && (
          <>
            <DetailText label="Message">{selected.message}</DetailText>
            <div className="grid gap-3 sm:grid-cols-2">
              <DetailField label="Email"><a href={`mailto:${selected.email}`} className="text-plum underline-offset-2 hover:underline">{selected.email}</a></DetailField>
              <DetailField label="Phone">
                {selected.phoneNumber ? <a href={`tel:${selected.phoneNumber}`} className="text-plum underline-offset-2 hover:underline">{selected.phoneNumber}</a> : <span className="text-muted">Not given</span>}
              </DetailField>
            </div>
            <div className="rounded-lg border border-line bg-surface px-4 py-4">
              <p className="text-sm font-semibold text-muted">Progress</p>
              <ol className="mt-3 flex flex-wrap items-center gap-2">
                {['New', 'Read', 'Responded', 'Closed'].map((s, i, arr) => (
                  <li key={s} className="flex items-center gap-2">
                    <span className={`rounded-full px-3 py-1.5 text-sm font-semibold ${selected.status === s ? 'bg-plum text-on-accent' : 'bg-subtle text-muted'}`} aria-current={selected.status === s ? 'step' : undefined}>{s}</span>
                    {i < arr.length - 1 && <ChevronRight className="size-4 text-muted" aria-hidden="true" />}
                  </li>
                ))}
              </ol>
            </div>
          </>
        )}
      </AdminDrawer>

      <ConfirmDialog
        open={!!(showDeleteConfirm && selected)}
        title="Delete this message?"
        message={<>From <strong>{selected?.fullName}</strong>. It will move to Recently deleted, where you can restore it.</>}
        busy={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </AdminPage>
  );
};

export default AdminContacts;
