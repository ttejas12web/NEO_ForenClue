import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Cpu,
  Image as ImageIcon,
  Lock,
  Maximize2,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { SEO } from '@/components/layout/SEO';
import { DigitalForensicsLab3D } from '@/components/laboratory/DigitalForensicsLab3D';
import { Nano3DModelStage } from '@/components/laboratory/Nano3DModelStage';
import { DfirCaseRoomsWorkbench } from '@/components/laboratory/DfirCaseRoomsWorkbench';
import {
  DF_RESEARCH_SOPS,
  DF_STUDIO_MODULES,
  EMAIL_HEADER_HOPS,
  HEX_SAMPLE_FILES,
  HIGH_YIELD_3D_GALLERY,
  LabModuleId,
  LabSkillLevel,
  LabStationId,
  MFT_CASE_RECORDS,
  PCAP_DNS_STREAMS,
  SQLITE_WAL_STAGES,
  VOLATILITY_PROCESS_TREE,
} from '@/data/digitalForensicsLabData';

type WorkspaceTab = 'lab' | 'rooms' | 'manual';

const SOURCE_SHA256 = '8f9c2a41e770c492d0b1a44318fe298a1b2c3d4e5f6a7b8c9d0e1f2a3b4d11e7';
const MATCHED_MD5 = 'd41d8cd98f00b204e9800998ecf8427e';
const TAMPERED_SHA256 = '3a11f9028c19e00277aa6308d421f9982c88e01f53d7a0019b82112a9c04b299';
const TAMPERED_MD5 = '9a0364b9e99bb480dd25e1f0284c8555';

const MODULE_PROGRESS_KEY = 'forenclue_df_studio_modules_v2';

