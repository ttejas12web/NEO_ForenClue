import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SEO } from '@/components/layout/SEO';
import {
  buildColdBootEvidenceFileContent,
  COLD_BOOT_BOOT_LOG_LINES,
  COLD_BOOT_EVIDENCE,
  COLD_BOOT_HINTS,
  COLD_BOOT_PARTS,
  ColdBootAnswerCheck,
  ColdBootAnswerInput,
  ColdBootPartId,
  ColdBootPhase,
  ColdBootSlotId,
  validateColdBootAnswers,
  validatePartPlacement,
} from '@/data/coldBootRoomData';
import { coldBootAudio } from '@/services/coldBootAudio';
import {
  CameraFocusPreset,
  ColdBootViewport3D,
} from '@/components/tracebase/coldboot/ColdBootViewport3D';
import {
  ColdBootActivePanel,
  ColdBootHUD,
} from '@/components/tracebase/coldboot/ColdBootHUD';

const COLD_BOOT_STORAGE_KEY = 'tracebase_cold_boot_state_v1';

export default function ColdBootLabPage() {
  const navigate = useNavigate();
  const rootRef = useRef<HTMLDivElement | null>(null);

  const [placedMap, setPlacedMap] = useState<Partial<Record<ColdBootSlotId, ColdBootPartId>>>({});
  const [inspectedIds, setInspectedIds] = useState<ColdBootPartId[]>([]);
  const [selectedPartId, setSelectedPartId] = useState<ColdBootPartId | null>(null);
  const [heldPartId, setHeldPartId] = useState<ColdBootPartId | null>(null);
  const [hoveredSlotId, setHoveredSlotId] = useState<ColdBootSlotId | null>(null);

  const [phase, setPhase] = useState<ColdBootPhase>('assembling');
  const [bootStep, setBootStep] = useState(0);
  // Start with the case file open per gameplay sequence
  const [activePanel, setActivePanel] = useState<ColdBootActivePanel>('case_file');
  const [revealedHintCount, setRevealedHintCount] = useState(0);

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'ok' | 'warn' | 'info';
    text: string;
  } | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  const [cameraPreset, setCameraPreset] = useState<{
    mode: CameraFocusPreset;
    partId?: ColdBootPartId | null;
    seq: number;
  }>({ mode: 'overview', seq: 0 });
  const [touchMoveDir, setTouchMoveDir] = useState({ x: 0, z: 0 });

  const [answers, setAnswers] = useState<ColdBootAnswerInput>({
    assetId: '',
    acquisitionTime: '',
    checksum: '',
  });
  const [answerCheck, setAnswerCheck] = useState<ColdBootAnswerCheck | null>(null);

  // Sync audio mute toggle
  useEffect(() => {
    coldBootAudio.setEnabled(soundEnabled);
  }, [soundEnabled]);

  // Listen to browser fullscreen events
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Escape closes open panels or cancels held part
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (heldPartId) {
          setHeldPartId(null);
        } else if (activePanel !== 'none') {
          setActivePanel('none');
        } else if (selectedPartId) {
          setSelectedPartId(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePanel, heldPartId, selectedPartId]);

  const showFeedback = useCallback(
    (type: 'ok' | 'warn' | 'info', text: string) => {
      setFeedbackBanner({ type, text });
      if (feedbackTimerRef.current) {
        window.clearTimeout(feedbackTimerRef.current);
      }
      feedbackTimerRef.current = window.setTimeout(() => {
        setFeedbackBanner(null);
      }, 4200);
    },
    []
  );

  const triggerCameraPreset = useCallback(
    (mode: CameraFocusPreset, partId?: ColdBootPartId | null) => {
      setCameraPreset((prev) => ({ mode, partId, seq: prev.seq + 1 }));
    },
    []
  );

  const handleInspectPart = useCallback(
    (partId: ColdBootPartId) => {
      coldBootAudio.playInspect();
      setSelectedPartId(partId);
      setActivePanel('none');
      setInspectedIds((prev) => (prev.includes(partId) ? prev : [...prev, partId]));
      triggerCameraPreset('part', partId);
    },
    [triggerCameraPreset]
  );

  const handleStartHoldPart = useCallback(
    (partId: ColdBootPartId) => {
      if (phase === 'booting' || phase === 'evidence_ready' || phase === 'completed') return;
      coldBootAudio.playPickup();
      setHeldPartId(partId);
      setSelectedPartId(partId);
      setActivePanel('none');
      triggerCameraPreset('overview');
      const spec = COLD_BOOT_PARTS.find((p) => p.id === partId);
      if (spec) {
        showFeedback('info', `Holding ${spec.name} — drop or tap a compatible slot in the PC case.`);
      }
    },
    [phase, showFeedback, triggerCameraPreset]
  );

  const handleAttemptPlace = useCallback(
    (partId: ColdBootPartId, slotId: ColdBootSlotId) => {
      const check = validatePartPlacement(partId, slotId, placedMap);
      if (!check.valid) {
        coldBootAudio.playReject();
        showFeedback('warn', check.reason);
        setHeldPartId(null);
        return;
      }

      coldBootAudio.playSnapInstall();
      const nextMap: Partial<Record<ColdBootSlotId, ColdBootPartId>> = {
        ...placedMap,
        [slotId]: partId,
      };
      setPlacedMap(nextMap);
      setHeldPartId(null);
      setHoveredSlotId(null);
      showFeedback('ok', check.reason);

      const totalPlaced = Object.keys(nextMap).length;
      try {
        const existingRaw = localStorage.getItem(COLD_BOOT_STORAGE_KEY);
        const existing = existingRaw ? JSON.parse(existingRaw) : {};
        localStorage.setItem(
          COLD_BOOT_STORAGE_KEY,
          JSON.stringify({
            ...existing,
            placedCount: totalPlaced,
            completed: Boolean(existing?.completed),
          })
        );
      } catch {
        // Ignore storage error
      }
      if (totalPlaced === 7) {
        setPhase('ready_to_boot');
        showFeedback('ok', 'All 7 parts installed! Click "Power on" to boot the forensic console.');
      }
    },
    [placedMap, showFeedback]
  );

  const handleRemovePart = useCallback(
    (partId: ColdBootPartId) => {
      if (phase !== 'assembling' && phase !== 'ready_to_boot') return;
      const spec = COLD_BOOT_PARTS.find((p) => p.id === partId);
      if (!spec) return;

      // Also prevent removing Motherboard while CPU/RAM/SSD/GPU remain seated on it
      if (partId === 'motherboard') {
        const boardChildrenInstalled = (['slot-cpu', 'slot-ram', 'slot-ssd', 'slot-gpu'] as ColdBootSlotId[]).some(
          (sid) => Boolean(placedMap[sid])
        );
        if (boardChildrenInstalled) {
          coldBootAudio.playReject();
          showFeedback(
            'warn',
            'Remove the CPU, RAM, SSD, and GPU before pulling the Motherboard out of the chassis.'
          );
          return;
        }
      }

      coldBootAudio.playPickup();
      const nextMap = { ...placedMap };
      delete nextMap[spec.compatibleSlotId];
      setPlacedMap(nextMap);
      setPhase('assembling');
      try {
        localStorage.setItem(
          COLD_BOOT_STORAGE_KEY,
          JSON.stringify({
            placedCount: Object.keys(nextMap).length,
            completed: false,
          })
        );
      } catch {
        // Ignore storage error
      }
      showFeedback('info', `Removed ${spec.name} back to the ESD bench mat.`);
    },
    [phase, placedMap, showFeedback]
  );

  const handlePowerOn = useCallback(() => {
    if (Object.keys(placedMap).length < 7 || phase !== 'ready_to_boot') {
      showFeedback('warn', 'Install all 7 components before powering on.');
      return;
    }

    coldBootAudio.playBootSequence();
    setSelectedPartId(null);
    setHeldPartId(null);
    setActivePanel('none');
    setPhase('booting');
    setBootStep(1);
    triggerCameraPreset('monitor');
  }, [placedMap, phase, showFeedback, triggerCameraPreset]);

  // Animated monitor boot sequence progression
  useEffect(() => {
    if (phase !== 'booting') return;
    if (bootStep >= COLD_BOOT_BOOT_LOG_LINES.length) {
      const doneTimer = window.setTimeout(() => {
        setPhase('evidence_ready');
        setActivePanel('evidence');
        showFeedback('ok', `${COLD_BOOT_EVIDENCE.filename} recovered. Download and verify metadata.`);
      }, 450);
      return () => window.clearTimeout(doneTimer);
    }
    const timer = window.setTimeout(() => {
      setBootStep((s) => s + 1);
    }, 260);
    return () => window.clearTimeout(timer);
  }, [phase, bootStep, showFeedback]);

  const handleDownloadEvidence = useCallback(() => {
    const content = buildColdBootEvidenceFileContent();
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = COLD_BOOT_EVIDENCE.filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showFeedback('ok', `Downloaded ${COLD_BOOT_EVIDENCE.filename}`);
  }, [showFeedback]);

  const handleSubmitVerification = useCallback(
    (e: FormEvent) => {
      e.preventDefault();
      const result = validateColdBootAnswers(answers);
      setAnswerCheck(result);

      if (result.allCorrect) {
        coldBootAudio.playSuccess();
        setPhase('completed');
        try {
          localStorage.setItem(
            COLD_BOOT_STORAGE_KEY,
            JSON.stringify({
              completed: true,
              placedCount: 7,
              xp: 250,
              completedAt: new Date().toISOString(),
            })
          );
        } catch {
          // Ignore storage error
        }
        showFeedback('ok', 'All three evidence fields verified — Case Closed (+250 XP)!');
      } else {
        coldBootAudio.playReject();
        showFeedback('warn', 'One or more evidence fields did not match cold_boot_evidence.txt.');
      }
    },
    [answers, showFeedback]
  );

  const handleToggleFullscreen = useCallback(() => {
    const target = rootRef.current || document.documentElement;
    if (!document.fullscreenElement) {
      target.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const handleResetRoom = useCallback(() => {
    setPlacedMap({});
    setInspectedIds([]);
    setSelectedPartId(null);
    setHeldPartId(null);
    setHoveredSlotId(null);
    setPhase('assembling');
    setBootStep(0);
    setRevealedHintCount(0);
    setAnswers({ assetId: '', acquisitionTime: '', checksum: '' });
    setAnswerCheck(null);
    setActivePanel('case_file');
    try {
      localStorage.removeItem(COLD_BOOT_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
    triggerCameraPreset('overview');
    showFeedback('info', 'Workbench reset to 0 / 7 parts placed.');
  }, [showFeedback, triggerCameraPreset]);

  return (
    <div ref={rootRef} className="relative w-screen h-screen bg-[#070d18] overflow-hidden">
      <SEO
        title="Tracebase: Cold Boot — 3D Digital Forensics Training Room"
        description="Assemble recovered workstation components in an interactive 3D forensic lab, inspect hardware evidence tags, boot the recovery console, and validate synthetic evidence."
        canonicalPath="/tracebase/cold-boot"
      />

      {!webglUnavailable && (
        <ColdBootViewport3D
          placedMap={placedMap}
          selectedPartId={selectedPartId}
          heldPartId={heldPartId}
          phase={phase}
          bootStep={bootStep}
          cameraPreset={cameraPreset}
          touchMoveDir={touchMoveDir}
          onInspectPart={handleInspectPart}
          onStartHoldPart={handleStartHoldPart}
          onCancelHold={() => setHeldPartId(null)}
          onAttemptPlace={handleAttemptPlace}
          onHoverSlotChange={setHoveredSlotId}
          onOpenCaseFile={() => setActivePanel('case_file')}
          onTriggerPowerOn={handlePowerOn}
          onWebglUnavailable={() => setWebglUnavailable(true)}
        />
      )}

      <ColdBootHUD
        placedMap={placedMap}
        inspectedIds={inspectedIds}
        selectedPartId={selectedPartId}
        heldPartId={heldPartId}
        hoveredSlotId={hoveredSlotId}
        phase={phase}
        bootStep={bootStep}
        activePanel={activePanel}
        revealedHintCount={revealedHintCount}
        soundEnabled={soundEnabled}
        isFullscreen={isFullscreen}
        webglUnavailable={webglUnavailable}
        feedbackBanner={feedbackBanner}
        answers={answers}
        answerCheck={answerCheck}
        onSetActivePanel={setActivePanel}
        onSelectPart={(id) => (id ? handleInspectPart(id) : setSelectedPartId(null))}
        onStartHoldPart={handleStartHoldPart}
        onCancelHold={() => setHeldPartId(null)}
        onAttemptPlace={handleAttemptPlace}
        onRemovePart={handleRemovePart}
        onPowerOn={handlePowerOn}
        onToggleSound={() => setSoundEnabled((s) => !s)}
        onToggleFullscreen={handleToggleFullscreen}
        onResetRoom={handleResetRoom}
        onExitLab={() => navigate('/tracebase')}
        onRevealNextHint={() =>
          setRevealedHintCount((c) => Math.min(COLD_BOOT_HINTS.length, c + 1))
        }
        onSetCameraPreset={triggerCameraPreset}
        onTouchMoveChange={setTouchMoveDir}
        onDownloadEvidence={handleDownloadEvidence}
        onUpdateAnswers={setAnswers}
        onSubmitVerification={handleSubmitVerification}
      />
    </div>
  );
}
