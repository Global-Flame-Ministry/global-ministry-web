import SEO from '../components/SEO';
import { ALL_BELIEFS, aboutNeighbours } from '../content/church';
import { Container, Section } from '../components/ui/Layout';
import { PageHeader, PageNav } from '../components/ui/Page';

export default function CoreBeliefs() {
  return (
    <>
      <SEO page="/core-beliefs" />
      <PageHeader
        crumbs={[{ to: '/', label: 'Home' }, { to: '/about', label: 'About' }]}
        crumbLabel="What we believe"
        eyebrow="Core beliefs"
        title="What we stand on"
        lead="These foundational beliefs are not negotiable. They are the bedrock on which Global Flame Ministry was built and on which it continues to stand."
      />
      <Section>
        <Container>
          <ol className="grid gap-x-12 gap-y-10 md:grid-cols-2">
            {ALL_BELIEFS.map((b, i) => (
              <li key={b.title} className="border-t border-line pt-6">
                <p className="text-sm font-semibold text-muted tnum">{String(i + 1).padStart(2, '0')}</p>
                <h2 className="mt-2 text-xl font-semibold">{b.title}</h2>
                <p className="mt-2 text-body">{b.body}</p>
              </li>
            ))}
          </ol>
          <div className="max-w-3xl"><PageNav {...aboutNeighbours('/core-beliefs')} /></div>
        </Container>
      </Section>
    </>
  );
}
