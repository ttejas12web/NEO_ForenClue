import dfWriteBlocker3dImg from '@/assets/images/df_nano3d_writeblocker_rig_1797341748793.jpg';
import dfWorkstation3dImg from '@/assets/images/df_lab_workstation_3d_1797339674585.jpg';
import dfVolatility3dImg from '@/assets/images/df_lab_volatility_3d_1797339673288.jpg';
import dfNtfsStorage3dImg from '@/assets/images/df_nano3d_ntfs_storage_1797341748631.jpg';
import dfMobileChipoff3dImg from '@/assets/images/df_lab_mobile_chipoff_3d_1797339675622.jpg';
import dfSqliteWal3dImg from '@/assets/images/df_nano3d_sqlite_wal_1797341748718.jpg';
import dfNetworkTap3dImg from '@/assets/images/df_nano3d_network_tap_1797341749561.jpg';

export type LabSkillLevel = 'beginner' | 'intermediate' | 'advanced';

export type LabStationId =
  | 'overview'
  | 'write-blocker'
  | 'nvme-faraday'
  | 'analysis-rig'
  | 'network-tap'
  | 'evidence-vault';

export type LabModuleId =
  | 'write-blocking'
  | 'hex-signatures'
  | 'volatility-ram'
  | 'ntfs-email'
  | 'sqlite-mobile'
  | 'network-pcap';

export interface ModelHotspot {
  id: string;
  xPercent: number;
  yPercent: number;
  label: string;
  detail: string;
}

export interface DigitalForensicsModule {
  id: LabModuleId;
  number: string;
  shortTitle: string;
  title: string;
  level: LabSkillLevel;
  levelLabel: string;
  standardRef: string;
  stationId: LabStationId;
  image: string;
  secondaryImage?: string;
  imageAlt: string;
  summary: string;
  examPearl: string;
  hotspots: ModelHotspot[];
  check: {
    question: string;
    options: string[];
    correctIndex: number;
    rationale: string;
  };
}

