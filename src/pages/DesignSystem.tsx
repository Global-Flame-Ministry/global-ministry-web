import { useState, type ReactNode } from 'react';
import { Helmet } from 'react-helmet-async';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import { Container, Eyebrow, Section, SectionHeading } from '../components/ui/Layout';
import { ArrowLink, Button, LinkButton } from '../components/ui/Button';
import { Card, MetaLine, Tag } from '../components/ui/Card';
import { Checkbox, SelectField, TextArea, TextField } from '../components/ui/Field';
import { Modal } from '../components/ui/Modal';
import { EmptyState, ErrorState, LoadingRegion, Skeleton, SuccessState } from '../components/ui/States';
import { Pagination } from '../components/ui/Pagination';
import { DataTable, type Column } from '../components/ui/DataTable';
import { notify } from '../components/ui/notify';
import { Photo } from '../components/ui/Photo';
import { cn } from '../components/ui/cn';
import { SermonCard, SermonCardSkeleton } from '../components/cards/SermonCard';
import { EventRow, EventRowSkeleton } from '../components/cards/EventCard';
import { responsive } from '../utils/responsiveImage';
import type { EventDto, SermonDto } from '../types';

/**
 * /design-system — dev only (see App.tsx). The tokens and every component in one page, so the look
 * can be judged and the plum chosen before pages are built. Sample data below is fake on purpose.
 */

const PLUMS = {
  a: { name: 'Aubergine', hex: '#4A1D4F', hover: '#3A1640', note: 'Deeper and quieter. Closest to the brief.' },
  b: { name: 'Mulberry', hex: '#5A2A55', hover: '#47213F', note: 'A touch lighter and warmer; reads more clearly as plum on phones.' },
} as const;

const NEUTRALS: Array<[string, string, string]> = [
  ['canvas', '#FAF9F7', 'Page background'],
  ['surface', '#FFFFFF', 'Cards, inputs'],
  ['subtle', '#F3F1EE', 'Quiet fills, skeletons'],
  ['line', '#E7E5E4', 'Hairline borders'],
  ['line-strong', '#D6D3D1', 'Dividers'],
  ['control', '#8C8580', 'Input borders (3:1)'],
  ['muted', '#6F6964', 'Secondary text · 5.1:1'],
  ['body', '#44403C', 'Body text · 9.8:1'],
  ['ink', '#1C1917', 'Headings · 16.6:1'],
];
const ACCENTS: Array<[string, string, string]> = [
  ['gold', '#C9973F', 'Rare highlight, dark only'],
  ['night', '#1A1517', 'Hero scrim, footer'],
  ['night-2', '#241E20', 'Cards on dark'],
  ['success', '#2F6B3A', 'Success text'],
  ['warning', '#8A5A00', 'Warning text'],
  ['danger', '#B42318', 'Errors · 6.6:1'],
];

const sampleSermon: SermonDto = {
  id: 1, slug: 'sample', title: 'The Royal Priesthood', speaker: 'Apostle Danjuma Musa', series: 'Royal Priesthood International Conference',
  description: '', speakerImageUrl: null, imageUrl: null, videoUrl: 'https://www.youtube.com/watch?v=QBquuAKzGyk', audioUrl: null,
  sermonDate: '2026-05-09', isPublished: true, isFeatured: true, category: 'Conference', createdOn: '2026-05-09',
};
const sampleEvent: EventDto = {
  id: 1, slug: 'sample', title: '[Next conference name]', description: null, startDate: '2027-05-07T16:00:00Z', endDate: '2027-05-10T20:00:00Z',
  location: 'Global Flame auditorium, Jos', imageUrl: null, ministryId: null, ministryName: null, ministrySlug: null, module: 'Ministry',
  isCancelled: false, isFeaturedOnHome: true, acceptsRegistrations: true, acceptsDonations: true, donationLabel: null,
  conferenceTheme: null, anchorScripture: null, anchorScriptureReference: null, createdOn: '2026-01-01',
};
type Row = { id: number; name: string; email: string; status: 'Approved' | 'Pending' | 'Rejected'; date: string };
const rows: Row[] = [
  { id: 1, name: 'Grace A.', email: 'grace@example.com', status: 'Approved', date: '12 Dec 2026' },
  { id: 2, name: 'Daniel O.', email: 'daniel@example.com', status: 'Pending', date: '11 Dec 2026' },
  { id: 3, name: 'Ruth M.', email: 'ruth@example.com', status: 'Rejected', date: '9 Dec 2026' },
];
const columns: Column<Row>[] = [
  { key: 'name', header: 'Name', cell: (r) => <span className="font-medium text-ink">{r.name}</span> },
  { key: 'email', header: 'Email', cell: (r) => r.email },
  { key: 'status', header: 'Status', cell: (r) => <Tag tone={r.status === 'Approved' ? 'success' : r.status === 'Pending' ? 'warning' : 'danger'}>{r.status}</Tag> },
  { key: 'date', header: 'Received', cell: (r) => <span className="tnum">{r.date}</span>, align: 'right' },
];

