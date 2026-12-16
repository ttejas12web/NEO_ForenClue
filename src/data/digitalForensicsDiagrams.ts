/**
 * Digital Forensics & Cybercrime Investigation — Clean Vector Exhibits
 * Minimalist, high-legibility graphics complementing the Nano Banana generated diagrams.
 */

const svgToDataUri = (svgString: string): string => {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svgString.trim())}`;
};

// Q4: Mobile Device Seizure Decision Flowchart (Beginner)
export const DF_MOBILE_SEIZURE_FLOWCHART = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 380" width="840" height="380" style="background:#0f172a; font-family:system-ui, -apple-system, sans-serif;">
  <rect width="840" height="380" fill="#0f172a" rx="16"/>
  <text x="420" y="48" fill="#f8fafc" font-size="22" font-weight="700" text-anchor="middle">Mobile Device First-Responder Field Protocol</text>
  <text x="420" y="76" fill="#94a3b8" font-size="14" text-anchor="middle">Preserving an Active, Unlocked Suspect Smartphone</text>

  <!-- Step 1 -->
  <rect x="44" y="128" width="215" height="150" fill="#1e293b" rx="14" stroke="#38bdf8" stroke-width="2"/>
  <text x="151" y="162" fill="#38bdf8" font-size="13" font-weight="700" text-anchor="middle">STEP 1</text>
  <text x="151" y="196" fill="#f8fafc" font-size="16" font-weight="700" text-anchor="middle">Device Found</text>
  <text x="151" y="220" fill="#f8fafc" font-size="16" font-weight="700" text-anchor="middle">Powered ON</text>
  <text x="151" y="250" fill="#94a3b8" font-size="13" text-anchor="middle">Screen is unlocked</text>

  <line x1="259" y1="203" x2="305" y2="203" stroke="#64748b" stroke-width="3"/>
  <polygon points="305,203 293,196 293,210" fill="#64748b"/>

  <!-- Step 2 -->
  <rect x="312" y="128" width="215" height="150" fill="#1e293b" rx="14" stroke="#f59e0b" stroke-width="2"/>
  <text x="419" y="162" fill="#fbbf24" font-size="13" font-weight="700" text-anchor="middle">STEP 2</text>
  <text x="419" y="196" fill="#f8fafc" font-size="16" font-weight="700" text-anchor="middle">Enable Airplane</text>
  <text x="419" y="220" fill="#f8fafc" font-size="16" font-weight="700" text-anchor="middle">Mode Immediately</text>
  <text x="419" y="250" fill="#94a3b8" font-size="13" text-anchor="middle">Blocks cellular &amp; Wi-Fi</text>

  <line x1="527" y1="203" x2="573" y2="203" stroke="#64748b" stroke-width="3"/>
  <polygon points="573,203 561,196 561,210" fill="#64748b"/>

  <!-- Step 3 -->
  <rect x="580" y="128" width="216" height="150" fill="#0c4a6e" fill-opacity="0.35" rx="14" stroke="#38bdf8" stroke-width="2" stroke-dasharray="7 5"/>
  <text x="688" y="162" fill="#38bdf8" font-size="13" font-weight="700" text-anchor="middle">STEP 3</text>
  <text x="688" y="202" fill="#fbbf24" font-size="18" font-weight="800" text-anchor="middle">Next Field Action?</text>
  <text x="688" y="236" fill="#cbd5e1" font-size="13" text-anchor="middle">Prevent remote wipe</text>
  <text x="688" y="256" fill="#cbd5e1" font-size="13" text-anchor="middle">&amp; preserve RAM keys</text>
</svg>
`);

// Q6: Hexadecimal File Header Exhibit (Beginner)
export const DF_HEX_SPOOFING_DIAGRAM = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 360" width="840" height="360" style="background:#0f172a; font-family:ui-monospace, SFMono-Regular, Menlo, monospace;">
  <rect width="840" height="360" fill="#0f172a" rx="16"/>
  <text x="420" y="48" fill="#f8fafc" font-size="21" font-weight="700" text-anchor="middle" font-family="system-ui, sans-serif">Hex Inspector — Suspect File Header</text>

  <!-- Card -->
  <rect x="44" y="78" width="752" height="236" fill="#1e293b" rx="14" stroke="#334155" stroke-width="1.5"/>

  <text x="74" y="120" fill="#94a3b8" font-size="15">Saved Filename:</text>
  <text x="235" y="120" fill="#fbbf24" font-size="17" font-weight="700">evidence_photo.jpg</text>

  <line x1="74" y1="142" x2="766" y2="142" stroke="#334155" stroke-width="1"/>

  <text x="74" y="180" fill="#94a3b8" font-size="14">Offset</text>
  <text x="200" y="180" fill="#94a3b8" font-size="14">Hexadecimal Bytes</text>
  <text x="600" y="180" fill="#94a3b8" font-size="14">ASCII Decode</text>

  <rect x="64" y="198" width="712" height="48" fill="#0f172a" rx="8" stroke="#38bdf8" stroke-width="1.5"/>
  <text x="78" y="228" fill="#38bdf8" font-size="16" font-weight="700">0x00000000</text>
  <text x="200" y="228" fill="#f8fafc" font-size="17" font-weight="700">25 50 44 46 2D 31 2E 37</text>
  <text x="600" y="228" fill="#34d399" font-size="17" font-weight="700">%PDF-1.7</text>

  <text x="78" y="284" fill="#94a3b8" font-size="14" font-family="system-ui, sans-serif">Reference Note: Authentic JPEG photographs begin with magic bytes FF D8 FF.</text>
