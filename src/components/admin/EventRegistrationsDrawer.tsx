import { useEffect, useState } from 'react';
import { Download, RefreshCw, Users, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { eventApi, type EventRegistrationDto } from '../../api/eventApi';
import { useAdminTheme } from '../../context/AdminThemeContext';
import { formatDateTime } from '../../utils/dates';
import { downloadCsv, fileSlug } from '../../utils/csv';
import { registrationsCsv } from '../../utils/registrationsCsv';
import { getErrorMessage } from '../../utils/apiError';

/** ADM-009: who registered for an event, with CSV export. Uses the admin theme; no new styles. */
export default function EventRegistrationsDrawer({ event, onClose }: { event: { id: number; title: string }; onClose: () => void }) {
  const { isDark } = useAdminTheme();
  const t = {
    panel:   isDark ? 'bg-[#161616] border-white/10 text-white' : 'bg-white border-slate-200 shadow-xl text-slate-900',
    subtext: isDark ? 'text-zinc-400' : 'text-slate-500',
    row:     isDark ? 'border-white/5' : 'border-slate-100',
    btnGhost: isDark ? 'bg-white/5 hover:bg-white/10' : 'bg-slate-100 hover:bg-slate-200',
  };
  const [rows, setRows] = useState<EventRegistrationDto[] | null>(null);

  useEffect(() => {
    let live = true;
    eventApi.getRegistrations(event.id)
      .then(res => { if (live) setRows(res.data.data?.registrations ?? []); })
      .catch(err => { if (live) { setRows([]); toast.error(getErrorMessage(err, 'Could not load registrations')); } });
    return () => { live = false; };
  }, [event.id]);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={`Registrations for ${event.title}`}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <aside className={`relative h-full w-full max-w-lg border-l flex flex-col ${t.panel}`}>
        <header className={`flex items-start justify-between gap-3 p-6 border-b ${t.row}`}>
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-fuchsia-500 mb-1">Registrations</p>
            <h2 className="text-lg font-bold truncate">{event.title}</h2>
            <p className={`text-sm ${t.subtext}`}>{rows === null ? 'Loading…' : `${rows.length} registered`}</p>
          </div>
          <button onClick={onClose} aria-label="Close" className={`p-2 rounded-lg ${t.btnGhost}`}><X className="w-4 h-4" /></button>
        </header>

        <div className="flex-1 overflow-y-auto p-6">
          {rows === null ? (
            <RefreshCw className={`w-5 h-5 animate-spin mx-auto ${t.subtext}`} />
          ) : rows.length === 0 ? (
            <div className={`text-center py-12 ${t.subtext}`}>
              <Users className="w-8 h-8 mx-auto mb-2" />
              <p className="text-sm">No one has registered yet.</p>
            </div>
          ) : (
            <ul>
              {rows.map(r => (
                <li key={r.id} className={`py-3 border-b ${t.row}`}>
                  <p className="font-semibold">{r.fullName}</p>
                  <p className={`text-sm ${t.subtext}`}>{r.email}{r.phoneNumber ? ` · ${r.phoneNumber}` : ''}</p>
                  <p className={`text-xs ${t.subtext}`}>{formatDateTime(r.registeredAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <footer className={`p-6 border-t ${t.row}`}>
          <button
            onClick={() => rows && downloadCsv(`${fileSlug(event.title)}-registrations.csv`, registrationsCsv(rows))}
            disabled={!rows || rows.length === 0}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-fuchsia-600 hover:bg-fuchsia-700 disabled:opacity-50 text-sm font-bold text-white"
          >
            <Download className="w-4 h-4" /> Download CSV
          </button>
        </footer>
      </aside>
    </div>
  );
}
