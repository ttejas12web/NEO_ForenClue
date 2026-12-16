import { cn } from '@/lib/utils';

interface LogoProps {
  className?: string;
  imgClassName?: string;
  christmasDecoration?: boolean;
}

export function Logo({ className, imgClassName, christmasDecoration = false }: LogoProps) {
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

      {christmasDecoration && (
        <>
          {/* Festive Santa Hat perched on the top-left of the header logo */}
          <svg
            aria-hidden="true"
            viewBox="0 0 64 56"
            className="pointer-events-none select-none absolute -top-2.5 -left-2 xs:-left-2.5 z-20 w-7 h-6 sm:w-8 sm:h-7 -rotate-18 drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)] transition-transform duration-300 group-hover/logo:-rotate-12"
          >
            <defs>
              <linearGradient id="fc-santa-red" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f87171" />
                <stop offset="45%" stopColor="#dc2626" />
                <stop offset="100%" stopColor="#991b1b" />
              </linearGradient>
              <linearGradient id="fc-santa-fur" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#e2e8f0" />
              </linearGradient>
            </defs>
            {/* Red Hat Body */}
            <path
              d="M12 38 C14 20, 26 8, 45 9 C51 9.5, 54 14, 52 21 C47 18, 41 18, 38 23 C36 27, 41 34, 44 38 Z"
              fill="url(#fc-santa-red)"
              stroke="#7f1d1d"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            {/* Soft Inner Fold Highlight */}
            <path
              d="M17 35 C20 22, 29 14, 42 13"
              fill="none"
              stroke="#fca5a5"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.5"
            />
            {/* Fluffy White Pom-Pom */}
            <circle cx="52" cy="21" r="6.5" fill="url(#fc-santa-fur)" stroke="#cbd5e1" strokeWidth="1" />
            <circle cx="50.5" cy="19.5" r="2" fill="#ffffff" opacity="0.85" />
            {/* Scalloped Fur Trim Cuff */}
            <path
              d="M7 39 C7 35, 13 33, 19 35 C24 33, 30 33, 35 35 C41 33, 47 35, 47 39 C47 44, 41 46, 35 45 C30 46, 24 46, 19 45 C13 46, 7 44, 7 39 Z"
              fill="url(#fc-santa-fur)"
              stroke="#cbd5e1"
              strokeWidth="1.2"
            />
          </svg>

          {/* Holly Leaves, Berries & Hanging Bauble Accent on Top-Right */}
          <svg
            aria-hidden="true"
            viewBox="0 0 48 48"
            className="pointer-events-none select-none absolute -top-1.5 -right-3 z-20 w-7 h-7 sm:w-8 sm:h-8 drop-shadow-[0_2px_4px_rgba(0,0,0,0.4)]"
          >
            {/* Holly Leaf 1 */}
            <path
              d="M22 14 C18 7, 11 7, 8 11 C11 13, 10 17, 13 18 C16 19, 19 17, 22 14 Z"
              fill="#15803d"
              stroke="#14532d"
              strokeWidth="1"
            />
            {/* Holly Leaf 2 */}
            <path
              d="M24 14 C29 6, 37 7, 40 12 C37 14, 38 18, 34 19 C30 20, 27 17, 24 14 Z"
              fill="#16a34a"
              stroke="#14532d"
              strokeWidth="1"
            />
            {/* Gold String + Mini Ornament Bauble */}
            <line x1="25" y1="16" x2="25" y2="25" stroke="#fbbf24" strokeWidth="1.2" />
            <rect x="23" y="24" width="4" height="2.2" rx="0.8" fill="#fbbf24" />
            <circle cx="25" cy="32" r="6" fill="#dc2626" stroke="#991b1b" strokeWidth="1" />
            <path d="M20.5 31 Q25 33.5 29.5 31" fill="none" stroke="#fde047" strokeWidth="1.2" opacity="0.9" />
            <circle cx="23" cy="29.5" r="1.4" fill="#fecaca" opacity="0.85" />
            {/* Three Holly Berries */}
            <circle cx="21" cy="14" r="2.6" fill="#ef4444" stroke="#7f1d1d" strokeWidth="0.8" />
            <circle cx="26" cy="14" r="2.6" fill="#dc2626" stroke="#7f1d1d" strokeWidth="0.8" />
            <circle cx="23.5" cy="11" r="2.5" fill="#f87171" stroke="#7f1d1d" strokeWidth="0.8" />
          </svg>

          {/* Subtle Twinkling Snowflake & Star Glints */}
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="pointer-events-none select-none absolute -bottom-0.5 -right-2 z-20 w-3.5 h-3.5 text-amber-300 animate-pulse drop-shadow-[0_0_4px_rgba(251,191,36,0.75)]"
          >
            <path
              fill="currentColor"
              d="M12 1 L14.2 9.8 L23 12 L14.2 14.2 L12 23 L9.8 14.2 L1 12 L9.8 9.8 Z"
            />
          </svg>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="pointer-events-none select-none absolute -top-2 left-1/2 -translate-x-1/2 z-20 w-3 h-3 text-sky-200 animate-pulse opacity-85"
          >
            <path
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93L4.93 19.07"
            />
          </svg>
        </>
      )}
    </div>
  );
}
