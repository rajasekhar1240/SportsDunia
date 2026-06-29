import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyCuu6Wgk6ylKzlgg_By3WnM1CmKyvxwTOI",
  authDomain: "sportsdunia-c5b80.firebaseapp.com",
  projectId: "sportsdunia-c5b80",
  storageBucket: "sportsdunia-c5b80.firebasestorage.app",
  messagingSenderId: "455718873632",
  appId: "1:455718873632:web:dc0f595f8765070914aa45",
  measurementId: "G-YC9RJGG2XE"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;
