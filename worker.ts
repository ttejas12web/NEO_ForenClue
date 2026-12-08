import { onRequestGet as initializeLinkedIn } from './functions/api/auth/linkedin/init';
import {
  onRequestGet as completeLinkedInGet,
  onRequestPost as completeLinkedInPost,
} from './functions/api/auth/linkedin/callback';
import {
  getCuratedCaseSources,
  hasValidCaseSources,
  formatPolicySafeCaseTitle,
} from './src/data/caseSources';

interface Env {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
  LINKEDIN_CLIENT_ID?: string;
  LINKEDIN_CLIENT_SECRET?: string;
  LINKEDIN_FIREBASE_SESSION_SECRET?: string;
  FIREBASE_API_KEY?: string;
  FIREBASE_PROJECT_ID?: string;
  FIRESTORE_DATABASE_ID?: string;
}

interface SocialMetadata {
  title: string;
  description: string;
  image: string;
  imageType?: string;
  imageWidth?: number;
  imageHeight?: number;
  canonicalUrl: string;
  ogUrl?: string;
  type: 'website' | 'article' | 'book' | 'profile';
  dynamic: boolean;
}

interface DynamicTarget {
  collection: string;
  documentId: string;
  type: SocialMetadata['type'];
  label: string;
}

interface FirestoreValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  timestampValue?: string;
  nullValue?: null;
  arrayValue?: { values?: FirestoreValue[] };
  mapValue?: { fields?: Record<string, FirestoreValue> };
}

interface FirestoreDocument {
  fields?: Record<string, FirestoreValue>;
}

interface HtmlRewriterElement {
  remove(): void;
  prepend(content: string, options?: { html?: boolean }): void;
  append(content: string, options?: { html?: boolean }): void;
}

interface HtmlRewriterHandler {
  element?(element: HtmlRewriterElement): void | Promise<void>;
}

interface HtmlRewriterInstance {
  on(selector: string, handler: HtmlRewriterHandler): HtmlRewriterInstance;
  transform(response: Response): Response;
}

declare const HTMLRewriter: {
  new (): HtmlRewriterInstance;
};

const SITE_ORIGIN = 'https://forenclue.in';
const MAX_SOCIAL_IMAGE_BYTES = 5 * 1024 * 1024;
const DEFAULT_IMAGE = `${SITE_ORIGIN}/og/home.png`;
const COLLEGES_OG_IMAGE = `${SITE_ORIGIN}/og/colleges.png`;

