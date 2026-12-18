import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { Container, Section } from '../components/ui/Layout';
import { LinkButton } from '../components/ui/Button';

const PLACES = [
  { to: '/sermons', label: 'Sermons', note: 'Watch or listen to recent messages' },
  { to: '/events', label: 'Events', note: 'What’s coming up at church' },
  { to: '/plan-your-visit', label: 'Plan your visit', note: 'Service times and directions' },
  { to: '/contact', label: 'Contact us', note: 'Ask us anything' },
];

export default function NotFoundPage() {
  return (
    <Section>
      <SEO title="Page not found" description="This page does not exist or has moved." noindex />
      <Container size="narrow">
        <p className="text-sm font-semibold uppercase tracking-[0.12em] text-muted">Error 404</p>
        <h1 className="mt-3 text-3xl sm:text-4xl">We couldn’t find that page.</h1>
        <p className="mt-4 text-lg text-body">It may have moved, or the link may be mistyped. These might help:</p>
        <ul className="mt-8 divide-y divide-line border-y border-line">
          {PLACES.map((p) => (
            <li key={p.to}>
              <Link to={p.to} className="group flex flex-col gap-0.5 py-4 sm:flex-row sm:items-baseline sm:justify-between">
                <span className="font-semibold text-ink group-hover:text-plum group-hover:underline group-hover:underline-offset-4">{p.label}</span>
                <span className="text-[0.9375rem] text-muted">{p.note}</span>
              </Link>
            </li>
          ))}
        </ul>
        <LinkButton to="/" className="mt-8">Go to the home page</LinkButton>
      </Container>
    </Section>
  );
}
