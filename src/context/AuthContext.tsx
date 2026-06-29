import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User as FirebaseUser, onAuthStateChanged, signOut as firebaseSignOut } from 'firebase/auth';
import { auth, db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import type { User } from '@/types';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: string | null;
  signOut: () => Promise<void>;
  hasAccess: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasAccess, setHasAccess] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
      setLoading(true);
      setError(null);

      if (firebaseUser && firebaseUser.email) {
        try {
          // DEVELOPMENT MODE: Allow any authenticated user
          // In production, enable the AllowedUsers check below
          
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName || undefined,
            photoURL: firebaseUser.photoURL || undefined,
            role: 'Player',
            status: 'active',
          });
          setHasAccess(true);

          // PRODUCTION MODE: Uncomment the code below to enable AllowedUsers check
          /*
          const allowedUserRef = doc(db, 'AllowedUsers', firebaseUser.email);
          const allowedUserDoc = await getDoc(allowedUserRef);

          if (allowedUserDoc.exists()) {
            const userData = allowedUserDoc.data();
            if (userData.status === 'active') {
              setUser({
                uid: firebaseUser.uid,
                email: firebaseUser.email,
                displayName: firebaseUser.displayName || undefined,
                photoURL: firebaseUser.photoURL || undefined,
                role: userData.role,
                status: userData.status,
              });
              setHasAccess(true);
            } else {
              setError('Your account is not active. Please contact the administrator.');
              setHasAccess(false);
              await firebaseSignOut(auth);
            }
          } else {
            setError('Access Denied. Your email is not authorized to access this application.');
            setHasAccess(false);
            await firebaseSignOut(auth);
          }
          */
        } catch (err) {
          console.error('Auth error:', err);
          // Allow access on error for development
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName || undefined,
            photoURL: firebaseUser.photoURL || undefined,
            role: 'Player',
            status: 'active',
          });
          setHasAccess(true);
        }
      } else {
        setUser(null);
        setHasAccess(false);
      }

      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleSignOut = async () => {
    try {
      await firebaseSignOut(auth);
      setUser(null);
      setHasAccess(false);
    } catch (err) {
      console.error('Sign out error:', err);
      setError('Failed to sign out');
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, error, signOut: handleSignOut, hasAccess }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
