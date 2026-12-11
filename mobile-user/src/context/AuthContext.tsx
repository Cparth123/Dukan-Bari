import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, getStoredToken, removeStoredToken, clearAllAppData } from '../lib/api';
import { disconnectSocket } from '../lib/socket';
import { initializeNotifications } from '../utils/notifications';

export interface UserProfile {
  id: string;
  fullName: string;
  email?: string;
  phoneNumber?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  role: 'customer';
  avatar_url?: string;
  accountStatus?: 'active' | 'inactive';
}

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  signIn: (emailOrPhone: string, pass: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, pass: string, fullName: string, phoneNumber: string) => Promise<{ error: Error | null }>;
  completeAuthSession: (res: any) => Promise<{ error: Error | null }>;
  refreshUser: () => Promise<void>;
  signOut: () => Promise<void>;
  clearCache: () => Promise<void>;
  updateProfile: (data: { fullName?: string; phoneNumber?: string; address?: string; latitude?: number; longitude?: number; avatar_url?: string; avatarUrl?: string }) => Promise<{ error: Error | null; user?: UserProfile }>;
  deleteAccount: () => Promise<{ error: Error | null }>;
  setDemoUser: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const startTs = Date.now();
      try {
        const storedToken = await getStoredToken();
        if (!storedToken) {
          await clearAllAppData();
          setUser(null);
          return;
        }
        // Verify token with backend
        const res = await api.auth.me().catch(() => null);
        if (res?.user) {
          if (res.user.role === 'dukandar') {
            await clearAllAppData();
            setUser(null);
            return;
          }
          setUser({
            id: res.user.id,
            fullName: res.user.full_name || 'Customer',
            email: res.user.email,
            phoneNumber: res.user.phone,
            address: res.user.address || '',
            latitude: res.user.latitude !== undefined ? Number(res.user.latitude) : 21.1702,
            longitude: res.user.longitude !== undefined ? Number(res.user.longitude) : 72.8311,
            role: 'customer',
            avatar_url: res.user.avatar_url
          });
          initializeNotifications('customer').catch(() => {});
        } else {
          // If backend says user not found (DB cleared, deactivated, or session expired), purge stale cache
          await clearAllAppData();
          setUser(null);
        }
      } catch (e) {
        console.warn('Customer Auth initialization notice:', e);
        await clearAllAppData();
        setUser(null);
      } finally {
        // Ensure smooth animated logo visibility while checking token
        const elapsed = Date.now() - startTs;
        if (elapsed < 650) {
          await new Promise((r) => setTimeout(r, 650 - elapsed));
        }
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  const signIn = async (emailOrPhone: string, pass: string) => {
    try {
      setLoading(true);
      const isEmail = emailOrPhone.includes('@');
      const res = await api.auth.login({
        email: isEmail ? emailOrPhone.trim() : undefined,
        phone: !isEmail ? emailOrPhone.trim() : undefined,
        password: pass
      });

      // Role Guard: Reject Dukandar / Shopkeeper from logging into Customer App
      if (res.user?.role === 'dukandar' || res.store) {
        await removeStoredToken();
        setUser(null);
        setLoading(false);
        const roleErr = new Error('Your account is registered as a Dukandar / Shopkeeper! Please open and log in using the Dukan Bari Partner (Shopkeeper) App.');
        (roleErr as any).code = 'ROLE_MISMATCH_DUKANDAR';
        (roleErr as any).role = 'dukandar';
        return { error: roleErr };
      }

      if (res.user) {
        const profile: UserProfile = {
          id: res.user.id,
          fullName: res.user.full_name || 'Customer',
          email: res.user.email,
          phoneNumber: res.user.phone,
          address: res.user.address || '',
          latitude: res.user.latitude !== undefined ? Number(res.user.latitude) : 21.1702,
          longitude: res.user.longitude !== undefined ? Number(res.user.longitude) : 72.8311,
          role: 'customer',
          avatar_url: res.user.avatar_url
        };
        setUser(profile);
        initializeNotifications('customer').catch(() => {});
      }
      setLoading(false);
      return { error: null };
    } catch (err: any) {
      setLoading(false);
      return { error: err };
    }
  };

  const signUp = async (email: string, pass: string, fullName: string, phoneNumber: string) => {
    try {
      setLoading(true);
      const res = await api.auth.register({
        email: email.trim(),
        phone: phoneNumber.trim(),
        password: pass,
        full_name: fullName.trim()
      });

      if (res.user) {
        const profile: UserProfile = {
          id: res.user.id,
          fullName: res.user.full_name || fullName,
          email: res.user.email,
          phoneNumber: res.user.phone || phoneNumber,
          address: '',
          latitude: 21.1702,
          longitude: 72.8311,
          role: 'customer',
          avatar_url: res.user.avatar_url
        };
        setUser(profile);
        initializeNotifications('customer').catch(() => {});
      }
      setLoading(false);
      return { error: null };
    } catch (err: any) {
      setLoading(false);
      return { error: err };
    }
  };

  const updateProfile = async (data: { fullName?: string; phoneNumber?: string; address?: string; latitude?: number; longitude?: number; avatar_url?: string; avatarUrl?: string }) => {
    try {
      const res = await api.auth.updateProfile({
        full_name: data.fullName,
        phone: data.phoneNumber,
        address: data.address,
        latitude: data.latitude,
        longitude: data.longitude,
        avatar_url: data.avatar_url || data.avatarUrl
      });
      if (res?.user) {
        const updated: UserProfile = {
          id: res.user.id,
          fullName: res.user.full_name || data.fullName || 'Customer',
          email: res.user.email,
          phoneNumber: res.user.phone || data.phoneNumber,
          address: res.user.address || data.address || '',
          latitude: res.user.latitude !== undefined ? Number(res.user.latitude) : data.latitude,
          longitude: res.user.longitude !== undefined ? Number(res.user.longitude) : data.longitude,
          role: 'customer',
          avatar_url: res.user.avatar_url
        };
        setUser(updated);
        await AsyncStorage.setItem('dukan_customer_user', JSON.stringify(res.user));
        return { error: null, user: updated };
      }
      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  };

  const deleteAccount = async () => {
    try {
      setLoading(true);
      await api.auth.deleteAccount();
      await signOut();
      setLoading(false);
      return { error: null };
    } catch (err: any) {
      setLoading(false);
      return { error: err };
    }
  };

  const signOut = async () => {
    try {
      disconnectSocket();
      await clearAllAppData();
    } catch (e) {
      console.warn('Error clearing tokens during signOut:', e);
    } finally {
      setUser(null);
    }
  };

  const clearCache = async () => {
    await clearAllAppData();
    setUser(null);
  };

  const refreshUser = async () => {
    const res = await api.auth.me().catch(() => null);
    if (res?.user && res.user.role !== 'dukandar') {
      const updated: UserProfile = {
        id: res.user.id,
        fullName: res.user.full_name || 'Customer',
        email: res.user.email,
        phoneNumber: res.user.phone,
        address: res.user.address || '',
        latitude: res.user.latitude !== undefined ? Number(res.user.latitude) : 21.1702,
        longitude: res.user.longitude !== undefined ? Number(res.user.longitude) : 72.8311,
        role: 'customer',
        avatar_url: res.user.avatar_url,
        accountStatus: res.user.is_active === false ? 'inactive' : 'active',
      };
      setUser(updated);
      await AsyncStorage.setItem('dukan_customer_user', JSON.stringify(res.user));
    }
  };

  const setDemoUser = () => {
    setUser({
      id: 'usr_customer_01',
      fullName: 'Shopper User',
      email: 'customer@dukanbari.com',
      phoneNumber: '+91 9876500000',
      address: 'Main Market, Surat',
      latitude: 21.1702,
      longitude: 72.8311,
      role: 'customer',
    });
  };

  const completeAuthSession = async (res: any) => {
    try {
      if (res.user?.role === 'dukandar' || res.store) {
        await removeStoredToken();
        setUser(null);
        const roleErr = new Error('Your account is registered as a Dukandar / Shopkeeper! Please open and log in using the Dukan Bari Partner (Shopkeeper) App.');
        (roleErr as any).code = 'ROLE_MISMATCH_DUKANDAR';
        (roleErr as any).role = 'dukandar';
        return { error: roleErr };
      }
      if (res.user) {
        setUser({
          id: res.user.id,
          fullName: res.user.full_name || 'Customer',
          email: res.user.email,
          phoneNumber: res.user.phone,
          address: res.user.address || '',
          latitude: res.user.latitude !== undefined && res.user.latitude !== null ? Number(res.user.latitude) : 21.1702,
          longitude: res.user.longitude !== undefined && res.user.longitude !== null ? Number(res.user.longitude) : 72.8311,
          role: 'customer',
          avatar_url: res.user.avatar_url
        });
        initializeNotifications('customer').catch(() => {});
      }
      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  };

  return (
      <AuthContext.Provider value={{ user, loading, signIn, signUp, completeAuthSession, refreshUser, signOut, clearCache, updateProfile, deleteAccount, setDemoUser }}>
        {children}
      </AuthContext.Provider>
      );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
      if (!context) throw new Error('useAuth must be used within an AuthProvider');
      return context;
};
