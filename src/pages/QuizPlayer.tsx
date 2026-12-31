import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link, useLocation } from 'react-router-dom';
import { Quiz, QuizQuestion, QuizAttempt, QuizRegistration } from '@/types/quiz';
import { fetchQuizById, submitQuizAttempt, enrollInQuizWithFeedback, getUserQuizRegistration, isPaidQuiz, isWeeklyChallengeExpired } from '@/services/quizService';
import { useAuth } from '@/contexts/AuthContext';
import { db } from '@/lib/firebase';
import { doc, onSnapshot } from 'firebase/firestore';
import { 
  Clock, CheckCircle2, AlertTriangle, ArrowRight, ArrowLeft, 
  Trophy, ShieldCheck, HelpCircle, Lock, RefreshCw, Sparkles,
  Bookmark, LayoutGrid, RotateCcw,
  X, Check, Calendar, Maximize2, Lightbulb,
  CreditCard, AlertCircle, Copy, Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';
import { SEO } from '@/components/layout/SEO';
import { SEOManager } from '@/components/layout/SEOManager';
import { ConfettiAnimation } from '@/components/quiz/ConfettiAnimation';
import { PaidChallengeRegistrationModal } from '@/components/quiz/PaidChallengeRegistrationModal';
import { QuizWatermarkedImage } from '@/components/quiz/QuizWatermarkedImage';

export default function QuizPlayer() {
  const { quizId } = useParams<{ quizId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loading: authLoading, isAdmin, isQuizOnlyAdmin } = useAuth();
  const isStaffAdmin = Boolean(isAdmin || isQuizOnlyAdmin);

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkingUtr, setCheckingUtr] = useState(true);
  const [isRefreshingUtr, setIsRefreshingUtr] = useState(false);
  const [isEnrollingFree, setIsEnrollingFree] = useState(false);
  const [freeEnrollError, setFreeEnrollError] = useState<string | null>(null);
  const [copiedUtr, setCopiedUtr] = useState(false);
  const [adminPreviewMode, setAdminPreviewMode] = useState(() => (
    new URLSearchParams(location.search).get('adminPreview') === '1'
  ));
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<string, number>>({});
  
  const MAX_CLUES_PER_ATTEMPT = 3;

  // Power User & Assessment Features
  const [flaggedQuestions, setFlaggedQuestions] = useState<Record<string, boolean>>({});
  const [unlockedHints, setUnlockedHints] = useState<Record<string, boolean>>({});
  const [showHint, setShowHint] = useState<Record<string, boolean>>({});
  const [showQuestionsGrid, setShowQuestionsGrid] = useState(false);
  const [slideDirection, setSlideDirection] = useState<'left' | 'right'>('right');
  const [reviewFilter, setReviewFilter] = useState<'all' | 'incorrect' | 'flagged'>('all');
  const [fullscreenImage, setFullscreenImage] = useState<{ src: string; caption?: string } | null>(null);

  // Timer & Session state
  const [timeRemainingSec, setTimeRemainingSec] = useState<number>(0);
  const [quizStartedAt, setQuizStartedAt] = useState<number | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // Anti-cheat & Exit Warning state
  const [tabSwitchWarnings, setTabSwitchWarnings] = useState(0);
  const [showCheatWarningModal, setShowCheatWarningModal] = useState(false);
  const [showExitWarningModal, setShowExitWarningModal] = useState(false);
  const [showClipboardNotice, setShowClipboardNotice] = useState(false);

  // Paid Challenge Registration State
  const [userRegistration, setUserRegistration] = useState<QuizRegistration | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  // Result state
  const [finalScore, setFinalScore] = useState(0);
  const [timeTakenSec, setTimeTakenSec] = useState(0);

  const [saveFailedWarning, setSaveFailedWarning] = useState(false);

  // Live clock state for upcoming scheduled quiz countdown
  const [nowMs, setNowMs] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const submitQuizRef = useRef<() => Promise<void>>(async () => {});
  const hasSubmittedRef = useRef(false);
  const tabWarningsRef = useRef(0);
  const lastViolationMsRef = useRef(0);

  // Verify UTR approval status against Firestore
  const verifyUtrStatus = useCallback(async (qId: string, uId: string, showSpinner = false) => {
    if (showSpinner) setIsRefreshingUtr(true);
    try {
      const reg = await getUserQuizRegistration(qId, uId);
      setUserRegistration(reg);
      return reg;
    } catch (e) {
      console.warn("Could not verify UTR approval status against Firestore:", e);
      return null;
    } finally {
      if (showSpinner) {
        setTimeout(() => setIsRefreshingUtr(false), 500);
      }
    }
  }, []);

  const loadQuiz = async (id: string) => {
    setLoading(true);
    setCheckingUtr(true);
    try {
      const data = await fetchQuizById(id);
      setQuiz(data);
      if (data) {
        let currentReg: QuizRegistration | null = null;
        const isPaid = isPaidQuiz(data);
        if (isPaid && user?.uid) {
          try {
            currentReg = await verifyUtrStatus(data.id, user.uid);
          } catch (e) {
            console.warn("Could not check registration in Firestore:", e);
          }
        } else {
          setUserRegistration(null);
        }

        // STRICT UTR APPROVAL:
        // Paid challenges REQUIRE admin UTR approval in Firestore (currentReg?.status === 'approved')!
        const isUserEnrolled = Boolean(
          user && (isPaid 
            ? (currentReg?.status === 'approved')
            : (data.enrolledUserIds && data.enrolledUserIds.includes(user.uid)))
        );

        const totalSec = (data.durationMinutes || 10) * 60;
        setTimeRemainingSec(totalSec);

        // Only start quiz timer if not blocked by payment enrollment or upcoming schedule
        const isUpcoming = Boolean(
          data.isWeeklyChallenge &&
          data.scheduledStartTime &&
          Date.now() < new Date(data.scheduledStartTime).getTime()
        );

        const hasAdminPreviewQuery = isStaffAdmin && new URLSearchParams(location.search).get('adminPreview') === '1';
        if (hasAdminPreviewQuery) {
          setAdminPreviewMode(true);
        }

        if (((!isPaid || isUserEnrolled) && !isUpcoming) || hasAdminPreviewQuery) {
          setQuizStartedAt(Date.now());
        }
      }
    } finally {
      setLoading(false);
      setCheckingUtr(false);
    }
  };

  useEffect(() => {
    if (quizId && !authLoading) {
      loadQuiz(quizId);
    }
  }, [quizId, user?.uid, authLoading]);

  // Real-time Firestore listener & background sync for UTR approval status
  useEffect(() => {
    if (!quiz?.id || !user?.uid) return;
    const isPaid = isPaidQuiz(quiz);
    if (!isPaid) return;

    // Listen to deterministic registration doc in Firestore
    const deterministicId = `${user.uid}_${quiz.id}`;
    const docRef = doc(db, 'quizRegistrations', deterministicId);

    const unsubscribe = onSnapshot(docRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = { id: docSnap.id, ...docSnap.data() } as QuizRegistration;
        setUserRegistration(data);
      }
    }, (err) => {
      console.warn("Quiet notice: onSnapshot registration listener:", err);
    });

    // Also poll every 4s to catch legacy auto-generated Firestore document IDs
    const poller = setInterval(async () => {
      try {
        const reg = await getUserQuizRegistration(quiz.id, user.uid);
        if (reg && reg.status !== userRegistration?.status) {
          setUserRegistration(reg);
        }
      } catch {
        // quiet background check
      }
    }, 4000);

    return () => {
      unsubscribe();
      clearInterval(poller);
    };
  }, [quiz?.id, user?.uid, userRegistration?.status]);

  useEffect(() => {
    if (isStaffAdmin && new URLSearchParams(location.search).get('adminPreview') === '1') {
      setAdminPreviewMode(true);
    }
  }, [isStaffAdmin, location.search]);

  // Auto-start quiz attempt timer when countdown reaches 00:00:00 (quiz goes live) for approved candidates or admin preview
  useEffect(() => {
    if (!quiz || isSubmitted || quizStartedAt || checkingUtr) return;
    const hasAdminBypass = isStaffAdmin && adminPreviewMode;
    const startMs = quiz.scheduledStartTime ? new Date(quiz.scheduledStartTime).getTime() : 0;
    if (quiz.isWeeklyChallenge && startMs && nowMs < startMs && !hasAdminBypass) return; // Still upcoming

    const isPaid = isPaidQuiz(quiz) || Boolean(userRegistration);
    const isUtrApproved = Boolean(userRegistration && userRegistration.status === 'approved');
    const canAttempt = Boolean(
      user && (isPaid 
        ? isUtrApproved 
        : (quiz.enrolledUserIds && quiz.enrolledUserIds.includes(user.uid)))
    );

    if (!isPaid || canAttempt || hasAdminBypass) {
      setQuizStartedAt(Date.now());
      if (timeRemainingSec === 0) {
        setTimeRemainingSec((quiz.durationMinutes || 10) * 60);
      }
    }
  }, [quiz, isSubmitted, quizStartedAt, nowMs, userRegistration, user, checkingUtr, adminPreviewMode, isStaffAdmin]);

  // Timer Countdown Effect
  useEffect(() => {
    if (!quiz || isSubmitted || !quizStartedAt) return;

    timerRef.current = setInterval(() => {
      setTimeRemainingSec((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [quiz, isSubmitted, quizStartedAt]);

  // Anti-Cheat: Tab/Window switching detection & Clipboard protection (No copy, cut, paste)
  useEffect(() => {
    if (!quiz || isSubmitted || !quizStartedAt || !user) return;
    if (isStaffAdmin && adminPreviewMode) return;
    
    if (quiz.isWeeklyChallenge && quiz.scheduledStartTime) {
      const now = new Date().getTime();
      const start = new Date(quiz.scheduledStartTime).getTime();
      if (now < start) return;
    }

    const shouldEnforceTabSwitch = quiz.enableTabSwitchDetection ?? (quiz.isWeeklyChallenge || isPaidQuiz(quiz) || false);

    const handleViolation = () => {
      if (!shouldEnforceTabSwitch || hasSubmittedRef.current) return;
      // Debounce blur + visibilitychange firing together on a single tab switch
      const now = Date.now();
      if (now - lastViolationMsRef.current < 800) return;
      lastViolationMsRef.current = now;

      tabWarningsRef.current += 1;
      const newWarnings = tabWarningsRef.current;
      setTabSwitchWarnings(newWarnings);
      if (newWarnings >= 3) {
        void submitQuizRef.current();
      } else {
        setShowCheatWarningModal(true);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        handleViolation();
      }
    };

    const handleWindowBlur = () => {
      handleViolation();
    };

    // Block Copy, Cut, Paste, Right Click, and Keyboard Shortcuts
    const handleClipboardEvent = (e: Event) => {
      e.preventDefault();
      setShowClipboardNotice(true);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const isCmdOrCtrl = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();

      // Block Ctrl+C, Ctrl+X, Ctrl+V, Ctrl+A, Ctrl+U, Ctrl+P, F12
      if (
        (isCmdOrCtrl && ['c', 'x', 'v', 'a', 'u', 'p'].includes(key)) ||
        key === 'f12'
      ) {
        e.preventDefault();
        e.stopPropagation();
        setShowClipboardNotice(true);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);
    document.addEventListener("copy", handleClipboardEvent);
    document.addEventListener("cut", handleClipboardEvent);
    document.addEventListener("paste", handleClipboardEvent);
    document.addEventListener("contextmenu", handleClipboardEvent);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
      document.removeEventListener("copy", handleClipboardEvent);
      document.removeEventListener("cut", handleClipboardEvent);
      document.removeEventListener("paste", handleClipboardEvent);
      document.removeEventListener("contextmenu", handleClipboardEvent);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [quiz, isSubmitted, quizStartedAt, user, isStaffAdmin, adminPreviewMode]);

  // Auto-hide clipboard notification notice after 3 seconds
  useEffect(() => {
    if (showClipboardNotice) {
      const timer = setTimeout(() => {
        setShowClipboardNotice(false);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [showClipboardNotice]);

  // Back Button Navigation & Unload Guard
  useEffect(() => {
    if (!quiz || isSubmitted || !quizStartedAt || !user) return;
    if (isStaffAdmin && adminPreviewMode) return;

    // Push state so back button triggers popstate
    window.history.pushState({ quizActive: true }, '', window.location.href);

    const handlePopState = (e: PopStateEvent) => {
      // Re-push state to prevent leaving immediately
      window.history.pushState({ quizActive: true }, '', window.location.href);
      setShowExitWarningModal(true);
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
      return '';
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [quiz, isSubmitted, quizStartedAt, user, isStaffAdmin, adminPreviewMode]);

  const clueStorageKey = quiz?.id && user?.uid ? `forenclue_clues_v1_${quiz.id}_${user.uid}` : null;
  const cluesUsedCount = Object.values(unlockedHints).filter(Boolean).length;
  const cluesRemaining = Math.max(0, MAX_CLUES_PER_ATTEMPT - cluesUsedCount);

  useEffect(() => {
    if (!clueStorageKey) return;
    try {
      const saved = sessionStorage.getItem(clueStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          setUnlockedHints(parsed);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, [clueStorageKey]);

  const resetQuizSession = useCallback(() => {
    hasSubmittedRef.current = false;
    tabWarningsRef.current = 0;
    lastViolationMsRef.current = 0;
    setSaveFailedWarning(false);
    setTabSwitchWarnings(0);
    setIsSubmitted(false);
    setUserAnswers({});
    setFlaggedQuestions({});
    setUnlockedHints({});
    setShowHint({});
    if (clueStorageKey) {
      try {
        sessionStorage.removeItem(clueStorageKey);
      } catch {
        // Ignore storage errors
      }
    }
    setCurrentQuestionIdx(0);
    setTimeRemainingSec((quiz?.durationMinutes || 10) * 60);
    setQuizStartedAt(Date.now());
  }, [clueStorageKey, quiz?.durationMinutes]);

  const handleSelectOption = (questionId: string, optionIdx: number) => {
    if (isSubmitted) return;
    setUserAnswers(prev => ({
      ...prev,
      [questionId]: optionIdx
    }));
  };

  const handleClearOption = (questionId: string) => {
    if (isSubmitted) return;
    setUserAnswers(prev => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
  };

  const toggleFlagQuestion = (questionId: string) => {
    setFlaggedQuestions(prev => ({
      ...prev,
      [questionId]: !prev[questionId]
    }));
  };

  const toggleHint = (questionId: string) => {
    if (unlockedHints[questionId]) {
      setShowHint(prev => ({
        ...prev,
        [questionId]: !prev[questionId]
      }));
      return;
    }

    if (cluesRemaining <= 0) return;

    setUnlockedHints(prev => {
      const next = { ...prev, [questionId]: true };
      if (clueStorageKey) {
        try {
          sessionStorage.setItem(clueStorageKey, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
      }
      return next;
    });
    setShowHint(prev => ({
      ...prev,
      [questionId]: true
    }));
  };

  const handlePrevQuestion = useCallback(() => {
    if (currentQuestionIdx > 0) {
      setSlideDirection('left');
      setCurrentQuestionIdx(prev => prev - 1);
    }
  }, [currentQuestionIdx]);

  const handleNextQuestion = useCallback(() => {
    if (quiz && currentQuestionIdx < quiz.questions.length - 1) {
      setSlideDirection('right');
      setCurrentQuestionIdx(prev => prev + 1);
    }
  }, [quiz, currentQuestionIdx]);

  useEffect(() => {
    if (!quiz || isSubmitted || !quizStartedAt || !user) return;
    if (showConfirmModal || showExitWarningModal || showCheatWarningModal || fullscreenImage) return;

    const current = quiz.questions[currentQuestionIdx];
    if (!current) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      const key = e.key.toLowerCase();
      if (key === 'arrowleft') {
        e.preventDefault();
        handlePrevQuestion();
      } else if (key === 'arrowright') {
        e.preventDefault();
        handleNextQuestion();
      } else if (key === 'f') {
        e.preventDefault();
        toggleFlagQuestion(current.id);
      } else if (['1', '2', '3', '4', 'a', 'b', 'c', 'd'].includes(key)) {
        const optionMap: Record<string, number> = {
          '1': 0, a: 0,
          '2': 1, b: 1,
          '3': 2, c: 2,
          '4': 3, d: 3,
        };
        const idx = optionMap[key];
        if (idx !== undefined && idx < current.options.length) {
          e.preventDefault();
          handleSelectOption(current.id, idx);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    quiz,
    isSubmitted,
    quizStartedAt,
    user,
    currentQuestionIdx,
    showConfirmModal,
    showExitWarningModal,
    showCheatWarningModal,
    fullscreenImage,
    handlePrevQuestion,
    handleNextQuestion,
  ]);

  const calculateResults = () => {
    if (!quiz) return { score: 0, timeTaken: 0, correctCount: 0 };
    let score = 0;
    let correctCount = 0;

    quiz.questions.forEach((q) => {
      const selected = userAnswers[q.id];
      if (selected !== undefined && selected === q.correctAnswerIndex) {
        score += q.points || 10;
        correctCount += 1;
      }
    });

    const now = Date.now();
    const rawElapsedSec = quizStartedAt ? Math.round((now - quizStartedAt) / 1000) : 0;
    const maxSec = (quiz.durationMinutes || 35) * 60;
    const elapsedSec = Math.max(0, Math.min(rawElapsedSec, maxSec));
    return { score, timeTaken: elapsedSec, correctCount };
  };

  const handleAutoSubmit = async () => {
    await submitQuizRef.current();
  };

  const handleSubmitQuiz = async () => {
    if (!quiz || !user || isSubmitted || hasSubmittedRef.current) return;
    hasSubmittedRef.current = true;
    setSubmitting(true);
    setSaveFailedWarning(false);
    setShowConfirmModal(false);

    const { score, timeTaken } = calculateResults();
    setFinalScore(score);
    setTimeTakenSec(timeTaken);

    const isPreLaunchAdminPreview = Boolean(
      isStaffAdmin && (
        adminPreviewMode ||
        (quiz.isWeeklyChallenge && quiz.scheduledStartTime && Date.now() < new Date(quiz.scheduledStartTime).getTime())
      )
    );

    if (!isPreLaunchAdminPreview) {
      const attemptPayload: QuizAttempt = {
        quizId: quiz.id,
        userId: user.uid,
        userName: user.displayName || user.email?.split('@')[0] || 'Student',
        userEmail: user.email || '',
        userPhoto: user.photoURL || '',
        score,
        totalPoints: quiz.totalPoints || 100,
        timeTakenSeconds: timeTaken,
        completedAt: new Date().toISOString(),
        answers: userAnswers
      };

      try {
        const savedId = await submitQuizAttempt(attemptPayload);
        if (!savedId || savedId.startsWith('local_')) {
          setSaveFailedWarning(true);
        }
      } catch (err) {
        console.error("Attempt submission error:", err);
        setSaveFailedWarning(true);
      }
    }

    if (clueStorageKey) {
      try {
        sessionStorage.removeItem(clueStorageKey);
      } catch {
        // Ignore storage errors
      }
    }

    setIsSubmitted(true);
    setSubmitting(false);
  };

  // Always keep submitQuizRef pointing to the latest closure so timer/auto-submit never grades stale answers
  useEffect(() => {
    submitQuizRef.current = handleSubmitQuiz;
  });

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  if (loading || authLoading || (quiz && isPaidQuiz(quiz) && checkingUtr)) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center text-text-muted space-y-4 p-4">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-lg shadow-amber-500/10">
          <RefreshCw size={28} className="animate-spin text-amber-400" />
        </div>
        <div className="text-center space-y-1">
          <p className="text-sm font-bold text-white uppercase tracking-wider">
            {quiz && isPaidQuiz(quiz) ? 'Verifying UTR Approval Status' : 'Loading Quiz Challenge'}
          </p>
          <p className="text-xs text-text-muted">Preparing questions and challenge schedule...</p>
        </div>
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="min-h-screen bg-background text-text-main p-8 text-center space-y-4">
        <h2 className="text-2xl font-bold">Quiz Not Found</h2>
        <Link to="/quizzes" className="text-warning underline">Return to Quizzes</Link>
      </div>
    );
  }

  // Non-admin draft check
  if (quiz.status === 'draft' && !isAdmin && !isQuizOnlyAdmin) {
    return (
      <div className="min-h-screen bg-background text-text-main flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full bg-surface border border-amber-500/30 rounded-3xl p-8 text-center space-y-5 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
            <Clock size={32} />
          </div>
          <div className="space-y-2">
            <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-400 border border-amber-500/30">
              Draft / Review In Progress
            </span>
            <h2 className="text-xl font-heading font-black text-white">{quiz.title}</h2>
            <p className="text-xs text-text-muted leading-relaxed">
              This quiz is currently in preparation by the admin team and has not yet been published. Please check back soon or explore other challenges.
            </p>
          </div>
          <div className="pt-2">
            <Link
              to="/quizzes"
              className="inline-flex items-center justify-center px-6 py-3 bg-warning text-crust font-black text-xs uppercase tracking-wider rounded-xl transition hover:bg-warning/90"
            >
              Explore Published Quizzes
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const formattedDate = quiz.scheduledStartTime
    ? (() => {
        try {
          return new Date(quiz.scheduledStartTime).toLocaleString('en-IN', {
            timeZone: 'Asia/Kolkata',
            weekday: 'long',
            month: 'long',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
          }) + ' IST';
        } catch (e) {
          return new Date(quiz.scheduledStartTime).toLocaleString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          });
        }
      })()
    : quiz.createdAt
    ? new Date(quiz.createdAt).toLocaleDateString('en-IN', {
        timeZone: 'Asia/Kolkata',
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : new Date().toLocaleDateString('en-IN', {
        timeZone: 'Asia/Kolkata',
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });

  // Auth Guard
  if (!user) {
    return (
      <div className="min-h-screen bg-background text-text-main flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
        {/* Ambient Glow */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <SEOManager 
          collectionName="quizzes"
          docId={quizId}
          initialData={quiz}
          fallbackTitle={`Enroll in ${quiz?.title || 'Quiz'} | ForenClue`}
          fallbackDescription={`Sign in or create an account to enroll in ${quiz?.title || 'this quiz'} and attempt the quiz.`}
          fallbackImage={quiz?.thumbnail}
        />

        <div className="max-w-lg w-full bg-surface border border-amber-500/30 rounded-3xl p-6 sm:p-8 text-center space-y-6 shadow-2xl relative z-10">
          {/* Badge Header */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-mono font-bold uppercase tracking-widest mx-auto">
            <Trophy size={14} className="animate-pulse" />
            <span>Quiz Session Enrollment</span>
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-heading font-black text-white uppercase tracking-tight leading-tight">
              {quiz.title}
            </h1>
            {quiz.description && (
              <p className="text-xs sm:text-sm text-text-muted line-clamp-2 leading-relaxed">
                {quiz.description}
              </p>
            )}
          </div>

          {/* Session Date & Quiz Info Box */}
          <div className="bg-black/40 border border-white/10 rounded-2xl p-4 space-y-3 text-left">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0">
                <Calendar size={20} />
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-text-muted block">
                  Scheduled Quiz Session Date
                </span>
                <span className="text-xs sm:text-sm font-bold text-amber-300">
                  {formattedDate}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10 text-center">
              <div className="p-2 rounded-xl bg-surface/60 border border-white/5">
                <span className="block text-[10px] font-mono text-text-muted">DURATION</span>
                <span className="text-xs font-bold text-white">{quiz.durationMinutes || 15} Mins</span>
              </div>
              <div className="p-2 rounded-xl bg-surface/60 border border-white/5">
                <span className="block text-[10px] font-mono text-text-muted">POINTS</span>
                <span className="text-xs font-bold text-amber-400">{quiz.totalPoints || 100} PTS</span>
              </div>
              <div className="p-2 rounded-xl bg-surface/60 border border-white/5">
                <span className="block text-[10px] font-mono text-text-muted">CATEGORY</span>
                <span className="text-xs font-bold text-white truncate block">{quiz.category || 'General'}</span>
              </div>
            </div>
          </div>

          {/* Enrollment Message */}
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-200 text-xs sm:text-sm leading-relaxed text-center font-medium">
            <p>
              Please <strong>sign in</strong> or <strong>create an account</strong> to enroll for this quiz session, attempt the challenge, and record your score on the live leaderboard.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3 pt-1">
            <button
              onClick={() => navigate('/login', { 
                state: { 
                  from: location, 
                  quizTitle: quiz.title,
                  scheduledStartTime: quiz.scheduledStartTime,
                  createdAt: quiz.createdAt,
                  category: quiz.category,
                  durationMinutes: quiz.durationMinutes,
                  isWeeklyChallenge: quiz.isWeeklyChallenge
                } 
              })}
              className="w-full bg-amber-500 hover:bg-amber-400 text-black font-black text-sm uppercase tracking-wider py-3.5 rounded-xl transition-all shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Lock size={16} />
              <span>Sign In / Login to Enroll & Attempt</span>
            </button>

            <Link
              to="/quizzes"
              className="block text-xs font-bold text-text-muted hover:text-amber-400 transition-colors text-center pt-2"
            >
              ← Explore All Available Quizzes
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const currentQ = quiz.questions[currentQuestionIdx];
  const isPaid = isPaidQuiz(quiz) || Boolean(userRegistration);
  const isUtrApproved = Boolean(userRegistration && userRegistration.status === 'approved');
  const isEnrolled = Boolean(
    user && (isPaid 
      ? isUtrApproved
      : (quiz.enrolledUserIds && quiz.enrolledUserIds.includes(user.uid)))
  );
  const answeredCount = Object.keys(userAnswers).length;
  const flaggedCount = Object.values(flaggedQuestions).filter(Boolean).length;

  const startTimeMs = quiz.scheduledStartTime ? new Date(quiz.scheduledStartTime).getTime() : 0;
  const isUpcoming = Boolean(
    quiz.isWeeklyChallenge &&
    startTimeMs &&
    nowMs < startTimeMs &&
    !((isAdmin || isQuizOnlyAdmin) && adminPreviewMode)
  );

  // 1. Upcoming Weekly Challenge Screen with Real-Time Digital Countdown
  if (isUpcoming) {
    const diffMs = Math.max(0, startTimeMs - nowMs);
    const diffSec = Math.floor(diffMs / 1000);
    const cdDays = Math.floor(diffSec / 86400);
    const cdHours = Math.floor((diffSec % 86400) / 3600);
    const cdMins = Math.floor((diffSec % 3600) / 60);
    const cdSecs = diffSec % 60;
    const totalPrize = (quiz.prizes?.first ?? 300) + (quiz.prizes?.second ?? 200) + (quiz.prizes?.third ?? 100);

    return (
      <div className="min-h-screen bg-background text-text-main flex items-center justify-center p-4 relative overflow-hidden">
        <SEOManager 
          collectionName="quizzes"
          docId={quizId}
          initialData={quiz}
          fallbackTitle={`Upcoming: ${quiz?.title || 'Quiz Challenge'} | ForenClue`}
          fallbackDescription={quiz?.description}
          fallbackImage={quiz?.thumbnail}
        />

        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-xl w-full bg-surface border border-warning/30 rounded-3xl p-6 sm:p-8 text-center space-y-6 shadow-2xl relative z-10">
          <div className="w-16 h-16 rounded-2xl bg-warning/10 text-warning border border-warning/30 flex items-center justify-center mx-auto shadow-lg shadow-warning/10">
            <Clock size={32} className="text-warning" />
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-warning/15 border border-warning/30 text-warning text-xs font-black uppercase tracking-wider">
              {quiz.category || 'Forensic Challenge'} • Upcoming Live Quiz
            </div>
            <h2 className="text-2xl sm:text-3xl font-black font-heading tracking-tight text-white uppercase leading-snug">
              {quiz.title}
            </h2>
            <p className="text-text-muted text-xs sm:text-sm leading-relaxed">
              Scheduled to go live on <span className="font-bold text-warning">{formattedDate}</span>.
            </p>
          </div>

          {/* Live Real-Time Digital Countdown */}
          <div className="bg-black/50 border border-warning/20 rounded-2xl p-4 sm:p-5 shadow-inner">
            <span className="text-[10px] font-mono uppercase tracking-widest text-text-muted block mb-3 font-bold">
              Time Remaining Until Live Quiz
            </span>
            <div className="grid grid-cols-4 gap-2 sm:gap-3 text-center">
              <div className="bg-surface/90 border border-white/5 p-2 sm:p-3 rounded-xl">
                <span className="text-2xl sm:text-3xl font-black font-mono text-warning block">
                  {String(cdDays).padStart(2, '0')}
                </span>
                <span className="text-[9px] sm:text-[10px] uppercase font-bold text-text-muted tracking-wider">Days</span>
              </div>
              <div className="bg-surface/90 border border-white/5 p-2 sm:p-3 rounded-xl">
                <span className="text-2xl sm:text-3xl font-black font-mono text-warning block">
                  {String(cdHours).padStart(2, '0')}
                </span>
                <span className="text-[9px] sm:text-[10px] uppercase font-bold text-text-muted tracking-wider">Hours</span>
              </div>
              <div className="bg-surface/90 border border-white/5 p-2 sm:p-3 rounded-xl">
                <span className="text-2xl sm:text-3xl font-black font-mono text-warning block">
                  {String(cdMins).padStart(2, '0')}
                </span>
                <span className="text-[9px] sm:text-[10px] uppercase font-bold text-text-muted tracking-wider">Mins</span>
              </div>
              <div className="bg-surface/90 border border-white/5 p-2 sm:p-3 rounded-xl">
                <span className="text-2xl sm:text-3xl font-black font-mono text-amber-400 block animate-pulse">
                  {String(cdSecs).padStart(2, '0')}
                </span>
                <span className="text-[9px] sm:text-[10px] uppercase font-bold text-text-muted tracking-wider">Secs</span>
              </div>
            </div>
          </div>

          {/* Quiz Metadata & Cash Prizes */}
          {isPaid && (
            <div className="bg-black/40 border border-amber-500/20 rounded-2xl p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-text-muted font-mono uppercase">Entry Fee</span>
                <span className="text-warning font-black font-mono text-sm">₹{quiz.price || 49}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-muted font-mono uppercase">Total Prize Pool</span>
                <span className="text-amber-400 font-black font-mono text-sm">₹{totalPrize}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10 text-center font-mono">
                <div className="bg-surface/80 p-2 rounded-xl">
                  <span className="text-[10px] text-amber-400 block font-bold">1st Rank</span>
                  <span className="text-xs font-black text-white">₹{quiz.prizes?.first ?? 300}</span>
                </div>
                <div className="bg-surface/80 p-2 rounded-xl">
                  <span className="text-[10px] text-amber-400 block font-bold">2nd Rank</span>
                  <span className="text-xs font-black text-white">₹{quiz.prizes?.second ?? 200}</span>
                </div>
                <div className="bg-surface/80 p-2 rounded-xl">
                  <span className="text-[10px] text-amber-400 block font-bold">3rd Rank</span>
                  <span className="text-xs font-black text-white">₹{quiz.prizes?.third ?? 100}</span>
                </div>
              </div>
            </div>
          )}

          {/* User Registration & UTR Verification Status */}
          {isPaid ? (
            isUtrApproved ? (
              <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 space-y-1.5 shadow-lg shadow-emerald-500/10">
                <div className="flex items-center justify-center gap-2 font-black text-sm">
                  <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
                  <span>Payment & UTR Approved by Admin</span>
                </div>
                <p className="text-xs text-emerald-300/90 leading-relaxed">
                  Your registration is verified. When the timer hits 00:00:00, your live quiz challenge will unlock automatically. Please stay on this screen!
                </p>
              </div>
            ) : userRegistration?.status === 'pending' ? (
              <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-300 space-y-2 shadow-lg shadow-amber-500/10">
                <div className="flex items-center justify-center gap-2 font-black text-sm text-amber-400">
                  <Clock size={18} className="animate-spin shrink-0" />
                  <span>Payment Verification Pending • Awaiting Admin UTR Approval</span>
                </div>
                <p className="text-xs text-amber-200/80 leading-relaxed">
                  Submitted UTR: <span className="font-mono font-bold text-white">#{userRegistration.utrNumber}</span>. The admin team is verifying your payment with bank statements. Only candidates with admin-approved UTR will be able to attempt when the quiz goes live.
                </p>
                <button
                  type="button"
                  onClick={() => quizId && loadQuiz(quizId)}
                  className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-bold transition flex items-center justify-center gap-1.5 mx-auto cursor-pointer"
                >
                  <RefreshCw size={13} /> Check Approval Status
                </button>
              </div>
            ) : userRegistration?.status === 'rejected' ? (
              <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 space-y-2 shadow-lg shadow-rose-500/10">
                <div className="flex items-center justify-center gap-2 font-black text-sm text-rose-400">
                  <AlertCircle size={18} className="shrink-0" />
                  <span>UTR Verification Failed</span>
                </div>
                <p className="text-xs text-rose-200/80 leading-relaxed">
                  {userRegistration.rejectReason || 'UTR not verified in bank records. Please re-submit your correct 12-digit UTR.'}
                </p>
                <button
                  type="button"
                  onClick={() => setShowPaymentModal(true)}
                  className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-black uppercase transition flex items-center justify-center gap-1.5 mx-auto cursor-pointer shadow-md shadow-rose-500/20"
                >
                  <RotateCcw size={13} /> Re-submit 12-Digit UTR
                </button>
              </div>
            ) : (
              <div className="space-y-3 pt-1">
                <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-200 text-xs text-center leading-relaxed">
                  Advance registration and admin UTR verification are required to participate in this live quiz.
                </div>
                {user ? (
                  <button
                    type="button"
                    onClick={() => setShowPaymentModal(true)}
                    className="w-full bg-gradient-to-r from-amber-500 to-yellow-500 hover:opacity-90 text-black font-black text-sm uppercase tracking-wider py-3.5 rounded-xl transition-all cursor-pointer shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2"
                  >
                    <CreditCard size={16} /> Register & Pay ₹{quiz.price || 49}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate('/login', { state: { from: location } })}
                    className="w-full bg-amber-500 hover:bg-amber-400 text-black font-black text-sm uppercase tracking-wider py-3.5 rounded-xl transition-all cursor-pointer shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2"
                  >
                    <Lock size={16} /> Sign In to Register & Attempt
                  </button>
                )}
              </div>
            )
          ) : (
            isEnrolled ? (
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-bold text-sm flex items-center justify-center gap-2">
                <CheckCircle2 size={18} /> You are enrolled for this challenge! Live quiz unlocks when timer reaches zero.
              </div>
            ) : quiz.isEnrollmentOpen !== false ? (
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={isEnrollingFree}
                  onClick={async () => {
                    if (!user) {
                      navigate('/login', { state: { from: location } });
                      return;
                    }
                    setFreeEnrollError(null);
                    setIsEnrollingFree(true);
                    const result = await enrollInQuizWithFeedback(quiz.id, user.uid);
                    if (result.ok) {
                      setQuiz(prev => {
                        if (!prev) return prev;
                        const existing = Array.isArray(prev.enrolledUserIds) ? prev.enrolledUserIds : [];
                        if (existing.includes(user.uid)) return prev;
                        return { ...prev, enrolledUserIds: [...existing, user.uid] };
                      });
                      await loadQuiz(quiz.id);
                    } else {
                      setFreeEnrollError(result.error || 'Could not complete enrollment. Please try again.');
                    }
                    setIsEnrollingFree(false);
                  }}
                  className="w-full bg-warning hover:bg-warning-dark text-crust font-black text-sm uppercase tracking-wider py-3.5 rounded-xl transition-all cursor-pointer shadow-lg shadow-warning/20 disabled:opacity-60"
                >
                  {isEnrollingFree ? 'Enrolling...' : user ? 'Enroll Free Now' : 'Sign In to Enroll Free'}
                </button>
                {freeEnrollError && (
                  <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center justify-center gap-2">
                    <AlertCircle size={15} className="shrink-0" />
                    <span>{freeEnrollError}</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-surface/50 border border-white/5 text-text-muted font-bold text-sm flex items-center justify-center gap-2">
                <Lock size={18} /> Enrollment not yet open
              </div>
            )
          )}

          {/* Difficulty & Visual Format Breakdown when available */}
          {(() => {
            const bCount = quiz.questions?.filter(q => q.difficulty === 'Beginner').length || 0;
            const mCount = quiz.questions?.filter(q => q.difficulty === 'Moderate').length || 0;
            const aCount = quiz.questions?.filter(q => q.difficulty === 'Advanced').length || 0;
            const vCount = quiz.questions?.filter(q => Boolean(q.image)).length || 0;
            if (bCount + mCount + aCount === 0) return null;
            return (
              <div className="bg-black/40 border border-white/10 rounded-2xl p-4 text-left space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-text-muted">
                  <span>Challenge Structure ({quiz.questions.length} Questions · {quiz.durationMinutes} Mins)</span>
                  {vCount > 0 && <span className="text-amber-400 font-bold">{vCount} Diagrams &amp; Flowcharts</span>}
                </div>
                <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
                  <div className="bg-surface/80 border border-emerald-500/20 rounded-xl p-2">
                    <span className="block text-[10px] text-emerald-400 uppercase font-bold">Beginner</span>
                    <span className="text-sm font-black text-white">{bCount} Qs</span>
                  </div>
                  <div className="bg-surface/80 border border-amber-500/20 rounded-xl p-2">
                    <span className="block text-[10px] text-amber-400 uppercase font-bold">Moderate</span>
                    <span className="text-sm font-black text-white">{mCount} Qs</span>
                  </div>
                  <div className="bg-surface/80 border border-rose-500/20 rounded-xl p-2">
                    <span className="block text-[10px] text-rose-400 uppercase font-bold">Advanced</span>
                    <span className="text-sm font-black text-white">{aCount} Qs</span>
                  </div>
                </div>
              </div>
            );
          })()}

          {(isAdmin || isQuizOnlyAdmin) && (
            <button
              type="button"
              onClick={() => {
                setAdminPreviewMode(true);
                setQuizStartedAt(Date.now());
              }}
              className="w-full bg-warning/10 hover:bg-warning/20 border border-warning/30 text-warning text-xs font-bold py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ShieldCheck size={14} />
              <span>Admin Bypass: Preview Upcoming Quiz</span>
            </button>
          )}

          <div className="pt-2">
            <Link to="/quizzes" className="inline-block text-text-muted text-xs hover:text-text-main underline">
              ← Back to All Quizzes
            </Link>
          </div>

          <PaidChallengeRegistrationModal
            quiz={quiz}
            isOpen={showPaymentModal}
            onClose={() => setShowPaymentModal(false)}
            onRegistrationSubmitted={() => {
              if (quizId && user?.uid) {
                loadQuiz(quizId);
              }
            }}
          />
        </div>
      </div>
    );
  }

  // 2. LIVE QUIZ ACCESS GUARD: ONLY Admin-Approved UTR Candidates Can Attempt Live Challenge
  if (isPaid && !isUtrApproved && !(isStaffAdmin && adminPreviewMode)) {
    const totalPrize = (quiz.prizes?.first ?? 300) + (quiz.prizes?.second ?? 200) + (quiz.prizes?.third ?? 100);

    // A. DEDICATED PENDING VERIFICATION SCREEN: User has submitted UTR and is awaiting Admin review
    if (userRegistration?.status === 'pending') {
      return (
        <div className="min-h-screen bg-background text-text-main flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

          <SEOManager 
            collectionName="quizzes"
            docId={quizId}
            initialData={quiz}
            fallbackTitle={`Pending Verification: ${quiz?.title || 'Quiz Challenge'} | ForenClue`}
            fallbackDescription={`Your UTR payment verification for ${quiz?.title || 'this challenge'} is pending admin review.`}
            fallbackImage={quiz?.thumbnail}
          />

          <div className="max-w-xl w-full bg-surface border border-amber-500/30 rounded-3xl p-6 sm:p-8 text-center space-y-6 shadow-2xl relative z-10">
            {/* Animated Header Icon */}
            <div className="w-16 h-16 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center mx-auto shadow-lg shadow-amber-500/10">
              <Clock size={32} className="animate-spin text-amber-400" />
            </div>

            {/* Badge & Title */}
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-black uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping inline-block" />
                <span>Pending Verification</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black font-heading tracking-tight text-white uppercase leading-snug">
                {quiz.title}
              </h2>
              <p className="text-text-muted text-xs sm:text-sm leading-relaxed max-w-md mx-auto">
                Your payment and 12-digit UTR transaction reference have been recorded. Our admin team is currently verifying your payment with bank statements before quiz attempt access is granted.
              </p>
            </div>

            {/* Verification Status Card */}
            <div className="bg-black/50 border border-amber-500/25 rounded-2xl p-5 space-y-4 text-left shadow-inner">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <span className="text-[11px] font-mono uppercase tracking-wider text-text-muted font-bold">Verification Status</span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500/20 text-amber-300 text-xs font-black uppercase tracking-wider border border-amber-500/30 shadow-sm">
                  <Clock size={12} className="animate-spin" /> Awaiting Admin Approval
                </span>
              </div>

              {/* UTR Box with Copy */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-mono uppercase text-text-muted block font-semibold">Submitted 12-Digit UTR</span>
                <div className="flex items-center justify-between bg-surface/90 border border-white/10 rounded-xl p-3">
                  <span className="font-mono font-bold text-amber-300 text-sm tracking-widest break-all">
                    #{userRegistration.utrNumber}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(userRegistration.utrNumber);
                      setCopiedUtr(true);
                      setTimeout(() => setCopiedUtr(false), 2000);
                    }}
                    className="ml-2 px-2.5 py-1 text-xs font-bold text-text-muted hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    {copiedUtr ? (
                      <>
                        <Check size={12} className="text-emerald-400" />
                        <span className="text-emerald-400 text-[11px]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy size={12} />
                        <span className="text-[11px]">Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Meta Grid */}
              <div className="grid grid-cols-2 gap-3 pt-1 text-xs">
                <div className="bg-surface/60 p-3 rounded-xl border border-white/5">
                  <span className="text-[10px] font-mono text-text-muted block uppercase">Amount Paid</span>
                  <span className="font-bold text-white text-sm">₹{userRegistration.amount || quiz.price || 49}</span>
                </div>
                <div className="bg-surface/60 p-3 rounded-xl border border-white/5">
                  <span className="text-[10px] font-mono text-text-muted block uppercase">Submission Time</span>
                  <span className="font-bold text-white text-xs truncate block">
                    {userRegistration.createdAt ? new Date(userRegistration.createdAt).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Recorded'}
                  </span>
                </div>
              </div>

              {/* Live sync notice */}
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-start gap-2.5 text-xs text-amber-200/90 leading-relaxed">
                <Sparkles size={16} className="text-amber-400 shrink-0 mt-0.5" />
                <p>
                  <strong>Real-Time Firestore Sync:</strong> As soon as an administrator verifies and approves your UTR in the database, this screen will <strong>automatically transition and unlock your quiz attempt</strong> without requiring a manual refresh.
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-3">
              <button
                type="button"
                disabled={isRefreshingUtr}
                onClick={async () => {
                  if (quizId && user?.uid) {
                    await verifyUtrStatus(quizId, user.uid, true);
                  }
                }}
                className="w-full bg-gradient-to-r from-amber-500 to-yellow-500 hover:opacity-90 text-black font-black text-sm uppercase tracking-wider py-3.5 rounded-xl transition-all cursor-pointer shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2"
              >
                <RefreshCw size={16} className={cn(isRefreshingUtr && "animate-spin")} />
                <span>{isRefreshingUtr ? 'Checking Firestore Records...' : 'Check Approval Status Now'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowPaymentModal(true)}
                className="w-full bg-surface hover:bg-surface/80 border border-white/10 text-text-muted hover:text-white text-xs font-bold py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw size={13} />
                <span>Need to update or re-enter 12-digit UTR?</span>
              </button>

              {(isAdmin || isQuizOnlyAdmin) && (
                <button
                  type="button"
                  onClick={() => setAdminPreviewMode(true)}
                  className="w-full bg-warning/10 hover:bg-warning/20 border border-warning/30 text-warning text-xs font-bold py-2 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ShieldCheck size={14} />
                  <span>Admin Bypass: Preview Quiz Interface</span>
                </button>
              )}

              <Link to="/quizzes" className="block text-xs font-bold text-text-muted hover:text-amber-400 transition-colors pt-1">
                ← Return to All Quizzes
              </Link>
            </div>

            <PaidChallengeRegistrationModal
              quiz={quiz}
              isOpen={showPaymentModal}
              onClose={() => setShowPaymentModal(false)}
              onRegistrationSubmitted={() => {
                if (quizId && user?.uid) {
                  verifyUtrStatus(quizId, user.uid, true);
                }
              }}
            />
          </div>
        </div>
      );
    }

    // B. REJECTED UTR SCREEN
    if (userRegistration?.status === 'rejected') {
      return (
        <div className="min-h-screen bg-background text-text-main flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />

          <SEOManager 
            collectionName="quizzes"
            docId={quizId}
            initialData={quiz}
            fallbackTitle={`Verification Rejected: ${quiz?.title || 'Quiz Challenge'} | ForenClue`}
            fallbackDescription={`Your UTR verification for ${quiz?.title || 'this challenge'} was rejected.`}
            fallbackImage={quiz?.thumbnail}
          />

          <div className="max-w-lg w-full bg-surface border border-rose-500/30 rounded-3xl p-6 sm:p-8 text-center space-y-6 shadow-2xl relative z-10">
            <div className="w-16 h-16 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center mx-auto shadow-lg shadow-rose-500/10">
              <AlertCircle size={32} />
            </div>

            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs font-black uppercase tracking-wider">
                Verification Failed / Rejected
              </div>
              <h2 className="text-2xl font-black font-heading tracking-tight text-white uppercase">
                {quiz.title}
              </h2>
              <p className="text-text-muted text-xs leading-relaxed">
                The UTR transaction reference submitted could not be verified against bank records.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs space-y-2 text-left">
              <div className="flex items-center justify-between pb-2 border-b border-rose-500/20">
                <span className="font-bold text-rose-400 flex items-center gap-1.5">
                  <AlertCircle size={14} /> Reason for Rejection
                </span>
                <span className="font-mono text-[11px] text-rose-200">
                  UTR: #{userRegistration.utrNumber}
                </span>
              </div>
              <p className="text-rose-100 text-xs leading-relaxed pt-1">
                {userRegistration.rejectReason || 'UTR not verified in bank records. Please double check your payment receipt and submit the correct 12-digit UTR.'}
              </p>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => setShowPaymentModal(true)}
                className="w-full bg-rose-500 hover:bg-rose-600 text-white font-black text-sm uppercase tracking-wider py-3.5 rounded-xl transition-all cursor-pointer shadow-lg shadow-rose-500/20 flex items-center justify-center gap-2"
              >
                <RotateCcw size={16} /> Re-submit 12-Digit UTR
              </button>

              <Link to="/quizzes" className="block text-xs font-bold text-text-muted hover:text-rose-400 transition-colors">
                ← Back to Quizzes
              </Link>
            </div>

            <PaidChallengeRegistrationModal
              quiz={quiz}
              isOpen={showPaymentModal}
              onClose={() => setShowPaymentModal(false)}
              onRegistrationSubmitted={() => {
                if (quizId && user?.uid) {
                  verifyUtrStatus(quizId, user.uid, true);
                }
              }}
            />
          </div>
        </div>
      );
    }

    // C. REGISTRATION & PAYMENT REQUIRED SCREEN (No registration record found yet)
    return (
      <div className="min-h-screen bg-background text-text-main flex items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <SEOManager 
          collectionName="quizzes"
          docId={quizId}
          initialData={quiz}
          fallbackTitle={`Live Quiz: ${quiz?.title || 'Paid Challenge'} | ForenClue`}
          fallbackDescription={`Admin UTR verification required for ${quiz?.title || 'this challenge'}.`}
          fallbackImage={quiz?.thumbnail}
        />

        <div className="max-w-lg w-full bg-surface border border-amber-500/30 rounded-3xl p-6 sm:p-8 text-center space-y-6 shadow-2xl relative z-10">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center mx-auto shadow-lg shadow-amber-500/10">
            <Trophy size={32} className="fill-amber-400" />
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-black uppercase tracking-wider">
              Live Challenge • Admin UTR Approval Required
            </div>
            <h2 className="text-2xl font-black font-heading tracking-tight text-white uppercase">
              {quiz.title}
            </h2>
            <p className="text-text-muted text-xs leading-relaxed">
              This live challenge is actively running. Only candidates whose payment 12-digit UTR is verified and approved by the admin can attempt the quiz.
            </p>
          </div>

          <div className="bg-black/40 border border-amber-500/20 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-text-muted uppercase font-mono">Entry Fee</span>
              <span className="text-warning font-black font-mono text-sm">₹{quiz.price || 49}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-text-muted uppercase font-mono">Cash Prize Pool</span>
              <span className="text-amber-400 font-black font-mono text-sm">₹{totalPrize}</span>
            </div>
            <p className="text-[11px] text-text-muted text-center pt-1 border-t border-white/5">
              Submit payment via UPI and enter your 12-digit UTR to get verified and approved by admin.
            </p>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setShowPaymentModal(true)}
              className="w-full bg-gradient-to-r from-amber-500 to-yellow-500 hover:opacity-90 text-black font-black text-sm uppercase tracking-wider py-3.5 rounded-xl transition-all cursor-pointer shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2"
            >
              <CreditCard size={16} />
              <span>Register & Pay ₹{quiz.price || 49}</span>
            </button>

            {(isAdmin || isQuizOnlyAdmin) && (
              <button
                type="button"
                onClick={() => setAdminPreviewMode(true)}
                className="w-full bg-warning/10 hover:bg-warning/20 border border-warning/30 text-warning text-xs font-bold py-2 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ShieldCheck size={14} />
                <span>Admin Bypass: Preview Quiz Interface</span>
              </button>
            )}

            <Link to="/quizzes" className="block text-xs font-bold text-text-muted hover:text-amber-400 transition-colors">
              ← Back to Quizzes
            </Link>
          </div>

          <PaidChallengeRegistrationModal
            quiz={quiz}
            isOpen={showPaymentModal}
            onClose={() => setShowPaymentModal(false)}
            onRegistrationSubmitted={() => {
              if (quizId && user?.uid) {
                verifyUtrStatus(quizId, user.uid, true);
              }
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-base text-text-main py-5 sm:py-8 px-4 sm:px-6 lg:px-8">
      <SEOManager 
        collectionName="quizzes"
        docId={quizId}
        initialData={quiz}
        fallbackTitle={`${quiz?.title || 'Quiz'} | ForenClue Quiz`} 
        fallbackDescription={quiz?.description} 
        fallbackImage={quiz?.thumbnail}
      />

      <div className="max-w-6xl mx-auto space-y-5">

        {isStaffAdmin && adminPreviewMode && (
          <div className="bg-amber-500/10 border border-amber-500/35 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs">
              <ShieldCheck size={18} className="text-amber-500 shrink-0" />
              <div>
                <span className="font-semibold text-text-main block">
                  Admin Pre-Launch Review Mode
                </span>
                <span className="text-[11px] text-text-muted">
                  Unlocked before scheduled launch. Test submissions remain local and do not affect the official leaderboard.
                </span>
              </div>
            </div>
            {!isSubmitted ? (
              <button
                type="button"
                onClick={handleSubmitQuiz}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold text-xs transition cursor-pointer shrink-0 whitespace-nowrap"
              >
                Review All {quiz.questions.length} Answers &amp; Explanations
              </button>
            ) : (
              <button
                type="button"
                onClick={resetQuizSession}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold text-xs transition cursor-pointer shrink-0 whitespace-nowrap"
              >
                Back to Interactive Player
              </button>
            )}
          </div>
        )}
        
        {/* Clean Sticky Assessment Header */}
        <header className="sticky top-14 sm:top-16 z-30 bg-surface/95 backdrop-blur-md border border-black/10 dark:border-white/10 rounded-xl px-3.5 py-2.5 sm:px-5 sm:py-3.5 flex items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3 min-w-0">
            {!isSubmitted && (
              <button
                type="button"
                onClick={() => setShowExitWarningModal(true)}
                className="p-2 rounded-lg bg-base border border-black/10 dark:border-white/10 text-text-muted hover:text-text-main hover:border-warning/40 transition-colors cursor-pointer shrink-0"
                title="Exit Assessment"
              >
                <ArrowLeft size={16} />
              </button>
            )}
            <div className="min-w-0">
              <h1 className="font-heading font-bold text-sm sm:text-base text-text-main truncate">
                {quiz.title}
              </h1>
              <div className="flex items-center gap-2 text-xs text-text-muted tabular-nums truncate">
                <span>{quiz.category}</span>
                <span aria-hidden="true">·</span>
                <span>Question {currentQuestionIdx + 1} of {quiz.questions.length}</span>
                <span className="hidden sm:inline" aria-hidden="true">·</span>
                <span className="hidden sm:inline">{answeredCount} answered</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {!isSubmitted && (
              <button
                type="button"
                onClick={() => setShowQuestionsGrid(!showQuestionsGrid)}
                className={cn(
                  "lg:hidden px-3 py-2 rounded-lg border text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0",
                  showQuestionsGrid
                    ? "bg-warning text-crust border-warning"
                    : "bg-base border-black/10 dark:border-white/10 text-text-main hover:border-warning/40"
                )}
              >
                <LayoutGrid size={14} />
                <span className="tabular-nums">{answeredCount}/{quiz.questions.length}</span>
              </button>
            )}

            {!isSubmitted && (
              <div
                className={cn(
                  "px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg border flex items-center gap-2 font-mono tabular-nums transition-colors whitespace-nowrap shrink-0",
                  timeRemainingSec < 120
                    ? "bg-rose-500/15 border-rose-500/40 text-rose-600 dark:text-rose-400"
                    : "bg-base border-black/10 dark:border-white/10 text-text-main"
                )}
              >
                <Clock size={15} className={timeRemainingSec < 120 ? "text-rose-500" : "text-warning"} />
                <div className="flex items-baseline gap-1.5">
                  <span className="hidden sm:inline text-[11px] text-text-muted font-sans">Time left</span>
                  <span className="font-bold text-sm sm:text-base tracking-wide">{formatTimer(timeRemainingSec)}</span>
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Mobile Question Navigator Drawer */}
        <AnimatePresence>
          {showQuestionsGrid && !isSubmitted && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="lg:hidden bg-surface border border-black/10 dark:border-white/10 rounded-xl p-4 shadow-md space-y-3"
            >
              <div className="flex items-center justify-between pb-2 border-b border-black/10 dark:border-white/10">
                <span className="text-xs font-semibold text-text-main flex items-center gap-2">
                  <LayoutGrid size={14} className="text-warning" /> Question Navigator
                </span>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono text-text-muted tabular-nums">
                    Clues: {cluesRemaining}/{MAX_CLUES_PER_ATTEMPT}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowQuestionsGrid(false)}
                    className="p-1 text-text-muted hover:text-text-main transition cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                {quiz.questions.map((q, idx) => {
                  const isAnswered = userAnswers[q.id] !== undefined;
                  const isFlagged = flaggedQuestions[q.id];
                  const isCurrent = currentQuestionIdx === idx;

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setSlideDirection(idx > currentQuestionIdx ? 'right' : 'left');
                        setCurrentQuestionIdx(idx);
                        setShowQuestionsGrid(false);
                      }}
                      className={cn(
                        "h-10 rounded-lg text-xs font-semibold tabular-nums transition-colors flex items-center justify-center relative border cursor-pointer",
                        isCurrent
                          ? "bg-warning text-crust border-warning"
                          : isAnswered
                            ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300"
                            : "bg-base border-black/10 dark:border-white/10 text-text-muted hover:border-warning/40 hover:text-text-main"
                      )}
                    >
                      {idx + 1}
                      {isFlagged && (
                        <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-amber-500" />
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="pt-2 border-t border-black/10 dark:border-white/10 flex items-center justify-between gap-3">
                <span className="text-[11px] text-text-muted tabular-nums">
                  {answeredCount} of {quiz.questions.length} answered · {flaggedCount} flagged
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setShowQuestionsGrid(false);
                    setShowConfirmModal(true);
                  }}
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold text-xs uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap"
                >
                  Finish &amp; Submit
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* IF SUBMITTED: Show Results & Interactive Answer Review */}
        {isSubmitted ? (
          <motion.div 
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Score Summary Card */}
            <div className="bg-surface border border-black/10 dark:border-white/10 rounded-2xl p-6 sm:p-8 text-center space-y-6 shadow-sm relative overflow-hidden">
              <ConfettiAnimation />

              <div className="w-16 h-16 rounded-2xl bg-warning/15 text-warning border border-warning/30 flex items-center justify-center mx-auto">
                <Trophy size={32} />
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-warning">
                  Assessment Completed
                </p>
                <h2 className="text-3xl sm:text-4xl font-heading font-bold text-text-main tabular-nums">
                  Score: <span className="text-warning">{finalScore}</span> / {quiz.totalPoints || 100}
                </h2>
                <p className="text-text-muted text-sm max-w-lg mx-auto">
                  Completed in <strong className="text-text-main tabular-nums">{Math.floor(timeTakenSec / 60)}m {timeTakenSec % 60}s</strong>.{' '}
                  {isStaffAdmin && adminPreviewMode
                    ? 'Admin Pre-Launch Preview Mode — test submissions remain local so the official leaderboard stays untouched.'
                    : saveFailedWarning
                      ? 'Your result is shown below, but syncing to the cloud leaderboard encountered a connection issue.'
                      : 'Your submission is recorded on the ForenClue Leaderboard.'}
                </p>
                {saveFailedWarning && (
                  <p className="text-xs text-rose-400 font-semibold max-w-md mx-auto">
                    Please keep this screenshot and notify the ForenClue team if your score does not appear on the leaderboard.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
                <div className="bg-base border border-black/10 dark:border-white/10 p-3 rounded-xl text-center">
                  <span className="text-[11px] text-text-muted block">Accuracy</span>
                  <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
                    {Math.round((calculateResults().correctCount / quiz.questions.length) * 100)}%
                  </span>
                </div>

                <div className="bg-base border border-black/10 dark:border-white/10 p-3 rounded-xl text-center">
                  <span className="text-[11px] text-text-muted block">Correct</span>
                  <span className="text-lg font-bold text-text-main font-mono tabular-nums">
                    {calculateResults().correctCount} / {quiz.questions.length}
                  </span>
                </div>

                <div className="bg-base border border-black/10 dark:border-white/10 p-3 rounded-xl text-center">
                  <span className="text-[11px] text-text-muted block">Avg Time / Q</span>
                  <span className="text-lg font-bold text-amber-600 dark:text-amber-400 font-mono tabular-nums">
                    {Math.round(timeTakenSec / Math.max(1, quiz.questions.length))}s
                  </span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <Link
                  to={`/quizzes/${quiz.id}/leaderboard`}
                  className="w-full sm:w-auto bg-warning hover:bg-warning-dark text-crust font-semibold text-xs uppercase tracking-wider px-6 py-3 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Trophy size={15} /> View Leaderboard
                </Link>

                {(!quiz.isWeeklyChallenge || isWeeklyChallengeExpired(quiz) || (isStaffAdmin && adminPreviewMode)) && (
                  <button
                    type="button"
                    onClick={resetQuizSession}
                    className="w-full sm:w-auto bg-base border border-black/10 dark:border-white/10 hover:border-warning/50 text-text-main font-semibold text-xs uppercase tracking-wider px-6 py-3 rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw size={14} /> {(isStaffAdmin && adminPreviewMode) ? 'Retake Preview Attempt' : 'Retake Practice'}
                  </button>
                )}

                <Link
                  to="/quizzes"
                  className="w-full sm:w-auto bg-base border border-black/10 dark:border-white/10 hover:border-black/20 dark:hover:border-white/20 text-text-muted hover:text-text-main font-semibold text-xs uppercase tracking-wider px-6 py-3 rounded-xl transition-colors whitespace-nowrap"
                >
                  Back to All Quizzes
                </Link>
              </div>
            </div>

            {/* Answer Key & Explanations */}
            <div className="bg-surface rounded-2xl border border-black/10 dark:border-white/10 p-5 sm:p-8 space-y-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-black/10 dark:border-white/10">
                <h3 className="text-lg font-heading font-bold text-text-main flex items-center gap-2">
                  <HelpCircle size={18} className="text-warning" /> Answer Key &amp; Explanations
                </h3>

                <div className="flex items-center gap-1 bg-base p-1 rounded-lg border border-black/10 dark:border-white/10 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setReviewFilter('all')}
                    className={cn(
                      "px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
                      reviewFilter === 'all' ? "bg-warning text-crust font-semibold" : "text-text-muted hover:text-text-main"
                    )}
                  >
                    All ({quiz.questions.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewFilter('incorrect')}
                    className={cn(
                      "px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
                      reviewFilter === 'incorrect' ? "bg-rose-600 text-white font-semibold" : "text-text-muted hover:text-text-main"
                    )}
                  >
                    Incorrect
                  </button>
                  {flaggedCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setReviewFilter('flagged')}
                      className={cn(
                        "px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap",
                        reviewFilter === 'flagged' ? "bg-amber-500 text-black font-semibold" : "text-text-muted hover:text-text-main"
                      )}
                    >
                      Flagged ({flaggedCount})
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-5">
                {quiz.questions
                  .filter(q => {
                    const selected = userAnswers[q.id];
                    const isCorrect = selected === q.correctAnswerIndex;
                    if (reviewFilter === 'incorrect') return !isCorrect;
                    if (reviewFilter === 'flagged') return flaggedQuestions[q.id];
                    return true;
                  })
                  .map((q) => {
                    const selected = userAnswers[q.id];
                    const isCorrect = selected === q.correctAnswerIndex;
                    const origIndex = quiz.questions.findIndex(orig => orig.id === q.id);

                    return (
                      <div key={q.id} className="p-4 sm:p-5 rounded-xl bg-base border border-black/10 dark:border-white/10 space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 sm:gap-4">
                          <span className="font-heading font-semibold text-sm sm:text-base text-text-main leading-relaxed block">
                            {origIndex + 1}. {q.question}
                          </span>
                          {isCorrect ? (
                            <span className="text-emerald-600 dark:text-emerald-400 text-xs font-mono font-semibold flex items-center gap-1.5 shrink-0 whitespace-nowrap">
                              <CheckCircle2 size={14} /> Correct (+{q.points || 10} marks)
                            </span>
                          ) : (
                            <span className="text-rose-600 dark:text-rose-400 text-xs font-mono font-semibold flex items-center gap-1.5 shrink-0 whitespace-nowrap">
                              <AlertTriangle size={14} /> Incorrect (0 marks)
                            </span>
                          )}
                        </div>

                        {q.image && (
                          <div className="rounded-xl border border-black/10 dark:border-white/10 overflow-hidden bg-surface p-3 flex flex-col items-center justify-center max-w-lg mx-auto">
                            <div 
                              onClick={() => setFullscreenImage({ src: q.image!, caption: q.imageCaption })}
                              className="relative cursor-zoom-in w-full flex flex-col items-center group/img"
                              title="Click to enlarge diagram"
                            >
                              <QuizWatermarkedImage
                                src={q.image}
                                alt={q.imageCaption || "Forensic Reference Diagram"}
                                imgClassName="max-h-60 sm:max-h-72 w-auto max-w-full object-contain rounded-lg"
                                fallbackText="Diagram Load Error"
                                size="sm"
                              />
                            </div>
                            {q.imageCaption && (
                              <div className="mt-2 flex items-center justify-between gap-3 w-full text-xs text-text-muted">
                                <span>{q.imageCaption}</span>
                                <button
                                  type="button"
                                  onClick={() => setFullscreenImage({ src: q.image!, caption: q.imageCaption })}
                                  className="text-warning hover:underline font-medium flex items-center gap-1 shrink-0 cursor-pointer whitespace-nowrap"
                                >
                                  <Maximize2 size={12} /> Enlarge
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm">
                          {q.options.map((opt, optIdx) => {
                            const isOptionCorrect = optIdx === q.correctAnswerIndex;
                            const isOptionSelected = optIdx === selected;

                            return (
                              <div 
                                key={optIdx}
                                className={cn(
                                  "p-3 rounded-xl border text-xs sm:text-sm flex items-center justify-between gap-2 min-w-0",
                                  isOptionCorrect && "bg-emerald-500/15 border-emerald-500/50 text-emerald-800 dark:text-emerald-200 font-semibold",
                                  isOptionSelected && !isOptionCorrect && "bg-rose-500/15 border-rose-500/50 text-rose-800 dark:text-rose-200 line-through",
                                  !isOptionCorrect && !isOptionSelected && "bg-surface border-black/10 dark:border-white/10 text-text-main"
                                )}
                              >
                                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                  <span className="w-6 h-6 rounded-md border border-current/30 text-[11px] font-mono flex items-center justify-center font-bold shrink-0">
                                    {String.fromCharCode(65 + optIdx)}
                                  </span>
                                  <span className="break-words min-w-0 flex-1">{opt}</span>
                                </div>
                                {isOptionCorrect && <CheckCircle2 size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0" />}
                              </div>
                            );
                          })}
                        </div>

                        {q.explanation && (
                          <div className="p-4 rounded-xl bg-surface border border-black/10 dark:border-white/10 text-xs leading-relaxed space-y-1">
                            <span className="font-semibold text-warning block">Explanation</span>
                            <p className="text-text-muted text-xs sm:text-sm leading-relaxed">{q.explanation}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          </motion.div>
        ) : (
          /* ACTIVE TWO-COLUMN PROFESSIONAL ASSESSMENT WORKSPACE */
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_290px] gap-6 items-start">
            {/* Primary Question Stage */}
            <div className="bg-surface rounded-2xl border border-black/10 dark:border-white/10 shadow-sm overflow-hidden">
              {/* Thin Progress Bar */}
              <div className="w-full bg-black/5 dark:bg-white/5 h-1">
                <div
                  className="bg-warning h-full transition-all duration-300 ease-out"
                  style={{ width: `${((currentQuestionIdx + 1) / quiz.questions.length) * 100}%` }}
                />
              </div>

              <div className="p-5 sm:p-8 space-y-6">
                <AnimatePresence mode="wait">
                  {currentQ && (
                    <motion.div
                      key={currentQ.id}
                      initial={{ opacity: 0, x: slideDirection === 'right' ? 12 : -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: slideDirection === 'right' ? -12 : 12 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="space-y-6"
                    >
                      {/* Clean Question Metadata & Action Toolbar */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-black/10 dark:border-white/10">
                        <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-text-muted tabular-nums">
                          <span className="text-text-main font-semibold">
                            Question {currentQuestionIdx + 1} of {quiz.questions.length}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{currentQ.points || 10} Marks</span>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {(currentQ.hint || currentQ.explanation) && (
                            <button
                              type="button"
                              onClick={() => toggleHint(currentQ.id)}
                              disabled={!unlockedHints[currentQ.id] && cluesRemaining <= 0}
                              className={cn(
                                "px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0",
                                unlockedHints[currentQ.id]
                                  ? showHint[currentQ.id]
                                    ? "bg-amber-500 text-black border-amber-500 cursor-pointer"
                                    : "bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/35 hover:bg-amber-500/25 cursor-pointer"
                                  : cluesRemaining > 0
                                    ? "bg-base border-black/10 dark:border-white/10 text-text-main hover:border-amber-500/50 hover:text-amber-600 dark:hover:text-amber-300 cursor-pointer"
                                    : "bg-base border-black/5 dark:border-white/5 text-text-muted opacity-50 cursor-not-allowed"
                              )}
                              title={
                                unlockedHints[currentQ.id]
                                  ? 'Toggle clue for this question (already unlocked)'
                                  : cluesRemaining > 0
                                    ? `Use 1 of your ${cluesRemaining} remaining clues`
                                    : 'All 3 clue chances have been used for this attempt'
                              }
                            >
                              <Lightbulb size={14} />
                              <span className="tabular-nums">
                                {unlockedHints[currentQ.id]
                                  ? showHint[currentQ.id]
                                    ? 'Hide Clue'
                                    : 'Show Clue'
                                  : cluesRemaining > 0
                                    ? `Clue (${cluesRemaining} left)`
                                    : '0 Clues Left'}
                              </span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => toggleFlagQuestion(currentQ.id)}
                            className={cn(
                              "px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0",
                              flaggedQuestions[currentQ.id]
                                ? "bg-amber-500 text-black border-amber-500"
                                : "bg-base border-black/10 dark:border-white/10 text-text-muted hover:text-text-main hover:border-warning/40"
                            )}
                            title="Flag question for review before submitting"
                          >
                            <Bookmark size={14} className={flaggedQuestions[currentQ.id] ? "fill-current" : ""} />
                            <span>{flaggedQuestions[currentQ.id] ? 'Flagged' : 'Flag'}</span>
                          </button>
                        </div>
                      </div>

                      {/* Question Stem */}
                      <h2 className="text-base sm:text-lg md:text-[20px] font-heading font-semibold text-text-main leading-relaxed select-text">
                        {currentQ.question}
                      </h2>

                      {/* Guided Clue Callout */}
                      <AnimatePresence>
                        {showHint[currentQ.id] && (
                          <motion.div
                            initial={{ opacity: 0, y: -6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.16 }}
                            className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 text-xs sm:text-sm flex items-start gap-3"
                          >
                            <Lightbulb size={18} className="text-amber-500 shrink-0 mt-0.5" />
                            <div className="space-y-1 flex-1">
                              <span className="text-amber-600 dark:text-amber-300 font-semibold text-xs block tabular-nums">
                                Clue ({cluesUsedCount} of {MAX_CLUES_PER_ATTEMPT} used)
                              </span>
                              <p className="text-text-main leading-relaxed">
                                {currentQ.hint || "Examine the provided diagram, terminology, and sequence carefully."}
                              </p>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Reference Diagram / Flowchart Stage */}
                      {currentQ.image && (
                        <div className="rounded-xl border border-black/10 dark:border-white/10 bg-base p-3 sm:p-4 space-y-2.5">
                          <div 
                            onClick={() => setFullscreenImage({ src: currentQ.image!, caption: currentQ.imageCaption })}
                            className="relative cursor-zoom-in w-full flex flex-col items-center group/activeImg"
                            title="Click to enlarge diagram"
                          >
                            <QuizWatermarkedImage
                              key={currentQ.id}
                              src={currentQ.image}
                              alt={currentQ.imageCaption || "Forensic Reference Diagram"}
                              imgClassName="max-h-72 sm:max-h-96 w-auto max-w-full object-contain rounded-lg"
                              fallbackText="Diagram Load Error"
                              size="md"
                            />
                          </div>
                          <div className="flex items-center justify-between gap-3 pt-1 border-t border-black/5 dark:border-white/5 text-xs text-text-muted">
                            <span className="truncate sm:whitespace-normal">
                              {currentQ.imageCaption || 'Reference Exhibit Diagram'}
                            </span>
                            <button
                              type="button"
                              onClick={() => setFullscreenImage({ src: currentQ.image!, caption: currentQ.imageCaption })}
                              className="text-warning hover:underline font-medium flex items-center gap-1 shrink-0 cursor-pointer whitespace-nowrap"
                            >
                              <Maximize2 size={13} /> Enlarge
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Answer Options */}
                      <div className="space-y-2.5">
                        {currentQ.options.map((option, optIdx) => {
                          const isSelected = userAnswers[currentQ.id] === optIdx;

                          return (
                            <button
                              key={optIdx}
                              type="button"
                              onClick={() => handleSelectOption(currentQ.id, optIdx)}
                              className={cn(
                                "group w-full text-left p-3.5 sm:p-4 rounded-xl border transition-colors duration-150 flex items-center justify-between gap-3 cursor-pointer min-h-[54px]",
                                isSelected
                                  ? "bg-warning/15 border-warning text-text-main ring-1 ring-warning/40"
                                  : "bg-base hover:bg-surface-hover border-black/10 dark:border-white/10 hover:border-warning/40 text-text-main"
                              )}
                            >
                              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                                <span className={cn(
                                  "w-8 h-8 rounded-lg border text-xs flex items-center justify-center font-mono font-bold transition-colors shrink-0",
                                  isSelected
                                    ? "border-warning bg-warning text-crust"
                                    : "border-black/15 dark:border-white/15 bg-surface text-text-muted group-hover:border-warning/50 group-hover:text-text-main"
                                )}>
                                  {String.fromCharCode(65 + optIdx)}
                                </span>

                                <span className="text-sm sm:text-[15px] font-medium leading-snug break-words min-w-0 flex-1 text-text-main">
                                  {option}
                                </span>
                              </div>

                              {isSelected && (
                                <CheckCircle2 size={18} className="text-warning shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Card Footer Navigation */}
                <div className="pt-5 border-t border-black/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handlePrevQuestion}
                      disabled={currentQuestionIdx === 0}
                      className="px-4 py-2.5 rounded-xl border border-black/10 dark:border-white/10 bg-base text-xs font-semibold text-text-main disabled:opacity-35 disabled:cursor-not-allowed hover:border-warning/40 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <ArrowLeft size={15} /> Previous
                    </button>

                    {currentQ && userAnswers[currentQ.id] !== undefined && (
                      <button
                        type="button"
                        onClick={() => handleClearOption(currentQ.id)}
                        className="px-3 py-2.5 rounded-xl text-xs font-medium text-text-muted hover:text-text-main transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Clear choice
                      </button>
                    )}
                  </div>

                  {currentQuestionIdx < quiz.questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={handleNextQuestion}
                      className="px-5 py-2.5 rounded-xl bg-warning hover:bg-warning-dark text-crust font-semibold text-xs uppercase tracking-wider transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      Next <ArrowRight size={15} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowConfirmModal(true)}
                      className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-semibold text-xs uppercase tracking-wider transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      Review &amp; Submit <CheckCircle2 size={15} />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Desktop Question Navigator Sidebar */}
            <aside className="hidden lg:block bg-surface rounded-2xl border border-black/10 dark:border-white/10 p-5 space-y-5 lg:sticky lg:top-36 shadow-sm">
              <div className="flex items-center justify-between pb-3 border-b border-black/10 dark:border-white/10">
                <h2 className="text-sm font-heading font-bold text-text-main">
                  Question Navigator
                </h2>
                <span className="text-xs font-mono text-text-muted tabular-nums">
                  {answeredCount}/{quiz.questions.length}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-base border border-black/10 dark:border-white/10 rounded-lg p-2">
                  <span className="text-[10px] text-text-muted block">Answered</span>
                  <span className="text-sm font-bold font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {answeredCount}
                  </span>
                </div>
                <div className="bg-base border border-black/10 dark:border-white/10 rounded-lg p-2">
                  <span className="text-[10px] text-text-muted block">Flagged</span>
                  <span className="text-sm font-bold font-mono text-amber-600 dark:text-amber-400 tabular-nums">
                    {flaggedCount}
                  </span>
                </div>
                <div className="bg-base border border-black/10 dark:border-white/10 rounded-lg p-2">
                  <span className="text-[10px] text-text-muted block">Clues Left</span>
                  <span className="text-sm font-bold font-mono text-text-main tabular-nums">
                    {cluesRemaining}/{MAX_CLUES_PER_ATTEMPT}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {quiz.questions.map((q, idx) => {
                  const isAnswered = userAnswers[q.id] !== undefined;
                  const isFlagged = flaggedQuestions[q.id];
                  const isCurrent = currentQuestionIdx === idx;

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setSlideDirection(idx > currentQuestionIdx ? 'right' : 'left');
                        setCurrentQuestionIdx(idx);
                      }}
                      className={cn(
                        "h-9 rounded-lg text-xs font-semibold tabular-nums transition-colors flex items-center justify-center relative border cursor-pointer",
                        isCurrent
                          ? "bg-warning text-crust border-warning"
                          : isAnswered
                            ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300"
                            : "bg-base border-black/10 dark:border-white/10 text-text-muted hover:border-warning/40 hover:text-text-main"
                      )}
                    >
                      {idx + 1}
                      {isFlagged && (
                        <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-amber-500" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between text-[11px] text-text-muted pt-2 border-t border-black/10 dark:border-white/10">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-warning" /> Current
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/30 border border-emerald-500" /> Done
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500" /> Flagged
                </span>
              </div>

              <p className="text-[11px] text-text-muted text-center">
                Shortcuts: ← / → Move · A–D Answer · F Flag
              </p>

              <button
                type="button"
                onClick={() => setShowConfirmModal(true)}
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-semibold text-xs uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap"
              >
                Finish &amp; Submit
              </button>
            </aside>
          </div>
        )}

        {/* Pre-Submission Confirmation Modal */}
        <AnimatePresence>
          {showConfirmModal && (
            <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-surface border border-warning/40 rounded-3xl p-6 sm:p-8 max-w-md w-full space-y-6 text-center shadow-2xl relative"
              >
                <div className="w-16 h-16 rounded-full bg-warning/10 text-warning border border-warning/30 flex items-center justify-center mx-auto shadow-md">
                  <Trophy size={28} />
                </div>

                <div className="space-y-2">
                  <h3 className="text-2xl font-heading font-black uppercase tracking-tight text-text-main">
                    Ready to Submit?
                  </h3>
                  <p className="text-text-muted text-sm leading-relaxed">
                    Review your progress before officially finalizing your attempt:
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 py-2">
                  <div className="p-3 bg-base border border-black/10 dark:border-white/10 rounded-2xl">
                    <span className="text-[10px] font-mono text-text-muted uppercase block">Answered</span>
                    <span className="text-base font-black text-emerald-400 font-mono">
                      {answeredCount} / {quiz.questions.length}
                    </span>
                  </div>

                  <div className="p-3 bg-base border border-black/10 dark:border-white/10 rounded-2xl">
                    <span className="text-[10px] font-mono text-text-muted uppercase block">Unanswered</span>
                    <span className="text-base font-black text-amber-400 font-mono">
                      {quiz.questions.length - answeredCount}
                    </span>
                  </div>

                  <div className="p-3 bg-base border border-black/10 dark:border-white/10 rounded-2xl">
                    <span className="text-[10px] font-mono text-text-muted uppercase block">Flagged</span>
                    <span className="text-base font-black text-warning font-mono">
                      {flaggedCount}
                    </span>
                  </div>
                </div>

                {quiz.questions.length - answeredCount > 0 && (
                  <div className="p-3 bg-amber-500/10 border border-amber-500/30 text-amber-500 text-xs rounded-xl flex items-center justify-center gap-1.5 font-bold">
                    <AlertTriangle size={14} /> You have {quiz.questions.length - answeredCount} unanswered questions!
                  </div>
                )}

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setShowConfirmModal(false)}
                    className="flex-1 py-3 rounded-xl border border-black/10 dark:border-white/10 text-text-muted hover:text-text-main font-bold text-xs uppercase tracking-wider cursor-pointer"
                  >
                    Review Again
                  </button>
                  <button
                    onClick={handleSubmitQuiz}
                    disabled={submitting}
                    className="flex-1 py-3 rounded-xl bg-warning hover:bg-warning-dark text-crust font-black text-xs uppercase tracking-wider shadow-lg shadow-warning/20 cursor-pointer"
                  >
                    {submitting ? 'Submitting...' : 'Confirm Submit'}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Anti-cheat Warning Modal */}
        <AnimatePresence>
          {showCheatWarningModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-surface border-2 border-red-500/50 rounded-3xl p-8 max-w-sm w-full text-center shadow-2xl shadow-red-500/10"
              >
                <div className="w-16 h-16 rounded-full bg-red-500/10 text-red-500 border border-red-500/30 flex items-center justify-center mx-auto mb-6">
                  <AlertTriangle size={32} />
                </div>
                <h3 className="text-xl font-black uppercase tracking-wider text-red-500 mb-3">
                  Warning: Tab Switch Detected
                </h3>
                <p className="text-sm text-text-muted mb-6">
                  Switching tabs or windows during an active quiz is not allowed. 
                  You have <strong>{3 - tabSwitchWarnings}</strong> warning(s) left. 
                  If you switch again, your quiz will be automatically submitted.
                </p>
                <button
                  onClick={() => setShowCheatWarningModal(false)}
                  className="w-full py-3 rounded-xl bg-red-500 hover:bg-red-600 text-white font-black text-xs uppercase tracking-wider cursor-pointer transition-colors"
                >
                  I Understand
                </button>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Exit / Leave Quiz Warning Modal */}
        <AnimatePresence>
          {showExitWarningModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                className="bg-surface border border-black/15 dark:border-white/15 rounded-3xl p-6 sm:p-8 max-w-sm w-full text-center shadow-2xl relative overflow-hidden"
              >
                <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-500 border border-amber-500/20 flex items-center justify-center mx-auto mb-4">
                  <AlertTriangle size={24} />
                </div>

                <div className="space-y-1.5 mb-6">
                  <h3 className="text-xl font-heading font-black tracking-tight text-text-main">
                    Leave Quiz?
                  </h3>
                  <p className="text-text-muted text-xs leading-relaxed">
                    Your current progress will not be saved.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setShowExitWarningModal(false)}
                    className="flex-1 py-3 rounded-xl bg-warning hover:bg-warning-dark text-crust font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shadow-md"
                  >
                    Keep Solving
                  </button>
                  <button
                    onClick={() => {
                      setShowExitWarningModal(false);
                      setIsSubmitted(true);
                      navigate('/quizzes');
                    }}
                    className="flex-1 py-3 rounded-xl border border-black/10 dark:border-white/10 text-text-muted hover:text-red-500 hover:border-red-500/30 font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
                  >
                    Leave
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Anti-cheat Clipboard Action Notice Toast */}
        <AnimatePresence>
          {showClipboardNotice && !isSubmitted && (
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-red-600 text-white font-bold text-xs sm:text-sm px-5 py-3.5 rounded-2xl shadow-2xl border border-red-400 flex items-center gap-2.5 max-w-md pointer-events-none"
            >
              <AlertTriangle size={18} className="shrink-0 animate-bounce" />
              <span>Copy, cut, and paste actions are strictly disabled during quiz attempts.</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Fullscreen Image Lightbox Modal */}
        <AnimatePresence>
          {fullscreenImage && (
            <div 
              className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
              onClick={() => setFullscreenImage(null)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                transition={{ duration: 0.2 }}
                className="relative max-w-6xl w-full max-h-[95vh] flex flex-col items-center justify-center"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Header bar / Close button */}
                <div className="w-full flex items-center justify-between gap-3 pb-3 text-white">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 rounded-lg bg-warning/20 text-warning border border-warning/30">
                      <Maximize2 size={16} />
                    </span>
                    <span className="text-xs sm:text-sm font-mono font-bold text-slate-200">
                      Full-Size Forensic Diagram View
                    </span>
                  </div>
                  <button
                    onClick={() => setFullscreenImage(null)}
                    className="p-2 sm:px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 transition-all cursor-pointer flex items-center gap-1.5 text-xs font-bold shadow-lg"
                  >
                    <X size={18} />
                    <span className="hidden sm:inline">Close</span>
                  </button>
                </div>

                {/* High-res Image Box */}
                <div className="w-full overflow-auto max-h-[78vh] flex items-center justify-center p-3 rounded-2xl bg-black/80 border border-white/20 shadow-[0_0_50px_rgba(0,0,0,0.8)]">
                  <QuizWatermarkedImage
                    src={fullscreenImage.src}
                    alt={fullscreenImage.caption || "Full Size Forensic Reference"}
                    imgClassName="max-h-[74vh] w-auto max-w-full object-contain rounded-xl shadow-2xl"
                    fallbackText="Failed to load full size diagram"
                    size="lg"
                  />
                </div>

                {/* Caption Footer */}
                {fullscreenImage.caption && (
                  <div className="mt-3 px-4 py-2 bg-white/10 border border-white/15 rounded-xl text-center max-w-3xl">
                    <p className="text-xs sm:text-sm font-mono text-slate-200">
                      {fullscreenImage.caption}
                    </p>
                  </div>
                )}
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

