import { useState, useEffect, useCallback } from 'react';
import { Mail, Send, Clock, Users, CheckCircle, XCircle, X, Calendar, Trash2, AlertCircle, Image as ImageIcon } from 'lucide-react';
import { bulkEmailApi } from '../../api/bulkEmailApi';
import type {
  BulkEmailResponseDto,
  BulkEmailStatsDto,
  SendBulkEmailDto,
} from '../../types';
import toast from 'react-hot-toast';
import ImageUpload from '../../components/ImageUpload';
import { getErrorMessage } from '../../utils/apiError';
import { Eye } from 'lucide-react';
import {
  AdminButton, AdminDialog, AdminEmpty, AdminHeader, AdminList, AdminListItem, AdminListSkeleton, AdminPage, AdminPager,
  AdminToolbar, ConfirmDialog, FilterSelect, StatCard, StatGrid, StatusTag,
} from '../../components/admin/AdminUI';
import { formatDate as lagosFormatDate, fromLagosInputValue, lagosInputNow } from '../../utils/dates';
import { Switch } from '../../components/ui/Switch';
import { useAuth } from '../../context/useAuthContext';
import { useQuery } from '@tanstack/react-query';
import { RecipientPicker } from '../../components/admin/RecipientPicker';
import { splitEmails } from '../../components/admin/recipientEmails';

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
  const { isMainAdmin } = useAuth();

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
  const [deleteTarget, setDeleteTarget] = useState<BulkEmailResponseDto | 'page' | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [previewOpen, setPreviewOpen] = useState(false);

  // Registered members for the custom-email picker: main admin only (it lists every address).
  const pickingCustom = showCompose && form.targetGroup === 'Custom' && isMainAdmin;
  const recipients = useQuery({
    queryKey: ['admin', 'bulk-email', 'recipients'],
    queryFn: async () => (await bulkEmailApi.getRecipients()).data.data ?? [],
    enabled: pickingCustom,
    staleTime: 5 * 60_000,
  });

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
      const rawEmails = splitEmails(form.customEmails);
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

  const STATUS_TONE: Record<string, 'success' | 'warning' | 'danger' | 'accent' | 'neutral'> = {
    Sent: 'success', PartiallySent: 'warning', Scheduled: 'accent', Sending: 'warning', Failed: 'danger', Cancelled: 'neutral',
  };

  const totalPages = Math.ceil(totalCount / pageSize);

  // Finished = can be removed from the history (scheduled ones are cancelled instead).
  const FINISHED = ['Sent', 'PartiallySent', 'Failed', 'Cancelled'];
  const finishedOnPage = history.filter(e => FINISHED.includes(e.status));

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const ids = deleteTarget === 'page' ? finishedOnPage.map(e => e.id) : [deleteTarget.id];
    if (!ids.length) { setDeleteTarget(null); return; }
    setIsDeleting(true);
    try {
      if (ids.length === 1) await bulkEmailApi.deleteRecord(ids[0]);
      else await bulkEmailApi.deleteMany(ids);
      setDeleteTarget(null);
      toast.success(ids.length === 1 ? 'Email deleted' : `${ids.length} emails deleted`);
      fetchHistory();
      fetchStats();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete. Please try again.'));
    } finally {
      setIsDeleting(false);
    }
  };

  // ── RENDER ─────────────────────────────────────────────────────────────────
  return (
    <AdminPage>
      <AdminHeader
        title="Bulk email"
        count={`${totalCount} ${totalCount === 1 ? 'email' : 'emails'} sent or scheduled`}
        onRefresh={() => { fetchHistory(); fetchStats(); }}
        refreshing={isLoadingHistory}
        primary={{ label: 'Compose', icon: Mail, onClick: () => { setShowCompose(true); setForm(emptyForm()); setIsScheduled(false); } }}
        actions={isMainAdmin && finishedOnPage.length > 1 ? (
          <AdminButton variant="secondary" onClick={() => setDeleteTarget('page')}>
            <Trash2 className="size-4" aria-hidden="true" />Delete finished on this page ({finishedOnPage.length})
          </AdminButton>
        ) : undefined}
      />

      <StatGrid>
        <StatCard label="Emails sent" value={isLoadingStats ? '…' : stats?.totalEmailsSent ?? 0} icon={Send} />
        <StatCard label="People reached" value={isLoadingStats ? '…' : stats?.totalRecipientsReached ?? 0} icon={Users} />
        <StatCard label="Delivered" value={isLoadingStats ? '…' : `${stats?.successRate ?? 0}%`} icon={CheckCircle} tone="success" />
        <StatCard label="Scheduled" value={isLoadingStats ? '…' : stats?.totalScheduled ?? 0} icon={Clock} tone="warning" />
      </StatGrid>

      <AdminToolbar search={{ value: search, onChange: setSearch, placeholder: 'Search by subject' }}>
        <FilterSelect label="Status" value={filterStatus} onChange={setFilterStatus} className="col-span-2 sm:w-56"
          options={STATUS_FILTERS.map((s) => ({ value: s, label: s ? STATUS_LABELS[s] ?? s : 'All statuses' }))} />
      </AdminToolbar>

      {isLoadingHistory ? (
        <AdminListSkeleton />
      ) : history.length === 0 ? (
        <AdminEmpty icon={Mail} title="No emails sent yet"
          action={<AdminButton onClick={() => { setShowCompose(true); setForm(emptyForm()); setIsScheduled(false); }}><Mail className="size-4" aria-hidden="true" />Compose the first email</AdminButton>} />
      ) : (
        <AdminList>
          {history.map((email) => (
            <AdminListItem
              key={email.id}
              title={email.subject}
              tags={
                <>
                  <StatusTag tone={STATUS_TONE[email.status] ?? 'neutral'}>{STATUS_LABELS[email.status] ?? email.status}</StatusTag>
                  <StatusTag>To: {email.targetGroup}</StatusTag>
                  {!!email.imageUrl && <StatusTag tone="accent"><ImageIcon className="size-3.5" aria-hidden="true" />Image</StatusTag>}
                </>
              }
              meta={[
                <><Users aria-hidden="true" />{email.totalRecipients} recipients</>,
                email.successCount > 0 ? <span className="inline-flex items-center gap-1.5 text-success"><CheckCircle aria-hidden="true" />{email.successCount} delivered</span> : null,
                email.failedCount > 0 ? <span className="inline-flex items-center gap-1.5 text-danger"><XCircle aria-hidden="true" />{email.failedCount} failed</span> : null,
                email.status === 'Sending' ? <span className="inline-flex items-center gap-1.5 text-warning"><Clock aria-hidden="true" />{Math.max(0, email.totalRecipients - email.successCount - email.failedCount)} waiting</span> : null,
                email.sentAt ? `Sent ${formatDate(email.sentAt)}` : email.scheduledAt ? `Scheduled for ${formatDate(email.scheduledAt)}` : formatDate(email.createdOn),
                email.createdByName ? `By ${email.createdByName}` : null,
              ]}
              actions={email.status === 'Scheduled'
                ? [{ label: 'Cancel', icon: XCircle, onClick: () => setCancelTarget(email), tone: 'danger', ariaLabel: `Cancel the scheduled email ${email.subject}` }]
                : FINISHED.includes(email.status)
                  ? [{ label: 'Delete', icon: Trash2, onClick: () => setDeleteTarget(email), tone: 'danger', ariaLabel: `Delete the email ${email.subject} from the history` }]
                  : undefined}
            >
              {!!email.errorMessage && (
                <p className="mt-2 flex items-start gap-1.5 text-sm text-danger"><AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{email.errorMessage}</p>
              )}
            </AdminListItem>
          ))}
        </AdminList>
      )}

      <AdminPager page={pageNumber} totalPages={totalPages} onChange={setPageNumber} />

      {/* ── COMPOSE MODAL ───────────────────────────────────────────────── */}
      <AdminDialog
        open={showCompose}
        onClose={() => setShowCompose(false)}
        title="Compose an email"
        size="tall"
        footer={
          <>
            <AdminButton variant="secondary" onClick={() => setShowCompose(false)}>Cancel</AdminButton>
            <AdminButton variant="secondary" onClick={() => setPreviewOpen(true)}><Eye className="size-4" aria-hidden="true" />Preview</AdminButton>
            <AdminButton onClick={handleSend} loading={isSending}>
              {isScheduled ? <><Clock className="size-4" aria-hidden="true" />Schedule email</> : <><Send className="size-4" aria-hidden="true" />Send now</>}
            </AdminButton>
          </>
        }
      >
            <div className="space-y-5">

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

              <p className="-mt-2 text-xs text-muted">
                {form.targetGroup === 'All'
                  ? 'Everyone with an account, plus newsletter subscribers who chose announcements. Each person gets it once; anyone who unsubscribed is left out.'
                  : form.targetGroup === 'Ministry' || form.targetGroup === 'Youth'
                    ? `Members of the ${form.targetGroup} group only. Anyone who unsubscribed is left out.`
                    : null}
              </p>

              {/* Custom emails */}
              {form.targetGroup === 'Custom' && (
                <RecipientPicker
                  value={form.customEmails ?? ''}
                  onChange={next => setForm(p => ({ ...p, customEmails: next }))}
                  members={isMainAdmin ? recipients.data : undefined}
                  loading={!!isMainAdmin && recipients.isLoading}
                  error={!!isMainAdmin && recipients.isError}
                  inputClassName={t.modalInput}
                />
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
                  rows={10}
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
                <p className={`text-xs mt-2 ${t.label}`}>
                  Tip: Gmail puts emails that look like adverts in the Promotions tab. A short personal letter,
                  without a picture, is the most likely to reach people’s main inbox.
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

      </AdminDialog>

      {/* ── CANCEL CONFIRM MODAL ────────────────────────────────────────── */}
      <ConfirmDialog
        open={!!deleteTarget}
        title={deleteTarget === 'page' ? `Delete ${finishedOnPage.length} emails?` : 'Delete this email?'}
        message={deleteTarget === 'page'
          ? <>The {finishedOnPage.length} sent, failed or cancelled emails on this page will be removed from the history. This can’t be undone. Emails already delivered stay in people’s inboxes.</>
          : <>“{deleteTarget?.subject}” will be removed from the history. This can’t be undone. If it was sent, it stays in people’s inboxes.</>}
        confirmLabel="Delete"
        busy={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={!!cancelTarget}
        title="Cancel this scheduled email?"
        message={<>“{cancelTarget?.subject}” will be cancelled and not sent.</>}
        confirmLabel="Cancel the email"
        busy={isCancelling}
        onConfirm={handleCancel}
        onCancel={() => setCancelTarget(null)}
      />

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

              {/* Simulated email: the same plain letter as BulkEmailService.BuildHtmlTemplate on the API
                  (EmailLayout.RenderLetter). Fixed light colours on purpose, because that is how it arrives. */}
              <div style={{ background: EMAIL.card, border: `1px solid ${EMAIL.line}`, borderRadius: 8, padding: '24px 20px', fontFamily: 'Arial, Helvetica, sans-serif', fontSize: 16, lineHeight: 1.6, color: EMAIL.ink }}>
                <p style={{ margin: '0 0 12px', fontSize: 13, color: EMAIL.muted }}>Subject: {form.subject || '(No subject yet)'}</p>
                {!!form.imageUrl && (
                  <img
                    src={form.imageUrl}
                    alt=""
                    style={{ width: '100%', maxWidth: 520, display: 'block', borderRadius: 6, margin: '0 0 16px' }}
                    onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                )}
                <p style={{ margin: '0 0 16px', color: EMAIL.body }}>Dear [First name],</p>
                {(form.htmlBody.trim() ? form.htmlBody.trim().split(/\n[ \t]*\n+/) : ['(No message yet)']).map((para, i) => (
                  <p key={i} style={{ margin: '0 0 16px', whiteSpace: 'pre-line', color: EMAIL.body }}>{para.trim()}</p>
                ))}
                <p style={{ margin: '0 0 16px', color: EMAIL.body }}>With love,<br />Global Flame Ministry</p>
                <p style={{ margin: '28px 0 0', fontSize: 13, lineHeight: 1.5, color: EMAIL.muted }}>
                  Global Flame Ministry · Zarmaganda, Diye, Off Rayfield Road, Jos, Plateau State, Nigeria · globalflameministry.org
                </p>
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
    </AdminPage>
  );
};

export default AdminBulkEmail;