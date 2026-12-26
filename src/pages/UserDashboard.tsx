import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import toast from 'react-hot-toast';
import { accountApi } from '../api/accountApi';
import { mediaApi } from '../api/mediaApi';
import { getErrorMessage } from '../utils/apiError';
import ChangePasswordForm from '../components/account/ChangePasswordForm';
import NewsletterToggle from '../components/account/NewsletterToggle';
import { useMyProfile, MY_PROFILE_KEY } from '../hooks/useMyProfile';
import { formatDate as lagosFormatDate } from '../utils/dates';
import { cldUrl } from '../utils/cloudinary';
import type { MyProfileDto } from '../types';
import { Container, Section } from '../components/ui/Layout';
import { Button, LinkButton } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { PasswordField, TextField } from '../components/ui/Field';
import { Modal } from '../components/ui/Modal';
import { EmptyState, ErrorState, LoadingRegion, Skeleton } from '../components/ui/States';
import { TabList, TabPanel } from '../components/ui/Tabs';
import { cn } from '../components/ui/cn';

type Tab = 'profile' | 'registrations' | 'giving' | 'prayers';
const TABS: { key: Tab; label: string }[] = [
  { key: 'profile', label: 'Profile' },
  { key: 'registrations', label: 'Events' },
  { key: 'giving', label: 'Giving' },
  { key: 'prayers', label: 'Prayers' },
];
const isTab = (v: string | null): v is Tab => TABS.some((t) => t.key === v);

const PHOTO_MAX_BYTES = 2 * 1024 * 1024;
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const shortDate = (d: string) => lagosFormatDate(d, 'en-US', { year: 'numeric', month: 'short', day: 'numeric' });
const dateTime = (d: string) => lagosFormatDate(d, 'en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

function Status({ tone, children }: { tone: 'success' | 'warning' | 'danger' | 'neutral'; children: ReactNode }) {
  const cls = {
    success: 'bg-success-tint text-success',
    warning: 'bg-warning-tint text-ink',
    danger: 'bg-danger-tint text-danger',
    neutral: 'bg-subtle text-muted',
  }[tone];
  return <span className={cn('inline-block shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold', cls)}>{children}</span>;
}

const donationTone = (s: string | null | undefined) =>
  ({ completed: 'success', pending: 'warning', failed: 'danger' } as const)[s?.toLowerCase() as 'completed'] ?? 'neutral';

function ListSkeleton() {
  return (
    <LoadingRegion label="Loading" className="space-y-3">
      {[0, 1, 2].map((i) => <Skeleton key={i} className="h-24 w-full" />)}
    </LoadingRegion>
  );
}

function Avatar({ profile, size = 'lg' }: { profile: MyProfileDto; size?: 'lg' }) {
  const cls = size === 'lg' ? 'size-20 text-2xl' : '';
  return profile.profilePictureUrl ? (
    <img src={cldUrl(profile.profilePictureUrl, { width: 160, height: 160, crop: 'fill' })} alt="" className={cn('shrink-0 rounded-full object-cover', cls)} />
  ) : (
    <span aria-hidden="true" className={cn('flex shrink-0 items-center justify-center rounded-full bg-plum-tint font-semibold text-plum', cls)}>
      {profile.firstName?.[0]}
      {profile.lastName?.[0]}
    </span>
  );
}

// ── Profile ──────────────────────────────────────────────────────────────────

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-4 sm:grid-cols-[10rem_1fr] sm:gap-6">
      <dt className="text-sm font-medium text-muted">{label}</dt>
      <dd className="min-w-0 text-ink">{children}</dd>
    </div>
  );
}

