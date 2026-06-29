import React from 'react';
import { useAuth } from '@/context/AuthContext';
import { LogOut, User as UserIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const Profile: React.FC = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <div className="p-6 pb-24">
      <div className="bg-gradient-to-br from-blue-600 to-purple-600 rounded-2xl p-6 text-white mb-6">
        <div className="flex items-center gap-4 mb-4">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || 'User'}
              className="w-16 h-16 rounded-full border-4 border-white"
            />
          ) : (
            <UserIcon className="w-16 h-16 bg-white bg-opacity-20 p-3 rounded-full" />
          )}
          <div>
            <h1 className="text-2xl font-bold">{user?.displayName || 'User'}</h1>
            <p className="text-blue-100">{user?.email}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg p-6 mb-6 shadow">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Account Information</h2>
        <div className="space-y-3">
          <div>
            <p className="text-gray-600 text-sm">Role</p>
            <p className="text-gray-900 font-semibold capitalize">{user?.role}</p>
          </div>
          <div>
            <p className="text-gray-600 text-sm">Status</p>
            <p className="text-gray-900 font-semibold capitalize">
              <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                user?.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
              }`}>
                {user?.status}
              </span>
            </p>
          </div>
          <div>
            <p className="text-gray-600 text-sm">Email</p>
            <p className="text-gray-900 font-semibold">{user?.email}</p>
          </div>
        </div>
      </div>

      <button
        onClick={handleSignOut}
        className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
      >
        <LogOut className="w-5 h-5" />
        Sign Out
      </button>
    </div>
  );
};

export default Profile;
