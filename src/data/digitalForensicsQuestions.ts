import { QuizQuestion } from '@/types/quiz';
import volatilityPyramidImg from '@/assets/images/volatility_pyramid_diagram_1797174066147.jpg';
import writeBlockerImg from '@/assets/images/write_blocker_setup_1797174066458.jpg';
import diskClusterSlackImg from '@/assets/images/disk_cluster_slack_1797174067135.jpg';
import mbrGptLayoutImg from '@/assets/images/mbr_gpt_layout_1797174067639.jpg';
import ransomwareIrFlowImg from '@/assets/images/ransomware_ir_flow_1797174071155.jpg';
import sqliteWalForensicsImg from '@/assets/images/sqlite_wal_forensics_1797174068639.jpg';
import {
  DF_MOBILE_SEIZURE_FLOWCHART,
  DF_HEX_SPOOFING_DIAGRAM,
  DF_LIVE_VS_DEAD_FLOWCHART,
  DF_EMAIL_HEADER_TRACE_DIAGRAM,
  DF_NTFS_TIMESTOMPING_DIAGRAM,
  DF_VOLATILITY_PSTREE_DIAGRAM,
  DF_NTFS_MFT_RESIDENT_DIAGRAM,
  DF_DNS_TUNNELING_DIAGRAM,
} from './digitalForensicsDiagrams';

/**
 * Digital Forensics & Cybercrime Investigation — Upcoming Challenge Question Bank
 * Total: 25 Questions | 250 Points (10 Beginner, 10 Moderate, 5 Advanced)
 */
