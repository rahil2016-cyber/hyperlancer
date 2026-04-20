import { create } from 'zustand';
import api from '../services/api';
import { auth } from '../firebase';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile as firebaseUpdateProfile
} from 'firebase/auth';

const AUTH_MODE_KEY = 'auth_mode';

const mergeUser = (firebaseUser, mongoUser) => {
  if (!firebaseUser) return null;
  const base = {
    uid: firebaseUser.uid,
    email: firebaseUser.email,
    name: mongoUser?.name || firebaseUser.displayName || firebaseUser.email?.split('@')[0],
    avatarUrl: firebaseUser.photoURL || mongoUser?.avatarUrl || null
  };
  if (mongoUser && mongoUser._id) {
    return {
      ...base,
      _id: mongoUser._id,
      role: mongoUser.role,
      isVerified: mongoUser.isVerified,
      subscription: mongoUser.subscription,
      companyName: mongoUser.companyName,
      companyWebsite: mongoUser.companyWebsite,
      industry: mongoUser.industry,
      companySize: mongoUser.companySize,
      companyDescription: mongoUser.companyDescription,
      phone: mongoUser.phone
    };
  }
  return { ...base, role: mongoUser?.role || 'candidate' };
};

const mapApiUserToStore = (u) => ({
  _id: u._id,
  email: u.email,
  name: u.name,
  role: u.role,
  isVerified: u.isVerified,
  subscription: u.subscription,
  companyName: u.companyName,
  companyWebsite: u.companyWebsite,
  industry: u.industry,
  companySize: u.companySize,
  companyDescription: u.companyDescription,
  phone: u.phone,
  avatarUrl: u.avatarUrl || null
});

const syncWithBackend = async (firebaseUser, roleIntent, extra = {}) => {
  const { data } = await api.post('/auth/firebase-sync', {
    uid: firebaseUser.uid,
    email: firebaseUser.email,
    name: firebaseUser.displayName || firebaseUser.email?.split('@')[0],
    role: roleIntent,
    companyName: extra.companyName,
    companyWebsite: extra.companyWebsite,
    industry: extra.industry,
    phone: extra.phone
  });
  if (!data.success) throw new Error(data.message || 'Sync failed');
  return data;
};

const bootstrapNonFirebaseSession = (set) => {
  const authMode = localStorage.getItem(AUTH_MODE_KEY);
  const token = localStorage.getItem('token');
  let user = null;
  try {
    user = JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    user = null;
  }
  if ((authMode === 'mock' || authMode === 'backend') && token && user) {
    set({ user, token, loading: false });
    return;
  }
  if (token && user) {
    set({ user, token, loading: false });
    return;
  }
  set({ user: null, token: null, loading: false });
};

