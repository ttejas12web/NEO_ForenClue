import { db, handleFirestoreError, OperationType } from '@/lib/firebase';
import { 
  collection, doc, getDocs, getDoc, addDoc, updateDoc, deleteDoc, 
  query, where, orderBy, limit, arrayUnion, arrayRemove, setDoc 
} from 'firebase/firestore';
import { Quiz, QuizAttempt, LeaderboardEntry, QuizRegistration, EnrolledParticipant } from '@/types/quiz';
import { CHEILOSCOPY_QUESTIONS } from '@/data/cheiloscopyQuestions';
import { BLOOD_STAIN_QUESTIONS } from '@/data/bloodStainQuestions';
import { FORENSIC_MEDICINE_QUESTIONS } from '@/data/forensicMedicineQuestions';
import { DIGITAL_FORENSICS_QUESTIONS } from '@/data/digitalForensicsQuestions';

const QUIZZES_COLLECTION = 'quizzes';
const ATTEMPTS_COLLECTION = 'quizAttempts';
const REGISTRATIONS_COLLECTION = 'quizRegistrations';

// Initial sample quizzes for seed fallback
export const SAMPLE_QUIZZES: Quiz[] = [
  {
    id: 'weekly-challenge-digital-forensics-2026-12-20',
    title: 'Upcoming Challenge: Digital Forensics & Cybercrime Investigation',
    description: 'Covers digital evidence acquisition, volatile memory analysis, file system forensics, network packet inspection, incident response, mobile forensics, and cyber law (IT Act 2000 & BSA 2023 Section 63). Free to enter — live on 1 Jan 2027 at 7:00 PM IST.',
    category: 'Digital Forensics & Cybercrime',
    isWeeklyChallenge: true,
    scheduledStartTime: '2027-01-01T13:30:00.000Z',
    scheduledEndTime: '2027-01-01T14:05:00.000Z',
    durationMinutes: 35,
    totalPoints: 250,
    passingScore: 150,
    enrolledUserIds: [],
    isEnrollmentOpen: true,
    isPaid: false,
    price: 0,
    enableTabSwitchDetection: true,
    status: 'published',
    createdBy: 'ForenClue Cyber Forensics Division',
    createdAt: '2026-12-13T12:00:00.000Z',
    thumbnail: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=800',
    coverImage: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=1200',
    bannerImage: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=1200',
    image: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=800',
    questions: DIGITAL_FORENSICS_QUESTIONS
  },
  {
    id: 'weekly-challenge-forensic-medicine-2026-11-05',
    title: 'Weekly Challenge: Fundamentals of Forensic Medicine',
    description: 'Official 25-question live medico-legal challenge covering Thanatology (Algor, Rigor & Livor Mortis), Mechanical & Firearm Traumatology, Asphyxial Deaths, Intracranial Hemorrhages, Thermal Burns (Wallace Rule of Nines), Forensic Osteology, Gustafson\'s Dental Age Estimation, Diatom Bone Marrow Testing, and BNS/BNSS/BSA Statutory Provisions. Features 10 high-precision visual graphic reference questions (10 points each, 250 total points). Scheduled live for 5 Nov at 7:00 PM IST.',
    category: 'Forensic Medicine & Toxicology',
    isWeeklyChallenge: true,
    scheduledStartTime: '2026-11-05T13:30:00.000Z',
    scheduledEndTime: '2026-11-05T14:00:00.000Z',
    durationMinutes: 30,
    totalPoints: 250,
    passingScore: 150,
    enrolledUserIds: [],
    isEnrollmentOpen: true,
    isPaid: false,
    price: 0,
    enableTabSwitchDetection: true,
    status: 'published',
    createdBy: 'ForenClue Forensic Medicine Division',
    createdAt: '2026-11-02T12:00:00.000Z',
    thumbnail: 'https://images.unsplash.com/photo-1530497610245-94d3c16cda28?auto=format&fit=crop&q=80&w=800',
    coverImage: 'https://images.unsplash.com/photo-1530497610245-94d3c16cda28?auto=format&fit=crop&q=80&w=1200',
    bannerImage: 'https://images.unsplash.com/photo-1530497610245-94d3c16cda28?auto=format&fit=crop&q=80&w=1200',
    image: 'https://images.unsplash.com/photo-1530497610245-94d3c16cda28?auto=format&fit=crop&q=80&w=800',
    questions: FORENSIC_MEDICINE_QUESTIONS
  },
  {
    id: 'practice-bpa-1',
    title: 'Bloodstain Pattern Identification: 15 Beginner Questions',
    description: 'Identify bloodstains from 15 original teaching diagrams. Beginner questions on drips, pools, flow, transfer, swipe, wipe, cast-off, voids, direction and blood properties, including two short cases. 15 minutes, 150 points, with explanations and optional study clues.',
    category: 'Bloodstain Pattern Analysis (BPA)',
    isWeeklyChallenge: false,
    durationMinutes: 15,
    totalPoints: 150,
    passingScore: 90,
    enrolledUserIds: [],
    createdBy: 'ForenClue Serology & BPA Division',
    createdAt: new Date().toISOString(),
    thumbnail: 'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&q=80&w=800',
    coverImage: 'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&q=80&w=1200',
    bannerImage: 'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&q=80&w=1200',
    image: 'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&q=80&w=800',
    questions: BLOOD_STAIN_QUESTIONS
  },
  {
    id: 'weekly-challenge-cheiloscopy',
    title: 'Weekly Challenge: Cheiloscopy & Forensic Lip Print Analysis',
    description: 'Comprehensive 30-question forensic assessment on Cheiloscopy (lip print analysis) based on scientific classification systems (Suzuki & Tsuchihashi, Martin Santos, Renaud), anatomical morphology of sulci labiorum, latent print development with lysochrome dyes, identical twin studies, chemical lipstick chromatography, and judicial admissibility standards.',
    category: 'Forensic Odontology & Biometrics',
    isWeeklyChallenge: false,
    durationMinutes: 35,
    totalPoints: 300,
    passingScore: 210,
    enrolledUserIds: [],
    isEnrollmentOpen: true,
    createdBy: 'ForenClue Odontology Division',
    createdAt: new Date().toISOString(),
    thumbnail: 'https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&q=80&w=800',
    coverImage: 'https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&q=80&w=1200',
    bannerImage: 'https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&q=80&w=1200',
    image: 'https://images.unsplash.com/photo-1588776814546-1ffcf47267a5?auto=format&fit=crop&q=80&w=800',
    questions: CHEILOSCOPY_QUESTIONS
  },
  {
    id: 'weekly-challenge-1',
    title: 'Weekly Challenge #1: Fingerprint Analysis & Friction Ridge Patterns',
    description: 'Test your expertise in loop, whorl, and arch pattern classification, minutiae identification, and AFIS database matching under timed challenge conditions!',
    category: 'Forensic Identification',
    isWeeklyChallenge: false,
    durationMinutes: 10,
    totalPoints: 100,
    passingScore: 70,
    enrolledUserIds: [],
    isEnrollmentOpen: true,
    createdBy: 'ForenClue Team',
    createdAt: new Date().toISOString(),
    questions: [
      {
        id: 'q1',
        question: 'Which of the following fingerprint ridge patterns is the most common in the human population?',
        options: ['Arches (5%)', 'Loops (60-65%)', 'Whorls (30-35%)', 'Accidental (1%)'],
        correctAnswerIndex: 1,
        explanation: 'Loop patterns account for approximately 60-65% of all human fingerprints, making them the most prevalent ridge pattern.',
        points: 20
      },
      {
        id: 'q2',
        question: 'What term describes individual ridge characteristics such as bifurcations, ridge endings, and dots used for identification?',
        options: ['Luminol', 'Minutiae', 'Striations', 'Agglutination'],
        correctAnswerIndex: 1,
        explanation: 'Minutiae are the major ridge characteristics used in friction ridge analysis to establish individual identity.',
        points: 20
      },
      {
        id: 'q3',
        question: 'Cyanoacrylate ester fuming (Superglue) is most effective for developing latent prints on which surface type?',
        options: ['Porous paper', 'Untreated wood', 'Non-porous surfaces like glass and plastic', 'Raw leather'],
        correctAnswerIndex: 2,
        explanation: 'Cyanoacrylate ester reacts with amino acids and water in latent print residues on non-porous surfaces to form a durable white polymer.',
        points: 20
      },
      {
        id: 'q4',
        question: 'In Henry Classification system, value numbers are assigned to finger pairs based on the presence of which pattern?',
        options: ['Radial Loops', 'Whorls', 'Plain Arches', 'Tented Arches'],
        correctAnswerIndex: 1,
        explanation: 'The Henry Classification system assigns numerical primary values exclusively to fingers containing whorl patterns.',
        points: 20
      },
      {
        id: 'q5',
        question: 'AFIS stands for which automated criminal investigation system?',
        options: ['Automated Forensic Identification System', 'Automated Fingerprint Identification System', 'Advanced Friction Image System', 'Automated Footwear Identification System'],
        correctAnswerIndex: 1,
        explanation: 'AFIS stands for Automated Fingerprint Identification System, used worldwide by law enforcement agencies.',
        points: 20
      }
    ]
  },
  {
    id: 'weekly-challenge-2',
    title: 'Weekly Challenge #2: Forensic Serology & DNA Profiling',
    description: 'High-yield forensic assessment on STR profiling, Kastle-Meyer presumptive testing, and capillary electrophoresis analysis. Available for self-paced practice!',
    category: 'Forensic Biology',
    isWeeklyChallenge: false,
    durationMinutes: 15,
    totalPoints: 100,
    passingScore: 75,
    enrolledUserIds: [],
    isEnrollmentOpen: true,
    createdBy: 'Dr. A. Gaikwad',
    createdAt: new Date().toISOString(),
    questions: [
      {
        id: 'q1',
        question: 'What enzyme present in red blood cells causes the rapid oxidation of phenolphthalein in the Kastle-Meyer test?',
        options: ['Amylase', 'Peroxidase activity of hemoglobin', 'Acid phosphatase', 'Creatine kinase'],
        correctAnswerIndex: 1,
        explanation: 'Hemoglobin exhibits peroxidase-like activity, catalyzing the breakdown of hydrogen peroxide to turn reduced phenolphthalein bright pink.',
        points: 25
      },
      {
        id: 'q2',
        question: 'Which loci type is primarily analyzed in standard CODIS forensic human DNA profiling?',
        options: ['Single Nucleotide Polymorphisms (SNPs)', 'Short Tandem Repeats (STRs)', 'Mitochondrial D-Loop', 'Restriction Fragment Length Polymorphisms (RFLPs)'],
        correctAnswerIndex: 1,
        explanation: 'CODIS core loci rely on STRs (Short Tandem Repeats) due to high variability and suitability for degraded DNA samples.',
        points: 25
      },
      {
        id: 'q3',
        question: 'Amelogenin gene analysis in DNA profiling is specifically used to determine:',
        options: ['Age of individual', 'Biological sex', 'Geographic ancestry', 'Eye color'],
        correctAnswerIndex: 1,
        explanation: 'The Amelogenin gene yields a 106 bp fragment for X and 112 bp fragment for Y chromosome, revealing biological sex.',
        points: 25
      },
      {
        id: 'q4',
        question: 'Which presumpive test for semen detects the presence of prostatic acid phosphatase enzyme?',
        options: ['Takayama Test', 'AP (Acid Phosphatase) Test', 'Teichmann Test', 'Leucomalachite Green Test'],
        correctAnswerIndex: 1,
        explanation: 'The Acid Phosphatase (AP) test uses alpha-naphthyl phosphate and Fast Blue B dye to produce a deep purple color reaction.',
        points: 25
      }
    ]
  },
  {
    id: 'weekly-challenge-0',
    title: 'Weekly Challenge #0: Forensic Ballistics & Firearms Identification',
    description: 'Concluded weekly challenge covering striation pattern comparison, gunshot residue (GSR) analysis, and caliber measurements. Available now for self-paced practice!',
    category: 'Forensic Ballistics',
    isWeeklyChallenge: false,
    durationMinutes: 12,
    totalPoints: 100,
    passingScore: 70,
    enrolledUserIds: [],
    isEnrollmentOpen: true,
    createdBy: 'ForenClue Team',
    createdAt: new Date(Date.now() - 86400000 * 10).toISOString(),
    questions: [
      {
        id: 'b1',
        question: 'What microscopic instrument is essential for comparing striations on two fired bullets side-by-side?',
        options: ['Scanning Electron Microscope', 'Comparison Microscope', 'Stereo Microscope', 'Polarizing Light Microscope'],
        correctAnswerIndex: 1,
        explanation: 'A comparison microscope consists of two microscopes linked by an optical bridge, allowing side-by-side comparison of lands and grooves.',
        points: 25
      },
      {
        id: 'b2',
        question: 'Which elements are primarily tested for in chemical analysis of Gunshot Residue (GSR)?',
        options: ['Lead, Barium, Antimony', 'Iron, Copper, Zinc', 'Sodium, Potassium, Chloride', 'Carbon, Hydrogen, Oxygen'],
        correctAnswerIndex: 0,
        explanation: 'GSR primers typically contain Lead (Pb), Barium (Ba), and Antimony (Sb), detected via SEM-EDS or ICP-MS.',
        points: 25
      },
      {
        id: 'b3',
        question: 'The spiral grooves cut into the interior barrel of a firearm to impart spin on a bullet are known as:',
        options: ['Caliber', 'Rifling (Lands & Grooves)', 'Bore gauge', 'Firing pin impression'],
        correctAnswerIndex: 1,
        explanation: 'Rifling consists of helical lands and grooves cut inside the barrel to stabilize the bullet in flight.',
        points: 25
      },
      {
        id: 'b4',
        question: 'What automated database is used by firearm examiners to compare digitized bullet and cartridge casing impressions?',
        options: ['CODIS', 'NIBIN (National Integrated Ballistic Information Network)', 'AFIS', 'NCIC'],
        correctAnswerIndex: 1,
        explanation: 'NIBIN is the national database system maintained for ballistics evidence matching.',
        points: 25
      }
    ]
  },
  {
    id: 'quiz-general-1',
    title: 'Crime Scene Investigation Fundamentals',
    description: 'Standard practice quiz covering chain of custody, crime scene perimeter securing, 7 S\'s of CSI, and evidence collection protocol.',
    category: 'Crime Scene Investigation',
    isWeeklyChallenge: false,
    durationMinutes: 12,
    totalPoints: 100,
    passingScore: 60,
    enrolledUserIds: [],
    createdBy: 'ForenClue Admin',
    createdAt: new Date().toISOString(),
    questions: [
      {
        id: 'g1',
        question: 'Who is responsible for securing the crime scene first upon arrival?',
        options: ['Lead Forensic Detective', 'First Responding Officer', 'Medical Examiner', 'Media Relations Specialist'],
        correctAnswerIndex: 1,
        explanation: 'The first responding law enforcement officer is responsible for preserving life and securing the perimeter of the scene.',
        points: 25
      },
      {
        id: 'g2',
        question: 'Why must biological evidence such as bloodstained clothing never be packaged in airtight plastic bags?',
        options: ['Plastic reacts with DNA', 'Trapped moisture causes mold growth that destroys biological material', 'Plastic absorbs bloodstain patterns', 'Plastic increases UV degradation'],
        correctAnswerIndex: 1,
        explanation: 'Moisture in sealed plastic causes rapid bacterial and fungal growth, degrading DNA evidence. Breathable paper bags must be used.',
        points: 25
      },
      {
        id: 'g3',
        question: 'What document establishes every individual who held, transferred, or analyzed physical evidence from collection to court?',
        options: ['Search Warrant', 'Chain of Custody', 'Affidavit of Probable Cause', 'Subpoena duces tecum'],
        correctAnswerIndex: 1,
        explanation: 'The Chain of Custody log documents the chronological paper trail verifying evidence integrity in legal proceedings.',
        points: 25
      },
      {
        id: 'g4',
        question: 'Which of Locard\'s fundamental principles states that every contact leaves a trace?',
        options: ['Locard\'s Exchange Principle', 'Frye Standard', 'Daubert Standard', 'Individualization Postulate'],
        correctAnswerIndex: 0,
        explanation: 'Locard\'s Exchange Principle asserts that whenever two objects come into contact, a mutual transfer of material occurs.',
        points: 25
      }
    ]
  }
];

