import type { LabSkillLevel, LabStationId } from './digitalForensicsLabData';

export interface DfirRoomQuestion {
  id: string;
  prompt: string;
  answerMask: string;
  hint: string;
  acceptedAnswers: string[];
  explanation: string;
}

export interface DfirRoomTask {
  id: string;
  number: number;
  title: string;
  stationFocus: LabStationId;
  briefing: string;
  suggestedCommands: string[];
  questions: DfirRoomQuestion[];
}

export interface DfirCaseRoom {
  id: string;
  code: string;
  level: LabSkillLevel;
  levelLabel: string;
  title: string;
  subtitle: string;
  incidentTicket: string;
  estimatedMinutes: number;
  pointsReward: number;
  evidenceFiles: string[];
  tasks: DfirRoomTask[];
  debriefSummary: string[];
}

/**
 * Pure RFC 4648 Base32 decoder so students can run `base32 -d <token>`
 * on any Base32 string inside the simulated forensic shell.
 */
export function decodeBase32Token(rawInput: string): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const cleaned = rawInput.trim().toUpperCase().replace(/=+$/g, '').replace(/\s+/g, '');
  if (!cleaned) return '';

  let bits = 0;
  let value = 0;
  const bytes: number[] = [];

  for (const ch of cleaned) {
    const idx = alphabet.indexOf(ch);
    if (idx === -1) {
      throw new Error(`Invalid Base32 character '${ch}'`);
    }
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }

  return new TextDecoder().decode(new Uint8Array(bytes));
}

