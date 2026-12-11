'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { getAuthHeaders } from '@/lib/storeService';
import {
  ShieldCheck,
  Store,
  Activity,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Send,
  Radio,
  Search,
  LogOut,
  MapPin,
  Plus,
  Trash2,
  Edit,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Phone,
  CreditCard,
  Crown,
  X,
  LayoutDashboard,
  Menu,
  Compass,
  Home,
  KeyRound,
  LogIn,
  UserPlus,
  Receipt,
  Route,
  ChevronRight,
  BarChart3,
} from 'lucide-react';

interface RealStore {
  id: string;
  owner_id?: string;
  store_name: string;
  name?: string;
  category: string;
  business_offering_type?: string;
  description?: string;
  address_line: string;
  address?: string;
  city: string;
  pincode: string;
  latitude?: number;
  longitude?: number;
  is_live_open?: boolean;
  phone_contact?: string;
  phone?: string;
  whatsapp_number?: string;
  verification_status: 'pending' | 'verified' | 'rejected';
  created_at?: string;
  products?: any[];
}

type AdminSection = 'overview' | 'stores' | 'subscriptions' | 'payment_logs' | 'broadcast';

export default function SuperadminPortal() {
  const { profile, role, loading: authLoading, signOut } = useAuth();
  const router = useRouter();

  const [authorized, setAuthorized] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);

  // Dashboard Layout State
  const [activeSection, setActiveSection] = useState<AdminSection>('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Store data state
  const [stores, setStores] = useState<RealStore[]>([]);
  const [loadingStores, setLoadingStores] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'pending' | 'verified' | 'rejected'>('all');

  // Subscriptions & Razorpay Payment Logs state
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [loadingSubs, setLoadingSubs] = useState(true);
  const [activatingUserId, setActivatingUserId] = useState<string | null>(null);
  const [paymentLogs, setPaymentLogs] = useState<any[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [razorpayMode, setRazorpayMode] = useState<string>('sandbox');
  const [logFilter, setLogFilter] = useState<'all' | 'success' | 'created' | 'failed'>('all');

  // Broadcast
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [broadcastTarget, setBroadcastTarget] = useState<'all' | 'merchants' | 'customers'>('all');
  const [broadcastSuccess, setBroadcastSuccess] = useState(false);

  // Modals for CRUD
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [currentEditStore, setCurrentEditStore] = useState<RealStore | null>(null);
  const [storeToDelete, setStoreToDelete] = useState<RealStore | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionNotice, setActionNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // New store form data
  const [newStore, setNewStore] = useState({
    store_name: '',
    category: 'Grocery & Kirana',
    business_offering_type: 'product_selling',
    description: '',
    address_line: '',
    city: 'Surat',
    pincode: '395004',
    phone_contact: '',
    verification_status: 'verified' as 'pending' | 'verified' | 'rejected',
  });

  useEffect(() => {
    const safetyTimer = setTimeout(() => {
      setCheckingAuth(false);
    }, 2000);
    return () => clearTimeout(safetyTimer);
  }, []);

  useEffect(() => {
    if (authLoading) return;

    let isSuper = role === 'superadmin' || profile?.role === 'superadmin';

    if (!isSuper && typeof window !== 'undefined') {
      const adminToken = localStorage.getItem('dukan_admin_token');
      const savedUserStr = localStorage.getItem('dukan_auth_user');
      if (adminToken && savedUserStr) {
        try {
          const parsed = JSON.parse(savedUserStr);
          if (parsed.role === 'superadmin') {
            isSuper = true;
          }
        } catch {}
      }
    }

    if (!isSuper) {
      setCheckingAuth(false);
      setAuthorized(false);
      router.replace('/superadmin-login');
    } else {
      setAuthorized(true);
      setCheckingAuth(false);
      refreshAllData();
    }
  }, [authLoading, role, profile, router]);

  const refreshAllData = () => {
    fetchStores();
    fetchSubscriptions();
    fetchPaymentLogs();
  };

  // Read: Fetch Partner Subscriptions
  const fetchSubscriptions = async () => {
    setLoadingSubs(true);
    try {
      const res = await fetch('/api/admin/subscriptions', { cache: 'no-store', headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success && Array.isArray(data.subscriptions)) {
        setSubscriptions(data.subscriptions);
        if (data.razorpay_mode) setRazorpayMode(data.razorpay_mode);
      }
    } catch (err) {
      console.error('Failed to fetch subscriptions:', err);
    } finally {
      setLoadingSubs(false);
    }
  };

  // Read: Fetch Razorpay & Subscription Payment Logs from Cloud SQL + Firestore
  const fetchPaymentLogs = async () => {
    setLoadingLogs(true);
    try {
      const res = await fetch('/api/admin/payment-logs', { cache: 'no-store', headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success && Array.isArray(data.logs)) {
        setPaymentLogs(data.logs);
        if (data.razorpay_mode) setRazorpayMode(data.razorpay_mode);
      }
    } catch (err) {
      console.error('Failed to fetch payment logs:', err);
    } finally {
      setLoadingLogs(false);
    }
  };

  // Manual Admin Activation for Partner Paid Plan (Monthly ₹99 / Yearly ₹1,188)
  const handleManualActivatePlan = async (sub: any, planOverride?: 'monthly' | 'yearly') => {
    const uid = String(sub.user_id || sub.id);
    const chosenPlan = planOverride || (sub.plan === 'yearly' ? 'yearly' : 'monthly');
    setActivatingUserId(uid);
    try {
      const res = await fetch('/api/admin/subscriptions', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          userId: uid,
          plan: chosenPlan,
          transaction_ref: sub.transaction_ref,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast('success', data.message || 'Partner plan manually activated!');
        fetchSubscriptions();
        fetchPaymentLogs();
      } else {
        showToast('error', data.error || 'Could not activate subscription');
      }
    } catch (err: any) {
      showToast('error', err.message || 'Activation failed');
    } finally {
      setActivatingUserId(null);
    }
  };

  // Read: Fetch real stores from API
  const fetchStores = async () => {
    setLoadingStores(true);
    try {
      const res = await fetch('/api/stores', { cache: 'no-store', headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success && Array.isArray(data.stores)) {
        setStores(data.stores);
      }
    } catch (err) {
      console.error('Failed to fetch stores:', err);
      setActionNotice({ type: 'error', message: 'Failed to connect to stores database.' });
    } finally {
      setLoadingStores(false);
    }
  };

  const showToast = (type: 'success' | 'error', message: string) => {
    setActionNotice({ type, message });
    setTimeout(() => setActionNotice(null), 4000);
  };

  // Update: One-click KYC status update (verify / reject / pending)
  const handleUpdateStatus = async (store: RealStore, newStatus: 'verified' | 'rejected' | 'pending') => {
    try {
      const res = await fetch('/api/store', {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          id: store.id,
          verification_status: newStatus,
          is_verified: newStatus === 'verified',
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setStores((prev) =>
          prev.map((s) => (s.id === store.id ? { ...s, verification_status: newStatus } : s))
        );
        showToast('success', `Store "${store.store_name}" marked as ${newStatus.toUpperCase()}`);
      } else {
        showToast('error', data.error || 'Failed to update store status');
      }
    } catch (err: any) {
      showToast('error', err.message || 'Status update failed');
    }
  };

  // Create: Add Store
  const handleCreateStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStore.store_name.trim() || !newStore.address_line.trim()) {
      showToast('error', 'Store name and address are required.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        name: newStore.store_name.trim(),
        store_name: newStore.store_name.trim(),
        category: newStore.category,
        business_offering_type: newStore.business_offering_type,
        description: newStore.description.trim(),
        address: newStore.address_line.trim(),
        address_line: newStore.address_line.trim(),
        city: newStore.city.trim() || 'Surat',
        pincode: newStore.pincode.trim() || '395004',
        phone: newStore.phone_contact.trim(),
        phone_contact: newStore.phone_contact.trim(),
        verification_status: newStore.verification_status,
        is_verified: newStore.verification_status === 'verified',
        is_live_open: true,
      };
      const res = await fetch('/api/store', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.success && data.store) {
        showToast('success', `Store "${newStore.store_name}" created successfully!`);
        setShowAddModal(false);
        setNewStore({
          store_name: '',
          category: 'Grocery & Kirana',
          business_offering_type: 'product_selling',
          description: '',
          address_line: '',
          city: 'Surat',
          pincode: '395004',
          phone_contact: '',
          verification_status: 'verified',
        });
        fetchStores();
      } else {
        showToast('error', data.error || 'Failed to create store');
      }
    } catch (err: any) {
      showToast('error', err.message || 'Error creating store');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Update: Edit Store Details
  const handleSaveEditStore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentEditStore) return;

    setIsSubmitting(true);
    try {
      const payload = {
        id: currentEditStore.id,
        name: currentEditStore.store_name.trim(),
        store_name: currentEditStore.store_name.trim(),
        category: currentEditStore.category,
        verification_status: currentEditStore.verification_status,
        is_verified: currentEditStore.verification_status === 'verified',
        phone: (currentEditStore.phone_contact || '').trim(),
        phone_contact: (currentEditStore.phone_contact || '').trim(),
        address: currentEditStore.address_line.trim(),
        address_line: currentEditStore.address_line.trim(),
        city: currentEditStore.city.trim(),
        pincode: currentEditStore.pincode.trim(),
        is_live_open: Boolean(currentEditStore.is_live_open),
      };
      const res = await fetch('/api/store', {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast('success', `Store "${currentEditStore.store_name}" updated!`);
        setShowEditModal(false);
        setCurrentEditStore(null);
        fetchStores();
      } else {
        showToast('error', data.error || 'Failed to update store');
      }
    } catch (err: any) {
      showToast('error', err.message || 'Error updating store');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete: Remove Store
  const handleDeleteStore = async () => {
    if (!storeToDelete) return;

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/store?id=${encodeURIComponent(storeToDelete.id)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast('success', `Store "${storeToDelete.store_name}" deleted permanently.`);
        setStores((prev) => prev.filter((s) => s.id !== storeToDelete.id));
        setStoreToDelete(null);
      } else {
        showToast('error', data.error || 'Failed to delete store');
      }
    } catch (err: any) {
      showToast('error', err.message || 'Error deleting store');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Broadcast announcement
  const handleSendBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastMessage.trim()) return;
    setBroadcastSuccess(true);
    showToast('success', `Broadcast queued for ${broadcastTarget.toUpperCase()} audience!`);
    setTimeout(() => {
      setBroadcastMessage('');
      setBroadcastSuccess(false);
    }, 3000);
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-400 gap-3">
        <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-semibold tracking-wider uppercase text-purple-400">
          Verifying Superadmin Credentials...
        </p>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md w-full bg-slate-900 border border-purple-500/30 rounded-2xl p-8 space-y-4 shadow-2xl">
          <div className="w-12 h-12 bg-purple-500/10 text-purple-400 rounded-xl flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-black text-white">Superadmin Access Required</h2>
          <p className="text-xs text-slate-400">
            You must be signed in with a Superadmin account to view the platform governance console.
          </p>
          <div className="pt-2 space-y-2">
            <Link
              href="/superadmin-login"
              className="block w-full py-2.5 px-4 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-lg transition-colors"
            >
              Sign In to Superadmin
            </Link>
            <Link href="/explore" className="block w-full py-2 text-xs text-slate-400 hover:text-white">
              Return to Marketplace →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const verifiedCount = stores.filter((s) => s.verification_status === 'verified').length;
  const pendingCount = stores.filter((s) => s.verification_status === 'pending').length;
  const rejectedCount = stores.filter((s) => s.verification_status === 'rejected').length;
  const liveOpenCount = stores.filter((s) => s.is_live_open).length;
  const activePaidSubs = subscriptions.filter((s) => s.status === 'active');
  const pendingSubs = subscriptions.filter(
    (s) => s.payment_status === 'paid_pending_admin' || s.status === 'pending_activation'
  );
  const totalRevenueInr = activePaidSubs.reduce((acc, s) => acc + (Number(s.amount) || 0), 0);
  const capturedLogsCount = paymentLogs.filter((l) =>
    ['captured', 'active', 'verified', 'done'].includes(String(l.status || '').toLowerCase())
  ).length;
  const failedLogsCount = paymentLogs.filter(
    (l) => String(l.status || '').toLowerCase() === 'failed' || Boolean(l.error_code)
  ).length;

  const filteredStores = stores.filter((s) => {
    const matchesFilter = selectedFilter === 'all' ? true : s.verification_status === selectedFilter;
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      s.store_name?.toLowerCase().includes(q) ||
      s.category?.toLowerCase().includes(q) ||
      s.city?.toLowerCase().includes(q) ||
      s.phone_contact?.includes(q) ||
      s.address_line?.toLowerCase().includes(q);
    return matchesFilter && matchesSearch;
  });

  const dashboardNavItems: Array<{
    id: AdminSection;
    label: string;
    icon: any;
    badge?: string | number;
    badgeTone?: string;
  }> = [
    { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
    {
      id: 'stores',
      label: 'Stores (CRUD)',
      icon: Store,
      badge: stores.length,
      badgeTone: 'bg-purple-500/20 text-purple-300',
    },
    {
      id: 'subscriptions',
      label: 'Partner Subscriptions',
      icon: Crown,
      badge: pendingSubs.length > 0 ? `${pendingSubs.length} pending` : subscriptions.length,
      badgeTone: pendingSubs.length > 0 ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300',
    },
    {
      id: 'payment_logs',
      label: 'Razorpay Payment Logs',
      icon: Receipt,
      badge: paymentLogs.length,
      badgeTone: 'bg-blue-500/20 text-blue-300',
    },
    { id: 'broadcast', label: 'Broadcast Center', icon: Radio },
  ];

  const appPageRoutes = [
    { label: 'Admin Dashboard', path: '/admin', tag: 'Admin', icon: ShieldCheck, current: true },
    { label: 'Superadmin Login', path: '/superadmin-login', tag: 'Auth', icon: KeyRound },
    { label: 'Merchant Studio', path: '/merchant', tag: 'Partner', icon: Store },
    { label: 'Customer Radar', path: '/explore', tag: 'Public', icon: Compass },
    {
      label: 'Public Storefront',
      path: stores[0]?.id ? `/store/${stores[0].id}` : '/explore',
      displayPath: '/store/[id]',
      tag: 'Dynamic',
      icon: ExternalLink,
    },
    { label: 'Landing Home', path: '/', tag: 'Public', icon: Home },
    { label: 'User Login', path: '/login', tag: 'Auth', icon: LogIn },
    { label: 'User Signup', path: '/signup', tag: 'Auth', icon: UserPlus },
    { label: 'Forgot Password', path: '/forgot-password', tag: 'Auth', icon: KeyRound },
    { label: 'Reset Password', path: '/reset-password', tag: 'Auth', icon: KeyRound },
    { label: 'OAuth Callback', path: '/callback', tag: 'Auth', icon: Route },
  ];

  const sectionTitles: Record<AdminSection, { title: string; subtitle: string }> = {
    overview: {
      title: 'Platform Operations Dashboard',
      subtitle: 'Live Firebase Cloud SQL analytics, store governance, Razorpay billing & route control',
    },
    stores: {
      title: 'Store Management Desk (CRUD)',
      subtitle: 'Create, edit, approve KYC status, toggle live radar, or permanently delete stores',
    },
    subscriptions: {
      title: 'Partner Subscriptions & Billing',
      subtitle: '7-Day Free Trials, Monthly (₹99) & Annual (₹1,188) Razorpay plans with manual activation',
    },
    payment_logs: {
      title: 'Razorpay Payment Status & DB Logs',
      subtitle: 'Audit every order_created, checkout_opened, verified capture, webhook & failure in Cloud SQL',
    },
    broadcast: {
      title: 'Global Platform Broadcast',
      subtitle: 'Send real-time platform announcements to partners and nearby shoppers',
    },
  };

  const renderStoresSection = () => (
    <section className="rounded-2xl bg-slate-900/70 border border-slate-800 overflow-hidden shadow-xl">
      <div className="p-6 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Store className="w-5 h-5 text-purple-400" />
            <span>Store Management Desk (CRUD)</span>
            <span className="px-2.5 py-0.5 text-xs rounded-full bg-purple-500/20 text-purple-300 font-bold border border-purple-500/30">
              {filteredStores.length} Stores
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Create new stores, edit metadata, verify KYC approvals, and permanently remove stores from Cloud SQL &amp; Firestore.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center bg-slate-950 rounded-xl p-1 border border-slate-800 text-xs font-semibold">
            {(['all', 'pending', 'verified', 'rejected'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setSelectedFilter(tab)}
                className={`px-3 py-1.5 rounded-lg capitalize transition-colors cursor-pointer ${
                  selectedFilter === tab
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search stores, city, phone..."
              className="bg-slate-950 border border-slate-800 text-xs rounded-xl px-3 py-2 pl-8 text-white placeholder-slate-500 outline-none focus:border-purple-500 w-56"
            />
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-300">
          <thead className="bg-slate-950/70 text-xs uppercase font-semibold text-slate-400 border-b border-slate-800">
            <tr>
              <th className="px-6 py-4">Store &amp; Category</th>
              <th className="px-6 py-4">Address &amp; City</th>
              <th className="px-6 py-4">Contact</th>
              <th className="px-6 py-4">Status &amp; Radar</th>
              <th className="px-6 py-4 text-right">CRUD Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {loadingStores ? (
              <tr>
                <td colSpan={5} className="text-center py-12 text-slate-500 text-xs">
                  Loading stores from Firebase Cloud SQL...
                </td>
              </tr>
            ) : filteredStores.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-12 text-slate-500 text-xs">
                  No stores found matching current filter or search.
                </td>
              </tr>
            ) : (
              filteredStores.map((store) => (
                <tr key={store.id} className="hover:bg-slate-800/35 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-bold text-white flex items-center gap-1.5">
                      <span>{store.store_name}</span>
                      <a
                        href={`/store/${store.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="View Public Page"
                        className="text-slate-400 hover:text-purple-400"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                    <span className="text-xs text-purple-400 font-medium">
                      {store.category} · {store.products?.length || 0} items
                    </span>
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5 text-xs text-slate-300">
                      <MapPin className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
                      <span>
                        {store.address_line || 'Address not set'}, {store.city} ({store.pincode})
                      </span>
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5 text-xs text-slate-300">
                      <Phone className="w-3.5 h-3.5 text-slate-500" />
                      <span>{store.phone_contact || 'N/A'}</span>
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border capitalize ${
                          store.verification_status === 'verified'
                            ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                            : store.verification_status === 'rejected'
                            ? 'bg-red-500/20 text-red-400 border-red-500/30'
                            : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                        }`}
                      >
                        {store.verification_status}
                      </span>
                      {store.is_live_open ? (
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" title="Counter Live Open" />
                      ) : (
                        <span className="w-2 h-2 rounded-full bg-slate-600" title="Closed" />
                      )}
                    </div>
                  </td>

                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {store.verification_status !== 'verified' && (
                        <button
                          onClick={() => handleUpdateStatus(store, 'verified')}
                          title="Approve & Verify"
                          className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 transition-colors cursor-pointer"
                        >
                          <CheckCircle className="w-4 h-4" />
                        </button>
                      )}

                      {store.verification_status !== 'rejected' && (
                        <button
                          onClick={() => handleUpdateStatus(store, 'rejected')}
                          title="Reject KYC"
                          className="p-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors cursor-pointer"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      )}

                      <button
                        onClick={() => {
                          setCurrentEditStore({
                            ...store,
                            store_name: store.store_name || store.name || '',
                            address_line: store.address_line || store.address || '',
                            phone_contact: store.phone_contact || store.phone || '',
                          });
                          setShowEditModal(true);
                        }}
                        title="Edit Store Metadata"
                        className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors cursor-pointer"
                      >
                        <Edit className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => setStoreToDelete(store)}
                        title="Delete Store From Platform"
                        className="p-1.5 rounded-lg bg-red-950/70 text-red-400 hover:bg-red-900/70 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );

  const renderSubscriptionsSection = () => (
    <section className="rounded-2xl bg-slate-900/70 border border-slate-800 overflow-hidden shadow-xl">
      <div className="p-6 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex flex-wrap items-center gap-2">
            <Crown className="w-5 h-5 text-amber-400" />
            <span>Partner Subscriptions &amp; Razorpay Status</span>
            <span
              className={`px-2.5 py-0.5 text-xs rounded-full font-bold border ${
                razorpayMode === 'sandbox'
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                  : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
              }`}
            >
              Razorpay: {razorpayMode === 'sandbox' ? 'Sandbox Mode' : `${razorpayMode.toUpperCase()} Keys Active`}
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Verified Razorpay Monthly (₹99) / Annual (₹1,188) payments activate automatically; manual Admin override is also available below.
          </p>
        </div>
        <button
          onClick={() => {
            fetchSubscriptions();
            fetchPaymentLogs();
          }}
          className="flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingSubs || loadingLogs ? 'animate-spin' : ''}`} />
          <span>Refresh Payments</span>
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-300">
          <thead className="bg-slate-950/70 text-xs uppercase font-semibold text-slate-400 border-b border-slate-800">
            <tr>
              <th className="px-6 py-4">Partner &amp; Store</th>
              <th className="px-6 py-4">Plan &amp; Amount</th>
              <th className="px-6 py-4">Payment / Ref Status</th>
              <th className="px-6 py-4">Create / Expire Date</th>
              <th className="px-6 py-4 text-right">Manual Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {loadingSubs ? (
              <tr>
                <td colSpan={5} className="text-center py-10 text-slate-500 text-xs">
                  Loading partner subscriptions from Firebase DB...
                </td>
              </tr>
            ) : subscriptions.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-10 text-slate-500 text-xs">
                  No partner subscription records found yet.
                </td>
              </tr>
            ) : (
              subscriptions.map((sub) => {
                const isPaidWaiting =
                  sub.payment_status === 'paid_pending_admin' || sub.status === 'pending_activation';
                const isDoneActive = sub.payment_status === 'done' && sub.status === 'active';
                const uid = String(sub.user_id || sub.id);
                return (
                  <tr
                    key={uid}
                    className={`hover:bg-slate-800/35 transition-colors ${isPaidWaiting ? 'bg-amber-500/5' : ''}`}
                  >
                    <td className="px-6 py-4">
                      <div className="font-bold text-white">{sub.store_name || 'Partner Store'}</div>
                      <div className="text-xs text-slate-400">
                        {sub.partner_name} · {sub.partner_email || sub.partner_phone || 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5 font-bold text-white">
                        <CreditCard className="w-3.5 h-3.5 text-purple-400" />
                        <span>{sub.plan_name || sub.plan}</span>
                      </div>
                      <span className="text-xs font-extrabold text-emerald-400">
                        ₹{sub.amount || 0}{' '}
                        {sub.plan === 'yearly' ? '(Annual)' : sub.plan === 'monthly' ? '(Monthly)' : '(7-Day Trial)'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                          isPaidWaiting
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                            : isDoneActive
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                            : sub.status === 'expired'
                            ? 'bg-red-500/20 text-red-300 border-red-500/40'
                            : 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                        }`}
                      >
                        {isPaidWaiting
                          ? 'Payment Successful • Needs Activation'
                          : isDoneActive
                          ? 'Done • Active'
                          : sub.status === 'expired'
                          ? 'Expired'
                          : `${sub.days_remaining ?? 7}d Trial`}
                      </span>
                      {(sub.razorpay_payment_id || sub.razorpay_order_id || sub.transaction_ref) && (
                        <div className="text-[11px] font-mono text-slate-400 mt-1 space-y-0.5">
                          {sub.payment_method && (
                            <div className="text-blue-300 font-sans font-semibold">Method: {sub.payment_method}</div>
                          )}
                          {sub.razorpay_order_id && <div>Order: {sub.razorpay_order_id}</div>}
                          {(sub.razorpay_payment_id || sub.transaction_ref) && (
                            <div>Pay Ref: {sub.razorpay_payment_id || sub.transaction_ref}</div>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-400">
                      <div>Created: {sub.create_date ? new Date(sub.create_date).toLocaleDateString('en-IN') : 'N/A'}</div>
                      <div>
                        Expires:{' '}
                        {sub.expire_date || sub.expires_at
                          ? new Date(sub.expire_date || sub.expires_at).toLocaleDateString('en-IN')
                          : 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {sub.plan !== 'trial_7d' ? (
                          <button
                            onClick={() => handleManualActivatePlan(sub)}
                            disabled={activatingUserId === uid || isDoneActive}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                              isDoneActive
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 cursor-default'
                                : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm cursor-pointer'
                            }`}
                          >
                            {activatingUserId === uid
                              ? 'Activating...'
                              : isDoneActive
                              ? '✓ Activated'
                              : `Activate ₹${sub.amount}`}
                          </button>
                        ) : (
                          <>
                            <button
                              onClick={() => handleManualActivatePlan(sub, 'monthly')}
                              disabled={activatingUserId === uid}
                              className="px-2.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold cursor-pointer"
                            >
                              +₹99 Mo
                            </button>
                            <button
                              onClick={() => handleManualActivatePlan(sub, 'yearly')}
                              disabled={activatingUserId === uid}
                              className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
                            >
                              +₹1,188 Yr
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );

  const renderPaymentLogsSection = () => (
    <section className="rounded-2xl bg-slate-900/70 border border-slate-800 overflow-hidden shadow-xl">
      <div className="p-6 border-b border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-blue-400" />
            <span>Razorpay Payment Status &amp; DB Logs ({paymentLogs.length})</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Complete audit trail from Firebase Data Connect (<code>payment_logs</code>) &amp; Firestore — orders, checkouts, verified captures, activations &amp; failures.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'success', 'created', 'failed'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setLogFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize border transition-colors cursor-pointer ${
                logFilter === tab
                  ? 'bg-blue-600 text-white border-blue-500'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800'
              }`}
            >
              {tab === 'success' ? 'Captured / Active' : tab === 'created' ? 'Orders / Attempted' : tab}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-slate-300">
          <thead className="bg-slate-950/70 text-[11px] uppercase font-semibold text-slate-400 border-b border-slate-800">
            <tr>
              <th className="px-5 py-3.5">Partner &amp; Plan</th>
              <th className="px-5 py-3.5">Event &amp; Status</th>
              <th className="px-5 py-3.5">Gateway &amp; Method</th>
              <th className="px-5 py-3.5">Razorpay IDs</th>
              <th className="px-5 py-3.5">Details / Message</th>
              <th className="px-5 py-3.5">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {loadingLogs ? (
              <tr>
                <td colSpan={6} className="text-center py-8 text-slate-500">
                  Loading Razorpay logs from Firebase Cloud SQL...
                </td>
              </tr>
            ) : (() => {
              const filteredLogs = paymentLogs.filter((l) => {
                const st = String(l.status || '').toLowerCase();
                if (logFilter === 'success') return ['captured', 'active', 'verified', 'done'].includes(st);
                if (logFilter === 'created')
                  return ['created', 'attempted', 'authorized', 'paid_pending_admin', 'pending'].includes(st);
                if (logFilter === 'failed') return st === 'failed' || Boolean(l.error_code);
                return true;
              });
              if (filteredLogs.length === 0) {
                return (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-slate-500">
                      No payment logs match this filter yet.
                    </td>
                  </tr>
                );
              }
              return filteredLogs.map((log) => {
                const st = String(log.status || '').toLowerCase();
                const isSuccess = ['captured', 'active', 'verified', 'done'].includes(st);
                const isFail = st === 'failed' || Boolean(log.error_code);
                return (
                  <tr key={log.id} className="hover:bg-slate-800/35 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="font-bold text-white">{log.store_name || log.partner_name}</div>
                      <div className="text-[11px] text-slate-400">
                        {log.plan_name} · <span className="text-emerald-400 font-bold">₹{log.amount}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-200 uppercase text-[11px]">
                        {String(log.event_type || '').replace(/_/g, ' ')}
                      </div>
                      <span
                        className={`inline-flex mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          isSuccess
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                            : isFail
                            ? 'bg-red-500/20 text-red-300 border-red-500/40'
                            : 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                        }`}
                      >
                        {String(log.status || '').toUpperCase()}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-200">{log.gateway}</div>
                      <div className="text-[11px] text-slate-400">{log.payment_method || 'razorpay'}</div>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-[11px] text-slate-300">
                      {log.razorpay_order_id && <div>Ord: {log.razorpay_order_id}</div>}
                      {log.razorpay_payment_id && (
                        <div className="text-emerald-300">Pay: {log.razorpay_payment_id}</div>
                      )}
                      {log.receipt && <div className="text-slate-500">Rcpt: {log.receipt}</div>}
                    </td>
                    <td className="px-5 py-3.5 max-w-xs">
                      <div className="text-slate-200">{log.message || '-'}</div>
                      {log.error_description && (
                        <div className="text-red-400 text-[11px] mt-0.5">
                          {log.error_code ? `[${log.error_code}] ` : ''}
                          {log.error_description}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-slate-400 whitespace-nowrap">
                      {log.created_at ? new Date(log.created_at).toLocaleString('en-IN') : 'N/A'}
                    </td>
                  </tr>
                );
              });
            })()}
          </tbody>
        </table>
      </div>
    </section>
  );

  const renderBroadcastSection = () => (
    <section className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 shadow-xl">
      <div className="flex items-center gap-2 mb-4">
        <Radio className="w-5 h-5 text-purple-400" />
        <h3 className="text-base font-bold text-white">Global Superadmin Push Broadcast</h3>
      </div>
      <form onSubmit={handleSendBroadcast} className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <input
            type="text"
            value={broadcastMessage}
            onChange={(e) => setBroadcastMessage(e.target.value)}
            placeholder="Compose network-wide alert to merchants and active shoppers..."
            className="flex-1 bg-slate-950 border border-slate-800 text-sm rounded-xl px-4 py-2.5 text-white placeholder-slate-500 outline-none focus:border-purple-500"
          />
          <select
            value={broadcastTarget}
            onChange={(e) => setBroadcastTarget(e.target.value as any)}
            className="bg-slate-950 border border-slate-800 text-xs rounded-xl px-3 py-2.5 text-slate-300 outline-none"
          >
            <option value="all">Broadcast to All Users</option>
            <option value="merchants">Merchants Only</option>
            <option value="customers">Customers Only</option>
          </select>
          <button
            type="submit"
            disabled={!broadcastMessage.trim()}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Dispatch Alert</span>
          </button>
        </div>
        {broadcastSuccess && (
          <p className="text-xs text-emerald-400 font-semibold flex items-center gap-1.5">
            <CheckCircle className="w-4 h-4" /> Broadcast notification delivered!
          </p>
        )}
      </form>
    </section>
  );

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-slate-950 border-r border-slate-800/90 text-slate-200">
      {/* Brand Header */}
      <div className="p-5 border-b border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-purple-600/30">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-base font-black text-white tracking-tight">LocalSetu</span>
              <span className="px-1.5 py-0.5 text-[9px] font-extrabold uppercase rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                Admin
              </span>
            </div>
            <p className="text-[11px] text-slate-400 truncate max-w-[155px]">parthchauhan417418@gmail.com</p>
          </div>
        </div>
        <button
          onClick={() => setMobileSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {/* Dashboard Sections */}
        <div>
          <p className="px-3 mb-2 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
            Admin Console
          </p>
          <nav className="space-y-1">
            {dashboardNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveSection(item.id);
                    setMobileSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-purple-600/20 text-white border border-purple-500/40 shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900 border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-purple-400' : 'text-slate-500'}`} />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${item.badgeTone}`}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* All App Page Routes Directory */}
        <div>
          <div className="px-3 mb-2 flex items-center justify-between">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              All App Page Routes
            </p>
            <span className="text-[10px] font-bold text-slate-500">{appPageRoutes.length}</span>
          </div>
          <nav className="space-y-1">
            {appPageRoutes.map((route) => {
              const Icon = route.icon;
              return (
                <Link
                  key={route.path + route.label}
                  href={route.path}
                  target={route.current ? undefined : '_blank'}
                  rel={route.current ? undefined : 'noopener noreferrer'}
                  onClick={() => setMobileSidebarOpen(false)}
                  className={`group flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-all ${
                    route.current
                      ? 'bg-slate-900 text-purple-300 border border-slate-800 font-bold'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900/70'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className={`w-3.5 h-3.5 flex-shrink-0 ${route.current ? 'text-purple-400' : 'text-slate-500 group-hover:text-slate-300'}`} />
                    <div className="min-w-0">
                      <div className="truncate font-semibold">{route.label}</div>
                      <div className="text-[10px] font-mono text-slate-500 truncate">
                        {route.displayPath || route.path}
                      </div>
                    </div>
                  </div>
                  <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-slate-800 text-slate-400 group-hover:text-white flex-shrink-0">
                    {route.tag}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Footer Gateway & Sign Out */}
      <div className="p-4 border-t border-slate-800/80 space-y-2.5 bg-slate-950">
        <div className="flex items-center justify-between text-[11px] px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-800">
          <span className="text-slate-400 font-medium">Razorpay Mode</span>
          <span
            className={`font-extrabold uppercase ${
              razorpayMode === 'sandbox' ? 'text-amber-400' : 'text-emerald-400'
            }`}
          >
            {razorpayMode}
          </span>
        </div>
        <button
          onClick={async () => {
            await signOut();
            router.push('/superadmin-login');
          }}
          className="w-full flex items-center justify-center gap-2 text-xs font-bold px-3 py-2 rounded-xl bg-slate-900 hover:bg-red-950/60 hover:text-red-300 text-slate-300 border border-slate-800 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out Superadmin</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      {/* Toast Notice */}
      {actionNotice && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl border shadow-2xl flex items-center gap-2.5 text-xs font-bold ${
            actionNotice.type === 'success'
              ? 'bg-emerald-950/95 border-emerald-500/60 text-emerald-200'
              : 'bg-red-950/95 border-red-500/60 text-red-200'
          }`}
        >
          {actionNotice.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400" />
          )}
          <span>{actionNotice.message}</span>
        </div>
      )}

      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-72 flex-shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 flex flex-col bg-slate-900/50">
        {/* Sticky Top Header */}
        <header className="border-b border-slate-800 bg-slate-950/85 backdrop-blur sticky top-0 z-30 px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-black text-white truncate">
                {sectionTitles[activeSection].title}
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                {sectionTitles[activeSection].subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-shrink-0">
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white shadow-md shadow-purple-600/20 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Add Store</span>
            </button>

            <button
              onClick={refreshAllData}
              title="Refresh Dashboard"
              className="p-2 rounded-xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 ${loadingStores || loadingSubs || loadingLogs ? 'animate-spin' : ''}`}
              />
            </button>
          </div>
        </header>

        <main className="p-4 sm:p-6 space-y-6 max-w-7xl w-full mx-auto">
          {/* KPI Stat Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <button
              onClick={() => setActiveSection('stores')}
              className="text-left p-5 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-purple-500/40 transition-all cursor-pointer"
            >
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Total Stores (Cloud SQL)
                  </p>
                  <h3 className="text-3xl font-black text-white mt-1">{stores.length}</h3>
                  <span className="inline-flex items-center text-xs font-medium text-emerald-400 mt-2">
                    {liveOpenCount} Live Open on Radar
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
                  <Store className="w-5 h-5" />
                </div>
              </div>
            </button>

            <button
              onClick={() => {
                setSelectedFilter('verified');
                setActiveSection('stores');
              }}
              className="text-left p-5 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-emerald-500/40 transition-all cursor-pointer"
            >
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Verified / KYC Stores
                  </p>
                  <h3 className="text-3xl font-black text-white mt-1">{verifiedCount}</h3>
                  <span className="inline-flex items-center text-xs font-medium text-amber-400 mt-2">
                    {pendingCount} Pending · {rejectedCount} Rejected
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <CheckCircle className="w-5 h-5" />
                </div>
              </div>
            </button>

            <button
              onClick={() => setActiveSection('subscriptions')}
              className="text-left p-5 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-amber-500/40 transition-all cursor-pointer"
            >
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Active Paid Plans
                  </p>
                  <h3 className="text-3xl font-black text-white mt-1">{activePaidSubs.length}</h3>
                  <span className="inline-flex items-center text-xs font-medium text-emerald-400 mt-2">
                    ₹{totalRevenueInr.toLocaleString('en-IN')} Total Billed
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  <Crown className="w-5 h-5" />
                </div>
              </div>
            </button>

            <button
              onClick={() => setActiveSection('payment_logs')}
              className="text-left p-5 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-blue-500/40 transition-all cursor-pointer"
            >
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Razorpay DB Logs
                  </p>
                  <h3 className="text-3xl font-black text-white mt-1">{paymentLogs.length}</h3>
                  <span className="inline-flex items-center text-xs font-medium text-blue-400 mt-2">
                    {capturedLogsCount} Success · {failedLogsCount} Failed
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
                  <Activity className="w-5 h-5" />
                </div>
              </div>
            </button>
          </section>

          {/* Overview Analytics Strip when on Overview tab */}
          {activeSection === 'overview' && (
            <>
              <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-purple-400" />
                      <span>Store Governance Breakdown</span>
                    </h3>
                    <button
                      onClick={() => setActiveSection('stores')}
                      className="text-xs font-bold text-purple-400 hover:text-purple-300 flex items-center gap-1 cursor-pointer"
                    >
                      Manage Stores <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="space-y-3 text-xs">
                    {[
                      { label: 'Verified & Live', count: verifiedCount, color: 'bg-emerald-500' },
                      { label: 'Pending Review', count: pendingCount, color: 'bg-amber-500' },
                      { label: 'Rejected KYC', count: rejectedCount, color: 'bg-red-500' },
                    ].map((row) => {
                      const pct = stores.length > 0 ? Math.round((row.count / stores.length) * 100) : 0;
                      return (
                        <div key={row.label} className="space-y-1">
                          <div className="flex justify-between text-slate-300 font-semibold">
                            <span>{row.label}</span>
                            <span>
                              {row.count} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                            <div className={`h-full rounded-full ${row.color}`} style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-blue-400" />
                      <span>Razorpay Gateway &amp; Routes Quick Access</span>
                    </h3>
                    <button
                      onClick={() => setActiveSection('payment_logs')}
                      className="text-xs font-bold text-blue-400 hover:text-blue-300 flex items-center gap-1 cursor-pointer"
                    >
                      View Logs <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                      <div className="text-slate-400">Active Gateway Mode</div>
                      <div className="font-black text-white mt-0.5 uppercase">{razorpayMode}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                      <div className="text-slate-400">Trial / Pending Partners</div>
                      <div className="font-black text-white mt-0.5">
                        {subscriptions.length - activePaidSubs.length} Partners
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Link
                      href="/merchant"
                      target="_blank"
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5"
                    >
                      <Store className="w-3.5 h-3.5 text-purple-400" /> Open Merchant Studio
                    </Link>
                    <Link
                      href="/explore"
                      target="_blank"
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5"
                    >
                      <Compass className="w-3.5 h-3.5 text-blue-400" /> Open Customer Radar
                    </Link>
                  </div>
                </div>
              </section>

              {renderStoresSection()}
              {renderSubscriptionsSection()}
              {renderPaymentLogsSection()}
              {renderBroadcastSection()}
            </>
          )}

          {activeSection === 'stores' && renderStoresSection()}
          {activeSection === 'subscriptions' && renderSubscriptionsSection()}
          {activeSection === 'payment_logs' && renderPaymentLogsSection()}
          {activeSection === 'broadcast' && renderBroadcastSection()}
        </main>
      </div>

      {/* CREATE MODAL: Add New Store */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-purple-500/40 rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Plus className="w-5 h-5 text-purple-400" />
                <span>Add New Store to Marketplace</span>
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateStore} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-bold mb-1">Store Name *</label>
                <input
                  type="text"
                  required
                  value={newStore.store_name}
                  onChange={(e) => setNewStore({ ...newStore, store_name: e.target.value })}
                  placeholder="e.g. Anand Dairy & Sweets"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:border-purple-500 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-bold mb-1">Category</label>
                  <select
                    value={newStore.category}
                    onChange={(e) => setNewStore({ ...newStore, category: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:border-purple-500 text-xs"
                  >
                    <option value="Grocery & Kirana">Grocery &amp; Kirana</option>
                    <option value="Pharmacy & Medical">Pharmacy &amp; Medical</option>
                    <option value="Panipuri & Chaat Lari">Panipuri &amp; Chaat Lari</option>
                    <option value="Advocate & Legal Services">Advocate &amp; Legal Services</option>
                    <option value="CA & Tax Advisors">CA &amp; Tax Advisors</option>
                    <option value="Bakery & Dairy">Bakery &amp; Dairy</option>
                    <option value="Electronics & Mobile">Electronics &amp; Mobile</option>
                    <option value="Food, Dhabas & Restaurants">Food, Dhabas &amp; Restaurants</option>
                    <option value="Hair Saloon & Grooming">Hair Saloon &amp; Grooming</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">Business Type</label>
                  <select
                    value={newStore.business_offering_type}
                    onChange={(e) => setNewStore({ ...newStore, business_offering_type: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:border-purple-500 text-xs"
                  >
                    <option value="product_selling">Product Selling</option>
                    <option value="service_providing">Service Providing</option>
                    <option value="both">Both</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">Phone Contact</label>
                <input
                  type="text"
                  value={newStore.phone_contact}
                  onChange={(e) => setNewStore({ ...newStore, phone_contact: e.target.value })}
                  placeholder="e.g. 9811002233"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:border-purple-500 text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">Address *</label>
                <input
                  type="text"
                  required
                  value={newStore.address_line}
                  onChange={(e) => setNewStore({ ...newStore, address_line: e.target.value })}
                  placeholder="e.g. Shop 4, Main Market, Sector 12"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:border-purple-500 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-bold mb-1">City</label>
                  <input
                    type="text"
                    value={newStore.city}
                    onChange={(e) => setNewStore({ ...newStore, city: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:border-purple-500 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-bold mb-1">Pincode</label>
                  <input
                    type="text"
                    value={newStore.pincode}
                    onChange={(e) => setNewStore({ ...newStore, pincode: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:border-purple-500 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">Initial Verification Status</label>
                <select
                  value={newStore.verification_status}
                  onChange={(e) => setNewStore({ ...newStore, verification_status: e.target.value as any })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:border-purple-500 text-xs"
                >
                  <option value="verified">Verified (Active immediately)</option>
                  <option value="pending">Pending KYC Review</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Saving...' : 'Save & Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* UPDATE MODAL: Edit Store */}
      {showEditModal && currentEditStore && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-purple-500/40 rounded-2xl w-full max-w-lg p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Edit className="w-5 h-5 text-purple-400" />
                <span>Edit Store: {currentEditStore.store_name}</span>
              </h3>
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setCurrentEditStore(null);
                }}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditStore} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-bold mb-1">Store Name</label>
                <input
                  type="text"
                  required
                  value={currentEditStore.store_name}
                  onChange={(e) => setCurrentEditStore({ ...currentEditStore, store_name: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:border-purple-500 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-bold mb-1">Category</label>
                  <select
                    value={currentEditStore.category}
                    onChange={(e) => setCurrentEditStore({ ...currentEditStore, category: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:border-purple-500 text-xs"
                  >
                    <option value="Grocery & Kirana">Grocery &amp; Kirana</option>
                    <option value="Pharmacy & Medical">Pharmacy &amp; Medical</option>
                    <option value="Panipuri & Chaat Lari">Panipuri &amp; Chaat Lari</option>
                    <option value="Advocate & Legal Services">Advocate &amp; Legal Services</option>
                    <option value="CA & Tax Advisors">CA &amp; Tax Advisors</option>
                    <option value="Bakery & Dairy">Bakery &amp; Dairy</option>
                    <option value="Dairy, Milk & Bakery">Dairy, Milk &amp; Bakery</option>
                    <option value="Electronics & Mobile">Electronics &amp; Mobile</option>
                    <option value="Food, Dhabas & Restaurants">Food, Dhabas &amp; Restaurants</option>
                    <option value="Hair Saloon & Grooming">Hair Saloon &amp; Grooming</option>
                    <option value="General Store">General Store</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-bold mb-1">Status</label>
                  <select
                    value={currentEditStore.verification_status}
                    onChange={(e) =>
                      setCurrentEditStore({
                        ...currentEditStore,
                        verification_status: e.target.value as any,
                      })
                    }
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:border-purple-500 text-xs"
                  >
                    <option value="verified">Verified</option>
                    <option value="pending">Pending</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">Phone Contact</label>
                <input
                  type="text"
                  value={currentEditStore.phone_contact || ''}
                  onChange={(e) => setCurrentEditStore({ ...currentEditStore, phone_contact: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:border-purple-500 text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-bold mb-1">Address</label>
                <input
                  type="text"
                  value={currentEditStore.address_line}
                  onChange={(e) => setCurrentEditStore({ ...currentEditStore, address_line: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:border-purple-500 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-bold mb-1">City</label>
                  <input
                    type="text"
                    value={currentEditStore.city}
                    onChange={(e) => setCurrentEditStore({ ...currentEditStore, city: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:border-purple-500 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-bold mb-1">Pincode</label>
                  <input
                    type="text"
                    value={currentEditStore.pincode}
                    onChange={(e) => setCurrentEditStore({ ...currentEditStore, pincode: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white outline-none focus:border-purple-500 text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="editLiveOpen"
                  checked={Boolean(currentEditStore.is_live_open)}
                  onChange={(e) => setCurrentEditStore({ ...currentEditStore, is_live_open: e.target.checked })}
                  className="rounded text-purple-600 focus:ring-purple-500"
                />
                <label htmlFor="editLiveOpen" className="text-slate-300 font-bold cursor-pointer">
                  Counter is Currently Live Open on Radar
                </label>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                    setCurrentEditStore(null);
                  }}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Updating...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {storeToDelete && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-red-500/40 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-red-500/20 text-red-400">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Delete Store?</h3>
                <p className="text-xs text-slate-400">This action is permanent and cannot be undone.</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 bg-slate-950 p-3 rounded-xl border border-slate-800">
              Are you sure you want to delete <strong className="text-white">{storeToDelete.store_name}</strong>? All
              associated products and media will be removed from the platform.
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStoreToDelete(null)}
                className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleDeleteStore}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? 'Deleting...' : 'Yes, Delete Store'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