// Safely parse ISO strings, numbers, Date objects, or Firestore Timestamps into epoch ms
function toValidMs(value: unknown): number {
  if (!value) return 0;
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate?: unknown }).toDate === 'function') {
    const d = (value as { toDate: () => Date }).toDate();
    return d instanceof Date && !Number.isNaN(d.getTime()) ? d.getTime() : 0;
  }
  const ms = new Date(value as string | number | Date).getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

// Helper to check if a weekly challenge has completed/passed its scheduled date and time
export function isWeeklyChallengeExpired(quiz: Quiz): boolean {
  if (!quiz.isWeeklyChallenge) return false;
  const startMs = toValidMs(quiz.scheduledStartTime);
  const rawEndMs = toValidMs(quiz.scheduledEndTime);
  if (!startMs && !rawEndMs) return false;

  const now = Date.now();
  // Ignore a stale/corrupt scheduledEndTime that is earlier than or equal to scheduledStartTime
  // (e.g., when a quiz was rescheduled in Admin without updating scheduledEndTime).
  if (startMs > 0) {
    const durationMs = (Number(quiz.durationMinutes) || 15) * 60000;
    const effectiveEndMs = rawEndMs > startMs ? rawEndMs : startMs + durationMs;
    return now > effectiveEndMs;
  }
  return now > rawEndMs;
}

