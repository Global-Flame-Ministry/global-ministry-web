import { Helmet } from 'react-helmet-async';

interface SEOProps {
  title?: string;
  description?: string;
  image?: string;
  url?: string;
  type?: string;
}

const SEO: React.FC<SEOProps> = ({
  title = 'Global Flame Ministry',
  description = 'Raising a people of power who will manifest the kingdom and the realities of the fullness of Christ through the Spirit.',
  image = 'https://www.globalflameministry.org/og-image.jpg',
  url = 'https://www.globalflameministry.org',
  type = 'website',
}) => {
  const fullTitle = title === 'Global Flame Ministry'
    ? title
    : `${title} | Global Flame Ministry`;

  const orgSchema = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Global Flame Ministry',
    alternateName: 'GFM',
    url: 'https://www.globalflameministry.org',
    logo: 'https://www.globalflameministry.org/og-image.jpg',
    description: 'Raising a people of power who will manifest the kingdom and the realities of the fullness of Christ through the Spirit.',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Jos',
      addressRegion: 'Plateau',
      addressCountry: 'NG',
    },
    sameAs: [
      'https://www.facebook.com/globalflameministry',
      'https://www.instagram.com/globalflameministry',
      'https://www.youtube.com/@globalflameministry',
    ],
  };

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta name="robots" content="index, follow" />
      <link rel="canonical" href={url} />

      {/* Open Graph (Facebook, WhatsApp, LinkedIn) */}
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={image} />
      <meta property="og:url" content={url} />
      <meta property="og:type" content={type} />
      <meta property="og:site_name" content="Global Flame Ministry" />

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />

      {/* Structured Data (JSON-LD) */}
      <script type="application/ld+json">
        {JSON.stringify(orgSchema)}
      </script>
    </Helmet>
  );
};

export default SEO;
