/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Guards for the redesign brief: no bright fuchsia/violet, no gradients, glows or glass on the
 * redesigned surfaces, no Google Fonts, and the style sample page never ships.
 */
const redesigned = import.meta.glob(
  [
    '../components/ui/*.tsx',
    '../components/layout/*.tsx',
    '../components/cards/*.tsx',
    '../pages/Home.tsx',
    '../pages/Sermons.tsx',
    '../pages/SermonDetail.tsx',
    '../pages/Events.tsx',
    '../pages/EventDetails.tsx',
    '../components/TopProgressBar.tsx',
    '../components/PastorProfile.tsx',
    '../components/Linkify.tsx',
    '../components/ClipPlayer.tsx',
    '../components/SmartImage.tsx',
    '../components/EventTimingBadge.tsx',
    '../components/blog/*.tsx',
    '../pages/{About,OurStory,OurMission,SeniorPastor,CoPastor,CoreBeliefs}.tsx',
    '../pages/{Give,PlanYourVisit,Contact,PrayerRequestPage,CounsellingPage}.tsx',
    '../pages/{BlogPage,BlogPostDetail,Clips,ClipDetail,BookStore,AnnouncementsPage}.tsx',
    '../pages/{Ministries,MinistryDetail,SeriesDetail}.tsx',
    '../pages/auth/*.tsx',
    '../pages/{UserDashboard,NotFoundPage}.tsx',
    '../components/account/*.tsx',
    '../components/AdminLayout.tsx',
    '../pages/Admin/*.tsx',
    // Bulk email's preview copies the email the API really sends (BulkEmailService.cs), old colours
    // included, so it stays faithful until that template is restyled on the backend.
    '!../pages/Admin/AdminBulkEmail.tsx',
    '../components/admin/*.tsx',
    '../components/{AdminSelect,ImageUpload,AudioUpload,ContentBlockEditor,YouTubeLinkInput}.tsx',
    '../components/auth/*.tsx',
  ],
  { query: '?raw', import: 'default', eager: true },
) as Record<string, string>;

const app = import.meta.glob('../App.tsx', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
// CSS/HTML/JSON are read from disk (Vite would transform them on import).
const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const css = read('../index.css');
const html = read('../../index.html');
const vercel = read('../../vercel.json');

describe('redesign guards', () => {
  it('covers the redesigned files', () => {
    expect(Object.keys(redesigned).length).toBeGreaterThanOrEqual(45);
  });

  it.each(Object.entries(redesigned))('%s has no bright purple, gradients, glows or glass', (_file, src) => {
    expect(src).not.toMatch(/#a21caf|#712ae2|#7c3aed|#80008c|fuchsia-|violet-|purple-/i);
    expect(src).not.toMatch(/bg-gradient|linear-gradient|from-\w+-\d{3}|backdrop-blur|drop-shadow|shadow-\[/);
  });

  it.each(Object.entries(redesigned).filter(([f]) => /Admin|components\/admin/.test(f)))(
    '%s uses theme tokens, so the admin dark theme can recolour it',
    (_file, src) => {
      expect(src).not.toMatch(/style=\{\{[^}]*(background|color):\s*'(white|#)/);
      expect(src).not.toMatch(/\b(bg|text|border)-(white|black)\b|\b(bg|text|border)-\[#/);
    },
  );

  it('drops the bright brand colours from the theme tokens', () => {
    const tokens = css.split('/* ── Legacy')[0];
    expect(tokens).not.toMatch(/#a21caf|#712ae2/i);
    expect(tokens).toMatch(/--color-plum/);
    expect(tokens).toMatch(/font-feature-settings: 'cv02', 'cv03', 'cv04', 'cv11'/);
  });

  it('self-hosts Inter: no Google Fonts in the page or the CSP', () => {
    expect(html).not.toMatch(/fonts\.googleapis|fonts\.gstatic/);
    expect(vercel).not.toMatch(/fonts\.googleapis|fonts\.gstatic/);
  });

  it('only registers /design-system in development builds', () => {
    const src = Object.values(app)[0];
    expect(src).toMatch(/const DesignSystem = import\.meta\.env\.DEV \? lazy\(\(\) => import\('\.\/pages\/DesignSystem'\)\) : null;/);
    expect(src).toMatch(/\{!!DesignSystem && <Route path="\/design-system"/);
  });
});