// Explicitly free official challenges (guaranteed free regardless of stale stored flags)
const KNOWN_FREE_QUIZ_IDS = new Set<string>([
  '5PkY9duGUxCwriid7i6t',
  'weekly-challenge-digital-forensics-2026-12-20'
]);

// Universal helper to detect if a quiz or weekly challenge requires payment
export function isPaidQuiz(quiz?: Partial<Quiz> | null): boolean {
  if (!quiz) return false;
  // Crime Scene Documentation and Digital Forensics Challenge are free
  if (
    (quiz.id && KNOWN_FREE_QUIZ_IDS.has(quiz.id)) ||
    (quiz.title && (
      quiz.title.toLowerCase().includes('crime sence documentation') ||
      quiz.title.toLowerCase().includes('crime scene documentation')
    ))
  ) {
    return false;
  }
  return Boolean(
    quiz.isPaid === true || 
    (quiz.price !== undefined && Number(quiz.price) > 0) ||
    Boolean(quiz.upiId && quiz.upiId.trim().length > 0) ||
    (quiz.isWeeklyChallenge && (Boolean(quiz.prizes?.first) || (quiz.price !== undefined && Number(quiz.price) > 0) || quiz.isPaid))
  );
}

// Helper to force sample challenges to have scheduled times if missing and normalize paid flags
function applyQuizOverrides(quiz: Quiz): Quiz {
  // Normalize paid quiz flags: if price > 0, isPaid MUST be true
  if (isPaidQuiz(quiz)) {
    quiz.isPaid = true;
    quiz.price = Number(quiz.price) > 0 ? Number(quiz.price) : 49;
  } else {
    quiz.isPaid = false;
  }

  // Crime Scene Documentation quiz "5PkY9duGUxCwriid7i6t"
  // It was an official live challenge on Oct 11, 2026.
  // It is free for practice mode, and maintains its weekly challenge status and scheduled window
  // so its official live challenge leaderboard (Noireeca #1) remains authentic and featured.
  if (quiz.id === '5PkY9duGUxCwriid7i6t') {
    quiz.isPaid = false;
    quiz.price = 0;
    quiz.isWeeklyChallenge = true;
    quiz.isEnrollmentOpen = true;
    quiz.scheduledStartTime = quiz.scheduledStartTime || '2026-10-11T13:30:00.000Z';
    quiz.durationMinutes = quiz.durationMinutes || 22;
    quiz.enrolledUserIds = Array.isArray(quiz.enrolledUserIds) ? quiz.enrolledUserIds : [];
  } else if (
    quiz.id === 'weekly-challenge-cheiloscopy' ||
    quiz.id === 'weekly-challenge-1' ||
    quiz.id === 'weekly-challenge-2' ||
    quiz.id === 'weekly-challenge-0' ||
    Boolean(
      quiz.title && (
        quiz.title.toLowerCase().includes('fingerprint analysis & friction ridge patterns') ||
        quiz.title.toLowerCase().includes('forensic serology & dna profiling') ||
        quiz.title.toLowerCase().includes('cheiloscopy & forensic lip print analysis')
      )
    )
  ) {
    // Kept exclusively in practice mode (removed from upcoming mode)
    quiz.isWeeklyChallenge = false;
    quiz.isPaid = false;
    quiz.price = 0;
    quiz.isEnrollmentOpen = true;
    delete quiz.scheduledStartTime;
    delete quiz.scheduledEndTime;
    if (quiz.id === 'weekly-challenge-cheiloscopy') {
      quiz.durationMinutes = 35;
    }
  } else if (quiz.id === 'practice-bpa-1') {
    // This authored practice bank is maintained in code. Do not serve stale database questions.
    // No database records or previous attempts are changed here.
    quiz.isWeeklyChallenge = false;
    quiz.title = 'Bloodstain Pattern Identification: 15 Beginner Questions';
    quiz.description = 'Identify bloodstains from 15 original teaching diagrams. Beginner questions on drips, pools, flow, transfer, swipe, wipe, cast-off, voids, direction and blood properties, including two short cases. 15 minutes, 150 points, with explanations and optional study clues.';
    quiz.category = 'Bloodstain Pattern Analysis (BPA)';
    quiz.durationMinutes = 15;
    quiz.totalPoints = 150;
    quiz.passingScore = 90;
    quiz.questions = BLOOD_STAIN_QUESTIONS;
  } else if (quiz.id === 'weekly-challenge-forensic-medicine-2026-11-05') {
    quiz.isWeeklyChallenge = quiz.isWeeklyChallenge ?? true;
    quiz.isEnrollmentOpen = quiz.isEnrollmentOpen ?? true;
    quiz.scheduledStartTime = quiz.scheduledStartTime || '2026-11-05T13:30:00.000Z';
    quiz.scheduledEndTime = quiz.scheduledEndTime || '2026-11-05T14:00:00.000Z';
    quiz.durationMinutes = quiz.durationMinutes || 30;
    quiz.totalPoints = 250;
    quiz.passingScore = quiz.passingScore || 150;
    quiz.questions = FORENSIC_MEDICINE_QUESTIONS;
    quiz.enrolledUserIds = Array.isArray(quiz.enrolledUserIds) ? quiz.enrolledUserIds : [];
  } else if (quiz.id === 'weekly-challenge-digital-forensics-2026-12-20') {
    quiz.description =
      'Covers digital evidence acquisition, volatile memory analysis, file system forensics, network packet inspection, incident response, mobile forensics, and cyber law (IT Act 2000 & BSA 2023 Section 63). Free to enter — live on 1 Jan 2027 at 7:00 PM IST.';
    quiz.isWeeklyChallenge = true;
    quiz.isEnrollmentOpen = true;
    quiz.status = 'published';
    quiz.isPaid = false;
    quiz.price = 0;
    delete quiz.upiId;
    delete quiz.payeeName;
    delete quiz.upiQrUrl;
    const durationMins = Number(quiz.durationMinutes) || 35;
    quiz.durationMinutes = durationMins;
    const existingStartMs = toValidMs(quiz.scheduledStartTime);
    const existingEndMs = toValidMs(quiz.scheduledEndTime);
    const jan1CutoffMs = new Date('2027-01-01T00:00:00.000Z').getTime();
    if (!existingStartMs || existingStartMs < jan1CutoffMs) {
      quiz.scheduledStartTime = '2027-01-01T13:30:00.000Z';
      quiz.scheduledEndTime = '2027-01-01T14:05:00.000Z';
    } else if (!existingEndMs || existingEndMs <= existingStartMs || existingEndMs < jan1CutoffMs) {
      quiz.scheduledStartTime = new Date(existingStartMs).toISOString();
      quiz.scheduledEndTime = new Date(existingStartMs + durationMins * 60000).toISOString();
    } else {
      quiz.scheduledStartTime = new Date(existingStartMs).toISOString();
      quiz.scheduledEndTime = new Date(existingEndMs).toISOString();
    }
    quiz.totalPoints = 250;
    quiz.passingScore = quiz.passingScore || 150;
    quiz.questions = DIGITAL_FORENSICS_QUESTIONS;
    quiz.enrolledUserIds = Array.isArray(quiz.enrolledUserIds) ? quiz.enrolledUserIds : [];
  }
  return quiz;
}