</svg>
`);

// Q11: Live vs. Dead-Box Acquisition Decision Tree (Moderate)
export const DF_LIVE_VS_DEAD_FLOWCHART = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 390" width="840" height="390" style="background:#0f172a; font-family:system-ui, -apple-system, sans-serif;">
  <rect width="840" height="390" fill="#0f172a" rx="16"/>
  <text x="420" y="48" fill="#f8fafc" font-size="22" font-weight="700" text-anchor="middle">Running Workstation Acquisition Decision</text>

  <!-- Top state -->
  <rect x="230" y="76" width="380" height="72" fill="#1e293b" rx="12" stroke="#38bdf8" stroke-width="2"/>
  <text x="420" y="108" fill="#f8fafc" font-size="16" font-weight="700" text-anchor="middle">Suspect Laptop Found Powered ON</text>
  <text x="420" y="131" fill="#fbbf24" font-size="14" font-weight="600" text-anchor="middle">BitLocker Encryption Active (Unlocked)</text>

  <!-- Branches -->
  <line x1="330" y1="148" x2="225" y2="210" stroke="#ef4444" stroke-width="2.5"/>
  <line x1="510" y1="148" x2="615" y2="210" stroke="#10b981" stroke-width="2.5"/>

  <!-- Option A -->
  <rect x="64" y="210" width="320" height="132" fill="#450a0a" fill-opacity="0.45" rx="14" stroke="#ef4444" stroke-width="2"/>
  <text x="224" y="246" fill="#fca5a5" font-size="14" font-weight="700" text-anchor="middle">OPTION A: COLD SHUTDOWN</text>
  <text x="224" y="280" fill="#f8fafc" font-size="17" font-weight="700" text-anchor="middle">Pull Power Plug Immediately</text>
  <text x="224" y="310" fill="#cbd5e1" font-size="13.5" text-anchor="middle">Image SSD afterward offline</text>

  <!-- Option B -->
  <rect x="456" y="210" width="320" height="132" fill="#064e3b" fill-opacity="0.4" rx="14" stroke="#10b981" stroke-width="2"/>
  <text x="616" y="246" fill="#34d399" font-size="14" font-weight="700" text-anchor="middle">OPTION B: LIVE ACQUISITION</text>
  <text x="616" y="280" fill="#f8fafc" font-size="17" font-weight="700" text-anchor="middle">Keep Power ON &amp; Dump RAM</text>
  <text x="616" y="310" fill="#cbd5e1" font-size="13.5" text-anchor="middle">Capture unlocked logical volume</text>
</svg>
`);

// Q13: Phishing Email Header Log (Moderate)
export const DF_EMAIL_HEADER_TRACE_DIAGRAM = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 390" width="840" height="390" style="background:#0f172a; font-family:ui-monospace, SFMono-Regular, Menlo, monospace;">
  <rect width="840" height="390" fill="#0f172a" rx="16"/>
  <text x="420" y="46" fill="#f8fafc" font-size="21" font-weight="700" text-anchor="middle" font-family="system-ui, sans-serif">Phishing Email Header Excerpt (.eml)</text>

  <rect x="44" y="74" width="752" height="274" fill="#1e293b" rx="14" stroke="#334155" stroke-width="1.5"/>

  <text x="72" y="114" fill="#fbbf24" font-size="15.5" font-weight="700">From: Bank Security &lt;alert@bank-verify-in.co&gt;</text>
  <text x="72" y="146" fill="#fca5a5" font-size="15">Authentication-Results: spf=fail; dkim=none; dmarc=fail</text>

  <line x1="72" y1="168" x2="768" y2="168" stroke="#334155" stroke-width="1"/>

  <text x="72" y="200" fill="#94a3b8" font-size="13" font-family="system-ui, sans-serif">TOP (Added Last — Internal Recipient Gateway)</text>
  <rect x="72" y="210" width="696" height="42" fill="#0f172a" rx="8" stroke="#475569"/>
  <text x="88" y="236" fill="#cbd5e1" font-size="15">Received: from mx.victim-mail.org (10.0.0.14)</text>

  <text x="72" y="280" fill="#38bdf8" font-size="13" font-weight="700" font-family="system-ui, sans-serif">BOTTOM (Added First — External Sender Hop)</text>
  <rect x="72" y="290" width="696" height="42" fill="#0f172a" rx="8" stroke="#38bdf8" stroke-width="1.5"/>
  <text x="88" y="316" fill="#f8fafc" font-size="15" font-weight="700">Received: from relay.unknown.net (185.220.101.47)</text>
