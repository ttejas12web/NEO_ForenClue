export type ColdBootPartId =
  | 'motherboard'
  | 'cpu'
  | 'ram'
  | 'ssd'
  | 'gpu'
  | 'psu'
  | 'fan';

export type ColdBootSlotId =
  | 'slot-motherboard'
  | 'slot-cpu'
  | 'slot-ram'
  | 'slot-ssd'
  | 'slot-gpu'
  | 'slot-psu'
  | 'slot-fan';

export type ColdBootPhase =
  | 'assembling'
  | 'ready_to_boot'
  | 'booting'
  | 'evidence_ready'
  | 'completed';

export interface ColdBootPartSpec {
  id: ColdBootPartId;
  name: string;
  shortCode: string;
  compatibleSlotId: ColdBootSlotId;
  requiresMotherboard: boolean;
  description: string;
  evidenceTag: string;
  benchPosition: [number, number, number];
  benchRotation: [number, number, number];
  installedPosition: [number, number, number];
  installedRotation: [number, number, number];
}

export interface ColdBootSlotSpec {
  id: ColdBootSlotId;
  label: string;
  acceptsPartId: ColdBootPartId;
  position: [number, number, number];
  size: [number, number, number];
  hint: string;
}

export interface ColdBootHintItem {
  id: string;
  title: string;
  concept: string;
  guidance: string;
}

export interface ColdBootAnswerInput {
  assetId: string;
  acquisitionTime: string;
  checksum: string;
}

export interface ColdBootAnswerCheck {
  allCorrect: boolean;
  fields: {
    assetId: { valid: boolean; message: string };
    acquisitionTime: { valid: boolean; message: string };
    checksum: { valid: boolean; message: string };
  };
}

export const COLD_BOOT_CASE_BRIEF = {
  title: 'Tracebase: Cold Boot',
  subtitle: 'Hardware Triage & Volatile Evidence Recovery Simulation',
  incidentBrief:
    'A workstation was recovered after an incident. Rebuild the lab machine from the supplied components, then recover the training evidence package. All evidence in this room is synthetic.',
  xpReward: 250,
  objectives: [
    'Inspect all 7 bench components and read each evidence tag to understand its forensic role.',
    'Install the ATX Motherboard, Power Supply, and Cooling Fan into the open chassis.',
    'Seat the CPU, RAM stick, NVMe SSD, and Graphics Card into their compatible motherboard slots.',
    'Power on the rebuilt workstation, download cold_boot_evidence.txt, and verify its metadata.',
  ],
};

