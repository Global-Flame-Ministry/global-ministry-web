import { useCallback, useEffect, useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { trashApi, type TrashItemDto } from '../../api/trashApi';
import { formatDateTime } from '../../utils/dates';
import { getErrorMessage } from '../../utils/apiError';
import {
  AdminEmpty, AdminHeader, AdminList, AdminListItem, AdminListSkeleton, AdminPage, AdminToolbar, ConfirmDialog, FilterSelect, StatusTag,
} from '../../components/admin/AdminUI';

const TYPES: { value: string; label: string }[] = [
  { value: '', label: 'All types' },
  { value: 'sermons', label: 'Sermons' },
  { value: 'events', label: 'Events' },
  { value: 'ministries', label: 'Ministries' },
  { value: 'blog', label: 'Blog posts' },
  { value: 'books', label: 'Books' },
  { value: 'announcements', label: 'Announcements' },
  { value: 'hero-slides', label: 'Hero slides' },
  { value: 'testimonies', label: 'Testimonies' },
  { value: 'prayer-requests', label: 'Prayer requests' },
  { value: 'contacts', label: 'Messages' },
  { value: 'counselling', label: 'Counselling' },
];

/**
 * ADM-004: everything an admin deleted, with Restore and Delete forever.
 * Only "Delete forever" removes the record and its uploaded files.
 */
export default function AdminTrash() {
  const [type, setType] = useState('');
  const [items, setItems] = useState<TrashItemDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await trashApi.list(type || undefined);
      setItems(res.data.data ?? []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not load deleted items'));
    } finally {
      setIsLoading(false);
    }
  }, [type]);

  useEffect(() => { load(); }, [load]);

  const keyOf = (i: TrashItemDto) => `${i.type}:${i.id}`;

  const restore = async (item: TrashItemDto) => {
    setBusyKey(keyOf(item));
    try {
      await trashApi.restore(item.type, item.id);
      toast.success(`${item.typeLabel} restored`);
      setItems(prev => prev.filter(i => keyOf(i) !== keyOf(item)));
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not restore'));
    } finally {
      setBusyKey(null);
    }
  };

  // The item waiting for "Delete forever" to be confirmed.
  const [forever, setForever] = useState<TrashItemDto | null>(null);

  const deleteForever = async (item: TrashItemDto) => {
    setBusyKey(keyOf(item));
    try {
      await trashApi.deleteForever(item.type, item.id);
      toast.success('Deleted forever');
      setItems(prev => prev.filter(i => keyOf(i) !== keyOf(item)));
      setForever(null);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete'));
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <AdminPage>
      <AdminHeader
        title="Recently deleted"
        description="Restore anything deleted by mistake. Delete forever also removes its files."
        onRefresh={load}
        refreshing={isLoading}
      />

      <AdminToolbar>
        <FilterSelect label="Content type" value={type} onChange={setType} options={TYPES} className="col-span-2 sm:w-64" />
      </AdminToolbar>

      {isLoading ? (
        <AdminListSkeleton rows={3} />
      ) : items.length === 0 ? (
        <AdminEmpty icon={Trash2} title="Nothing has been deleted" hint="Deleted items appear here, ready to restore." />
      ) : (
        <AdminList>
          {items.map((item) => (
            <AdminListItem
              key={keyOf(item)}
              title={item.title}
              tags={<StatusTag tone="accent">{item.typeLabel}</StatusTag>}
              meta={item.deletedOn ? [`Deleted ${formatDateTime(item.deletedOn)}`] : undefined}
              actions={[
                { label: 'Restore', icon: RotateCcw, onClick: () => restore(item), disabled: busyKey === keyOf(item), ariaLabel: `Restore ${item.title}` },
                { label: 'Delete forever', icon: Trash2, onClick: () => setForever(item), tone: 'danger', disabled: busyKey === keyOf(item), ariaLabel: `Delete ${item.title} forever` },
              ]}
            />
          ))}
        </AdminList>
      )}

      <ConfirmDialog
        open={!!forever}
        title="Delete forever?"
        message={
          <>
            “{forever?.title}” will be removed permanently. This cannot be undone. Its uploaded images and files will also be
            removed{forever?.type === 'events' ? ', and so will its registrations' : ''}.
          </>
        }
        confirmLabel="Delete forever"
        busy={!!forever && busyKey === keyOf(forever)}
        onConfirm={() => forever && deleteForever(forever)}
        onCancel={() => setForever(null)}
      />
    </AdminPage>
  );
}
