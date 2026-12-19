import { describe, expect, it } from 'vitest';
import { injectMeta, previewImage } from '../share-page.js';

const shell = '<!doctype html><html><head><title>Global Flame Ministry</title></head><body><div id="root"></div></body></html>';

describe('link previews for shared articles', () => {
  it('uses the cover photo, resized for WhatsApp and Facebook', () => {
    expect(previewImage('https://res.cloudinary.com/dveeb0yop/image/upload/v1/abc.jpg'))
      .toBe('https://res.cloudinary.com/dveeb0yop/image/upload/c_fill,g_auto,w_1200,h_630,f_jpg,q_auto/v1/abc.jpg');
    expect(previewImage(null)).toBe('https://www.globalflameministry.org/og-image.jpg');
    expect(previewImage('javascript:alert(1)')).toBe('https://www.globalflameministry.org/og-image.jpg');
  });

  it('puts the article title, summary and image in the page head, encoded', () => {
    const html = injectMeta(shell, {
      title: 'God’s Prophetic Season <script> | Global Flame Ministry',
      description: 'Six days of "Word" & worship',
      image: 'https://example.test/a.jpg',
      url: 'https://www.globalflameministry.org/blog/x',
      type: 'article',
    });
    expect(html).toContain('<title>God’s Prophetic Season &lt;script&gt; | Global Flame Ministry</title>');
    expect(html).toContain('<meta property="og:image" content="https://example.test/a.jpg">');
    expect(html).toContain('content="Six days of &quot;Word&quot; &amp; worship"');
    expect(html).not.toContain('<script>');
    expect(html.indexOf('og:title')).toBeLessThan(html.indexOf('</head>'));
    expect(html).toContain('<div id="root"></div>');
  });
});