export const DIGITAL_FORENSICS_QUESTIONS: QuizQuestion[] = [
  // =========================================================================
  // BEGINNER TIER (10 Questions: Q1 - Q10)
  // =========================================================================
  {
    id: 'df-q1',
    difficulty: 'Beginner',
    questionFormat: 'Order of Volatility Diagram',
    question:
      'Based on the Order of Volatility Pyramid, why must responders capture RAM and CPU cache before powering off a live suspect computer?',
    options: [
      'They hold volatile data that vanishes immediately when power is cut',
      'They store offline archival backups that cannot be copied after reboot',
      'They occupy the lowest priority layer at the base of the pyramid',
      'They automatically wipe the hard drive if power stays connected',
    ],
    correctAnswerIndex: 0,
    explanation:
      'Under RFC 3227, evidence must be collected from most volatile to least volatile. CPU cache and system RAM sit at the peak of the pyramid because their contents—running malware, open sockets, and encryption keys—are lost the instant electrical power is removed.',
    hint: 'Focus on the top tier of the pyramid labeled "Collect First".',
    points: 10,
    image: volatilityPyramidImg,
    imageCaption: 'Figure 1: RFC 3227 Order of Volatility Pyramid from ephemeral memory (top) to offline backups (bottom).',
  },
  {
    id: 'df-q2',
    difficulty: 'Beginner',
    questionFormat: 'Core Principle MCQ',
    question:
      'During forensic disk imaging, an investigator computes MD5 and SHA-256 hashes of the suspect drive before imaging and verifies an exact digest match on the resulting .E01 image. Which fundamental cryptographic property ensures that altering even a single bit in the evidence triggers an unmistakable, completely different hash output?',
    options: [
      'Symmetric Key Substitution',
      'The Avalanche Effect (Collision-Resistant Integrity)',
      'Lossless Huffman Compression',
      'Steganographic Salt Padding',
    ],
    correctAnswerIndex: 1,
    explanation:
      'Cryptographic hash functions such as SHA-256 exhibit the Avalanche Effect: flipping even 1 bit of the input causes approximately 50% of the output digest bits to flip unpredictably. Computing and logging identical pre-acquisition and post-acquisition hashes establishes mathematical proof in court that the forensic bitstream copy is an exact, unaltered duplicate of the original media.',
    hint: 'Think of the cryptographic property where a 1-bit change cascades across roughly half of the hash digest.',
    points: 10,
  },
  {
    id: 'df-q3',
    difficulty: 'Beginner',
    questionFormat: 'Hardware Acquisition Diagram',
    question:
      'In the forensic imaging setup shown, what is the primary job of the Forensic Write Blocker placed between the suspect NVMe SSD and the workstation?',
    options: [
      'Allow read commands to copy data while blocking write commands to the SSD',
      'Decrypt BitLocker drives automatically without needing a recovery key',
      'Compress deleted disk sectors into a smaller ZIP file before imaging',
      'Update file access timestamps so the workstation can verify evidence hashes',
    ],
    correctAnswerIndex: 0,
    explanation:
      'A standard operating system automatically writes metadata (such as mount logs and access timestamps) when connecting a drive. A hardware write blocker permits only READ commands while dropping WRITE, FORMAT, and TRIM commands so the original evidence hash never changes.',
    hint: 'Observe the green read signal flow compared with the blocked red shield.',
    points: 10,
    image: writeBlockerImg,
    imageCaption: 'Figure 2: Hardware Write Blocker bridging a suspect NVMe SSD and a forensic acquisition workstation.',
  },
  {
    id: 'df-q4',
    difficulty: 'Beginner',
    questionFormat: 'Mobile Seizure Flowchart',
    question:
      'At a crime scene, a suspect smartphone is found powered ON and unlocked. After enabling Airplane Mode, what is the right immediate step to protect the evidence?',
    options: [
      'Place it in an RF-shielded Faraday bag with an external power bank',
      'Hold the power button to shut the smartphone down completely',
      'Remove the SIM card and connect the device to public Wi-Fi',
      'Restart the phone so it enters Before First Unlock mode',
    ],
    correctAnswerIndex: 0,
    explanation:
      'Turning an unlocked smartphone off locks its File-Based Encryption keys behind Before First Unlock (BFU). Keeping it powered on inside a Faraday bag with a battery pack blocks remote wipe commands while preserving live unlocked access.',
    hint: 'You need to keep the phone powered on while isolating all radio signals.',
    points: 10,
    image: DF_MOBILE_SEIZURE_FLOWCHART,
    imageCaption: 'Figure 3: First-responder field sequence for handling a powered-on unlocked smartphone.',
  },
  {
    id: 'df-q5',
    difficulty: 'Beginner',
    questionFormat: 'Storage Allocation Diagram',
    question:
      'In the disk cluster diagram, an active file ends at EOF partway through Cluster 2. Why do forensic examiners inspect the highlighted slack space?',
    options: [
      'It can preserve readable fragments of previously deleted files',
      'It stores BIOS motherboard settings and fan speed logs',
      'It holds the active computer RAM and live network sockets',
      'It keeps a full compressed backup of the operating system',
    ],
    correctAnswerIndex: 0,
    explanation:
      'Operating systems allocate storage in fixed clusters and rarely overwrite leftover bytes between the End-of-File (EOF) marker and the physical cluster boundary. That unused slack space frequently retains fragments of previously deleted documents, chats, or credentials.',
    hint: 'Look at the ghost binary digits remaining inside Cluster 2 after EOF.',
    points: 10,
    image: diskClusterSlackImg,
    imageCaption: 'Figure 4: Disk cluster allocation showing End-of-File (EOF) and highlighted residual slack space.',
  },
  {
    id: 'df-q6',
    difficulty: 'Beginner',
    questionFormat: 'Hex Magic Bytes Exhibit',
    question:
      'A suspect file is saved as "evidence_photo.jpg", yet its hexadecimal header reads 25 50 44 46 (%PDF-1.7). What concealment trick does this prove?',
    options: [
      'File extension spoofing to disguise a PDF as a JPEG photograph',
      'Timestomping to backdate the image creation timestamp',
      'Steganography hiding audio inside JPEG color pixels',
      'Disk fragmentation splitting a photo across multiple clusters',
    ],
    correctAnswerIndex: 0,
    explanation:
      'Authentic JPEG images begin with magic bytes FF D8 FF, whereas 25 50 44 46 (%PDF) identifies an Adobe PDF document. Renaming a sensitive PDF to .jpg to evade extension searches is known as file extension spoofing.',
    hint: 'Compare the ".jpg" filename against the "%PDF-1.7" header signature.',
    points: 10,
    image: DF_HEX_SPOOFING_DIAGRAM,
    imageCaption: 'Figure 5: Hexadecimal viewer output at offset 0x00000000 for suspect file evidence_photo.jpg.',
  },
  {
    id: 'df-q7',
    difficulty: 'Beginner',
    questionFormat: 'Core Principle MCQ',
    question:
      'Why must a digital forensic examiner capture a physical bitstream image (.dd / .E01) rather than copying suspect folders onto a USB drive using standard OS drag-and-drop (logical file copy)?',
    options: [
      'Standard OS copy changes timestamps, omits unallocated clusters, file slack, deleted records, boot sectors, and Alternate Data Streams (ADS), whereas a bitstream image clones every addressable sector',
      'Drag-and-drop automatically encrypts all copied text files using AES-256',
      'Bitstream images omit the operating system files so the investigator only sees pictures',
      'Standard OS copy cannot copy files larger than 4 MB onto an NTFS external drive',
    ],
    correctAnswerIndex: 0,
    explanation:
      'A logical file copy only reads active files recognized by the filesystem API, altering MACB timestamps in the process and completely missing deleted files in unallocated space, file slack, registry hives locked by the OS, $MFT records, and partition tables. A physical bitstream image reads raw sectors sequentially from LBA 0 to the end of the disk, preserving all latent digital evidence.',
    hint: 'Think about what exists on disk OUTSIDE active files visible in File Explorer.',
    points: 10,
  },
  {
    id: 'df-q8',
    difficulty: 'Beginner',
    questionFormat: 'Indian Cyber Law MCQ',
    question:
      'Under the Information Technology Act, 2000 (India), a cybercriminal uses a stolen Aadhaar-linked banking password to log in as a victim and then sends deceptive phishing links impersonating a bank officer over WhatsApp. Which pair of IT Act sections specifically penalizes Identity Theft and Cheating by Personation using a computer resource?',
    options: [
      'Section 43A (Compensation for negligence) and Section 79 (Intermediary safe harbor)',
      'Section 66C (Identity Theft) and Section 66D (Cheating by Personation using computer resource)',
      'Section 66F (Cyber Terrorism) and Section 67B (CSAM)',
      'Section 65 (Tampering with source code) and Section 72 (Breach of confidentiality)',
    ],
    correctAnswerIndex: 1,
    explanation:
      'In the IT Act, 2000 (as amended in 2008): Section 66C punishes fraudulent or dishonest use of an electronic signature, password, or unique identification feature of another person (Identity Theft, up to 3 years imprisonment + fine), while Section 66D punishes cheating by personation using any communication device or computer resource (common in OTP/KYC phishing, sextortion, and fake profile scams).',
    hint: 'Remember the two "66" sub-sections paired with Theft of Credentials (C) and Impersonation Fraud (D).',
    points: 10,
  },
  {
    id: 'df-q9',
    difficulty: 'Beginner',
    questionFormat: 'Artifact Classification',
    question:
      'Which of the following Windows artifacts persists in NON-VOLATILE disk storage across system reboots—allowing examiners to inspect past system memory snapshots even on a powered-off laptop?',
    options: [
      'Live ARP Neighbor Cache entries in kernel memory',
      'Active ephemeral TCP sockets visible via netstat -ano',
      'CPU L1 Instruction Cache lines',
      'hiberfil.sys (Hibernation compressed RAM image) and pagefile.sys',
    ],
    correctAnswerIndex: 3,
    explanation:
      'When Windows hibernates, it writes the entire contents of physical RAM to C:\\hiberfil.sys on the hard drive/SSD; similarly, pagefile.sys stores paged-out virtual memory blocks on disk. Unlike live ARP caches, CPU caches, or active TCP socket tables—which vanish upon power loss—hiberfil.sys and pagefile.sys remain on non-volatile storage and can be parsed with Volatility or strings post-mortem.',
    hint: 'Identify the files saved on C:\\ that retain RAM contents after the machine sleeps or hibernates.',
    points: 10,
  },
  {
    id: 'df-q10',
    difficulty: 'Beginner',
    questionFormat: 'Concealment & Steganalysis',
    question:
      'How does Digital Steganography (such as Least Significant Bit embedding in a lossless 24-bit PNG image) differ fundamentally from Cryptography during a forensic investigation?',
    options: [
      'Cryptography conceals the very existence of any message, whereas Steganography leaves ciphertext plainly visible',
      'Steganography converts files into hexadecimal hashes that cannot be reversed',
      'Cryptography scrambles message content into unreadable ciphertext (often visibly obvious), whereas Steganography conceals the very existence of the payload inside an innocuous carrier medium (image/audio)',
      'Steganography can only hide text inside Microsoft Word .docx comments',
    ],
    correctAnswerIndex: 2,
    explanation:
      'Cryptography renders plaintext unreadable via mathematical ciphers, yet the presence of an encrypted container or PGP block is immediately obvious to an analyst. Steganography hides the existence of communication altogether—for example, flipping the 1 least-significant bit of RGB color channels in a BMP/PNG carrier image, which produces visually imperceptible pixel changes detectable only via statistical Chi-square or RS steganalysis.',
    hint: 'Compare hiding the MEANING of a message (scrambling) versus hiding the EXISTENCE of a message (carrier media).',
    points: 10,
  },

  // =========================================================================
  // MODERATE TIER (10 Questions: Q11 - Q20)
  // =========================================================================
  {
    id: 'df-q11',
    difficulty: 'Moderate',
    questionFormat: 'Acquisition Decision Flowchart',
    question:
      'A suspect laptop is powered ON with BitLocker disk encryption unlocked. Why is Option A (pulling the power plug) a major forensic mistake compared to live acquisition?',
    options: [
      'Power loss clears active BitLocker decryption keys from volatile RAM',
      'Unplugging immediately erases the Windows Registry USBSTOR entries',
      'Write blockers cannot image SSDs that were unplugged while running',
      'Shutting down converts encrypted NTFS drives into legacy FAT32 disks',
    ],
    correctAnswerIndex: 0,
    explanation:
      'While an encrypted laptop stays powered on and unlocked, its BitLocker volume decryption keys remain in RAM and files can be read directly. Pulling the plug flushes RAM, leaving the drive locked as ciphertext unless a recovery key is obtained.',
    hint: 'Think about where BitLocker keeps its active decryption keys while the laptop runs.',
    points: 10,
    image: DF_LIVE_VS_DEAD_FLOWCHART,
    imageCaption: 'Figure 6: Decision workflow comparing cold shutdown against live RAM and volume capture.',
  },
  {
    id: 'df-q12',
    difficulty: 'Moderate',
    questionFormat: 'Partition Layout Diagram',
    question:
      'A suspect wipes the Primary Header at the start of a UEFI GPT drive so it appears uninitialized. Based on the GPT layout diagram, how can an examiner recover the partition table?',
    options: [
      'Read the redundant Backup Header Block stored at the far end of the disk',
      'Convert the damaged drive to Legacy MBR inside Windows Disk Management',
      'Extract the missing partition boundaries from the motherboard CMOS chip',
      'Rebuild the primary header using logs inside the Windows Prefetch folder',
    ],
    correctAnswerIndex: 0,
    explanation:
      'Unlike Legacy MBR, which keeps only one partition table at the start of the disk, UEFI GPT writes a complete redundant Backup Header Block at the very end of the physical drive so damaged primary headers can be reconstructed.',
    hint: 'Check the green block located at the far right end of the UEFI GPT bar.',
    points: 10,
    image: mbrGptLayoutImg,
    imageCaption: 'Figure 7: Disk layout comparison showing Legacy MBR vs. redundant Backup Header in UEFI GPT.',
  },
  {
    id: 'df-q13',
    difficulty: 'Moderate',
    questionFormat: 'Email Header Trace Exhibit',
    question:
      'Examine the phishing email header excerpt below. Which reading rule and IP address identify the attacker server that originally sent this spoofed message?',
    options: [
      'Read Received headers bottom-to-top; originating IP is 185.220.101.47',
      'Read Received headers top-to-bottom; originating IP is 10.0.0.14',
      'Trust the From domain bank-verify-in.co because SPF passed checks',
      'Rely on the recipient display name since headers cannot be forged',
    ],
    correctAnswerIndex: 0,
    explanation:
      'Each mail server prepends its Received line at the top of the message, so investigators trace email hops chronologically from bottom to top. Here the bottom hop shows public IP 185.220.101.47, while 10.0.0.14 is an internal recipient LAN IP and SPF/DMARC failed.',
    hint: 'Remember that mail servers add each new Received line to the TOP of the header.',
    points: 10,
    image: DF_EMAIL_HEADER_TRACE_DIAGRAM,
    imageCaption: 'Figure 8: Phishing email header log with Authentication-Results and Received routing hops.',
  },
  {
    id: 'df-q14',
    difficulty: 'Moderate',
    questionFormat: 'NTFS $MFT Timestamp Table',
    question:
      'In the NTFS $MFT table for payload.exe, the Explorer-visible $STANDARD_INFORMATION date reads 2021 while the kernel-managed $FILE_NAME reads 2026. What does this mismatch prove?',
    options: [
      'Timestomping — user-visible timestamps were deliberately backdated',
      'Normal clock drift from an automatic daylight-saving time change',
      'RAID striping delay between two secondary solid-state disks',
      'Scheduled timestamp rollback triggered by Windows Defender scans',
    ],
    correctAnswerIndex: 0,
    explanation:
      'Windows Explorer displays $STANDARD_INFORMATION (0x10), which user-mode tools can backdate via SetFileTime APIs. Because $FILE_NAME (0x30) is controlled strictly by the NTFS kernel driver, a 2021 $SI creation date predating a 2026 $FN creation date proves deliberate timestomping.',
    hint: 'Compare which timestamp attribute user-mode tools can alter vs. kernel-protected $FILE_NAME.',
    points: 10,
    image: DF_NTFS_TIMESTOMPING_DIAGRAM,
    imageCaption: 'Figure 9: NTFS $MFT attribute table comparing $STANDARD_INFORMATION and $FILE_NAME creation dates.',
  },
  {
    id: 'df-q15',
    difficulty: 'Moderate',
    questionFormat: 'Registry & USB Correlation',
    question:
      'During an intellectual property theft case on a Windows 11 workstation, an examiner needs to prove: (1) the exact hardware Serial Number of a SanDisk USB drive, (2) the first time it was plugged in, and (3) which local user account accessed it. Which trio of Windows artifacts establishes this complete attribution chain?',
    options: [
      'SYSTEM\\CurrentControlSet\\Enum\\USBSTOR (VID/PID & Serial) + C:\\Windows\\INF\\setupapi.dev.log (First Install Timestamp) + NTUSER.DAT\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\MountPoints2 (User Attribution)',
      'SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion + pagefile.sys + hosts file',
      'SAM\\Domains\\Account + C:\\Windows\\System32\\drivers\\etc\\services + Prefetch',
      'boot.ini + $Bitmap + Firefox places.sqlite',
    ],
    correctAnswerIndex: 0,
    explanation:
      'USB forensics in Windows correlates multiple hives and logs: (1) SYSTEM\\CurrentControlSet\\Enum\\USBSTOR records the device Vendor ID, Product ID, and unique USB Serial Number; (2) C:\\Windows\\INF\\setupapi.dev.log logs the exact local timestamp of initial PnP driver installation; and (3) each user\'s NTUSER.DAT\\...\\MountPoints2 stores the volume GUID proving which specific user account was logged on when the drive mounted (correlatable via SYSTEM\\MountedDevices and LNK files).',
    hint: 'Match Hardware Serial (SYSTEM hive) -> First Driver Plug-in Log (INF folder) -> Per-User Hive (NTUSER.DAT).',
    points: 10,
  },
  {
    id: 'df-q16',
    difficulty: 'Moderate',
    questionFormat: 'Data Recovery Puzzle',
    question:
      'While carving deleted photographs from unallocated space of a heavily used FAT32 SD card, an automated header-footer carver (Scalpel) finds a JPEG header (FF D8 FF E0) at Cluster 500 and a JPEG footer (FF D9) at Cluster 512, but the recovered photo shows normal pixels at the top followed by solid gray distortion across the bottom half. What caused this, and which advanced technique resolves it?',
    options: [
      'The SD card was magnetized; only electron microscopy can read the bottom pixels',
      'File Fragmentation; unrelated data clusters from another file sit between Cluster 500 and 512, causing naive contiguous header-footer carving to ingest garbage—resolved by Bifragment Gap Carving (BGC) or smart entropy/MCU stream validation',
      'JPEG compression automatically turns the bottom half gray whenever SHA-256 hashing is enabled',
      'FAT32 stores the top half of JPEGs in $MFT and the bottom half in swap space',
    ],
    correctAnswerIndex: 1,
    explanation:
      'Traditional signature carvers assume files are stored contiguously between Header (SOI: FF D8 FF) and Footer (EOI: FF D9). When a file is fragmented across non-contiguous clusters on an aged volume, naive carving swallows intervening foreign clusters into the JPEG Huffman entropy-coded scan stream—corrupting the image from the fragmentation offset onward. Advanced carving methods like Bifragment Gap Carving (BGC) test candidate cluster gaps to reassemble valid fragmented streams.',
    hint: 'What happens when a deleted file was NOT stored in consecutive adjacent clusters on disk?',
    points: 10,
  },
  {
    id: 'df-q17',
    difficulty: 'Moderate',
    questionFormat: 'Network Packet Flag Analysis',
    question:
      'Reviewing a corporate firewall PCAP log, a network forensic analyst spots two distinct reconnaissance/DoS patterns: Stream 1 sends thousands of TCP packets with ONLY the [SYN] flag set from spoofed IPs without ever replying to [SYN, ACK], while Stream 2 sends probes with [FIN, PSH, URG] flags simultaneously enabled. Identify Stream 1 and Stream 2 accurately.',
    options: [
      'Stream 1 is a Normal HTTP/3 QUIC handshake; Stream 2 is an ICMP Ping Sweep',
      'Stream 1 is an ARP Cache Poisoning attack; Stream 2 is a DHCP Starvation attack',
      'Stream 1 is a TCP SYN Flood DoS (exhausting half-open TCB backlog queues); Stream 2 is an Nmap Xmas Tree Scan (used to probe stateless firewall/OS RFC 793 port responses)',
      'Stream 1 is DNS Zone Transfer (AXFR); Stream 2 is BGP Route Hijacking',
    ],
    correctAnswerIndex: 2,
    explanation:
      'In a TCP SYN Flood (Stream 1), the attacker initiates thousands of half-open connections (SYN -> server replies SYN-ACK and waits in SYN_RCVD), never returning the final ACK—exhausting the target server\'s Transmission Control Block (TCB) connection table. In an Nmap Xmas Tree Scan (Stream 2), setting FIN, PSH, and URG flags simultaneously ("lit up like a Christmas tree") violates normal TCP state transitions: RFC 793-compliant systems return RST on closed ports and stay silent on open/filtered ports.',
    hint: 'Think of half-open TCP handshakes exhausting backlog queues, and the classic Nmap scan named after "lit up" flags (FIN+PSH+URG).',
    points: 10,
  },
  {
    id: 'df-q18',
    difficulty: 'Moderate',
    questionFormat: 'Mobile Extraction Hierarchy',
    question:
      'According to the NIST SP 800-101 Mobile Forensic Extraction Pyramid (Manual -> Logical -> File System -> Physical -> Chip-Off/JTAG), why does a standard Level 2 Logical Extraction (e.g., standard ADB backup / iTunes backup) fail to recover deleted WhatsApp/SMS entries stored in SQLite unallocated pages?',
    options: [
      'Logical extraction communicates only with the OS/API to fetch currently active, user-accessible files and databases—completely bypassing raw unallocated NAND flash blocks, deleted SQLite freelist pages, and OS-protected system partitions',
      'Logical extraction physically desolders the eMMC flash chip using hot air, destroying RAM',
      'Logical extraction only copies photographs and ignores all SQLite databases',
      'Level 2 Logical extraction requires JTAG boundary-scan soldering onto the smartphone PCB',
    ],
    correctAnswerIndex: 0,
    explanation:
      'In the mobile extraction hierarchy, Logical Extraction queries the mobile operating system via APIs (ADB backup, MTP, iTunes protocol) to retrieve active files the OS chooses to share. It cannot see raw NAND flash pages, unallocated blocks, deleted SQLite freelist records, or restricted /data/data directories—which require higher-tier File System, Physical (bootloader/exploit), or hardware Chip-Off / ISP / JTAG acquisitions.',
    hint: 'Contrast asking the OS API for active files (Logical) versus reading raw storage blocks (Physical).',
    points: 10,
  },
  {
    id: 'df-q19',
    difficulty: 'Moderate',
    questionFormat: 'BSA 2023 Statutory Admissibility',
    question:
      'In an Indian criminal trial under the Bharatiya Sakshya Adhiniyam (BSA), 2023 (which replaced the Indian Evidence Act, 1872), the prosecution submits CCTV footage exported to a pen drive from a store NVR along with a forensic lab report. Which statutory provision governs the mandatory admissibility certificate (including device details and cryptographic hash value) and who provides expert authentication under IT Act Section 79A?',
    options: [
      'Section 63 of BSA, 2023 (specifically Section 63(4) & Schedule Certificate signed by the person in lawful control of the device/system AND an expert where applicable, recording the SHA-256/MD5 hash); Section 79A IT Act authorizes the Central Government to notify Examiners of Electronic Evidence',
      'Section 144 of the Motor Vehicles Act; certified verbally by the investigating constable without a hash',
      'Section 65B of the repealed 1872 Act alone without any hash requirement in the BSA Schedule',
      'Section 43 of the Indian Contract Act; certified exclusively by the hardware manufacturer abroad',
    ],
    correctAnswerIndex: 0,
    explanation:
      'Section 63 of the Bharatiya Sakshya Adhiniyam (BSA), 2023 modernizes and replaces the former Section 65B of the Indian Evidence Act. Notably, BSA Section 63(4) plus its statutory Schedule Certificate explicitly require identifying the electronic device, describing its lawful operational control, AND documenting the cryptographic Hash Value (e.g., SHA-256) of the electronic record—signed by the person in control and/or an expert. Under Section 79A of the IT Act, 2000, MeitY notifies accredited forensic labs as Examiners of Electronic Evidence to issue expert forensic opinions.',
    hint: 'Recall the BSA 2023 replacement for Section 65B IEA and its newly added Schedule requirement for a Hash Value.',
    points: 10,
  },
  {
    id: 'df-q20',
    difficulty: 'Moderate',
    questionFormat: 'Windows Execution Artifact Matching',
    question:
      'An attacker executes a portable malware tool "C:\\Users\\Public\\nc.exe" three times, then deletes the executable from disk. Even though nc.exe no longer exists in the filesystem, the examiner recovers: (a) a binary file tracking its run count = 3, last 8 execution timestamps, and loaded DLLs, PLUS (b) a Windows registry hive storing the SHA-1 hash of the deleted binary. Which pair of Windows artifacts provides these two pieces of evidence?',
    options: [
      '(a) Windows Hosts File and (b) NTUSER.DAT\\TypedURLs',
      '(a) Windows Prefetch (C:\\Windows\\Prefetch\\NC.EXE-*.pf) and (b) Amcache.hve (C:\\Windows\\AppCompat\\Programs\\Amcache.hve)',
      '(a) Recycle Bin ($I/$R files) and (b) SAM Hive',
      '(a) ARP Cache and (b) Master Boot Record (LBA 0)',
    ],
    correctAnswerIndex: 1,
    explanation:
      'Windows Prefetch (.pf files) records program execution metadata including exact executable name, run count, up to the last 8 execution timestamps, and referenced files/DLLs (persisting even after the binary is deleted). Meanwhile, Amcache.hve (introduced with Windows 8+) stores application compatibility metadata including the full path, file size, compilation timestamp, and the SHA-1 cryptographic hash of executed programs—allowing threat intelligence hash lookups even when the malware sample is gone.',
    hint: 'Pair the ".pf" execution counter artifact with the AppCompat hive that computes SHA-1 hashes.',
    points: 10,
  },

  // =========================================================================
  // ADVANCED TIER (5 Questions: Q21 - Q25)
  // =========================================================================
  {
    id: 'df-q21',
    difficulty: 'Advanced',
    questionFormat: 'Volatility Process Tree Exhibit',
    question:
      'Inspect the Volatility windows.pstree output from a suspect RAM image. Which process entry exhibits clear signs of Process Masquerading?',
    options: [
      'PID 3984 (svchost.exe), spawned by explorer.exe in C:\\Windows\\Temp',
      'PID 892 (svchost.exe), spawned by services.exe in System32',
      'PID 312 (smss.exe), running directly beneath System (PID 4)',
      'PID 516 (services.exe), managing legitimate system service hosts',
    ],
    correctAnswerIndex: 0,
    explanation:
      'Legitimate Windows svchost.exe processes must be spawned by services.exe (PID 516) from C:\\Windows\\System32\\. PID 3984 uses the trusted "svchost.exe" name while running out of C:\\Windows\\Temp\\ under explorer.exe (PID 2410), proving masquerading.',
    hint: 'Compare the parent process and directory path of the two svchost.exe entries.',
    points: 10,
    image: DF_VOLATILITY_PSTREE_DIAGRAM,
    imageCaption: 'Figure 10: Volatility 3 windows.pstree excerpt showing process IDs, parent PIDs, and executable paths.',
  },
  {
    id: 'df-q22',
    difficulty: 'Advanced',
    questionFormat: 'NTFS $MFT Architecture Schematic',
    question:
      'A suspect runs a wiper tool that overwrites ONLY unallocated external disk clusters. Why does the 450-byte file seed.txt still survive intact in the NTFS layout?',
    options: [
      'Small files under ~700 bytes are stored resident directly inside the $MFT record',
      'Text files ending in .txt are backed up inside the BIOS firmware chip',
      'External cluster wipers automatically skip files located on solid-state drives',
      'NTFS stores all small text files inside the Legacy MBR boot sector',
    ],
    correctAnswerIndex: 0,
    explanation:
      'Each NTFS $MFT record is 1,024 bytes. When a file payload is small enough (~700 bytes or less) to fit inside the record alongside its metadata attributes, NTFS marks it as Resident ($DATA inside $MFT) rather than allocating external clusters—so wiping unallocated clusters misses it completely.',
    hint: 'Compare File A inside the 1,024-byte $MFT entry against File B pointing to external clusters.',
    points: 10,
    image: DF_NTFS_MFT_RESIDENT_DIAGRAM,
    imageCaption: 'Figure 11: NTFS $MFT storage comparison between a small resident file and a larger non-resident file.',
  },
  {
    id: 'df-q23',
    difficulty: 'Advanced',
    questionFormat: 'Ransomware Incident Response Flowchart',
    question:
      'In Stages 2 and 3 of the Ransomware Incident Response workflow, why do responders disconnect only the network while keeping power ON before capturing a RAM dump?',
    options: [
      'To halt network spread while preserving active processes and keys in memory',
      'To trigger Windows to automatically restore deleted Shadow Copies offline',
      'To convert asymmetric attacker public keys into private decryption keys',
      'To allow cloud backups to finish syncing encrypted desktop directories',
    ],
    correctAnswerIndex: 0,
    explanation:
      'Disconnecting Ethernet and Wi-Fi halts lateral ransomware spread to other hosts. Keeping power on until a RAM dump is captured preserves unpacked encryptor binaries, C2 network connections, and potential in-memory keys before any shutdown clears RAM.',
    hint: 'Balance stopping lateral network spread against losing volatile RAM contents.',
    points: 10,
    image: ransomwareIrFlowImg,
    imageCaption: 'Figure 12: Four-stage Ransomware Incident Response workflow from alert to clean backup restoration.',
  },
  {
    id: 'df-q24',
    difficulty: 'Advanced',
    questionFormat: 'DNS PCAP Telemetry Exhibit',
    question:
      'Comparing Stream A and Stream B in the UDP/53 packet capture summary, what covert attack technique does Stream B indicate?',
    options: [
      'DNS Tunneling and C2 Beaconing via high-entropy encoded subdomains',
      'Normal Content Delivery Network (CDN) web caching load balancing',
      'Local Ethernet ARP Cache Poisoning between internal workstations',
      'TCP SYN-ACK reflection flood targeting an HTTP web portal',
    ],
    correctAnswerIndex: 0,
    explanation:
      'Stream B emits long random-looking subdomains (Shannon Entropy 4.78) at an exact 60.0-second loop and receives 240-byte Base64 TXT payloads. Those three indicators prove covert DNS tunneling and periodic Command-and-Control (C2) beaconing.',
    hint: 'Look at the high entropy (4.78), fixed 60.0s interval, and oversized Base64 TXT responses in Stream B.',
    points: 10,
    image: DF_DNS_TUNNELING_DIAGRAM,
    imageCaption: 'Figure 13: UDP/53 DNS packet capture comparison between baseline traffic and flagged Stream B.',
  },
  {
    id: 'df-q25',
    difficulty: 'Advanced',
    questionFormat: 'Mobile SQLite WAL Forensics Diagram',
    question:
      'A suspect deletes an incriminating chat shortly before arrest, leaving both the older message frame and delete marker inside the -wal file. What happens if an analyst opens only the .db file in a standard read/write SQLite viewer?',
    options: [
      'An automatic checkpoint runs and permanently overwrites the older message frame',
      'The deleted chat message automatically restores itself into the active table',
      'The -shm index file encrypts the main database with a new workstation key',
      'SQLite copies every deleted frame safely into an unencrypted recovery folder',
    ],
    correctAnswerIndex: 0,
    explanation:
      'In SQLite Write-Ahead Logging (WAL) mode, uncheckpointed inserts and deletions temporarily coexist in the companion -wal file. Opening the main .db file in a standard read/write tool triggers a checkpoint that commits the deletion and wipes the historical WAL frame forever, so all three files (.db, -wal, -shm) must be copied and examined read-only.',
    hint: 'Consider what opening a WAL database read/write triggers at the Checkpoint Gate.',
    points: 10,
    image: sqliteWalForensicsImg,
    imageCaption: 'Figure 14: Mobile SQLite WAL forensics architecture showing .db, -wal transaction frames, and -shm index.',
  },
];