export const DF_STUDIO_MODULES: DigitalForensicsModule[] = [
  {
    id: 'write-blocking',
    number: '01',
    shortTitle: 'Write Blocking',
    title: 'Hardware Write-Blocking & Hash Integrity',
    level: 'beginner',
    levelLabel: 'Beginner',
    standardRef: 'ISO/IEC 27037 · BSA 2023 §63',
    stationId: 'write-blocker',
    image: dfWriteBlocker3dImg,
    imageAlt:
      'Photorealistic 3D forensic hardware write-blocker bridge with docked NVMe SSD and RF Faraday pouch',
    summary:
      'Hardware write blockers sit inline between suspect storage and the examiner machine, forwarding READ sectors while silently rejecting WRITE, FORMAT, and TRIM commands.',
    examPearl:
      'Pre-acquisition and post-acquisition SHA-256 hashes must match bit-for-bit before examination begins.',
    hotspots: [
      {
        id: 'wb-nvme',
        xPercent: 36,
        yPercent: 45,
        label: 'Docked Suspect NVMe SSD',
        detail:
          'Suspect flash drive connects strictly via the read-only host dock so Windows/Linux cannot update mount timestamps.',
      },
      {
        id: 'wb-led',
        xPercent: 18,
        yPercent: 64,
        label: 'Hardware Read-Only Lock LED',
        detail:
          'Active silicon write-blocking drops SCSI/NVMe write & TRIM opcodes before they ever reach the flash controller.',
      },
      {
        id: 'wb-faraday',
        xPercent: 78,
        yPercent: 68,
        label: 'RF Faraday Isolation Bag',
        detail:
          'Shields seized smartphones from cellular and Wi-Fi remote-wipe commands while preserving live RAM state.',
      },
    ],
    check: {
      question:
        'Why does mounting a suspect NVMe SSD directly to an OS without a write blocker compromise courtroom admissibility?',
      options: [
        'OS metadata writes alter sectors and break pre/post SHA-256 hash parity',
        'Write blockers are only required to speed up USB-C file transfers',
        'Direct mounting automatically encrypts user folders with BitLocker',
      ],
      correctIndex: 0,
      rationale:
        'Even mounting a drive read-write triggers OS journal/timestamp updates, changing the cryptographic SHA-256 hash.',
    },
  },
  {
    id: 'hex-signatures',
    number: '02',
    shortTitle: 'Magic Bytes',
    title: 'Hexadecimal File Signatures & Extension Spoofing',
    level: 'beginner',
    levelLabel: 'Beginner',
    standardRef: 'NIST SP 800-86 · File Carving',
    stationId: 'analysis-rig',
    image: dfWorkstation3dImg,
    imageAlt:
      'Photorealistic 3D dual-monitor digital forensics acquisition workstation with hardware bridge and evidence bag',
    summary:
      'File extensions like .jpg or .txt are trivially renamed by suspects. Forensic examiners read offset 0x00 hexadecimal magic bytes to determine the true binary format.',
    examPearl:
      'Memorize core headers: JPEG = FF D8 FF, PDF = 25 50 44 46 (%PDF), Windows PE/EXE = 4D 5A (MZ), ZIP/DOCX = 50 4B 03 04 (PK).',
    hotspots: [
      {
        id: 'hex-rig',
        xPercent: 34,
        yPercent: 34,
        label: 'Read-Only Examiner Workstation',
        detail:
          'Always inspects verified .E01 / .dd clones—never the original seized exhibit—using hex viewers and file carvers.',
      },
      {
        id: 'hex-bridge',
        xPercent: 71,
        yPercent: 40,
        label: 'Inline Forensic Acquisition Bridge',
        detail:
          'Streams verified bitstream sectors to the dual-monitor rig while calculating MD5 + SHA-256 hashes in parallel.',
      },
      {
        id: 'hex-bag',
        xPercent: 86,
        yPercent: 52,
        label: 'Tamper-Evident Chain-of-Custody Seal',
        detail:
          'Logs exhibit serial number, collector signature, and cryptographic digest required under BSA 2023 Section 63(4).',
      },
    ],
    check: {
      question:
        'A suspect file named "evidence_photo.jpg" begins with hex bytes 25 50 44 46 at offset 0x00. What is its true identity?',
      options: [
        'An Adobe PDF document (%PDF) disguised with a spoofed .jpg extension',
        'A corrupted JPEG image missing EXIF GPS coordinates',
        'A Windows PE executable (.exe) starting with the MZ DOS stub',
      ],
      correctIndex: 0,
      rationale:
        '25 50 44 46 decodes in ASCII to "%PDF", proving classic extension spoofing to evade keyword/image filters.',
    },
  },
  {
    id: 'volatility-ram',
    number: '03',
    shortTitle: 'Volatility RAM',
    title: 'Order of Volatility & Volatility 3 RAM Triage',
    level: 'advanced',
    levelLabel: 'Beginner → Advanced',
    standardRef: 'RFC 3227 · Memory Forensics',
    stationId: 'analysis-rig',
    image: dfVolatility3dImg,
    imageAlt:
      'Photorealistic 3D cutaway of Order of Volatility strata from CPU cache and DRAM down to NVMe SSD and magnetic tape',
    summary:
      'RFC 3227 mandates collecting the most ephemeral artifacts first—CPU cache and volatile DRAM—before touching persistent storage or powering off a live suspect host.',
    examPearl:
      'Authentic svchost.exe always spawns from services.exe inside C:\\Windows\\System32\\; any instance under explorer.exe or Temp is masqueraded malware.',
    hotspots: [
      {
        id: 'vol-cpu',
        xPercent: 50,
        yPercent: 20,
        label: 'Layer 1 · CPU Registers & Cache',
        detail:
          'Highest volatility: active instruction pointers and cryptographic register keys vanish in nanoseconds on power loss.',
      },
      {
        id: 'vol-ram',
        xPercent: 44,
        yPercent: 37,
        label: 'Layer 2 · Volatile DRAM Memory',
        detail:
          'Holds decrypted BitLocker keys, fileless malware, active TCP C2 sockets, and live Volatility 3 process trees.',
      },
      {
        id: 'vol-ssd',
        xPercent: 51,
        yPercent: 58,
        label: 'Layer 3 · NVMe Solid-State Storage',
        detail:
          'Persistent NTFS partitions, hiberfil.sys, and pagefile.sys—vulnerable to rapid SSD TRIM erasure if left running.',
      },
      {
        id: 'vol-tape',
        xPercent: 51,
        yPercent: 79,
        label: 'Layer 4 · Archival Offline Media',
        detail:
          'Lowest volatility: write-protected backups and cold magnetic/optical storage preserved for baseline comparison.',
      },
    ],
    check: {
      question:
        'In Volatility 3 pstree, svchost.exe (PID 3984) has PPID 2410 (explorer.exe) and runs from C:\\Windows\\Temp\\. What does this prove?',
      options: [
        'Process masquerading—legitimate svchost.exe must spawn from services.exe in System32',
        'Normal Windows desktop startup behavior for background update services',
        'A harmless NTFS symlink created by Windows Explorer',
      ],
      correctIndex: 0,
      rationale:
        'Both the parent process (explorer.exe instead of services.exe) and execution path (Temp instead of System32) are classic malware IOCs.',
    },
  },
  {
    id: 'ntfs-email',
    number: '04',
    shortTitle: 'NTFS $MFT & Mail',
    title: 'NTFS $MFT Timestomping & Email Header Tracing',
    level: 'intermediate',
    levelLabel: 'Intermediate',
    standardRef: 'NTFS Internals · RFC 5322',
    stationId: 'analysis-rig',
    image: dfNtfsStorage3dImg,
    imageAlt:
      'Photorealistic 3D architectural cutaway of NTFS Master File Table cyan glass records linked to amber storage clusters',
    summary:
      'Every NTFS file occupies a 1,024-byte $MFT record tracking dual timestamps ($STANDARD_INFORMATION vs kernel $FILE_NAME) while phishing headers reveal the true origin bottom-to-top.',
    examPearl:
      'User-mode timestomping backdates $SI (0x10) but cannot spoof kernel-maintained $FN (0x30); email servers prepend Received headers from bottom (origin) to top.',
    hotspots: [
      {
        id: 'mft-grid',
        xPercent: 48,
        yPercent: 34,
        label: '1,024-Byte $MFT Record Table',
        detail:
          'Stores $STANDARD_INFORMATION (0x10), $FILE_NAME (0x30), and Resident file content directly for tiny files under ~700 bytes.',
      },
      {
        id: 'mft-runs',
        xPercent: 65,
        yPercent: 56,
        label: 'Non-Resident Data Run Pointers',
        detail:
          'Maps larger files from the $MFT table out to external Logical Cluster Numbers (LCNs) across the disk volume.',
      },
      {
        id: 'mft-clusters',
        xPercent: 50,
        yPercent: 73,
        label: 'Physical Clusters & File Slack',
        detail:
          'Space between logical End-of-File and the 4 KB cluster boundary frequently preserves deleted residual text fragments.',
      },
    ],
    check: {
      question:
        'How do forensic analysts prove anti-forensic timestomping on a suspect NTFS executable?',
      options: [
        'Compare Explorer-visible $STANDARD_INFORMATION (0x10) against kernel-protected $FILE_NAME (0x30)',
        'Read the top-most Received: email header from the local LAN router',
        'Check whether the file extension ends in .exe or .txt',
      ],
      correctIndex: 0,
      rationale:
        'Tools like SetFileTime alter $SI (0x10), creating a telltale multi-year gap against kernel-maintained $FN (0x30).',
    },
  },
  {
    id: 'sqlite-mobile',
    number: '05',
    shortTitle: 'SQLite WAL & Mobile',
    title: 'SQLite Write-Ahead Log (-wal) & Mobile Extraction',
    level: 'intermediate',
    levelLabel: 'Intermediate → Advanced',
    standardRef: 'NIST SP 800-101 · SQLite Internals',
    stationId: 'nvme-faraday',
    image: dfSqliteWal3dImg,
    secondaryImage: dfMobileChipoff3dImg,
    imageAlt:
      'Photorealistic 3D architectural cutaway of SQLite database B-tree vaults connected via gold traces to a stacked Write-Ahead Log tower',
    summary:
      'Mobile messengers store chats in SQLite WAL mode (.db, -wal, -shm). Uncheckpointed -wal frames keep deleted rows readable until a careless read/write open triggers a checkpoint.',
    examPearl:
      'Always acquire the complete .db + -wal + -shm triplet and inspect with immutable read-only forensic parsers (?immutable=1).',
    hotspots: [
      {
        id: 'wal-db',
        xPercent: 28,
        yPercent: 44,
        label: 'Main .db B-Tree Storage Vaults',
        detail:
          'Contains older committed pages; deleted chat messages remain unmerged here until SQLite runs a checkpoint.',
      },
      {
        id: 'wal-shm',
        xPercent: 51,
        yPercent: 57,
        label: 'Shared-Memory -shm Index Bridge',
        detail:
          'Hash-indexed lock plate directing readers to the newest frames without mutating earlier append records.',
      },
      {
        id: 'wal-tower',
        xPercent: 75,
        yPercent: 44,
        label: 'Sequential -wal Append Frame Tower',
        detail:
          'Appends both INSERT (Frame #101) and DELETE tombstone (Frame #102) sequentially—allowing verbatim chat recovery.',
      },
    ],
    check: {
      question:
        'What happens if an examiner opens a seized WhatsApp msgstore.db directly in a standard read/write SQLite browser?',
      options: [
        'SQLite triggers a checkpoint merge that overwrites and destroys recoverable deleted frames in -wal',
        'SQLite automatically decrypts hardware File-Based Encryption keys',
        'The -wal file creates an extra backup copy of all deleted attachments',
      ],
      correctIndex: 0,
      rationale:
        'Opening WAL-mode databases read/write checkpoints pending tombstones into the main .db and truncates historical -wal frames.',
    },
  },
  {
    id: 'network-pcap',
    number: '06',
    shortTitle: 'Network TAP & PCAP',
    title: 'Inline Network TAP & DNS Tunneling Telemetry',
    level: 'advanced',
    levelLabel: 'Advanced',
    standardRef: 'RFC 3227 · Network Forensics',
    stationId: 'network-tap',
    image: dfNetworkTap3dImg,
    imageAlt:
      'Photorealistic 3D passive inline network TAP hardware splitting Ethernet traffic via cyan optical fiber into a packet analyzer',
    summary:
      'Passive inline hardware TAPs mirror 100% of full-duplex wire packets without latency or drops, allowing examiners to isolate high-entropy UDP/53 DNS tunneling and periodic C2 beacons.',
    examPearl:
      'Combine three indicators to confirm DNS tunneling: Shannon entropy >= 4.2 bits/char, fixed periodic beacon intervals (e.g. 60.0s), and oversized Base64 TXT replies.',
    hotspots: [
      {
        id: 'tap-switch',
        xPercent: 26,
        yPercent: 35,
        label: 'Production Switch Link',
        detail:
          'Live enterprise network traffic flows uninterrupted through the inline copper/fiber link.',
      },
      {
        id: 'tap-box',
        xPercent: 48,
        yPercent: 53,
        label: 'Passive Inline Network TAP',
        detail:
          'Captures every physical frame—including malformed TCP flags and VLAN headers—unlike overloaded SPAN ports.',
      },
      {
        id: 'tap-analyzer',
        xPercent: 75,
        yPercent: 34,
        label: 'Isolated PCAP Dissector Unit',
        detail:
          'Stores immutable packet captures for Shannon entropy scoring and Base32/Base64 payload decoding.',
      },
    ],
    check: {
      question:
        'Which telemetry pattern in a passive PCAP capture most strongly confirms covert DNS tunneling?',
      options: [
        'Subdomain entropy >= 4.2 bits/char with fixed 60.0s periodic Type TXT queries and large replies',
        'Irregular human-driven Type A lookups returning standard 16-byte IPv4 addresses',
        'Encrypted HTTPS traffic on TCP port 443 to a verified software update CDN',
      ],
      correctIndex: 0,
      rationale:
        'Encoded payloads drive Shannon entropy above 4.2 bits/char, while automated C2 loops create exact periodic intervals and oversized TXT responses.',
    },
  },
];

