import { useState, useEffect, useCallback } from 'react';
import { Star, Check, Trash2, Clock } from 'lucide-react';
import { testimonyApi } from '../../api/testimonyApi';
import type { TestimonyDto } from '../../types';
import type { TestimonyStatus } from '../../enums';
import toast from 'react-hot-toast';
import { formatDate } from '../../utils/dates';
import { getErrorMessage } from '../../utils/apiError';
import {
  AdminButton, AdminDrawer, AdminEmpty, AdminHeader, AdminList, AdminListItem, AdminListSkeleton, AdminPage, AdminPager,
  AdminToolbar, ConfirmDialog, DetailField, DetailText, FilterChips, StatusTag,
} from '../../components/admin/AdminUI';

const AdminTestimonies = () => {

  const [testimonies, setTestimonies]     = useState<TestimonyDto[]>([]);
  const [totalCount, setTotalCount]       = useState(0);
  const [isLoading, setIsLoading]         = useState(true);
  const [search, setSearch]               = useState('');
  const [filterStatus, setFilterStatus]   = useState<'all' | 'Pending' | 'Approved' | 'Rejected'>('all');
  const [pageNumber, setPageNumber]       = useState(1);
  const [selected, setSelected]           = useState<TestimonyDto | null>(null);
  const [isUpdating, setIsUpdating]       = useState(false);
  const [deleteTarget, setDeleteTarget]   = useState<TestimonyDto | null>(null);
  const [isDeleting, setIsDeleting]       = useState(false);
  const pageSize = 10;


  const fetchTestimonies = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await testimonyApi.getAll({
        fullName: search || undefined,
        status: filterStatus !== 'all' ? filterStatus as TestimonyStatus : undefined,
        pageNumber, pageSize,
      });
      if (res.data.isSuccess && res.data.data) {
        setTestimonies(res.data.data.items);
        setTotalCount(res.data.data.totalCount);
      }
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to load testimonies')); }
    finally { setIsLoading(false); }
  }, [search, filterStatus, pageNumber]);

  useEffect(() => { fetchTestimonies(); }, [fetchTestimonies]);
  useEffect(() => { setPageNumber(1); }, [search, filterStatus]);

  const updateStatus = async (id: number, status: TestimonyStatus) => {
    setIsUpdating(true);
    try {
      const res = await testimonyApi.updateStatus(id, status);
      if (res.data.isSuccess && res.data.data) {
        const updated = res.data.data;
        setTestimonies(prev => prev.map(tt => tt.id === id ? updated : tt));
        if (selected?.id === id) setSelected(updated);
        toast.success('Status updated');
      }
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to update')); }
    finally { setIsUpdating(false); }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await testimonyApi.delete(deleteTarget.id);
      setTestimonies(prev => prev.filter(tt => tt.id !== deleteTarget.id));
      setTotalCount(c => c - 1);
      if (selected?.id === deleteTarget.id) setSelected(null);
      setDeleteTarget(null);
      toast.success('Deleted');
    } catch (err) { toast.error(getErrorMessage(err, 'Failed to delete')); }
    finally { setIsDeleting(false); }
  };

  const totalPages = Math.ceil(totalCount / pageSize);

  const who = (tt: TestimonyDto) => tt.fullName?.trim() || tt.name?.trim() || 'Anonymous';
  const TONE: Record<string, 'success' | 'warning' | 'danger'> = { Approved: 'success', Pending: 'warning', Rejected: 'danger' };
  const LABEL: Record<string, string> = { Approved: 'On the website', Pending: 'Waiting for review', Rejected: 'Not shown' };
  const when = (iso: string) => formatDate(iso, 'en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <AdminPage>
      <AdminHeader
        title="Testimonies"
        count={`${totalCount} ${totalCount === 1 ? 'testimony' : 'testimonies'}`}
        description="Approve a testimony to show it on the website. The person is emailed when it goes live."
        onRefresh={fetchTestimonies}
        refreshing={isLoading}
      />

      <AdminToolbar search={{ value: search, onChange: setSearch, placeholder: 'Search by name' }}>
        <FilterChips
          label="Show"
          value={filterStatus}
          onChange={setFilterStatus}
          options={[{ value: 'all', label: 'All' }, { value: 'Pending', label: 'Waiting' }, { value: 'Approved', label: 'Approved' }, { value: 'Rejected', label: 'Rejected' }]}
        />
      </AdminToolbar>

      {isLoading ? (
        <AdminListSkeleton />
      ) : testimonies.length === 0 ? (
        <AdminEmpty icon={Star} title="No testimonies" hint={search || filterStatus !== 'all' ? 'Try a different search or filter.' : 'Testimonies shared on the website appear here.'} />
      ) : (
        <AdminList>
          {testimonies.map((tt) => (
            <AdminListItem
              key={tt.id}
              onOpen={() => setSelected(tt)}
              selected={selected?.id === tt.id}
              className={tt.status === 'Pending' ? 'border-l-4 border-l-warning' : undefined}
              title={who(tt)}
              tags={<StatusTag tone={TONE[tt.status] ?? 'neutral'}>{LABEL[tt.status] ?? tt.status}</StatusTag>}
              meta={[<><Clock aria-hidden="true" />{when(tt.createdAt)}</>]}
            >
              <p className="mt-2 line-clamp-2 text-[0.9375rem] text-body">{tt.content}</p>
            </AdminListItem>
          ))}
        </AdminList>
      )}

      <AdminPager page={pageNumber} totalPages={totalPages} onChange={setPageNumber} />

      <AdminDrawer
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? who(selected) : ''}
        subtitle={
          !!selected && (
            <>
              <StatusTag tone={TONE[selected.status] ?? 'neutral'}>{LABEL[selected.status] ?? selected.status}</StatusTag>
              <span>{when(selected.createdAt)}</span>
            </>
          )
        }
        footer={
          !!selected && (
            <>
              {selected.status !== 'Approved' && (
                <AdminButton onClick={() => updateStatus(selected.id, 'Approved')} loading={isUpdating}>
                  <Check className="size-4" aria-hidden="true" /> Approve and show
                </AdminButton>
              )}
              {selected.status !== 'Rejected' && (
                <AdminButton variant="secondary" onClick={() => updateStatus(selected.id, 'Rejected')} disabled={isUpdating}>Don’t show</AdminButton>
              )}
              {selected.status !== 'Pending' && (
                <AdminButton variant="secondary" onClick={() => updateStatus(selected.id, 'Pending')} disabled={isUpdating}>Back to waiting</AdminButton>
              )}
              <AdminButton variant="ghost" onClick={() => setDeleteTarget(selected)} className="text-danger hover:bg-danger-tint hover:text-danger sm:ml-auto">
                <Trash2 className="size-4" aria-hidden="true" /> Delete
              </AdminButton>
            </>
          )
        }
      >
        {!!selected && (
          <>
            <DetailText label="Testimony">{selected.content}</DetailText>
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
        title="Delete this testimony?"
        message="It will move to Recently deleted, where you can restore it."
        busy={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminPage>
  );
};

export default AdminTestimonies;