function ProfileDetails({ profile }: { profile: MyProfileDto }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ firstName: profile.firstName, lastName: profile.lastName, userName: profile.userName });

  const startEdit = () => {
    setForm({ firstName: profile.firstName, lastName: profile.lastName, userName: profile.userName });
    setEditing(true);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.firstName.trim() || !form.lastName.trim()) {
      toast.error('First and last name are required');
      return;
    }
    setSaving(true);
    try {
      const res = await accountApi.updateProfile(form);
      if (res.data.isSuccess && res.data.data) {
        queryClient.invalidateQueries({ queryKey: MY_PROFILE_KEY });
        setEditing(false);
        toast.success('Profile updated');
      }
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card padding="lg">
      <div className="flex items-start justify-between gap-4">
        <h2 className="text-xl">Your details</h2>
        {!editing && <Button variant="secondary" size="sm" onClick={startEdit}>Edit details</Button>}
      </div>
      {editing ? (
        <form onSubmit={save} className="mt-6 grid gap-5 sm:max-w-md">
          <TextField label="First name" autoComplete="given-name" value={form.firstName} onChange={(e) => setForm((p) => ({ ...p, firstName: e.target.value }))} />
          <TextField label="Last name" autoComplete="family-name" value={form.lastName} onChange={(e) => setForm((p) => ({ ...p, lastName: e.target.value }))} />
          <TextField label="Username" autoComplete="username" autoCapitalize="none" value={form.userName} onChange={(e) => setForm((p) => ({ ...p, userName: e.target.value }))} />
          <div className="flex gap-3">
            <Button type="submit" loading={saving}>Save changes</Button>
            <Button variant="ghost" onClick={() => setEditing(false)} disabled={saving}>Cancel</Button>
          </div>
        </form>
      ) : (
        <dl className="mt-2 divide-y divide-line">
          <Row label="Name">{profile.fullName}</Row>
          <Row label="Username">@{profile.userName}</Row>
          <Row label="Email">
            <EmailRow profile={profile} />
          </Row>
          {!!profile.module && <Row label="Community">{profile.module}</Row>}
          <Row label="Member since">{shortDate(profile.createdOn)}</Row>
        </dl>
      )}
    </Card>
  );
}

function EmailRow({ profile }: { profile: MyProfileDto }) {
  const [open, setOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [password, setPassword] = useState('');
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail.trim())) {
      toast.error('Please enter a valid email address');
      return;
    }
    setSending(true);
    try {
      await accountApi.requestEmailChange(newEmail.trim(), password);
      setPassword('');
      setSentTo(newEmail.trim());
      toast.success('Confirmation email sent!');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not send the confirmation email. Please try again.'));
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="break-all">{profile.email}</span>
        {!!profile.emailConfirmed && <Status tone="success">Confirmed</Status>}
        <Button variant="ghost" size="sm" className="-ml-3 sm:ml-auto" onClick={() => { setOpen((v) => !v); setSentTo(null); setNewEmail(''); }} aria-expanded={open}>
          Change email
        </Button>
      </div>
      {!!open && (
        <div className="mt-4 rounded-md border border-line bg-canvas p-4 sm:p-5">
          {sentTo ? (
            <div role="status">
              <p className="font-semibold">Check your new inbox</p>
              <p className="mt-1 text-[0.9375rem] text-body">
                We sent a confirmation link to <span className="font-medium text-ink">{sentTo}</span>. Your email changes when you click it.
                Nothing there? Check spam, or{' '}
                <button type="button" onClick={() => setSentTo(null)} className="font-semibold text-plum underline underline-offset-4">try again</button>.
              </p>
            </div>
          ) : (
            <form onSubmit={submit} className="grid gap-4 sm:max-w-md">
              <p className="text-[0.9375rem] text-body">We’ll send a link to the new address. Your email won’t change until you click it.</p>
              <TextField label="New email address" type="email" autoComplete="email" required value={newEmail} onChange={(e) => setNewEmail(e.target.value)} />
              <PasswordField label="Current password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
              <div className="flex gap-3">
                <Button type="submit" loading={sending} disabled={!newEmail.trim() || !password || newEmail.trim() === profile.email}>Send confirmation link</Button>
                <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
              </div>
            </form>
          )}
        </div>
      )}
    </>
  );
}

function PhotoDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const queryClient = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [dragging, setDragging] = useState(false);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) return void toast.error('Please choose a JPG, PNG or WEBP image.');
    if (file.size > PHOTO_MAX_BYTES) return void toast.error('The image must be 2 MB or smaller.');
    setSaving(true);
    try {
      // The API validates, re-encodes and stores the image, then saves it on our account.
      const res = await mediaApi.uploadProfilePicture(file);
      if (res.data.isSuccess && res.data.data?.profilePictureUrl) {
        queryClient.invalidateQueries({ queryKey: MY_PROFILE_KEY });
        toast.success('Profile picture updated');
        onClose();
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update picture'));
    } finally {
      setSaving(false);
      if (input.current) input.current.value = '';
    }
  };

  return (
    <Modal open={open} onClose={() => !saving && onClose()} title="Change your photo" description="JPG, PNG or WEBP, up to 2 MB.">
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); upload(e.dataTransfer.files?.[0]); }}
        className={cn('rounded-lg border-2 border-dashed p-8 text-center transition-colors', dragging ? 'border-plum bg-plum-tint' : 'border-line-strong')}
      >
        <p className="text-body">{saving ? 'Uploading…' : 'Drag a photo here, or'}</p>
        <Button className="mt-4" loading={saving} onClick={() => input.current?.click()}>Choose a photo</Button>
        <input ref={input} type="file" accept={PHOTO_TYPES.join(',')} className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => upload(e.target.files?.[0])} />
      </div>
    </Modal>
  );
}

// ── Lists ────────────────────────────────────────────────────────────────────