const ROUTE_DEFAULTS: Record<string, Omit<SocialMetadata, 'canonicalUrl' | 'dynamic'>> = {
  '/': {
    title: 'ForenClue – Forensic Science Courses, Cases & Colleges',
    description:
      'Master forensic science on ForenClue with structured courses, real case studies, 3D virtual labs, e-books, quizzes, and 120+ verified Indian colleges.',
    image: DEFAULT_IMAGE,
    imageType: 'image/png',
    imageWidth: 1200,
    imageHeight: 630,
    type: 'website',
  },
  '/about': {
    title: 'About ForenClue – Mission, Team & Academic Mentors',
    description:
      'Learn about ForenClue, an MSME Udyam registered forensic science education platform in Pune, India. Review our editorial standards, leadership team, and mentor.',
    image: `${SITE_ORIGIN}/og/about.png`,
    imageType: 'image/png',
    imageWidth: 1200,
    imageHeight: 630,
    type: 'website',
  },
  '/contact': {
    title: 'Contact ForenClue – Support & Official Inquiries',
    description:
      'Contact ForenClue Ventures in Pune, India at forenclue@gmail.com for student support, editorial queries, workshops, and university partnerships.',
    image: `${SITE_ORIGIN}/og/contact.png`,
    imageType: 'image/png',
    imageWidth: 1200,
    imageHeight: 630,
    type: 'website',
  },
  '/privacy': {
    title: 'Privacy Policy | ForenClue',
    description:
      'Read how ForenClue Ventures collects, uses, protects, and manages personal information, cookies, and data privacy rights on forenclue.in.',
    image: `${SITE_ORIGIN}/og/privacy.png`,
    imageType: 'image/png',
    imageWidth: 1200,
    imageHeight: 630,
    type: 'website',
  },
  '/terms': {
    title: 'Terms and Conditions | ForenClue',
    description:
      'Review the official Terms and Conditions governing user accounts, courses, educational content, and platform services on ForenClue.',
    image: `${SITE_ORIGIN}/og/terms.png`,
    imageType: 'image/png',
    imageWidth: 1200,
    imageHeight: 630,
    type: 'website',
  },
  '/refund-policy': {
    title: 'Refund & Cancellation Policy | ForenClue',
    description:
      'Review ForenClue Ventures cancellation windows, return eligibility criteria, and refund timelines for courses, study materials, and paid services.',
    image: `${SITE_ORIGIN}/og/refund.png`,
    imageType: 'image/png',
    imageWidth: 1200,
    imageHeight: 630,
    type: 'website',
  },
  '/shipping-policy': {
    title: 'Shipping & Delivery Policy | ForenClue',
    description:
      'Read ForenClue Ventures shipping guidelines, dispatch timelines, courier delivery terms, and order tracking policies across India.',
    image: `${SITE_ORIGIN}/og/shipping.png`,
    imageType: 'image/png',
    imageWidth: 1200,
    imageHeight: 630,
    type: 'website',
  },
  '/ebooks': {
    title: 'Forensic E-Books & Reference E-Library | ForenClue',
    description:
      'Access forensic science reference textbooks, laboratory manuals, study notes, and research handbooks in the ForenClue academic E-Library.',
    image: `${SITE_ORIGIN}/og/ebooks.png`,
    imageType: 'image/png',
    imageWidth: 1200,
    imageHeight: 630,
    type: 'website',
  },
  '/cases': {
    title: 'Forensic Case Studies & Analysis Archive | ForenClue',
    description:
      'Review documented forensic case studies covering evidence analysis, toxicology, pathology, ballistics, and digital forensics with verified academic references.',
    image: `${SITE_ORIGIN}/og/cases.png`,
    imageType: 'image/png',
    imageWidth: 1200,
    imageHeight: 630,
    type: 'website',
  },
  '/courses': {
    title: 'Forensic Science Courses & Certification | ForenClue',
    description:
      'Enroll in structured forensic science courses covering toxicology, digital forensics, DNA analysis, and crime scene documentation with official certificates.',
    image: `${SITE_ORIGIN}/og/courses.png`,
    imageType: 'image/png',
    imageWidth: 1200,
    imageHeight: 630,
    type: 'website',
  },
  '/quizzes': {
    title: 'Forensic Quizzes, UGC-NET & NFAT Practice | ForenClue',
    description:
      'Practice forensic science MCQs, weekly challenges, and UGC-NET (Code 82) & NFAT diagnostic assessments with live rankings on ForenClue.',
    image: `${SITE_ORIGIN}/og/quizzes.png`,
    imageType: 'image/png',
    imageWidth: 1200,
    imageHeight: 630,
    type: 'website',
  },
  '/webinar': {
    title: 'Forensic Science Webinars & Workshops | ForenClue',
    description:
      'Register for live forensic science webinars and workshops led by academic faculty and industry practitioners, complete with participation certificates.',
    image: `${SITE_ORIGIN}/og/webinar.png`,
    imageType: 'image/png',
    imageWidth: 1200,
    imageHeight: 630,
    type: 'website',
  },
  '/services': {
    title: 'Forensic Workshops & Academic Services | ForenClue',
    description:
      'Explore ForenClue institutional workshops, university collaborations, certification programs, and professional forensic education consultancy.',
    image: `${SITE_ORIGIN}/og/services.png`,
    imageType: 'image/png',
    imageWidth: 1200,
    imageHeight: 630,
    type: 'website',
  },
  '/careers': {
    title: 'Forensic Science Careers & Internships | ForenClue',
    description:
      'Explore forensic science career roadmaps, salary insights in India, research internships, and academic opportunities with ForenClue.',
    image: `${SITE_ORIGIN}/og/careers.png`,
    imageType: 'image/png',
    imageWidth: 1200,
    imageHeight: 630,
    type: 'website',
  },
  '/certificate': {
    title: 'Official Certificate Verification | ForenClue',
    description:
      'Verify official course completion, workshop, and academic credentials issued by ForenClue instantly using the unique certificate ID.',
    image: `${SITE_ORIGIN}/og/certificate.png`,
    imageType: 'image/png',
    imageWidth: 1200,
    imageHeight: 630,
    type: 'website',
  },
  '/employees': {
    title: 'Official Employee & Staff Verification | ForenClue',
    description:
      'Verify ForenClue staff, volunteer, and ambassador credentials through the official ForenClue employee verification directory.',
    image: `${SITE_ORIGIN}/og/employees.png`,
    imageType: 'image/png',
    imageWidth: 1200,
    imageHeight: 630,
    type: 'website',
  },
  '/volunteers': {
    title: 'ForenClue Volunteer Program & Network',
    description:
      'Join the ForenClue Volunteer Network to contribute to forensic science education, campus outreach, and student mentorship across India.',
    image: `${SITE_ORIGIN}/og/volunteers.png`,
    imageType: 'image/png',
    imageWidth: 1200,
    imageHeight: 630,
    type: 'website',
  },
  '/ambassadors': {
    title: 'Campus Ambassador Program | ForenClue',
    description:
      'Represent ForenClue at your university as a Campus Ambassador and organize forensic science seminars, workshops, and academic initiatives.',
    image: `${SITE_ORIGIN}/og/ambassadors.png`,
    imageType: 'image/png',
    imageWidth: 1200,
    imageHeight: 630,
    type: 'website',
  },
  '/colleges': {
    title: 'Top Forensic Science Colleges in India | ForenClue',
    description:
      'Compare 120+ B.Sc. and M.Sc. Forensic Science colleges in India across NFSU, government, and private universities with fees, NAAC grades, and exams.',
    image: COLLEGES_OG_IMAGE,
    imageType: 'image/png',
    imageWidth: 1200,
    imageHeight: 630,
    type: 'website',
  },
  '/college': {
    title: 'Top Forensic Science Colleges in India | ForenClue',
    description:
      'Compare 120+ B.Sc. and M.Sc. Forensic Science colleges in India across NFSU, government, and private universities with fees, NAAC grades, and exams.',
    image: COLLEGES_OG_IMAGE,
    imageType: 'image/png',
    imageWidth: 1200,
    imageHeight: 630,
    type: 'website',
  },
  '/podcast': {
    title: 'Forensic Science Podcast & Expert Talks | ForenClue',
    description:
      'Listen to conversations with forensic scientists, educators, legal experts, and cybersecurity professionals on real-world methods and career guidance.',
    image: `${SITE_ORIGIN}/og/podcast.png`,
    imageType: 'image/png',
    imageWidth: 1200,
    imageHeight: 630,
    type: 'website',
  },
  '/simulations': {
    title: '3D Virtual Forensic Science Labs | ForenClue',
    description:
      'Practice forensic instrumentation online with 3D Compound, Stereo, and Comparison Microscopes plus a UV-Vis Spectrophotometer and lab manuals.',
    image: `${SITE_ORIGIN}/og/simulations.png`,
    imageType: 'image/png',
    imageWidth: 1200,
    imageHeight: 630,
    type: 'website',
  },
  '/simulations/microscope': {
    title: '3D Compound Microscope Virtual Lab | ForenClue',
    description:
      'Operate a 3D compound light microscope online with magnification controls, focus tuning, hair medullary index slides, and a forensic laboratory guide.',
    image: `${SITE_ORIGIN}/og/microscope.png`,
    imageType: 'image/png',
    imageWidth: 1200,
    imageHeight: 630,
    type: 'website',
  },
  '/simulations/stereo-microscope': {
    title: '3D Stereo Zoom Microscope Simulator | ForenClue',
    description:
      'Examine hair morphology, diatoms, fibers, pollen, and botanical specimens using ForenClue’s interactive 3D forensic stereo zoom microscope simulator.',
    image: `${SITE_ORIGIN}/og/stereo-microscope.png`,
    imageType: 'image/png',
    imageWidth: 1200,
    imageHeight: 630,
    type: 'website',
  },
  '/simulations/comparison-microscope': {
    title: '3D Comparison Microscope Simulator | ForenClue',
    description:
      'Compare fired bullet striations, cartridge breechface marks, and forensic fibers side-by-side in our interactive 3D comparison microscope lab.',
    image: `${SITE_ORIGIN}/og/comparison-microscope.png`,
    imageType: 'image/png',
    imageWidth: 1200,
    imageHeight: 630,
    type: 'website',
  },
  '/simulations/spectrophotometer': {
    title: 'UV-Vis Spectrophotometer Virtual Lab | ForenClue',
    description:
      'Run interactive UV-Vis spectrophotometry experiments covering Beer-Lambert Law calculations, wavelength calibration, CO-oximetry, and ink analysis.',
    image: `${SITE_ORIGIN}/og/spectrophotometer.png`,
    imageType: 'image/png',
    imageWidth: 1200,
    imageHeight: 630,
    type: 'website',
  },
  '/files': {
    title: 'Forensic E-Books & Reference E-Library | ForenClue',
    description:
      'Access forensic science reference textbooks, laboratory manuals, study notes, and research handbooks in the ForenClue academic E-Library.',
    image: `${SITE_ORIGIN}/og/ebooks.png`,
    imageType: 'image/png',
    imageWidth: 1200,
    imageHeight: 630,
    type: 'website',
  },
};

const STATIC_PAGE_PATHS = new Set([
  '/',
  '/about',
  '/courses',
  '/cases',
  '/careers',
  '/services',
  '/ebooks',
  '/files',
  '/contact',
  '/privacy',
  '/terms',
  '/terms-and-conditions',
  '/refund-policy',
  '/refund',
  '/return-policy',
  '/cancellation-refund',
  '/shipping-policy',
  '/shipping',
  '/podcast',
  '/certificate',
  '/webinar',
  '/employees',
  '/volunteers',
  '/ambassadors',
  '/forms',
  '/simulations',
  '/simulations/stereo-microscope',
  '/simulations/microscope',
  '/simulations/comparison-microscope',
  '/simulations/spectrophotometer',
  '/quizzes',
  '/colleges',
  '/college',
  '/profile',
  '/dashboard',
  '/login',
  '/admin',
  '/maintenance',
]);

