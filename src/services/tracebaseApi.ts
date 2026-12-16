import {
  TracebaseProgressMap,
  TracebaseRoomAdmin,
  TracebaseRoomProgress,
  TracebaseRoomPublic,
  TracebaseRoomSummary,
  TracebaseValidationResult,
} from '@/types/tracebase';

const PROGRESS_STORAGE_KEY = 'tracebase_dfir_progress_v1';

export function loadTracebaseProgress(): TracebaseProgressMap {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveTracebaseProgress(map: TracebaseProgressMap): void {
  try {
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage write errors
  }
}

export function getRoomProgressEntry(map: TracebaseProgressMap, slug: string): TracebaseRoomProgress {
  return (
    map[slug] || {
      solvedTaskIds: [],
      challengeSolved: false,
      revealedHints: [],
    }
  );
}

export function getRoomCompletionPercent(
  room: Pick<TracebaseRoomSummary, 'slug' | 'taskCount'>,
  progressMap: TracebaseProgressMap
): { solvedSteps: number; totalSteps: number; percent: number; isCompleted: boolean } {
  const entry = getRoomProgressEntry(progressMap, room.slug);
  const totalSteps = room.taskCount + 1; // tasks + final challenge
  const solvedSteps = Math.min(room.taskCount, entry.solvedTaskIds.length) + (entry.challengeSolved ? 1 : 0);
  const percent = totalSteps > 0 ? Math.round((solvedSteps / totalSteps) * 100) : 0;
  return {
    solvedSteps,
    totalSteps,
    percent,
    isCompleted: solvedSteps >= totalSteps && totalSteps > 0,
  };
}

export async function fetchTracebaseCatalog(): Promise<TracebaseRoomSummary[]> {
  const res = await fetch('/api/tracebase/rooms');
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || 'Failed to load Tracebase rooms.');
  return data.rooms || [];
}

export async function fetchTracebaseRoom(slug: string): Promise<TracebaseRoomPublic> {
  const res = await fetch(`/api/tracebase/rooms/${encodeURIComponent(slug)}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || 'Room not found.');
  return data.room;
}

export function getEvidenceDownloadUrl(slug: string, filename: string): string {
  return `/api/tracebase/rooms/${encodeURIComponent(slug)}/evidence/${encodeURIComponent(filename)}?download=1`;
}

export async function validateTracebaseAnswer(
  slug: string,
  payload: { targetType: 'task' | 'challenge'; taskId?: string; answer: string }
): Promise<TracebaseValidationResult> {
  const res = await fetch(`/api/tracebase/rooms/${encodeURIComponent(slug)}/validate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || 'Validation failed.');
  return data;
}

// ===================================
// Admin Creator Client Calls
// ===================================

export async function fetchTracebaseAdminStatus(): Promise<{ configured: boolean; mode: 'env' | 'claimed' | 'unclaimed' }> {
  const res = await fetch('/api/tracebase/admin/status');
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || 'Could not inspect admin status.');
  return data;
}

export async function loginTracebaseAdminPasscode(passcode: string): Promise<{ token: string; expiresAt: number }> {
  const res = await fetch('/api/tracebase/admin/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || 'Invalid passcode.');
  return data;
}

export async function claimTracebaseAdminPasscode(passcode: string): Promise<{ token: string; expiresAt: number }> {
  const res = await fetch('/api/tracebase/admin/claim', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || 'Could not claim admin setup.');
  return data;
}

export async function fetchAdminRooms(bearerToken: string): Promise<TracebaseRoomAdmin[]> {
  const res = await fetch('/api/tracebase/admin/rooms', {
    headers: { Authorization: `Bearer ${bearerToken}` },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || 'Unauthorized to load admin rooms.');
  return data.rooms || [];
}

export async function updateAdminRoomRequest(
  bearerToken: string,
  slug: string,
  room: TracebaseRoomAdmin
): Promise<TracebaseRoomAdmin> {
  const res = await fetch(`/api/tracebase/admin/rooms/${encodeURIComponent(slug)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${bearerToken}`,
    },
    body: JSON.stringify(room),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || 'Could not save room updates.');
  return data.room;
}

export async function createAdminRoomRequest(
  bearerToken: string,
  room: TracebaseRoomAdmin
): Promise<TracebaseRoomAdmin> {
  const res = await fetch('/api/tracebase/admin/rooms', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${bearerToken}`,
    },
    body: JSON.stringify(room),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || 'Could not create room.');
  return data.room;
}