export interface LabStationMeta {
  id: LabStationId;
  label: string;
  shortLabel: string;
  levelHint: string;
  role: string;
  standardRef: string;
  summary: string;
}

export const DF_LAB_STATIONS: LabStationMeta[] = [
  {
    id: 'overview',
    label: 'Full Workstation Bench',
    shortLabel: 'Overview',
    levelHint: 'All Tiers',
    role: 'End-to-end digital evidence acquisition, preservation, and triage architecture',
    standardRef: 'ISO/IEC 27037:2012',
    summary:
      'Orbit or click any piece of 3D hardware on the ESD bench to inspect how write blocking, Faraday RF isolation, SHA-256 hashing, network packet tapping, and volatile memory capture work together.',
  },
  {
    id: 'write-blocker',
    label: 'Hardware Write-Blocker Bridge',
    shortLabel: 'Write Blocker',
    levelHint: 'Beginner Tier',
    role: 'Hardware Read-Only Enforcement (Drops WRITE / FORMAT / TRIM)',
    standardRef: 'NIST CFTT Write Block Spec',
    summary:
      'Sits inline between suspect storage and the acquisition workstation. Permits READ SECTOR commands while silently rejecting OS write/timestamp updates so the original suspect drive hash stays unchanged.',
  },
  {
    id: 'nvme-faraday',
    label: 'NVMe SSD & RF Faraday Chamber',
    shortLabel: 'NVMe & Faraday',
    levelHint: 'Beginner / Mobile',
    role: 'Suspect Media Extraction & Remote-Wipe Isolation',
    standardRef: 'NIST SP 800-101 Rev. 1',
    summary:
      'Houses seized NVMe flash media and active suspect smartphones inside RF-shielding metallic mesh alongside external battery power so cellular/Wi-Fi remote wipe signals cannot reach unlocked RAM.',
  },
  {
    id: 'analysis-rig',
    label: 'Dual-Monitor DFIR Analysis Rig',
    shortLabel: 'Analysis Rig',
    levelHint: 'Intermediate / Advanced',
    role: 'Hex Signature Inspection, NTFS $MFT Parsing & Volatility 3 RAM Triage',
    standardRef: 'NIST SP 800-86 · RFC 3227',
    summary:
      'Read-only examiner terminal mounted exclusively on verified bitstream clones (.E01 / .dd) and physical RAM dumps (.raw) to parse magic bytes, $MFT timestamps, SQLite -wal logs, and hidden malware processes.',
  },
  {
    id: 'network-tap',
    label: 'Inline Network TAP & PCAP Unit',
    shortLabel: 'Network TAP',
    levelHint: 'Advanced Tier',
    role: 'Passive Copper/Fiber Packet Mirroring & DNS Tunnel Detection',
    standardRef: 'RFC 3227 Network Tier',
    summary:
      'Captures full-duplex wire packets passively onto isolated PCAP storage without altering production network latency, revealing high-entropy DNS tunneling and C2 beaconing loops.',
  },
  {
    id: 'evidence-vault',
    label: 'Chain-of-Custody Evidence Seal',
    shortLabel: 'Custody Seal',
    levelHint: 'Admissibility',
    role: 'Cryptographic Digest Logging & BSA 2023 Section 63 Certification',
    standardRef: 'BSA 2023 §63 · IT Act §79A',
    summary:
      'Records immutable pre-acquisition and post-acquisition SHA-256 digests alongside exhibit tags, handler timestamps, and statutory electronic evidence certification.',
  },
];

