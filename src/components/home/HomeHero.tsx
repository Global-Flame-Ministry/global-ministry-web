import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type TouchEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Pause, Play } from 'lucide-react';
import ResponsiveImage from '../ResponsiveImage';
import { Container, Eyebrow } from '../ui/Layout';
import { LinkButton } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Flyer } from '../cards/EventCard';
import { responsive } from '../../utils/responsiveImage';
import { cldSrcSet, cldUrl } from '../../utils/cloudinary';
import { eventPath, eventWhen } from '../../utils/eventFormat';
import { LEADERS, MANDATE, TAGLINE } from '../../content/church';
import { heroEventQuery, heroPhotoSlidesQuery, heroPostsQuery } from '../../queries/public';
import type { ResponsiveSource } from '../../assets/optimized/types';

/** How long each Home hero slide stays before the next one slides in from the right. */
export const HERO_ROTATION_MS = 10_000;
const MAX_SLIDES = 6;

type Background = { kind: 'local'; image: ResponsiveSource; position?: string } | { kind: 'remote'; url: string };

type Slide = {
  key: string;
  /** Short name for the slide dots ("Show slide 2 of 5: Our pastors"). */
  name: string;
  bg: Background;
  body: ReactNode;
  /** Optional picture beside the text on wide screens (an event flyer). */
  aside?: ReactNode;
};

const AERIAL = responsive('auditoruimout.jpg');
const PASTORS = responsive('dadandmum.jpg');
const AUDITORIUM = responsive('auditorium.jpg');

const headingCls = 'text-[2rem] leading-[1.08] text-on-night sm:text-[2.75rem] lg:text-[3.5rem]';
const leadCls = 'mt-5 max-w-xl text-lg text-on-night/85 sm:text-xl sm:leading-relaxed';
const actionsCls = 'mt-8 flex flex-col gap-3 xs:flex-row xs:flex-wrap';

function SlideBackground({ bg, priority }: { bg: Background; priority: boolean }) {
  if (bg.kind === 'local') {
    return (
      <ResponsiveImage
        image={bg.image}
        alt=""
        priority={priority}
        sizes="100vw"
        className="absolute inset-0 -z-10 size-full object-cover"
        style={{ objectPosition: bg.position ?? '50% 40%' }}
      />
    );
  }
  return (
    <img
      src={cldUrl(bg.url, { width: 1600 })}
      srcSet={cldSrcSet(bg.url, 1280)}
      sizes="100vw"
      alt=""
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      className="absolute inset-0 -z-10 size-full object-cover"
    />
  );
}

/**
 * The Home hero: the vision statement first, then our pastors, then only what admin switched on
 * for the hero (an event, up to 2 blog posts, active hero photos). Every 10 seconds the next slide slides in from the right.
 *
 * Kept light: the first slide is the same photo as before (loaded with high priority, so LCP is
 * unchanged); other slides' photos load only after the page has loaded, one ahead at a time; the
 * motion is transform and opacity only. It pauses on hover, on keyboard focus, when the visitor
 * presses pause, and never auto-plays for people who prefer reduced motion. Phones can swipe.
 */
