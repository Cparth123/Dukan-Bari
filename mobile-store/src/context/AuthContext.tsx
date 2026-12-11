import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, getStoredToken, removeStoredToken, clearAllAppData } from '../lib/api';
import { toggleStoreLiveStatus as socketToggleLiveStatus, disconnectSocket } from '../lib/socket';
import { initializeNotifications } from '../utils/notifications';

export interface StoreProfile {
  id: string;
  storeName: string;
  ownerName: string;
  email?: string;
  phoneContact: string;
  whatsapp_number?: string;
  category: string;
  business_offering_type?: string;
  addressLine: string;
  city?: string;
  state?: string;
  pincode?: string;
  standard_open_time?: string;
  standard_close_time?: string;
  banner_url?: string | null;
  logo_url?: string | null;
  description?: string;
  rating?: number;
  review_count?: number;
  isLiveOpen: boolean;
  latitude: number;
  longitude: number;
  createdAt?: string;
}

export interface PartnerSubscription {
  plan: 'trial_7d' | 'monthly' | 'yearly' | 'expired' | 'deactivated';
  plan_name: string;
  status: 'trial' | 'active' | 'pending' | 'pending_activation' | 'expired' | 'deactivated';
  payment_status?: string;
  payment_method?: string | null;
  amount: number;
  is_active: boolean;
  is_trial: boolean;
  days_remaining: number;
  trial_started_at: string;
  trial_ends_at: string;
  activated_at?: string | null;
  deactivated_at?: string | null;
  deactivation_reason?: string | null;
  expires_at?: string;
  transaction_ref?: string | null;
  razorpay_order_id?: string | null;
  razorpay_payment_id?: string | null;
  activation_note?: string | null;
}

interface AuthContextType {
  store: StoreProfile | null;
  subscription: PartnerSubscription | null;
  loading: boolean;
  signIn: (emailOrPhone: string, pass: string) => Promise<{ error: Error | null }>;
  completeAuthSession: (res: any) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  clearCache: () => Promise<void>;
  deleteAccount: () => Promise<{ error: Error | null }>;
  updateStoreProfile: (data: Partial<StoreProfile> & { phone?: string; address?: string }) => Promise<{ error: Error | null }>;
  syncStoreState: (partial: Partial<StoreProfile>) => void;
  refreshSubscription: () => Promise<void>;
  syncSubscription: (sub: PartnerSubscription) => void;
  activateSubscription: (plan: 'monthly' | 'yearly', transactionRef?: string) => Promise<{ error: Error | null; subscription?: PartnerSubscription }>;
  setDemoStore: (storeType?: 'kirana' | 'services') => void;
  toggleLiveStatus: () => void;
  updateCoordinates: (lat: number, lng: number) => void;
}

const DEFAULT_STORE: StoreProfile = {
  id: 'str_sharma_kirana_01',
  storeName: 'Sharma Super Kirana & Daily Needs',
  ownerName: 'Ramesh Sharma',
  email: 'dukandar.sharma@dukanbari.com',
  phoneContact: '+91 9876543211',
  category: 'Grocery & Kirana',
  addressLine: 'Shop 12, Sector 4 Market, Main Road, Delhi',
  isLiveOpen: true,
  latitude: 28.6139,
  longitude: 77.2090,
};

function mapStoreProfile(s: any = {}, u: any = {}): StoreProfile {
  return {
    id: s.id || u.id,
    storeName: s.name || s.store_name || s.storeName || `${u.full_name || 'Partner'}'s Dukan`,
    ownerName: u.full_name || u.name || 'Dukandar Partner',
    email: u.email,
    phoneContact: s.phone || s.phone_contact || u.phone || '',
    whatsapp_number: s.whatsapp_number || s.whatsappNumber || s.phone || u.phone || '',
    category: s.category || 'General Store',
    business_offering_type: s.business_offering_type || s.businessOfferingType || 'product_selling',
    addressLine: s.address || s.address_line || '',
    city: s.city || 'Surat',
    state: s.state || 'Gujarat',
    pincode: s.pincode || '395004',
    standard_open_time: s.standard_open_time || s.standardOpenTime || '08:30 AM',
    standard_close_time: s.standard_close_time || s.standardCloseTime || '10:00 PM',
    banner_url: s.banner_url || s.bannerUrl || null,
    logo_url: s.logo_url || s.logoUrl || null,
    description: s.description || '',
    rating: s.rating !== undefined ? Number(s.rating) : 4.8,
    review_count: s.review_count !== undefined ? Number(s.review_count) : 0,
    isLiveOpen: s.is_live_open !== undefined ? Boolean(s.is_live_open) : true,
    latitude: s.latitude !== undefined && s.latitude !== null ? Number(s.latitude) : 21.1702,
    longitude: s.longitude !== undefined && s.longitude !== null ? Number(s.longitude) : 72.8311,
    createdAt: u.created_at || u.createdAt || s.created_at || s.createdAt,
  };
}