export interface HexSampleFile {
  id: string;
  filename: string;
  reportedExtension: string;
  magicBytes: string[];
  asciiPreview: string[];
  trueFormat: string;
  mimeType: string;
  isSpoofed: boolean;
  verdict: string;
  explanation: string;
}

export const HEX_SAMPLE_FILES: HexSampleFile[] = [
  {
    id: 'spoofed-pdf',
    filename: 'evidence_photo.jpg',
    reportedExtension: '.jpg (JPEG Image)',
    magicBytes: ['25', '50', '44', '46', '2D', '31', '2E', '37', '0D', '0A', '25', 'E2', 'E3', 'CF', 'D3', '0A'],
    asciiPreview: ['%', 'P', 'D', 'F', '-', '1', '.', '7', '.', '.', '%', '.', '.', '.', '.', '.'],
    trueFormat: 'Adobe PDF Document (%PDF-1.7)',
    mimeType: 'application/pdf',
    isSpoofed: true,
    verdict: 'File Extension Spoofing Detected',
    explanation:
      'Authentic JPEG files begin with FF D8 FF. Here bytes 0x00–0x03 decode to 25 50 44 46 (%PDF), proving the suspect renamed a PDF ledger to .jpg to evade keyword and extension filters.',
  },
  {
    id: 'spoofed-exe',
    filename: 'meeting_notes.txt',
    reportedExtension: '.txt (Plain Text)',
    magicBytes: ['4D', '5A', '90', '00', '03', '00', '00', '00', '04', '00', '00', '00', 'FF', 'FF', '00', '00'],
    asciiPreview: ['M', 'Z', '.', '.', '.', '.', '.', '.', '.', '.', '.', '.', '.', '.', '.', '.'],
    trueFormat: 'Windows PE Executable / DLL (MZ Header)',
    mimeType: 'application/vnd.microsoft.portable-executable',
    isSpoofed: true,
    verdict: 'Disguised Malware Binary Detected',
    explanation:
      'Offset 0x00 begins with 4D 5A (ASCII "MZ" — Mark Zbikowski DOS stub), the universal signature of Windows .exe/.dll binaries disguised under a harmless .txt filename.',
  },
  {
    id: 'spoofed-zip',
    filename: 'invoice_scan.png',
    reportedExtension: '.png (PNG Image)',
    magicBytes: ['50', '4B', '03', '04', '14', '00', '00', '00', '08', '00', '7A', '53', '9C', '58', '21', '9E'],
    asciiPreview: ['P', 'K', '.', '.', '.', '.', '.', '.', '.', '.', 'z', 'S', '.', 'X', '!', '.'],
    trueFormat: 'PKZIP / Office Open XML Archive (PK..)',
    mimeType: 'application/zip',
    isSpoofed: true,
    verdict: 'Hidden Compressed Archive Detected',
    explanation:
      'Valid PNG headers always start with 89 50 4E 47 0D 0A 1A 0A. Bytes 50 4B 03 04 (PK) reveal a ZIP archive (or .docx/.xlsx) masquerading as an image.',
  },
  {
    id: 'authentic-jpg',
    filename: 'crime_scene_01.jpg',
    reportedExtension: '.jpg (JPEG Image)',
    magicBytes: ['FF', 'D8', 'FF', 'E1', '12', '4A', '45', '78', '69', '66', '00', '00', '49', '49', '2A', '00'],
    asciiPreview: ['.', '.', '.', '.', '.', 'E', 'x', 'i', 'f', '.', '.', '.', 'I', 'I', '*', '.'],
    trueFormat: 'Authentic JPEG + EXIF Metadata (FF D8 FF E1)',
    mimeType: 'image/jpeg',
    isSpoofed: false,
    verdict: 'Signature & Extension Match',
    explanation:
      'Begins with FF D8 FF E1 followed by ASCII "Exif" and TIFF little-endian marker II* (49 49 2A 00). Safe to extract camera model, GPS tags, and shutter timestamp.',
  },
];

