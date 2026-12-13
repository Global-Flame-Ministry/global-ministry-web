import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import SEO from '../components/SEO';
import { bookApi } from '../api/bookApi';
import type { BookDto } from '../types';
import { cldSrcSet, cldUrl, isCloudinaryImage } from '../utils/cloudinary';
import { Container, Section } from '../components/ui/Layout';
import { Button, LinkButton } from '../components/ui/Button';
import { Tag } from '../components/ui/Card';
import { EmptyState, ErrorState, LoadingRegion, Skeleton } from '../components/ui/States';
import { PageHeader } from '../components/ui/Page';

const STEP = 12;

/** A book with its buy links right on the card (Selar first: it takes Naira). */
function Book({ book }: { book: BookDto }) {
  const cld = isCloudinaryImage(book.coverImageUrl);
  const price = book.price ? `${book.currency} ${book.price.toLocaleString()}` : null;
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-lg border border-line bg-surface">
      <div className="relative aspect-[4/5] bg-subtle">
        {book.coverImageUrl ? (
          <img
            src={cld ? cldUrl(book.coverImageUrl, { width: 480 }) : book.coverImageUrl}
            srcSet={cld ? cldSrcSet(book.coverImageUrl, 480) : undefined}
            sizes="(min-width: 1024px) 300px, 50vw"
            alt={`Cover of ${book.title}`}
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full object-contain p-4"
          />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-muted">{book.title}</span>
        )}
        {!!book.isFeatured && <Tag tone="plum" className="absolute left-3 top-3">Featured</Tag>}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h2 className="text-lg font-semibold leading-snug tracking-[-0.01em]">{book.title}</h2>
        <p className="mt-1 text-sm text-muted">{book.author}</p>
        {!!book.description && <p className="mt-2 line-clamp-3 text-[0.9375rem] text-body">{book.description}</p>}
        <div className="mt-auto pt-4">
          {!!price && <p className="mb-3 font-semibold text-ink tnum">{price}</p>}
          {book.selarUrl || book.amazonUrl ? (
            <div className="flex flex-wrap gap-2">
              {!!book.selarUrl && <LinkButton href={book.selarUrl} size="sm">Buy on Selar<span className="sr-only">: {book.title}</span></LinkButton>}
              {!!book.amazonUrl && <LinkButton href={book.amazonUrl} size="sm" variant="secondary">Amazon<span className="sr-only">: {book.title}</span></LinkButton>}
            </div>
          ) : (
            <p className="text-sm text-muted">Purchase links coming soon.</p>
          )}
        </div>
      </div>
    </article>
  );
}

export default function Bookstore() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['books', 'all'],
    queryFn: () =>
      bookApi.getPublished({ pageSize: 50, pageNumber: 1 }).then((r) => {
        if (!r.data.isSuccess) throw new Error('Could not load books right now.');
        return r.data.data?.items ?? [];
      }),
  });
  const [shown, setShown] = useState(STEP);
  const books = data ?? [];

  return (
    <>
      <SEO page="/books" />
      <PageHeader
        crumbs={[{ to: '/', label: 'Home' }]}
        crumbLabel="Books"
        eyebrow="Global Flame bookstore"
        title="Transform your mind, transform your life"
        lead="Books chosen to help you renew your thinking, walk purposefully in your calling and grow into who God has destined you to be."
      >
        <p className="max-w-2xl border-l-2 border-plum pl-4 text-body">
          “Do not conform to the pattern of this world, but be transformed by the renewing of your mind.” <span className="whitespace-nowrap text-muted">Romans 12:2</span>
        </p>
      </PageHeader>
      <Section>
        <Container>
          {isLoading ? (
            <LoadingRegion label="Loading books" className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
              {Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="aspect-[3/5] w-full" />)}
            </LoadingRegion>
          ) : isError ? (
            <ErrorState action={<Button variant="secondary" onClick={() => refetch()}>Try again</Button>} />
          ) : !books.length ? (
            <EmptyState title="Books are coming soon." description="Our pastors’ books will be listed here with links to buy them." action={<LinkButton to="/sermons" variant="secondary">Watch a message</LinkButton>} />
          ) : (
            <>
              <ul className="grid grid-cols-1 gap-4 xs:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
                {books.slice(0, shown).map((b) => <li key={b.id}><Book book={b} /></li>)}
              </ul>
              {shown < books.length && (
                <div className="mt-10 text-center">
                  <Button variant="secondary" onClick={() => setShown((n) => n + STEP)}>Show more books</Button>
                </div>
              )}
            </>
          )}
        </Container>
      </Section>
    </>
  );
}
