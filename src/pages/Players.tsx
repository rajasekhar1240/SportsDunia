import React, { useEffect, useState } from 'react';
import { Plus, Edit, Trash2, Users, X, Check, Camera } from 'lucide-react';
import { loadSharedAppData, saveSharedAppData, type SharedMatch, type SharedPlayer } from '@/lib/sharedData';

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

  useEffect(() => {
    const syncData = async () => {
      setIsLoading(true);
      const data = await loadSharedAppData();
      setPlayers(data.players as Player[]);
      setMatches(data.matches as Match[]);
      setIsLoading(false);
    };

    void syncData();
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

  const handleAddPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    const trimmedName = formData.name.trim();
    if (trimmedName === '') {
      alert('Please enter player name');
      return;
    }

    setIsSaving(true);

    try {
      const latestPlayers = players;
      const latestMatches = matches;
      const photoURL = formData.picture;

      if (editingId) {
        const updated = latestPlayers.map((p) =>
          p.id === editingId
            ? { ...p, name: trimmedName, photoURL, status: formData.status ?? 'active' }
            : p
        );
        setPlayers(updated);
        const saved = await saveSharedAppData({ players: updated as SharedPlayer[], matches: latestMatches as SharedMatch[] });
        setPlayers(saved.players as Player[]);
        setMatches(saved.matches as Match[]);
        setRefreshKey((prev) => prev + 1);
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

        const updated = [...latestPlayers, newPlayer];
        setPlayers(updated);
        const saved = await saveSharedAppData({ players: updated as SharedPlayer[], matches: latestMatches as SharedMatch[] });
        setPlayers(saved.players as Player[]);
        setMatches(saved.matches as Match[]);
        setRefreshKey((prev) => prev + 1);
      }

      setEditingId(null);
      setFormData({ name: '', picture: undefined, status: 'active' });
      setIsModalOpen(false);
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

  const handleDeletePlayer = (id: string) => {
    if (!confirm('Delete this player?')) return;
    const latestMatches = matches;
    setPlayers((prev) => {
      const updated = prev.filter((p) => p.id !== id);
      void saveSharedAppData({ players: updated as SharedPlayer[], matches: latestMatches as SharedMatch[] });
      return updated;
    });
  };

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
        {filteredPlayers.map((player) => (
          <div
            key={player.id}
            className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
          >
            <div className="mb-4 flex items-start justify-between">
              <div className="flex items-center gap-4">
                {player.photoURL ? (
                  <img src={player.photoURL} alt={player.name} className="h-14 w-14 rounded-full border-2 border-blue-100 object-cover" />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-gray-200 bg-gray-50">
                    <Users className="h-6 w-6 text-gray-400" />
                  </div>
                )}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{player.name}</h3>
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

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-green-100 bg-green-50 p-3">
                <p className="text-2xl font-bold text-green-600">{player.wins}</p>
                <p className="text-xs text-gray-600">Wins</p>
              </div>
              <div className="rounded-xl border border-red-100 bg-red-50 p-3">
                <p className="text-2xl font-bold text-red-600">{player.losses}</p>
                <p className="text-xs text-gray-600">Losses</p>
              </div>
            </div>
          </div>
        ))}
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
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Photo (optional)</label>
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-blue-300 bg-blue-50 px-3 py-4 text-center transition hover:border-blue-500 hover:bg-blue-100">
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handleFileChange}
                        className="sr-only"
                      />
                      <Camera className="mb-1 h-5 w-5 text-blue-600" />
                      <span className="text-sm font-medium text-blue-700">Take photo</span>
                    </label>
                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-gray-50 px-3 py-4 text-center transition hover:border-gray-400 hover:bg-gray-100">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="sr-only"
                      />
                      <Users className="mb-1 h-5 w-5 text-gray-600" />
                      <span className="text-sm font-medium text-gray-700">Browse gallery</span>
                    </label>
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
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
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