</svg>
`);

// Q14: NTFS $MFT Timestamp Mismatch Table (Moderate)
export const DF_NTFS_TIMESTOMPING_DIAGRAM = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 360" width="840" height="360" style="background:#0f172a; font-family:system-ui, -apple-system, sans-serif;">
  <rect width="840" height="360" fill="#0f172a" rx="16"/>
  <text x="420" y="46" fill="#f8fafc" font-size="21" font-weight="700" text-anchor="middle">NTFS $MFT Timestamp Comparison — C:\\Temp\\payload.exe</text>

  <!-- Table Box -->
  <rect x="44" y="76" width="752" height="234" fill="#1e293b" rx="14" stroke="#334155" stroke-width="1.5"/>

  <!-- Column headers -->
  <text x="76" y="114" fill="#94a3b8" font-size="14" font-weight="700">NTFS Attribute</text>
  <text x="420" y="114" fill="#94a3b8" font-size="14" font-weight="700">Recorded Created Timestamp (UTC)</text>
  <line x1="64" y1="132" x2="776" y2="132" stroke="#334155" stroke-width="1.5"/>

  <!-- Row 1: $STANDARD_INFORMATION -->
  <text x="76" y="176" fill="#fbbf24" font-size="16" font-weight="700">$STANDARD_INFORMATION (0x10)</text>
  <text x="76" y="200" fill="#94a3b8" font-size="13">Shown in Windows File Explorer</text>
  <text x="420" y="186" fill="#fca5a5" font-size="18" font-weight="700" font-family="ui-monospace, monospace">2021-01-10 09:00:00.0000</text>

  <line x1="64" y1="222" x2="776" y2="222" stroke="#334155" stroke-width="1"/>

  <!-- Row 2: $FILE_NAME -->
  <text x="76" y="264" fill="#38bdf8" font-size="16" font-weight="700">$FILE_NAME (0x30)</text>
  <text x="76" y="288" fill="#94a3b8" font-size="13">Managed strictly by NTFS kernel driver</text>
  <text x="420" y="274" fill="#34d399" font-size="18" font-weight="700" font-family="ui-monospace, monospace">2026-12-09 22:14:01.4821</text>
</svg>
`);

// Q21: Volatility windows.pstree Output (Advanced)
export const DF_VOLATILITY_PSTREE_DIAGRAM = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 370" width="840" height="370" style="background:#0f172a; font-family:ui-monospace, SFMono-Regular, Menlo, monospace;">
  <rect width="840" height="370" fill="#0f172a" rx="16"/>
  <text x="420" y="46" fill="#f8fafc" font-size="21" font-weight="700" text-anchor="middle" font-family="system-ui, sans-serif">Volatility 3 — windows.pstree RAM Dump Output</text>

  <rect x="44" y="76" width="752" height="248" fill="#1e293b" rx="14" stroke="#334155" stroke-width="1.5"/>

  <text x="74" y="114" fill="#94a3b8" font-size="13">PID    PPID   Process Name       Image Path</text>
  <line x1="74" y1="128" x2="766" y2="128" stroke="#334155" stroke-width="1"/>

  <text x="74" y="164" fill="#cbd5e1" font-size="15">4      0      System             [Kernel]</text>
  <text x="74" y="198" fill="#cbd5e1" font-size="15">312    4      |-- smss.exe       \\SystemRoot\\System32\\smss.exe</text>
  <text x="74" y="232" fill="#34d399" font-size="15">516    4      services.exe       C:\\Windows\\System32\\services.exe</text>
  <text x="74" y="266" fill="#34d399" font-size="15">892    516    |-- svchost.exe    C:\\Windows\\System32\\svchost.exe</text>
  <rect x="64" y="278" width="712" height="36" fill="#7f1d1d" fill-opacity="0.45" rx="8" stroke="#ef4444" stroke-width="1.5"/>
  <text x="74" y="302" fill="#fca5a5" font-size="15" font-weight="700">3984   2410   |-- svchost.exe    C:\\Windows\\Temp\\svchost.exe (Parent: explorer.exe)</text>
