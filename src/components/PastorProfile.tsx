import type { ReactNode } from 'react';
import type { ResponsiveSource } from '../assets/optimized/types';
import { aboutNeighbours } from '../content/church';
import { Container, Section } from './ui/Layout';
import { Photo } from './ui/Photo';
import { PageHeader, PageNav, Prose } from './ui/Page';

type Props = { path: string; role: string; name: string; lead: string; image: ResponsiveSource; children: ReactNode };

/** Shared layout for the senior and co-pastor pages: portrait beside the biography. */
export default function PastorProfile({ path, role, name, lead, image, children }: Props) {
  return (
    <>
      <PageHeader crumbs={[{ to: '/', label: 'Home' }, { to: '/about', label: 'About' }]} crumbLabel={role} eyebrow={role} title={name} lead={lead} />
      <Section>
        <Container className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-[calc(var(--nav-h)+2rem)]">
              <Photo image={image} alt={name} sizes="(min-width: 1024px) 480px, 100vw" ratio="aspect-[4/5]" position="50% 15%" priority />
            </div>
          </div>
          <div className="lg:col-span-7">
            <Prose>{children}</Prose>
            <PageNav {...aboutNeighbours(path)} />
          </div>
        </Container>
      </Section>
    </>
  );
}
