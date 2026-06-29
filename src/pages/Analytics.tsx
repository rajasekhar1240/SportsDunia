import React, { useEffect, useMemo, useState } from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { TrendingUp } from 'lucide-react';
import { loadSharedAppData, type SharedMatch, type SharedPlayer } from '@/lib/sharedData';

interface Match {
  player1: string;
  player2: string;
  score?: string;
  status?: string;
  date: string;
  winner?: string;
}

const splitTeam = (team: string) => team.split(' & ').map((name) => name.trim()).filter(Boolean);

const parseScore = (score?: string) => {
  if (!score) return null;
  const parts = score.split('-').map((value) => parseInt(value, 10));
  if (parts.length !== 2 || parts.some((value) => Number.isNaN(value))) return null;
  return { a: parts[0], b: parts[1] };
};

const formatWeekLabel = (date: Date) => {
  return `Wk ${date.getMonth() + 1}-${date.getDate()}`;
};

export const Analytics: React.FC = () => {
  const [matches, setMatches] = useState<Match[]>([]);
  const [players, setPlayers] = useState<SharedPlayer[]>([]);

  useEffect(() => {
    const syncData = async () => {
      const data = await loadSharedAppData();
      setMatches(data.matches as SharedMatch[]);
      setPlayers(data.players as SharedPlayer[]);
    };

    void syncData();
  }, []);

  const analyticsData = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(now);
      date.setDate(now.getDate() - (6 - index));
      const dateKey = date.toISOString().slice(0, 10);
      const dailyMatches = matches.filter((match) => match.date === dateKey);
      const dailyPlayers = new Set<string>();
      dailyMatches.forEach((match) => {
        splitTeam(match.player1).forEach((player) => dailyPlayers.add(player));
        splitTeam(match.player2).forEach((player) => dailyPlayers.add(player));
      });
      return {
        name: date.toLocaleDateString('en-US', { weekday: 'short' }),
        matches: dailyMatches.length,
        players: dailyPlayers.size,
      };
    });
  }, [matches]);

  const ratingData = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 4 }, (_, index) => {
      const end = new Date(now);
      end.setDate(now.getDate() - 7 * (3 - index));
      const start = new Date(end);
      start.setDate(end.getDate() - 6);

      const weeklyMatches = matches.filter((match) => {
        const matchDate = new Date(match.date);
        return matchDate >= start && matchDate <= end;
      });

      const totalScore = weeklyMatches.reduce((sum, match) => {
        const parsed = parseScore(match.score);
        return parsed ? sum + parsed.a + parsed.b : sum;
      }, 0);

      return {
        name: formatWeekLabel(end),
        avgRating: weeklyMatches.length ? Math.round(totalScore / weeklyMatches.length) : 0,
      };
    });
  }, [matches]);

  const totalMatches = matches.length;
  const uniquePlayers = useMemo(() => {
    const set = new Set<string>();
    matches.forEach((match) => {
      splitTeam(match.player1).forEach((player) => set.add(player));
      splitTeam(match.player2).forEach((player) => set.add(player));
    });
    return set.size;
  }, [matches]);

  const playerInsights = useMemo(() => {
    const playerNames = new Set<string>();

    players.forEach((player) => playerNames.add(player.name));
    matches.forEach((match) => {
      splitTeam(match.player1).forEach((player) => playerNames.add(player));
      splitTeam(match.player2).forEach((player) => playerNames.add(player));
    });

    return Array.from(playerNames)
      .map((name) => {
        let wins = 0;
        let losses = 0;
        let played = 0;
        const recentResults: Array<'W' | 'L'> = [];

        matches.forEach((match) => {
          if (match.status !== 'completed' || !match.winner) return;

          const teamA = splitTeam(match.player1);
          const teamB = splitTeam(match.player2);
          const winnerTeam = splitTeam(match.winner);
          const playerInTeamA = teamA.includes(name);
          const playerInTeamB = teamB.includes(name);

          if (!playerInTeamA && !playerInTeamB) return;

          const isWinner = winnerTeam.join(' & ') === teamA.join(' & ')
            ? playerInTeamA
            : winnerTeam.join(' & ') === teamB.join(' & ')
              ? playerInTeamB
              : false;

          if (isWinner) {
            wins += 1;
            recentResults.push('W');
          } else {
            losses += 1;
            recentResults.push('L');
          }

          played += 1;
        });

        const winRate = played > 0 ? Math.round((wins / played) * 100) : 0;
        const recentForm = recentResults.slice(-3).map((result) => (result === 'W' ? 'W' : 'L'));
        const formLabel = played === 0 ? 'No results yet' : winRate >= 60 ? 'Strong form' : winRate >= 40 ? 'Steady' : 'Needs push';

        return {
          name,
          wins,
          losses,
          played,
          winRate,
          recentForm,
          formLabel,
        };
      })
      .sort((a, b) => {
        if (b.played !== a.played) return b.played - a.played;
        if (b.winRate !== a.winRate) return b.winRate - a.winRate;
        return a.name.localeCompare(b.name);
      });
  }, [matches, players]);

  const completedMatches = matches.filter((match) => match.status === 'completed');
  const completion = totalMatches ? Math.round((completedMatches.length / totalMatches) * 100) : 0;
  const avgScore = completedMatches.length
    ? Math.round(
        completedMatches.reduce((sum, match) => {
          const parsed = parseScore(match.score);
          return parsed ? sum + parsed.a + parsed.b : sum;
        }, 0) / completedMatches.length,
      )
    : 0;

  return (
    <div className="p-4 pb-24 md:ml-64 md:pb-4">
      {/* Header */}
      <div className="mb-8"></div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg p-6 text-white shadow">
          <div className="text-3xl font-bold mb-1">{totalMatches}</div>
          <p className="text-blue-100">Total Matches</p>
        </div>
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg p-6 text-white shadow">
          <div className="text-3xl font-bold mb-1">{uniquePlayers}</div>
          <p className="text-purple-100">Active Players</p>
        </div>
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg p-6 text-white shadow">
          <div className="text-3xl font-bold mb-1">{avgScore}</div>
          <p className="text-green-100">Avg Score</p>
        </div>
        <div className="bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-lg p-6 text-white shadow">
          <div className="text-3xl font-bold mb-1">{completion}%</div>
          <p className="text-yellow-100">Completion</p>
        </div>
      </div>

      {/* All Player Insights */}
      <div className="mt-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">All Player Insights</h2>
            <p className="text-sm text-gray-500">A quick view of each player&apos;s record, win rate, and recent form.</p>
          </div>
        </div>

        {playerInsights.length === 0 ? (
          <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50 p-6 text-center text-sm text-gray-500">
            No player insights yet. Add matches to start building the leaderboard view.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {playerInsights.map((player) => (
              <div key={player.name} className="rounded-xl border border-gray-200 bg-gray-50 p-4 shadow-sm">
                <div className="mb-3 flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-gray-900">{player.name}</h3>
                    <p className="text-xs text-gray-500">{player.played} {player.played === 1 ? 'match' : 'matches'}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${player.played === 0 ? 'bg-gray-200 text-gray-700' : player.winRate >= 60 ? 'bg-green-100 text-green-700' : player.winRate >= 40 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
                    {player.played === 0 ? 'Fresh' : player.formLabel}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-lg bg-white p-2 text-center">
                    <p className="text-lg font-semibold text-gray-900">{player.wins}</p>
                    <p className="text-[11px] text-green-600">Wins</p>
                  </div>
                  <div className="rounded-lg bg-white p-2 text-center">
                    <p className="text-lg font-semibold text-gray-900">{player.losses}</p>
                    <p className="text-[11px] text-red-600">Losses</p>
                  </div>
                  <div className="rounded-lg bg-white p-2 text-center">
                    <p className="text-lg font-semibold text-gray-900">{player.winRate}%</p>
                    <p className="text-[11px] text-blue-600">Win rate</p>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <span className="text-xs text-gray-500">Recent form</span>
                  <div className="flex gap-1">
                    {player.recentForm.length > 0 ? player.recentForm.map((result, index) => (
                      <span key={`${player.name}-${result}-${index}`} className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${result === 'W' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                        {result}
                      </span>
                    )) : <span className="text-xs text-gray-400">—</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Analytics;
