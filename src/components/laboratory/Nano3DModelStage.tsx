import { MouseEvent, useState } from 'react';
import { Box, Cpu, Eye, Maximize2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { DigitalForensicsModule } from '@/data/digitalForensicsLabData';

interface Nano3DModelStageProps {
  module: DigitalForensicsModule;
  onExpandImage: (src: string, title: string, caption: string) => void;
  onOpenWebGL?: () => void;
}

export function Nano3DModelStage({
  module,
  onExpandImage,
  onOpenWebGL,
}: Nano3DModelStageProps) {
  const [activeHotspotId, setActiveHotspotId] = useState<string>(module.hotspots[0]?.id ?? '');
  const [showSecondary, setShowSecondary] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });

  const resolvedHotspot =
    module.hotspots.find((h) => h.id === activeHotspotId) || module.hotspots[0];

  const displayImage =
    showSecondary && module.secondaryImage ? module.secondaryImage : module.image;

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 4.5, ry: nx * 5.5 });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  return (
    <div className="space-y-4">
      {/* Main Studio 3D Showcase Frame */}
      <div
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="relative aspect-video w-full rounded-2xl overflow-hidden bg-[#0a0f1c] border border-black/10 dark:border-white/10 shadow-xl group"
      >
        {/* Subtle 3D Perspective Layer */}
        <div
          className="w-full h-full transition-transform duration-200 ease-out will-change-transform motion-reduce:transform-none"
          style={{
            transform: `perspective(1200px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(1.015)`,
          }}
        >
          {imgFailed ? (
            <div className="w-full h-full flex flex-col items-center justify-center bg-slate-950 text-slate-300 p-6 text-center">
              <Cpu size={32} className="text-cyan-400 mb-2" />
              <div className="text-sm font-semibold">{module.title}</div>
            </div>
          ) : (
            <img
              key={displayImage}
              src={displayImage}
              alt={module.imageAlt}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover select-none"
            />
          )}

          {/* Interactive Numbered 3D Hardware Callout Pins (only on primary architectural render) */}
          {!showSecondary &&
            module.hotspots.map((spot, idx) => {
              const isSelected = resolvedHotspot?.id === spot.id;
              return (
                <button
                  key={spot.id}
                  type="button"
                  onClick={() => setActiveHotspotId(spot.id)}
                  style={{ left: `${spot.xPercent}%`, top: `${spot.yPercent}%` }}
                  aria-label={`Inspect ${spot.label}`}
                  className={cn(
                    'absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono font-bold transition-all cursor-pointer shadow-lg',
                    isSelected
                      ? 'bg-warning text-crust scale-110 ring-4 ring-warning/35 z-20'
                      : 'bg-slate-950/85 text-white border border-white/40 hover:border-warning hover:scale-105 z-10'
                  )}
                >
                  {idx + 1}
                </button>
              );
            })}
        </div>

        {/* Measured Bottom Contrast Scrim + Selected Hotspot Annotation */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/95 via-slate-950/70 to-transparent pt-12 pb-4 px-5">
          {!showSecondary && resolvedHotspot ? (
            <div className="space-y-0.5 max-w-2xl">
              <div className="text-[11px] font-mono text-warning font-semibold">
                Component {module.hotspots.findIndex((h) => h.id === resolvedHotspot.id) + 1} of{' '}
                {module.hotspots.length} · {resolvedHotspot.label}
              </div>
              <p className="text-xs sm:text-sm text-slate-100 leading-snug">
                {resolvedHotspot.detail}
              </p>
            </div>
          ) : (
            <div className="space-y-0.5 max-w-2xl">
              <div className="text-[11px] font-mono text-cyan-300 font-semibold">
                Mobile Extraction Bench · JTAG &amp; BGA NAND Flash
              </div>
              <p className="text-xs sm:text-sm text-slate-100 leading-snug">
                Exposed BGA eMMC/UFS flash storage with boundary-scan JTAG probes and RF Faraday isolation pouch.
              </p>
            </div>
          )}
        </div>

        {/* Minimal Top-Right Controls (max 2-3 crisp actions) */}
        <div className="absolute top-3.5 right-3.5 z-20 flex items-center gap-2">
          {module.secondaryImage && (
            <button
              type="button"
              onClick={() => setShowSecondary((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950/85 border border-white/15 hover:border-warning/60 px-2.5 py-1.5 text-[11px] font-medium text-slate-100 transition-colors cursor-pointer"
            >
              <Eye size={13} />
              <span>{showSecondary ? 'SQLite WAL 3D' : 'Mobile Chip-Off 3D'}</span>
            </button>
          )}
          {onOpenWebGL && (
            <button
              type="button"
              onClick={onOpenWebGL}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950/85 border border-white/15 hover:border-cyan-400/60 px-2.5 py-1.5 text-[11px] font-medium text-slate-100 transition-colors cursor-pointer"
              title="Switch to Interactive WebGL Orbit Bench"
            >
              <Box size={13} />
              <span>3D Orbit Bench</span>
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              onExpandImage(
                displayImage,
                module.title,
                showSecondary
                  ? 'Mobile Forensics JTAG & BGA NAND Chip-Off Extraction Bench'
                  : module.summary
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950/85 border border-white/15 hover:border-warning/60 px-2.5 py-1.5 text-[11px] font-medium text-slate-100 transition-colors cursor-pointer"
            title="Inspect Fullscreen"
          >
            <Maximize2 size={13} />
            <span className="hidden sm:inline">Zoom</span>
          </button>
        </div>
      </div>

      {/* Quiet Component Selector Strip & Exam Takeaway (Clean Whitespace, Zero Box Clutter) */}
      <div className="space-y-3 px-1">
        {!showSecondary && (
          <div className="flex flex-wrap items-center gap-2">
            {module.hotspots.map((spot, idx) => {
              const isSelected = resolvedHotspot?.id === spot.id;
              return (
                <button
                  key={spot.id}
                  type="button"
                  onClick={() => setActiveHotspotId(spot.id)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer whitespace-nowrap',
                    isSelected
                      ? 'bg-surface border border-warning/60 text-text-main font-semibold'
                      : 'text-text-muted hover:text-text-main hover:bg-surface/60 border border-transparent'
                  )}
                >
                  {idx + 1}. {spot.label}
                </button>
              );
            })}
          </div>
        )}

        <div className="pt-2 border-t border-black/10 dark:border-white/10 space-y-1.5">
          <div className="text-xs text-text-muted">
            {module.levelLabel} · {module.standardRef}
          </div>
          <p className="text-sm text-text-muted leading-relaxed">{module.summary}</p>
          <p className="text-xs text-text-main leading-relaxed">
            <strong>Key Takeaway:</strong> {module.examPearl}
          </p>
        </div>
      </div>
    </div>
  );
}
