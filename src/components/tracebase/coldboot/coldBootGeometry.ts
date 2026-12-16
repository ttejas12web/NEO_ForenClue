import * as THREE from 'three';
import {
  COLD_BOOT_BOOT_LOG_LINES,
  COLD_BOOT_EVIDENCE,
  ColdBootPartId,
  ColdBootPhase,
  ColdBootSlotSpec,
} from '@/data/coldBootRoomData';

export interface ColdBootSceneRefs {
  partGroups: Record<ColdBootPartId, THREE.Group>;
  slotHighlights: Record<string, THREE.Mesh>;
  slotOutlines: Record<string, THREE.LineSegments>;
  chassisGroup: THREE.Group;
  fanBlades: THREE.Object3D[];
  powerLedMat: THREE.MeshStandardMaterial;
  monitorCanvas: HTMLCanvasElement;
  monitorTexture: THREE.CanvasTexture;
  caseFolderGroup: THREE.Group;
  monitorGroup: THREE.Group;
}

function makeCanvasTexture(
  width: number,
  height: number,
  maxAnisotropy: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy || 1);
  tex.needsUpdate = true;
  return tex;
}

function makePcbTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(512, 512, maxAnisotropy, (ctx, w, h) => {
    ctx.fillStyle = '#0c2c28';
    ctx.fillRect(0, 0, w, h);

    // Subtle copper/teal traces
    ctx.strokeStyle = '#185c52';
    ctx.lineWidth = 2;
    for (let i = 24; i < w - 24; i += 22) {
      ctx.beginPath();
      ctx.moveTo(i, 20);
      ctx.lineTo(i, h - 20);
      ctx.stroke();
    }
    for (let j = 28; j < h - 28; j += 28) {
      ctx.beginPath();
      ctx.moveTo(20, j);
      ctx.lineTo(w - 20, j);
      ctx.stroke();
    }

    // Silkscreen bus markings
    ctx.strokeStyle = '#2dd4bf';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.fillStyle = '#99f6e4';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('TB-ATX-REV4', 32, h - 34);
  });
}

function makeEsdMatTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(1024, 512, maxAnisotropy, (ctx, w, h) => {
    ctx.fillStyle = '#132238';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    ctx.fillStyle = 'rgba(125, 211, 252, 0.65)';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('ESD SAFE ASSEMBLY ZONE', 28, 42);
  });
}

function makeFolderTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(256, 320, maxAnisotropy, (ctx, w, h) => {
    ctx.fillStyle = '#c9a673';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#b38d59';
    ctx.fillRect(16, 16, w - 32, h - 32);
    ctx.strokeStyle = '#6b4f2d';
    ctx.lineWidth = 3;
    ctx.strokeRect(24, 34, w - 48, 92);
    ctx.fillStyle = '#291d10';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('CASE FILE', 44, 68);
    ctx.font = '15px monospace';
    ctx.fillText('COLD BOOT', 44, 96);
    ctx.fillStyle = '#7f1d1d';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('SYNTHETIC', 44, 152);
  });
}

function makeServerRackTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(256, 512, maxAnisotropy, (ctx, w, h) => {
    ctx.fillStyle = '#0b101b';
    ctx.fillRect(0, 0, w, h);
    for (let row = 18; row < h - 24; row += 34) {
      ctx.fillStyle = '#141d2e';
      ctx.fillRect(14, row, w - 28, 24);
      // Drive bays & status LEDs
      for (let led = 0; led < 7; led++) {
        ctx.fillStyle = led === 5 ? '#22d3ee' : led % 2 === 0 ? '#34d399' : '#1e293b';
        ctx.fillRect(26 + led * 28, row + 8, 12, 6);
      }
    }
  });
}

export function updateMonitorCanvas(
  canvas: HTMLCanvasElement,
  texture: THREE.CanvasTexture,
  phase: ColdBootPhase,
  placedCount: number,
  bootStep: number
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  // Deep console navy backdrop
  ctx.fillStyle = '#061121';
  ctx.fillRect(0, 0, w, h);

  // Top console header bar
  ctx.fillStyle = '#0d223d';
  ctx.fillRect(0, 0, w, 58);
  ctx.fillStyle = '#22d3ee';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('TRACEBASE RECOVERY CONSOLE', 28, 37);

  // Subtle grid lines
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.08)';
  ctx.lineWidth = 1;
  for (let y = 70; y < h; y += 26) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  if (phase === 'assembling') {
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('AWAITING MACHINE ASSEMBLY...', 34, 130);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '20px monospace';
    ctx.fillText(`Hardware Installed: ${placedCount} / 7 Components`, 34, 180);

    // Progress bar
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(34, 206, w - 68, 24);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(34, 206, Math.round(((w - 68) * placedCount) / 7), 24);

    ctx.fillStyle = '#64748b';
    ctx.font = '18px monospace';
    ctx.fillText('Install all 7 parts into compatible chassis slots', 34, 280);
    ctx.fillText('to unlock Power On diagnostics.', 34, 310);
  } else if (phase === 'ready_to_boot') {
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('[ READY ] ALL 7 COMPONENTS SEATED', 34, 136);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '20px monospace';
    ctx.fillText('Circuit continuity & slot keying verified.', 34, 188);

    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(34, 236, 460, 56);
    ctx.fillStyle = '#04111f';
    ctx.font = 'bold 22px monospace';
    ctx.fillText('PRESS "POWER ON" TO BOOT', 58, 272);
  } else {
    // Booting, evidence_ready, or completed
    const visibleLines =
      phase === 'booting'
        ? Math.max(1, Math.min(COLD_BOOT_BOOT_LOG_LINES.length, bootStep))
        : COLD_BOOT_BOOT_LOG_LINES.length;

    ctx.font = '18px monospace';
    for (let i = 0; i < visibleLines; i++) {
      const line = COLD_BOOT_BOOT_LOG_LINES[i];
      ctx.fillStyle =
        i === 0
          ? '#22d3ee'
          : i === COLD_BOOT_BOOT_LOG_LINES.length - 1
          ? '#34d399'
          : '#cbd5e1';
      ctx.fillText(line, 30, 108 + i * 38);
    }

    if (phase === 'evidence_ready' || phase === 'completed') {
      ctx.fillStyle = '#0f293a';
      ctx.fillRect(30, h - 118, w - 60, 86);
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2;
      ctx.strokeRect(30, h - 118, w - 60, 86);

      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 20px monospace';
      ctx.fillText(
        phase === 'completed'
          ? `CASE CLOSED · ${COLD_BOOT_EVIDENCE.filename} VERIFIED`
          : `EVIDENCE READY · ${COLD_BOOT_EVIDENCE.filename}`,
        48,
        h - 80
      );
      ctx.fillStyle = '#94a3b8';
      ctx.font = '16px monospace';
      ctx.fillText(
        `Asset: ${COLD_BOOT_EVIDENCE.assetId}  |  Time: ${COLD_BOOT_EVIDENCE.acquisitionTime}`,
        48,
        h - 48
      );
    }
  }

  texture.needsUpdate = true;
}