function buildFallbackSubscription(createdAt?: string): PartnerSubscription {
  const DAY_MS = 24 * 60 * 60 * 1000;
  const startIso = createdAt || new Date().toISOString();
  const startMs = Date.parse(startIso) || Date.now();
  const endMs = startMs + 7 * DAY_MS;
  const now = Date.now();
  const daysLeft = Math.max(0, Math.ceil((endMs - now) / DAY_MS));
  const isActive = now < endMs;
  return {
    plan: isActive ? 'trial_7d' : 'expired',
    plan_name: isActive ? '7-Day Free Trial' : 'Trial Expired',
    status: isActive ? 'trial' : 'expired',
    amount: 0,
    is_active: isActive,
    is_trial: true,
    days_remaining: daysLeft,
    trial_started_at: new Date(startMs).toISOString(),
    trial_ends_at: new Date(endMs).toISOString(),
    expires_at: new Date(endMs).toISOString(),
    transaction_ref: null,
  };
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [store, setStore] = useState<StoreProfile | null>(null);
  const [subscription, setSubscription] = useState<PartnerSubscription | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const startTs = Date.now();
      try {
        const storedToken = await getStoredToken();
        if (!storedToken) {
          await clearAllAppData();
          setStore(null);
          setSubscription(null);
          return;
        }
        // Verify with backend first
        const res = await api.auth.me().catch(() => null);
        if (res?.user && res?.store) {
          if (res.user.role === 'customer') {
            await clearAllAppData();
            setStore(null);
            setSubscription(null);
            return;
          }
          const mapped = mapStoreProfile(res.store, res.user);
          setStore(mapped);
          setSubscription(res.subscription || buildFallbackSubscription(mapped.createdAt));
          initializeNotifications('shopkeeper').catch(() => {});
        } else {
          // If backend says user/store not found (DB cleared, deactivated, or session expired), purge stale cache
          await clearAllAppData();
          setStore(null);
          setSubscription(null);
        }
      } catch (e) {
        console.warn('Store Auth initialization notice:', e);
        await clearAllAppData();
        setStore(null);
        setSubscription(null);
      } finally {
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

      // Role Guard: Reject Customer from logging into Shopkeeper App
      if (res.user?.role === 'customer' || (!res.store && res.user?.role !== 'dukandar')) {
        await removeStoredToken();
        setStore(null);
        setLoading(false);
        const roleErr = new Error('Your account is registered as a Customer / Shopper! Please open and log in using the Dukan Bari Customer App.');
        (roleErr as any).code = 'ROLE_MISMATCH_CUSTOMER';
        (roleErr as any).role = 'customer';
        return { error: roleErr };
      }

      if (res.store || res.user) {
        const mapped = mapStoreProfile(res.store || {}, res.user || {});
        setStore(mapped);
        setSubscription(res.subscription || buildFallbackSubscription(mapped.createdAt));
        initializeNotifications('shopkeeper').catch(() => {});
      }
      setLoading(false);
      return { error: null };
    } catch (err: any) {
      setLoading(false);
      return { error: err };
    }
  };

  const updateStoreProfile = async (data: { storeName?: string; ownerName?: string; phone?: string; address?: string; category?: string; latitude?: number; longitude?: number }) => {
    try {
      const res = await api.auth.updateProfile({
        full_name: data.ownerName,
        store_name: data.storeName,
        phone: data.phone,
        address: data.address,
        category: data.category,
        latitude: data.latitude,
        longitude: data.longitude,
      });

      if (res?.store || res?.user) {
        const s = res.store || {};
        const u = res.user || {};
        setStore((prev) => prev ? {
          ...prev,
          storeName: s.name || data.storeName || prev.storeName,
          ownerName: u.full_name || data.ownerName || prev.ownerName,
          phoneContact: s.phone || data.phone || prev.phoneContact,
          addressLine: s.address || data.address || prev.addressLine,
          category: s.category || data.category || prev.category,
          latitude: s.latitude !== undefined ? Number(s.latitude) : (data.latitude || prev.latitude),
          longitude: s.longitude !== undefined ? Number(s.longitude) : (data.longitude || prev.longitude),
        } : null);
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
      setStore(null);
      setSubscription(null);
    }
  };

  const clearCache = async () => {
    await clearAllAppData();
    setStore(null);
    setSubscription(null);
  };

  const refreshSubscription = async () => {
    try {
      const res = await api.auth.getSubscription();
      if (res?.subscription) {
        setSubscription(res.subscription);
      }
    } catch {}
  };

  const activateSubscription = async (plan: 'monthly' | 'yearly', transactionRef?: string) => {
    try {
      const res = await api.auth.activateSubscription({
        plan,
        transaction_ref: transactionRef,
        payment_method: 'gpay_upi',
        payment_status: 'paid_pending_admin',
      });
      if (res?.subscription) {
        setSubscription(res.subscription);
        return { error: null, subscription: res.subscription };
      }
      return { error: new Error('Could not verify subscription response.') };
    } catch (err: any) {
      return { error: err };
    }
  };

  const syncSubscription = (sub: PartnerSubscription) => {
    setSubscription(sub);
  };

  const setDemoStore = (storeType: 'kirana' | 'services' = 'kirana') => {
    setSubscription(buildFallbackSubscription());
    if (storeType === 'services') {
      setStore({
        id: 'str_gupta_electronics_02',
        storeName: 'Gupta Digital & Mobile Hub',
        ownerName: 'Vikram Gupta',
        email: 'dukandar.gupta@dukanbari.com',
        phoneContact: '+919876543212',
        category: 'Electronics & Mobile Repair',
        addressLine: 'Shop 45, Cyber Galleria, Sector 18, Delhi',
        isLiveOpen: true,
        latitude: 28.6180,
        longitude: 77.2150,
      });
    } else {
      setStore(DEFAULT_STORE);
    }
  };

  const toggleLiveStatus = async () => {
    if (!store) return;
    const newStatus = !store.isLiveOpen;
    setStore((prev) => (prev ? { ...prev, isLiveOpen: newStatus } : null));

    try {
      await api.stores.toggleStatus(store.id, newStatus);
      await socketToggleLiveStatus(store.id, newStatus);
    } catch (err) {
      console.warn('Failed to update live status on backend:', err);
    }
  };

  const updateCoordinates = (lat: number, lng: number) => {
    if (!store) return;
    setStore((prev) => (prev ? { ...prev, latitude: lat, longitude: lng } : null));
    api.stores.update(store.id, { latitude: lat, longitude: lng }).catch(() => {});
  };

  const completeAuthSession = async (res: any) => {
    try {
      if (res.user?.role === 'customer' || (!res.store && res.user?.role !== 'dukandar')) {
        await removeStoredToken();
        setStore(null);
        const roleErr = new Error('Your account is registered as a Customer / Shopper! Please open and log in using the Dukan Bari Customer App.');
        (roleErr as any).code = 'ROLE_MISMATCH_CUSTOMER';
        (roleErr as any).role = 'customer';
        return { error: roleErr };
      }
      if (res.store || res.user) {
        const mapped = mapStoreProfile(res.store || {}, res.user || {});
        setStore(mapped);
        setSubscription(res.subscription || buildFallbackSubscription(mapped.createdAt));
        initializeNotifications('shopkeeper').catch(() => {});
      }
      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  };

  const syncStoreState = (partial: Partial<StoreProfile>) => {
    setStore((prev) => (prev ? { ...prev, ...partial } : prev));
  };

  return (
    <AuthContext.Provider
      value={{
        store,
        subscription,
        loading,
        signIn,
        completeAuthSession,
        signOut,
        clearCache,
        deleteAccount,
        updateStoreProfile,
        syncStoreState,
        refreshSubscription,
        syncSubscription,
        activateSubscription,
        setDemoStore,
        toggleLiveStatus,
        updateCoordinates,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
