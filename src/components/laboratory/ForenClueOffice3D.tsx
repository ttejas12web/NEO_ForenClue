import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  DoorOpen,
  Eye,
  Footprints,
  Maximize2,
  Minimize2,
  ChevronDown,
  ChevronUp,
  Sun,
  Moon,
  Sparkles,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Building2,
  LayoutGrid,
  Home,
  Award,
  X,
} from 'lucide-react';
import edmondLocardImg from '@/assets/images/pioneer_edmond_locard_1796457958183.jpg';
import hansGrossImg from '@/assets/images/pioneer_hans_gross_1796457957760.jpg';
import alecJeffreysImg from '@/assets/images/pioneer_alec_jeffreys_1796457957694.jpg';
import mathieuOrfilaImg from '@/assets/images/pioneer_mathieu_orfila_1796457958546.jpg';
import alphonseBertillonImg from '@/assets/images/pioneer_alphonse_bertillon_1796457959360.jpg';
import francisGaltonImg from '@/assets/images/pioneer_francis_galton_1796457959958.jpg';
import calvinGoddardImg from '@/assets/images/pioneer_calvin_goddard_1796457962725.jpg';

export interface LabRoomConfig {
  id: string;
  roomCode: string;
  doorLabel: string;
  subLabel: string;
  category: string;
  description: string;
  route: string;
  accentHex: string;
  accentColor: number;
  wing: 'west' | 'east';
  doorPosition: [number, number, number];
  standPosition: [number, number, number];
  lookAtPosition: [number, number, number];
  roomCenter: [number, number, number];
}

export const LAB_ROOMS: LabRoomConfig[] = [
  {
    id: 'stereo-microscope',
    roomCode: 'LAB 101',
    doorLabel: 'STEREO MICROSCOPE',
    subLabel: '3D Trace Evidence & Surface Examination',
    category: 'Trace & Surface Examination',
    description:
      'Dual-optical path 0.7x–4.5x continuous zoom stereomicroscope room with raking oblique and coaxial ring illumination.',
    route: '/simulations/stereo-microscope',
    accentHex: '#10b981',
    accentColor: 0x10b981,
    wing: 'west',
    doorPosition: [-6.8, 0, -1.6],
    standPosition: [-4.1, 1.72, -1.6],
    lookAtPosition: [-10.0, 1.5, -1.6],
    roomCenter: [-10.3, 0, -1.6],
  },
  {
    id: 'comparison-microscope',
    roomCode: 'LAB 102',
    doorLabel: 'COMPARISON MICROSCOPE',
    subLabel: 'Split-Field Firearms & Toolmark Bridge',
    category: 'Firearms & Toolmarks',
    description:
      'Optical comparison bridge connecting dual synchronized stages for simultaneous firearm land-and-groove striation matching.',
    route: '/simulations/comparison-microscope',
    accentHex: '#f59e0b',
    accentColor: 0xf59e0b,
    wing: 'west',
    doorPosition: [-6.8, 0, -8.4],
    standPosition: [-4.1, 1.72, -8.4],
    lookAtPosition: [-10.0, 1.5, -8.4],
    roomCenter: [-10.3, 0, -8.4],
  },
  {
    id: 'compound-microscope',
    roomCode: 'LAB 103',
    doorLabel: 'COMPOUND MICROSCOPE',
    subLabel: '40x–1000x Palynology, Pollen & Trichology Suite',
    category: 'Palynology & Cellular Optics',
    description:
      'Includes Project 1 (Pollen Grain Observation & Morphometric Analysis), Köhler Abbe condenser calibration, 100x oil-immersion (n=1.515), and ocular graticule micrometry.',
    route: '/simulations/microscope',
    accentHex: '#06b6d4',
    accentColor: 0x06b6d4,
    wing: 'east',
    doorPosition: [6.8, 0, -1.6],
    standPosition: [4.1, 1.72, -1.6],
    lookAtPosition: [10.0, 1.5, -1.6],
    roomCenter: [10.3, 0, -1.6],
  },
  {
    id: 'spectrophotometer',
    roomCode: 'LAB 104',
    doorLabel: 'UV-VIS SPECTROPHOTOMETER',
    subLabel: '190–1100 nm Analytical Toxicology Lab',
    category: 'Forensic Chemistry & Toxicology',
    description:
      'Double-beam UV-Visible spectrophotometer room for wavelength scanning, Beer-Lambert absorbance calibration, and toxicology assays.',
    route: '/simulations/spectrophotometer',
    accentHex: '#a855f7',
    accentColor: 0xa855f7,
    wing: 'east',
    doorPosition: [6.8, 0, -8.4],
    standPosition: [4.1, 1.72, -8.4],
    lookAtPosition: [10.0, 1.5, -8.4],
    roomCenter: [10.3, 0, -8.4],
  },
  {
    id: 'digital-forensics',
    roomCode: 'LAB 105',
    doorLabel: 'DIGITAL FORENSICS LAB',
    subLabel: 'Tracebase DFIR • PCAP, Windows & Memory Triage',
    category: 'Digital Forensics Wing',
    description:
      'Guided cyber forensics training console featuring synthetic PCAP traffic timelines, Windows event/registry artifacts, memory snapshots, and room creator tools.',
    route: '/simulations/digital-forensics',
    accentHex: '#38bdf8',
    accentColor: 0x38bdf8,
    wing: 'west',
    doorPosition: [-6.8, 0, -15.2],
    standPosition: [-4.1, 1.72, -15.2],
    lookAtPosition: [-10.0, 1.5, -15.2],
    roomCenter: [-10.3, 0, -15.2],
  },
];

type AtmospherePreset = 'golden' | 'daylight' | 'night';

interface ForensicPioneer {
  id: string;
  name: string;
  years: string;
  title: string;
  landmarkWork: string;
  secondaryLine: string;
  biography: string;
  portraitSrc: string;
  position: [number, number, number];
  rotationY: number;
}

const FORENSIC_PIONEERS: ForensicPioneer[] = [
  {
    id: 'edmond-locard',
    name: 'Dr. Edmond Locard',
    years: '1877 – 1966',
    title: 'EXCHANGE PRINCIPLE & CRIME LABS',
    landmarkWork: "Locard's Exchange Principle",
    secondaryLine: 'First Police Crime Laboratory (Lyon, 1910)',
    biography:
      'Formulated the foundational principle of forensic science—"Every contact leaves a trace"—and established the world’s first police forensic laboratory in Lyon, France in 1910, pioneering microscopic dust, soil, and trace evidence examination.',
    portraitSrc: edmondLocardImg,
    position: [-5.0, 2.26, 9.34],
    rotationY: Math.PI,
  },
  {
    id: 'hans-gross',
    name: 'Dr. Hans Gross',
    years: '1847 – 1915',
    title: 'FATHER OF CRIMINALISTICS',
    landmarkWork: 'Handbuch für Untersuchungsrichter (1893)',
    secondaryLine: 'Integrated Science into Crime Investigation',
    biography:
      'Austrian examining magistrate who coined the term "criminalistics" and authored the first comprehensive manual integrating microscopy, chemistry, physics, and systematic crime scene methodology into judicial investigation.',
    portraitSrc: hansGrossImg,
    position: [-2.5, 2.26, 9.34],
    rotationY: Math.PI,
  },
  {
    id: 'alec-jeffreys',
    name: 'Sir Alec Jeffreys',
    years: 'b. 1950',
    title: 'PIONEER OF DNA FINGERPRINTING',
    landmarkWork: 'Genetic Fingerprinting & DNA Profiling (1984)',
    secondaryLine: 'University of Leicester • RFLP Analysis',
    biography:
      'Revolutionized modern forensic identification in 1984 by discovering heritable minisatellite DNA variations (DNA fingerprinting), enabling conclusive biological identification, exoneration of the innocent, and modern STR profiling.',
    portraitSrc: alecJeffreysImg,
    position: [0, 2.26, 9.34],
    rotationY: Math.PI,
  },
  {
    id: 'mathieu-orfila',
    name: 'Dr. Mathieu Orfila',
    years: '1787 – 1853',
    title: 'FATHER OF FORENSIC TOXICOLOGY',
    landmarkWork: 'Traité des Poisons (1814)',
    secondaryLine: 'Chemical Detection of Poisons in Tissues',
    biography:
      'Published the first scientific treatise on the detection of poisons and their physiological effects on animals and humans, establishing analytical forensic toxicology and the Marsh arsenic test as courtroom standards.',
    portraitSrc: mathieuOrfilaImg,
    position: [2.5, 2.26, 9.34],
    rotationY: Math.PI,
  },
  {
    id: 'alphonse-bertillon',
    name: 'Dr. Alphonse Bertillon',
    years: '1853 – 1914',
    title: 'CRIMINAL IDENTIFICATION & ANTHROPOMETRY',
    landmarkWork: 'Bertillonage & Forensic Mugshot System (1879)',
    secondaryLine: 'Standardized Metric Crime Scene Photography',
    biography:
      'Devised the first scientific personal identification system (anthropometry) for the Paris Police Prefecture and introduced standardized frontal/profile mugshots and overhead metric crime scene photography.',
    portraitSrc: alphonseBertillonImg,
    position: [5.0, 2.26, 9.34],
    rotationY: Math.PI,
  },
  {
    id: 'francis-galton',
    name: 'Sir Francis Galton',
    years: '1822 – 1911',
    title: 'PIONEER OF FINGERPRINT SCIENCE',
    landmarkWork: 'Finger Prints (1892) • Galton Details',
    secondaryLine: 'Proved Ridge Permanence & Uniqueness',
    biography:
      'Conducted the first definitive statistical study proving that friction ridge fingerprints remain permanent throughout life and are unique to each individual, classifying arches, loops, and whorls along with Galton minutiae points.',
    portraitSrc: francisGaltonImg,
    position: [-6.6, 2.38, 5.4],
    rotationY: Math.PI / 2,
  },
  {
    id: 'calvin-goddard',
    name: 'Col. Calvin Goddard',
    years: '1891 – 1955',
    title: 'FATHER OF FORENSIC BALLISTICS',
    landmarkWork: 'Comparison Microscope Bullet Matching (1925)',
    secondaryLine: 'Firearms Rifling & Striation Identification',
    biography:
      'Pioneered scientific firearms examination by refining the optical comparison microscope to compare fired bullet lands, grooves, and cartridge breechface marks side-by-side—establishing modern forensic ballistics.',
    portraitSrc: calvinGoddardImg,
    position: [6.6, 2.38, 5.4],
    rotationY: -Math.PI / 2,
  },
];

interface ForenClueOffice3DProps {
  fullViewport?: boolean;
  onSwitchToDirectory?: () => void;
}

// Pre-allocated math objects at module scope to avoid per-frame GC allocations
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _moveVec = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _doorWorldPos = new THREE.Vector3();
const _pointerNdc = new THREE.Vector2();

function createMarbleFloorTextures(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Rich Calacatta Nero architectural marble slab
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#0f141f');
  grad.addColorStop(0.35, '#161e2e');
  grad.addColorStop(0.65, '#121926');
  grad.addColorStop(1, '#0c111b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Layered multi-scale organic marble veining (white quartz + subtle gold mineral)
  for (let i = 0; i < 64; i++) {
    ctx.save();
    ctx.beginPath();
    let x = (i * 113) % size;
    let y = (i * 67) % size;
    ctx.moveTo(x, y);
    for (let s = 0; s < 8; s++) {
      x += Math.cos(i * 0.9 + s * 0.85) * 115;
      y += Math.sin(i * 0.65 + s * 1.15) * 115;
      ctx.lineTo(x, y);
    }
    if (i % 4 === 0) {
      ctx.strokeStyle = 'rgba(218, 182, 82, 0.08)';
      ctx.lineWidth = 1.6;
    } else if (i % 2 === 0) {
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.065)';
      ctx.lineWidth = 2.4;
    } else {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.04)';
      ctx.lineWidth = 1.0;
    }
    ctx.stroke();
    ctx.restore();
  }

  // Subtle natural mineral grain
  for (let i = 0; i < 1600; i++) {
    const px = (i * 397) % size;
    const py = (i * 743) % size;
    ctx.fillStyle = i % 5 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect(px, py, 2, 2);
  }

  // Large-format slab grout lines with brushed brass inlay seams
  const tiles = 4;
  const step = size / tiles;
  for (let i = 0; i <= tiles; i++) {
    const pos = i * step;
    ctx.fillStyle = 'rgba(212, 175, 55, 0.24)';
    ctx.fillRect(pos - 1.5, 0, 3, size);
    ctx.fillRect(0, pos - 1.5, size, 3);
  }

  // Roughness map: polished reflective slab interiors, matte grout joints
  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#1f1f1f';
  rCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 60; i++) {
    rCtx.fillStyle = 'rgba(255,255,255,0.03)';
    rCtx.fillRect((i * 151) % size, (i * 211) % size, 120, 45);
  }
  for (let i = 0; i <= tiles; i++) {
    const pos = i * step;
    rCtx.fillStyle = '#9a9a9a';
    rCtx.fillRect(pos - 3, 0, 6, size);
    rCtx.fillRect(0, pos - 3, size, 6);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(8, 8);
  map.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(8, 8);
  roughnessMap.anisotropy = maxAnisotropy;

  return { map, roughnessMap };
}

function createLabTileFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, size, size);

  const step = 128;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      ctx.fillStyle = ((x + y) / step) % 2 === 0 ? '#dbe4ee' : '#cfdbe8';
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
    }
  }

  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createWoodSlatTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Dark acoustic felt backing between walnut slats
  ctx.fillStyle = '#090b10';
  ctx.fillRect(0, 0, 512, 512);

  const slats = 16;
  const slatW = 512 / slats;
  for (let i = 0; i < slats; i++) {
    const x = i * slatW;
    const g = ctx.createLinearGradient(x, 0, x + slatW * 0.78, 0);
    g.addColorStop(0, '#2e1d12');
    g.addColorStop(0.35, '#593924');
    g.addColorStop(0.7, '#432a1a');
    g.addColorStop(1, '#1a100a');
    ctx.fillStyle = g;
    ctx.fillRect(x + 2, 0, slatW - 7, 512);

    // Subtle wood grain vertical streaks
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.fillRect(x + slatW * 0.3, 0, 1.5, 512);
    ctx.fillStyle = 'rgba(255,220,180,0.06)';
    ctx.fillRect(x + slatW * 0.55, 0, 1.5, 512);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createForenClueWallSignTexture(
  maxAnisotropy: number,
  isDisposed?: () => boolean
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 768;
  const ctx = canvas.getContext('2d')!;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;

  const drawWallSign = (logoImg?: HTMLImageElement) => {
    const bg = ctx.createLinearGradient(0, 0, 2048, 768);
    bg.addColorStop(0, '#060a13');
    bg.addColorStop(0.5, '#0f172a');
    bg.addColorStop(1, '#060a13');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 2048, 768);

    // Subtle backlit cyan aura behind the ForenClue crest
    const aura = ctx.createRadialGradient(1024, 188, 24, 1024, 188, 420);
    aura.addColorStop(0, 'rgba(56, 189, 248, 0.20)');
    aura.addColorStop(0.55, 'rgba(14, 165, 233, 0.08)');
    aura.addColorStop(1, 'rgba(14, 165, 233, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(420, 48, 1208, 260);

    // Brushed gold double architectural border
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 6;
    ctx.strokeRect(24, 24, 2048 - 48, 768 - 48);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.38)';
    ctx.lineWidth = 2;
    ctx.strokeRect(40, 40, 2048 - 80, 768 - 80);

    // Top facility wing header
    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 24px "Inter", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      'FORENCLUE EXECUTIVE HEADQUARTERS • INSTRUMENTATION & DIGITAL FORENSICS WING',
      1024,
      78
    );

    // Flanking architectural gold rules beside the original ForenClue logo
    const leftRule = ctx.createLinearGradient(160, 0, 760, 0);
    leftRule.addColorStop(0, 'rgba(212,175,55,0)');
    leftRule.addColorStop(1, 'rgba(212,175,55,0.85)');
    ctx.fillStyle = leftRule;
    ctx.fillRect(160, 184, 600, 3);

    const rightRule = ctx.createLinearGradient(1288, 0, 1888, 0);
    rightRule.addColorStop(0, 'rgba(212,175,55,0.85)');
    rightRule.addColorStop(1, 'rgba(212,175,55,0)');
    ctx.fillStyle = rightRule;
    ctx.fillRect(1288, 184, 600, 3);

    if (logoImg && logoImg.naturalWidth > 0) {
      const targetH = 216;
      const aspect = logoImg.naturalWidth / logoImg.naturalHeight;
      const targetW = Math.round(targetH * aspect);
      ctx.save();
      ctx.shadowColor = 'rgba(56, 189, 248, 0.35)';
      ctx.shadowBlur = 22;
      ctx.drawImage(logoImg, 1024 - targetW / 2, 102, targetW, targetH);
      ctx.restore();
    } else {
      const titleGrad = ctx.createLinearGradient(620, 110, 1428, 260);
      titleGrad.addColorStop(0, '#ffffff');
      titleGrad.addColorStop(0.55, '#fde68a');
      titleGrad.addColorStop(1, '#38bdf8');
      ctx.fillStyle = titleGrad;
      ctx.font = '900 132px "Inter", "Segoe UI", sans-serif';
      ctx.fillText('FORENCLUE', 1024, 244);
    }

    // Metallic gold divider below logo
    const lineGrad = ctx.createLinearGradient(240, 0, 1808, 0);
    lineGrad.addColorStop(0, 'rgba(212,175,55,0)');
    lineGrad.addColorStop(0.18, 'rgba(212,175,55,0.95)');
    lineGrad.addColorStop(0.82, 'rgba(212,175,55,0.95)');
    lineGrad.addColorStop(1, 'rgba(212,175,55,0)');
    ctx.fillStyle = lineGrad;
    ctx.fillRect(240, 344, 1568, 3);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 30px "Inter", "Segoe UI", sans-serif';
    ctx.fillText('FORENSIC SCIENCE RESEARCH & VIRTUAL LABORATORY FACILITY', 1024, 396);

    // Directory cards for all 5 lab rooms (Optical + Digital Forensics Wing)
    const dirItems = [
      { code: 'LAB 101 • WEST WING', name: 'STEREO MICROSCOPE', color: '#10b981', dir: '← FRONT LEFT DOOR', cyber: false },
      { code: 'LAB 102 • WEST WING', name: 'COMPARISON MICROSCOPE', color: '#f59e0b', dir: '← MID LEFT DOOR', cyber: false },
      { code: 'LAB 103 • EAST WING', name: 'COMPOUND MICROSCOPE', color: '#06b6d4', dir: 'FRONT RIGHT DOOR →', cyber: false },
      { code: 'LAB 104 • EAST WING', name: 'UV-VIS SPECTROPHOTOMETER', color: '#a855f7', dir: 'MID RIGHT DOOR →', cyber: false },
      { code: 'LAB 105 • DIGITAL WING', name: 'DIGITAL FORENSICS LAB', color: '#38bdf8', dir: '← REAR LEFT DOOR', cyber: true },
    ];

    const cardW = 366;
    const cardH = 200;
    const gap = 20;
    const originX = 69;
    const originY = 468;

    dirItems.forEach((item, idx) => {
      const startX = originX + idx * (cardW + gap);
      const startY = originY;

      ctx.fillStyle = item.cyber ? 'rgba(12, 26, 48, 0.96)' : 'rgba(11, 18, 32, 0.96)';
      ctx.fillRect(startX, startY, cardW, cardH);

      ctx.strokeStyle = item.color;
      ctx.lineWidth = item.cyber ? 3.5 : 2.5;
      ctx.strokeRect(startX, startY, cardW, cardH);

      ctx.fillStyle = item.color;
      ctx.fillRect(startX, startY, cardW, 10);

      ctx.textAlign = 'left';
      ctx.font = '800 18px "Inter", sans-serif';
      ctx.fillStyle = item.color;
      ctx.fillText(item.code, startX + 20, startY + 50, cardW - 40);

      ctx.font = '900 22px "Inter", sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(item.name, startX + 20, startY + 104, cardW - 40);

      ctx.font = '700 18px "Inter", sans-serif';
      ctx.fillStyle = item.cyber ? '#bae6fd' : '#94a3b8';
      ctx.fillText(item.dir, startX + 20, startY + 158, cardW - 40);
    });
  };

  drawWallSign();

  if (typeof Image !== 'undefined') {
    const logoImg = new Image();
    logoImg.onload = () => {
      if (isDisposed?.()) return;
      drawWallSign(logoImg);
      tex.needsUpdate = true;
    };
    logoImg.src = '/forenclue-logo.png';
    if (logoImg.complete && logoImg.naturalWidth > 0) {
      drawWallSign(logoImg);
      tex.needsUpdate = true;
    }
  }

  return tex;
}

