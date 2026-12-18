import { useState, useEffect, useCallback } from 'react';
import { Heart, Check, UserCheck, Clock } from 'lucide-react';
import { counsellingApi } from '../../api/counsellingApi';
import type { CounsellingResponseDto } from '../../types';
import type { CounsellingStatus } from '../../enums';
import toast from 'react-hot-toast';
import { formatDate as lagosFormatDate } from '../../utils/dates';
import { getErrorMessage } from '../../utils/apiError';
import {
  AdminButton, AdminDialog, AdminDrawer, AdminEmpty, AdminHeader, AdminList, AdminListItem, AdminListSkeleton, AdminPage,
  AdminPager, AdminToolbar, DetailField, DetailText, FilterSelect, StatusTag,
} from '../../components/admin/AdminUI';

const STATUS_OPTIONS: { value: CounsellingStatus | ''; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'New', label: 'New' },
  { value: 'Assigned', label: 'Assigned' },
  { value: 'InProgress', label: 'In Progress' },
  { value: 'Completed', label: 'Completed' },
  { value: 'Closed', label: 'Closed' },
];

const AdminCounselling = () => {

  const [requests, setRequests]         = useState<CounsellingResponseDto[]>([]);
  const [totalCount, setTotalCount]     = useState(0);
  const [isLoading, setIsLoading]       = useState(true);
  const [search, setSearch]             = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [pageNumber, setPageNumber]     = useState(1);
  // On mobile we show either the list OR the detail — not both side-by-side
  const [selected, setSelected]         = useState<CounsellingResponseDto | null>(null);
  const pageSize = 10;

  const [showAssign, setShowAssign]         = useState(false);
  const [assignForm, setAssignForm]         = useState({ assignedTo: '', assignedToEmail: '' });
  const [isAssigning, setIsAssigning]       = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const fetchRequests = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await counsellingApi.adminGetAll({
        fullName:   search || undefined,
        status:     filterStatus ? filterStatus as CounsellingStatus : undefined,
        pageNumber,
        pageSize,
      });
      if (res.data.isSuccess && res.data.data) {
        setRequests(res.data.data.items);
        setTotalCount(res.data.data.totalCount);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load counselling requests'));
    } finally {
      setIsLoading(false);
    }
  }, [search, filterStatus, pageNumber]);

  useEffect(() => { fetchRequests(); }, [fetchRequests]);
  useEffect(() => { setPageNumber(1); }, [search, filterStatus]);

  const handleAssign = async () => {
    if (!selected) return;
    if (!assignForm.assignedTo.trim() || !assignForm.assignedToEmail.trim()) {
      toast.error('Please fill in all assignment fields');
      return;
    }
    setIsAssigning(true);
    try {
      const res = await counsellingApi.assign(selected.id, assignForm);
      if (res.data.isSuccess && res.data.data) {
        const updated = res.data.data;
        setRequests(prev => prev.map(r => r.id === selected.id ? updated : r));
        setSelected(updated);
        setShowAssign(false);
        setAssignForm({ assignedTo: '', assignedToEmail: '' });
        toast.success('Counsellor assigned and notified by email');
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to assign counsellor'));
    } finally {
      setIsAssigning(false);
    }
  };

  const handleStatusUpdate = async (status: CounsellingStatus) => {
    if (!selected) return;
    setIsUpdatingStatus(true);
    try {
      const res = await counsellingApi.updateStatus(selected.id, status);
      if (res.data.isSuccess && res.data.data) {
        const updated = res.data.data;
        setRequests(prev => prev.map(r => r.id === selected.id ? updated : r));
        setSelected(updated);
        toast.success('Status updated');
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update status'));
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const totalPages = Math.ceil(totalCount / pageSize);

  const formatDate = (d: string) =>
    lagosFormatDate(d, 'en-US', {
      month: 'short', day: 'numeric', year: 'numeric'
    });

  const STATUS_LABEL: Record<string, string> = { New: 'New', Assigned: 'Assigned', InProgress: 'In progress', Completed: 'Completed', Closed: 'Closed' };
  const STATUS_TONE: Record<string, 'accent' | 'warning' | 'success' | 'neutral'> = { New: 'accent', Assigned: 'warning', InProgress: 'accent', Completed: 'success', Closed: 'neutral' };
  const tag = (s: string) => <StatusTag tone={STATUS_TONE[s] ?? 'neutral'}>{STATUS_LABEL[s] ?? s}</StatusTag>;
  const openAssign = (r: CounsellingResponseDto) => {
    setAssignForm({ assignedTo: r.assignedTo ?? '', assignedToEmail: r.assignedToEmail ?? '' });
    setShowAssign(true);
  };

  return (
    <AdminPage>
      <AdminHeader
        title="Counselling"
        count={`${totalCount} ${totalCount === 1 ? 'request' : 'requests'}`}
        description="Confidential. Assign each request to a pastor, who is emailed the details."
        onRefresh={fetchRequests}
        refreshing={isLoading}
      />

      <AdminToolbar search={{ value: search, onChange: setSearch, placeholder: 'Search by name' }}>
        <FilterSelect label="Status" value={filterStatus} onChange={setFilterStatus}
          options={STATUS_OPTIONS.map((s) => ({ value: s.value, label: s.value ? STATUS_LABEL[s.value] ?? s.label : 'All statuses' }))}
          className="col-span-2 sm:w-56" />
      </AdminToolbar>

      {isLoading ? (
        <AdminListSkeleton />
      ) : requests.length === 0 ? (
        <AdminEmpty icon={Heart} title="No counselling requests" hint={search || filterStatus ? 'Try a different search or filter.' : 'Requests from the website appear here.'} />
      ) : (
        <AdminList>
          {requests.map((r) => (
            <AdminListItem
              key={r.id}
              onOpen={() => setSelected(r)}
              selected={selected?.id === r.id}
              className={r.status === 'New' ? 'border-l-4 border-l-plum' : undefined}
              title={r.fullName}
              tags={<>{tag(r.status)}{!!r.topic && <StatusTag>{r.topic}</StatusTag>}</>}
              meta={[
                <><Clock aria-hidden="true" />{formatDate(r.createdAt)}</>,
                r.assignedTo ? <><UserCheck aria-hidden="true" />{r.assignedTo}</> : 'Not assigned yet',
              ]}
            >
              <p className="mt-2 line-clamp-2 text-[0.9375rem] text-body">{r.message}</p>
            </AdminListItem>
          ))}
        </AdminList>
      )}

      <AdminPager page={pageNumber} totalPages={totalPages} onChange={setPageNumber} />

      <AdminDrawer
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.fullName ?? ''}
        subtitle={!!selected && <>{tag(selected.status)}<span>{formatDate(selected.createdAt)}</span></>}
        footer={
          !!selected && (
            <AdminButton onClick={() => openAssign(selected)}>
              <UserCheck className="size-4" aria-hidden="true" />
              {selected.assignedTo ? 'Assign to someone else' : 'Assign to a pastor'}
            </AdminButton>
          )
        }
      >
        {!!selected && (
          <>
            <DetailField label="Topic">{selected.topic}</DetailField>
            <DetailText label="Message">{selected.message}</DetailText>
            <div className="grid gap-3 sm:grid-cols-2">
              <DetailField label="Email"><a href={`mailto:${selected.email}`} className="text-plum underline-offset-2 hover:underline">{selected.email}</a></DetailField>
              {!!selected.phoneNumber && (
                <DetailField label="Phone"><a href={`tel:${selected.phoneNumber}`} className="text-plum underline-offset-2 hover:underline">{selected.phoneNumber}</a></DetailField>
              )}
              <DetailField label="Prefers to be contacted by">{selected.preferredContact}</DetailField>
              <DetailField label="Assigned to">
                {selected.assignedTo ? <>{selected.assignedTo}{!!selected.assignedToEmail && <span className="block text-[0.9375rem] text-muted">{selected.assignedToEmail}</span>}</> : <span className="text-muted">Not assigned yet</span>}
              </DetailField>
            </div>
            <div className="rounded-lg border border-line bg-surface px-4 py-4">
              <p className="text-sm font-semibold text-muted">Update the status</p>
              <div role="group" aria-label="Status" className="mt-3 flex flex-wrap gap-2">
                {(['InProgress', 'Completed', 'Closed'] as const).map((s) => {
                  const on = selected.status === s;
                  return (
                    <button key={s} type="button" aria-pressed={on} onClick={() => handleStatusUpdate(s)} disabled={isUpdatingStatus || on}
                      className={`inline-flex min-h-11 items-center rounded-full border px-4 text-[0.9375rem] font-semibold transition-colors disabled:cursor-default ${on ? 'border-plum bg-plum text-on-accent' : 'border-line bg-surface text-body hover:border-plum hover:text-plum disabled:opacity-50'}`}>
                      {STATUS_LABEL[s]}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </AdminDrawer>

      <AdminDialog
        open={showAssign}
        onClose={() => setShowAssign(false)}
        title="Assign to a pastor"
        footer={
          <>
            <AdminButton variant="secondary" onClick={() => setShowAssign(false)}>Cancel</AdminButton>
            <AdminButton onClick={handleAssign} loading={isAssigning}><Check className="size-4" aria-hidden="true" />Assign and email them</AdminButton>
          </>
        }
      >
        <div>
          <label htmlFor="assign-name" className="mb-1.5 block font-semibold text-ink">Pastor or counsellor’s name</label>
          <input id="assign-name" type="text" value={assignForm.assignedTo}
            onChange={(e) => setAssignForm((p) => ({ ...p, assignedTo: e.target.value }))}
            placeholder="e.g. Pastor John Doe"
            className="min-h-11 w-full rounded-lg border border-control bg-surface px-4 py-3 text-ink outline-none focus:border-plum focus:ring-2 focus:ring-plum/20" />
        </div>
        <div>
          <label htmlFor="assign-email" className="mb-1.5 block font-semibold text-ink">Their email</label>
          <input id="assign-email" type="email" value={assignForm.assignedToEmail}
            onChange={(e) => setAssignForm((p) => ({ ...p, assignedToEmail: e.target.value }))}
            placeholder="pastor@example.org"
            className="min-h-11 w-full rounded-lg border border-control bg-surface px-4 py-3 text-ink outline-none focus:border-plum focus:ring-2 focus:ring-plum/20" />
        </div>
        <p className="text-[0.9375rem] text-muted">They will receive an email with the full details of this request.</p>
      </AdminDialog>
    </AdminPage>
  );
};

export default AdminCounselling;
