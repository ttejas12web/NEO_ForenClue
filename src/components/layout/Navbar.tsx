import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  LogOut,
  User as UserIcon,
  Sun,
  Moon,
  ChevronDown,
  BookOpen,
  Video,
  Award,
  ShieldCheck,
  Users,
  GraduationCap,
  Trophy,
  Microscope,
  LogIn,
  AlertCircle,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { Logo } from '@/components/ui/Logo';
import { useAuth } from '@/contexts/AuthContext';

const mainDirectLinks = [
  { name: 'Home', path: '/' },
  { name: 'Cases', path: '/cases' },
  { name: 'Colleges', path: '/colleges' },
  { name: 'Ebooks', path: '/ebooks' },
];

const resourcesDropdown = [
  {
    name: 'Courses & Training',
    description: 'Certified forensic & cyber curricula',
    path: '/courses',
    icon: BookOpen,
  },
  {
    name: 'Quizzes & Challenges',
    description: 'UGC-NET, NFAT & FACT practice tests',
    path: '/quizzes',
    icon: Trophy,
  },
  {
    name: 'Webinars & Events',
    description: 'Live expert sessions & recordings',
    path: '/webinar',
    icon: Video,
  },
  {
    name: 'Virtual Lab Simulations',
    description: '3D microscopy & spectrophotometry labs',
    path: '/simulations',
    icon: Microscope,
  },
];

const verifyDropdown = [
  {
    name: 'Certificate Verification',
    description: 'Validate academic & training credentials',
    path: '/certificate',
    icon: Award,
  },
  {
    name: 'ID Card Verification',
    description: 'Verify official ForenClue personnel IDs',
    path: '/employees',
    icon: ShieldCheck,
  },
];

