import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export interface UserProfile {
  id: string;
  fullName: string;
  email?: string;
  phoneNumber?: string;
  role: 'customer';
}

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  signIn: (emailOrPhone: string, pass: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, pass: string, fullName: string, phoneNumber: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  setDemoUser: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUser({
          id: session.user.id,
          fullName: session.user.user_metadata?.full_name || 'Rahul Sharma (Customer)',
          email: session.user.email,
          phoneNumber: session.user.phone || '+91 9876543210',
          role: 'customer',
        });
      }
      setLoading(false);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser({
          id: session.user.id,
          fullName: session.user.user_metadata?.full_name || 'Rahul Sharma (Customer)',
          email: session.user.email,
          phoneNumber: session.user.phone || '+91 9876543210',
          role: 'customer',
        });
      } else {
        setUser(null);
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const signIn = async (emailOrPhone: string, pass: string) => {
    try {
      setLoading(true);
      const email = emailOrPhone.includes('@') ? emailOrPhone.trim() : `${emailOrPhone.replace(/[^0-9]/g, '')}@dukanbari.com`;
      const { data, error } = await supabase.auth.signInWithPassword({ email, password: pass });
      if (error) throw error;
      if (data.user) {
        setUser({
          id: data.user.id,
          fullName: data.user.user_metadata?.full_name || 'Rahul Sharma',
          email: data.user.email,
          role: 'customer',
        });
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
      const { data, error } = await supabase.auth.signUp({
        email,
        password: pass,
        options: {
          data: { full_name: fullName, role: 'customer', phone_number: phoneNumber },
        },
      });
      if (error) throw error;
      if (data.user) {
        setUser({
          id: data.user.id,
          fullName,
          email: data.user.email,
          phoneNumber,
          role: 'customer',
        });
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
    setUser(null);
  };

  const setDemoUser = () => {
    setUser({
      id: 'demo-customer-1',
      fullName: 'Rahul Sharma (VIP Shopper)',
      email: 'customer@dukanbari.com',
      phoneNumber: '+91 9876543210',
      role: 'customer',
    });
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut, setDemoUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
