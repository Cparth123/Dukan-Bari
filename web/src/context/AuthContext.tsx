'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

export type UserRole = 'superadmin' | 'shop_owner' | 'customer';

export interface UserProfile {
  id: string;
  email?: string;
  phone_number?: string;
  full_name: string;
  role: UserRole;
  store_id?: string;
  avatar_url?: string;
}

export interface User {
  id: string;
  email?: string;
  user_metadata?: {
    full_name?: string;
    phone_number?: string;
    role?: string;
    [key: string]: any;
  };
  app_metadata?: Record<string, any>;
  aud?: string;
  created_at?: string;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  role: UserRole | null;
  loading: boolean;
  signInWithEmail: (email: string, pass: string) => Promise<{ error: Error | null; role?: UserRole }>;
  signInSuperadmin: (email: string, pass: string) => Promise<{ error: Error | null; role?: UserRole }>;
  signUpWithEmail: (
    email: string,
    pass: string,
    role: UserRole,
    fullName: string,
    phoneNumber: string,
    storeDetails?: {
      storeName: string;
      category: string;
      offeringType?: 'product_selling' | 'service_providing' | 'both';
      address: string;
      city: string;
      pincode: string;
    }
  ) => Promise<{ error: Error | null }>;
  signInWithGoogle: () => Promise<{ error: Error | null }>;
  resetPassword: (email: string) => Promise<{ error: Error | null }>;
  updatePassword: (newPassword: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  setMockRole: (role: UserRole, subtype?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Synchronize JWT auth token in localStorage and HTTP cookie
function persistAuthToken(token: string, userObj?: any) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('dukan_auth_token', token);
    localStorage.setItem('token', token);
    if (userObj) {
      localStorage.setItem('dukan_auth_user', JSON.stringify(userObj));
    }
    document.cookie = `dukan_auth_token=${encodeURIComponent(token)}; path=/; max-age=604800; SameSite=Lax`;
  } catch (e) {
    console.warn('Storage sync error:', e);
  }
}

function clearAuthToken() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem('dukan_auth_token');
    localStorage.removeItem('token');
    localStorage.removeItem('dukan_admin_token');
    localStorage.removeItem('dukan_auth_user');
    localStorage.removeItem('dukan_bari_my_store');
    document.cookie = 'dukan_auth_token=; path=/; max-age=0; SameSite=Lax';
    document.cookie = 'dukan_admin_token=; path=/; max-age=0; SameSite=Lax';
  } catch (e) {
    console.warn('Storage clear error:', e);
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const initializeAuth = async () => {
      setLoading(true);
      try {
        if (typeof window !== 'undefined') {
          const authToken = localStorage.getItem('dukan_auth_token') || localStorage.getItem('token') || localStorage.getItem('dukan_admin_token');
          const authUserStr = localStorage.getItem('dukan_auth_user');

          if (authToken) {
            // Restore from cached storage user immediately
            if (authUserStr) {
              try {
                const parsed = JSON.parse(authUserStr);
                if (parsed && parsed.role) {
                  const restoredUser: User = {
                    id: parsed.id || `usr_${Date.now()}`,
                    email: parsed.email,
                    user_metadata: {
                      full_name: parsed.full_name,
                      phone_number: parsed.phone_number,
                      role: parsed.role,
                    },
                    aud: 'authenticated',
                    created_at: new Date().toISOString(),
                  };
                  setUser(restoredUser);
                  setProfile(parsed);
                  setRole(parsed.role as UserRole);
                }
              } catch (err) {
                console.warn('Failed to parse cached user:', err);
              }
            }

            // Verify with /api/auth/me
            try {
              const res = await fetch('/api/auth/me', {
                headers: { Authorization: `Bearer ${authToken}` },
              });
              if (res.ok) {
                const data = await res.json();
                if (data.success && data.user) {
                  const u = data.user;
                  const verifiedUser: User = {
                    id: u.id,
                    email: u.email,
                    user_metadata: {
                      full_name: u.full_name,
                      phone_number: u.phone_number,
                      role: u.role,
                    },
                    aud: 'authenticated',
                    created_at: new Date().toISOString(),
                  };
                  setUser(verifiedUser);
                  setProfile(u);
                  setRole(u.role as UserRole);
                  persistAuthToken(authToken, u);
                }
              }
            } catch (vErr) {
              console.warn('Auth verification ping warning:', vErr);
            }
          }
        }
      } catch (err) {
        console.warn('Auth initialization notice:', err);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const signInWithEmail = async (email: string, pass: string) => {
    try {
      const trimmedIdentifier = (email || '').trim();
      const lowerIdentifier = trimmedIdentifier.toLowerCase();

      // Check if superadmin credentials entered
      if (
        lowerIdentifier === 'parthchauhan417418@gmail.com' ||
        lowerIdentifier === 'admin@dukanbari.com' ||
        lowerIdentifier.includes('superadmin')
      ) {
        const adminRes = await signInSuperadmin(trimmedIdentifier, pass);
        if (!adminRes.error) {
          return adminRes;
        }
      }

      const isMerchantTarget =
        typeof window !== 'undefined' &&
        (window.location.search.includes('merchant') || window.location.pathname.includes('merchant'));

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emailOrPhone: trimmedIdentifier,
          password: pass,
          targetRole: isMerchantTarget ? 'shop_owner' : undefined,
        }),
      });

      const resJson = await res.json();
      if (!res.ok || !resJson.success) {
        return {
          error: new Error(resJson.error || 'Invalid credentials. Please verify your email/phone and password.'),
        };
      }

      const loggedInUser: User = {
        id: resJson.user.id,
        email: resJson.user.email,
        user_metadata: {
          full_name: resJson.user.full_name,
          phone_number: resJson.user.phone_number,
          role: resJson.user.role,
        },
        aud: 'authenticated',
        created_at: new Date().toISOString(),
      };

      setUser(loggedInUser);
      setProfile(resJson.user);
      setRole(resJson.user.role as UserRole);

      persistAuthToken(resJson.token, resJson.user);

      // Cache store profile if present
      if (resJson.store && typeof window !== 'undefined') {
        localStorage.setItem(
          'dukan_bari_my_store',
          JSON.stringify({
            id: resJson.store.id,
            storeName: resJson.store.name,
            isLiveOpen: resJson.store.is_live_open ?? true,
          })
        );
      }

      return { error: null, role: resJson.user.role as UserRole };
    } catch (err: any) {
      return { error: new Error(err.message || 'Login failed. Please check your connection.') };
    }
  };

  const signUpWithEmail = async (
    email: string,
    pass: string,
    assignedRole: UserRole,
    fullName: string,
    phoneNumber: string,
    storeDetails?: {
      storeName: string;
      category: string;
      offeringType?: 'product_selling' | 'service_providing' | 'both';
      address: string;
      city: string;
      pincode: string;
    }
  ) => {
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password: pass,
          role: assignedRole,
          fullName,
          phoneNumber,
          storeDetails,
        }),
      });

      const resJson = await res.json();
      if (!res.ok || !resJson.success) {
        return { error: new Error(resJson.error || 'Signup failed') };
      }

      const newUser: User = {
        id: resJson.user.id,
        email: resJson.user.email,
        user_metadata: {
          full_name: resJson.user.full_name,
          phone_number: resJson.user.phone_number,
          role: resJson.user.role,
        },
        aud: 'authenticated',
        created_at: new Date().toISOString(),
      };

      setUser(newUser);
      setProfile(resJson.user);
      setRole(resJson.user.role as UserRole);

      persistAuthToken(resJson.token, resJson.user);

      if (assignedRole === 'shop_owner' && storeDetails && typeof window !== 'undefined') {
        const storeObj = {
          id: resJson.user.store_id || resJson.store?.id || undefined,
          storeName: storeDetails.storeName,
          category: storeDetails.category,
          businessOfferingType: storeDetails.offeringType || 'product_selling',
          addressLine: storeDetails.address,
          city: storeDetails.city,
          pincode: storeDetails.pincode,
          phoneContact: phoneNumber,
          whatsappNumber: phoneNumber,
          isLiveOpen: true,
        };
        localStorage.setItem('dukan_bari_my_store', JSON.stringify(storeObj));
      }

      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  };

  const signInWithGoogle = async () => {
    try {
      console.warn('Google Sign-in triggered via web client.');
      return { error: null };
    } catch (err: any) {
      return { error: err };
    }
  };

  const resetPassword = async (email: string) => {
    return { error: null };
  };

  const updatePassword = async (newPassword: string) => {
    return { error: null };
  };

  const signInSuperadmin = async (email: string, pass: string) => {
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: pass }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { error: new Error(data.error || 'Invalid credentials') };
      }

      const superUser: User = {
        id: data.user.id,
        email: data.user.email,
        user_metadata: { full_name: data.user.full_name, role: 'superadmin' },
        aud: 'authenticated',
        created_at: new Date().toISOString(),
      };

      const superProfile: UserProfile = {
        id: data.user.id,
        email: data.user.email,
        full_name: data.user.full_name,
        role: 'superadmin',
      };

      setUser(superUser);
      setProfile(superProfile);
      setRole('superadmin');

      persistAuthToken(data.token, superProfile);
      if (typeof window !== 'undefined') {
        localStorage.setItem('dukan_admin_token', data.token);
        document.cookie = `dukan_admin_token=${encodeURIComponent(data.token)}; path=/; max-age=86400; SameSite=Lax`;
      }

      return { error: null, role: 'superadmin' as UserRole };
    } catch (err: any) {
      return { error: err };
    }
  };

  const signOut = async () => {
    clearAuthToken();
    setUser(null);
    setProfile(null);
    setRole(null);
  };

  const setMockRole = async (newRole: UserRole, subtype?: string) => {
    try {
      const res = await fetch('/api/auth/quick-role', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roleType: newRole === 'shop_owner' ? (subtype === 'services' ? 'shop_owner_services' : 'shop_owner_products') : newRole }),
      });

      const data = await res.json();
      if (data.success && data.user) {
        const u = data.user;
        const mockUser: User = {
          id: u.id,
          email: u.email,
          user_metadata: { full_name: u.full_name, phone_number: u.phone_number, role: u.role },
          aud: 'authenticated',
          created_at: new Date().toISOString(),
        };

        setUser(mockUser);
        setProfile(u);
        setRole(u.role as UserRole);
        persistAuthToken(data.token, u);
      }
    } catch (e) {
      console.warn('Quick role notice:', e);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        role,
        loading,
        signInWithEmail,
        signInSuperadmin,
        signUpWithEmail,
        signInWithGoogle,
        resetPassword,
        updatePassword,
        signOut,
        setMockRole,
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
