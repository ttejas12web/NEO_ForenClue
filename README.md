# Tracebase DFIR Lab

Tracebase DFIR Lab is a guided digital forensics training application integrated into ForenClue (`/` and `/tracebase`, `/simulations/digital-forensics`). Learners investigate synthetic cybercrime evidence files step by step inside a dark analyst console—answering concept-driven questions, inspecting downloadable `.txt` and `.json` artifacts, checking answers server-side, and progressing through recommended rooms.

> **Simulation Notice:** Tracebase DFIR Lab is an educational simulation using strictly synthetic names, RFC 1918 / RFC 5737 documentation IP addresses, and `*.example.*` domains. It does not execute uploaded files, run host commands, or launch external forensic software (such as Wireshark, Autopsy, or Volatility) in the browser.

---

## Starter Training Rooms

1. **Room 01 · First Look at PCAPs** (`first-look-at-pcaps`) — Beginner Network Forensics using synthetic `packet-timeline.txt` and `dns-http-summary.json` (DNS lookups, source/destination IPs, HTTP requests, timeline reconstruction).
2. **Room 02 · Windows Artifact Trail** (`windows-artifact-trail`) — Beginner Windows Forensics using synthetic `registry-summary.txt` and `security-events.json` (system identity, Event ID `4624` logons, `HKCU\...\Run` persistence, Event ID `4688` activity timelines).
3. **Room 03 · Memory Snapshot** (`memory-snapshot`) — Beginner Memory Forensics using synthetic `process-tree.json` and `network-sockets.txt` (parent-child process review and suspicious active network connections).
4. **Room 04 · Tracebase: Cold Boot** (`/tracebase/cold-boot`) — Full 360° 3D Virtual Forensic Lab Room. Inspect seven workstation components, read their forensic evidence tags, install them into compatible chassis bays, power on the recovery console, download `cold_boot_evidence.txt`, and verify the Asset ID, UTC timestamp, and SHA-256 checksum.

---

## Tracebase: Cold Boot Controls & Extending the 3D Room

- **Mouse / Touch**: Click or tap any part to inspect its description and forensic evidence tag. Press and drag a bench part to a glowing slot in the open PC case on the right, or click **Pick Up to Install** inside the inspection card and tap a target bay. Drag empty room space to look 360° around the laboratory (with the ForenClue logo wall, cleanroom doors, observation glass, lockers, and triage whiteboard). Click an installed part before powering on to remove it.
- **Keyboard**: `W A S D` or `Arrow Keys` walk around the 3D lab relative to your facing angle, `E` inspects the hovered or next unplaced part, and `Escape` closes panels or cancels a held part.
- **On-Screen Tablet Controls**: Use **Bench / Room 360° / PC Case / Monitor** quick views and toggle **Move Pad** in the bottom bar for keyboard-free navigation. If WebGL is unavailable, an accessible 2D assembly mode activates automatically.
- **Creating Another 3D Room**:
  1. Define a new room data module mirroring `src/data/coldBootRoomData.ts` with `PARTS`, `SLOTS`, deterministic `validatePartPlacement(...)`, `HINTS`, synthetic `EVIDENCE` constants, and `validateAnswers(...)`.
  2. Build composite Three.js part meshes inside a geometry module modeled on `src/components/tracebase/coldboot/coldBootGeometry.ts`, tagging interactive meshes with `userData.partId` and target bays with `userData.slotId`.
  3. Reuse `ColdBootViewport3D` and `ColdBootHUD` (or pass the new room schema) and register a dedicated route in `src/App.tsx`.

---

## Running the App

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure environment variables (optional)**:
   Copy `.env.example` to `.env` if needed. To set a static passcode for the Room Creator / Admin screen, define:
   ```env
   TRACEBASE_ADMIN_PASSCODE=your-strong-passcode
   ```
   If `TRACEBASE_ADMIN_PASSCODE` is left empty, you can either sign in with a configured ForenClue Firebase admin account or set an initial passcode directly on first visit to `/tracebase/admin`.
3. **Start the development server** (runs Express API + Vite on port `3000`):
   ```bash
   npm run dev
   ```
4. **Build for production**:
   ```bash
   npm run build
   ```

---

## Security & Validation Model

- **Server-side answer checking**: `acceptedAnswers` are stored only on the server (`server/tracebaseStore.ts` and `data/tracebase-rooms.json`) and stripped from `GET /api/tracebase/rooms` and `GET /api/tracebase/rooms/:slug`. Answers are checked via `POST /api/tracebase/rooms/:slug/validate`.
- **Read-only synthetic evidence**: Evidence downloads (`GET /api/tracebase/rooms/:slug/evidence/:filename`) resolve strictly against each room's registered manifest with sanitized filenames.

---

## How to Add or Edit a Room

### Option A: Using the In-App Room Creator / Admin Screen (Recommended)
1. Open **`/tracebase/admin`** (or click **Room Creator / Admin** in the catalog header).
2. Unlock access using your admin passcode (or ForenClue admin login).
3. Click **New Room** (or pick an existing room from the sidebar).
4. Fill in the room title, URL slug, category, difficulty, estimated minutes, prerequisites, case brief, learning objectives, synthetic `.txt`/`.json` evidence files, numbered tasks (1 concept + 1 question + hint + accepted answers), final investigation challenge, and conclusion with `Recommended Next Room`.
5. Click **Create Room** / **Save Room Changes**. Changes persist immediately to `data/tracebase-rooms.json` and appear in the catalog.

### Option B: Editing Seed Defaults in Code
1. Open `server/tracebaseStore.ts`.
2. Add a new `TracebaseRoomRecord` object to `DEFAULT_STARTER_ROOMS` using only fictional hosts, `*.example.*` domains, and synthetic IPs (`10.x.x.x`, `192.0.2.x`, `198.51.100.x`, `203.0.113.x`).
3. If `data/tracebase-rooms.json` already exists on disk from prior edits, remove or merge your new room entry into `data/tracebase-rooms.json` and restart the server.
