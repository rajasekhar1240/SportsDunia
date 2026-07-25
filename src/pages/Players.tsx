import React, { useEffect, useState } from 'react';
import { Plus, Edit, Trash2, Users, X, Check, Camera } from 'lucide-react';
import { saveSharedAppData, subscribeToSharedAppData, type SharedMatch, type SharedPlayer } from '@/lib/sharedData';

interface Player {
  id: string;
  name: string;
  rating: number;
  wins: number;
  losses: number;
  photoURL?: string;
  status?: 'active' | 'inactive';
}

interface Match {
  player1: string;
  player2: string;
  winner?: string;
  status?: 'in-progress' | 'completed';
  date?: string;
}

interface FormData {
  name: string;
  picture?: string; // data URL
  status?: 'active' | 'inactive';
}

export const Players: React.FC = () => {
  const [players, setPlayers] = useState<Player[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    name: '',
    picture: undefined,
    status: 'active',
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const cameraInputRef = React.useRef<HTMLInputElement | null>(null);
  const galleryInputRef = React.useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setIsLoading(true);
    const unsubscribe = subscribeToSharedAppData((data) => {
      setPlayers(data.players as Player[]);
      setMatches(data.matches as Match[]);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [refreshKey]);

  const filteredPlayers = players
    .map((player) => {
      let wins = 0;
      let losses = 0;
      const recentResults: Array<'W' | 'L'> = [];

      matches.forEach((match) => {
        if (match.status !== 'completed' || !match.winner) return;

        const teamA = match.player1;
        const teamB = match.player2;
        const winner = match.winner;

        const playerInTeamA = teamA.split(' & ').map((name) => name.trim()).includes(player.name);
        const playerInTeamB = teamB.split(' & ').map((name) => name.trim()).includes(player.name);

        if (!playerInTeamA && !playerInTeamB) return;

        if (winner === teamA) {
          if (playerInTeamA) {
            wins += 1;
            recentResults.push('W');
          }
          if (playerInTeamB) {
            losses += 1;
            recentResults.push('L');
          }
        } else if (winner === teamB) {
          if (playerInTeamB) {
            wins += 1;
            recentResults.push('W');
          }
          if (playerInTeamA) {
            losses += 1;
            recentResults.push('L');
          }
        }
      });

      return { ...player, wins, losses, recentResults: recentResults.slice(-5) };
    });

  const updatePlayerNameInMatches = (currentMatches: Match[], oldName: string, newName: string): Match[] => {
    if (!oldName || !newName || oldName === newName) return currentMatches;

    return currentMatches.map((match) => {
      const updateTeamName = (value?: string) => {
        if (!value) return value;
        const names = value.split(' & ').map((name) => name.trim()).filter(Boolean);
        const updatedNames = names.map((name) => (name === oldName ? newName : name));
        return updatedNames.join(' & ');
      };

      return {
        ...match,
        player1: updateTeamName(match.player1),
        player2: updateTeamName(match.player2),
        winner: updateTeamName(match.winner),
      };
    });
  };

  const handleAddPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    setIsSaving(true);

    const trimmedName = formData.name.trim();
    if (trimmedName === '') {
      alert('Please enter player name');
      setIsSaving(false);
      return;
    }

    try {
      const latestPlayers = players;
      const latestMatches = matches;
      const photoURL = formData.picture;

      let updatedPlayers: Player[];
      let updatedMatches: Match[];

      if (editingId) {
        const currentPlayer = latestPlayers.find((p) => p.id === editingId);
        updatedMatches = currentPlayer && currentPlayer.name !== trimmedName
          ? updatePlayerNameInMatches(latestMatches, currentPlayer.name, trimmedName)
          : latestMatches;

        updatedPlayers = latestPlayers.map((p) =>
          p.id === editingId
            ? { ...p, name: trimmedName, photoURL, status: formData.status ?? 'active' }
            : p
        );
      } else {
        const newPlayer: Player = {
          id: Date.now().toString(),
          name: trimmedName,
          rating: 1600,
          wins: 0,
          losses: 0,
          photoURL,
          status: 'active',
        };

        updatedPlayers = [...latestPlayers, newPlayer];
        updatedMatches = latestMatches;
      }

      setPlayers(updatedPlayers);
      setEditingId(null);
      setFormData({ name: '', picture: undefined, status: 'active' });
      setIsModalOpen(false);

      void saveSharedAppData({ players: updatedPlayers as SharedPlayer[], matches: updatedMatches as SharedMatch[] })
        .then((saved) => {
          setPlayers(saved.players as Player[]);
          setMatches(saved.matches as Match[]);
          setRefreshKey((prev) => prev + 1);
        })
        .catch((error) => {
          console.error('Failed to save player', error);
          const message = error instanceof Error ? error.message : 'Unknown error';
          alert(`Unable to save player. Details: ${message}`);
          setPlayers(latestPlayers);
          setMatches(latestMatches);
          setEditingId(editingId);
          setFormData({ name: trimmedName, picture: photoURL, status: formData.status ?? 'active' });
          setIsModalOpen(true);
        });
    } catch (error) {
      console.error('Failed to save player', error);
      const message = error instanceof Error ? error.message : 'Unknown error';
      alert(`Unable to save player. Details: ${message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    try {
      const reader = new FileReader();
      const dataUrl = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error('Unable to read file'));
        reader.readAsDataURL(file);
      });

      setFormData((prev) => ({ ...prev, picture: dataUrl }));
    } catch (error) {
      console.warn('Unable to read selected photo', error);
    }
  };

  const handleDeletePlayer = async (id: string) => {
    if (!confirm('Delete this player?')) return;

    try {
      const latestMatches = matches;
      const updated = players.filter((p) => p.id !== id);
      setPlayers(updated);
      const saved = await saveSharedAppData(
        { players: updated as SharedPlayer[], matches: latestMatches as SharedMatch[] },
        { deletedPlayerIds: [id] }
      );
      setPlayers(saved.players as Player[]);
      setMatches(saved.matches as Match[]);
      setRefreshKey((prev) => prev + 1);
    } catch (error) {
      console.error('Failed to delete player', error);
      const message = error instanceof Error ? error.message : 'Unknown error';
      alert(`Unable to delete player. Details: ${message}`);
    }
  };

  const cardAccentClasses = [
    'border-violet-200 bg-gradient-to-br from-violet-50 via-white to-fuchsia-100 shadow-[0_10px_30px_-12px_rgba(139,92,246,0.35)]',
    'border-sky-200 bg-gradient-to-br from-sky-50 via-white to-cyan-100 shadow-[0_10px_30px_-12px_rgba(14,165,233,0.3)]',
    'border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-lime-100 shadow-[0_10px_30px_-12px_rgba(16,185,129,0.3)]',
    'border-amber-200 bg-gradient-to-br from-amber-50 via-white to-yellow-100 shadow-[0_10px_30px_-12px_rgba(245,158,11,0.28)]',
    'border-rose-200 bg-gradient-to-br from-rose-50 via-white to-pink-100 shadow-[0_10px_30px_-12px_rgba(244,63,94,0.28)]',
    'border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-blue-100 shadow-[0_10px_30px_-12px_rgba(99,102,241,0.3)]',
    'border-cyan-200 bg-gradient-to-br from-cyan-50 via-white to-sky-100 shadow-[0_10px_30px_-12px_rgba(6,182,212,0.28)]',
    'border-fuchsia-200 bg-gradient-to-br from-fuchsia-50 via-white to-purple-100 shadow-[0_10px_30px_-12px_rgba(217,70,239,0.28)]',
  ];

  return (
    <div className="p-4 pb-24 md:ml-64 md:pb-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div />
        <button
          onClick={() => {
            setEditingId(null);
            setFormData({ name: '', picture: undefined, status: 'active' });
            setIsSaving(false);
            setIsModalOpen(true);
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
        >
          <Plus className="w-5 h-5" />
          Add Player
        </button>
      </div>

      {/* Search */}

      {isLoading ? (
        <div className="flex min-h-[240px] items-center justify-center rounded-xl border border-gray-200 bg-white">
          <div className="flex flex-col items-center gap-3 text-gray-500">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
            <span className="text-sm font-medium">Loading players...</span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredPlayers.map((player, index) => {
          const accentClass = cardAccentClasses[index % cardAccentClasses.length];
          return (
            <div
              key={player.id}
              className={`rounded-2xl border ${accentClass} p-6 ring-1 ring-slate-100 transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_12px_40px_rgba(15,23,42,0.12)]`}
            >
            <div className="mb-4 flex items-start justify-between">
              <div className="flex items-center gap-4">
                {player.photoURL ? (
                  <img src={player.photoURL} alt={player.name} className="h-14 w-14 rounded-full border-2 border-blue-200 object-cover shadow-sm" />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-slate-200 bg-gradient-to-br from-slate-50 to-blue-50 shadow-sm">
                    <Users className="h-6 w-6 text-gray-400" />
                  </div>
                )}
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">{player.name}</h3>
                  <div className="mt-1 flex gap-1">
                    {(player.recentResults ?? []).length > 0 ? (
                      (player.recentResults ?? []).map((result, index) => (
                        <span
                          key={`${player.id}-${result}-${index}`}
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${result === 'W' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}
                        >
                          {result}
                        </span>
                      ))
                    ) : (
                      <span className="text-sm text-gray-400">No recent games</span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setEditingId(player.id);
                    setFormData({ name: player.name, picture: player.photoURL, status: player.status ?? 'active' });
                    setIsSaving(false);
                    setIsModalOpen(true);
                  }}
                  className="rounded-lg border border-gray-200 p-2 transition-colors hover:bg-gray-100"
                >
                  <Edit className="h-5 w-5 text-gray-600" />
                </button>
                <button
                  onClick={() => handleDeletePlayer(player.id)}
                  className="rounded-lg border border-red-100 p-2 transition-colors hover:bg-red-50"
                >
                  <Trash2 className="h-5 w-5 text-red-600" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-green-50 p-2.5 shadow-sm">
                <p className="text-lg font-bold text-emerald-700">{player.wins}</p>
                <p className="text-[11px] font-medium text-emerald-700/80">Wins</p>
              </div>
              <div className="rounded-xl border border-rose-200 bg-gradient-to-br from-rose-50 to-red-50 p-2.5 shadow-sm">
                <p className="text-lg font-bold text-rose-700">{player.losses}</p>
                <p className="text-[11px] font-medium text-rose-700/80">Losses</p>
              </div>
            </div>
            </div>
          );
        })}
        </div>
      )}

      {!isLoading && filteredPlayers.length === 0 && (
        <div className="text-center py-12">
          <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600 mb-4">No players found</p>
          <button
            onClick={() => setIsModalOpen(true)}
            className="text-blue-600 hover:text-blue-700 font-semibold"
          >
            Add your first player →
          </button>
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-xl font-bold text-gray-900">{editingId ? 'Edit Player' : 'Add Player'}</h2>
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  setEditingId(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleAddPlayer} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Player Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="Enter player name"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
                  required
                  disabled={isSaving}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Photo (optional)</label>
                <div className="space-y-2">
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => {
                        if (galleryInputRef.current) {
                          galleryInputRef.current.value = '';
                          galleryInputRef.current.click();
                        }
                      }}
                      className="flex w-full cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-gray-50 px-3 py-4 text-center transition hover:border-gray-400 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-60"
                      disabled={isSaving}
                    >
                      <Users className="mb-1 h-5 w-5 text-gray-600" />
                      <span className="text-sm font-medium text-gray-700">Browse gallery</span>
                    </button>
                    <input
                      ref={galleryInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </div>
                  {formData.picture && (
                    <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-3">
                      <img src={formData.picture} alt="preview" className="h-20 w-20 rounded-lg object-cover" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-700">Photo selected</p>
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, picture: undefined })}
                          className="mt-1 text-sm text-red-600"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {editingId && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                  <div className="flex items-center gap-3">
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        className="sr-only peer"
                        checked={formData.status === 'active'}
                        onChange={(e) => setFormData({ ...formData, status: e.target.checked ? 'active' : 'inactive' })}
                      />
                      <div className="w-12 h-7 bg-gray-200 peer-checked:bg-blue-600 rounded-full peer-focus:ring-2 peer-focus:ring-blue-300 transition-colors"></div>
                      <span className={`absolute left-1 top-0.5 w-6 h-6 bg-white rounded-full shadow transform transition-transform ${formData.status === 'active' ? 'translate-x-5' : 'translate-x-0'}`}></span>
                    </label>
                    <span className="text-sm text-gray-700 flex items-center gap-2">
                      {formData.status === 'active' ? (
                        <Check className="w-4 h-4 text-green-600" />
                      ) : (
                        <X className="w-4 h-4 text-red-600" />
                      )}
                      {formData.status === 'active' ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setEditingId(null);
                    setFormData({ name: '', picture: undefined, status: 'active' });
                    setIsSaving(false);
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={isSaving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className={`flex-1 px-4 py-2 rounded-lg transition-colors ${isSaving ? 'cursor-not-allowed bg-blue-400' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}
                >
                  {isSaving ? 'Saving...' : editingId ? 'Save Changes' : 'Add Player'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Players;
