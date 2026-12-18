import type { ElementType, HTMLAttributes } from 'react';
import { useRevealRef } from '../../hooks/useRevealRef';

type RevealProps = HTMLAttributes<HTMLElement> & {
  as?: ElementType;
  /** Reveal the direct children one after another (cards in a grid) instead of the block at once. */
  stagger?: boolean;
  /** 'left': fly in quickly from the left instead of rising. */
  from?: 'left';
};

/** Reveals its content on first scroll into view (see hooks/useRevealRef). */
export function Reveal({ as: Tag = 'div', stagger, from, ...rest }: RevealProps) {
  const ref = useRevealRef<HTMLElement>();
  return <Tag ref={ref} data-reveal-stagger={stagger ? '' : undefined} data-reveal-from={from} {...rest} />;
}
