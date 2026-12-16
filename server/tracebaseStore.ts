import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export type TracebaseDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';
export type TracebaseEvidenceFormat = 'text' | 'json';

export interface TracebaseEvidenceFile {
  filename: string;
  format: TracebaseEvidenceFormat;
  description: string;
  content: string;
}

export interface TracebaseTaskRecord {
  id: string;
  order: number;
  title: string;
  concept: string;
  question: string;
  placeholder?: string;
  hint: string;
  acceptedAnswers: string[];
  explanation: string;
}

export interface TracebaseFinalChallengeRecord {
  title: string;
  prompt: string;
  placeholder?: string;
  hint: string;
  acceptedAnswers: string[];
  explanation: string;
}

export interface TracebaseConclusionRecord {
  summary: string;
  takeaways: string[];
  nextRoomSlug: string | null;
}

export interface TracebaseRoomRecord {
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  difficulty: TracebaseDifficulty;
  estimatedMinutes: number;
  prerequisites: string[];
  caseBrief: string;
  learningObjectives: string[];
  evidenceFiles: TracebaseEvidenceFile[];
  tasks: TracebaseTaskRecord[];
  finalChallenge: TracebaseFinalChallengeRecord;
  conclusion: TracebaseConclusionRecord;
  updatedAt: string;
}

const DATA_ROOT = path.resolve(process.cwd(), 'data');
const STORE_FILE_PATH = path.resolve(DATA_ROOT, 'tracebase-rooms.json');
const ADMIN_AUTH_FILE_PATH = path.resolve(DATA_ROOT, 'tracebase-admin.json');

function ensureConfinedPath(targetPath: string): string {
  const resolved = path.resolve(targetPath);
  if (resolved !== DATA_ROOT && !resolved.startsWith(DATA_ROOT + path.sep)) {
    throw new Error('Invalid storage path outside data directory.');
  }
  return resolved;
}