const DYNAMIC_PAGE_PATTERNS = [
  /^\/(?:cases|case-studies)\/[^/]+$/,
  /^\/player\/[^/]+$/,
  /^\/quizzes\/[^/]+(?:\/leaderboard)?$/,
  /^\/(?:colleges|college)\/[^/]+$/,
  /^\/profile\/[^/]+$/,
];

const jsonError = (message: string, status: number): Response =>
  Response.json(
    { type: 'LINKEDIN_AUTH_ERROR', error: message },
    { status, headers: { 'Cache-Control': 'no-store' } },
  );

function decodeFirestoreValue(value: FirestoreValue): unknown {
  if ('stringValue' in value) return value.stringValue ?? '';
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return value.doubleValue;
  if ('booleanValue' in value) return value.booleanValue;
  if ('timestampValue' in value) return value.timestampValue;
  if ('nullValue' in value) return null;
  if ('arrayValue' in value) {
    return (value.arrayValue?.values ?? []).map(decodeFirestoreValue);
  }
  if ('mapValue' in value) {
    return decodeFirestoreFields(value.mapValue?.fields ?? {});
  }
  return undefined;
}

function decodeFirestoreFields(fields: Record<string, FirestoreValue>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [key, decodeFirestoreValue(value)]),
  );
}

function valueAtPath(data: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce<unknown>((current, segment) => {
    if (!current || typeof current !== 'object' || Array.isArray(current)) return undefined;
    return (current as Record<string, unknown>)[segment];
  }, data);
}

function firstText(data: Record<string, unknown>, paths: string[]): string {
  for (const path of paths) {
    const value = valueAtPath(data, path);
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  }
  return '';
}

function firstNumber(data: Record<string, unknown>, paths: string[]): number | undefined {
  for (const path of paths) {
    const value = valueAtPath(data, path);
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) return value;
    if (typeof value === 'string') {
      const parsed = Number(value);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
  }
  return undefined;
}

function imageStrings(value: unknown): string[] {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed ? [trimmed] : [];
  }
  if (Array.isArray(value)) return value.flatMap(imageStrings);
  if (!value || typeof value !== 'object') return [];

  const record = value as Record<string, unknown>;
  const imageKeys = [
    'url',
    'src',
    'image',
    'imageUrl',
    'coverImage',
    'coverUrl',
    'thumbnail',
    'thumbnailUrl',
  ];
  return imageKeys.flatMap((key) => imageStrings(record[key]));
}

function isGenericBrandImage(value: string): boolean {
  const normalized = value.toLowerCase();
  return (
    value === DEFAULT_IMAGE ||
    normalized.includes('/images/og/') ||
    normalized.includes('/og/') ||
    normalized.includes('forenclue_og_banner') ||
    /(?:^|[\/_-])(logo|placeholder|fallback|default)(?:[\/.?_-]|$)/.test(normalized)
  );
}

function firstPageImage(data: Record<string, unknown>, collection: string): string {
  const directPaths = collection === 'ebooks'
    ? [
        'coverImage',
        'coverUrl',
        'thumbnailUrl',
        'thumbnail',
        'imageUrl',
        'image',
      ]
    : [
        'image',
        'heroImage',
        'featuredImage',
        'coverImage',
        'coverUrl',
        'thumbnailUrl',
        'thumbnail',
        'poster',
        'bannerImage',
        'imageUrl',
        'avatar',
        'speaker.avatar',
      ];
  const galleryPaths = [
    'contentImages',
    'images',
    'gallery',
    'evidenceImages',
    'media',
    'sections',
  ];
  const candidates = [...directPaths, ...galleryPaths]
    .flatMap((path) => imageStrings(valueAtPath(data, path)))
    .filter((value, index, values) => values.indexOf(value) === index);

  // Prefer the first real page/content image over a site logo or generic OG card.
  return candidates.find((candidate) => !isGenericBrandImage(candidate)) || candidates[0] || '';
}

function truncate(value: string, maxLength: number): string {
  const normalized = value.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength - 1).trimEnd()}…`;
}

function absoluteUrl(value: string, fallback: string): string {
  if (!value) return fallback;
  try {
    const resolved = new URL(value, SITE_ORIGIN);
    if (resolved.hostname === 'www.forenclue.in') resolved.hostname = 'forenclue.in';
    return resolved.toString();
  } catch {
    return fallback;
  }
}

function socialImageUrl(
  value: string,
  fallback: string,
  requestOrigin: string,
  revision?: string | null,
): string {
  if (!value) return fallback;

  if (value.startsWith('firestore-blob://')) {
    const blobId = value.slice('firestore-blob://'.length);
    if (/^[a-zA-Z0-9_-]{1,128}$/.test(blobId)) {
      const imageUrl = new URL(`/api/social-image/${encodeURIComponent(blobId)}`, requestOrigin);
      if (revision) imageUrl.searchParams.set('v', revision);
      return imageUrl.toString();
    }
    return fallback;
  }

  // Browser-local and inline URLs cannot be fetched by social crawlers.
  if (value.startsWith('localdb://') || value.startsWith('blob:') || value.startsWith('data:')) {
    return fallback;
  }

  return absoluteUrl(value, fallback);
}

function firestoreDocumentsUrl(env: Env, pathSegments: string[]): URL {
  const projectId = env.FIREBASE_PROJECT_ID || 'gen-lang-client-0244976845';
  const databaseId =
    env.FIRESTORE_DATABASE_ID || 'ai-studio-forenclue-b34a37b4-310e-4cb1-a96f-b72c4dfcd96e';
  const encodedPath = pathSegments.map(encodeURIComponent).join('/');
  const endpoint = new URL(
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(databaseId)}/documents/${encodedPath}`,
  );
  if (env.FIREBASE_API_KEY) endpoint.searchParams.set('key', env.FIREBASE_API_KEY);
  return endpoint;
}

function decodeBase64DataUrl(value: string): Uint8Array | undefined {
  const separator = value.indexOf(',');
  const base64 = separator >= 0 ? value.slice(separator + 1) : value;
  if (!base64) return undefined;

  try {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    return bytes;
  } catch {
    return undefined;
  }
}

