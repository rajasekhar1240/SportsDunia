import React from 'react';
import { useAuth } from '@/context/AuthContext';
import { AlertCircle, Loader } from 'lucide-react';

export const AccessDenied: React.FC = () => {
  const { error } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-600 to-red-700 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full text-center">
        <AlertCircle className="w-16 h-16 text-red-600 mx-auto mb-4" />
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Access Denied</h1>
        <p className="text-gray-600 mb-6">
          {error || 'Your email is not authorized to access this application. Please contact the administrator.'}
        </p>
        <button
          onClick={() => window.location.href = '/'}
          className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors"
        >
          Back to Home
        </button>
      </div>
    </div>
  );
};

export const AuthLoading: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center">
      <div className="text-center">
        <Loader className="w-12 h-12 text-white animate-spin mx-auto mb-4" />
        <p className="text-white text-lg font-semibold">Verifying access...</p>
      </div>
    </div>
  );
};

export default AccessDenied;
