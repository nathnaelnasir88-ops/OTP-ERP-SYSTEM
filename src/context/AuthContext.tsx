import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import {
  User,
  signInWithPopup,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../services/firebase';
import { UserProfile, UserRole, Department, ManagedUserAccount } from '../types';
import { initialCurrentUser, initialManagedAccounts } from '../services/mockData';
import {
  isPlainObject,
  isValidFirestoreDocId,
  readLocalStorageJSON,
  removeLocalStorageKey,
  sanitizeFirestoreData,
  writeLocalStorageJSON
} from '../utils/safeStorage';

interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  canSwitchRoles: boolean;
  loading: boolean;
  authError: string | null;
  clearAuthError: () => void;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (usernameOrEmail: string, pass: string) => Promise<void>;
  registerWithEmail: (
    email: string,
    pass: string,
    fullName: string,
    role: UserRole,
    department: Department
  ) => Promise<void>;
  logout: () => Promise<void>;
  loginAsDemoUser: (profile: Partial<UserProfile>) => void;
  updateUserRole: (role: UserRole) => void;
  updateUserProfile: (updates: Partial<UserProfile>) => Promise<void>;
  // Super Administrator Member Management
  managedAccounts: ManagedUserAccount[];
  addMemberByAdmin: (data: Omit<ManagedUserAccount, 'id' | 'createdAt'>) => Promise<ManagedUserAccount>;
  updateMemberByAdmin: (id: string, updates: Partial<ManagedUserAccount>) => Promise<void>;
  removeMemberByAdmin: (id: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const LOCAL_STORAGE_PROFILE_KEY = 'OTP_ERP_USER_PROFILE';
const LOCAL_STORAGE_MEMBERS_KEY = 'OTP_ERP_MANAGED_MEMBERS';
const LOCAL_STORAGE_IS_ADMIN_SESSION_KEY = 'OTP_ERP_SUPER_ADMIN_SESSION';

const BOOTSTRAP_ADMIN_EMAIL = 'nathnaelnasir88@gmail.com';

const isValidUserProfile = (v: unknown): v is UserProfile =>
  isPlainObject(v) && typeof v.id === 'string' && typeof v.fullName === 'string' && typeof v.role === 'string';

const resolveDefaultRoleForEmail = (email?: string | null): { role: UserRole; department: Department } => {
  if (email && email.trim().toLowerCase() === BOOTSTRAP_ADMIN_EMAIL) {
    return { role: 'Super Administrator', department: 'Management' };
  }
  return { role: 'Employee', department: 'Marketing' };
};

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(() =>
    readLocalStorageJSON<UserProfile>(LOCAL_STORAGE_PROFILE_KEY, initialCurrentUser, isValidUserProfile)
  );
  const [canSwitchRoles, setCanSwitchRoles] = useState<boolean>(() => {
    const savedProfile = readLocalStorageJSON<UserProfile>(
      LOCAL_STORAGE_PROFILE_KEY,
      initialCurrentUser,
      isValidUserProfile
    );
    const savedAdminFlag = readLocalStorageJSON<boolean>(
      LOCAL_STORAGE_IS_ADMIN_SESSION_KEY,
      savedProfile.role === 'Super Administrator'
    );
    return Boolean(savedAdminFlag || savedProfile.role === 'Super Administrator');
  });
  const [managedAccounts, setManagedAccounts] = useState<ManagedUserAccount[]>(() =>
    readLocalStorageJSON<ManagedUserAccount[]>(LOCAL_STORAGE_MEMBERS_KEY, initialManagedAccounts)
  );
  const [loading, setLoading] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const persistSessionProfile = (profile: UserProfile, isAdminSession?: boolean) => {
    setUserProfile(profile);
    writeLocalStorageJSON(LOCAL_STORAGE_PROFILE_KEY, profile);
    if (typeof isAdminSession === 'boolean') {
      setCanSwitchRoles(isAdminSession);
      writeLocalStorageJSON(LOCAL_STORAGE_IS_ADMIN_SESSION_KEY, isAdminSession);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          const snap = await getDoc(userDocRef);
          if (snap.exists()) {
            const existing = snap.data() as UserProfile;
            const isBootstrapAdmin =
              firebaseUser.email?.trim().toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;
            const resolvedProfile: UserProfile =
              isBootstrapAdmin && existing.role !== 'Super Administrator'
                ? { ...existing, role: 'Super Administrator', department: 'Management' }
                : existing;
            persistSessionProfile(resolvedProfile, resolvedProfile.role === 'Super Administrator');
          } else {
            const defaults = resolveDefaultRoleForEmail(firebaseUser.email);
            const newProfile: UserProfile = {
              id: firebaseUser.uid,
              email: firebaseUser.email || '',
              fullName: firebaseUser.displayName || 'OTP Team Member',
              role: defaults.role,
              department: defaults.department,
              avatarUrl:
                firebaseUser.photoURL ||
                'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
              status: 'Active',
              createdAt: new Date().toISOString()
            };
            try {
              await setDoc(userDocRef, sanitizeFirestoreData(newProfile));
            } catch (err) {
              console.warn('Could not write user profile to Firestore (using local):', err);
            }
            persistSessionProfile(newProfile, newProfile.role === 'Super Administrator');
          }
        } catch (err) {
          console.warn('Firestore fetch failed, using fallback profile:', err);
        }
      } else {
        const saved = readLocalStorageJSON<UserProfile | null>(
          LOCAL_STORAGE_PROFILE_KEY,
          null,
          (v): v is UserProfile | null => v === null || isValidUserProfile(v)
        );
        if (!saved) {
          persistSessionProfile(initialCurrentUser, initialCurrentUser.role === 'Super Administrator');
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const clearAuthError = () => setAuthError(null);

  // 1. Google Sign-In with popup (preserves existing Firestore role & bootstraps admin email)
  const loginWithGoogle = async () => {
    setLoading(true);
    setAuthError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const result = await signInWithPopup(auth, provider);
      const firebaseUser = result.user;
      const userDocRef = doc(db, 'users', firebaseUser.uid);

      let profile: UserProfile | null = null;
      try {
        const existingSnap = await getDoc(userDocRef);
        if (existingSnap.exists()) {
          const existing = existingSnap.data() as UserProfile;
          const isBootstrapAdmin =
            firebaseUser.email?.trim().toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;
          profile = {
            ...existing,
            email: firebaseUser.email || existing.email,
            fullName: existing.fullName || firebaseUser.displayName || 'Agency Member',
            avatarUrl: firebaseUser.photoURL || existing.avatarUrl,
            role: isBootstrapAdmin ? 'Super Administrator' : existing.role
          };
        }
      } catch {
        // Fall through to create profile below
      }

      if (!profile) {
        const defaults = resolveDefaultRoleForEmail(firebaseUser.email);
        profile = {
          id: firebaseUser.uid,
          email: firebaseUser.email || '',
          fullName: firebaseUser.displayName || 'Agency Member',
          role: defaults.role,
          department: defaults.department,
          avatarUrl:
            firebaseUser.photoURL ||
            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
          status: 'Active',
          createdAt: new Date().toISOString()
        };
      }

      try {
        await setDoc(userDocRef, sanitizeFirestoreData(profile), { merge: true });
      } catch (e) {
        console.warn('Firestore write warning:', e);
      }

      persistSessionProfile(profile, profile.role === 'Super Administrator');
    } catch (error: any) {
      console.error('Google Sign-In Error:', error);
      setAuthError(error.message || 'Failed to sign in with Google');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // 2. Email or Username & Password Login
  const loginWithEmail = async (identifier: string, pass: string) => {
    setLoading(true);
    setAuthError(null);
    const clean = identifier.trim().toLowerCase();

    try {
      // Check managed corporate roster first
      const matched = managedAccounts.find(
        (a) => a.username.toLowerCase() === clean || a.email.toLowerCase() === clean
      );

      if (matched) {
        if (matched.password === pass) {
          const profile: UserProfile = {
            id: matched.id,
            fullName: matched.fullName,
            username: matched.username,
            email: matched.email,
            role: matched.role,
            department: matched.department,
            position: matched.position,
            phone: matched.phone,
            avatarUrl:
              matched.avatarUrl ||
              'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
            status: matched.status === 'Active' ? 'Active' : 'Inactive',
            createdAt: matched.createdAt
          };
          persistSessionProfile(profile, profile.role === 'Super Administrator');
          setLoading(false);
          return;
        } else {
          throw new Error('Invalid corporate password. Please verify and try again.');
        }
      }

      // Try Firebase Auth if email format
      if (clean.includes('@')) {
        const result = await signInWithEmailAndPassword(auth, identifier, pass);
        const firebaseUser = result.user;

        try {
          const snap = await getDoc(doc(db, 'users', firebaseUser.uid));
          if (snap.exists()) {
            const profile = snap.data() as UserProfile;
            persistSessionProfile(profile, profile.role === 'Super Administrator');
          }
        } catch (e) {
          console.warn('Firestore fetch failed:', e);
        }
        return;
      }

      throw new Error(
        'Account not recognized. Please contact your Super Administrator to provision your username and password.'
      );
    } catch (error: any) {
      console.error('Login Error:', error);
      const msg = error.message || 'Invalid username or password';
      setAuthError(msg);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // 3. Email & Password Registration (Used internally by Super Admin or legacy flow)
  const registerWithEmail = async (
    email: string,
    pass: string,
    fullName: string,
    role: UserRole,
    department: Department
  ) => {
    setLoading(true);
    setAuthError(null);
    try {
      const result = await createUserWithEmailAndPassword(auth, email, pass);
      const firebaseUser = result.user;

      const profile: UserProfile = {
        id: firebaseUser.uid,
        email: firebaseUser.email || email,
        fullName: fullName || 'OTP Employee',
        role,
        department,
        avatarUrl:
          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        status: 'Active',
        createdAt: new Date().toISOString()
      };

      try {
        await setDoc(doc(db, 'users', firebaseUser.uid), sanitizeFirestoreData(profile));
      } catch (e) {
        console.warn('Firestore write warning:', e);
      }

      persistSessionProfile(profile, profile.role === 'Super Administrator');
    } catch (error: any) {
      console.error('Registration Error:', error);
      setAuthError(error.message || 'Registration failed');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  // 4. Logout
  const logout = async () => {
    setLoading(true);
    try {
      await signOut(auth);
    } catch (e) {
      console.warn('Firebase signout warning:', e);
    } finally {
      setUser(null);
      setUserProfile(null);
      setCanSwitchRoles(false);
      removeLocalStorageKey(LOCAL_STORAGE_PROFILE_KEY);
      removeLocalStorageKey(LOCAL_STORAGE_IS_ADMIN_SESSION_KEY);
      setLoading(false);
    }
  };

  // 5. 1-Click Demo Login with agency profiles
  const loginAsDemoUser = (custom: Partial<UserProfile>) => {
    const profile: UserProfile = {
      ...initialCurrentUser,
      ...custom
    };
    persistSessionProfile(profile, profile.role === 'Super Administrator');
  };

  // 6. Role Switcher for active session (Super Admin RBAC testing — keeps switch-back privilege)
  const updateUserRole = (role: UserRole) => {
    if (!userProfile) return;
    if (userProfile.role === 'Super Administrator') {
      setCanSwitchRoles(true);
      writeLocalStorageJSON(LOCAL_STORAGE_IS_ADMIN_SESSION_KEY, true);
    }
    const updated = { ...userProfile, role };
    setUserProfile(updated);
    writeLocalStorageJSON(LOCAL_STORAGE_PROFILE_KEY, updated);
  };

  // 7. Update User's Own Profile (Employees can edit own name, phone, bio, avatar)
  const updateUserProfile = async (updates: Partial<UserProfile>) => {
    if (!userProfile) return;
    const safeUpdates = { ...updates };
    // Non-super-admins cannot elevate their own role
    if (userProfile.role !== 'Super Administrator') {
      delete safeUpdates.role;
    }
    const updated: UserProfile = { ...userProfile, ...safeUpdates };
    setUserProfile(updated);
    writeLocalStorageJSON(LOCAL_STORAGE_PROFILE_KEY, updated);

    // Sync in managed accounts roster
    setManagedAccounts((prev) => {
      const next = prev.map((a) => (a.id === updated.id ? { ...a, ...safeUpdates } : a));
      writeLocalStorageJSON(LOCAL_STORAGE_MEMBERS_KEY, next);
      return next;
    });

    if (auth.currentUser && isValidFirestoreDocId(userProfile.id)) {
      try {
        await setDoc(doc(db, 'users', userProfile.id), sanitizeFirestoreData(safeUpdates), { merge: true });
      } catch (e) {
        console.warn('Firestore update profile warning:', e);
      }
    }
  };

  // 8. Super Administrator Manual Member Provisioning
  const addMemberByAdmin = async (
    data: Omit<ManagedUserAccount, 'id' | 'createdAt'>
  ): Promise<ManagedUserAccount> => {
    const newId = 'usr-' + Date.now();
    const newMember: ManagedUserAccount = {
      ...data,
      id: newId,
      status: data.status || 'Active',
      createdAt: new Date().toISOString()
    };

    const nextAccounts = [newMember, ...managedAccounts];
    setManagedAccounts(nextAccounts);
    writeLocalStorageJSON(LOCAL_STORAGE_MEMBERS_KEY, nextAccounts);

    if (auth.currentUser && isValidFirestoreDocId(newId)) {
      try {
        const userDoc: UserProfile = {
          id: newId,
          email: newMember.email,
          username: newMember.username,
          fullName: newMember.fullName,
          role: newMember.role,
          department: newMember.department,
          phone: newMember.phone,
          position: newMember.position,
          avatarUrl:
            newMember.avatarUrl ||
            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
          status: 'Active',
          createdAt: newMember.createdAt
        };
        await setDoc(doc(db, 'users', newId), sanitizeFirestoreData(userDoc));
      } catch (err) {
        console.warn('Could not persist new member to Firestore:', err);
      }
    }

    return newMember;
  };

  const updateMemberByAdmin = async (id: string, updates: Partial<ManagedUserAccount>) => {
    const nextAccounts = managedAccounts.map((acc) => (acc.id === id ? { ...acc, ...updates } : acc));
    setManagedAccounts(nextAccounts);
    writeLocalStorageJSON(LOCAL_STORAGE_MEMBERS_KEY, nextAccounts);
    if (auth.currentUser && isValidFirestoreDocId(id)) {
      try {
        await setDoc(doc(db, 'users', id), sanitizeFirestoreData(updates), { merge: true });
      } catch (e) {
        console.warn('Could not update member in Firestore:', e);
      }
    }
  };

  const removeMemberByAdmin = async (id: string) => {
    const nextAccounts = managedAccounts.filter((acc) => acc.id !== id);
    setManagedAccounts(nextAccounts);
    writeLocalStorageJSON(LOCAL_STORAGE_MEMBERS_KEY, nextAccounts);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        userProfile,
        canSwitchRoles,
        loading,
        authError,
        clearAuthError,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        logout,
        loginAsDemoUser,
        updateUserRole,
        updateUserProfile,
        managedAccounts,
        addMemberByAdmin,
        updateMemberByAdmin,
        removeMemberByAdmin
      }}
    >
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