const DEFAULT_STARTER_ROOMS: TracebaseRoomRecord[] = [
  {
    slug: 'first-look-at-pcaps',
    title: 'First Look at PCAPs',
    subtitle: 'Beginner network traffic triage using a synthetic packet timeline and DNS/HTTP summary.',
    category: 'Network Forensics',
    difficulty: 'Beginner',
    estimatedMinutes: 25,
    prerequisites: [],
    caseBrief:
      'At 09:12 UTC on March 14, 2026, an internal workstation named ws-analyst-02 generated an unexpected outbound data transfer alert at the perimeter sensor. Rather than running live packet capture software, you have been given two synthetic export logs representing the packet timeline and DNS/HTTP session summaries. Reconstruct who initiated the traffic, what domains were resolved, and which URI carried the data out.',
    learningObjectives: [
      'Distinguish source and destination IP addresses and service ports in a packet timeline.',
      'Correlate DNS queries and returned A-records with subsequent TCP/HTTP connections.',
      'Inspect HTTP methods, host headers, URI paths, and status codes in synthetic session exports.',
      'Assemble a chronological micro-timeline across DNS resolution and file transfer events.',
    ],
    evidenceFiles: [
      {
        filename: 'packet-timeline.txt',
        format: 'text',
        description: 'Synthetic human-readable packet timeline (UTC timestamps, RFC 1918 & RFC 5737 documentation IPs).',
        content: [
          '# TRACEBASE SYNTHETIC PACKET TIMELINE (SIMULATION ONLY)',
          '# Capture Window: 2026-03-14T09:12:00Z .. 2026-03-14T09:14:25Z',
          '# Sensor: perimeter-tap-sim01 | All IPs strictly synthetic (RFC 1918 / RFC 5737)',
          'FRAME | TIMESTAMP_UTC        | PROTO | SRC_IP:PORT         -> DST_IP:PORT          | SUMMARY',
          '0001  | 2026-03-14T09:12:04Z | DNS   | 10.20.4.18:54112    -> 10.20.0.2:53         | Standard query A portal.northstar-hr.example.com',
          '0002  | 2026-03-14T09:12:04Z | DNS   | 10.20.0.2:53        -> 10.20.4.18:54112     | Response A 198.51.100.42 (TTL 300)',
          '0003  | 2026-03-14T09:12:05Z | TCP   | 10.20.4.18:55201    -> 198.51.100.42:443    | [SYN] Seq=0 Win=64240',
          '0004  | 2026-03-14T09:12:05Z | TLS   | 10.20.4.18:55201    -> 198.51.100.42:443    | Client Hello SNI=portal.northstar-hr.example.com',
          '0005  | 2026-03-14T09:12:41Z | DNS   | 10.20.4.18:54890    -> 10.20.0.2:53         | Standard query A assets-cdn.example.net',
          '0006  | 2026-03-14T09:12:41Z | DNS   | 10.20.0.2:53        -> 10.20.4.18:54890     | Response A 192.0.2.15 (TTL 120)',
          '0007  | 2026-03-14T09:13:10Z | DNS   | 10.20.4.18:55910    -> 10.20.0.2:53         | Standard query A telemetry-sync.example.net',
          '0008  | 2026-03-14T09:13:10Z | DNS   | 10.20.0.2:53        -> 10.20.4.18:55910     | Response A 203.0.113.77 (TTL 60)',
          '0009  | 2026-03-14T09:13:12Z | TCP   | 10.20.4.18:56104    -> 203.0.113.77:80      | [SYN] Seq=0 Win=64240',
          '0010  | 2026-03-14T09:13:12Z | TCP   | 203.0.113.77:80     -> 10.20.4.18:56104     | [SYN, ACK] Seq=0 Ack=1',
          '0011  | 2026-03-14T09:13:18Z | HTTP  | 10.20.4.18:56104    -> 203.0.113.77:80      | POST /api/v1/export-bundle.zip HTTP/1.1 (Host: telemetry-sync.example.net, Content-Length: 482190)',
          '0012  | 2026-03-14T09:13:20Z | HTTP  | 203.0.113.77:80     -> 10.20.4.18:56104     | HTTP/1.1 200 OK (status=received, bytes=482190)',
          '0013  | 2026-03-14T09:14:22Z | TCP   | 10.20.4.18:56104    -> 203.0.113.77:80      | [FIN, ACK] Session closed cleanly',
        ].join('\n'),
      },
      {
        filename: 'dns-http-summary.json',
        format: 'json',
        description: 'Synthetic parsed DNS lookups and HTTP transaction summary for quick correlation.',
        content: JSON.stringify(
          {
            simulationNotice: 'Synthetic Tracebase DFIR Lab dataset — no real hosts or live network captures.',
            workstation: {
              hostname: 'ws-analyst-02',
              ipAddress: '10.20.4.18',
              internalDnsResolver: '10.20.0.2',
            },
            dnsQueries: [
              {
                timestampUtc: '2026-03-14T09:12:04Z',
                queryName: 'portal.northstar-hr.example.com',
                recordType: 'A',
                resolvedIp: '198.51.100.42',
                classification: 'Approved corporate HR portal',
              },
              {
                timestampUtc: '2026-03-14T09:12:41Z',
                queryName: 'assets-cdn.example.net',
                recordType: 'A',
                resolvedIp: '192.0.2.15',
                classification: 'Approved static asset mirror',
              },
              {
                timestampUtc: '2026-03-14T09:13:10Z',
                queryName: 'telemetry-sync.example.net',
                recordType: 'A',
                resolvedIp: '203.0.113.77',
                classification: 'Unrecognized external endpoint',
              },
            ],
            httpRequests: [
              {
                timestampUtc: '2026-03-14T09:13:18Z',
                srcIp: '10.20.4.18',
                dstIp: '203.0.113.77',
                dstPort: 80,
                method: 'POST',
                host: 'telemetry-sync.example.net',
                uri: '/api/v1/export-bundle.zip',
                userAgent: 'SyncClient/1.4 (Synthetic)',
                bytesSent: 482190,
                responseStatus: 200,
              },
            ],
          },
          null,
          2
        ),
      },
    ],
    tasks: [
      {
        id: 'pcap-t1',
        order: 1,
        title: 'Identify Source & Destination Hosts',
        concept:
          'Every network packet flow records a Source IP (who sent the frame) and a Destination IP (who is meant to receive it), paired with ports. Internal workstations in RFC 1918 space (like 10.x.x.x) typically use high ephemeral source ports (above 49152) to contact well-known server ports such as 53 (DNS), 80 (HTTP), or 443 (HTTPS).',
        question: 'Which internal workstation IP address initiated all three DNS queries in packet-timeline.txt?',
        placeholder: 'e.g. 10.20.x.x',
        hint: 'Look at the SRC_IP column on frames 0001, 0005, and 0007 where PROTO is DNS and destination port is 53.',
        acceptedAnswers: ['10.20.4.18'],
        explanation:
          '10.20.4.18 (ws-analyst-02) sent DNS queries from ephemeral ports to the internal DNS resolver at 10.20.0.2:53.',
      },
      {
        id: 'pcap-t2',
        order: 2,
        title: 'Trace DNS Domain Resolution',
        concept:
          'Before a host opens a TCP connection to a domain name, it asks a DNS resolver for the corresponding IPv4 address (an A record). Mapping DNS responses to subsequent outbound TCP SYNs lets analysts tell approved services apart from unfamiliar destinations.',
        question: 'What IPv4 address did telemetry-sync.example.net resolve to?',
        placeholder: 'e.g. 203.0.113.x',
        hint: 'Inspect frame 0008 in packet-timeline.txt or the third entry in dnsQueries inside dns-http-summary.json.',
        acceptedAnswers: ['203.0.113.77'],
        explanation:
          'At 09:13:10Z, the resolver returned 203.0.113.77 for telemetry-sync.example.net, which immediately preceded the TCP handshake on port 80.',
      },
      {
        id: 'pcap-t3',
        order: 3,
        title: 'Inspect Unencrypted HTTP Requests',
        concept:
          'Unlike HTTPS (port 443), plain HTTP traffic (port 80) exposes the HTTP method (GET, POST), Host header, full URI path, and response status code. An outbound POST carrying nearly half a megabyte to an unrecognized external host is a high-priority forensic lead.',
        question: 'What full URI path was targeted in the HTTP POST request in frame 0011?',
        placeholder: 'e.g. /path/to/resource',
        hint: 'Check the SUMMARY field of frame 0011 or the "uri" property inside dns-http-summary.json.',
        acceptedAnswers: ['/api/v1/export-bundle.zip'],
        explanation:
          'The workstation sent an HTTP POST to /api/v1/export-bundle.zip containing 482,190 bytes and received an HTTP 200 OK confirmation.',
      },
      {
        id: 'pcap-t4',
        order: 4,
        title: 'Build the Traffic Timeline',
        concept:
          'Forensic timelines establish cause and sequence. Measuring the gap between DNS resolution, TCP three-way handshake, and payload delivery helps differentiate interactive browser clicks from automated scripts executing within seconds.',
        question: 'How many seconds elapsed between the DNS query for telemetry-sync.example.net (09:13:10Z) and the HTTP POST transfer (09:13:18Z)?',
        placeholder: 'Enter number of seconds (e.g. 8)',
        hint: 'Subtract the timestamp of frame 0007 (09:13:10Z) from frame 0011 (09:13:18Z).',
        acceptedAnswers: ['8', '8s', '8 sec', '8 seconds'],
        explanation:
          'Only 8 seconds separated name resolution (09:13:10Z), the TCP handshake (09:13:12Z), and the POST upload (09:13:18Z)—typical of an automated script.',
      },
    ],
    finalChallenge: {
      title: 'Final Investigation Challenge: Attribution Summary',
      prompt:
        'Based on the complete packet timeline and DNS/HTTP summary, enter the exact external domain name that received the 482,190-byte POST upload.',
      placeholder: 'domain.example.net',
      hint: 'Match destination IP 203.0.113.77 in frame 0011 back to its DNS lookup in frame 0007.',
      acceptedAnswers: ['telemetry-sync.example.net'],
      explanation:
        'telemetry-sync.example.net resolved to 203.0.113.77 and accepted the 482,190-byte POST request to /api/v1/export-bundle.zip.',
    },
    conclusion: {
      summary:
        'You traced an internal workstation from initial DNS resolution through TCP connection setup to an HTTP POST file export. Network logs tell us where bytes went—next, we pivot to host logs and registry artifacts to discover who logged in and what local program created the bundle.',
      takeaways: [
        'DNS responses bind human-readable domains to destination IPs at exact timestamps.',
        'Plain HTTP reveals methods, URIs, byte counts, and status codes even without packet payloads.',
        'Tight second-level intervals between DNS lookup and HTTP POST often point to scripted activity on the host.',
      ],
      nextRoomSlug: 'windows-artifact-trail',
    },
    updatedAt: '2026-03-14T10:00:00Z',
  },
  {
    slug: 'windows-artifact-trail',
    title: 'Windows Artifact Trail',
    subtitle: 'Beginner Windows forensics using synthetic Security Event Logs and a Registry summary.',
    category: 'Windows Forensics',
    difficulty: 'Beginner',
    estimatedMinutes: 30,
    prerequisites: ['first-look-at-pcaps'],
    caseBrief:
      'Following the network alert, the incident lead collected synthetic host exports from the suspect workstation prior to isolation. Review the Windows Security Event Log JSON subset and plain-text Registry summary to establish system identity, verify who sat at the keyboard, locate user-level persistence entries, and reconstruct local file archiving activity.',
    learningObjectives: [
      'Confirm hostname and time zone configuration from Windows Registry summary keys.',
      'Interpret Windows Security Event ID 4624 logon types and user session boundaries.',
      'Audit HKCU Run keys for unexpected startup programs running from user directories.',
      'Correlate Event ID 4688 process creation records with recent file activity.',
    ],
    evidenceFiles: [
      {
        filename: 'registry-summary.txt',
        format: 'text',
        description: 'Synthetic read-only export of key Windows Registry paths (ComputerName, TimeZone, Run, RecentDocs).',
        content: [
          '# TRACEBASE SYNTHETIC WINDOWS REGISTRY SUMMARY (SIMULATION ONLY)',
          '# Export Scope: Selected HKLM & HKCU forensic keys (synthetic workstation)',
          '',
          '[HKLM\\SYSTEM\\CurrentControlSet\\Control\\ComputerName\\ComputerName]',
          'ComputerName = FIN-WKSTN-04',
          '',
          '[HKLM\\SYSTEM\\CurrentControlSet\\Control\\TimeZoneInformation]',
          'TimeZoneKeyName = UTC',
          'Bias = 0',
          '',
          '[HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run]',
          'OneDrive = "C:\\Program Files\\Microsoft OneDrive\\OneDrive.exe" /background',
          'QuickNoteSync = "C:\\Users\\alex.mercer\\AppData\\Local\\Temp\\note_sync_agent.exe" --silent',
          '',
          '[HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\RecentDocs\\.zip]',
          '0 = q1_export_bundle.zip (MRU_TimeUTC: 2026-03-14T09:12:01Z)',
          '1 = team_onboarding_slides.zip (MRU_TimeUTC: 2026-03-10T14:20:11Z)',
        ].join('\n'),
      },
      {
        filename: 'security-events.json',
        format: 'json',
        description: 'Synthetic Windows Security Event Log subset (Event IDs 4624, 4625, 4688).',
        content: JSON.stringify(
          {
            simulationNotice: 'Synthetic Windows Security log subset — simulated data only.',
            host: 'FIN-WKSTN-04.corp.example',
            events: [
              {
                recordId: 9012,
                eventId: 4625,
                eventName: 'An account failed to log on',
                timestampUtc: '2026-03-14T08:51:04Z',
                targetUserName: 'svc_backup',
                logonType: 3,
                sourceIp: '10.20.4.99',
                status: 'Bad password',
              },
              {
                recordId: 9015,
                eventId: 4624,
                eventName: 'An account was successfully logged on',
                timestampUtc: '2026-03-14T08:55:12Z',
                targetUserName: 'alex.mercer',
                logonType: 2,
                logonTypeLabel: 'Interactive (Local Console)',
                workstationName: 'FIN-WKSTN-04',
              },
              {
                recordId: 9044,
                eventId: 4688,
                eventName: 'A new process has been created',
                timestampUtc: '2026-03-14T09:11:45Z',
                subjectUserName: 'alex.mercer',
                parentProcessName: 'C:\\Windows\\System32\\cmd.exe',
                newProcessName: 'C:\\Program Files\\7-Zip\\7z.exe',
                commandLine: '7z.exe a C:\\Users\\alex.mercer\\Documents\\q1_export_bundle.zip C:\\Finance\\Q1_Ledger_Draft.csv',
              },
              {
                recordId: 9049,
                eventId: 4688,
                eventName: 'A new process has been created',
                timestampUtc: '2026-03-14T09:13:05Z',
                subjectUserName: 'alex.mercer',
                parentProcessName: 'C:\\Windows\\explorer.exe',
                newProcessName: 'C:\\Users\\alex.mercer\\AppData\\Local\\Temp\\sync_helper.exe',
                commandLine: 'sync_helper.exe --upload C:\\Users\\alex.mercer\\Documents\\q1_export_bundle.zip',
              },
            ],
          },
          null,
          2
        ),
      },
    ],
    tasks: [
      {
        id: 'win-t1',
        order: 1,
        title: 'Confirm System Identity & Time Zone',
        concept:
          'Always establish host identity and timezone bias first. If two logs sit in different time zones or belong to different workstations, your entire investigation timeline can shift by hours.',
        question: 'What is the Windows ComputerName recorded in registry-summary.txt?',
        placeholder: 'e.g. HOST-01',
        hint: 'Read the value under [HKLM\\SYSTEM\\CurrentControlSet\\Control\\ComputerName\\ComputerName].',
        acceptedAnswers: ['FIN-WKSTN-04'],
        explanation:
          'The registry confirms the host is FIN-WKSTN-04 with TimeZoneKeyName set to UTC (Bias = 0), so event timestamps require no offset adjustment.',
      },
      {
        id: 'win-t2',
        order: 2,
        title: 'Review Logon Events (Event ID 4624)',
        concept:
          'Windows Security Event ID 4624 logs successful sign-ins, whereas 4625 logs failures. Logon Type 2 indicates an interactive keyboard/console sign-in directly on the machine, while Logon Type 3 indicates a network share or SMB connection.',
        question: 'Which username completed a successful Interactive logon (Event ID 4624, Logon Type 2) at 08:55:12Z?',
        placeholder: 'firstname.lastname',
        hint: 'Check recordId 9015 in security-events.json.',
        acceptedAnswers: ['alex.mercer'],
        explanation:
          'User alex.mercer signed in interactively on FIN-WKSTN-04 at 08:55:12Z—sixteen minutes before the archiving and outbound network activity.',
      },
      {
        id: 'win-t3',
        order: 3,
        title: 'Audit User Startup Persistence (Run Key)',
        concept:
          'Entries under HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run launch automatically whenever that user logs in. Analysts check whether values point to signed Program Files directories or unexpected AppData/Temp locations.',
        question: 'What executable filename (including .exe) is launched by the QuickNoteSync entry in the HKCU Run key?',
        placeholder: 'example.exe',
        hint: 'Inspect the QuickNoteSync line in registry-summary.txt under the CurrentVersion\\Run section.',
        acceptedAnswers: ['note_sync_agent.exe'],
        explanation:
          'QuickNoteSync points to note_sync_agent.exe inside AppData\\Local\\Temp—an unusual directory for persistent startup software.',
      },
      {
        id: 'win-t4',
        order: 4,
        title: 'Correlate Process Creation (Event ID 4688)',
        concept:
          'When process creation auditing (Event ID 4688) includes command lines, analysts can observe exact source files and output archives created seconds before a network alert.',
        question: 'What archiving executable (just the filename, e.g. tool.exe) compressed Q1_Ledger_Draft.csv at 09:11:45Z?',
        placeholder: 'tool.exe',
        hint: 'Look at recordId 9044 in security-events.json under newProcessName.',
        acceptedAnswers: ['7z.exe', '7z'],
        explanation:
          'At 09:11:45Z, cmd.exe spawned 7z.exe to archive Q1_Ledger_Draft.csv into q1_export_bundle.zip—matching the RecentDocs MRU entry at 09:12:01Z.',
      },
    ],
    finalChallenge: {
      title: 'Final Investigation Challenge: Staged Archive Identification',
      prompt:
        'Correlate RecentDocs in registry-summary.txt with Event ID 4688 in security-events.json. What is the exact .zip filename created right before sync_helper.exe launched?',
      placeholder: 'filename.zip',
      hint: 'Check both RecentDocs index 0 in registry-summary.txt and the commandLine fields of records 9044 and 9049.',
      acceptedAnswers: ['q1_export_bundle.zip'],
      explanation:
        'q1_export_bundle.zip was archived at 09:11:45Z, indexed in RecentDocs at 09:12:01Z, and passed via --upload to sync_helper.exe at 09:13:05Z.',
    },
    conclusion: {
      summary:
        'You established that FIN-WKSTN-04 operated in UTC, confirmed alex.mercer logged in interactively, spotted a suspicious Temp persistence entry, and traced the creation of q1_export_bundle.zip. Next, inspect volatile RAM artifacts to examine active processes and live sockets.',
      takeaways: [
        'Timezone bias and hostname verification prevent misaligning cross-source timelines.',
        'Event ID 4624 + 4688 connect user logons to specific command-line executions.',
        'Registry Run keys and RecentDocs preserve durable clues even after temporary windows close.',
      ],
      nextRoomSlug: 'memory-snapshot',
    },
    updatedAt: '2026-03-14T10:00:00Z',
  },
  {
    slug: 'memory-snapshot',
    title: 'Memory Snapshot',
    subtitle: 'Beginner memory forensics using a synthetic process tree and active network socket report.',
    category: 'Memory Forensics',
    difficulty: 'Beginner',
    estimatedMinutes: 30,
    prerequisites: ['windows-artifact-trail'],
    caseBrief:
      'Before powering off FIN-WKSTN-04, responders captured volatile state into a synthetic triage report (without requiring Volatility binaries in the browser). Inspect the memory process tree and active network socket listing to separate legitimate OS processes from suspicious Temp binaries and identify every active remote socket.',
    learningObjectives: [
      'Validate expected parent-child relationships in a Windows process list.',
      'Spot anomalous executable paths and command-line arguments in memory.',
      'Pivot from OwningPid in socket reports to full process metadata.',
      'Distinguish approved corporate browser sessions from suspicious outbound TLS tunnels.',
    ],
    evidenceFiles: [
      {
        filename: 'process-tree.json',
        format: 'json',
        description: 'Synthetic RAM process list with PID, PPID, image path, user context, and command line.',
        content: JSON.stringify(
          {
            simulationNotice: 'Synthetic memory triage report — no live Volatility binary execution.',
            snapshotTimeUtc: '2026-03-14T09:14:00Z',
            host: 'FIN-WKSTN-04',
            processes: [
              {
                pid: 4,
                ppid: 0,
                name: 'System',
                user: 'NT AUTHORITY\\SYSTEM',
                imagePath: 'System',
                commandLine: 'System',
                createTimeUtc: '2026-03-14T08:40:01Z',
              },
              {
                pid: 612,
                ppid: 4,
                name: 'smss.exe',
                user: 'NT AUTHORITY\\SYSTEM',
                imagePath: 'C:\\Windows\\System32\\smss.exe',
                commandLine: '\\SystemRoot\\System32\\smss.exe',
                createTimeUtc: '2026-03-14T08:40:01Z',
              },
              {
                pid: 840,
                ppid: 716,
                name: 'services.exe',
                user: 'NT AUTHORITY\\SYSTEM',
                imagePath: 'C:\\Windows\\System32\\services.exe',
                commandLine: 'C:\\Windows\\system32\\services.exe',
                createTimeUtc: '2026-03-14T08:40:05Z',
              },
              {
                pid: 1120,
                ppid: 840,
                name: 'svchost.exe',
                user: 'NT AUTHORITY\\NETWORK SERVICE',
                imagePath: 'C:\\Windows\\System32\\svchost.exe',
                commandLine: 'C:\\Windows\\system32\\svchost.exe -k NetworkService -p -s Dnscache',
                createTimeUtc: '2026-03-14T08:40:09Z',
              },
              {
                pid: 3104,
                ppid: 2880,
                name: 'explorer.exe',
                user: 'CORP\\alex.mercer',
                imagePath: 'C:\\Windows\\explorer.exe',
                commandLine: 'C:\\Windows\\Explorer.EXE',
                createTimeUtc: '2026-03-14T08:55:14Z',
              },
              {
                pid: 2940,
                ppid: 3104,
                name: 'msedge.exe',
                user: 'CORP\\alex.mercer',
                imagePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
                commandLine: '"C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe" --profile-directory=Default',
                createTimeUtc: '2026-03-14T09:11:58Z',
              },
              {
                pid: 4812,
                ppid: 3104,
                name: 'sync_helper.exe',
                user: 'CORP\\alex.mercer',
                imagePath: 'C:\\Users\\alex.mercer\\AppData\\Local\\Temp\\sync_helper.exe',
                commandLine: 'sync_helper.exe --upload C:\\Users\\alex.mercer\\Documents\\q1_export_bundle.zip --mode=quiet',
                createTimeUtc: '2026-03-14T09:13:05Z',
              },
            ],
          },
          null,
          2
        ),
      },
      {
        filename: 'network-sockets.txt',
        format: 'text',
        description: 'Synthetic active TCP socket snapshot mapped to OwningPid at 09:14:00Z.',
        content: [
          '# TRACEBASE SYNTHETIC MEMORY NETWORK SOCKET REPORT (SIMULATION ONLY)',
          '# Snapshot Timestamp: 2026-03-14T09:14:00Z | Host: FIN-WKSTN-04',
          'PROTO | LOCAL_ADDR       | REMOTE_ADDR         | STATE       | OWNING_PID | PROCESS_NAME',
          'TCP   | 10.20.4.18:55201 | 198.51.100.42:443   | ESTABLISHED | 2940       | msedge.exe',
          'TCP   | 10.20.4.18:56104 | 203.0.113.77:80     | TIME_WAIT   | 4812       | sync_helper.exe',
          'TCP   | 10.20.4.18:56219 | 203.0.113.99:443    | ESTABLISHED | 4812       | sync_helper.exe',
          'UDP   | 10.20.4.18:5353  | *:*                 | LISTENING   | 1120       | svchost.exe',
        ].join('\n'),
      },
    ],
    tasks: [
      {
        id: 'mem-t1',
        order: 1,
        title: 'Baseline Parent-Child Relationships',
        concept:
          'Windows system processes follow predictable lineages: services.exe spawns svchost.exe from System32, while explorer.exe acts as the desktop shell parent for interactive user programs.',
        question: 'What is the PID (Process ID) of explorer.exe in process-tree.json?',
        placeholder: 'e.g. 1234',
        hint: 'Find the process entry where name equals "explorer.exe" and note its "pid" field.',
        acceptedAnswers: ['3104'],
        explanation:
          'explorer.exe runs as PID 3104 under CORP\\alex.mercer and acts as parent (PPID 3104) to both msedge.exe and sync_helper.exe.',
      },
      {
        id: 'mem-t2',
        order: 2,
        title: 'Spot Anomalous Paths & Command Lines',
        concept:
          'Legitimate productivity tools typically execute from C:\\Program Files\\ or C:\\Windows\\System32\\. Binaries running out of AppData\\Local\\Temp with flags like --mode=quiet require immediate scrutiny.',
        question: 'Which executable filename (including .exe) is running out of C:\\Users\\alex.mercer\\AppData\\Local\\Temp\\?',
        placeholder: 'binary.exe',
        hint: 'Compare the imagePath fields across all seven processes in process-tree.json.',
        acceptedAnswers: ['sync_helper.exe'],
        explanation:
          'sync_helper.exe launched from the user Temp directory with --upload and --mode=quiet flags.',
      },
      {
        id: 'mem-t3',
        order: 3,
        title: 'Pivot from OwningPid to Active Sockets',
        concept:
          'Socket listings often reveal secondary channels that had not finished or were not obvious in earlier alerts. Checking both ESTABLISHED and TIME_WAIT rows for a suspicious PID uncovers follow-on infrastructure.',
        question: 'What remote IP:port is PID 4812 connected to in the ESTABLISHED state?',
        placeholder: 'IP:port',
        hint: 'Look at network-sockets.txt where OWNING_PID is 4812 and STATE is ESTABLISHED (not TIME_WAIT).',
        acceptedAnswers: ['203.0.113.99:443'],
        explanation:
          'While the earlier port 80 session to 203.0.113.77 transitioned to TIME_WAIT, PID 4812 opened a fresh ESTABLISHED TLS socket to 203.0.113.99:443.',
      },
      {
        id: 'mem-t4',
        order: 4,
        title: 'Separate Approved Browser Traffic',
        concept:
          'Not every external port 443 socket is malicious. Cross-referencing remote IPs against previously verified DNS lookups prevents false positives during triage.',
        question: 'Which legitimate web browser process (PID 2940) holds an ESTABLISHED connection to 198.51.100.42:443?',
        placeholder: 'browser.exe',
        hint: 'Look at the PROCESS_NAME for OWNING_PID 2940 in network-sockets.txt.',
        acceptedAnswers: ['msedge.exe'],
        explanation:
          'msedge.exe (PID 2940) is connected to 198.51.100.42:443—which resolved earlier to portal.northstar-hr.example.com, an approved HR service.',
      },
    ],
    finalChallenge: {
      title: 'Final Investigation Challenge: Process Triage Verdict',
      prompt:
        'Provide the numeric PID of the single process in memory that runs from a Temp folder, references q1_export_bundle.zip in its command line, and holds an active external port 443 connection.',
      placeholder: 'Numeric PID',
      hint: 'Match the suspicious process from process-tree.json to the ESTABLISHED 203.0.113.99:443 row in network-sockets.txt.',
      acceptedAnswers: ['4812'],
      explanation:
        'PID 4812 (sync_helper.exe) ties together the local zip archive, the HTTP export to 203.0.113.77, and the follow-on TLS channel to 203.0.113.99:443.',
    },
    conclusion: {
      summary:
        'Case Closed (Core Track): You connected all three forensic layers—network PCAP timeline, Windows host logs/registry, and volatile memory sockets—to isolate PID 4812 (sync_helper.exe) and separate it from legitimate browser traffic. Continue to Room 04 for hands-on 3D workstation recovery.',
      takeaways: [
        'Process trees expose unusual execution folders and command-line flags missed by network sensors alone.',
        'Socket tables catch secondary C2 or fallback endpoints (203.0.113.99:443) after initial HTTP sessions close.',
        'Cross-room correlation turns isolated log lines into a defensible forensic narrative.',
      ],
      nextRoomSlug: 'cold-boot',
    },
    updatedAt: '2026-03-14T10:00:00Z',
  },
];

