import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { 
  Trophy, 
  Users, 
  Activity, 
  Sparkles, 
  CalendarDays, 
  Crown, 
  Zap, 
  Award,
  BarChart3,
  Star,
  Clock,
  MapPin
} from 'lucide-react';
import { subscribeToSharedAppData, type SharedMatch, type SharedPlayer } from '@/lib/sharedData';
import { motion } from 'framer-motion';

const splitTeam = (team: string) => team.split(' & ').map((name) => name.trim()).filter(Boolean);

export const Home: React.FC = () => {
  const { user } = useAuth();
  const [matches, setMatches] = useState<SharedMatch[]>([]);
  const [players, setPlayers] = useState<SharedPlayer[]>([]);

  useEffect(() => {
    const unsubscribe = subscribeToSharedAppData((data) => {
      setMatches(data.matches as SharedMatch[]);
      setPlayers(data.players || []);
    });

    return () => unsubscribe();
  }, []);

  const getPlayerDetails = (nameStr: string) => {
    if (!nameStr) return [];
    const names = splitTeam(nameStr);
    return names.map((n) => {
      const found = players.find((p) => p.name.toLowerCase() === n.toLowerCase());
      return found || { id: n, name: n, rating: 1500, wins: 0, losses: 0 };
    });
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getGradient = (name: string) => {
    const hash = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const gradients = [
      'from-blue-500 to-indigo-600',
      'from-purple-500 to-pink-600',
      'from-emerald-500 to-teal-600',
      'from-orange-500 to-red-600',
      'from-cyan-500 to-blue-600',
      'from-violet-500 to-fuchsia-600',
    ];
    return gradients[hash % gradients.length];
  };

  const featuredPlayers = useMemo(() => {
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - 6);
    weekStart.setHours(0, 0, 0, 0);

    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const weekly = new Map<string, { wins: number; losses: number; played: number }>();
    const monthly = new Map<string, { wins: number; losses: number; played: number }>();

    const addStat = (map: Map<string, { wins: number; losses: number; played: number }>, player: string) => {
      if (!map.has(player)) {
        map.set(player, { wins: 0, losses: 0, played: 0 });
      }
      return map.get(player)!;
    };

    matches.forEach((match) => {
      if (match.status !== 'completed' || !match.winner) return;
      const matchDate = new Date(match.date);
      const inWeek = matchDate >= weekStart;
      const inMonth = matchDate >= monthStart;

      const teamA = splitTeam(match.player1);
      const teamB = splitTeam(match.player2);
      const winnerTeam = splitTeam(match.winner);
      const isTeamAWinner = winnerTeam.join(' & ') === teamA.join(' & ');
      const isTeamBWinner = winnerTeam.join(' & ') === teamB.join(' & ');

      if (!isTeamAWinner && !isTeamBWinner) return;

      const winningPlayers = isTeamAWinner ? teamA : teamB;
      const losingPlayers = isTeamAWinner ? teamB : teamA;

      if (inWeek) {
        winningPlayers.forEach((player) => {
          const stat = addStat(weekly, player);
          stat.wins += 1;
          stat.played += 1;
        });
        losingPlayers.forEach((player) => {
          const stat = addStat(weekly, player);
          stat.losses += 1;
          stat.played += 1;
        });
      }

      if (inMonth) {
        winningPlayers.forEach((player) => {
          const stat = addStat(monthly, player);
          stat.wins += 1;
          stat.played += 1;
        });
        losingPlayers.forEach((player) => {
          const stat = addStat(monthly, player);
          stat.losses += 1;
          stat.played += 1;
        });
      }
    });

    const toEntry = (stats: Map<string, { wins: number; losses: number; played: number }>) => {
      return Array.from(stats.entries())
        .map(([name, values]) => ({
          name,
          wins: values.wins,
          losses: values.losses,
          played: values.played,
          winRate: values.played > 0 ? Math.round((values.wins / values.played) * 100) : 0,
        }))
        .sort((a, b) => {
          if (b.winRate !== a.winRate) return b.winRate - a.winRate;
          if (b.wins !== a.wins) return b.wins - a.wins;
          return a.name.localeCompare(b.name);
        });
    };

    // Find the latest completed match
    const completedMatches = [...matches]
      .filter((m) => m.status === 'completed' && m.winner)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    let latestMatchInfo = null;
    if (completedMatches.length > 0) {
      const lm = completedMatches[0];
      const teamA = splitTeam(lm.player1);
      const winnerTeam = splitTeam(lm.winner || '');
      const isTeamAWinner = winnerTeam.join(' & ') === teamA.join(' & ');
      const opponent = isTeamAWinner ? lm.player2 : lm.player1;
      const losingTeam = isTeamAWinner ? splitTeam(lm.player2) : splitTeam(lm.player1);

      latestMatchInfo = {
        id: lm.id,
        winner: lm.winner || '',
        opponent,
        score: lm.score || 'No score',
        date: lm.date,
        venue: lm.venue || '',
        wins: winnerTeam.length,
        losses: losingTeam.length,
      };
    }

    return {
      week: toEntry(weekly)[0] ?? null,
      month: toEntry(monthly)[0] ?? null,
      match: latestMatchInfo,
    };
  }, [matches]);

  // Compute dynamic stats
  const dynamicStats = useMemo(() => {
    const totalPlayers = players.length;
    const totalMatches = matches.length;

    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - 6);
    weekStart.setHours(0, 0, 0, 0);
    const matchesThisWeek = matches.filter((m) => new Date(m.date) >= weekStart).length;

    const activePlayers = players.filter((p) => p.status === 'active').length;
    const activePercentage = players.length > 0 ? Math.round((activePlayers / players.length) * 100) : 0;

    return {
      totalPlayers,
      totalMatches,
      matchesThisWeek,
      activePercentage: `${activePercentage}%`
    };
  }, [players, matches]);

  const renderAvatarGroup = (namesStr: string, sizeClass = "w-12 h-12 text-sm border-2") => {
    const playersInfo = getPlayerDetails(namesStr);
    return (
      <div className="flex -space-x-3 overflow-hidden">
        {playersInfo.map((p, idx) => {
          const initials = getInitials(p.name);
          const gradient = getGradient(p.name);
          return p.photoURL ? (
            <img
              key={p.id || idx}
              src={p.photoURL}
              alt={p.name}
              className={`${sizeClass} rounded-full object-cover border-white/90 shadow-sm ring-1 ring-black/5`}
            />
          ) : (
            <div
              key={p.id || idx}
              className={`${sizeClass} rounded-full bg-gradient-to-br ${gradient} text-white flex items-center justify-center font-bold border-white/90 shadow-sm ring-1 ring-black/5`}
            >
              {initials}
            </div>
          );
        })}
      </div>
    );
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { 
      opacity: 1, 
      y: 0, 
      transition: { 
        type: 'spring', 
        stiffness: 100, 
        damping: 15 
      } 
    },
  };

  return (
    <div className="p-4 pb-24 md:ml-64 md:pb-4 min-h-screen bg-gray-50/50">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">
          Hello{user?.displayName ? `, ${user.displayName.split(' ')[0]}` : ''}!
        </h1>
      </div>

      {/* Featured Performers Section */}
      <div className="w-full h-3/4">
        {/* Featured Players Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="mb-6 grid gap-4 grid-cols-1 md:grid-cols-3"
        >
          {/* Card 1: Player of the Match */}
          <motion.div
            variants={cardVariants}
            whileHover={{ y: -4, transition: { duration: 0.2 } }}
            className="relative overflow-hidden rounded-xl bg-gradient-to-br from-indigo-900 via-violet-950 to-indigo-950 p-4 text-white shadow border border-indigo-500/20 transition-all duration-300 hover:shadow-[0_8px_20px_rgba(99,102,241,0.25)]"
          >
            {/* Decorative background glow */}
            <div className="absolute top-0 right-0 -mr-6 -mt-6 w-20 h-20 bg-violet-500/15 rounded-full blur-xl pointer-events-none" />
            
            <div className="mb-3 flex items-start justify-between gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-indigo-400/20 bg-indigo-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-200">
                <Zap className="h-3 w-3 text-indigo-400" />
                Player of the Day
              </span>
              {featuredPlayers.match ? (
                <div className="flex min-w-0 items-center">
                  {renderAvatarGroup(featuredPlayers.match.winner, "h-7 w-7 text-[9px] border-[1px]")}
                </div>
              ) : null}
            </div>

            {featuredPlayers.match ? (
              <div className="flex h-full flex-col justify-between">
                <div>

                  <div className="mt-3 space-y-2 border-t border-white/5 pt-2.5">
                    <div className="flex items-center justify-between text-[11px] text-indigo-200">
                      <span className="font-semibold text-white/90">Day Performance</span>
                      <span className="rounded bg-white/10 px-1.5 py-0.5 font-semibold text-white">
                        {featuredPlayers.match.wins ?? 0}W - {featuredPlayers.match.losses ?? 0}L
                      </span>
                    </div>
                    <div>
                      <div className="mb-1 flex items-center justify-between text-[11px] font-semibold">
                        <span className="text-indigo-100/95">Win Rate</span>
                        <span className="text-white">
                          {featuredPlayers.match.wins && featuredPlayers.match.losses !== undefined
                            ? Math.round((featuredPlayers.match.wins / (featuredPlayers.match.wins + featuredPlayers.match.losses)) * 100)
                            : 0}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/20 shadow-inner">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${featuredPlayers.match.wins && featuredPlayers.match.losses !== undefined
                            ? Math.round((featuredPlayers.match.wins / (featuredPlayers.match.wins + featuredPlayers.match.losses)) * 100)
                            : 0}%` }}
                          transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
                          className="h-full rounded-full bg-white"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-[10px] text-indigo-300/80 border-t border-white/5 pt-2">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {featuredPlayers.match.date}
                  </span>
                  {featuredPlayers.match.venue && (
                    <span className="truncate max-w-[130px] flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {featuredPlayers.match.venue}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="py-6 text-center text-indigo-200/60 flex flex-col items-center justify-center">
                <Star className="h-6 w-6 mb-1.5 stroke-[1.5] text-indigo-400/40" />
                <p className="text-xs">No recent match results.</p>
              </div>
            )}
          </motion.div>

          {/* Card 2: Player of the Week */}
          <motion.div
            variants={cardVariants}
            whileHover={{ y: -4, transition: { duration: 0.2 } }}
            className="relative overflow-hidden rounded-xl bg-gradient-to-br from-amber-500 via-orange-500 to-yellow-600 p-4 text-white shadow border border-amber-400/20 transition-all duration-300 hover:shadow-[0_8px_20px_rgba(245,158,11,0.25)]"
          >
            {/* Decorative background glow */}
            <div className="absolute top-0 right-0 -mr-6 -mt-6 w-20 h-20 bg-yellow-300/20 rounded-full blur-xl pointer-events-none" />

            <div className="mb-3 flex items-start justify-between gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/20 bg-amber-600/35 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-100">
                <Trophy className="h-3 w-3 text-amber-250" />
                Player of the Week
              </span>
              {featuredPlayers.week ? (
                <div className="flex min-w-0 items-center">
                  {renderAvatarGroup(featuredPlayers.week.name, "h-7 w-7 text-[9px] border-[1px]")}
                </div>
              ) : null}
            </div>

            {featuredPlayers.week ? (
              <div className="flex h-full flex-col justify-between">
                <div>

                  <div className="space-y-2.5 mt-3 border-t border-white/5 pt-2.5">
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-amber-100/90 font-medium">Weekly Performance:</span>
                      <span className="font-bold text-white bg-amber-600/20 px-1.5 py-0.2 rounded">
                        {featuredPlayers.week.wins}W - {featuredPlayers.week.losses}L
                      </span>
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] font-semibold mb-1">
                        <span className="text-amber-100/95">Win Rate</span>
                        <span className="text-white">{featuredPlayers.week.winRate}%</span>
                      </div>
                      <div className="w-full bg-white/20 rounded-full h-1.5 overflow-hidden shadow-inner">
                        <motion.div 
                          initial={{ width: 0 }} 
                          animate={{ width: `${featuredPlayers.week.winRate}%` }} 
                          transition={{ duration: 0.8, ease: "easeOut", delay: 0.2 }}
                          className="bg-white h-full rounded-full" 
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-[10px] text-amber-200/90 border-t border-white/5 pt-2">
                  <span className="flex items-center gap-1 font-medium">
                    <Sparkles className="h-3 w-3" />
                    Weekly top stats
                  </span>
                </div>
              </div>
            ) : (
              <div className="py-6 text-center text-amber-100/60 flex flex-col items-center justify-center">
                <Sparkles className="h-6 w-6 mb-1.5 stroke-[1.5] text-amber-200/40" />
                <p className="text-xs">No weekly results yet.</p>
              </div>
            )}
          </motion.div>

          {/* Card 2: Match of the Day */}
          <motion.div
            variants={cardVariants}
            whileHover={{ y: -4, transition: { duration: 0.2 } }}
            className="relative overflow-hidden rounded-xl bg-gradient-to-br from-cyan-600 via-sky-700 to-blue-800 p-4 text-white shadow border border-cyan-400/20 transition-all duration-300 hover:shadow-[0_8px_20px_rgba(2,132,199,0.25)]"
          >
            <div className="absolute top-0 right-0 -mr-6 -mt-6 w-20 h-20 bg-cyan-400/15 rounded-full blur-xl pointer-events-none" />

            <div className="mb-3 flex items-start justify-between gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/20 bg-cyan-600/35 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-100">
                <Activity className="h-3 w-3 text-cyan-200" />
                Match of the Day
              </span>
              {featuredPlayers.match ? (
                <div className="flex min-w-0 items-center">
                  {renderAvatarGroup(featuredPlayers.match.winner, "h-7 w-7 text-[9px] border-[1px]")}
                </div>
              ) : null}
            </div>

            {featuredPlayers.match ? (
              <div className="flex h-full flex-col justify-between">
                <div className="mt-3 space-y-2 border-t border-white/5 pt-2.5">
                  <div className="flex items-center justify-between text-[11px] text-cyan-100">
                    <span className="font-semibold text-white/90">Latest Result</span>
                    <span className="rounded bg-white/10 px-1.5 py-0.5 font-semibold text-white">
                      {featuredPlayers.match.score}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-cyan-100">
                    <span className="font-semibold text-white/90">Opponent:</span>
                    <span className="truncate">{featuredPlayers.match.opponent}</span>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-[10px] text-cyan-200/90 border-t border-white/5 pt-2">
                  <span className="flex items-center gap-1 font-medium">
                    <Clock className="h-3 w-3" />
                    {featuredPlayers.match.date}
                  </span>
                  {featuredPlayers.match.venue && (
                    <span className="truncate max-w-[120px] flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {featuredPlayers.match.venue}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="py-6 text-center text-cyan-100/60 flex flex-col items-center justify-center">
                <Activity className="h-6 w-6 mb-1.5 stroke-[1.5] text-cyan-200/40" />
                <p className="text-xs">No match results yet.</p>
              </div>
            )}
          </motion.div>

          {/* Card 3: Player of the Month */}
          <motion.div
            variants={cardVariants}
            whileHover={{ y: -4, transition: { duration: 0.2 } }}
            className="relative overflow-hidden rounded-xl bg-gradient-to-br from-emerald-600 via-teal-700 to-emerald-800 p-4 text-white shadow border border-emerald-400/20 transition-all duration-300 hover:shadow-[0_8px_20px_rgba(16,185,129,0.25)]"
          >
            {/* Decorative background glow */}
            <div className="absolute top-0 right-0 -mr-6 -mt-6 w-20 h-20 bg-emerald-400/15 rounded-full blur-xl pointer-events-none" />

            <div className="mb-3 flex items-start justify-between gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/20 bg-emerald-600/35 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-100">
                <CalendarDays className="h-3 w-3 text-emerald-205" />
                Player of the Month
              </span>
              {featuredPlayers.month ? (
                <div className="flex min-w-0 items-center">
                  {renderAvatarGroup(featuredPlayers.month.name, "h-7 w-7 text-[9px] border-[1px]")}
                </div>
              ) : null}
            </div>

            {featuredPlayers.month ? (
              <div className="flex h-full flex-col justify-between">
                <div>

                  <div className="space-y-2.5 mt-3 border-t border-white/5 pt-2.5">
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-emerald-100/90 font-medium">Monthly Performance:</span>
                      <span className="font-bold text-white bg-emerald-600/20 px-1.5 py-0.2 rounded">
                        {featuredPlayers.month.wins}W - {featuredPlayers.month.losses}L
                      </span>
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] font-semibold mb-1">
                        <span className="text-emerald-100/95">Win Rate</span>
                        <span className="text-white">{featuredPlayers.month.winRate}%</span>
                      </div>
                      <div className="w-full bg-white/20 rounded-full h-1.5 overflow-hidden shadow-inner">
                        <motion.div 
                          initial={{ width: 0 }} 
                          animate={{ width: `${featuredPlayers.month.winRate}%` }} 
                          transition={{ duration: 0.8, ease: "easeOut", delay: 0.2 }}
                          className="bg-white h-full rounded-full" 
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between text-[10px] text-emerald-200/90 border-t border-white/5 pt-2">
                  <span className="flex items-center gap-1 font-medium">
                    <Award className="h-3 w-3" />
                    Monthly Leader
                  </span>
                </div>
              </div>
            ) : (
              <div className="py-6 text-center text-emerald-100/60 flex flex-col items-center justify-center">
                <CalendarDays className="h-6 w-6 mb-1.5 stroke-[1.5] text-emerald-200/40" />
                <p className="text-xs">No monthly results yet.</p>
              </div>
            )}
          </motion.div>
        </motion.div>
      </div>

    </div>
  );
};

export default Home;

