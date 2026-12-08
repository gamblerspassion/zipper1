// Utility helpers
export function isValidZip(zip: string): boolean {
  return /^\d{5}$/.test(zip);
}

export function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export function truncate(str: string, len: number): string {
  if (str.length <= len) return str;
  return str.slice(0, len).trim() + '…';
}

export function pluralize(count: number, singular: string, plural?: string): string {
  return count === 1 ? singular : (plural || singular + 's');
}

export function formatNumber(num: number): string {
  return num.toLocaleString('en-US');
}

// Normalize first-party page URLs without importing server-only market data into browser helpers.
function canonicalSchemaPage(value: string) {
  const u=new URL(value,'https://homeinternetmatch.com');
  if(u.origin==='https://homeinternetmatch.com'&&!u.search&&!u.hash&&!/\.[a-z0-9]+$/i.test(u.pathname))u.pathname=u.pathname.replace(/\/+$/,'')+'/';
  return u.href;
}

// Simple schema.org JSON-LD generators
export function generateWebsiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Home Internet Match',
    url: 'https://homeinternetmatch.com/',
    description: 'Compare wired internet partner plans, advertised prices and service areas.',
  };
}

export function generateBreadcrumbSchema(items: { name: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: canonicalSchemaPage(item.url),
    })),
  };
}

export function generateFAQSchema(
  faqs: { question: string; answer: string }[],
  datePublished?: string
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    ...(datePublished ? { datePublished } : {}),
    mainEntity: faqs.map(faq => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

export function generateOrganizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Home Internet Match',
    url: 'https://homeinternetmatch.com',
    logo: 'https://homeinternetmatch.com/him-logo.webp',
    description: 'Compare wired internet plans and service areas from participating providers.',
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'Customer Service',
      areaServed: 'US',
      availableLanguage: 'en',
    },
  };
}

export function generateHowToSchema(opts: {
  name: string;
  description: string;
  totalTime?: string;
  steps: { name: string; text: string }[];
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: opts.name,
    description: opts.description,
    ...(opts.totalTime ? { totalTime: opts.totalTime } : {}),
    step: opts.steps.map((s, i) => ({
      '@type': 'HowToStep',
      position: i + 1,
      name: s.name,
      text: s.text,
    })),
  };
}

export function generateProviderSchema(provider: {
  name: string;
  description: string;
  rating: number;
  reviewCount: number;
  slug: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: provider.name,
    description: provider.description,
    url: `https://homeinternetmatch.com/provider/${provider.slug}`,
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: provider.rating.toFixed(1),
      bestRating: '5',
      ratingCount: provider.reviewCount,
    },
  };
}

export function generateProductSchema(provider: {
  name: string;
  description: string;
  rating: number;
  reviewCount: number;
  slug: string;
  plans: Array<{ name: string; price: number; promoPrice: number; speed: number }>;
  additionalProperties?: Array<{ name: string; value: string }>;
  reviews?: Array<{ author: string; rating: number; body: string }>;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${provider.name} Internet Service`,
    description: provider.description,
    url: `https://homeinternetmatch.com/provider/${provider.slug}`,
    brand: {
      '@type': 'Brand',
      name: provider.name,
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: provider.rating.toFixed(1),
      bestRating: '5',
      worstRating: '1',
      ratingCount: provider.reviewCount,
    },
    ...(provider.additionalProperties?.length
      ? {
          additionalProperty: provider.additionalProperties.map(p => ({
            '@type': 'PropertyValue',
            name: p.name,
            value: p.value,
          })),
        }
      : {}),
    ...(provider.reviews?.length
      ? {
          review: provider.reviews.map(r => ({
            '@type': 'Review',
            reviewRating: {
              '@type': 'Rating',
              ratingValue: r.rating,
              bestRating: 5,
            },
            author: {
              '@type': 'Person',
              name: r.author,
            },
            reviewBody: r.body,
          })),
        }
      : {}),
    offers: provider.plans.map(plan => ({
      '@type': 'Offer',
      name: plan.name,
      price: (plan.promoPrice < plan.price ? plan.promoPrice : plan.price).toFixed(2),
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      url: `https://homeinternetmatch.com/provider/${provider.slug}`,
    })),
  };
}