let roomsCache: TracebaseRoomRecord[] | null = null;
const adminSessions = new Map<string, { expiresAt: number; actor: string }>();

function ensureDataDir(): void {
  ensureConfinedPath(DATA_ROOT);
  if (!fs.existsSync(DATA_ROOT)) {
    fs.mkdirSync(DATA_ROOT, { recursive: true });
  }
}

function deepClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val));
}

function loadRoomsFromDisk(): TracebaseRoomRecord[] {
  if (roomsCache) return roomsCache;
  try {
    const safePath = ensureConfinedPath(STORE_FILE_PATH);
    if (fs.existsSync(safePath)) {
      const parsed = JSON.parse(fs.readFileSync(safePath, 'utf-8'));
      if (Array.isArray(parsed) && parsed.length > 0) {
        roomsCache = parsed;
        return roomsCache;
      }
    }
  } catch (err) {
    console.warn('[Tracebase Store] Could not read persisted rooms, using starter rooms:', err);
  }
  roomsCache = deepClone(DEFAULT_STARTER_ROOMS);
  saveRoomsToDisk(roomsCache);
  return roomsCache;
}

function saveRoomsToDisk(rooms: TracebaseRoomRecord[]): void {
  try {
    ensureDataDir();
    const safePath = ensureConfinedPath(STORE_FILE_PATH);
    fs.writeFileSync(safePath, JSON.stringify(rooms, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[Tracebase Store] Failed to persist rooms to disk (continuing in memory):', err);
  }
}

export function normalizeAnswer(raw: string): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

export function sanitizeSlug(raw: string): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

export function sanitizeFilename(raw: string): string {
  const base = path.basename(String(raw || '').trim());
  if (!base || base === '.' || base === '..') return '';
  if (!/^[a-zA-Z0-9._-]{1,80}$/.test(base)) return '';
  return base;
}

// Learner-safe serializer: STRICTLY strips acceptedAnswers and explanation
export function toPublicRoom(room: TracebaseRoomRecord) {
  return {
    slug: room.slug,
    title: room.title,
    subtitle: room.subtitle,
    category: room.category,
    difficulty: room.difficulty,
    estimatedMinutes: room.estimatedMinutes,
    prerequisites: [...room.prerequisites],
    caseBrief: room.caseBrief,
    learningObjectives: [...room.learningObjectives],
    evidenceFiles: room.evidenceFiles.map((f) => ({ ...f })),
    tasks: [...room.tasks]
      .sort((a, b) => a.order - b.order)
      .map((t) => ({
        id: t.id,
        order: t.order,
        title: t.title,
        concept: t.concept,
        question: t.question,
        placeholder: t.placeholder,
        hint: t.hint,
      })),
    finalChallenge: {
      title: room.finalChallenge.title,
      prompt: room.finalChallenge.prompt,
      placeholder: room.finalChallenge.placeholder,
      hint: room.finalChallenge.hint,
    },
    conclusion: {
      summary: room.conclusion.summary,
      takeaways: [...room.conclusion.takeaways],
      nextRoomSlug: room.conclusion.nextRoomSlug,
    },
    updatedAt: room.updatedAt,
  };
}

export function listPublicRooms() {
  const rooms = loadRoomsFromDisk();
  return rooms.map((room) => ({
    slug: room.slug,
    title: room.title,
    subtitle: room.subtitle,
    category: room.category,
    difficulty: room.difficulty,
    estimatedMinutes: room.estimatedMinutes,
    prerequisites: [...room.prerequisites],
    taskCount: room.tasks.length,
    evidenceFilenames: room.evidenceFiles.map((f) => f.filename),
    nextRoomSlug: room.conclusion.nextRoomSlug,
  }));
}

export function getPublicRoomBySlug(slug: string) {
  const rooms = loadRoomsFromDisk();
  const found = rooms.find((r) => r.slug === slug);
  return found ? toPublicRoom(found) : null;
}

export function getEvidenceFile(slug: string, rawFilename: string): TracebaseEvidenceFile | null {
  const safeName = sanitizeFilename(rawFilename);
  if (!safeName) return null;
  const rooms = loadRoomsFromDisk();
  const room = rooms.find((r) => r.slug === slug);
  if (!room) return null;
  const file = room.evidenceFiles.find((f) => f.filename === safeName);
  return file ? { ...file } : null;
}

export function validateRoomSubmission(
  slug: string,
  payload: { targetType: 'task' | 'challenge'; taskId?: string; answer: string }
): { found: boolean; correct: boolean; feedback: string; explanation?: string } {
  const rooms = loadRoomsFromDisk();
  const room = rooms.find((r) => r.slug === slug);
  if (!room) {
    return { found: false, correct: false, feedback: 'Room not found.' };
  }

  const submitted = normalizeAnswer(payload.answer);
  if (!submitted) {
    return {
      found: true,
      correct: false,
      feedback: 'Enter an answer from the evidence files before submitting.',
    };
  }

  if (payload.targetType === 'challenge') {
    const accepted = room.finalChallenge.acceptedAnswers.map(normalizeAnswer).filter(Boolean);
    const isCorrect = accepted.includes(submitted);
    return {
      found: true,
      correct: isCorrect,
      feedback: isCorrect
        ? 'Confirmed — your investigation verdict matches the forensic record.'
        : 'Not quite. Re-check the evidence panel or expand the challenge hint for guidance.',
      explanation: isCorrect ? room.finalChallenge.explanation : undefined,
    };
  }

  const task = room.tasks.find((t) => t.id === payload.taskId);
  if (!task) {
    return { found: false, correct: false, feedback: 'Task not found in this room.' };
  }

  const accepted = task.acceptedAnswers.map(normalizeAnswer).filter(Boolean);
  const isCorrect = accepted.includes(submitted);
  return {
    found: true,
    correct: isCorrect,
    feedback: isCorrect
      ? 'Correct — artifact verified against the evidence.'
      : 'Incorrect. Review the relevant lines in the evidence file or open the hint.',
    explanation: isCorrect ? task.explanation : undefined,
  };
}

// ========================
// Admin Read / Edit / Create
// ========================

export function listAdminRooms(): TracebaseRoomRecord[] {
  return deepClone(loadRoomsFromDisk());
}

function validateAndCleanRoomPayload(input: any, expectedSlug?: string): TracebaseRoomRecord {
  const slug = sanitizeSlug(expectedSlug || input?.slug || input?.title || '');
  if (!slug || slug.length < 3) {
    throw new Error('Room slug must be at least 3 URL-safe characters.');
  }
  const title = String(input?.title || '').trim();
  if (!title) throw new Error('Room title is required.');

  const subtitle = String(input?.subtitle || '').trim() || 'Guided synthetic DFIR training room.';
  const category = String(input?.category || 'General Forensics').trim();
  const difficulty: TracebaseDifficulty =
    input?.difficulty === 'Intermediate' || input?.difficulty === 'Advanced' ? input.difficulty : 'Beginner';
  const estimatedMinutes = Math.max(5, Math.min(240, Number(input?.estimatedMinutes) || 25));
  const prerequisites = Array.isArray(input?.prerequisites)
    ? input.prerequisites.map((p: any) => sanitizeSlug(String(p))).filter((p: string) => p && p !== slug)
    : [];
  const caseBrief = String(input?.caseBrief || '').trim();
  if (!caseBrief) throw new Error('Case brief is required.');

  const learningObjectives = Array.isArray(input?.learningObjectives)
    ? input.learningObjectives.map((o: any) => String(o || '').trim()).filter(Boolean)
    : [];

  if (!Array.isArray(input?.evidenceFiles) || input.evidenceFiles.length === 0) {
    throw new Error('At least one synthetic evidence file is required.');
  }
  const seenFiles = new Set<string>();
  const evidenceFiles: TracebaseEvidenceFile[] = input.evidenceFiles.map((file: any, idx: number) => {
    const cleanName = sanitizeFilename(file?.filename || `evidence-${idx + 1}.txt`);
    if (!cleanName) {
      throw new Error(`Invalid evidence filename at index ${idx + 1}. Use letters, numbers, dots, underscores, or hyphens.`);
    }
    if (seenFiles.has(cleanName)) {
      throw new Error(`Duplicate evidence filename "${cleanName}".`);
    }
    seenFiles.add(cleanName);
    const format: TracebaseEvidenceFormat = file?.format === 'json' || cleanName.endsWith('.json') ? 'json' : 'text';
    return {
      filename: cleanName,
      format,
      description: String(file?.description || 'Synthetic evidence artifact').trim(),
      content: String(file?.content ?? ''),
    };
  });

  if (!Array.isArray(input?.tasks) || input.tasks.length === 0) {
    throw new Error('At least one guided task is required.');
  }
  const tasks: TracebaseTaskRecord[] = input.tasks.map((t: any, idx: number) => {
    const id = sanitizeSlug(t?.id || `${slug}-t${idx + 1}`) || `${slug}-t${idx + 1}`;
    const acceptedAnswers = Array.isArray(t?.acceptedAnswers)
      ? t.acceptedAnswers.map((a: any) => String(a || '').trim()).filter(Boolean)
      : String(t?.acceptedAnswers || '')
          .split(',')
          .map((a) => a.trim())
          .filter(Boolean);
    if (acceptedAnswers.length === 0) {
      throw new Error(`Task ${idx + 1} must specify at least one accepted answer.`);
    }
    return {
      id,
      order: idx + 1,
      title: String(t?.title || `Task ${idx + 1}`).trim(),
      concept: String(t?.concept || '').trim(),
      question: String(t?.question || '').trim(),
      placeholder: String(t?.placeholder || '').trim() || undefined,
      hint: String(t?.hint || '').trim(),
      acceptedAnswers,
      explanation: String(t?.explanation || '').trim(),
    };
  });

  const challengeAnswers = Array.isArray(input?.finalChallenge?.acceptedAnswers)
    ? input.finalChallenge.acceptedAnswers.map((a: any) => String(a || '').trim()).filter(Boolean)
    : String(input?.finalChallenge?.acceptedAnswers || '')
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean);
  if (challengeAnswers.length === 0) {
    throw new Error('Final investigation challenge must include at least one accepted answer.');
  }

  const nextSlugRaw = input?.conclusion?.nextRoomSlug ? sanitizeSlug(String(input.conclusion.nextRoomSlug)) : '';

  return {
    slug,
    title,
    subtitle,
    category,
    difficulty,
    estimatedMinutes,
    prerequisites,
    caseBrief,
    learningObjectives,
    evidenceFiles,
    tasks,
    finalChallenge: {
      title: String(input?.finalChallenge?.title || 'Final Investigation Challenge').trim(),
      prompt: String(input?.finalChallenge?.prompt || '').trim(),
      placeholder: String(input?.finalChallenge?.placeholder || '').trim() || undefined,
      hint: String(input?.finalChallenge?.hint || '').trim(),
      acceptedAnswers: challengeAnswers,
      explanation: String(input?.finalChallenge?.explanation || '').trim(),
    },
    conclusion: {
      summary: String(input?.conclusion?.summary || '').trim(),
      takeaways: Array.isArray(input?.conclusion?.takeaways)
        ? input.conclusion.takeaways.map((item: any) => String(item || '').trim()).filter(Boolean)
        : [],
      nextRoomSlug: nextSlugRaw && nextSlugRaw !== slug ? nextSlugRaw : null,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function updateAdminRoom(slug: string, payload: any): TracebaseRoomRecord {
  const rooms = loadRoomsFromDisk();
  const idx = rooms.findIndex((r) => r.slug === slug);
  if (idx === -1) {
    throw new Error('Room not found.');
  }
  const cleaned = validateAndCleanRoomPayload(payload, slug);
  rooms[idx] = cleaned;
  roomsCache = rooms;
  saveRoomsToDisk(rooms);
  return deepClone(cleaned);
}

export function createAdminRoom(payload: any): TracebaseRoomRecord {
  const rooms = loadRoomsFromDisk();
  const candidateSlug = sanitizeSlug(payload?.slug || payload?.title || '');
  if (!candidateSlug) {
    throw new Error('A valid room slug or title is required.');
  }
  if (rooms.some((r) => r.slug === candidateSlug)) {
    throw new Error(`A room with slug "${candidateSlug}" already exists.`);
  }
  const cleaned = validateAndCleanRoomPayload(payload, candidateSlug);
  rooms.push(cleaned);
  roomsCache = rooms;
  saveRoomsToDisk(rooms);
  return deepClone(cleaned);
}

// ========================
// Admin Auth (Env or Salted Scrypt Claim + In-Memory Sessions)
// ========================

interface StoredAdminHash {
  salt: string;
  hash: string;
  createdAt: string;
}

function readStoredAdminHash(): StoredAdminHash | null {
  try {
    const safePath = ensureConfinedPath(ADMIN_AUTH_FILE_PATH);
    if (!fs.existsSync(safePath)) return null;
    const data = JSON.parse(fs.readFileSync(safePath, 'utf-8'));
    if (typeof data?.salt === 'string' && typeof data?.hash === 'string') {
      return data;
    }
  } catch {
    // Ignore read error
  }
  return null;
}

function writeStoredAdminHash(record: StoredAdminHash): void {
  ensureDataDir();
  const safePath = ensureConfinedPath(ADMIN_AUTH_FILE_PATH);
  fs.writeFileSync(safePath, JSON.stringify(record, null, 2), 'utf-8');
}

function timingSafeStringCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function getTracebaseAdminAuthStatus() {
  const envPass = String(process.env.TRACEBASE_ADMIN_PASSCODE || '').trim();
  const stored = readStoredAdminHash();
  return {
    configured: Boolean(envPass || stored),
    mode: envPass ? 'env' : stored ? 'claimed' : 'unclaimed',
  };
}

export function issueAdminSessionToken(actor: string): { token: string; expiresAt: number } {
  const now = Date.now();
  for (const [k, v] of adminSessions.entries()) {
    if (v.expiresAt < now) adminSessions.delete(k);
  }
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = now + 2 * 60 * 60 * 1000;
  adminSessions.set(token, { expiresAt, actor });
  return { token, expiresAt };
}

export function verifyPasscodeAndCreateSession(passcode: string): { ok: boolean; token?: string; expiresAt?: number; error?: string } {
  const candidate = String(passcode || '').trim();
  if (!candidate) return { ok: false, error: 'Passcode is required.' };

  const envPass = String(process.env.TRACEBASE_ADMIN_PASSCODE || '').trim();
  if (envPass) {
    if (!timingSafeStringCompare(candidate, envPass)) {
      return { ok: false, error: 'Invalid admin passcode.' };
    }
    const session = issueAdminSessionToken('env-admin');
    return { ok: true, ...session };
  }

  const stored = readStoredAdminHash();
  if (!stored) {
    return { ok: false, error: 'Admin passcode is not configured yet. Claim first-run admin setup.' };
  }

  const derived = crypto.scryptSync(candidate, stored.salt, 64).toString('hex');
  if (!timingSafeStringCompare(derived, stored.hash)) {
    return { ok: false, error: 'Invalid admin passcode.' };
  }
  const session = issueAdminSessionToken('claimed-admin');
  return { ok: true, ...session };
}

export function claimFirstRunAdminPasscode(passcode: string): { ok: boolean; token?: string; expiresAt?: number; error?: string } {
  const envPass = String(process.env.TRACEBASE_ADMIN_PASSCODE || '').trim();
  if (envPass) {
    return { ok: false, error: 'Server passcode is already configured via environment variable.' };
  }
  if (readStoredAdminHash()) {
    return { ok: false, error: 'Admin passcode has already been claimed. Sign in instead.' };
  }
  const candidate = String(passcode || '').trim();
  if (candidate.length < 8) {
    return { ok: false, error: 'Choose an admin passcode of at least 8 characters.' };
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(candidate, salt, 64).toString('hex');
  writeStoredAdminHash({
    salt,
    hash,
    createdAt: new Date().toISOString(),
  });
  const session = issueAdminSessionToken('claimed-admin');
  return { ok: true, ...session };
}

export function verifyTracebaseSessionToken(token: string): boolean {
  const entry = adminSessions.get(token);
  if (!entry) return false;
  if (entry.expiresAt < Date.now()) {
    adminSessions.delete(token);
    return false;
  }
  return true;
}
