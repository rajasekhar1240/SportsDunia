import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Users, Activity, BarChart3, Trophy, User, LogOut } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export const Sidebar: React.FC = () => {
  const { user, signOut } = useAuth();
  const [isOpen, setIsOpen] = React.useState(false);

  const navItems = [
    { to: '/', icon: Home, label: 'Home' },
    { to: '/players', icon: Users, label: 'Players' },
    { to: '/matches', icon: Activity, label: 'Matches' },
    { to: '/analytics', icon: BarChart3, label: 'Analytics' },
    { to: '/leaderboard', icon: Trophy, label: 'Leaderboard' },
  ];

  const handleSignOut = async () => {
    await signOut();
  };

  return (
    <>
      {/* Sidebar */}
      <div className={`fixed left-0 top-0 h-screen w-64 bg-gray-900 text-white hidden md:flex flex-col z-50 transition-transform duration-300 ${
        isOpen ? 'translate-x-0' : ''
      }`}>
        <div className="p-6 border-b border-gray-700">
          <h1 className="text-2xl font-black tracking-wide">
            <span className="bg-gradient-to-r from-cyan-400 via-blue-500 to-fuchsia-500 bg-clip-text text-transparent drop-shadow-[0_1px_2px_rgba(255,255,255,0.25)]">
              SportsDunia
            </span>
          </h1>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : 'text-gray-300 hover:bg-gray-800'
                  }`
                }
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-700">
          <div className="flex items-center gap-3 mb-4 pb-4 border-b border-gray-700">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'User'}
                className="w-10 h-10 rounded-full"
              />
            ) : (
              <User className="w-10 h-10 bg-gray-700 p-2 rounded-full" />
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">{user?.displayName || 'User'}</p>
              <p className="text-xs text-gray-400 truncate capitalize">{user?.role}</p>
            </div>
          </div>
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-2 px-4 py-2 rounded-lg text-gray-300 hover:bg-red-600 hover:text-white transition-colors"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium">Sign Out</span>
          </button>
        </div>
      </div>

    </>
  );
};

export default Sidebar;
