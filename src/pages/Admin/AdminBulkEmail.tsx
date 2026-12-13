import { useState, useEffect, useCallback } from 'react';
import {
  Mail, Send, Clock, RefreshCw, Search, Filter,
  Users, CheckCircle, XCircle, X,
  Calendar, Trash2, AlertCircle, Image as ImageIcon
} from 'lucide-react';
import { bulkEmailApi } from '../../api/bulkEmailApi';
import type {
  BulkEmailResponseDto,
  BulkEmailStatsDto,
  SendBulkEmailDto,
} from '../../types';
import toast from 'react-hot-toast';
import ImageUpload from '../../components/ImageUpload';
import { getErrorMessage } from '../../utils/apiError';
import { formatDate as lagosFormatDate, fromLagosInputValue, lagosInputNow } from '../../utils/dates';
import { Switch } from '../../components/ui/Switch';

// ─── CONSTANTS ────────────────────────────────────────────────────────────────
const TARGET_GROUPS = ['All', 'Ministry', 'Youth', 'Custom'] as const;
type TargetGroup = typeof TARGET_GROUPS[number];

const STATUS_FILTERS = ['', 'Sent', 'PartiallySent', 'Scheduled', 'Sending', 'Failed', 'Cancelled'];

// Shown to admins; the API's status names stay as they are.
const STATUS_LABELS: Record<string, string> = { PartiallySent: 'Partly sent' };

const emptyForm = (): SendBulkEmailDto => ({
  subject:      '',
  htmlBody:     '',
  targetGroup:  'All',
  customEmails: '',
  scheduledAt:  null,
  imageUrl:     '',
});

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
/** The sent email's colours (BulkEmailService.cs on the API, from the site's design tokens). */
const EMAIL = {
  page: '#f3f1ee', card: '#ffffff', line: '#e7e5e4', night: '#1a1517', onNight: '#f5f2ef', onNightMuted: '#b8b0aa',
  gold: '#c9973f', ink: '#1c1917', body: '#44403c', muted: '#6f6964', plum: '#5a2a55',
  fonts: "Inter, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
} as const;

