import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  FileCode2,
  FolderOpen,
  HelpCircle,
  RotateCcw,
  ShieldCheck,
  Terminal,
  Trophy,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { LabSkillLevel, LabStationId } from '@/data/digitalForensicsLabData';
import {
  DFIR_CASE_ROOMS,
  DfirCaseRoom,
  isQuestionAnswerCorrect,
  runRoomCommand,
} from '@/data/dfirCaseRoomsData';

const ROOMS_STORAGE_KEY = 'forenclue_dfir_rooms_progress_v1';

interface TerminalLine {
  id: string;
  kind: 'command' | 'output' | 'system';
  text: string;
}

interface DfirCaseRoomsWorkbenchProps {
  requestedRoomLevel?: LabSkillLevel;
  onFocusStation?: (station: LabStationId) => void;
  onRoomsProgressChange?: (solvedRooms: number, totalRooms: number, earnedPoints: number) => void;
}

const COMMAND_CHEAT_SHEET = [
  { cmd: 'ls / cat <file>', desc: 'List mounted read-only exhibits and inspect logs or email headers.' },
  { cmd: 'sha256sum <file>', desc: 'Verify cryptographic digest parity under ISO/IEC 27037 & BSA §63.' },
  { cmd: 'xxd <file>', desc: 'View raw hexadecimal magic bytes at offset 0x00 to detect spoofing.' },
  { cmd: 'exiftool <file>', desc: 'Extract document creator, camera model, and hidden metadata.' },
  { cmd: 'strings <file>', desc: 'Pull readable ASCII paths, URLs, and debug strings from binaries.' },
  { cmd: 'mftdump <csv>', desc: 'Compare NTFS 0x10 ($SI) vs 0x30 ($FN) timestamps for timestomping.' },
  { cmd: 'evtx <file>', desc: 'Inspect Windows Event ID 4688 execution and USBSTOR hardware serials.' },
  { cmd: 'vol3 pstree / netscan', desc: 'Hunt masqueraded RAM processes and active C2 network sockets.' },
  { cmd: 'sqlite3 --readonly ...', desc: 'Recover deleted chat frames from -wal without checkpoint erasure.' },
  { cmd: 'tshark -r <pcap> / base32 -d', desc: 'Detect high-entropy DNS tunneling and decode exfiltrated payloads.' },
];

function getDefaultCommandForFile(filename: string): string {
  if (filename.endsWith('.jpg')) return `xxd ${filename}`;
  if (filename === 'payload_readme.txt') return `xxd ${filename}`;
  if (filename.endsWith('.csv')) return `mftdump ${filename}`;
  if (filename.endsWith('.evtx')) return `evtx ${filename}`;
  if (filename.endsWith('.vmem')) return 'vol3 pstree';
  if (filename.endsWith('.db') || filename.endsWith('-wal')) return 'sqlite3 --readonly msgstore.db';
  if (filename.endsWith('.pcap')) return `tshark -r ${filename}`;
  return `cat ${filename}`;
}

