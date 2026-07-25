import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { Plus, Calendar, MapPin, Trophy, X, Trash2 } from 'lucide-react';
import { loadSharedAppData, saveSharedAppData, subscribeToSharedAppData, type SharedMatch, type SharedPlayer } from '@/lib/sharedData';

interface Match {
  id: string;
  player1: string;
  player2: string;
  score?: string;
  winner?: string;
  date: string;
  venue?: string;
  status: 'in-progress' | 'completed';
}

interface MatchFormData {
  player1: string;
  player2: string;
  scoreA?: string;
  scoreB?: string;
  date: string;
  venue: string;
  status: 'in-progress' | 'completed';
  winner: string;
}

type MatchType = 'singles' | 'doubles';

interface PlayerShort {
  id: string;
  name: string;
  photoURL?: string;
  wins?: number;
  losses?: number;
  status?: string;
}


const statusColors = {
  'completed': 'border border-violet-200 bg-violet-100 text-violet-800',
  'in-progress': 'border border-sky-200 bg-sky-100 text-sky-800',
};

const statusCardClasses = {
  'completed': 'border-2 border-violet-200 bg-gradient-to-br from-violet-50 via-white to-fuchsia-100 shadow-[0_10px_30px_-12px_rgba(139,92,246,0.35)]',
  'in-progress': 'border-2 border-sky-200 bg-gradient-to-br from-sky-50 via-white to-cyan-100 shadow-[0_10px_30px_-12px_rgba(14,165,233,0.3)]',
};

const matchCardAccentClasses = [
  'bg-gradient-to-br from-violet-50 via-white to-fuchsia-100 shadow-[0_10px_30px_-12px_rgba(139,92,246,0.32)]',
  'bg-gradient-to-br from-sky-50 via-white to-cyan-100 shadow-[0_10px_30px_-12px_rgba(14,165,233,0.28)]',
  'bg-gradient-to-br from-emerald-50 via-white to-lime-100 shadow-[0_10px_30px_-12px_rgba(16,185,129,0.28)]',
  'bg-gradient-to-br from-amber-50 via-white to-yellow-100 shadow-[0_10px_30px_-12px_rgba(245,158,11,0.28)]',
];

/* ── Fireworks Overlay ───────────────────────────────────── */
const PARTICLE_COLORS = [
  '#f97316','#eab308','#22c55e','#06b6d4','#a855f7','#ec4899','#ef4444','#3b82f6',
];

