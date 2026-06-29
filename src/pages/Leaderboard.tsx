import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { loadSharedAppData, type SharedMatch } from '@/lib/sharedData';

interface LeaderboardEntry {
  rank: number;
  name: string;
  wins: number;
  losses: number;
  winRate: number;
  played: number;
}

interface Match {
  player1: string;
  player2: string;
  winner?: string;
  status?: string;
  date: string;
}

const splitTeam = (team: string) => team.split(' & ').map((name) => name.trim()).filter(Boolean);

const computeLeaderboard = (matches: Match[]) => {
  const stats = new Map<string, { wins: number; losses: number; played: number }>();

  const ensurePlayer = (name: string) => {
    if (!stats.has(name)) {
      stats.set(name, { wins: 0, losses: 0, played: 0 });
    }
    return stats.get(name)!;
  };

  matches.forEach((match) => {
    if (match.status !== 'completed' || !match.winner) return;

    const teamA = splitTeam(match.player1);
    const teamB = splitTeam(match.player2);
    const winnerTeam = splitTeam(match.winner);
    const winnerKey = winnerTeam.join(' & ');
    const teamAKey = teamA.join(' & ');
    const teamBKey = teamB.join(' & ');

    const isTeamAWinner = winnerKey === teamAKey;
    const isTeamBWinner = winnerKey === teamBKey;
    if (!isTeamAWinner && !isTeamBWinner) return;

    const winningPlayers = isTeamAWinner ? teamA : teamB;
    const losingPlayers = isTeamAWinner ? teamB : teamA;

    winningPlayers.forEach((player) => {
      const statsEntry = ensurePlayer(player);
      statsEntry.wins += 1;
      statsEntry.played += 1;
    });

    losingPlayers.forEach((player) => {
      const statsEntry = ensurePlayer(player);
      statsEntry.losses += 1;
      statsEntry.played += 1;
    });
  });

  return Array.from(stats.entries())
    .map(([name, { wins, losses, played }]) => ({
      name,
      wins,
      losses,
      played,
      winRate: played > 0 ? (wins / played) * 100 : 0,
      rank: 0,
    }))
    .sort((a, b) => {
      if (b.wins !== a.wins) return b.wins - a.wins;
      if (b.winRate !== a.winRate) return b.winRate - a.winRate;
      if (a.losses !== b.losses) return a.losses - b.losses;
      return a.name.localeCompare(b.name);
    })
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
};