// Fetch all Quizzes (Public - only published)
export async function fetchQuizzes(): Promise<Quiz[]> {
  try {
    const all = await fetchAdminQuizzes(false);
    return all.filter(q => q.status !== 'draft');
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, QUIZZES_COLLECTION);
    return SAMPLE_QUIZZES.map(applyQuizOverrides).filter(q => q.status !== 'draft');
  }
}

// Fetch all Quizzes for Admin (includes both drafts and published)
export async function fetchAdminQuizzes(syncOverrides: boolean = true): Promise<Quiz[]> {
  try {
    const qSnap = await getDocs(collection(db, QUIZZES_COLLECTION));
    if (qSnap.empty) {
      // Seed initial sample quizzes if DB is empty
      console.log("Seeding sample quizzes into Firestore...");
      for (const quiz of SAMPLE_QUIZZES) {
        await setDoc(doc(db, QUIZZES_COLLECTION, quiz.id), { ...quiz, status: quiz.status || 'published' });
      }
      return SAMPLE_QUIZZES.map(applyQuizOverrides);
    }
    const quizzes: Quiz[] = [];
    const dbQuizIds = new Set<string>();
    qSnap.forEach((docSnap) => {
      dbQuizIds.add(docSnap.id);
      const rawData = docSnap.data();
      // Always keep the authoritative Firestore document ID after spreading rawData
      const data = { ...rawData, id: docSnap.id } as Quiz;
      if (!data.questions || data.questions.length === 0) {
        const sample = SAMPLE_QUIZZES.find(q => q.id === docSnap.id);
        if (sample?.questions) {
          data.questions = sample.questions;
        }
      }

      // Sync practice mode update to Firestore document if it was previously marked as weekly challenge
      const isPracticeTarget = 
        data.id === 'weekly-challenge-cheiloscopy' ||
        data.id === 'weekly-challenge-1' ||
        data.id === 'weekly-challenge-2' ||
        data.id === 'weekly-challenge-0' ||
        Boolean(
          data.title && (
            data.title.toLowerCase().includes('fingerprint analysis & friction ridge patterns') ||
            data.title.toLowerCase().includes('forensic serology & dna profiling') ||
            data.title.toLowerCase().includes('cheiloscopy & forensic lip print analysis')
          )
        );

      if (syncOverrides && isPracticeTarget && rawData.isWeeklyChallenge === true) {
        updateDoc(doc(db, QUIZZES_COLLECTION, docSnap.id), {
          isWeeklyChallenge: false,
          isEnrollmentOpen: true
        }).catch(e => {
          console.warn("Could not sync practice challenge status to Firestore:", e);
        });
      }

      // Sync Digital Forensics challenge to Jan 1, 2027 7:00 PM IST & Free when admin loads quizzes
      if (syncOverrides && data.id === 'weekly-challenge-digital-forensics-2026-12-20') {
        const rawStartMs = toValidMs(rawData.scheduledStartTime);
        const rawEndMs = toValidMs(rawData.scheduledEndTime);
        const jan1CutoffMs = new Date('2027-01-01T00:00:00.000Z').getTime();
        const durationMins = Number(rawData.durationMinutes) || 35;
        const targetStartIso = !rawStartMs || rawStartMs < jan1CutoffMs
          ? '2027-01-01T13:30:00.000Z'
          : new Date(rawStartMs).toISOString();
        const targetEndIso = !rawStartMs || rawStartMs < jan1CutoffMs
          ? '2027-01-01T14:05:00.000Z'
          : (!rawEndMs || rawEndMs <= rawStartMs || rawEndMs < jan1CutoffMs
              ? new Date(rawStartMs + durationMins * 60000).toISOString()
              : new Date(rawEndMs).toISOString());

        const needsDfSync =
          !rawStartMs ||
          rawStartMs < jan1CutoffMs ||
          !rawEndMs ||
          rawEndMs <= rawStartMs ||
          rawEndMs < jan1CutoffMs ||
          rawData.isWeeklyChallenge !== true ||
          rawData.isEnrollmentOpen === false ||
          rawData.isPaid === true ||
          Number(rawData.price) > 0 ||
          rawData.price === null ||
          typeof rawData.price === 'string' ||
          Boolean(rawData.upiId && String(rawData.upiId).trim().length > 0) ||
          Boolean(rawData.prizes?.first && Number(rawData.prizes.first) > 0) ||
          rawData.status === 'draft';

        if (needsDfSync) {
          updateDoc(doc(db, QUIZZES_COLLECTION, docSnap.id), {
            description:
              'Covers digital evidence acquisition, volatile memory analysis, file system forensics, network packet inspection, incident response, mobile forensics, and cyber law (IT Act 2000 & BSA 2023 Section 63). Free to enter — live on 1 Jan 2027 at 7:00 PM IST.',
            isWeeklyChallenge: true,
            isEnrollmentOpen: true,
            isPaid: false,
            price: 0,
            upiId: '',
            payeeName: '',
            upiQrUrl: '',
            prizes: { first: 0, second: 0, third: 0, currency: '₹' },
            status: 'published',
            scheduledStartTime: targetStartIso,
            scheduledEndTime: targetEndIso,
            durationMinutes: durationMins,
            updatedAt: new Date().toISOString()
          }).catch(e => {
            console.warn("Could not sync Digital Forensics challenge schedule to Firestore:", e);
          });
        }
      }

      quizzes.push(applyQuizOverrides(data));
    });

    // For paid quizzes, sync approved registrations from quizRegistrations into quiz.enrolledUserIds
    try {
      const regRef = collection(db, REGISTRATIONS_COLLECTION);
      const approvedSnap = await getDocs(query(regRef, where('status', '==', 'approved')));
      if (!approvedSnap.empty) {
        const approvedByQuiz = new Map<string, Set<string>>();
        approvedSnap.forEach(d => {
          const rData = d.data();
          if (rData.quizId && rData.userId) {
            if (!approvedByQuiz.has(rData.quizId)) {
              approvedByQuiz.set(rData.quizId, new Set());
            }
            approvedByQuiz.get(rData.quizId)!.add(rData.userId);
          }
        });

        for (const q of quizzes) {
          const approvedUids = approvedByQuiz.get(q.id);
          if (approvedUids && approvedUids.size > 0) {
            const currentEnrolled = new Set(Array.isArray(q.enrolledUserIds) ? q.enrolledUserIds : []);
            let needsUpdate = false;
            approvedUids.forEach(uid => {
              if (!currentEnrolled.has(uid)) {
                currentEnrolled.add(uid);
                needsUpdate = true;
              }
            });

            if (needsUpdate) {
              q.enrolledUserIds = Array.from(currentEnrolled);
              // Persist to Firestore doc so all public users and students see the updated enrollment count
              setDoc(doc(db, QUIZZES_COLLECTION, q.id), {
                enrolledUserIds: q.enrolledUserIds
              }, { merge: true }).catch(e => {
                console.warn(`Could not sync enrolledUserIds to Firestore for quiz ${q.id}:`, e);
              });
            }
          }
        }
      }
    } catch (regErr) {
      // Non-blocking: regular users may not have permission to query all registrations, but admin does
      console.warn("Could not sync approved registrations to quizzes:", regErr);
    }

    // Ensure built-in challenges (like Cheiloscopy) are included if not yet in Firestore
    for (const sample of SAMPLE_QUIZZES) {
      if (!dbQuizIds.has(sample.id)) {
        quizzes.unshift(applyQuizOverrides({ ...sample, status: sample.status || 'published' }));
        // Non-blocking sync to Firestore
        setDoc(doc(db, QUIZZES_COLLECTION, sample.id), { ...sample, status: sample.status || 'published' }).catch(e => {
          console.warn("Could not sync sample quiz to Firestore:", e);
        });
      }
    }

    return quizzes;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, QUIZZES_COLLECTION);
    return SAMPLE_QUIZZES.map(applyQuizOverrides);
  }
}