function tagInteractivePart(group: THREE.Group, partId: ColdBootPartId) {
  group.userData.partId = partId;
  group.traverse((child) => {
    child.userData.partId = partId;
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

function buildMotherboard(pcbTex: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();

  // Main PCB slab (bottom at y = 0)
  const pcb = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.014, 0.40),
    new THREE.MeshStandardMaterial({ map: pcbTex, roughness: 0.62, metalness: 0.12 })
  );
  pcb.position.set(0, 0.007, 0);
  g.add(pcb);

  // Silver Rear I/O Armor Block
  const ioBlock = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.042, 0.16),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.85 })
  );
  ioBlock.position.set(-0.17, 0.032, -0.09);
  g.add(ioBlock);

  // VRM Heatsink Bars
  const vrmMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.3, metalness: 0.8 });
  const vrmTop = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.026, 0.035), vrmMat);
  vrmTop.position.set(-0.04, 0.024, -0.15);
  g.add(vrmTop);

  // CPU Retention Socket Frame
  const socketBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.10, 0.012, 0.10),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.78 })
  );
  socketBase.position.set(-0.05, 0.018, -0.06);
  g.add(socketBase);

  // 4 DDR5 DIMM Slots
  const dimmMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.1 });
  for (let i = 0; i < 4; i++) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.014, 0.16), dimmMat);
    slot.position.set(0.07 + i * 0.022, 0.018, -0.06);
    g.add(slot);
  }

  // Reinforced PCIe x16 Slot
  const pcie = new THREE.Mesh(
    new THREE.BoxGeometry(0.20, 0.014, 0.018),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.9 })
  );
  pcie.position.set(-0.04, 0.018, 0.08);
  g.add(pcie);

  // CMOS Silver Coin Battery
  const cmos = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.006, 20),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.92 })
  );
  cmos.position.set(0.09, 0.017, 0.11);
  g.add(cmos);

  // 24-Pin Power Connector
  const atx24 = new THREE.Mesh(
    new THREE.BoxGeometry(0.022, 0.02, 0.09),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.08 })
  );
  atx24.position.set(0.18, 0.02, -0.02);
  g.add(atx24);

  tagInteractivePart(g, 'motherboard');
  return g;
}

function buildCpu(maxAnisotropy: number): THREE.Group {
  const g = new THREE.Group();

  // Green/teal organic wafer substrate
  const substrate = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.008, 0.11),
    new THREE.MeshStandardMaterial({ color: 0x115e59, roughness: 0.55, metalness: 0.15 })
  );
  substrate.position.set(0, 0.004, 0);
  g.add(substrate);

  // Gold perimeter contact border
  const goldTrim = new THREE.Mesh(
    new THREE.BoxGeometry(0.104, 0.002, 0.104),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.22, metalness: 0.92 })
  );
  goldTrim.position.set(0, 0.0085, 0);
  g.add(goldTrim);

  // Brushed Nickel Integrated Heat Spreader (IHS)
  const capTex = makeCanvasTexture(256, 256, maxAnisotropy, (ctx, w, h) => {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('TC-9400', 64, 118);
    ctx.font = '18px monospace';
    ctx.fillText('LGA-PROC', 72, 152);
  });

  const ihs = new THREE.Mesh(
    new THREE.BoxGeometry(0.086, 0.012, 0.086),
    new THREE.MeshStandardMaterial({ map: capTex, roughness: 0.24, metalness: 0.88 })
  );
  ihs.position.set(0, 0.015, 0);
  g.add(ihs);

  tagInteractivePart(g, 'cpu');
  return g;
}

function buildRam(): THREE.Group {
  const g = new THREE.Group();

  // Gold edge pins
  const pins = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.008, 0.014),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.2, metalness: 0.94 })
  );
  pins.position.set(0, 0.004, 0);
  g.add(pins);

  // Dark anodized aluminum heatspreader
  const spreader = new THREE.Mesh(
    new THREE.BoxGeometry(0.23, 0.042, 0.018),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.78 })
  );
  spreader.position.set(0, 0.029, 0);
  g.add(spreader);

  // Cyan top accent bar
  const topBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.224, 0.008, 0.012),
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x0891b2,
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.2,
    })
  );
  topBar.position.set(0, 0.053, 0);
  g.add(topBar);

  tagInteractivePart(g, 'ram');
  return g;
}

