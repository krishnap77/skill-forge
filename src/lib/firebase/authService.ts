import {
  signInWithPopup,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  User,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from './config';
import { UserProfile } from '@/types/auth';

const googleProvider = new GoogleAuthProvider();

export const syncUserProfile = async (user: User): Promise<UserProfile> => {
  const userRef = doc(db, 'users', user.uid);
  const snapshot = await getDoc(userRef);

  if (snapshot.exists()) {
    return snapshot.data() as UserProfile;
  }

  const newProfile: UserProfile = {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL,
    createdAt: Date.now(),
  };

  await setDoc(userRef, newProfile);
  return newProfile;
};

export const signInWithGoogle = async (): Promise<UserProfile> => {
  const result = await signInWithPopup(auth, googleProvider);
  return syncUserProfile(result.user);
};

export const signInWithEmail = async (email: string, pass: string): Promise<UserProfile> => {
  const result = await signInWithEmailAndPassword(auth, email, pass);
  return syncUserProfile(result.user);
};

export const registerWithEmail = async (email: string, pass: string): Promise<UserProfile> => {
  const result = await createUserWithEmailAndPassword(auth, email, pass);
  return syncUserProfile(result.user);
};

export const signOutUser = async (): Promise<void> => {
  await firebaseSignOut(auth);
};