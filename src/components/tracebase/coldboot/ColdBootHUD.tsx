import { FormEvent, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  CheckCircle2,
  Cpu,
  Download,
  Eye,
  FileText,
  FolderOpen,
  Gamepad2,
  HelpCircle,
  Lightbulb,
  Loader2,
  LogOut,
  Maximize2,
  Minimize2,
  Monitor,
  Package,
  Power,
  RotateCcw,
  ShieldCheck,
  Terminal,
  Trash2,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  buildColdBootEvidenceFileContent,
  COLD_BOOT_BOOT_LOG_LINES,
  COLD_BOOT_CASE_BRIEF,
  COLD_BOOT_EVIDENCE,
  COLD_BOOT_HINTS,
  COLD_BOOT_PARTS,
  COLD_BOOT_SLOTS,
  ColdBootAnswerCheck,
  ColdBootAnswerInput,
  ColdBootPartId,
  ColdBootPhase,
  ColdBootSlotId,
} from '@/data/coldBootRoomData';
import { CameraFocusPreset } from './ColdBootViewport3D';
import conceptFallbackImg from '@/assets/images/cold_boot_lab_concept_1797344393525.jpg';

export type ColdBootActivePanel = 'none' | 'case_file' | 'help' | 'evidence';

interface ColdBootHUDProps {
  placedMap: Partial<Record<ColdBootSlotId, ColdBootPartId>>;
  inspectedIds: ColdBootPartId[];
  selectedPartId: ColdBootPartId | null;
  heldPartId: ColdBootPartId | null;
  hoveredSlotId: ColdBootSlotId | null;
  phase: ColdBootPhase;
  bootStep: number;
  activePanel: ColdBootActivePanel;
  revealedHintCount: number;
  soundEnabled: boolean;
  isFullscreen: boolean;
  webglUnavailable: boolean;
  feedbackBanner: { type: 'ok' | 'warn' | 'info'; text: string } | null;
  answers: ColdBootAnswerInput;
  answerCheck: ColdBootAnswerCheck | null;
  onSetActivePanel: (panel: ColdBootActivePanel) => void;
  onSelectPart: (partId: ColdBootPartId | null) => void;
  onStartHoldPart: (partId: ColdBootPartId) => void;
  onCancelHold: () => void;
  onAttemptPlace: (partId: ColdBootPartId, slotId: ColdBootSlotId) => void;
  onRemovePart: (partId: ColdBootPartId) => void;
  onPowerOn: () => void;
  onToggleSound: () => void;
  onToggleFullscreen: () => void;
  onResetRoom: () => void;
  onExitLab: () => void;
  onRevealNextHint: () => void;
  onSetCameraPreset: (mode: CameraFocusPreset, partId?: ColdBootPartId | null) => void;
  onTouchMoveChange: (dir: { x: number; z: number }) => void;
  onDownloadEvidence: () => void;
  onUpdateAnswers: (next: ColdBootAnswerInput) => void;
  onSubmitVerification: (e: FormEvent) => void;
}