export function normalizeFlagInput(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function isQuestionAnswerCorrect(question: DfirRoomQuestion, userInput: string): boolean {
  const normalized = normalizeFlagInput(userInput);
  if (!normalized) return false;
  return question.acceptedAnswers.some((ans) => normalizeFlagInput(ans) === normalized);
}

export const DFIR_CASE_ROOMS: DfirCaseRoom[] = [
  {
    id: 'fc-df-101',
    code: 'ROOM 01 · CASE FC-DF-101',
    level: 'beginner',
    levelLabel: 'Beginner',
    title: 'The Disguised USB Exhibit',
    subtitle: 'Chain of Custody, Write-Blocking, Magic Bytes & BSA 2023 §63',
    incidentTicket:
      'Seized Kingston USB flash drive (Exhibit EX-2026-USB-07) recovered from a corporate tender leak suspect. Verify hardware write-blocking logs, uncover spoofed file extensions using raw hex headers, extract embedded metadata, and validate statutory compliance.',
    estimatedMinutes: 12,
    pointsReward: 100,
    evidenceFiles: [
      'README_CHAIN.txt',
      'usb_acquire.log',
      'evidence_photo.jpg',
      'payload_readme.txt',
    ],
    tasks: [
      {
        id: 'r1-t1',
        number: 1,
        title: 'Task 1: Chain of Custody & Hardware Write-Blocking',
        stationFocus: 'write-blocker',
        briefing:
          'Before examining any file, ISO/IEC 27037 requires confirming that the original storage media was acquired through a verified write blocker and that source/destination SHA-256 hashes match bit-for-bit.',
        suggestedCommands: ['ls', 'cat README_CHAIN.txt', 'cat usb_acquire.log'],
        questions: [
          {
            id: 'r1-q1',
            prompt: 'Which hardware write-blocker model was used to image Exhibit EX-2026-USB-07?',
            answerMask: 'T****** ***',
            hint: 'Inspect the Hardware Bridge field inside usb_acquire.log.',
            acceptedAnswers: ['Tableau T8u', 'T8u'],
            explanation: 'Tableau T8u blocked all OS write/TRIM commands during forensic acquisition.',
          },
          {
            id: 'r1-q2',
            prompt: 'Enter the first 8 hex characters of the verified Source SHA-256 digest.',
            answerMask: '********',
            hint: 'Run `cat usb_acquire.log` and copy the prefix before e770c492...',
            acceptedAnswers: ['8f9c2a41'],
            explanation: 'Pre- and post-acquisition SHA-256 hashes both begin with 8f9c2a41.',
          },
        ],
      },
      {
        id: 'r1-t2',
        number: 2,
        title: 'Task 2: File Signature (Magic Bytes) & Metadata Spoofing',
        stationFocus: 'analysis-rig',
        briefing:
          'Suspects routinely rename confidential documents to .jpg or .txt to evade automated DLP scanners. Inspect offset 0x00 in hex and query document metadata.',
        suggestedCommands: ['xxd evidence_photo.jpg', 'exiftool evidence_photo.jpg'],
        questions: [
          {
            id: 'r1-q3',
            prompt: 'What are the first 4 hexadecimal magic bytes of `evidence_photo.jpg`?',
            answerMask: '** ** ** **',
            hint: 'Run `xxd evidence_photo.jpg` — authentic JPEGs start with FF D8 FF, whereas PDFs start with %PDF.',
            acceptedAnswers: ['25 50 44 46', '25504446'],
            explanation: '25 50 44 46 decodes to ASCII "%PDF", proving extension spoofing.',
          },
          {
            id: 'r1-q4',
            prompt: 'Which username appears in the `Author` metadata field of `evidence_photo.jpg`?',
            answerMask: '*.******_****',
            hint: 'Run `exiftool evidence_photo.jpg`.',
            acceptedAnswers: ['r.kapoor_acct'],
            explanation: 'Embedded PDF metadata preserves the creating account r.kapoor_acct.',
          },
        ],
      },
      {
        id: 'r1-t3',
        number: 3,
        title: 'Task 3: Disguised Binary & Embedded Artifact String',
        stationFocus: 'analysis-rig',
        briefing:
          'Inspect `payload_readme.txt` in hex to verify whether it is genuine plain text or a hidden executable dropper, then pull printable ASCII strings.',
        suggestedCommands: ['xxd payload_readme.txt', 'strings payload_readme.txt'],
        questions: [
          {
            id: 'r1-q5',
            prompt: 'What 2-letter ASCII signature at offset 0x00 identifies `payload_readme.txt` as a Windows PE executable?',
            answerMask: '**',
            hint: 'Hex bytes 4D 5A correspond to the DOS stub header.',
            acceptedAnswers: ['MZ'],
            explanation: '4D 5A ("MZ") marks Windows PE/DLL executables regardless of .txt naming.',
          },
          {
            id: 'r1-q6',
            prompt: 'Submit the hidden flag extracted from `strings payload_readme.txt`.',
            answerMask: 'FC{____________________}',
            hint: 'Run `strings payload_readme.txt` and look for the FC{...} marker.',
            acceptedAnswers: ['FC{MAGIC_BYTES_DONT_LIE}'],
            explanation: 'ASCII string extraction recovers developer PDB paths and staging markers.',
          },
        ],
      },
      {
        id: 'r1-t4',
        number: 4,
        title: 'Task 4: Courtroom Admissibility Under BSA 2023',
        stationFocus: 'evidence-vault',
        briefing:
          'Complete the Chain-of-Custody seal by identifying the Indian statutory provision that mandates electronic record certification and cryptographic hash values.',
        suggestedCommands: ['cat README_CHAIN.txt'],
        questions: [
          {
            id: 'r1-q7',
            prompt: 'Which Section of the Bharatiya Sakshya Adhiniyam (BSA), 2023 governs electronic evidence certificates (replacing IEA §65B)?',
            answerMask: 'Section **',
            hint: 'Check README_CHAIN.txt for the statutory citation.',
            acceptedAnswers: ['63', 'Section 63', '63(4)', 'Section 63(4)'],
            explanation: 'BSA 2023 Section 63(4) requires device identification plus hash verification.',
          },
        ],
      },
    ],
    debriefSummary: [
      'Hardware write-blocking (Tableau T8u) preserved SHA-256 8f9c2a41... across source and .E01 clone.',
      'Magic bytes 25 50 44 46 exposed a spoofed PDF ledger authored by r.kapoor_acct.',
      'Bytes 4D 5A (MZ) revealed a disguised Windows PE binary carrying FC{MAGIC_BYTES_DONT_LIE}.',
    ],
  },
  {
    id: 'fc-df-204',
    code: 'ROOM 02 · CASE FC-DF-204',
    level: 'intermediate',
    levelLabel: 'Intermediate',
    title: 'The Midnight Insider',
    subtitle: 'Phishing Header Hop Tracing, NTFS $MFT Timestomping & USBSTOR Logs',
    incidentTicket:
      'An employee received a fake security alert before an unauthorized USB data transfer occurred at night. Trace the email routing headers, prove anti-forensic NTFS timestomping on `exfil_tool.exe`, correlate Windows Event ID 4688 + USBSTOR serials, and note CERT-In escalation limits.',
    estimatedMinutes: 15,
    pointsReward: 150,
    evidenceFiles: [
      'incident_brief.txt',
      'phish_header.eml',
      'mft_timeline.csv',
      'usbstor_security.evtx',
    ],
    tasks: [
      {
        id: 'r2-t1',
        number: 1,
        title: 'Task 1: Email Header Origination Tracing',
        stationFocus: 'analysis-rig',
        briefing:
          'Mail transfer agents prepend each new `Received:` header at the top of the message. Always trace bottom-to-top to find the external originating server before internal relays.',
        suggestedCommands: ['ls', 'cat phish_header.eml'],
        questions: [
          {
            id: 'r2-q1',
            prompt: 'What is the true originating external attacker IP address in `phish_header.eml`?',
            answerMask: '***.***.***.**',
            hint: 'Inspect the bottom-most Received: header (added first).',
            acceptedAnswers: ['185.220.101.47'],
            explanation: '185.220.101.47 injected the spoofed message before the ISP filter hop.',
          },
          {
            id: 'r2-q2',
            prompt: 'What DMARC verification status did `mail-filter.isp-edge.in` record?',
            answerMask: '****',
            hint: 'Check the Authentication-Results line inside phish_header.eml.',
            acceptedAnswers: ['fail', 'dmarc=fail'],
            explanation: 'DMARC failed because both SPF and DKIM failed alignment checks.',
          },
        ],
      },
      {
        id: 'r2-t2',
        number: 2,
        title: 'Task 2: Detecting NTFS $MFT Timestomping',
        stationFocus: 'analysis-rig',
        briefing:
          'Attackers use user-mode APIs to backdate Explorer-visible timestamps (`$STANDARD_INFORMATION` / `0x10`), hoping analysts overlook kernel-maintained attributes (`$FILE_NAME` / `0x30`).',
        suggestedCommands: ['mftdump mft_timeline.csv'],
        questions: [
          {
            id: 'r2-q3',
            prompt: 'Which NTFS $MFT attribute code (e.g., 0x30) or name resists user-mode timestomping and exposes the real 2026 date?',
            answerMask: '$****_**** / 0x**',
            hint: 'Compare 0x10 vs 0x30 in `mftdump mft_timeline.csv`.',
            acceptedAnswers: ['$FILE_NAME', '0x30', '$FN'],
            explanation: '$FILE_NAME (0x30) can only be updated by the Windows NTFS kernel driver.',
          },
          {
            id: 'r2-q4',
            prompt: 'Submit the true `$FILE_NAME` creation date and time (UTC) of `exfil_tool.exe`.',
            answerMask: 'YYYY-MM-DD HH:MM:SS',
            hint: 'Read the 0x30 Created field for C:\\Temp\\exfil_tool.exe (without milliseconds).',
            acceptedAnswers: ['2026-12-09 22:14:01', '2026-12-09 22:14:01 UTC'],
            explanation: 'While $SI claimed 2021, $FN proves exfil_tool.exe was dropped on 2026-12-09 22:14:01.',
          },
        ],
      },
      {
        id: 'r2-t3',
        number: 3,
        title: 'Task 3: Registry USBSTOR & Windows Event Log Correlation',
        stationFocus: 'nvme-faraday',
        briefing:
          'Correlate physical flash drive insertion artifacts in `SYSTEM\\CurrentControlSet\\Enum\\USBSTOR` with Windows Security process execution logs.',
        suggestedCommands: ['evtx usbstor_security.evtx'],
        questions: [
          {
            id: 'r2-q5',
            prompt: 'Which Windows Security Event ID recorded the execution of `C:\\Temp\\exfil_tool.exe`?',
            answerMask: '****',
            hint: 'Process Creation events carry a 4-digit Event ID starting with 46.',
            acceptedAnswers: ['4688'],
            explanation: 'Event ID 4688 logs new process creation, parent PID, and command line.',
          },
          {
            id: 'r2-q6',
            prompt: 'What hardware serial number identifies the rogue USB storage device in `USBSTOR`?',
            answerMask: '****************',
            hint: 'Look at the iSerialNumber line in `evtx usbstor_security.evtx`.',
            acceptedAnswers: ['001CC0EC34F2B9A1'],
            explanation: 'USBSTOR serials uniquely tie a specific physical USB stick to the suspect host.',
          },
        ],
      },
      {
        id: 'r2-t4',
        number: 4,
        title: 'Task 4: CERT-In Cyber Incident Escalation Protocol',
        stationFocus: 'evidence-vault',
        briefing:
          'Review `incident_brief.txt` to confirm mandatory statutory incident reporting timelines under the 2022 CERT-In Cyber Security Directions.',
        suggestedCommands: ['cat incident_brief.txt'],
        questions: [
          {
            id: 'r2-q7',
            prompt: 'Within how many hours of noticing a qualifying cyber incident must it be reported to CERT-In?',
            answerMask: '* hours',
            hint: 'Read incident_brief.txt.',
            acceptedAnswers: ['6', '6 hours', '6 hrs'],
            explanation: 'CERT-In Directions (28 Apr 2022) mandate reporting within 6 hours + 180-day log retention.',
          },
        ],
      },
    ],
    debriefSummary: [
      'Phishing trace proved external origin IP 185.220.101.47 with SPF/DMARC failure.',
      '$FILE_NAME (0x30) exposed timestomping on exfil_tool.exe (real creation 2026-12-09 22:14:01 UTC).',
      'Event ID 4688 + USBSTOR serial 001CC0EC34F2B9A1 tied data staging to the physical USB exhibit.',
    ],
  },
  {
    id: 'fc-df-309',
    code: 'ROOM 03 · CASE FC-DF-309',
    level: 'advanced',
    levelLabel: 'Advanced',
    title: 'Operation Silent Tunnel',
    subtitle: 'Volatility 3 RAM Forensics, SQLite -wal Carving & PCAP DNS Exfiltration',
    incidentTicket:
      'Live response captured a volatile memory dump (`memory_win11.vmem`), an encrypted messenger SQLite WAL triplet (`msgstore.db` + `-wal`), and an inline Network TAP packet capture (`dns_capture.pcap`). Hunt the masqueraded process, carve deleted messages, decode the exfiltrated DNS payload, and cite the expert authority.',
    estimatedMinutes: 18,
    pointsReward: 200,
    evidenceFiles: [
      'ram_alert.txt',
      'memory_win11.vmem',
      'msgstore.db',
      'msgstore.db-wal',
      'dns_capture.pcap',
    ],
    tasks: [
      {
        id: 'r3-t1',
        number: 1,
        title: 'Task 1: Volatility 3 Process Masquerading & C2 Socket Hunt',
        stationFocus: 'analysis-rig',
        briefing:
          'Authentic `svchost.exe` instances always spawn from `services.exe` inside `C:\\Windows\\System32\\`. Inspect `vol3 pstree` and `vol3 netscan` on the captured RAM image.',
        suggestedCommands: ['ls', 'vol3 pstree', 'vol3 netscan'],
        questions: [
          {
            id: 'r3-q1',
            prompt: 'What is the PID of the spoofed `svchost.exe` executing from `C:\\Windows\\Temp\\`?',
            answerMask: '****',
            hint: 'Run `vol3 pstree` and spot the svchost.exe spawned by explorer.exe (PPID 2410).',
            acceptedAnswers: ['3984'],
            explanation: 'PID 3984 violates both expected PPID (services.exe) and binary path (System32).',
          },
          {
            id: 'r3-q2',
            prompt: 'What remote IP:Port is PID 3984 actively connected to in `vol3 netscan`?',
            answerMask: '***.***.***.**:****',
            hint: 'Run `vol3 netscan` and read the ForeignAddr column for PID 3984.',
            acceptedAnswers: ['185.220.101.47:4444'],
            explanation: 'PID 3984 maintains an ESTABLISHED outbound TCP C2 session to 185.220.101.47:4444.',
          },
        ],
      },
      {
        id: 'r3-t2',
        number: 2,
        title: 'Task 2: SQLite Write-Ahead Log (-wal) Frame Recovery',
        stationFocus: 'analysis-rig',
        briefing:
          'Always clone `.db`, `-wal`, and `-shm` together and query in immutable/read-only mode so SQLite does not checkpoint and destroy historical deleted chat frames.',
        suggestedCommands: ['sqlite3 --readonly msgstore.db'],
        questions: [
          {
            id: 'r3-q3',
            prompt: 'Which WAL frame number still holds the deleted suspect chat message intact?',
            answerMask: 'Frame #***',
            hint: 'Run `sqlite3 --readonly msgstore.db` and inspect the WAL frame dump.',
            acceptedAnswers: ['101', '#101', 'Frame #101'],
            explanation: 'Frame #101 contains the INSERT text prior to the Frame #102 DELETE tombstone.',
          },
          {
            id: 'r3-q4',
            prompt: 'What rendezvous location was recovered from Frame #101 (`"Meet at _________ _ at 23:00"`)?',
            answerMask: '_________ *',
            hint: 'Inspect the exact message body inside Frame #101.',
            acceptedAnswers: ['Warehouse B', 'Meet at Warehouse B at 23:00'],
            explanation: 'Read-only WAL parsing preserved the deleted meeting location verbatim.',
          },
        ],
      },
      {
        id: 'r3-t3',
        number: 3,
        title: 'Task 3: PCAP DNS Tunneling & Base32 Payload Decoding',
        stationFocus: 'network-tap',
        briefing:
          'DNS tunneling hides data inside high-entropy subdomain labels over UDP/53. Inspect the inline TAP capture with `tshark` and decode the Base32 payload.',
        suggestedCommands: ['tshark -r dns_capture.pcap', 'base32 -d IZBXWRCOKNPUGMT5'],
        questions: [
          {
            id: 'r3-q5',
            prompt: 'What Shannon entropy value (bits/char) triggered the alert on host `192.168.10.44`?',
            answerMask: '*.*8',
            hint: 'Run `tshark -r dns_capture.pcap` and check Stream B.',
            acceptedAnswers: ['4.78'],
            explanation: 'Shannon entropy of 4.78 bits/char combined with 60.0s periodic TXT beacons confirms DNS tunneling.',
          },
          {
            id: 'r3-q6',
            prompt: 'Decode `IZBXWRCOKNPUGMT5` using `base32 -d` and submit the final exfiltrated flag.',
            answerMask: 'FC{______}',
            hint: 'Run `base32 -d IZBXWRCOKNPUGMT5` in the forensic terminal.',
            acceptedAnswers: ['FC{DNS_C2}'],
            explanation: 'Decoding the Base32 subdomain exposes the exfiltrated flag FC{DNS_C2}.',
          },
        ],
      },
      {
        id: 'r3-t4',
        number: 4,
        title: 'Task 4: Statutory Examiner of Electronic Evidence',
        stationFocus: 'evidence-vault',
        briefing:
          'Document which Indian statutory provision certifies forensic laboratories to give legally recognized electronic evidence opinions.',
        suggestedCommands: ['cat ram_alert.txt'],
        questions: [
          {
            id: 'r3-q7',
            prompt: 'Which Section of the Information Technology Act, 2000 authorizes MeitY to notify Examiners of Electronic Evidence?',
            answerMask: 'Section ***',
            hint: 'Check ram_alert.txt.',
            acceptedAnswers: ['79A', 'Section 79A'],
            explanation: 'IT Act 2000 Section 79A notifies accredited forensic labs as Examiners of Electronic Evidence.',
          },
        ],
      },
    ],
    debriefSummary: [
      'Volatility 3 uncovered masqueraded svchost.exe (PID 3984) in C:\\Windows\\Temp\\ talking to 185.220.101.47:4444.',
      'Immutable SQLite WAL inspection carved deleted message "Meet at Warehouse B at 23:00" from Frame #101.',
      'PCAP inspection flagged 4.78 bits/char DNS entropy and decoded Base32 payload FC{DNS_C2}.',
    ],
  },
];

export function runRoomCommand(roomId: string, rawCommand: string): { output: string[]; clear?: boolean } {
  const trimmed = rawCommand.trim();
  if (!trimmed) return { output: [] };

  const parts = trimmed.split(/\s+/);
  const cmd = parts[0].toLowerCase();
  const arg = parts.slice(1).join(' ');

  if (cmd === 'clear' || cmd === 'cls') {
    return { output: [], clear: true };
  }

  if (cmd === 'help') {
    return {
      output: [
        'Available Forensic Shell Commands:',
        '  ls                     List mounted read-only evidence artifacts',
        '  cat <file>             Display text / log / header evidence file',
        '  sha256sum <file>       Verify SHA-256 cryptographic digest',
        '  xxd <file>             Inspect offset 0x00 hexadecimal magic bytes',
        '  exiftool <file>        Inspect embedded document / media metadata',
        '  strings <file>         Extract printable ASCII strings from binary',
        '  mftdump <file>         Compare NTFS $MFT 0x10 ($SI) vs 0x30 ($FN)',
        '  evtx <file>            Query Windows Event Log & USBSTOR records',
        '  vol3 pstree | netscan  Run Volatility 3 RAM forensics plugins',
        '  sqlite3 --readonly ... Inspect SQLite .db alongside -wal frames',
        '  tshark -r <pcap>       Analyze inline Network TAP DNS streams',
        '  base32 -d <token>      Decode RFC 4648 Base32 payload string',
        '  clear                  Clear terminal output',
      ],
    };
  }

  if (cmd === 'base32') {
    const token = parts[1] === '-d' || parts[1] === '--decode' ? parts.slice(2).join('') : parts.slice(1).join('');
    if (!token) {
      return { output: ['Usage: base32 -d <BASE32_STRING>'] };
    }
    try {
      const decoded = decodeBase32Token(token);
      return {
        output: [
          `[RFC 4648 Base32 Decoder]`,
          `Input  : ${token.toUpperCase()}`,
          `Decoded: ${decoded}`,
        ],
      };
    } catch (err) {
      return { output: [`base32 error: ${err instanceof Error ? err.message : 'Invalid Base32 input'}`] };
    }
  }

  const room = DFIR_CASE_ROOMS.find((r) => r.id === roomId) || DFIR_CASE_ROOMS[0];

  if (cmd === 'ls' || cmd === 'dir') {
    return {
      output: [
        `Mounted Read-Only Directory: /cases/${room.id} (ro,noatime,immutable)`,
        ...room.evidenceFiles.map((f) => `  -r--r--r--  1 examiner  dfir   ${f}`),
      ],
    };
  }

  // Room-specific artifact commands
  if (room.id === 'fc-df-101') {
    if (cmd === 'cat' && arg === 'README_CHAIN.txt') {
      return {
        output: [
          '=== FORENCLUE CHAIN OF CUSTODY RECORD ===',
          'Exhibit ID     : EX-2026-USB-07 (Kingston DataTraveler 32GB)',
          'Seized By      : Inspector A. Deshmukh, Cyber Cell',
          'Standard       : ISO/IEC 27037 & Bharatiya Sakshya Adhiniyam (BSA) 2023 Section 63',
          'Note           : Section 63(4) requires device details + cryptographic hash certificate.',
        ],
      };
    }
    if (cmd === 'cat' && arg === 'usb_acquire.log') {
      return {
        output: [
          '[ACQUISITION TELEMETRY - READ ONLY]',
          'Hardware Bridge : Tableau T8u USB 3.0 Forensic Write-Blocker',
          'Blocked Ops     : SCSI WRITE(10), TRIM, FORMAT -> DROPPED (0 writes)',
          'Output Image    : EX-2026-USB-07.E01',
          'Source SHA-256  : 8f9c2a41e770c492d0b1a44318fe298a1b2c3d4e5f6a7b8c9d0e1f2a3b4d11e7',
          'Verify SHA-256  : 8f9c2a41e770c492d0b1a44318fe298a1b2c3d4e5f6a7b8c9d0e1f2a3b4d11e7',
          'Hash Parity     : VERIFIED MATCH (Court-Admissible Clone)',
        ],
      };
    }
    if (cmd === 'sha256sum') {
      if (arg === 'evidence_photo.jpg') {
        return { output: ['a4d91c77e2b045198f11c3a048b9912e8f4a21c07d55e1a9b02c44d8e71033a1  evidence_photo.jpg'] };
      }
      if (arg === 'payload_readme.txt') {
        return { output: ['9b71d224bd62f3785d96d46ad3ea3d73319bfbc2890caadae2dff72519673ca7  payload_readme.txt'] };
      }
      return { output: [`sha256sum: specify one of: ${room.evidenceFiles.join(', ')}`] };
    }
    if (cmd === 'xxd') {
      if (arg === 'evidence_photo.jpg') {
        return {
          output: [
            '00000000: 2550 4446 2d31 2e37 0d0a 25e2 e3cf d30a  %PDF-1.7..%.....',
            '00000010: 3120 3020 6f62 6a0a 3c3c 2f54 7970 652f  1 0 obj.<</Type/',
            'Verdict : SPOOFED EXTENSION (.jpg header is actually %PDF-1.7: 25 50 44 46)',
          ],
        };
      }
      if (arg === 'payload_readme.txt') {
        return {
          output: [
            '00000000: 4d5a 9000 0300 0000 0400 0000 ffff 0000  MZ..............',
            '00000010: b800 0000 0000 0000 4000 0000 0000 0000  ........@.......',
            'Verdict : SPOOFED EXTENSION (.txt begins with 4D 5A / "MZ" Windows PE Binary)',
          ],
        };
      }
      return { output: [`xxd: try 'xxd evidence_photo.jpg' or 'xxd payload_readme.txt'`] };
    }
    if (cmd === 'exiftool' && arg === 'evidence_photo.jpg') {
      return {
        output: [
          'ExifTool Version Number         : 12.76',
          'File Name                       : evidence_photo.jpg',
          'File Type                       : PDF',
          'MIME Type                       : application/pdf',
          'PDF Version                     : 1.7',
          'Author                          : r.kapoor_acct',
          'Creator                         : LibreOffice 7.6 Writer',
          'Title                           : Confidential_Tender_Ledger_Q4',
        ],
      };
    }
    if (cmd === 'strings' && arg === 'payload_readme.txt') {
      return {
        output: [
          '!This program cannot be run in DOS mode.',
          '.text',
          '.rdata',
          'C:\\Users\\rkapoor\\staging\\dropper_v2.pdb',
          'http://185.220.101.47/gate.php',
          'DEBUG_TAG: FC{MAGIC_BYTES_DONT_LIE}',
        ],
      };
    }
  }

  if (room.id === 'fc-df-204') {
    if (cmd === 'cat' && arg === 'incident_brief.txt') {
      return {
        output: [
          '=== INCIDENT BRIEFING: CASE FC-DF-204 ===',
          'Scenario       : Suspected phishing compromise followed by midnight USB staging.',
          'Compliance     : Under CERT-In Directions (2022), qualifying incidents must be reported',
          '                 within 6 hours, with system/firewall logs preserved for 180 days.',
        ],
      };
    }
    if (cmd === 'cat' && arg === 'phish_header.eml') {
      return {
        output: [
          '--- RAW RECEIVED HEADERS (Read Bottom-to-Top Chronologically) ---',
          '[TOP / ADDED LAST]    Received: from mx.victim-mail.org (10.0.0.14) by mailbox-02.local; Tue, 15 Dec 2026 09:14:22 +0530',
          '[INTERMEDIATE HOP]    Received: from mail-filter.isp-edge.in (203.0.113.88) by mx.victim-mail.org; Tue, 15 Dec 2026 09:14:19 +0530',
          '[BOTTOM / ADDED FIRST] Received: from relay.unknown-mailer.net (185.220.101.47) by mail-filter.isp-edge.in; Tue, 15 Dec 2026 09:14:15 +0530',
          'Authentication-Results: spf=fail; dkim=none; dmarc=fail',
          'From: "IT Helpdesk" <support@corp-auth-help.in>',
        ],
      };
    }
    if ((cmd === 'mftdump' || cmd === 'cat') && arg === 'mft_timeline.csv') {
      return {
        output: [
          '=== NTFS $MFT ATTRIBUTE COMPARISON ===',
          'Record #9102 | C:\\Temp\\exfil_tool.exe | Size: 48,128 bytes (Non-Resident)',
          '  $STANDARD_INFORMATION (0x10) Created : 2021-01-10 09:00:00.0000 UTC  [USER-MODIFIABLE]',
          '  $FILE_NAME            (0x30) Created : 2026-12-09 22:14:01.4821 UTC  [KERNEL-PROTECTED]',
          '  Verdict: TIMESTOMPING DETECTED (Backdated by 5 years via SetFileTime)',
          '------------------------------------------------------------------------',
          'Record #4812 | C:\\Users\\Suspect\\notes.txt | Size: 412 bytes (Resident inside $MFT)',
          '  $STANDARD_INFORMATION (0x10) Created : 2026-12-09 22:16:04.1020 UTC',
          '  $FILE_NAME            (0x30) Created : 2026-12-09 22:16:04.1020 UTC',
        ],
      };
    }
    if ((cmd === 'evtx' || cmd === 'cat') && arg === 'usbstor_security.evtx') {
      return {
        output: [
          '=== CORRELATED WINDOWS EVENT LOG & REGISTRY ARTIFACTS ===',
          '[Security.evtx] Event ID 4688 (A new process has been created)',
          '  Timestamp          : 2026-12-09 22:15:12 UTC',
          '  New Process Name   : C:\\Temp\\exfil_tool.exe',
          '  Creator Process    : C:\\Windows\\System32\\cmd.exe',
          '[SYSTEM Hive] HKLM\\SYSTEM\\CurrentControlSet\\Enum\\USBSTOR\\Disk&Ven_SanDisk&Prod_Ultra\\001CC0EC34F2B9A1',
          '  Device FriendlyName: SanDisk Ultra USB 3.0',
          '  iSerialNumber      : 001CC0EC34F2B9A1',
          '  First Plug-in (setupapi.dev.log): 2026-12-09 22:12:40 UTC',
        ],
      };
    }
  }

  if (room.id === 'fc-df-309') {
    if (cmd === 'cat' && arg === 'ram_alert.txt') {
      return {
        output: [
          '=== VOLATILE INCIDENT TRIAGE: CASE FC-DF-309 ===',
          'Artifacts Acquired : memory_win11.vmem (16 GB RAM), msgstore.db + -wal + -shm, dns_capture.pcap',
          'Legal Authority    : Submitted to a MeitY-notified Examiner of Electronic Evidence',
          '                     under Information Technology Act, 2000 Section 79A.',
        ],
      };
    }
    if (cmd === 'vol3' && arg.toLowerCase() === 'pstree') {
      return {
        output: [
          'Volatility 3 Framework 2.7.0 — windows.pstree.PsTree',
          'PID    PPID   ImageFileName   Path                                          CreateTime',
          '4      0      System          [NT Kernel]                                   2026-12-14 08:01:02 UTC',
          '* 516  4      services.exe    C:\\Windows\\System32\\services.exe               2026-12-14 08:01:05 UTC',
          '** 892 516    svchost.exe     C:\\Windows\\System32\\svchost.exe -k netsvcs   2026-12-14 08:01:07 UTC',
          '2410   1980   explorer.exe    C:\\Windows\\explorer.exe                       2026-12-14 08:02:11 UTC',
          '* 3984 2410   svchost.exe     C:\\Windows\\Temp\\svchost.exe                  2026-12-15 03:41:19 UTC  <-- MASQUERADED!',
        ],
      };
    }
    if (cmd === 'vol3' && arg.toLowerCase() === 'netscan') {
      return {
        output: [
          'Volatility 3 Framework 2.7.0 — windows.netscan.NetScan',
          'Proto   LocalAddr             ForeignAddr           State         PID    Owner',
          'TCPv4   192.168.10.44:51820   142.250.193.78:443    CLOSED        2410   explorer.exe',
          'TCPv4   192.168.10.44:51822   185.220.101.47:4444   ESTABLISHED   3984   svchost.exe   <-- C2 SOCKET',
        ],
      };
    }
    if (cmd === 'sqlite3' && (arg.includes('msgstore.db') || arg.includes('--readonly'))) {
      return {
        output: [
          'SQLite Forensic Mode (?immutable=1 — Read-Only Triplet: .db + -wal + -shm)',
          '[Active B-Tree Table: messages] -> 0 matching records for msg_id=841 (deleted)',
          '[WAL Journal Append Frames (msgstore.db-wal)]',
          '  Frame #101 [UNCHECKPOINTED] : INSERT INTO messages (id, body, ts) VALUES (841, "Meet at Warehouse B at 23:00", "2026-12-15 03:39:10")',
          '  Frame #102 [TOMBSTONE]      : DELETE FROM messages WHERE id = 841',
          'Status: Frame #101 recovered verbatim without triggering destructive checkpoint.',
        ],
      };
    }
    if (cmd === 'tshark' && (arg.includes('dns_capture.pcap') || arg.startsWith('-r'))) {
      return {
        output: [
          'Capturing from inline passive Network TAP: dns_capture.pcap (UDP/53)',
          'Stream A | 192.168.10.18 -> A   cdn-assets.forenclue.in                   | Entropy: 2.74 bits | Normal',
          'Stream B | 192.168.10.44 -> TXT IZBXWRCOKNPUGMT5.exfil.c2-relay.net       | Entropy: 4.78 bits | 60.0s Beacon | 240B Reply',
          'Hint: Run `base32 -d IZBXWRCOKNPUGMT5` to decode the exfiltrated subdomain label.',
        ],
      };
    }
  }

  return {
    output: [
      `Command '${trimmed}' did not match an artifact in /cases/${room.id}.`,
      `Tip: Run 'help' or click one of the suggested command chips in the active Task.`,
    ],
  };
}