export interface MftCaseRecord {
  id: string;
  fileName: string;
  sizeBytes: number;
  storageMode: 'Resident ($DATA inside 1,024-byte $MFT entry)' | 'Non-Resident (Pointer Data Runs -> External Clusters)';
  siCreated: string;
  fnCreated: string;
  timestomped: boolean;
  clusterDetail: string;
  forensicTakeaway: string;
}

export const MFT_CASE_RECORDS: MftCaseRecord[] = [
  {
    id: 'payload-exe',
    fileName: 'C:\\Temp\\payload.exe',
    sizeBytes: 48128,
    storageMode: 'Non-Resident (Pointer Data Runs -> External Clusters)',
    siCreated: '2021-01-10 09:00:00.0000 UTC',
    fnCreated: '2026-12-09 22:14:01.4821 UTC',
    timestomped: true,
    clusterDetail: 'Data Runs: LCN 10450 (Len 6) -> LCN 14920 (Len 6) | Trailing Slack: 1,024 B residual chat fragment',
    forensicTakeaway:
      '$STANDARD_INFORMATION (0x10) was backdated to 2021 using user-mode SetFileTime APIs, while kernel-protected $FILE_NAME (0x30) proves true creation occurred on 2026-12-09.',
  },
  {
    id: 'seed-txt',
    fileName: 'C:\\Users\\Suspect\\seed.txt',
    sizeBytes: 450,
    storageMode: 'Resident ($DATA inside 1,024-byte $MFT entry)',
    siCreated: '2026-12-10 14:22:19.1104 UTC',
    fnCreated: '2026-12-10 14:22:19.1104 UTC',
    timestomped: false,
    clusterDetail: '0 External Clusters allocated — entire 450-byte ASCII text sits inside MFT Record #4812.',
    forensicTakeaway:
      'Because files under ~700 bytes fit directly inside the 1,024-byte $MFT record alongside $SI and $FN attributes, wipers targeting only external unallocated clusters miss resident secrets.',
  },
];