// Chassis origin in world space is (1.35, 0.92, 0.08).
// Installed positions below are in chassis-local coordinates for clean mounting.
export const COLD_BOOT_PARTS: ColdBootPartSpec[] = [
  {
    id: 'motherboard',
    name: 'ATX Motherboard',
    shortCode: 'MB-ATX',
    compatibleSlotId: 'slot-motherboard',
    requiresMotherboard: false,
    description:
      'Main printed circuit board connecting the processor, memory channels, storage bays, and expansion cards.',
    evidenceTag:
      'Houses the UEFI/BIOS firmware, Real-Time Clock (RTC) offset, and hardware UUIDs used to verify system identity and clock skew.',
    benchPosition: [-0.88, 0.942, 0.16],
    benchRotation: [0, 0.08, 0],
    installedPosition: [0.02, 0.02, -0.165],
    installedRotation: [Math.PI / 2, 0, 0],
  },
  {
    id: 'cpu',
    name: 'Desktop Processor (CPU)',
    shortCode: 'CPU-LGA',
    compatibleSlotId: 'slot-cpu',
    requiresMotherboard: true,
    description:
      'Central processor mounted inside the LGA socket beneath the heatsink or cooling loop.',
    evidenceTag:
      'Executes instructions and exposes hardware security states (TPM, virtualization flags) relevant to anti-tamper and execution checks.',
    benchPosition: [-0.14, 0.942, 0.50],
    benchRotation: [0, -0.15, 0],
    installedPosition: [-0.03, 0.08, -0.145],
    installedRotation: [Math.PI / 2, 0, 0],
  },
  {
    id: 'ram',
    name: 'DDR5 Memory Stick (RAM)',
    shortCode: 'DIMM-16G',
    compatibleSlotId: 'slot-ram',
    requiresMotherboard: true,
    description:
      'High-speed volatile system memory module seated vertically into the DIMM channel.',
    evidenceTag:
      'Volatile memory holds active processes, network sockets, and encryption keys until power loss—the core focus of "cold boot" acquisition.',
    benchPosition: [-0.32, 0.942, 0.04],
    benchRotation: [0, 0.22, 0],
    installedPosition: [0.12, 0.08, -0.142],
    installedRotation: [Math.PI / 2, 0, Math.PI / 2],
  },
  {
    id: 'ssd',
    name: 'M.2 NVMe Solid-State Drive',
    shortCode: 'NVME-1TB',
    compatibleSlotId: 'slot-ssd',
    requiresMotherboard: true,
    description:
      'Compact flash storage blade that attaches directly to the motherboard M.2 slot.',
    evidenceTag:
      'Non-volatile storage preserves OS event logs, user artifacts, and deleted file blocks—always imaged through a write-blocker in real cases.',
    benchPosition: [-0.42, 0.942, 0.44],
    benchRotation: [0, -0.28, 0],
    installedPosition: [-0.02, 0.01, -0.142],
    installedRotation: [Math.PI / 2, 0, 0],
  },
  {
    id: 'gpu',
    name: 'PCIe Graphics Card (GPU)',
    shortCode: 'GPU-X16',
    compatibleSlotId: 'slot-gpu',
    requiresMotherboard: true,
    description:
      'Dual-fan expansion card providing video output through the reinforced PCIe x16 slot.',
    evidenceTag:
      'Dedicated video memory (VRAM) can temporarily retain recently displayed frames or terminal buffers prior to full capacitor discharge.',
    benchPosition: [0.16, 0.942, 0.28],
    benchRotation: [0, -0.2, 0],
    installedPosition: [-0.04, -0.075, -0.065],
    installedRotation: [0, 0, 0],
  },
  {
    id: 'psu',
    name: 'Modular Power Supply (PSU)',
    shortCode: 'PSU-650W',
    compatibleSlotId: 'slot-psu',
    requiresMotherboard: false,
    description:
      'Converts AC wall voltage into regulated DC rails inside the lower rear power shroud.',
    evidenceTag:
      'Unexplained power-rail cuts or brownouts explain corrupted filesystem journals and partial log flushes in forensic timelines.',
    benchPosition: [-1.42, 0.942, 0.14],
    benchRotation: [0, 0.16, 0],
    installedPosition: [-0.26, -0.33, -0.02],
    installedRotation: [0, 0, 0],
  },
  {
    id: 'fan',
    name: '120mm Chassis Cooling Fan',
    shortCode: 'FAN-120',
    compatibleSlotId: 'slot-fan',
    requiresMotherboard: false,
    description:
      'Exhaust fan mounted on the rear chassis grille to draw heat away from the CPU and VRM.',
    evidenceTag:
      'Functional cooling prevents thermal throttling or forced shutdowns while examiners capture volatile memory and disk images.',
    benchPosition: [-0.90, 0.942, 0.58],
    benchRotation: [0, -0.08, 0],
    installedPosition: [-0.385, 0.12, 0.0],
    installedRotation: [0, 0, -Math.PI / 2],
  },
];

// Slot positions are in chassis-local coordinates relative to chassis group (1.18, 1.30, 0.08)
export const COLD_BOOT_SLOTS: ColdBootSlotSpec[] = [
  {
    id: 'slot-motherboard',
    label: 'ATX Motherboard Tray',
    acceptsPartId: 'motherboard',
    position: [0.02, 0.02, -0.155],
    size: [0.46, 0.44, 0.05],
    hint: 'The wide backplate standoffs inside the upper main bay hold the ATX Motherboard.',
  },
  {
    id: 'slot-cpu',
    label: 'CPU LGA Socket',
    acceptsPartId: 'cpu',
    position: [-0.03, 0.08, -0.12],
    size: [0.14, 0.14, 0.05],
    hint: 'Centered in the upper half of the motherboard inside the square retention bracket.',
  },
  {
    id: 'slot-ram',
    label: 'DDR5 DIMM Channel',
    acceptsPartId: 'ram',
    position: [0.12, 0.08, -0.105],
    size: [0.09, 0.24, 0.07],
    hint: 'Vertical memory banks directly to the right of the CPU socket.',
  },
  {
    id: 'slot-ssd',
    label: 'M.2 NVMe Bay',
    acceptsPartId: 'ssd',
    position: [-0.02, 0.01, -0.12],
    size: [0.18, 0.07, 0.05],
    hint: 'Horizontal M.2 mount seated between the CPU socket and the PCIe graphics slot.',
  },
  {
    id: 'slot-gpu',
    label: 'PCIe x16 Slot',
    acceptsPartId: 'gpu',
    position: [-0.04, -0.07, -0.05],
    size: [0.34, 0.09, 0.17],
    hint: 'Long reinforced expansion slot in the lower half of the motherboard facing the rear I/O.',
  },
  {
    id: 'slot-psu',
    label: 'Lower PSU Bay',
    acceptsPartId: 'psu',
    position: [-0.26, -0.26, -0.02],
    size: [0.24, 0.16, 0.23],
    hint: 'Bottom-left rear chamber of the tower chassis with the AC inlet cutout.',
  },
  {
    id: 'slot-fan',
    label: 'Rear 120mm Fan Mount',
    acceptsPartId: 'fan',
    position: [-0.365, 0.12, 0.0],
    size: [0.06, 0.20, 0.20],
    hint: 'Upper-left rear exhaust vent beside the motherboard I/O shield.',
  },
];

