import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Box, Cylinder, OrbitControls, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { Microscope3D, MicroscopePartId } from './Microscope3D';

export type LabCameraPreset =
  | 'workbench'
  | 'wall'
  | 'microscope'
  | 'stage'
  | 'room'
  | `part-${MicroscopePartId}`;

export interface WallProjectSummary {
  id: string;
  projectNumber: number;
  code: string;
  title: string;
  shortTitle: string;
  discipline: string;
  sampleLabel: string;
  keyFormula: string;
  highlightPoints: string[];
  accentHex: string;
  completedSteps: number;
  totalSteps: number;
  isCertified?: boolean;
}

export interface CompoundLabRoom3DProps {
  projects: WallProjectSummary[];
  activeProjectId: string;
  onSelectProjectFromWall: (projectId: string) => void;
  cameraPreset: LabCameraPreset;
  cameraPresetNonce: number;
  // Interactive Part Familiarization Tour
  highlightedPartId: MicroscopePartId | null;
  onSelectPart: (partId: MicroscopePartId) => void;
  masteredPartsCount: number;
  totalPartsCount: number;
  onOpenCaseFile: () => void;
  onToggleVoiceIntercom: () => void;
  isVoiceSpeaking: boolean;
  // Live microscope props
  focus: number;
  fineFocus: number;
  objective: number;
  lightIntensity: number;
  powerOn: boolean;
  condenserHeight: number;
  condenserIris: number;
  immersionOil: boolean;
  onToggleImmersionOil: () => void;
  stageX: number;
  stageY: number;
}

const CAMERA_PRESETS: Record<
  LabCameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  // Student Entry View: Overlooks the central forensic island workbench, sterile mat, microscope, case file, monitor, intercom tablet, and rear wall
  workbench: {
    pos: [0.15, 2.08, 2.35],
    target: [0.0, 1.25, -0.45],
  },
  // Wall Practical Projects View: Looks straight at the 3 illuminated 4K-HD Practical Project Boards on the lab wall
  wall: {
    pos: [0.0, 2.52, 3.65],
    target: [0.0, 2.24, -2.54],
  },
  // Instrument Hero View: Three-quarter close framing of the Compound Microscope
  microscope: {
    pos: [0.95, 1.62, 0.92],
    target: [0.0, 1.32, -0.28],
  },
  // Stage & Oil Close-Up
  stage: {
    pos: [0.48, 1.34, 0.35],
    target: [0.0, 1.22, -0.22],
  },
  // Full Room Overview
  room: {
    pos: [2.85, 2.75, 3.85],
    target: [-0.25, 1.45, -0.85],
  },
  // 8 Specific Part Familiarization Camera Angles
  'part-ocular-head': {
    pos: [0.58, 1.88, 0.58],
    target: [0.0, 1.72, -0.26],
  },
  'part-revolving-nosepiece': {
    pos: [0.52, 1.62, 0.48],
    target: [0.0, 1.54, -0.22],
  },
  'part-objective-lenses': {
    pos: [0.46, 1.5, 0.42],
    target: [0.0, 1.44, -0.22],
  },
  'part-mechanical-stage': {
    pos: [0.64, 1.42, 0.48],
    target: [0.05, 1.24, -0.22],
  },
  'part-abbe-condenser': {
    pos: [0.48, 1.18, 0.44],
    target: [0.0, 1.16, -0.22],
  },
  'part-kohler-illuminator': {
    pos: [0.54, 1.12, 0.52],
    target: [0.0, 1.01, -0.22],
  },
  'part-coaxial-focus': {
    pos: [0.76, 1.34, -0.05],
    target: [0.0, 1.22, -0.44],
  },
  'part-immersion-oil-slide': {
    pos: [0.55, 1.38, 0.52],
    target: [0.22, 1.12, -0.12],
  },
};

