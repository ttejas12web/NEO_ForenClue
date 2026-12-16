export interface RouteSEOConfig {
  title: string;
  description: string;
  keywords?: string;
  image: string;
  type?: 'website' | 'article' | 'book' | 'course' | 'service' | 'software' | 'collection';
  pageType?: 'WebPage' | 'AboutPage' | 'ContactPage' | 'CollectionPage';
  canonicalPath?: string;
  noindex?: boolean;
  badge?: string;
  tag?: string;
}

export const DEFAULT_SEO: RouteSEOConfig = {
  title: 'ForenClue – Forensic Science Courses, Cases & Colleges',
  description:
    'Master forensic science on ForenClue with structured courses, real case studies, 3D virtual labs, e-books, quizzes, and 120+ verified Indian colleges.',
  keywords:
    'forensic science, forensic courses india, forensic case studies, forensic colleges india, virtual forensic lab, digital forensics, forenclue',
  image: 'https://forenclue.in/og/home.png',
  type: 'website',
  badge: 'Certified Forensic Education',
  tag: 'FORENSIC EDTECH PLATFORM',
};

export const ROUTE_SEO_CONFIG: Record<string, RouteSEOConfig> = {
  '/': DEFAULT_SEO,
  '/courses': {
    title: 'Forensic Science Courses & Certification | ForenClue',
    description:
      'Enroll in structured forensic science courses covering toxicology, digital forensics, DNA analysis, and crime scene documentation with official certificates.',
    keywords:
      'forensic science courses, online forensic certification, forensic toxicology course, digital forensics training india, forenclue courses',
    image: 'https://forenclue.in/og/courses.png',
    type: 'collection',
    pageType: 'CollectionPage',
    canonicalPath: '/courses',
    badge: 'Recognized Certificates',
    tag: 'COURSES & TRAINING',
  },
  '/cases': {
    title: 'Forensic Case Studies & Analysis Archive | ForenClue',
    description:
      'Review documented forensic case studies covering evidence analysis, toxicology, pathology, ballistics, and digital forensics with verified academic references.',
    keywords:
      'forensic case studies, criminal case analysis, forensic evidence studies, crime scene reconstruction, digital forensics cases',
    image: 'https://forenclue.in/og/cases.png',
    type: 'collection',
    pageType: 'CollectionPage',
    canonicalPath: '/cases',
    badge: 'Documented Case Archive',
    tag: 'CASE STUDIES',
  },
  '/case-studies': {
    title: 'Forensic Case Studies & Analysis Archive | ForenClue',
    description:
      'Review documented forensic case studies covering evidence analysis, toxicology, pathology, ballistics, and digital forensics with verified academic references.',
    keywords:
      'forensic case studies, criminal case analysis, forensic evidence studies, crime scene reconstruction, digital forensics cases',
    image: 'https://forenclue.in/og/cases.png',
    type: 'collection',
    pageType: 'CollectionPage',
    canonicalPath: '/cases',
    badge: 'Documented Case Archive',
    tag: 'CASE STUDIES',
  },
  '/ebooks': {
    title: 'Forensic E-Books & Reference E-Library | ForenClue',
    description:
      'Access forensic science reference textbooks, laboratory manuals, study notes, and research handbooks in the ForenClue academic E-Library.',
    keywords:
      'forensic ebooks, forensic science textbooks pdf, forensic reference manuals, ugc net forensic notes, forenclue library',
    image: 'https://forenclue.in/og/ebooks.png',
    type: 'collection',
    pageType: 'CollectionPage',
    canonicalPath: '/ebooks',
    badge: 'Academic Reference Library',
    tag: 'E-LIBRARY & BOOKS',
  },
  '/podcast': {
    title: 'Forensic Science Podcast & Expert Talks | ForenClue',
    description:
      'Listen to conversations with forensic scientists, educators, legal experts, and cybersecurity professionals on real-world methods and career guidance.',
    keywords:
      'forensic science podcast, forensic expert interviews, forensic audio lessons, ugc net forensic revision, forenclue podcast',
    image: 'https://forenclue.in/og/podcast.png',
    type: 'collection',
    pageType: 'CollectionPage',
    canonicalPath: '/podcast',
    badge: 'Audio Sessions & Talks',
    tag: 'FORENSIC PODCAST',
  },
  '/webinar': {
    title: 'Forensic Science Webinars & Workshops | ForenClue',
    description:
      'Register for live forensic science webinars and workshops led by academic faculty and industry practitioners, complete with participation certificates.',
    keywords:
      'forensic science webinar, forensic online workshop, live forensic training, cybersecurity webinar india, forenclue events',
    image: 'https://forenclue.in/og/webinar.png',
    type: 'collection',
    pageType: 'CollectionPage',
    canonicalPath: '/webinar',
    badge: 'Live Expert Sessions',
    tag: 'WEBINARS & WORKSHOPS',
  },
  '/services': {
    title: 'Forensic Workshops & Academic Services | ForenClue',
    description:
      'Explore ForenClue institutional workshops, university collaborations, certification programs, and professional forensic education consultancy.',
    keywords:
      'forensic workshops india, college forensic seminars, forensic education consultancy, university collaboration, forenclue services',
    image: 'https://forenclue.in/og/services.png',
    type: 'service',
    canonicalPath: '/services',
    badge: 'Institutional Programs',
    tag: 'ACADEMIC SERVICES',
  },
  '/about': {
    title: 'About ForenClue – Mission, Team & Mentors',
    description:
      'Learn about ForenClue, an MSME Udyam registered forensic science education platform in Pune, India. Meet our founders, leadership team, and academic mentor.',
    keywords:
      'about forenclue, forenclue pune, forenclue team, forensic science platform india, tejas tapse, ayush gaikwad, pranav kale patil, rajat pithadia',
    image: 'https://forenclue.in/og/about.png',
    type: 'website',
    pageType: 'AboutPage',
    canonicalPath: '/about',
    badge: 'Mission & Leadership',
    tag: 'ABOUT FORENCLUE',
  },
  '/careers': {
    title: 'Forensic Science Careers & Internships | ForenClue',
    description:
      'Explore forensic science career roadmaps, salary insights in India, research internships, and academic opportunities with ForenClue.',
    keywords:
      'forensic science careers india, forensic internships, forensic jobs india, forensic career roadmap, forenclue careers',
    image: 'https://forenclue.in/og/careers.png',
    type: 'website',
    canonicalPath: '/careers',
    badge: 'Roadmaps & Internships',
    tag: 'CAREERS',
  },
  '/contact': {
    title: 'Contact ForenClue – Support & Inquiries',
    description:
      'Contact ForenClue Ventures in Pune, India at forenclue@gmail.com for student support, editorial queries, workshops, and university partnerships.',
    keywords:
      'contact forenclue, forenclue email, forenclue pune office, forensic education support, institutional partnership',
    image: 'https://forenclue.in/og/contact.png',
    type: 'website',
    pageType: 'ContactPage',
    canonicalPath: '/contact',
    badge: 'Official Support Desk',
    tag: 'CONTACT US',
  },
  '/certificate': {
    title: 'Official Certificate Verification | ForenClue',
    description:
      'Verify official course completion, workshop, and academic credentials issued by ForenClue instantly using the unique certificate ID.',
    keywords:
      'forenclue certificate verification, verify forensic certificate, credential authentication, official certificate check',
    image: 'https://forenclue.in/og/certificate.png',
    type: 'website',
    canonicalPath: '/certificate',
    badge: 'Credential Verification',
    tag: 'VERIFY CERTIFICATE',
  },
  '/quizzes': {
    title: 'Forensic Quizzes, UGC-NET & NFAT Practice | ForenClue',
    description:
      'Practice forensic science MCQs, weekly challenges, and UGC-NET (Code 82) & NFAT diagnostic assessments with live rankings on ForenClue.',
    keywords:
      'forensic science quiz, ugc net forensic science mock test, nfat practice quiz, forensic mcq, weekly forensic challenge',
    image: 'https://forenclue.in/og/quizzes.png',
    type: 'collection',
    pageType: 'CollectionPage',
    canonicalPath: '/quizzes',
    badge: 'Interactive Assessments',
    tag: 'QUIZZES & PRACTICE',
  },
  '/simulations': {
    title: '3D Virtual Forensic Science Labs | ForenClue',
    description:
      'Practice forensic instrumentation online with 3D Compound, Stereo, and Comparison Microscopes plus a UV-Vis Spectrophotometer and lab manuals.',
    keywords:
      'virtual forensic lab, 3d microscope simulator, uv-vis spectrophotometer simulator, comparison microscope lab, forensic laboratory online',
    image: 'https://forenclue.in/og/simulations.png',
    type: 'collection',
    pageType: 'CollectionPage',
    canonicalPath: '/simulations',
    badge: '3D Virtual Instruments',
    tag: 'VIRTUAL LABS',
  },
  '/simulations/stereo-microscope': {
    title: '3D Stereo Zoom Microscope Simulator | ForenClue',
    description:
      'Examine hair morphology, diatoms, fibers, pollen, and botanical specimens using ForenClue’s interactive 3D forensic stereo zoom microscope simulator.',
    keywords:
      'stereo microscope simulator, 3d stereomicroscope lab, forensic trace evidence microscope, virtual dissecting microscope',
    image: 'https://forenclue.in/og/stereo-microscope.png',
    type: 'software',
    canonicalPath: '/simulations/stereo-microscope',
    badge: '3D Optical Simulator',
    tag: 'VIRTUAL LAB',
  },
  '/simulations/microscope': {
    title: '3D Compound Microscope Virtual Lab | ForenClue',
    description:
      'Operate a 3D compound light microscope online with magnification controls, focus tuning, hair medullary index slides, and a forensic laboratory guide.',
    keywords:
      'virtual compound microscope, 3d microscope simulator, forensic trichology lab, medullary index hair analysis, diatom examination',
    image: 'https://forenclue.in/og/microscope.png',
    type: 'software',
    canonicalPath: '/simulations/microscope',
    badge: '3D Optical Simulator',
    tag: 'VIRTUAL LAB',
  },
  '/simulations/comparison-microscope': {
    title: '3D Comparison Microscope Simulator | ForenClue',
    description:
      'Compare fired bullet striations, cartridge breechface marks, and forensic fibers side-by-side in our interactive 3D comparison microscope lab.',
    keywords:
      'comparison microscope simulator, ballistics comparison lab, bullet striation comparison, forensic comparison microscope 3d',
    image: 'https://forenclue.in/og/comparison-microscope.png',
    type: 'software',
    canonicalPath: '/simulations/comparison-microscope',
    badge: 'Dual-Stage Optical Lab',
    tag: 'VIRTUAL LAB',
  },
  '/simulations/spectrophotometer': {
    title: 'UV-Vis Spectrophotometer Virtual Lab | ForenClue',
    description:
      'Run interactive UV-Vis spectrophotometry experiments covering Beer-Lambert Law calculations, wavelength calibration, CO-oximetry, and ink analysis.',
    keywords:
      'uv-vis spectrophotometer simulator, beer lambert law virtual lab, forensic chemistry simulator, wavelength absorbance lab',
    image: 'https://forenclue.in/og/spectrophotometer.png',
    type: 'software',
    canonicalPath: '/simulations/spectrophotometer',
    badge: 'Analytical Chemistry Lab',
    tag: 'VIRTUAL LAB',
  },
  '/simulations/digital-forensics': {
    title: '3D Digital Forensics & Cybercrime Virtual Lab | ForenClue',
    description:
      'Train from beginner write-blocking and hex signatures to NTFS $MFT timestomping, Volatility memory trees, SQLite WAL, and PCAP entropy in our 3D Digital Forensics Lab.',
    keywords:
      'digital forensics virtual lab, 3d forensic workstation, write blocker simulator, volatility memory lab, ntfs mft forensics, sqlite wal forensics, forenclue cyber lab',
    image: 'https://forenclue.in/og/simulations.png',
    type: 'software',
    canonicalPath: '/simulations/digital-forensics',
    badge: '3D Cyber Forensics Suite',
    tag: 'VIRTUAL LAB',
  },
  '/employees': {
    title: 'Official Employee & Staff Verification | ForenClue',
    description:
      'Verify ForenClue staff, volunteer, and ambassador credentials through the official ForenClue employee verification directory.',
    keywords:
      'forenclue employee verification, staff directory verification, verify forenclue id card, official team verification',
    image: 'https://forenclue.in/og/employees.png',
    type: 'website',
    canonicalPath: '/employees',
    badge: 'Official Directory',
    tag: 'STAFF VERIFICATION',
  },
  '/volunteers': {
    title: 'ForenClue Volunteer Program & Network',
    description:
      'Join the ForenClue Volunteer Network to contribute to forensic science education, campus outreach, and student mentorship across India.',
    keywords:
      'forensic science volunteers, student volunteer network india, forensic education outreach, forenclue volunteers',
    image: 'https://forenclue.in/og/volunteers.png',
    type: 'website',
    canonicalPath: '/volunteers',
    badge: 'Community Network',
    tag: 'VOLUNTEERS',
  },
  '/ambassadors': {
    title: 'Campus Ambassador Program | ForenClue',
    description:
      'Represent ForenClue at your university as a Campus Ambassador and organize forensic science seminars, workshops, and academic initiatives.',
    keywords:
      'forenclue campus ambassador, university student ambassador, forensic student leadership india, campus workshops',
    image: 'https://forenclue.in/og/ambassadors.png',
    type: 'website',
    canonicalPath: '/ambassadors',
    badge: 'University Leadership',
    tag: 'CAMPUS AMBASSADORS',
  },
  '/community': {
    title: 'Forensic Science Community Forum | ForenClue',
    description:
      'Ask academic questions, share forensic research notes, and collaborate with students, educators, and practitioners in the ForenClue community.',
    keywords:
      'forensic science forum, forensic student community india, forensic doubt solving, academic discussions',
    image: 'https://forenclue.in/og/community.png',
    type: 'collection',
    pageType: 'CollectionPage',
    canonicalPath: '/community',
    badge: 'Academic Discussions',
    tag: 'COMMUNITY FORUM',
  },
  '/colleges': {
    title: 'Top Forensic Science Colleges in India | ForenClue',
    description:
      'Compare 120+ B.Sc. and M.Sc. Forensic Science colleges in India across NFSU, government, and private universities with fees, NAAC grades, and exams.',
    keywords:
      'forensic science colleges in india, bsc forensic science colleges, msc forensic science universities, nfsu campuses, government forensic colleges india, cuet pg forensic science',
    image: 'https://forenclue.in/og/colleges.png',
    type: 'collection',
    pageType: 'CollectionPage',
    canonicalPath: '/colleges',
    badge: '120+ Verified Campuses',
    tag: 'COLLEGES DIRECTORY',
  },
  '/college': {
    title: 'Top Forensic Science Colleges in India | ForenClue',
    description:
      'Compare 120+ B.Sc. and M.Sc. Forensic Science colleges in India across NFSU, government, and private universities with fees, NAAC grades, and exams.',
    keywords:
      'forensic science colleges in india, bsc forensic science colleges, msc forensic science universities, nfsu campuses, government forensic colleges india',
    image: 'https://forenclue.in/og/colleges.png',
    type: 'collection',
    pageType: 'CollectionPage',
    canonicalPath: '/colleges',
    badge: '120+ Verified Campuses',
    tag: 'COLLEGES DIRECTORY',
  },
  '/forms': {
    title: 'Registration & Application Forms | ForenClue',
    description:
      'Access official ForenClue registration, event participation, volunteer application, and feedback forms in one place.',
    keywords:
      'forenclue forms, workshop registration, volunteer application, campus ambassador form',
    image: 'https://forenclue.in/og/contact.png',
    type: 'website',
    canonicalPath: '/forms',
    badge: 'Official Forms',
    tag: 'APPLICATIONS',
  },
  '/privacy': {
    title: 'Privacy Policy | ForenClue',
    description:
      'Read how ForenClue Ventures collects, uses, protects, and manages personal information, cookies, and data privacy rights on forenclue.in.',
    keywords: 'privacy policy, forenclue data protection, student data privacy, dpdp act india',
    image: 'https://forenclue.in/og/privacy.png',
    type: 'website',
    canonicalPath: '/privacy',
    badge: 'Data Protection',
    tag: 'LEGAL',
  },
  '/terms': {
    title: 'Terms and Conditions | ForenClue',
    description:
      'Review the official Terms and Conditions governing user accounts, courses, educational content, and platform services on ForenClue.',
    keywords: 'terms and conditions, terms of service, forenclue user agreement, platform guidelines',
    image: 'https://forenclue.in/og/terms.png',
    type: 'website',
    canonicalPath: '/terms',
    badge: 'Usage Guidelines',
    tag: 'LEGAL',
  },
  '/terms-and-conditions': {
    title: 'Terms and Conditions | ForenClue',
    description:
      'Review the official Terms and Conditions governing user accounts, courses, educational content, and platform services on ForenClue.',
    keywords: 'terms and conditions, terms of service, forenclue user agreement',
    image: 'https://forenclue.in/og/terms.png',
    type: 'website',
    canonicalPath: '/terms',
    badge: 'Usage Guidelines',
    tag: 'LEGAL',
  },
  '/refund-policy': {
    title: 'Refund & Cancellation Policy | ForenClue',
    description:
      'Review ForenClue Ventures cancellation windows, eligibility terms, and refund timelines for courses, study materials, and paid services.',
    keywords: 'refund policy, cancellation policy, return policy, forenclue purchases',
    image: 'https://forenclue.in/og/refund.png',
    type: 'website',
    canonicalPath: '/refund-policy',
    badge: 'Customer Protection',
    tag: 'POLICIES',
  },
  '/refund': {
    title: 'Refund & Cancellation Policy | ForenClue',
    description:
      'Review ForenClue Ventures cancellation windows, eligibility terms, and refund timelines for courses, study materials, and paid services.',
    keywords: 'refund policy, cancellation policy, forenclue purchases',
    image: 'https://forenclue.in/og/refund.png',
    type: 'website',
    canonicalPath: '/refund-policy',
    badge: 'Customer Protection',
    tag: 'POLICIES',
  },
  '/return-policy': {
    title: 'Refund & Cancellation Policy | ForenClue',
    description:
      'Review ForenClue Ventures cancellation windows, return eligibility criteria, and refund timelines for study materials and services.',
    keywords: 'return policy, refund policy, forenclue orders',
    image: 'https://forenclue.in/og/refund.png',
    type: 'website',
    canonicalPath: '/refund-policy',
    badge: 'Customer Protection',
    tag: 'POLICIES',
  },
  '/cancellation-refund': {
    title: 'Refund & Cancellation Policy | ForenClue',
    description:
      'Review ForenClue Ventures cancellation windows, return eligibility criteria, and refund timelines for study materials and services.',
    keywords: 'cancellation policy, refund policy, forenclue orders',
    image: 'https://forenclue.in/og/refund.png',
    type: 'website',
    canonicalPath: '/refund-policy',
    badge: 'Customer Protection',
    tag: 'POLICIES',
  },
  '/shipping-policy': {
    title: 'Shipping & Delivery Policy | ForenClue',
    description:
      'Read ForenClue Ventures shipping guidelines, dispatch timelines, courier delivery terms, and order tracking policies across India.',
    keywords: 'shipping policy, delivery timeline, order dispatch, forenclue shipping',
    image: 'https://forenclue.in/og/shipping.png',
    type: 'website',
    canonicalPath: '/shipping-policy',
    badge: 'Delivery Terms',
    tag: 'POLICIES',
  },
  '/shipping': {
    title: 'Shipping & Delivery Policy | ForenClue',
    description:
      'Read ForenClue Ventures shipping guidelines, dispatch timelines, courier delivery terms, and order tracking policies across India.',
    keywords: 'shipping policy, delivery timeline, forenclue shipping',
    image: 'https://forenclue.in/og/shipping.png',
    type: 'website',
    canonicalPath: '/shipping-policy',
    badge: 'Delivery Terms',
    tag: 'POLICIES',
  },
  '/login': {
    title: 'Member Sign In | ForenClue',
    description:
      'Sign in to your ForenClue account to access enrolled courses, certificates, quiz scores, and saved study materials.',
    keywords: 'forenclue login, student sign in, account access',
    image: 'https://forenclue.in/og/login.png',
    type: 'website',
    canonicalPath: '/login',
    noindex: true,
    badge: 'Account Sign In',
    tag: 'MEMBER PORTAL',
  },
  '/dashboard': {
    title: 'Learning Dashboard | ForenClue',
    description:
      'Track your enrolled courses, completed lessons, earned certificates, and saved academic resources on ForenClue.',
    keywords: 'student dashboard, learning progress, forenclue account',
    image: 'https://forenclue.in/og/dashboard.png',
    type: 'website',
    canonicalPath: '/dashboard',
    noindex: true,
    badge: 'Student Dashboard',
    tag: 'ACCOUNT',
  },
  '/profile': {
    title: 'Member Profile | ForenClue',
    description:
      'Manage your ForenClue profile, earned certificates, course enrollments, and account settings.',
    keywords: 'member profile, earned certificates, forenclue profile',
    image: 'https://forenclue.in/og/profile.png',
    type: 'website',
    canonicalPath: '/profile',
    noindex: true,
    badge: 'Member Profile',
    tag: 'ACCOUNT',
  },
  '/admin': {
    title: 'Administration Panel | ForenClue',
    description: 'ForenClue internal content and platform administration workspace.',
    image: 'https://forenclue.in/og/dashboard.png',
    type: 'website',
    canonicalPath: '/admin',
    noindex: true,
  },
  '/player': {
    title: 'Course Player | ForenClue',
    description: 'Interactive course lesson player for enrolled ForenClue learners.',
    image: 'https://forenclue.in/og/courses.png',
    type: 'website',
    noindex: true,
  },
  '/maintenance': {
    title: 'Scheduled Maintenance | ForenClue',
    description: 'ForenClue is undergoing scheduled maintenance and will be back shortly.',
    image: 'https://forenclue.in/og/home.png',
    type: 'website',
    noindex: true,
  },
};

/**
 * Helper function to retrieve SEO metadata for any route path with optional fallback.
 * Uses longest-prefix matching so nested routes (e.g., /simulations/microscope) never
 * get shadowed by shorter parent routes (/simulations).
 */
export function getSEOForRoute(pathname: string): RouteSEOConfig {
  const normalizedPath = pathname.replace(/\/+$/, '') || '/';
  if (ROUTE_SEO_CONFIG[normalizedPath]) {
    return ROUTE_SEO_CONFIG[normalizedPath];
  }

  let bestMatch: RouteSEOConfig | null = null;
  let bestLength = 0;

  for (const route of Object.keys(ROUTE_SEO_CONFIG)) {
    if (
      route !== '/' &&
      (normalizedPath === route || normalizedPath.startsWith(`${route}/`)) &&
      route.length > bestLength
    ) {
      bestMatch = ROUTE_SEO_CONFIG[route];
      bestLength = route.length;
    }
  }

  return bestMatch || DEFAULT_SEO;
}
