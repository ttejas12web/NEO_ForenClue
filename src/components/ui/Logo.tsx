import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';

interface LogoProps {
  className?: string;
  imgClassName?: string;
  newYearDecoration?: boolean;
}

export function Logo({ className, imgClassName, newYearDecoration = false }: LogoProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className={cn('relative inline-flex items-center shrink-0 select-none group/logo', className)}>
      <img
        src="https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEj7yfh9aP-3k7exKSgvW9ynV7lb9j62shvwJrpkiEi_9yiWUSxntW5Poc-MOXQCA0fd635VLo8C35glEPFtlSByqxDDepzEAX6D5T4SzFX-8fyKDIoo7_wV3EXH6u-UDF6P344Q4RRlRFY-qfqITWnuSXa7feb89eDlR9SCODoodogdY89rBez2K7fOiQI/s372/4b5616a4-6069-44a7-ba52-88f965165067.png"
        alt="ForenClue Logo"
        className={cn(
          'relative z-10 h-9.5 xs:h-10.5 sm:h-12 lg:h-14 w-auto object-contain shrink-0 select-none',
          imgClassName
        )}
      />

      {newYearDecoration && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none ml-2 xs:ml-2.5 sm:ml-3 inline-flex items-center gap-2 xs:gap-2.5 sm:gap-3 shrink-0"
        >
          {/* Tapered Champagne-Gold Vertical Divider with Draw & Subtle Breath */}
          <motion.span
            initial={prefersReducedMotion ? undefined : { scaleY: 0, opacity: 0 }}
            animate={
              prefersReducedMotion
                ? undefined
                : { scaleY: 1, opacity: [0.65, 1, 0.65] }
            }
            transition={
              prefersReducedMotion
                ? undefined
                : {
                    scaleY: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
                    opacity: { duration: 3.6, repeat: Infinity, ease: 'easeInOut' },
                  }
            }
            className="h-6 sm:h-7 w-px origin-center bg-gradient-to-b from-transparent via-amber-500/75 dark:via-amber-300/75 to-transparent"
          />

          {/* Minimalist New Year 2027 Monogram Lockup */}
          <div className="relative flex flex-col items-start justify-center leading-none pr-1.5">
            <motion.span
              initial={prefersReducedMotion ? undefined : { opacity: 0, x: -4 }}
              animate={prefersReducedMotion ? undefined : { opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center gap-1 text-[6.5px] xs:text-[7px] sm:text-[7.5px] font-semibold uppercase tracking-[0.24em] text-amber-700/85 dark:text-amber-300/85 whitespace-nowrap"
            >
              New Year
            </motion.span>

            {/* 2027 with Brushed-Gold Foil Shimmer Sweep */}
            <motion.span
              initial={prefersReducedMotion ? undefined : { opacity: 0, y: 3 }}
              animate={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="relative mt-0.5 inline-block overflow-hidden font-heading text-[12px] xs:text-[13px] sm:text-[15px] font-bold tracking-[0.16em]"
            >
              <span className="bg-gradient-to-r from-amber-700 via-amber-500 to-yellow-600 dark:from-amber-200 dark:via-yellow-100 dark:to-amber-400 bg-clip-text text-transparent">
                2027
              </span>
              {!prefersReducedMotion && (
                <motion.span
                  initial={{ x: '-130%' }}
                  animate={{ x: '190%' }}
                  transition={{
                    duration: 1.35,
                    repeat: Infinity,
                    repeatDelay: 3.4,
                    ease: [0.4, 0, 0.2, 1],
                  }}
                  className="absolute inset-y-0 -left-2 w-6 -skew-x-20 bg-gradient-to-r from-transparent via-white/70 dark:via-white/60 to-transparent mix-blend-overlay"
                />
              )}
            </motion.span>

            {/* Delicate Tapered Gold Underline with Draw-In & Soft Glow Pulse */}
            <motion.span
              initial={prefersReducedMotion ? undefined : { scaleX: 0, opacity: 0 }}
              animate={
                prefersReducedMotion
                  ? undefined
                  : { scaleX: 1, opacity: [0.6, 1, 0.6] }
              }
              transition={
                prefersReducedMotion
                  ? undefined
                  : {
                      scaleX: { duration: 0.65, delay: 0.28, ease: [0.22, 1, 0.36, 1] },
                      opacity: { duration: 3.2, delay: 0.6, repeat: Infinity, ease: 'easeInOut' },
                    }
              }
              className="mt-0.5 h-px w-full origin-left bg-gradient-to-r from-amber-500/75 via-yellow-300/90 to-transparent dark:from-amber-300/80 dark:via-yellow-100/90 dark:to-transparent"
            />

            {/* Primary Champagne Four-Point Glint */}
            <motion.svg
              viewBox="0 0 16 16"
              initial={prefersReducedMotion ? undefined : { scale: 0.4, opacity: 0, rotate: 0 }}
              animate={
                prefersReducedMotion
                  ? undefined
                  : {
                      scale: [0.75, 1.15, 0.75],
                      opacity: [0.45, 1, 0.45],
                      rotate: [0, 45, 90],
                    }
              }
              transition={
                prefersReducedMotion
                  ? undefined
                  : {
                      duration: 3.4,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }
              }
              className="absolute -top-1.5 -right-1 w-2.5 h-2.5 text-amber-500 dark:text-amber-200 drop-shadow-[0_0_5px_rgba(251,191,36,0.7)] transition-transform duration-300 group-hover/logo:scale-125"
            >
              <path
                fill="currentColor"
                d="M8 0.5 L9.3 6.7 L15.5 8 L9.3 9.3 L8 15.5 L6.7 9.3 L0.5 8 L6.7 6.7 Z"
              />
            </motion.svg>

            {/* Secondary Subtle Glint (Phase-Offset) */}
            {!prefersReducedMotion && (
              <motion.svg
                viewBox="0 0 16 16"
                initial={{ scale: 0.3, opacity: 0 }}
                animate={{
                  scale: [0.35, 0.9, 0.35],
                  opacity: [0.15, 0.85, 0.15],
                }}
                transition={{
                  duration: 2.8,
                  delay: 1.4,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="absolute bottom-0 -left-1 w-1.5 h-1.5 text-amber-400 dark:text-yellow-100 drop-shadow-[0_0_4px_rgba(251,191,36,0.6)]"
              >
                <path
                  fill="currentColor"
                  d="M8 0.5 L9.3 6.7 L15.5 8 L9.3 9.3 L8 15.5 L6.7 9.3 L0.5 8 L6.7 6.7 Z"
                />
              </motion.svg>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