function createDoorSignTexture(room: LabRoomConfig, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 1024, 512);
  bg.addColorStop(0, '#090f1d');
  bg.addColorStop(0.5, '#131d33');
  bg.addColorStop(1, '#080c17');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 512);

  // Colored top and left edge accent strip
  ctx.fillStyle = room.accentHex;
  ctx.fillRect(0, 0, 1024, 24);
  ctx.fillRect(0, 0, 26, 512);

  // Outer brushed frame
  ctx.strokeStyle = 'rgba(255,255,255,0.24)';
  ctx.lineWidth = 4;
  ctx.strokeRect(16, 16, 1024 - 32, 512 - 32);

  // Room Code Pill
  ctx.fillStyle = room.accentHex;
  ctx.fillRect(58, 56, 232, 60);
  ctx.fillStyle = '#04070e';
  ctx.font = '900 35px "Inter", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(room.roomCode, 58 + 116, 98);

  // Wing & division text
  ctx.textAlign = 'right';
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 26px "Inter", "Segoe UI", sans-serif';
  ctx.fillText(`FORENCLUE ${room.wing.toUpperCase()} WING • ACTIVE`, 968, 96);

  // Main Lab Name (Crystal-clear signage on the door)
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 62px "Inter", "Segoe UI", sans-serif';
  ctx.fillText(room.doorLabel, 58, 222);

  // Subtitle
  ctx.fillStyle = room.accentHex;
  ctx.font = '700 32px "Inter", "Segoe UI", sans-serif';
  ctx.fillText(room.subLabel, 58, 280);

  ctx.fillStyle = 'rgba(148, 163, 184, 0.3)';
  ctx.fillRect(58, 318, 910, 3);

  // Entry Bar
  ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
  ctx.fillRect(58, 354, 910, 106);
  ctx.strokeStyle = room.accentHex;
  ctx.lineWidth = 3;
  ctx.strokeRect(58, 354, 910, 106);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 34px "Inter", "Segoe UI", sans-serif';
  ctx.fillText('WALK UP OR CLICK DOOR TO ENTER ROOM →', 94, 419);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createLabWallMonitorTexture(room: LabRoomConfig, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#060c18';
  ctx.fillRect(0, 0, 512, 320);

  // Subtle diagnostic grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
  ctx.lineWidth = 1;
  for (let x = 0; x < 512; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 320);
    ctx.stroke();
  }
  for (let y = 0; y < 320; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Header bar
  ctx.fillStyle = room.accentHex;
  ctx.fillRect(0, 0, 512, 38);
  ctx.fillStyle = '#050810';
  ctx.font = '800 18px "Inter", sans-serif';
  ctx.fillText(`${room.roomCode} • ${room.doorLabel}`, 14, 25);

  if (room.id === 'spectrophotometer') {
    // Draw Beer-Lambert UV-Vis absorbance spectrum curve
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = 24; x < 488; x += 4) {
      const t = (x - 24) / 464;
      const peak1 = Math.exp(-Math.pow((t - 0.36) / 0.08, 2)) * 165;
      const peak2 = Math.exp(-Math.pow((t - 0.68) / 0.11, 2)) * 115;
      const y = 265 - peak1 - peak2;
      if (x === 24) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  } else if (room.id === 'comparison-microscope') {
    // Split optical field striation match lines
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(256, 52);
    ctx.lineTo(256, 290);
    ctx.stroke();
    for (let y = 78; y < 275; y += 18) {
      ctx.strokeStyle = y % 36 === 0 ? '#fde68a' : 'rgba(245,158,11,0.55)';
      ctx.lineWidth = y % 36 === 0 ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(45, y);
      ctx.lineTo(467, y);
      ctx.stroke();
    }
  } else if (room.id === 'digital-forensics') {
    // DFIR timeline packets + hex/memory block map
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(22, 56, 468, 84);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(22, 56, 468, 84);
    ctx.fillStyle = '#bae6fd';
    ctx.font = '700 15px monospace';
    ctx.fillText('TRACEBASE DFIR • PCAP / $MFT / MEMORY TRIAGE', 36, 86);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('STATUS: SYNTHETIC TRAINING EVIDENCE READY', 36, 118);

    for (let i = 0; i < 16; i++) {
      const barH = 26 + ((i * 29) % 108);
      ctx.fillStyle = i % 4 === 0 ? '#22d3ee' : '#0284c7';
      ctx.fillRect(28 + i * 29, 290 - barH, 18, barH);
    }
  } else {
    // Circular optical microscope eyepiece preview
    ctx.strokeStyle = room.accentHex;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(256, 178, 92, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(164, 178);
    ctx.lineTo(348, 178);
    ctx.moveTo(256, 86);
    ctx.lineTo(256, 270);
    ctx.stroke();

    // Sample contour inside eyepiece
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(256, 178, 48, 24, 0.4, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createReceptionScreenTexture(maxAnisotropy: number, title: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#071120';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 0, 512, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 16px "Inter", sans-serif';
  ctx.fillText(`FORENCLUE OS • ${title}`, 14, 22);

  // Waveform / analytics bars
  for (let i = 0; i < 14; i++) {
    const h = 38 + ((i * 37) % 120);
    ctx.fillStyle = i % 3 === 0 ? '#38bdf8' : '#0ea5e9';
    ctx.fillRect(22 + i * 33, 228 - h, 20, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSunsetSkylineTexture(
  maxAnisotropy: number,
  preset: AtmospherePreset
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  if (preset === 'golden') {
    sky.addColorStop(0, '#0b132b');
    sky.addColorStop(0.26, '#3a144d');
    sky.addColorStop(0.52, '#a82c4b');
    sky.addColorStop(0.76, '#f97316');
    sky.addColorStop(1, '#fde047');
  } else if (preset === 'daylight') {
    sky.addColorStop(0, '#0369a1');
    sky.addColorStop(0.45, '#38bdf8');
    sky.addColorStop(0.85, '#bae6fd');
    sky.addColorStop(1, '#f8fafc');
  } else {
    sky.addColorStop(0, '#020617');
    sky.addColorStop(0.5, '#0f172a');
    sky.addColorStop(0.85, '#1e1b4b');
    sky.addColorStop(1, '#312e81');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 2048, 720);

  // Soft sunlit clouds
  for (let c = 0; c < 18; c++) {
    const cx = (c * 145 + 90) % 2048;
    const cy = 140 + (c % 5) * 78;
    const rw = 240 + (c % 4) * 90;
    const cg = ctx.createRadialGradient(cx, cy, 10, cx, cy, rw);
    if (preset === 'golden') {
      cg.addColorStop(0, 'rgba(253, 186, 116, 0.35)');
      cg.addColorStop(1, 'rgba(253, 186, 116, 0)');
    } else if (preset === 'daylight') {
      cg.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
      cg.addColorStop(1, 'rgba(255, 255, 255, 0)');
    } else {
      cg.addColorStop(0, 'rgba(99, 102, 241, 0.16)');
      cg.addColorStop(1, 'rgba(99, 102, 241, 0)');
    }
    ctx.fillStyle = cg;
    ctx.fillRect(cx - rw, cy - 80, rw * 2, 160);
  }

  // Sun or moon celestial glow
  const orbGrad = ctx.createRadialGradient(1024, 540, 18, 1024, 540, 380);
  if (preset === 'golden') {
    orbGrad.addColorStop(0, 'rgba(255, 251, 235, 1)');
    orbGrad.addColorStop(0.32, 'rgba(251, 146, 60, 0.8)');
    orbGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
  } else if (preset === 'daylight') {
    orbGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    orbGrad.addColorStop(0.35, 'rgba(186, 230, 253, 0.55)');
    orbGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
  } else {
    orbGrad.addColorStop(0, 'rgba(224, 242, 254, 0.95)');
    orbGrad.addColorStop(0.28, 'rgba(56, 189, 248, 0.35)');
    orbGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  }
  ctx.fillStyle = orbGrad;
  ctx.fillRect(520, 160, 1008, 560);

  // Detailed coastal metropolis skyline
  const buildings = [
    { x: 20, w: 120, h: 310 },
    { x: 155, w: 155, h: 440 },
    { x: 325, w: 110, h: 295 },
    { x: 455, w: 175, h: 495 },
    { x: 645, w: 135, h: 380 },
    { x: 800, w: 105, h: 255 },
    { x: 1145, w: 115, h: 270 },
    { x: 1275, w: 160, h: 465 },
    { x: 1450, w: 185, h: 520 },
    { x: 1650, w: 130, h: 350 },
    { x: 1795, w: 150, h: 430 },
    { x: 1960, w: 88, h: 300 },
  ];

  buildings.forEach((b, idx) => {
    const topY = 720 - b.h;
    ctx.fillStyle = preset === 'daylight' ? '#1e293b' : '#080c15';
    ctx.fillRect(b.x, topY, b.w, b.h);

    // Rooftop spire / beacon
    if (idx % 2 === 1) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(b.x + b.w * 0.48, topY - 42, 4, 42);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(b.x + b.w * 0.48 - 2, topY - 46, 8, 6);
    }

    // Lit architectural office windows
    for (let wy = topY + 22; wy < 695; wy += 20) {
      for (let wx = b.x + 12; wx < b.x + b.w - 16; wx += 16) {
        if ((wx + wy + idx * 11) % 3 !== 0) {
          ctx.fillStyle =
            preset === 'daylight'
              ? 'rgba(186, 230, 253, 0.55)'
              : (wx + wy) % 5 === 0
              ? '#38bdf8'
              : '#fde68a';
          ctx.fillRect(wx, wy, 8, 11);
        }
      }
    }
  });

  // Bay water horizon
  const water = ctx.createLinearGradient(0, 720, 0, 1024);
  if (preset === 'daylight') {
    water.addColorStop(0, '#0284c7');
    water.addColorStop(0.5, '#0369a1');
    water.addColorStop(1, '#0c4a6e');
  } else {
    water.addColorStop(0, '#1e1b2e');
    water.addColorStop(0.45, '#0f172a');
    water.addColorStop(1, '#04070f');
  }
  ctx.fillStyle = water;
  ctx.fillRect(0, 720, 2048, 304);

  // Water reflection shimmer
  for (let i = 0; i < 65; i++) {
    const ry = 728 + i * 4.2;
    const rw = 290 - i * 2.5 + Math.sin(i * 1.4) * 44;
    ctx.fillStyle =
      preset === 'golden'
        ? 'rgba(251, 146, 60, 0.38)'
        : preset === 'daylight'
        ? 'rgba(255, 255, 255, 0.35)'
        : 'rgba(56, 189, 248, 0.25)';
    ctx.fillRect(1024 - rw / 2, ry, Math.max(30, rw), 2.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

interface SharedLabAssets {
  metalMat: THREE.MeshStandardMaterial;
  darkMetalMat: THREE.MeshStandardMaterial;
  whiteLabMat: THREE.MeshStandardMaterial;
  labFloorMat: THREE.MeshStandardMaterial;
  ceilingPanelMat: THREE.MeshBasicMaterial;
}

function buildDetailedLabSuiteInterior(
  room: LabRoomConfig,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
  shared: SharedLabAssets,
  disposableTextures: THREE.Texture[]
): THREE.Group {
  const group = new THREE.Group();
  const { metalMat, darkMetalMat, whiteLabMat, labFloorMat, ceilingPanelMat } = shared;

  const accentMat = new THREE.MeshStandardMaterial({
    color: room.accentColor,
    emissive: room.accentColor,
    emissiveIntensity: 0.45,
    metalness: 0.5,
    roughness: 0.22,
  });

  // Cleanroom light-tiled floor inlay inside the lab room (cleanly elevated above atrium floor)
  const labFloor = new THREE.Mesh(new THREE.PlaneGeometry(6.3, 5.9), labFloorMat);
  labFloor.rotation.x = -Math.PI / 2;
  labFloor.position.set(0, 0.016, 0);
  group.add(labFloor);

  // Overhead cleanroom LED ceiling panel
  const labCeilingPanel = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.2), ceilingPanelMat);
  labCeilingPanel.rotation.x = Math.PI / 2;
  labCeilingPanel.position.set(0, 5.06, 0);
  group.add(labCeilingPanel);

  // Heavy anti-vibration granite laboratory bench
  const benchTop = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.12, 1.25), darkMetalMat);
  benchTop.position.set(0, 0.86, 0);
  benchTop.castShadow = !isSoftwareGl;
  group.add(benchTop);

  // Lower laboratory cabinet drawers under the bench (y: 0.02..0.80, cleanly below benchTop)
  const cabinetBody = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.78, 1.0), whiteLabMat);
  cabinetBody.position.set(0, 0.41, -0.05);
  group.add(cabinetBody);

  // Stainless steel cabinet handles
  [-0.6, 0.6].forEach((hx) => {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.04), metalMat);
    handle.position.set(hx, 0.62, 0.475);
    group.add(handle);
  });

  // Ergonomic laboratory stool in front of the workstation
  const stoolBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.05, 16), metalMat);
  stoolBase.position.set(0, 0.045, 0.95);
  group.add(stoolBase);
  const stoolStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.56, 12), metalMat);
  stoolStem.position.set(0, 0.35, 0.95);
  group.add(stoolStem);
  const stoolSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.07, 18), darkMetalMat);
  stoolSeat.position.set(0, 0.65, 0.95);
  group.add(stoolSeat);

  // Wall-mounted forensic diagnostic display behind the bench
  const monitorTex = createLabWallMonitorTexture(room, maxAnisotropy);
  disposableTextures.push(monitorTex);
  const monitorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.32, 0.08), darkMetalMat);
  monitorFrame.position.set(0, 2.35, -2.56);
  group.add(monitorFrame);

  const monitorScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.98, 1.2),
    new THREE.MeshBasicMaterial({ map: monitorTex })
  );
  monitorScreen.position.set(0, 2.35, -2.505);
  group.add(monitorScreen);

  // Stainless steel reagent rack & sample glassware on side of bench
  const sampleTray = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.32), metalMat);
  sampleTray.position.set(-0.92, 0.94, 0.15);
  group.add(sampleTray);
  [-0.1, 0, 0.1].forEach((vx, idx) => {
    const vial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.14, 12),
      idx === 1 ? accentMat : metalMat
    );
    vial.position.set(-0.92 + vx, 1.03, 0.15);
    group.add(vial);
  });

  // Specific high-detail 3D Instrument on the bench
  if (room.id === 'stereo-microscope') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.07, 0.54), whiteLabMat);
    base.position.set(0, 0.955, 0);
    group.add(base);

    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.72, 16), metalMat);
    pillar.position.set(0, 1.32, -0.18);
    group.add(pillar);

    const focusBlock = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.24), darkMetalMat);
    focusBlock.position.set(0, 1.38, -0.08);
    group.add(focusBlock);

    const zoomBody = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.095, 0.28, 22), whiteLabMat);
    zoomBody.position.set(0, 1.36, 0.05);
    group.add(zoomBody);

    const ringLight = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.02, 12, 24), accentMat);
    ringLight.rotation.x = Math.PI / 2;
    ringLight.position.set(0, 1.21, 0.05);
    group.add(ringLight);

    [-0.048, 0.048].forEach((ox) => {
      const ocular = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.2, 14), darkMetalMat);
      ocular.position.set(ox, 1.56, 0.13);
      ocular.rotation.x = 0.55;
      group.add(ocular);
    });
  } else if (room.id === 'comparison-microscope') {
    [-0.42, 0.42].forEach((xOffset) => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.46), darkMetalMat);
      base.position.set(xOffset, 0.955, 0);
      group.add(base);

      const column = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.56, 0.14), whiteLabMat);
      column.position.set(xOffset, 1.24, -0.14);
      group.add(column);

      const stage = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.035, 22), accentMat);
      stage.position.set(xOffset, 1.15, 0.05);
      group.add(stage);

      const objective = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.14, 14), metalMat);
      objective.position.set(xOffset, 1.34, 0.05);
      group.add(objective);
    });

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.11, 0.16), whiteLabMat);
    bridge.position.set(0, 1.52, 0.03);
    group.add(bridge);

    const bridgeAccent = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.028, 0.17), accentMat);
    bridgeAccent.position.set(0, 1.58, 0.03);
    group.add(bridgeAccent);

    [-0.048, 0.048].forEach((ox) => {
      const ocular = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.2, 14), darkMetalMat);
      ocular.position.set(ox, 1.68, 0.13);
      ocular.rotation.x = 0.52;
      group.add(ocular);
    });
  } else if (room.id === 'compound-microscope') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.56), whiteLabMat);
    base.position.set(0, 0.96, 0);
    group.add(base);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.58, 0.18), whiteLabMat);
    arm.position.set(0, 1.26, -0.16);
    group.add(arm);

    const stage = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.035, 0.34), darkMetalMat);
    stage.position.set(0, 1.18, 0.04);
    group.add(stage);

    const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 18), accentMat);
    turret.position.set(0, 1.36, 0.04);
    group.add(turret);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.24), whiteLabMat);
    head.position.set(0, 1.5, -0.02);
    group.add(head);

    [-0.042, 0.042].forEach((ox) => {
      const ocular = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.19, 14), darkMetalMat);
      ocular.position.set(ox, 1.62, 0.11);
      ocular.rotation.x = 0.55;
      group.add(ocular);
    });
  } else if (room.id === 'digital-forensics') {
    // Dual DFIR analyst monitors + forensic acquisition tower + server rack
    [-0.44, 0.36].forEach((mx, idx) => {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.075, 0.22, 16), darkMetalMat);
      stand.position.set(mx, 1.03, -0.14);
      group.add(stand);

      const monitor = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.44, 0.035), darkMetalMat);
      monitor.position.set(mx, 1.32, -0.12);
      monitor.rotation.y = idx === 0 ? 0.16 : -0.16;
      group.add(monitor);

      const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.38), accentMat);
      glow.position.set(mx + (idx === 0 ? 0.004 : -0.004), 1.32, -0.098);
      glow.rotation.y = idx === 0 ? 0.16 : -0.16;
      group.add(glow);
    });

    const keyboard = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.025, 0.18), darkMetalMat);
    keyboard.position.set(-0.04, 0.935, 0.22);
    group.add(keyboard);

    const writeBlocker = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.18), accentMat);
    writeBlocker.position.set(0.92, 0.955, 0.14);
    group.add(writeBlocker);

    // Tall 19-inch Forensic Server & Storage Rack along rear wall
    const rack = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.35, 0.72), darkMetalMat);
    rack.position.set(1.85, 1.19, -2.15);
    group.add(rack);
    for (let b = 0; b < 6; b++) {
      const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.035, 0.03), accentMat);
      ledStrip.position.set(1.85, 0.55 + b * 0.3, -1.78);
      group.add(ledStrip);
    }
  } else {
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.38, 0.66), whiteLabMat);
    chassis.position.set(-0.24, 1.11, 0);
    group.add(chassis);

    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.52), darkMetalMat);
    lid.position.set(-0.08, 1.32, 0.04);
    group.add(lid);

    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.035, 0.025), accentMat);
    strip.position.set(-0.24, 1.24, 0.335);
    group.add(strip);

    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.075, 0.22, 16), darkMetalMat);
    stand.position.set(0.62, 1.03, -0.06);
    group.add(stand);

    const monitor = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.38, 0.035), darkMetalMat);
    monitor.position.set(0.62, 1.28, -0.04);
    monitor.rotation.y = -0.24;
    group.add(monitor);

    const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.32), accentMat);
    glow.position.set(0.614, 1.28, -0.02);
    glow.rotation.y = -0.24;
    group.add(glow);
  }

  return group;
}

function buildExecutiveLoungeCorner(x: number, z: number, facingX: number): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = facingX > 0 ? Math.PI / 2 : -Math.PI / 2;

  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x1e2533,
    roughness: 0.42,
    metalness: 0.12,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    metalness: 0.9,
    roughness: 0.2,
  });
  const smokedGlassMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    transparent: true,
    opacity: 0.72,
    roughness: 0.1,
    metalness: 0.4,
  });

  // Woven area rug
  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 2.3),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.92, metalness: 0.0 })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0, 0.008, 0.35);
  group.add(rug);

  // Luxury low-profile sofa
  const seatBase = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.32, 0.88), leatherMat);
  seatBase.position.set(0, 0.3, -0.35);
  group.add(seatBase);

  const backrest = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.48, 0.2), leatherMat);
  backrest.position.set(0, 0.64, -0.69);
  group.add(backrest);

  [-1.02, 1.02].forEach((ax) => {
    const armrest = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.88), leatherMat);
    armrest.position.set(ax, 0.42, -0.35);
    group.add(armrest);

    const legF = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.015, 0.14, 10), brassMat);
    legF.position.set(ax * 0.92, 0.07, 0.0);
    group.add(legF);

    const legB = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.015, 0.14, 10), brassMat);
    legB.position.set(ax * 0.92, 0.07, -0.7);
    group.add(legB);
  });

  // Smoked-glass executive coffee table
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.05, 0.68), smokedGlassMat);
  tableTop.position.set(0, 0.38, 0.62);
  group.add(tableTop);

  const tableFrame = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.03, 0.72), brassMat);
  tableFrame.position.set(0, 0.34, 0.62);
  group.add(tableFrame);

  [
    [-0.58, 0.17, 0.34],
    [0.58, 0.17, 0.34],
    [-0.58, 0.17, 0.9],
    [0.58, 0.17, 0.9],
  ].forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.34, 0.035), brassMat);
    leg.position.set(lx, ly, lz);
    group.add(leg);
  });

  return group;
}

interface DoorInstance {
  config: LabRoomConfig;
  pivot: THREE.Group;
  currentAngle: number;
  targetAngle: number;
}

function createGalleryHeaderBannerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 2048, 0);
  bg.addColorStop(0, '#070b14');
  bg.addColorStop(0.5, '#111827');
  bg.addColorStop(1, '#070b14');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 2048, 256);

  // Brushed champagne-gold top & bottom borders
  ctx.fillStyle = '#d4af37';
  ctx.fillRect(0, 0, 2048, 8);
  ctx.fillRect(0, 248, 2048, 8);

  ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, 2012, 220);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde68a';
  ctx.font = '900 78px "Inter", "Segoe UI", sans-serif';
  ctx.fillText('PIONEERS OF FORENSIC SCIENCE', 1024, 126);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 32px "Inter", "Segoe UI", sans-serif';
  ctx.fillText(
    'FOUNDATIONAL DISCOVERIES & SCIENTIFIC LEGACY  •  FORENCLUE HEADQUARTERS GALLERY',
    1024,
    194
  );

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createPioneerPlaqueTexture(
  pioneer: ForensicPioneer,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 420;
  const ctx = canvas.getContext('2d')!;

  // Engraved dark obsidian museum plate
  const bg = ctx.createLinearGradient(0, 0, 1024, 420);
  bg.addColorStop(0, '#080c15');
  bg.addColorStop(0.5, '#101829');
  bg.addColorStop(1, '#070b13');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 420);

  // Subtle gold metallic inner border
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 5;
  ctx.strokeRect(12, 12, 1000, 396);

  // Top gold accent rule
  ctx.fillStyle = '#d4af37';
  ctx.fillRect(42, 42, 940, 4);

  // Discipline category label
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fbbf24';
  ctx.font = '800 26px "Inter", "Segoe UI", sans-serif';
  ctx.fillText(pioneer.title, 512, 94);

  // Scientist full name
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 58px "Inter", "Segoe UI", sans-serif';
  ctx.fillText(pioneer.name, 512, 166);

  // Lifespan years
  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 28px "Inter", "Segoe UI", sans-serif';
  ctx.fillText(pioneer.years, 512, 212);

  // Divider
  ctx.fillStyle = 'rgba(212, 175, 55, 0.4)';
  ctx.fillRect(160, 238, 704, 2);

  // Primary forensic work
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '800 33px "Inter", "Segoe UI", sans-serif';
  ctx.fillText(pioneer.landmarkWork, 512, 294);

  // Secondary detail
  ctx.fillStyle = '#38bdf8';
  ctx.font = '600 26px "Inter", "Segoe UI", sans-serif';
  ctx.fillText(pioneer.secondaryLine, 512, 342);

  // Click hint
  ctx.fillStyle = 'rgba(212, 175, 55, 0.72)';
  ctx.font = '700 20px "Inter", "Segoe UI", sans-serif';
  ctx.fillText('CLICK FRAME TO VIEW FORENSIC WORKS', 512, 386);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export const ForenClueOffice3D: React.FC<ForenClueOffice3DProps> = ({
  fullViewport = true,
  onSwitchToDirectory,
}) => {
  const navigate = useNavigate();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasMountRef = useRef<HTMLDivElement | null>(null);

  const [nearestRoom, setNearestRoom] = useState<LabRoomConfig | null>(null);
  const [hoveredRoom, setHoveredRoom] = useState<LabRoomConfig | null>(null);
  const [hoveredPioneer, setHoveredPioneer] = useState<ForensicPioneer | null>(null);
  const [selectedPioneer, setSelectedPioneer] = useState<ForensicPioneer | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [mobileRoomsOpen, setMobileRoomsOpen] = useState(false);
  const [mobileWalkPadOpen, setMobileWalkPadOpen] = useState(false);
  const [isBrowserFullscreen, setIsBrowserFullscreen] = useState(false);
  const [atmosphere, setAtmosphere] = useState<AtmospherePreset>('golden');
  const [contextLost, setContextLost] = useState(false);

  // Mutable camera & locomotion state shared with Three.js tick loop
  const navStateRef = useRef({
    pos: new THREE.Vector3(0, 1.72, 7.6),
    targetPos: new THREE.Vector3(0, 1.72, 4.4) as THREE.Vector3 | null, // Smooth cinematic entrance glide
    targetLookAt: new THREE.Vector3(0, 2.25, -19.8) as THREE.Vector3 | null,
    yaw: 0,
    pitch: -0.01,
    targetYaw: 0,
    targetPitch: -0.01,
    keys: {
      forward: false,
      backward: false,
      left: false,
      right: false,
      sprint: false,
    },
    isDragging: false,
    dragPointerId: null as number | null,
    dragStartX: 0,
    dragStartY: 0,
    pointerMovedDistance: 0,
    walkBobPhase: 0,
    nearestRoomId: null as string | null,
    enteredRoute: false,
  });

  const sceneAtmosphereRef = useRef<{
    sunLight?: THREE.DirectionalLight;
    hemiLight?: THREE.HemisphereLight;
    renderer?: THREE.WebGLRenderer;
    skylineMesh?: THREE.Mesh;
    sunShafts?: THREE.Mesh[];
    maxAnisotropy?: number;
    scene?: THREE.Scene;
  }>({});

  const teleportToWaypoint = useCallback(
    (pos: [number, number, number], lookAt: [number, number, number]) => {
      const state = navStateRef.current;
      state.targetPos = new THREE.Vector3(pos[0], pos[1], pos[2]);
      state.targetLookAt = new THREE.Vector3(lookAt[0], lookAt[1], lookAt[2]);
      const dx = lookAt[0] - pos[0];
      const dz = lookAt[2] - pos[2];
      state.targetYaw = Math.atan2(-dx, -dz);
      state.targetPitch = -0.03;
    },
    []
  );

  const teleportToRoomDoor = useCallback(
    (room: LabRoomConfig) => {
      teleportToWaypoint(room.standPosition, room.lookAtPosition);
    },
    [teleportToWaypoint]
  );

  const teleportToReception = useCallback(() => {
    teleportToWaypoint([0, 1.72, 4.4], [0, 2.25, -19.8]);
  }, [teleportToWaypoint]);

  const teleportToPioneersWall = useCallback(() => {
    teleportToWaypoint([0, 1.72, 3.2], [0, 2.35, 9.4]);
  }, [teleportToWaypoint]);

  const toggleBrowserFullscreen = useCallback(() => {
    if (!wrapperRef.current) return;
    if (!document.fullscreenElement) {
      wrapperRef.current.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsBrowserFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Lock page background scrolling while in full-viewport 3D mode
  useEffect(() => {
    if (!fullViewport) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [fullViewport]);

  // Apply atmosphere lighting & skyline texture updates dynamically
  useEffect(() => {
    const { sunLight, hemiLight, renderer, skylineMesh, sunShafts, maxAnisotropy, scene } =
      sceneAtmosphereRef.current;
    if (!sunLight || !hemiLight || !renderer || !skylineMesh || !scene) return;

    const newSkyTex = createSunsetSkylineTexture(maxAnisotropy || 4, atmosphere);
    const mat = skylineMesh.material as THREE.MeshBasicMaterial;
    if (mat.map) mat.map.dispose();
    mat.map = newSkyTex;
    mat.needsUpdate = true;

    if (atmosphere === 'golden') {
      sunLight.color.setHex(0xffb46b);
      sunLight.intensity = 3.4;
      hemiLight.color.setHex(0xfff1e0);
      hemiLight.groundColor.setHex(0x1e293b);
      hemiLight.intensity = 1.2;
      renderer.toneMappingExposure = 1.18;
      scene.fog = new THREE.FogExp2(0x0c111d, 0.015);
      sunShafts?.forEach((s) => {
        s.visible = true;
        (s.material as THREE.MeshBasicMaterial).color.setHex(0xffb46b);
        (s.material as THREE.MeshBasicMaterial).opacity = 0.07;
      });
    } else if (atmosphere === 'daylight') {
      sunLight.color.setHex(0xf0f9ff);
      sunLight.intensity = 3.0;
      hemiLight.color.setHex(0xffffff);
      hemiLight.groundColor.setHex(0x1e293b);
      hemiLight.intensity = 1.45;
      renderer.toneMappingExposure = 1.26;
      scene.fog = new THREE.FogExp2(0x0f172a, 0.012);
      sunShafts?.forEach((s) => {
        s.visible = true;
        (s.material as THREE.MeshBasicMaterial).color.setHex(0xe0f2fe);
        (s.material as THREE.MeshBasicMaterial).opacity = 0.055;
      });
    } else {
      sunLight.color.setHex(0x60a5fa);
      sunLight.intensity = 1.75;
      hemiLight.color.setHex(0xcbd5e1);
      hemiLight.groundColor.setHex(0x090d16);
      hemiLight.intensity = 0.95;
      renderer.toneMappingExposure = 1.15;
      scene.fog = new THREE.FogExp2(0x060a14, 0.018);
      sunShafts?.forEach((s) => {
        s.visible = false;
      });
    }
  }, [atmosphere]);

  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const width = mountEl.clientWidth || window.innerWidth;
    const height = mountEl.clientHeight || window.innerHeight;

    // Software WebGL detection guard (SwiftShader / llvmpipe) — immediately release probe context
    const probeCanvas = document.createElement('canvas');
    const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    const debugInfo = probeGl?.getExtension('WEBGL_debug_renderer_info');
    const rendererInfoStr = debugInfo
      ? String(probeGl?.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '')
      : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|Software/i.test(rendererInfoStr);
    probeGl?.getExtension('WEBGL_lose_context')?.loseContext();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      stencil: false,
    });
    renderer.setSize(width, height);
    // Cap DPR to 1.5 on Retina screens to keep edges sharp while cutting GPU fill-rate load ~50%
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    mountEl.innerHTML = '';
    mountEl.appendChild(renderer.domElement);

    const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070b14);
    scene.fog = new THREE.FogExp2(0x0c111d, 0.015);

    // Physical IBL Reflections via RoomEnvironment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    let disposed = false;

    // Tighter near/far frustum (0.25..92) boosts depth-buffer precision to prevent distant z-fighting
    const camera = new THREE.PerspectiveCamera(62, width / height, 0.25, 92);
    camera.rotation.order = 'YXZ';
    camera.position.copy(navStateRef.current.pos);

    // --- OPTIMIZED LIGHTING ARCHITECTURE (4 lightweight lights + IBL for zero GPU stalls) ---
    const hemiLight = new THREE.HemisphereLight(0xfff1e0, 0x1e293b, 1.35);
    hemiLight.position.set(0, 12, 0);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffb46b, 3.2);
    sunLight.position.set(8, 13, -26);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 58;
      const d = 22;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      sunLight.shadow.bias = -0.0006;
    }
    scene.add(sunLight);

    // Central atrium warm-white overhead fill + cool Digital Forensics Wing fill
    const ceilingLightZPositions = [4.2, -1.6, -8.4, -15.2];
    const atriumFillLight = new THREE.PointLight(0xf8fafc, 3.2, 34, 1.1);
    atriumFillLight.position.set(0, 4.6, -6.5);
    scene.add(atriumFillLight);

    const cyberWingFillLight = new THREE.PointLight(0xe0f2fe, 2.6, 20, 1.1);
    cyberWingFillLight.position.set(0, 4.5, -15.6);
    scene.add(cyberWingFillLight);

    // Track EVERY texture created during setup so unmount frees 100% of GPU VRAM
    const disposableTextures: THREE.Texture[] = [];

    // --- PROCEDURAL HIGH-RES TEXTURES ---
    const { map: floorMap, roughnessMap: floorRoughMap } = createMarbleFloorTextures(maxAnisotropy);
    const woodSlatTex = createWoodSlatTexture(maxAnisotropy);
    const forenClueSignTex = createForenClueWallSignTexture(maxAnisotropy, () => disposed);
    const skylineTex = createSunsetSkylineTexture(maxAnisotropy, 'golden');
    const screenTexLeft = createReceptionScreenTexture(maxAnisotropy, 'LAB TELEMETRY');
    const screenTexRight = createReceptionScreenTexture(maxAnisotropy, 'ACCESS CONTROL');
    const sharedLabFloorTex = createLabTileFloorTexture(maxAnisotropy);
    disposableTextures.push(
      floorMap,
      floorRoughMap,
      woodSlatTex,
      forenClueSignTex,
      skylineTex,
      screenTexLeft,
      screenTexRight,
      sharedLabFloorTex
    );

    // --- PBR MATERIALS ---
    const floorMaterial = isSoftwareGl
      ? new THREE.MeshStandardMaterial({
          map: floorMap,
          roughnessMap: floorRoughMap,
          roughness: 0.18,
          metalness: 0.16,
        })
      : new THREE.MeshPhysicalMaterial({
          map: floorMap,
          roughnessMap: floorRoughMap,
          roughness: 0.14,
          metalness: 0.1,
          clearcoat: 0.92,
          clearcoatRoughness: 0.1,
          reflectivity: 0.95,
        });

    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.4,
      metalness: 0.2,
    });

    const woodWallMat = new THREE.MeshStandardMaterial({
      map: woodSlatTex,
      roughness: 0.36,
      metalness: 0.1,
    });

    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.94,
      roughness: 0.16,
    });

    const darkFrameMat = new THREE.MeshStandardMaterial({
      color: 0x0a0e18,
      metalness: 0.85,
      roughness: 0.22,
    });

    const glassMat = isSoftwareGl
      ? new THREE.MeshStandardMaterial({
          color: 0xbae6fd,
          transparent: true,
          opacity: 0.22,
          roughness: 0.08,
          metalness: 0.2,
        })
      : new THREE.MeshPhysicalMaterial({
          color: 0xe0f2fe,
          transparent: true,
          opacity: 0.22,
          roughness: 0.06,
          metalness: 0.08,
          reflectivity: 0.96,
          clearcoat: 1.0,
        });

    // --- ARCHITECTURAL SHELL ---
    // 1. Main Polished Marble Atrium Floor
    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(34, 38), floorMaterial);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(0, 0, -5.5);
    floorMesh.receiveShadow = !isSoftwareGl;
    scene.add(floorMesh);

    // Central illuminated brass floor spine leading from Entrance through Lab Wing to Reception
    const centralGuideStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(0.16, 22.4),
      new THREE.MeshBasicMaterial({ color: 0xd4af37 })
    );
    centralGuideStrip.rotation.x = -Math.PI / 2;
    centralGuideStrip.position.set(0, 0.02, -4.0);
    scene.add(centralGuideStrip);

    // 2. Coffered Ceiling with Structural Baffles & Linear LED Coves (cleanly stepped below y = 5.26)
    const ceilingMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 38),
      new THREE.MeshStandardMaterial({ color: 0x090e1a, roughness: 0.58, metalness: 0.2 })
    );
    ceilingMesh.rotation.x = Math.PI / 2;
    ceilingMesh.position.set(0, 5.26, -5.5);
    scene.add(ceilingMesh);

    // Architectural brass transverse ceiling ribs (span strictly between West & East corridor walls)
    [-18.3, -11.8, -5.0, 1.5, 7.2].forEach((beamZ) => {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(13.28, 0.2, 0.24), darkFrameMat);
      beam.position.set(0, 5.15, beamZ);
      scene.add(beam);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(13.28, 0.04, 0.28), goldTrimMat);
      trim.position.set(0, 5.03, beamZ);
      scene.add(trim);
    });

    // Continuous linear warm-white LED ceiling coves along West & East corridor edges
    [-6.32, 6.32].forEach((coveX) => {
      const coveStrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.05, 29.0),
        new THREE.MeshBasicMaterial({ color: 0xfde68a })
      );
      coveStrip.position.set(coveX, 5.16, -5.4);
      scene.add(coveStrip);
    });

    ceilingLightZPositions.forEach((zPos) => {
      const fixtureFrame = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.12, 1.75), darkFrameMat);
      fixtureFrame.position.set(0, 5.18, zPos);
      scene.add(fixtureFrame);

      const goldRim = new THREE.Mesh(new THREE.BoxGeometry(5.68, 0.04, 1.82), goldTrimMat);
      goldRim.position.set(0, 5.1, zPos);
      scene.add(goldRim);

      const diffuserPanel = new THREE.Mesh(
        new THREE.PlaneGeometry(5.2, 1.5),
        new THREE.MeshBasicMaterial({ color: 0xf8fafc })
      );
      diffuserPanel.rotation.x = Math.PI / 2;
      diffuserPanel.position.set(0, 5.075, zPos);
      scene.add(diffuserPanel);
    });

    // 3. Panoramic Sunset Metropolis Skyline Backdrop & Mullioned Curtain-Wall Glass
    const skylinePlane = new THREE.Mesh(
      new THREE.PlaneGeometry(38, 15.5),
      new THREE.MeshBasicMaterial({ map: skylineTex })
    );
    skylinePlane.position.set(0, 4.4, -25.3);
    scene.add(skylinePlane);

    // Subtle volumetric golden sun-shaft beams streaming from the panoramic sunset windows
    const sunShafts: THREE.Mesh[] = [];
    const shaftMat = new THREE.MeshBasicMaterial({
      color: 0xffb46b,
      transparent: true,
      opacity: 0.07,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    [-7.8, 7.8].forEach((sx) => {
      const shaft = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 9.5), shaftMat);
      shaft.position.set(sx * 0.68, 2.3, -16.6);
      shaft.rotation.x = 0.62;
      shaft.rotation.y = sx < 0 ? 0.32 : -0.32;
      scene.add(shaft);
      sunShafts.push(shaft);
    });

    sceneAtmosphereRef.current = {
      sunLight,
      hemiLight,
      renderer,
      skylineMesh: skylinePlane,
      sunShafts,
      maxAnisotropy,
      scene,
    };

    // North Executive Monument Wall + Flanking Mullioned Panoramic Curtain Walls
    const centerMonumentWall = new THREE.Mesh(new THREE.BoxGeometry(10.8, 5.25, 0.45), woodWallMat);
    centerMonumentWall.position.set(0, 2.625, -20.3);
    centerMonumentWall.receiveShadow = !isSoftwareGl;
    scene.add(centerMonumentWall);

    [-5.45, 5.45].forEach((xCol) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 5.25, 0.58), goldTrimMat);
      col.position.set(xCol, 2.625, -20.28);
      scene.add(col);
    });

    [-9.5, 9.5].forEach((winX) => {
      const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 5.0), glassMat);
      winGlass.position.set(winX, 2.6, -20.3);
      scene.add(winGlass);

      // Curtain wall aluminum mullions
      [-2.0, 0, 2.0].forEach((mOffset) => {
        const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.1, 5.25, 0.14), darkFrameMat);
        mullion.position.set(winX + mOffset, 2.625, -20.26);
        scene.add(mullion);
      });
    });

    // Backlit FORENCLUE Headquarters Wall Emblem & Lab Directory (elevated cleanly above reception monitors)
    const signBackingGlow = new THREE.Mesh(
      new THREE.BoxGeometry(9.65, 3.48, 0.08),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    signBackingGlow.position.set(0, 3.2, -20.03);
    scene.add(signBackingGlow);

    const forenClueSignBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(9.5, 3.34),
      new THREE.MeshBasicMaterial({ map: forenClueSignTex })
    );
    forenClueSignBoard.position.set(0, 3.2, -19.98);
    scene.add(forenClueSignBoard);

    // South Entrance Wall — Hall of Forensic Science Pioneers Gallery
    const southWall = new THREE.Mesh(new THREE.BoxGeometry(28, 5.25, 0.4), woodWallMat);
    southWall.position.set(0, 2.625, 9.6);
    scene.add(southWall);

    // Warm gallery picture-wash light illuminating the Pioneers Wall
    const galleryWashLight = new THREE.PointLight(0xffe8c2, 2.8, 18);
    galleryWashLight.position.set(0, 4.3, 6.8);
    scene.add(galleryWashLight);

    // Architectural Header Plaque above the 5 South Wall Portraits
    const galleryHeaderTex = createGalleryHeaderBannerTexture(maxAnisotropy);
    const galleryHeaderBacking = new THREE.Mesh(
      new THREE.BoxGeometry(8.8, 0.86, 0.08),
      darkFrameMat
    );
    galleryHeaderBacking.position.set(0, 4.28, 9.35);
    scene.add(galleryHeaderBacking);

    const galleryHeaderPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(8.64, 0.78),
      new THREE.MeshBasicMaterial({ map: galleryHeaderTex })
    );
    galleryHeaderPlane.position.set(0, 4.28, 9.3);
    galleryHeaderPlane.rotation.y = Math.PI;
    scene.add(galleryHeaderPlane);

    // Build all 7 Illuminated Museum Portrait Frames (5 on South Wall + 2 on flanking lounge walls)
    const textureLoader = new THREE.TextureLoader();
    disposableTextures.push(galleryHeaderTex);
    const pioneerInteractables: THREE.Object3D[] = [];

    const frameOuterMat = new THREE.MeshStandardMaterial({
      color: 0x0b0f18,
      metalness: 0.72,
      roughness: 0.28,
    });
    const frameMatteBoardMat = new THREE.MeshStandardMaterial({
      color: 0x161d2c,
      roughness: 0.62,
      metalness: 0.1,
    });
    const pictureLightGlowMat = new THREE.MeshBasicMaterial({ color: 0xffefc9 });

    FORENSIC_PIONEERS.forEach((pioneer) => {
      const frameGroup = new THREE.Group();
      frameGroup.position.set(pioneer.position[0], pioneer.position[1], pioneer.position[2]);
      frameGroup.rotation.y = pioneer.rotationY;

      // Strictly stepped non-overlapping frame layers along +Z (zero z-fighting)
      // 1. Outer obsidian shadowbox (z: -0.04 .. +0.04)
      const outerBox = new THREE.Mesh(new THREE.BoxGeometry(1.94, 2.66, 0.08), frameOuterMat);
      outerBox.castShadow = !isSoftwareGl;
      frameGroup.add(outerBox);

      // 2. Beveled brushed gold inner border (z: +0.04 .. +0.06)
      const goldInnerTrim = new THREE.Mesh(new THREE.BoxGeometry(1.82, 2.54, 0.02), goldTrimMat);
      goldInnerTrim.position.z = 0.05;
      frameGroup.add(goldInnerTrim);

      // 3. Archival matte passe-partout backing (z: +0.06 .. +0.08)
      const matteBoard = new THREE.Mesh(new THREE.BoxGeometry(1.74, 2.46, 0.02), frameMatteBoardMat);
      matteBoard.position.z = 0.07;
      frameGroup.add(matteBoard);

      // 4. Portrait gold bezel (z: +0.08 .. +0.096)
      const portraitTex = textureLoader.load(pioneer.portraitSrc);
      portraitTex.colorSpace = THREE.SRGBColorSpace;
      portraitTex.anisotropy = maxAnisotropy;
      disposableTextures.push(portraitTex);

      const portraitGoldRim = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.66, 0.016), goldTrimMat);
      portraitGoldRim.position.set(0, 0.32, 0.088);
      frameGroup.add(portraitGoldRim);

      // 5. High-res studio portrait cleanly proud at z = +0.105
      const portraitPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(1.3, 1.6),
        new THREE.MeshBasicMaterial({ map: portraitTex })
      );
      portraitPlane.position.set(0, 0.32, 0.105);
      portraitPlane.userData = { pioneerId: pioneer.id };
      portraitPlane.layers.enable(1);
      frameGroup.add(portraitPlane);
      pioneerInteractables.push(portraitPlane);

      // 6. Engraved forensic contribution plaque cleanly proud at z = +0.105
      const plaqueTex = createPioneerPlaqueTexture(pioneer, maxAnisotropy);
      disposableTextures.push(plaqueTex);

      const plaquePlane = new THREE.Mesh(
        new THREE.PlaneGeometry(1.56, 0.64),
        new THREE.MeshBasicMaterial({ map: plaqueTex })
      );
      plaquePlane.position.set(0, -0.84, 0.105);
      plaquePlane.userData = { pioneerId: pioneer.id };
      plaquePlane.layers.enable(1);
      frameGroup.add(plaquePlane);
      pioneerInteractables.push(plaquePlane);

      // Cantilevered brushed-brass museum picture light bar mounted above each frame
      const lightHood = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.12), goldTrimMat);
      lightHood.position.set(0, 1.46, 0.24);
      frameGroup.add(lightHood);

      const lightDiffuser = new THREE.Mesh(
        new THREE.PlaneGeometry(0.88, 0.07),
        pictureLightGlowMat
      );
      lightDiffuser.rotation.x = Math.PI / 2;
      lightDiffuser.position.set(0, 1.425, 0.24);
      frameGroup.add(lightDiffuser);

      [-0.32, 0.32].forEach((armX) => {
        const supportArm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.22), goldTrimMat);
        supportArm.position.set(armX, 1.46, 0.11);
        frameGroup.add(supportArm);
      });

      scene.add(frameGroup);
    });

    // --- GRAND RECEPTION DESK (strictly stacked non-overlapping Y segments) ---
    const receptionGroup = new THREE.Group();
    receptionGroup.position.set(0, 0, -16.8);

    // 1. Gold plinth base (y: 0.00 .. 0.14)
    const deskGoldPlinth = new THREE.Mesh(new THREE.BoxGeometry(5.72, 0.14, 1.34), goldTrimMat);
    deskGoldPlinth.position.set(0, 0.07, 0.0);
    receptionGroup.add(deskGoldPlinth);

    // 2. Main obsidian body (y: 0.14 .. 1.02)
    const deskBody = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.88, 1.28),
      new THREE.MeshStandardMaterial({ color: 0x0d1424, roughness: 0.22, metalness: 0.45 })
    );
    deskBody.position.set(0, 0.58, 0);
    deskBody.castShadow = !isSoftwareGl;
    receptionGroup.add(deskBody);

    // 3. Proud brushed-gold front accent panel (z: 0.65 .. 0.69, cleanly outside deskBody front at 0.64)
    const deskFrontSlats = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.68, 0.04), goldTrimMat);
    deskFrontSlats.position.set(0, 0.58, 0.67);
    receptionGroup.add(deskFrontSlats);

    // 4. Recessed cyan LED under-counter light strip (y: 1.02 .. 1.06)
    const deskLedStrip = new THREE.Mesh(
      new THREE.BoxGeometry(5.74, 0.04, 1.36),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    deskLedStrip.position.set(0, 1.04, 0.02);
    receptionGroup.add(deskLedStrip);

    // 5. White quartz counter top (y: 1.06 .. 1.18)
    const deskCounterTop = new THREE.Mesh(
      new THREE.BoxGeometry(5.88, 0.12, 1.48),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.14, metalness: 0.18 })
    );
    deskCounterTop.position.set(0, 1.12, 0.04);
    receptionGroup.add(deskCounterTop);

    // Dual executive curved monitors with forensic telemetry UI
    [-1.4, 1.4].forEach((mx, idx) => {
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.09, 0.26, 16), darkFrameMat);
      stand.position.set(mx, 1.3, -0.1);
      receptionGroup.add(stand);

      const monitor = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.48, 0.04), darkFrameMat);
      monitor.position.set(mx, 1.54, -0.08);
      monitor.rotation.y = idx === 0 ? 0.14 : -0.14;
      receptionGroup.add(monitor);

      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.86, 0.42),
        new THREE.MeshBasicMaterial({ map: idx === 0 ? screenTexLeft : screenTexRight })
      );
      screen.position.set(mx + (idx === 0 ? 0.004 : -0.004), 1.54, -0.056);
      screen.rotation.y = idx === 0 ? 0.14 : -0.14;
      receptionGroup.add(screen);
    });

    scene.add(receptionGroup);

    // --- CENTRAL HOLOGRAPHIC DNA VITRINE CENTERPIECE (at z = -4.9) ---
    const dnaDisplayGroup = new THREE.Group();
    dnaDisplayGroup.position.set(0, 0, -4.9);

    const plinthBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.08, 0.88, 32),
      new THREE.MeshStandardMaterial({ color: 0x0d1424, roughness: 0.2, metalness: 0.55 })
    );
    plinthBase.position.y = 0.44;
    plinthBase.castShadow = !isSoftwareGl;
    dnaDisplayGroup.add(plinthBase);

    const plinthGoldRingTop = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.035, 14, 40), goldTrimMat);
    plinthGoldRingTop.rotation.x = Math.PI / 2;
    plinthGoldRingTop.position.y = 0.88;
    dnaDisplayGroup.add(plinthGoldRingTop);

    const plinthGlowRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.86, 0.025, 12, 36),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    plinthGlowRing.rotation.x = Math.PI / 2;
    plinthGlowRing.position.y = 0.9;
    dnaDisplayGroup.add(plinthGlowRing);

    // Glass vitrine cylinder enclosing the rotating DNA helix
    const vitrineGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.76, 0.76, 1.85, 32, 1, true),
      glassMat
    );
    vitrineGlass.position.y = 1.82;
    dnaDisplayGroup.add(vitrineGlass);

    const vitrineCap = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.06, 32), goldTrimMat);
    vitrineCap.position.y = 2.75;
    dnaDisplayGroup.add(vitrineCap);

    // Rotating 3D ForenClue DNA Double Helix Sculpture
    const dnaHelixGroup = new THREE.Group();
    dnaHelixGroup.position.y = 1.8;
    const cyanNodeMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.6,
      metalness: 0.6,
      roughness: 0.2,
    });
    const sphereGeo = new THREE.SphereGeometry(0.055, 12, 12);
    const rungGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.56, 8);
    rungGeo.rotateZ(Math.PI / 2);

    for (let i = 0; i < 14; i++) {
      const y = -0.68 + i * 0.105;
      const angle = i * 0.52;
      const r = 0.28;

      const nodeA = new THREE.Mesh(sphereGeo, cyanNodeMat);
      nodeA.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r);
      dnaHelixGroup.add(nodeA);

      const nodeB = new THREE.Mesh(sphereGeo, goldTrimMat);
      nodeB.position.set(-Math.cos(angle) * r, y, -Math.sin(angle) * r);
      dnaHelixGroup.add(nodeB);

      const rung = new THREE.Mesh(rungGeo, i % 2 === 0 ? cyanNodeMat : goldTrimMat);
      rung.position.set(0, y, 0);
      rung.rotation.y = -angle;
      dnaHelixGroup.add(rung);
    }
    dnaDisplayGroup.add(dnaHelixGroup);
    scene.add(dnaDisplayGroup);

    // --- EXECUTIVE WAITING LOUNGES & ARCHITECTURAL PLANTERS ---
    scene.add(buildExecutiveLoungeCorner(-4.8, 5.4, 1));
    scene.add(buildExecutiveLoungeCorner(4.8, 5.4, -1));

    const planterPositions: [number, number][] = [
      [-5.3, 2.3],
      [5.3, 2.3],
      [-5.3, -18.4],
      [5.3, -18.4],
    ];
    const foliageMat = new THREE.MeshStandardMaterial({
      color: 0x166534,
      roughness: 0.45,
      metalness: 0.05,
    });
    planterPositions.forEach(([px, pz]) => {
      const planterGroup = new THREE.Group();
      planterGroup.position.set(px, 0, pz);

      const pot = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.95), darkFrameMat);
      pot.position.y = 0.36;
      planterGroup.add(pot);

      const potRim = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.06, 1.02), goldTrimMat);
      potRim.position.y = 0.73;
      planterGroup.add(potRim);

      for (let f = 0; f < 9; f++) {
        const angle = (f / 9) * Math.PI * 2;
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.13, 1.25, 0.025), foliageMat);
        leaf.position.set(Math.cos(angle) * 0.2, 1.24, Math.sin(angle) * 0.2);
        leaf.rotation.z = Math.cos(angle) * 0.42;
        leaf.rotation.x = Math.sin(angle) * 0.42;
        planterGroup.add(leaf);
      }
      scene.add(planterGroup);
    });

    // --- 5 LAB SUITES (OPTICAL + DIGITAL FORENSICS WING), GLASS WALLS, LABELED DOORS & 3D INSTRUMENTS ---
    const doorInstances: DoorInstance[] = [];
    const interactableMeshes: THREE.Object3D[] = [];

    const westOuterWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.25, 35.6), wallMat);
    westOuterWall.position.set(-13.8, 2.625, -5.8);
    scene.add(westOuterWall);

    const eastOuterWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.25, 35.6), wallMat);
    eastOuterWall.position.set(13.8, 2.625, -5.8);
    scene.add(eastOuterWall);

    // Shared materials across all 5 lab interiors (eliminates duplicate shader compilations)
    const sharedLabAssets: SharedLabAssets = {
      metalMat: new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        metalness: 0.88,
        roughness: 0.2,
      }),
      darkMetalMat: new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        metalness: 0.8,
        roughness: 0.26,
      }),
      whiteLabMat: new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        metalness: 0.15,
        roughness: 0.32,
      }),
      labFloorMat: new THREE.MeshStandardMaterial({
        map: sharedLabFloorTex,
        roughness: 0.28,
        metalness: 0.1,
      }),
      ceilingPanelMat: new THREE.MeshBasicMaterial({ color: 0xf8fafc }),
    };

    const sharedDoorPanelMat = new THREE.MeshStandardMaterial({
      color: 0x151e30,
      metalness: 0.62,
      roughness: 0.22,
    });

    // Side corridor walnut cladding — strictly non-overlapping spans between South wall, Lab rooms, and North facade
    [-6.8, 6.8].forEach((wallX) => {
      // Front corridor wall (z: +1.54 .. +9.38)
      const frontCorridorWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 5.25, 7.84), woodWallMat);
      frontCorridorWall.position.set(wallX, 2.625, 5.46);
      scene.add(frontCorridorWall);

      // Mid pier strictly between Lab 101/103 (-4.72) and Lab 102/104 (-5.28)
      const midCorridorPier = new THREE.Mesh(new THREE.BoxGeometry(0.28, 5.25, 0.54), woodWallMat);
      midCorridorPier.position.set(wallX, 2.625, -5.0);
      scene.add(midCorridorPier);

      // Cyber wing pier strictly between Lab 102/104 (-11.52) and rear section (-12.08)
      const cyberWingPier = new THREE.Mesh(new THREE.BoxGeometry(0.28, 5.25, 0.54), woodWallMat);
      cyberWingPier.position.set(wallX, 2.625, -11.8);
      scene.add(cyberWingPier);

      // Rear pier strictly between Digital Forensics Wing (-18.32) and North facade (-20.08)
      const rearCorridorPier = new THREE.Mesh(new THREE.BoxGeometry(0.28, 5.25, 1.74), woodWallMat);
      rearCorridorPier.position.set(wallX, 2.625, -19.2);
      scene.add(rearCorridorPier);
    });

    // East rear bay opposite LAB 105 (z: -18.32 .. -12.08) — architectural walnut corridor wall (no extra door)
    const eastCyberGalleryWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 5.25, 6.24), woodWallMat);
    eastCyberGalleryWall.position.set(6.8, 2.625, -15.2);
    scene.add(eastCyberGalleryWall);

    LAB_ROOMS.forEach((room) => {
      const isWest = room.wing === 'west';
      const wallX = room.doorPosition[0];
      const doorZ = room.doorPosition[2];
      const signDir = isWest ? 1 : -1;

      // Glowing floor guide lane branching strictly outside central spine (zero overlap)
      const branchLen = Math.abs(wallX) - 0.35;
      const branchStripe = new THREE.Mesh(
        new THREE.PlaneGeometry(branchLen, 0.14),
        new THREE.MeshBasicMaterial({ color: room.accentColor })
      );
      branchStripe.rotation.x = -Math.PI / 2;
      branchStripe.position.set(
        isWest ? -(0.14 + branchLen / 2) : 0.14 + branchLen / 2,
        0.024,
        doorZ
      );
      scene.add(branchStripe);

      // Room interior divider walls — strictly between corridor wall (6.95) and outer wall (13.59)
      [-3.12, 3.12].forEach((zOffset) => {
        const divider = new THREE.Mesh(new THREE.BoxGeometry(6.62, 5.25, 0.24), wallMat);
        divider.position.set(isWest ? -10.27 : 10.27, 2.625, doorZ + zOffset);
        scene.add(divider);
      });

      // Walnut wall pier strictly on North side of door (z: doorZ - 3.12 .. doorZ - 0.96, full height)
      const northPier = new THREE.Mesh(new THREE.BoxGeometry(0.28, 5.25, 2.16), woodWallMat);
      northPier.position.set(wallX, 2.625, doorZ - 2.04);
      scene.add(northPier);

      // Panoramic cleanroom observation window strictly on South side of door (z: doorZ + 0.96 .. doorZ + 3.12)
      const kneeWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.95, 2.16), wallMat);
      kneeWall.position.set(wallX, 0.475, doorZ + 2.04);
      scene.add(kneeWall);

      const windowSill = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 2.16), goldTrimMat);
      windowSill.position.set(wallX, 0.98, doorZ + 2.04);
      scene.add(windowSill);

      const obsGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.12, 2.0), glassMat);
      obsGlass.rotation.y = isWest ? Math.PI / 2 : -Math.PI / 2;
      obsGlass.position.set(wallX, 2.02, doorZ + 2.04);
      scene.add(obsGlass);

      // Upper transom wall strictly spanning ONLY above door + observation window (z: doorZ - 0.95 .. doorZ + 3.12)
      // ZERO coplanar intersection with northPier!
      const upperTransom = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.21, 4.07), wallMat);
      upperTransom.position.set(wallX, 4.145, doorZ + 1.085);
      scene.add(upperTransom);

      // Gold architectural doorframe posts and lintel (proud of 0.28 wall thickness at 0.36)
      const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.36, 3.04, 0.14), goldTrimMat);
      leftPost.position.set(wallX, 1.52, doorZ - 0.92);
      scene.add(leftPost);

      const rightPost = new THREE.Mesh(new THREE.BoxGeometry(0.36, 3.04, 0.14), goldTrimMat);
      rightPost.position.set(wallX, 1.52, doorZ + 0.92);
      scene.add(rightPost);

      const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 1.98), goldTrimMat);
      lintel.position.set(wallX, 3.01, doorZ);
      scene.add(lintel);

      // Electronic RFID Keycard Security Scanner beside the doorframe
      const scannerPad = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.14), darkFrameMat);
      scannerPad.position.set(wallX + signDir * 0.18, 1.38, doorZ + 1.15);
      scene.add(scannerPad);
      const scannerLed = new THREE.Mesh(
        new THREE.BoxGeometry(0.02, 0.03, 0.08),
        new THREE.MeshBasicMaterial({ color: room.accentColor })
      );
      scannerLed.position.set(wallX + signDir * 0.23, 1.44, doorZ + 1.15);
      scene.add(scannerLed);

      // Large Backlit Overhead Room Door Signboard (proud of wall face)
      const doorSignTex = createDoorSignTexture(room, maxAnisotropy);
      disposableTextures.push(doorSignTex);

      const overheadSignBacking = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 1.3, 2.65),
        darkFrameMat
      );
      overheadSignBacking.position.set(wallX + signDir * 0.22, 3.84, doorZ);
      scene.add(overheadSignBacking);

      const overheadSignPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(2.55, 1.24),
        new THREE.MeshBasicMaterial({ map: doorSignTex })
      );
      overheadSignPlane.rotation.y = isWest ? Math.PI / 2 : -Math.PI / 2;
      overheadSignPlane.position.set(wallX + signDir * 0.295, 3.84, doorZ);
      overheadSignPlane.userData = { roomId: room.id };
      overheadSignPlane.layers.enable(1);
      scene.add(overheadSignPlane);
      interactableMeshes.push(overheadSignPlane);

      // Hinged Animated Door Assembly
      const doorPivot = new THREE.Group();
      doorPivot.position.set(wallX, 0, doorZ - 0.85);

      const doorPanel = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 2.92, 1.7),
        sharedDoorPanelMat
      );
      doorPanel.position.set(0, 1.46, 0.85);
      doorPanel.castShadow = !isSoftwareGl;
      doorPanel.userData = { roomId: room.id };
      doorPanel.layers.enable(1);
      doorPivot.add(doorPanel);
      interactableMeshes.push(doorPanel);

      // Eye-Level High-Contrast Door Label Plaque ON the Door (cleanly proud at +/- 0.07)
      const eyeLevelSign = new THREE.Mesh(
        new THREE.PlaneGeometry(1.46, 0.74),
        new THREE.MeshBasicMaterial({ map: doorSignTex })
      );
      eyeLevelSign.rotation.y = isWest ? Math.PI / 2 : -Math.PI / 2;
      eyeLevelSign.position.set(signDir * 0.072, 1.72, 0.85);
      eyeLevelSign.userData = { roomId: room.id };
      eyeLevelSign.layers.enable(1);
      doorPivot.add(eyeLevelSign);
      interactableMeshes.push(eyeLevelSign);

      // Brushed brass tubular pull handle
      const doorHandle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.024, 0.72, 14),
        goldTrimMat
      );
      doorHandle.position.set(signDir * 0.125, 1.24, 1.48);
      doorHandle.userData = { roomId: room.id };
      doorHandle.layers.enable(1);
      doorPivot.add(doorHandle);
      interactableMeshes.push(doorHandle);

      // Glowing colored architectural LED edge bar
      const doorAccentStrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.13, 2.88, 0.045),
        new THREE.MeshBasicMaterial({ color: room.accentColor })
      );
      doorAccentStrip.position.set(0, 1.46, 1.68);
      doorPivot.add(doorAccentStrip);

      scene.add(doorPivot);
      doorInstances.push({
        config: room,
        pivot: doorPivot,
        currentAngle: 0,
        targetAngle: 0,
      });

      // Full Cleanroom Interior Suite + Detailed 3D Instrument (using shared materials & tracked textures)
      const suiteInterior = buildDetailedLabSuiteInterior(
        room,
        maxAnisotropy,
        isSoftwareGl,
        sharedLabAssets,
        disposableTextures
      );
      suiteInterior.position.set(room.roomCenter[0], 0, room.roomCenter[2]);
      suiteInterior.rotation.y = isWest ? Math.PI / 2 : -Math.PI / 2;
      scene.add(suiteInterior);
    });

    // Pre-allocate combined interactables list once to avoid per-mousemove allocations
    const allInteractables: THREE.Object3D[] = [...interactableMeshes, ...pioneerInteractables];

    // --- INPUT & RAYCAST INTERACTION ---
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    let lastHoverTime = 0;

    const handlePointerDown = (e: PointerEvent) => {
      if (e.button !== 0 || navStateRef.current.isDragging) return;
      navStateRef.current.isDragging = true;
      navStateRef.current.dragPointerId = e.pointerId;
      navStateRef.current.dragStartX = e.clientX;
      navStateRef.current.dragStartY = e.clientY;
      navStateRef.current.pointerMovedDistance = 0;
    };

    const handlePointerMove = (e: PointerEvent) => {
      const state = navStateRef.current;
      if (state.isDragging) {
        if (state.dragPointerId !== e.pointerId) return;
        const dx = e.clientX - state.dragStartX;
        const dy = e.clientY - state.dragStartY;
        state.pointerMovedDistance += Math.abs(dx) + Math.abs(dy);
        state.dragStartX = e.clientX;
        state.dragStartY = e.clientY;

        state.targetLookAt = null;
        state.targetYaw += dx * 0.0044;
        state.targetPitch = THREE.MathUtils.clamp(
          state.targetPitch + dy * 0.0034,
          -0.68,
          0.68
        );
        return;
      }

      if (e.pointerType === 'touch') return;

      const now = performance.now();
      if (now - lastHoverTime < 33) return;
      lastHoverTime = now;

      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(allInteractables, false);
      if (hits.length > 0) {
        const hitData = hits[0].object.userData;
        if (hitData?.roomId) {
          const found = LAB_ROOMS.find((r) => r.id === hitData.roomId) || null;
          setHoveredRoom(found);
          setHoveredPioneer(null);
          renderer.domElement.style.cursor = 'pointer';
        } else if (hitData?.pioneerId) {
          const foundPioneer =
            FORENSIC_PIONEERS.find((p) => p.id === hitData.pioneerId) || null;
          setHoveredPioneer(foundPioneer);
          setHoveredRoom(null);
          renderer.domElement.style.cursor = 'pointer';
        }
      } else {
        setHoveredRoom(null);
        setHoveredPioneer(null);
        renderer.domElement.style.cursor = state.isDragging ? 'grabbing' : 'grab';
      }
    };

    const handlePointerCancel = (e: PointerEvent) => {
      const state = navStateRef.current;
      if (state.dragPointerId === e.pointerId) {
        state.isDragging = false;
        state.dragPointerId = null;
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      const state = navStateRef.current;
      if (!state.isDragging || state.dragPointerId !== e.pointerId) return;
      const wasClick = state.pointerMovedDistance < 10;
      state.isDragging = false;
      state.dragPointerId = null;

      if (!wasClick) return;

      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(allInteractables, false);
      if (hits.length > 0) {
        const hitData = hits[0].object.userData;
        if (hitData?.pioneerId) {
          const clickedPioneer = FORENSIC_PIONEERS.find((p) => p.id === hitData.pioneerId);
          if (clickedPioneer) {
            setSelectedPioneer(clickedPioneer);
          }
          return;
        }
        const roomId = hitData?.roomId;
        const clickedRoom = LAB_ROOMS.find((r) => r.id === roomId);
        if (clickedRoom) {
          _doorWorldPos.set(
            clickedRoom.doorPosition[0],
            1.72,
            clickedRoom.doorPosition[2]
          );
          const distToDoor = state.pos.distanceTo(_doorWorldPos);
          if (distToDoor < 4.4) {
            navigate(clickedRoom.route);
          } else {
            teleportToRoomDoor(clickedRoom);
          }
        }
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const state = navStateRef.current;
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          state.keys.forward = true;
          state.targetPos = null;
          state.targetLookAt = null;
          break;
        case 'KeyS':
        case 'ArrowDown':
          state.keys.backward = true;
          state.targetPos = null;
          state.targetLookAt = null;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          state.keys.left = true;
          state.targetPos = null;
          state.targetLookAt = null;
          break;
        case 'KeyD':
        case 'ArrowRight':
          state.keys.right = true;
          state.targetPos = null;
          state.targetLookAt = null;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          state.keys.sprint = true;
          break;
        case 'KeyH':
          setDockCollapsed((prev) => !prev);
          break;
        case 'KeyE':
        case 'Enter': {
          if (state.nearestRoomId) {
            const room = LAB_ROOMS.find((r) => r.id === state.nearestRoomId);
            if (room) navigate(room.route);
          }
          break;
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const state = navStateRef.current;
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          state.keys.forward = false;
          break;
        case 'KeyS':
        case 'ArrowDown':
          state.keys.backward = false;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          state.keys.left = false;
          break;
        case 'KeyD':
        case 'ArrowRight':
          state.keys.right = false;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          state.keys.sprint = false;
          break;
      }
    };

    const domEl = renderer.domElement;
    const handleContextLost = (event: Event) => {
      event.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    domEl.addEventListener('webglcontextlost', handleContextLost, false);
    domEl.addEventListener('webglcontextrestored', handleContextRestored, false);
    domEl.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerCancel);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: w, height: h } = entry.contentRect;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    resizeObserver.observe(mountEl);

    // --- PACED ANIMATION LOOP ---
    let rafId = 0;
    const gl = renderer.getContext();

    const afterDraw = (cb: () => void) => {
      if (
        !isSoftwareGl ||
        typeof WebGL2RenderingContext === 'undefined' ||
        !(gl instanceof WebGL2RenderingContext)
      ) {
        rafId = requestAnimationFrame(cb);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        if (!sync) {
          cb();
          return;
        }
        const status = gl.clientWaitSync(sync, 0, 0);
        if (status === gl.CONDITION_SATISFIED || status === gl.ALREADY_SIGNALED) {
          gl.deleteSync(sync);
          cb();
        } else {
          rafId = requestAnimationFrame(poll);
        }
      };
      rafId = requestAnimationFrame(poll);
    };

    let prevTime = performance.now();

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min((now - prevTime) / 1000, 0.1);
      prevTime = now;

      // Smoothly rotate central DNA double helix sculpture
      dnaHelixGroup.rotation.y += dt * 0.55;

      const state = navStateRef.current;

      // Damped look orientation
      state.yaw = THREE.MathUtils.damp(state.yaw, state.targetYaw, 11, dt);
      state.pitch = THREE.MathUtils.damp(state.pitch, state.targetPitch, 11, dt);

      if (state.targetPos) {
        state.pos.x = THREE.MathUtils.damp(state.pos.x, state.targetPos.x, 4.8, dt);
        state.pos.z = THREE.MathUtils.damp(state.pos.z, state.targetPos.z, 4.8, dt);
        if (state.pos.distanceTo(state.targetPos) < 0.08) {
          state.targetPos = null;
          state.targetLookAt = null;
        }
      } else {
        _forward.set(-Math.sin(state.yaw), 0, -Math.cos(state.yaw)).normalize();
        _right.set(Math.cos(state.yaw), 0, -Math.sin(state.yaw)).normalize();
        _moveVec.set(0, 0, 0);

        if (state.keys.forward) _moveVec.add(_forward);
        if (state.keys.backward) _moveVec.sub(_forward);
        if (state.keys.right) _moveVec.add(_right);
        if (state.keys.left) _moveVec.sub(_right);

        if (_moveVec.lengthSq() > 0) {
          _moveVec.normalize();
          const speed = state.keys.sprint ? 7.6 : 4.6;
          state.pos.addScaledVector(_moveVec, speed * dt);
          state.walkBobPhase += dt * (state.keys.sprint ? 13 : 9);
        } else {
          state.walkBobPhase = THREE.MathUtils.damp(state.walkBobPhase, 0, 8, dt);
        }

        // Check if walking straight through an open laboratory doorway -> enter lab automatically
        let insideDoorwayThreshold = false;
        for (let i = 0; i < LAB_ROOMS.length; i++) {
          const r = LAB_ROOMS[i];
          const alignedZ = Math.abs(state.pos.z - r.doorPosition[2]) < 0.95;
          const crossedX =
            r.wing === 'west' ? state.pos.x < -6.15 : state.pos.x > 6.15;
          if (alignedZ && crossedX) {
            insideDoorwayThreshold = true;
            if (!state.enteredRoute) {
              state.enteredRoute = true;
              navigate(r.route);
            }
          }
        }

        // Main atrium architectural collision clamping (allowing doorway walk-in)
        if (!insideDoorwayThreshold) {
          const nearWestDoorZ =
            Math.abs(state.pos.z - -1.6) < 0.9 ||
            Math.abs(state.pos.z - -8.4) < 0.9 ||
            Math.abs(state.pos.z - -15.2) < 0.9;
          const nearEastDoorZ =
            Math.abs(state.pos.z - -1.6) < 0.9 ||
            Math.abs(state.pos.z - -8.4) < 0.9;
          const minX = nearWestDoorZ ? -6.5 : -5.75;
          const maxX = nearEastDoorZ ? 6.5 : 5.75;
          state.pos.x = THREE.MathUtils.clamp(state.pos.x, minX, maxX);
          state.pos.z = THREE.MathUtils.clamp(state.pos.z, -18.8, 8.2);
        }

        // Reception desk bounding collision (x: [-3.25, 3.25], z: [-17.9, -15.5])
        if (state.pos.z < -15.5 && state.pos.z > -17.9 && Math.abs(state.pos.x) < 3.25) {
          state.pos.z = -15.5;
        }

        // Central DNA vitrine circular collision (centered at 0, -4.9, radius 1.55)
        const dxDna = state.pos.x;
        const dzDna = state.pos.z - -4.9;
        const dnaDist = Math.hypot(dxDna, dzDna);
        if (dnaDist < 1.55 && dnaDist > 0.001) {
          state.pos.x = (dxDna / dnaDist) * 1.55;
          state.pos.z = -4.9 + (dzDna / dnaDist) * 1.55;
        }
      }

      const bobOffset =
        state.keys.forward || state.keys.backward || state.keys.left || state.keys.right
          ? Math.sin(state.walkBobPhase) * 0.03
          : 0;

      camera.position.set(state.pos.x, 1.72 + bobOffset, state.pos.z);

      if (state.targetLookAt) {
        _lookTarget.copy(state.targetLookAt);
        camera.lookAt(_lookTarget);
      } else {
        camera.rotation.y = state.yaw;
        camera.rotation.x = state.pitch;
      }

      // Door proximity detection & smooth damped hinge opening
      let closestRoom: LabRoomConfig | null = null;
      let closestDist = Infinity;

      for (let i = 0; i < doorInstances.length; i++) {
        const dInst = doorInstances[i];
        _doorWorldPos.set(
          dInst.config.doorPosition[0],
          1.72,
          dInst.config.doorPosition[2]
        );
        const dist = state.pos.distanceTo(_doorWorldPos);
        if (dist < 4.1 && dist < closestDist) {
          closestDist = dist;
          closestRoom = dInst.config;
        }

        const isNear = dist < 4.35;
        const openDirection = dInst.config.wing === 'west' ? 1 : -1;
        dInst.targetAngle = isNear ? openDirection * 1.32 : 0;
        dInst.currentAngle = THREE.MathUtils.damp(
          dInst.currentAngle,
          dInst.targetAngle,
          6.5,
          dt
        );
        dInst.pivot.rotation.y = dInst.currentAngle;
      }

      const newNearestId = closestRoom ? closestRoom.id : null;
      if (newNearestId !== state.nearestRoomId) {
        state.nearestRoomId = newNearestId;
        setNearestRoom(closestRoom);
      }

      if (!gl.isContextLost()) {
        renderer.render(scene, camera);
      }
      afterDraw(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      domEl.removeEventListener('webglcontextlost', handleContextLost);
      domEl.removeEventListener('webglcontextrestored', handleContextRestored);
      domEl.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);

      const disposedGeos = new Set<THREE.BufferGeometry>();
      const disposedMats = new Set<THREE.Material>();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          if (obj.geometry && !disposedGeos.has(obj.geometry)) {
            disposedGeos.add(obj.geometry);
            obj.geometry.dispose();
          }
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (m && !disposedMats.has(m)) {
              disposedMats.add(m);
              m.dispose();
            }
          });
        }
      });
      envTexture.dispose();
      const disposedTexSet = new Set<THREE.Texture>();
      disposableTextures.forEach((t) => {
        if (t && !disposedTexSet.has(t)) {
          disposedTexSet.add(t);
          t.dispose();
        }
      });
      renderer.dispose();
    };
  }, [navigate, teleportToRoomDoor]);

  const setMoveKey = (key: 'forward' | 'backward' | 'left' | 'right', active: boolean) => {
    navStateRef.current.keys[key] = active;
    if (active) {
      navStateRef.current.targetPos = null;
      navStateRef.current.targetLookAt = null;
    }
  };

  const clearAllMoveKeys = () => {
    navStateRef.current.keys.forward = false;
    navStateRef.current.keys.backward = false;
    navStateRef.current.keys.left = false;
    navStateRef.current.keys.right = false;
  };

  const toggleMobileRooms = () => {
    setMobileRoomsOpen((prev) => {
      const next = !prev;
      if (next) {
        setMobileWalkPadOpen(false);
        clearAllMoveKeys();
      }
      return next;
    });
  };

  const toggleMobileWalkPad = () => {
    setMobileWalkPadOpen((prev) => {
      const next = !prev;
      if (next) {
        setMobileRoomsOpen(false);
      } else {
        clearAllMoveKeys();
      }
      return next;
    });
  };

  const cycleAtmosphere = () => {
    setAtmosphere((prev) =>
      prev === 'golden' ? 'daylight' : prev === 'daylight' ? 'night' : 'golden'
    );
  };

  return (
    <div
      ref={wrapperRef}
      className={
        fullViewport
          ? 'fixed inset-0 z-[100] w-screen h-screen overflow-hidden bg-[#070b14]'
          : 'relative w-full h-[680px] overflow-hidden rounded-3xl border border-slate-800 bg-[#070b14] shadow-2xl'
      }
    >
      {/* Isolated WebGL Canvas Mount */}
      <div
        ref={canvasMountRef}
        className="w-full h-full select-none touch-none cursor-grab active:cursor-grabbing"
      />

      {/* Graceful WebGL Context Loss Recovery Overlay */}
      {contextLost && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#070b14]/95 p-6 text-center">
          <div className="max-w-md rounded-2xl border border-slate-700 bg-[#0b1220] p-6 shadow-2xl space-y-3">
            <h3 className="text-lg font-extrabold text-white">Graphics Context Paused</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Your browser temporarily paused 3D graphics rendering. Reload the 3D office or switch to the direct room directory to launch any laboratory immediately.
            </p>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="rounded-xl bg-cyan-500 hover:bg-cyan-400 px-4 py-2 text-xs font-extrabold text-slate-950 cursor-pointer"
              >
                Reload 3D Office
              </button>
              {onSwitchToDirectory && (
                <button
                  type="button"
                  onClick={onSwitchToDirectory}
                  className="rounded-xl border border-slate-600 bg-slate-800 hover:bg-slate-700 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  Open Room Directory
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Subtle First-Person Center Reticle */}
      <div className="pointer-events-none fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
        <div
          className={`h-2 w-2 rounded-full border transition-transform duration-150 ${
            hoveredRoom || hoveredPioneer
              ? 'scale-150 border-cyan-300 bg-cyan-400/70'
              : 'border-white/50 bg-white/25'
          }`}
        />
      </div>

      {/* Top-Left Architectural Title Bar & Quick Exit Controls */}
      <div className="absolute top-3 left-3 sm:top-4 sm:left-4 z-20 flex flex-wrap items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/90 bg-[#080d18]/92 px-2.5 py-2 sm:px-3.5 sm:py-2.5 text-[11px] sm:text-xs font-bold text-slate-200 hover:border-amber-400/60 hover:text-white transition-colors shadow-xl cursor-pointer"
          title="Return to ForenClue Home"
        >
          <Home className="h-3.5 w-3.5 text-amber-300" />
          <span>Home</span>
        </button>

        {onSwitchToDirectory && (
          <button
            type="button"
            onClick={onSwitchToDirectory}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/90 bg-[#080d18]/92 px-2.5 py-2 sm:px-3.5 sm:py-2.5 text-[11px] sm:text-xs font-bold text-slate-200 hover:border-cyan-400/60 hover:text-white transition-colors shadow-xl cursor-pointer"
            title="Switch to Direct Room Directory & Lab Manuals"
          >
            <LayoutGrid className="h-3.5 w-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Room Directory</span>
            <span className="sm:hidden">Directory</span>
          </button>
        )}

        <div className="hidden md:flex items-center gap-2.5 rounded-xl border border-slate-700/80 bg-[#080d18]/90 px-3.5 py-2 shadow-xl pointer-events-none">
          <Building2 className="h-4 w-4 text-amber-300 shrink-0" />
          <div className="leading-tight">
            <div className="text-[10px] font-extrabold uppercase tracking-widest text-amber-300">
              FORENCLUE 3D HEADQUARTERS
            </div>
            <div className="text-[11px] text-slate-300">
              <strong className="text-white">W A S D</strong> to walk •{' '}
              <strong className="text-white">Drag</strong> to look •{' '}
              <strong className="text-white">Click or Walk Through Any Door</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Top-Right Browser Fullscreen Button */}
      <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-20 flex items-start gap-2">
        <button
          type="button"
          onClick={toggleBrowserFullscreen}
          className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-slate-700/90 bg-[#080d18]/92 text-slate-200 hover:border-cyan-400/60 hover:text-white transition-colors shadow-xl cursor-pointer"
          title={isBrowserFullscreen ? 'Exit Browser Fullscreen' : 'Enter Browser Fullscreen'}
        >
          {isBrowserFullscreen ? (
            <Minimize2 className="h-4 w-4" />
          ) : (
            <Maximize2 className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Hover Door or Forensic Pioneer Indicator */}
      {hoveredRoom && (!nearestRoom || nearestRoom.id !== hoveredRoom.id) && (
        <div className="pointer-events-none absolute top-16 sm:top-20 left-1/2 -translate-x-1/2 z-20 rounded-xl border border-slate-700 bg-[#080d18]/95 px-4 py-2 text-center shadow-2xl">
          <div className="text-[10px] font-bold uppercase tracking-widest text-cyan-400">
            {hoveredRoom.roomCode} • CLICK TO WALK TO DOOR
          </div>
          <div className="text-sm font-extrabold text-white">{hoveredRoom.doorLabel}</div>
        </div>
      )}

      {hoveredPioneer && !selectedPioneer && (
        <div className="pointer-events-none absolute top-16 sm:top-20 left-1/2 -translate-x-1/2 z-20 rounded-xl border border-amber-500/50 bg-[#080d18]/95 px-4 py-2 text-center shadow-2xl">
          <div className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
            {hoveredPioneer.title} • CLICK TO VIEW FORENSIC WORKS
          </div>
          <div className="text-sm font-extrabold text-white">
            {hoveredPioneer.name} ({hoveredPioneer.years})
          </div>
        </div>
      )}

      {/* Interactive Museum Biography Card when clicking any Forensic Pioneer Portrait */}
      {selectedPioneer && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/65 p-4">
          <div className="relative w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border border-amber-500/40 bg-[#080d18] p-5 sm:p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setSelectedPioneer(null)}
              className="absolute top-4 right-4 rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:border-amber-400 hover:text-white transition-colors cursor-pointer"
              aria-label="Close biography card"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex flex-col sm:flex-row gap-5 items-center sm:items-start">
              <div className="w-36 sm:w-44 shrink-0 overflow-hidden rounded-xl border-2 border-amber-500/60 bg-slate-950 shadow-lg">
                <img
                  src={selectedPioneer.portraitSrc}
                  alt={selectedPioneer.name}
                  className="w-full aspect-[3/4] object-cover"
                />
              </div>

              <div className="flex-1 text-left space-y-2.5 pr-2 sm:pr-4">
                <div className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/40 bg-amber-500/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-widest text-amber-300">
                  <Award className="h-3.5 w-3.5" />
                  <span>{selectedPioneer.title}</span>
                </div>

                <div>
                  <h3 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                    {selectedPioneer.name}
                  </h3>
                  <p className="text-xs font-semibold text-slate-400">{selectedPioneer.years}</p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                    Landmark Forensic Contribution
                  </div>
                  <div className="text-sm font-bold text-white mt-0.5">
                    {selectedPioneer.landmarkWork}
                  </div>
                  <div className="text-xs text-amber-200/90 mt-0.5">
                    {selectedPioneer.secondaryLine}
                  </div>
                </div>

                <p className="text-xs sm:text-sm leading-relaxed text-slate-300">
                  {selectedPioneer.biography}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Proximity Door Entry Prompt Card */}
      {nearestRoom && !mobileRoomsOpen && (
        <div className="absolute bottom-[74px] [@media(min-width:768px)_and_(min-height:541px)]:bottom-24 left-1/2 -translate-x-1/2 z-20 w-[92%] max-w-lg rounded-2xl border border-slate-700 bg-[#080d18]/95 p-3 sm:p-4 shadow-2xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span
                  className="inline-block rounded px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-950"
                  style={{ backgroundColor: nearestRoom.accentHex }}
                >
                  {nearestRoom.roomCode} • DOOR OPEN
                </span>
                <span className="text-[11px] sm:text-xs font-semibold text-slate-300 truncate">
                  {nearestRoom.category}
                </span>
              </div>
              <h3 className="text-sm sm:text-lg font-extrabold text-white tracking-tight">
                {nearestRoom.doorLabel}
              </h3>
              <p className="hidden sm:block text-xs text-slate-300 line-clamp-2 mt-0.5">
                {nearestRoom.description}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate(nearestRoom.route)}
              className="shrink-0 inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 px-4 py-2.5 sm:px-5 sm:py-3 text-xs font-extrabold uppercase tracking-wider text-slate-950 shadow-lg transition-all cursor-pointer"
            >
              <DoorOpen className="w-4 h-4" />
              <span>Enter Lab</span>
              <span className="hidden md:inline">[E]</span>
            </button>
          </div>
        </div>
      )}

      {/* ==================== MOBILE / COMPACT INTERACTIVE HUD (Portrait & Landscape Mobile) ==================== */}
      <div className="[@media(min-width:768px)_and_(min-height:541px)]:hidden">
        {/* Compact Slide-Up Lab Wing Room Selector Drawer */}
        {mobileRoomsOpen && (
          <div className="absolute bottom-[74px] left-3 right-3 mx-auto max-w-md z-20 rounded-2xl border border-slate-700/95 bg-[#080d18]/96 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-slate-800/90">
              <div className="flex items-center gap-2">
                <Building2 className="w-3.5 h-3.5 text-amber-300" />
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-100">
                  ForenClue Lab Wing
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileRoomsOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
                aria-label="Close room menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-2 space-y-1.5 max-h-[46vh] overflow-y-auto">
              <button
                type="button"
                onClick={() => {
                  teleportToReception();
                  setMobileRoomsOpen(false);
                }}
                className="w-full flex items-center justify-between rounded-xl border border-amber-500/40 bg-amber-500/10 active:bg-amber-500/20 px-3 py-2 text-left transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-[9px] font-extrabold uppercase tracking-wider text-amber-300">
                    MAIN ATRIUM
                  </div>
                  <div className="text-xs font-extrabold text-white">
                    ForenClue Headquarters Lobby
                  </div>
                </div>
                <span className="text-[10px] font-bold text-amber-200 px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 shrink-0">
                  Walk
                </span>
              </button>

              {LAB_ROOMS.map((room) => {
                const isAtDoor = nearestRoom?.id === room.id;
                return (
                  <div
                    key={room.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 transition-colors ${
                      isAtDoor
                        ? 'border-cyan-400 bg-slate-800/95'
                        : 'border-slate-800 bg-slate-900/95'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        teleportToRoomDoor(room);
                        setMobileRoomsOpen(false);
                      }}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className="text-[9px] font-extrabold uppercase tracking-wider"
                          style={{ color: room.accentHex }}
                        >
                          {room.roomCode}
                        </span>
                        <span className="text-[9px] text-slate-400 truncate">
                          • {room.category}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-white leading-snug mt-0.5">
                        {room.doorLabel}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate(room.route)}
                      className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-cyan-500/15 border border-cyan-500/40 px-2.5 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-cyan-300 active:bg-cyan-500 active:text-slate-950 transition-colors cursor-pointer"
                      title={`Enter ${room.doorLabel} Directly`}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Enter</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Compact Floating Game-Style Thumb Walk D-Pad (Left Thumb Walk + Right Thumb Look) */}
        {mobileWalkPadOpen && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute bottom-[76px] left-3 z-20 rounded-2xl border border-slate-700/90 bg-[#080d18]/92 p-2 shadow-2xl select-none touch-none"
          >
            <div className="grid grid-cols-3 gap-1 w-[114px] h-[114px]">
              <div />
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setMoveKey('forward', true);
                }}
                onPointerUp={() => setMoveKey('forward', false)}
                onPointerCancel={() => setMoveKey('forward', false)}
                onPointerLeave={() => setMoveKey('forward', false)}
                className="flex items-center justify-center rounded-xl bg-slate-800/95 border border-slate-700 text-slate-100 active:bg-cyan-500 active:text-slate-950 touch-none cursor-pointer"
                aria-label="Walk Forward"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <div />

              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setMoveKey('left', true);
                }}
                onPointerUp={() => setMoveKey('left', false)}
                onPointerCancel={() => setMoveKey('left', false)}
                onPointerLeave={() => setMoveKey('left', false)}
                className="flex items-center justify-center rounded-xl bg-slate-800/95 border border-slate-700 text-slate-100 active:bg-cyan-500 active:text-slate-950 touch-none cursor-pointer"
                aria-label="Step Left"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  clearAllMoveKeys();
                  teleportToReception();
                }}
                className="flex items-center justify-center rounded-xl bg-slate-900 border border-slate-700/80 text-amber-300 active:bg-amber-500/20 touch-none cursor-pointer"
                aria-label="Reset to Lobby"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setMoveKey('right', true);
                }}
                onPointerUp={() => setMoveKey('right', false)}
                onPointerCancel={() => setMoveKey('right', false)}
                onPointerLeave={() => setMoveKey('right', false)}
                className="flex items-center justify-center rounded-xl bg-slate-800/95 border border-slate-700 text-slate-100 active:bg-cyan-500 active:text-slate-950 touch-none cursor-pointer"
                aria-label="Step Right"
              >
                <ArrowRight className="w-4 h-4" />
              </button>

              <div />
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setMoveKey('backward', true);
                }}
                onPointerUp={() => setMoveKey('backward', false)}
                onPointerCancel={() => setMoveKey('backward', false)}
                onPointerLeave={() => setMoveKey('backward', false)}
                className="flex items-center justify-center rounded-xl bg-slate-800/95 border border-slate-700 text-slate-100 active:bg-cyan-500 active:text-slate-950 touch-none cursor-pointer"
                aria-label="Walk Backward"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
              <div />
            </div>
          </div>
        )}

        {/* Slim Single-Row Mobile Bottom Action Dock */}
        <div className="absolute bottom-3 left-3 right-3 mx-auto max-w-md z-20">
          <div className="grid grid-cols-4 gap-1 rounded-2xl border border-slate-700/90 bg-[#080d18]/95 p-1.5 shadow-2xl">
            <button
              type="button"
              onClick={toggleMobileRooms}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 px-1 transition-colors cursor-pointer ${
                mobileRoomsOpen
                  ? 'bg-cyan-500/20 border border-cyan-400/60 text-cyan-200'
                  : 'border border-transparent text-slate-200 active:bg-slate-800'
              }`}
            >
              <div className="flex items-center gap-0.5">
                <DoorOpen className="w-4 h-4 text-cyan-400" />
                {mobileRoomsOpen ? (
                  <ChevronDown className="w-3 h-3 text-cyan-300" />
                ) : (
                  <ChevronUp className="w-3 h-3 text-slate-400" />
                )}
              </div>
              <span className="text-[10px] font-bold leading-none">Labs</span>
            </button>

            <button
              type="button"
              onClick={toggleMobileWalkPad}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 px-1 transition-colors cursor-pointer ${
                mobileWalkPadOpen
                  ? 'bg-cyan-500/20 border border-cyan-400/60 text-cyan-200'
                  : 'border border-transparent text-slate-200 active:bg-slate-800'
              }`}
            >
              <Footprints className="w-4 h-4 text-cyan-400" />
              <span className="text-[10px] font-bold leading-none">Walk</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileRoomsOpen(false);
                teleportToPioneersWall();
              }}
              className="flex flex-col items-center justify-center gap-0.5 rounded-xl border border-transparent py-1.5 px-1 text-amber-200 active:bg-amber-500/15 transition-colors cursor-pointer"
            >
              <Award className="w-4 h-4 text-amber-300" />
              <span className="text-[10px] font-bold leading-none">Pioneers</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileRoomsOpen(false);
                teleportToReception();
              }}
              className="flex flex-col items-center justify-center gap-0.5 rounded-xl border border-transparent py-1.5 px-1 text-slate-200 active:bg-slate-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 text-amber-300" />
              <span className="text-[10px] font-bold leading-none">Lobby</span>
            </button>
          </div>
        </div>
      </div>

      {/* ==================== DESKTOP BOTTOM CONTROL DOCK (>= 768px & >= 541px height) ==================== */}
      <div className="hidden [@media(min-width:768px)_and_(min-height:541px)]:block absolute bottom-3 left-1/2 -translate-x-1/2 z-20 w-[96%] max-w-5xl">
        <div className="rounded-2xl border border-slate-700/90 bg-[#080d18]/95 px-3 py-2.5 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-200">
                <Footprints className="w-3.5 h-3.5 text-cyan-400" />
                ForenClue Lab Wing Navigation
              </span>
              <span className="hidden lg:inline-block text-[11px] text-slate-400">
                (Click a room to walk to its door, or step through the open door to enter)
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={teleportToPioneersWall}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/20 transition-colors cursor-pointer"
                title="Face the Hall of Forensic Science Pioneers Wall"
              >
                <Award className="w-3.5 h-3.5 text-amber-300" />
                Pioneers Wall
              </button>

              <button
                type="button"
                onClick={cycleAtmosphere}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:border-amber-400/50 transition-colors cursor-pointer"
                title="Switch Time of Day & Lighting Atmosphere"
              >
                {atmosphere === 'golden' ? (
                  <>
                    <Sun className="w-3.5 h-3.5 text-amber-400" />
                    Golden Sunset
                  </>
                ) : atmosphere === 'daylight' ? (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                    Daylight Studio
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5 text-indigo-400" />
                    Night Ops
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setDockCollapsed((prev) => !prev)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                {dockCollapsed ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" />
                    Show Controls
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" />
                    Hide Controls
                  </>
                )}
              </button>
            </div>
          </div>

          {!dockCollapsed && (
            <div className="mt-2.5 pt-2.5 border-t border-slate-800 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2.5">
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 flex-1">
                <button
                  type="button"
                  onClick={teleportToReception}
                  className="flex flex-col justify-center rounded-xl border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 px-2.5 py-1.5 text-left transition-colors cursor-pointer"
                >
                  <span className="text-[9px] font-bold uppercase tracking-wider text-amber-300">
                    MAIN LOBBY
                  </span>
                  <span className="text-xs font-extrabold text-white truncate">
                    ForenClue Office
                  </span>
                </button>

                {LAB_ROOMS.map((room) => {
                  const isAtDoor = nearestRoom?.id === room.id;
                  return (
                    <div
                      key={room.id}
                      className={`flex items-center justify-between rounded-xl border px-2.5 py-1.5 transition-all ${
                        isAtDoor
                          ? 'border-cyan-400 bg-slate-800/95'
                          : 'border-slate-700/80 bg-slate-900/90 hover:border-slate-500'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => teleportToRoomDoor(room)}
                        className="text-left min-w-0 flex-1 pr-1 cursor-pointer"
                        title={`Walk to ${room.doorLabel} Door`}
                      >
                        <span
                          className="block text-[9px] font-extrabold uppercase tracking-wider"
                          style={{ color: room.accentHex }}
                        >
                          {room.roomCode} • DOOR
                        </span>
                        <span className="block text-[11px] font-bold text-white truncate">
                          {room.doorLabel}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(room.route)}
                        className="shrink-0 rounded-lg bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 p-1.5 text-slate-200 transition-colors cursor-pointer"
                        title={`Enter ${room.doorLabel} Directly`}
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Touch / Mouse Navigation Pad */}
              <div className="flex items-center justify-center gap-1 shrink-0 bg-slate-900/90 border border-slate-800 rounded-xl px-2 py-1 select-none touch-none">
                <button
                  type="button"
                  onPointerDown={() => setMoveKey('left', true)}
                  onPointerUp={() => setMoveKey('left', false)}
                  onPointerCancel={() => setMoveKey('left', false)}
                  onPointerLeave={() => setMoveKey('left', false)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 active:bg-cyan-500 active:text-slate-950 touch-none cursor-pointer"
                  title="Step Left (A)"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onPointerDown={() => setMoveKey('forward', true)}
                  onPointerUp={() => setMoveKey('forward', false)}
                  onPointerCancel={() => setMoveKey('forward', false)}
                  onPointerLeave={() => setMoveKey('forward', false)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 active:bg-cyan-500 active:text-slate-950 touch-none cursor-pointer"
                  title="Walk Forward (W)"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onPointerDown={() => setMoveKey('backward', true)}
                  onPointerUp={() => setMoveKey('backward', false)}
                  onPointerCancel={() => setMoveKey('backward', false)}
                  onPointerLeave={() => setMoveKey('backward', false)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 active:bg-cyan-500 active:text-slate-950 touch-none cursor-pointer"
                  title="Walk Backward (S)"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onPointerDown={() => setMoveKey('right', true)}
                  onPointerUp={() => setMoveKey('right', false)}
                  onPointerCancel={() => setMoveKey('right', false)}
                  onPointerLeave={() => setMoveKey('right', false)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 active:bg-cyan-500 active:text-slate-950 touch-none cursor-pointer"
                  title="Step Right (D)"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={teleportToReception}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 ml-1 cursor-pointer"
                  title="Return to Main Atrium"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
