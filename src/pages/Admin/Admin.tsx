import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../../api/adminApi';
import type { DashboardStatsDto } from '../../types';
import { Button } from '../../components/ui/Button';
import { ErrorState, Skeleton } from '../../components/ui/States';
import { AdminHeader, AdminPage } from '../../components/admin/AdminUI';
import { cn } from '../../components/ui/cn';

/** Friendly words for the ways the stats request can fail. */
function errorText(err: unknown): { title: string; description: string } {
  const status = (err as { response?: { status?: number } })?.response?.status;
  if (status === 403) return { title: 'You don’t have permission to see the dashboard.', description: 'Ask another admin to check your role.' };
  if (status && status >= 500) return { title: 'The server had a problem.', description: 'Try again in a minute.' };
  if ((err as { request?: unknown })?.request && !status) return { title: 'We couldn’t reach the server.', description: 'Check your connection and try again.' };
  return { title: 'We couldn’t load the dashboard.', description: 'Try again.' };
}

type Num = number | undefined;

/** Items an admin should act on. A count above zero is highlighted and links to the page. */
function Attention({ label, value, to, note, loading }: { label: string; value: Num; to: string; note: string; loading: boolean }) {
  const waiting = (value ?? 0) > 0;
  return (
    <Link
      to={to}
      className={cn(
        'group grid min-w-0 grid-cols-[1fr_auto] items-center gap-x-4 rounded-lg border p-4 transition-colors sm:flex sm:flex-col sm:items-start sm:p-5',
        waiting ? 'border-plum/40 bg-plum-tint hover:border-plum' : 'border-line bg-surface hover:border-line-strong',
      )}
    >
      <span className="min-w-0">
        <span className="block text-[0.9375rem] font-semibold text-ink">{label}</span>
        <span className={cn('mt-0.5 block text-sm', waiting ? 'text-plum' : 'text-muted')}>{waiting ? `${note} →` : 'All caught up'}</span>
      </span>
      {loading ? <Skeleton className="h-9 w-14 sm:order-first sm:mb-1" /> : <span className="text-[2rem] font-semibold leading-none tnum sm:order-first sm:mb-2">{value ?? 0}</span>}
    </Link>
  );
}

/** One area's total with a short breakdown, e.g. Sermons 9 · 7 published · 2 drafts. */
function Total({ label, value, parts, to, loading }: { label: string; value: Num; parts: [string, Num][]; to: string; loading: boolean }) {
  return (
    <Link to={to} className="group min-w-0 rounded-lg border border-line bg-surface p-4 transition-colors hover:border-line-strong sm:p-5">
      <span className="text-[0.9375rem] font-semibold text-ink group-hover:text-plum">{label}</span>
      {loading ? (
        <Skeleton className="mt-2 h-8 w-12" />
      ) : (
        <>
          <span className="mt-1 block text-2xl font-semibold tnum">{value ?? 0}</span>
          {parts.length > 0 && (
            <span className="mt-1 block text-sm text-muted">
              {parts.map(([k, v]) => `${v ?? 0} ${k}`).join(' · ')}
            </span>
          )}
        </>
      )}
    </Link>
  );
}

export default function AdminDashboard() {
  const q = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: async (): Promise<DashboardStatsDto> => {
      const res = await adminApi.getDashboardStats();
      if (!res.data.isSuccess || !res.data.data) throw new Error(res.data.message || 'Failed to load dashboard stats.');
      return res.data.data;
    },
  });
  const s = q.data;
  const loading = q.isLoading;

  return (
    <AdminPage>
      <AdminHeader title="Overview" description="What needs attention, and how much is on the website." onRefresh={() => q.refetch()} refreshing={q.isFetching} />

      {q.isError ? (
        <ErrorState {...errorText(q.error)} action={<Button variant="secondary" onClick={() => q.refetch()}>Try again</Button>} />
      ) : (
        <>
          <section aria-labelledby="attention">
            <h2 id="attention" className="text-lg font-semibold">Needs attention</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3 sm:gap-4">
              <Attention label="New messages" value={s?.newContacts} to="/admin/contacts" note="Reply to them" loading={loading} />
              <Attention label="Prayer requests waiting" value={s?.pendingPrayerRequests} to="/admin/prayer-requests" note="Mark them attended" loading={loading} />
              <Attention label="Testimonies to review" value={s?.pendingTestimonies} to="/admin/testimonies" note="Approve or reject" loading={loading} />
            </div>
          </section>

          <section aria-labelledby="totals" className="mt-10">
            <h2 id="totals" className="text-lg font-semibold">On the website</h2>
            {/* ADM-002: real counts only; no made-up trends, growth badges or sample charts. */}
            <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
              <Total label="Sermons" value={s?.totalSermons} parts={[['published', s?.publishedSermons], ['drafts', s?.draftSermons]]} to="/admin/sermons" loading={loading} />
              <Total label="Events" value={s?.totalEvents} parts={[['upcoming', s?.upcomingEvents], ['registrations', s?.totalEventRegistrations]]} to="/admin/events" loading={loading} />
              <Total label="Announcements" value={s?.totalAnnouncements} parts={[['published', s?.publishedAnnouncements], ['drafts', s?.draftAnnouncements]]} to="/admin/announcements" loading={loading} />
              <Total label="Books" value={s?.totalBooks} parts={[['published', s?.publishedBooks], ['drafts', s?.draftBooks]]} to="/admin/books" loading={loading} />
            </div>
          </section>

          <section aria-labelledby="people" className="mt-10">
            <h2 id="people" className="text-lg font-semibold">People</h2>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
              <Total label="Accounts" value={s?.totalUsers} parts={[['members', s?.totalMembers], ['youth', s?.totalYouthMembers], ['admins', s?.totalAdmins]]} to="/admin/users" loading={loading} />
              <Total label="Messages" value={s?.totalContacts} parts={[['new', s?.newContacts], ['responded', s?.respondedContacts]]} to="/admin/contacts" loading={loading} />
              <Total label="Prayer requests" value={s?.totalPrayerRequests} parts={[['waiting', s?.pendingPrayerRequests], ['attended', s?.attendedPrayerRequests]]} to="/admin/prayer-requests" loading={loading} />
              <Total label="Testimonies" value={s?.totalTestimonies} parts={[['approved', s?.approvedTestimonies], ['waiting', s?.pendingTestimonies]]} to="/admin/testimonies" loading={loading} />
            </div>
          </section>
        </>
      )}
    </AdminPage>
  );
}