function createGraniteCounterTexture(maxAnisotropy: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#1e2631';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 2400; i++) {
    const x = (i * 173) % 512;
    const y = (i * 311) % 512;
    const r = (i % 4) + 0.8;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(203, 213, 225, 0.16)'
        : i % 3 === 1
        ? 'rgba(15, 23, 42, 0.45)'
        : 'rgba(100, 116, 139, 0.22)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createSterileMatTexture(maxAnisotropy: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Sterile ice-blue/white forensic antistatic mat like reference screenshots
  ctx.fillStyle = '#dbeafe';
  ctx.fillRect(0, 0, 1024, 768);

  // Subtle speckled mat fiber texture
  for (let i = 0; i < 1800; i++) {
    const x = (i * 251) % 1024;
    const y = (i * 419) % 768;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(59, 130, 246, 0.08)' : 'rgba(255, 255, 255, 0.5)';
    ctx.fillRect(x, y, 3, 3);
  }

  // Outer Sky-Blue Mat Border Frame
  ctx.strokeStyle = '#60a5fa';
  ctx.lineWidth = 18;
  ctx.strokeRect(18, 18, 988, 732);

  // Fine Metric Calibration Grid
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.14)';
  ctx.lineWidth = 1.5;
  for (let gx = 64; gx < 960; gx += 64) {
    ctx.beginPath();
    ctx.moveTo(gx, 32);
    ctx.lineTo(gx, 736);
    ctx.stroke();
  }
  for (let gy = 64; gy < 720; gy += 64) {
    ctx.beginPath();
    ctx.moveTo(32, gy);
    ctx.lineTo(992, gy);
    ctx.stroke();
  }

  // ForenClue Workstation Watermark at front edge of mat
  ctx.fillStyle = '#1e40af';
  ctx.font = '800 22px monospace';
  ctx.textAlign = 'right';
  ctx.fillText('FORENCLUE OPTICAL WORKSTATION MAT • ISO-17025 STERILE ZONE', 964, 718);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createCaseFileFolderTexture(maxAnisotropy: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Manila craft folder paper
  ctx.fillStyle = '#d9a05b';
  ctx.fillRect(0, 0, 512, 640);

  // Folder border lines
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, 464, 592);

  // Top header text
  ctx.fillStyle = '#451a03';
  ctx.font = '900 36px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('CASE FILE #103', 256, 130);

  ctx.font = '700 22px sans-serif';
  ctx.fillText('FORENSIC PALYNOLOGY & TRACE', 256, 175);

  // Red "CLASSIFIED / EVIDENCE" Diagonal Stamp
  ctx.save();
  ctx.translate(256, 320);
  ctx.rotate(-0.22);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 8;
  ctx.strokeRect(-175, -48, 350, 96);
  ctx.fillStyle = '#dc2626';
  ctx.font = '900 44px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EVIDENCE LAB', 0, 0);
  ctx.restore();

  ctx.fillStyle = '#451a03';
  ctx.font = '800 22px monospace';
  ctx.fillText('CLICK TO OPEN DOSSIER', 256, 535);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createDiagnosticMonitorTexture(
  objective: number,
  powerOn: boolean,
  immersionOil: boolean,
  masteredParts: number,
  totalParts: number,
  activeProjectCode: string,
  maxAnisotropy: number
) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 600;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Terminal Dark Blue CRT/LCD Screen Background (inspired by Screenshot 1 monitor)
  const grad = ctx.createLinearGradient(0, 0, 0, 600);
  grad.addColorStop(0, '#041424');
  grad.addColorStop(1, '#020a14');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 600);

  // Subtle horizontal scanlines
  ctx.fillStyle = 'rgba(56, 189, 248, 0.04)';
  for (let y = 0; y < 600; y += 6) {
    ctx.fillRect(0, y, 1024, 2);
  }

  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 4;
  ctx.strokeRect(16, 16, 992, 568);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#38bdf8';
  ctx.font = '800 28px monospace';
  ctx.fillText('FORENCLUE OPTICAL DIAGNOSTIC SYSTEM v2.4', 48, 68);

  ctx.fillStyle = '#10b981';
  ctx.font = '700 22px monospace';
  ctx.fillText(
    `[ INSTRUMENT STATUS: ${powerOn ? 'ONLINE • KÖHLER ACTIVE' : 'STANDBY'} ]`,
    48,
    114
  );

  // Divider
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(48, 140);
  ctx.lineTo(976, 140);
  ctx.stroke();

  // Telemetry Rows
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 24px monospace';
  ctx.fillText(
    `> PART FAMILIARIZATION : ${masteredParts} / ${totalParts} SUBSYSTEMS VERIFIED`,
    48,
    195
  );
  ctx.fillText(`> ACTIVETURRET LENS    : ${objective}x DIN OBJECTIVE (${objective * 10}x TOTAL MAG)`, 48, 245);
  ctx.fillText(
    `> IMMERSION MEDIUM     : ${immersionOil ? 'TYPE-A OIL (n = 1.515)' : 'DRY AIR (n = 1.000)'}`,
    48,
    295
  );
  ctx.fillText(`> ACTIVE LAB PROTOCOL  : ${activeProjectCode}`, 48, 345);

  // Bottom prompt
  ctx.fillStyle = '#fbbf24';
  ctx.font = '800 24px monospace';
  ctx.fillText('[ CLICK ANY MICROSCOPE PART TO INSPECT & HEAR VOICE GUIDE ]', 48, 430);

  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 20px monospace';
  ctx.fillText('[ CLICK WALL BOARDS BEHIND BENCH TO SWITCH PRACTICAL PROJECTS ]', 48, 475);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createIntercomTabletTexture(isSpeaking: boolean, maxAnisotropy: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#070d19';
  ctx.fillRect(0, 0, 512, 360);

  ctx.strokeStyle = isSpeaking ? '#10b981' : '#38bdf8';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 492, 340);

  // Circular Voice Waveform Emblem
  ctx.fillStyle = isSpeaking ? 'rgba(16, 185, 129, 0.2)' : 'rgba(56, 189, 248, 0.15)';
  ctx.beginPath();
  ctx.arc(256, 110, 48, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = isSpeaking ? '#10b981' : '#38bdf8';
  ctx.lineWidth = 4;
  for (let i = -3; i <= 3; i++) {
    const x = 256 + i * 11;
    const h = isSpeaking ? 26 - Math.abs(i) * 5 : 10;
    ctx.beginPath();
    ctx.moveTo(x, 110 - h);
    ctx.lineTo(x, 110 + h);
    ctx.stroke();
  }

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Chief Forensic Scientist', 256, 195);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 19px monospace';
  ctx.fillText(isSpeaking ? 'VOICE GUIDE ACTIVE...' : 'LAB INTERCOM READY', 256, 230);

  // Green Action Button on Tablet
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 4;
  ctx.strokeRect(116, 258, 280, 62);
  ctx.fillStyle = '#10b981';
  ctx.font = '900 26px sans-serif';
  ctx.fillText('Voice Guide', 256, 298);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createLabTileTexture(maxAnisotropy: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Clean blue-grey epoxy forensic laboratory floor like reference screenshots
  ctx.fillStyle = '#2b3d4f';
  ctx.fillRect(0, 0, 1024, 1024);

  for (let i = 0; i < 1600; i++) {
    const x = (i * 397) % 1024;
    const y = (i * 613) % 1024;
    const r = (i % 3) + 0.6;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(226,232,240,0.06)' : 'rgba(15,23,42,0.18)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(30, 41, 59, 0.35)';
  ctx.lineWidth = 3;
  for (let p = 0; p <= 1024; p += 256) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 1024);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(1024, p);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createPerforatedAcousticWallTexture(maxAnisotropy: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Bright clinical off-white acoustic laboratory wall panels like reference screenshots
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 512, 512);

  // Panel seam lines
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, 512, 512);

  // Acoustic micro-perforation dot matrix
  ctx.fillStyle = '#64748b';
  for (let x = 32; x < 512; x += 32) {
    for (let y = 32; y < 512; y += 32) {
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 3);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = words[i];
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function createProjectBoardTexture(
  proj: WallProjectSummary,
  isActive: boolean,
  isHovered: boolean,
  maxAnisotropy: number
) {
  const canvas = document.createElement('canvas');
  canvas.width = 1400;
  canvas.height = 1040;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const bg = ctx.createLinearGradient(0, 0, 0, 1040);
  bg.addColorStop(0, isActive ? '#0a182e' : '#090f1d');
  bg.addColorStop(1, '#050811');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1400, 1040);

  ctx.strokeStyle = isActive || isHovered ? proj.accentHex : 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = isActive ? 14 : 8;
  ctx.strokeRect(20, 20, 1360, 1000);

  ctx.fillStyle = isActive ? proj.accentHex : 'rgba(30, 41, 59, 0.95)';
  ctx.fillRect(20, 20, 1360, 112);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = isActive ? '#020617' : proj.accentHex;
  ctx.font = '900 40px monospace';
  ctx.fillText(
    `PROJECT 0${proj.projectNumber}  •  ${proj.code.split('•')[1]?.trim() || 'SOP'}`,
    60,
    76
  );

  const statusText = proj.isCertified
    ? 'CERTIFIED ✓'
    : isActive
    ? 'ACTIVE ON MICROSCOPE'
    : 'CLICK TO LOAD';
  ctx.textAlign = 'right';
  ctx.fillStyle = isActive ? '#020617' : '#e2e8f0';
  ctx.font = '800 30px "Inter", system-ui, sans-serif';
  ctx.fillText(statusText, 1340, 76);

  ctx.textAlign = 'left';
  ctx.fillStyle = proj.accentHex;
  ctx.font = '800 30px monospace';
  ctx.fillText(proj.discipline.toUpperCase(), 64, 188);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 54px "Inter", system-ui, sans-serif';
  const titleLines = wrapTextLines(ctx, proj.title, 1260);
  titleLines.slice(0, 2).forEach((line, i) => {
    ctx.fillText(line, 64, 260 + i * 68);
  });

  drawRoundedRect(ctx, 64, 388, 1272, 102, 18);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.7)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 24px monospace';
  ctx.fillText('TARGET SPECIMEN & MOUNT:', 96, 422);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 32px "Inter", system-ui, sans-serif';
  ctx.fillText(proj.sampleLabel, 96, 464);

  ctx.font = '600 30px "Inter", system-ui, sans-serif';
  proj.highlightPoints.slice(0, 3).forEach((pt, idx) => {
    const py = 548 + idx * 62;
    ctx.fillStyle = proj.accentHex;
    ctx.beginPath();
    ctx.arc(82, py, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(pt, 112, py);
  });

  drawRoundedRect(ctx, 64, 738, 1272, 86, 16);
  ctx.fillStyle = '#020617';
  ctx.fill();
  ctx.strokeStyle = proj.accentHex;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 28px monospace';
  ctx.fillText(proj.keyFormula, 96, 782);

  const progressRatio = proj.totalSteps > 0 ? proj.completedSteps / proj.totalSteps : 0;
  ctx.fillStyle = '#94a3b8';
  ctx.font = '800 26px monospace';
  ctx.fillText(
    `PRACTICAL PROGRESS: ${proj.completedSteps} / ${proj.totalSteps} STEPS VERIFIED`,
    64,
    872
  );

  drawRoundedRect(ctx, 64, 902, 840, 26, 13);
  ctx.fillStyle = '#1e293b';
  ctx.fill();

  if (progressRatio > 0) {
    drawRoundedRect(ctx, 64, 902, Math.max(36, 840 * progressRatio), 26, 13);
    ctx.fillStyle = proj.isCertified ? '#10b981' : proj.accentHex;
    ctx.fill();
  }

  drawRoundedRect(ctx, 940, 866, 396, 86, 18);
  ctx.fillStyle = isActive ? '#10b981' : proj.accentHex;
  ctx.fill();
  ctx.fillStyle = '#020617';
  ctx.font = '900 30px "Inter", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(isActive ? 'PERFORM PRACTICAL →' : 'SELECT PROJECT →', 1138, 910);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createBottleLabelTexture(maxAnisotropy: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#b45309';
  ctx.fillRect(0, 0, 512, 46);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 26px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TYPE-A IMMERSION OIL', 256, 24);

  ctx.fillStyle = '#0f172a';
  ctx.font = '900 54px monospace';
  ctx.fillText('n = 1.515', 256, 126);

  ctx.fillStyle = '#334155';
  ctx.font = '700 24px sans-serif';
  ctx.fillText('100x OIL OBJECTIVE ONLY', 256, 200);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

interface WallProjectBoardProps {
  project: WallProjectSummary;
  position: [number, number, number];
  isActive: boolean;
  maxAnisotropy: number;
  onSelect: () => void;
}

function WallProjectBoard({
  project,
  position,
  isActive,
  maxAnisotropy,
  onSelect,
}: WallProjectBoardProps) {
  const [hovered, setHovered] = useState(false);

  const boardTex = useMemo(
    () => createProjectBoardTexture(project, isActive, hovered, maxAnisotropy),
    [
      project.id,
      project.completedSteps,
      project.totalSteps,
      project.isCertified,
      isActive,
      hovered,
      maxAnisotropy,
    ]
  );

  useEffect(() => {
    return () => {
      boardTex?.dispose();
    };
  }, [boardTex]);

  useEffect(() => {
    if (hovered) {
      document.body.style.cursor = 'pointer';
    }
    return () => {
      if (hovered) document.body.style.cursor = 'auto';
    };
  }, [hovered]);

  return (
    <group position={position}>
      <RoundedBox args={[1.95, 1.45, 0.08]} radius={0.03} smoothness={4} castShadow receiveShadow>
        <meshStandardMaterial
          color={isActive ? '#1e293b' : '#111827'}
          metalness={0.85}
          roughness={0.28}
        />
      </RoundedBox>

      <Box args={[1.99, 1.49, 0.03]} position={[0, 0, -0.02]}>
        <meshStandardMaterial
          color={project.accentHex}
          emissive={project.accentHex}
          emissiveIntensity={isActive ? 1.4 : hovered ? 1.0 : 0.25}
          roughness={0.3}
          metalness={0.2}
        />
      </Box>

      <mesh
        position={[0, 0, 0.048]}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          setHovered(false);
        }}
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
      >
        <planeGeometry args={[1.86, 1.36]} />
        <meshStandardMaterial
          map={boardTex || undefined}
          emissiveMap={boardTex || undefined}
          emissive="#ffffff"
          emissiveIntensity={isActive ? 0.55 : hovered ? 0.45 : 0.35}
          roughness={0.22}
          metalness={0.08}
        />
      </mesh>
    </group>
  );
}