const AdminBulkEmail = () => {

  // ── THEME ──────────────────────────────────────────────────────────────────
  const t = {
    bg:         'bg-canvas text-ink',
    border:     'border-line',
    subtext:    'text-muted',
    mutedtext:  'text-muted',
    input:      'bg-surface border-control text-ink placeholder:text-muted focus:border-plum',
    card:       'bg-surface border-line',
    row:        'bg-surface hover:bg-canvas border-line',
    btnGhost:   'bg-subtle hover:bg-line',
    modal:      'bg-surface border-line text-ink',
    modalInput: 'bg-canvas border-control text-ink placeholder:text-muted focus:border-plum',
    label:      'text-body',
    skeleton:   'bg-subtle',
  };

  // ── STATE ──────────────────────────────────────────────────────────────────
  const [history, setHistory]                   = useState<BulkEmailResponseDto[]>([]);
  const [stats, setStats]                       = useState<BulkEmailStatsDto | null>(null);
  const [totalCount, setTotalCount]             = useState(0);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [isLoadingStats, setIsLoadingStats]     = useState(true);
  const [search, setSearch]                     = useState('');
  const [filterStatus, setFilterStatus]         = useState('');
  const [pageNumber, setPageNumber]             = useState(1);
  const pageSize = 10;

  const [showCompose, setShowCompose] = useState(false);
  const [form, setForm]               = useState<SendBulkEmailDto>(emptyForm());
  const [isScheduled, setIsScheduled] = useState(false);
  const [isSending, setIsSending]     = useState(false);
  const [charCount, setCharCount]     = useState(0);

  const [cancelTarget, setCancelTarget] = useState<BulkEmailResponseDto | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const [previewOpen, setPreviewOpen] = useState(false);

  // ── FETCH ──────────────────────────────────────────────────────────────────
  const fetchHistory = useCallback(async () => {
    setIsLoadingHistory(true);
    try {
      const res = await bulkEmailApi.getHistory({
        subject:    search || undefined,
        status:     filterStatus || undefined,
        pageNumber,
        pageSize,
      });
      if (res.data.isSuccess && res.data.data) {
        setHistory(res.data.data.items);
        setTotalCount(res.data.data.totalCount);
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load email history'));
    } finally {
      setIsLoadingHistory(false);
    }
  }, [search, filterStatus, pageNumber]);

  const fetchStats = useCallback(async () => {
    setIsLoadingStats(true);
    try {
      const res = await bulkEmailApi.getStats();
      if (res.data.isSuccess && res.data.data) setStats(res.data.data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load stats'));
    } finally {
      setIsLoadingStats(false);
    }
  }, []);

  // While a campaign is going out, refresh its numbers every 10 seconds (#18).
  const anySending = history.some(e => e.status === 'Sending');
  useEffect(() => {
    if (!anySending) return;
    const timer = window.setInterval(() => {
      fetchHistory();
      fetchStats();
    }, 10_000);
    return () => window.clearInterval(timer);
  }, [anySending, fetchHistory, fetchStats]);

  useEffect(() => { fetchHistory(); }, [fetchHistory]);
  useEffect(() => { fetchStats();   }, [fetchStats]);
  useEffect(() => { setPageNumber(1); }, [search, filterStatus]);

  // ── SEND / SCHEDULE ────────────────────────────────────────────────────────
  const handleSend = async () => {
    if (!form.subject.trim())  { toast.error('Subject is required');       return; }
    if (!form.htmlBody.trim()) { toast.error('Message body is required');   return; }
    if (form.targetGroup === 'Custom') {
      if (!form.customEmails?.trim()) {
        toast.error('Please enter at least one email address');
        return;
      }
      const rawEmails = form.customEmails.split(',').map(e => e.trim()).filter(Boolean);
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const invalid = rawEmails.filter(e => !emailRegex.test(e));
      if (invalid.length > 0) {
        toast.error(`Invalid email(s): ${invalid.join(', ')}`);
        return;
      }
    }
    if (isScheduled && !form.scheduledAt) {
      toast.error('Please select a scheduled date and time');
      return;
    }

    // Strip empty imageUrl to undefined so it's omitted from the payload
    const payload: SendBulkEmailDto = {
      ...form,
      imageUrl: form.imageUrl || undefined,
      // ADM-005: the picker holds Lagos time; send the exact UTC instant.
      scheduledAt: isScheduled ? (fromLagosInputValue(form.scheduledAt) ?? null) : null,
    };

    setIsSending(true);
    try {
      if (isScheduled) {
        const res = await bulkEmailApi.schedule(payload);
        if (res.data.isSuccess) {
          toast.success('Email scheduled successfully');
          setShowCompose(false);
          setForm(emptyForm());
          setIsScheduled(false);
          fetchHistory();
          fetchStats();
        } else {
          toast.error(res.data.message || 'Failed to schedule email');
        }
      } else {
        const res = await bulkEmailApi.sendNow(payload);
        if (res.data.isSuccess) {
          toast.success('Email is being sent to recipients');
          setShowCompose(false);
          setForm(emptyForm());
          fetchHistory();
          fetchStats();
        } else {
          toast.error(res.data.message || 'Failed to send email');
        }
      }
    } catch (err) {
      // e.g. the list of invalid custom addresses (#18)
      toast.error(getErrorMessage(err, 'Failed to send email'), { duration: 8000 });
    } finally {
      setIsSending(false);
    }
  };

  // ── CANCEL SCHEDULED ───────────────────────────────────────────────────────
  const handleCancel = async () => {
    if (!cancelTarget) return;
    setIsCancelling(true);
    try {
      await bulkEmailApi.cancel(cancelTarget.id);
      setHistory(prev => prev.filter(e => e.id !== cancelTarget.id));
      setTotalCount(n => n - 1);
      setCancelTarget(null);
      toast.success('Scheduled email cancelled');
      fetchStats();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to cancel email'));
    } finally {
      setIsCancelling(false);
    }
  };

  // ── HELPERS ────────────────────────────────────────────────────────────────
  const formatDate = (d: string) =>
    lagosFormatDate(d, 'en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });

  const statusBadge = (status: string) => {
    switch (status) {
      case 'Sent':      return 'bg-success-tint text-success';
      case 'Scheduled': return 'bg-plum-tint text-plum';
      case 'Sending':   return 'bg-warning-tint text-warning';
      case 'PartiallySent': return 'bg-warning-tint text-warning';
      case 'Failed':    return 'bg-danger-tint text-danger';
      case 'Cancelled': return 'bg-line-strong text-muted';
      default:          return 'bg-subtle text-muted';
    }
  };

  const totalPages = Math.ceil(totalCount / pageSize);

  // ── RENDER ─────────────────────────────────────────────────────────────────
  return (
    <div className="mx-auto w-full max-w-6xl">

      {/* ── HEADER ──────────────────────────────────────────────────────── */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-b border-line pb-6">
        <div>
          <h1 className="text-2xl sm:text-[1.75rem]">Bulk email</h1>
        </div>
        <div className="flex items-center gap-3">
          <span className={`text-sm ${t.subtext}`}>{totalCount} total</span>
          <button
            onClick={() => { fetchHistory(); fetchStats(); }}
            className={`p-2 rounded-lg transition-colors ${t.btnGhost}`}
          >
            <RefreshCw className={`w-4 h-4 ${t.subtext}`} />
          </button>
          <button
            onClick={() => { setShowCompose(true); setForm(emptyForm()); setIsScheduled(false); }}
            className="flex items-center gap-2 px-4 py-2 bg-plum hover:bg-plum-hover rounded-lg text-sm font-bold transition-colors text-on-accent"
          >
            <Mail className="w-4 h-4" /> Compose
          </button>
        </div>
      </div>

      {/* ── STATS CARDS ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { icon: <Send className="w-4 h-4 text-plum" />,  bg: 'bg-plum-tint', label: 'Emails Sent',         value: isLoadingStats ? null : stats?.totalEmailsSent ?? 0 },
          { icon: <Users className="w-4 h-4 text-plum" />,    bg: 'bg-plum-tint',    label: 'Recipients Sent To',   value: isLoadingStats ? null : stats?.totalRecipientsReached ?? 0 },
          { icon: <CheckCircle className="w-4 h-4 text-success" />, bg: 'bg-success-tint', label: 'Success Rate', value: isLoadingStats ? null : `${stats?.successRate ?? 0}%` },
          { icon: <Clock className="w-4 h-4 text-warning" />,   bg: 'bg-warning-tint',   label: 'Scheduled',            value: isLoadingStats ? null : stats?.totalScheduled ?? 0 },
        ].map((card, i) => (
          <div key={i} className={`border rounded-lg p-5 ${t.card}`}>
            <div className="flex items-center gap-3 mb-2">
              <div className={`p-2 rounded-lg ${card.bg}`}>{card.icon}</div>
              <span className={`text-xs font-bold   ${t.subtext}`}>{card.label}</span>
            </div>
            {card.value === null
              ? <div className={`h-7 w-20 rounded animate-pulse ${t.skeleton}`} />
              : <p className="text-2xl font-semibold">{card.value}</p>
            }
          </div>
        ))}
      </div>

      {/* ── FILTERS ─────────────────────────────────────────────────────── */}
      <div className="mb-6 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${t.subtext}`} />
          <input
            type="text"
            placeholder="Search by subject..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className={`w-full pl-9 pr-4 py-2.5 border rounded-lg text-sm outline-none transition-all ${t.input}`}
          />
        </div>
        <div className="relative">
          <Filter className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${t.subtext}`} />
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            className={`pl-9 pr-8 py-2.5 border rounded-lg text-sm outline-none appearance-none cursor-pointer ${t.input}`}
          >
            {STATUS_FILTERS.map(s => (
              <option key={s} value={s}>{s ? STATUS_LABELS[s] ?? s : 'All Statuses'}</option>
            ))}
          </select>
        </div>
      </div>

      {/* ── HISTORY LIST ────────────────────────────────────────────────── */}
      <div>
        {isLoadingHistory ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className={`animate-pulse h-20 rounded-lg ${t.skeleton}`} />
            ))}
          </div>
        ) : history.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <Mail className={`w-10 h-10 mb-4 ${t.mutedtext}`} />
            <p className={t.subtext}>No emails sent yet</p>
            <button
              onClick={() => setShowCompose(true)}
              className="mt-4 text-plum text-sm font-bold"
            >
              Compose your first email
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {history.map(email => (
              <div
                key={email.id}
                className={`flex items-center gap-4 p-4 rounded-lg border transition-all ${t.row}`}
              >
                <div className={`p-2.5 rounded-lg shrink-0 bg-plum-tint`}>
                  <Mail className="w-4 h-4 text-plum" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <p className="font-bold text-sm truncate">{email.subject}</p>
                    <span className={`text-xs font-bold  px-2 py-0.5 rounded-full ${statusBadge(email.status)}`}>
                      {STATUS_LABELS[email.status] ?? email.status}
                    </span>
                    <span className={`text-xs font-bold  px-2 py-0.5 rounded-full bg-subtle text-muted`}>
                      {email.targetGroup}
                    </span>
                    {/* Image indicator */}
                    {!!email.imageUrl && (
                      <span className={`text-xs font-bold  px-2 py-0.5 rounded-full flex items-center gap-1 bg-plum-tint text-plum`}>
                        <ImageIcon className="w-2.5 h-2.5" /> Image
                      </span>
                    )}
                  </div>
                  <div className={`flex items-center gap-4 text-xs ${t.subtext} flex-wrap`}>
                    <span className="flex items-center gap-1">
                      <Users className="w-3 h-3" /> {email.totalRecipients} recipients
                    </span>
                    {email.successCount > 0 && (
                      <>
                        <span className={t.mutedtext}>·</span>
                        <span className="text-success flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" /> {email.successCount} sent
                        </span>
                      </>
                    )}
                    {email.failedCount > 0 && (
                      <>
                        <span className={t.mutedtext}>·</span>
                        <span className="text-danger flex items-center gap-1">
                          <XCircle className="w-3 h-3" /> {email.failedCount} failed
                        </span>
                      </>
                    )}
                    {email.status === 'Sending' && (
                      <>
                        <span className={t.mutedtext}>·</span>
                        <span className="text-warning flex items-center gap-1">
                          <Clock className="w-3 h-3" />{' '}
                          {Math.max(0, email.totalRecipients - email.successCount - email.failedCount)} waiting
                        </span>
                      </>
                    )}
                    <span className={t.mutedtext}>·</span>
                    <span>
                      {email.sentAt
                        ? `Sent ${formatDate(email.sentAt)}`
                        : email.scheduledAt
                          ? `Scheduled for ${formatDate(email.scheduledAt)}`
                          : formatDate(email.createdOn)
                      }
                    </span>
                    {!!email.createdByName && <>
                        <span className={t.mutedtext}>·</span>
                        <span>by {email.createdByName}</span>
                      </>}
                  </div>
                  {!!email.errorMessage && (
                    <p className="text-xs text-danger mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" /> {email.errorMessage}
                    </p>
                  )}
                </div>
                {email.status === 'Scheduled' && (
                  <button
                    onClick={() => setCancelTarget(email)}
                    className={`p-2 rounded-lg transition-colors shrink-0 ${t.btnGhost} hover:bg-danger-tint`}
                    title="Cancel scheduled email"
                  >
                    <Trash2 className={`w-4 h-4 ${t.subtext}`} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-6">
            <span className={`text-xs ${t.mutedtext}`}>Page {pageNumber} of {totalPages}</span>
            <div className="flex gap-2">
              <button
                onClick={() => setPageNumber(p => Math.max(1, p - 1))}
                disabled={pageNumber === 1}
                className={`px-3 py-1.5 rounded disabled:opacity-30 text-xs transition-colors ${t.btnGhost}`}
              >
                Prev
              </button>
              <button
                onClick={() => setPageNumber(p => Math.min(totalPages, p + 1))}
                disabled={pageNumber === totalPages}
                className={`px-3 py-1.5 rounded disabled:opacity-30 text-xs transition-colors ${t.btnGhost}`}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── COMPOSE MODAL ───────────────────────────────────────────────── */}
      {!!showCompose && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-night/70" onClick={() => setShowCompose(false)} />
          <div className={`relative rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto border ${t.modal}`}>

            {/* Modal header */}
            <div
              className={`flex items-center justify-between px-6 py-4 border-b ${t.border} sticky top-0 z-10 bg-surface`}
            >
              <h3 className="font-bold text-lg flex items-center gap-2">
                <Mail className="w-5 h-5 text-plum" /> Compose Email
              </h3>
              <button onClick={() => setShowCompose(false)} className={`p-1.5 rounded-lg transition-colors ${t.btnGhost}`}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-6 py-5 space-y-5">

              {/* Subject */}
              <div>
                <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>
                  Subject *
                </label>
                <input
                  type="text"
                  value={form.subject}
                  onChange={e => setForm(p => ({ ...p, subject: e.target.value }))}
                  placeholder="e.g. Sunday Service Reminder"
                  className={`w-full px-4 py-3 border rounded-lg text-sm outline-none ${t.modalInput}`}
                />
              </div>

              {/* Target Group */}
              <div>
                <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>
                  Send To *
                </label>
                <div
                  className="relative flex rounded-lg bg-subtle p-1"
                >
                  <div
                    className="absolute top-1 bottom-1 rounded-lg border border-line bg-surface transition-all duration-300 motion-reduce:transition-none"
                    style={{
                      width:       `calc(${100 / TARGET_GROUPS.length}% - 4px)`,
                      transform:   `translateX(calc(${TARGET_GROUPS.indexOf(form.targetGroup as TargetGroup) * 100}% + ${TARGET_GROUPS.indexOf(form.targetGroup as TargetGroup) * 4}px))`,
                    }}
                  />
                  {TARGET_GROUPS.map(group => (
                    <button
                      key={group}
                      type="button"
                      onClick={() => setForm(p => ({ ...p, targetGroup: group }))}
                      className={`relative z-10 flex-1 py-2.5 text-xs font-semibold rounded-lg transition-colors duration-300 ${
                        form.targetGroup === group
                          ? 'text-ink'
                          : 'text-muted'
                      }`}
                    >
                      {group}
                    </button>
                  ))}
                </div>
              </div>

              {/* Custom emails */}
              {form.targetGroup === 'Custom' && (
                <div>
                  <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>
                    Email Addresses *
                  </label>
                  <textarea
                    rows={3}
                    value={form.customEmails}
                    onChange={e => setForm(p => ({ ...p, customEmails: e.target.value }))}
                    placeholder="john@example.com, jane@example.com"
                    className={`w-full px-4 py-3 border rounded-lg text-sm outline-none resize-none ${t.modalInput}`}
                  />
                  <p className={`text-xs mt-1 ${t.label}`}>Separate multiple emails with commas</p>
                </div>
              )}

              {/* Message body */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className={`text-xs font-bold   ${t.label}`}>Message *</label>
                  <span className={`text-xs ${charCount > 5000 ? 'text-danger' : t.label}`}>
                    {charCount} characters
                  </span>
                </div>
                <textarea
                  rows={8}
                  value={form.htmlBody}
                  onChange={e => {
                    setForm(p => ({ ...p, htmlBody: e.target.value }));
                    setCharCount(e.target.value.length);
                  }}
                  placeholder="Write your message here. Line breaks will be preserved in the email."
                  className={`w-full px-4 py-3 border rounded-lg text-sm outline-none resize-none ${t.modalInput}`}
                />
                <p className={`text-xs mt-1 ${t.label}`}>
                  Your message will be wrapped in the GFM branded email template automatically.
                </p>
              </div>

              {/* ── IMAGE UPLOAD (replaces Image URL input) ───────────── */}
              <div>
                <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>
                  Email Image <span className={`normal-case font-normal ${t.mutedtext}`}>(optional)</span>
                </label>
                <ImageUpload purpose="email"
                  value={form.imageUrl || null}
                  onChange={(url) => setForm(p => ({ ...p, imageUrl: url ?? '' }))}
                  label=""
                />
                <p className={`text-xs mt-1 ${t.label}`}>
                  Uploaded image will appear above your message in the email.
                </p>
              </div>

              {/* Schedule toggle */}
              <div>
                <Switch checked={isScheduled} onToggle={() => setIsScheduled(p => !p)}><Calendar className="w-4 h-4 text-plum" />
                    Schedule for later</Switch>
                {!!isScheduled && (
                  <div className="mt-3">
                    <label className={`text-xs font-bold   mb-1.5 block ${t.label}`}>
                      Send Date & Time *
                    </label>
                    <input
                      type="datetime-local"
                      value={form.scheduledAt ?? ''}
                      min={lagosInputNow(60000)}
                      onChange={e => setForm(p => ({ ...p, scheduledAt: e.target.value }))}
                      className={`w-full px-4 py-3 border rounded-lg text-sm outline-none ${t.modalInput}`}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Modal footer */}
            <div
              className={`px-6 py-4 border-t ${t.border} flex gap-3 justify-end sticky bottom-0 z-10 bg-surface`}
            >
              <button onClick={() => setShowCompose(false)} className={`px-4 py-2 rounded-lg text-sm transition-colors ${t.btnGhost}`}>
                Cancel
              </button>
              <button onClick={() => setPreviewOpen(true)} className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${t.btnGhost}`}>
                Preview
              </button>
              <button
                onClick={handleSend}
                disabled={isSending}
                className="px-5 py-2 rounded-lg bg-plum hover:bg-plum-hover disabled:opacity-50 text-sm font-bold text-on-accent flex items-center gap-2"
              >
                {!!isSending && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                {isScheduled
                  ? <><Clock className="w-3.5 h-3.5" /> Schedule Email</>
                  : <><Send className="w-3.5 h-3.5" /> Send Now</>
                }
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── CANCEL CONFIRM MODAL ────────────────────────────────────────── */}
      {!!cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-night/70" onClick={() => setCancelTarget(null)} />
          <div className={`relative rounded-lg p-8 w-full max-w-sm text-center border ${t.modal}`}>
            <Trash2 className="w-8 h-8 text-danger mx-auto mb-4" />
            <h3 className="font-bold text-lg mb-2">Cancel scheduled email?</h3>
            <p className={`text-sm mb-6 ${t.subtext}`}>
              "{cancelTarget.subject}" will be cancelled and not sent.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setCancelTarget(null)} className={`flex-1 py-2.5 rounded-lg text-sm transition-colors ${t.btnGhost}`}>
                Keep it
              </button>
              <button
                onClick={handleCancel}
                disabled={isCancelling}
                className="flex-1 py-2.5 rounded-lg bg-danger hover:bg-danger-hover disabled:opacity-50 text-sm font-bold text-on-accent flex items-center justify-center gap-2"
              >
                {!!isCancelling && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                Cancel Email
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── PREVIEW MODAL ───────────────────────────────────────────────── */}
      {!!previewOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-night/70" onClick={() => setPreviewOpen(false)} />
          <div className={`relative rounded-lg w-full max-w-2xl border ${t.modal}`}>

            <div className={`flex items-center justify-between px-6 py-4 border-b ${t.border}`}>
              <h3 className="font-bold text-lg flex items-center gap-2">
                <Mail className="w-5 h-5 text-plum" /> Email preview
              </h3>
              <button onClick={() => setPreviewOpen(false)} className={`p-1.5 rounded-lg transition-colors ${t.btnGhost}`}>
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 max-h-[70vh] overflow-y-auto space-y-4">

              {/* Simulated email: same layout and colours as BulkEmailService.BuildHtmlTemplate on the API.
                  Fixed light colours on purpose, because that is how the email arrives. */}
              <div style={{ background: EMAIL.page, padding: 16, borderRadius: 8, fontFamily: EMAIL.fonts }}>
                <div style={{ background: EMAIL.card, border: `1px solid ${EMAIL.line}`, borderRadius: 12, overflow: 'hidden' }}>
                  <div style={{ background: EMAIL.night, padding: '20px 28px', display: 'flex', alignItems: 'center', gap: 12 }}>
                    <img
                      src="https://res.cloudinary.com/dveeb0yop/image/upload/v1777117674/flames_hmyf0q.jpg"
                      alt=""
                      style={{ width: 36, height: 36, borderRadius: 8, display: 'block' }}
                      onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    />
                    <div>
                      <p style={{ margin: 0, fontSize: 16, fontWeight: 600, color: EMAIL.onNight }}>Global Flame Ministry</p>
                      <p style={{ margin: '2px 0 0', fontSize: 12, color: EMAIL.onNightMuted }}>Raising a people of power who will manifest the kingdom</p>
                    </div>
                  </div>
                  <div style={{ height: 3, background: EMAIL.gold }} />

                  <div style={{ padding: '28px 28px 16px' }}>
                    <p style={{ margin: 0, fontSize: 22, lineHeight: 1.3, fontWeight: 600, color: EMAIL.ink }}>
                      {form.subject || '(No subject yet)'}
                    </p>
                  </div>

                  {!!form.imageUrl && (
                    <div style={{ padding: '0 28px 8px' }}>
                      <img
                        src={form.imageUrl}
                        alt=""
                        style={{ width: '100%', display: 'block', borderRadius: 8 }}
                        onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                      />
                    </div>
                  )}

                  <div style={{ padding: '12px 28px 4px', fontSize: 15, lineHeight: 1.6, color: EMAIL.body }}>
                    <p style={{ margin: '0 0 14px' }}>Dear [First name],</p>
                    {(form.htmlBody.trim() ? form.htmlBody.trim().split(/\n[ \t]*\n+/) : ['(No message yet)']).map((para, i) => (
                      <p key={i} style={{ margin: '0 0 14px', whiteSpace: 'pre-line' }}>{para.trim()}</p>
                    ))}
                    <p style={{ margin: '20px 0 0' }}>With love,<br /><span style={{ color: EMAIL.ink, fontWeight: 600 }}>Global Flame Ministry</span></p>
                  </div>

                  <div style={{ padding: '22px 28px 28px' }}>
                    <span style={{ display: 'inline-block', background: EMAIL.plum, color: EMAIL.card, padding: '10px 18px', borderRadius: 8, fontSize: 14, fontWeight: 600 }}>
                      Visit our website
                    </span>
                  </div>

                  <div style={{ padding: '16px 28px 22px', borderTop: `1px solid ${EMAIL.line}`, fontSize: 12, lineHeight: 1.5, color: EMAIL.muted }}>
                    <p style={{ margin: '0 0 4px' }}>You are receiving this email because you are a registered member of Global Flame Ministry.</p>
                    <p style={{ margin: 0 }}>© {new Date().getFullYear()} Global Flame Ministry · globalflameministry.org</p>
                  </div>
                </div>
              </div>
            </div>

            <div className={`px-6 py-4 border-t ${t.border} flex justify-end`}>
              <button
                onClick={() => setPreviewOpen(false)}
                className="px-4 py-2 rounded-lg bg-plum hover:bg-plum-hover text-on-accent text-sm font-bold"
              >
                Close preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminBulkEmail;