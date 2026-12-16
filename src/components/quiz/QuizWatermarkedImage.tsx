import { useMemo, useState } from 'react';
import { ResilientImage } from '@/lib/localFileStore';
import { cn } from '@/lib/utils';

const FORENCLUE_LOGO_URL =
  'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEj7yfh9aP-3k7exKSgvW9ynV7lb9j62shvwJrpkiEi_9yiWUSxntW5Poc-MOXQCA0fd635VLo8C35glEPFtlSByqxDDepzEAX6D5T4SzFX-8fyKDIoo7_wV3EXH6u-UDF6P344Q4RRlRFY-qfqITWnuSXa7feb89eDlR9SCODoodogdY89rBez2K7fOiQI/s372/4b5616a4-6069-44a7-ba52-88f965165067.png';
const FORENCLUE_FALLBACK_ICON = '/icon-192x192.png';

/**
 * Ensures inline SVG Data URIs specify explicit pixel dimensions matching their viewBox
 * instead of `width="100%" height="100%"`, which would otherwise collapse to 0x0 inside
 * shrink-to-fit `inline-flex` + `w-auto` image wrappers.
 */
function normalizeSvgDataUri(src: string): string {
  if (!src || !src.startsWith('data:image/svg+xml')) return src;
  try {
    const commaIdx = src.indexOf(',');
    if (commaIdx === -1) return src;
    const header = src.slice(0, commaIdx);
    if (header.includes(';base64')) return src;
    const rawPayload = src.slice(commaIdx + 1);
    const decoded =
      rawPayload.includes('%3C') || rawPayload.includes('%3c')
        ? decodeURIComponent(rawPayload)
        : rawPayload;
    const viewBoxMatch = decoded.match(
      /viewBox=["']\s*0\s+0\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*["']/i
    );
    if (!viewBoxMatch) return src;
    const [, vbWidth, vbHeight] = viewBoxMatch;
    const updated = decoded.replace(/<svg\b([^>]*)>/i, (_full, attrs: string) => {
      let nextAttrs = attrs
        .replace(/\bwidth=["'][^"']*["']/i, `width="${vbWidth}"`)
        .replace(/\bheight=["'][^"']*["']/i, `height="${vbHeight}"`);
      if (!/\bwidth=/i.test(nextAttrs)) nextAttrs += ` width="${vbWidth}"`;
      if (!/\bheight=/i.test(nextAttrs)) nextAttrs += ` height="${vbHeight}"`;
      return `<svg${nextAttrs}>`;
    });
    return `data:image/svg+xml;utf8,${encodeURIComponent(updated)}`;
  } catch {
    return src;
  }
}

interface QuizWatermarkedImageProps {
  src: string;
  alt: string;
  imgClassName?: string;
  wrapperClassName?: string;
  fallbackText?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function QuizWatermarkedImage({
  src,
  alt,
  imgClassName,
  wrapperClassName,
  fallbackText = 'Diagram Load Error',
  size = 'md',
}: QuizWatermarkedImageProps) {
  const [logoError, setLogoError] = useState(false);
  const watermarkSrc = logoError ? FORENCLUE_FALLBACK_ICON : FORENCLUE_LOGO_URL;
  const normalizedSrc = useMemo(() => normalizeSvgDataUri(src), [src]);

  return (
    <div
      className={cn(
        'relative inline-flex items-center justify-center max-w-full overflow-hidden rounded-lg select-none',
        wrapperClassName
      )}
      onContextMenu={(e) => e.preventDefault()}
    >
      <ResilientImage
        key={normalizedSrc}
        src={normalizedSrc}
        alt={alt}
        draggable={false}
        className={cn('block h-auto select-none', imgClassName)}
        fallbackText={fallbackText}
      />

      {/* Subtle center ForenClue security watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden"
      >
        <img
          src={watermarkSrc}
          alt=""
          draggable={false}
          onError={() => setLogoError(true)}
          className={cn(
            '-rotate-12 object-contain opacity-[0.075] brightness-110',
            size === 'lg'
              ? 'w-56 sm:w-72 max-w-[42%]'
              : size === 'sm'
              ? 'w-32 sm:w-40 max-w-[42%]'
              : 'w-40 sm:w-52 max-w-[42%]'
          )}
        />
      </div>

      {/* Crisp bottom-right ForenClue logo corner watermark */}
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none select-none absolute flex items-center gap-1.5 rounded-md bg-slate-950/60 backdrop-blur-[2px] border border-white/10 shadow-sm',
          size === 'lg'
            ? 'bottom-3 right-3 px-2.5 py-1.5'
            : 'bottom-2 right-2 px-2 py-1'
        )}
      >
        <img
          src={watermarkSrc}
          alt=""
          draggable={false}
          onError={() => setLogoError(true)}
          className={cn(
            'w-auto object-contain opacity-90',
            size === 'lg' ? 'h-6 sm:h-7' : size === 'sm' ? 'h-4 sm:h-5' : 'h-5 sm:h-6'
          )}
        />
        {logoError && (
          <span className="text-[10px] font-heading font-bold tracking-wider text-cyan-200 uppercase">
            ForenClue
          </span>
        )}
      </div>
    </div>
  );
}