function Block({ title, children, note }: { title: string; children: ReactNode; note?: ReactNode }) {
  return (
    <section className="border-t border-line py-12 first:border-0 first:pt-0">
      <h2 className="text-2xl">{title}</h2>
      {!!note && <p className="mt-2 max-w-2xl text-body">{note}</p>}
      <div className="mt-8">{children}</div>
    </section>
  );
}

function Swatch({ name, hex, note, dark }: { name: string; hex: string; note: string; dark?: boolean }) {
  return (
    <div className="overflow-hidden rounded-lg border border-line bg-surface">
      <div className="h-16" style={{ background: hex }} />
      <div className="p-3">
        <p className="text-sm font-semibold text-ink">{name}</p>
        <p className="text-xs text-muted tnum">{hex}{dark ? '' : ''}</p>
        <p className="mt-1 text-xs text-body">{note}</p>
      </div>
    </div>
  );
}

export default function DesignSystem() {
  const [plum, setPlum] = useState<'a' | 'b'>('a');
  const [modal, setModal] = useState(false);
  const [page, setPage] = useState(3);

  return (
    <div data-plum={plum} className="min-h-screen bg-canvas">
      <Helmet><title>Design system (dev only)</title><meta name="robots" content="noindex" /></Helmet>
      <Navbar />
      <Section space="sm" className="border-b border-line bg-surface">
        <Container>
          <Eyebrow className="mb-3">Development only · not linked or built</Eyebrow>
          <h1 className="text-3xl sm:text-4xl">Design system</h1>
          <p className="mt-3 max-w-2xl text-lg text-body">
            Tokens and components for the redesign. Warm neutrals carry the page; one plum marks what you can act on; gold appears only on dark.
          </p>
        </Container>
      </Section>

      <Section space="sm">
        <Container>
          <Block
            title="1 · Choose the plum"
            note="Both pass AA with white text (13.3:1 and 11.1:1). Press one to preview it across this whole page, including the nav, buttons, links and tags."
          >
            <div className="grid gap-6 md:grid-cols-2">
              {(['a', 'b'] as const).map((k) => {
                const p = PLUMS[k];
                return (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={plum === k}
                    onClick={() => setPlum(k)}
                    data-plum={k}
                    className={cn('rounded-lg border-2 bg-surface p-5 text-left transition-colors', plum === k ? 'border-plum' : 'border-line hover:border-line-strong')}
                  >
                    <div className="flex items-center gap-4">
                      <span className="size-16 shrink-0 rounded-md" style={{ background: p.hex }} aria-hidden="true" />
                      <span>
                        <span className="block text-lg font-semibold text-ink">Option {k.toUpperCase()} · {p.name}</span>
                        <span className="block text-sm text-muted tnum">{p.hex} · hover {p.hover}</span>
                      </span>
                    </div>
                    <p className="mt-3 text-[0.9375rem] text-body">{p.note}</p>
                    <span className="mt-4 flex flex-wrap items-center gap-3" aria-hidden="true">
                      <span className="inline-flex min-h-11 items-center rounded-md bg-plum px-5 text-[0.9375rem] font-semibold text-white">Plan your visit</span>
                      <span className="font-semibold text-plum underline underline-offset-4">Browse all messages</span>
                      <Tag tone="plum">Featured</Tag>
                    </span>
                    <span className="mt-4 block text-sm font-semibold text-plum">{plum === k ? 'Previewing this one' : 'Press to preview'}</span>
                  </button>
                );
              })}
            </div>
          </Block>

          <Block title="2 · Colour" note="No purple-tinted greys. Plum stays under about 10% of any screen: buttons, links, the active nav item and small marks.">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-[0.12em] text-muted">Neutrals</h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {NEUTRALS.map(([n, h, note]) => <Swatch key={n} name={n} hex={h} note={note} />)}
            </div>
            <h3 className="mb-3 mt-8 text-sm font-semibold uppercase tracking-[0.12em] text-muted">Accents and status</h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {ACCENTS.map(([n, h, note]) => <Swatch key={n} name={n} hex={h} note={note} />)}
            </div>
          </Block>

          <Block title="3 · Type" note="Inter (self-hosted, 69 KB) with cv02, cv03, cv04 and cv11. Body 17px / 1.65. Headings bold with −0.02em tracking. Six sizes in use.">
            <div className="space-y-6">
              <div><p className="mb-1 text-xs text-muted tnum">Display · 60–68 / 1.04</p><p className="text-4xl font-bold tracking-[-0.02em] text-ink">Raising a people of power.</p></div>
              <div><p className="mb-1 text-xs text-muted tnum">H1 · 44 / 1.1</p><p className="text-3xl font-bold tracking-[-0.02em] text-ink">Sermons and teachings</p></div>
              <div><p className="mb-1 text-xs text-muted tnum">H2 · 32–36 / 1.15</p><p className="text-2xl font-bold tracking-[-0.02em] text-ink sm:text-[2.25rem]">The Word, for this season</p></div>
              <div><p className="mb-1 text-xs text-muted tnum">H3 · 20–24 / 1.3</p><p className="text-xl font-semibold text-ink">Find your place to belong</p></div>
              <div><p className="mb-1 text-xs text-muted tnum">Lead · 20 / 1.5</p><p className="max-w-2xl text-lg text-body">Watch, listen and grow. Messages from Power Service, Morning Glory and our conferences.</p></div>
              <div><p className="mb-1 text-xs text-muted tnum">Body · 17 / 1.65</p><p className="max-w-2xl text-body">Global Flame Ministry began on 25 December 1999 and was registered with the Corporate Affairs Commission in 2007. Under the leadership of Apostle Danjuma Musa and Pastor Faith Danjuma, it has one mandate.</p></div>
              <div><p className="mb-1 text-xs text-muted tnum">Small · 15 / 1.55</p><p className="text-sm text-muted">Apostle Danjuma Musa · 9 May 2026</p></div>
              <div><p className="mb-1 text-xs text-muted tnum">Eyebrow · 13 caps, used sparingly</p><Eyebrow>Our story</Eyebrow></div>
            </div>
          </Block>

          <Block title="4 · Buttons and links" note="8px radius, 44px minimum height. One primary per view.">
            <div className="flex flex-wrap items-center gap-3">
              <Button>Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="ghost">Ghost</Button>
              <Button loading>Saving</Button>
              <Button disabled>Disabled</Button>
              <Button variant="danger">Delete</Button>
              <Button size="sm">Small</Button>
              <Button size="lg">Large</Button>
              <ArrowLink to="/sermons">Browse all messages</ArrowLink>
            </div>
            <div className="on-night mt-6 flex flex-wrap items-center gap-3 rounded-lg bg-night p-6">
              <LinkButton to="/plan-your-visit" variant="on-night">On dark</LinkButton>
              <LinkButton to="/sermons" variant="on-night-outline">On dark outline</LinkButton>
              <Eyebrow>Gold eyebrow on dark</Eyebrow>
            </div>
          </Block>

          <Block title="5 · Form fields" note="Label always above. Hint under the label. Errors under the field, in words, linked for screen readers.">
            <div className="grid max-w-3xl gap-5 sm:grid-cols-2">
              <TextField label="Full name" placeholder="Your name" required />
              <TextField label="Email" defaultValue="grace@" error="Enter a full email address, like name@example.com" />
              <TextField label="Phone (WhatsApp)" hint="Optional. For reminders only." type="tel" />
              <TextField label="Disabled" disabled defaultValue="Read only" />
              <SelectField label="Speaker"><option>All speakers</option><option>Apostle Danjuma Musa</option></SelectField>
              <TextArea label="Prayer request" hint="Only the prayer team reads this." rows={3} wrapperClassName="sm:col-span-2" />
              <Checkbox label="Keep my request private" hint="We won’t share your name." className="sm:col-span-2" />
            </div>
          </Block>

          <Block title="6 · Cards and tags" note="12px radius, hairline border, no shadows. Pills only for tags.">
            <div className="mb-6 flex flex-wrap gap-2">
              <Tag tone="success">Published</Tag><Tag tone="plum">Featured</Tag><Tag>Draft</Tag><Tag tone="warning">Pending</Tag><Tag tone="danger">Cancelled</Tag>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              <Card><h3 className="text-lg font-semibold">Default card</h3><p className="mt-2 text-body">White, hairline border.</p></Card>
              <Card variant="flat"><h3 className="text-lg font-semibold">Flat card</h3><p className="mt-2 text-body">Quotes, notes, side panels.</p></Card>
              <Card variant="night"><h3 className="text-lg font-semibold text-on-night">Night card</h3><p className="mt-2 text-on-night-muted">Only inside the dark band.</p></Card>
            </div>
            <div className="mt-6 grid gap-6 md:grid-cols-3">
              <SermonCard sermon={sampleSermon} />
              <div className="space-y-3 md:col-span-2">
                <EventRow event={sampleEvent} emphasis />
                <EventRow event={{ ...sampleEvent, id: 2, title: '[Ministry gathering name]', ministryName: 'Daughters of Honour', startDate: '2027-06-14T09:00:00Z', endDate: '2027-06-14T12:00:00Z' }} />
                <SermonCard sermon={sampleSermon} layout="row" />
              </div>
            </div>
            <div className="mt-6 grid gap-6 sm:grid-cols-2">
              <Photo image={responsive('worship.jpg')} alt="Worship at Global Flame" sizes="600px" ratio="aspect-[3/2]" />
              <div>
                <MetaLine parts={['Conference', 'Video', '58 min']} />
                <p className="mt-3 text-body">Photos use the optimised pipeline (AVIF/WebP, srcset, intrinsic size) inside a 12px frame. Flyers are never cropped.</p>
              </div>
            </div>
          </Block>

          <Block title="7 · States" note="Skeleton while loading, never “No sermons yet”. Empty states appear only after data has loaded and is truly empty, and always offer a next step.">
            <div className="grid gap-6 lg:grid-cols-2">
              <LoadingRegion label="Loading example" className="space-y-3">
                <SermonCardSkeleton layout="row" />
                <EventRowSkeleton />
                <Skeleton className="h-4 w-2/3" />
              </LoadingRegion>
              <div className="space-y-4">
                <EmptyState title="No messages match “grace”." description="Try another word, or clear the filters." action={<Button variant="secondary">Clear filters</Button>} />
                <ErrorState action={<Button variant="secondary">Try again</Button>} />
                <SuccessState title="You’re registered." description="We’ve sent a confirmation to grace@example.com." />
              </div>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button variant="secondary" onClick={() => notify.success('Saved')}>Show success toast</Button>
              <Button variant="secondary" onClick={() => notify.error('Couldn’t save. Try again.')}>Show error toast</Button>
              <Button variant="secondary" onClick={() => setModal(true)}>Open modal</Button>
            </div>
          </Block>

          <Block title="8 · Pagination and admin table" note="The table becomes label/value cards under 768px, so nothing scrolls sideways on a phone.">
            <Pagination page={page} totalPages={12} onChange={setPage} label="Example pages" />
            <div className="mt-8">
              <DataTable
                caption="Testimonies"
                columns={columns}
                rows={rows}
                rowKey={(r) => r.id}
                actions={(r) => <Button variant="secondary" size="sm" aria-label={`Review ${r.name}`}>Review</Button>}
              />
            </div>
          </Block>

          <Block title="9 · Space, radius, breakpoints">
            <SectionHeading title="Section heading" lead="The standard heading block, with an optional action on the right." action={<ArrowLink to="/">Action</ArrowLink>} />
            <dl className="grid gap-4 text-[0.9375rem] sm:grid-cols-3">
              <div><dt className="font-semibold text-ink">Spacing</dt><dd className="text-body">4px steps. Sections 48/72/96px on phones, 64/96/128px from 1024px.</dd></div>
              <div><dt className="font-semibold text-ink">Radius</dt><dd className="text-body">6 small · 8 controls · 12 cards · full for tags only.</dd></div>
              <div><dt className="font-semibold text-ink">Grid and breakpoints</dt><dd className="text-body">12 columns, 1280px max, 20/32px gutters. 400 · 640 · 768 · 1024 · 1280.</dd></div>
            </dl>
          </Block>
        </Container>
      </Section>
      <Footer />

      <Modal
        open={modal}
        onClose={() => setModal(false)}
        title="Share a testimony"
        description="Tell us what God has done."
        footer={<><Button variant="secondary" onClick={() => setModal(false)}>Cancel</Button><Button onClick={() => setModal(false)}>Send</Button></>}
      >
        <div className="space-y-4">
          <TextField label="Your name" />
          <TextArea label="Your testimony" rows={4} />
        </div>
      </Modal>
    </div>
  );
}
