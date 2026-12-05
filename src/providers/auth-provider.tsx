import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { onSnapshot } from 'firebase/firestore';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { auth } from '@/lib/firebase';
import type { UserProfile } from '@/lib/types';
import { createProfile, userRef } from '@/lib/users';

type AuthState = {
  initialising: boolean;
  user: User | null;
  profile: UserProfile | null;
  emailVerified: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  refreshUser: () => Promise<boolean>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [emailVerified, setEmailVerified] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [profileState, setProfileState] = useState<{ uid: string; profile: UserProfile | null } | null>(null);

  useEffect(
    () =>
      onAuthStateChanged(auth, (next) => {
        setUser(next);
        setEmailVerified(next?.emailVerified ?? false);
        setAuthReady(true);
      }),
    [],
  );

  const uid = user?.uid;
  useEffect(() => {
    if (!uid) return;
    return onSnapshot(
      userRef(uid),
      (snap) => setProfileState({ uid, profile: snap.exists() ? (snap.data() as UserProfile) : null }),
      () => setProfileState({ uid, profile: null }),
    );
  }, [uid]);

  // Ignore a profile left over from a previous account until the new snapshot arrives
  const profileReady = !uid || profileState?.uid === uid;
  const profile = uid && profileState?.uid === uid ? profileState.profile : null;

  const signIn = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(cred.user, { displayName: name.trim() });
    await createProfile(cred.user.uid, name.trim());
    await sendEmailVerification(cred.user);
  }, []);

  const signOut = useCallback(() => firebaseSignOut(auth), []);

  const resetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const resendVerification = useCallback(async () => {
    if (auth.currentUser) await sendEmailVerification(auth.currentUser);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    // Force a new ID token so security rules see email_verified = true
    await auth.currentUser.getIdToken(true);
    setEmailVerified(auth.currentUser.emailVerified);
    return auth.currentUser.emailVerified;
  }, []);

  const value = useMemo<AuthState>(
    () => ({
      initialising: !authReady || !profileReady,
      user,
      profile,
      emailVerified,
      signIn,
      signUp,
      signOut,
      resetPassword,
      resendVerification,
      refreshUser,
    }),
    [authReady, profileReady, user, profile, emailVerified, signIn, signUp, signOut, resetPassword, resendVerification, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

/** For screens that are only reachable once signed in and verified. */
export function useSession() {
  const { user, profile } = useAuth();
  if (!user || !profile) throw new Error('useSession used before sign-in completed');
  return { user, profile };
}
