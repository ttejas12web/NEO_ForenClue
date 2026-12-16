import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  KeyRound,
  Loader2,
  LogOut,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Wrench,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import {
  TracebaseDifficulty,
  TracebaseEvidenceFile,
  TracebaseRoomAdmin,
  TracebaseTaskAdmin,
} from '@/types/tracebase';
import {
  claimTracebaseAdminPasscode,
  createAdminRoomRequest,
  fetchAdminRooms,
  fetchTracebaseAdminStatus,
  loginTracebaseAdminPasscode,
  updateAdminRoomRequest,
} from '@/services/tracebaseApi';

interface TracebaseAdminCreatorProps {
  onBackToCatalog: () => void;
  onRoomsUpdated: () => void;
}

function createBlankRoomTemplate(): TracebaseRoomAdmin {
  const stamp = Date.now().toString().slice(-4);
  return {
    slug: `custom-room-${stamp}`,
    title: 'New Synthetic DFIR Room',
    subtitle: 'Guided investigation using synthetic text or JSON evidence.',
    category: 'Network Forensics',
    difficulty: 'Beginner',
    estimatedMinutes: 25,
    prerequisites: [],
    caseBrief:
      'Describe the synthetic incident scenario here. Use only fictional hostnames, *.example.com domains, and RFC 5737 IPs.',
    learningObjectives: [
      'Inspect synthetic logs to identify key host or network indicators.',
      'Reconstruct the sequence of events across timestamps.',
    ],
    evidenceFiles: [
      {
        filename: 'synthetic-log.txt',
        format: 'text',
        description: 'Synthetic plain-text artifact for guided learner triage.',
        content:
          '# TRACEBASE SYNTHETIC ARTIFACT\n2026-03-14T10:00:00Z | host=ws-demo-01 | src=10.20.4.18 | dst=198.51.100.12 | event=example_request',
      },
    ],
    tasks: [
      {
        id: `custom-${stamp}-t1`,
        order: 1,
        title: 'Inspect Initial Indicator',
        concept: 'Explain one forensic concept concisely before asking the learner to verify it.',
        question: 'Which synthetic destination IP appears in synthetic-log.txt?',
        placeholder: '198.51.100.x',
        hint: 'Check the dst= field on the log entry.',
        acceptedAnswers: ['198.51.100.12'],
        explanation: '198.51.100.12 is the destination IP logged in the synthetic record.',
      },
    ],
    finalChallenge: {
      title: 'Final Investigation Challenge',
      prompt: 'Enter the internal hostname logged in synthetic-log.txt.',
      placeholder: 'ws-demo-01',
      hint: 'Check the host= attribute.',
      acceptedAnswers: ['ws-demo-01'],
      explanation: 'ws-demo-01 initiated the logged synthetic event.',
    },
    conclusion: {
      summary: 'Summary of findings from this synthetic training room.',
      takeaways: ['Verify artifacts carefully using synthetic logs.'],
      nextRoomSlug: null,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function TracebaseAdminCreator({
  onBackToCatalog,
  onRoomsUpdated,
}: TracebaseAdminCreatorProps) {
  const { user, isAdmin, isQuizOnlyAdmin } = useAuth();
  const [authStatus, setAuthStatus] = useState<{
    configured: boolean;
    mode: 'env' | 'claimed' | 'unclaimed';
  } | null>(null);
  // Bearer token held strictly in memory (never localStorage/sessionStorage)
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [rooms, setRooms] = useState<TracebaseRoomAdmin[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>('');
  const [isNewRoom, setIsNewRoom] = useState(false);
  const [draft, setDraft] = useState<TracebaseRoomAdmin | null>(null);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadStatusAndAutoAuth = useCallback(async () => {
    try {
      const status = await fetchTracebaseAdminStatus();
      setAuthStatus(status);
    } catch {
      setAuthStatus({ configured: false, mode: 'unclaimed' });
    }

    if (user && isAdmin && !isQuizOnlyAdmin) {
      try {
        const idToken = await user.getIdToken();
        setSessionToken(idToken);
      } catch {
        // Fallback to passcode login
      }
    }
  }, [user, isAdmin, isQuizOnlyAdmin]);

  useEffect(() => {
    loadStatusAndAutoAuth();
  }, [loadStatusAndAutoAuth]);

  const loadAdminRoomList = useCallback(async (token: string, preserveSlug?: string) => {
    setLoadingRooms(true);
    setAuthError(null);
    try {
      const loaded = await fetchAdminRooms(token);
      setRooms(loaded);
      const target =
        (preserveSlug && loaded.find((r) => r.slug === preserveSlug)) || loaded[0] || null;
      if (target) {
        setSelectedSlug(target.slug);
        setDraft(JSON.parse(JSON.stringify(target)));
        setIsNewRoom(false);
      }
    } catch (err: any) {
      setSessionToken(null);
      setAuthError(err?.message || 'Admin session expired or unauthorized.');
    } finally {
      setLoadingRooms(false);
    }
  }, []);

  useEffect(() => {
    if (sessionToken) {
      loadAdminRoomList(sessionToken);
    }
  }, [sessionToken, loadAdminRoomList]);

  const handlePasscodeAuth = async (e: FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError(null);
    try {
      const res =
        authStatus?.mode === 'unclaimed'
          ? await claimTracebaseAdminPasscode(passcodeInput)
          : await loginTracebaseAdminPasscode(passcodeInput);
      setPasscodeInput('');
      setSessionToken(res.token);
      setAuthStatus({ configured: true, mode: 'claimed' });
    } catch (err: any) {
      setAuthError(err?.message || 'Authentication failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSelectExisting = (room: TracebaseRoomAdmin) => {
    setIsNewRoom(false);
    setSelectedSlug(room.slug);
    setDraft(JSON.parse(JSON.stringify(room)));
    setSaveMessage(null);
  };

  const handleCreateBlank = () => {
    const template = createBlankRoomTemplate();
    setIsNewRoom(true);
    setSelectedSlug(template.slug);
    setDraft(template);
    setSaveMessage(null);
  };

  const handleSaveRoom = async (e: FormEvent) => {
    e.preventDefault();
    if (!sessionToken || !draft) return;
    setSaving(true);
    setSaveMessage(null);
    try {
      const saved = isNewRoom
        ? await createAdminRoomRequest(sessionToken, draft)
        : await updateAdminRoomRequest(sessionToken, selectedSlug, draft);
      setSaveMessage({
        type: 'ok',
        text: isNewRoom
          ? `Created room "${saved.title}" (${saved.slug}).`
          : `Saved updates to "${saved.title}".`,
      });
      await loadAdminRoomList(sessionToken, saved.slug);
      onRoomsUpdated();
    } catch (err: any) {
      setSaveMessage({
        type: 'err',
        text: err?.message || 'Failed to save room.',
      });
    } finally {
      setSaving(false);
    }
  };

  const updateEvidenceFile = (idx: number, patch: Partial<TracebaseEvidenceFile>) => {
    if (!draft) return;
    const next = [...draft.evidenceFiles];
    next[idx] = { ...next[idx], ...patch };
    setDraft({ ...draft, evidenceFiles: next });
  };

  const addEvidenceFile = () => {
    if (!draft) return;
    setDraft({
      ...draft,
      evidenceFiles: [
        ...draft.evidenceFiles,
        {
          filename: `artifact-${draft.evidenceFiles.length + 1}.txt`,
          format: 'text',
          description: 'Synthetic artifact description',
          content: '# Synthetic evidence lines\n',
        },
      ],
    });
  };

  const removeEvidenceFile = (idx: number) => {
    if (!draft || draft.evidenceFiles.length <= 1) return;
    setDraft({
      ...draft,
      evidenceFiles: draft.evidenceFiles.filter((_, i) => i !== idx),
    });
  };

  const updateTask = (idx: number, patch: Partial<TracebaseTaskAdmin>) => {
    if (!draft) return;
    const next = [...draft.tasks];
    next[idx] = { ...next[idx], ...patch };
    setDraft({ ...draft, tasks: next });
  };

  const addTask = () => {
    if (!draft) return;
    const order = draft.tasks.length + 1;
    setDraft({
      ...draft,
      tasks: [
        ...draft.tasks,
        {
          id: `${draft.slug}-t${order}-${Date.now().toString().slice(-3)}`,
          order,
          title: `Task ${order}`,
          concept: '',
          question: '',
          placeholder: '',
          hint: '',
          acceptedAnswers: ['answer'],
          explanation: '',
        },
      ],
    });
  };

  const removeTask = (idx: number) => {
    if (!draft || draft.tasks.length <= 1) return;
    const next = draft.tasks
      .filter((_, i) => i !== idx)
      .map((t, newIdx) => ({ ...t, order: newIdx + 1 }));
    setDraft({ ...draft, tasks: next });
  };

  // Locked Auth Screen
  if (!sessionToken) {
    const isUnclaimed = authStatus?.mode === 'unclaimed';
    return (
      <div className="max-w-lg mx-auto py-8 text-slate-100 space-y-5">
        <button
          type="button"
          onClick={onBackToCatalog}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0c1322] hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 cursor-pointer"
        >
          <ArrowLeft size={14} />
          Back to Room Catalog
        </button>

        <div className="rounded-xl border border-slate-800 bg-[#0c1322] p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg border border-cyan-500/40 bg-cyan-500/10 flex items-center justify-center text-cyan-300">
              <KeyRound size={18} />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">Room Creator / Admin Access</h1>
              <p className="text-xs text-slate-400">
                Accepted answers and room definitions are protected server-side.
              </p>
            </div>
          </div>

          <p className="text-sm text-slate-300 leading-relaxed">
            {isUnclaimed
              ? 'First-run setup: create a Tracebase Admin Passcode (8+ characters) to unlock room editing and creation. You can also sign in with a ForenClue administrator account.'
              : 'Enter the Tracebase Admin Passcode (or sign in with a ForenClue administrator account) to edit room text, tasks, hints, accepted answers, and evidence files.'}
          </p>

          <form onSubmit={handlePasscodeAuth} className="space-y-3">
            <label htmlFor="tracebase-admin-passcode" className="block text-xs font-mono text-slate-300">
              {isUnclaimed ? 'Set Admin Passcode (min 8 chars)' : 'Admin Passcode'}
            </label>
            <input
              id="tracebase-admin-passcode"
              type="password"
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
              placeholder={isUnclaimed ? 'Create an 8+ character passcode' : 'Enter passcode'}
              className="w-full rounded-lg border border-slate-700 bg-[#070b14] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
            {authError && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                {authError}
              </div>
            )}
            <button
              type="submit"
              disabled={authBusy}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors cursor-pointer"
            >
              {authBusy ? <Loader2 size={15} className="animate-spin" /> : <ShieldCheck size={15} />}
              {isUnclaimed ? 'Claim Admin & Open Creator' : 'Unlock Room Creator'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 text-slate-100">
      {/* Admin Header */}
      <div className="rounded-xl border border-slate-800 bg-[#0c1322] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToCatalog}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#070b14] hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 cursor-pointer"
          >
            <ArrowLeft size={14} />
            Catalog
          </button>
          <div>
            <div className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-cyan-400">
              <Wrench size={13} />
              <span>Tracebase Admin Console</span>
            </div>
            <h1 className="text-xl font-bold text-white">Room Creator &amp; Editor</h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCreateBlank}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 px-3 py-1.5 text-xs font-semibold text-cyan-300 cursor-pointer"
          >
            <Plus size={14} />
            New Room
          </button>
          <button
            type="button"
            onClick={() => setSessionToken(null)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#070b14] hover:bg-slate-800 px-3 py-1.5 text-xs text-slate-300 cursor-pointer"
          >
            <LogOut size={13} />
            Lock Admin
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Room Selector Sidebar */}
        <aside className="lg:col-span-3 rounded-xl border border-slate-800 bg-[#0c1322] p-3 space-y-2">
          <div className="px-2 py-1 text-[11px] font-mono uppercase tracking-wider text-slate-400">
            Rooms ({rooms.length})
          </div>
          {loadingRooms ? (
            <div className="p-4 text-xs text-slate-400 flex items-center gap-2">
              <Loader2 size={14} className="animate-spin" /> Loading rooms...
            </div>
          ) : (
            rooms.map((room) => (
              <button
                key={room.slug}
                type="button"
                onClick={() => handleSelectExisting(room)}
                className={cn(
                  'w-full text-left rounded-lg border px-3 py-2.5 transition-colors cursor-pointer',
                  !isNewRoom && selectedSlug === room.slug
                    ? 'border-cyan-400 bg-cyan-500/10'
                    : 'border-slate-800 bg-[#070b14] hover:border-slate-700'
                )}
              >
                <div className="text-sm font-semibold text-white truncate">{room.title}</div>
                <div className="text-[11px] font-mono text-slate-400 truncate">
                  /{room.slug} · {room.tasks.length} tasks
                </div>
              </button>
            ))
          )}
        </aside>

        {/* Main Editor Form */}
        {draft && (
          <form onSubmit={handleSaveRoom} className="lg:col-span-9 space-y-5">
            {saveMessage && (
              <div
                className={cn(
                  'rounded-lg border px-4 py-3 text-sm flex items-center gap-2',
                  saveMessage.type === 'ok'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                    : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                )}
              >
                {saveMessage.type === 'ok' && <CheckCircle2 size={16} />}
                <span>{saveMessage.text}</span>
              </div>
            )}

            {/* Basic Metadata */}
            <section className="rounded-xl border border-slate-800 bg-[#0c1322] p-5 space-y-4">
              <h2 className="text-sm font-mono uppercase tracking-wider text-cyan-400">
                1. Room Details &amp; Case Brief
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Room Title</label>
                  <input
                    type="text"
                    required
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-[#070b14] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Room Slug {isNewRoom ? '(editable for new room)' : '(locked)'}
                  </label>
                  <input
                    type="text"
                    required
                    disabled={!isNewRoom}
                    value={draft.slug}
                    onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-[#070b14] disabled:opacity-60 px-3 py-2 text-sm font-mono text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Subtitle</label>
                <input
                  type="text"
                  value={draft.subtitle}
                  onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
                  className="w-full rounded-lg border border-slate-700 bg-[#070b14] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Category</label>
                  <input
                    type="text"
                    value={draft.category}
                    onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-[#070b14] px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Difficulty</label>
                  <select
                    value={draft.difficulty}
                    onChange={(e) =>
                      setDraft({ ...draft, difficulty: e.target.value as TracebaseDifficulty })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-[#070b14] px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Est. Minutes</label>
                  <input
                    type="number"
                    min={5}
                    max={240}
                    value={draft.estimatedMinutes}
                    onChange={(e) =>
                      setDraft({ ...draft, estimatedMinutes: Number(e.target.value) || 25 })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-[#070b14] px-3 py-2 text-xs font-mono text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Prerequisites (slugs, comma-sep)
                  </label>
                  <input
                    type="text"
                    value={draft.prerequisites.join(', ')}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        prerequisites: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="first-look-at-pcaps"
                    className="w-full rounded-lg border border-slate-700 bg-[#070b14] px-3 py-2 text-xs font-mono text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Case Brief</label>
                <textarea
                  rows={3}
                  required
                  value={draft.caseBrief}
                  onChange={(e) => setDraft({ ...draft, caseBrief: e.target.value })}
                  className="w-full rounded-lg border border-slate-700 bg-[#070b14] px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">
                  Learning Objectives (one per line)
                </label>
                <textarea
                  rows={3}
                  value={draft.learningObjectives.join('\n')}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      learningObjectives: e.target.value.split('\n').filter((l) => l.trim().length > 0),
                    })
                  }
                  className="w-full rounded-lg border border-slate-700 bg-[#070b14] px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </section>

            {/* Evidence Files */}
            <section className="rounded-xl border border-slate-800 bg-[#0c1322] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-mono uppercase tracking-wider text-cyan-400">
                  2. Synthetic Evidence Files ({draft.evidenceFiles.length})
                </h2>
                <button
                  type="button"
                  onClick={addEvidenceFile}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#070b14] hover:border-cyan-400 px-3 py-1 text-xs text-cyan-300 cursor-pointer"
                >
                  <Plus size={13} />
                  Add Evidence File
                </button>
              </div>

              {draft.evidenceFiles.map((file, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-slate-800 bg-[#070b14] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
                      <FileText size={14} className="text-cyan-400" />
                      <span>Evidence #{idx + 1}</span>
                    </div>
                    {draft.evidenceFiles.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeEvidenceFile(idx)}
                        className="inline-flex items-center gap-1 text-xs text-rose-300 hover:text-rose-200 cursor-pointer"
                      >
                        <Trash2 size={13} />
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Filename</label>
                      <input
                        type="text"
                        required
                        value={file.filename}
                        onChange={(e) => updateEvidenceFile(idx, { filename: e.target.value })}
                        className="w-full rounded border border-slate-700 bg-[#0c1322] px-2.5 py-1.5 text-xs font-mono text-white focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Format</label>
                      <select
                        value={file.format}
                        onChange={(e) =>
                          updateEvidenceFile(idx, {
                            format: e.target.value as 'text' | 'json',
                          })
                        }
                        className="w-full rounded border border-slate-700 bg-[#0c1322] px-2.5 py-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                      >
                        <option value="text">Text (.txt)</option>
                        <option value="json">JSON (.json)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Description</label>
                      <input
                        type="text"
                        value={file.description}
                        onChange={(e) => updateEvidenceFile(idx, { description: e.target.value })}
                        className="w-full rounded border border-slate-700 bg-[#0c1322] px-2.5 py-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Synthetic File Content
                    </label>
                    <textarea
                      rows={6}
                      value={file.content}
                      onChange={(e) => updateEvidenceFile(idx, { content: e.target.value })}
                      className="w-full rounded border border-slate-700 bg-[#050811] px-3 py-2 text-xs font-mono text-slate-200 focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                </div>
              ))}
            </section>

            {/* Numbered Tasks */}
            <section className="rounded-xl border border-slate-800 bg-[#0c1322] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-mono uppercase tracking-wider text-cyan-400">
                  3. Guided Tasks &amp; Server-Validated Answers ({draft.tasks.length})
                </h2>
                <button
                  type="button"
                  onClick={addTask}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#070b14] hover:border-cyan-400 px-3 py-1 text-xs text-cyan-300 cursor-pointer"
                >
                  <Plus size={13} />
                  Add Task
                </button>
              </div>

              {draft.tasks.map((task, idx) => (
                <div
                  key={task.id}
                  className="rounded-lg border border-slate-800 bg-[#070b14] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-cyan-300">
                      Task {String(idx + 1).padStart(2, '0')}
                    </span>
                    {draft.tasks.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeTask(idx)}
                        className="inline-flex items-center gap-1 text-xs text-rose-300 hover:text-rose-200 cursor-pointer"
                      >
                        <Trash2 size={13} />
                        Remove Task
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Task Title</label>
                      <input
                        type="text"
                        required
                        value={task.title}
                        onChange={(e) => updateTask(idx, { title: e.target.value })}
                        className="w-full rounded border border-slate-700 bg-[#0c1322] px-2.5 py-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        Accepted Answers (comma-separated, server-only)
                      </label>
                      <input
                        type="text"
                        required
                        value={task.acceptedAnswers.join(', ')}
                        onChange={(e) =>
                          updateTask(idx, {
                            acceptedAnswers: e.target.value
                              .split(',')
                              .map((a) => a.trim())
                              .filter(Boolean),
                          })
                        }
                        className="w-full rounded border border-slate-700 bg-[#0c1322] px-2.5 py-1.5 text-xs font-mono text-emerald-200 focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Concept Taught (1 concept per task)
                    </label>
                    <textarea
                      rows={2}
                      value={task.concept}
                      onChange={(e) => updateTask(idx, { concept: e.target.value })}
                      className="w-full rounded border border-slate-700 bg-[#0c1322] px-2.5 py-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Question</label>
                      <input
                        type="text"
                        required
                        value={task.question}
                        onChange={(e) => updateTask(idx, { question: e.target.value })}
                        className="w-full rounded border border-slate-700 bg-[#0c1322] px-2.5 py-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Optional Hint</label>
                      <input
                        type="text"
                        value={task.hint}
                        onChange={(e) => updateTask(idx, { hint: e.target.value })}
                        className="w-full rounded border border-slate-700 bg-[#0c1322] px-2.5 py-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Explanation (shown only after correct answer)
                    </label>
                    <input
                      type="text"
                      value={task.explanation}
                      onChange={(e) => updateTask(idx, { explanation: e.target.value })}
                      className="w-full rounded border border-slate-700 bg-[#0c1322] px-2.5 py-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                </div>
              ))}
            </section>

            {/* Final Challenge & Conclusion */}
            <section className="rounded-xl border border-slate-800 bg-[#0c1322] p-5 space-y-4">
              <h2 className="text-sm font-mono uppercase tracking-wider text-cyan-400">
                4. Final Investigation Challenge &amp; Conclusion
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Challenge Title</label>
                  <input
                    type="text"
                    value={draft.finalChallenge.title}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        finalChallenge: { ...draft.finalChallenge, title: e.target.value },
                      })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-[#070b14] px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Accepted Answers (comma-separated)
                  </label>
                  <input
                    type="text"
                    required
                    value={draft.finalChallenge.acceptedAnswers.join(', ')}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        finalChallenge: {
                          ...draft.finalChallenge,
                          acceptedAnswers: e.target.value
                            .split(',')
                            .map((a) => a.trim())
                            .filter(Boolean),
                        },
                      })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-[#070b14] px-3 py-2 text-xs font-mono text-emerald-200 focus:border-cyan-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Challenge Prompt</label>
                <textarea
                  rows={2}
                  required
                  value={draft.finalChallenge.prompt}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      finalChallenge: { ...draft.finalChallenge, prompt: e.target.value },
                    })
                  }
                  className="w-full rounded-lg border border-slate-700 bg-[#070b14] px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Challenge Hint</label>
                  <input
                    type="text"
                    value={draft.finalChallenge.hint}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        finalChallenge: { ...draft.finalChallenge, hint: e.target.value },
                      })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-[#070b14] px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Recommended Next Room
                  </label>
                  <select
                    value={draft.conclusion.nextRoomSlug || ''}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        conclusion: {
                          ...draft.conclusion,
                          nextRoomSlug: e.target.value || null,
                        },
                      })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-[#070b14] px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                  >
                    <option value="">None (End of Track)</option>
                    {rooms
                      .filter((r) => r.slug !== draft.slug)
                      .map((r) => (
                        <option key={r.slug} value={r.slug}>
                          {r.title} ({r.slug})
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Conclusion Summary</label>
                <textarea
                  rows={2}
                  value={draft.conclusion.summary}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      conclusion: { ...draft.conclusion, summary: e.target.value },
                    })
                  }
                  className="w-full rounded-lg border border-slate-700 bg-[#070b14] px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </section>

            {/* Sticky Save Bar */}
            <div className="flex items-center justify-end gap-3">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors cursor-pointer"
              >
                {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                {isNewRoom ? 'Create Room' : 'Save Room Changes'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
