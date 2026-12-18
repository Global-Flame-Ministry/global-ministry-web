import { Link } from 'react-router-dom';
import type { MinistryResponseDto } from '../../types';
import { cldSrcSet, cldUrl, isCloudinaryImage } from '../../utils/cloudinary';

type Props = {
  ministry: MinistryResponseDto;
  /** h2 on the Ministries page, h3 under a Home section heading. */
  headingAs?: 'h2' | 'h3';
};

/** A ministry (department) as entered in admin: cover photo, name, short description and leader. */
export function MinistryCard({ ministry: m, headingAs: H = 'h2' }: Props) {
  const cld = isCloudinaryImage(m.coverImageUrl);
  return (
    <Link
      to={`/ministries/${m.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-lg border border-line bg-surface transition-colors hover:border-line-strong"
    >
      <div className="relative aspect-[3/2] bg-subtle">
        {!!m.coverImageUrl && (
          <img
            src={cld ? cldUrl(m.coverImageUrl, { width: 720, height: 480, crop: 'fill' }) : m.coverImageUrl}
            srcSet={cld ? cldSrcSet(m.coverImageUrl, 720, { height: 480, crop: 'fill' }) : undefined}
            sizes="(min-width: 1024px) 600px, 100vw"
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full object-cover"
          />
        )}
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <H className="text-xl font-semibold leading-snug group-hover:text-plum">{m.name}</H>
        <p className="mt-2 text-body">{m.shortDescription}</p>
        {!!m.leaderName && (
          <p className="mt-auto pt-4 text-sm text-muted">
            Led by <span className="font-medium text-ink">{m.leaderName}</span>
            {m.leaderTitle ? `, ${m.leaderTitle}` : ''}
          </p>
        )}
      </div>
    </Link>
  );
}

export default MinistryCard;