// Composite 3D Lab Stool (5-star wheeled base, pneumatic cylinder, padded dark blue-grey seat)
function LabStool({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Central pneumatic column */}
      <Cylinder args={[0.035, 0.045, 0.48, 24]} position={[0, 0.28, 0]} castShadow>
        <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
      </Cylinder>
      {/* 5-star caster legs */}
      {[0, 1, 2, 3, 4].map((i) => {
        const angle = (i * Math.PI * 2) / 5;
        return (
          <group key={i} rotation={[0, angle, 0]}>
            <Box args={[0.04, 0.035, 0.28]} position={[0, 0.06, 0.14]} castShadow>
              <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.4} />
            </Box>
            <Cylinder
              args={[0.028, 0.028, 0.025, 16]}
              position={[0, 0.028, 0.26]}
              rotation={[0, 0, Math.PI / 2]}
            >
              <meshStandardMaterial color="#09090b" roughness={0.6} />
            </Cylinder>
          </group>
        );
      })}
      {/* Padded round laboratory stool cushion */}
      <Cylinder args={[0.21, 0.2, 0.09, 32]} position={[0, 0.54, 0]} castShadow>
        <meshStandardMaterial color="#1e293b" roughness={0.65} metalness={0.1} />
      </Cylinder>
    </group>
  );
}

