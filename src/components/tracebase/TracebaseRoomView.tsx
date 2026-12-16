import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  FileJson,
  FileText,
  HelpCircle,
  Lightbulb,
  Loader2,
  Search,
  Send,
  ShieldAlert,
  Target,
  Terminal,
  XCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  TracebaseProgressMap,
  TracebaseRoomPublic,
  TracebaseRoomSummary,
  TracebaseValidationResult,
} from '@/types/tracebase';
import {
  getEvidenceDownloadUrl,
  getRoomCompletionPercent,
  getRoomProgressEntry,
  validateTracebaseAnswer,
} from '@/services/tracebaseApi';

interface TracebaseRoomViewProps {
  room: TracebaseRoomPublic;
  allRooms: TracebaseRoomSummary[];
  progressMap: TracebaseProgressMap;
  onMarkTaskSolved: (slug: string, taskId: string) => void;
  onMarkChallengeSolved: (slug: string) => void;
  onRevealHint: (slug: string, key: string) => void;
  onNavigateRoom: (slug: string) => void;
  onBackToCatalog: () => void;
}

export function TracebaseRoomView({
  room,
  allRooms,
  progressMap,
  onMarkTaskSolved,
  onMarkChallengeSolved,
  onRevealHint,
  onNavigateRoom,
  onBackToCatalog,
}: TracebaseRoomViewProps) {
  const [activeEvidenceName, setActiveEvidenceName] = useState<string>(
    room.evidenceFiles[0]?.filename || ''
  );
  const [evidenceFilter, setEvidenceFilter] = useState('');
  const [showMobileEvidence, setShowMobileEvidence] = useState(false);

  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [submittingKey, setSubmittingKey] = useState<string | null>(null);
  const [feedbackMap, setFeedbackMap] = useState<Record<string, TracebaseValidationResult>>({});
  const [openTasks, setOpenTasks] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setActiveEvidenceName(room.evidenceFiles[0]?.filename || '');
    setEvidenceFilter('');
    setInputs({});
    setFeedbackMap({});
    const initialOpen: Record<string, boolean> = {};
    room.tasks.forEach((t, idx) => {
      initialOpen[t.id] = idx === 0;
    });
    setOpenTasks(initialOpen);
  }, [room.slug, room.evidenceFiles, room.tasks]);

  const roomProgress = getRoomProgressEntry(progressMap, room.slug);
  const completion = getRoomCompletionPercent(
    { slug: room.slug, taskCount: room.tasks.length },
    progressMap
  );

  const activeEvidence = useMemo(
    () =>
      room.evidenceFiles.find((f) => f.filename === activeEvidenceName) ||
      room.evidenceFiles[0] ||
      null,
    [room.evidenceFiles, activeEvidenceName]
  );

  const filteredEvidenceLines = useMemo(() => {
    if (!activeEvidence) return [];
    const lines = activeEvidence.content.split('\n');
    const q = evidenceFilter.trim().toLowerCase();
    return lines
      .map((line, i) => ({ lineNumber: i + 1, text: line }))
      .filter((item) => (!q ? true : item.text.toLowerCase().includes(q)));
  }, [activeEvidence, evidenceFilter]);

  const roomTitleBySlug = useMemo(() => {
    const map: Record<string, string> = {};
    for (const r of allRooms) map[r.slug] = r.title;
    return map;
  }, [allRooms]);

  const nextRoom = useMemo(() => {
    if (!room.conclusion.nextRoomSlug) return null;
    if (room.conclusion.nextRoomSlug === 'cold-boot') {
      return {
        slug: 'cold-boot',
        title: 'Tracebase: Cold Boot (Room 04 · 3D Lab)',
        subtitle: 'Interactive 3D Hardware & Cold Boot Triage',
        category: 'Hardware Forensics',
        difficulty: 'Beginner' as const,
        estimatedMinutes: 15,
        prerequisites: ['memory-snapshot'],
        taskCount: 7,
        evidenceFilenames: ['cold_boot_evidence.txt'],
        nextRoomSlug: null,
      };
    }
    return allRooms.find((r) => r.slug === room.conclusion.nextRoomSlug) || null;
  }, [allRooms, room.conclusion.nextRoomSlug]);

  const handleSubmitTask = async (e: FormEvent, taskId: string) => {
    e.preventDefault();
    const answer = inputs[taskId] || '';
    setSubmittingKey(taskId);
    try {
      const result = await validateTracebaseAnswer(room.slug, {
        targetType: 'task',
        taskId,
        answer,
      });
      setFeedbackMap((prev) => ({ ...prev, [taskId]: result }));
      if (result.correct) {
        onMarkTaskSolved(room.slug, taskId);
      }
    } catch (err: any) {
      setFeedbackMap((prev) => ({
        ...prev,
        [taskId]: {
          correct: false,
          feedback: err?.message || 'Unable to validate answer right now.',
        },
      }));
    } finally {
      setSubmittingKey(null);
    }
  };

  const handleSubmitChallenge = async (e: FormEvent) => {
    e.preventDefault();
    const key = '__challenge__';
    const answer = inputs[key] || '';
    setSubmittingKey(key);
    try {
      const result = await validateTracebaseAnswer(room.slug, {
        targetType: 'challenge',
        answer,
      });
      setFeedbackMap((prev) => ({ ...prev, [key]: result }));
      if (result.correct) {
        onMarkChallengeSolved(room.slug);
      }
    } catch (err: any) {
      setFeedbackMap((prev) => ({
        ...prev,
        [key]: {
          correct: false,
          feedback: err?.message || 'Unable to validate challenge answer right now.',
        },
      }));
    } finally {
      setSubmittingKey(null);
    }
  };

  const toggleTask = (taskId: string) => {
    setOpenTasks((prev) => ({ ...prev, [taskId]: !prev[taskId] }));
  };

  const EvidencePanelBody = (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-slate-800 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-cyan-400">
              Evidence Console
            </div>
            <h2 className="text-base font-bold text-white">Synthetic Artifacts</h2>
          </div>
          {activeEvidence && (
            <a
              href={getEvidenceDownloadUrl(room.slug, activeEvidence.filename)}
              download={activeEvidence.filename}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 px-3 py-1.5 text-xs font-semibold text-cyan-300 transition-colors"
            >
              <Download size={13} />
              Download
            </a>
          )}
        </div>

        {/* File selector tabs */}
        <div className="flex flex-wrap gap-1.5">
          {room.evidenceFiles.map((file) => {
            const isSelected = activeEvidence?.filename === file.filename;
            return (
              <button
                key={file.filename}
                type="button"
                onClick={() => setActiveEvidenceName(file.filename)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-mono transition-colors cursor-pointer',
                  isSelected
                    ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200 font-semibold'
                    : 'border-slate-700 bg-[#070b14] text-slate-300 hover:border-slate-600'
                )}
              >
                {file.format === 'json' ? (
                  <FileJson size={12} className="text-amber-300" />
                ) : (
                  <FileText size={12} className="text-cyan-300" />
                )}
                {file.filename}
              </button>
            );
          })}
        </div>

        {activeEvidence && (
          <p className="text-xs text-slate-400 leading-relaxed">{activeEvidence.description}</p>
        )}

        {/* Search inside evidence */}
        <div className="relative">
          <Search
            size={14}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
          />
          <input
            type="text"
            value={evidenceFilter}
            onChange={(e) => setEvidenceFilter(e.target.value)}
            placeholder="Filter lines (e.g. IP, EventID, PID, domain)..."
            className="w-full rounded-lg border border-slate-700 bg-[#070b14] pl-8 pr-3 py-1.5 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Line-numbered synthetic file viewer */}
      <div className="flex-1 overflow-auto bg-[#050811] p-3 font-mono text-xs leading-5 max-h-[520px] lg:max-h-[620px]">
        {filteredEvidenceLines.length === 0 ? (
          <div className="py-8 text-center text-slate-500">
            No lines match "{evidenceFilter}".
          </div>
        ) : (
          <table className="w-full border-collapse">
            <tbody>
              {filteredEvidenceLines.map((row) => (
                <tr key={row.lineNumber} className="hover:bg-slate-900/70">
                  <td className="select-none pr-3 text-right text-slate-600 tabular-nums align-top w-9">
                    {row.lineNumber}
                  </td>
                  <td className="text-slate-200 whitespace-pre-wrap break-all">{row.text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Quick download links for all files */}
      <div className="border-t border-slate-800 bg-[#0c1322] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <span>All downloads are read-only .txt/.json artifacts.</span>
        <div className="flex flex-wrap gap-2">
          {room.evidenceFiles.map((file) => (
            <a
              key={file.filename}
              href={getEvidenceDownloadUrl(room.slug, file.filename)}
              download={file.filename}
              className="font-mono text-cyan-300 hover:underline"
            >
              {file.filename}
            </a>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-5 text-slate-100">
      {/* Top Room Status & Navigation Bar */}
      <div className="rounded-xl border border-slate-800 bg-[#0c1322] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBackToCatalog}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#070b14] hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
          >
            <ArrowLeft size={14} />
            All Rooms
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-slate-700 bg-[#070b14] px-2.5 py-1 text-xs font-mono text-cyan-300">
              {room.category}
            </span>
            <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-mono text-emerald-300">
              {room.difficulty}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#070b14] px-2.5 py-1 text-xs font-mono text-slate-300 tabular-nums">
              <Clock size={12} />
              {room.estimatedMinutes} min
            </span>
            <button
              type="button"
              onClick={() => setShowMobileEvidence((v) => !v)}
              className="lg:hidden inline-flex items-center gap-1.5 rounded-md border border-cyan-500/40 bg-cyan-500/15 px-3 py-1 text-xs font-semibold text-cyan-200 cursor-pointer"
            >
              <FileText size={13} />
              {showMobileEvidence ? 'Hide Evidence Panel' : 'Open Evidence Panel'}
            </button>
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {room.title}
            </h1>
            <p className="text-sm text-slate-300">{room.subtitle}</p>
          </div>

          <div className="min-w-[220px] rounded-lg border border-slate-800 bg-[#070b14] px-3.5 py-2.5">
            <div className="flex items-center justify-between text-xs font-mono mb-1">
              <span className="text-slate-400">ROOM PROGRESS</span>
              <span
                className={cn(
                  'tabular-nums font-semibold',
                  completion.isCompleted ? 'text-emerald-300' : 'text-cyan-300'
                )}
              >
                {completion.solvedSteps}/{completion.totalSteps} ({completion.percent}%)
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
              <div
                className={cn(
                  'h-full transition-all duration-300',
                  completion.isCompleted ? 'bg-emerald-400' : 'bg-cyan-400'
                )}
                style={{ width: `${completion.percent}%` }}
              />
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#070b14] px-3.5 py-2 text-xs text-slate-300">
          <strong className="text-amber-300">Simulated Lab:</strong> Analyze the synthetic text/JSON
          artifacts in the Evidence Panel below. No external forensic tools run inside the browser.
        </div>
      </div>

      {/* Collapsible Mobile Evidence Drawer */}
      {showMobileEvidence && (
        <div className="lg:hidden rounded-xl border border-cyan-500/40 bg-[#0c1322] overflow-hidden">
          {EvidencePanelBody}
        </div>
      )}

      {/* Main Two-Column Analyst Console */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Brief, Numbered Tasks, Final Challenge, Conclusion */}
        <div className="lg:col-span-7 space-y-5">
          {/* Case Brief + Objectives + Prerequisites */}
          <section className="rounded-xl border border-slate-800 bg-[#0c1322] p-5 space-y-4">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-400">
              <Terminal size={14} />
              <span>Case Brief &amp; Scope</span>
            </div>
            <p className="text-sm text-slate-200 leading-relaxed">{room.caseBrief}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-800">
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-slate-400">
                  <Target size={13} className="text-cyan-400" />
                  <span>Learning Objectives</span>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-300">
                  {room.learningObjectives.map((obj, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="font-mono text-cyan-400 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-slate-400">
                  <ShieldAlert size={13} className="text-amber-300" />
                  <span>Prerequisites &amp; Evidence</span>
                </div>
                <div className="text-xs text-slate-300 space-y-2">
                  {room.prerequisites.length === 0 ? (
                    <p className="text-emerald-300">No prerequisites required.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {room.prerequisites.map((pre) => (
                        <button
                          key={pre}
                          type="button"
                          onClick={() => onNavigateRoom(pre)}
                          className="rounded border border-slate-700 bg-[#070b14] hover:border-cyan-400 px-2.5 py-1 text-xs text-cyan-300 cursor-pointer"
                        >
                          Recommended prior: {roomTitleBySlug[pre] || pre}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="pt-1">
                    <span className="text-slate-400">Included files: </span>
                    <span className="font-mono text-slate-200">
                      {room.evidenceFiles.map((f) => f.filename).join(', ')}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Numbered Tasks */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-mono uppercase tracking-wider text-slate-300">
                Guided Investigation Tasks ({roomProgress.solvedTaskIds.length}/{room.tasks.length}{' '}
                Solved)
              </h2>
            </div>

            {room.tasks.map((task) => {
              const isSolved = roomProgress.solvedTaskIds.includes(task.id);
              const isOpen = openTasks[task.id] ?? true;
              const feedback = feedbackMap[task.id];
              const hintVisible = roomProgress.revealedHints.includes(task.id);

              return (
                <div
                  key={task.id}
                  className={cn(
                    'rounded-xl border bg-[#0c1322] overflow-hidden transition-colors',
                    isSolved ? 'border-emerald-500/40' : 'border-slate-800'
                  )}
                >
                  <button
                    type="button"
                    onClick={() => toggleTask(task.id)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-900/50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={cn(
                          'shrink-0 w-7 h-7 rounded-md font-mono text-xs font-bold flex items-center justify-center tabular-nums border',
                          isSolved
                            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                            : 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300'
                        )}
                      >
                        {String(task.order).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm sm:text-base font-semibold text-white truncate">
                          {task.title}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isSolved && (
                        <span className="inline-flex items-center gap-1 text-xs font-mono text-emerald-300">
                          <CheckCircle2 size={14} />
                          Solved
                        </span>
                      )}
                      {isOpen ? (
                        <ChevronDown size={16} className="text-slate-400" />
                      ) : (
                        <ChevronRight size={16} className="text-slate-400" />
                      )}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-5 pt-1 space-y-4 border-t border-slate-800/80">
                      {/* Teaching Concept */}
                      <div className="rounded-lg border border-slate-800 bg-[#070b14] p-3.5 space-y-1">
                        <div className="text-[11px] font-mono uppercase tracking-wider text-cyan-400">
                          Concept
                        </div>
                        <p className="text-sm text-slate-300 leading-relaxed">{task.concept}</p>
                      </div>

                      {/* Question & Submission */}
                      <form onSubmit={(e) => handleSubmitTask(e, task.id)} className="space-y-3">
                        <label
                          htmlFor={`task-input-${task.id}`}
                          className="block text-sm font-medium text-white"
                        >
                          {task.question}
                        </label>

                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            id={`task-input-${task.id}`}
                            type="text"
                            value={inputs[task.id] || ''}
                            onChange={(e) =>
                              setInputs((prev) => ({ ...prev, [task.id]: e.target.value }))
                            }
                            placeholder={task.placeholder || 'Enter your finding from the evidence...'}
                            className="flex-1 rounded-lg border border-slate-700 bg-[#070b14] px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                          />
                          <button
                            type="submit"
                            disabled={submittingKey === task.id}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors cursor-pointer shrink-0"
                          >
                            {submittingKey === task.id ? (
                              <Loader2 size={15} className="animate-spin" />
                            ) : (
                              <Send size={14} />
                            )}
                            Submit
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onRevealHint(room.slug, task.id)}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:text-amber-200 cursor-pointer"
                          >
                            <Lightbulb size={13} />
                            {hintVisible ? 'Hint Shown' : 'Need a Hint?'}
                          </button>
                        </div>
                      </form>

                      {hintVisible && task.hint && (
                        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200 flex items-start gap-2">
                          <HelpCircle size={14} className="shrink-0 mt-0.5 text-amber-300" />
                          <span>{task.hint}</span>
                        </div>
                      )}

                      {feedback && (
                        <div
                          className={cn(
                            'rounded-lg border px-3.5 py-3 text-xs space-y-1',
                            feedback.correct
                              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                              : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                          )}
                        >
                          <div className="flex items-center gap-1.5 font-semibold">
                            {feedback.correct ? (
                              <CheckCircle2 size={14} className="text-emerald-300" />
                            ) : (
                              <XCircle size={14} className="text-rose-300" />
                            )}
                            <span>{feedback.feedback}</span>
                          </div>
                          {feedback.correct && feedback.explanation && (
                            <p className="text-slate-200 leading-relaxed pt-1">
                              {feedback.explanation}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </section>

          {/* Final Investigation Challenge */}
          <section
            className={cn(
              'rounded-xl border bg-[#0c1322] p-5 space-y-4',
              roomProgress.challengeSolved ? 'border-emerald-500/50' : 'border-cyan-500/30'
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Award
                  size={17}
                  className={roomProgress.challengeSolved ? 'text-emerald-300' : 'text-cyan-400'}
                />
                <h2 className="text-base font-bold text-white">{room.finalChallenge.title}</h2>
              </div>
              {roomProgress.challengeSolved && (
                <span className="inline-flex items-center gap-1 text-xs font-mono text-emerald-300">
                  <CheckCircle2 size={14} />
                  Verified
                </span>
              )}
            </div>

            <p className="text-sm text-slate-200 leading-relaxed">{room.finalChallenge.prompt}</p>

            <form onSubmit={handleSubmitChallenge} className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={inputs['__challenge__'] || ''}
                  onChange={(e) =>
                    setInputs((prev) => ({ ...prev, __challenge__: e.target.value }))
                  }
                  placeholder={room.finalChallenge.placeholder || 'Final investigation answer...'}
                  className="flex-1 rounded-lg border border-slate-700 bg-[#070b14] px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submittingKey === '__challenge__'}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors cursor-pointer shrink-0"
                >
                  {submittingKey === '__challenge__' ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Send size={14} />
                  )}
                  Verify Verdict
                </button>
              </div>

              <button
                type="button"
                onClick={() => onRevealHint(room.slug, '__challenge__')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:text-amber-200 cursor-pointer"
              >
                <Lightbulb size={13} />
                {roomProgress.revealedHints.includes('__challenge__')
                  ? 'Hint Shown'
                  : 'Show Challenge Hint'}
              </button>
            </form>

            {roomProgress.revealedHints.includes('__challenge__') && room.finalChallenge.hint && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200 flex items-start gap-2">
                <HelpCircle size={14} className="shrink-0 mt-0.5 text-amber-300" />
                <span>{room.finalChallenge.hint}</span>
              </div>
            )}

            {feedbackMap['__challenge__'] && (
              <div
                className={cn(
                  'rounded-lg border px-3.5 py-3 text-xs space-y-1',
                  feedbackMap['__challenge__'].correct
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                    : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                )}
              >
                <div className="flex items-center gap-1.5 font-semibold">
                  {feedbackMap['__challenge__'].correct ? (
                    <CheckCircle2 size={14} className="text-emerald-300" />
                  ) : (
                    <XCircle size={14} className="text-rose-300" />
                  )}
                  <span>{feedbackMap['__challenge__'].feedback}</span>
                </div>
                {feedbackMap['__challenge__'].correct &&
                  feedbackMap['__challenge__'].explanation && (
                    <p className="text-slate-200 leading-relaxed pt-1">
                      {feedbackMap['__challenge__'].explanation}
                    </p>
                  )}
              </div>
            )}
          </section>

          {/* Investigation Conclusion & Recommended Next Room */}
          <section className="rounded-xl border border-slate-800 bg-[#0c1322] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-mono uppercase tracking-wider text-cyan-400">
                Conclusion &amp; Next Step
              </div>
              {completion.isCompleted && (
                <span className="rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-mono text-emerald-300">
                  Room Completed
                </span>
              )}
            </div>

            {completion.isCompleted ? (
              <div className="space-y-4">
                <p className="text-sm text-slate-200 leading-relaxed">{room.conclusion.summary}</p>
                {room.conclusion.takeaways.length > 0 && (
                  <ul className="space-y-1.5 text-xs text-slate-300">
                    {room.conclusion.takeaways.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 size={13} className="text-emerald-400 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
              <p className="text-sm text-slate-400">
                Complete all {room.tasks.length} guided tasks and the final investigation challenge
                above to unlock the full case wrap-up summary.
              </p>
            )}

            <div className="pt-3 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {nextRoom ? (
                <>
                  <div>
                    <div className="text-[11px] font-mono uppercase text-slate-400">
                      Recommended Next Room
                    </div>
                    <div className="text-sm font-semibold text-white">{nextRoom.title}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateRoom(nextRoom.slug)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 px-4 py-2 text-sm font-semibold text-slate-950 transition-colors cursor-pointer shrink-0"
                  >
                    Start {nextRoom.title}
                    <ArrowRight size={15} />
                  </button>
                </>
              ) : (
                <>
                  <div className="text-sm text-slate-300">
                    You have reached the end of the current starter track.
                  </div>
                  <button
                    type="button"
                    onClick={onBackToCatalog}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#070b14] hover:bg-slate-800 px-4 py-2 text-sm font-semibold text-white transition-colors cursor-pointer shrink-0"
                  >
                    Return to Catalog
                  </button>
                </>
              )}
            </div>
          </section>
        </div>

        {/* Right Sticky Evidence Panel (Desktop) */}
        <aside className="hidden lg:block lg:col-span-5 sticky top-24 rounded-xl border border-slate-800 bg-[#0c1322] overflow-hidden">
          {EvidencePanelBody}
        </aside>
      </div>
    </div>
  );
}