</svg>
`);

// Q22: NTFS $MFT Resident vs Non-Resident Layout (Advanced)
export const DF_NTFS_MFT_RESIDENT_DIAGRAM = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 370" width="840" height="370" style="background:#0f172a; font-family:system-ui, -apple-system, sans-serif;">
  <rect width="840" height="370" fill="#0f172a" rx="16"/>
  <text x="420" y="46" fill="#f8fafc" font-size="21" font-weight="700" text-anchor="middle">NTFS $MFT Storage: Resident vs. Non-Resident Files</text>

  <!-- Row 1: Resident -->
  <rect x="44" y="84" width="752" height="114" fill="#1e293b" rx="14" stroke="#f59e0b" stroke-width="2"/>
  <text x="74" y="122" fill="#fbbf24" font-size="16" font-weight="700">File A: seed.txt (450 Bytes)</text>
  <text x="74" y="148" fill="#cbd5e1" font-size="14">1,024-byte $MFT Entry holds Header + $SI + $FN +</text>
  <rect x="456" y="106" width="310" height="70" fill="#f59e0b" fill-opacity="0.2" rx="10" stroke="#f59e0b"/>
  <text x="611" y="138" fill="#fbbf24" font-size="15" font-weight="700" text-anchor="middle">ACTUAL FILE BYTES INSIDE $MFT</text>
  <text x="611" y="160" fill="#f8fafc" font-size="13" text-anchor="middle">(No external data clusters used)</text>

  <!-- Row 2: Non-Resident -->
  <rect x="44" y="218" width="752" height="114" fill="#1e293b" rx="14" stroke="#38bdf8" stroke-width="2"/>
  <text x="74" y="256" fill="#38bdf8" font-size="16" font-weight="700">File B: ledger.pdf (24,576 Bytes)</text>
  <text x="74" y="282" fill="#cbd5e1" font-size="14">1,024-byte $MFT Entry holds Pointer (Data Run) -&gt;</text>
  <rect x="456" y="240" width="310" height="70" fill="#0c4a6e" fill-opacity="0.4" rx="10" stroke="#38bdf8"/>
  <text x="611" y="272" fill="#38bdf8" font-size="15" font-weight="700" text-anchor="middle">EXTERNAL DISK CLUSTERS</text>
  <text x="611" y="294" fill="#cbd5e1" font-size="13" text-anchor="middle">(Stored outside $MFT on volume)</text>
</svg>
`);

// Q24: DNS Packet Telemetry Comparison (Advanced)
export const DF_DNS_TUNNELING_DIAGRAM = svgToDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 360" width="840" height="360" style="background:#0f172a; font-family:system-ui, -apple-system, sans-serif;">
  <rect width="840" height="360" fill="#0f172a" rx="16"/>
  <text x="420" y="46" fill="#f8fafc" font-size="21" font-weight="700" text-anchor="middle">Network PCAP Comparison — UDP Port 53 (DNS)</text>

  <!-- Stream A -->
  <rect x="44" y="82" width="752" height="106" fill="#1e293b" rx="14" stroke="#10b981" stroke-width="1.8"/>
  <text x="74" y="116" fill="#34d399" font-size="15" font-weight="700">STREAM A (Baseline Web Query)</text>
  <text x="74" y="148" fill="#f8fafc" font-size="15" font-family="ui-monospace, monospace">Query: www.example.com (Type A)   |   Entropy: 2.8   |   Timing: Irregular</text>
  <text x="74" y="172" fill="#94a3b8" font-size="13">Standard 16-byte IPv4 response</text>

  <!-- Stream B -->
  <rect x="44" y="208" width="752" height="114" fill="#450a0a" fill-opacity="0.35" rx="14" stroke="#ef4444" stroke-width="2"/>
  <text x="74" y="242" fill="#fca5a5" font-size="15" font-weight="700">STREAM B (Flagged Traffic from Host 192.168.10.44)</text>
  <text x="74" y="274" fill="#fbbf24" font-size="15" font-family="ui-monospace, monospace">Query: 9f8a2c7e4b1d90...exfil.c2.net (Type TXT)   |   Entropy: 4.78</text>
  <text x="74" y="300" fill="#cbd5e1" font-size="14">Interval: Exact 60.0s periodic loop   |   Reply: 240-byte Base64 TXT string</text>
</svg>
`);