async function serveFirestoreSocialImage(
  request: Request,
  env: Env,
  encodedBlobId: string,
): Promise<Response> {
  let blobId = '';
  try {
    blobId = decodeURIComponent(encodedBlobId);
  } catch {
    return new Response('Invalid image identifier.', { status: 400 });
  }

  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(blobId)) {
    return new Response('Invalid image identifier.', { status: 400 });
  }

  const metadataResponse = await fetch(firestoreDocumentsUrl(env, ['_cloud_blobs', blobId]), {
    headers: { Accept: 'application/json' },
  });
  if (!metadataResponse.ok) return new Response('Image not found.', { status: 404 });

  const metadataDocument = (await metadataResponse.json()) as FirestoreDocument;
  const metadata = decodeFirestoreFields(metadataDocument.fields ?? {});
  const mimeType = typeof metadata.mimeType === 'string' ? metadata.mimeType : '';
  const size = typeof metadata.size === 'number' ? metadata.size : 0;
  const totalChunks = typeof metadata.totalChunks === 'number' ? metadata.totalChunks : 0;

  if (!mimeType.startsWith('image/')) return new Response('Unsupported image type.', { status: 415 });
  if (!size || size > MAX_SOCIAL_IMAGE_BYTES || !totalChunks || totalChunks > 20) {
    return new Response('Image is too large.', { status: 413 });
  }

  const headers = new Headers({
    'Content-Type': mimeType,
    'Content-Length': String(size),
    'Cache-Control': 'public, max-age=86400, s-maxage=604800, immutable',
    'Access-Control-Allow-Origin': '*',
    'X-Content-Type-Options': 'nosniff',
  });
  if (request.method === 'HEAD') return new Response(null, { status: 200, headers });

  // Fetch deterministic document IDs directly. Firestore can allow individual
  // chunk reads while denying collection-list queries under stricter rules.
  const chunkResponses = await Promise.all(
    Array.from({ length: totalChunks }, (_, index) =>
      fetch(firestoreDocumentsUrl(env, ['_cloud_blobs', blobId, 'chunks', `chunk_${index}`]), {
        headers: { Accept: 'application/json' },
      }),
    ),
  );
  if (chunkResponses.some((response) => !response.ok)) {
    return new Response('Image data unavailable.', { status: 502 });
  }

  const chunkDocuments = await Promise.all(
    chunkResponses.map((response) => response.json() as Promise<FirestoreDocument>),
  );
  const chunks = chunkDocuments
    .map((document) => decodeFirestoreFields(document.fields ?? {}))
    .map((chunk) => ({
      index: typeof chunk.chunkIndex === 'number' ? chunk.chunkIndex : -1,
      bytes: typeof chunk.data === 'string' ? decodeBase64DataUrl(chunk.data) : undefined,
    }))
    .filter((chunk): chunk is { index: number; bytes: Uint8Array } =>
      chunk.index >= 0 && Boolean(chunk.bytes),
    )
    .sort((left, right) => left.index - right.index);

  if (chunks.length !== totalChunks || chunks.some((chunk, index) => chunk.index !== index)) {
    return new Response('Image data is incomplete.', { status: 502 });
  }

  const assembledLength = chunks.reduce((total, chunk) => total + chunk.bytes.byteLength, 0);
  if (assembledLength !== size || assembledLength > MAX_SOCIAL_IMAGE_BYTES) {
    return new Response('Image data is invalid.', { status: 502 });
  }

  const assembled = new Uint8Array(assembledLength);
  let offset = 0;
  for (const chunk of chunks) {
    assembled.set(chunk.bytes, offset);
    offset += chunk.bytes.byteLength;
  }

  return new Response(assembled.buffer, { status: 200, headers });
}

function humanize(value: string): string {
  return decodeURIComponent(value)
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .trim();
}

function routeRoot(pathname: string): string {
  const firstSegment = pathname.split('/').filter(Boolean)[0];
  return firstSegment ? `/${firstSegment}` : '/';
}

function normalizedPagePath(pathname: string): string {
  return pathname.replace(/\/+$/, '') || '/';
}

function isKnownPagePath(pathname: string): boolean {
  const path = normalizedPagePath(pathname);
  return STATIC_PAGE_PATHS.has(path) || DYNAMIC_PAGE_PATTERNS.some((pattern) => pattern.test(path));
}

function getLegacyEbookTarget(pathname: string): DynamicTarget | undefined {
  // Historical e-book links used Firestore's 20-character auto IDs at the
  // site root. Keeping the shape strict avoids a database lookup for every
  // typo, bot probe, or arbitrary one-segment URL.
  const match = normalizedPagePath(pathname).match(/^\/([a-zA-Z0-9]{20})$/);
  if (!match) return undefined;
  return { collection: 'ebooks', documentId: match[1], type: 'book', label: 'eLibrary' };
}

function canonicalRedirect(url: URL): Response | undefined {
  if (!['forenclue.in', 'www.forenclue.in'].includes(url.hostname)) return undefined;
  if (url.protocol === 'https:' && url.hostname === 'forenclue.in') return undefined;

  const canonical = new URL(url.toString());
  canonical.protocol = 'https:';
  canonical.hostname = 'forenclue.in';
  canonical.port = '';
  return Response.redirect(canonical.toString(), 301);
}

