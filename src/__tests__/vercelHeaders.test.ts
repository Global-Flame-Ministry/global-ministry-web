import { describe, expect, it } from 'vitest';
import vercelJson from '../../vercel.json?raw';

// SEC-007: security headers served by Vercel for every route.
const config = JSON.parse(vercelJson) as {
  headers: { source: string; headers: { key: string; value: string }[] }[];
  rewrites: { source: string; destination: string }[];
};
const all = config.headers.find((h) => h.source === '/(.*)')!.headers;
const header = (key: string) => all.find((h) => h.key.toLowerCase() === key.toLowerCase())?.value;

describe('vercel.json security headers (SEC-007)', () => {
  it('sets the baseline headers', () => {
    expect(header('Strict-Transport-Security')).toMatch(/max-age=\d{8,}/);
    expect(header('X-Content-Type-Options')).toBe('nosniff');
    expect(header('X-Frame-Options')).toBe('DENY');
    expect(header('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(header('Permissions-Policy')).toContain('camera=()');
  });

  it('has a CSP that forbids inline/eval script, plugins and framing', () => {
    const csp = header('Content-Security-Policy') ?? header('Content-Security-Policy-Report-Only')!;
    expect(csp).toContain("script-src 'self'");
    expect(csp).not.toMatch(/script-src[^;]*'unsafe-(inline|eval)'/);
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
  });

  it('allows no payment processors and no direct Cloudinary uploads', () => {
    const csp = header('Content-Security-Policy') ?? header('Content-Security-Policy-Report-Only')!;
    expect(csp).not.toMatch(/paystack|flutterwave/i);
    expect(csp).not.toContain('api.cloudinary.com');
  });

  it('has no catch-all rewrite, so unknown URLs get the 404 page with HTTP 404 (SEO-004)', () => {
    expect(config.rewrites.map((r) => r.source)).not.toContain('/(.*)');
    // Every rewrite serves the app shell: directly, or through api/share-page (which adds an
    // article's or event's link-preview tags to the same shell), and only for /blog and /events.
    expect(config.rewrites.every((r) => r.destination === '/spa.html'
      || (r.destination.startsWith('/api/share-page?') && /^\/(blog|events)\/:slug$/.test(r.source)))).toBe(true);
    // The old rewrite pointed at a serverless function that doesn't exist; sitemap.xml is a built file now.
    expect(config.rewrites.map((r) => r.source)).not.toContain('/sitemap.xml');
  });

  it('no longer allows the dead via.placeholder.com image host', () => {
    const csp = header('Content-Security-Policy') ?? header('Content-Security-Policy-Report-Only')!;
    expect(csp).not.toContain('via.placeholder.com');
  });
});
