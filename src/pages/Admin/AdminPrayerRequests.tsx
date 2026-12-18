import { useState, useEffect, useCallback } from 'react';
import { HandHeart, Check, Clock, Trash2 } from 'lucide-react';
import { prayerApi } from '../../api/prayerApi';
import type { PrayerRequestDto } from '../../types';
import toast from 'react-hot-toast';
import { formatDate } from '../../utils/dates';
import { getErrorMessage } from '../../utils/apiError';
import {
  AdminButton, AdminDrawer, AdminEmpty, AdminHeader, AdminList, AdminListItem, AdminListSkeleton, AdminPage, AdminPager,
  AdminToolbar, ConfirmDialog, DetailField, DetailText, FilterChips, StatusTag,
} from '../../components/admin/AdminUI';

const AdminPrayerRequests = () => {

  const [requests, setRequests]             = useState<PrayerRequestDto[]>([]);
  const [totalCount, setTotalCount]         = useState(0);
  const [isLoading, setIsLoading]           = useState(true);
  const [search, setSearch]                 = useState('');
  const [filterAttended, setFilterAttended] =
    useState<'all' | 'pending' | 'attended'>('all');
  const [pageNumber, setPageNumber]         = useState(1);
  const [selected, setSelected]             = useState<PrayerRequestDto | null>(null);
  const [isUpdating, setIsUpdating]         = useState(false);
  const [deleteTarget, setDeleteTarget]     = useState<PrayerRequestDto | null>(null);
  const [isDeleting, setIsDeleting]         = useState(false);
  const pageSize = 10;

  const fetchRequests = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await prayerApi.getAll({
        name: search || undefined,
        isAttendedTo:
          filterAttended === 'all'
            ? undefined
            : filterAttended === 'attended',
        pageNumber,
        pageSize,
      });
      if (res.data.isSuccess && res.data.data) {
        setRequests(res.data.data.items);
        setTotalCount(res.data.data.totalCount);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load prayer requests'));
    } finally {
      setIsLoading(false);
    }
  }, [search, filterAttended, pageNumber]);

  useEffect(() => { fetchRequests(); }, [fetchRequests]);
  useEffect(() => { setPageNumber(1); }, [search, filterAttended]);

  const markAttended = async (id: number, attended: boolean) => {
    setIsUpdating(true);
    try {
      const res = await prayerApi.markAsAttended(id, attended);
      if (res.data.isSuccess && res.data.data) {
        const updated = res.data.data;
        setRequests(prev => prev.map(r => r.id === id ? updated : r));
        if (selected?.id === id) setSelected(updated);
        toast.success(attended ? 'Marked as attended' : 'Marked as pending');
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update'));
    } finally {
      setIsUpdating(false);
    }
  };

  const handleHardDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await prayerApi.hardDelete(deleteTarget.id);
      setRequests(prev => prev.filter(r => r.id !== deleteTarget.id));
      setTotalCount(n => n - 1);
      if (selected?.id === deleteTarget.id) setSelected(null);
      setDeleteTarget(null);
      toast.success('Prayer request permanently deleted');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete'));
    } finally {
      setIsDeleting(false);
    }
  };

  const totalPages = Math.ceil(totalCount / pageSize);

  const when = (iso: string, long = false) =>
    formatDate(iso, 'en-US', long ? { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' } : { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <AdminPage>
      <AdminHeader
        title="Prayer requests"
        count={`${totalCount} ${totalCount === 1 ? 'request' : 'requests'}`}
        description="Confidential: only the prayer team should read these."
        onRefresh={fetchRequests}
        refreshing={isLoading}
      />

      <AdminToolbar search={{ value: search, onChange: setSearch, placeholder: 'Search by name' }}>
        <FilterChips
          label="Show"
          value={filterAttended}
          onChange={setFilterAttended}
          options={[{ value: 'all', label: 'All' }, { value: 'pending', label: 'Waiting' }, { value: 'attended', label: 'Prayed for' }]}
        />
      </AdminToolbar>

      {isLoading ? (
        <AdminListSkeleton />
      ) : requests.length === 0 ? (
        <AdminEmpty icon={HandHeart} title="No prayer requests" hint={search || filterAttended !== 'all' ? 'Try a different search or filter.' : 'New requests from the website appear here.'} />
      ) : (
        <AdminList>
          {requests.map((r) => (
            <AdminListItem
              key={r.id}
              onOpen={() => setSelected(r)}
              selected={selected?.id === r.id}
              className={!r.isAttendedTo ? 'border-l-4 border-l-warning' : undefined}
              title={r.name}
              tags={
                <>
                  <StatusTag tone={r.isAttendedTo ? 'success' : 'warning'}>{r.isAttendedTo ? 'Prayed for' : 'Waiting'}</StatusTag>
                  {!!r.topic && <StatusTag>{r.topic}</StatusTag>}
                </>
              }
              meta={[<><Clock aria-hidden="true" />{when(r.createdAt)}</>]}
            >
              <p className="mt-2 line-clamp-2 text-[0.9375rem] text-body">{r.content}</p>
            </AdminListItem>
          ))}
        </AdminList>
      )}

      <AdminPager page={pageNumber} totalPages={totalPages} onChange={setPageNumber} />

      <AdminDrawer
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.name ?? ''}
        subtitle={
          !!selected && (
            <>
              <StatusTag tone={selected.isAttendedTo ? 'success' : 'warning'}>{selected.isAttendedTo ? 'Prayed for' : 'Waiting'}</StatusTag>
              <span>{when(selected.createdAt, true)}</span>
            </>
          )
        }
        footer={
          !!selected && (
            selected.isAttendedTo ? (
              <>
                <AdminButton variant="secondary" onClick={() => markAttended(selected.id, false)} loading={isUpdating}>Mark as waiting</AdminButton>
                <AdminButton variant="ghost" onClick={() => setDeleteTarget(selected)} className="text-danger hover:bg-danger-tint hover:text-danger sm:ml-auto">
                  <Trash2 className="size-4" aria-hidden="true" /> Delete permanently
                </AdminButton>
              </>
            ) : (
              <AdminButton onClick={() => markAttended(selected.id, true)} loading={isUpdating}>
                <Check className="size-4" aria-hidden="true" /> Mark as prayed for
              </AdminButton>
            )
          )
        }
      >
        {!!selected && (
          <>
            {!!selected.topic && <DetailField label="Topic">{selected.topic}</DetailField>}
            <DetailText label="Prayer request">{selected.content}</DetailText>
            <div className="grid gap-3 sm:grid-cols-2">
              {!!selected.email && (
                <DetailField label="Email"><a href={`mailto:${selected.email}`} className="text-plum underline-offset-2 hover:underline">{selected.email}</a></DetailField>
              )}
              {!!selected.phoneNumber && (
                <DetailField label="Phone"><a href={`tel:${selected.phoneNumber}`} className="text-plum underline-offset-2 hover:underline">{selected.phoneNumber}</a></DetailField>
              )}
              {!!selected.preferredContact && <DetailField label="Prefers to be contacted by">{selected.preferredContact}</DetailField>}
            </div>
            {!!selected.attachment && (
              <DetailField label="Attachment">
                <a href={selected.attachment} target="_blank" rel="noopener noreferrer" className="text-plum underline-offset-2 hover:underline">Open the attached file</a>
              </DetailField>
            )}
          </>
        )}
      </AdminDrawer>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete permanently?"
        message={<>The prayer request from <strong>{deleteTarget?.name}</strong> will be removed for good. This cannot be undone. Only requests already prayed for can be deleted.</>}
        confirmLabel="Delete forever"
        busy={isDeleting}
        onConfirm={handleHardDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminPage>
  );
};

export default AdminPrayerRequests;
