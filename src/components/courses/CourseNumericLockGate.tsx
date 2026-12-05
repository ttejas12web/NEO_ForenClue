import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Delete, Eye, EyeOff, Lock, RotateCcw, Unlock } from 'lucide-react';

export const COURSE_ACCESS_PIN = '3417';

interface CourseNumericLockGateProps {
  courseTitle: string;
  courseSubtitle?: string;
  onUnlock: () => void;
}

const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
];

export function CourseNumericLockGate({
  courseTitle,
  courseSubtitle = 'FT2601 • Self-Paced Certification Course',
  onUnlock,
}: CourseNumericLockGateProps) {
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();

    const handleWindowKeyDown = (e: KeyboardEvent) => {
      if (document.activeElement === inputRef.current) return;
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        setError(null);
        setPin((prev) => `${prev}${e.key}`.slice(0, 4));
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        setError(null);
        setPin((prev) => prev.slice(0, -1));
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setError(null);
        setPin('');
      }
    };

    window.addEventListener('keydown', handleWindowKeyDown);
    return () => window.removeEventListener('keydown', handleWindowKeyDown);
  }, []);

  const verifyPin = (candidate: string) => {
    const normalized = candidate.replace(/\D/g, '').slice(0, 4);
    if (normalized.length < 4) {
      setError('Enter all 4 digits of the numeric lock password.');
      inputRef.current?.focus();
      return;
    }

    if (normalized === COURSE_ACCESS_PIN) {
      setError(null);
      onUnlock();
      return;
    }

    setError('Incorrect lock password. Please enter the valid 4-digit numeric code.');
    setPin('');
    inputRef.current?.focus();
  };

  const handleDigitPress = (digit: string) => {
    if (pin.length >= 4) return;
    setError(null);
    setPin((prev) => `${prev}${digit}`.slice(0, 4));
  };

  const handleBackspace = () => {
    setError(null);
    setPin((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setError(null);
    setPin('');
    inputRef.current?.focus();
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 4);
    setError(null);
    setPin(digitsOnly);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    verifyPin(pin);
  };

  return (
    <div className="min-h-screen bg-base text-text-main flex flex-col">
      <header className="w-full border-b border-black/10 dark:border-white/10 bg-surface/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            to="/courses"
            className="inline-flex items-center gap-2 text-sm font-semibold text-text-muted hover:text-text-main transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warning rounded-lg px-2 py-1.5"
          >
            <ArrowLeft size={16} />
            <span>Back to Courses</span>
          </Link>
          <span className="text-xs font-mono uppercase tracking-wider text-text-muted truncate">
            Protected Course Access
          </span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10 sm:py-14">
        <section
          aria-labelledby="course-lock-heading"
          className="w-full max-w-md bg-surface border border-black/10 dark:border-white/10 rounded-2xl shadow-xl p-6 sm:p-8"
        >
          <div className="flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-xl bg-warning/15 border border-warning/30 text-warning flex items-center justify-center mb-4">
              <Lock size={22} aria-hidden="true" />
            </div>

            <p className="text-[11px] font-mono font-bold uppercase tracking-widest text-warning mb-1.5">
              {courseSubtitle}
            </p>
            <h1
              id="course-lock-heading"
              className="font-heading text-xl sm:text-2xl font-black text-text-main leading-snug mb-2"
            >
              Enter Course Lock Password
            </h1>
            <p className="text-sm text-text-muted leading-relaxed mb-6">
              Access to <span className="font-semibold text-text-main">{courseTitle}</span> requires the 4-digit numeric passcode before course content opens.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="course-numeric-pin"
                  className="text-xs font-mono font-bold uppercase tracking-wider text-text-muted"
                >
                  4-Digit Numeric Passcode
                </label>
                <button
                  type="button"
                  onClick={() => setShowPin((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-text-main transition-colors cursor-pointer py-0.5 px-1.5 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warning"
                  aria-label={showPin ? 'Hide numeric passcode' : 'Show numeric passcode'}
                >
                  {showPin ? <EyeOff size={14} /> : <Eye size={14} />}
                  <span>{showPin ? 'Hide' : 'Show'}</span>
                </button>
              </div>

              <div
                onClick={() => inputRef.current?.focus()}
                className="relative cursor-text"
              >
                <input
                  ref={inputRef}
                  id="course-numeric-pin"
                  type={showPin ? 'text' : 'password'}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={4}
                  autoComplete="one-time-code"
                  value={pin}
                  onChange={handleInputChange}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'course-lock-error' : undefined}
                  className="sr-only"
                />

                <div className="grid grid-cols-4 gap-3" aria-hidden="true">
                  {[0, 1, 2, 3].map((slotIndex) => {
                    const digit = pin[slotIndex];
                    const isActive = pin.length === slotIndex || (pin.length === 4 && slotIndex === 3);
                    return (
                      <div
                        key={slotIndex}
                        className={`h-14 rounded-xl border flex items-center justify-center font-mono text-2xl font-black tabular-nums transition-colors ${
                          error
                            ? 'border-red-500/70 bg-red-500/5 text-red-500'
                            : isActive
                            ? 'border-warning bg-base text-text-main ring-2 ring-warning/25'
                            : digit
                            ? 'border-warning/50 bg-base text-text-main'
                            : 'border-black/15 dark:border-white/15 bg-base text-text-muted'
                        }`}
                      >
                        {digit ? (showPin ? digit : '•') : ''}
                      </div>
                    );
                  })}
                </div>
              </div>

              {error && (
                <div
                  id="course-lock-error"
                  role="alert"
                  className="mt-3 flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-xs font-medium text-red-600 dark:text-red-400"
                >
                  <AlertCircle size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2.5" role="group" aria-label="Numeric keypad">
              {KEYPAD_ROWS.flat().map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handleDigitPress(digit)}
                  className="min-h-[48px] rounded-xl border border-black/10 dark:border-white/10 bg-base hover:bg-black/5 dark:hover:bg-white/5 active:scale-[0.98] font-mono text-lg font-bold text-text-main tabular-nums transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warning"
                >
                  {digit}
                </button>
              ))}

              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear entered digits"
                className="min-h-[48px] rounded-xl border border-black/10 dark:border-white/10 bg-base hover:bg-black/5 dark:hover:bg-white/5 active:scale-[0.98] text-xs font-mono font-bold uppercase tracking-wider text-text-muted hover:text-text-main flex items-center justify-center gap-1.5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warning"
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>Clear</span>
              </button>

              <button
                type="button"
                onClick={() => handleDigitPress('0')}
                className="min-h-[48px] rounded-xl border border-black/10 dark:border-white/10 bg-base hover:bg-black/5 dark:hover:bg-white/5 active:scale-[0.98] font-mono text-lg font-bold text-text-main tabular-nums transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warning"
              >
                0
              </button>

              <button
                type="button"
                onClick={handleBackspace}
                aria-label="Delete last digit"
                className="min-h-[48px] rounded-xl border border-black/10 dark:border-white/10 bg-base hover:bg-black/5 dark:hover:bg-white/5 active:scale-[0.98] text-text-muted hover:text-text-main flex items-center justify-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warning"
              >
                <Delete size={18} aria-hidden="true" />
              </button>
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-warning hover:bg-warning/90 active:scale-[0.99] text-crust font-heading font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-warning focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              <Unlock size={17} aria-hidden="true" />
              <span>Unlock Course Content</span>
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}