export interface EmailHeaderHop {
  orderFromTop: number;
  chronologicalStep: string;
  receivedLine: string;
  ipAddress: string;
  role: string;
  isOriginatingAttacker: boolean;
}

export const EMAIL_HEADER_HOPS: EmailHeaderHop[] = [
  {
    orderFromTop: 1,
    chronologicalStep: 'Added LAST (Top of Header)',
    receivedLine: 'Received: from mx.victim-mail.org (10.0.0.14) by mailbox-02.local; Tue, 15 Dec 2026 09:14:22 +0530',
    ipAddress: '10.0.0.14',
    role: 'Internal recipient mail gateway (RFC 1918 private LAN IP)',
    isOriginatingAttacker: false,
  },
  {
    orderFromTop: 2,
    chronologicalStep: 'Intermediate Relay Hop',
    receivedLine: 'Received: from mail-filter.isp-edge.in (203.0.113.88) by mx.victim-mail.org; Tue, 15 Dec 2026 09:14:19 +0530',
    ipAddress: '203.0.113.88',
    role: 'Inbound spam-filtering edge appliance verifying SPF=fail; DKIM=none; DMARC=fail',
    isOriginatingAttacker: false,
  },
  {
    orderFromTop: 3,
    chronologicalStep: 'Added FIRST (Bottom of Header)',
    receivedLine: 'Received: from relay.unknown-mailer.net (185.220.101.47) by mail-filter.isp-edge.in; Tue, 15 Dec 2026 09:14:15 +0530',
    ipAddress: '185.220.101.47',
    role: 'True external originating sender IP before spoofed "From: Bank Security <alert@bank-verify-in.co>"',
    isOriginatingAttacker: true,
  },
];

export interface VolatilityProcessRow {
  pid: number;
  ppid: number;
  processName: string;
  imagePath: string;
  createTime: string;
  suspicious: boolean;
  finding: string;
}

export const VOLATILITY_PROCESS_TREE: VolatilityProcessRow[] = [
  {
    pid: 4,
    ppid: 0,
    processName: 'System',
    imagePath: '[Windows NT Kernel]',
    createTime: '2026-12-14 08:01:02 UTC',
    suspicious: false,
    finding: 'Legitimate kernel root process (PID 4 always owns boot initialization).',
  },
  {
    pid: 516,
    ppid: 4,
    processName: 'services.exe',
    imagePath: 'C:\\Windows\\System32\\services.exe',
    createTime: '2026-12-14 08:01:05 UTC',
    suspicious: false,
    finding: 'Legitimate Service Control Manager; expected parent of all authentic svchost.exe instances.',
  },
  {
    pid: 892,
    ppid: 516,
    processName: 'svchost.exe',
    imagePath: 'C:\\Windows\\System32\\svchost.exe -k netsvcs',
    createTime: '2026-12-14 08:01:07 UTC',
    suspicious: false,
    finding: 'Authentic svchost.exe: spawned by services.exe (PPID 516) inside System32 with valid -k service group.',
  },
  {
    pid: 2410,
    ppid: 1980,
    processName: 'explorer.exe',
    imagePath: 'C:\\Windows\\explorer.exe',
    createTime: '2026-12-14 08:02:11 UTC',
    suspicious: false,
    finding: 'Interactive user desktop shell; normal for GUI apps, NEVER a valid parent of svchost.exe.',
  },
  {
    pid: 3984,
    ppid: 2410,
    processName: 'svchost.exe',
    imagePath: 'C:\\Windows\\Temp\\svchost.exe',
    createTime: '2026-12-15 03:41:19 UTC',
    suspicious: true,
    finding:
      'CRITICAL IOC — Process Masquerading: Spawned by explorer.exe (PPID 2410) instead of services.exe, executing out of C:\\Windows\\Temp\\ rather than System32, holding open outbound socket to 185.220.101.47:4444.',
  },
];

export interface SqliteWalState {
  stage: number;
  title: string;
  dbState: string;
  walFrames: string;
  shmState: string;
  recoveryOutcome: string;
  recoveredRows: number;
}

