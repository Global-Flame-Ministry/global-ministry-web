import { describe, expect, it } from 'vitest';
import { canonicalUrl, fullTitle, metaDescription, normalizePath, absoluteUrl } from '../site';
import { churchSchema, eventMeta, resolveHead, sermonMeta, staticPageMeta } from '../meta';
import { headHtml, jsonForScript } from '../headHtml';
import { cldSrcSet, cldUrl, shareImage } from '../../utils/cloudinary';

// JSON-LD is free-form; read nested fields loosely in assertions.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Loose = Record<string, any>;

describe('canonical URLs (SEO-002)', () => {
  it('always uses www, drops query, hash and trailing slash', () => {
    expect(canonicalUrl('/')).toBe('https://www.globalflameministry.org/');
    expect(canonicalUrl('/about/')).toBe('https://www.globalflameministry.org/about');
    expect(canonicalUrl('/sermons?page=2#top')).toBe('https://www.globalflameministry.org/sermons');
    expect(normalizePath('//events//x/')).toBe('/events/x');
  });

  it('makes share images absolute', () => {
    expect(absoluteUrl('/og-image.jpg')).toBe('https://www.globalflameministry.org/og-image.jpg');
    expect(absoluteUrl('https://res.cloudinary.com/x/image/upload/a.jpg')).toBe('https://res.cloudinary.com/x/image/upload/a.jpg');
  });

  it('adds the site name once', () => {
    expect(fullTitle('Sermons')).toBe('Sermons | Global Flame Ministry');
    expect(fullTitle('Global Flame Ministry')).toBe('Global Flame Ministry');
  });

  it('trims descriptions to plain text', () => {
    expect(metaDescription('<p>Hello <b>there</b></p>')).toBe('Hello there');
    expect(metaDescription('word '.repeat(80)).length).toBeLessThanOrEqual(160);
  });
});

describe('page meta and JSON-LD (SEO-003)', () => {
  it('describes the church with address, contacts, service times and social links', () => {
    const c = churchSchema() as Loose;
    expect(c['@type']).toBe('Church');
    expect(c.address.addressLocality).toBe('Jos');
    expect(c.telephone).toMatch(/^\+234/);
    expect(c.email).toContain('@');
    expect(c.openingHoursSpecification.length).toBeGreaterThan(0);
    expect(c.sameAs.length).toBe(3);
  });

  it('gives sermon pages a VideoObject with an embed URL', () => {
    const m = sermonMeta({ slug: 'fire', title: 'Fire', speaker: 'Apostle', videoUrl: 'https://www.youtube.com/watch?v=abcdefghijk', sermonDate: '2026-12-05' });
    expect(m.path).toBe('/sermons/fire');
    const v = m.jsonLd![0] as Loose;
    expect(v['@type']).toBe('VideoObject');
    expect(v.embedUrl).toBe('https://www.youtube.com/embed/abcdefghijk');
    expect(v.uploadDate).toBe('2026-12-05');
    expect(v.thumbnailUrl[0]).toContain('ytimg.com');
  });

  it('gives event pages an Event with dates, status and place', () => {
    const m = eventMeta({ slug: 'camp', title: 'Camp', startDate: '2027-01-02T16:00:00Z', location: 'Main Auditorium', isCancelled: true });
    const e = m.jsonLd![0] as Loose;
    expect(e['@type']).toBe('Event');
    expect(e.startDate).toBe('2027-01-02T16:00:00Z');
    expect(e.eventStatus).toContain('EventCancelled');
    expect(e.location.name).toBe('Main Auditorium');
  });

  it('resolves defaults and always includes the Church block', () => {
    const h = resolveHead(staticPageMeta('/contact'), fullTitle);
    expect(h.title).toBe('Contact Us | Global Flame Ministry');
    expect(h.canonical).toBe('https://www.globalflameministry.org/contact');
    expect(h.image).toBe('https://www.globalflameministry.org/og-image.jpg');
    expect((h.jsonLd[0] as Record<string, unknown>)['@type']).toBe('Church');
  });
});

describe('head HTML', () => {
  it('escapes attribute values and keeps JSON from closing the script', () => {
    const html = headHtml(resolveHead({ title: 'A "quote" <b>', description: 'x</script><script>alert(1)', path: '/x',
      jsonLd: [{ name: '</script><script>alert(1)</script>' }] }, fullTitle));
    expect(html).toContain('A &quot;quote&quot; &lt;b&gt;');
    expect(html).not.toContain('</script><script>alert(1)');
    expect(jsonForScript({ a: '<' })).toBe('{"a":"\\u003c"}');
    expect(html).toContain('data-rh="true"'); // so react-helmet-async replaces, not duplicates
  });
});

describe('Cloudinary URLs (SEO-007)', () => {
  const u = 'https://res.cloudinary.com/demo/image/upload/v1700000000/gfm/sermons/a.jpg';
  it('adds f_auto, q_auto and a width', () => {
    expect(cldUrl(u, { width: 400 })).toBe('https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_400,c_limit/v1700000000/gfm/sermons/a.jpg');
    expect(cldSrcSet(u, 400)).toContain('w_800,c_limit/v1700000000/gfm/sermons/a.jpg 800w');
  });
  it('leaves other hosts, videos and existing transforms alone', () => {
    expect(cldUrl('/assets/a.jpg', { width: 400 })).toBe('/assets/a.jpg');
    expect(cldUrl('https://res.cloudinary.com/demo/video/upload/v1/a.mp4', { width: 400 })).toBe('https://res.cloudinary.com/demo/video/upload/v1/a.mp4');
    const t = 'https://res.cloudinary.com/demo/image/upload/c_fill,w_200/v1/a.jpg';
    expect(cldUrl(t, { width: 400 })).toBe(t);
    // a folder that merely looks like a transform is not one
    expect(cldUrl('https://res.cloudinary.com/demo/image/upload/gfm_images/a.jpg', { width: 300 })).toContain('f_auto,q_auto,w_300');
  });
  it('makes 1200x630 JPEG share images', () => {
    expect(shareImage(u)).toContain('f_jpg,q_auto,w_1200,h_630,c_fill');
  });
});