function buildSsd(maxAnisotropy: number): THREE.Group {
  const g = new THREE.Group();

  // M.2 2280 PCB
  const pcb = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.007, 0.048),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.58, metalness: 0.12 })
  );
  pcb.position.set(0, 0.0035, 0);
  g.add(pcb);

  // Gold M-Key pins
  const pins = new THREE.Mesh(
    new THREE.BoxGeometry(0.016, 0.008, 0.044),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.22, metalness: 0.92 })
  );
  pins.position.set(-0.084, 0.004, 0);
  g.add(pins);

  // Controller chip
  const ctrl = new THREE.Mesh(
    new THREE.BoxGeometry(0.032, 0.005, 0.032),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.32, metalness: 0.72 })
  );
  ctrl.position.set(-0.045, 0.009, 0);
  g.add(ctrl);

  // Brushed thermal label
  const labelTex = makeCanvasTexture(256, 96, maxAnisotropy, (ctx, w, h) => {
    ctx.fillStyle = '#0f293b';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#e0f2fe';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('1TB NVMe M.2', 20, 58);
  });

  const label = new THREE.Mesh(
    new THREE.BoxGeometry(0.095, 0.006, 0.04),
    new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.35, metalness: 0.55 })
  );
  label.position.set(0.025, 0.0095, 0);
  g.add(label);

  tagInteractivePart(g, 'ssd');
  return g;
}

function buildGpu(fanBladesOut: THREE.Object3D[]): THREE.Group {
  const g = new THREE.Group();

  // Main gunmetal shroud
  const shroud = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.056, 0.145),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.36, metalness: 0.72 })
  );
  shroud.position.set(0, 0.028, 0);
  g.add(shroud);

  // Copper heatpipe stripe
  const copper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.006, 0.28, 12),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.22, metalness: 0.92 })
  );
  copper.rotation.z = Math.PI / 2;
  copper.position.set(0, 0.052, 0.062);
  g.add(copper);

  // Rear aluminum bracket
  const bracket = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.07, 0.155),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.26, metalness: 0.9 })
  );
  bracket.position.set(-0.162, 0.035, 0);
  g.add(bracket);

  // Dual axial fans on top face
  [-0.075, 0.075].forEach((offsetX) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.052, 0.005, 8, 24),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35, metalness: 0.65 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(offsetX, 0.057, 0);
    g.add(ring);

    const spinner = new THREE.Group();
    spinner.position.set(offsetX, 0.056, 0);
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.008, 16),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.4 })
    );
    spinner.add(hub);

    const bladeMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.42, metalness: 0.35 });
    for (let b = 0; b < 7; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.003, 0.012), bladeMat);
      const angle = (b / 7) * Math.PI * 2;
      blade.position.set(Math.cos(angle) * 0.028, 0, Math.sin(angle) * 0.028);
      blade.rotation.y = -angle;
      blade.rotation.x = 0.35;
      spinner.add(blade);
    }
    g.add(spinner);
    fanBladesOut.push(spinner);
  });

  // Gold PCIe tab
  const pciePins = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.012, 0.01),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.22, metalness: 0.94 })
  );
  pciePins.position.set(-0.04, 0.012, -0.075);
  g.add(pciePins);

  tagInteractivePart(g, 'gpu');
  return g;
}

function buildPsu(maxAnisotropy: number): THREE.Group {
  const g = new THREE.Group();

  const labelTex = makeCanvasTexture(256, 128, maxAnisotropy, (ctx, w, h) => {
    ctx.fillStyle = '#141c2b';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0891b2';
    ctx.fillRect(0, 0, 18, h);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 26px monospace';
    ctx.fillText('650W PSU', 36, 58);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '15px monospace';
    ctx.fillText('80+ MODULAR', 36, 88);
  });

  // Main steel box
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.135, 0.21),
    new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.45, metalness: 0.62 })
  );
  body.position.set(0, 0.0675, 0);
  g.add(body);

  // Top protective fan grille ring
  const grille = new THREE.Mesh(
    new THREE.TorusGeometry(0.068, 0.005, 8, 24),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.3, metalness: 0.85 })
  );
  grille.rotation.x = Math.PI / 2;
  grille.position.set(0, 0.137, 0);
  g.add(grille);

  // Red AC rocker switch on rear
  const rocker = new THREE.Mesh(
    new THREE.BoxGeometry(0.014, 0.026, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45, metalness: 0.1 })
  );
  rocker.position.set(-0.112, 0.07, 0.045);
  g.add(rocker);

  // AC inlet socket
  const ac = new THREE.Mesh(
    new THREE.BoxGeometry(0.014, 0.032, 0.044),
    new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.75, metalness: 0.05 })
  );
  ac.position.set(-0.112, 0.068, -0.035);
  g.add(ac);

  // Modular cable stub bundle
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.72, metalness: 0.05 });
  for (let c = -1; c <= 1; c++) {
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 10), cableMat);
    cable.rotation.z = Math.PI / 2;
    cable.position.set(0.14, 0.05 + c * 0.022, c * 0.02);
    g.add(cable);
  }

  tagInteractivePart(g, 'psu');
  return g;
}

function buildCoolingFan(fanBladesOut: THREE.Object3D[]): THREE.Group {
  const g = new THREE.Group();

  // Outer square housing frame (4 sides leaving center hollow)
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.25 });
  const barThickness = 0.022;
  const span = 0.18;
  const height = 0.034;

  const side1 = new THREE.Mesh(new THREE.BoxGeometry(span, height, barThickness), frameMat);
  side1.position.set(0, height / 2, span / 2 - barThickness / 2);
  const side2 = side1.clone();
  side2.position.set(0, height / 2, -(span / 2 - barThickness / 2));

  const side3 = new THREE.Mesh(new THREE.BoxGeometry(barThickness, height, span - barThickness * 2), frameMat);
  side3.position.set(span / 2 - barThickness / 2, height / 2, 0);
  const side4 = side3.clone();
  side4.position.set(-(span / 2 - barThickness / 2), height / 2, 0);

  g.add(side1, side2, side3, side4);

  // Cyan corner damper pads
  const padMat = new THREE.MeshStandardMaterial({ color: 0x0891b2, roughness: 0.65, metalness: 0.05 });
  [
    [-0.078, -0.078],
    [0.078, -0.078],
    [-0.078, 0.078],
    [0.078, 0.078],
  ].forEach(([px, pz]) => {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.038, 0.024), padMat);
    pad.position.set(px, 0.019, pz);
    g.add(pad);
  });

  // Rotating fan blades
  const spinner = new THREE.Group();
  spinner.position.set(0, 0.018, 0);
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.018, 20),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.65 })
  );
  spinner.add(hub);

  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.38, metalness: 0.45 });
  for (let b = 0; b < 7; b++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.004, 0.018), bladeMat);
    const angle = (b / 7) * Math.PI * 2;
    blade.position.set(Math.cos(angle) * 0.044, 0, Math.sin(angle) * 0.044);
    blade.rotation.y = -angle;
    blade.rotation.x = 0.42;
    spinner.add(blade);
  }
  g.add(spinner);
  fanBladesOut.push(spinner);

  tagInteractivePart(g, 'fan');
  return g;
}

function makeFloorTileTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(512, 512, maxAnisotropy, (ctx, w, h) => {
    ctx.fillStyle = '#0c1320';
    ctx.fillRect(0, 0, w, h);

    // Anti-static lab tile grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 2;
    const step = 128;
    for (let x = 0; x <= w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Subtle tile corner dots
    ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
    for (let x = step; x < w; x += step) {
      for (let y = step; y < h; y += step) {
        ctx.fillRect(x - 3, y - 3, 6, 6);
      }
    }
  });
}

function makeForenClueWallLogoTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  const drawBasePlaque = (logoImg?: HTMLImageElement) => {
    const w = canvas.width;
    const h = canvas.height;

    // Brushed slate metallic gradient plate
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#0a1426');
    grad.addColorStop(0.5, '#0f1d34');
    grad.addColorStop(1, '#091120');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Architectural perimeter glow frame
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.72)';
    ctx.lineWidth = 8;
    ctx.strokeRect(24, 24, w - 48, h - 48);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(44, 44, w - 88, h - 88);

    // Emblem medallion circle on left
    const cx = 290;
    const cy = h / 2;
    const radius = 168;

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#071222';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#22d3ee';
    ctx.stroke();

    if (logoImg && logoImg.complete && logoImg.naturalWidth > 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius - 14, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(
        logoImg,
        cx - (radius - 14),
        cy - (radius - 14),
        (radius - 14) * 2,
        (radius - 14) * 2
      );
    } else {
      // Immediate crisp procedural ForenClue fingerprint + magnifier emblem before image finishes loading
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 8;
      for (let r = 34; r <= 106; r += 24) {
        ctx.beginPath();
        ctx.arc(cx - 12, cy - 8, r, -Math.PI * 0.75, Math.PI * 0.65);
        ctx.stroke();
      }
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(cx + 38, cy + 32, 46, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + 70, cy + 64);
      ctx.lineTo(cx + 108, cy + 102);
      ctx.stroke();
    }
    ctx.restore();

    // Vertical divider bar
    ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.fillRect(512, 128, 4, h - 256);

    // ForenClue Wordmark
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 164px system-ui, -apple-system, Segoe UI, sans-serif';
    const forenText = 'Foren';
    const forenWidth = ctx.measureText(forenText).width;
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(forenText, 576, 260);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('Clue', 576 + forenWidth + 4, 260);

    // Subtitle + Lab identifier
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 40px monospace';
    ctx.fillText('DIGITAL FORENSICS & DFIR TRAINING LAB', 580, 392);

    ctx.fillStyle = '#22d3ee';
    ctx.font = 'bold 30px monospace';
    ctx.fillText('TRACEBASE · ROOM 04 · COLD BOOT WORKSTATION', 580, 462);
  };

  drawBasePlaque();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy || 1);
  tex.needsUpdate = true;

  // Composite the crisp same-origin ForenClue app emblem onto the plaque once loaded
  if (typeof Image !== 'undefined') {
    const img = new Image();
    img.src = '/icon-512x512.png';
    img.onload = () => {
      drawBasePlaque(img);
      tex.needsUpdate = true;
    };
  }

  return tex;
}

function makeProtocolPosterTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(512, 640, maxAnisotropy, (ctx, w, h) => {
    ctx.fillStyle = '#0c1526';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6;
    ctx.strokeRect(16, 16, w - 32, h - 32);

    ctx.fillStyle = '#22d3ee';
    ctx.font = 'bold 28px monospace';
    ctx.fillText('FORENCLUE SOP-04', 44, 72);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText('COLD BOOT TRIAGE', 44, 124);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(44, 152, w - 88, 3);

    const rules = [
      '01. Ground wrist strap to ESD mat',
      '02. Document all serial & evidence tags',
      '03. Verify motherboard & slot keying',
      '04. Seat CPU, RAM, NVMe, GPU safely',
      '05. Connect PSU & cooling airflow',
      '06. Capture SHA-256 chain-of-custody',
    ];
    ctx.font = '22px monospace';
    rules.forEach((line, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? '#e2e8f0' : '#94a3b8';
      ctx.fillText(line, 44, 210 + idx * 62);
    });

    ctx.fillStyle = '#0f293a';
    ctx.fillRect(44, h - 98, w - 88, 52);
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('SYNTHETIC TRAINING ENVIRONMENT', 64, h - 65);
  });
}

function makeTriageWhiteboardTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(1024, 512, maxAnisotropy, (ctx, w, h) => {
    ctx.fillStyle = '#0d192b';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, w - 20, h - 20);

    ctx.fillStyle = '#22d3ee';
    ctx.font = 'bold 30px monospace';
    ctx.fillText('TRACEBASE // CASE LOG CB-014', 46, 68);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '24px monospace';
    ctx.fillText('WORKSTATION ASSET : LAB-WS-014', 46, 134);
    ctx.fillText('EVIDENCE PACKAGE  : cold_boot_evidence.txt', 46, 178);
    ctx.fillText('LAB STATION       : FORENCLUE ROOM 04', 46, 222);

    ctx.strokeStyle = '#1e3a5f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(46, 260);
    ctx.lineTo(w - 46, 260);
    ctx.stroke();

    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('HARDWARE CHECKLIST:', 46, 310);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '22px monospace';
    ctx.fillText('[x] Motherboard  [x] CPU  [x] RAM  [x] NVMe SSD', 46, 362);
    ctx.fillText('[x] Graphics GPU [x] 650W PSU  [x] Cooling Fan', 46, 408);
  });
}

function makeEvidenceLockerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(512, 512, maxAnisotropy, (ctx, w, h) => {
    ctx.fillStyle = '#182234';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#090e18';
    ctx.lineWidth = 6;
    const cols = 2;
    const rows = 3;
    const cw = w / cols;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cw;
        const y = r * rh;
        ctx.fillStyle = '#1f2b40';
        ctx.fillRect(x + 8, y + 8, cw - 16, rh - 16);
        ctx.strokeRect(x + 8, y + 8, cw - 16, rh - 16);
        // Locker number badge
        ctx.fillStyle = '#0b1220';
        ctx.fillRect(x + 24, y + 22, 68, 30);
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 18px monospace';
        ctx.fillText(`E-0${r * cols + c + 1}`, x + 33, y + 43);
        // Vent slats
        ctx.fillStyle = '#0b1220';
        for (let v = 0; v < 3; v++) {
          ctx.fillRect(x + cw - 76, y + 24 + v * 12, 46, 5);
        }
        // Latch handle
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(x + cw - 34, y + rh / 2 - 14, 12, 28);
      }
    }
  });
}