export default function DigitalForensicsLab() {
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>('lab');
  const [activeModuleId, setActiveModuleId] = useState<LabModuleId>('write-blocking');
  const [stageMode, setStageMode] = useState<'nano3d' | 'webgl'>('nano3d');
  const [selectedStation, setSelectedStation] = useState<LabStationId>('write-blocker');
  const [requestedRoomLevel, setRequestedRoomLevel] = useState<LabSkillLevel>('beginner');

  // Module 1: Write Blocker + SHA-256
  const [writeBlockerActive, setWriteBlockerActive] = useState(true);
  const [hashIntegrityStatus, setHashIntegrityStatus] = useState<'idle' | 'verified' | 'contaminated'>('idle');

  // Module 2: Hex Signatures
  const [selectedHexId, setSelectedHexId] = useState(HEX_SAMPLE_FILES[0].id);
  const [selectedHexByteIdx, setSelectedHexByteIdx] = useState(0);

  // Module 3: Volatility RAM
  const [selectedPid, setSelectedPid] = useState(3984);

  // Module 4: NTFS $MFT & Email Hops (clean toggle between the two sub-views)
  const [ntfsSubTool, setNtfsSubTool] = useState<'mft' | 'email'>('mft');
  const [selectedMftId, setSelectedMftId] = useState(MFT_CASE_RECORDS[0].id);
  const [readBottomToTop, setReadBottomToTop] = useState(true);

  // Module 5: SQLite WAL Stage
  const [walStageIdx, setWalStageIdx] = useState(0);

  // Module 6: PCAP DNS Entropy Threshold
  const [entropyThreshold, setEntropyThreshold] = useState(4.2);

  // Per-module verification state (persisted)
  const [verifiedModules, setVerifiedModules] = useState<Partial<Record<LabModuleId, boolean>>>(() => {
    try {
      const saved = localStorage.getItem(MODULE_PROGRESS_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignore storage read errors
    }
    return {};
  });
  const [selectedAnswers, setSelectedAnswers] = useState<Partial<Record<LabModuleId, number>>>({});
  const [roomProgress, setRoomProgress] = useState({ cleared: 0, total: 3, points: 0 });
  const [lightboxImage, setLightboxImage] = useState<{ src: string; title: string; caption: string } | null>(null);
  const [failedVisuals, setFailedVisuals] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      localStorage.setItem(MODULE_PROGRESS_KEY, JSON.stringify(verifiedModules));
    } catch {
      // Ignore storage write errors
    }
  }, [verifiedModules]);

  const handleRoomsProgressChange = useCallback(
    (cleared: number, total: number, points: number) => {
      setRoomProgress({ cleared, total, points });
    },
    []
  );

  const activeModuleIndex = DF_STUDIO_MODULES.findIndex((m) => m.id === activeModuleId);
  const activeModule = DF_STUDIO_MODULES[activeModuleIndex] || DF_STUDIO_MODULES[0];
  const nextModule =
    activeModuleIndex < DF_STUDIO_MODULES.length - 1
      ? DF_STUDIO_MODULES[activeModuleIndex + 1]
      : null;

  const handleSelectModule = (modId: LabModuleId) => {
    setActiveModuleId(modId);
    const mod = DF_STUDIO_MODULES.find((m) => m.id === modId);
    if (mod) {
      setSelectedStation(mod.stationId);
    }
  };

  const handlePracticalChoice = (modId: LabModuleId, optIdx: number) => {
    setSelectedAnswers((prev) => ({ ...prev, [modId]: optIdx }));
    const mod = DF_STUDIO_MODULES.find((m) => m.id === modId);
    if (mod && optIdx === mod.check.correctIndex) {
      setVerifiedModules((prev) => ({ ...prev, [modId]: true }));
    }
  };

  const verifiedCount = DF_STUDIO_MODULES.filter((m) => verifiedModules[m.id]).length;
  const selectedHexFile =
    HEX_SAMPLE_FILES.find((f) => f.id === selectedHexId) || HEX_SAMPLE_FILES[0];
  const activeByteHex = selectedHexFile.magicBytes[selectedHexByteIdx] ?? selectedHexFile.magicBytes[0];
  const activeByteAscii =
    selectedHexFile.asciiPreview[selectedHexByteIdx] ?? selectedHexFile.asciiPreview[0];
  const selectedMftRecord =
    MFT_CASE_RECORDS.find((r) => r.id === selectedMftId) || MFT_CASE_RECORDS[0];
  const orderedHops = readBottomToTop ? [...EMAIL_HEADER_HOPS].reverse() : EMAIL_HEADER_HOPS;
  const selectedProc =
    VOLATILITY_PROCESS_TREE.find((p) => p.pid === selectedPid) ||
    VOLATILITY_PROCESS_TREE[VOLATILITY_PROCESS_TREE.length - 1];
  const currentWalState = SQLITE_WAL_STAGES[walStageIdx] || SQLITE_WAL_STAGES[0];
  const chosenOption = selectedAnswers[activeModule.id];

  return (
    <div className="min-h-screen bg-base text-text-main pb-20">
      <SEO
        title="Digital Forensics & Cybercrime 3D Virtual Lab | ForenClue"
        description="Interactive 3D Digital Forensics Virtual Laboratory for beginner to advanced students featuring photorealistic 3D hardware models, interactive write-blocking, hex headers, Volatility RAM, NTFS $MFT, SQLite WAL, PCAP entropy, and TryHackMe-style case rooms."
        keywords="digital forensics virtual lab, cyber forensics 3d simulation, write blocker simulation, hex magic bytes lab, ntfs mft timestomping, volatility pstree lab, sqlite wal forensics, dns tunneling pcap, bsa 2023 section 63"
        canonicalPath="/simulations/digital-forensics"
        type="software"
        image="https://forenclue.in/og/simulations.png"
        softwareDetails={{
          name: 'ForenClue 3D Digital Forensics & Cybercrime Virtual Lab',
          applicationCategory: 'EducationalApplication',
          operatingSystem: 'Web Browser',
        }}
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Virtual Labs', path: '/simulations' },
          { name: 'Digital Forensics Lab', path: '/simulations/digital-forensics' },
        ]}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-8">
        {/* Clean Single-Tier Studio Header */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-black/10 dark:border-white/10">
          <div className="space-y-2">
            <div className="flex items-center gap-3 text-xs text-text-muted">
              <Link
                to="/simulations"
                className="inline-flex items-center gap-1.5 hover:text-warning transition-colors"
              >
                <ArrowLeft size={14} />
                <span>Virtual Labs</span>
              </Link>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {verifiedCount}/6 Modules Verified · {roomProgress.cleared}/{roomProgress.total} Cases Solved
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-heading font-bold tracking-tight text-text-main text-balance">
              Digital Forensics Virtual Lab
            </h1>
          </div>

          {/* Crisp 3-Tab Workspace Switcher */}
          <nav
            aria-label="Laboratory views"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-surface border border-black/10 dark:border-white/10 self-start lg:self-auto"
          >
            {(
              [
                { id: 'lab', label: '3D Studio Lab' },
                { id: 'rooms', label: 'DFIR Case Rooms' },
                { id: 'manual', label: 'Reference & SOP' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setWorkspaceTab(tab.id)}
                className={cn(
                  'px-4 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer',
                  workspaceTab === tab.id
                    ? 'bg-warning text-crust font-semibold'
                    : 'text-text-muted hover:text-text-main'
                )}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </header>

        {/* ================================================================= */}
        {/* TAB 1: CLEAN 6-MODULE 3D STUDIO LAB                               */}
        {/* ================================================================= */}
        {workspaceTab === 'lab' && (
          <div className="space-y-6">
            {/* Calm 6-Step Curriculum Bar (Beginner -> Advanced) */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {DF_STUDIO_MODULES.map((mod) => {
                const isActive = mod.id === activeModule.id;
                const isDone = Boolean(verifiedModules[mod.id]);
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => handleSelectModule(mod.id)}
                    className={cn(
                      'inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer',
                      isActive
                        ? 'bg-surface border-warning text-text-main font-semibold shadow-sm'
                        : 'bg-transparent border-black/10 dark:border-white/10 text-text-muted hover:text-text-main hover:bg-surface/60'
                    )}
                  >
                    {isDone ? (
                      <CheckCircle2 size={14} className="text-emerald-500 shrink-0" />
                    ) : (
                      <span className="font-mono text-[11px] text-warning font-semibold">
                        {mod.number}
                      </span>
                    )}
                    <span>{mod.shortTitle}</span>
                  </button>
                );
              })}
            </div>

            {/* Clean 60 / 40 Educational Sandbox — ONE Focused Module at a Time */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* LEFT 60%: Photorealistic Nano Banana 3D Hardware Model (+ Optional WebGL Orbit) */}
              <div className="lg:col-span-7">
                {stageMode === 'nano3d' ? (
                  <Nano3DModelStage
                    key={activeModule.id}
                    module={activeModule}
                    onExpandImage={(src, title, caption) =>
                      setLightboxImage({ src, title, caption })
                    }
                    onOpenWebGL={() => {
                      setSelectedStation(activeModule.stationId);
                      setStageMode('webgl');
                    }}
                  />
                ) : (
                  <div className="space-y-3">
                    <div className="relative rounded-2xl border border-black/10 dark:border-white/10 bg-[#090f1d] overflow-hidden h-[430px] sm:h-[500px] shadow-xl">
                      <DigitalForensicsLab3D
                        activeLevel={activeModule.level}
                        selectedStation={selectedStation}
                        onSelectStation={setSelectedStation}
                        writeBlockerActive={writeBlockerActive}
                        hashIntegrityStatus={hashIntegrityStatus}
                      />
                    </div>
                    <div className="flex items-center justify-between px-1 text-xs text-text-muted">
                      <span>Interactive WebGL Workbench · Click hardware units or toggle Exploded View</span>
                      <button
                        type="button"
                        onClick={() => setStageMode('nano3d')}
                        className="inline-flex items-center gap-1.5 font-medium text-warning hover:underline cursor-pointer"
                      >
                        <ImageIcon size={13} />
                        <span>Back to Studio 3D Model</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* RIGHT 40%: Single Clean Interactive Experiment Deck */}
              <div className="lg:col-span-5 rounded-2xl border border-black/10 dark:border-white/10 bg-surface p-6 space-y-6">
                <div className="space-y-1">
                  <div className="text-xs font-mono text-warning">
                    Module {activeModule.number} · {activeModule.levelLabel}
                  </div>
                  <h2 className="text-lg sm:text-xl font-heading font-bold text-text-main leading-snug">
                    {activeModule.title}
                  </h2>
                </div>

                {/* MODULE 01 SIMULATOR: Write-Blocker & SHA-256 Parity */}
                {activeModule.id === 'write-blocking' && (
                  <div className="space-y-4">
                    <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
                      Choose whether the hardware write-blocker is engaged before acquiring the suspect NVMe SSD, then run bitstream hashing.
                    </p>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setWriteBlockerActive(true);
                          setHashIntegrityStatus('idle');
                        }}
                        className={cn(
                          'py-2.5 px-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer',
                          writeBlockerActive
                            ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-700 dark:text-emerald-300 font-semibold'
                            : 'bg-base border-black/10 dark:border-white/10 text-text-muted hover:text-text-main'
                        )}
                      >
                        Write Blocker: ON
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setWriteBlockerActive(false);
                          setHashIntegrityStatus('idle');
                        }}
                        className={cn(
                          'py-2.5 px-3 rounded-xl border text-xs font-medium transition-colors cursor-pointer',
                          !writeBlockerActive
                            ? 'bg-rose-500/15 border-rose-500/50 text-rose-700 dark:text-rose-300 font-semibold'
                            : 'bg-base border-black/10 dark:border-white/10 text-text-muted hover:text-text-main'
                        )}
                      >
                        Direct OS Mount (OFF)
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setHashIntegrityStatus(writeBlockerActive ? 'verified' : 'contaminated')
                      }
                      className="w-full py-2.5 px-4 rounded-xl bg-warning text-crust font-semibold text-xs sm:text-sm hover:opacity-95 transition-opacity cursor-pointer"
                    >
                      Acquire Bitstream (.E01) &amp; Verify SHA-256
                    </button>

                    {hashIntegrityStatus !== 'idle' && (
                      <div className="pt-3 border-t border-black/10 dark:border-white/10 space-y-2 text-xs">
                        <div className="flex items-center gap-2 font-semibold">
                          {hashIntegrityStatus === 'verified' ? (
                            <>
                              <ShieldCheck size={16} className="text-emerald-500 shrink-0" />
                              <span className="text-emerald-700 dark:text-emerald-300">
                                Integrity Verified — Court-Admissible Clone
                              </span>
                            </>
                          ) : (
                            <>
                              <ShieldAlert size={16} className="text-rose-500 shrink-0" />
                              <span className="text-rose-700 dark:text-rose-300">
                                Hash Mismatch — Original Drive Contaminated
                              </span>
                            </>
                          )}
                        </div>
                        <div className="font-mono text-[11px] text-text-muted space-y-1 break-all tabular-nums">
                          <div>Source SHA-256: {SOURCE_SHA256.slice(0, 32)}...</div>
                          <div>
                            Output SHA-256:{' '}
                            {(hashIntegrityStatus === 'verified'
                              ? SOURCE_SHA256
                              : TAMPERED_SHA256
                            ).slice(0, 32)}
                            ...
                          </div>
                          <div>
                            MD5: {hashIntegrityStatus === 'verified' ? MATCHED_MD5 : TAMPERED_MD5}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* MODULE 02 SIMULATOR: Interactive Magic Byte Inspector */}
                {activeModule.id === 'hex-signatures' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-2">
                      {HEX_SAMPLE_FILES.map((file) => (
                        <button
                          key={file.id}
                          type="button"
                          onClick={() => {
                            setSelectedHexId(file.id);
                            setSelectedHexByteIdx(0);
                          }}
                          className={cn(
                            'px-3 py-2 rounded-xl border text-left text-xs font-mono truncate transition-colors cursor-pointer',
                            selectedHexId === file.id
                              ? 'bg-warning/15 border-warning text-text-main font-semibold'
                              : 'bg-base border-black/10 dark:border-white/10 text-text-muted hover:text-text-main'
                          )}
                        >
                          {file.filename}
                        </button>
                      ))}
                    </div>

                    <div className="space-y-3 pt-2 border-t border-black/10 dark:border-white/10">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-text-muted">{selectedHexFile.reportedExtension}</span>
                        <span
                          className={cn(
                            'font-semibold',
                            selectedHexFile.isSpoofed
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          )}
                        >
                          {selectedHexFile.verdict}
                        </span>
                      </div>

                      <div className="font-mono text-xs bg-base p-3.5 rounded-xl border border-black/10 dark:border-white/10 space-y-2.5">
                        <div className="flex items-center justify-between text-[11px] text-text-muted">
                          <span>Offset 0x00 (click any byte)</span>
                          <span className="text-warning font-semibold">
                            0x{selectedHexByteIdx.toString(16).padStart(2, '0').toUpperCase()} ={' '}
                            {activeByteHex} (&apos;{activeByteAscii}&apos;)
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedHexFile.magicBytes.map((b, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => setSelectedHexByteIdx(i)}
                              className={cn(
                                'px-1.5 py-0.5 rounded transition-colors cursor-pointer',
                                selectedHexByteIdx === i
                                  ? 'ring-2 ring-cyan-400 bg-cyan-500/20 text-text-main font-bold'
                                  : i < 4
                                    ? 'bg-warning/20 text-warning font-bold'
                                    : 'text-text-main hover:bg-surface'
                              )}
                            >
                              {b}
                            </button>
                          ))}
                        </div>
                        <div className="text-[11px] text-emerald-600 dark:text-emerald-400">
                          ASCII: {selectedHexFile.asciiPreview.join(' ')}
                        </div>
                      </div>

                      <p className="text-xs text-text-muted leading-relaxed">
                        <strong className="text-text-main">{selectedHexFile.trueFormat}:</strong>{' '}
                        {selectedHexFile.explanation}
                      </p>
                    </div>
                  </div>
                )}

                {/* MODULE 03 SIMULATOR: Volatility 3 RAM Process Tree */}
                {activeModule.id === 'volatility-ram' && (
                  <div className="space-y-4">
                    <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
                      Click any process captured from volatile RAM (`windows.pstree`) to inspect its parent PID and binary path.
                    </p>

                    <div className="rounded-xl border border-black/10 dark:border-white/10 bg-base overflow-hidden">
                      {VOLATILITY_PROCESS_TREE.map((proc) => {
                        const isRoot = proc.ppid === 0 || proc.pid === 2410;
                        const isChild = proc.ppid === 516 || proc.ppid === 2410;
                        return (
                          <button
                            key={proc.pid}
                            type="button"
                            onClick={() => setSelectedPid(proc.pid)}
                            className={cn(
                              'w-full px-3.5 py-2.5 text-left text-xs font-mono border-b last:border-b-0 border-black/5 dark:border-white/5 flex items-center justify-between gap-2 transition-colors cursor-pointer',
                              selectedPid === proc.pid
                                ? 'bg-warning/15 text-text-main font-semibold'
                                : 'text-text-muted hover:bg-surface'
                            )}
                          >
                            <span className="truncate">
                              {isChild ? '   └─ ' : !isRoot ? '├─ ' : ''}
                              {proc.processName} (PID {proc.pid})
                            </span>
                            <span
                              className={
                                proc.suspicious
                                  ? 'text-rose-600 dark:text-rose-400 shrink-0 font-bold'
                                  : 'text-emerald-600 dark:text-emerald-400 shrink-0'
                              }
                            >
                              {proc.suspicious ? 'Masqueraded' : 'Valid'}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="space-y-1 text-xs leading-relaxed">
                      <div className="font-mono text-text-main font-semibold break-all">
                        {selectedProc.imagePath} · PPID {selectedProc.ppid}
                      </div>
                      <p className="text-text-muted">{selectedProc.finding}</p>
                    </div>
                  </div>
                )}

                {/* MODULE 04 SIMULATOR: NTFS $MFT or Email Header Hop Tracer (Clean Toggle) */}
                {activeModule.id === 'ntfs-email' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-base border border-black/10 dark:border-white/10">
                      <button
                        type="button"
                        onClick={() => setNtfsSubTool('mft')}
                        className={cn(
                          'py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer',
                          ntfsSubTool === 'mft'
                            ? 'bg-surface text-text-main font-semibold shadow-sm'
                            : 'text-text-muted hover:text-text-main'
                        )}
                      >
                        NTFS $MFT Timestomping
                      </button>
                      <button
                        type="button"
                        onClick={() => setNtfsSubTool('email')}
                        className={cn(
                          'py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer',
                          ntfsSubTool === 'email'
                            ? 'bg-surface text-text-main font-semibold shadow-sm'
                            : 'text-text-muted hover:text-text-main'
                        )}
                      >
                        Email Header Tracer
                      </button>
                    </div>

                    {ntfsSubTool === 'mft' ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-2">
                          {MFT_CASE_RECORDS.map((rec) => (
                            <button
                              key={rec.id}
                              type="button"
                              onClick={() => setSelectedMftId(rec.id)}
                              className={cn(
                                'px-3 py-2 rounded-xl border text-left text-xs truncate transition-colors cursor-pointer',
                                selectedMftId === rec.id
                                  ? 'bg-warning/15 border-warning text-text-main font-semibold'
                                  : 'bg-base border-black/10 dark:border-white/10 text-text-muted hover:text-text-main'
                              )}
                            >
                              {rec.fileName}
                            </button>
                          ))}
                        </div>

                        <div className="space-y-2 text-xs">
                          <div className="flex items-center justify-between tabular-nums">
                            <span className="text-text-muted">
                              {selectedMftRecord.sizeBytes.toLocaleString()} bytes
                            </span>
                            <span
                              className={
                                selectedMftRecord.timestomped
                                  ? 'text-rose-600 dark:text-rose-400 font-semibold'
                                  : 'text-emerald-600 dark:text-emerald-400 font-semibold'
                              }
                            >
                              {selectedMftRecord.timestomped
                                ? 'Timestomping Mismatch'
                                : 'Timestamps Consistent'}
                            </span>
                          </div>
                          <div className="font-mono text-[11px] bg-base p-3 rounded-xl border border-black/10 dark:border-white/10 space-y-1 tabular-nums">
                            <div>$STANDARD_INFO (0x10): {selectedMftRecord.siCreated}</div>
                            <div>$FILE_NAME (0x30):    {selectedMftRecord.fnCreated}</div>
                            <div className="text-text-muted pt-1">
                              {selectedMftRecord.clusterDetail}
                            </div>
                          </div>
                          <p className="text-text-muted leading-relaxed">
                            {selectedMftRecord.forensicTakeaway}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-text-muted">Received: Header Order</span>
                          <button
                            type="button"
                            onClick={() => setReadBottomToTop((prev) => !prev)}
                            className="text-warning font-medium hover:underline cursor-pointer"
                          >
                            {readBottomToTop ? 'Switch to Raw Top→Bottom' : 'Switch to Chronological'}
                          </button>
                        </div>

                        <div className="space-y-2">
                          {orderedHops.map((hop) => (
                            <div
                              key={hop.orderFromTop}
                              className={cn(
                                'rounded-xl border p-3 text-xs space-y-1',
                                hop.isOriginatingAttacker
                                  ? 'bg-amber-500/10 border-amber-500/40'
                                  : 'bg-base border-black/10 dark:border-white/10'
                              )}
                            >
                              <div className="flex items-center justify-between text-[11px] text-text-muted">
                                <span>{hop.chronologicalStep}</span>
                                <span className="font-mono font-semibold text-text-main tabular-nums">
                                  {hop.ipAddress}
                                </span>
                              </div>
                              <div className="text-[11px] text-text-muted">{hop.role}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* MODULE 05 SIMULATOR: SQLite WAL Checkpoint Lifecycle */}
                {activeModule.id === 'sqlite-mobile' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-text-muted">Select WAL Handling Stage</span>
                      <span className="font-mono font-semibold text-text-main tabular-nums">
                        Recoverable Rows: {currentWalState.recoveredRows}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {SQLITE_WAL_STAGES.map((st, idx) => (
                        <button
                          key={st.stage}
                          type="button"
                          onClick={() => setWalStageIdx(idx)}
                          className={cn(
                            'py-2 px-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer',
                            walStageIdx === idx
                              ? 'bg-warning/15 border-warning text-text-main font-semibold'
                              : 'bg-base border-black/10 dark:border-white/10 text-text-muted hover:text-text-main'
                          )}
                        >
                          Stage {idx + 1}
                        </button>
                      ))}
                    </div>

                    <div className="space-y-2.5 pt-2 border-t border-black/10 dark:border-white/10 text-xs">
                      <div className="font-semibold text-text-main">{currentWalState.title}</div>
                      <div className="font-mono text-[11px] bg-base p-3 rounded-xl border border-black/10 dark:border-white/10 text-text-muted leading-relaxed">
                        {currentWalState.walFrames}
                      </div>
                      <p
                        className={
                          currentWalState.recoveredRows > 0
                            ? 'text-emerald-600 dark:text-emerald-400 font-medium leading-relaxed'
                            : 'text-rose-600 dark:text-rose-400 font-medium leading-relaxed'
                        }
                      >
                        {currentWalState.recoveryOutcome}
                      </p>
                    </div>
                  </div>
                )}

                {/* MODULE 06 SIMULATOR: PCAP DNS Entropy Threshold */}
                {activeModule.id === 'network-pcap' && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-text-muted">Shannon Entropy Alert Threshold</span>
                        <span className="font-mono font-semibold text-text-main tabular-nums">
                          {entropyThreshold.toFixed(1)} bits/char
                        </span>
                      </div>
                      <input
                        type="range"
                        min={2.5}
                        max={4.9}
                        step={0.1}
                        value={entropyThreshold}
                        onChange={(e) => setEntropyThreshold(parseFloat(e.target.value))}
                        aria-label="DNS Shannon Entropy Threshold"
                        className="w-full accent-warning cursor-pointer"
                      />
                    </div>

                    <div className="space-y-2.5">
                      {PCAP_DNS_STREAMS.map((stream) => {
                        const flagged = stream.shannonEntropy >= entropyThreshold;
                        return (
                          <div
                            key={stream.id}
                            className={cn(
                              'rounded-xl border p-3 text-xs space-y-1',
                              flagged
                                ? 'bg-rose-500/10 border-rose-500/40'
                                : 'bg-base border-black/10 dark:border-white/10'
                            )}
                          >
                            <div className="flex items-center justify-between font-mono">
                              <span className="text-text-main font-semibold">{stream.sourceIp}</span>
                              <span
                                className={
                                  flagged
                                    ? 'text-rose-600 dark:text-rose-400 font-bold tabular-nums'
                                    : 'text-emerald-600 dark:text-emerald-400 tabular-nums'
                                }
                              >
                                {stream.shannonEntropy.toFixed(2)} bits ·{' '}
                                {flagged ? 'ALERT' : 'NORMAL'}
                              </span>
                            </div>
                            <div className="font-mono text-[11px] text-text-muted truncate">
                              {stream.queryName} ({stream.recordType}, {stream.replyPayloadBytes}B)
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Single Clean Module Verification Check */}
                <div className="pt-5 border-t border-black/10 dark:border-white/10 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-text-main">Quick Concept Check</span>
                    {verifiedModules[activeModule.id] && (
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                        <CheckCircle2 size={14} /> Verified
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-text-muted leading-relaxed">
                    {activeModule.check.question}
                  </p>

                  <div className="space-y-1.5">
                    {activeModule.check.options.map((opt, idx) => {
                      const isChosen = chosenOption === idx;
                      const isCorrect = idx === activeModule.check.correctIndex;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handlePracticalChoice(activeModule.id, idx)}
                          className={cn(
                            'w-full text-left px-3 py-2 rounded-xl border text-xs transition-colors cursor-pointer',
                            isChosen &&
                              isCorrect &&
                              'bg-emerald-500/15 border-emerald-500/50 text-text-main font-medium',
                            isChosen && !isCorrect && 'bg-rose-500/15 border-rose-500/50 text-text-main',
                            !isChosen &&
                              'bg-base border-black/10 dark:border-white/10 text-text-muted hover:text-text-main'
                          )}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  {chosenOption !== undefined && (
                    <p className="text-xs text-text-muted leading-relaxed">
                      {chosenOption === activeModule.check.correctIndex
                        ? activeModule.check.rationale
                        : 'Try again after testing the interactive simulator above.'}
                    </p>
                  )}
                </div>

                {/* Clean Bottom Progression Actions */}
                <div className="pt-4 border-t border-black/10 dark:border-white/10 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setRequestedRoomLevel(activeModule.level);
                      setWorkspaceTab('rooms');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-warning hover:underline cursor-pointer"
                  >
                    <Terminal size={14} />
                    <span>Open Case Room</span>
                  </button>

                  {nextModule ? (
                    <button
                      type="button"
                      onClick={() => handleSelectModule(nextModule.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-base border border-black/10 dark:border-white/10 hover:border-warning text-xs font-semibold text-text-main transition-colors cursor-pointer"
                    >
                      <span>Next: {nextModule.shortTitle}</span>
                      <ArrowRight size={14} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setWorkspaceTab('rooms')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-warning text-crust text-xs font-semibold hover:opacity-95 transition-opacity cursor-pointer"
                    >
                      <span>Solve Final Case Rooms</span>
                      <ArrowRight size={14} />
                    </button>
                  )}
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 2: TRYHACKME-STYLE SPLIT-SCREEN DFIR CASE ROOMS               */}
        {/* ================================================================= */}
        {workspaceTab === 'rooms' && (
          <DfirCaseRoomsWorkbench
            requestedRoomLevel={requestedRoomLevel}
            onFocusStation={setSelectedStation}
            onRoomsProgressChange={handleRoomsProgressChange}
          />
        )}

        {/* ================================================================= */}
        {/* TAB 3: RESEARCH SOP MANUAL + HIGH-YIELD 3D VISUAL GALLERY         */}
        {/* ================================================================= */}
        {workspaceTab === 'manual' && (
          <div className="space-y-12">
            {/* Statutory & Research SOPs */}
            <section className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-black/10 dark:border-white/10">
                <div className="space-y-1">
                  <div className="text-xs font-mono text-warning">
                    Standard Operating Procedures &amp; Legal Admissibility
                  </div>
                  <h2 className="text-2xl font-heading font-bold text-text-main">
                    Forensic Methodology &amp; Statutory Framework
                  </h2>
                </div>
                <Link
                  to="/quizzes/weekly-challenge-digital-forensics-2026-12-20"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-warning text-crust text-xs font-semibold hover:opacity-95 transition-opacity whitespace-nowrap self-start sm:self-auto"
                >
                  <Lock size={14} />
                  <span>Attempt Digital Forensics Quiz</span>
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {DF_RESEARCH_SOPS.map((sop) => (
                  <div
                    key={sop.code}
                    className="rounded-2xl border border-black/10 dark:border-white/10 bg-surface p-6 space-y-3"
                  >
                    <div className="text-xs font-mono text-warning">{sop.code}</div>
                    <h3 className="text-base font-heading font-bold text-text-main">{sop.title}</h3>
                    <ul className="space-y-2.5 text-xs text-text-muted leading-relaxed pt-1">
                      {sop.points.map((point, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 size={14} className="text-emerald-500 shrink-0 mt-0.5" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            {/* Complete 6-Model Studio Visual Atlas */}
            <section className="space-y-5">
              <div className="space-y-1">
                <div className="text-xs font-mono text-warning flex items-center gap-1.5">
                  <BookOpen size={13} />
                  <span>Quick Revision Gallery · 6 Studio 3D Hardware Models</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-heading font-bold text-text-main">
                  High-Yield 3D Architecture Reference
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {HIGH_YIELD_3D_GALLERY.map((card) => (
                  <article
                    key={card.id}
                    className="rounded-2xl border border-black/10 dark:border-white/10 bg-surface overflow-hidden flex flex-col"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxImage({
                          src: card.image,
                          title: card.title,
                          caption: card.caption,
                        })
                      }
                      className="relative aspect-video w-full bg-[#0a0f1c] overflow-hidden group cursor-zoom-in text-left"
                    >
                      {failedVisuals[card.id] ? (
                        <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-slate-300">
                          <Cpu size={28} className="text-cyan-400 mb-2" />
                          <span className="text-xs font-semibold">{card.title}</span>
                        </div>
                      ) : (
                        <img
                          src={card.image}
                          alt={card.caption}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedVisuals((prev) => ({ ...prev, [card.id]: true }))
                          }
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      )}
                      <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-slate-950/80 border border-white/15 px-2.5 py-1 text-[11px] text-slate-100">
                        <Maximize2 size={12} />
                        <span>Zoom</span>
                      </span>
                    </button>

                    <div className="p-5 flex-1 flex flex-col gap-2.5">
                      <div className="text-xs text-text-muted">{card.tier}</div>
                      <h3 className="text-base font-heading font-bold text-text-main">
                        {card.title}
                      </h3>
                      <ul className="space-y-1.5 text-xs text-text-muted leading-relaxed flex-1">
                        {card.keyPoints.map((pt, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="text-warning font-bold">·</span>
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="pt-3 border-t border-black/10 dark:border-white/10 text-xs text-text-main">
                        <strong>Key Takeaway:</strong> {card.examPearl}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>

      {/* Fullscreen Lightbox for 3D Studio Models */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 sm:p-6"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="max-w-5xl w-full bg-surface border border-white/15 rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-black/10 dark:border-white/10">
              <h3 className="text-sm sm:text-base font-heading font-bold text-text-main truncate">
                {lightboxImage.title}
              </h3>
              <button
                type="button"
                onClick={() => setLightboxImage(null)}
                aria-label="Close enlarged model"
                className="p-1.5 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 text-text-muted hover:text-text-main cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="bg-[#0a0f1c] flex items-center justify-center p-3">
              <img
                src={lightboxImage.src}
                alt={lightboxImage.caption}
                referrerPolicy="no-referrer"
                className="max-h-[74vh] w-auto max-w-full object-contain rounded-lg"
              />
            </div>
            <div className="px-5 py-3 text-xs text-text-muted">{lightboxImage.caption}</div>
          </div>
        </div>
      )}
    </div>
  );
}