// Fetch single quiz by ID
export async function fetchQuizById(quizId: string): Promise<Quiz | null> {
  try {
    const docRef = doc(db, QUIZZES_COLLECTION, quizId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data() as Quiz;
      // If questions are missing in Firestore for sample quiz, populate from SAMPLE_QUIZZES
      if (!data.questions || data.questions.length === 0) {
        const sample = SAMPLE_QUIZZES.find(q => q.id === quizId);
        if (sample) {
          data.questions = sample.questions;
        }
      }
      return applyQuizOverrides({ ...data, id: docSnap.id });
    }
    // Fallback to sample array
    const sample = SAMPLE_QUIZZES.find(q => q.id === quizId);
    return sample ? applyQuizOverrides(sample) : null;
  } catch (err) {
    console.warn("Falling back to local sample quiz:", err);
    const sample = SAMPLE_QUIZZES.find(q => q.id === quizId);
    return sample ? applyQuizOverrides(sample) : null;
  }
}

// Enroll user in Weekly Challenge with explicit status & error message (For Free Quizzes only)
export async function enrollInQuizWithFeedback(quizId: string, userId: string): Promise<{ ok: boolean; error?: string }> {
  if (!userId) {
    return { ok: false, error: 'Please sign in first to enroll in this challenge.' };
  }
  if (!quizId) {
    return { ok: false, error: 'Quiz details are missing. Please refresh the page and try again.' };
  }
  try {
    const docRef = doc(db, QUIZZES_COLLECTION, quizId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
      return { ok: false, error: 'This challenge is not yet published in the database. Please try again shortly.' };
    }
    // Always attach the authoritative doc ID before checking isPaidQuiz
    const data = { ...snap.data(), id: snap.id } as Quiz;
    if (!KNOWN_FREE_QUIZ_IDS.has(quizId) && isPaidQuiz(data)) {
      console.warn("Direct enrollment blocked: This is a paid quiz challenge requiring payment approval.");
      return { ok: false, error: 'This challenge requires paid registration approval before enrolling.' };
    }
    await updateDoc(docRef, {
      enrolledUserIds: arrayUnion(userId)
    });
    return { ok: true };
  } catch (err: any) {
    handleFirestoreError(err, OperationType.UPDATE, `${QUIZZES_COLLECTION}/${quizId}`);
    const code = String(err?.code || '').toLowerCase();
    const message = String(err?.message || '').toLowerCase();
    if (code.includes('permission-denied') || message.includes('permission')) {
      return {
        ok: false,
        error: 'Enrollment could not be saved due to a permissions issue. Please try again in a moment or contact support.'
      };
    }
    return {
      ok: false,
      error: 'Could not complete enrollment right now. Please check your connection and try again.'
    };
  }
}

// Backwards-compatible boolean wrapper
export async function enrollInQuiz(quizId: string, userId: string): Promise<boolean> {
  const result = await enrollInQuizWithFeedback(quizId, userId);
  return result.ok;
}

// Submit Quiz Attempt
export async function submitQuizAttempt(attempt: QuizAttempt): Promise<string> {
  const completedAt = attempt.completedAt || new Date().toISOString();
  let isPractice = attempt.isPractice || false;

  // Auto-detect if attempt should be marked as practice
  if (attempt.quizId) {
    try {
      const quiz = await fetchQuizById(attempt.quizId);
      if (quiz) {
        // Allow a 15-minute submission grace window after scheduledEndTime so students who joined
        // inside the live window and finished within their timer are counted as official submissions.
        const endMs = toValidMs(quiz.scheduledEndTime);
        const startMs = toValidMs(quiz.scheduledStartTime);
        const durationMs = (Number(quiz.durationMinutes) || 15) * 60000;
        const effectiveEndMs = endMs > startMs ? endMs : (startMs > 0 ? startMs + durationMs : 0);
        const isPastGraceWindow = effectiveEndMs > 0 ? Date.now() > effectiveEndMs + 15 * 60000 : false;

        if (!quiz.isWeeklyChallenge || isPastGraceWindow) {
          isPractice = true;
        } else {
          // Check if user has a prior live attempt for this weekly challenge
          const userAttempts = await fetchUserQuizAttempts(attempt.userId);
          const hasPriorAttempt = userAttempts.some(a => a.quizId === attempt.quizId && !a.isPractice);
          if (hasPriorAttempt) {
            isPractice = true;
          }
        }
      }
    } catch (e) {
      console.warn("Could not determine practice status for attempt:", e);
    }
  }

  const attemptWithTime: QuizAttempt = { ...attempt, completedAt, isPractice };

  // 1. Save to Local Storage Cache for instant retrieval
  if (attempt.userId) {
    const localKey = `forenclue_quiz_attempts_${attempt.userId}`;
    try {
      const existingRaw = localStorage.getItem(localKey);
      const existing: QuizAttempt[] = existingRaw ? JSON.parse(existingRaw) : [];
      existing.unshift(attemptWithTime);
      localStorage.setItem(localKey, JSON.stringify(existing));
    } catch (e) {
      console.warn("Failed to cache quiz attempt locally:", e);
    }

    // 2. Update user profile document in Firestore with total points and quiz history
    try {
      const userRef = doc(db, 'users', attempt.userId);
      const userDoc = await getDoc(userRef);
      if (userDoc.exists()) {
        const userData = userDoc.data();
        const currentPoints = userData.totalQuizPoints || 0;
        const currentHistory = userData.quizHistory || [];
        const existingQuizScores = userData.quizScores || {};
        const previousBest = existingQuizScores[attempt.quizId]?.bestScore || 0;
        
        await updateDoc(userRef, {
          totalQuizPoints: currentPoints + attempt.score,
          [`quizScores.${attempt.quizId}`]: {
            bestScore: Math.max(previousBest, attempt.score),
            lastScore: attempt.score,
            totalPoints: attempt.totalPoints,
            completedAt
          },
          quizHistory: [
            {
              quizId: attempt.quizId,
              score: attempt.score,
              totalPoints: attempt.totalPoints,
              timeTakenSeconds: attempt.timeTakenSeconds,
              completedAt
            },
            ...currentHistory
          ].slice(0, 50)
        });
      }
    } catch (e) {
      console.warn("Failed to update user profile with quiz points:", e);
    }
  }

  // 3. Save to Firestore attempts collection
  try {
    const docRef = await addDoc(collection(db, ATTEMPTS_COLLECTION), attemptWithTime);

    // Auto-ensure user is in quiz.enrolledUserIds ONLY for free quizzes
    if (attempt.quizId && attempt.userId) {
      try {
        const quizRef = doc(db, QUIZZES_COLLECTION, attempt.quizId);
        const quizSnap = await getDoc(quizRef);
        if (quizSnap.exists()) {
          const quizData = { ...quizSnap.data(), id: quizSnap.id } as Quiz;
          if (KNOWN_FREE_QUIZ_IDS.has(quizSnap.id) || !isPaidQuiz(quizData)) {
            await updateDoc(quizRef, {
              enrolledUserIds: arrayUnion(attempt.userId)
            });
          }
        }
      } catch (e) {
        // Non-blocking if sample quiz
      }
    }

    return docRef.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, ATTEMPTS_COLLECTION);
    return `local_${Date.now()}`;
  }
}