export const SQLITE_WAL_STAGES: SqliteWalState[] = [
  {
    stage: 0,
    title: 'Pre-Checkpoint (Live WAL Append)',
    dbState: 'msgstore.db holds older committed pages only (Page 14 unchanged)',
    walFrames: 'Frame #101: INSERT "Meet at Warehouse B at 23:00"  |  Frame #102: DELETE msg_id=841 (tombstone)',
    shmState: 'msgstore.db-shm points readers to Frame #102 while retaining Frame #101 in append log',
    recoveryOutcome: 'RECOVERABLE: Carving -wal Frame #101 extracts the full deleted chat text verbatim.',
    recoveredRows: 1,
  },
  {
    stage: 1,
    title: 'Write-Blocked Forensic Copy (.db + -wal + -shm)',
    dbState: 'Original media preserved read-only; examiner clones all 3 files & calculates SHA-256 hashes',
    walFrames: 'Frame #101 & #102 preserved intact because DB was opened in immutable/read-only URI mode (?immutable=1)',
    shmState: 'Index validated without triggering automatic SQLite checkpoint merge',
    recoveryOutcome: 'RECOVERABLE & ADMISSIBLE: Historical message + delete timestamp proved with SHA-256 continuity.',
    recoveredRows: 1,
  },
  {
    stage: 2,
    title: 'Improper Read/Write Open (Checkpoint Executed)',
    dbState: 'SQLite commits Frame #102 deletion directly into msgstore.db B-tree Page 14',
    walFrames: 'WAL file truncated / reset to offset 0 — Frame #101 permanently overwritten',
    shmState: 'WAL-index reset to mxFrame=0',
    recoveryOutcome: 'LOST FROM WAL: Deleted message vanished from -wal because opening .db read/write triggered a checkpoint!',
    recoveredRows: 0,
  },
];

export interface PcapDnsStream {
  id: string;
  label: string;
  sourceIp: string;
  queryName: string;
  recordType: 'A' | 'TXT';
  shannonEntropy: number;
  intervalSeconds: string;
  replyPayloadBytes: number;
  classification: 'Baseline Legitimate DNS' | 'Covert DNS Tunneling & C2 Beaconing';
  reason: string;
}

export const PCAP_DNS_STREAMS: PcapDnsStream[] = [
  {
    id: 'stream-a',
    label: 'Stream A — Standard Web Lookup',
    sourceIp: '192.168.10.18',
    queryName: 'cdn-assets.forenclue.in',
    recordType: 'A',
    shannonEntropy: 2.74,
    intervalSeconds: 'Irregular (event-driven)',
    replyPayloadBytes: 16,
    classification: 'Baseline Legitimate DNS',
    reason: 'Low subdomain entropy, standard Type A query, human-driven irregular timing, tiny 16-byte IPv4 answer.',
  },
  {
    id: 'stream-b',
    label: 'Stream B — Flagged Host Telemetry',
    sourceIp: '192.168.10.44',
    queryName: 'IZBXWRCOKNPUGMT5.exfil.c2-relay.net',
    recordType: 'TXT',
    shannonEntropy: 4.78,
    intervalSeconds: '60.0s exact periodic loop',
    replyPayloadBytes: 240,
    classification: 'Covert DNS Tunneling & C2 Beaconing',
    reason: 'Base32-encoded high-entropy subdomain (>4.2 bits), fixed 60.0s automated C2 beacon interval, and oversized 240-byte TXT command responses.',
  },
];

export interface HighYieldVisualCard {
  id: string;
  tier: string;
  title: string;
  subtitle: string;
  image: string;
  caption: string;
  keyPoints: string[];
  examPearl: string;
}