const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();

function StudioEnvironmentAndCamera({
  cameraPreset,
  cameraPresetNonce,
}: {
  cameraPreset: LabCameraPreset;
  cameraPresetNonce: number;
}) {
  const { gl, scene, camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const transitioningRef = useRef(true);

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();
    return () => {
      scene.environment = null;
      envTex.dispose();
    };
  }, [gl, scene]);

  useEffect(() => {
    const preset = CAMERA_PRESETS[cameraPreset] || CAMERA_PRESETS.workbench;
    _camGoalPos.set(...preset.pos);
    _camGoalTarget.set(...preset.target);
    transitioningRef.current = true;
  }, [cameraPreset, cameraPresetNonce]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const controls = controlsRef.current;
    if (!controls) return;

    if (transitioningRef.current) {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, 5.4, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, 5.4, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, 5.4, dt);

      controls.target.x = THREE.MathUtils.damp(controls.target.x, _camGoalTarget.x, 5.4, dt);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, _camGoalTarget.y, 5.4, dt);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, _camGoalTarget.z, 5.4, dt);

      if (
        camera.position.distanceTo(_camGoalPos) < 0.012 &&
        controls.target.distanceTo(_camGoalTarget) < 0.012
      ) {
        transitioningRef.current = false;
      }
    }

    controls.update();

    // Strictly keep camera inside the room interior so walls never clip, slice, or appear translucent
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -4.65, 4.65);
    camera.position.y = THREE.MathUtils.clamp(camera.position.y, 0.72, 3.35);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -2.15, 4.35);
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.06}
      minDistance={0.42}
      maxDistance={5.2}
      maxPolarAngle={Math.PI * 0.47}
      minPolarAngle={Math.PI * 0.17}
      minAzimuthAngle={-Math.PI * 0.46}
      maxAzimuthAngle={Math.PI * 0.46}
      onStart={() => {
        transitioningRef.current = false;
      }}
    />
  );
}

