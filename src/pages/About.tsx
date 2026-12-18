import SEO from '../components/SEO';
import { Link } from 'react-router-dom';
import { responsive } from '../utils/responsiveImage';
import { BELIEFS, LEADERS, MANDATE, MILESTONES, MISSION, STORY, aboutNeighbours } from '../content/church';
import { Container, Section, SectionHeading } from '../components/ui/Layout';
import { ArrowLink, LinkButton } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Photo } from '../components/ui/Photo';
import { PageHeader, PageNav } from '../components/ui/Page';

const LEADER_CARDS = [
  { ...LEADERS.senior, to: '/senior-pastor', image: responsive('priest.jpeg'), body: 'Founding Senior Pastor. Apostolic boldness and pastoral warmth, as at home in prayer as on the platform.' },
  { ...LEADERS.co, to: '/co-pastor', image: responsive('mummy.jpg'), body: 'Leads the Daughters of Honour and pioneered the annual Royal Priesthood International Conference.' },
];

export default function About() {
  return (
    <>
      <SEO page="/about" />
      <PageHeader
        crumbs={[{ to: '/', label: 'Home' }]}
        crumbLabel="About us"
        eyebrow="Apostolic and prophetic · Since 1999"
        title="About Global Flame Ministry"
        lead={`A church in Jos, Nigeria, raising a people of power ${MANDATE.charAt(0).toLowerCase()}${MANDATE.slice(1)}`}
        aside={<Photo image={responsive('auditorium.jpg')} alt="The Global Flame auditorium at night" sizes="(min-width: 1024px) 520px, 100vw" ratio="aspect-[4/3]" priority />}
      />

      <Section>
        <Container className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <h2 className="text-2xl sm:text-[2.25rem] sm:leading-[1.15]">Our story</h2>
            <p className="mt-4 text-body">{STORY}</p>
            <ArrowLink to="/our-story" className="mt-6">Read the full story</ArrowLink>
          </div>
          <ol className="space-y-6 lg:col-span-7">
            {MILESTONES.map((m) => (
              <li key={m.year} className="grid grid-cols-[4.5rem_1fr] gap-4 border-t border-line pt-5">
                <span className="text-xl font-bold tracking-[-0.02em] text-plum tnum">{m.year}</span>
                <div>
                  <h3 className="text-lg font-semibold">{m.title}</h3>
                  <p className="mt-1 text-body">{m.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </Container>
      </Section>

      <Section tone="surface" className="border-y border-line">
        <Container>
          <SectionHeading title="Our pastors" lead="Husband and wife, leading Global Flame together under the direction of the Holy Spirit." />
          <ul className="grid gap-6 md:grid-cols-2">
            {LEADER_CARDS.map((l) => (
              <li key={l.to}>
                <Link to={l.to} className="group grid overflow-hidden rounded-lg border border-line bg-surface transition-colors hover:border-line-strong sm:grid-cols-[11rem_1fr]">
                  <Photo image={l.image} alt={l.name} sizes="(min-width: 640px) 176px, 100vw" ratio="aspect-[4/3] sm:aspect-auto sm:h-full" position="50% 20%" rounded={false} />
                  <div className="p-5 sm:p-6">
                    <p className="text-xs font-semibold uppercase tracking-[0.1em] text-plum">{l.role}</p>
                    <h3 className="mt-1.5 text-xl font-semibold group-hover:text-plum">{l.name}</h3>
                    <p className="mt-2 text-[0.9375rem] text-body">{l.body}</p>
                    <span className="mt-4 inline-block font-semibold text-plum">Read more<span aria-hidden="true"> →</span></span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </Section>

      <Section>
        <Container className="grid gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 className="text-2xl sm:text-[2.25rem] sm:leading-[1.15]">Our mission</h2>
            <p className="mt-4 text-body">{MISSION}</p>
            <ArrowLink to="/our-mission" className="mt-6">Mission and vision</ArrowLink>
          </div>
          <div>
            <h2 className="text-2xl sm:text-[2.25rem] sm:leading-[1.15]">What we believe</h2>
            <ul className="mt-4 space-y-3">
              {BELIEFS.map((b) => (
                <li key={b.title} className="border-t border-line pt-3">
                  <span className="font-semibold text-ink">{b.title}.</span> <span className="text-body">{b.body}</span>
                </li>
              ))}
            </ul>
            <ArrowLink to="/core-beliefs" className="mt-6">All nine convictions</ArrowLink>
          </div>
        </Container>
      </Section>

      <Section space="sm" className="pt-0">
        <Container>
          <Card padding="lg" className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl">Come and worship with us</h2>
              <p className="mt-1 text-body">Power Service on Tuesday at 3:00 PM, Morning Glory on Saturday at 6:30 AM.</p>
            </div>
            <LinkButton to="/plan-your-visit" className="shrink-0">Plan your visit</LinkButton>
          </Card>
          <PageNav {...aboutNeighbours('/about')} />
        </Container>
      </Section>
    </>
  );
}
