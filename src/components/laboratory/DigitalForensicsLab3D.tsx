import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Layers, Maximize2, Minimize2, Pause, Play, RotateCcw } from 'lucide-react';
import {
  DF_LAB_STATIONS,
  LabSkillLevel,
  LabStationId,
} from '@/data/digitalForensicsLabData';
import { cn } from '@/lib/utils';

interface DigitalForensicsLab3DProps {
  activeLevel: LabSkillLevel;
  selectedStation: LabStationId;
  onSelectStation: (station: LabStationId) => void;
  writeBlockerActive: boolean;
  hashIntegrityStatus: 'idle' | 'verified' | 'contaminated';
}

interface CameraPreset {
  position: [number, number, number];
  target: [number, number, number];
}

const CAMERA_PRESETS: Record<LabStationId, CameraPreset> = {
  overview: { position: [0.3, 4.1, 6.2], target: [0, 0.72, -0.15] },
  'write-blocker': { position: [1.55, 2.05, 2.25], target: [1.35, 0.42, 0.28] },
  'nvme-faraday': { position: [2.75, 2.05, 2.05], target: [2.55, 0.35, 0.4] },
  'analysis-rig': { position: [-1.15, 2.35, 2.85], target: [-1.25, 0.95, -0.35] },
  'network-tap': { position: [-2.85, 2.0, 2.15], target: [-2.7, 0.42, 0.35] },
  'evidence-vault': { position: [0.15, 1.95, 2.75], target: [0.1, 0.32, 1.1] },
};

// Module-scope reusable math helpers (zero per-frame GC churn)
const _pointerNdc = new THREE.Vector2();
const _targetCamPos = new THREE.Vector3();
const _targetCtrlPos = new THREE.Vector3();

function createBenchMatTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle ESD grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 1024; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 0; y <= 512; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  // ESD corner border + scale markings
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, 988, 476);

  ctx.fillStyle = 'rgba(148, 163, 184, 0.7)';
  ctx.font = '600 18px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('FORENCLUE ESD WORKBENCH  //  ISO/IEC 27037 ACQUISITION ZONE', 36, 48);
  ctx.fillText('GROUNDED MAT: 1 M-OHM STATIC DISSIPATIVE', 560, 480);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function drawWriteBlockerOled(
  canvas: HTMLCanvasElement,
  writeBlockerActive: boolean,
  hashIntegrityStatus: 'idle' | 'verified' | 'contaminated'
) {
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#050811';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = writeBlockerActive ? '#10b981' : '#ef4444';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

  ctx.fillStyle = writeBlockerActive ? '#34d399' : '#fca5a5';
  ctx.font = '700 22px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(writeBlockerActive ? 'WRITE BLOCK: ACTIVE' : 'WRITE BLOCK: BYPASSED', 18, 42);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 16px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(
    writeBlockerActive ? 'READ SECTORS: PERMITTED' : 'WARNING: OS METADATA WRITE',
    18,
    74
  );
  ctx.fillStyle =
    hashIntegrityStatus === 'verified'
      ? '#38bdf8'
      : hashIntegrityStatus === 'contaminated'
      ? '#f87171'
      : '#94a3b8';
  ctx.fillText(
    hashIntegrityStatus === 'verified'
      ? 'SHA-256: MATCHED'
      : hashIntegrityStatus === 'contaminated'
      ? 'SHA-256: MISMATCH!'
      : 'READY FOR IMAGING',
    18,
    106
  );
}