export function generateItemListSchema(items: Array<{ name: string; url: string; description?: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      url: item.url,
      ...(item.description && { description: item.description }),
    })),
  };
}

export function generateArticleSchema(opts: {
  title: string;
  description: string;
  url: string;
  datePublished: string;
  dateModified: string;
  authorName: string;
  authorUrl?: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: opts.title,
    description: opts.description,
    url: canonicalSchemaPage(opts.url),
    datePublished: opts.datePublished,
    dateModified: opts.dateModified,
    author: {
      '@type': 'Organization',
      name: opts.authorName,
      ...(opts.authorUrl && { url: opts.authorUrl }),
    },
    publisher: {
      '@type': 'Organization',
      name: 'Home Internet Match',
      url: 'https://homeinternetmatch.com',
      logo: {
        '@type': 'ImageObject',
        url: 'https://homeinternetmatch.com/him-logo.webp',
      },
    },
  };
}

export function generateLocalBusinessSchema(opts: {
  city: string;
  state: string;
  zip?: string;
  providerCount: number;
  topSpeed: number;
  minPrice: number;
  providerNames: string[];
  url: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': `https://homeinternetmatch.com${opts.url}`,
    name: `Internet Providers in ${opts.city}, ${opts.state}`,
    description: `Compare ${opts.providerCount} internet providers in ${opts.city}, ${opts.state}. Speeds up to ${opts.topSpeed} Mbps, starting at $${opts.minPrice}/mo. Providers include ${opts.providerNames.slice(0, 5).join(', ')}.`,
    url: `https://homeinternetmatch.com${opts.url}`,
    address: {
      '@type': 'PostalAddress',
      addressLocality: opts.city,
      addressRegion: opts.state,
      ...(opts.zip && { postalCode: opts.zip }),
      addressCountry: 'US',
    },
    areaServed: {
      '@type': 'City',
      name: opts.city,
      containedInPlace: {
        '@type': 'State',
        name: opts.state,
      },
    },
    priceRange: `$${opts.minPrice}+/mo`,
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        opens: '08:00',
        closes: '22:00',
      },
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Saturday', 'Sunday'],
        opens: '09:00',
        closes: '20:00',
      },
    ],
  };
}

// Speakable schema — marks content sections suitable for text-to-speech AI
export function generateSpeakableSchema(cssSelectors: string[], url: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': url,
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: cssSelectors,
    },
  };
}

export function generateFactCheckSchema(opts: {
  url: string;
  claim: string;
  ratingValue: number;
  bestRating: number;
  reviewerName?: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ClaimReview',
    url: opts.url,
    claimReviewed: opts.claim,
    itemReviewed: {
      '@type': 'Claim',
      appearance: { '@type': 'WebPage', url: opts.url },
    },
    reviewRating: {
      '@type': 'Rating',
      ratingValue: opts.ratingValue,
      bestRating: opts.bestRating,
      alternateName: 'Verified',
    },
    author: {
      '@type': 'Organization',
      name: opts.reviewerName ?? 'Home Internet Match',
      url: 'https://homeinternetmatch.com',
    },
  };
}

export function generateDatasetSchema(opts: {
  name: string;
  description: string;
  url: string;
  dateModified: string;
  keywords: string[];
  variables: Array<{ name: string; value: string }>;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: opts.name,
    description: opts.description,
    url: opts.url,
    dateModified: opts.dateModified,
    keywords: opts.keywords,
    creator: {
      '@type': 'Organization',
      name: 'Home Internet Match',
      url: 'https://homeinternetmatch.com',
    },
    license: 'https://creativecommons.org/licenses/by/4.0/',
    isAccessibleForFree: true,
    measurementTechnique: 'FCC Broadband Data Collection, provider-reported data, verified speed tests',
    variableMeasured: opts.variables.map(v => ({
      '@type': 'PropertyValue',
      name: v.name,
      value: v.value,
    })),
  };
}