export const HIGH_YIELD_3D_GALLERY: HighYieldVisualCard[] = [
  {
    id: 'writeblocker',
    tier: 'Beginner · Acquisition Hardware',
    title: 'Hardware Write-Blocker & NVMe Dock',
    subtitle: 'ISO/IEC 27037 First-Responder Preservation Model',
    image: dfWriteBlocker3dImg,
    caption: '3D studio model: Anodized aluminum hardware write-blocker with docked M.2 NVMe SSD, shielded Thunderbolt cabling, and RF Faraday pouch.',
    keyPoints: [
      'Drops WRITE, FORMAT, and TRIM opcodes in hardware while passing READ sectors.',
      'Pre-acquisition and post-acquisition SHA-256 digests match bit-for-bit.',
    ],
    examPearl: 'Never mount original suspect storage without verified write blocking.',
  },
  {
    id: 'volatility',
    tier: 'Beginner → Advanced · RFC 3227',
    title: 'Order of Volatility 3D Cutaway',
    subtitle: 'Collect Most Ephemeral Evidence Before Less Volatile Media',
    image: dfVolatility3dImg,
    caption: '3D cutaway strata: CPU cache registers (top), volatile DRAM DIMMs, NVMe solid-state storage, and offline magnetic archival media (bottom).',
    keyPoints: [
      'Capture RAM before reboot to preserve BitLocker keys and Volatility process trees.',
      'SSD TRIM garbage collection rapidly erases unallocated blocks.',
    ],
    examPearl: 'Powering off a running laptop immediately destroys volatile RAM evidence.',
  },
  {
    id: 'mft-disk',
    tier: 'Intermediate · File System Internals',
    title: 'NTFS $MFT Table & Cluster Architecture',
    subtitle: 'Resident Records (<700 B), Non-Resident Clusters & Slack',
    image: dfNtfsStorage3dImg,
    caption: '3D architectural cutaway: Cyan 1,024-byte $MFT record grid linked via gold data-run traces to amber physical cluster cubes.',
    keyPoints: [
      'Compare $STANDARD_INFORMATION (0x10) vs $FILE_NAME (0x30) to catch timestomping.',
      'Files under ~700 bytes remain Resident directly inside the $MFT record.',
    ],
    examPearl: 'Trailing cluster slack preserves deleted fragments beyond logical EOF.',
  },
  {
    id: 'mobile-chipoff',
    tier: 'Intermediate · Mobile Forensics',
    title: 'Mobile JTAG & BGA NAND Chip-Off',
    subtitle: 'NIST SP 800-101 Extraction Tiers & Faraday Isolation',
    image: dfMobileChipoff3dImg,
    caption: '3D hardware bench: Exposed BGA eMMC/UFS NAND flash chip, JTAG boundary-scan micro-probes, and RF Faraday pouch.',
    keyPoints: [
      'JTAG reads PCB boundary-scan pads non-destructively; Chip-Off desolders NAND thermally.',
      'Modern Android FBE / iOS encryption still requires keystore keys.',
    ],
    examPearl: 'Always shield unlocked mobile devices inside an RF Faraday bag with power.',
  },
  {
    id: 'sqlite-wal',
    tier: 'Advanced · Database Internals',
    title: 'SQLite Write-Ahead Log (.db, -wal, -shm)',
    subtitle: 'Recovering Uncheckpointed Messages Without Overwriting',
    image: dfSqliteWal3dImg,
    caption: '3D architectural cutaway: Main B-tree .db glass vaults wired through a central -shm bridge to a vertical tower of stacked -wal frames.',
    keyPoints: [
      'Deleted chats remain verbatim in earlier -wal frames prior to checkpoint merge.',
      'Preserve all 3 files (.db, -wal, -shm) and inspect strictly read-only.',
    ],
    examPearl: 'Opening a WAL database read/write triggers a checkpoint that wipes deleted frames.',
  },
  {
    id: 'network-pcap',
    tier: 'Advanced · Network Forensics',
    title: 'Passive Inline Network TAP & PCAP Dissector',
    subtitle: 'Full-Duplex Wire Mirroring & DNS Tunnel Detection',
    image: dfNetworkTap3dImg,
    caption: '3D industrial render: Production switch passing through a passive stainless inline TAP splitting twin cyan optical fibers into a packet analyzer.',
    keyPoints: [
      'Passive TAPs capture 100% of physical wire traffic without dropping malformed frames.',
      'Shannon entropy >= 4.2 + fixed 60s loops + large TXT replies flag DNS tunneling.',
    ],
    examPearl: 'Trace email Received headers chronologically from bottom (origin) to top.',
  },
];

export interface ResearchSopModule {
  code: string;
  title: string;
  scope: string;
  points: string[];
}

export const DF_RESEARCH_SOPS: ResearchSopModule[] = [
  {
    code: 'SOP 01 · ISO/IEC 27037 & RFC 3227',
    title: 'First-Responder Triage & Order of Volatility',
    scope: 'Beginner Foundation',
    points: [
      'Document screen state, active sessions, and physical cable mappings before disconnecting peripherals.',
      'Acquire volatile evidence (RAM dump, active sockets, routing tables) before powering down.',
      'Record uninterrupted Chain of Custody logs with seal IDs, timestamps, and dual MD5 + SHA-256 hashes.',
    ],
  },
  {
    code: 'SOP 02 · NIST SP 800-86 & File Systems',
    title: 'Imaging, Magic Bytes & $MFT Timelines',
    scope: 'Intermediate Analysis',
    points: [
      'Verify hardware write-blocking before cloning storage into .dd or .E01 forensic containers.',
      'Detect extension spoofing via raw hex signatures (FF D8 FF, 25 50 44 46, 4D 5A, 50 4B 03 04).',
      'Correlate NTFS $SI vs $FN timestamps alongside USBSTOR serials, Event ID 4688, and SQLite -wal triplets.',
    ],
  },
  {
    code: 'SOP 03 · BSA 2023 §63 & IT Act §79A',
    title: 'Indian Statutory Admissibility & CERT-In',
    scope: 'Courtroom Compliance',
    points: [
      'Bharatiya Sakshya Adhiniyam (BSA) Section 63(4) mandates a Schedule Certificate detailing device identity and cryptographic hash values.',
      'Information Technology Act Section 79A empowers MeitY to notify accredited Examiners of Electronic Evidence.',
      'CERT-In Cyber Security Directions (2022) require reporting qualifying incidents within 6 hours and 180-day log retention.',
    ],
  },
];
