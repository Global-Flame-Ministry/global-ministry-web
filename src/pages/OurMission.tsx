import SEO from '../components/SEO';
import { responsive } from '../utils/responsiveImage';
import { MISSION, VISION, aboutNeighbours } from '../content/church';
import { Container, Section } from '../components/ui/Layout';
import { Card } from '../components/ui/Card';
import { Photo } from '../components/ui/Photo';
import { PageHeader, PageNav, PullQuote } from '../components/ui/Page';

export default function OurMission() {
  return (
    <>
      <SEO page="/our-mission" />
      <PageHeader
        crumbs={[{ to: '/', label: 'Home' }, { to: '/about', label: 'About' }]}
        crumbLabel="Our mission"
        eyebrow="Who we are"
        title="Our mission and vision"
        lead="The heartbeat of our ministry: why we exist and where God is leading us."
        aside={<Photo image={responsive('auditoruimout.jpg')} alt="The Global Flame auditorium and grounds from above" sizes="(min-width: 1024px) 520px, 100vw" ratio="aspect-[4/3]" priority />}
      />
      <Section>
        <Container>
          <div className="grid gap-6 md:grid-cols-2">
            <Card padding="lg">
              <h2 className="text-2xl">Our mission</h2>
              <p className="mt-4 text-body">{MISSION}</p>
            </Card>
            <Card padding="lg">
              <h2 className="text-2xl">Our vision</h2>
              <p className="mt-4 text-body">{VISION}</p>
            </Card>
          </div>
          <PullQuote className="mx-auto max-w-3xl">“Impacting lives, transforming nations, advancing God’s Kingdom.”</PullQuote>
          <div className="mx-auto max-w-3xl"><PageNav {...aboutNeighbours('/our-mission')} /></div>
        </Container>
      </Section>
    </>
  );
}