const useAuthStore = create((set) => {
  if (auth) {
    onAuthStateChanged(auth, (firebaseUser) => {
      if (!firebaseUser) {
        const authMode = localStorage.getItem(AUTH_MODE_KEY);
        if (authMode === 'mock' || authMode === 'backend') {
          let mockUser = null;
          try {
            mockUser = JSON.parse(localStorage.getItem('user') || 'null');
          } catch {
            mockUser = null;
          }
          const mockToken = localStorage.getItem('token');
          set({ user: mockUser, token: mockToken, loading: false });
          return;
        }
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        set({ user: null, token: null, loading: false });
        return;
      }
      let parsed = null;
      try {
        parsed = JSON.parse(localStorage.getItem('user') || 'null');
      } catch {
        parsed = null;
      }
      const token = localStorage.getItem('token');
      if (parsed && parsed._id && parsed.email === firebaseUser.email && token) {
        set({
          user: mergeUser(firebaseUser, parsed),
          token,
          loading: false
        });
        return;
      }
      set({
        user: mergeUser(firebaseUser, parsed || {}),
        token,
        loading: false
      });
    });
  } else {
    bootstrapNonFirebaseSession(set);
  }

  return {
    user: (() => {
      try {
        return JSON.parse(localStorage.getItem('user') || 'null');
      } catch {
        return null;
      }
    })(),
    token: localStorage.getItem('token') || null,
    loading: false,
    error: null,

    login: async (email, password, roleIntent = 'candidate') => {
      set({ loading: true, error: null });
      try {
        if (!auth) {
          const expectedRole =
            roleIntent === 'recruiter' ? 'recruiter' : roleIntent === 'admin' ? 'admin' : 'candidate';
          const { data } = await api.post('/auth/login', { email, password, expectedRole });
          if (!data.success) throw new Error(data.message || 'Login failed');
          const user = mapApiUserToStore(data.user);
          localStorage.setItem(AUTH_MODE_KEY, 'backend');
          localStorage.setItem('token', data.token);
          localStorage.setItem('user', JSON.stringify(user));
          set({ user, token: data.token, loading: false });
          return { success: true, user };
        }
        const cred = await signInWithEmailAndPassword(auth, email, password);
        const data = await syncWithBackend(cred.user, roleIntent, {});
        const user = mergeUser(cred.user, data.user);
        localStorage.setItem(AUTH_MODE_KEY, 'firebase');
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(user));
        set({ user, token: data.token, loading: false });
        return { success: true, user };
      } catch (err) {
        const msg = err.response?.data?.message || err.message || 'Login failed';
        set({ error: msg, loading: false });
        return { success: false, error: msg };
      }
    },

    register: async (userData) => {
      set({ loading: true, error: null });
      try {
        if (!auth) {
          const { email, password, name, role, companyName, companyWebsite, industry, phone } = userData;
          const { data } = await api.post('/auth/register', {
            name,
            email,
            password,
            role,
            companyName,
            companyWebsite,
            industry,
            phone
          });
          if (!data.success) throw new Error(data.message || 'Registration failed');
          const user = mapApiUserToStore(data.user);
          localStorage.setItem(AUTH_MODE_KEY, 'backend');
          localStorage.setItem('token', data.token);
          localStorage.setItem('user', JSON.stringify(user));
          set({ user, token: data.token, loading: false });
          return { success: true, user };
        }
        const { email, password, name, role, companyName, companyWebsite, industry, phone } = userData;
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await firebaseUpdateProfile(cred.user, { displayName: name });
        const data = await syncWithBackend(cred.user, role, {
          companyName,
          companyWebsite,
          industry,
          phone
        });
        const user = mergeUser({ ...cred.user, displayName: name }, data.user);
        localStorage.setItem(AUTH_MODE_KEY, 'firebase');
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(user));
        set({ user, token: data.token, loading: false });
        return { success: true, user };
      } catch (err) {
        const msg = err.response?.data?.message || err.message || 'Registration failed';
        set({ error: msg, loading: false });
        return { success: false, error: msg };
      }
    },

    mockOtpLogin: async (email, otpCode, roleIntent = 'candidate') => {
      set({ loading: true, error: null });
      try {
        const normalizedOtp = String(otpCode || '').trim();
        if (normalizedOtp !== '123456') {
          throw new Error('Invalid OTP');
        }
        const normalizedEmail = String(email || '').trim().toLowerCase();
        const role = roleIntent === 'recruiter' ? 'recruiter' : 'candidate';
        const user = {
          _id: `mock-${role}-${normalizedEmail || 'user'}`,
          uid: `mock-${role}-${normalizedEmail || 'user'}`,
          email: normalizedEmail || `${role}@mock.local`,
          name: (normalizedEmail.split('@')[0] || role).replace(/[._-]/g, ' '),
          avatarUrl: null,
          role,
          isMock: true
        };
        const token = 'mock-token-123456';
        localStorage.setItem(AUTH_MODE_KEY, 'mock');
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
        set({ user, token, loading: false, error: null });
        return { success: true, user };
      } catch (err) {
        const msg = err.message || 'Mock OTP login failed';
        set({ error: msg, loading: false });
        return { success: false, error: msg };
      }
    },

    logout: async () => {
      try {
        const authMode = localStorage.getItem(AUTH_MODE_KEY);
        if (authMode !== 'mock' && auth) {
          await signOut(auth);
        }
        localStorage.removeItem(AUTH_MODE_KEY);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        set({ user: null, token: null });
      } catch (err) {
        console.error('Logout failed:', err);
      }
    },

    updateProfile: async (profileData) => {
      set({ loading: true });
      try {
        const { data } = await api.put('/profiles/me', profileData);
        set({ loading: false });
        return { success: true, data: data.data };
      } catch (err) {
        set({ loading: false });
        return { success: false, error: err.response?.data?.message };
      }
    },

    mergeSessionUser: (partial) => {
      set((state) => {
        if (!state.user) return state;
        const next = { ...state.user, ...partial };
        try {
          localStorage.setItem('user', JSON.stringify(next));
        } catch {
          /* ignore */
        }
        return { user: next };
      });
    }
  };
});

export default useAuthStore;
