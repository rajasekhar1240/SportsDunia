import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { Sidebar } from '@/components/Sidebar';
import { BottomNavigation } from '@/components/BottomNavigation';
import { PwaInstallPrompt } from '@/components/PwaInstallPrompt';
import { AuthLoading, AccessDenied } from '@/pages/AccessDenied';
import Login from '@/pages/Login';
import Home from '@/pages/Home';
import Players from '@/pages/Players';
import Matches from '@/pages/Matches';
import Analytics from '@/pages/Analytics';
import Leaderboard from '@/pages/Leaderboard';
import Profile from '@/pages/Profile';
import './App.css';

const ProtectedRoute: React.FC<{ element: React.ReactElement }> = ({ element }) => {
  const { loading, hasAccess, error } = useAuth();

  if (loading) {
    return <AuthLoading />;
  }

  if (!hasAccess) {
    return <AccessDenied />;
  }

  return element;
};

const AppContent: React.FC = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return <AuthLoading />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {user ? (
        <>
          <Sidebar />
          <BottomNavigation />
          <PwaInstallPrompt />
          <Routes>
            <Route path="/" element={<ProtectedRoute element={<Home />} />} />
            <Route path="/players" element={<ProtectedRoute element={<Players />} />} />
            <Route path="/matches" element={<ProtectedRoute element={<Matches />} />} />
            <Route path="/analytics" element={<ProtectedRoute element={<Analytics />} />} />
            <Route path="/leaderboard" element={<ProtectedRoute element={<Leaderboard />} />} />
            <Route path="/profile" element={<ProtectedRoute element={<Profile />} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </>
      ) : (
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      )}
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
