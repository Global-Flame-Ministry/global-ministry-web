import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { latestPostsQuery } from '../../queries/public';
import { cldUrl } from '../../utils/cloudinary';
import { formatDate } from '../../utils/dates';

/** "More articles" beside an article on wide screens: the newest posts, without the one being read. */
export default function ArticleSidebar({ currentSlug }: { currentSlug: string }) {
  const { data } = useQuery(latestPostsQuery(6));
  const posts = (data ?? []).filter((p) => p.slug !== currentSlug).slice(0, 5);
  if (!posts.length) return null;

  return (
    <nav aria-labelledby="sidebar-articles" className="rounded-lg border border-line bg-surface p-5">
      <h2 id="sidebar-articles" className="text-sm font-semibold uppercase tracking-[0.1em] text-plum">More articles</h2>
      <ul className="mt-4 divide-y divide-line">
        {posts.map((p) => (
          <li key={p.id}>
            <Link to={`/blog/${p.slug}`} className="group flex gap-3 py-3 first:pt-0 last:pb-0">
              {p.coverImageUrl ? (
                <img
                  src={cldUrl(p.coverImageUrl, { width: 160 })}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="size-16 shrink-0 rounded-md bg-subtle object-cover"
                />
              ) : (
                <span className="size-16 shrink-0 rounded-md bg-subtle" aria-hidden="true" />
              )}
              <span className="min-w-0">
                <span className="line-clamp-3 text-[0.9375rem] font-semibold leading-snug text-ink group-hover:text-plum">{p.title}</span>
                <time dateTime={p.createdOn} className="mt-1 block text-xs text-muted">{formatDate(p.createdOn)}</time>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link to="/blog" className="mt-4 inline-block text-sm font-semibold text-plum underline-offset-4 hover:underline">See all posts</Link>
    </nav>
  );
}