export function ColdBootHUD({
  placedMap,
  inspectedIds,
  selectedPartId,
  heldPartId,
  hoveredSlotId,
  phase,
  bootStep,
  activePanel,
  revealedHintCount,
  soundEnabled,
  isFullscreen,
  webglUnavailable,
  feedbackBanner,
  answers,
  answerCheck,
  onSetActivePanel,
  onSelectPart,
  onStartHoldPart,
  onCancelHold,
  onAttemptPlace,
  onRemovePart,
  onPowerOn,
  onToggleSound,
  onToggleFullscreen,
  onResetRoom,
  onExitLab,
  onRevealNextHint,
  onSetCameraPreset,
  onTouchMoveChange,
  onDownloadEvidence,
  onUpdateAnswers,
  onSubmitVerification,
}: ColdBootHUDProps) {
  const [showConceptRef, setShowConceptRef] = useState(false);
  const [showTouchPad, setShowTouchPad] = useState(false);
  const [showRawEvidence, setShowRawEvidence] = useState(false);

  const placedCount = Object.keys(placedMap).length;
  const selectedPart = COLD_BOOT_PARTS.find((p) => p.id === selectedPartId) || null;
  const heldPart = COLD_BOOT_PARTS.find((p) => p.id === heldPartId) || null;
  const hoveredSlot = COLD_BOOT_SLOTS.find((s) => s.id === hoveredSlotId) || null;

  const isSelectedPlaced = Boolean(
    selectedPart && placedMap[selectedPart.compatibleSlotId] === selectedPart.id
  );
  const canRemoveParts = phase === 'assembling' || phase === 'ready_to_boot';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4 text-slate-100">
      {/* TOP CONTROL BAR */}
      <header className="pointer-events-auto mx-auto w-full max-w-[1440px] flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700/80 bg-[#0b1220]/95 px-3 py-2 shadow-lg">
        {/* Left: Case File & Ask for Help */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onSetActivePanel(activePanel === 'case_file' ? 'none' : 'case_file')
            }
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]',
              activePanel === 'case_file'
                ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-100'
            )}
          >
            <FolderOpen size={14} className="text-cyan-300" />
            Case file
          </button>

          <button
            type="button"
            onClick={() => onSetActivePanel(activePanel === 'help' ? 'none' : 'help')}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]',
              activePanel === 'help'
                ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                : 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-100'
            )}
          >
            <HelpCircle size={14} className="text-amber-300" />
            Ask for help
          </button>
        </div>

        {/* Center: Progress + Power On CTA */}
        <div className="flex items-center gap-2.5">
          <div className="rounded-lg border border-slate-700 bg-[#060b14] px-3.5 py-2 text-xs font-mono tabular-nums whitespace-nowrap shrink-0">
            <span className={placedCount === 7 ? 'text-emerald-300 font-semibold' : 'text-cyan-300 font-semibold'}>
              {placedCount} / 7 parts placed
            </span>
            {phase === 'completed' && (
              <span className="ml-2 text-emerald-300">· Completed</span>
            )}
          </div>

          {phase === 'ready_to_boot' && (
            <button
              type="button"
              onClick={onPowerOn}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 px-4 py-2 text-xs font-bold shadow-md transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              <Power size={14} />
              Power on
            </button>
          )}

          {phase === 'booting' && (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-2 text-xs font-mono text-cyan-200 whitespace-nowrap shrink-0">
              <Loader2 size={14} className="animate-spin" />
              Booting ({bootStep}/9)
            </span>
          )}

          {(phase === 'evidence_ready' || phase === 'completed') && (
            <button
              type="button"
              onClick={() =>
                onSetActivePanel(activePanel === 'evidence' ? 'none' : 'evidence')
              }
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]',
                phase === 'completed'
                  ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                  : 'border-cyan-400 bg-cyan-500 text-slate-950 hover:bg-cyan-400'
              )}
            >
              <Terminal size={14} />
              {phase === 'completed' ? 'Case Summary' : 'Recovery Console'}
            </button>
          )}
        </div>

        {/* Right: Sound, Fullscreen, Reset, Exit lab */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            title={soundEnabled ? 'Sound On' : 'Sound Muted'}
            className="inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 w-10 h-10 text-slate-200 transition-colors cursor-pointer"
          >
            {soundEnabled ? <Volume2 size={16} className="text-cyan-300" /> : <VolumeX size={16} className="text-slate-500" />}
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            className="inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 w-10 h-10 text-slate-200 transition-colors cursor-pointer"
          >
            {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>

          <button
            type="button"
            onClick={onResetRoom}
            title="Reset room to 0/7"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            <RotateCcw size={14} />
            Reset
          </button>

          <button
            type="button"
            onClick={onExitLab}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-rose-950/70 hover:border-rose-500/40 px-3 py-2 text-xs font-semibold text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            <LogOut size={14} />
            Exit lab
          </button>
        </div>
      </header>

      {/* FEEDBACK BANNER & HELD PART BAR (Top-Center below header, non-blocking) */}
      <div className="mx-auto mt-2 flex flex-col items-center gap-2 max-w-2xl w-full">
        {feedbackBanner && (
          <div
            role="status"
            className={cn(
              'pointer-events-auto rounded-lg border px-4 py-2 text-xs font-medium shadow-md flex items-center gap-2',
              feedbackBanner.type === 'ok'
                ? 'border-emerald-500/50 bg-[#0a1f1c]/95 text-emerald-200'
                : feedbackBanner.type === 'warn'
                ? 'border-amber-500/50 bg-[#22170a]/95 text-amber-200'
                : 'border-cyan-500/40 bg-[#0b1829]/95 text-cyan-200'
            )}
          >
            {feedbackBanner.type === 'ok' ? (
              <CheckCircle2 size={14} className="text-emerald-300 shrink-0" />
            ) : feedbackBanner.type === 'warn' ? (
              <AlertTriangle size={14} className="text-amber-300 shrink-0" />
            ) : (
              <Cpu size={14} className="text-cyan-300 shrink-0" />
            )}
            <span>{feedbackBanner.text}</span>
          </div>
        )}

        {heldPart && (
          <div className="pointer-events-auto rounded-xl border border-cyan-400/60 bg-[#0b1220]/95 px-4 py-2.5 shadow-xl space-y-2 w-full">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span>
                <strong className="text-cyan-300">Holding:</strong> {heldPart.name}{' '}
                {hoveredSlot && (
                  <span className="text-slate-400 font-mono">→ Over: {hoveredSlot.label}</span>
                )}
              </span>
              <button
                type="button"
                onClick={onCancelHold}
                className="text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                <X size={13} /> Cancel
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {COLD_BOOT_SLOTS.map((slot) => {
                const occupied = Boolean(placedMap[slot.id]);
                return (
                  <button
                    key={slot.id}
                    type="button"
                    disabled={occupied}
                    onClick={() => onAttemptPlace(heldPart.id, slot.id)}
                    className={cn(
                      'rounded border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer',
                      occupied
                        ? 'border-slate-800 bg-slate-900/60 text-slate-600 cursor-not-allowed'
                        : 'border-slate-700 bg-slate-900 hover:border-cyan-400 hover:text-cyan-200 text-slate-200'
                    )}
                  >
                    {slot.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* MIDDLE INTERACTIVE AREA (2D WebGL Fallback OR Selected Part Card + Active Modal Panels) */}
      <div className="relative flex-1 my-2 flex items-end sm:items-center justify-between gap-4 overflow-hidden">
        {/* 2D WebGL Unavailable Fallback Workbench */}
        {webglUnavailable && (
          <div className="pointer-events-auto mx-auto max-w-4xl w-full max-h-full overflow-y-auto rounded-xl border border-slate-700 bg-[#0b1220]/95 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row gap-4 items-start">
              <img
                src={conceptFallbackImg}
                alt="Tracebase Cold Boot forensic lab overview"
                referrerPolicy="no-referrer"
                className="w-full sm:w-56 rounded-lg border border-slate-700 object-cover shrink-0"
              />
              <div className="space-y-1.5">
                <div className="text-xs font-mono text-amber-300">
                  WebGL Unavailable — 2D Interactive Lab Mode
                </div>
                <h2 className="text-lg font-bold text-white">Tracebase: Cold Boot Workbench</h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Your browser does not have WebGL hardware rendering enabled. Inspect the seven
                  components below, then install each part into its compatible chassis slot.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="text-xs font-mono uppercase text-cyan-300">Bench Components</div>
                {COLD_BOOT_PARTS.map((part) => {
                  const placed = placedMap[part.compatibleSlotId] === part.id;
                  return (
                    <div
                      key={part.id}
                      className={cn(
                        'rounded-lg border p-2.5 flex items-center justify-between gap-2 text-xs',
                        placed
                          ? 'border-emerald-500/40 bg-emerald-500/10'
                          : heldPartId === part.id
                          ? 'border-cyan-400 bg-cyan-500/15'
                          : 'border-slate-800 bg-slate-900/90'
                      )}
                    >
                      <div>
                        <div className="font-semibold text-white">{part.name}</div>
                        <div className="text-[11px] text-slate-400">{part.shortCode}</div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSelectPart(part.id)}
                          className="rounded border border-slate-700 px-2.5 py-1 text-[11px] text-slate-200 hover:border-cyan-400 cursor-pointer"
                        >
                          Inspect
                        </button>
                        {!placed ? (
                          <button
                            type="button"
                            onClick={() => onStartHoldPart(part.id)}
                            className="rounded bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold px-2.5 py-1 text-[11px] cursor-pointer"
                          >
                            Pick Up
                          </button>
                        ) : (
                          canRemoveParts && (
                            <button
                              type="button"
                              onClick={() => onRemovePart(part.id)}
                              className="rounded border border-amber-500/40 px-2.5 py-1 text-[11px] text-amber-200 cursor-pointer"
                            >
                              Remove
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2">
                <div className="text-xs font-mono uppercase text-cyan-300">Chassis Slots</div>
                {COLD_BOOT_SLOTS.map((slot) => {
                  const occupantId = placedMap[slot.id];
                  const occupant = COLD_BOOT_PARTS.find((p) => p.id === occupantId);
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      disabled={!heldPartId}
                      onClick={() => heldPartId && onAttemptPlace(heldPartId, slot.id)}
                      className={cn(
                        'w-full text-left rounded-lg border p-2.5 text-xs transition-colors',
                        occupant
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                          : heldPartId
                          ? 'border-cyan-500/50 bg-cyan-500/10 hover:bg-cyan-500/20 text-white cursor-pointer'
                          : 'border-slate-800 bg-slate-900/70 text-slate-400'
                      )}
                    >
                      <div className="font-semibold">{slot.label}</div>
                      <div className="text-[11px]">
                        {occupant ? `Installed: ${occupant.name}` : heldPartId ? `Tap to seat ${heldPart?.name}` : 'Empty bay'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* SELECTED PART INSPECTION CARD (Compact Bottom-Left, keeps right-side PC case open) */}
        {!webglUnavailable && selectedPart && activePanel === 'none' && (
          <aside className="pointer-events-auto self-end w-full max-w-sm rounded-xl border border-slate-700 bg-[#0b1220]/95 p-4 shadow-2xl space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-mono text-cyan-300">
                  Component Inspection · {selectedPart.shortCode}
                </div>
                <h2 className="text-base font-bold text-white">{selectedPart.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => onSelectPart(null)}
                aria-label="Close inspection card"
                className="rounded-md p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">{selectedPart.description}</p>

            <div className="rounded-lg border border-cyan-500/30 bg-[#071324] p-3 space-y-1">
              <div className="text-[11px] font-mono uppercase tracking-wider text-cyan-300">
                Evidence Tag · Forensic Relevance
              </div>
              <p className="text-xs text-slate-200 leading-relaxed">{selectedPart.evidenceTag}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {!isSelectedPlaced ? (
                <button
                  type="button"
                  onClick={() => onStartHoldPart(selectedPart.id)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors cursor-pointer min-h-[40px]"
                >
                  <Package size={14} />
                  Pick Up to Install
                </button>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-mono text-emerald-200">
                    <CheckCircle2 size={13} />
                    Installed
                  </span>
                  {canRemoveParts && (
                    <button
                      type="button"
                      onClick={() => onRemovePart(selectedPart.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 px-3 py-2 text-xs font-medium text-amber-200 transition-colors cursor-pointer min-h-[40px]"
                    >
                      <Trash2 size={13} />
                      Remove
                    </button>
                  )}
                </>
              )}

              <button
                type="button"
                onClick={() => onSetCameraPreset('overview')}
                className="rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-2 text-xs text-slate-200 cursor-pointer min-h-[40px]"
              >
                Reset View
              </button>
            </div>
          </aside>
        )}

        {/* CASE FILE MODAL */}
        {activePanel === 'case_file' && (
          <div className="pointer-events-auto mx-auto max-w-xl w-full max-h-full overflow-y-auto rounded-xl border border-slate-700 bg-[#0b1220]/98 p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-mono text-cyan-300">Case File · Synthetic Brief</div>
                <h2 className="text-xl font-bold text-white">{COLD_BOOT_CASE_BRIEF.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => onSetActivePanel('none')}
                aria-label="Close case file"
                className="rounded-lg p-1.5 text-slate-400 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#060b14] p-4 text-sm text-slate-200 leading-relaxed">
              {COLD_BOOT_CASE_BRIEF.incidentBrief}
            </div>

            <div className="space-y-2">
              <div className="text-xs font-mono uppercase tracking-wider text-slate-400">
                Investigation Objectives
              </div>
              <ul className="space-y-2 text-xs text-slate-200">
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    size={14}
                    className={inspectedIds.length >= 7 ? 'text-emerald-400 shrink-0 mt-0.5' : 'text-slate-600 shrink-0 mt-0.5'}
                  />
                  <span>
                    {COLD_BOOT_CASE_BRIEF.objectives[0]} ({inspectedIds.length}/7 inspected)
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    size={14}
                    className={
                      placedMap['slot-motherboard'] && placedMap['slot-psu'] && placedMap['slot-fan']
                        ? 'text-emerald-400 shrink-0 mt-0.5'
                        : 'text-slate-600 shrink-0 mt-0.5'
                    }
                  />
                  <span>{COLD_BOOT_CASE_BRIEF.objectives[1]}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    size={14}
                    className={placedCount === 7 ? 'text-emerald-400 shrink-0 mt-0.5' : 'text-slate-600 shrink-0 mt-0.5'}
                  />
                  <span>
                    {COLD_BOOT_CASE_BRIEF.objectives[2]} ({placedCount}/7 placed)
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2
                    size={14}
                    className={phase === 'completed' ? 'text-emerald-400 shrink-0 mt-0.5' : 'text-slate-600 shrink-0 mt-0.5'}
                  />
                  <span>{COLD_BOOT_CASE_BRIEF.objectives[3]}</span>
                </li>
              </ul>
            </div>

            <div className="border-t border-slate-800 pt-3 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowConceptRef((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer"
              >
                <Eye size={14} />
                {showConceptRef ? 'Hide Lab Concept Reference' : 'View Lab Concept Reference'}
              </button>

              <button
                type="button"
                onClick={() => onSetActivePanel('none')}
                className="rounded-lg bg-cyan-500 hover:bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors cursor-pointer min-h-[40px]"
              >
                Resume Workbench
              </button>
            </div>

            {showConceptRef && (
              <div className="rounded-lg border border-slate-800 bg-[#060b14] p-3 space-y-2">
                <img
                  src={conceptFallbackImg}
                  alt="Tracebase Cold Boot lab visual concept reference"
                  referrerPolicy="no-referrer"
                  className="w-full rounded-md object-cover max-h-56"
                />
                <p className="text-[11px] text-slate-400">
                  Styled visual reference for the lab layout; all workbench components and monitors
                  in the live viewport are interactive 3D geometry.
                </p>
              </div>
            )}
          </div>
        )}

        {/* ASK FOR HELP MODAL */}
        {activePanel === 'help' && (
          <div className="pointer-events-auto mx-auto max-w-xl w-full max-h-full overflow-y-auto rounded-xl border border-slate-700 bg-[#0b1220]/98 p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-mono text-amber-300">Analyst Help &amp; Refresher</div>
                <h2 className="text-lg font-bold text-white">Hardware Assembly &amp; Preservation</h2>
              </div>
              <button
                type="button"
                onClick={() => onSetActivePanel('none')}
                aria-label="Close help panel"
                className="rounded-lg p-1.5 text-slate-400 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#060b14] p-3.5 text-xs text-slate-300 leading-relaxed space-y-1.5">
              <div className="font-semibold text-white">Why Hardware Knowledge Matters in DFIR</div>
              <p>
                Before imaging a recovered machine, examiners document every physical component:
                non-volatile drives (SSD) retain files and logs, while volatile memory (RAM) and
                motherboard CMOS settings reveal runtime activity and clock accuracy.
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
                  Progressive Hints ({revealedHintCount}/{COLD_BOOT_HINTS.length})
                </span>
                {revealedHintCount < COLD_BOOT_HINTS.length && (
                  <button
                    type="button"
                    onClick={onRevealNextHint}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500/25 px-3 py-1.5 text-xs font-semibold text-amber-200 cursor-pointer"
                  >
                    <Lightbulb size={13} />
                    Reveal Next Hint
                  </button>
                )}
              </div>

              {revealedHintCount === 0 ? (
                <div className="rounded-lg border border-slate-800 bg-[#060b14] p-3 text-xs text-slate-400">
                  Try inspecting the parts on the bench first. Click "Reveal Next Hint" if you want
                  step-by-step guidance without spoiling the answers.
                </div>
              ) : (
                COLD_BOOT_HINTS.slice(0, revealedHintCount).map((hint) => (
                  <div
                    key={hint.id}
                    className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 space-y-1"
                  >
                    <div className="text-xs font-semibold text-amber-200">{hint.title}</div>
                    <p className="text-xs text-slate-200 leading-relaxed">{hint.guidance}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* POST-BOOT RECOVERY CONSOLE & 3-QUESTION VERIFICATION PANEL */}
        {activePanel === 'evidence' && (phase === 'evidence_ready' || phase === 'completed') && (
          <div className="pointer-events-auto mx-auto max-w-2xl w-full max-h-full overflow-y-auto rounded-xl border border-cyan-500/40 bg-[#0b1220]/98 p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-mono text-cyan-300">
                  {phase === 'completed'
                    ? 'Investigation Complete'
                    : 'Forensic Recovery Console'}
                </div>
                <h2 className="text-xl font-bold text-white">
                  {phase === 'completed'
                    ? 'Cold Boot Evidence Verified'
                    : 'Evidence Package Recovered'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onSetActivePanel('none')}
                aria-label="Minimize recovery console"
                className="rounded-lg p-1.5 text-slate-400 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {phase === 'completed' ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-sm font-bold text-emerald-200">
                      <Award size={18} />
                      Case Summary · Status: Completed
                    </span>
                    <span className="font-mono text-xs font-bold text-emerald-300 tabular-nums">
                      +{COLD_BOOT_CASE_BRIEF.xpReward} XP
                    </span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    You inspected all seven desktop components, assembled the workstation into valid
                    hardware bays, booted the forensic recovery console, and verified the synthetic
                    evidence package ({COLD_BOOT_EVIDENCE.filename}) for Asset{' '}
                    <span className="font-mono text-white">{COLD_BOOT_EVIDENCE.assetId}</span> at{' '}
                    <span className="font-mono text-white">{COLD_BOOT_EVIDENCE.acquisitionTime}</span>.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={onDownloadEvidence}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 cursor-pointer min-h-[40px]"
                  >
                    <Download size={14} />
                    Download {COLD_BOOT_EVIDENCE.filename}
                  </button>

                  <button
                    type="button"
                    onClick={onExitLab}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 px-4 py-2.5 text-xs font-bold text-slate-950 transition-colors cursor-pointer min-h-[40px]"
                  >
                    <ShieldCheck size={15} />
                    Return to rooms
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Boot Log + Downloadable File */}
                <div className="rounded-lg border border-slate-800 bg-[#050a14] p-3.5 font-mono text-[11px] leading-5 text-slate-300 space-y-0.5">
                  {COLD_BOOT_BOOT_LOG_LINES.map((line, i) => (
                    <div
                      key={i}
                      className={
                        i === 0
                          ? 'text-cyan-300 font-semibold'
                          : i === COLD_BOOT_BOOT_LOG_LINES.length - 1
                          ? 'text-emerald-300 font-semibold'
                          : ''
                      }
                    >
                      {line}
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={onDownloadEvidence}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition-colors cursor-pointer min-h-[40px]"
                  >
                    <Download size={14} />
                    Download {COLD_BOOT_EVIDENCE.filename}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowRawEvidence((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 cursor-pointer min-h-[40px]"
                  >
                    <FileText size={14} />
                    {showRawEvidence ? 'Hide File Contents' : 'Open Evidence File'}
                  </button>
                </div>

                {showRawEvidence && (
                  <pre className="rounded-lg border border-slate-800 bg-[#050a14] p-3 text-[11px] font-mono text-slate-200 overflow-x-auto max-h-44">
                    {buildColdBootEvidenceFileContent()}
                  </pre>
                )}

                {/* 3 Final Verification Questions */}
                <form onSubmit={onSubmitVerification} className="space-y-3 border-t border-slate-800 pt-3">
                  <div className="text-xs font-mono uppercase tracking-wider text-cyan-300">
                    Chain-of-Custody Verification (from {COLD_BOOT_EVIDENCE.filename})
                  </div>

                  <div>
                    <label htmlFor="cb-asset-id" className="block text-xs font-medium text-slate-200 mb-1">
                      1. Workstation Asset ID
                    </label>
                    <input
                      id="cb-asset-id"
                      type="text"
                      required
                      value={answers.assetId}
                      onChange={(e) => onUpdateAnswers({ ...answers, assetId: e.target.value })}
                      placeholder="LAB-WS-..."
                      className="w-full rounded-lg border border-slate-700 bg-[#060b14] px-3 py-2 text-xs font-mono text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                    />
                    {answerCheck && !answerCheck.fields.assetId.valid && (
                      <p className="mt-1 text-[11px] text-rose-300 flex items-center gap-1">
                        <XCircle size={12} /> {answerCheck.fields.assetId.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="cb-acq-time" className="block text-xs font-medium text-slate-200 mb-1">
                      2. Acquisition Timestamp (UTC)
                    </label>
                    <input
                      id="cb-acq-time"
                      type="text"
                      required
                      value={answers.acquisitionTime}
                      onChange={(e) =>
                        onUpdateAnswers({ ...answers, acquisitionTime: e.target.value })
                      }
                      placeholder="YYYY-MM-DD HH:MM UTC"
                      className="w-full rounded-lg border border-slate-700 bg-[#060b14] px-3 py-2 text-xs font-mono text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                    />
                    {answerCheck && !answerCheck.fields.acquisitionTime.valid && (
                      <p className="mt-1 text-[11px] text-rose-300 flex items-center gap-1">
                        <XCircle size={12} /> {answerCheck.fields.acquisitionTime.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="cb-checksum" className="block text-xs font-medium text-slate-200 mb-1">
                      3. Evidence Package SHA-256 Checksum
                    </label>
                    <input
                      id="cb-checksum"
                      type="text"
                      required
                      value={answers.checksum}
                      onChange={(e) => onUpdateAnswers({ ...answers, checksum: e.target.value })}
                      placeholder="64-character hex digest"
                      className="w-full rounded-lg border border-slate-700 bg-[#060b14] px-3 py-2 text-xs font-mono text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                    />
                    {answerCheck && !answerCheck.fields.checksum.valid && (
                      <p className="mt-1 text-[11px] text-rose-300 flex items-center gap-1">
                        <XCircle size={12} /> {answerCheck.fields.checksum.message}
                      </p>
                    )}
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 px-4 py-2.5 text-xs font-bold text-slate-950 transition-colors cursor-pointer min-h-[40px]"
                    >
                      <CheckCircle2 size={14} />
                      Verify Evidence Package
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        )}
      </div>

      {/* BOTTOM INSTRUCTION & ACCESSIBLE ON-SCREEN CAMERA / TOUCH CONTROLS */}
      <footer className="pointer-events-none mx-auto w-full max-w-[1440px] flex flex-col sm:flex-row items-center justify-between gap-2">
        {/* Camera Presets + Touch D-pad Toggle */}
        {!webglUnavailable ? (
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#0b1220]/90 px-2.5 py-1.5">
            <button
              type="button"
              onClick={() => onSetCameraPreset('overview')}
              className="rounded-md px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              Bench
            </button>
            <button
              type="button"
              onClick={() => onSetCameraPreset('room')}
              className="rounded-md px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              Room 360°
            </button>
            <button
              type="button"
              onClick={() => onSetCameraPreset('case')}
              className="rounded-md px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              PC Case
            </button>
            <button
              type="button"
              onClick={() => onSetCameraPreset('monitor')}
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              <Monitor size={12} className="text-cyan-300" />
              Monitor
            </button>
            <button
              type="button"
              onClick={() => setShowTouchPad((v) => !v)}
              className={cn(
                'inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer',
                showTouchPad ? 'bg-cyan-500/20 text-cyan-200' : 'text-slate-300 hover:bg-slate-800'
              )}
            >
              <Gamepad2 size={12} />
              Move Pad
            </button>
          </div>
        ) : (
          <div />
        )}

        {/* Short Bottom Instruction */}
        <div className="rounded-lg bg-[#0b1220]/85 border border-slate-800 px-3.5 py-1.5 text-[11px] font-medium text-slate-300 text-center">
          Click a part to inspect · Drag to install · Drag room to look 360° · WASD to walk
        </div>

        {/* Optional On-Screen Move Pad (for touch tablets / keyboard-free play) */}
        {showTouchPad && !webglUnavailable ? (
          <div className="pointer-events-auto grid grid-cols-3 gap-1 rounded-xl border border-slate-700 bg-[#0b1220]/95 p-1.5">
            <div />
            <button
              type="button"
              aria-label="Move forward"
              onPointerDown={() => onTouchMoveChange({ x: 0, z: -1 })}
              onPointerUp={() => onTouchMoveChange({ x: 0, z: 0 })}
              onPointerLeave={() => onTouchMoveChange({ x: 0, z: 0 })}
              className="w-9 h-9 rounded bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer"
            >
              <ArrowUp size={14} />
            </button>
            <div />
            <button
              type="button"
              aria-label="Move left"
              onPointerDown={() => onTouchMoveChange({ x: -1, z: 0 })}
              onPointerUp={() => onTouchMoveChange({ x: 0, z: 0 })}
              onPointerLeave={() => onTouchMoveChange({ x: 0, z: 0 })}
              className="w-9 h-9 rounded bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer"
            >
              <ArrowLeft size={14} />
            </button>
            <button
              type="button"
              aria-label="Move backward"
              onPointerDown={() => onTouchMoveChange({ x: 0, z: 1 })}
              onPointerUp={() => onTouchMoveChange({ x: 0, z: 0 })}
              onPointerLeave={() => onTouchMoveChange({ x: 0, z: 0 })}
              className="w-9 h-9 rounded bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer"
            >
              <ArrowDown size={14} />
            </button>
            <button
              type="button"
              aria-label="Move right"
              onPointerDown={() => onTouchMoveChange({ x: 1, z: 0 })}
              onPointerUp={() => onTouchMoveChange({ x: 0, z: 0 })}
              onPointerLeave={() => onTouchMoveChange({ x: 0, z: 0 })}
              className="w-9 h-9 rounded bg-slate-800 hover:bg-slate-700 flex items-center justify-center cursor-pointer"
            >
              <ArrowRight size={14} />
            </button>
          </div>
        ) : (
          <div className="hidden sm:block w-[160px]" />
        )}
      </footer>
    </div>
  );
}