export default function HomeHero() {
  const [film, setFilm] = useState(false);
  const posts = useQuery(heroPostsQuery());
  const event = useQuery(heroEventQuery());
  const photos = useQuery(heroPhotoSlidesQuery());

  const slides = useMemo<Slide[]>(() => {
    const list: Slide[] = [
      {
        key: 'vision',
        name: 'Welcome',
        bg: { kind: 'local', image: AERIAL, position: '35% 45%' },
        body: (
          <>
            <Eyebrow className="mb-5">Jos, Nigeria · Since 1999</Eyebrow>
            <h1 id="hero-title" className="text-[2.625rem] leading-[1.04] text-on-night sm:text-4xl lg:text-[4.25rem]">{TAGLINE}</h1>
            <p className={leadCls}>{MANDATE}</p>
            <div className={actionsCls}>
              <LinkButton to="/plan-your-visit" variant="on-night" size="lg">Plan your visit</LinkButton>
              <LinkButton to="/sermons" variant="on-night-outline" size="lg">Watch the latest message</LinkButton>
            </div>
            <button
              type="button"
              onClick={() => setFilm(true)}
              className="mt-6 inline-flex min-h-11 items-center gap-3 rounded-md text-[0.9375rem] font-semibold text-on-night/90 hover:text-white"
            >
              <span className="inline-flex size-9 items-center justify-center rounded-full border border-on-night/40" aria-hidden="true">
                <svg viewBox="0 0 24 24" className="ml-0.5 size-4" fill="currentColor"><path d="M8 5.5v13a.5.5 0 0 0 .77.42l10.2-6.5a.5.5 0 0 0 0-.84L8.77 5.08A.5.5 0 0 0 8 5.5Z" /></svg>
              </span>
              Watch a minute inside Global Flame
            </button>
          </>
        ),
      },
      {
        key: 'pastors',
        name: 'Our pastors',
        bg: { kind: 'local', image: PASTORS, position: '50% 25%' },
        body: (
          <>
            <Eyebrow className="mb-5">Our pastors</Eyebrow>
            <h2 className={headingCls}>{LEADERS.senior.name} and {LEADERS.co.name}</h2>
            <p className={leadCls}>Husband and wife, leading Global Flame together under the direction of the Holy Spirit.</p>
            <div className={actionsCls}>
              <LinkButton to="/senior-pastor" variant="on-night" size="lg">Meet our pastors</LinkButton>
              <LinkButton to="/our-story" variant="on-night-outline" size="lg">Read our story</LinkButton>
            </div>
          </>
        ),
      },
    ];

    const ev = event.data;
    if (ev) {
      const canRegister = ev.acceptsRegistrations && ev.canRegister !== false;
      list.push({
        key: `event-${ev.id}`,
        name: 'Coming up',
        bg: { kind: 'local', image: AUDITORIUM },
        body: (
          <>
            <Eyebrow className="mb-5">Coming up · {ev.ministryName || 'Church-wide'}</Eyebrow>
            <h2 className={headingCls}>{ev.title}</h2>
            <p className={leadCls}>
              <time dateTime={ev.startDate}>{eventWhen(ev)}</time>
              {!!ev.location && <> · {ev.location}</>}
            </p>
            <div className={actionsCls}>
              <LinkButton to={eventPath(ev)} variant="on-night" size="lg">{canRegister ? 'Register free' : 'See details'}</LinkButton>
              <LinkButton to="/events" variant="on-night-outline" size="lg">All events</LinkButton>
            </div>
          </>
        ),
        aside: ev.imageUrl ? <Flyer event={ev} width={320} className="w-64 xl:w-72" /> : undefined,
      });
    }

    for (const p of posts.data ?? []) {
      list.push({
        key: `post-${p.id}`,
        name: p.title,
        bg: p.coverImageUrl ? { kind: 'remote', url: p.coverImageUrl } : { kind: 'local', image: AUDITORIUM },
        body: (
          <>
            <Eyebrow className="mb-5">From the blog</Eyebrow>
            <h2 className={headingCls}>{p.title}</h2>
            {!!p.excerpt && <p className={`${leadCls} line-clamp-3`}>{p.excerpt}</p>}
            <div className={actionsCls}>
              <LinkButton to={`/blog/${p.slug}`} variant="on-night" size="lg">Read article</LinkButton>
              <LinkButton to="/blog" variant="on-night-outline" size="lg">More articles</LinkButton>
            </div>
          </>
        ),
      });
    }

    for (const h of photos.data ?? []) {
      const title = h.title?.trim();
      const target = h.targetUrl?.trim();
      const internal = !!target && target.startsWith('/');
      list.push({
        key: `photo-${h.id}`,
        name: title || 'Photo',
        bg: { kind: 'remote', url: h.url },
        body: (
          <>
            {!!(h.label || h.subtitle) && <Eyebrow className="mb-5">{h.label || h.subtitle}</Eyebrow>}
            {!!title && <h2 className={headingCls}>{title}</h2>}
            {!!h.label && !!h.subtitle && <p className={leadCls}>{h.subtitle}</p>}
            {!!target && (
              <div className={actionsCls}>
                <LinkButton {...(internal ? { to: target } : { href: target })} variant="on-night" size="lg">
                  {h.buttonText?.trim() || 'Learn more'}
                </LinkButton>
              </div>
            )}
          </>
        ),
      });
    }
    return list.slice(0, MAX_SLIDES);
  }, [event.data, posts.data, photos.data]);

  const count = slides.length;
  const [rawIndex, setIndex] = useState(0);
  // Slides arrive as their data loads; keep the index in range without an extra render.
  const index = rawIndex < count ? rawIndex : 0;
  const [prev, setPrev] = useState<number | null>(null);
  const [paused, setPaused] = useState(false); // the visitor pressed pause
  const [hovering, setHovering] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  );
  // Photos of slides other than the first wait until the page has loaded, then load one ahead.
  const [warm, setWarm] = useState(false);
  const [seen, setSeen] = useState<Set<number>>(() => new Set([0]));

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const on = (e: MediaQueryListEvent) => setReduceMotion(e.matches);
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);

  useEffect(() => {
    const go = () => setWarm(true);
    if (document.readyState === 'complete') {
      const t = window.setTimeout(go, 1500);
      return () => window.clearTimeout(t);
    }
    const onLoad = () => window.setTimeout(go, 1500);
    window.addEventListener('load', onLoad, { once: true });
    return () => window.removeEventListener('load', onLoad);
  }, []);

  const show = useCallback(
    (next: number) => {
      if (!count) return;
      const n = ((next % count) + count) % count;
      if (n === index) return;
      setPrev(index);
      setIndex(n);
      setSeen((s) => (s.has(n) ? s : new Set(s).add(n)));
    },
    [count, index],
  );

  const playing = count > 1 && !paused && !hovering && !focused && !reduceMotion;
  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => show(index + 1), HERO_ROTATION_MS);
    return () => window.clearTimeout(t);
  }, [playing, index, show]);

  const touchX = useRef<number | null>(null);
  const onTouchStart = (e: TouchEvent) => { touchX.current = e.touches[0]?.clientX ?? null; };
  const onTouchEnd = (e: TouchEvent) => {
    const start = touchX.current;
    touchX.current = null;
    const end = e.changedTouches[0]?.clientX;
    if (start == null || end == null || Math.abs(end - start) < 50) return;
    show(end < start ? index + 1 : index - 1);
  };

  const next = (index + 1) % Math.max(count, 1);
  const mountImage = (i: number) => i === index || i === prev || seen.has(i) || (warm && i === next);

  return (
    <section
      className="on-night relative isolate overflow-hidden bg-night text-on-night"
      aria-roledescription="carousel"
      aria-labelledby="hero-title"
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false); }}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {/* All slides share one grid cell, so the hero is as tall as its tallest slide and never jumps. */}
      <div className="grid">
        {slides.map((s, i) => {
          const active = i === index;
          const leaving = i === prev && !active;
          const pos = active
            ? 'translate-x-0 opacity-100'
            : leaving
              ? '-translate-x-[12%] opacity-0'
              : 'translate-x-full opacity-0';
          return (
            <div
              key={s.key}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}: ${s.name}`}
              aria-hidden={!active}
              inert={!active}
              className={`relative isolate col-start-1 row-start-1 ${pos} ${
                reduceMotion ? 'transition-opacity duration-300' : 'transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.2,0.7,0.2,1)]'
              } ${active ? 'z-10' : 'z-0'}`}
            >
              {mountImage(i) && <SlideBackground bg={s.bg} priority={i === 0} />}
              {/* Flat warm-black scrim so text passes contrast on any part of any photo. */}
              <div className="absolute inset-0 -z-10 bg-night/70" aria-hidden="true" />
              <Container className="flex min-h-[min(40rem,calc(100svh-var(--nav-h)))] items-end pb-20 pt-24 sm:pb-24 lg:min-h-[38rem] lg:items-center lg:pb-24">
                <div className="flex w-full items-center justify-between gap-10">
                  <div className="max-w-3xl">{s.body}</div>
                  {!!s.aside && <div className="hidden shrink-0 lg:block">{s.aside}</div>}
                </div>
              </Container>
            </div>
          );
        })}
      </div>

      {count > 1 && (
        <Container className="pointer-events-none absolute inset-x-0 bottom-0 z-20 pb-6 sm:pb-8">
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? 'Play slides' : 'Pause slides'}
              className="inline-flex size-11 items-center justify-center rounded-full text-on-night/85 hover:text-white"
            >
              {paused ? <Play className="size-4" fill="currentColor" /> : <Pause className="size-4" fill="currentColor" />}
            </button>
            <div className="flex items-center">
              {slides.map((s, i) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => show(i)}
                  aria-label={`Show slide ${i + 1} of ${count}: ${s.name}`}
                  aria-current={i === index ? 'true' : undefined}
                  className="group inline-flex h-11 items-center px-1.5"
                >
                  <span className={`relative block h-1 overflow-hidden rounded-full bg-on-night/30 transition-[width] duration-300 ${i === index ? 'w-10' : 'w-4 group-hover:bg-on-night/60'}`}>
                    {i === index && (
                      <span
                        key={`${index}-${playing}`}
                        aria-hidden="true"
                        className="hero-progress absolute inset-0 origin-left rounded-full bg-gold"
                        style={{ animationDuration: `${HERO_ROTATION_MS}ms`, animationPlayState: playing ? 'running' : 'paused' }}
                      />
                    )}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </Container>
      )}

      <Modal open={film} onClose={() => setFilm(false)} title="Inside Global Flame" size="lg">
        {/* The 1.2 MB film loads only here, after the visitor asks for it. */}
        <video src="/assets/home-bg.mp4" controls autoPlay playsInline className="aspect-video w-full rounded-md bg-night" />
      </Modal>
    </section>
  );
}