// Fetch all quiz attempts for a specific user
export async function fetchUserQuizAttempts(userId: string): Promise<QuizAttempt[]> {
  if (!userId) return [];

  const localKey = `forenclue_quiz_attempts_${userId}`;
  let localAttempts: QuizAttempt[] = [];
  try {
    const raw = localStorage.getItem(localKey);
    if (raw) localAttempts = JSON.parse(raw);
  } catch (e) {
    console.warn("Failed to parse local quiz attempts", e);
  }

  try {
    const attemptsRef = collection(db, ATTEMPTS_COLLECTION);
    const q = query(attemptsRef, where('userId', '==', userId));
    const snap = await getDocs(q);
    const remoteAttempts: QuizAttempt[] = [];
    snap.forEach((d) => {
      remoteAttempts.push({ id: d.id, ...d.data() } as QuizAttempt);
    });

    const mergedMap = new Map<string, QuizAttempt>();
    remoteAttempts.forEach(a => {
      const key = a.id || `${a.quizId}_${a.completedAt}`;
      mergedMap.set(key, a);
    });
    localAttempts.forEach(a => {
      const key = a.id || `${a.quizId}_${a.completedAt}`;
      if (!mergedMap.has(key)) {
        mergedMap.set(key, a);
      }
    });

    const combined = Array.from(mergedMap.values());
    combined.sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());

    try {
      localStorage.setItem(localKey, JSON.stringify(combined));
    } catch {}

    return combined;
  } catch (err) {
    console.warn("Falling back to local quiz attempts:", err);
    return localAttempts;
  }
}

// Fetch Top 10 Leaderboard for a quiz
export async function fetchLeaderboard(
  quiz: Quiz,
  mode: 'official' | 'practice' = 'official'
): Promise<LeaderboardEntry[]> {
  try {
    const attemptsRef = collection(db, ATTEMPTS_COLLECTION);
    const q = query(
      attemptsRef, 
      where('quizId', '==', quiz.id)
    );
    const snap = await getDocs(q);
    let attempts: QuizAttempt[] = [];
    
    snap.forEach((d) => {
      attempts.push({ id: d.id, ...d.data() } as QuizAttempt);
    });

    const isChallengeQuiz = Boolean(
      quiz.isWeeklyChallenge ||
      quiz.id === '5PkY9duGUxCwriid7i6t' ||
      quiz.title?.toLowerCase().includes('crime sence') ||
      quiz.title?.toLowerCase().includes('crime scene')
    );

    const hasLiveAttempts = attempts.some(a => !a.isPractice);

    // Official Challenge Leaderboard:
    // Strictly isolate live challenge submissions recorded during the official contest window.
    // Practice mode attempts (isPractice === true) are strictly excluded so live competition standings remain authentic.
    if (mode === 'official' && (isChallengeQuiz || hasLiveAttempts)) {
      attempts = attempts.filter(a => a.isPractice !== true);

      // Keep only each user's FIRST (earliest) attempt taken during the live challenge
      const firstAttempts = new Map<string, QuizAttempt>();
      const sortedByTime = [...attempts].sort((a, b) => {
        const tA = a.completedAt ? new Date(a.completedAt).getTime() : 0;
        const tB = b.completedAt ? new Date(b.completedAt).getTime() : 0;
        return tA - tB;
      });

      for (const att of sortedByTime) {
        if (!firstAttempts.has(att.userId)) {
          firstAttempts.set(att.userId, att);
        }
      }
      attempts = Array.from(firstAttempts.values());
    } else if (mode === 'practice') {
      // For practice mode leaderboard, filter for practice attempts
      const practiceAttempts = attempts.filter(a => a.isPractice === true);
      const targetList = practiceAttempts.length > 0 ? practiceAttempts : attempts;
      const bestAttempts = new Map<string, QuizAttempt>();
      for (const att of targetList) {
        const existing = bestAttempts.get(att.userId);
        if (!existing || att.score > existing.score || (att.score === existing.score && att.timeTakenSeconds < existing.timeTakenSeconds)) {
          bestAttempts.set(att.userId, att);
        }
      }
      attempts = Array.from(bestAttempts.values());
    } else {
      // For practice quizzes without live submissions, keep each user's best attempt
      const bestAttempts = new Map<string, QuizAttempt>();
      for (const att of attempts) {
        const existing = bestAttempts.get(att.userId);
        if (!existing || att.score > existing.score || (att.score === existing.score && att.timeTakenSeconds < existing.timeTakenSeconds)) {
          bestAttempts.set(att.userId, att);
        }
      }
      attempts = Array.from(bestAttempts.values());
    }

    // Recalculate score from answers to ensure point accuracy
    const fallbackTotalPoints = quiz.totalPoints || 100;
    attempts = attempts.map(att => {
      let trueScore = 0;
      if (att.answers && quiz.questions && (quiz.id !== 'practice-bpa-1' || quiz.questions.some(q => Object.prototype.hasOwnProperty.call(att.answers, q.id)))) {
        quiz.questions.forEach(q => {
          if (att.answers[q.id] !== undefined && att.answers[q.id] === q.correctAnswerIndex) {
            trueScore += q.points || (quiz.questions && quiz.questions.length ? Math.round(fallbackTotalPoints / quiz.questions.length) : 10);
          }
        });
      } else {
        trueScore = att.score;
      }
      const denom = att.totalPoints || fallbackTotalPoints;
      return {
        ...att,
        totalPoints: denom,
        score: Math.min(trueScore, denom)
      };
    });

    // Sort: score DESC, timeTakenSeconds ASC
    attempts.sort((a, b) => {
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      return a.timeTakenSeconds - b.timeTakenSeconds;
    });

    // Top 10 entries only
    const top10 = attempts.slice(0, 10).map((att, idx) => ({
      ...att,
      rank: idx + 1,
      accuracyPercentage: Math.round((att.score / (att.totalPoints || fallbackTotalPoints)) * 100)
    }));

    return top10;
  } catch (err) {
    console.warn("Using leaderboard fallback/error state:", err);
    return [];
  }
}

// Admin API: Save or Update Quiz
export async function saveQuiz(quiz: Partial<Quiz>): Promise<string> {
  try {
    const isPaid = isPaidQuiz(quiz);
    const { id: quizId, ...quizFields } = quiz;
    const dataToSave: Partial<Quiz> = {
      ...quizFields,
      isPaid,
      price: isPaid ? (Number(quiz.price) > 0 ? Number(quiz.price) : 49) : 0,
      status: quiz.status || 'published'
    };

    // Keep scheduledEndTime aligned with scheduledStartTime + durationMinutes for weekly challenges
    if (dataToSave.isWeeklyChallenge) {
      const startMs = toValidMs(dataToSave.scheduledStartTime);
      const endMs = toValidMs(dataToSave.scheduledEndTime);
      if (startMs > 0 && (!endMs || endMs <= startMs)) {
        const durationMins = Number(dataToSave.durationMinutes) || 15;
        dataToSave.scheduledStartTime = new Date(startMs).toISOString();
        dataToSave.scheduledEndTime = new Date(startMs + durationMins * 60000).toISOString();
      }
    }

    if (quizId) {
      const docRef = doc(db, QUIZZES_COLLECTION, quizId);
      await setDoc(docRef, { ...dataToSave, updatedAt: new Date().toISOString() }, { merge: true });
      return quizId;
    } else {
      const docRef = await addDoc(collection(db, QUIZZES_COLLECTION), {
        ...dataToSave,
        createdAt: new Date().toISOString()
      });
      return docRef.id;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, QUIZZES_COLLECTION);
    throw err;
  }
}