export const COLD_BOOT_HINTS: ColdBootHintItem[] = [
  {
    id: 'hint-1',
    title: 'Hint 1 · Build Foundation First',
    concept: 'Chassis vs. Motherboard Mounting',
    guidance:
      'Start with components that bolt directly to the metal chassis: the ATX Motherboard, Modular Power Supply (PSU), and 120mm Cooling Fan. Board-mounted parts (CPU, RAM, SSD, GPU) cannot seat until the Motherboard is installed.',
  },
  {
    id: 'hint-2',
    title: 'Hint 2 · Match Connectors & Labels',
    concept: 'Physical Keying & Slot Zones',
    guidance:
      'Hold or pick up a component to illuminate all seven chassis bays. Compatible slots glow bright cyan; notice how the tall vertical DIMM channel sits right beside the square CPU socket, while the long PCIe x16 slot sits below the M.2 NVMe bay.',
  },
  {
    id: 'hint-3',
    title: 'Hint 3 · Reading the Recovery Package',
    concept: 'Asset ID, UTC Timestamp & SHA-256 Verification',
    guidance:
      'After clicking "Power on", download or open cold_boot_evidence.txt. Look in the top header block for the exact Asset ID (LAB-WS-###), the UTC acquisition timestamp, and the 64-character SHA-256 digest used to prove integrity.',
  },
];

export const COLD_BOOT_EVIDENCE = {
  filename: 'cold_boot_evidence.txt',
  assetId: 'LAB-WS-014',
  acquisitionTime: '2026-04-18 09:42 UTC',
  checksum: '9f2c7a1d4b6e8c0f3a5d7b9e1c4f6a8d2b5e7c9f0a3d6b8e1c4f7a9d2b5e6c8f',
} as const;

export const COLD_BOOT_BOOT_LOG_LINES = [
  'TRACEBASE RECOVERY CONSOLE :: COLD BOOT TRIAGE',
  'POST Check ............ 7 / 7 Hardware Modules Verified',
  'UEFI RTC Clock ........ Synced (UTC)',
  'Memory Bus ............ DDR5 Single-Channel OK (Volatile Region Preserved)',
  'Storage Target ........ NVMe0 Read-Only Simulation Mount',
  `Workstation Asset ID .. ${COLD_BOOT_EVIDENCE.assetId}`,
  `Acquisition Time ...... ${COLD_BOOT_EVIDENCE.acquisitionTime}`,
  `Package SHA-256 ....... ${COLD_BOOT_EVIDENCE.checksum.slice(0, 32)}...`,
  'Status ................ SYNTHETIC EVIDENCE PACKAGE READY',
];

