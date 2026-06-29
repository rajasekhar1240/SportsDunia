export type UserRole = 'Admin' | 'Organizer' | 'Player';
export type UserStatus = 'active' | 'inactive' | 'suspended';

export interface AllowedUser {
  email: string;
  role: UserRole;
  status: UserStatus;
  createdAt?: Date;
}

export interface User {
  uid: string;
  email: string;
  displayName?: string;
  photoURL?: string;
  role: UserRole;
  status: UserStatus;
}

export interface Player {
  id: string;
  userId: string;
  name: string;
  email: string;
  phone?: string;
  rating: number;
  wins: number;
  losses: number;
  photoURL?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Match {
  id: string;
  player1Id: string;
  player2Id: string;
  player1Name: string;
  player2Name: string;
  winner?: string;
  score?: string;
  date: Date;
  venue?: string;
  status: 'scheduled' | 'ongoing' | 'in-progress' | 'completed' | 'cancelled';
  createdAt: Date;
  updatedAt: Date;
}