function drawMonitorScreen(
  canvas: HTMLCanvasElement,
  side: 'left' | 'right',
  activeLevel: LabSkillLevel,
  writeBlockerActive: boolean
) {
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#070d19';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Header bar
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, canvas.width, 44);
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 18px ui-monospace, SFMono-Regular, Menlo, monospace';

  if (side === 'left') {
    const title =
      activeLevel === 'beginner'
        ? 'HEX MAGIC SIGNATURE INSPECTOR'
        : activeLevel === 'intermediate'
        ? 'NTFS $MFT ATTRIBUTE TIMELINE'
        : 'VOLATILITY 3 :: windows.pstree';
    ctx.fillText(title, 18, 28);

    ctx.font = '500 15px ui-monospace, SFMono-Regular, Menlo, monospace';
    if (activeLevel === 'beginner') {
      const rows = [
        ['0x0000', '25 50 44 46 2D 31 2E 37', '%PDF-1.7', '#fbbf24'],
        ['0x0010', '4D 5A 90 00 03 00 00 00', 'MZ..PE..', '#f87171'],
        ['0x0020', '50 4B 03 04 14 00 00 00', 'PK..ZIP.', '#38bdf8'],
        ['0x0030', 'FF D8 FF E1 12 4A 45 78', 'Exif.JPG', '#34d399'],
      ];
      rows.forEach(([off, hex, asc, col], idx) => {
        const y = 94 + idx * 46;
        ctx.fillStyle = '#64748b';
        ctx.fillText(off, 18, y);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillText(hex, 102, y);
        ctx.fillStyle = col;
        ctx.fillText(asc, 360, y);
      });
    } else if (activeLevel === 'intermediate') {
      ctx.fillStyle = '#fbbf24';
      ctx.fillText('$SI (0x10):  2021-01-10 09:00:00 UTC', 20, 96);
      ctx.fillStyle = '#34d399';
      ctx.fillText('$FN (0x30):  2026-12-09 22:14:01 UTC', 20, 140);
      ctx.fillStyle = '#f87171';
      ctx.fillText('VERDICT: TIMESTOMPING DETECTED', 20, 188);
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('RESIDENT THRESHOLD: ~700 BYTES IN $MFT', 20, 232);
    } else {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('PID   PPID  IMAGE', 20, 86);
      ctx.fillStyle = '#34d399';
      ctx.fillText('516   4     services.exe -> System32', 20, 126);
      ctx.fillText('892   516   svchost.exe  -> System32', 20, 162);
      ctx.fillStyle = '#f87171';
      ctx.fillText('3984  2410  svchost.exe  -> Temp\\ [IOC]', 20, 204);
      ctx.fillStyle = '#fbbf24';
      ctx.fillText('PARENT: explorer.exe (MASQUERADED)', 20, 242);
    }
  } else {
    const title =
      activeLevel === 'beginner'
        ? 'BITSTREAM ACQUISITION & HASH'
        : activeLevel === 'intermediate'
        ? 'SMTP RECEIVED HOP TRACER'
        : 'SQLITE -WAL & UDP/53 PCAP';
    ctx.fillText(title, 18, 28);

    ctx.font = '500 15px ui-monospace, SFMono-Regular, Menlo, monospace';
    if (activeLevel === 'beginner') {
      ctx.fillStyle = writeBlockerActive ? '#34d399' : '#f87171';
      ctx.fillText(
        writeBlockerActive ? 'MODE: HARDWARE READ-ONLY' : 'MODE: UNBLOCKED OS MOUNT',
        20,
        96
      );
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText('SRC SHA256: 8f9c2a...4d11e7', 20, 142);
      ctx.fillStyle = writeBlockerActive ? '#38bdf8' : '#fca5a5';
      ctx.fillText(
        writeBlockerActive ? 'DST SHA256: 8f9c2a...4d11e7' : 'DST SHA256: 3a11f9...9c04b2',
        20,
        182
      );
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('FORMAT: .E01 / RAW .DD STREAM', 20, 232);
    } else if (activeLevel === 'intermediate') {
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('[TOP]    10.0.0.14 (Recipient MX)', 20, 96);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('[MID]    203.0.113.88 (SPF=FAIL)', 20, 140);
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('[BOTTOM] 185.220.101.47 (ORIGIN)', 20, 186);
      ctx.fillStyle = '#fbbf24';
      ctx.fillText('RULE: READ RECEIVED BOTTOM-TO-TOP', 20, 234);
    } else {
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('WAL FRAME #101: RECOVERABLE', 20, 96);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('DO NOT CHECKPOINT .DB R/W', 20, 134);
      ctx.fillStyle = '#f87171';
      ctx.fillText('UDP/53 ENTROPY: 4.78 (60.0s LOOP)', 20, 186);
      ctx.fillStyle = '#fbbf24';
      ctx.fillText('IOC: exfil.c2-relay.net [TXT 240B]', 20, 228);
    }
  }
}

function drawCustodyTag(
  canvas: HTMLCanvasElement,
  hashIntegrityStatus: 'idle' | 'verified' | 'contaminated'
) {
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, canvas.width, 54);
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 20px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('EVIDENCE TAG #DF-2026', 18, 35);

  ctx.fillStyle = '#1e293b';
  ctx.font = '600 17px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('CHAIN OF CUSTODY SEAL', 18, 92);
  ctx.font = '500 15px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('BSA 2023 §63 CERTIFICATE READY', 18, 124);

  ctx.fillStyle =
    hashIntegrityStatus === 'verified'
      ? '#059669'
      : hashIntegrityStatus === 'contaminated'
      ? '#dc2626'
      : '#475569';
  ctx.fillRect(18, 148, canvas.width - 36, 48);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 18px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(
    hashIntegrityStatus === 'verified'
      ? 'SHA-256 VERIFIED MATCH'
      : hashIntegrityStatus === 'contaminated'
      ? 'INTEGRITY COMPROMISED'
      : 'AWAITING HASH SEAL',
    30,
    179
  );
}