function canonicalFor(url: URL, target?: DynamicTarget): string {
  let pathname = url.pathname.replace(/\/+$/, '') || '/';
  if (pathname === '/college') pathname = '/colleges';
  else if (pathname.startsWith('/college/')) pathname = pathname.replace(/^\/college\//, '/colleges/');
  else if (pathname === '/terms-and-conditions') pathname = '/terms';
  else if (pathname === '/refund' || pathname === '/return-policy' || pathname === '/cancellation-refund') pathname = '/refund-policy';
  else if (pathname === '/shipping') pathname = '/shipping-policy';
  else if (pathname === '/files') pathname = '/ebooks';

  const canonical = new URL(pathname, SITE_ORIGIN);
  if (target) {
    if (pathname === '/ebooks') canonical.searchParams.set('id', target.documentId);
    if (pathname === '/cases') canonical.searchParams.set('case', target.documentId);
    if (pathname === '/courses') canonical.searchParams.set('id', target.documentId);
    if (pathname === '/employees') canonical.searchParams.set('id', target.documentId);
  } else if (pathname === '/webinar') {
    const eventId = url.searchParams.get('id') || url.searchParams.get('event');
    if (eventId) canonical.searchParams.set('id', eventId);
  }
  return canonical.toString();
}

function getDynamicTarget(url: URL): DynamicTarget | undefined {
  const path = url.pathname.replace(/\/$/, '') || '/';

  if (path === '/ebooks') {
    const id = url.searchParams.get('id');
    if (id) return { collection: 'ebooks', documentId: id, type: 'book', label: 'eLibrary' };
  }

  if (path === '/cases') {
    const id = url.searchParams.get('case');
    if (id) return { collection: 'cases', documentId: id, type: 'article', label: 'Case Study' };
  }

  const caseMatch = path.match(/^\/(?:cases|case-studies)\/([^/]+)$/);
  if (caseMatch) {
    return { collection: 'cases', documentId: caseMatch[1], type: 'article', label: 'Case Study' };
  }

  if (path === '/courses') {
    const id = url.searchParams.get('id');
    if (id) return { collection: 'courses', documentId: id, type: 'article', label: 'Course' };
  }

  const courseMatch = path.match(/^\/player\/([^/]+)$/);
  if (courseMatch) {
    return { collection: 'courses', documentId: courseMatch[1], type: 'article', label: 'Course' };
  }

  const quizMatch = path.match(/^\/quizzes\/([^/]+)(?:\/leaderboard)?$/);
  if (quizMatch) {
    return { collection: 'quizzes', documentId: quizMatch[1], type: 'article', label: 'Quiz' };
  }

  const collegeMatch = path.match(/^\/(?:colleges|college)\/([^/]+)$/);
  if (collegeMatch) {
    return { collection: 'colleges', documentId: collegeMatch[1], type: 'article', label: 'College' };
  }

  if (path === '/employees') {
    const id = url.searchParams.get('id');
    if (id) {
      const normalizedId = id.toUpperCase().trim().replace(/[\/\s]/g, '_');
      return { collection: 'employees', documentId: normalizedId, type: 'profile', label: 'Verified Profile' };
    }
  }

  return undefined;
}

async function fetchFirestoreDocument(
  env: Env,
  target: DynamicTarget,
): Promise<Record<string, unknown> | undefined> {
  if (!env.FIREBASE_API_KEY) return undefined;

  const endpoint = firestoreDocumentsUrl(env, [target.collection, target.documentId]);

  try {
    const response = await fetch(endpoint, {
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      console.warn(
        JSON.stringify({
          event: 'social_metadata_document_unavailable',
          collection: target.collection,
          documentId: target.documentId,
          status: response.status,
        }),
      );
      return undefined;
    }
    const document = (await response.json()) as FirestoreDocument;
    return decodeFirestoreFields(document.fields ?? {});
  } catch (error) {
    console.warn(
      JSON.stringify({
        event: 'social_metadata_fetch_failed',
        collection: target.collection,
        documentId: target.documentId,
        message: error instanceof Error ? error.message : 'Unknown error',
      }),
    );
    return undefined;
  }
}

function isPublishedCaseDocument(data: Record<string, unknown> | undefined): boolean {
  if (!data || String(data.status || '').trim().toLowerCase() === 'draft') return false;
  const sources = hasValidCaseSources(data.sources)
    ? data.sources
    : getCuratedCaseSources(data.title);
  return hasValidCaseSources(sources);
}

function isPublishedCourseDocument(
  data: Record<string, unknown> | undefined,
  documentId: string,
): boolean {
  // Course 1 is the existing, completed public course in the static catalog.
  if (documentId === '1') return true;
  if (!data) return false;
  const status = String(data.publicationStatus || data.status || '').trim().toLowerCase();
  return data.published === true || ['published', 'active', 'live'].includes(status);
}

function unavailablePublicationResponse(request: Request, label: string): Response {
  const headers = new Headers({
    'Cache-Control': 'public, max-age=0, s-maxage=300',
    'Content-Type': 'text/html; charset=UTF-8',
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': 'noindex, nofollow, noarchive',
  });
  if (request.method === 'HEAD') return new Response(null, { status: 404, headers });
  const safeLabel = escapeHtml(label);
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow,noarchive"><title>${safeLabel} unavailable | ForenClue</title></head><body><main><h1>${safeLabel} unavailable</h1><p>This item is not publicly available.</p><p><a href="/">Return to ForenClue</a></p></main></body></html>`,
    { status: 404, headers },
  );
}

function pageNotFoundResponse(request: Request): Response {
  const headers = new Headers({
    'Cache-Control': 'public, max-age=0, s-maxage=300',
    'Content-Type': 'text/html; charset=UTF-8',
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': 'noindex, nofollow, noarchive',
  });
  if (request.method === 'HEAD') return new Response(null, { status: 404, headers });

  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><title>Page not found | ForenClue</title><style>body{margin:0;background:#08111f;color:#e5eefb;font:16px/1.6 system-ui,sans-serif}main{max-width:680px;margin:12vh auto;padding:32px}a{color:#f5b942}p{color:#b9c7da}strong{font-size:clamp(4rem,16vw,8rem);line-height:1;color:#f5b942}</style></head><body><main><strong>404</strong><h1>Page not found</h1><p>The page you requested does not exist or may have moved.</p><p><a href="/">Return to ForenClue</a></p></main></body></html>`,
    { status: 404, headers },
  );
}

function baseMetadata(url: URL): SocialMetadata {
  const path = url.pathname.replace(/\/$/, '') || '/';
  const defaults = ROUTE_DEFAULTS[path] || ROUTE_DEFAULTS[routeRoot(path)] || ROUTE_DEFAULTS['/'];

  if (path === '/webinar') {
    const eventId = url.searchParams.get('id') || url.searchParams.get('event');
    if (eventId) {
      return {
        ...defaults,
        title: `${humanize(eventId)} | ForenClue Webinar`,
        canonicalUrl: canonicalFor(url),
        dynamic: false,
      };
    }
  }

  if (path === '/colleges' || path === '/college') {
    const q = (url.searchParams.get('q') || '').toLowerCase();
    const state = (url.searchParams.get('state') || '').toLowerCase();
    const city = (url.searchParams.get('city') || '').toLowerCase();
    const type = (url.searchParams.get('type') || '').toLowerCase();
    const degree = (url.searchParams.get('degree') || '').toLowerCase();
    const fee = (url.searchParams.get('fee') || '').toLowerCase();

    if (state.includes('delhi') || city.includes('delhi') || q.includes('delhi')) {
      return {
        ...defaults,
        title: 'Top Forensic Science Colleges in Delhi NCR (2026) – NFSU, Govt & Private Fees | ForenClue',
        description:
          'Explore top forensic science colleges in Delhi & NCR including NFSU Delhi Campus (LNJN NICFS Rohini), Delhi University, Amity Noida, Galgotias & SGT University. Compare B.Sc. & M.Sc. fees & admission.',
        canonicalUrl: `${SITE_ORIGIN}/colleges`,
        dynamic: false,
      };
    }
    if ((type === 'private' && degree === 'master') || (q.includes('private') && q.includes('msc'))) {
      return {
        ...defaults,
        title: 'Best Private M.Sc. Forensic Science Colleges in India (2026) – Fees, NAAC & Placements | ForenClue',
        description:
          'Discover the best private M.Sc. Forensic Science colleges in India including Jain University Bangalore, Amity University, Chandigarh University, LPU, Kristu Jayanti & Galgotias.',
        canonicalUrl: `${SITE_ORIGIN}/colleges`,
        dynamic: false,
      };
    }
    if (fee === 'under-50k' || q.includes('50,000') || q.includes('50000') || q.includes('50k')) {
      return {
        ...defaults,
        title: 'Best M.Sc. Forensic Science Colleges Under ₹50,000 in India – Low Fee Govt Universities | ForenClue',
        description:
          'Complete list of the best M.Sc. Forensic Science colleges under ₹50,000 annual fees in India including IFSC Mumbai, GIFS Nagpur, Osmania University, Punjabi University & Pondicherry University.',
        canonicalUrl: `${SITE_ORIGIN}/colleges`,
        dynamic: false,
      };
    }
    return {
      ...defaults,
      canonicalUrl: `${SITE_ORIGIN}/colleges`,
      dynamic: false,
    };
  }

  if (!ROUTE_DEFAULTS[path] && path !== '/') {
    const lastSegment = path.split('/').filter(Boolean).at(-1);
    if (lastSegment) {
      return {
        ...defaults,
        title: `${humanize(lastSegment)} | ForenClue`,
        canonicalUrl: canonicalFor(url),
        dynamic: false,
      };
    }
  }

  return { ...defaults, canonicalUrl: canonicalFor(url), dynamic: false };
}

function metadataFromDocument(
  url: URL,
  target: DynamicTarget,
  data: Record<string, unknown>,
  fallback: SocialMetadata,
): SocialMetadata {
  const rawDocumentTitle = firstText(data, ['title', 'name', 'fullName', 'courseTitle', 'quizTitle']);
  if (!rawDocumentTitle) return fallback;

  const rawTitle =
    target.collection === 'cases'
      ? formatPolicySafeCaseTitle(rawDocumentTitle)
      : rawDocumentTitle;

  const rawDescription = firstText(data, [
    'desc',
    'description',
    'summary',
    'subtitle',
    'abstract',
    'overview',
    'bio',
    'position',
  ]);
  const author = firstText(data, [
    'author',
    'uploaderName',
    'uploadedBy',
    'instructor',
    'speaker.name',
    'fullName',
  ]);
  const category = firstText(data, ['category', 'type', 'department', 'subject']);
  const explicitSocialImage = firstText(data, ['socialImage', 'ogImage', 'shareImage']);
  const image = explicitSocialImage || firstPageImage(data, target.collection);
  const imageType = firstText(data, ['socialImageType', 'ogImageType']);
  const imageWidth = firstNumber(data, ['socialImageWidth', 'ogImageWidth']);
  const imageHeight = firstNumber(data, ['socialImageHeight', 'ogImageHeight']);
  const revision = url.searchParams.get('v');

  const contextualDescription = [rawDescription, author ? `By ${author}.` : '', category ? `${category}.` : '']
    .filter(Boolean)
    .join(' ');
  const titleSuffix = url.pathname.endsWith('/leaderboard')
    ? 'Leaderboard | ForenClue'
    : `${target.label} | ForenClue`;

  return {
    title: `${truncate(rawTitle, 90)} | ${titleSuffix}`,
    description: truncate(contextualDescription || fallback.description, 220),
    image: socialImageUrl(image, fallback.image, url.origin, revision),
    imageType: imageType || undefined,
    imageWidth,
    imageHeight,
    canonicalUrl: canonicalFor(url, target),
    ogUrl: (() => {
      const socialUrl = new URL(canonicalFor(url, target));
      socialUrl.protocol = url.protocol;
      socialUrl.host = url.host;
      const revision = url.searchParams.get('v');
      if (revision) socialUrl.searchParams.set('v', revision);
      return socialUrl.toString();
    })(),
    type: target.type,
    dynamic: true,
  };
}

async function resolveMetadata(
  url: URL,
  env: Env,
  prefetchedDocument?: Record<string, unknown> | null,
): Promise<SocialMetadata> {
  const fallback = baseMetadata(url);
  const target = getDynamicTarget(url);
  if (!target) return fallback;

  const document = prefetchedDocument === undefined
    ? await fetchFirestoreDocument(env, target)
    : prefetchedDocument || undefined;
  const metadata = document ? metadataFromDocument(url, target, document, fallback) : fallback;
  if (target.collection !== 'cases') return metadata;
  const hasExplicitSocialImage = Boolean(
    document && firstText(document, ['socialImage', 'ogImage', 'shareImage']),
  );
  if (hasExplicitSocialImage) return metadata;

  // Existing case studies can ship an optimized, crawler-safe preview as a
  // static asset. Probe it through the assets binding so missing files still
  // fall back to the document's own main image.
  const staticImageUrl = new URL(
    `/social/cases/${encodeURIComponent(target.documentId)}.jpg`,
    url.origin,
  );
  try {
    const assetResponse = await env.ASSETS.fetch(
      new Request(staticImageUrl, { method: 'HEAD' }),
    );
    const contentType = assetResponse.headers.get('content-type') || '';
    if (assetResponse.ok && contentType.startsWith('image/')) {
      const revision = url.searchParams.get('v');
      if (revision) staticImageUrl.searchParams.set('v', revision);
      return {
        ...metadata,
        image: staticImageUrl.toString(),
        imageType: contentType.split(';')[0],
        imageWidth: 1200,
        imageHeight: 630,
      };
    }
  } catch (error) {
    console.warn(
      JSON.stringify({
        event: 'static_case_social_image_probe_failed',
        documentId: target.documentId,
        message: error instanceof Error ? error.message : 'Unknown error',
      }),
    );
  }

  return metadata;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function metadataMarkup(metadata: SocialMetadata): string {
  const title = escapeHtml(metadata.title);
  const description = escapeHtml(metadata.description);
  const image = escapeHtml(metadata.image);
  const canonicalUrl = escapeHtml(metadata.canonicalUrl);
  const ogUrl = escapeHtml(metadata.ogUrl || metadata.canonicalUrl);
  const type = escapeHtml(metadata.type);
  const imageType = metadata.imageType ? escapeHtml(metadata.imageType) : '';
  const imageWidth = metadata.imageWidth ? String(Math.round(metadata.imageWidth)) : '';
  const imageHeight = metadata.imageHeight ? String(Math.round(metadata.imageHeight)) : '';
  const pathname = new URL(metadata.canonicalUrl).pathname.replace(/\/$/, '') || '/';
  const isNoindex = ['/dashboard', '/admin', '/profile', '/login', '/player', '/maintenance', '/my-doubts'].some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  const robotsContent = isNoindex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'EducationalOrganization',
        '@id': `${SITE_ORIGIN}/#organization`,
        name: 'ForenClue',
        alternateName: 'ForenClue Ventures',
        url: SITE_ORIGIN,
        foundingDate: '2025',
        email: 'forenclue@gmail.com',
        logo: {
          '@type': 'ImageObject',
          '@id': `${SITE_ORIGIN}/#logo`,
          url: `${SITE_ORIGIN}/icon-512x512.png`,
          width: 512,
          height: 512,
        },
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Pune',
          addressRegion: 'Maharashtra',
          addressCountry: 'IN',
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
      {
        '@type': pathname === '/about' ? 'AboutPage' : pathname === '/contact' ? 'ContactPage' : 'WebPage',
        '@id': `${metadata.canonicalUrl}#webpage`,
        url: metadata.canonicalUrl,
        name: metadata.title,
        description: metadata.description,
        inLanguage: 'en-IN',
        isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
        publisher: { '@id': `${SITE_ORIGIN}/#organization` },
        image: metadata.image,
      },
    ],
  };

  const tags = [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}">`,
    `<meta name="robots" content="${robotsContent}">`,
    `<link rel="canonical" href="${canonicalUrl}">`,
    `<meta property="og:site_name" content="ForenClue">`,
    `<meta property="og:locale" content="en_IN">`,
    `<meta property="og:type" content="${type}">`,
    `<meta property="og:title" content="${title}">`,
    `<meta property="og:description" content="${description}">`,
    `<meta property="og:image" content="${image}">`,
    `<meta property="og:image:secure_url" content="${image}">`,
    ...(imageType ? [`<meta property="og:image:type" content="${imageType}">`] : []),
    ...(imageWidth ? [`<meta property="og:image:width" content="${imageWidth}">`] : []),
    ...(imageHeight ? [`<meta property="og:image:height" content="${imageHeight}">`] : []),
    `<meta property="og:image:alt" content="${title}">`,
    `<meta property="og:url" content="${ogUrl}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:site" content="@ForenClue">',
    '<meta name="twitter:creator" content="@ForenClue">',
    `<meta name="twitter:title" content="${title}">`,
    `<meta name="twitter:description" content="${description}">`,
    `<meta name="twitter:image" content="${image}">`,
    `<meta name="twitter:image:alt" content="${title}">`,
    `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`,
  ];
  return tags.join('');
}

const PUBLIC_ROUTE_CONTEXT: Record<string, string> = {
  '/': 'ForenClue is a dedicated forensic science and cybersecurity educational platform and virtual laboratory headquartered in Pune, Maharashtra, India. Explore documented criminalistics case studies, interactive 3D microscopy and UV-Vis spectrophotometry simulators, UGC-NET (Code 82) and NFAT diagnostic assessments, and a verified directory of 120+ forensic science universities.',
  '/about': 'Founded in 2025 and headquartered in Pune, Maharashtra, India, ForenClue (ForenClue Ventures) is an MSME Udyam registered Forensic Science and Cybersecurity EdTech platform led by Founder & CEO Tejas Tapse, Co-Founder Ayush Gaikwad, MD Pranav Kale Patil, CTO Punam Gadade, and Academic Mentor Rajat Pithadia.',
  '/cases': 'The Academic Forensic Case Studies Archive examines how crime-scene documentation, medico-legal autopsy, STR DNA profiling, latent fingerprint development, Section 65B/63 electronic evidence certification, firearm toolmark comparison, and forensic toxicology contribute to judicial findings.',
  '/courses': 'Browse published forensic science learning paths. Course pages explain the syllabus, intended academic level, estimated duration, instructor credentials, and learning objectives.',
  '/ebooks': 'The ForenClue Open Forensic Reference E-Library organizes forensic science reference textbooks, laboratory SOP manuals, UGC-NET study notes, and peer-reviewed research papers across Forensic Chemistry, Questioned Documents, Forensic Biology, and Digital Forensics.',
  '/quizzes': 'Practice forensic science and cybersecurity concepts through UGC-NET (Code 82), NFAT, and FACT aligned diagnostic quizzes and completed weekly challenges with full syllabus unit breakdowns.',
  '/simulations': 'The ForenClue Virtual Forensic Laboratory provides interactive 3D instrument simulations paired with comprehensive laboratory manuals covering optical physics, Köhler illumination, Numerical Aperture, Beer-Lambert Law spectrophotometry, and evidentiary SOPs.',
  '/simulations/microscope': 'Virtual Compound Light Microscope Simulator & Laboratory Manual: Learn optical magnification, Abbe diffraction limit (d = 0.61λ/NA), Numerical Aperture, Köhler illumination alignment, forensic trichology (hair medullary index), synthetic fiber birefringence, and acid-digestion diatom diagnosis for antemortem drowning.',
  '/simulations/stereo-microscope': '3D Stereo Zoom Microscope Simulator: Inspect hair shaft cuticle and medulla morphology, diatom frustules, synthetic fibers, pollen exine sculpturing, and botanical specimens using dual incident and transmitted lighting.',
  '/simulations/comparison-microscope': '3D Comparison Microscope Simulator: Perform split-field side-by-side forensic examination of fired bullet striations, cartridge breechface impressions, and textile fibers across dual synchronized stages.',
  '/simulations/spectrophotometer': 'UV-Vis Spectrophotometer Simulator & Laboratory Manual: Master electronic transitions, the Beer-Lambert Law (A = εbc), dark-current and solvent blank zeroing, Holmium Oxide wavelength calibration, carboxyhemoglobin (COHb) multi-wavelength oximetry, and questioned document ink dye ratioing.',
  '/services': 'ForenClue provides educational workshops and webinars, ForenClue-issued completion credentials, and academic collaboration programs.',
  '/colleges': 'Your City, Your College — ForenClue Verified Forensic Science Colleges & Universities Directory in India. Compare 120+ accredited institutions for B.Sc. Forensic Science, M.Sc. Forensic Science, Cyber & Digital Forensics, PG Diploma, and Ph.D. programs across NFSU campuses, Central/State Government Universities, and NAAC-accredited private institutions.',
  '/podcast': 'Listen to forensic science discussions and interviews about investigation practice, laboratory methods, digital evidence, education, and professional development.',
  '/webinar': 'Review upcoming and recorded forensic science learning sessions, including the topic, speaker credentials, schedule, and registration or playback details.',
  '/contact': 'Contact ForenClue Ventures (Pune, Maharashtra, India) at forenclue@gmail.com or support@forenclue.in for learner support, editorial feedback, workshop inquiries, institutional collaboration, and privacy requests.',
  '/privacy': 'Read how ForenClue Ventures collects, uses, protects, and retains personal information, including disclosures about Google AdSense, DoubleClick DART advertising cookies, personalized ad opt-out choices (adssettings.google.com and aboutads.info/choices), and DPDP Act compliance.',
  '/terms': 'Review the terms and conditions that govern accounts, educational resources, virtual laboratory simulations, acceptable use, intellectual property, and support on the ForenClue platform.',
  '/refund-policy': 'Review ForenClue Ventures cancellation windows, return eligibility criteria, and refund processing timelines for courses, study materials, and paid services.',
  '/shipping-policy': 'Read ForenClue Ventures shipping guidelines, dispatch schedules, courier delivery policies, and order tracking norms across India.',
};

function progressiveContentMarkup(metadata: SocialMetadata): string {
  const path = new URL(metadata.canonicalUrl).pathname.replace(/\/$/, '') || '/';
  const context = PUBLIC_ROUTE_CONTEXT[path] || PUBLIC_ROUTE_CONTEXT[routeRoot(path)] || metadata.description;
  const title = escapeHtml(metadata.title.replace(/\s*\|\s*ForenClue.*$/i, ''));
  const description = escapeHtml(metadata.description);
  const body = escapeHtml(context);

  return [
    '<div data-progressive-content="true">',
    '<header><a href="/">ForenClue — Your Partner in Forensic Precision</a></header>',
    `<main><article><h1>${title}</h1><p>${description}</p><p>${body}</p></article></main>`,
    '<nav aria-label="Public learning sections">',
    '<a href="/cases">Case Studies</a> · <a href="/simulations">Virtual Labs</a> · <a href="/colleges">Forensic Science Colleges Directory</a> · <a href="/courses">Courses</a> · <a href="/ebooks">E-Library</a> · <a href="/quizzes">Quizzes</a> · <a href="/about">About</a> · <a href="/contact">Contact</a> · <a href="/privacy">Privacy Policy</a> · <a href="/terms">Terms</a>',
    '</nav>',
    '</div>',
  ].join('');
}

function rewriteHtml(response: Response, metadata: SocialMetadata): Response {
  const removeHandler = {
    element(element: HtmlRewriterElement): void {
      element.remove();
    },
  };

  let rewriter = new HTMLRewriter();
  for (const selector of [
    'title',
    'meta[name="description"]',
    'meta[name="robots"]',
    'link[rel="canonical"]',
    'meta[property^="og:"]',
    'meta[name^="twitter:"]',
    'script[type="application/ld+json"]',
  ]) {
    rewriter = rewriter.on(selector, removeHandler);
  }
  rewriter = rewriter.on('head', {
    element(element: HtmlRewriterElement) {
      element.prepend(metadataMarkup(metadata), { html: true });
    },
  });
  rewriter = rewriter.on('#root', {
    element(element: HtmlRewriterElement) {
      // Same progressive content is sent to every visitor. React replaces it
      // after startup, while no-JS clients and early crawler snapshots still
      // receive meaningful, route-specific text and navigation.
      element.append(progressiveContentMarkup(metadata), { html: true });
    },
  });

  const transformed = rewriter.transform(response);
  const headers = new Headers(transformed.headers);
  // HTML contains content-hashed JavaScript and CSS URLs. Keeping an older
  // document in Safari or at an intermediary after a deployment can point the
  // browser at files that no longer exist, leaving only the progressive HTML
  // fallback visible. Always fetch the current application shell.
  headers.set('Cache-Control', 'no-store');
  headers.set('X-Content-Type-Options', 'nosniff');

  return new Response(transformed.body, {
    status: transformed.status,
    statusText: transformed.statusText,
    headers,
  });
}

function isFileRequest(pathname: string): boolean {
  return /\.[a-zA-Z0-9]{1,8}$/.test(pathname) && !pathname.endsWith('.html');
}

function missingAssetResponse(request: Request): Response {
  const headers = new Headers({
    'Cache-Control': 'no-store',
    'Content-Type': 'text/plain; charset=UTF-8',
    'X-Content-Type-Options': 'nosniff',
  });
  return new Response(request.method === 'HEAD' ? null : 'Asset not found.', {
    status: 404,
    headers,
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const redirect = canonicalRedirect(url);
    if (redirect) return redirect;

    const context = { request, env };

    const socialImageMatch = url.pathname.match(/^\/api\/social-image\/([^/]+)$/);
    if (socialImageMatch) {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return new Response('Method not allowed.', { status: 405, headers: { Allow: 'GET, HEAD' } });
      }
      return serveFirestoreSocialImage(request, env, socialImageMatch[1]);
    }

    if (url.pathname === '/api/auth/linkedin/init' || url.pathname === '/api/auth/linkedin/init/') {
      if (request.method !== 'GET') return jsonError('Method not allowed.', 405);
      return initializeLinkedIn(context);
    }

    if (
      url.pathname === '/api/auth/linkedin/callback' ||
      url.pathname === '/api/auth/linkedin/callback/'
    ) {
      if (request.method === 'GET') return completeLinkedInGet(context);
      if (request.method === 'POST') return completeLinkedInPost(context);
      return jsonError('Method not allowed.', 405);
    }

    if (url.pathname === '/api/colleges/ai-chat' || url.pathname === '/api/colleges/ai-chat/') {
      if (request.method === 'OPTIONS') {
        return new Response(null, {
          status: 204,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Accept',
          },
        });
      }
      if (request.method !== 'POST') {
        return Response.json({ error: 'Method not allowed.' }, { status: 405 });
      }
      try {
        const body = (await request.json()) as Record<string, any>;
        const topList = Array.isArray(body?.collegesContext) ? body.collegesContext.slice(0, 5) : [];
        const recommendedCollegeIds =
          Array.isArray(body?.fallbackCollegeIds) && body.fallbackCollegeIds.length > 0
            ? body.fallbackCollegeIds
            : topList.map((c: any) => c.id).filter(Boolean);
        const answer =
          typeof body?.fallbackAnswer === 'string' && body.fallbackAnswer.trim()
            ? body.fallbackAnswer.trim()
            : 'Here are the top matching forensic science colleges from the ForenClue `/colleges` directory.';
        const followUpSuggestions =
          Array.isArray(body?.fallbackFollowUps) && body.fallbackFollowUps.length > 0
            ? body.fallbackFollowUps
            : [
                'Give best affordable low fees colleges in Maharashtra',
                'Give NFSU best campus for M.Sc. Forensic Science',
                'Top Government forensic science colleges in India',
              ];

        return Response.json(
          { answer, recommendedCollegeIds, followUpSuggestions },
          {
            status: 200,
            headers: {
              'Cache-Control': 'no-store',
              'Access-Control-Allow-Origin': '*',
            },
          }
        );
      } catch {
        return Response.json(
          {
            answer: 'Here are the recommended colleges from our `/colleges` directory.',
            recommendedCollegeIds: [],
            followUpSuggestions: [],
          },
          { status: 200 }
        );
      }
    }

    const dynamicTarget = getDynamicTarget(url);
    let publicationDocument: Record<string, unknown> | undefined;
    let publicationChecked = false;
    if (
      (request.method === 'GET' || request.method === 'HEAD') &&
      dynamicTarget &&
      ['cases', 'courses'].includes(dynamicTarget.collection)
    ) {
      publicationChecked = true;
      publicationDocument = await fetchFirestoreDocument(env, dynamicTarget);
      const isPublished = dynamicTarget.collection === 'cases'
        ? isPublishedCaseDocument(publicationDocument)
        : isPublishedCourseDocument(publicationDocument, dynamicTarget.documentId);
      if (!isPublished) return unavailablePublicationResponse(request, dynamicTarget.label);
    }

    if (
      (request.method !== 'GET' && request.method !== 'HEAD') ||
      isFileRequest(url.pathname)
    ) {
      const assetResponse = await env.ASSETS.fetch(request);

      // SPA fallback mode returns index.html for an unknown hashed asset. A
      // module request must never receive that HTML with a 200 response.
      if (
        (request.method === 'GET' || request.method === 'HEAD') &&
        isFileRequest(url.pathname) &&
        (assetResponse.headers.get('content-type') || '').includes('text/html')
      ) {
        return missingAssetResponse(request);
      }

      return assetResponse;
    }

    if (!isKnownPagePath(url.pathname)) {
      const legacyEbookTarget = getLegacyEbookTarget(url.pathname);
      if (legacyEbookTarget) {
        const legacyEbook = await fetchFirestoreDocument(env, legacyEbookTarget);
        if (legacyEbook) {
          const destination = new URL('/ebooks', SITE_ORIGIN);
          destination.searchParams.set('id', legacyEbookTarget.documentId);
          return Response.redirect(destination.toString(), 301);
        }
      }
      return pageNotFoundResponse(request);
    }

    if (request.method === 'HEAD') return env.ASSETS.fetch(request);

    const assetResponse = await env.ASSETS.fetch(request);
    const contentType = assetResponse.headers.get('content-type') || '';
    if (!assetResponse.ok || !contentType.includes('text/html')) return assetResponse;

    const metadata = await resolveMetadata(
      url,
      env,
      publicationChecked ? publicationDocument || null : undefined,
    );
    return rewriteHtml(assetResponse, metadata);
  },
};