// Admin API: Quick Update Quiz Status (draft <-> published)
export async function updateQuizStatus(quizId: string, status: 'draft' | 'published'): Promise<void> {
  try {
    const docRef = doc(db, QUIZZES_COLLECTION, quizId);
    await updateDoc(docRef, {
      status,
      updatedAt: new Date().toISOString()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${QUIZZES_COLLECTION}/${quizId}`);
    throw err;
  }
}

// Admin API: Delete Quiz
export async function deleteQuiz(quizId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, QUIZZES_COLLECTION, quizId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${QUIZZES_COLLECTION}/${quizId}`);
  }
}

// Submit Paid Quiz Registration with 12-digit UTR
export async function submitQuizRegistration(registration: Omit<QuizRegistration, 'id' | 'createdAt' | 'status'>): Promise<string> {
  try {
    // 1. Sanitize & Validate UTR
    const rawUtr = registration.utrNumber || '';
    const utrTrimmed = rawUtr.trim().replace(/\s+/g, '').toUpperCase();
    if (!utrTrimmed || utrTrimmed.length < 6) {
      throw new Error('Please provide a valid UTR / transaction reference number (typically 12 digits).');
    }

    if (!registration.userId) {
      throw new Error('User authentication required to submit registration.');
    }

    if (!registration.quizId) {
      throw new Error('Target challenge identifier is missing.');
    }

    // Deterministic registration Document ID: userId_quizId
    const deterministicId = `${registration.userId}_${registration.quizId}`;
    const regDocRef = doc(db, REGISTRATIONS_COLLECTION, deterministicId);

    // Check if deterministic document already exists
    try {
      const existingSnap = await getDoc(regDocRef);
      if (existingSnap.exists()) {
        const existingData = existingSnap.data() as QuizRegistration;
        if (existingData.status === 'approved') {
          throw new Error('Your registration for this challenge has already been approved!');
        }
      }
    } catch (checkErr: any) {
      if (checkErr.message?.includes('already been approved')) {
        throw checkErr;
      }
      // Non-blocking notice if pre-check read was skipped
      console.warn("Notice: Pre-check read for registration skipped:", checkErr?.code || checkErr?.message || checkErr);
    }

    const payload: Omit<QuizRegistration, 'id'> = {
      quizId: registration.quizId,
      quizTitle: registration.quizTitle || 'Quiz Challenge',
      userId: registration.userId,
      userName: (registration.userName || 'Candidate').trim(),
      userEmail: (registration.userEmail || '').trim(),
      utrNumber: utrTrimmed,
      senderName: (registration.senderName || registration.userName || 'Candidate').trim(),
      amount: Number(registration.amount) || 0,
      status: 'pending',
      createdAt: new Date().toISOString(),
      rejectReason: ''
    };

    // Save with deterministic doc ID
    await setDoc(regDocRef, payload, { merge: true });

    // Also check for any legacy random-ID documents for this user & quiz to keep state in sync
    try {
      const legacyQuery = query(
        collection(db, REGISTRATIONS_COLLECTION),
        where('userId', '==', registration.userId),
        where('quizId', '==', registration.quizId)
      );
      const legacySnap = await getDocs(legacyQuery);
      for (const legacyDoc of legacySnap.docs) {
        if (legacyDoc.id !== deterministicId) {
          await updateDoc(doc(db, REGISTRATIONS_COLLECTION, legacyDoc.id), {
            ...payload
          }).catch(() => {});
        }
      }
    } catch {
      // Non-blocking legacy cleanup
    }

    return deterministicId;
  } catch (err: any) {
    if (err?.code === 'permission-denied' || err?.message?.includes('Missing or insufficient permissions')) {
      console.warn('Registration submission notice: permission rejected by rules engine for user', registration?.userId);
      throw new Error('Registration could not be verified by security rules. Please check your network and log in again.');
    }
    console.warn('Notice: Error submitting quiz registration:', err?.message || err);
    throw err;
  }
}

// Fetch user registration for a quiz
export async function getUserQuizRegistration(quizId: string, userId: string): Promise<QuizRegistration | null> {
  if (!quizId || !userId) return null;
  try {
    // 1. Direct deterministic document lookup (instant 1-doc read, 0 query overhead)
    const deterministicId = `${userId}_${quizId}`;
    const directDocRef = doc(db, REGISTRATIONS_COLLECTION, deterministicId);
    const directSnap = await getDoc(directDocRef);

    if (directSnap.exists()) {
      return { id: directSnap.id, ...directSnap.data() } as QuizRegistration;
    }

    // 2. Fallback query for legacy auto-generated document IDs
    const q = query(
      collection(db, REGISTRATIONS_COLLECTION),
      where('userId', '==', userId),
      where('quizId', '==', quizId)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;

    // Prefer approved status if multiple legacy records exist
    let bestDoc = snap.docs[0];
    for (const d of snap.docs) {
      const data = d.data() as QuizRegistration;
      if (data.status === 'approved') {
        bestDoc = d;
        break;
      }
    }

    return { id: bestDoc.id, ...bestDoc.data() } as QuizRegistration;
  } catch (err) {
    console.warn('Could not fetch user quiz registration:', err);
    return null;
  }
}

// Fetch all registrations (Admin)
export async function fetchQuizRegistrations(quizId?: string): Promise<QuizRegistration[]> {
  try {
    const regRef = collection(db, REGISTRATIONS_COLLECTION);
    let q = query(regRef);
    if (quizId) {
      q = query(regRef, where('quizId', '==', quizId));
    }
    const snap = await getDocs(q);
    const list: QuizRegistration[] = [];
    snap.forEach(docSnap => {
      list.push({ id: docSnap.id, ...docSnap.data() } as QuizRegistration);
    });
    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return list;
  } catch (err) {
    console.warn('Could not fetch quiz registrations:', err);
    return [];
  }
}

// Admin: Approve Registration (Adds candidate to quiz.enrolledUserIds)
export async function approveQuizRegistration(registrationId: string, quizId: string, userId: string, reviewerName: string = 'Admin'): Promise<void> {
  try {
    // 1. Mark registration approved
    const regRef = doc(db, REGISTRATIONS_COLLECTION, registrationId);
    await updateDoc(regRef, {
      status: 'approved',
      reviewedAt: new Date().toISOString(),
      reviewedBy: reviewerName
    });

    // 2. Add user to quiz enrolledUserIds in Firestore (using setDoc with merge to ensure doc exists)
    const quizRef = doc(db, QUIZZES_COLLECTION, quizId);
    await setDoc(quizRef, {
      enrolledUserIds: arrayUnion(userId)
    }, { merge: true });
  } catch (err: any) {
    handleFirestoreError(err, OperationType.UPDATE, `${REGISTRATIONS_COLLECTION}/${registrationId}`);
    throw err;
  }
}

// Admin: Reject Registration
export async function rejectQuizRegistration(registrationId: string, reason: string = 'UTR verification failed', reviewerName: string = 'Admin', quizId?: string, userId?: string): Promise<void> {
  try {
    const regRef = doc(db, REGISTRATIONS_COLLECTION, registrationId);
    await updateDoc(regRef, {
      status: 'rejected',
      rejectReason: reason,
      reviewedAt: new Date().toISOString(),
      reviewedBy: reviewerName
    });

    if (quizId && userId) {
      const quizRef = doc(db, QUIZZES_COLLECTION, quizId);
      await setDoc(quizRef, {
        enrolledUserIds: arrayRemove(userId)
      }, { merge: true }).catch(e => console.warn("Could not remove rejected user from enrolledUserIds:", e));
    }
  } catch (err: any) {
    handleFirestoreError(err, OperationType.UPDATE, `${REGISTRATIONS_COLLECTION}/${registrationId}`);
    throw err;
  }
}

// Admin: Synchronize all approved registrations to the quiz enrolledUserIds in Firestore
export async function syncApprovedRegistrations(quizId?: string): Promise<number> {
  try {
    const regRef = collection(db, REGISTRATIONS_COLLECTION);
    const q = quizId 
      ? query(regRef, where('quizId', '==', quizId), where('status', '==', 'approved'))
      : query(regRef, where('status', '==', 'approved'));
    
    const snap = await getDocs(q);
    if (snap.empty) return 0;

    const approvedByQuiz = new Map<string, Set<string>>();
    snap.forEach(d => {
      const data = d.data();
      if (data.quizId && data.userId) {
        if (!approvedByQuiz.has(data.quizId)) {
          approvedByQuiz.set(data.quizId, new Set());
        }
        approvedByQuiz.get(data.quizId)!.add(data.userId);
      }
    });

    let totalSynced = 0;
    for (const [targetQuizId, userIds] of approvedByQuiz.entries()) {
      const quizRef = doc(db, QUIZZES_COLLECTION, targetQuizId);
      const qSnap = await getDoc(quizRef);
      const existing = qSnap.exists() ? qSnap.data() : {};
      const currentEnrolled = new Set<string>(Array.isArray(existing.enrolledUserIds) ? existing.enrolledUserIds : []);
      let hasNew = false;
      userIds.forEach(uid => {
        if (!currentEnrolled.has(uid)) {
          currentEnrolled.add(uid);
          hasNew = true;
        }
      });
      if (hasNew) {
        await setDoc(quizRef, {
          enrolledUserIds: Array.from(currentEnrolled)
        }, { merge: true });
        totalSynced += userIds.size;
      }
    }
    return totalSynced;
  } catch (e) {
    console.warn("Could not sync approved registrations:", e);
    return 0;
  }
}

// Admin API: Unenroll a user from a quiz
export async function unenrollUserFromQuiz(quizId: string, userId: string): Promise<boolean> {
  try {
    const quizRef = doc(db, QUIZZES_COLLECTION, quizId);
    await updateDoc(quizRef, {
      enrolledUserIds: arrayRemove(userId)
    });
    return true;
  } catch (err) {
    console.error("Error unenrolling user:", err);
    return false;
  }
}

// Admin API: Reset / Clear all enrolled users from a quiz (Sets enrolledUserIds to empty)
export async function resetAllQuizEnrollments(quizId: string): Promise<boolean> {
  try {
    const quizRef = doc(db, QUIZZES_COLLECTION, quizId);
    await updateDoc(quizRef, {
      enrolledUserIds: []
    });
    return true;
  } catch (err) {
    console.error("Error resetting all quiz enrollments:", err);
    return false;
  }
}

// Admin API: Fetch all enrolled participants for a published quiz or quiz challenge
export async function fetchEnrolledParticipantsForQuiz(quiz: Quiz): Promise<EnrolledParticipant[]> {
  try {
    const quizId = quiz.id;

    // 1. Fetch Registrations for this quiz (paid challenges, UTR submissions)
    let registrations: QuizRegistration[] = [];
    try {
      const regRef = collection(db, REGISTRATIONS_COLLECTION);
      const regSnap = await getDocs(query(regRef, where('quizId', '==', quizId)));
      regSnap.forEach(d => {
        registrations.push({ id: d.id, ...d.data() } as QuizRegistration);
      });

      // Also query by title if quiz.title exists to catch any legacy submissions
      if (quiz.title) {
        try {
          const titleSnap = await getDocs(query(regRef, where('quizTitle', '==', quiz.title)));
          titleSnap.forEach(d => {
            if (!registrations.some(r => r.id === d.id)) {
              registrations.push({ id: d.id, ...d.data() } as QuizRegistration);
            }
          });
        } catch {
          // ignore
        }
      }
    } catch (e) {
      console.warn("Could not fetch quiz registrations:", e);
    }

    // 2. Fetch Attempts for this quiz (candidate scores, times, completions)
    let attempts: QuizAttempt[] = [];
    try {
      const attemptsRef = collection(db, ATTEMPTS_COLLECTION);
      const attSnap = await getDocs(query(attemptsRef, where('quizId', '==', quizId)));
      attSnap.forEach(d => {
        attempts.push({ id: d.id, ...d.data() } as QuizAttempt);
      });
    } catch (e) {
      console.warn("Could not fetch quiz attempts:", e);
    }

    // Map registrations by userId
    const regByUserId = new Map<string, QuizRegistration>();
    registrations.forEach(r => {
      const existing = regByUserId.get(r.userId);
      if (!existing || (r.status === 'approved' && existing.status !== 'approved') || new Date(r.createdAt).getTime() > new Date(existing.createdAt).getTime()) {
        regByUserId.set(r.userId, r);
      }
    });

    // Map best attempts by userId
    const attemptByUserId = new Map<string, QuizAttempt>();
    attempts.forEach(a => {
      const existing = attemptByUserId.get(a.userId);
      if (!existing || a.score > existing.score || (a.score === existing.score && a.timeTakenSeconds < existing.timeTakenSeconds)) {
        attemptByUserId.set(a.userId, a);
      }
    });

    // Gather all candidate IDs from enrolledUserIds, registrations, and attempts
    const allUserIds = new Set<string>();
    (quiz.enrolledUserIds || []).forEach(uid => {
      if (uid) allUserIds.add(uid);
    });
    registrations.forEach(r => {
      if (r.userId) allUserIds.add(r.userId);
    });
    attempts.forEach(a => {
      if (a.userId) allUserIds.add(a.userId);
    });

    if (allUserIds.size === 0) {
      return [];
    }

    // Fetch user profiles for all candidate IDs
    const userDocPromises = Array.from(allUserIds).map(async (uid) => {
      let profile: any = null;
      try {
        const uSnap = await getDoc(doc(db, 'users', uid));
        if (uSnap.exists()) {
          profile = uSnap.data();
        }
      } catch (e) {
        // user document may not exist or offline
      }

      const reg = regByUserId.get(uid);
      const att = attemptByUserId.get(uid);

      const name = profile?.displayName || profile?.name || att?.userName || reg?.userName || reg?.senderName || 'Candidate';
      const email = profile?.email || att?.userEmail || reg?.userEmail || (uid.includes('@') ? uid : 'N/A');
      const photo = profile?.photoURL || profile?.avatar || att?.userPhoto || '';
      const college = profile?.college || profile?.university || 'Forensic Science Aspirant';

      const isPaid = isPaidQuiz(quiz) || registrations.length > 0 || Boolean(reg);
      let regStatus: 'approved' | 'pending' | 'rejected' | 'direct';
      if (isPaid) {
        if (reg?.status === 'approved') {
          regStatus = 'approved';
        } else if (reg?.status === 'rejected') {
          regStatus = 'rejected';
        } else {
          // If UTR is pending, or user has enrolled without an approved UTR record
          regStatus = 'pending';
        }
      } else {
        regStatus = 'approved';
      }
      const enrolledAt = reg?.createdAt || att?.completedAt || profile?.createdAt || quiz.createdAt || new Date().toISOString();

      const participant: EnrolledParticipant = {
        userId: uid,
        userName: name,
        userEmail: email,
        userPhoto: photo,
        college: college,
        enrolledAt: enrolledAt,
        enrollmentType: isPaid ? 'paid' : 'free',
        registrationStatus: regStatus,
        utrNumber: reg?.utrNumber || '',
        amountPaid: reg?.amount || (isPaid && reg?.status === 'approved' ? (quiz.price || 49) : 0),
        hasAttempted: Boolean(att),
        score: att?.score,
        totalPoints: att?.totalPoints || quiz.totalPoints,
        timeTakenSeconds: att?.timeTakenSeconds,
        completedAt: att?.completedAt,
        isPractice: att?.isPractice,
        accuracyPercentage: att ? Math.round((att.score / (att.totalPoints || quiz.totalPoints || 100)) * 100) : undefined
      };

      return participant;
    });

    const participants = await Promise.all(userDocPromises);

    // Sort: Attempted candidates first (by score DESC), then by enrollment time DESC
    participants.sort((a, b) => {
      if (a.hasAttempted && !b.hasAttempted) return -1;
      if (!a.hasAttempted && b.hasAttempted) return 1;
      if (a.hasAttempted && b.hasAttempted) {
        if ((b.score ?? 0) !== (a.score ?? 0)) return (b.score ?? 0) - (a.score ?? 0);
        return (a.timeTakenSeconds ?? 0) - (b.timeTakenSeconds ?? 0);
      }
      return new Date(b.enrolledAt || 0).getTime() - new Date(a.enrolledAt || 0).getTime();
    });

    return participants;
  } catch (err) {
    console.error("Error fetching enrolled participants:", err);
    return [];
  }
}