const FireworksOverlay: React.FC<{ teamName: string; onDone: () => void }> = ({ teamName, onDone }) => {
  const particles = Array.from({ length: 24 }, (_, i) => {
    const angle = (i / 24) * 2 * Math.PI;
    const dist  = 60 + Math.random() * 50;
    return {
      id: i,
      tx: `${Math.cos(angle) * dist}px`,
      ty: `${Math.sin(angle) * dist}px`,
      color: PARTICLE_COLORS[i % PARTICLE_COLORS.length],
      delay: `${(i % 6) * 0.06}s`,
    };
  });

  useEffect(() => {
    const t = setTimeout(onDone, 3800);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl z-20">
      {/* Particles */}
      <div className="absolute inset-0 flex items-center justify-center">
        {particles.map((p) => (
          <span
            key={p.id}
            className="firework-particle"
            style={{
              backgroundColor: p.color,
              '--tx': p.tx,
              '--ty': p.ty,
              animationDelay: p.delay,
            } as React.CSSProperties}
          />
        ))}
      </div>
      {/* Winner Banner */}
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
        <div
          className="winner-banner flex flex-col items-center gap-1 rounded-2xl bg-white/90 px-5 py-3 shadow-2xl backdrop-blur-sm border-2 border-yellow-400"
        >
          <span className="text-2xl">🏆</span>
          <p className="text-xs font-bold uppercase tracking-widest text-yellow-600">WINS!</p>
          <p className="text-sm font-extrabold text-gray-900 text-center leading-tight">{teamName}</p>
        </div>
        <div className="pulse-ring h-20 w-20 rounded-full border-4 border-yellow-400 opacity-70" />
      </div>
    </div>
  );
};

export const Matches: React.FC = () => {
  const location = useLocation();
  const [matches, setMatches] = useState<Match[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'in-progress' | 'completed'>('all');
  const [playerFilter, setPlayerFilter] = useState<string | null>(null);
  const [resultFilter, setResultFilter] = useState<'all' | 'wins' | 'losses'>('all');
  const [refreshKey, setRefreshKey] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [allPlayers, setAllPlayers] = useState<SharedPlayer[]>([]);
  const [availablePlayers, setAvailablePlayers] = useState<PlayerShort[]>([]);
  const [formData, setFormData] = useState<MatchFormData>({
    player1: '',
    player2: '',
    scoreA: '',
    scoreB: '',
    date: new Date().toISOString().slice(0, 10),
    venue: '',
    status: 'in-progress',
    winner: '',
  });
  const [matchType, setMatchType] = useState<MatchType>('doubles');
  const [player1b, setPlayer1b] = useState('');
  const [player2b, setPlayer2b] = useState('');
  const [teamCreationMode, setTeamCreationMode] = useState<'manual' | 'auto'>('manual');
  const [autoSelectedPlayers, setAutoSelectedPlayers] = useState<string[]>([]);
  const [editMatchId, setEditMatchId] = useState<string | null>(null);
  const [modalStep, setModalStep] = useState<1 | 2>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [celebrationTeam, setCelebrationTeam] = useState<{ side: 'A' | 'B'; name: string } | null>(null);
  const onCelebrationDone = useCallback(() => setCelebrationTeam(null), []);

  useEffect(() => {
    setIsLoading(true);
    const unsubscribe = subscribeToSharedAppData((data) => {
      setMatches(data.matches as Match[]);
      setAllPlayers(data.players as SharedPlayer[]);
      setAvailablePlayers((data.players as SharedPlayer[]).filter((p) => p.status === 'active'));
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [refreshKey]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const player = params.get('player')?.trim() || null;
    const mode = (params.get('mode') || 'all') as 'all' | 'wins' | 'losses';
    setPlayerFilter(player);
    setResultFilter(mode);
  }, [location.search]);

  const shufflePlayers = (players: string[]) => {
    const result = [...players];
    for (let i = result.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  };

  const NumberWheel: React.FC<{
    value: string;
    onChange: (v: string) => void;
    min?: number;
    max?: number;
  }> = ({ value, onChange, min = 0, max = 21 }) => {
    const currentValue = Number(value || String(min));
    const safeValue = Math.min(max, Math.max(min, Number.isNaN(currentValue) ? min : currentValue));

    const updateValue = (next: number) => {
      onChange(String(Math.min(max, Math.max(min, next))));
    };

    const quickValues = [0, 1, 3, 5, 7, 11, 15, 21].filter((n) => n >= min && n <= max);

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => updateValue(safeValue - 1)}
            className="h-12 w-12 rounded-full bg-gray-100 text-2xl font-semibold text-gray-700 active:scale-95 touch-manipulation"
          >
            −
          </button>
          <div className="min-w-[84px] rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-center shadow-sm">
            <div className="text-3xl font-bold text-blue-700">{safeValue}</div>
          </div>
          <button
            type="button"
            onClick={() => updateValue(safeValue + 1)}
            className="h-12 w-12 rounded-full bg-gray-100 text-2xl font-semibold text-gray-700 active:scale-95 touch-manipulation"
          >
            +
          </button>
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          {quickValues.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => updateValue(n)}
              className={`rounded-full px-3 py-2 text-sm ${safeValue === n ? 'bg-blue-600 text-white' : 'border border-gray-300 bg-white text-gray-700'}`}
            >
              {n}
            </button>
          ))}
        </div>
      </div>
    );
  };

  const autoTeamA = autoSelectedPlayers.length === 4 ? autoSelectedPlayers.slice(0, 2).join(' & ') : '';
  const autoTeamB = autoSelectedPlayers.length === 4 ? autoSelectedPlayers.slice(2, 4).join(' & ') : '';
  const manualTeamAPlayers = availablePlayers;
  const manualTeamBPlayers = availablePlayers;
  const teamAName = matchType === 'singles'
    ? formData.player1 || 'Player 1'
    : [formData.player1, player1b].filter(Boolean).join(' & ') || autoTeamA || 'Team A';
  const teamBName = matchType === 'singles'
    ? formData.player2 || 'Player 2'
    : [formData.player2, player2b].filter(Boolean).join(' & ') || autoTeamB || 'Team B';
  const editTeamA = matchType === 'doubles'
    ? (teamCreationMode === 'auto' ? autoTeamA : `${formData.player1}${player1b ? ` & ${player1b}` : ''}`)
    : formData.player1;
  const editTeamB = matchType === 'doubles'
    ? (teamCreationMode === 'auto' ? autoTeamB : `${formData.player2}${player2b ? ` & ${player2b}` : ''}`)
    : formData.player2;
  const scoreTeamAName = matchType === 'singles'
    ? formData.player1 || 'Select player'
    : teamCreationMode === 'auto'
      ? (autoTeamA || 'Team A')
      : ([formData.player1, player1b].filter(Boolean).join(' & ') || 'Team A');
  const scoreTeamBName = matchType === 'singles'
    ? formData.player2 || 'Select player'
    : teamCreationMode === 'auto'
      ? (autoTeamB || 'Team B')
      : ([formData.player2, player2b].filter(Boolean).join(' & ') || 'Team B');

  const handleScoreChange = (side: 'A' | 'B', value: string) => {
    setFormData((prev) => {
      const next: MatchFormData = { ...prev, [side === 'A' ? 'scoreA' : 'scoreB']: value } as any;
      const a = parseInt(next.scoreA || '0', 10);
      const b = parseInt(next.scoreB || '0', 10);

      const resolvedTeamAName = matchType === 'singles'
        ? next.player1
        : teamCreationMode === 'auto'
          ? autoTeamA
          : `${next.player1} & ${player1b}`;
      const resolvedTeamBName = matchType === 'singles'
        ? next.player2
        : teamCreationMode === 'auto'
          ? autoTeamB
          : `${next.player2} & ${player2b}`;

      const thresholds = [21, 11, 7];
      const aWinner = thresholds.includes(a) && a > b;
      const bWinner = thresholds.includes(b) && b > a;

      if (aWinner || bWinner) {
        next.winner = aWinner ? resolvedTeamAName : resolvedTeamBName;
        next.status = 'completed';
        // Trigger celebration only when score exactly hits 21
        if (parseInt(value, 10) === 21) {
          setCelebrationTeam({ side, name: aWinner ? resolvedTeamAName : resolvedTeamBName });
        }
      } else {
        if (next.status === 'completed' && (next.winner || '') !== '') {
          next.winner = '';
          next.status = 'in-progress';
        }
        setCelebrationTeam(null);
      }
      return next;
    });
  };

  const filteredMatches = matches
    .filter((m) => statusFilter === 'all' || m.status === statusFilter)
    .filter((m) => {
      if (!playerFilter) return true;

      const teamA = m.player1.split(' & ').map((name) => name.trim()).filter(Boolean);
      const teamB = m.player2.split(' & ').map((name) => name.trim()).filter(Boolean);
      const playerInMatch = teamA.includes(playerFilter) || teamB.includes(playerFilter);

      if (!playerInMatch) return false;

      if (resultFilter === 'all') return true;
      if (m.status !== 'completed' || !m.winner) return false;

      const winnerTeam = m.winner;
      const isPlayerWinner = winnerTeam === m.player1 && teamA.includes(playerFilter)
        || winnerTeam === m.player2 && teamB.includes(playerFilter);
      const isPlayerLoser = winnerTeam === m.player1 && teamB.includes(playerFilter)
        || winnerTeam === m.player2 && teamA.includes(playerFilter);

      if (resultFilter === 'wins') return isPlayerWinner;
      if (resultFilter === 'losses') return isPlayerLoser;
      return true;
    })
    .slice()
    .sort((a, b) => {
      const aTime = Number.parseInt(a.id, 10);
      const bTime = Number.parseInt(b.id, 10);

      if (!Number.isNaN(aTime) && !Number.isNaN(bTime) && aTime !== bTime) {
        return bTime - aTime;
      }

      return b.date.localeCompare(a.date);
    });

  const getScoreDisplay = (score?: string) => {
    if (!score) return null;

    const [left, right] = score.split('-');
    const hasLeft = (left ?? '').trim() !== '';
    const hasRight = (right ?? '').trim() !== '';

    if (!hasLeft && !hasRight) return null;
    return `${hasLeft ? left : '0'}-${hasRight ? right : '0'}`;
  };

  const handleAddMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);

    if (matchType === 'singles') {
      if (formData.player1.trim() === '' || formData.player2.trim() === '' || formData.date === '') {
        alert('Please fill in all required fields');
        setIsSubmitting(false);
        return;
      }

      if (formData.player1 === formData.player2) {
        alert('Player 1 and Player 2 cannot be the same');
        setIsSubmitting(false);
        return;
      }
    } else {
      if (teamCreationMode === 'auto') {
        if (autoSelectedPlayers.length !== 4 || !formData.date) {
          alert('Please select four players and a date');
          setIsSubmitting(false);
          return;
        }
        const uniquePlayers = new Set(autoSelectedPlayers);
        if (uniquePlayers.size !== 4) {
          alert('All selected players must be different');
          setIsSubmitting(false);
          return;
        }
      } else {
        if (!formData.player1 || !player1b || !formData.player2 || !player2b || !formData.date) {
          alert('Please select two players for each team and a date');
          setIsSubmitting(false);
          return;
        }
        const all = [formData.player1, player1b, formData.player2, player2b];
        const unique = new Set(all);
        if (unique.size !== 4) {
          alert('All four players in a doubles match must be different');
          setIsSubmitting(false);
          return;
        }
      }
    }

    const teamAValue = matchType === 'singles'
      ? formData.player1
      : teamCreationMode === 'auto'
        ? `${autoSelectedPlayers[0]} & ${autoSelectedPlayers[1]}`
        : `${formData.player1} & ${player1b}`;

    const teamBValue = matchType === 'singles'
      ? formData.player2
      : teamCreationMode === 'auto'
        ? `${autoSelectedPlayers[2]} & ${autoSelectedPlayers[3]}`
        : `${formData.player2} & ${player2b}`;

    const hasScoreA = (formData.scoreA ?? '').trim() !== '';
    const hasScoreB = (formData.scoreB ?? '').trim() !== '';
    const normalizedScoreA = hasScoreA ? formData.scoreA!.trim() : '0';
    const normalizedScoreB = hasScoreB ? formData.scoreB!.trim() : '0';

    const newMatch: Match = {
      id: Date.now().toString(),
      player1: teamAValue,
      player2: teamBValue,
      score: hasScoreA || hasScoreB ? `${normalizedScoreA}-${normalizedScoreB}` : undefined,
      date: formData.date,
      venue: formData.venue || undefined,
      status: formData.status,
      winner: formData.winner || undefined,
    };

    const latestPlayers = allPlayers;
    const latestMatches = matches;

    let updated: Match[];
    if (editMatchId) {
      updated = latestMatches.map((m) => (m.id === editMatchId ? { ...m, ...newMatch, id: editMatchId } : m));
    } else {
      updated = [newMatch, ...latestMatches];
    }

    const resetForm = () => {
      setFormData({
        player1: '',
        player2: '',
        scoreA: '',
        scoreB: '',
        date: new Date().toISOString().slice(0, 10),
        venue: '',
        status: 'in-progress',
        winner: '',
      });
      setPlayer1b('');
      setPlayer2b('');
      setEditMatchId(null);
    };

    setMatches(updated);
    setIsModalOpen(false);
    resetForm();

    void saveSharedAppData({ players: latestPlayers as SharedPlayer[], matches: updated as SharedMatch[] })
      .then((saved) => {
        setMatches(saved.matches as Match[]);
        setAllPlayers(saved.players as SharedPlayer[]);
        setAvailablePlayers((saved.players as SharedPlayer[]).filter((p) => p.status === 'active'));
        setRefreshKey((prev) => prev + 1);
      })
      .catch(() => {
        setMatches(latestMatches);
        setAllPlayers(latestPlayers);
        setAvailablePlayers(latestPlayers.filter((p) => p.status === 'active'));
        setIsModalOpen(true);
        resetForm();
        alert('Could not save the match. Please try again.');
      })
      .finally(() => {
        setIsSubmitting(false);
      });
  };

  const handleDeleteMatch = (id: string) => {
    if (!confirm('Delete this match?')) return;
    const latestPlayers = allPlayers;
    setMatches((prev) => {
      const updated = prev.filter((m) => m.id !== id);
      void saveSharedAppData({ players: latestPlayers as SharedPlayer[], matches: updated as SharedMatch[] });
      return updated;
    });
  };

  return (
    <div className="p-4 pb-24 md:ml-64 md:pb-4">
      <div className="sticky top-3 z-30 mb-4 flex w-full flex-col items-start gap-2 rounded-xl bg-white/90 p-2 shadow-sm backdrop-blur">
        <button
          onClick={() => {
            void loadSharedAppData().then((data) => {
              setAllPlayers(data.players as SharedPlayer[]);
              setAvailablePlayers((data.players as SharedPlayer[]).filter((p) => p.status === 'active'));
            });
            setEditMatchId(null);
            setFormData({
              player1: '',
              player2: '',
              date: new Date().toISOString().slice(0, 10),
              venue: '',
              status: 'in-progress',
              winner: '',
            });
            setPlayer1b('');
            setPlayer2b('');
            setMatchType('doubles');
            setTeamCreationMode('auto');
            setAutoSelectedPlayers([]);
            setModalStep(1);
            setIsModalOpen(true);
          }}
          className="ml-auto rounded-lg bg-blue-600 px-4 py-2 text-white shadow-lg transition-colors hover:bg-blue-700"
        >
          <span className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            New Match
          </span>
        </button>

        <div className="flex flex-wrap items-center justify-start gap-2">
          {(['all', 'in-progress', 'completed'] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setStatusFilter(filter)}
              className={`px-3 py-2 text-sm rounded-full border transition ${
                statusFilter === filter
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
              }`}
            >
              {filter === 'all' ? 'All' : filter === 'in-progress' ? 'In Progress' : 'Completed'}
            </button>
          ))}
        </div>
      </div>

      {playerFilter && (
        <div className="mb-4 rounded-lg border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-700">
          Showing {resultFilter === 'all' ? 'all' : resultFilter === 'wins' ? 'winning' : 'losing'} matches for {playerFilter}
        </div>
      )}

      {isLoading ? (
        <div className="flex min-h-[240px] items-center justify-center rounded-xl border border-gray-200 bg-white">
          <div className="flex flex-col items-center gap-3 text-gray-500">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
            <span className="text-sm font-medium">Loading matches...</span>
          </div>
        </div>
      ) : (
        <>
          <div className="max-h-[calc(100vh-240px)] overflow-y-auto pr-1">
            <div className="space-y-4">
              {filteredMatches.map((match, index) => {
                const accentClass = matchCardAccentClasses[index % matchCardAccentClasses.length];
                return (
                  <div key={match.id} className={`rounded-2xl border p-4 transition-all hover:-translate-y-0.5 hover:shadow-lg ${statusCardClasses[match.status]} ${accentClass}`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="text-sm text-gray-500 whitespace-nowrap">
                      {new Date(match.date).toLocaleDateString()}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">
                        <span className={`truncate ${match.status === 'completed' ? (match.winner === match.player1 ? 'text-green-600 font-semibold' : match.winner === match.player2 ? 'text-red-600' : 'text-gray-900') : 'text-gray-900'}`}>
                          {match.player1}
                        </span>
                        <span className="mx-2 text-gray-400">vs</span>
                        <span className={`truncate ${match.status === 'completed' ? (match.winner === match.player2 ? 'text-green-600 font-semibold' : match.winner === match.player1 ? 'text-red-600' : 'text-gray-900') : 'text-gray-900'}`}>
                          {match.player2}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 flex-wrap justify-end">
                    {(() => {
                      const displayScore = getScoreDisplay(match.score);
                      const scoreClass = match.status === 'completed'
                        ? 'border-emerald-600 bg-emerald-100 text-emerald-800 shadow-lg transition-colors duration-200'
                        : 'border-sky-600 bg-sky-100 text-sky-800 shadow-inner transition-colors duration-200';
                      const pendingClass = match.status === 'completed'
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-600'
                        : 'border-sky-300 bg-sky-50 text-sky-600';
                      return displayScore ? (
                        <div className={`flex h-16 w-16 items-center justify-center rounded-full border-2 text-sm font-semibold ${scoreClass}`}>
                          {displayScore}
                        </div>
                      ) : (
                        <div className={`flex h-16 w-16 items-center justify-center rounded-full border-2 text-[11px] font-semibold text-center ${pendingClass}`}>
                          Pending
                        </div>
                      );
                    })()}
                    <span className={`px-3 py-1 rounded-full text-sm font-semibold capitalize ${
                      statusColors[match.status as keyof typeof statusColors]
                    }`}>
                      {match.status}
                    </span>
                    <button
                      onClick={() => {
                        void loadSharedAppData().then((data) => {
                          setAllPlayers(data.players as SharedPlayer[]);
                          setAvailablePlayers((data.players as SharedPlayer[]).filter((p) => p.status === 'active'));
                        });
                        setEditMatchId(match.id);
                        let p1 = match.player1;
                        let p2 = match.player2;
                        let p1b = '';
                        let p2b = '';
                        let mType: MatchType = 'singles';
                        if (match.player1.includes(' & ')) {
                          const [a, b] = match.player1.split(' & ');
                          p1 = a; p1b = b; mType = 'doubles';
                        }
                        if (match.player2.includes(' & ')) {
                          const [a, b] = match.player2.split(' & ');
                          p2 = a; p2b = b; mType = 'doubles';
                        }
                        let sA = '';
                        let sB = '';
                        if (match.score && match.score.includes('-')) {
                          const parts = match.score.split('-');
                          sA = parts[0] || '';
                          sB = parts[1] || '';
                        }
                        setFormData({ player1: p1, player2: p2, scoreA: sA, scoreB: sB, date: match.date, venue: match.venue || '', status: match.status, winner: match.winner || '' });
                        setPlayer1b(p1b);
                        setPlayer2b(p2b);
                        setMatchType(mType);
                        setModalStep(2);
                        setIsModalOpen(true);
                      }}
                      className="text-sm text-blue-600 hover:text-blue-800"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteMatch(match.id)}
                      className="text-sm text-red-600 hover:text-red-800"
                    >
                      Delete
                    </button>
                  </div>
                </div>
                </div>
                );
              })}
            </div>

            {!isLoading && filteredMatches.length === 0 && (
            <div className="text-center py-12">
              <Trophy className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">No matches found</p>
              <button
                onClick={() => {
                  void loadSharedAppData().then((data) => {
                    setAllPlayers(data.players as SharedPlayer[]);
                    setAvailablePlayers((data.players as SharedPlayer[]).filter((p) => p.status === 'active'));
                  });
                  setEditMatchId(null);
                  setFormData({ player1: '', player2: '', date: new Date().toISOString().slice(0,10), venue: '', status: 'in-progress', winner: '' });
                  setPlayer1b(''); setPlayer2b(''); setMatchType('singles');
                  setModalStep(1);
                  setIsModalOpen(true);
                }}
                className="text-blue-600 hover:text-blue-700 font-semibold"
              >
                Create your first match →
              </button>
            </div>
            )}
          </div>

          {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b sticky top-0 bg-white">
              <h2 className="text-xl font-bold text-gray-900">{editMatchId ? 'Edit Match' : 'New Match'}</h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleAddMatch} className="mx-auto max-w-2xl p-6 space-y-4">
              {modalStep === 1 ? (
                <>
                  <div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setMatchType('singles');
                          setTeamCreationMode('manual');
                          setAutoSelectedPlayers([]);
                        }}
                        className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${matchType === 'singles' ? 'border-green-600 bg-green-600 text-white shadow-sm' : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'}`}
                      >
                        Singles
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMatchType('doubles');
                          setTeamCreationMode('manual');
                          setAutoSelectedPlayers([]);
                        }}
                        className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${matchType === 'doubles' ? 'border-green-600 bg-green-600 text-white shadow-sm' : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'}`}
                      >
                        Doubles
                      </button>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button
                      type="button"
                      onClick={() => setIsModalOpen(false)}
                      className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (matchType === 'doubles' && teamCreationMode === 'auto') {
                          const activePlayers = availablePlayers.map((p) => p.name);
                          if (activePlayers.length === 4) {
                            const shuffled = shufflePlayers(activePlayers);
                            setAutoSelectedPlayers(shuffled);
                            setFormData({ ...formData, player1: shuffled[0], player2: shuffled[2] });
                            setPlayer1b(shuffled[1]);
                            setPlayer2b(shuffled[3]);
                          } else {
                            setAutoSelectedPlayers([]);
                            setFormData({ ...formData, player1: '', player2: '' });
                            setPlayer1b('');
                            setPlayer2b('');
                          }
                        }
                        setModalStep(2);
                      }}
                      className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      Next
                    </button>
                  </div>
                </>
              ) : (
                <>
                  {!editMatchId && matchType === 'doubles' && (
                    <div className="flex justify-center items-center gap-3 mb-4">
                      {(['manual', 'auto'] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => {
                            setTeamCreationMode(mode);
                            if (mode === 'auto') {
                              setFormData({ ...formData, player1: '', player2: '' });
                              setPlayer1b('');
                              setPlayer2b('');
                              setAutoSelectedPlayers([]);
                            } else {
                              setAutoSelectedPlayers([]);
                              setFormData({ ...formData, player1: '', player2: '' });
                              setPlayer1b('');
                              setPlayer2b('');
                            }
                          }}
                          className={`px-3 py-1 rounded-md ${teamCreationMode === mode ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'}`}
                        >
                          {mode === 'manual' ? 'Team Assign' : 'Auto Assign'}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Player selection area - mobile friendly chips */}
                  {editMatchId ? (
                    <></>
                  ) : matchType === 'singles' ? (
                <>
                  <div className="rounded-2xl border border-blue-100 bg-blue-50/70 p-3">
                    <div className="mb-3 flex justify-center">
                      <span className="rounded-full bg-blue-600 px-4 py-1.5 text-sm font-semibold text-white shadow-sm">Player 1</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 pb-2 sm:grid-cols-2">
                      {availablePlayers.map((p) => {
                        const disabled = formData.player2 === p.name;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            disabled={disabled}
                            onClick={() => setFormData({ ...formData, player1: p.name })}
                            className={`flex items-center justify-start gap-2 rounded-lg border px-3 py-3 text-left ${formData.player1 === p.name ? 'border-blue-600 bg-blue-50' : 'border-gray-200 bg-white'} ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
                          >
                            {p.photoURL ? <img src={p.photoURL} className="h-8 w-8 rounded-full object-cover" /> : <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100">👤</div>}
                            <span className="text-sm">{p.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-3 rounded-2xl border border-rose-100 bg-rose-50/70 p-3">
                    <div className="mb-3 flex justify-center">
                      <span className="rounded-full bg-rose-600 px-4 py-1.5 text-sm font-semibold text-white shadow-sm">Player 2</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 pb-2 sm:grid-cols-2">
                      {availablePlayers.map((p) => {
                        const disabled = formData.player1 === p.name;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            disabled={disabled}
                            onClick={() => setFormData({ ...formData, player2: p.name })}
                            className={`flex items-center justify-start gap-2 rounded-lg border px-3 py-3 text-left ${formData.player2 === p.name ? 'border-rose-600 bg-rose-50' : 'border-gray-200 bg-white'} ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
                          >
                            {p.photoURL ? <img src={p.photoURL} className="h-8 w-8 rounded-full object-cover" /> : <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100">👤</div>}
                            <span className="text-sm">{p.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              ) : teamCreationMode === 'manual' ? (
                <>
                  <div className="mb-4 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3">
                    <div className="mb-3 flex justify-center">
                      <span className="rounded-full bg-indigo-600 px-4 py-1.5 text-sm font-semibold text-white shadow-sm">Team A</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 pb-2 sm:grid-cols-2">
                      {manualTeamAPlayers.map((p) => {
                        const disabled = p.name === formData.player2 || p.name === player2b;
                        return (
                          <button
                            key={`a-${p.id}`}
                            type="button"
                            disabled={disabled}
                            onClick={() => {
                              if (disabled) return;
                              if (formData.player1 === p.name) setFormData({ ...formData, player1: '' });
                              else if (player1b === p.name) setPlayer1b('');
                              else if (!formData.player1) setFormData({ ...formData, player1: p.name });
                              else if (!player1b) setPlayer1b(p.name);
                            }}
                            className={`flex items-center justify-start gap-2 rounded-lg border px-3 py-3 text-left ${formData.player1 === p.name || player1b === p.name ? 'border-indigo-600 bg-indigo-100' : 'border-gray-200 bg-white'} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                          >
                            {p.photoURL ? <img src={p.photoURL} className="h-8 w-8 rounded-full object-cover" /> : <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100">👤</div>}
                            <span className="text-sm">{p.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-3">
                    <div className="mb-3 flex justify-center">
                      <span className="rounded-full bg-rose-600 px-4 py-1.5 text-sm font-semibold text-white shadow-sm">Team B</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 pb-2 sm:grid-cols-2">
                      {manualTeamBPlayers.map((p) => {
                        const disabled = p.name === formData.player1 || p.name === player1b;
                        return (
                          <button
                            key={`b-${p.id}`}
                            type="button"
                            disabled={disabled}
                            onClick={() => {
                              if (disabled) return;
                              if (formData.player2 === p.name) setFormData({ ...formData, player2: '' });
                              else if (player2b === p.name) setPlayer2b('');
                              else if (!formData.player2) setFormData({ ...formData, player2: p.name });
                              else if (!player2b) setPlayer2b(p.name);
                            }}
                            className={`flex items-center justify-start gap-2 rounded-lg border px-3 py-3 text-left ${formData.player2 === p.name || player2b === p.name ? 'border-rose-600 bg-rose-100' : 'border-gray-200 bg-white'} ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                          >
                            {p.photoURL ? <img src={p.photoURL} className="h-8 w-8 rounded-full object-cover" /> : <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100">👤</div>}
                            <span className="text-sm">{p.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
                    <div className="grid grid-cols-2 gap-3 pb-2 sm:grid-cols-2">
                      {availablePlayers.map((p) => {
                        const selected = autoSelectedPlayers.includes(p.name);
                        return (
                          <button
                            key={`auto-${p.id}`}
                            type="button"
                            onClick={() => {
                              setAutoSelectedPlayers((prev) => {
                                if (prev.includes(p.name)) {
                                  return prev.filter((name) => name !== p.name);
                                }
                                if (prev.length >= 4) return prev;
                                const next = [...prev, p.name];
                                return next.length === 4 ? shufflePlayers(next) : next;
                              });
                            }}
                            className={`flex items-center justify-start gap-2 rounded-lg border px-3 py-3 text-left shadow-sm ${selected ? 'border-indigo-600 bg-indigo-100 ring-2 ring-indigo-200' : 'border-gray-200 bg-white'}`}
                          >
                            {p.photoURL ? <img src={p.photoURL} className="h-8 w-8 rounded-full object-cover" /> : <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100">👤</div>}
                            <span className="text-sm">{p.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
              {/* Selection handled by mobile-friendly chips above */}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="relative rounded-xl border-2 border-indigo-600 bg-white p-3">
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    <span className="mt-1 block text-sm font-semibold text-gray-900 text-center">{scoreTeamAName}</span>
                  </label>
                  <div className="relative">
                    <NumberWheel value={formData.scoreA} onChange={(v) => handleScoreChange('A', v)} min={0} max={21} />
                  </div>
                  {celebrationTeam?.side === 'A' && (
                    <FireworksOverlay teamName={celebrationTeam.name} onDone={onCelebrationDone} />
                  )}
                </div>
                <div className="relative rounded-xl border-2 border-rose-600 bg-white p-3">
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    <span className="mt-1 block text-sm font-semibold text-gray-900 text-center">{scoreTeamBName}</span>
                  </label>
                  <div className="relative">
                    <NumberWheel value={formData.scoreB} onChange={(v) => handleScoreChange('B', v)} min={0} max={21} />
                  </div>
                  {celebrationTeam?.side === 'B' && (
                    <FireworksOverlay teamName={celebrationTeam.name} onDone={onCelebrationDone} />
                  )}
                </div>
              </div>

              {/* Venue removed from add/edit form per request */}

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    if (modalStep === 2 && !editMatchId) {
                      setModalStep(1);
                    } else {
                      setIsModalOpen(false);
                    }
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  {modalStep === 2 && !editMatchId ? 'Back' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`flex-1 px-4 py-2 rounded-lg transition-colors ${isSubmitting ? 'cursor-not-allowed bg-blue-400' : 'bg-blue-600 text-white hover:bg-blue-700'}`}
                >
                  {isSubmitting ? (editMatchId ? 'Saving...' : 'Creating...') : (editMatchId ? 'Save Match' : 'Create Match')}
                </button>
              </div>
            </>
          )}
                </form>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Matches;