export const Leaderboard: React.FC = () => {
  const [matches, setMatches] = useState<Match[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterMode, setFilterMode] = useState<'all' | 'today' | 'weekly' | 'monthly' | 'custom'>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const syncData = async () => {
      setIsLoading(true);
      const data = await loadSharedAppData();
      setMatches(data.matches as SharedMatch[]);
      setIsLoading(false);
    };

    void syncData();
  }, []);

  const formatDate = (date: Date) => date.toISOString().slice(0, 10);

  const filteredMatches = useMemo(() => {
    const today = formatDate(new Date());
    const findRangeStart = (days: number) => {
      const date = new Date();
      date.setDate(date.getDate() - days + 1);
      return formatDate(date);
    };

    return matches.filter((match) => {
      if (!match.date) return false;
      const matchDate = match.date;

      switch (filterMode) {
        case 'today':
          return matchDate === today;
        case 'weekly': {
          const start = findRangeStart(7);
          return matchDate >= start && matchDate <= today;
        }
        case 'monthly': {
          const start = findRangeStart(30);
          return matchDate >= start && matchDate <= today;
        }
        case 'custom': {
          if (startDate && matchDate < startDate) return false;
          if (endDate && matchDate > endDate) return false;
          return true;
        }
        case 'all':
        default:
          return true;
      }
    });
  }, [matches, filterMode, startDate, endDate]);

  const leaderboard = useMemo(() => computeLeaderboard(filteredMatches), [filteredMatches]);

  const getMedalIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return '🥇';
      case 2:
        return '🥈';
      case 3:
        return '🥉';
      default:
        return null;
    }
  };

  const openPlayerMatches = (playerName: string, mode: 'all' | 'wins' | 'losses' = 'all') => {
    navigate(`/matches?player=${encodeURIComponent(playerName)}&mode=${mode}`);
  };

  return (
    <div className="p-4 pb-24 md:ml-64 md:pb-4">
      {/* Header */}
      <div className="flex flex-col gap-4 mb-6 md:flex-row md:items-end md:justify-between">
        <div />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          {(['all', 'today', 'weekly', 'monthly', 'custom'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setFilterMode(mode)}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                filterMode === mode
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              {mode === 'all'
                ? 'All'
                : mode === 'today'
                ? 'Today'
                : mode.charAt(0).toUpperCase() + mode.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {filterMode === 'custom' && (
        <div className="flex flex-col gap-3 mb-6 sm:flex-row sm:items-end">
          <label className="flex flex-col text-sm font-medium text-gray-700">
            Start date
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
          </label>

          <label className="flex flex-col text-sm font-medium text-gray-700">
            End date
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="mt-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
          </label>

          <button
            type="button"
            onClick={() => {
              setStartDate('');
              setEndDate('');
            }}
            className="mt-2 rounded-lg bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-200"
          >
            Clear dates
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="flex min-h-[240px] items-center justify-center rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="flex flex-col items-center gap-3 text-gray-500">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
            <span className="text-sm font-medium">Loading leaderboard...</span>
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[320px] border-collapse">
            <thead className="border-b border-gray-200 bg-gradient-to-r from-blue-600 to-blue-500">
              <tr>
                <th className="px-3 py-3 text-left text-[11px] font-bold uppercase tracking-[0.2em] text-white sm:px-4">Rank</th>
                <th className="px-3 py-3 text-left text-[11px] font-bold uppercase tracking-[0.2em] text-white sm:px-4">Player</th>
                <th className="px-2 py-3 text-center text-[11px] font-bold uppercase tracking-[0.2em] text-white sm:px-3">W</th>
                <th className="px-2 py-3 text-center text-[11px] font-bold uppercase tracking-[0.2em] text-white sm:px-3">L</th>
                <th className="px-2 py-3 text-center text-[11px] font-bold uppercase tracking-[0.2em] text-white sm:px-3">WR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {leaderboard.map((entry) => (
                <tr
                  key={entry.name}
                  className="cursor-pointer border-b border-gray-200 transition-colors last:border-b-0 hover:bg-gray-50"
                  onClick={() => openPlayerMatches(entry.name, 'all')}
                >
                  <td className="px-3 py-3 sm:px-4">
                    <div className="flex items-center gap-2">
                      <span className="text-lg sm:text-2xl">{getMedalIcon(entry.rank)}</span>
                      <span className="text-sm font-bold text-gray-900 sm:text-base">#{entry.rank}</span>
                    </div>
                  </td>
                  <td className="px-3 py-3 sm:px-4">
                    <span className="text-sm font-semibold text-gray-900 sm:text-base">{entry.name}</span>
                  </td>
                  <td
                    className="px-2 py-3 text-center sm:px-3"
                    onClick={(event) => {
                      event.stopPropagation();
                      openPlayerMatches(entry.name, 'wins');
                    }}
                  >
                    <span className="text-sm font-semibold text-green-600">{entry.wins}</span>
                  </td>
                  <td
                    className="px-2 py-3 text-center sm:px-3"
                    onClick={(event) => {
                      event.stopPropagation();
                      openPlayerMatches(entry.name, 'losses');
                    }}
                  >
                    <span className="text-sm font-semibold text-red-600">{entry.losses}</span>
                  </td>
                  <td className="px-2 py-3 text-center sm:px-3">
                    <span className="text-xs font-semibold text-gray-900 sm:text-sm">{entry.winRate.toFixed(1)}%</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </div>
      )}
    </div>
  );
};

export default Leaderboard;
