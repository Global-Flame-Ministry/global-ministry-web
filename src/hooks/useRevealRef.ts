import { useCallback, type Ref } from 'react';

/**
 * Scroll reveal: content below the fold rises 16px and fades in once, the first time it scrolls into
 * view. Built to cost almost nothing:
 *  - one IntersectionObserver for the whole site (no scroll listeners, no per-element React state);
 *  - only opacity and transform animate, so the browser does it on the compositor without layout;
 *  - each element is unobserved as soon as it has been shown;
 *  - content already on screen when it mounts is never hidden, so first paint and LCP are unaffected;
 *  - nothing is hidden with reduced motion, without IntersectionObserver (old browsers, tests), or
 *    before JavaScript runs.
 * The styles live in index.css ([data-reveal]); components/ui/Reveal.tsx wraps this for lists.
 */

let observer: IntersectionObserver | null = null;
let pending: HTMLElement[] = [];
let flushQueued = false;

const canAnimate = () =>
  typeof window !== 'undefined' &&
  'IntersectionObserver' in window &&
  typeof window.matchMedia === 'function' &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function getObserver() {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        (e.target as HTMLElement).dataset.reveal = 'shown';
        observer!.unobserve(e.target);
      }
    },
    // Start a little before the element is fully in view so it never feels late.
    { rootMargin: '0px 0px -8% 0px', threshold: 0 },
  );
  return observer;
}

/** Read every new element's position first, then write, so mounting a page causes one layout. */
function flush() {
  flushQueued = false;
  const els = pending.filter((el) => el.isConnected);
  pending = [];
  const fold = window.innerHeight;
  const below = els.filter((el) => el.getBoundingClientRect().top >= fold);
  const io = getObserver();
  for (const el of below) {
    el.dataset.reveal = 'hidden';
    io.observe(el);
  }
}

function register(el: HTMLElement) {
  if (!canAnimate()) return;
  pending.push(el);
  if (!flushQueued) {
    flushQueued = true;
    // Microtasks run before the browser paints, so an element is hidden before it is ever seen.
    queueMicrotask(flush);
  }
}

function unregister(el: HTMLElement) {
  observer?.unobserve(el);
}

/** Ref callback that reveals the element on scroll. Pass `false` to switch it off. */
export function useRevealRef<T extends HTMLElement>(enabled = true): Ref<T> {
  return useCallback(
    (el: T | null) => {
      if (!el || !enabled) return;
      register(el);
      return () => unregister(el);
    },
    [enabled],
  );
}