const teamDropdown = [
  {
    name: 'Volunteers',
    description: 'Forensic outreach & community contributors',
    path: '/volunteers',
    icon: Users,
  },
  {
    name: 'Campus Ambassadors',
    description: 'University student chapter representatives',
    path: '/ambassadors',
    icon: GraduationCap,
  },
];

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMobileResourcesOpen, setIsMobileResourcesOpen] = useState(false);
  const [isMobileVerifyOpen, setIsMobileVerifyOpen] = useState(false);
  const [isMobileTeamOpen, setIsMobileTeamOpen] = useState(false);
  const [quotaError, setQuotaError] = useState<string | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('theme');
    return saved ? saved !== 'light' : true;
  });

  useEffect(() => {
    const handleQuotaExceeded = (e: Event) => {
      const customEvent = e as CustomEvent;
      setQuotaError(
        customEvent.detail?.message || 'Firestore daily write quota exceeded.'
      );
    };
    window.addEventListener(
      'firestore-quota-exceeded',
      handleQuotaExceeded as EventListener
    );
    return () => {
      window.removeEventListener(
        'firestore-quota-exceeded',
        handleQuotaExceeded as EventListener
      );
    };
  }, []);

  useEffect(() => {
    if (
      ['/courses', '/quizzes', '/webinar', '/simulations'].some(
        (p) =>
          location.pathname === p || location.pathname.startsWith(p + '/')
      )
    ) {
      setIsMobileResourcesOpen(true);
    }
    if (['/certificate', '/employees'].includes(location.pathname)) {
      setIsMobileVerifyOpen(true);
    }
    if (['/volunteers', '/ambassadors'].includes(location.pathname)) {
      setIsMobileTeamOpen(true);
    }
  }, [location.pathname]);

  const toggleTheme = () => {
    const root = document.documentElement;
    root.classList.add('theme-transitioning');
    setIsDark((prev) => !prev);

    if ((window as any).__themeTransitionTimer) {
      clearTimeout((window as any).__themeTransitionTimer);
    }
    (window as any).__themeTransitionTimer = window.setTimeout(() => {
      root.classList.remove('theme-transitioning');
    }, 450);
  };

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.remove('light');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.add('light');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setIsOpen(false);
      }
    };

    const handleOrientationChange = () => {
      setIsOpen(false);
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleOrientationChange);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleOrientationChange);
    };
  }, []);

  const isActiveRoute = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return (
      location.pathname === path || location.pathname.startsWith(path + '/')
    );
  };

  const isResourcesActive = resourcesDropdown.some((item) =>
    isActiveRoute(item.path)
  );
  const isVerifyActive = verifyDropdown.some((item) =>
    isActiveRoute(item.path)
  );
  const isTeamActive = teamDropdown.some((item) => isActiveRoute(item.path));

  if (location.pathname.startsWith('/admin')) {
    return null;
  }

  return (
    <nav
      aria-label="Main Navigation"
      className="print:hidden fixed top-0 left-0 right-0 z-50 bg-crust/95 backdrop-blur-md border-b border-black/10 dark:border-white/10"
    >
      {quotaError && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 text-amber-300 px-4 py-2 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 max-w-7xl mx-auto truncate">
            <AlertCircle size={14} className="shrink-0 text-amber-400" />
            <span className="truncate">
              <strong>Firestore Quota Notice:</strong> Free daily write limit
              reached. Database writes may be temporarily restricted. (
              {quotaError})
            </span>
          </div>
          <button
            onClick={() => setQuotaError(null)}
            className="text-amber-300 hover:text-white p-1 shrink-0"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-3 xs:px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 h-20">
          {/* Brand Zone */}
          <div className="flex items-center min-w-0 shrink-0">
            <Link
              to="/"
              className="group flex flex-col justify-center min-w-0 py-1 focus:outline-none"
            >
              <div className="flex flex-col items-start min-w-0">
                <Logo
                  christmasDecoration
                  imgClassName="h-9 xs:h-10 sm:h-11 lg:h-12 transition-transform duration-200 group-hover:scale-[1.01]"
                />
                <span className="text-[8px] xs:text-[9px] sm:text-[10px] text-text-muted uppercase tracking-wider xs:tracking-widest mt-0.5 font-bold group-hover:text-warning transition-colors whitespace-nowrap select-none">
                  Your Partner in Forensic Precision
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation Bar: Home, Cases, Colleges, Ebooks, Resources, Verify, Team, About Us */}
          <div className="hidden lg:flex items-center gap-1 xl:gap-1.5">
            {mainDirectLinks.map((link) => {
              const active = isActiveRoute(link.path);
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={cn(
                    'relative px-2.5 xl:px-3 py-2 text-[13px] xl:text-sm font-medium transition-colors rounded-md whitespace-nowrap shrink-0',
                    active
                      ? 'text-warning font-semibold'
                      : 'text-text-main dark:text-white/90 hover:text-warning hover:bg-black/5 dark:hover:bg-white/5'
                  )}
                >
                  {link.name}
                  {active && (
                    <span className="absolute inset-x-2.5 -bottom-[1px] h-0.5 bg-warning rounded-full" />
                  )}
                </Link>
              );
            })}

            {/* Resources Dropdown */}
            <div className="relative group/resources">
              <button
                type="button"
                className={cn(
                  'relative flex items-center gap-1 px-2.5 xl:px-3 py-2 text-[13px] xl:text-sm font-medium transition-colors rounded-md whitespace-nowrap shrink-0 cursor-pointer',
                  isResourcesActive
                    ? 'text-warning font-semibold'
                    : 'text-text-main dark:text-white/90 hover:text-warning hover:bg-black/5 dark:hover:bg-white/5'
                )}
              >
                <span>Resources</span>
                <ChevronDown
                  size={14}
                  className="text-text-muted group-hover/resources:text-warning transition-transform duration-200 group-hover/resources:rotate-180"
                />
                {isResourcesActive && (
                  <span className="absolute inset-x-2.5 -bottom-[1px] h-0.5 bg-warning rounded-full" />
                )}
              </button>

              <div className="absolute left-0 top-full pt-2.5 opacity-0 invisible translate-y-1 group-hover/resources:opacity-100 group-hover/resources:visible group-hover/resources:translate-y-0 transition-all duration-150 z-50">
                <div className="w-72 bg-surface border border-black/10 dark:border-white/10 rounded-xl shadow-2xl overflow-hidden p-1.5">
                  {resourcesDropdown.map((item) => {
                    const Icon = item.icon;
                    const active = isActiveRoute(item.path);
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        className={cn(
                          'flex items-start gap-3 px-3 py-2.5 rounded-lg transition-colors group/item',
                          active
                            ? 'bg-warning/10 text-warning'
                            : 'hover:bg-black/5 dark:hover:bg-white/5 text-text-main'
                        )}
                      >
                        <div
                          className={cn(
                            'mt-0.5 p-2 rounded-lg border transition-colors shrink-0',
                            active
                              ? 'bg-warning/20 border-warning/40 text-warning'
                              : 'bg-crust/60 border-black/10 dark:border-white/10 text-warning/80 group-hover/item:border-warning/30 group-hover/item:text-warning'
                          )}
                        >
                          <Icon size={16} />
                        </div>
                        <div className="min-w-0">
                          <div
                            className={cn(
                              'text-sm font-semibold leading-tight transition-colors',
                              active
                                ? 'text-warning'
                                : 'text-text-main group-hover/item:text-warning'
                            )}
                          >
                            {item.name}
                          </div>
                          <p className="text-[11px] text-text-muted mt-0.5 leading-snug">
                            {item.description}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Verify Dropdown */}
            <div className="relative group/verify">
              <button
                type="button"
                className={cn(
                  'relative flex items-center gap-1 px-2.5 xl:px-3 py-2 text-[13px] xl:text-sm font-medium transition-colors rounded-md whitespace-nowrap shrink-0 cursor-pointer',
                  isVerifyActive
                    ? 'text-warning font-semibold'
                    : 'text-text-main dark:text-white/90 hover:text-warning hover:bg-black/5 dark:hover:bg-white/5'
                )}
              >
                <span>Verify</span>
                <ChevronDown
                  size={14}
                  className="text-text-muted group-hover/verify:text-warning transition-transform duration-200 group-hover/verify:rotate-180"
                />
                {isVerifyActive && (
                  <span className="absolute inset-x-2.5 -bottom-[1px] h-0.5 bg-warning rounded-full" />
                )}
              </button>

              <div className="absolute left-0 top-full pt-2.5 opacity-0 invisible translate-y-1 group-hover/verify:opacity-100 group-hover/verify:visible group-hover/verify:translate-y-0 transition-all duration-150 z-50">
                <div className="w-72 bg-surface border border-black/10 dark:border-white/10 rounded-xl shadow-2xl overflow-hidden p-1.5">
                  {verifyDropdown.map((item) => {
                    const Icon = item.icon;
                    const active = isActiveRoute(item.path);
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        className={cn(
                          'flex items-start gap-3 px-3 py-2.5 rounded-lg transition-colors group/item',
                          active
                            ? 'bg-warning/10 text-warning'
                            : 'hover:bg-black/5 dark:hover:bg-white/5 text-text-main'
                        )}
                      >
                        <div
                          className={cn(
                            'mt-0.5 p-2 rounded-lg border transition-colors shrink-0',
                            active
                              ? 'bg-warning/20 border-warning/40 text-warning'
                              : 'bg-crust/60 border-black/10 dark:border-white/10 text-warning/80 group-hover/item:border-warning/30 group-hover/item:text-warning'
                          )}
                        >
                          <Icon size={16} />
                        </div>
                        <div className="min-w-0">
                          <div
                            className={cn(
                              'text-sm font-semibold leading-tight transition-colors',
                              active
                                ? 'text-warning'
                                : 'text-text-main group-hover/item:text-warning'
                            )}
                          >
                            {item.name}
                          </div>
                          <p className="text-[11px] text-text-muted mt-0.5 leading-snug">
                            {item.description}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Team Dropdown */}
            <div className="relative group/team">
              <button
                type="button"
                className={cn(
                  'relative flex items-center gap-1 px-2.5 xl:px-3 py-2 text-[13px] xl:text-sm font-medium transition-colors rounded-md whitespace-nowrap shrink-0 cursor-pointer',
                  isTeamActive
                    ? 'text-warning font-semibold'
                    : 'text-text-main dark:text-white/90 hover:text-warning hover:bg-black/5 dark:hover:bg-white/5'
                )}
              >
                <span>Team</span>
                <ChevronDown
                  size={14}
                  className="text-text-muted group-hover/team:text-warning transition-transform duration-200 group-hover/team:rotate-180"
                />
                {isTeamActive && (
                  <span className="absolute inset-x-2.5 -bottom-[1px] h-0.5 bg-warning rounded-full" />
                )}
              </button>

              <div className="absolute right-0 top-full pt-2.5 opacity-0 invisible translate-y-1 group-hover/team:opacity-100 group-hover/team:visible group-hover/team:translate-y-0 transition-all duration-150 z-50">
                <div className="w-72 bg-surface border border-black/10 dark:border-white/10 rounded-xl shadow-2xl overflow-hidden p-1.5">
                  {teamDropdown.map((item) => {
                    const Icon = item.icon;
                    const active = isActiveRoute(item.path);
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        className={cn(
                          'flex items-start gap-3 px-3 py-2.5 rounded-lg transition-colors group/item',
                          active
                            ? 'bg-warning/10 text-warning'
                            : 'hover:bg-black/5 dark:hover:bg-white/5 text-text-main'
                        )}
                      >
                        <div
                          className={cn(
                            'mt-0.5 p-2 rounded-lg border transition-colors shrink-0',
                            active
                              ? 'bg-warning/20 border-warning/40 text-warning'
                              : 'bg-crust/60 border-black/10 dark:border-white/10 text-warning/80 group-hover/item:border-warning/30 group-hover/item:text-warning'
                          )}
                        >
                          <Icon size={16} />
                        </div>
                        <div className="min-w-0">
                          <div
                            className={cn(
                              'text-sm font-semibold leading-tight transition-colors',
                              active
                                ? 'text-warning'
                                : 'text-text-main group-hover/item:text-warning'
                            )}
                          >
                            {item.name}
                          </div>
                          <p className="text-[11px] text-text-muted mt-0.5 leading-snug">
                            {item.description}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* About Us Direct Link */}
            <Link
              to="/about"
              className={cn(
                'relative px-2.5 xl:px-3 py-2 text-[13px] xl:text-sm font-medium transition-colors rounded-md whitespace-nowrap shrink-0',
                isActiveRoute('/about')
                  ? 'text-warning font-semibold'
                  : 'text-text-main dark:text-white/90 hover:text-warning hover:bg-black/5 dark:hover:bg-white/5'
              )}
            >
              About Us
              {isActiveRoute('/about') && (
                <span className="absolute inset-x-2.5 -bottom-[1px] h-0.5 bg-warning rounded-full" />
              )}
            </Link>
          </div>

          {/* Desktop Action Zone: Theme Switch & Account */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg text-text-muted hover:text-warning hover:bg-black/5 dark:hover:bg-white/5 border border-transparent hover:border-black/10 dark:hover:border-white/10 transition-colors relative overflow-hidden cursor-pointer"
              aria-label={
                isDark ? 'Switch to light mode' : 'Switch to dark mode'
              }
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={isDark ? 'dark' : 'light'}
                  initial={{ rotate: -90, scale: 0.6, opacity: 0 }}
                  animate={{ rotate: 0, scale: 1, opacity: 1 }}
                  exit={{ rotate: 90, scale: 0.6, opacity: 0 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className="flex items-center justify-center"
                >
                  {isDark ? (
                    <Sun
                      size={18}
                      className="text-amber-400 hover:text-amber-300"
                    />
                  ) : (
                    <Moon
                      size={18}
                      className="text-sky-500 hover:text-sky-600"
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </button>

            {user ? (
              <div className="relative group/nav-dropdown">
                <Link
                  to="/dashboard"
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface border border-black/10 dark:border-white/10 hover:border-warning/40 transition-colors group/profile"
                >
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'User'}
                      className="w-6 h-6 rounded-full object-cover"
                    />
                  ) : (
                    <UserIcon
                      size={17}
                      className="text-text-muted group-hover/profile:text-warning"
                    />
                  )}
                  <span className="text-xs font-semibold text-text-main max-w-[90px] truncate group-hover/profile:text-warning transition-colors">
                    Dashboard
                  </span>
                  <ChevronDown
                    size={13}
                    className="text-text-muted group-hover/profile:text-warning transition-transform duration-200 group-hover/nav-dropdown:rotate-180"
                  />
                </Link>

                <div className="absolute right-0 top-full pt-2 opacity-0 invisible group-hover/nav-dropdown:opacity-100 group-hover/nav-dropdown:visible transition-all duration-150 z-50">
                  <div className="w-48 bg-surface border border-black/10 dark:border-white/10 rounded-xl shadow-2xl overflow-hidden py-1.5">
                    <Link
                      to="/profile"
                      className="block px-4 py-2 text-sm text-text-muted hover:text-warning hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                    >
                      View Profile
                    </Link>
                    <button
                      onClick={async () => {
                        await logout();
                        navigate('/');
                      }}
                      className="w-full text-left flex items-center gap-2 px-4 py-2 text-sm text-text-muted hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                    >
                      <LogOut size={14} />
                      Sign Out
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <Link
                to="/login"
                className="px-4 py-2 bg-warning text-black hover:bg-warning-dark font-extrabold text-xs uppercase tracking-wider rounded-lg transition-all shadow-md shadow-warning/20 flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer active:scale-95"
              >
                <LogIn size={15} className="shrink-0" />
                <span>Sign In</span>
              </Link>
            )}
          </div>

          {/* Mobile & Tablet action controls */}
          <div
            data-admin-editor-ignore="true"
            className="flex lg:hidden items-center gap-1.5 xs:gap-2 shrink-0 ml-auto"
          >
            <button
              type="button"
              onClick={toggleTheme}
              className="w-9 h-9 xs:w-10 xs:h-10 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl text-text-main hover:text-warning bg-surface/80 hover:bg-surface border border-black/10 dark:border-white/10 hover:border-warning/40 transition-all duration-200 cursor-pointer relative overflow-hidden flex items-center justify-center shrink-0 active:scale-95 shadow-xs touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-warning"
              aria-label={
                isDark ? 'Switch to light mode' : 'Switch to dark mode'
              }
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={isDark ? 'dark' : 'light'}
                  initial={{ rotate: -90, scale: 0.6, opacity: 0 }}
                  animate={{ rotate: 0, scale: 1, opacity: 1 }}
                  exit={{ rotate: 90, scale: 0.6, opacity: 0 }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  className="flex items-center justify-center"
                >
                  {isDark ? (
                    <Sun className="w-4.5 h-4.5 xs:w-5 xs:h-5 sm:w-5.5 sm:h-5.5 text-amber-400" />
                  ) : (
                    <Moon className="w-4.5 h-4.5 xs:w-5 xs:h-5 sm:w-5.5 sm:h-5.5 text-sky-500" />
                  )}
                </motion.div>
              </AnimatePresence>
            </button>

            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              aria-label={
                isOpen ? 'Close navigation menu' : 'Open navigation menu'
              }
              aria-expanded={isOpen}
              className={cn(
                'w-9 h-9 xs:w-10 xs:h-10 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl transition-all duration-200 flex items-center justify-center shrink-0 cursor-pointer active:scale-95 shadow-xs touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-warning',
                isOpen
                  ? 'bg-warning text-black border border-warning font-bold shadow-md shadow-warning/20'
                  : 'bg-surface/80 hover:bg-surface text-text-main hover:text-warning border border-black/10 dark:border-white/10 hover:border-warning/40'
              )}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={isOpen ? 'open' : 'closed'}
                  initial={{ rotate: -45, opacity: 0, scale: 0.8 }}
                  animate={{ rotate: 0, opacity: 1, scale: 1 }}
                  exit={{ rotate: 45, opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.18, ease: 'easeOut' }}
                  className="flex items-center justify-center"
                >
                  {isOpen ? (
                    <X
                      className="w-5 h-5 xs:w-5.5 xs:h-5.5 text-black"
                      strokeWidth={2.5}
                    />
                  ) : (
                    <Menu
                      className="w-5 h-5 xs:w-5.5 xs:h-5.5"
                      strokeWidth={2.2}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="lg:hidden bg-crust/98 backdrop-blur-xl border-b border-black/10 dark:border-white/10 overflow-y-auto overscroll-contain max-h-[calc(100dvh-5rem)] shadow-2xl"
            style={{ WebkitOverflowScrolling: 'touch' }}
          >
            <div className="px-3 xs:px-4 py-3 sm:py-4 space-y-1 pb-[calc(2rem+env(safe-area-inset-bottom,0px))]">
              {mainDirectLinks.map((link) => {
                const active = isActiveRoute(link.path);
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    onClick={() => setIsOpen(false)}
                    className={cn(
                      'flex items-center justify-between px-3.5 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base font-semibold transition-all rounded-lg border',
                      active
                        ? 'text-warning font-bold bg-warning/10 border-warning/30'
                        : 'border-transparent text-text-main dark:text-white hover:text-warning hover:bg-black/5 dark:hover:bg-white/5'
                    )}
                  >
                    <span>{link.name}</span>
                  </Link>
                );
              })}

              {/* Resources Accordion on Mobile */}
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() =>
                    setIsMobileResourcesOpen(!isMobileResourcesOpen)
                  }
                  className={cn(
                    'w-full flex items-center justify-between px-3.5 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base font-semibold transition-all text-left rounded-lg border',
                    isResourcesActive
                      ? 'text-warning font-bold bg-warning/10 border-warning/30'
                      : 'border-transparent text-text-main dark:text-white hover:text-warning hover:bg-black/5 dark:hover:bg-white/5'
                  )}
                >
                  <span>Resources</span>
                  <ChevronDown
                    size={17}
                    className={cn(
                      'transition-transform duration-200 text-text-muted',
                      isMobileResourcesOpen && 'rotate-180 text-warning'
                    )}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isMobileResourcesOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="pl-3 xs:pl-4 space-y-1 overflow-hidden"
                    >
                      {resourcesDropdown.map((link) => {
                        const Icon = link.icon;
                        const active = isActiveRoute(link.path);
                        return (
                          <Link
                            key={link.path}
                            to={link.path}
                            onClick={() => setIsOpen(false)}
                            className={cn(
                              'flex items-center gap-2.5 px-3 py-2.5 text-xs sm:text-sm font-medium transition-colors rounded-lg',
                              active
                                ? 'text-warning font-bold bg-warning/10'
                                : 'text-text-muted hover:text-warning hover:bg-black/5 dark:hover:bg-white/5'
                            )}
                          >
                            <Icon
                              size={15}
                              className={
                                active ? 'text-warning' : 'text-warning/70'
                              }
                            />
                            <span>{link.name}</span>
                          </Link>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Verify Accordion on Mobile */}
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setIsMobileVerifyOpen(!isMobileVerifyOpen)}
                  className={cn(
                    'w-full flex items-center justify-between px-3.5 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base font-semibold transition-all text-left rounded-lg border',
                    isVerifyActive
                      ? 'text-warning font-bold bg-warning/10 border-warning/30'
                      : 'border-transparent text-text-main dark:text-white hover:text-warning hover:bg-black/5 dark:hover:bg-white/5'
                  )}
                >
                  <span>Verify</span>
                  <ChevronDown
                    size={17}
                    className={cn(
                      'transition-transform duration-200 text-text-muted',
                      isMobileVerifyOpen && 'rotate-180 text-warning'
                    )}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isMobileVerifyOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="pl-3 xs:pl-4 space-y-1 overflow-hidden"
                    >
                      {verifyDropdown.map((link) => {
                        const Icon = link.icon;
                        const active = isActiveRoute(link.path);
                        return (
                          <Link
                            key={link.path}
                            to={link.path}
                            onClick={() => setIsOpen(false)}
                            className={cn(
                              'flex items-center gap-2.5 px-3 py-2.5 text-xs sm:text-sm font-medium transition-colors rounded-lg',
                              active
                                ? 'text-warning font-bold bg-warning/10'
                                : 'text-text-muted hover:text-warning hover:bg-black/5 dark:hover:bg-white/5'
                            )}
                          >
                            <Icon
                              size={15}
                              className={
                                active ? 'text-warning' : 'text-warning/70'
                              }
                            />
                            <span>{link.name}</span>
                          </Link>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Team Accordion on Mobile */}
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setIsMobileTeamOpen(!isMobileTeamOpen)}
                  className={cn(
                    'w-full flex items-center justify-between px-3.5 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base font-semibold transition-all text-left rounded-lg border',
                    isTeamActive
                      ? 'text-warning font-bold bg-warning/10 border-warning/30'
                      : 'border-transparent text-text-main dark:text-white hover:text-warning hover:bg-black/5 dark:hover:bg-white/5'
                  )}
                >
                  <span>Team</span>
                  <ChevronDown
                    size={17}
                    className={cn(
                      'transition-transform duration-200 text-text-muted',
                      isMobileTeamOpen && 'rotate-180 text-warning'
                    )}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isMobileTeamOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="pl-3 xs:pl-4 space-y-1 overflow-hidden"
                    >
                      {teamDropdown.map((link) => {
                        const Icon = link.icon;
                        const active = isActiveRoute(link.path);
                        return (
                          <Link
                            key={link.path}
                            to={link.path}
                            onClick={() => setIsOpen(false)}
                            className={cn(
                              'flex items-center gap-2.5 px-3 py-2.5 text-xs sm:text-sm font-medium transition-colors rounded-lg',
                              active
                                ? 'text-warning font-bold bg-warning/10'
                                : 'text-text-muted hover:text-warning hover:bg-black/5 dark:hover:bg-white/5'
                            )}
                          >
                            <Icon
                              size={15}
                              className={
                                active ? 'text-warning' : 'text-warning/70'
                              }
                            />
                            <span>{link.name}</span>
                          </Link>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* About Us */}
              <Link
                to="/about"
                onClick={() => setIsOpen(false)}
                className={cn(
                  'flex items-center justify-between px-3.5 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base font-semibold transition-all rounded-lg border',
                  isActiveRoute('/about')
                    ? 'text-warning font-bold bg-warning/10 border-warning/30'
                    : 'border-transparent text-text-main dark:text-white hover:text-warning hover:bg-black/5 dark:hover:bg-white/5'
                )}
              >
                <span>About Us</span>
              </Link>

              {user ? (
                <div className="mt-4 pt-4 border-t border-black/10 dark:border-white/10 space-y-2">
                  <Link
                    to="/dashboard"
                    onClick={() => setIsOpen(false)}
                    className="flex items-center gap-3 p-3 rounded-xl bg-surface/60 hover:bg-surface border border-black/5 dark:border-white/5 transition-all group"
                  >
                    {user.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt={user.displayName || 'User'}
                        className="w-10 h-10 rounded-full object-cover shrink-0 ring-2 ring-warning/30"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-surface-hover flex items-center justify-center shrink-0 border border-black/10 dark:border-white/10">
                        <UserIcon
                          size={20}
                          className="text-text-muted transition-colors group-hover:text-warning"
                        />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-text-main group-hover:text-warning transition-colors truncate">
                        {user.displayName || 'User'}
                      </p>
                      <p className="text-[10px] text-text-muted uppercase tracking-widest font-mono">
                        View Dashboard &rarr;
                      </p>
                    </div>
                  </Link>
                  <Link
                    to="/profile"
                    onClick={() => setIsOpen(false)}
                    className="block px-3.5 py-2.5 font-medium text-sm text-text-main dark:text-white hover:text-warning hover:bg-black/5 dark:hover:bg-white/5 transition-colors rounded-lg"
                  >
                    User Profile
                  </Link>
                  <button
                    onClick={async () => {
                      await logout();
                      setIsOpen(false);
                      navigate('/');
                    }}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-text-muted font-bold text-sm hover:text-red-400 hover:bg-red-500/10 transition-colors rounded-lg cursor-pointer"
                  >
                    <LogOut size={16} />
                    <span>Sign Out</span>
                  </button>
                </div>
              ) : (
                <div className="pt-2">
                  <Link
                    to="/login"
                    onClick={() => setIsOpen(false)}
                    className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-warning text-black font-extrabold text-xs uppercase tracking-wider rounded-xl hover:bg-warning-dark active:scale-[0.98] transition-all shadow-md shadow-warning/20 whitespace-nowrap cursor-pointer"
                  >
                    <LogIn size={16} className="shrink-0" />
                    <span>Sign In / Log In</span>
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
