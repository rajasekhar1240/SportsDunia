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
import { useNavigate } from 'react-router-dom';
import { loadSharedAppData, type SharedMatch, type SharedPlayer } from '@/lib/sharedData';
import { motion } from 'framer-motion';

const splitTeam = (team: string) => team.split(' & ').map((name) => name.trim()).filter(Boolean);

export const Home: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [matches, setMatches] = useState<SharedMatch[]>([]);
  const [players, setPlayers] = useState<SharedPlayer[]>([]);

  useEffect(() => {
    const syncData = async () => {
      const data = await loadSharedAppData();
      setMatches(data.matches as SharedMatch[]);
      setPlayers(data.players || []);
    };

    void syncData();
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

      latestMatchInfo = {
        id: lm.id,
        winner: lm.winner || '',
        opponent,
        score: lm.score || 'No score',
        date: lm.date,
        venue: lm.venue || '',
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

  const cards = [
    {
      icon: Users,
      label: 'Players',
      path: '/players',
      color: 'from-blue-500 to-blue-600',
    },
    {
      icon: Activity,
      label: 'Matches',
      path: '/matches',
      color: 'from-purple-500 to-purple-600',
    },
    {
      icon: BarChart3,
      label: 'Analytics',
      path: '/analytics',
      color: 'from-green-500 to-green-600',
    },
    {
      icon: Trophy,
      label: 'Leaderboard',
      path: '/leaderboard',
      color: 'from-yellow-500 to-yellow-600',
    },
  ];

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
      <div className="mb-4">
        <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">
          Hello{user?.displayName ? `, ${user.displayName.split(' ')[0]}` : ''}!
        </h1>
      </div>

      {/* Featured Performers Section */}
      <div className="w-full h-3/4">
        {/* Featured Performers Header */}
        <div className="mb-3 flex items-center gap-1.5">
          <Crown className="h-5 w-5 text-amber-500 animate-pulse" />
          <h2 className="text-lg font-bold text-gray-900 tracking-tight">Featured Performers</h2>
        </div>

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
            
            <div className="flex justify-between items-start mb-3">
              <span className="inline-flex items-center gap-1 bg-indigo-500/20 border border-indigo-400/20 text-indigo-200 text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                <Zap className="h-3 w-3 text-indigo-400" />
                Player of the Match
              </span>
            </div>

            {featuredPlayers.match ? (
              <div className="flex flex-col h-full justify-between">
                <div>
                  <div className="flex items-center gap-3 mb-3">
                    {renderAvatarGroup(featuredPlayers.match.winner, "w-10 h-10 text-xs border-[1.5px]")}
                    <div className="flex flex-col gap-0.5 justify-center">
                      {splitTeam(featuredPlayers.match.winner).map((name, idx) => {
                        const pDetails = getPlayerDetails(name)[0];
                        return (
                          <div key={idx} className="flex items-center gap-1.5">
                            <span className="text-sm font-extrabold text-white leading-tight tracking-tight">{name}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5 mt-3 border-t border-white/5 pt-2.5">
                    <div className="flex items-center gap-1.5 text-[11px] text-indigo-200">
                      <span className="font-semibold text-white/90">Opponent:</span> {featuredPlayers.match.opponent}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-indigo-200">
                      <span className="font-semibold text-white/90">Score:</span> 
                      <span className="bg-white/10 px-1.5 py-0.2 rounded text-white font-mono font-bold text-xs">
                        {featuredPlayers.match.score}
                      </span>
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

            <div className="flex justify-between items-start mb-3">
              <span className="inline-flex items-center gap-1 bg-amber-600/35 border border-amber-400/20 text-amber-100 text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                <Trophy className="h-3 w-3 text-amber-250" />
                Player of the Week
              </span>
            </div>

            {featuredPlayers.week ? (
              <div className="flex flex-col h-full justify-between">
                <div>
                  <div className="flex items-center gap-3 mb-3">
                    {renderAvatarGroup(featuredPlayers.week.name, "w-10 h-10 text-xs border-[1.5px]")}
                    <div className="flex flex-col gap-0.5 justify-center">
                      {splitTeam(featuredPlayers.week.name).map((name, idx) => {
                        const pDetails = getPlayerDetails(name)[0];
                        return (
                          <div key={idx} className="flex items-center gap-1.5">
                            <span className="text-sm font-extrabold text-white leading-tight tracking-tight">{name}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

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

          {/* Card 3: Player of the Month */}
          <motion.div
            variants={cardVariants}
            whileHover={{ y: -4, transition: { duration: 0.2 } }}
            className="relative overflow-hidden rounded-xl bg-gradient-to-br from-emerald-600 via-teal-700 to-emerald-800 p-4 text-white shadow border border-emerald-400/20 transition-all duration-300 hover:shadow-[0_8px_20px_rgba(16,185,129,0.25)]"
          >
            {/* Decorative background glow */}
            <div className="absolute top-0 right-0 -mr-6 -mt-6 w-20 h-20 bg-emerald-400/15 rounded-full blur-xl pointer-events-none" />

            <div className="flex justify-between items-start mb-3">
              <span className="inline-flex items-center gap-1 bg-emerald-600/35 border border-emerald-400/20 text-emerald-100 text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                <CalendarDays className="h-3 w-3 text-emerald-205" />
                Player of the Month
              </span>
            </div>

            {featuredPlayers.month ? (
              <div className="flex flex-col h-full justify-between">
                <div>
                  <div className="flex items-center gap-3 mb-3">
                    {renderAvatarGroup(featuredPlayers.month.name, "w-10 h-10 text-xs border-[1.5px]")}
                    <div className="flex flex-col gap-0.5 justify-center">
                      {splitTeam(featuredPlayers.month.name).map((name, idx) => {
                        const pDetails = getPlayerDetails(name)[0];
                        return (
                          <div key={idx} className="flex items-center gap-1.5">
                            <span className="text-sm font-extrabold text-white leading-tight tracking-tight">{name}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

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

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 transition-all duration-300 hover:shadow-md">
          <div className="text-3xl font-extrabold text-blue-600 mb-1">{dynamicStats.totalPlayers}</div>
          <div className="text-gray-500 font-medium text-xs uppercase tracking-wider">Total Players</div>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 transition-all duration-300 hover:shadow-md">
          <div className="text-3xl font-extrabold text-purple-600 mb-1">{dynamicStats.totalMatches}</div>
          <div className="text-gray-500 font-medium text-xs uppercase tracking-wider">Matches Played</div>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 transition-all duration-300 hover:shadow-md">
          <div className="text-3xl font-extrabold text-green-600 mb-1">{dynamicStats.matchesThisWeek}</div>
          <div className="text-gray-500 font-medium text-xs uppercase tracking-wider">Matches This Week</div>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 transition-all duration-300 hover:shadow-md">
          <div className="text-3xl font-extrabold text-yellow-600 mb-1">{dynamicStats.activePercentage}</div>
          <div className="text-gray-500 font-medium text-xs uppercase tracking-wider">Active Players</div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mb-8">
        <h2 className="text-xl font-bold text-gray-900 mb-4 tracking-tight">Quick Actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.path}
                onClick={() => navigate(card.path)}
                className={`bg-gradient-to-br ${card.color} rounded-xl p-6 text-white shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 flex flex-col items-center text-center`}
              >
                <Icon className="w-8 h-8 mb-2 opacity-90" />
                <div className="font-semibold text-sm">{card.label}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Home;