export function CompoundLabRoom3D({
  projects,
  activeProjectId,
  onSelectProjectFromWall,
  cameraPreset,
  cameraPresetNonce,
  highlightedPartId,
  onSelectPart,
  masteredPartsCount,
  totalPartsCount,
  onOpenCaseFile,
  onToggleVoiceIntercom,
  isVoiceSpeaking,
  focus,
  fineFocus,
  objective,
  lightIntensity,
  powerOn,
  condenserHeight,
  condenserIris,
  immersionOil,
  onToggleImmersionOil,
  stageX,
  stageY,
}: CompoundLabRoom3DProps) {
  const { gl } = useThree();
  const maxAnisotropy = useMemo(() => Math.min(gl.capabilities.getMaxAnisotropy(), 16), [gl]);

  const floorTex = useMemo(() => createLabTileTexture(maxAnisotropy), [maxAnisotropy]);
  const wallTex = useMemo(
    () => createPerforatedAcousticWallTexture(maxAnisotropy),
    [maxAnisotropy]
  );
  const graniteTex = useMemo(() => createGraniteCounterTexture(maxAnisotropy), [maxAnisotropy]);
  const sterileMatTex = useMemo(() => createSterileMatTexture(maxAnisotropy), [maxAnisotropy]);
  const caseFileTex = useMemo(() => createCaseFileFolderTexture(maxAnisotropy), [maxAnisotropy]);
  const oilBottleTex = useMemo(() => createBottleLabelTexture(maxAnisotropy), [maxAnisotropy]);

  const activeProjObj = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || projects[0],
    [projects, activeProjectId]
  );

  const monitorTex = useMemo(
    () =>
      createDiagnosticMonitorTexture(
        objective,
        powerOn,
        immersionOil,
        masteredPartsCount,
        totalPartsCount,
        activeProjObj?.code || 'SOP-PAL-103',
        maxAnisotropy
      ),
    [
      objective,
      powerOn,
      immersionOil,
      masteredPartsCount,
      totalPartsCount,
      activeProjObj?.code,
      maxAnisotropy,
    ]
  );

  const intercomTex = useMemo(
    () => createIntercomTabletTexture(isVoiceSpeaking, maxAnisotropy),
    [isVoiceSpeaking, maxAnisotropy]
  );

  useEffect(() => {
    return () => {
      floorTex?.dispose();
      wallTex?.dispose();
      graniteTex?.dispose();
      sterileMatTex?.dispose();
      caseFileTex?.dispose();
      oilBottleTex?.dispose();
    };
  }, [floorTex, wallTex, graniteTex, sterileMatTex, caseFileTex, oilBottleTex]);

  useEffect(() => {
    return () => {
      monitorTex?.dispose();
    };
  }, [monitorTex]);

  useEffect(() => {
    return () => {
      intercomTex?.dispose();
    };
  }, [intercomTex]);

  const boardPositions: [number, number, number][] = [
    [-2.15, 2.24, -2.52],
    [0.0, 2.24, -2.52],
    [2.15, 2.24, -2.52],
  ];

  return (
    <>
      <color attach="background" args={['#111a24']} />

      {/* Bright, Clean Clinical Forensic Laboratory Lighting Rig (Zero Fog so walls never fade out) */}
      <hemisphereLight args={['#f0f9ff', '#334155', 1.15]} />
      <directionalLight
        position={[3.2, 5.4, 3.8]}
        intensity={1.85}
        color="#ffffff"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={0.5}
        shadow-camera-far={16}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <directionalLight position={[-3.5, 3.6, -1.5]} intensity={0.85} color="#e0f2fe" />
      <pointLight position={[0, 3.4, 0.2]} intensity={6.5} distance={14} color="#f8fafc" />

      <StudioEnvironmentAndCamera
        cameraPreset={cameraPreset}
        cameraPresetNonce={cameraPresetNonce}
      />

      {/* ==================== CLINICAL FORENSIC LABORATORY ROOM ARCHITECTURE ==================== */}
      <group>
        {/* Blue-Grey Epoxy Lab Floor — Strictly bounded inside the walls (z from -2.62 to +4.88, x from -5.45 to +5.45) so floor tiles never bleed behind walls */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 1.13]} receiveShadow>
          <planeGeometry args={[10.9, 7.5]} />
          <meshStandardMaterial
            map={floorTex || undefined}
            roughness={0.38}
            metalness={0.14}
            depthWrite
          />
        </mesh>

        {/* Perforated Acoustic Clinical White Rear Wall (z = -2.69, taller 5.6m height so top edge never clips in view) */}
        <mesh position={[0, 2.8, -2.69]} receiveShadow>
          <boxGeometry args={[11.18, 5.6, 0.28]} />
          <meshStandardMaterial
            map={wallTex || undefined}
            roughness={0.65}
            metalness={0.08}
            depthWrite
          />
        </mesh>

        {/* Left & Right Clinical Acoustic Side Walls (exact alignment from z = -2.83 to +4.88, height 5.6m) */}
        <mesh position={[-5.45, 2.8, 1.03]} receiveShadow>
          <boxGeometry args={[0.28, 5.6, 7.72]} />
          <meshStandardMaterial
            map={wallTex || undefined}
            roughness={0.65}
            metalness={0.08}
            depthWrite
          />
        </mesh>
        <mesh position={[5.45, 2.8, 1.03]} receiveShadow>
          <boxGeometry args={[0.28, 5.6, 7.72]} />
          <meshStandardMaterial
            map={wallTex || undefined}
            roughness={0.65}
            metalness={0.08}
            depthWrite
          />
        </mesh>

        {/* Front Acoustic Wall behind camera (z = +4.88) to form a complete enclosed room */}
        <mesh position={[0, 2.8, 4.88]} receiveShadow>
          <boxGeometry args={[11.18, 5.6, 0.28]} />
          <meshStandardMaterial
            map={wallTex || undefined}
            roughness={0.65}
            metalness={0.08}
            depthWrite
          />
        </mesh>

        {/* Dark Slate Wall Baseboard Molding around perimeter for clean floor-to-wall seal */}
        <Box args={[10.9, 0.12, 0.04]} position={[0, 0.06, -2.54]}>
          <meshStandardMaterial color="#0f172a" roughness={0.5} />
        </Box>
        <Box args={[0.04, 0.12, 7.5]} position={[-5.3, 0.06, 1.13]}>
          <meshStandardMaterial color="#0f172a" roughness={0.5} />
        </Box>
        <Box args={[0.04, 0.12, 7.5]} position={[5.3, 0.06, 1.13]}>
          <meshStandardMaterial color="#0f172a" roughness={0.5} />
        </Box>

        {/* Cleanroom Double Lab Doors & Biometric Palm Scanner on Far-Right Rear Corner */}
        <group position={[3.95, 1.32, -2.52]}>
          {/* Dark aluminum door frame */}
          <Box args={[1.48, 2.64, 0.06]}>
            <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.6} />
          </Box>
          {/* Left & Right white cleanroom doors */}
          {[-0.35, 0.35].map((dx, i) => (
            <group key={dx} position={[dx, -0.02, 0.02]}>
              <Box args={[0.68, 2.54, 0.04]}>
                <meshStandardMaterial color="#e2e8f0" roughness={0.45} metalness={0.1} />
              </Box>
              {/* Vertical vision window (opaque reflective cyan glass to avoid depth-buffer transparency bleed) */}
              <Box args={[0.2, 1.15, 0.045]} position={[0, 0.35, 0]}>
                <meshStandardMaterial
                  color="#0ea5e9"
                  roughness={0.15}
                  metalness={0.45}
                />
              </Box>
              {/* Black door handle */}
              <Box
                args={[0.04, 0.16, 0.06]}
                position={[i === 0 ? 0.25 : -0.25, -0.1, 0.03]}
              >
                <meshStandardMaterial color="#09090b" roughness={0.4} />
              </Box>
            </group>
          ))}
          {/* Biometric Palm Access Pad next to door */}
          <group position={[0.92, 0.05, 0.02]}>
            <Box args={[0.18, 0.26, 0.03]}>
              <meshStandardMaterial color="#09090b" roughness={0.3} />
            </Box>
            <Cylinder
              args={[0.055, 0.055, 0.035, 24]}
              rotation={[Math.PI / 2, 0, 0]}
              position={[0, 0.02, 0.005]}
            >
              <meshBasicMaterial color="#38bdf8" />
            </Cylinder>
          </group>
        </group>

        {/* Left Perimeter White Multi-Drawer Laboratory Countertop & Sconces (like reference screenshot) */}
        <group position={[-4.55, 0, -0.2]}>
          {/* White lower drawer cabinets */}
          <RoundedBox
            args={[1.35, 0.86, 4.6]}
            position={[0, 0.43, 0]}
            radius={0.02}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial color="#e2e8f0" roughness={0.5} metalness={0.1} />
          </RoundedBox>
          {/* Speckled dark granite countertop */}
          <RoundedBox
            args={[1.45, 0.08, 4.7]}
            position={[0.04, 0.9, 0]}
            radius={0.015}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial
              map={graniteTex || undefined}
              roughness={0.22}
              metalness={0.15}
              clearcoat={0.85}
            />
          </RoundedBox>
          {/* Drawer faces & black handles facing into room */}
          {[-1.6, -0.8, 0.0, 0.8, 1.6].map((dz) =>
            [0.66, 0.43, 0.2].map((dy) => (
              <group key={`${dz}-${dy}`} position={[0.68, dy, dz]}>
                <Box args={[0.02, 0.19, 0.72]}>
                  <meshStandardMaterial color="#f8fafc" roughness={0.45} />
                </Box>
                <Box args={[0.04, 0.025, 0.22]} position={[0.015, 0, 0]}>
                  <meshStandardMaterial color="#0f172a" roughness={0.4} />
                </Box>
              </group>
            ))
          )}
        </group>

        {/* Rolling Forensic Lab Stools */}
        <LabStool position={[-3.35, 0, 0.25]} />
        <LabStool position={[2.35, 0, 0.55]} />

        {/* ==================== 3 INTERACTIVE PRACTICAL PROJECT BOARDS ON LAB WALL ==================== */}
        {projects.slice(0, 3).map((proj, idx) => (
          <WallProjectBoard
            key={proj.id}
            project={proj}
            position={boardPositions[idx]}
            isActive={proj.id === activeProjectId}
            maxAnisotropy={maxAnisotropy}
            onSelect={() => onSelectProjectFromWall(proj.id)}
          />
        ))}
      </group>

      {/* ==================== CENTRAL FORENSIC ISLAND WORKBENCH (INSPIRED BY SCREENSHOTS 1–4) ==================== */}
      <group position={[0, 0, -0.25]}>
        {/* White Multi-Drawer Under-Bench Island Cabinetry */}
        <RoundedBox
          args={[3.15, 0.85, 1.62]}
          position={[0, 0.425, 0]}
          radius={0.02}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#e2e8f0" roughness={0.48} metalness={0.12} />
        </RoundedBox>

        {/* Front & Back White Drawer Banks with Black Pull Handles */}
        {[-1.02, -0.34, 0.34, 1.02].map((dx) =>
          [0.66, 0.43, 0.2].map((dy) => (
            <group key={`${dx}-${dy}`} position={[dx, dy, 0.815]}>
              <Box args={[0.62, 0.19, 0.02]}>
                <meshStandardMaterial color="#f8fafc" roughness={0.45} />
              </Box>
              <Box args={[0.2, 0.022, 0.035]} position={[0, 0, 0.015]}>
                <meshStandardMaterial color="#0f172a" roughness={0.35} />
              </Box>
            </group>
          ))
        )}

        {/* Dark Speckled Granite Island Countertop (top surface at y = 0.92) */}
        <RoundedBox
          args={[3.45, 0.08, 1.85]}
          position={[0, 0.88, 0]}
          radius={0.018}
          smoothness={4}
          castShadow
          receiveShadow
        >
          <meshPhysicalMaterial
            map={graniteTex || undefined}
            roughness={0.2}
            metalness={0.15}
            clearcoat={0.9}
            clearcoatRoughness={0.12}
          />
        </RoundedBox>

        {/* Sterile Ice-Blue / White Antistatic Forensic Workstation Mat on Island Countertop */}
        <RoundedBox
          args={[2.95, 0.012, 1.48]}
          position={[0, 0.926, 0.04]}
          radius={0.01}
          receiveShadow
        >
          <meshStandardMaterial
            map={sterileMatTex || undefined}
            roughness={0.55}
            metalness={0.05}
          />
        </RoundedBox>

        {/* ==================== 1. HERO INSTRUMENT: 3D COMPOUND MICROSCOPE (WITH 8 CLICKABLE PARTS) ==================== */}
        <group position={[0.0, 1.295, 0.02]} scale={0.105}>
          <Microscope3D
            focus={focus}
            fineFocus={fineFocus}
            objective={objective}
            lightIntensity={lightIntensity}
            powerOn={powerOn}
            condenserHeight={condenserHeight}
            condenserIris={condenserIris}
            immersionOil={immersionOil}
            stageX={stageX}
            stageY={stageY}
            highlightedPartId={highlightedPartId}
            onSelectPart={onSelectPart}
          />
        </group>

        {/* ==================== 2. 3D OPTICAL DIAGNOSTIC MONITOR BEHIND WORKBENCH ==================== */}
        <group position={[-0.78, 0.93, -0.46]} rotation={[0, 0.18, 0]}>
          {/* Monitor Base & Stand Post */}
          <Cylinder args={[0.16, 0.18, 0.025, 32]} position={[0, 0.012, 0]} castShadow>
            <meshStandardMaterial color="#09090b" roughness={0.4} metalness={0.7} />
          </Cylinder>
          <Cylinder args={[0.028, 0.028, 0.42, 24]} position={[0, 0.22, -0.04]} castShadow>
            <meshStandardMaterial color="#09090b" roughness={0.4} metalness={0.7} />
          </Cylinder>
          {/* Widescreen LCD Bezel */}
          <RoundedBox
            args={[0.96, 0.58, 0.035]}
            position={[0, 0.56, 0]}
            radius={0.012}
            castShadow
          >
            <meshStandardMaterial color="#09090b" roughness={0.35} metalness={0.6} />
          </RoundedBox>
          {/* Glowing Diagnostic Terminal Display */}
          <mesh position={[0, 0.56, 0.019]}>
            <planeGeometry args={[0.91, 0.53]} />
            <meshStandardMaterial
              map={monitorTex || undefined}
              emissiveMap={monitorTex || undefined}
              emissive="#ffffff"
              emissiveIntensity={0.65}
              roughness={0.2}
            />
          </mesh>
        </group>

        {/* ==================== 3. CONFIDENTIAL FORENSIC CASE FILE FOLDER ON MAT (CLICKABLE) ==================== */}
        <group
          position={[-0.76, 0.935, 0.42]}
          rotation={[0, -0.18, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onOpenCaseFile();
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
        >
          {/* Manila Folder Base */}
          <RoundedBox args={[0.38, 0.018, 0.46]} position={[0, 0.009, 0]} radius={0.004} castShadow>
            <meshStandardMaterial color="#d9a05b" roughness={0.75} />
          </RoundedBox>
          {/* Folder Tab */}
          <Box args={[0.14, 0.016, 0.05]} position={[0.11, 0.008, -0.24]}>
            <meshStandardMaterial color="#c68b45" roughness={0.75} />
          </Box>
          {/* Interior paper sheet edge */}
          <Box args={[0.35, 0.014, 0.43]} position={[0.008, 0.01, 0.005]}>
            <meshStandardMaterial color="#f8fafc" roughness={0.85} />
          </Box>
          {/* Printed Cover Texture */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.019, 0]}>
            <planeGeometry args={[0.36, 0.44]} />
            <meshStandardMaterial map={caseFileTex || undefined} roughness={0.7} />
          </mesh>
        </group>

        {/* ==================== 4. CHIEF FORENSIC SCIENTIST INTERCOM TABLET (CLICKABLE VOICE GUIDE) ==================== */}
        <group
          position={[1.05, 0.93, 0.42]}
          rotation={[0, -0.35, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onToggleVoiceIntercom();
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
        >
          <Cylinder args={[0.09, 0.11, 0.02, 24]} position={[0, 0.01, 0]} castShadow>
            <meshStandardMaterial color="#09090b" metalness={0.7} roughness={0.35} />
          </Cylinder>
          <Box args={[0.04, 0.14, 0.04]} position={[0, 0.08, -0.02]} rotation={[-0.25, 0, 0]}>
            <meshStandardMaterial color="#09090b" metalness={0.7} roughness={0.35} />
          </Box>
          <group position={[0, 0.18, 0.01]} rotation={[-0.32, 0, 0]}>
            <RoundedBox args={[0.42, 0.29, 0.022]} radius={0.012} castShadow>
              <meshStandardMaterial color="#09090b" metalness={0.8} roughness={0.25} />
            </RoundedBox>
            <mesh position={[0, 0, 0.012]}>
              <planeGeometry args={[0.39, 0.26]} />
              <meshStandardMaterial
                map={intercomTex || undefined}
                emissiveMap={intercomTex || undefined}
                emissive="#ffffff"
                emissiveIntensity={0.65}
                roughness={0.2}
              />
            </mesh>
          </group>
        </group>

        {/* ==================== 5. IMMERSION OIL DROPPER BOTTLE (n = 1.515) & SLIDE TRAY ==================== */}
        <group
          position={[0.56, 0.93, 0.24]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectPart('immersion-oil-slide');
            onToggleImmersionOil();
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
        >
          <Cylinder args={[0.068, 0.072, 0.2, 32]} position={[0, 0.1, 0]} castShadow>
            <meshPhysicalMaterial
              color="#b45309"
              roughness={0.12}
              metalness={0.1}
              clearcoat={1}
            />
          </Cylinder>
          <Cylinder args={[0.071, 0.073, 0.1, 32, 1, true]} position={[0, 0.095, 0]}>
            <meshStandardMaterial map={oilBottleTex || undefined} roughness={0.5} />
          </Cylinder>
          <Cylinder args={[0.032, 0.038, 0.055, 24]} position={[0, 0.225, 0]}>
            <meshStandardMaterial color="#0f172a" roughness={0.6} />
          </Cylinder>
          <Cylinder args={[0.022, 0.024, 0.055, 24]} position={[0, 0.27, 0]}>
            <meshStandardMaterial
              color={immersionOil ? '#10b981' : '#f59e0b'}
              emissive={immersionOil ? '#10b981' : '#000000'}
              emissiveIntensity={immersionOil ? 0.5 : 0}
              roughness={0.45}
            />
          </Cylinder>
        </group>

        {/* Prepared Forensic Specimen Slide Tray */}
        <group
          position={[0.62, 0.93, -0.22]}
          rotation={[0, -0.15, 0]}
          onClick={(e) => {
            e.stopPropagation();
            onSelectPart('immersion-oil-slide');
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
          }}
        >
          <RoundedBox args={[0.48, 0.025, 0.32]} position={[0, 0.012, 0]} radius={0.008} castShadow>
            <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.5} />
          </RoundedBox>
          {[-0.14, 0, 0.14].map((sx, idx) => (
            <group key={sx} position={[sx, 0.03, 0]}>
              <Box args={[0.11, 0.008, 0.24]}>
                <meshPhysicalMaterial
                  color="#e0f2fe"
                  roughness={0.08}
                  transparent
                  opacity={0.82}
                />
              </Box>
              <Box args={[0.055, 0.01, 0.055]} position={[0, 0.004, 0.02]}>
                <meshStandardMaterial
                  color={idx === 0 ? '#f59e0b' : idx === 1 ? '#38bdf8' : '#a855f7'}
                  roughness={0.3}
                />
              </Box>
            </group>
          ))}
        </group>
      </group>
    </>
  );
}
