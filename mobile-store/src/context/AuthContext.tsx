import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export interface StoreProfile {
  id: string;
  storeName: string;
  ownerName: string;
  email?: string;
  phoneContact: string;
  category: string;
  addressLine: string;
  isLiveOpen: boolean;
  latitude: number;
  longitude: number;
}

interface AuthContextType {
  store: StoreProfile | null;
  loading: boolean;
  signIn: (emailOrPhone: string, pass: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  setDemoStore: (storeType?: 'kirana' | 'services') => void;
  toggleLiveStatus: () => void;
  updateCoordinates: (lat: number, lng: number) => void;
}

const DEFAULT_STORE: StoreProfile = {
  id: 'store-gupta-1',
  storeName: 'Gupta Kirana & General Store',
  ownerName: 'Manoj Gupta',
  email: 'shop_owner@dukanbari.com',
  phoneContact: '+91 9876543210',
  category: 'Grocery & Kirana',
  addressLine: 'Shop 4, Main Market, Sector 5, New Delhi',
  isLiveOpen: true,
  latitude: 28.5355,
  longitude: 77.3910,
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [store, setStore] = useState<StoreProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStoreProfile = async (userId: string, userMeta: any, email?: string) => {
    try {
      const { data: dbStore } = await supabase
        .from('stores')
        .select('*')
        .eq('owner_id', userId)
        .maybeSingle();

      if (dbStore) {
        return {
          id: dbStore.id,
          storeName: dbStore.store_name,
          ownerName: userMeta?.full_name || 'Dukandar Partner',
          email,
          phoneContact: dbStore.phone_contact || '+91 9876543210',
          category: dbStore.category || 'Grocery & Kirana',
          addressLine: `${dbStore.address_line || ''}${dbStore.city ? ', ' + dbStore.city : ''}`,
          isLiveOpen: dbStore.is_live_open ?? true,
          latitude: Number(dbStore.latitude) || DEFAULT_STORE.latitude,
          longitude: Number(dbStore.longitude) || DEFAULT_STORE.longitude,
        };
      }
    } catch (e) {
      console.warn('Failed to fetch store from Supabase:', e);
    }

    return {
      id: userId,
      storeName: userMeta?.store_name || DEFAULT_STORE.storeName,
      ownerName: userMeta?.full_name || DEFAULT_STORE.ownerName,
      email,
      phoneContact: DEFAULT_STORE.phoneContact,
      category: userMeta?.category || DEFAULT_STORE.category,
      addressLine: DEFAULT_STORE.addressLine,
      isLiveOpen: true,
      latitude: DEFAULT_STORE.latitude,
      longitude: DEFAULT_STORE.longitude,
    };
  };

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        const prof = await fetchStoreProfile(session.user.id, session.user.user_metadata, session.user.email);
        setStore(prof);
      }
      setLoading(false);
    });
  }, []);

  const signIn = async (emailOrPhone: string, pass: string) => {
    try {
      setLoading(true);
      const email = emailOrPhone.includes('@') ? emailOrPhone.trim() : `${emailOrPhone.replace(/[^0-9]/g, '')}@dukanbari.com`;
      const { data, error } = await supabase.auth.signInWithPassword({ email, password: pass });
      if (error) throw error;
      if (data.user) {
        const prof = await fetchStoreProfile(data.user.id, data.user.user_metadata, data.user.email);
        setStore(prof);
      }
      setLoading(false);
      return { error: null };
    } catch (err: any) {
      setLoading(false);
      return { error: err };
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setStore(null);
  };

  const setDemoStore = (storeType: 'kirana' | 'services' = 'kirana') => {
    if (storeType === 'services') {
      setStore({
        id: 'store-sharma-legal',
        storeName: 'Sharma Legal & CA Services',
        ownerName: 'Advocate Verma & Sharma CA',
        email: 'legal@dukanbari.com',
        phoneContact: '+91 9988776655',
        category: 'Advocate & Legal Services',
        addressLine: 'Chamber 204, High Court Complex, Sector 5',
        isLiveOpen: true,
        latitude: 28.5360,
        longitude: 77.3918,
      });
    } else {
      setStore(DEFAULT_STORE);
    }
  };

  const toggleLiveStatus = () => {
    if (!store) return;
    const newStatus = !store.isLiveOpen;
    setStore((prev) => (prev ? { ...prev, isLiveOpen: newStatus } : null));
    if (store.id && store.id.length > 20) {
      supabase.from('stores').update({ is_live_open: newStatus }).eq('id', store.id).then();
    }
  };

  const updateCoordinates = (lat: number, lng: number) => {
    if (!store) return;
    setStore((prev) => (prev ? { ...prev, latitude: lat, longitude: lng } : null));
  };

  return (
    <AuthContext.Provider
      value={{
        store,
        loading,
        signIn,
        signOut,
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
