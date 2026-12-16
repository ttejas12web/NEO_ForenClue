import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Box,
  CheckCircle2,
  Clock,
  FileJson,
  FileText,
  Filter,
  Lock,
  Search,
  ShieldCheck,
  Terminal,
  Wrench,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { TracebaseProgressMap, TracebaseRoomSummary } from '@/types/tracebase';
import { getRoomCompletionPercent } from '@/services/tracebaseApi';
import coldBootPreviewImg from '@/assets/images/cold_boot_lab_concept_1797344393525.jpg';

interface TracebaseCatalogProps {
  rooms: TracebaseRoomSummary[];
  progressMap: TracebaseProgressMap;
  loading: boolean;
  error: string | null;
  onSelectRoom: (slug: string) => void;
  onOpenAdmin: () => void;
  onOpenHardwareLab?: () => void;
}

const COLD_BOOT_CATALOG_ROOM: TracebaseRoomSummary = {
  slug: 'cold-boot',
  title: 'Tracebase: Cold Boot',
  subtitle:
    'Enter the full 3D forensic laboratory room. Inspect seven workstation components, read forensic evidence tags, assemble the PC, boot the recovery console, and verify cold_boot_evidence.txt.',
  category: 'Hardware Forensics',
  difficulty: 'Beginner',
  estimatedMinutes: 15,
  prerequisites: ['memory-snapshot'],
  taskCount: 7,
  evidenceFilenames: ['cold_boot_evidence.txt'],
  nextRoomSlug: null,
};

function getColdBootCompletion(): {
  solvedSteps: number;
  totalSteps: number;
  percent: number;
  isCompleted: boolean;
} {
  const totalSteps = 8; // 7 hardware components + 3-field evidence verification
  if (typeof window === 'undefined') {
    return { solvedSteps: 0, totalSteps, percent: 0, isCompleted: false };
  }
  try {
    const raw = window.localStorage.getItem('tracebase_cold_boot_state_v1');
    if (!raw) return { solvedSteps: 0, totalSteps, percent: 0, isCompleted: false };
    const parsed = JSON.parse(raw);
    if (parsed?.completed) {
      return { solvedSteps: totalSteps, totalSteps, percent: 100, isCompleted: true };
    }
    const placed = Math.max(0, Math.min(7, Number(parsed?.placedCount) || 0));
    return {
      solvedSteps: placed,
      totalSteps,
      percent: Math.round((placed / totalSteps) * 100),
      isCompleted: false,
    };
  } catch {
    return { solvedSteps: 0, totalSteps, percent: 0, isCompleted: false };
  }
}

