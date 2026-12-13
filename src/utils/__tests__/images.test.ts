import { describe, expect, it } from 'vitest';
import { initials, initialsPlaceholder } from '../placeholder';
import { responsive } from '../responsiveImage';
import { OPTIMIZED } from '../../assets/optimized';

describe('initials placeholder (SEO-006)', () => {
  it('uses first and last initials', () => {
    expect(initials('AMBRUCE EMILY')).toBe('AE');
    expect(initials('Femi')).toBe('FE');
    expect(initials('  ')).toBe('?');
  });
  it('is a local SVG data URI with the initials and no network', () => {
    const uri = initialsPlaceholder('Teddy Richards');
    expect(uri.startsWith('data:image/svg+xml')).toBe(true);
    expect(decodeURIComponent(uri)).toContain('>TR</text>');
    expect(uri).not.toContain('http://placeholder');
  });
});

describe('optimized bundled photos (SEO-006)', () => {
  it('has AVIF and WebP srcsets with sizes for each photo', () => {
    const zoom = responsive('images/zoom.jpg');
    expect(zoom.width).toBeGreaterThan(1000);
    expect(zoom.height).toBeGreaterThan(0);
    expect(zoom.avif).toMatch(/400w.*800w.*1600w/);
    expect(zoom.webp).toMatch(/1600w/);
    expect(Object.keys(OPTIMIZED).length).toBeGreaterThan(30);
  });
  it('fails loudly for a photo that was never optimized', () => {
    expect(() => responsive('nope.jpg')).toThrow(/npm run images/);
  });
});
