import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, RotateCcw, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { trashApi, type TrashItemDto } from '../../api/trashApi';
import { useAdminTheme } from '../../context/AdminThemeContext';
import { formatDateTime } from '../../utils/dates';
import { getErrorMessage } from '../../utils/apiError';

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
  const { isDark } = useAdminTheme();
  const t = {
    bg:        isDark ? 'bg-[#0d0d0d] text-white' : 'bg-slate-50 text-slate-900',
    border:    isDark ? 'border-white/5'          : 'border-slate-200',
    subtext:   isDark ? 'text-zinc-400'           : 'text-slate-500',
    input:     isDark ? 'bg-zinc-900 border-zinc-700 text-white' : 'bg-white border-slate-200 text-slate-900',
    row:       isDark ? 'bg-white/3 hover:bg-white/5 border-white/5' : 'bg-white hover:bg-slate-50 border-slate-200',
    btnGhost:  isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-slate-100 hover:bg-slate-200',
    skeleton:  isDark ? 'bg-white/3' : 'bg-slate-200',
  };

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

  const deleteForever = async (item: TrashItemDto) => {
    const ok = window.confirm(
      `Delete "${item.title}" forever?\n\nThis cannot be undone. Its uploaded images and files will also be removed` +
      (item.type === 'events' ? ', and so will its registrations.' : '.'),
    );
    if (!ok) return;
    setBusyKey(keyOf(item));
    try {
      await trashApi.deleteForever(item.type, item.id);
      toast.success('Deleted forever');
      setItems(prev => prev.filter(i => keyOf(i) !== keyOf(item)));
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete'));
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className={`min-h-screen font-sans ${t.bg}`}>
      <div className={`px-4 sm:px-8 pt-8 pb-6 border-b ${t.border} flex items-center justify-between gap-3`}>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-fuchsia-500 mb-1">Admin</p>
          <h1 className="text-2xl font-bold">Recently deleted</h1>
          <p className={`text-sm mt-1 ${t.subtext}`}>Restore anything deleted by mistake. Delete forever also removes its files.</p>
        </div>
        <div className="flex items-center gap-3">
          <select value={type} onChange={e => setType(e.target.value)} aria-label="Content type"
            className={`px-3 py-2 border rounded-lg text-sm outline-none ${t.input}`}>
            {TYPES.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <button onClick={load} aria-label="Refresh" className={`p-2 rounded-lg transition-colors ${t.btnGhost}`}>
            <RefreshCw className={`w-4 h-4 ${t.subtext}`} />
          </button>
        </div>
      </div>

      <div className="px-4 sm:px-8 py-6 space-y-2">
        {isLoading ? (
          [0, 1, 2].map(i => <div key={i} className={`h-16 rounded-xl animate-pulse ${t.skeleton}`} />)
        ) : items.length === 0 ? (
          <p className={`text-sm py-12 text-center ${t.subtext}`}>Nothing has been deleted.</p>
        ) : (
          items.map(item => (
            <div key={keyOf(item)} className={`flex items-center justify-between gap-4 border rounded-xl px-4 py-3 ${t.row}`}>
              <div className="min-w-0">
                <p className="font-semibold truncate">{item.title}</p>
                <p className={`text-xs ${t.subtext}`}>
                  {item.typeLabel}{item.deletedOn ? ` · deleted ${formatDateTime(item.deletedOn)}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button onClick={() => restore(item)} disabled={busyKey === keyOf(item)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold disabled:opacity-50 ${t.btnGhost}`}>
                  <RotateCcw className="w-3.5 h-3.5" /> Restore
                </button>
                <button onClick={() => deleteForever(item)} disabled={busyKey === keyOf(item)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-red-600 bg-red-500/10 hover:bg-red-500/20 disabled:opacity-50">
                  <Trash2 className="w-3.5 h-3.5" /> Delete forever
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
