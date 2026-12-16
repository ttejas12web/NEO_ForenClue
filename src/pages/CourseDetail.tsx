import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { SEOManager } from '@/components/layout/SEOManager';
import { useAuth } from '@/contexts/AuthContext';
import { db } from '@/lib/firebase';
import {
  doc,
  setDoc,
  getDoc,
  arrayUnion,
  arrayRemove,
  serverTimestamp,
  updateDoc,
  collection,
  onSnapshot,
  increment,
  query,
  where,
} from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '@/lib/firestoreUtils';
import { COURSES, Course } from '@/constants';
import { normalizePublicBlobUrl } from '@/lib/localFileStore';
import { buildSocialShareUrl } from '@/lib/socialShare';
import {
  FORENSIC_TOXICOLOGY_COURSE_ID,
  FORENSIC_TOXICOLOGY_COURSE_CODE,
  FORENSIC_TOXICOLOGY_MODULES,
  moduleHasAssignment,
} from '@/services/forensicToxicologyCourse';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  BookOpen,
  Award,
  ShieldCheck,
  Share2,
  Heart,
  Loader2,
  CreditCard,
  ArrowLeft,
  FileText,
  FlaskConical,
  HelpCircle,
  ExternalLink,
  Copy,
  Bell,
  Users,
  Sparkles,
} from 'lucide-react';

declare global {
  interface Window {
    Razorpay: any;
  }
}

const INTERACTIVE_TOOL_LABELS: Record<string, string> = {
  viscera_matrix: 'Interactive Autopsy Viscera Preservation & Poison Matrix Selector',
  pmr_calculator: 'Postmortem Redistribution (PMR) & Stas-Otto Partition Calculator',
  widmark_calculator: 'Analytical Method Validation (LOD/LOQ) & Spectral Qualifier Simulator',
  ndps_schedule_checker: 'Widmark Blood/Breath Alcohol & Toxic Anion Back-Extrapolation Tool',
  analytical_validator: 'NDPS Act 1985 Small vs. Commercial Quantity & WADA Threshold Checker',
  fsl_report_verifier: 'Section 329 BNSS Chemical Examiner Report & Chain-of-Custody Verifier',
};