export function DigitalForensicsLab3D({
  activeLevel,
  selectedStation,
  onSelectStation,
  writeBlockerActive,
  hashIntegrityStatus,
}: DigitalForensicsLab3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [autoTour, setAutoTour] = useState(false);
  const [hoveredStation, setHoveredStation] = useState<LabStationId | null>(null);

  const selectedStationRef = useRef(selectedStation);
  selectedStationRef.current = selectedStation;
  const onSelectStationRef = useRef(onSelectStation);
  onSelectStationRef.current = onSelectStation;
  const explodedRef = useRef(exploded);
  explodedRef.current = exploded;

  const sceneSyncRef = useRef<{
    updateDisplays: (
      level: LabSkillLevel,
      wb: boolean,
      hashState: 'idle' | 'verified' | 'contaminated'
    ) => void;
    focusStation: (station: LabStationId) => void;
    triggerRender: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Software WebGL probe & cleanup
    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 540;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090f1d);
    scene.fog = new THREE.FogExp2(0x090f1d, 0.042);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 60);
    const initialPreset = CAMERA_PRESETS[selectedStationRef.current];
    camera.position.set(...initialPreset.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initialPreset.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.3;
    controls.maxDistance = 10.5;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.update();

    // 2. Studio 3-point lighting rig (<= 3 shadow casters)
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.3);
    keyLight.position.set(4.5, 6.5, 4.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -4.5;
    keyLight.shadow.camera.right = 4.5;
    keyLight.shadow.camera.top = 4.5;
    keyLight.shadow.camera.bottom = -4.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.15);
    rimLight.position.set(-4.8, 3.8, -4.2);
    scene.add(rimLight);

    // Disposal tracking
    const disposables: Array<{ dispose: () => void }> = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      disposables.push(m);
      return m;
    };
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      disposables.push(t);
      return t;
    };

    // Shared PBR materials
    const darkChassisMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x161f30, metalness: 0.45, roughness: 0.38 })
    );
    const brushedAluMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.88, roughness: 0.24 })
    );
    const goldPinMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.94, roughness: 0.16 })
    );
    const pcbGreenMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x0f3b2e, metalness: 0.12, roughness: 0.62 })
    );
    const matteSiliconMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x0b0f18, metalness: 0.08, roughness: 0.78 })
    );
    const benchDeskMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.18, roughness: 0.55 })
    );
    const glassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xa5f3fc,
        metalness: 0.05,
        roughness: 0.08,
        transmission: isSoftwareGl ? 0 : 0.78,
        transparent: true,
        opacity: isSoftwareGl ? 0.35 : 0.9,
        ior: 1.5,
        thickness: 0.2,
        depthWrite: false,
      })
    );
    const cableMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.1, roughness: 0.72 })
    );
    const fiberMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x06b6d4,
        emissive: 0x0891b2,
        emissiveIntensity: 0.35,
        roughness: 0.35,
      })
    );

    // 3. Bench Tabletop & ESD Mat (grounded at Y = 0)
    const deskTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.22, 3.6)), benchDeskMat);
    deskTop.position.set(0, -0.11, 0);
    deskTop.receiveShadow = !isSoftwareGl;
    scene.add(deskTop);

    const benchMatTex = trackTex(createBenchMatTexture(maxAnisotropy));
    const esdMat = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(6.6, 3.0)),
      trackMat(
        new THREE.MeshStandardMaterial({
          map: benchMatTex,
          roughness: 0.78,
          metalness: 0.05,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        })
      )
    );
    esdMat.rotation.x = -Math.PI / 2;
    esdMat.position.set(0, 0.015, 0);
    esdMat.receiveShadow = !isSoftwareGl;
    scene.add(esdMat);

    const interactables: THREE.Object3D[] = [];
    const tagInteractable = (mesh: THREE.Object3D, stationId: LabStationId) => {
      mesh.userData = { stationId };
      mesh.layers.enable(1);
      interactables.push(mesh);
    };

    const explodedTargets: Array<{ obj: THREE.Object3D; baseY: number; liftY: number }> = [];

    // -----------------------------------------------------------------------
    // STATION 1: Hardware Write-Blocker Bridge (x = +1.35, z = +0.28)
    // -----------------------------------------------------------------------
    const wbGroup = new THREE.Group();
    wbGroup.position.set(1.35, 0.015, 0.28);

    const wbBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.16, 1.32)), brushedAluMat);
    wbBase.position.y = 0.08;
    wbBase.castShadow = !isSoftwareGl;
    tagInteractable(wbBase, 'write-blocker');
    wbGroup.add(wbBase);

    const wbTopCover = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.04, 1.2)), darkChassisMat);
    wbTopCover.position.y = 0.18;
    tagInteractable(wbTopCover, 'write-blocker');
    wbGroup.add(wbTopCover);
    explodedTargets.push({ obj: wbTopCover, baseY: 0.18, liftY: 0.42 });

    // OLED Canvas display on top of Write-Blocker
    const wbOledCanvas = document.createElement('canvas');
    wbOledCanvas.width = 360;
    wbOledCanvas.height = 130;
    drawWriteBlockerOled(wbOledCanvas, writeBlockerActive, hashIntegrityStatus);
    const wbOledTex = trackTex(new THREE.CanvasTexture(wbOledCanvas));
    wbOledTex.colorSpace = THREE.SRGBColorSpace;
    wbOledTex.anisotropy = maxAnisotropy;

    const wbOledScreen = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.68, 0.24)),
      trackMat(new THREE.MeshBasicMaterial({ map: wbOledTex }))
    );
    wbOledScreen.rotation.x = -Math.PI / 2;
    wbOledScreen.position.set(0, 0.205, 0.34);
    wbGroup.add(wbOledScreen);
    explodedTargets.push({ obj: wbOledScreen, baseY: 0.205, liftY: 0.445 });

    // Status LED bar (green when protected, red when bypassed)
    const wbLedMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: writeBlockerActive ? 0x10b981 : 0xef4444,
        emissive: writeBlockerActive ? 0x10b981 : 0xef4444,
        emissiveIntensity: 0.85,
      })
    );
    const wbLedStrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.03, 0.05)), wbLedMat);
    wbLedStrip.position.set(0, 0.12, 0.65);
    wbGroup.add(wbLedStrip);

    // M.2 NVMe Dock slot seated on top rear
    const nvmeDockBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.08, 0.62)), pcbGreenMat);
    nvmeDockBody.position.set(0, 0.23, -0.2);
    tagInteractable(nvmeDockBody, 'write-blocker');
    wbGroup.add(nvmeDockBody);
    explodedTargets.push({ obj: nvmeDockBody, baseY: 0.23, liftY: 0.68 });

    scene.add(wbGroup);

    // -----------------------------------------------------------------------
    // STATION 2: Exposed NVMe SSD & RF Faraday Chamber (x = +2.55, z = +0.4)
    // -----------------------------------------------------------------------
    const nvmeFaradayGroup = new THREE.Group();
    nvmeFaradayGroup.position.set(2.55, 0.015, 0.4);

    // ESD Tray
    const esdTray = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.05, 1.25)), darkChassisMat);
    esdTray.position.y = 0.025;
    tagInteractable(esdTray, 'nvme-faraday');
    nvmeFaradayGroup.add(esdTray);

    // Exposed M.2 2280 NVMe PCB
    const ssdPcb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.025, 0.72)), pcbGreenMat);
    ssdPcb.position.set(-0.22, 0.075, -0.1);
    tagInteractable(ssdPcb, 'nvme-faraday');
    nvmeFaradayGroup.add(ssdPcb);
    explodedTargets.push({ obj: ssdPcb, baseY: 0.075, liftY: 0.28 });

    const ssdController = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.022, 0.14)), brushedAluMat);
    ssdController.position.set(-0.22, 0.098, -0.26);
    nvmeFaradayGroup.add(ssdController);
    explodedTargets.push({ obj: ssdController, baseY: 0.098, liftY: 0.44 });

    [-0.04, 0.14].forEach((zOff) => {
      const nandChip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.022, 0.14)), matteSiliconMat);
      nandChip.position.set(-0.22, 0.098, zOff);
      nvmeFaradayGroup.add(nandChip);
      explodedTargets.push({ obj: nandChip, baseY: 0.098, liftY: 0.56 });
    });

    const goldPins = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.028, 0.06)), goldPinMat);
    goldPins.position.set(-0.22, 0.075, 0.27);
    nvmeFaradayGroup.add(goldPins);

    // RF Faraday Smartphone Bag + Device beside NVMe
    const faradayPouch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.04, 0.76)), brushedAluMat);
    faradayPouch.position.set(0.22, 0.07, 0.08);
    tagInteractable(faradayPouch, 'nvme-faraday');
    nvmeFaradayGroup.add(faradayPouch);

    const smartphoneBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.032, 0.62)), matteSiliconMat);
    smartphoneBody.position.set(0.22, 0.11, 0.02);
    tagInteractable(smartphoneBody, 'nvme-faraday');
    nvmeFaradayGroup.add(smartphoneBody);
    explodedTargets.push({ obj: smartphoneBody, baseY: 0.11, liftY: 0.48 });

    const phoneScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.27, 0.54)), glassMat);
    phoneScreen.rotation.x = -Math.PI / 2;
    phoneScreen.position.set(0.22, 0.128, 0.02);
    nvmeFaradayGroup.add(phoneScreen);
    explodedTargets.push({ obj: phoneScreen, baseY: 0.128, liftY: 0.5 });

    scene.add(nvmeFaradayGroup);

    // -----------------------------------------------------------------------
    // STATION 3: Dual-Monitor DFIR Analysis Workstation (x = -1.25, z = -0.35)
    // -----------------------------------------------------------------------
    const rigGroup = new THREE.Group();
    rigGroup.position.set(-1.25, 0.015, -0.35);

    // Workstation Tower with tempered glass side panel
    const towerChassis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 1.02, 0.96)), darkChassisMat);
    towerChassis.position.set(-0.98, 0.51, -0.22);
    towerChassis.castShadow = !isSoftwareGl;
    tagInteractable(towerChassis, 'analysis-rig');
    rigGroup.add(towerChassis);

    const towerGlassSide = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.84, 0.88)), glassMat);
    towerGlassSide.rotation.y = Math.PI / 2;
    towerGlassSide.position.set(-0.7, 0.52, -0.22);
    rigGroup.add(towerGlassSide);

    // Glowing RAM modules inside tower
    [-0.08, 0, 0.08].forEach((rz) => {
      const ramStick = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.03, 0.28, 0.02)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: 0x0284c7,
            emissiveIntensity: 0.75,
          })
        )
      );
      ramStick.position.set(-0.76, 0.62, -0.24 + rz);
      rigGroup.add(ramStick);
    });

    // Dual Monitor Screens (Left & Right)
    const leftScreenCanvas = document.createElement('canvas');
    leftScreenCanvas.width = 512;
    leftScreenCanvas.height = 290;
    drawMonitorScreen(leftScreenCanvas, 'left', activeLevel, writeBlockerActive);
    const leftScreenTex = trackTex(new THREE.CanvasTexture(leftScreenCanvas));
    leftScreenTex.colorSpace = THREE.SRGBColorSpace;
    leftScreenTex.anisotropy = maxAnisotropy;

    const rightScreenCanvas = document.createElement('canvas');
    rightScreenCanvas.width = 512;
    rightScreenCanvas.height = 290;
    drawMonitorScreen(rightScreenCanvas, 'right', activeLevel, writeBlockerActive);
    const rightScreenTex = trackTex(new THREE.CanvasTexture(rightScreenCanvas));
    rightScreenTex.colorSpace = THREE.SRGBColorSpace;
    rightScreenTex.anisotropy = maxAnisotropy;

    const buildMonitor = (
      xPos: number,
      zPos: number,
      rotY: number,
      screenTex: THREE.CanvasTexture
    ) => {
      const mGroup = new THREE.Group();
      mGroup.position.set(xPos, 0, zPos);
      mGroup.rotation.y = rotY;

      const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.03, 0.32)), brushedAluMat);
      foot.position.y = 0.015;
      mGroup.add(foot);

      const neck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.48, 0.06)), brushedAluMat);
      neck.position.set(0, 0.25, -0.08);
      mGroup.add(neck);

      const bezel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.36, 0.78, 0.05)), darkChassisMat);
      bezel.position.set(0, 0.68, 0);
      bezel.castShadow = !isSoftwareGl;
      tagInteractable(bezel, 'analysis-rig');
      mGroup.add(bezel);

      const panel = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(1.28, 0.7)),
        trackMat(new THREE.MeshBasicMaterial({ map: screenTex }))
      );
      panel.position.set(0, 0.68, 0.028);
      tagInteractable(panel, 'analysis-rig');
      mGroup.add(panel);

      return mGroup;
    };

    rigGroup.add(buildMonitor(0.08, -0.35, 0.14, leftScreenTex));
    rigGroup.add(buildMonitor(1.42, -0.18, -0.26, rightScreenTex));

    // Mechanical Keyboard & Mouse
    const keyboard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.035, 0.3)), darkChassisMat);
    keyboard.position.set(0.45, 0.02, 0.45);
    tagInteractable(keyboard, 'analysis-rig');
    rigGroup.add(keyboard);

    const mouse = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 0.04, 0.22)), matteSiliconMat);
    mouse.position.set(1.04, 0.02, 0.46);
    rigGroup.add(mouse);

    scene.add(rigGroup);

    // -----------------------------------------------------------------------
    // STATION 4: Inline Network TAP & PCAP Unit (x = -2.7, z = +0.35)
    // -----------------------------------------------------------------------
    const tapGroup = new THREE.Group();
    tapGroup.position.set(-2.7, 0.015, 0.35);

    const tapBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.82, 0.2, 0.72)), brushedAluMat);
    tapBody.position.y = 0.1;
    tapBody.castShadow = !isSoftwareGl;
    tagInteractable(tapBody, 'network-tap');
    tapGroup.add(tapBody);

    const tapTopGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.03, 0.54)), glassMat);
    tapTopGlass.position.y = 0.215;
    tapGroup.add(tapTopGlass);
    explodedTargets.push({ obj: tapTopGlass, baseY: 0.215, liftY: 0.5 });

    [-0.22, -0.07, 0.08, 0.23].forEach((px, idx) => {
      const port = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.08, 0.06)), darkChassisMat);
      port.position.set(px, 0.09, 0.37);
      tapGroup.add(port);

      const led = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.03, 0.025, 0.02)),
        trackMat(
          new THREE.MeshBasicMaterial({ color: idx < 2 ? 0x38bdf8 : 0xf59e0b })
        )
      );
      led.position.set(px, 0.15, 0.375);
      tapGroup.add(led);
    });

    // Fiber patch loop connecting TAP to tower
    const fiberCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.55, 0.12, 0.72),
      new THREE.Vector3(-2.45, 0.06, 1.05),
      new THREE.Vector3(-2.1, 0.08, 0.92),
      new THREE.Vector3(-1.98, 0.28, -0.18),
    ]);
    const fiberMesh = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(fiberCurve, 28, 0.018, 8, false)),
      fiberMat
    );
    scene.add(fiberMesh);

    // Bridge USB-C cable from Write-Blocker to Analysis Tower
    const wbCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.95, 0.1, 0.28),
      new THREE.Vector3(0.45, 0.04, 0.05),
      new THREE.Vector3(-0.35, 0.04, -0.35),
      new THREE.Vector3(-1.25, 0.2, -0.65),
    ]);
    const wbCable = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(wbCurve, 28, 0.022, 8, false)),
      cableMat
    );
    scene.add(wbCable);

    scene.add(tapGroup);

    // -----------------------------------------------------------------------
    // STATION 5: Chain-of-Custody Evidence Seal & Tag (x = +0.1, z = +1.1)
    // -----------------------------------------------------------------------
    const custodyGroup = new THREE.Group();
    custodyGroup.position.set(0.1, 0.015, 1.1);

    const bagPouch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.04, 0.56)), glassMat);
    bagPouch.position.y = 0.025;
    tagInteractable(bagPouch, 'evidence-vault');
    custodyGroup.add(bagPouch);

    const tagCanvas = document.createElement('canvas');
    tagCanvas.width = 360;
    tagCanvas.height = 220;
    drawCustodyTag(tagCanvas, hashIntegrityStatus);
    const tagTex = trackTex(new THREE.CanvasTexture(tagCanvas));
    tagTex.colorSpace = THREE.SRGBColorSpace;
    tagTex.anisotropy = maxAnisotropy;

    const tagCard = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.72, 0.44)),
      trackMat(new THREE.MeshBasicMaterial({ map: tagTex }))
    );
    tagCard.rotation.x = -Math.PI / 2;
    tagCard.position.set(0, 0.052, 0);
    tagInteractable(tagCard, 'evidence-vault');
    custodyGroup.add(tagCard);
    explodedTargets.push({ obj: tagCard, baseY: 0.052, liftY: 0.28 });

    scene.add(custodyGroup);

    // 4. Camera transition & on-demand rendering loop
    let animActive = false;
    let cameraTransitioning = false;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    const applyCameraFocus = (station: LabStationId) => {
      const preset = CAMERA_PRESETS[station];
      _targetCamPos.set(...preset.position);
      _targetCtrlPos.set(...preset.target);
      cameraTransitioning = true;
      requestRender();
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        let needsMoreFrames = false;

        if (cameraTransitioning) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, 7, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, 7, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, 7, dt);

          controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetCtrlPos.x, 7, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetCtrlPos.y, 7, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetCtrlPos.z, 7, dt);

          const dist =
            camera.position.distanceTo(_targetCamPos) + controls.target.distanceTo(_targetCtrlPos);
          if (dist < 0.012) {
            camera.position.copy(_targetCamPos);
            controls.target.copy(_targetCtrlPos);
            cameraTransitioning = false;
          } else {
            needsMoreFrames = true;
          }
        }

        // Smooth exploded-view interpolation
        const wantExplode = explodedRef.current;
        for (let i = 0; i < explodedTargets.length; i++) {
          const item = explodedTargets[i];
          const dest = wantExplode ? item.liftY : item.baseY;
          const next = THREE.MathUtils.damp(item.obj.position.y, dest, 8, dt);
          if (Math.abs(next - dest) > 0.002) {
            item.obj.position.y = next;
            needsMoreFrames = true;
          } else {
            item.obj.position.y = dest;
          }
        }

        if (controls.update()) {
          needsMoreFrames = true;
        }

        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMoreFrames || animActive) {
            requestRender();
          }
        };

        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    }

    const onControlStart = () => {
      cameraTransitioning = false;
    };
    const onControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    // 5. Layer-1 Raycasting for interactive 3D hardware clicking
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    let pointerDownPos = { x: 0, y: 0 };
    let lastHover = 0;

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHover < 45) return;
      lastHover = now;
      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(interactables, false);
      const hitStation = (hits[0]?.object?.userData?.stationId as LabStationId) || null;
      renderer.domElement.style.cursor = hitStation ? 'pointer' : 'grab';
      setHoveredStation(hitStation);
    };

    const onPointerUp = (e: PointerEvent) => {
      const moved =
        Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moved > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(interactables, false);
      const hitStation = hits[0]?.object?.userData?.stationId as LabStationId | undefined;
      if (hitStation) {
        onSelectStationRef.current(hitStation);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 540;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    sceneSyncRef.current = {
      updateDisplays: (level, wb, hashState) => {
        drawWriteBlockerOled(wbOledCanvas, wb, hashState);
        wbOledTex.needsUpdate = true;

        wbLedMat.color.setHex(wb ? 0x10b981 : 0xef4444);
        wbLedMat.emissive.setHex(wb ? 0x10b981 : 0xef4444);

        drawMonitorScreen(leftScreenCanvas, 'left', level, wb);
        leftScreenTex.needsUpdate = true;

        drawMonitorScreen(rightScreenCanvas, 'right', level, wb);
        rightScreenTex.needsUpdate = true;

        drawCustodyTag(tagCanvas, hashState);
        tagTex.needsUpdate = true;
        requestRender();
      },
      focusStation: applyCameraFocus,
      triggerRender: requestRender,
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    return () => {
      animActive = false;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneSyncRef.current = null;
    };
  }, []);

  // Sync displays with React state without recreating WebGL scene
  useEffect(() => {
    sceneSyncRef.current?.updateDisplays(activeLevel, writeBlockerActive, hashIntegrityStatus);
  }, [activeLevel, writeBlockerActive, hashIntegrityStatus]);

  useEffect(() => {
    sceneSyncRef.current?.focusStation(selectedStation);
  }, [selectedStation]);

  useEffect(() => {
    sceneSyncRef.current?.triggerRender();
  }, [exploded]);

  useEffect(() => {
    if (!autoTour) return;
    const order: LabStationId[] = [
      'write-blocker',
      'nvme-faraday',
      'analysis-rig',
      'network-tap',
      'evidence-vault',
      'overview',
    ];
    let idx = Math.max(0, order.indexOf(selectedStationRef.current));
    const timer = window.setInterval(() => {
      idx = (idx + 1) % order.length;
      onSelectStationRef.current(order[idx]);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [autoTour]);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      window.dispatchEvent(new Event('resize'));
    });
    return () => window.cancelAnimationFrame(id);
  }, [isExpanded]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setHudCollapsed((prev) => !prev);
      } else if (e.key === 'Escape' && isExpanded) {
        setIsExpanded(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isExpanded]);

  const activeMeta =
    DF_LAB_STATIONS.find((s) => s.id === (hoveredStation || selectedStation)) || DF_LAB_STATIONS[0];

  return (
    <div
      className={cn(
        'bg-[#090f1d] overflow-hidden select-none',
        isExpanded
          ? 'fixed inset-0 z-50 w-screen h-screen'
          : 'relative w-full h-full min-h-[420px]'
      )}
    >
      {/* Isolated WebGL canvas mount */}
      <div
        ref={mountRef}
        onPointerDown={() => {
          if (autoTour) setAutoTour(false);
        }}
        className="w-full h-full"
      />

      {/* Minimal Top-Left Station Spec Readout (no backdrop-filter over WebGL) */}
      <div className="pointer-events-none absolute top-3.5 left-3.5 right-14 sm:right-auto sm:max-w-md z-10 rounded-xl bg-[#091122]/90 border border-slate-700/80 px-4 py-2.5 text-slate-100 shadow-lg">
        <div className="flex items-center justify-between gap-3 text-[11px] text-cyan-300 font-mono">
          <span className="font-semibold">{activeMeta.label}</span>
          <span className="text-slate-400">{activeMeta.standardRef}</span>
        </div>
        <p className="text-xs text-slate-300 mt-1 leading-snug line-clamp-2">
          {activeMeta.role}
        </p>
        <div className="text-[10px] text-slate-400 mt-1">
          {autoTour
            ? 'Guided hardware tour running — click or drag anywhere to take control'
            : 'Drag to orbit · Scroll to zoom · Click any 3D hardware unit to focus'}
        </div>
      </div>

      {/* Top-Right Fullscreen Expand Button */}
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        className="absolute top-3.5 right-3.5 z-10 inline-flex items-center gap-1.5 rounded-xl bg-[#091122]/90 border border-slate-700/85 px-2.5 py-2 text-[11px] font-medium text-slate-200 hover:text-cyan-300 hover:border-cyan-400/50 shadow-lg transition-colors cursor-pointer"
        title={isExpanded ? 'Exit Fullscreen (Esc)' : 'Expand 3D Lab View'}
      >
        {isExpanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
        <span className="hidden sm:inline">{isExpanded ? 'Exit Fullscreen' : 'Expand 3D'}</span>
      </button>

      {/* Collapsible Unified Bottom Control Dock */}
      <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-10 w-[min(940px,95%)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setHudCollapsed((prev) => !prev)}
          className="mb-1.5 inline-flex items-center gap-1.5 rounded-t-lg rounded-b-md bg-[#0b1326]/95 border border-slate-700 px-3 py-1 text-[11px] font-medium text-slate-200 hover:text-cyan-300 transition-colors cursor-pointer"
        >
          {hudCollapsed ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          <span>{hudCollapsed ? 'Show 3D Controls' : 'Hide Controls'}</span>
        </button>

        {!hudCollapsed && (
          <div className="w-full rounded-xl bg-[#0b1326]/95 border border-slate-700/85 p-2 shadow-2xl flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              {DF_LAB_STATIONS.map((station) => {
                const isSelected = selectedStation === station.id;
                return (
                  <button
                    key={station.id}
                    type="button"
                    onClick={() => {
                      setAutoTour(false);
                      onSelectStation(station.id);
                    }}
                    className={cn(
                      'px-2.5 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer',
                      isSelected
                        ? 'bg-cyan-500 text-slate-950 font-semibold'
                        : 'bg-slate-800/80 text-slate-200 hover:bg-slate-700'
                    )}
                  >
                    {station.shortLabel}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setAutoTour((prev) => !prev)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer',
                  autoTour
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-semibold'
                    : 'bg-slate-800/80 text-slate-200 border-slate-700 hover:bg-slate-700'
                )}
              >
                {autoTour ? <Pause size={13} /> : <Play size={13} />}
                <span>{autoTour ? 'Stop Tour' : 'Guided Tour'}</span>
              </button>

              <button
                type="button"
                onClick={() => setExploded((prev) => !prev)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer',
                  exploded
                    ? 'bg-amber-500 text-slate-950 border-amber-400 font-semibold'
                    : 'bg-slate-800/80 text-slate-200 border-slate-700 hover:bg-slate-700'
                )}
              >
                <Layers size={13} />
                <span>{exploded ? 'Assembled' : 'Exploded View'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAutoTour(false);
                  setExploded(false);
                  onSelectStation('overview');
                  sceneSyncRef.current?.focusStation('overview');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 bg-slate-800/80 text-slate-200 border border-slate-700 hover:bg-slate-700 transition-colors cursor-pointer"
                title="Reset 3D camera"
              >
                <RotateCcw size={13} />
                <span>Reset</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
