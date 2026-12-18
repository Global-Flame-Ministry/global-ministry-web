// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';

type IOCallback = (entries: Array<{ isIntersecting: boolean; target: Element }>) => void;
let ioCallback: IOCallback | null = null;
const observed = new Set<Element>();

function setup({ reducedMotion = false } = {}) {
  vi.resetModules();
  observed.clear();
  ioCallback = null;
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(cb: IOCallback) { ioCallback = cb; }
      observe(el: Element) { observed.add(el); }
      unobserve(el: Element) { observed.delete(el); }
      disconnect() { observed.clear(); }
    },
  );
  window.matchMedia = ((q: string) => ({ matches: reducedMotion && q.includes('reduce') })) as unknown as typeof window.matchMedia;
}

/** jsdom has no layout: place an element above or below the 768px fold. */
function at(top: number) {
  return (el: HTMLElement | null) => {
    if (el) el.getBoundingClientRect = () => ({ top } as DOMRect);
  };
}

async function load() {
  return (await import('../Reveal')).Reveal;
}

beforeEach(() => { window.innerHeight = 768; });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('Reveal', () => {
  it('hides content below the fold, then shows it once it scrolls into view', async () => {
    setup();
    const Reveal = await load();
    let el!: HTMLElement;
    render(<Reveal><span ref={(s) => { if (s) { el = s.parentElement!; at(2000)(el); } }}>below</span></Reveal>);
    await act(async () => {});
    expect(el.dataset.reveal).toBe('hidden');
    expect(observed.has(el)).toBe(true);
    act(() => ioCallback!([{ isIntersecting: true, target: el }]));
    expect(el.dataset.reveal).toBe('shown');
    expect(observed.has(el)).toBe(false);
  });

  it('never hides content that is already on screen', async () => {
    setup();
    const Reveal = await load();
    let el!: HTMLElement;
    render(<Reveal><span ref={(s) => { if (s) { el = s.parentElement!; at(100)(el); } }}>above</span></Reveal>);
    await act(async () => {});
    expect(el.dataset.reveal).toBeUndefined();
    expect(observed.size).toBe(0);
  });

  it('does nothing when the visitor prefers reduced motion', async () => {
    setup({ reducedMotion: true });
    const Reveal = await load();
    let el!: HTMLElement;
    render(<Reveal><span ref={(s) => { if (s) { el = s.parentElement!; at(2000)(el); } }}>below</span></Reveal>);
    await act(async () => {});
    expect(el.dataset.reveal).toBeUndefined();
    expect(observed.size).toBe(0);
  });

  it('marks a staggered list so its items animate one after another', async () => {
    setup();
    const Reveal = await load();
    const { container } = render(<Reveal as="ul" stagger><li>a</li></Reveal>);
    expect(container.querySelector('ul')!.hasAttribute('data-reveal-stagger')).toBe(true);
  });
});
