import { useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';

declare global {
  interface Window {
    debugSEO?: () => void;
  }
}

export interface SoftwareSchemaDetails {
  name: string;
  description?: string;
  applicationCategory?: string;
  operatingSystem?: string;
  educationalUse?: string;
}

export interface SEOProps {
  title: string;
  description: string;
  keywords?: string;
  canonicalPath?: string;
  image?: string;
  imageAlt?: string;
  type?: 'website' | 'article' | 'book' | 'course' | 'service' | 'software' | 'collection';
  pageType?: 'WebPage' | 'AboutPage' | 'ContactPage' | 'CollectionPage';
  noindex?: boolean;
  // Dynamic SEO Structured Data extensions
  authorName?: string;
  publishDate?: string;
  modifiedDate?: string;
  courseDetails?: {
    name: string;
    description?: string;
    provider?: string;
    category?: string;
  };
  softwareDetails?: SoftwareSchemaDetails;
  faqs?: Array<{ question: string; answer: string }>;
  breadcrumbs?: Array<{ name: string; path: string }>;
  customSchema?: any[];
}

const SITE_ORIGIN = 'https://forenclue.in';
const DEFAULT_SOCIAL_IMAGE = `${SITE_ORIGIN}/og/home.png`;

export function normalizePublicSocialImageUrl(raw?: string): string {
  if (!raw || typeof raw !== 'string') return DEFAULT_SOCIAL_IMAGE;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('blob:') || trimmed.startsWith('localdb://')) {
    return DEFAULT_SOCIAL_IMAGE;
  }
  if (trimmed.startsWith('firestore-blob://')) {
    const blobId = trimmed.replace('firestore-blob://', '').trim();
    return blobId ? `${SITE_ORIGIN}/api/social-image/${encodeURIComponent(blobId)}` : DEFAULT_SOCIAL_IMAGE;
  }
  if (trimmed.includes('firestore-blob://')) {
    const match = trimmed.match(/firestore-blob:\/\/([A-Za-z0-9_-]+)/);
    if (match?.[1]) {
      return `${SITE_ORIGIN}/api/social-image/${encodeURIComponent(match[1])}`;
    }
  }
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed.replace(/^https:\/\/www\.forenclue\.in(?=\/|$)/i, SITE_ORIGIN);
  }
  const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${SITE_ORIGIN}${cleanPath}`;
}

function normalizeCanonicalUrl(rawPath: string): string {
  const trimmed = (rawPath || '/').trim();
  if (!trimmed || trimmed === '/') return `${SITE_ORIGIN}/`;
  const withLeadingSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  const [pathnamePart, queryPart] = withLeadingSlash.split('?');
  const normalizedPathname = pathnamePart === '/' ? '/' : pathnamePart.replace(/\/+$/, '');
  return queryPart
    ? `${SITE_ORIGIN}${normalizedPathname}?${queryPart}`
    : `${SITE_ORIGIN}${normalizedPathname}`;
}

function detectImageMimeType(url: string): string {
  const lower = url.toLowerCase().split('?')[0];
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  return 'image/png';
}

export function SEO({
  title,
  description,
  keywords,
  canonicalPath = '',
  image,
  imageAlt,
  type = 'website',
  pageType,
  noindex = false,
  authorName,
  publishDate,
  modifiedDate,
  courseDetails,
  softwareDetails,
  faqs,
  breadcrumbs,
  customSchema,
}: SEOProps) {
  const location = useLocation();
  const siteTitle = 'ForenClue – Forensic Science Courses, Cases & Colleges';
  const formattedTitle = title
    ? /forenclue/i.test(title)
      ? title
      : `${title} | ForenClue`
    : siteTitle;
  const resolvedImageAlt = imageAlt || formattedTitle;
  const metaKeywords =
    keywords ||
    'forensic science, forensic courses india, forensic case studies, forensic colleges india, virtual forensic lab, digital forensics, forenclue';
  const resolvedCanonicalPath = canonicalPath || location.pathname || '/';
  const absoluteCanonicalUrl = normalizeCanonicalUrl(resolvedCanonicalPath);

  // Determine optimal image URL (must be absolute public HTTPS URL for social crawlers)
  let ogImg = normalizePublicSocialImageUrl(image);

  // Optimize Blogger and Google User Content image parameters to deliver high-res sizes for social crawlers
  if (ogImg && ogImg.includes('googleusercontent.com')) {
    const pathRegex = /\/s(\d+)(?:-[a-zA-Z0-9_-]+)*\//;
    const match = ogImg.match(pathRegex);
    if (match) {
      const size = parseInt(match[1], 10);
      if (size < 1200) {
        ogImg = ogImg.replace(pathRegex, '/s1200/');
      }
    } else {
      const queryRegex = /=s(\d+)(?:-[a-zA-Z0-9_-]+)*/;
      const queryMatch = ogImg.match(queryRegex);
      if (queryMatch) {
        const size = parseInt(queryMatch[1], 10);
        if (size < 1200) {
          ogImg = ogImg.replace(queryRegex, '=s1200');
        }
      }
    }
  }

  const ogImageType = detectImageMimeType(ogImg);
  const resolvedWebPageType =
    pageType || (type === 'collection' ? 'CollectionPage' : 'WebPage');

  const webPageNode: Record<string, any> = {
    '@type': resolvedWebPageType,
    '@id': `${absoluteCanonicalUrl}#webpage`,
    url: absoluteCanonicalUrl,
    name: formattedTitle,
    description,
    inLanguage: 'en-IN',
    isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
    publisher: { '@id': `${SITE_ORIGIN}/#organization` },
    image: ogImg,
    primaryImageOfPage: {
      '@type': 'ImageObject',
      '@id': `${absoluteCanonicalUrl}#primaryimage`,
      url: ogImg,
    },
  };

  // Structured Data Graph Architecture
  const graphData: any[] = [
    {
      '@type': 'EducationalOrganization',
      '@id': `${SITE_ORIGIN}/#organization`,
      name: 'ForenClue',
      alternateName: 'ForenClue Ventures',
      url: SITE_ORIGIN,
      foundingDate: '2025',
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Pune',
        addressRegion: 'Maharashtra',
        addressCountry: 'IN',
      },
      email: 'forenclue@gmail.com',
      logo: {
        '@type': 'ImageObject',
        '@id': `${SITE_ORIGIN}/#logo`,
        url: `${SITE_ORIGIN}/icon-512x512.png`,
        width: 512,
        height: 512,
      },
      sameAs: [
        'https://www.linkedin.com/company/foren-clue',
        'https://www.youtube.com/@ForenClue',
        'https://www.instagram.com/forenclue',
        'https://t.me/forenclue',
      ],
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_ORIGIN}/#website`,
      url: SITE_ORIGIN,
      name: 'ForenClue',
      inLanguage: 'en-IN',
      publisher: { '@id': `${SITE_ORIGIN}/#organization` },
      potentialAction: {
        '@type': 'SearchAction',
        target: {
          '@type': 'EntryPoint',
          urlTemplate: `${SITE_ORIGIN}/colleges?q={search_term_string}`,
        },
        'query-input': 'required name=search_term_string',
      },
    },
    webPageNode,
  ];

  if (type === 'article') {
    const articleId = `${absoluteCanonicalUrl}#article`;
    webPageNode.mainEntity = { '@id': articleId };
    const articleNode: Record<string, any> = {
      '@type': 'BlogPosting',
      '@id': articleId,
      isPartOf: { '@id': `${absoluteCanonicalUrl}#webpage` },
      mainEntityOfPage: { '@id': `${absoluteCanonicalUrl}#webpage` },
      headline: title || formattedTitle,
      description,
      inLanguage: 'en-IN',
      image: ogImg,
      publisher: { '@id': `${SITE_ORIGIN}/#organization` },
    };
    if (authorName) articleNode.author = { '@type': 'Person', name: authorName };
    if (publishDate) articleNode.datePublished = publishDate;
    if (modifiedDate || publishDate) articleNode.dateModified = modifiedDate || publishDate;
    graphData.push(articleNode);
  }

  if (type === 'book') {
    const bookId = `${absoluteCanonicalUrl}#book`;
    webPageNode.mainEntity = { '@id': bookId };
    const bookNode: Record<string, any> = {
      '@type': 'Book',
      '@id': bookId,
      name: title || formattedTitle,
      description,
      inLanguage: 'en-IN',
      image: ogImg,
      publisher: { '@id': `${SITE_ORIGIN}/#organization` },
    };
    if (authorName) bookNode.author = { '@type': 'Person', name: authorName };
    graphData.push(bookNode);
  }

  if (type === 'course' && courseDetails) {
    const courseId = `${absoluteCanonicalUrl}#course`;
    webPageNode.mainEntity = { '@id': courseId };
    graphData.push({
      '@type': 'Course',
      '@id': courseId,
      name: courseDetails.name,
      description: courseDetails.description || description,
      inLanguage: 'en-IN',
      provider: { '@id': `${SITE_ORIGIN}/#organization` },
      educationalLevel: 'Higher Education',
      about: courseDetails.category || 'Forensic Science',
      image: ogImg,
    });
  }

  if (type === 'service') {
    const serviceId = `${absoluteCanonicalUrl}#service`;
    webPageNode.mainEntity = { '@id': serviceId };
    graphData.push({
      '@type': 'Service',
      '@id': serviceId,
      name: title || formattedTitle,
      description,
      areaServed: { '@type': 'Country', name: 'India' },
      provider: { '@id': `${SITE_ORIGIN}/#organization` },
      image: ogImg,
    });
  }

  if (type === 'software' || softwareDetails) {
    const appId = `${absoluteCanonicalUrl}#webapp`;
    webPageNode.mainEntity = { '@id': appId };
    graphData.push({
      '@type': 'WebApplication',
      '@id': appId,
      name: softwareDetails?.name || title || formattedTitle,
      description: softwareDetails?.description || description,
      url: absoluteCanonicalUrl,
      applicationCategory: softwareDetails?.applicationCategory || 'EducationalApplication',
      operatingSystem: softwareDetails?.operatingSystem || 'All',
      inLanguage: 'en-IN',
      image: ogImg,
      provider: { '@id': `${SITE_ORIGIN}/#organization` },
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'INR',
      },
    });
  }

  if (faqs && faqs.length > 0) {
    graphData.push({
      '@type': 'FAQPage',
      '@id': `${absoluteCanonicalUrl}#faq`,
      mainEntity: faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: { '@type': 'Answer', text: faq.answer },
      })),
    });
  }

  if (breadcrumbs && breadcrumbs.length > 0) {
    const breadcrumbId = `${absoluteCanonicalUrl}#breadcrumbs`;
    webPageNode.breadcrumb = { '@id': breadcrumbId };
    graphData.push({
      '@type': 'BreadcrumbList',
      '@id': breadcrumbId,
      itemListElement: breadcrumbs.map((crumb, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: crumb.name,
        item: normalizeCanonicalUrl(crumb.path),
      })),
    });
  }

  if (customSchema && customSchema.length > 0) {
    graphData.push(...customSchema);
  }

  const jsonLdData = {
    '@context': 'https://schema.org',
    '@graph': graphData,
  };

  useEffect(() => {
    window.debugSEO = () => {
      const currentTitle = document.title;
      const ogTitle = document.querySelector('meta[property="og:title"]')?.getAttribute('content');
      const ogDesc = document.querySelector('meta[property="og:description"]')?.getAttribute('content');
      const ogImage = document.querySelector('meta[property="og:image"]')?.getAttribute('content');
      const ogUrl = document.querySelector('meta[property="og:url"]')?.getAttribute('content');
      const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href');
      return { currentTitle, ogTitle, ogDesc, ogImage, ogUrl, canonical };
    };
  }, [formattedTitle, description, ogImg, absoluteCanonicalUrl]);

  const robotsContent = noindex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

  return (
    <Helmet>
      <title>{formattedTitle}</title>
      <meta name="description" content={description} />
      <meta name="robots" content={robotsContent} />
      <meta name="content-language" content="en-IN" />
      <meta name="keywords" content={metaKeywords} />
      <meta name="geo.region" content="IN-MH" />
      <meta name="geo.placename" content="Pune" />
      <meta name="geo.position" content="18.5204;73.8567" />
      <meta name="ICBM" content="18.5204, 73.8567" />

      <link rel="canonical" href={absoluteCanonicalUrl} />

      {/* OpenGraph */}
      <meta property="og:title" content={formattedTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content={type === 'article' ? 'article' : 'website'} />
      <meta property="og:url" content={absoluteCanonicalUrl} />
      <meta property="og:site_name" content="ForenClue" />
      <meta property="og:locale" content="en_IN" />
      <meta property="og:image" content={ogImg} />
      <meta property="og:image:secure_url" content={ogImg} />
      <meta property="og:image:type" content={ogImageType} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:image:alt" content={resolvedImageAlt} />
      {type === 'article' && publishDate && (
        <meta property="article:published_time" content={publishDate} />
      )}
      {type === 'article' && (modifiedDate || publishDate) && (
        <meta property="article:modified_time" content={modifiedDate || publishDate} />
      )}

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={formattedTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImg} />
      <meta name="twitter:image:alt" content={resolvedImageAlt} />
      <meta name="twitter:site" content="@ForenClue" />
      <meta name="twitter:creator" content="@ForenClue" />

      {/* Structured Data */}
      <script type="application/ld+json">{JSON.stringify(jsonLdData)}</script>
    </Helmet>
  );
}

export type SEOHeaderProps = SEOProps;
export const SEOHeader = SEO;

export { SEOManager } from './SEOManager';
export type { SEOManagerProps } from './SEOManager';
