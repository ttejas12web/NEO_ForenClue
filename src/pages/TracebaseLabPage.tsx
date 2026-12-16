import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2, Terminal } from 'lucide-react';
import { SEO } from '@/components/layout/SEO';
import { TracebaseCatalog } from '@/components/tracebase/TracebaseCatalog';
import { TracebaseRoomView } from '@/components/tracebase/TracebaseRoomView';
import { TracebaseAdminCreator } from '@/components/tracebase/TracebaseAdminCreator';
import {
  fetchTracebaseCatalog,
  fetchTracebaseRoom,
  loadTracebaseProgress,
  saveTracebaseProgress,
} from '@/services/tracebaseApi';
import {
  TracebaseProgressMap,
  TracebaseRoomPublic,
  TracebaseRoomSummary,
} from '@/types/tracebase';

const HardwareDigitalForensicsLab = lazy(() => import('./DigitalForensicsLab'));

export default function TracebaseLabPage() {
  const { slug } = useParams<{ slug?: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  const isHardwareMode =
    new URLSearchParams(location.search).get('mode') === 'hardware';
  const isAdminRoute =
    location.pathname === '/tracebase/admin' ||
    new URLSearchParams(location.search).get('view') === 'admin';

  const [rooms, setRooms] = useState<TracebaseRoomSummary[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [activeRoom, setActiveRoom] = useState<TracebaseRoomPublic | null>(null);
  const [roomLoading, setRoomLoading] = useState(false);
  const [roomError, setRoomError] = useState<string | null>(null);

  const [progressMap, setProgressMap] = useState<TracebaseProgressMap>(() =>
    loadTracebaseProgress()
  );

  const loadCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const list = await fetchTracebaseCatalog();
      setRooms(list);
    } catch (err: any) {
      setCatalogError(err?.message || 'Unable to load Tracebase training catalog.');
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    if (!slug || isAdminRoute || isHardwareMode) {
      setActiveRoom(null);
      setRoomError(null);
      return;
    }

    let cancelled = false;
    setRoomLoading(true);
    setRoomError(null);

    fetchTracebaseRoom(slug)
      .then((loaded) => {
        if (!cancelled) setActiveRoom(loaded);
      })
      .catch((err: any) => {
        if (!cancelled) {
          setActiveRoom(null);
          setRoomError(err?.message || 'Could not open training room.');
        }
      })
      .finally(() => {
        if (!cancelled) setRoomLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug, isAdminRoute, isHardwareMode]);

  const updateProgress = useCallback(
    (updater: (prev: TracebaseProgressMap) => TracebaseProgressMap) => {
      setProgressMap((prev) => {
        const next = updater(prev);
        saveTracebaseProgress(next);
        return next;
      });
    },
    []
  );

  const handleMarkTaskSolved = useCallback(
    (roomSlug: string, taskId: string) => {
      updateProgress((prev) => {
        const current = prev[roomSlug] || {
          solvedTaskIds: [],
          challengeSolved: false,
          revealedHints: [],
        };
        if (current.solvedTaskIds.includes(taskId)) return prev;
        return {
          ...prev,
          [roomSlug]: {
            ...current,
            solvedTaskIds: [...current.solvedTaskIds, taskId],
          },
        };
      });
    },
    [updateProgress]
  );

  const handleMarkChallengeSolved = useCallback(
    (roomSlug: string) => {
      updateProgress((prev) => {
        const current = prev[roomSlug] || {
          solvedTaskIds: [],
          challengeSolved: false,
          revealedHints: [],
        };
        return {
          ...prev,
          [roomSlug]: {
            ...current,
            challengeSolved: true,
            completedAt: current.completedAt || new Date().toISOString(),
          },
        };
      });
    },
    [updateProgress]
  );

  const handleRevealHint = useCallback(
    (roomSlug: string, hintKey: string) => {
      updateProgress((prev) => {
        const current = prev[roomSlug] || {
          solvedTaskIds: [],
          challengeSolved: false,
          revealedHints: [],
        };
        if (current.revealedHints.includes(hintKey)) return prev;
        return {
          ...prev,
          [roomSlug]: {
            ...current,
            revealedHints: [...current.revealedHints, hintKey],
          },
        };
      });
    },
    [updateProgress]
  );

  if (isHardwareMode) {
    return (
      <div className="min-h-screen bg-[#060b19]">
        <div className="container mx-auto max-w-7xl px-4 pt-5">
          <button
            type="button"
            onClick={() => navigate('/tracebase')}
            className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 px-3.5 py-2 text-xs font-semibold text-cyan-300 cursor-pointer"
          >
            <ArrowLeft size={14} />
            Return to Tracebase DFIR Lab
          </button>
        </div>
        <Suspense
          fallback={
            <div className="flex h-[50vh] items-center justify-center">
              <Loader2 size={32} className="animate-spin text-cyan-400" />
            </div>
          }
        >
          <HardwareDigitalForensicsLab />
        </Suspense>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100">
      <SEO
        title={
          activeRoom
            ? `${activeRoom.title} — Tracebase DFIR Lab`
            : isAdminRoute
            ? 'Room Creator — Tracebase DFIR Lab'
            : 'Tracebase DFIR Lab — Guided Digital Forensics Rooms'
        }
        description="Tracebase DFIR Lab is a guided digital forensics training room simulator with synthetic PCAP timelines, Windows Event Logs, Registry summaries, and memory process snapshots."
        canonicalPath={location.pathname}
      />

      {/* Compact Top Lab Navigation Strip */}
      <div className="border-b border-slate-800/90 bg-[#0a101d]">
        <div className="container mx-auto max-w-7xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-3">
            <Link
              to="/simulations"
              className="inline-flex items-center gap-1 text-slate-400 hover:text-white transition-colors"
            >
              <ArrowLeft size={13} />
              Virtual Labs
            </Link>
            <span className="text-slate-700">/</span>
            <button
              type="button"
              onClick={() => navigate('/tracebase')}
              className="inline-flex items-center gap-1.5 font-mono font-semibold text-cyan-400 hover:text-cyan-300 cursor-pointer"
            >
              <Terminal size={13} />
              Tracebase DFIR Lab
            </button>
            {activeRoom && (
              <>
                <span className="text-slate-700">/</span>
                <span className="text-slate-200 font-medium truncate max-w-[200px] sm:max-w-xs">
                  {activeRoom.title}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/tracebase')}
              className="text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              Catalog
            </button>
            <button
              type="button"
              onClick={() => navigate('/tracebase/admin')}
              className="text-cyan-300 hover:text-cyan-200 font-medium transition-colors cursor-pointer"
            >
              Admin Creator
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto max-w-7xl px-4 py-6 sm:py-8">
        {isAdminRoute ? (
          <TracebaseAdminCreator
            onBackToCatalog={() => navigate('/tracebase')}
            onRoomsUpdated={loadCatalog}
          />
        ) : slug ? (
          roomLoading ? (
            <div className="flex h-[50vh] items-center justify-center">
              <Loader2 size={32} className="animate-spin text-cyan-400" />
            </div>
          ) : roomError || !activeRoom ? (
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-6 space-y-3">
              <p className="text-sm text-rose-200">{roomError || 'Training room not found.'}</p>
              <button
                type="button"
                onClick={() => navigate('/tracebase')}
                className="rounded-lg border border-slate-700 bg-[#0c1322] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Back to Catalog
              </button>
            </div>
          ) : (
            <TracebaseRoomView
              room={activeRoom}
              allRooms={rooms}
              progressMap={progressMap}
              onMarkTaskSolved={handleMarkTaskSolved}
              onMarkChallengeSolved={handleMarkChallengeSolved}
              onRevealHint={handleRevealHint}
              onNavigateRoom={(nextSlug) =>
                navigate(nextSlug === 'cold-boot' ? '/tracebase/cold-boot' : `/tracebase/rooms/${nextSlug}`)
              }
              onBackToCatalog={() => navigate('/tracebase')}
            />
          )
        ) : (
          <TracebaseCatalog
            rooms={rooms}
            progressMap={progressMap}
            loading={catalogLoading}
            error={catalogError}
            onSelectRoom={(targetSlug) =>
              navigate(targetSlug === 'cold-boot' ? '/tracebase/cold-boot' : `/tracebase/rooms/${targetSlug}`)
            }
            onOpenAdmin={() => navigate('/tracebase/admin')}
            onOpenHardwareLab={() => navigate('/simulations/digital-forensics?mode=hardware')}
          />
        )}
      </div>
    </div>
  );
}