function Registrations() {
  const q = useQuery({ queryKey: ['myRegistrations'], queryFn: () => accountApi.getMyRegistrations().then((r) => r.data.data ?? []) });
  if (q.isLoading) return <ListSkeleton />;
  if (q.isError) return <ErrorState action={<Button variant="secondary" onClick={() => q.refetch()}>Try again</Button>} />;
  if (!q.data?.length) return <EmptyState title="You haven’t registered for any events yet." action={<LinkButton to="/events" variant="secondary">See upcoming events</LinkButton>} />;
  return (
    <ul className="space-y-3">
      {q.data.map((r) => (
        <li key={r.id} className="flex gap-4 rounded-lg border border-line bg-surface p-4 sm:p-5">
          {!!r.eventImageUrl && <img src={cldUrl(r.eventImageUrl, { width: 192, height: 192, crop: 'fill' })} alt="" loading="lazy" className="size-16 shrink-0 rounded-md object-cover sm:size-20" />}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h3 className="text-lg font-semibold leading-snug">{r.eventTitle}</h3>
              {r.eventIsCancelled ? <Status tone="danger">Event cancelled</Status> : <Status tone="success">Registered</Status>}
            </div>
            <p className="mt-1 text-[0.9375rem] text-body">
              {shortDate(r.eventStartDate)} · {r.eventLocation}
            </p>
            <p className="mt-1 text-sm text-muted">Registered {shortDate(r.registeredAt)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function Giving() {
  const q = useQuery({ queryKey: ['myDonations'], queryFn: () => accountApi.getMyDonations().then((r) => r.data.data ?? []) });
  if (q.isLoading) return <ListSkeleton />;
  if (q.isError) return <ErrorState action={<Button variant="secondary" onClick={() => q.refetch()}>Try again</Button>} />;
  const gifts = q.data ?? [];
  if (!gifts.length) return <EmptyState title="No gifts recorded yet." description="Gifts made online will show here." action={<LinkButton to="/give" variant="secondary">Ways to give</LinkButton>} />;
  const completedNgn = gifts.filter((d) => d.status === 'Completed' && d.currency === 'NGN');
  const totals = [
    { label: 'Given (NGN, completed)', value: completedNgn.length ? `₦${completedNgn.reduce((s, d) => s + d.amount, 0).toLocaleString()}` : '—' },
    { label: 'Completed gifts', value: gifts.filter((d) => d.status === 'Completed').length },
    { label: 'All gifts', value: gifts.length },
  ];
  return (
    <>
      <dl className="mb-6 grid gap-3 sm:grid-cols-3">
        {totals.map((t) => (
          <div key={t.label} className="rounded-lg border border-line bg-surface p-4">
            <dt className="text-sm text-muted">{t.label}</dt>
            <dd className="mt-1 text-2xl font-semibold tnum">{t.value}</dd>
          </div>
        ))}
      </dl>
      <ul className="space-y-3">
        {gifts.map((d) => (
          <li key={d.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-line bg-surface p-4 sm:p-5">
            <div className="min-w-0">
              <h3 className="font-semibold">{d.donationType}</h3>
              <p className="mt-1 text-sm text-body">
                {d.paymentMethod} · {dateTime(d.createdAt)}
                {!!d.eventTitle && <> · For {d.eventTitle}</>}
              </p>
              <p className="mt-1 break-all font-mono text-xs text-muted">Ref {d.transactionReference}</p>
            </div>
            <div className="text-right">
              <p className="text-lg font-semibold tnum">{d.currency} {(d.amount ?? 0).toLocaleString()}</p>
              <Status tone={donationTone(d.status)}>{d.status}</Status>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

function Prayers() {
  const q = useQuery({ queryKey: ['myPrayers'], queryFn: () => accountApi.getMyPrayerRequests().then((r) => r.data.data ?? []) });
  if (q.isLoading) return <ListSkeleton />;
  if (q.isError) return <ErrorState action={<Button variant="secondary" onClick={() => q.refetch()}>Try again</Button>} />;
  if (!q.data?.length) return <EmptyState title="You haven’t sent any prayer requests yet." action={<LinkButton to="/prayer-request" variant="secondary">Send a prayer request</LinkButton>} />;
  return (
    <ul className="space-y-3">
      {q.data.map((p) => (
        <li key={p.id} className="rounded-lg border border-line bg-surface p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <time dateTime={p.createdAt} className="text-sm text-muted">{shortDate(p.createdAt)}</time>
            {p.isAttendedTo ? <Status tone="success">Attended to</Status> : <Status tone="neutral">Received</Status>}
          </div>
          <p className="mt-2 whitespace-pre-wrap text-body">{p.content}</p>
        </li>
      ))}
    </ul>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function UserDashboard() {
  const { data: profile, isLoading, isError, refetch } = useMyProfile();
  const [params, setParams] = useSearchParams();
  const tab: Tab = isTab(params.get('tab')) ? (params.get('tab') as Tab) : 'profile';
  const setTab = (t: Tab) => setParams(t === 'profile' ? {} : { tab: t }, { replace: true });
  const [photoOpen, setPhotoOpen] = useState(false);

  return (
    <>
      <Helmet>
        <title>My account · Global Flame Ministry</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <Section space="none" className="pt-10 sm:pt-14">
        <Container size="narrow">
          {isLoading ? (
            <LoadingRegion label="Loading your account" className="flex items-center gap-5">
              <Skeleton className="size-20 rounded-full" />
              <Skeleton className="h-9 w-56" />
            </LoadingRegion>
          ) : isError || !profile ? (
            <ErrorState action={<Button variant="secondary" onClick={() => refetch()}>Try again</Button>} />
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-5">
                <Avatar profile={profile} />
                <div className="min-w-0">
                  <h1 className="text-3xl sm:text-4xl">{profile.fullName}</h1>
                  <Button variant="ghost" size="sm" className="-ml-3 mt-1" onClick={() => setPhotoOpen(true)}>Change photo</Button>
                </div>
              </div>
              {!!profile.roles?.includes('Admin') && (
                <Card variant="flat" className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[0.9375rem] text-body">You have admin access to this website.</p>
                  <LinkButton to="/admin" size="sm">Open the admin dashboard</LinkButton>
                </Card>
              )}
              <TabList id="account" label="Your account" tabs={TABS} value={tab} onChange={setTab} className="mt-8" />
              <PhotoDialog open={photoOpen} onClose={() => setPhotoOpen(false)} />
            </>
          )}
        </Container>
      </Section>
      {!!profile && (
        <Section space="none" className="pb-16 pt-8 sm:pb-24 sm:pt-10">
          <Container size="narrow">
            <TabPanel id="account" tab={tab}>
              {tab === 'profile' && (
                <div className="space-y-6">
                  <ProfileDetails profile={profile} />
                  <NewsletterToggle />
                  <ChangePasswordForm />
                </div>
              )}
              {tab === 'registrations' && <Registrations />}
              {tab === 'giving' && <Giving />}
              {tab === 'prayers' && <Prayers />}
            </TabPanel>
          </Container>
        </Section>
      )}
    </>
  );
}