export function buildColdBootLabScene(
  scene: THREE.Scene,
  maxAnisotropy: number,
  slots: ColdBootSlotSpec[]
): ColdBootSceneRefs {
  const fanBlades: THREE.Object3D[] = [];

  // 1. Full Enclosed 3D Forensic Laboratory Architecture (8.8m W x 7.6m D x 3.65m H)
  const roomW = 8.8;
  const roomD = 7.6;
  const roomH = 3.65;
  const wallBackZ = -2.65;
  const wallFrontZ = wallBackZ + roomD; // +4.95
  const wallLeftX = -roomW / 2; // -4.4
  const wallRightX = roomW / 2; // +4.4

  const floorTex = makeFloorTileTexture(maxAnisotropy);
  floorTex.wrapS = THREE.RepeatWrapping;
  floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(6, 5);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(roomW, roomD),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.78, metalness: 0.14 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, (wallBackZ + wallFrontZ) / 2);
  floor.receiveShadow = true;
  scene.add(floor);

  // Ceiling
  const ceilingMat = new THREE.MeshStandardMaterial({ color: 0x0d1422, roughness: 0.88, metalness: 0.12 });
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, roomH, (wallBackZ + wallFrontZ) / 2);
  scene.add(ceiling);

  // Ceiling recessed LED light bays
  const ledFixtureMat = new THREE.MeshStandardMaterial({ color: 0x162033, roughness: 0.4, metalness: 0.75 });
  const ledPanelMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.05,
    roughness: 0.2,
  });
  [-1.1, 0.9, 2.9].forEach((cz) => {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 0.36), ledFixtureMat);
    housing.position.set(0, roomH - 0.04, cz);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.02, 0.24), ledPanelMat);
    panel.position.set(0, roomH - 0.085, cz);
    scene.add(housing, panel);
  });

  // Baseboards & Upper Wall Trim
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x141e30, roughness: 0.8, metalness: 0.1 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x243248, roughness: 0.45, metalness: 0.65 });
  const panelMat = new THREE.MeshStandardMaterial({ color: 0x1a263b, roughness: 0.74, metalness: 0.14 });

  // Back Wall (z = -2.65)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(roomW, roomH, 0.16), wallMat);
  backWall.position.set(0, roomH / 2, wallBackZ);
  backWall.receiveShadow = true;
  scene.add(backWall);

  for (let px = -3.6; px <= 3.6; px += 1.44) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.28, 3.05, 0.05), panelMat);
    panel.position.set(px, 1.82, wallBackZ + 0.09);
    panel.receiveShadow = true;
    scene.add(panel);
  }

  // Prominent Illuminated ForenClue Logo Plaque on Back Wall (clearly visible above bench monitor)
  const forenClueLogoTex = makeForenClueWallLogoTexture(maxAnisotropy);
  const logoPlaqueGroup = new THREE.Group();
  logoPlaqueGroup.position.set(0, 2.34, wallBackZ + 0.14);

  const logoBackGlow = new THREE.Mesh(
    new THREE.BoxGeometry(2.58, 0.88, 0.025),
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x0891b2,
      emissiveIntensity: 0.85,
      roughness: 0.3,
    })
  );
  logoBackGlow.position.set(0, 0, -0.01);

  const logoFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.48, 0.80, 0.045),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.78 })
  );

  const logoFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.40, 0.74),
    new THREE.MeshStandardMaterial({
      map: forenClueLogoTex,
      emissive: 0xffffff,
      emissiveMap: forenClueLogoTex,
      emissiveIntensity: 0.42,
      roughness: 0.32,
      metalness: 0.18,
    })
  );
  logoFace.position.set(0, 0, 0.026);
  logoPlaqueGroup.add(logoBackGlow, logoFrame, logoFace);
  scene.add(logoPlaqueGroup);

  // Rear Wall (z = +4.95, behind player)
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(roomW, roomH, 0.16), wallMat);
  frontWall.position.set(0, roomH / 2, wallFrontZ);
  frontWall.receiveShadow = true;
  scene.add(frontWall);

  for (let px = -3.6; px <= 3.6; px += 1.44) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.28, 3.05, 0.05), panelMat);
    panel.position.set(px, 1.82, wallFrontZ - 0.09);
    scene.add(panel);
  }

  // Forensic Triage Whiteboard on Rear Wall
  const whiteboardTex = makeTriageWhiteboardTexture(maxAnisotropy);
  const whiteboardFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.28, 1.18, 0.05),
    trimMat
  );
  whiteboardFrame.position.set(0.4, 1.75, wallFrontZ - 0.12);
  const whiteboardFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.16, 1.08),
    new THREE.MeshStandardMaterial({
      map: whiteboardTex,
      emissive: 0xffffff,
      emissiveMap: whiteboardTex,
      emissiveIntensity: 0.25,
      roughness: 0.35,
    })
  );
  whiteboardFace.rotation.y = Math.PI;
  whiteboardFace.position.set(0.4, 1.75, wallFrontZ - 0.15);
  scene.add(whiteboardFrame, whiteboardFace);

  // Left Wall (x = -4.4) with Observation Glass Window & Corridor Depth
  const leftWallLower = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.25, roomD), wallMat);
  leftWallLower.position.set(wallLeftX, 0.625, (wallBackZ + wallFrontZ) / 2);
  const leftWallUpper = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.0, roomD), wallMat);
  leftWallUpper.position.set(wallLeftX, roomH - 0.5, (wallBackZ + wallFrontZ) / 2);
  const leftPillarBack = new THREE.Mesh(new THREE.BoxGeometry(0.18, roomH, 2.2), wallMat);
  leftPillarBack.position.set(wallLeftX, roomH / 2, wallBackZ + 1.1);
  const leftPillarFront = new THREE.Mesh(new THREE.BoxGeometry(0.18, roomH, 2.3), wallMat);
  leftPillarFront.position.set(wallLeftX, roomH / 2, wallFrontZ - 1.15);
  scene.add(leftWallLower, leftWallUpper, leftPillarBack, leftPillarFront);

  // Observation Window Glass + Mullions + Recessed Hallway Backdrop
  const obsCorridorWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, roomH, 4.2),
    new THREE.MeshStandardMaterial({ color: 0x0b1526, roughness: 0.7 })
  );
  obsCorridorWall.position.set(wallLeftX - 0.75, roomH / 2, 1.0);
  const obsGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(3.1, 1.4),
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.22,
      roughness: 0.1,
      metalness: 0.25,
      side: THREE.DoubleSide,
    })
  );
  obsGlass.rotation.y = Math.PI / 2;
  obsGlass.position.set(wallLeftX + 0.04, 1.95, 1.05);
  const obsMullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.44, 0.08), trimMat);
  obsMullion.position.set(wallLeftX + 0.06, 1.95, 1.05);
  scene.add(obsCorridorWall, obsGlass, obsMullion);

  // ForenClue SOP Poster on Left Wall
  const posterTex = makeProtocolPosterTexture(maxAnisotropy);
  const posterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.88, 1.12),
    new THREE.MeshStandardMaterial({ map: posterTex, roughness: 0.45 })
  );
  posterMesh.rotation.y = Math.PI / 2;
  posterMesh.position.set(wallLeftX + 0.11, 1.85, 3.6);
  scene.add(posterMesh);

  // Side Storage Counter on Left
  const leftCounter = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.88, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x182234, roughness: 0.5, metalness: 0.55 })
  );
  leftCounter.position.set(wallLeftX + 0.46, 0.44, 1.35);
  leftCounter.castShadow = true;
  leftCounter.receiveShadow = true;
  scene.add(leftCounter);

  // Right Wall (x = +4.4) with Cleanroom Double Doors & Evidence Lockers
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, roomH, roomD), wallMat);
  rightWall.position.set(wallRightX, roomH / 2, (wallBackZ + wallFrontZ) / 2);
  rightWall.receiveShadow = true;
  scene.add(rightWall);

  // Cleanroom Double Doors (x = wallRightX - 0.08, z = 0.7)
  const doorGroup = new THREE.Group();
  doorGroup.position.set(wallRightX - 0.10, 0, 0.55);
  doorGroup.rotation.y = -Math.PI / 2;
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.05, 2.42, 0.08), trimMat);
  doorFrame.position.set(0, 1.21, 0);
  const doorLeafMat = new THREE.MeshStandardMaterial({ color: 0x2a3950, roughness: 0.42, metalness: 0.48 });
  const doorWindowMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.35,
    roughness: 0.15,
  });
  [-0.47, 0.47].forEach((dx) => {
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.90, 2.28, 0.06), doorLeafMat);
    leaf.position.set(dx, 1.15, 0.03);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.96), doorWindowMat);
    pane.position.set(dx, 1.48, 0.065);
    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.22, 0.04),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.85 })
    );
    handle.position.set(dx > 0 ? dx - 0.32 : dx + 0.32, 1.05, 0.08);
    doorGroup.add(leaf, pane, handle);
  });
  // RFID Keycard Access Pad next to door
  const badgePad = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.22, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.4, metalness: 0.6 })
  );
  badgePad.position.set(1.22, 1.32, 0.03);
  const badgeLed = new THREE.Mesh(
    new THREE.PlaneGeometry(0.08, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x22d3ee, emissiveIntensity: 1.4 })
  );
  badgeLed.position.set(1.22, 1.34, 0.055);
  doorGroup.add(doorFrame, badgePad, badgeLed);
  scene.add(doorGroup);

  // Evidence Locker Bank on Right Wall (z = 3.15)
  const lockerTex = makeEvidenceLockerTexture(maxAnisotropy);
  const lockerBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.64, 2.15, 1.42),
    new THREE.MeshStandardMaterial({ color: 0x162032, roughness: 0.48, metalness: 0.68 })
  );
  lockerBody.position.set(wallRightX - 0.42, 1.075, 3.15);
  lockerBody.castShadow = true;
  lockerBody.receiveShadow = true;
  const lockerFront = new THREE.Mesh(
    new THREE.PlaneGeometry(1.38, 2.10),
    new THREE.MeshStandardMaterial({ map: lockerTex, roughness: 0.4, metalness: 0.55 })
  );
  lockerFront.rotation.y = -Math.PI / 2;
  lockerFront.position.set(wallRightX - 0.745, 1.075, 3.15);
  scene.add(lockerBody, lockerFront);

  // Rolling Lab Stool (Right/Rear open floor)
  const stoolGroup = new THREE.Group();
  stoolGroup.position.set(-1.95, 0, 2.95);
  const stoolSeat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.07, 24),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.2 })
  );
  stoolSeat.position.set(0, 0.56, 0);
  const stoolPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 0.48, 12),
    trimMat
  );
  stoolPost.position.set(0, 0.30, 0);
  const stoolBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.26, 0.04, 16),
    trimMat
  );
  stoolBase.position.set(0, 0.04, 0);
  stoolGroup.add(stoolSeat, stoolPost, stoolBase);
  scene.add(stoolGroup);

  // Server Rack in Background Left
  const rackTex = makeServerRackTexture(maxAnisotropy);
  const serverRack = new THREE.Group();
  serverRack.position.set(-2.72, 1.35, -1.92);
  const rackBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 2.7, 0.82),
    new THREE.MeshStandardMaterial({ color: 0x090e18, roughness: 0.45, metalness: 0.72 })
  );
  rackBody.castShadow = true;
  rackBody.receiveShadow = true;
  const rackFront = new THREE.Mesh(
    new THREE.PlaneGeometry(0.82, 2.5),
    new THREE.MeshStandardMaterial({
      map: rackTex,
      emissive: 0x0e7490,
      emissiveMap: rackTex,
      emissiveIntensity: 0.65,
      roughness: 0.4,
    })
  );
  rackFront.position.set(0, 0, 0.415);
  serverRack.add(rackBody, rackFront);
  scene.add(serverRack);

  // Storage Drawers in Background Right
  const cabinet = new THREE.Group();
  cabinet.position.set(2.85, 0.65, -1.92);
  const cabBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.35, 1.3, 0.72),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.65 })
  );
  cabBody.castShadow = true;
  cabBody.receiveShadow = true;
  cabinet.add(cabBody);

  const drawerMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.7 });
  for (let row = 0; row < 4; row++) {
    const drawer = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.25, 0.04), drawerMat);
    drawer.position.set(0, -0.42 + row * 0.28, 0.365);
    cabinet.add(drawer);
  }
  scene.add(cabinet);

  // 2. Workbench + Anti-Static Mat
  const benchGroup = new THREE.Group();
  const benchTop = new THREE.Mesh(
    new THREE.BoxGeometry(3.85, 0.08, 1.75),
    new THREE.MeshStandardMaterial({ color: 0x263144, roughness: 0.62, metalness: 0.25 })
  );
  benchTop.position.set(0, 0.90, 0.08);
  benchTop.receiveShadow = true;
  benchTop.castShadow = true;
  benchGroup.add(benchTop);

  // Steel Legs
  const legMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.8 });
  [
    [-1.78, -0.68],
    [1.78, -0.68],
    [-1.78, 0.84],
    [1.78, 0.84],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.86, 0.08), legMat);
    leg.position.set(lx, 0.43, lz);
    leg.castShadow = true;
    benchGroup.add(leg);
  });

  // ESD Mat on left/center bench
  const esdTex = makeEsdMatTexture(maxAnisotropy);
  const esdMatMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 1.08),
    new THREE.MeshStandardMaterial({
      map: esdTex,
      roughness: 0.78,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  esdMatMesh.rotation.x = -Math.PI / 2;
  esdMatMesh.position.set(-0.62, 0.942, 0.28);
  esdMatMesh.receiveShadow = true;
  benchGroup.add(esdMatMesh);

  // Cable tray along rear of workbench
  const cableTray = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.05, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6, metalness: 0.55 })
  );
  cableTray.position.set(0, 0.96, -0.68);
  benchGroup.add(cableTray);

  // Sealed Evidence Bags + Tan Case File on far left of bench
  const caseFolderGroup = new THREE.Group();
  caseFolderGroup.position.set(-1.58, 0.945, 0.58);
  caseFolderGroup.rotation.y = 0.18;
  const folderTex = makeFolderTexture(maxAnisotropy);
  const folderMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.018, 0.36),
    new THREE.MeshStandardMaterial({ map: folderTex, roughness: 0.78, metalness: 0.02 })
  );
  folderMesh.position.set(0, 0.009, 0);
  folderMesh.castShadow = true;
  folderMesh.userData.action = 'open_case_file';
  caseFolderGroup.add(folderMesh);
  benchGroup.add(caseFolderGroup);

  // Two clear sealed evidence bags
  const bagMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    transparent: true,
    opacity: 0.36,
    roughness: 0.2,
    metalness: 0.1,
  });
  [-1.56, -1.26].forEach((bx, idx) => {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.022, 0.24), bagMat);
    bag.position.set(bx, 0.952, -0.22 + idx * 0.06);
    bag.rotation.y = idx === 0 ? -0.14 : 0.22;
    const tagStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.024, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6 })
    );
    tagStrip.position.set(0, 0.001, -0.09);
    bag.add(tagStrip);
    benchGroup.add(bag);
  });

  // Overhead Linear Task Lamp Bar (suspended cleanly above wall logo sightline)
  const lampHousing = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.05, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.85 })
  );
  lampHousing.position.set(0, 2.74, 0.05);
  const lampDiffuser = new THREE.Mesh(
    new THREE.BoxGeometry(2.48, 0.015, 0.1),
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.3,
      roughness: 0.2,
    })
  );
  lampDiffuser.position.set(0, 2.71, 0.05);
  [-1.15, 1.15].forEach((rx) => {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.92, 8), trimMat);
    rod.position.set(rx, 3.20, 0.05);
    scene.add(rod);
  });
  scene.add(lampHousing, lampDiffuser);

  scene.add(benchGroup);

  // 3. Large Inspection Monitor (Center Back)
  const monitorGroup = new THREE.Group();
  monitorGroup.position.set(-0.18, 0.94, -0.45);
  monitorGroup.rotation.y = 0.08;

  const standBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.2, 0.022, 28),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.82 })
  );
  standBase.position.set(0, 0.011, 0);
  const standNeck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.032, 0.44, 16),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.85 })
  );
  standNeck.position.set(0, 0.23, -0.04);

  const bezel = new THREE.Mesh(
    new THREE.BoxGeometry(1.18, 0.72, 0.045),
    new THREE.MeshStandardMaterial({ color: 0x0b1220, roughness: 0.35, metalness: 0.65 })
  );
  bezel.position.set(0, 0.56, 0);
  bezel.castShadow = true;
  bezel.userData.action = 'focus_monitor';

  const monitorCanvas = document.createElement('canvas');
  monitorCanvas.width = 1024;
  monitorCanvas.height = 640;
  const monitorTexture = new THREE.CanvasTexture(monitorCanvas);
  monitorTexture.colorSpace = THREE.SRGBColorSpace;
  monitorTexture.anisotropy = Math.min(8, maxAnisotropy || 1);

  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.11, 0.65),
    new THREE.MeshStandardMaterial({
      map: monitorTexture,
      emissive: 0xffffff,
      emissiveMap: monitorTexture,
      emissiveIntensity: 0.72,
      roughness: 0.22,
      metalness: 0.1,
    })
  );
  screenMesh.position.set(0, 0.56, 0.025);
  screenMesh.userData.action = 'focus_monitor';

  monitorGroup.add(standBase, standNeck, bezel, screenMesh);
  updateMonitorCanvas(monitorCanvas, monitorTexture, 'assembling', 0, 0);
  scene.add(monitorGroup);

  // 4. Open Desktop Computer Case (Right side of bench)
  const chassisGroup = new THREE.Group();
  chassisGroup.position.set(1.18, 1.30, 0.08);
  chassisGroup.rotation.y = -0.32;

  const caseMetalMat = new THREE.MeshStandardMaterial({
    color: 0x263142,
    roughness: 0.38,
    metalness: 0.78,
  });
  const caseInnerMat = new THREE.MeshStandardMaterial({
    color: 0x111927,
    roughness: 0.55,
    metalness: 0.45,
  });

  // Outer panels leaving +Z open to camera
  const backPlate = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.70, 0.03), caseInnerMat);
  backPlate.position.set(0, 0, -0.19);
  backPlate.receiveShadow = true;

  const bottomPlate = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.03, 0.40), caseMetalMat);
  bottomPlate.position.set(0, -0.345, 0);
  bottomPlate.castShadow = true;

  const topPlate = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.03, 0.40), caseMetalMat);
  topPlate.position.set(0, 0.345, 0);
  topPlate.castShadow = true;

  const rearPlate = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.70, 0.40), caseMetalMat);
  rearPlate.position.set(-0.405, 0, 0);
  rearPlate.castShadow = true;

  const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.70, 0.40), caseMetalMat);
  frontPlate.position.set(0.40, 0, 0);
  frontPlate.castShadow = true;

  // Power LED strip on front bezel
  const powerLedMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.3,
  });
  const powerLed = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.08, 0.03), powerLedMat);
  powerLed.position.set(0.418, 0.22, 0.16);
  powerLed.userData.action = 'power_button';

  // PSU divider shroud
  const shroudShelf = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.015, 0.34), caseInnerMat);
  shroudShelf.position.set(-0.22, -0.16, 0);

  chassisGroup.add(backPlate, bottomPlate, topPlate, rearPlate, frontPlate, powerLed, shroudShelf);

  // Interactive Slot Target Highlights inside Chassis
  const slotHighlights: Record<string, THREE.Mesh> = {};
  const slotOutlines: Record<string, THREE.LineSegments> = {};

  for (const slot of slots) {
    const boxGeo = new THREE.BoxGeometry(slot.size[0], slot.size[1], slot.size[2]);
    const highlightMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
    });
    const highlightMesh = new THREE.Mesh(boxGeo, highlightMat);
    highlightMesh.position.set(slot.position[0], slot.position[1], slot.position[2]);
    highlightMesh.userData.slotId = slot.id;
    chassisGroup.add(highlightMesh);
    slotHighlights[slot.id] = highlightMesh;

    const edges = new THREE.EdgesGeometry(boxGeo);
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.38,
    });
    const outline = new THREE.LineSegments(edges, lineMat);
    outline.position.copy(highlightMesh.position);
    chassisGroup.add(outline);
    slotOutlines[slot.id] = outline;
  }

  scene.add(chassisGroup);

  // 5. Build the 7 Inspectable Computer Parts
  const pcbTex = makePcbTexture(maxAnisotropy);
  const partGroups: Record<ColdBootPartId, THREE.Group> = {
    motherboard: buildMotherboard(pcbTex),
    cpu: buildCpu(maxAnisotropy),
    ram: buildRam(),
    ssd: buildSsd(maxAnisotropy),
    gpu: buildGpu(fanBlades),
    psu: buildPsu(maxAnisotropy),
    fan: buildCoolingFan(fanBlades),
  };

  Object.values(partGroups).forEach((group) => scene.add(group));

  return {
    partGroups,
    slotHighlights,
    slotOutlines,
    chassisGroup,
    fanBlades,
    powerLedMat,
    monitorCanvas,
    monitorTexture,
    caseFolderGroup,
    monitorGroup,
  };
}
