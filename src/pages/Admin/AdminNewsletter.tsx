import { useEffect, useState } from 'react';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { BellRing, Clock, Download, MailCheck, MailX, Send, Trash2, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { newsletterApi, type NewsletterCampaignRow, type NewsletterSubscriberRow } from '../../api/newsletterApi';
import { useAuth } from '../../context/useAuthContext';
import { formatDateTime } from '../../utils/dates';
import { getErrorMessage } from '../../utils/apiError';
import {
  AdminButton, AdminEmpty, AdminHeader, AdminList, AdminListItem, AdminListSkeleton, AdminNote, AdminPage, AdminPager,
  AdminToolbar, ConfirmDialog, FilterSelect, StatCard, StatGrid, StatusTag,
} from '../../components/admin/AdminUI';

const PAGE_SIZE = 25;

const STATUSES = [
  { value: '', label: 'All statuses' },
  { value: 'Active', label: 'Subscribed' },
  { value: 'Pending', label: 'Not confirmed yet' },
  { value: 'Unsubscribed', label: 'Unsubscribed' },
];

const statusTag = (s: NewsletterSubscriberRow['status']) =>
  s === 'Active' ? <StatusTag tone="success">Subscribed</StatusTag>
    : s === 'Pending' ? <StatusTag tone="warning">Not confirmed</StatusTag>
      : <StatusTag>Unsubscribed</StatusTag>;

const CAMPAIGN_LABEL: Record<NewsletterCampaignRow['status'], [string, 'success' | 'warning' | 'danger' | 'accent' | 'neutral']> = {
  Queued: ['Waiting to send', 'accent'],
  Sending: ['Sending', 'accent'],
  Sent: ['Sent', 'success'],
  PartiallySent: ['Partly sent', 'warning'],
  Failed: ['Failed', 'danger'],
};

/** Hook for a search box that only queries after the admin stops typing. */
function useDebounced(value: string, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

function Subscribers() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [removing, setRemoving] = useState<NewsletterSubscriberRow | null>(null);
  const [busy, setBusy] = useState(false);
  const [remindingAll, setRemindingAll] = useState(false);
  const [reminding, setReminding] = useState<number | null>(null);
  const q = useDebounced(search.trim());
  useEffect(() => setPage(1), [q, status]);

  const stats = useQuery({ queryKey: ['admin', 'newsletter', 'stats'], queryFn: newsletterApi.stats });
  const list = useQuery({
    queryKey: ['admin', 'newsletter', 'subscribers', q, status, page],
    queryFn: () => newsletterApi.subscribers({ search: q || undefined, status: status || undefined, pageNumber: page, pageSize: PAGE_SIZE }),
    placeholderData: keepPreviousData,
  });
  const rows = list.data?.items ?? [];
  const totalPages = Math.max(1, Math.ceil((list.data?.totalCount ?? 0) / PAGE_SIZE));

  const exportCsv = async () => {
    setExporting(true);
    try {
      const blob = await newsletterApi.exportCsv({ search: q || undefined, status: status || undefined });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `newsletter-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not export the list'));
    } finally {
      setExporting(false);
    }
  };

  const remove = async (row: NewsletterSubscriberRow) => {
    setBusy(true);
    try {
      await newsletterApi.removeSubscriber(row.id);
      toast.success('Subscriber removed');
      setRemoving(null);
      await qc.invalidateQueries({ queryKey: ['admin', 'newsletter'] });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not remove'));
    } finally {
      setBusy(false);
    }
  };

  const reminded = (r: { sent: number; skipped: number }) =>
    r.sent === 0
      ? 'Nobody needed a reminder: everyone not confirmed was emailed in the last 24 hours.'
      : `Reminder sent to ${r.sent} ${r.sent === 1 ? 'person' : 'people'}` +
        (r.skipped ? `. ${r.skipped} skipped (emailed in the last 24 hours).` : '.');

  const remindOne = async (row: NewsletterSubscriberRow) => {
    setReminding(row.id);
    try {
      await newsletterApi.remind(row.id);
      toast.success(`Reminder sent to ${row.email}`);
      await qc.invalidateQueries({ queryKey: ['admin', 'newsletter'] });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not send the reminder'));
    } finally {
      setReminding(null);
    }
  };

  const remindAll = async () => {
    setBusy(true);
    try {
      const r = await newsletterApi.remindAll();
      toast.success(reminded(r ?? { sent: 0, skipped: 0 }));
      setRemindingAll(false);
      await qc.invalidateQueries({ queryKey: ['admin', 'newsletter'] });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not send reminders'));
    } finally {
      setBusy(false);
    }
  };

  const s = stats.data;
  return (
    <section aria-labelledby="subs-title" className="mb-12">
      <StatGrid>
        <StatCard label="Subscribed" value={s?.active ?? '–'} icon={MailCheck} tone="success" hint={s ? `${s.activeBlog} get new blog posts` : undefined} />
        <StatCard label="Not confirmed yet" value={s?.pending ?? '–'} icon={Clock} tone="warning" hint="Sent a link, not tapped yet" />
        <StatCard label="Unsubscribed" value={s?.unsubscribed ?? '–'} icon={MailX} />
        <StatCard label="Total" value={s ? s.active + s.pending + s.unsubscribed : '–'} icon={Users} tone="accent" />
      </StatGrid>

      <div className="mb-4 flex items-end justify-between gap-3">
        <h2 id="subs-title" className="text-xl font-semibold">Subscribers</h2>
        <div className="flex flex-wrap justify-end gap-2">
          {!!s?.pending && (
            <AdminButton onClick={() => setRemindingAll(true)}>
              <BellRing className="size-4" aria-hidden="true" /> Remind all not confirmed ({s.pending})
            </AdminButton>
          )}
          <AdminButton variant="secondary" onClick={exportCsv} loading={exporting}>
            <Download className="size-4" aria-hidden="true" /> Export CSV
          </AdminButton>
        </div>
      </div>
      <AdminToolbar search={{ value: search, onChange: setSearch, placeholder: 'Search by email or name' }}>
        <FilterSelect label="Status" value={status} onChange={setStatus} options={STATUSES} className="col-span-2 sm:w-56" />
      </AdminToolbar>

      {list.isLoading ? (
        <AdminListSkeleton rows={4} />
      ) : list.isError ? (
        <AdminEmpty title="Could not load subscribers" hint={getErrorMessage(list.error)} action={<AdminButton variant="secondary" onClick={() => list.refetch()}>Try again</AdminButton>} />
      ) : rows.length === 0 ? (
        <AdminEmpty icon={Users} title={q || status ? 'No one matches that' : 'No subscribers yet'} hint={q || status ? undefined : 'People who sign up on the website appear here.'} />
      ) : (
        <>
          <AdminList>
            {rows.map((r) => (
              <AdminListItem
                key={r.id}
                title={<span className="break-all">{r.email}</span>}
                tags={<>{statusTag(r.status)}{!!r.isMember && <StatusTag tone="accent">Member</StatusTag>}</>}
                meta={[
                  r.name,
                  r.topics.length ? r.topics.join(', ') : null,
                  `From: ${r.source}`,
                  r.consentedAt ? `Confirmed ${formatDateTime(r.consentedAt)}` : `Signed up ${formatDateTime(r.requestedAt)}`,
                  r.unsubscribedAt ? `Unsubscribed ${formatDateTime(r.unsubscribedAt)}` : null,
                  r.status === 'Pending' ? (r.lastEmailedAt ? `Last emailed ${formatDateTime(r.lastEmailedAt)}` : 'Not emailed yet') : null,
                ].filter(Boolean)}
                actions={[
                  ...(r.status === 'Pending'
                    ? [{
                      label: reminding === r.id ? 'Sending…' : 'Send reminder',
                      icon: BellRing,
                      onClick: () => remindOne(r),
                      disabled: reminding !== null,
                      ariaLabel: `Send ${r.email} a reminder to confirm`,
                    }]
                    : []),
                  { label: 'Remove', icon: Trash2, tone: 'danger' as const, onClick: () => setRemoving(r), ariaLabel: `Remove ${r.email}` },
                ]}
              />
            ))}
          </AdminList>
          <AdminPager page={page} totalPages={totalPages} onChange={setPage} />
        </>
      )}

      <ConfirmDialog
        open={remindingAll}
        title="Remind everyone who hasn’t confirmed?"
        message={
          <>
            {s?.pending ?? 0} {s?.pending === 1 ? 'person has' : 'people have'} not confirmed yet. Each gets the confirmation email
            again with a fresh “Yes, subscribe me” button. Anyone already emailed in the last 24 hours is skipped, so
            nobody gets more than one a day.
          </>
        }
        confirmLabel="Send reminders"
        tone="primary"
        busy={busy}
        onConfirm={remindAll}
        onCancel={() => setRemindingAll(false)}
      />

      <ConfirmDialog
        open={!!removing}
        title="Remove this subscriber?"
        message={
          <>
            {removing?.email} and their consent record will be deleted for good. Use this when someone asks for their data to be
            erased. To just stop emails, they can unsubscribe, which keeps the record of their choice.
          </>
        }
        confirmLabel="Remove"
        busy={busy}
        onConfirm={() => removing && remove(removing)}
        onCancel={() => setRemoving(null)}
      />
    </section>
  );
}

function Campaigns() {
  const [page, setPage] = useState(1);
  const list = useQuery({
    queryKey: ['admin', 'newsletter', 'campaigns', page],
    queryFn: () => newsletterApi.campaigns({ pageNumber: page, pageSize: 20 }),
    placeholderData: keepPreviousData,
    // Keep counts moving while something is going out.
    refetchInterval: (query) => (query.state.data?.items.some((c) => c.status === 'Queued' || c.status === 'Sending') ? 10_000 : false),
  });
  const rows = list.data?.items ?? [];
  const totalPages = Math.max(1, Math.ceil((list.data?.totalCount ?? 0) / 20));

  return (
    <section aria-labelledby="campaigns-title">
      <h2 id="campaigns-title" className="mb-4 text-xl font-semibold">Emails sent</h2>
      {list.isLoading ? (
        <AdminListSkeleton rows={3} />
      ) : rows.length === 0 ? (
        <AdminEmpty icon={Send} title="No newsletter emails yet" hint="Tick “Email this to subscribers” when you publish a blog post." />
      ) : (
        <>
          <AdminList>
            {rows.map((c) => {
              const [label, tone] = CAMPAIGN_LABEL[c.status];
              return (
                <AdminListItem
                  key={c.id}
                  title={c.postSlug ? <Link to={`/blog/${c.postSlug}`} className="hover:underline">{c.subject}</Link> : c.subject}
                  tags={<StatusTag tone={tone}>{label}</StatusTag>}
                  meta={[
                    `${c.sentCount} of ${c.totalRecipients} delivered`,
                    c.failedCount ? `${c.failedCount} failed` : null,
                    c.skippedCount ? `${c.skippedCount} skipped (unsubscribed)` : null,
                    `${formatDateTime(c.createdAt)}${c.createdByName ? ` by ${c.createdByName}` : ''}`,
                  ].filter(Boolean)}
                />
              );
            })}
          </AdminList>
          <AdminPager page={page} totalPages={totalPages} onChange={setPage} />
        </>
      )}
    </section>
  );
}

/** Newsletter: subscribers (main admin only, personal data) and the history of post emails (all admins). */
export default function AdminNewsletter() {
  const { isMainAdmin } = useAuth();
  const qc = useQueryClient();
  return (
    <AdminPage>
      <AdminHeader
        title="Newsletter"
        description="People who asked for new blog posts by email, and what we sent them."
        onRefresh={() => qc.invalidateQueries({ queryKey: ['admin', 'newsletter'] })}
      />
      <AdminNote>
        Everyone here confirmed by email before getting anything, and every email has a one-click unsubscribe. To send a post,
        open it in <Link to="/admin/blog" className="font-semibold text-plum underline-offset-4 hover:underline">Blog</Link> and
        tick “Email this to subscribers” before publishing. Each post is emailed once.
      </AdminNote>
      {!!isMainAdmin && <Subscribers />}
      <Campaigns />
    </AdminPage>
  );
}