export default function CourseDetail() {
  const { courseId: rawCourseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const { user, userProfile, isAdmin } = useAuth();

  const parsedCourseId = useMemo(() => {
    if (!rawCourseId) return NaN;
    const numeric = parseInt(rawCourseId, 10);
    if (!isNaN(numeric)) return numeric;
    if (rawCourseId.toUpperCase() === 'FT2601') return FORENSIC_TOXICOLOGY_COURSE_ID;
    return NaN;
  }, [rawCourseId]);

  const [dbCourses, setDbCourses] = useState<Course[]>([]);
  const [coursesLoaded, setCoursesLoaded] = useState(false);
  const [purchasing, setPurchasing] = useState<number | null>(null);
  const [success, setSuccess] = useState<number | null>(null);
  const [localPurchased, setLocalPurchased] = useState<number[]>([]);
  const [showPaymentPopup, setShowPaymentPopup] = useState<Course | null>(null);
  const [activeTab, setActiveTab] = useState<'about' | 'modules' | 'recommendations' | 'certification'>('about');
  const [expandedModules, setExpandedModules] = useState<Record<number, boolean>>({ 0: true });
  const [copiedLink, setCopiedLink] = useState(false);
  const [courseAnnouncements, setCourseAnnouncements] = useState<any[]>([]);
  const [enrolledCount, setEnrolledCount] = useState<number>(0);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'courses'),
      (snapshot) => {
        const list: Course[] = [];
        snapshot.forEach((docSnap) => {
          list.push({ ...docSnap.data() } as Course);
        });
        setDbCourses(list);
        setCoursesLoaded(true);
      },
      (error) => {
        console.warn('Could not load dynamic courses:', error);
        setCoursesLoaded(true);
      },
    );
    return () => unsub();
  }, []);

  const allMergedCourses = useMemo(() => {
    const dict: Record<number, Course> = {};
    COURSES.forEach((c) => {
      dict[c.id] = {
        ...c,
        thumbnail: normalizePublicBlobUrl(c.thumbnail) || c.thumbnail,
        instructorImage: normalizePublicBlobUrl(c.instructorImage) || c.instructorImage,
      };
    });
    dbCourses.forEach((c) => {
      const pid = typeof c.id === 'string' ? parseInt(c.id, 10) : c.id;
      const normalizedTitle = (c.title || '').trim().toLowerCase();
      if (pid === 1 || normalizedTitle === 'introduction to forensic science') {
        return;
      }
      if (!isNaN(pid)) {
        const merged = { ...dict[pid], ...c, id: pid };
        dict[pid] = {
          ...merged,
          thumbnail: normalizePublicBlobUrl(merged.thumbnail) || merged.thumbnail,
          instructorImage: normalizePublicBlobUrl(merged.instructorImage) || merged.instructorImage,
        };
      }
    });
    return Object.values(dict);
  }, [dbCourses]);

  const course = useMemo(() => {
    return allMergedCourses.find((c) => c.id === parsedCourseId) || null;
  }, [allMergedCourses, parsedCourseId]);

  const isToxCourse = course?.id === FORENSIC_TOXICOLOGY_COURSE_ID;

  useEffect(() => {
    if (!course) return;
    const unsubStats = onSnapshot(
      doc(db, 'courseStats', String(course.id)),
      (snap) => {
        if (snap.exists()) {
          setEnrolledCount(snap.data()?.students || 0);
        }
      },
      () => {},
    );

    const qAnn = query(collection(db, 'announcements'), where('courseId', '==', course.id));
    const unsubAnn = onSnapshot(
      qAnn,
      (snapshot) => {
        const list: any[] = [];
        snapshot.forEach((d) => list.push({ id: d.id, ...d.data() }));
        setCourseAnnouncements(list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)));
      },
      () => {},
    );

    return () => {
      unsubStats();
      unsubAnn();
    };
  }, [course]);

  const isPurchased = (cid: number) => {
    if (isAdmin) return true;
    const isEnrolled = userProfile?.purchasedCourses?.some((id) => {
      const pid = typeof id === 'string' ? parseInt(id, 10) : id;
      return pid === cid;
    });
    return !!isEnrolled || localPurchased.includes(cid);
  };

  const isWishlisted = (cid: number) => {
    return !!userProfile?.progress?.wishlist?.includes(cid);
  };

  const toggleWishlist = async () => {
    if (!course) return;
    if (!user) {
      navigate('/login');
      return;
    }
    const path = `users/${user.uid}`;
    try {
      const userRef = doc(db, 'users', user.uid);
      const currentlyWishlisted = isWishlisted(course.id);
      await updateDoc(userRef, {
        ['progress.wishlist']: currentlyWishlisted ? arrayRemove(course.id) : arrayUnion(course.id),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const handleShareCopy = () => {
    if (!course) return;
    const url = `${window.location.origin}/courses/${course.id}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleEnrollAction = async () => {
    if (!course) return;
    if (purchasing !== null || success !== null) return;

    if (isPurchased(course.id)) {
      navigate(`/player/${course.id}?enrolled=true`);
      return;
    }

    if (!user) {
      if (course.id === FORENSIC_TOXICOLOGY_COURSE_ID) {
        navigate(`/player/${course.id}?enrolled=true`);
        return;
      }
      navigate('/login');
      return;
    }

    if (course.price === 0) {
      setPurchasing(course.id);
      try {
        const userRef = doc(db, 'users', user.uid);
        let userSnap = null;
        try {
          userSnap = await getDoc(userRef);
        } catch (snapErr) {
          console.warn('User profile fetch failed, attempting backup flow:', snapErr);
        }

        if (!userSnap || !userSnap.exists()) {
          await setDoc(userRef, {
            uid: user.uid,
            email: user.email || '',
            displayName: user.displayName || 'Student',
            photoURL: user.photoURL || '',
            createdAt: serverTimestamp(),
            purchasedCourses: [course.id],
            bookmarks: [],
            achievementTags: ['Forensic Novice'],
            progress: {},
            doubtsCount: 0,
            commentsCount: 0,
            updatedAt: serverTimestamp(),
          });
        } else {
          const data = userSnap.data();
          const currentPurchased = data?.purchasedCourses || [];
          const alreadyPurchased = currentPurchased.some((id: any) => {
            const pid = typeof id === 'string' ? parseInt(id, 10) : id;
            return pid === course.id;
          });
          if (!alreadyPurchased) {
            await updateDoc(userRef, {
              purchasedCourses: arrayUnion(course.id),
              updatedAt: serverTimestamp(),
            });
          }
        }

        try {
          await setDoc(
            doc(db, 'courseStats', course.id.toString()),
            {
              students: increment(1),
              updatedAt: serverTimestamp(),
            },
            { merge: true },
          );
        } catch (e) {
          console.error('Course stats update failed', e);
        }

        setSuccess(course.id);
        setLocalPurchased((prev) => [...prev, course.id]);
        setTimeout(() => {
          setSuccess(null);
          navigate(`/player/${course.id}?enrolled=true`);
        }, 700);
      } catch (err: any) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
      } finally {
        setPurchasing(null);
      }
      return;
    }

    setShowPaymentPopup(course);
  };

  const executePayment = async () => {
    if (!showPaymentPopup || !user) return;
    const cid = showPaymentPopup.id;
    setPurchasing(cid);

    try {
      const orderRes = await fetch('/api/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: showPaymentPopup.price * 100 }),
      });

      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        throw new Error(orderData.error || 'Failed to create payment order');
      }

      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: orderData.amount,
        currency: orderData.currency,
        order_id: orderData.id,
        name: 'ForenClue',
        description: `Enrollment: ${showPaymentPopup.title}`,
        handler: async (response: any) => {
          setPurchasing(cid);
          try {
            const verifyRes = await fetch('/api/verify-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                userId: user.uid,
                courseId: cid,
              }),
            });

            const verifyData = await verifyRes.json();
            if (verifyData.success) {
              const userRef = doc(db, 'users', user.uid);
              await updateDoc(userRef, {
                purchasedCourses: arrayUnion(cid),
                updatedAt: serverTimestamp(),
              }).catch(() => {});

              setSuccess(cid);
              setLocalPurchased((prev) => [...prev, cid]);
              setShowPaymentPopup(null);
              setTimeout(() => {
                setSuccess(null);
                navigate(`/player/${cid}?enrolled=true`);
              }, 1200);
            }
          } finally {
            setPurchasing(null);
          }
        },
        prefill: {
          name: user.displayName,
          email: user.email,
        },
        theme: { color: '#0056D2' },
        modal: {
          ondismiss: function () {
            setPurchasing(null);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (error) {
      console.error('Payment initiation error:', error);
      setPurchasing(null);
    }
  };

  // Learning outcomes ("What you'll learn") derived from authentic course syllabus
  const whatYouWillLearn = useMemo(() => {
    if (!course) return [];
    if (isToxCourse) {
      return [
        'Learn how toxins, drugs, and poisons affect the human body from absorption and distribution to Phase I/II hepatic metabolism and elimination (ADME).',
        'Recognise classical clinical toxidromes, antidotes, and postmortem autopsy signs across corrosive, irritant, neurotoxic, and cardiovascular poisons.',
        'Master viscera sampling, preservative selection, and classical isolation procedures including Stas-Otto extraction, distillation, Conway microdiffusion, and dialysis.',
        'Apply modern analytical instrumentation—TLC, HPTLC, HPLC, GC-MS, UV-Vis, FTIR, AAS, and ICP-MS—alongside LOD, LOQ, and validation criteria.',
        'Perform forensic blood and breath alcohol back-extrapolation using Widmark equations, and analyze metallic poisons, pesticides, NDPS drugs, and sports doping agents.',
        'Draft and evaluate legally admissible Chemical Examiner reports under Section 329 BNSS (formerly Section 293 CrPC) with unbroken chain-of-custody documentation.',
      ];
    }
    return (course.curriculum || []).map((item) =>
      item.includes(':') ? item.split(':').slice(1).join(':').trim() : item,
    );
  }, [course, isToxCourse]);

  // Core skills gained
  const skillsYouWillGain = useMemo(() => {
    if (!course) return [];
    if (isToxCourse) {
      return [
        'Forensic Toxicology',
        'Pharmacokinetics (ADME) & Pharmacodynamics',
        'Postmortem Viscera Extraction (Stas-Otto)',
        'Chromatography & Mass Spectrometry (HPLC, GC-MS)',
        'Atomic Absorption & ICP-MS Elemental Analysis',
        'Blood Alcohol & Widmark Estimation',
        'NDPS Act & WADA Doping Compliance',
        'Section 329 BNSS Medico-Legal Reporting',
      ];
    }
    return [
      course.category,
      'Evidence Preservation & Chain of Custody',
      'Forensic Documentation',
      'Analytical Laboratory Protocols',
      'Courtroom Admissibility Standards',
    ];
  }, [course, isToxCourse]);

  const moduleCount = useMemo(() => {
    if (!course) return 1;
    if (isToxCourse) return FORENSIC_TOXICOLOGY_MODULES.length;
    return course.modules?.length || course.curriculum?.length || 1;
  }, [course, isToxCourse]);

  const totalCompletionHours = useMemo(() => {
    if (!course) return 'Self-paced';
    if (isToxCourse) return '48 hours to complete';
    if (course.duration.toLowerCase().includes('hour')) return `${course.duration} to complete`;
    return `${course.duration} to complete`;
  }, [course, isToxCourse]);

  const scrollToSection = (sectionId: 'about' | 'modules' | 'recommendations' | 'certification') => {
    setActiveTab(sectionId);
    const el = document.getElementById(`course-section-${sectionId}`);
    if (el) {
      const yOffset = -135;
      const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  const toggleModuleAccordion = (idx: number) => {
    setExpandedModules((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  if (!course && !coursesLoaded) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-warning" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="py-24 px-4 max-w-3xl mx-auto text-center">
        <BookOpen className="w-12 h-12 text-text-muted mx-auto mb-4 opacity-40" />
        <h1 className="text-2xl sm:text-3xl font-heading font-bold text-text-main mb-3">
          Course Not Found
        </h1>
        <p className="text-sm text-text-muted mb-6">
          The requested course could not be found or is not currently published.
        </p>
        <Link
          to="/courses"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#0056D2] hover:bg-[#00419E] text-white text-sm font-semibold transition-colors"
        >
          <ArrowLeft size={16} />
          Back to All Courses
        </Link>
      </div>
    );
  }

  const enrolled = isPurchased(course.id);

  return (
    <div className="min-h-screen bg-white dark:bg-base text-slate-900 dark:text-text-main pb-20">
      <SEOManager
        collectionName="courses"
        docId={String(course.id)}
        initialData={course}
        fallbackTitle={`${course.title} | ForenClue Course`}
        fallbackDescription={course.description}
        keywords={`${course.title.toLowerCase()}, ${course.category.toLowerCase()}, forensic course, ${course.instructor.toLowerCase()}, forenclue certification`}
        canonicalPath={`/courses/${course.id}`}
        fallbackImage={course.thumbnail || '/images/og/courses.png'}
        type="course"
        customSchema={[
          {
            '@context': 'https://schema.org',
            '@type': 'Course',
            name: course.title,
            courseCode: isToxCourse ? FORENSIC_TOXICOLOGY_COURSE_CODE : `FC-0${course.id}`,
            description: course.description,
            provider: {
              '@type': 'EducationalOrganization',
              name: 'ForenClue Ventures',
              sameAs: 'https://forenclue.in',
            },
            hasCourseInstance: {
              '@type': 'CourseInstance',
              courseMode: 'Online',
              instructor: {
                '@type': 'Person',
                name: course.instructor,
              },
            },
          },
        ]}
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Courses', path: '/courses' },
          { name: course.title, path: `/courses/${course.id}` },
        ]}
      />

      {/* Hero Banner Section — ForenClue Signature Forensic Architecture */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#F3F8FF] via-[#F7FAFF] to-[#EBF3FF] dark:from-[#0B1528] dark:via-[#0E1B33] dark:to-[#112240] border-b border-slate-200/80 dark:border-white/10 pt-6 sm:pt-8 pb-24 sm:pb-28">
        {/* Right-Side Custom ForenClue Forensic Vector Artwork: Biometric Fingerprint Whorl, Optical Lens Reticle, Molecular Hexagonal Lattice & Chromatographic Spectrum */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute -right-24 sm:right-2 lg:right-10 top-1/2 -translate-y-1/2 w-[360px] h-[360px] sm:w-[460px] sm:h-[460px] lg:w-[540px] lg:h-[540px] opacity-85 dark:opacity-35"
        >
          <svg
            viewBox="0 0 560 560"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-full h-full text-[#0284C7] dark:text-[#38BDF8]"
          >
            <defs>
              <radialGradient id="fcForensicGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.18" />
                <stop offset="65%" stopColor="currentColor" stopOpacity="0.06" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="fcLensGradient" x1="120" y1="100" x2="420" y2="420" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.38" />
                <stop offset="50%" stopColor="#0EA5E9" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.28" />
              </linearGradient>
            </defs>

            {/* Ambient Forensic Aura */}
            <circle cx="290" cy="265" r="230" fill="url(#fcForensicGlow)" />

            {/* Background Hexagonal Molecular Lattice (Toxicology / Analytical Chemistry Motif) */}
            <g stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.75" strokeLinejoin="round">
              {/* Benzene Ring 1 (Top Left) */}
              <polygon points="150,95 182,77 214,95 214,131 182,149 150,131" />
              <polygon points="158,100 182,86 206,100 206,126 182,140 158,126" strokeDasharray="6 4" />
              {/* Benzene Ring 2 (Top Right) */}
              <polygon points="370,85 402,67 434,85 434,121 402,139 370,121" />
              <line x1="402" y1="139" x2="402" y2="172" />
              <circle cx="402" cy="67" r="4" fill="currentColor" fillOpacity="0.35" />
              <circle cx="434" cy="121" r="4" fill="currentColor" fillOpacity="0.35" />
              {/* Benzene Ring 3 (Bottom Left) */}
              <polygon points="118,350 150,332 182,350 182,386 150,404 118,386" />
              <line x1="182" y1="350" x2="212" y2="332" />
              <circle cx="150" cy="332" r="4" fill="currentColor" fillOpacity="0.35" />
              {/* Molecular Bond Connectors */}
              <line x1="214" y1="131" x2="242" y2="148" />
              <circle cx="150" cy="95" r="3.5" fill="currentColor" fillOpacity="0.35" />
            </g>

            {/* Calibrated Forensic Magnifying Glass Outer Frame & Handle */}
            <g>
              {/* Precision Coordinate Crosshairs */}
              <line x1="290" y1="55" x2="290" y2="95" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.5" />
              <line x1="290" y1="435" x2="290" y2="465" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.5" />
              <line x1="85" y1="265" x2="125" y2="265" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.5" />
              <line x1="455" y1="265" x2="495" y2="265" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.5" />

              {/* Outer Optical Reticle Ring with Degree Ticks */}
              <circle
                cx="290"
                cy="265"
                r="162"
                stroke="currentColor"
                strokeOpacity="0.22"
                strokeWidth="1.5"
                strokeDasharray="4 8"
              />
              {/* Main Magnifier Bezel */}
              <circle
                cx="290"
                cy="265"
                r="138"
                stroke="url(#fcLensGradient)"
                strokeWidth="10"
              />
              <circle
                cx="290"
                cy="265"
                r="124"
                stroke="currentColor"
                strokeOpacity="0.28"
                strokeWidth="1.75"
              />

              {/* ForenClue Magnifying Lens Diagonal Handle */}
              <path
                d="M388 363 L468 443"
                stroke="url(#fcLensGradient)"
                strokeWidth="22"
                strokeLinecap="round"
              />
              <path
                d="M393 368 L463 438"
                stroke="currentColor"
                strokeOpacity="0.35"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </g>

            {/* Biometric Fingerprint Whorl Ridges Inside the Optical Lens (ForenClue Core Motif) */}
            <g stroke="currentColor" strokeLinecap="round" fill="none">
              <path
                d="M230 245 C230 208, 257 182, 290 182 C323 182, 350 208, 350 245 C350 278, 336 306, 316 325"
                strokeOpacity="0.34"
                strokeWidth="3"
              />
              <path
                d="M214 252 C214 202, 248 166, 290 166 C332 166, 366 202, 366 252 C366 284, 353 314, 332 336"
                strokeOpacity="0.26"
                strokeWidth="2.5"
                strokeDasharray="34 10"
              />
              <path
                d="M246 250 C246 222, 265 198, 290 198 C315 198, 334 222, 334 250 C334 282, 315 308, 286 322 C264 332, 242 320, 232 298"
                strokeOpacity="0.38"
                strokeWidth="3"
              />
              <path
                d="M262 252 C262 233, 274 216, 290 216 C306 216, 318 233, 318 252 C318 276, 302 296, 278 304 C260 310, 248 296, 246 276"
                strokeOpacity="0.42"
                strokeWidth="3"
              />
              <path
                d="M276 254 C276 244, 282 234, 290 234 C298 234, 304 244, 304 254 C304 268, 294 282, 278 286"
                strokeOpacity="0.48"
                strokeWidth="3"
              />
              {/* Minutiae Bifurcation Nodes (Forensic Dactyloscopy Markers) */}
              <circle cx="290" cy="252" r="4.5" fill="#F59E0B" fillOpacity="0.65" />
              <circle cx="334" cy="250" r="3.5" fill="currentColor" fillOpacity="0.55" />
              <circle cx="252" cy="212" r="3.5" fill="currentColor" fillOpacity="0.55" />
              <circle cx="316" cy="325" r="3.5" fill="#F59E0B" fillOpacity="0.6" />
            </g>

            {/* Chromatographic GC-MS / UV-Vis Spectral Peak Trace Across Lower Lens */}
            <path
              d="M145 312 L188 312 L198 292 L208 312 L232 312 L246 242 L258 312 L276 312 L288 268 L298 312 L322 312 L336 218 L348 312 L415 312"
              stroke="#0EA5E9"
              strokeOpacity="0.42"
              strokeWidth="2.25"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          {/* Breadcrumb & Back Link */}
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 mb-6">
            <Link
              to="/courses"
              className="inline-flex items-center gap-1.5 font-medium text-[#0056D2] dark:text-sky-400 hover:underline whitespace-nowrap shrink-0"
            >
              <ArrowLeft size={15} />
              <span>All Courses</span>
            </Link>
            <span aria-hidden="true" className="text-slate-400">/</span>
            <span className="text-slate-600 dark:text-slate-400 whitespace-nowrap shrink-0">{course.category}</span>
            {isToxCourse && (
              <>
                <span aria-hidden="true" className="text-slate-400">·</span>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                  Code {FORENSIC_TOXICOLOGY_COURSE_CODE}
                </span>
              </>
            )}
          </nav>

          <div className="max-w-3xl">
            {/* Course Display Title */}
            <h1
              className="text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-tight text-slate-900 dark:text-white leading-[1.15] mb-5"
              style={{ textWrap: 'balance' }}
            >
              {course.title}
            </h1>

            {/* Instructor Attribution Row with Avatar */}
            <div className="flex flex-wrap items-center gap-3 mb-7">
              <img
                src={course.instructorImage}
                alt={course.instructor}
                className="w-9 h-9 rounded-full object-cover object-top border border-slate-300 dark:border-white/20 shrink-0"
                referrerPolicy="no-referrer"
              />
              <p className="text-sm sm:text-base text-slate-700 dark:text-slate-200">
                Instructor:{' '}
                <button
                  type="button"
                  onClick={() => {
                    const instEl = document.getElementById('course-instructor-profile');
                    if (instEl) instEl.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="font-semibold text-slate-900 dark:text-white underline decoration-slate-400 hover:text-[#0056D2] dark:hover:text-sky-400 transition-colors cursor-pointer"
                >
                  {course.instructor}
                </button>
              </p>
              {isToxCourse && (
                <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  · Assistant Professor, Parul University &amp; Wiley Author
                </span>
              )}
            </div>

            {/* Primary CTA Button Row */}
            <div className="flex flex-wrap items-center gap-3 sm:gap-4 mb-4">
              <button
                type="button"
                onClick={handleEnrollAction}
                disabled={purchasing === course.id}
                className="min-h-[52px] px-8 sm:px-10 py-3.5 rounded-lg bg-[#0056D2] hover:bg-[#00419E] active:scale-[0.99] text-white font-semibold text-base shadow-sm transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {purchasing === course.id ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    <span>{course.price === 0 ? 'Enrolling...' : 'Processing...'}</span>
                  </>
                ) : success === course.id ? (
                  <>
                    <CheckCircle2 size={18} />
                    <span>Access Granted</span>
                  </>
                ) : enrolled ? (
                  <>
                    <span>Go to Course</span>
                    <ChevronRight size={18} />
                  </>
                ) : (
                  <div className="flex flex-col items-center leading-tight">
                    <span className="text-base font-bold">
                      {course.price === 0 ? 'Enroll now' : `Enroll now • ₹${course.price}`}
                    </span>
                    <span className="text-[11px] font-normal text-sky-100 mt-0.5">
                      Starts instantly · Self-paced access
                    </span>
                  </div>
                )}
              </button>

              <button
                type="button"
                onClick={toggleWishlist}
                className="min-h-[48px] px-4 py-2.5 rounded-lg bg-white/90 dark:bg-white/5 hover:bg-white dark:hover:bg-white/10 border border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-200 text-sm font-medium transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                aria-label="Save course to wishlist"
              >
                <Heart
                  size={16}
                  fill={isWishlisted(course.id) ? 'currentColor' : 'none'}
                  className={isWishlisted(course.id) ? 'text-rose-600 dark:text-warning' : ''}
                />
                <span>{isWishlisted(course.id) ? 'Saved' : 'Save'}</span>
              </button>

              <button
                type="button"
                onClick={handleShareCopy}
                className="min-h-[48px] px-4 py-2.5 rounded-lg bg-white/90 dark:bg-white/5 hover:bg-white dark:hover:bg-white/10 border border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-200 text-sm font-medium transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                {copiedLink ? <Check size={16} className="text-emerald-600" /> : <Share2 size={16} />}
                <span>{copiedLink ? 'Link Copied' : 'Share'}</span>
              </button>
            </div>

            {/* Included / Open Access Sub-caption */}
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
              <span>
                {course.price === 0 ? 'Included with' : 'Official credential by'}
              </span>
              <span className="inline-flex items-center gap-1 font-bold tracking-tight text-[#0056D2] dark:text-sky-400">
                FORENCLUE <span className="px-1.5 py-0.5 text-[10px] bg-[#0056D2] text-white rounded font-extrabold">OPEN ACCESS</span>
              </span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => scrollToSection('certification')}
                className="underline hover:text-[#0056D2] dark:hover:text-sky-400 font-medium cursor-pointer"
              >
                Learn more about verified certification
              </button>
              {enrolledCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium tabular-nums">
                    {enrolledCount.toLocaleString()} learners enrolled
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Floating 4-Column Key Metrics Card (Straddling Hero Bottom Edge, matching Coursera screenshot) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-14 sm:-mt-16 relative z-20">
        <div className="bg-white dark:bg-surface rounded-2xl shadow-[0_8px_30px_rgba(15,23,42,0.08)] dark:shadow-2xl border border-slate-200/90 dark:border-white/10 p-5 sm:p-7">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x lg:divide-slate-200 dark:lg:divide-white/10">
            {/* Column 1: Modules count */}
            <div className="lg:pr-6">
              <button
                type="button"
                onClick={() => scrollToSection('modules')}
                className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white underline decoration-slate-400 hover:text-[#0056D2] dark:hover:text-sky-400 transition-colors cursor-pointer tabular-nums"
              >
                {moduleCount} {moduleCount === 1 ? 'module' : 'modules'}
              </button>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                Gain insight into core forensic principles and master analytical procedures.
              </p>
            </div>

            {/* Column 2: Level */}
            <div className="lg:px-6">
              <p className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                {course.level} level
              </p>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                Structured from foundational concepts to forensic laboratory interpretation.
              </p>
            </div>

            {/* Column 3: Duration to complete */}
            <div className="lg:px-6">
              <p className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                {totalCompletionHours}
              </p>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                {isToxCourse ? '6 modules × 8 hours of self-paced research & casework.' : 'Comprehensive curriculum with guided study modules.'}
              </p>
            </div>

            {/* Column 4: Schedule */}
            <div className="lg:pl-6">
              <p className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                Flexible schedule
              </p>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                Learn at your own pace with automated evaluation and instant grading.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Section Navigation Tab Bar (About | Modules | Recommendations | Certification) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 sm:mt-10">
        <div className="border-b border-slate-200 dark:border-white/10 flex items-center gap-2 sm:gap-4 overflow-x-auto pb-2">
          {[
            { id: 'about', label: 'About' },
            { id: 'modules', label: 'Modules' },
            { id: 'recommendations', label: 'Recommendations' },
            { id: 'certification', label: 'Certification & Updates' },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => scrollToSection(tab.id as any)}
                className={`px-4 py-2.5 rounded-lg text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[#E8F0FE] dark:bg-sky-500/15 text-[#0056D2] dark:text-sky-400 underline underline-offset-8 decoration-2'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 sm:mt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left 8 Columns: About, What you'll learn, Skills, Modules, Recommendations */}
          <div className="lg:col-span-8 space-y-12">
            {/* SECTION 1: ABOUT & WHAT YOU'LL LEARN */}
            <section id="course-section-about" className="space-y-8">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mb-5">
                  What you&apos;ll learn
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
                  {whatYouWillLearn.map((outcome, index) => (
                    <div key={index} className="flex items-start gap-3.5">
                      <Check
                        size={18}
                        className="text-slate-800 dark:text-sky-400 shrink-0 mt-1"
                        strokeWidth={2.4}
                      />
                      <p className="text-sm sm:text-[15px] text-slate-700 dark:text-slate-300 leading-relaxed">
                        {outcome}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Skills you'll gain */}
              <div className="pt-6 border-t border-slate-200/80 dark:border-white/10">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mb-4">
                  Skills you&apos;ll gain
                </h2>
                <div className="flex flex-wrap gap-2.5">
                  {skillsYouWillGain.map((skill, idx) => (
                    <span
                      key={idx}
                      className="px-3.5 py-1.5 rounded-lg bg-slate-100 dark:bg-surface border border-slate-200/80 dark:border-white/10 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              {/* Detailed Course Description */}
              <div className="pt-6 border-t border-slate-200/80 dark:border-white/10 space-y-4">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                  Details to know &amp; Course Overview
                </h2>
                <p className="text-sm sm:text-[15px] text-slate-700 dark:text-slate-300 leading-relaxed">
                  {course.description}
                </p>
                {isToxCourse && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3">
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-surface border border-slate-200/80 dark:border-white/10">
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Shareable Certificate
                      </p>
                      <p className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                        Add to your LinkedIn profile &amp; CV
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                        Includes unique cryptographic verification ID &amp; QR code.
                      </p>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-surface border border-slate-200/80 dark:border-white/10">
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Assessments &amp; Casework
                      </p>
                      <p className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                        6 Quizzes &amp; 3 Case Assignments
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                        AutoCheck evaluation with instant rubric feedback (≥ 90% pass mark).
                      </p>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-surface border border-slate-200/80 dark:border-white/10">
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Language &amp; Alignment
                      </p>
                      <p className="text-sm font-bold text-slate-900 dark:text-white mt-1">
                        English · UGC-NET &amp; DFSS Aligned
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                        Designed for B.Sc./M.Sc. Forensic Science &amp; toxicology scholars.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* SECTION 2: MODULES SYLLABUS BREAKDOWN */}
            <section
              id="course-section-modules"
              className="pt-8 border-t border-slate-200 dark:border-white/10 space-y-6"
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                    There {moduleCount === 1 ? 'is 1 module' : `are ${moduleCount} modules`} in this course
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                    Explore the complete module-by-module academic syllabus, study sections, interactive tools, and evaluations.
                  </p>
                </div>
                {isToxCourse && (
                  <button
                    type="button"
                    onClick={() => {
                      const allOpen = FORENSIC_TOXICOLOGY_MODULES.every((_, i) => expandedModules[i]);
                      const next: Record<number, boolean> = {};
                      FORENSIC_TOXICOLOGY_MODULES.forEach((_, i) => {
                        next[i] = !allOpen;
                      });
                      setExpandedModules(next);
                    }}
                    className="text-xs sm:text-sm font-semibold text-[#0056D2] dark:text-sky-400 hover:underline self-start sm:self-auto cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {FORENSIC_TOXICOLOGY_MODULES.every((_, i) => expandedModules[i])
                      ? 'Collapse all modules'
                      : 'Expand all modules'}
                  </button>
                )}
              </div>

              {isToxCourse ? (
                <div className="border border-slate-200 dark:border-white/10 rounded-2xl divide-y divide-slate-200 dark:divide-white/10 overflow-hidden bg-white dark:bg-surface">
                  {FORENSIC_TOXICOLOGY_MODULES.map((mod, idx) => {
                    const isOpen = !!expandedModules[idx];
                    const hasAssign = moduleHasAssignment(mod.moduleNumber);
                    return (
                      <div key={mod.id} className="transition-colors">
                        <button
                          type="button"
                          onClick={() => toggleModuleAccordion(idx)}
                          className="w-full px-5 sm:px-6 py-5 text-left flex items-start justify-between gap-4 hover:bg-slate-50/80 dark:hover:bg-white/[0.03] transition-colors cursor-pointer"
                        >
                          <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
                              <span className="font-mono font-semibold text-[#0056D2] dark:text-sky-400">
                                {mod.code}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>Module {mod.moduleNumber}</span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{mod.estimatedHours}</span>
                              <span aria-hidden="true">·</span>
                              <span>{mod.level} Level</span>
                            </div>
                            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
                              {mod.title.replace(/^Module \d+:\s*/i, '')}
                            </h3>
                          </div>
                          <div className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 dark:text-slate-400 shrink-0 mt-1">
                            <ChevronDown
                              size={20}
                              className={`transition-transform duration-200 ${isOpen ? 'rotate-180 text-[#0056D2] dark:text-sky-400' : ''}`}
                            />
                          </div>
                        </button>

                        {isOpen && (
                          <div className="px-5 sm:px-6 pb-6 pt-1 space-y-5 bg-slate-50/50 dark:bg-base/40 border-t border-slate-100 dark:border-white/5">
                            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                              {mod.subtitle}
                            </p>

                            {/* Module Learning Objectives */}
                            <div>
                              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2.5">
                                Module Learning Objectives
                              </h4>
                              <ul className="space-y-2">
                                {mod.learningObjectives.map((obj, oIdx) => (
                                  <li key={oIdx} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                                    <Check size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                                    <span>{obj}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            {/* Detailed Study Sections */}
                            <div>
                              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-2.5">
                                Study Guide Sections ({mod.sections.length} Units)
                              </h4>
                              <div className="grid grid-cols-1 gap-2.5">
                                {mod.sections.map((sec) => (
                                  <div
                                    key={sec.id}
                                    className="p-3.5 rounded-xl bg-white dark:bg-surface border border-slate-200/80 dark:border-white/10"
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
                                        {sec.heading}
                                      </p>
                                      <span className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                                        {sec.badge}
                                      </span>
                                    </div>
                                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                                      {sec.summary}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* What's included in this module */}
                            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs text-slate-600 dark:text-slate-400 border-t border-slate-200/70 dark:border-white/10">
                              <span className="inline-flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                                <BookOpen size={14} className="text-[#0056D2] dark:text-sky-400" />
                                {mod.sections.length} In-Depth Study Readings
                              </span>
                              <span className="inline-flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                                <FlaskConical size={14} className="text-[#0056D2] dark:text-sky-400" />
                                {INTERACTIVE_TOOL_LABELS[mod.interactiveToolType] || 'Interactive Forensic Calculator'}
                              </span>
                              <span className="inline-flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                                <HelpCircle size={14} className="text-[#0056D2] dark:text-sky-400" />
                                {mod.quiz.length}-Question Graded Quiz (≥ 90% required)
                              </span>
                              {hasAssign && (
                                <span className="inline-flex items-center gap-1.5 font-medium text-amber-700 dark:text-warning">
                                  <FileText size={14} />
                                  Case Assignment: {mod.assignment.title}
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="border border-slate-200 dark:border-white/10 rounded-2xl divide-y divide-slate-200 dark:divide-white/10 overflow-hidden bg-white dark:bg-surface">
                  {(course.curriculum || []).map((topic, index) => (
                    <div key={index} className="p-5 flex items-start gap-4">
                      <span className="w-7 h-7 rounded-full bg-[#E8F0FE] dark:bg-sky-500/15 text-[#0056D2] dark:text-sky-400 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                        {index + 1}
                      </span>
                      <div>
                        <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                          Module {index + 1}: {topic.replace(/^Module \d+:\s*/i, '')}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                          Structured learning module with forensic case study examples and competency evaluation.
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* SECTION 3: INSTRUCTOR PROFILE */}
            <section
              id="course-instructor-profile"
              className="pt-8 border-t border-slate-200 dark:border-white/10 space-y-5"
            >
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                Instructor
              </h2>
              <div className="p-6 rounded-2xl bg-slate-50 dark:bg-surface border border-slate-200/90 dark:border-white/10 flex flex-col sm:flex-row items-start gap-5">
                <img
                  src={course.instructorImage}
                  alt={course.instructor}
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover object-top border-2 border-[#0056D2]/30 dark:border-warning/40 shrink-0"
                  referrerPolicy="no-referrer"
                />
                <div className="space-y-2">
                  <div>
                    <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                      {course.instructor}
                    </h3>
                    <p className="text-xs sm:text-sm font-medium text-[#0056D2] dark:text-sky-400">
                      {isToxCourse
                        ? 'Assistant Professor, Parul University · Wiley Author · Ph.D. Scholar · UGC-NET & GSET Qualified'
                        : 'Lead Forensic Science Instructor · ForenClue Academic Board'}
                    </p>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {course.instructorBio}
                  </p>
                </div>
              </div>
            </section>

            {/* SECTION 4: RECOMMENDATIONS (Virtual Labs & Complementary Resources) */}
            <section
              id="course-section-recommendations"
              className="pt-8 border-t border-slate-200 dark:border-white/10 space-y-5"
            >
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                  Recommended Virtual Labs &amp; Forensic Resources
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Pair your theoretical coursework with hands-on 3D forensic instrumentation and peer-reviewed case archives.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Link
                  to="/simulations/spectrophotometer"
                  className="group p-5 rounded-xl bg-white dark:bg-surface border border-slate-200 dark:border-white/10 hover:border-[#0056D2] dark:hover:border-sky-400 transition-all flex flex-col justify-between"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#0056D2] dark:text-sky-400 mb-1">
                      3D Virtual Analytical Lab
                    </p>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-[#0056D2] dark:group-hover:text-sky-400 transition-colors">
                      UV-Visible Spectrophotometer Virtual Lab
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                      Practice Beer-Lambert Law quantification, cuvette blanking, carboxyhemoglobin CO-oximetry, and toxicophore wavelength scanning.
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#0056D2] dark:text-sky-400">
                    Launch 3D Lab <ChevronRight size={14} />
                  </span>
                </Link>

                <Link
                  to="/simulations/microscope"
                  className="group p-5 rounded-xl bg-white dark:bg-surface border border-slate-200 dark:border-white/10 hover:border-[#0056D2] dark:hover:border-sky-400 transition-all flex flex-col justify-between"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#0056D2] dark:text-sky-400 mb-1">
                      3D Optical Criminalistics Lab
                    </p>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-[#0056D2] dark:group-hover:text-sky-400 transition-colors">
                      3D Compound Brightfield Microscope Simulator
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                      Examine drowning diatoms, botanical pollen grains, and hair medullae with interactive voice-guided optical familiarization.
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#0056D2] dark:text-sky-400">
                    Launch 3D Lab <ChevronRight size={14} />
                  </span>
                </Link>
              </div>
            </section>

            {/* SECTION 5: CERTIFICATION PROTOCOL & COURSE ANNOUNCEMENTS */}
            <section
              id="course-section-certification"
              className="pt-8 border-t border-slate-200 dark:border-white/10 space-y-6"
            >
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                  Certification Criteria &amp; Official Course Announcements
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Transparent competency requirements and live academic notices for enrolled candidates.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-slate-50 dark:bg-surface border border-slate-200/90 dark:border-white/10 space-y-4">
                <div className="flex items-start gap-3.5">
                  <Award className="w-6 h-6 text-[#0056D2] dark:text-sky-400 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      Cryptographically Verifiable Certificate of Completion
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 mt-1 leading-relaxed">
                      {isToxCourse
                        ? 'To unlock your official ForenClue Certificate PDF (Course Code: FT2601), complete all 6 self-paced research modules, score ≥ 90% on each module quiz, and pass the structured Case Assignments on Modules 2, 4, and 6. Each issued certificate carries a unique verification ID and QR code verifiable at forenclue.in/certificate.'
                        : 'Complete all course modules and pass the final assessment to generate your verifiable ForenClue Certificate of Completion.'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Official Notices from Course Data + Real Firestore Announcements */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Bell size={16} className="text-[#0056D2] dark:text-sky-400" />
                  <span>Course Bulletins &amp; Academic Updates</span>
                </h3>
                {courseAnnouncements.length > 0 ? (
                  courseAnnouncements.map((notice) => (
                    <div
                      key={notice.id}
                      className="p-4 rounded-xl bg-white dark:bg-surface border border-slate-200 dark:border-white/10 text-xs sm:text-sm text-slate-700 dark:text-slate-300"
                    >
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                        <span className="font-semibold text-[#0056D2] dark:text-sky-400">Official Update</span>
                        {notice.createdAt?.seconds && (
                          <span>{new Date(notice.createdAt.seconds * 1000).toLocaleDateString()}</span>
                        )}
                      </div>
                      <p className="leading-relaxed">{notice.content}</p>
                    </div>
                  ))
                ) : (course.notices || []).length > 0 ? (
                  course.notices.map((notice) => (
                    <div
                      key={notice.id}
                      className="p-4 rounded-xl bg-white dark:bg-surface border border-slate-200 dark:border-white/10 text-xs sm:text-sm text-slate-700 dark:text-slate-300"
                    >
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                        <span className="font-semibold text-[#0056D2] dark:text-sky-400">Academic Bulletin</span>
                        <span>{notice.date}</span>
                      </div>
                      <p className="leading-relaxed">{notice.content}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    All course modules and automated assessments are active and up to date.
                  </p>
                )}
              </div>
            </section>
          </div>

          {/* Right 4 Columns: Sticky Course Summary & Enrollment Card */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
            <div className="rounded-2xl bg-white dark:bg-surface border border-slate-200 dark:border-white/10 shadow-sm overflow-hidden">
              <div className="aspect-[16/10] w-full bg-slate-100 dark:bg-black/20 overflow-hidden relative">
                <img
                  src={course.thumbnail}
                  alt={course.title}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>

              <div className="p-6 space-y-5">
                <div className="flex items-baseline justify-between">
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Course Access
                    </p>
                    <p className="text-2xl font-bold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                      {course.price === 0 ? 'Free' : `₹${course.price}`}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    {enrolled ? 'Enrolled' : 'Open for Enrollment'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleEnrollAction}
                  disabled={purchasing === course.id}
                  className="w-full min-h-[48px] py-3 px-6 rounded-lg bg-[#0056D2] hover:bg-[#00419E] text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {purchasing === course.id ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      <span>Processing...</span>
                    </>
                  ) : enrolled ? (
                    <>
                      <span>Go to Course</span>
                      <ChevronRight size={17} />
                    </>
                  ) : (
                    <span>{course.price === 0 ? 'Enroll now' : `Enroll now • ₹${course.price}`}</span>
                  )}
                </button>

                <div className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-3 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                  <p className="font-bold text-slate-900 dark:text-white text-xs">
                    This course includes:
                  </p>
                  <div className="flex items-center gap-2.5">
                    <BookOpen size={15} className="text-[#0056D2] dark:text-sky-400 shrink-0" />
                    <span>{moduleCount} comprehensive self-paced modules</span>
                  </div>
                  {isToxCourse && (
                    <div className="flex items-center gap-2.5">
                      <FlaskConical size={15} className="text-[#0056D2] dark:text-sky-400 shrink-0" />
                      <span>6 interactive forensic toxicology calculators</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 size={15} className="text-[#0056D2] dark:text-sky-400 shrink-0" />
                    <span>AutoCheck quizzes &amp; case assignments</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Award size={15} className="text-[#0056D2] dark:text-sky-400 shrink-0" />
                    <span>Verifiable PDF Certificate with QR ID</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Clock size={15} className="text-[#0056D2] dark:text-sky-400 shrink-0" />
                    <span>Full lifetime self-paced access</span>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Payment Modal for Paid Courses */}
      <AnimatePresence>
        {showPaymentPopup && (
          <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !purchasing && setShowPaymentPopup(null)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 16 }}
              className="bg-white dark:bg-surface border border-slate-200 dark:border-white/10 w-full max-w-md relative z-10 shadow-2xl rounded-t-3xl sm:rounded-2xl p-6 sm:p-8 text-center"
            >
              <div className="w-14 h-14 bg-[#E8F0FE] dark:bg-sky-500/15 rounded-full flex items-center justify-center mx-auto mb-4">
                <CreditCard size={24} className="text-[#0056D2] dark:text-sky-400" />
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
                Complete Course Enrollment
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mb-6">
                Unlock full access to <strong>{showPaymentPopup.title}</strong> and its certification assessments.
              </p>
              <div className="bg-slate-50 dark:bg-base rounded-xl p-4 mb-6 border border-slate-200 dark:border-white/10 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Total Payable</span>
                <span className="text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                  ₹{showPaymentPopup.price}
                </span>
              </div>
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={executePayment}
                  disabled={purchasing === showPaymentPopup.id}
                  className="w-full min-h-[46px] py-3 rounded-lg bg-[#0056D2] hover:bg-[#00419E] text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  {purchasing === showPaymentPopup.id ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      <span>Verifying...</span>
                    </>
                  ) : (
                    <span>Proceed to Secure Checkout</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowPaymentPopup(null)}
                  disabled={!!purchasing}
                  className="w-full py-2.5 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