export function DfirCaseRoomsWorkbench({
  requestedRoomLevel,
  onFocusStation,
  onRoomsProgressChange,
}: DfirCaseRoomsWorkbenchProps) {
  const [activeRoomId, setActiveRoomId] = useState<string>(() => {
    const matched = requestedRoomLevel
      ? DFIR_CASE_ROOMS.find((r) => r.level === requestedRoomLevel)
      : undefined;
    return matched ? matched.id : DFIR_CASE_ROOMS[0].id;
  });

  const activeRoom: DfirCaseRoom =
    DFIR_CASE_ROOMS.find((r) => r.id === activeRoomId) || DFIR_CASE_ROOMS[0];

  const [expandedTaskId, setExpandedTaskId] = useState<string>(activeRoom.tasks[0].id);
  const [rightPaneMode, setRightPaneMode] = useState<'shell' | 'cheatsheet'>('shell');

  // Persisted map of questionId -> solved answer string
  const [solvedAnswers, setSolvedAnswers] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem(ROOMS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return parsed;
        }
      }
    } catch {
      // Ignore storage read issues
    }
    return {};
  });

  const [draftInputs, setDraftInputs] = useState<Record<string, string>>({});
  const [wrongFlags, setWrongFlags] = useState<Record<string, boolean>>({});
  const [visibleHints, setVisibleHints] = useState<Record<string, boolean>>({});

  // Terminal state per active room
  const [terminalLines, setTerminalLines] = useState<TerminalLine[]>([
    {
      id: 'init-1',
      kind: 'system',
      text: `ForenClue DFIR Shell v3.4 — Mounted /cases/${activeRoom.id} (READ-ONLY). Click any command chip or file below to inspect.`,
    },
  ]);
  const [commandInput, setCommandInput] = useState('');
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const terminalScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!requestedRoomLevel) return;
    const match = DFIR_CASE_ROOMS.find((r) => r.level === requestedRoomLevel);
    if (match && match.id !== activeRoomId) {
      selectRoom(match);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestedRoomLevel]);

  useEffect(() => {
    try {
      localStorage.setItem(ROOMS_STORAGE_KEY, JSON.stringify(solvedAnswers));
    } catch {
      // Ignore storage write issues
    }
  }, [solvedAnswers]);

  useEffect(() => {
    if (!onRoomsProgressChange) return;
    let clearedCount = 0;
    let earnedPts = 0;

    for (const room of DFIR_CASE_ROOMS) {
      const questions = room.tasks.flatMap((t) => t.questions);
      const solvedCount = questions.filter((q) => Boolean(solvedAnswers[q.id])).length;
      if (solvedCount === questions.length && questions.length > 0) {
        clearedCount += 1;
        earnedPts += room.pointsReward;
      }
    }
    onRoomsProgressChange(clearedCount, DFIR_CASE_ROOMS.length, earnedPts);
  }, [solvedAnswers, onRoomsProgressChange]);

  useEffect(() => {
    const el = terminalScrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [terminalLines, rightPaneMode]);

  const selectRoom = (room: DfirCaseRoom) => {
    setActiveRoomId(room.id);
    const firstTask = room.tasks[0];
    setExpandedTaskId(firstTask.id);
    setRightPaneMode('shell');
    onFocusStation?.(firstTask.stationFocus);
    setTerminalLines([
      {
        id: `room-switch-${Date.now()}`,
        kind: 'system',
        text: `Switched mount to /cases/${room.id} (${room.levelLabel}) [READ-ONLY]. Click a command chip or type \`ls\`.`,
      },
    ]);
  };

  const executeTerminalCommand = (rawCmd: string) => {
    const trimmed = rawCmd.trim();
    if (!trimmed) return;
    setRightPaneMode('shell');

    const result = runRoomCommand(activeRoom.id, trimmed);
    setCmdHistory((prev) => [trimmed, ...prev].slice(0, 30));
    setHistoryIndex(-1);

    if (result.clear) {
      setTerminalLines([
        {
          id: `cleared-${Date.now()}`,
          kind: 'system',
          text: `Terminal cleared — /cases/${activeRoom.id} [READ-ONLY]`,
        },
      ]);
      return;
    }

    const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const nextLines: TerminalLine[] = [
      {
        id: `cmd-${stamp}`,
        kind: 'command',
        text: `examiner@forenclue:/cases/${activeRoom.id}$ ${trimmed}`,
      },
      ...result.output.map((line, i) => ({
        id: `out-${stamp}-${i}`,
        kind: 'output' as const,
        text: line,
      })),
    ];

    setTerminalLines((prev) => [...prev.slice(-80), ...nextLines]);
  };

  const handleTerminalSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!commandInput.trim()) return;
    executeTerminalCommand(commandInput);
    setCommandInput('');
  };

  const handleTerminalKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (cmdHistory.length === 0) return;
      const nextIdx = Math.min(historyIndex + 1, cmdHistory.length - 1);
      setHistoryIndex(nextIdx);
      setCommandInput(cmdHistory[nextIdx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex <= 0) {
        setHistoryIndex(-1);
        setCommandInput('');
      } else {
        const nextIdx = historyIndex - 1;
        setHistoryIndex(nextIdx);
        setCommandInput(cmdHistory[nextIdx]);
      }
    }
  };

  const handleQuestionSubmit = (e: FormEvent, qId: string) => {
    e.preventDefault();
    const roomQuestions = activeRoom.tasks.flatMap((t) => t.questions);
    const question = roomQuestions.find((q) => q.id === qId);
    if (!question) return;

    const candidate = draftInputs[qId] ?? '';
    if (isQuestionAnswerCorrect(question, candidate)) {
      setSolvedAnswers((prev) => ({
        ...prev,
        [qId]: question.acceptedAnswers[0],
      }));
      setWrongFlags((prev) => ({ ...prev, [qId]: false }));
    } else {
      setWrongFlags((prev) => ({ ...prev, [qId]: true }));
    }
  };

  const handleResetRoom = () => {
    const qIds = new Set(activeRoom.tasks.flatMap((t) => t.questions.map((q) => q.id)));
    setSolvedAnswers((prev) => {
      const copy = { ...prev };
      for (const id of qIds) delete copy[id];
      return copy;
    });
    setDraftInputs((prev) => {
      const copy = { ...prev };
      for (const id of qIds) delete copy[id];
      return copy;
    });
    setWrongFlags({});
  };

  const activeRoomIndex = DFIR_CASE_ROOMS.findIndex((r) => r.id === activeRoom.id);
  const nextRoom =
    activeRoomIndex >= 0 && activeRoomIndex < DFIR_CASE_ROOMS.length - 1
      ? DFIR_CASE_ROOMS[activeRoomIndex + 1]
      : null;

  const activeRoomQuestions = activeRoom.tasks.flatMap((t) => t.questions);
  const activeSolvedCount = activeRoomQuestions.filter((q) => Boolean(solvedAnswers[q.id])).length;
  const isActiveRoomComplete =
    activeRoomQuestions.length > 0 && activeSolvedCount === activeRoomQuestions.length;

  return (
    <section id="dfir-case-rooms" className="space-y-6">
      {/* Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1 max-w-3xl">
          <h2 className="text-xl sm:text-2xl font-heading font-bold text-text-main">
            Guided DFIR Case Rooms
          </h2>
          <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
            Select a case, run commands in the read-only forensic terminal on the right, and submit exact findings using the masked hints.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start lg:self-auto text-xs font-mono tabular-nums">
          <span className="text-text-muted">
            Active Room:{' '}
            <strong className="text-text-main">
              {activeSolvedCount} / {activeRoomQuestions.length} Flags
            </strong>
          </span>
          {activeSolvedCount > 0 && (
            <button
              type="button"
              onClick={handleResetRoom}
              className="inline-flex items-center gap-1.5 rounded-lg border border-black/10 dark:border-white/10 bg-surface px-3 py-1.5 text-xs text-text-muted hover:text-text-main transition-colors cursor-pointer"
              title="Reset answers for this room"
            >
              <RotateCcw size={13} />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* 3 Graded Case Room Selector Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {DFIR_CASE_ROOMS.map((room, idx) => {
          const qs = room.tasks.flatMap((t) => t.questions);
          const solved = qs.filter((q) => Boolean(solvedAnswers[q.id])).length;
          const isComplete = solved === qs.length && qs.length > 0;
          const isSelected = room.id === activeRoom.id;

          return (
            <button
              key={room.id}
              type="button"
              onClick={() => selectRoom(room)}
              className={cn(
                'text-left rounded-xl border p-4 transition-all flex flex-col gap-2 cursor-pointer',
                isSelected
                  ? 'border-warning bg-warning/10 shadow-sm ring-1 ring-warning/30'
                  : 'border-black/10 dark:border-white/10 bg-base hover:border-warning/40'
              )}
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                <span
                  className={cn(
                    'font-semibold',
                    room.level === 'beginner'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : room.level === 'intermediate'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-rose-600 dark:text-rose-400'
                  )}
                >
                  Room 0{idx + 1} · {room.levelLabel} · {room.pointsReward} pts
                </span>
                <span className="text-text-muted flex items-center gap-1 tabular-nums">
                  {isComplete ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                      <CheckCircle2 size={13} /> Cleared
                    </span>
                  ) : (
                    <>
                      <Clock size={12} /> {room.estimatedMinutes}m · {solved}/{qs.length}
                    </>
                  )}
                </span>
              </div>

              <div className="font-heading font-bold text-sm sm:text-base text-text-main leading-snug">
                {room.title}
              </div>
              <div className="text-xs text-text-muted line-clamp-2">{room.subtitle}</div>
            </button>
          );
        })}
      </div>

      {/* Active Case Ticket Banner */}
      <div className="rounded-xl border border-black/10 dark:border-white/10 bg-base p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-[11px] font-mono text-warning font-semibold">{activeRoom.code}</div>
          <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
            {activeRoom.incidentTicket}
          </p>
        </div>
        <div className="shrink-0 w-full md:w-44 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-mono text-text-muted tabular-nums">
            <span>Case Completion</span>
            <span>{Math.round((activeSolvedCount / activeRoomQuestions.length) * 100)}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${(activeSolvedCount / activeRoomQuestions.length) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Split-Screen Investigation Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT PANE: Task Accordion + Masked Artifact Questions */}
        <div className="lg:col-span-6 space-y-3">
          {activeRoom.tasks.map((task) => {
            const isOpen = expandedTaskId === task.id;
            const taskSolvedCount = task.questions.filter((q) => Boolean(solvedAnswers[q.id])).length;
            const isTaskDone = taskSolvedCount === task.questions.length;

            return (
              <div
                key={task.id}
                className={cn(
                  'rounded-xl border overflow-hidden transition-colors',
                  isOpen
                    ? 'border-warning/60 bg-base shadow-sm'
                    : 'border-black/10 dark:border-white/10 bg-base/70'
                )}
              >
                <button
                  type="button"
                  onClick={() => {
                    setExpandedTaskId(isOpen ? '' : task.id);
                    onFocusStation?.(task.stationFocus);
                  }}
                  className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-surface/60 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {isTaskDone ? (
                      <CheckCircle2 size={17} className="text-emerald-500 shrink-0" />
                    ) : isOpen ? (
                      <ChevronDown size={17} className="text-warning shrink-0" />
                    ) : (
                      <ChevronRight size={17} className="text-text-muted shrink-0" />
                    )}
                    <span className="text-xs sm:text-sm font-semibold text-text-main truncate">
                      {task.title}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-text-muted shrink-0 tabular-nums">
                    {taskSolvedCount}/{task.questions.length}
                  </span>
                </button>

                {isOpen && (
                  <div className="px-4 pb-4 pt-1 space-y-4 border-t border-black/10 dark:border-white/10">
                    <p className="text-xs text-text-muted leading-relaxed pt-2">
                      {task.briefing}
                    </p>

                    {/* Quick Clickable Terminal Command Chips */}
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-medium text-text-muted">
                        Suggested commands (click to run in terminal):
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {task.suggestedCommands.map((cmd) => (
                          <button
                            key={cmd}
                            type="button"
                            onClick={() => executeTerminalCommand(cmd)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/35 bg-cyan-500/10 hover:bg-cyan-500/20 px-2.5 py-1 text-[11px] font-mono text-cyan-700 dark:text-cyan-300 transition-colors cursor-pointer"
                          >
                            <Terminal size={11} />
                            <span>{cmd}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Investigation Questions */}
                    <div className="space-y-3">
                      {task.questions.map((q) => {
                        const solvedValue = solvedAnswers[q.id];
                        const isWrong = Boolean(wrongFlags[q.id]);
                        const showHint = Boolean(visibleHints[q.id]);
                        const currentDraft = solvedValue ?? draftInputs[q.id] ?? '';

                        return (
                          <div
                            key={q.id}
                            className={cn(
                              'rounded-xl border p-3.5 space-y-2.5',
                              solvedValue
                                ? 'border-emerald-500/40 bg-emerald-500/5'
                                : 'border-black/10 dark:border-white/10 bg-surface'
                            )}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-medium text-text-main leading-relaxed">
                                {q.prompt}
                              </p>
                              <button
                                type="button"
                                onClick={() =>
                                  setVisibleHints((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                                }
                                className="shrink-0 inline-flex items-center gap-1 text-[11px] text-text-muted hover:text-warning cursor-pointer"
                              >
                                <HelpCircle size={13} />
                                <span>{showHint ? 'Hide Hint' : 'Hint'}</span>
                              </button>
                            </div>

                            {showHint && (
                              <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 px-2.5 py-1.5 text-[11px] text-amber-800 dark:text-amber-200">
                                <strong>Hint:</strong> {q.hint}
                              </div>
                            )}

                            <form
                              onSubmit={(e) => handleQuestionSubmit(e, q.id)}
                              className="flex flex-col sm:flex-row gap-2"
                            >
                              <input
                                type="text"
                                value={currentDraft}
                                disabled={Boolean(solvedValue)}
                                onChange={(e) => {
                                  setDraftInputs((prev) => ({ ...prev, [q.id]: e.target.value }));
                                  if (wrongFlags[q.id]) {
                                    setWrongFlags((prev) => ({ ...prev, [q.id]: false }));
                                  }
                                }}
                                placeholder={`Expected format: ${q.answerMask}`}
                                aria-label={q.prompt}
                                className={cn(
                                  'flex-1 rounded-lg border px-3 py-1.5 text-xs font-mono bg-base text-text-main placeholder:text-text-muted/70 focus:outline-none focus:ring-2 focus:ring-warning/40',
                                  solvedValue
                                    ? 'border-emerald-500/45 text-emerald-700 dark:text-emerald-300'
                                    : isWrong
                                      ? 'border-rose-500/60'
                                      : 'border-black/15 dark:border-white/15'
                                )}
                              />
                              <button
                                type="submit"
                                disabled={Boolean(solvedValue)}
                                className={cn(
                                  'px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap',
                                  solvedValue
                                    ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 cursor-default'
                                    : 'bg-warning text-crust hover:opacity-95 cursor-pointer'
                                )}
                              >
                                {solvedValue ? 'Solved' : 'Submit'}
                              </button>
                            </form>

                            {solvedValue && (
                              <p className="text-[11px] text-emerald-700 dark:text-emerald-300 leading-relaxed">
                                <ShieldCheck size={12} className="inline mr-1 -mt-0.5" />
                                {q.explanation}
                              </p>
                            )}

                            {isWrong && !solvedValue && (
                              <p className="text-[11px] text-rose-600 dark:text-rose-400">
                                Not a match yet — verify the artifact in the terminal and match format ({q.answerMask}).
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Room Cleared Investigator Debrief */}
          {isActiveRoomComplete && (
            <div className="rounded-xl border border-emerald-500/45 bg-emerald-500/10 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-700 dark:text-emerald-300">
                  <Trophy size={16} />
                  <span>
                    Case Closed — {activeRoom.title} Verified ({activeRoom.pointsReward} pts)
                  </span>
                </div>
                {nextRoom && (
                  <button
                    type="button"
                    onClick={() => selectRoom(nextRoom)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <span>Next: {nextRoom.levelLabel} Case</span>
                    <ArrowRight size={13} />
                  </button>
                )}
              </div>
              <ul className="space-y-1.5 text-xs text-text-main leading-relaxed">
                {activeRoom.debriefSummary.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 size={13} className="text-emerald-500 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* RIGHT PANE: Interactive Read-Only Browser Forensic Terminal + Quick Reference */}
        <div className="lg:col-span-6 rounded-xl border border-slate-700/80 bg-[#0b1120] text-slate-100 overflow-hidden shadow-lg flex flex-col lg:sticky lg:top-24">
          {/* Terminal Window Chrome */}
          <div className="px-4 py-2.5 bg-[#0f172a] border-b border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Terminal size={14} className="text-cyan-400 shrink-0" />
              <span className="text-xs font-mono text-slate-200 truncate">
                examiner@forenclue:/cases/{activeRoom.id} [RO]
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setRightPaneMode('shell')}
                className={cn(
                  'px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer',
                  rightPaneMode === 'shell'
                    ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40'
                    : 'bg-slate-800 text-slate-300 hover:text-white'
                )}
              >
                Live Shell
              </button>
              <button
                type="button"
                onClick={() => setRightPaneMode('cheatsheet')}
                className={cn(
                  'inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer',
                  rightPaneMode === 'cheatsheet'
                    ? 'bg-amber-500/20 text-amber-200 border border-amber-500/40'
                    : 'bg-slate-800 text-slate-300 hover:text-white'
                )}
              >
                <BookOpen size={11} />
                <span>Cheat Sheet</span>
              </button>
              <button
                type="button"
                onClick={() => executeTerminalCommand('clear')}
                className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-mono text-slate-300 cursor-pointer"
              >
                clear
              </button>
            </div>
          </div>

          {/* Mounted Evidence File Explorer Strip */}
          <div className="px-3.5 py-2 bg-[#0d1526] border-b border-slate-800/80 flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1 mr-1">
              <FolderOpen size={12} className="text-amber-400" />
              Click Exhibit:
            </span>
            {activeRoom.evidenceFiles.map((file) => (
              <button
                key={file}
                type="button"
                onClick={() => executeTerminalCommand(getDefaultCommandForFile(file))}
                className="inline-flex items-center gap-1 rounded bg-slate-800/90 hover:bg-cyan-500/20 border border-slate-700 hover:border-cyan-400/50 px-2 py-0.5 text-[11px] font-mono text-cyan-300 transition-colors cursor-pointer"
                title={`Inspect ${file}`}
              >
                <FileCode2 size={11} />
                <span>{file}</span>
              </button>
            ))}
          </div>

          {rightPaneMode === 'shell' ? (
            <>
              {/* Terminal Output History */}
              <div
                ref={terminalScrollRef}
                className="p-4 font-mono text-xs leading-relaxed h-[360px] sm:h-[430px] overflow-y-auto space-y-1 select-text"
              >
                {terminalLines.map((line) => (
                  <div
                    key={line.id}
                    className={cn(
                      'whitespace-pre-wrap break-all',
                      line.kind === 'command'
                        ? 'text-cyan-300 font-semibold pt-1.5'
                        : line.kind === 'system'
                          ? 'text-amber-300/95'
                          : 'text-slate-200'
                    )}
                  >
                    {line.text}
                  </div>
                ))}
              </div>

              {/* Live Command Prompt Input */}
              <form
                onSubmit={handleTerminalSubmit}
                className="px-4 py-2.5 bg-[#0f172a] border-t border-slate-800 flex items-center gap-2 font-mono text-xs"
              >
                <span className="text-emerald-400 font-semibold shrink-0">$</span>
                <input
                  type="text"
                  value={commandInput}
                  onChange={(e) => setCommandInput(e.target.value)}
                  onKeyDown={handleTerminalKeyDown}
                  placeholder="Type command (help, ls, xxd evidence_photo.jpg, vol3 pstree...)"
                  aria-label="Forensic terminal command input"
                  className="flex-1 bg-transparent text-slate-100 placeholder:text-slate-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-3 py-1 rounded bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-200 font-semibold text-[11px] cursor-pointer"
                >
                  Run
                </button>
              </form>
            </>
          ) : (
            <div className="p-4 h-[412px] sm:h-[482px] overflow-y-auto space-y-2.5 text-xs">
              <div className="text-amber-300 font-mono font-semibold pb-1">
                Forensic Tool Quick Reference (Click Live Shell to return)
              </div>
              {COMMAND_CHEAT_SHEET.map((item) => (
                <div
                  key={item.cmd}
                  className="rounded-lg border border-slate-800 bg-slate-900/75 p-2.5 space-y-1"
                >
                  <div className="font-mono text-cyan-300 font-semibold">{item.cmd}</div>
                  <div className="text-slate-300 leading-relaxed">{item.desc}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
