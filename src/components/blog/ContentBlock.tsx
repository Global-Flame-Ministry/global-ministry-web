import SmartImage from '../SmartImage';
import type { BlogBlockDto } from '../../types';
import { cldUrl } from '../../utils/cloudinary';

/**
 * Renders a single structured content block (Heading / Paragraph / Image / Quote).
 * Shared by blog posts and clip write-ups, which use the same block model.
 */
const ContentBlock: React.FC<{ block: BlogBlockDto }> = ({ block }) => {
  switch (block.blockType) {
    case 'Heading':
      return (
        <h2 className="mt-12 mb-4 text-2xl leading-tight break-words sm:text-[1.75rem]">
          {block.content}
        </h2>
      );
    case 'Paragraph':
      return (
        <p className="mb-5 max-w-full whitespace-pre-wrap break-words text-body">
          {block.content}
        </p>
      );
    case 'Image':
      return (
        <SmartImage
          src={cldUrl(block.imageUrl ?? '', { width: 1600 })}
          alt={block.imageUrl?.split('/').pop() ?? 'Image'}
          variant="article"
        />
      );
    case 'Quote': {
      const [quote, author] = (block.content ?? '').split('|').map((s) => s.trim());
      return (
        <figure className="my-10 border-l-2 border-plum pl-5">
          <blockquote className="text-xl font-medium leading-snug tracking-[-0.01em] text-ink break-words sm:text-2xl">“{quote}”</blockquote>
          {!!author && <figcaption className="mt-3 text-sm text-muted">{author}</figcaption>}
        </figure>
      );
    }
    default:
      return null;
  }
};

export default ContentBlock;