export function buildColdBootEvidenceFileContent(): string {
  return [
    '========================================================================',
    'TRACEBASE: COLD BOOT — SYNTHETIC TRAINING EVIDENCE PACKAGE',
    'NOTICE: Synthetic training data only. Fictional workstation & metrics.',
    '========================================================================',
    '',
    `Workstation Asset ID : ${COLD_BOOT_EVIDENCE.assetId}`,
    `Acquisition Time     : ${COLD_BOOT_EVIDENCE.acquisitionTime}`,
    `Acquisition Mode     : Simulated Read-Only Cold Boot Triage`,
    `Package File         : ${COLD_BOOT_EVIDENCE.filename}`,
    `SHA-256 Checksum     : ${COLD_BOOT_EVIDENCE.checksum}`,
    '',
    'Verified Hardware Manifest:',
    '  [OK] ATX Motherboard (MB-ATX) — RTC / UEFI state intact',
    '  [OK] Desktop Processor (CPU-LGA) — TPM state nominal',
    '  [OK] DDR5 Memory Stick (DIMM-16G) — Volatile buffer staged',
    '  [OK] M.2 NVMe SSD (NVME-1TB) — Partition table hash recorded',
    '  [OK] PCIe Graphics Card (GPU-X16) — Display output initialized',
    '  [OK] Modular Power Supply (PSU-650W) — Rails +12V/+5V/+3.3V stable',
    '  [OK] 120mm Cooling Fan (FAN-120) — Exhaust RPM nominal',
    '',
    'Synthetic Recovery Summary:',
    '  09:41:50 UTC  Workstation powered on after hardware rebuild',
    '  09:42:00 UTC  Synthetic acquisition snapshot sealed and hashed',
    '  09:42:04 UTC  Integrity digest verified for chain-of-custody review',
    '',
    '--- END OF SYNTHETIC TRAINING FILE ---',
  ].join('\n');
}

export function validatePartPlacement(
  partId: ColdBootPartId,
  slotId: ColdBootSlotId,
  placedMap: Partial<Record<ColdBootSlotId, ColdBootPartId>>
): { valid: boolean; reason: string } {
  const part = COLD_BOOT_PARTS.find((p) => p.id === partId);
  const slot = COLD_BOOT_SLOTS.find((s) => s.id === slotId);
  if (!part || !slot) {
    return { valid: false, reason: 'Invalid hardware part or chassis bay.' };
  }

  if (placedMap[slotId]) {
    return {
      valid: false,
      reason: `${slot.label} already holds a component. Click the placed part to remove it first.`,
    };
  }

  if (part.compatibleSlotId !== slotId) {
    return {
      valid: false,
      reason: `${part.name} does not fit into ${slot.label}. ${slot.hint}`,
    };
  }

  const motherboardPlaced = placedMap['slot-motherboard'] === 'motherboard';
  if (part.requiresMotherboard && !motherboardPlaced) {
    return {
      valid: false,
      reason: `Install the ATX Motherboard into the Motherboard Tray before seating the ${part.name}.`,
    };
  }

  return {
    valid: true,
    reason: `${part.name} seated securely in ${slot.label}.`,
  };
}

function normalizeText(value: string): string {
  return String(value || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function validateColdBootAnswers(input: ColdBootAnswerInput): ColdBootAnswerCheck {
  const assetNorm = normalizeText(input.assetId);
  const expectedAsset = COLD_BOOT_EVIDENCE.assetId.toLowerCase();
  const assetValid = assetNorm === expectedAsset;

  const timeNorm = normalizeText(input.acquisitionTime);
  const expectedTime = COLD_BOOT_EVIDENCE.acquisitionTime.toLowerCase();
  const timeValid =
    timeNorm === expectedTime ||
    timeNorm === '2026-04-18 09:42utc' ||
    timeNorm === '2026-04-18t09:42z';

  const hashNorm = normalizeText(input.checksum).replace(/[^a-f0-9]/g, '');
  const checksumValid = hashNorm === COLD_BOOT_EVIDENCE.checksum.toLowerCase();

  return {
    allCorrect: assetValid && timeValid && checksumValid,
    fields: {
      assetId: {
        valid: assetValid,
        message: assetValid
          ? 'Verified against recovery manifest.'
          : 'Check the "Workstation Asset ID" line near the top of cold_boot_evidence.txt (format: LAB-WS-###).',
      },
      acquisitionTime: {
        valid: timeValid,
        message: timeValid
          ? 'Acquisition UTC timestamp confirmed.'
          : 'Include the date, time, and UTC label exactly as recorded (YYYY-MM-DD HH:MM UTC).',
      },
      checksum: {
        valid: checksumValid,
        message: checksumValid
          ? 'SHA-256 package integrity digest matches.'
          : 'Copy the complete 64-character hexadecimal SHA-256 Checksum from cold_boot_evidence.txt.',
      },
    },
  };
}