export function TracebaseCatalog({
  rooms,
  progressMap,
  loading,
  error,
  onSelectRoom,
  onOpenAdmin,
  onOpenHardwareLab,
}: TracebaseCatalogProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('All');

  const allRooms = useMemo(() => {
    const hasColdBoot = rooms.some((r) => r.slug === 'cold-boot');
    return hasColdBoot ? rooms : [...rooms, COLD_BOOT_CATALOG_ROOM];
  }, [rooms]);

  const coldBootCompletion = useMemo(() => getColdBootCompletion(), []);

  const categories = useMemo(() => {
    const set = new Set<string>(allRooms.map((r) => r.category));
    return ['All', ...Array.from(set)];
  }, [allRooms]);

  const difficulties = ['All', 'Beginner', 'Intermediate', 'Advanced'];

  const roomTitleBySlug = useMemo(() => {
    const map: Record<string, string> = {};
    for (const r of allRooms) map[r.slug] = r.title;
    return map;
  }, [allRooms]);

  const filteredRooms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allRooms.filter((room) => {
      if (selectedCategory !== 'All' && room.category !== selectedCategory) return false;
      if (selectedDifficulty !== 'All' && room.difficulty !== selectedDifficulty) return false;
      if (!q) return true;
      return (
        room.title.toLowerCase().includes(q) ||
        room.subtitle.toLowerCase().includes(q) ||
        room.category.toLowerCase().includes(q) ||
        room.evidenceFilenames.some((f) => f.toLowerCase().includes(q))
      );
    });
  }, [allRooms, searchQuery, selectedCategory, selectedDifficulty]);

  const trackStats = useMemo(() => {
    let completedRooms = 0;
    let totalTasksSolved = 0;
    let totalTasksAvailable = 0;
    for (const room of allRooms) {
      const comp =
        room.slug === 'cold-boot'
          ? coldBootCompletion
          : getRoomCompletionPercent(room, progressMap);
      if (comp.isCompleted) completedRooms += 1;
      totalTasksSolved += comp.solvedSteps;
      totalTasksAvailable += comp.totalSteps;
    }
    const percent =
      totalTasksAvailable > 0 ? Math.round((totalTasksSolved / totalTasksAvailable) * 100) : 0;
    return {
      completedRooms,
      totalRooms: allRooms.length,
      totalTasksSolved,
      totalTasksAvailable,
      percent,
    };
  }, [allRooms, progressMap, coldBootCompletion]);

  return (
    <div className="space-y-6 text-slate-100">
      {/* Header & Track Overview */}
      <section className="rounded-xl border border-slate-800 bg-[#0c1322] p-5 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
              <Terminal size={15} />
              <span>Tracebase DFIR Lab · Guided Forensic Training Rooms</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
              Analyst Investigation Catalog
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Learn digital forensics one artifact at a time. Inspect synthetic packet timelines,
              Windows logs, registry exports, memory reports, and a 3D hardware workbench to
              close each case.
            </p>
          </div>

          {/* Overall Track Progress + Admin Link */}
          <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
            <div className="rounded-lg border border-slate-800 bg-[#070b14] px-4 py-3 min-w-[240px]">
              <div className="flex items-center justify-between text-xs font-mono text-slate-400 mb-1.5">
                <span>TRACK PROGRESS</span>
                <span className="text-cyan-300 font-semibold tabular-nums">
                  {trackStats.completedRooms}/{trackStats.totalRooms} Rooms ({trackStats.percent}%)
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-cyan-400 transition-all duration-300"
                  style={{ width: `${trackStats.percent}%` }}
                />
              </div>
              <div className="mt-1.5 text-[11px] font-mono text-slate-400 tabular-nums">
                {trackStats.totalTasksSolved} of {trackStats.totalTasksAvailable} checkpoints verified
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {onOpenHardwareLab && (
                <button
                  type="button"
                  onClick={onOpenHardwareLab}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
                >
                  <ShieldCheck size={14} className="text-cyan-400" />
                  3D Hardware Studio
                </button>
              )}
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 px-3.5 py-2 text-xs font-semibold text-cyan-300 transition-colors cursor-pointer"
              >
                <Wrench size={14} />
                Room Creator / Admin
              </button>
            </div>
          </div>
        </div>

        {/* Simulation Notice */}
        <div className="mt-5 rounded-lg border border-slate-800 bg-[#070b14]/90 px-4 py-2.5 text-xs text-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>
            <strong className="text-amber-300 font-semibold">Simulation Notice:</strong> All rooms
            use strictly synthetic text and JSON evidence logs. No live Wireshark, Autopsy, or
            Volatility binaries execute in your browser.
          </span>
          <span className="font-mono text-[11px] text-slate-400 shrink-0">
            RFC 5737 / Example Domains Only
          </span>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <section className="rounded-xl border border-slate-800 bg-[#0c1322] p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter rooms by title, artifact, or evidence filename..."
            className="w-full rounded-lg border border-slate-700 bg-[#070b14] pl-9 pr-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-400 mr-1">
            <Filter size={13} />
            <span>Category:</span>
          </div>
          <select
            aria-label="Filter by category"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="rounded-lg border border-slate-700 bg-[#070b14] px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by difficulty"
            value={selectedDifficulty}
            onChange={(e) => setSelectedDifficulty(e.target.value)}
            className="rounded-lg border border-slate-700 bg-[#070b14] px-3 py-2 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
          >
            {difficulties.map((diff) => (
              <option key={diff} value={diff}>
                Difficulty: {diff}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Catalog Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-72 rounded-xl border border-slate-800 bg-[#0c1322] animate-pulse p-5"
            />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-500/40 bg-red-950/30 p-6 text-sm text-red-200">
          {error}
        </div>
      ) : filteredRooms.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-[#0c1322] p-8 text-center space-y-2">
          <p className="text-base font-semibold text-white">No matching training rooms</p>
          <p className="text-sm text-slate-400">
            Adjust your category, difficulty, or search filter to see all available rooms.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredRooms.map((room, index) => {
            const isColdBoot = room.slug === 'cold-boot';
            const roomNumber = allRooms.findIndex((r) => r.slug === room.slug);
            const displayIndex = roomNumber >= 0 ? roomNumber + 1 : index + 1;
            const completion = isColdBoot
              ? coldBootCompletion
              : getRoomCompletionPercent(room, progressMap);
            const missingPrereqs = room.prerequisites.filter(
              (preSlug) =>
                !getRoomCompletionPercent({ slug: preSlug, taskCount: 4 }, progressMap).isCompleted
            );

            return (
              <article
                key={room.slug}
                className={cn(
                  'rounded-xl border bg-[#0c1322] p-5 flex flex-col justify-between transition-colors',
                  completion.isCompleted
                    ? 'border-emerald-500/40'
                    : isColdBoot
                    ? 'border-cyan-500/40 hover:border-cyan-400'
                    : 'border-slate-800 hover:border-cyan-500/50'
                )}
              >
                <div className="space-y-4">
                  {/* Top metadata row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-cyan-400">
                        {isColdBoot && <Box size={12} />}
                        Room {String(displayIndex).padStart(2, '0')} · {room.category}
                      </span>
                      <h2 className="text-lg font-bold text-white leading-snug">{room.title}</h2>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isColdBoot && (
                        <span className="rounded-md border border-cyan-500/35 bg-cyan-500/15 px-2 py-0.5 text-[11px] font-mono font-medium text-cyan-200">
                          3D Room
                        </span>
                      )}
                      <span
                        className={cn(
                          'rounded-md border px-2 py-0.5 text-[11px] font-mono font-medium',
                          room.difficulty === 'Beginner'
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                            : room.difficulty === 'Intermediate'
                            ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                            : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                        )}
                      >
                        {room.difficulty}
                      </span>
                    </div>
                  </div>

                  {isColdBoot && (
                    <div className="overflow-hidden rounded-lg border border-slate-800 bg-[#070b14]">
                      <img
                        src={coldBootPreviewImg}
                        alt="Tracebase Cold Boot 3D virtual forensic laboratory room"
                        referrerPolicy="no-referrer"
                        className="w-full h-36 object-cover"
                      />
                    </div>
                  )}

                  <p className="text-sm text-slate-300 leading-relaxed">{room.subtitle}</p>

                  {/* Specs */}
                  <div className="grid grid-cols-2 gap-2 text-xs font-mono text-slate-300 border-t border-slate-800/80 pt-3">
                    <div className="flex items-center gap-1.5">
                      <Clock size={13} className="text-slate-400 shrink-0" />
                      <span className="tabular-nums">{room.estimatedMinutes} min</span>
                    </div>
                    <div className="text-right tabular-nums text-slate-400">
                      {isColdBoot
                        ? `${room.taskCount} Parts + Verification`
                        : `${room.taskCount} Tasks + Challenge`}
                    </div>
                  </div>

                  {/* Prerequisites */}
                  <div className="text-xs space-y-1">
                    <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                      Prerequisites
                    </div>
                    {room.prerequisites.length === 0 ? (
                      <div className="text-emerald-300 font-medium">None — Recommended Start</div>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {room.prerequisites.map((pre) => {
                          const preDone = !missingPrereqs.includes(pre);
                          return (
                            <span
                              key={pre}
                              className={cn(
                                'inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px]',
                                preDone
                                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                                  : 'border-slate-700 bg-slate-900 text-slate-300'
                              )}
                            >
                              {preDone ? <CheckCircle2 size={11} /> : <Lock size={11} />}
                              {roomTitleBySlug[pre] || pre}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Evidence files */}
                  <div className="text-xs space-y-1">
                    <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                      Evidence Files
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {room.evidenceFilenames.map((file) => (
                        <span
                          key={file}
                          className="inline-flex items-center gap-1 rounded border border-slate-800 bg-[#070b14] px-2 py-0.5 font-mono text-[11px] text-slate-300"
                        >
                          {file.endsWith('.json') ? (
                            <FileJson size={11} className="text-amber-300" />
                          ) : (
                            <FileText size={11} className="text-cyan-300" />
                          )}
                          {file}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Progress + CTA */}
                <div className="mt-5 pt-4 border-t border-slate-800 space-y-3">
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-mono mb-1">
                      <span className="text-slate-400">COMPLETION</span>
                      <span
                        className={cn(
                          'tabular-nums font-semibold',
                          completion.isCompleted ? 'text-emerald-300' : 'text-cyan-300'
                        )}
                      >
                        {completion.solvedSteps}/{completion.totalSteps} ({completion.percent}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={cn(
                          'h-full transition-all duration-300',
                          completion.isCompleted ? 'bg-emerald-400' : 'bg-cyan-400'
                        )}
                        style={{ width: `${completion.percent}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectRoom(room.slug)}
                    className={cn(
                      'w-full inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer',
                      completion.isCompleted
                        ? 'border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-200'
                        : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                    )}
                  >
                    <span>
                      {completion.isCompleted
                        ? 'Review Completed Room'
                        : completion.solvedSteps > 0
                        ? isColdBoot
                          ? 'Continue 3D Room'
                          : 'Continue Investigation'
                        : isColdBoot
                        ? 'Enter 3D Virtual Room'
                        : 'Open Training Room'}
                    </span>
                    <ArrowRight size={15} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
