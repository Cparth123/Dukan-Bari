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
  Users,
  MessageSquare,
  UserX,
  UserCheck,
  Ban,
  Mail,
  Package,
  AlertTriangle,
  Power,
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
  banner_url?: string | null;
  logo_url?: string | null;
  owner_avatar?: string | null;
  created_at?: string;
  products?: any[];
}

interface PlatformUser {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: 'customer' | 'dukandar' | 'superadmin' | string;
  avatar_url?: string | null;
  is_active: boolean;
  deactivated_at?: string | null;
  deactivation_reason?: string | null;
  created_at?: string | null;
  store_id?: string | null;
  store_name?: string | null;
  store_category?: string | null;
  store_logo_url?: string | null;
  store_banner_url?: string | null;
  is_live_open?: boolean | null;
  subscription_status?: string | null;
  plan_name?: string | null;
}

interface AdminMessageItem {
  id: string;
  recipient_id: string;
  recipient_role: string;
  recipient_name: string;
  recipient_email?: string;
  store_name?: string | null;
  subject: string;
  message: string;
  is_read?: boolean;
  created_at: string;
}

type AdminSection = 'overview' | 'stores' | 'products' | 'users' | 'subscriptions' | 'payment_logs' | 'messages';

export default function SuperadminPortal() {
  const { profile, role, loading: authLoading, signOut } = useAuth();
  const router = useRouter();

  const [authorized, setAuthorized] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);

  const [activeSection, setActiveSection] = useState<AdminSection>('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Stores CRUD state
  const [stores, setStores] = useState<RealStore[]>([]);
  const [loadingStores, setLoadingStores] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'pending' | 'verified' | 'rejected'>('all');

  // Users Account Control state
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | 'customer' | 'dukandar' | 'deactivated'>('all');
  const [userSearch, setUserSearch] = useState('');
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);

  // Subscriptions & Razorpay Payment Logs state
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [loadingSubs, setLoadingSubs] = useState(true);
  const [activatingUserId, setActivatingUserId] = useState<string | null>(null);
  const [paymentLogs, setPaymentLogs] = useState<any[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [razorpayMode, setRazorpayMode] = useState<string>('sandbox');
  const [logFilter, setLogFilter] = useState<'all' | 'success' | 'created' | 'failed'>('all');

  // Personal Messaging + Broadcast state
  const [adminMessages, setAdminMessages] = useState<AdminMessageItem[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(true);
  const [msgMode, setMsgMode] = useState<'individual' | 'group'>('individual');
  const [recipientFilter, setRecipientFilter] = useState<'all' | 'customer' | 'dukandar'>('all');
  const [selectedRecipientId, setSelectedRecipientId] = useState<string>('');
  const [targetGroup, setTargetGroup] = useState<'all' | 'customers' | 'dukandar'>('all');
  const [msgSubject, setMsgSubject] = useState('Official Notice from LocalSetu Admin');
  const [msgBody, setMsgBody] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);

  // Product Listings Moderation state
  const [adminProducts, setAdminProducts] = useState<any[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [productFilter, setProductFilter] = useState<'all' | 'active' | 'warned' | 'deactivated' | 'banned'>('all');
  const [productSearch, setProductSearch] = useState('');
  const [moderatingProductId, setModeratingProductId] = useState<string | null>(null);

  // Reason Modal (Account Deactivation, Plan Deactivation, or Product Moderation)
  const [deactivateTarget, setDeactivateTarget] = useState<{
    kind: 'account' | 'plan' | 'product_warn' | 'product_deactivate' | 'product_ban';
    userId: string;
    label: string;
  } | null>(null);
  const [deactivateReason, setDeactivateReason] = useState('');

  // Store CRUD Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [currentEditStore, setCurrentEditStore] = useState<RealStore | null>(null);
  const [storeToDelete, setStoreToDelete] = useState<RealStore | null>(null);
  const [mediaPreview, setMediaPreview] = useState<{ url: string; title: string; subtitle?: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionNotice, setActionNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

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
    const safetyTimer = setTimeout(() => setCheckingAuth(false), 2000);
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
          if (parsed.role === 'superadmin') isSuper = true;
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

  const showToast = (type: 'success' | 'error', message: string) => {
    setActionNotice({ type, message });
    setTimeout(() => setActionNotice(null), 4200);
  };

  const refreshAllData = () => {
    fetchStores();
    fetchAdminProducts();
    fetchUsers();
    fetchSubscriptions();
    fetchPaymentLogs();
    fetchAdminMessages();
  };

  const fetchAdminProducts = async () => {
    setLoadingProducts(true);
    try {
      const res = await fetch('/api/admin/products', { cache: 'no-store', headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success && Array.isArray(data.products)) {
        setAdminProducts(data.products);
      }
    } catch {
      // Non-fatal
    } finally {
      setLoadingProducts(false);
    }
  };

  const handleModerateProduct = async (
    productId: string,
    action: 'warn' | 'deactivate' | 'ban' | 'activate',
    reason?: string
  ) => {
    setModeratingProductId(productId);
    try {
      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ productId, action, reason }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast('success', data.message || `Product listing updated (${action})`);
        fetchAdminProducts();
        fetchAdminMessages();
      } else {
        showToast('error', data.error || 'Could not update product listing');
      }
    } catch (err: any) {
      showToast('error', err.message || 'Moderation failed');
    } finally {
      setModeratingProductId(null);
    }
  };

  const handleDeleteAdminProduct = async (productId: string, name: string) => {
    setModeratingProductId(productId);
    try {
      const res = await fetch(`/api/admin/products?id=${encodeURIComponent(productId)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast('success', data.message || `Deleted "${name}"`);
        setAdminProducts((prev) => prev.filter((p) => p.id !== productId));
      } else {
        showToast('error', data.error || 'Delete failed');
      }
    } catch (err: any) {
      showToast('error', err.message || 'Delete failed');
    } finally {
      setModeratingProductId(null);
    }
  };

  const fetchStores = async () => {
    setLoadingStores(true);
    try {
      const res = await fetch('/api/stores', { cache: 'no-store', headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success && Array.isArray(data.stores)) {
        setStores(data.stores);
      }
    } catch {
      showToast('error', 'Failed to connect to stores database.');
    } finally {
      setLoadingStores(false);
    }
  };

  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const res = await fetch('/api/admin/users', { cache: 'no-store', headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success && Array.isArray(data.users)) {
        setUsers(data.users);
        if (!selectedRecipientId && data.users.length > 0) {
          setSelectedRecipientId(String(data.users[0].id));
        }
      }
    } catch {
      // Non-fatal
    } finally {
      setLoadingUsers(false);
    }
  };

  const fetchSubscriptions = async () => {
    setLoadingSubs(true);
    try {
      const res = await fetch('/api/admin/subscriptions', { cache: 'no-store', headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success && Array.isArray(data.subscriptions)) {
        setSubscriptions(data.subscriptions);
        if (data.razorpay_mode) setRazorpayMode(data.razorpay_mode);
      }
    } catch {
    } finally {
      setLoadingSubs(false);
    }
  };

  const fetchPaymentLogs = async () => {
    setLoadingLogs(true);
    try {
      const res = await fetch('/api/admin/payment-logs', { cache: 'no-store', headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success && Array.isArray(data.logs)) {
        setPaymentLogs(data.logs);
        if (data.razorpay_mode) setRazorpayMode(data.razorpay_mode);
      }
    } catch {
    } finally {
      setLoadingLogs(false);
    }
  };

  const fetchAdminMessages = async () => {
    setLoadingMessages(true);
    try {
      const res = await fetch('/api/admin/messages', { cache: 'no-store', headers: getAuthHeaders() });
      const data = await res.json();
      if (data.success && Array.isArray(data.messages)) {
        setAdminMessages(data.messages);
      }
    } catch {
    } finally {
      setLoadingMessages(false);
    }
  };

  // Account Deactivate / Reactivate
  const handleToggleUserAccount = async (userId: string, action: 'activate' | 'deactivate', reason?: string) => {
    setUpdatingUserId(userId);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ userId, action, reason }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast('success', data.message || `Account ${action}d successfully`);
        fetchUsers();
        fetchStores();
      } else {
        showToast('error', data.error || `Could not ${action} user account`);
      }
    } catch (err: any) {
      showToast('error', err.message || 'Account update failed');
    } finally {
      setUpdatingUserId(null);
    }
  };

  // Manual Admin Activation for Subscription Plan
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
          action: 'activate',
          plan: chosenPlan,
          transaction_ref: sub.transaction_ref,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast('success', data.message || 'Partner plan manually activated!');
        fetchSubscriptions();
        fetchPaymentLogs();
        fetchUsers();
      } else {
        showToast('error', data.error || 'Could not activate subscription');
      }
    } catch (err: any) {
      showToast('error', err.message || 'Activation failed');
    } finally {
      setActivatingUserId(null);
    }
  };

  // Deactivate Partner Subscription Plan
  const handleDeactivatePlan = async (userId: string, reason?: string) => {
    setActivatingUserId(userId);
    try {
      const res = await fetch('/api/admin/subscriptions', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          userId,
          action: 'deactivate',
          reason: reason || 'Subscription plan deactivated by Superadmin',
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast('success', data.message || 'Subscription plan deactivated.');
        fetchSubscriptions();
        fetchPaymentLogs();
        fetchStores();
        fetchUsers();
      } else {
        showToast('error', data.error || 'Failed to deactivate subscription');
      }
    } catch (err: any) {
      showToast('error', err.message || 'Plan deactivation failed');
    } finally {
      setActivatingUserId(null);
    }
  };

  const handleConfirmDeactivateModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deactivateTarget) return;
    const { kind, userId } = deactivateTarget;
    const reason = deactivateReason.trim();
    setDeactivateTarget(null);
    setDeactivateReason('');
    if (kind === 'account') {
      await handleToggleUserAccount(userId, 'deactivate', reason || 'Suspended by Platform Superadmin');
    } else if (kind === 'plan') {
      await handleDeactivatePlan(userId, reason || 'Plan suspended by Platform Superadmin');
    } else if (kind === 'product_warn') {
      await handleModerateProduct(userId, 'warn', reason || 'Please review product price, photo, and policy compliance.');
    } else if (kind === 'product_deactivate') {
      await handleModerateProduct(userId, 'deactivate', reason || 'Product temporarily deactivated by Admin review.');
    } else if (kind === 'product_ban') {
      await handleModerateProduct(userId, 'ban', reason || 'Product permanently banned for violating marketplace policy.');
    }
  };

  // Personal Direct Message from Admin to Client or Shopkeeper
  const handleSendPersonalMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgBody.trim()) {
      showToast('error', 'Please enter your message text.');
      return;
    }
    if (msgMode === 'individual' && !selectedRecipientId) {
      showToast('error', 'Please select a recipient Customer or Shopkeeper.');
      return;
    }

    setSendingMsg(true);
    try {
      const payload =
        msgMode === 'individual'
          ? { recipientId: selectedRecipientId, subject: msgSubject.trim(), message: msgBody.trim() }
          : { targetGroup, subject: msgSubject.trim(), message: msgBody.trim() };

      const res = await fetch('/api/admin/messages', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast('success', data.message || 'Personal message sent successfully!');
        setMsgBody('');
        fetchAdminMessages();
      } else {
        showToast('error', data.error || 'Failed to deliver personal message');
      }
    } catch (err: any) {
      showToast('error', err.message || 'Failed to send message');
    } finally {
      setSendingMsg(false);
    }
  };

  const jumpToMessageUser = (u: { id: string; role?: string }) => {
    setMsgMode('individual');
    if (u.role === 'customer' || u.role === 'dukandar') {
      setRecipientFilter(u.role);
    } else {
      setRecipientFilter('all');
    }
    setSelectedRecipientId(String(u.id));
    setActiveSection('messages');
  };

  // Store CRUD Handlers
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
        setStores((prev) => prev.map((s) => (s.id === store.id ? { ...s, verification_status: newStatus } : s)));
        showToast('success', `Store "${store.store_name}" marked as ${newStatus.toUpperCase()}`);
      } else {
        showToast('error', data.error || 'Failed to update store status');
      }
    } catch (err: any) {
      showToast('error', err.message || 'Status update failed');
    }
  };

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

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex flex-col items-center justify-center text-[#6B6760] gap-3">
        <div className="w-8 h-8 border-2 border-[#8B1E24] border-t-transparent rounded-full animate-spin" />
        <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#8B1E24]">
          Verifying Superadmin Credentials
        </p>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md w-full bg-white border border-[#E6E2D8] rounded-2xl p-8 space-y-4 shadow-sm">
          <div className="w-12 h-12 bg-[#FDF1EF] text-[#8B1E24] rounded-xl flex items-center justify-center mx-auto border border-[#F3D2CE]">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h2 className="font-serif text-2xl font-bold text-[#1A1918]">Superadmin Access Required</h2>
          <p className="text-xs text-[#6B6760]">
            Sign in with authorized Superadmin credentials to access platform governance.
          </p>
          <div className="pt-2 space-y-2">
            <Link
              href="/superadmin-login"
              className="block w-full py-2.5 px-4 bg-[#1A1918] hover:bg-[#8B1E24] text-white font-semibold text-xs rounded-xl transition-colors"
            >
              Sign In to Superadmin
            </Link>
            <Link href="/explore" className="block w-full py-2 text-xs text-[#6B6760] hover:text-[#1A1918]">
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
  const customerUsersCount = users.filter((u) => u.role === 'customer').length;
  const partnerUsersCount = users.filter((u) => u.role === 'dukandar').length;
  const deactivatedUsersCount = users.filter((u) => u.is_active === false).length;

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

  const filteredUsers = users.filter((u) => {
    const matchesRole =
      userRoleFilter === 'all'
        ? true
        : userRoleFilter === 'deactivated'
        ? u.is_active === false
        : u.role === userRoleFilter;
    const q = userSearch.toLowerCase().trim();
    const matchesQ =
      !q ||
      u.full_name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.phone?.includes(q) ||
      (u.store_name || '').toLowerCase().includes(q);
    return matchesRole && matchesQ;
  });

  const selectableRecipients = users.filter((u) =>
    recipientFilter === 'all' ? true : u.role === recipientFilter
  );

  const flaggedProductsCount = adminProducts.filter(
    (p) => p.moderation_status && p.moderation_status !== 'active'
  ).length;

  const filteredAdminProducts = adminProducts.filter((p) => {
    const status = p.moderation_status || 'active';
    const matchesStatus = productFilter === 'all' ? true : status === productFilter;
    const q = productSearch.trim().toLowerCase();
    const matchesQ =
      !q ||
      (p.name || '').toLowerCase().includes(q) ||
      (p.category || '').toLowerCase().includes(q) ||
      (p.store_name || '').toLowerCase().includes(q) ||
      (p.owner_name || '').toLowerCase().includes(q);
    return matchesStatus && matchesQ;
  });

  const dashboardNavItems: Array<{
    id: AdminSection;
    label: string;
    icon: any;
    badge?: string | number;
    badgeTone?: string;
  }> = [
    { id: 'overview', label: 'Executive Overview', icon: LayoutDashboard },
    {
      id: 'stores',
      label: 'Stores Ledger (CRUD)',
      icon: Store,
      badge: stores.length,
      badgeTone: 'bg-[#F4F1EA] text-[#1A1918] border border-[#E4DFD4]',
    },
    {
      id: 'products',
      label: 'Product Listings & Ban',
      icon: Package,
      badge: flaggedProductsCount > 0 ? `${flaggedProductsCount} flagged` : adminProducts.length,
      badgeTone:
        flaggedProductsCount > 0
          ? 'bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]'
          : 'bg-[#F4F1EA] text-[#1A1918] border border-[#E4DFD4]',
    },
    {
      id: 'users',
      label: 'Accounts & Deactivation',
      icon: Users,
      badge: deactivatedUsersCount > 0 ? `${deactivatedUsersCount} off` : users.length,
      badgeTone:
        deactivatedUsersCount > 0
          ? 'bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA]'
          : 'bg-[#F4F1EA] text-[#1A1918] border border-[#E4DFD4]',
    },
    {
      id: 'subscriptions',
      label: 'Subscriptions & Plans',
      icon: Crown,
      badge: pendingSubs.length > 0 ? `${pendingSubs.length} pending` : subscriptions.length,
      badgeTone:
        pendingSubs.length > 0
          ? 'bg-[#FEF8E6] text-[#92400E] border border-[#FDE68A]'
          : 'bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]',
    },
    {
      id: 'payment_logs',
      label: 'Razorpay Audit Logs',
      icon: Receipt,
      badge: paymentLogs.length,
      badgeTone: 'bg-[#F4F1EA] text-[#1A1918] border border-[#E4DFD4]',
    },
    {
      id: 'messages',
      label: 'Personal Messaging',
      icon: MessageSquare,
      badge: adminMessages.length,
      badgeTone: 'bg-[#FDF1EF] text-[#8B1E24] border border-[#F3D2CE]',
    },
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
      title: 'Executive Operations Console',
      subtitle: 'Classical white governance view — stores, accounts, subscriptions & personal messaging',
    },
    stores: {
      title: 'Storefront Directory & CRUD',
      subtitle: 'Create, inspect, verify KYC status, toggle live radar, or remove storefronts permanently',
    },
    products: {
      title: 'Shopkeeper Product Listings Moderation',
      subtitle: 'Ban prohibited products, deactivate unverified items, restore listings, or dispatch warnings to Shopkeepers',
    },
    users: {
      title: 'Client & Shopkeeper Accounts',
      subtitle: 'Manage customer & partner accounts — deactivate logins, reactivate access, or message directly',
    },
    subscriptions: {
      title: 'Partner Subscriptions & Plan Control',
      subtitle: 'Activate Monthly (₹99) / Annual (₹1,188) plans OR deactivate active partner subscriptions',
    },
    payment_logs: {
      title: 'Razorpay Payment Ledger',
      subtitle: 'Real-time Firebase Cloud SQL audit of orders, captures, admin overrides & failures',
    },
    messages: {
      title: 'Personal Admin Dispatch & Broadcast',
      subtitle: 'Send direct 1-on-1 messages to any Client (Customer) or Shopkeeper (Partner) in real time',
    },
  };

  const renderStoresSection = () => (
    <section className="rounded-2xl bg-white border border-[#E6E2D8] overflow-hidden shadow-xs">
      <div className="p-5 sm:p-6 border-b border-[#EFECE4] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-xl font-bold text-[#1A1918] flex items-center gap-2.5">
            <Store className="w-5 h-5 text-[#8B1E24]" />
            <span>Storefront Ledger (CRUD)</span>
            <span className="px-2.5 py-0.5 font-sans text-xs rounded-full bg-[#F4F1EA] text-[#1A1918] font-bold border border-[#E4DFD4]">
              {filteredStores.length} Stores
            </span>
          </h2>
          <p className="text-xs text-[#6B6760] mt-1">
            Full store lifecycle management synced with Firebase Cloud SQL &amp; customer radar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center bg-[#FAF9F6] rounded-xl p-1 border border-[#E6E2D8] text-xs font-semibold">
            {(['all', 'pending', 'verified', 'rejected'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setSelectedFilter(tab)}
                className={`px-3 py-1.5 rounded-lg capitalize transition-colors cursor-pointer ${
                  selectedFilter === tab
                    ? 'bg-[#1A1918] text-white'
                    : 'text-[#6B6760] hover:text-[#1A1918]'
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
              placeholder="Search store, city, phone..."
              className="bg-[#FAF9F6] border border-[#DDD7CB] text-xs rounded-xl px-3 py-2 pl-8 text-[#1A1918] placeholder-[#9B958C] outline-none focus:border-[#1A1918] focus:bg-white w-56"
            />
            <Search className="w-3.5 h-3.5 text-[#8D877D] absolute left-2.5 top-2.5" />
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-[#3E3B36]">
          <thead className="bg-[#FAF9F6] text-[11px] uppercase tracking-wider font-bold text-[#6B6760] border-b border-[#EFECE4]">
            <tr>
              <th className="px-6 py-3.5">Store &amp; Category</th>
              <th className="px-6 py-3.5">Location</th>
              <th className="px-6 py-3.5">Contact</th>
              <th className="px-6 py-3.5">KYC &amp; Radar</th>
              <th className="px-6 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1EFE9]">
            {loadingStores ? (
              <tr>
                <td colSpan={5} className="text-center py-12 text-[#8D877D] text-xs">
                  Loading stores from Cloud SQL...
                </td>
              </tr>
            ) : filteredStores.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-12 text-[#8D877D] text-xs">
                  No stores match the current filter.
                </td>
              </tr>
            ) : (
              filteredStores.map((store) => {
                const ownerUser = store.owner_id ? users.find((u) => String(u.id) === String(store.owner_id)) : undefined;
                const bannerSrc = store.banner_url && !store.banner_url.startsWith('/gupta-store') ? store.banner_url : ownerUser?.store_banner_url || store.banner_url || '';
                const logoSrc = store.logo_url || ownerUser?.store_logo_url || '';
                const ownerDp = store.owner_avatar || ownerUser?.avatar_url || logoSrc || '';
                return (
                <tr key={store.id} className="hover:bg-[#FAF9F6] transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="relative flex-shrink-0 flex items-center gap-1.5">
                        {bannerSrc ? (
                          <button
                            type="button"
                            onClick={() =>
                              setMediaPreview({
                                url: bannerSrc,
                                title: `${store.store_name} — Store Banner`,
                                subtitle: store.category,
                              })
                            }
                            title="View Store Banner"
                            className="w-16 h-11 rounded-lg overflow-hidden border border-[#E4DFD4] bg-[#F4F1EA] cursor-pointer hover:ring-2 hover:ring-[#8B1E24] transition"
                          >
                            <img src={bannerSrc} alt={store.store_name} className="w-full h-full object-cover" />
                          </button>
                        ) : (
                          <div className="w-16 h-11 rounded-lg border border-dashed border-[#DDD7CB] bg-[#FAF9F6] flex items-center justify-center text-[10px] font-bold text-[#9B958C]">
                            Banner
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            ownerDp &&
                            setMediaPreview({
                              url: ownerDp,
                              title: ownerUser?.full_name || store.store_name,
                              subtitle: logoSrc && ownerDp === logoSrc ? 'Shopkeeper Store DP / Logo' : 'Shopkeeper Profile DP',
                            })
                          }
                          title={ownerDp ? 'View Shopkeeper DP / Store Logo' : 'No DP uploaded'}
                          className="w-10 h-10 rounded-full overflow-hidden border-2 border-white shadow-sm bg-[#1A1918] text-white flex items-center justify-center text-xs font-bold flex-shrink-0 cursor-pointer"
                        >
                          {ownerDp ? (
                            <img src={ownerDp} alt="Shopkeeper DP" className="w-full h-full object-cover" />
                          ) : (
                            (store.store_name || 'S')[0].toUpperCase()
                          )}
                        </button>
                      </div>
                      <div>
                        <div className="font-bold text-[#1A1918] flex items-center gap-1.5">
                          <span>{store.store_name}</span>
                          <a
                            href={`/store/${store.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Open Public Page"
                            className="text-[#8D877D] hover:text-[#8B1E24]"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                        <span className="text-xs text-[#8B6F3D] font-semibold">
                          {store.category} · {store.products?.length || 0} items
                        </span>
                      </div>
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5 text-xs text-[#4B4843]">
                      <MapPin className="w-3.5 h-3.5 text-[#9B958C] flex-shrink-0" />
                      <span>
                        {store.address_line || 'Not specified'}, {store.city} ({store.pincode})
                      </span>
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5 text-xs text-[#4B4843] font-medium">
                      <Phone className="w-3.5 h-3.5 text-[#9B958C]" />
                      <span>{store.phone_contact || 'N/A'}</span>
                    </div>
                  </td>

                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border capitalize ${
                          store.verification_status === 'verified'
                            ? 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]'
                            : store.verification_status === 'rejected'
                            ? 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]'
                            : 'bg-[#FEF8E6] text-[#92400E] border-[#FDE68A]'
                        }`}
                      >
                        {store.verification_status}
                      </span>
                      <span
                        className={`w-2 h-2 rounded-full ${store.is_live_open ? 'bg-[#10B981]' : 'bg-[#D6D3CB]'}`}
                        title={store.is_live_open ? 'Live Open' : 'Closed'}
                      />
                    </div>
                  </td>

                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {store.verification_status !== 'verified' && (
                        <button
                          onClick={() => handleUpdateStatus(store, 'verified')}
                          title="Verify Store"
                          className="p-1.5 rounded-lg bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0] hover:bg-[#D1FAE5] cursor-pointer"
                        >
                          <CheckCircle className="w-4 h-4" />
                        </button>
                      )}
                      {store.verification_status !== 'rejected' && (
                        <button
                          onClick={() => handleUpdateStatus(store, 'rejected')}
                          title="Reject KYC"
                          className="p-1.5 rounded-lg bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA] hover:bg-[#FEE2E2] cursor-pointer"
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
                        title="Edit Store"
                        className="p-1.5 rounded-lg bg-[#FAF9F6] text-[#4B4843] border border-[#E6E2D8] hover:border-[#1A1918] hover:text-[#1A1918] cursor-pointer"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setStoreToDelete(store)}
                        title="Delete Store"
                        className="p-1.5 rounded-lg bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA] hover:bg-[#FEE2E2] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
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

  const renderUsersSection = () => (
    <section className="rounded-2xl bg-white border border-[#E6E2D8] overflow-hidden shadow-xs">
      <div className="p-5 sm:p-6 border-b border-[#EFECE4] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-xl font-bold text-[#1A1918] flex items-center gap-2.5">
            <Users className="w-5 h-5 text-[#8B1E24]" />
            <span>Client &amp; Shopkeeper Accounts</span>
            <span className="px-2.5 py-0.5 font-sans text-xs rounded-full bg-[#F4F1EA] text-[#1A1918] font-bold border border-[#E4DFD4]">
              {filteredUsers.length} Accounts
            </span>
          </h2>
          <p className="text-xs text-[#6B6760] mt-1">
            Deactivate or reactivate login access for Customers &amp; Shopkeepers, or send a personal message directly.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center bg-[#FAF9F6] rounded-xl p-1 border border-[#E6E2D8] text-xs font-semibold">
            {[
              { id: 'all', label: `All (${users.length})` },
              { id: 'customer', label: `Clients (${customerUsersCount})` },
              { id: 'dukandar', label: `Shopkeepers (${partnerUsersCount})` },
              { id: 'deactivated', label: `Deactivated (${deactivatedUsersCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setUserRoleFilter(tab.id as any)}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  userRoleFilter === tab.id
                    ? 'bg-[#1A1918] text-white'
                    : 'text-[#6B6760] hover:text-[#1A1918]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search name, email, store..."
              className="bg-[#FAF9F6] border border-[#DDD7CB] text-xs rounded-xl px-3 py-2 pl-8 text-[#1A1918] placeholder-[#9B958C] outline-none focus:border-[#1A1918] focus:bg-white w-56"
            />
            <Search className="w-3.5 h-3.5 text-[#8D877D] absolute left-2.5 top-2.5" />
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-[#3E3B36]">
          <thead className="bg-[#FAF9F6] text-[11px] uppercase tracking-wider font-bold text-[#6B6760] border-b border-[#EFECE4]">
            <tr>
              <th className="px-6 py-3.5">Account Holder</th>
              <th className="px-6 py-3.5">Role &amp; Store</th>
              <th className="px-6 py-3.5">Contact Details</th>
              <th className="px-6 py-3.5">Account Status</th>
              <th className="px-6 py-3.5 text-right">Governance Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1EFE9]">
            {loadingUsers ? (
              <tr>
                <td colSpan={5} className="text-center py-12 text-[#8D877D] text-xs">
                  Loading customer &amp; shopkeeper directory...
                </td>
              </tr>
            ) : filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-12 text-[#8D877D] text-xs">
                  No user accounts found for this filter.
                </td>
              </tr>
            ) : (
              filteredUsers.map((u) => {
                const isUpdating = updatingUserId === u.id;
                const isPartner = u.role === 'dukandar';
                const linkedStore = isPartner ? stores.find((s) => String(s.owner_id) === String(u.id)) : undefined;
                const userDp = u.avatar_url || (isPartner ? u.store_logo_url || linkedStore?.logo_url : null) || null;
                const storeBanner = u.store_banner_url || (linkedStore?.banner_url && !linkedStore.banner_url.startsWith('/gupta-store') ? linkedStore.banner_url : null) || null;
                const storeLogo = u.store_logo_url || linkedStore?.logo_url || null;
                return (
                  <tr
                    key={u.id}
                    className={`hover:bg-[#FAF9F6] transition-colors ${u.is_active === false ? 'bg-[#FEF2F2]/40' : ''}`}
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            userDp &&
                            setMediaPreview({
                              url: userDp,
                              title: u.full_name || 'User DP',
                              subtitle: isPartner ? 'Shopkeeper Profile DP' : 'Customer Profile DP',
                            })
                          }
                          title={userDp ? 'Click to view DP' : 'No DP'}
                          className="w-10 h-10 rounded-full overflow-hidden border border-[#E4DFD4] bg-[#F4F1EA] flex items-center justify-center text-xs font-bold text-[#1A1918] flex-shrink-0 cursor-pointer"
                        >
                          {userDp ? (
                            <img src={userDp} alt={u.full_name} className="w-full h-full object-cover" />
                          ) : (
                            (u.full_name || 'U')[0].toUpperCase()
                          )}
                        </button>
                        <div>
                          <div className="font-bold text-[#1A1918]">{u.full_name}</div>
                          <div className="text-[11px] font-mono text-[#8D877D]">ID: {u.id.slice(0, 14)}...</div>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          isPartner
                            ? 'bg-[#FEF8E6] text-[#92400E] border-[#FDE68A]'
                            : 'bg-[#F4F1EA] text-[#1A1918] border-[#E4DFD4]'
                        }`}
                      >
                        {isPartner ? 'Shopkeeper (Partner)' : 'Client (Customer)'}
                      </span>
                      {u.store_name && (
                        <div className="mt-1.5 flex items-center gap-2">
                          {storeBanner && (
                            <button
                              type="button"
                              onClick={() =>
                                setMediaPreview({
                                  url: storeBanner,
                                  title: `${u.store_name} — Banner`,
                                  subtitle: u.full_name,
                                })
                              }
                              title="View Store Banner"
                              className="w-11 h-7 rounded overflow-hidden border border-[#E4DFD4] cursor-pointer"
                            >
                              <img src={storeBanner} alt="Banner" className="w-full h-full object-cover" />
                            </button>
                          )}
                          {storeLogo && (
                            <button
                              type="button"
                              onClick={() =>
                                setMediaPreview({
                                  url: storeLogo,
                                  title: `${u.store_name} — Logo / DP`,
                                  subtitle: u.full_name,
                                })
                              }
                              title="View Store Logo"
                              className="w-7 h-7 rounded-full overflow-hidden border border-[#E4DFD4] cursor-pointer"
                            >
                              <img src={storeLogo} alt="Logo" className="w-full h-full object-cover" />
                            </button>
                          )}
                          <span className="text-xs font-semibold text-[#8B6F3D]">{u.store_name}</span>
                        </div>
                      )}
                    </td>

                    <td className="px-6 py-4 text-xs">
                      <div className="text-[#1A1918] font-medium">{u.email || 'No email'}</div>
                      <div className="text-[#6B6760]">{u.phone || 'No phone'}</div>
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          u.is_active !== false
                            ? 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]'
                            : 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]'
                        }`}
                      >
                        {u.is_active !== false ? 'Active' : 'Inactive'}
                      </span>
                      {u.is_active === false && u.deactivation_reason && (
                        <div className="text-[11px] text-[#991B1B] mt-1 max-w-[200px] truncate">
                          {u.deactivation_reason}
                        </div>
                      )}
                    </td>

                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => jumpToMessageUser(u)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#FAF9F6] hover:bg-[#F4F1EA] text-[#1A1918] border border-[#DDD7CB] cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-[#8B1E24]" />
                          <span>Message</span>
                        </button>

                        {u.is_active !== false ? (
                          <button
                            onClick={() =>
                              setDeactivateTarget({
                                kind: 'account',
                                userId: u.id,
                                label: `${u.full_name} (${isPartner ? 'Shopkeeper' : 'Client'})`,
                              })
                            }
                            disabled={isUpdating}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#FEF2F2] hover:bg-[#DC2626] hover:text-white text-[#991B1B] border border-[#FECACA] transition-colors disabled:opacity-50 cursor-pointer"
                          >
                            <UserX className="w-3.5 h-3.5" />
                            <span>{isUpdating ? 'Wait...' : 'Deactivate Account'}</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => handleToggleUserAccount(u.id, 'activate')}
                            disabled={isUpdating}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#047857] hover:bg-[#065F46] text-white transition-colors disabled:opacity-50 cursor-pointer"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>{isUpdating ? 'Wait...' : 'Reactivate'}</span>
                          </button>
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

  const renderProductsSection = () => (
    <section className="rounded-2xl bg-white border border-[#E6E2D8] overflow-hidden shadow-xs">
      <div className="p-5 sm:p-6 border-b border-[#EFECE4] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-xl font-bold text-[#1A1918] flex items-center gap-2.5">
            <Package className="w-5 h-5 text-[#8B1E24]" />
            <span>Product Listings Governance</span>
            <span className="px-2.5 py-0.5 font-sans text-xs rounded-full bg-[#F4F1EA] text-[#1A1918] font-bold border border-[#E4DFD4]">
              {filteredAdminProducts.length} Listings
            </span>
          </h2>
          <p className="text-xs text-[#6B6760] mt-1">
            Inspect shopkeeper products, send live policy warnings, deactivate unverified stock, or permanently ban listings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex bg-[#FAF9F6] p-1 rounded-xl border border-[#E6E2D8] text-xs font-semibold">
            {(['all', 'active', 'warned', 'deactivated', 'banned'] as const).map((statusKey) => (
              <button
                key={statusKey}
                onClick={() => setProductFilter(statusKey)}
                className={`px-3 py-1.5 rounded-lg capitalize transition cursor-pointer ${
                  productFilter === statusKey
                    ? 'bg-[#1A1918] text-white'
                    : 'text-[#6B6760] hover:text-[#1A1918]'
                }`}
              >
                {statusKey}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[#8D877D] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search product, shopkeeper, store..."
              value={productSearch}
              onChange={(e) => setProductSearch(e.target.value)}
              className="bg-[#FAF9F6] border border-[#DDD7CB] focus:border-[#1A1918] focus:bg-white rounded-xl pl-9 pr-4 py-2 text-xs text-[#1A1918] placeholder-[#9B958C] outline-none w-56 sm:w-64"
            />
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-[#3E3B36]">
          <thead className="bg-[#FAF9F6] text-[11px] uppercase tracking-wider font-bold text-[#6B6760] border-b border-[#EFECE4]">
            <tr>
              <th className="px-6 py-3.5">Product &amp; Pricing</th>
              <th className="px-6 py-3.5">Shopkeeper &amp; Store</th>
              <th className="px-6 py-3.5">Listing Status</th>
              <th className="px-6 py-3.5 text-right">Ban / Deactivate / Warn</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1EFE9]">
            {loadingProducts ? (
              <tr>
                <td colSpan={4} className="text-center py-12 text-[#8D877D] text-xs">
                  Loading platform product catalogue...
                </td>
              </tr>
            ) : filteredAdminProducts.length === 0 ? (
              <tr>
                <td colSpan={4} className="text-center py-12 text-[#8D877D] text-xs">
                  No product listings match this filter.
                </td>
              </tr>
            ) : (
              filteredAdminProducts.map((p) => {
                const modStatus = p.moderation_status || 'active';
                const isBusy = moderatingProductId === p.id;
                const dp = p.owner_avatar || p.store_logo_url || null;
                return (
                  <tr
                    key={p.id}
                    className={`hover:bg-[#FAF9F6] transition-colors ${
                      modStatus === 'banned' ? 'bg-[#FEF2F2]/40' : modStatus === 'deactivated' ? 'bg-[#FFF7ED]/40' : ''
                    }`}
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            p.image_url &&
                            setMediaPreview({
                              url: p.image_url,
                              title: p.name,
                              subtitle: `${p.store_name} · ₹${p.price}`,
                            })
                          }
                          className="w-12 h-12 rounded-xl overflow-hidden border border-[#E4DFD4] bg-[#F4F1EA] flex items-center justify-center text-xs font-bold text-[#8D877D] flex-shrink-0 cursor-pointer"
                        >
                          {p.image_url ? (
                            <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" />
                          ) : (
                            <Package className="w-5 h-5" />
                          )}
                        </button>
                        <div>
                          <div className="font-bold text-[#1A1918]">{p.name}</div>
                          <div className="text-xs text-[#6B6760]">
                            <span className="font-bold text-[#1A1918]">₹{p.price}</span> · {p.category || 'General'} ·{' '}
                            {p.in_stock !== false ? 'In Stock' : 'Out of Stock'}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            dp &&
                            setMediaPreview({
                              url: dp,
                              title: p.owner_name || p.store_name,
                              subtitle: p.store_name,
                            })
                          }
                          className="w-8 h-8 rounded-full overflow-hidden border border-[#E4DFD4] bg-[#F4F1EA] flex items-center justify-center text-[11px] font-bold text-[#1A1918] flex-shrink-0 cursor-pointer"
                        >
                          {dp ? (
                            <img src={dp} alt={p.store_name} className="w-full h-full object-cover" />
                          ) : (
                            (p.store_name || 'S')[0].toUpperCase()
                          )}
                        </button>
                        <div>
                          <div className="font-semibold text-xs text-[#1A1918]">{p.store_name}</div>
                          <div className="text-[11px] text-[#6B6760]">{p.owner_name}</div>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border capitalize ${
                          modStatus === 'banned'
                            ? 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]'
                            : modStatus === 'deactivated'
                              ? 'bg-[#FFF7ED] text-[#9A3412] border-[#FED7AA]'
                              : modStatus === 'warned'
                                ? 'bg-[#FEF8E6] text-[#92400E] border-[#FDE68A]'
                                : 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]'
                        }`}
                      >
                        {modStatus === 'warned' && p.warning_count ? `Warned (${p.warning_count})` : modStatus}
                      </span>
                      {p.moderation_reason && (
                        <div className="text-[11px] text-[#6B6760] mt-1 max-w-[220px] truncate" title={p.moderation_reason}>
                          {p.moderation_reason}
                        </div>
                      )}
                    </td>

                    <td className="px-6 py-4 text-right">
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <button
                          onClick={() => {
                            setDeactivateReason('');
                            setDeactivateTarget({
                              kind: 'product_warn',
                              userId: p.id,
                              label: `${p.name} (${p.store_name})`,
                            });
                          }}
                          disabled={isBusy}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#FEF8E6] hover:bg-[#FDE68A] text-[#92400E] border border-[#FDE68A] disabled:opacity-50 cursor-pointer"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Warn</span>
                        </button>

                        {modStatus === 'deactivated' || modStatus === 'banned' ? (
                          <button
                            onClick={() => handleModerateProduct(p.id, 'activate')}
                            disabled={isBusy}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#065F46] border border-[#A7F3D0] disabled:opacity-50 cursor-pointer"
                          >
                            <CheckCircle className="w-3.5 h-3.5" />
                            <span>{modStatus === 'banned' ? 'Unban' : 'Reactivate'}</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => {
                              setDeactivateReason('');
                              setDeactivateTarget({
                                kind: 'product_deactivate',
                                userId: p.id,
                                label: `${p.name} (${p.store_name})`,
                              });
                            }}
                            disabled={isBusy}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#FFF7ED] hover:bg-[#FFEDD5] text-[#9A3412] border border-[#FED7AA] disabled:opacity-50 cursor-pointer"
                          >
                            <Power className="w-3.5 h-3.5" />
                            <span>Deactivate</span>
                          </button>
                        )}

                        {modStatus !== 'banned' && (
                          <button
                            onClick={() => {
                              setDeactivateReason('');
                              setDeactivateTarget({
                                kind: 'product_ban',
                                userId: p.id,
                                label: `${p.name} (${p.store_name})`,
                              });
                            }}
                            disabled={isBusy}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#991B1B] border border-[#FECACA] disabled:opacity-50 cursor-pointer"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>Ban</span>
                          </button>
                        )}

                        <button
                          onClick={() => handleDeleteAdminProduct(p.id, p.name)}
                          disabled={isBusy}
                          title="Delete Listing Permanently"
                          className="p-1.5 rounded-lg bg-[#FAF9F6] hover:bg-[#FEF2F2] text-[#8D877D] hover:text-[#DC2626] border border-[#E6E2D8] disabled:opacity-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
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

  const renderSubscriptionsSection = () => (
    <section className="rounded-2xl bg-white border border-[#E6E2D8] overflow-hidden shadow-xs">
      <div className="p-5 sm:p-6 border-b border-[#EFECE4] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-xl font-bold text-[#1A1918] flex flex-wrap items-center gap-2.5">
            <Crown className="w-5 h-5 text-[#B45309]" />
            <span>Partner Subscriptions &amp; Plan Control</span>
            <span
              className={`px-2.5 py-0.5 font-sans text-[11px] rounded-full font-bold border ${
                razorpayMode === 'sandbox'
                  ? 'bg-[#FEF8E6] text-[#92400E] border-[#FDE68A]'
                  : 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]'
              }`}
            >
              Razorpay: {razorpayMode === 'sandbox' ? 'Sandbox Mode' : `${razorpayMode.toUpperCase()} Live`}
            </span>
          </h2>
          <p className="text-xs text-[#6B6760] mt-1">
            Activate Monthly (₹99) / Annual (₹1,188) plans or immediately deactivate any partner&apos;s subscription plan.
          </p>
        </div>

        <button
          onClick={() => {
            fetchSubscriptions();
            fetchPaymentLogs();
          }}
          className="flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl bg-[#FAF9F6] hover:bg-[#F4F1EA] text-[#1A1918] border border-[#DDD7CB] self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingSubs || loadingLogs ? 'animate-spin' : ''}`} />
          <span>Refresh Ledger</span>
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-[#3E3B36]">
          <thead className="bg-[#FAF9F6] text-[11px] uppercase tracking-wider font-bold text-[#6B6760] border-b border-[#EFECE4]">
            <tr>
              <th className="px-6 py-3.5">Partner &amp; Store</th>
              <th className="px-6 py-3.5">Plan &amp; Amount</th>
              <th className="px-6 py-3.5">Status &amp; Razorpay Ref</th>
              <th className="px-6 py-3.5">Dates</th>
              <th className="px-6 py-3.5 text-right">Plan Governance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1EFE9]">
            {loadingSubs ? (
              <tr>
                <td colSpan={5} className="text-center py-10 text-[#8D877D] text-xs">
                  Loading partner subscriptions from Cloud SQL...
                </td>
              </tr>
            ) : subscriptions.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-10 text-[#8D877D] text-xs">
                  No partner subscription records found yet.
                </td>
              </tr>
            ) : (
              subscriptions.map((sub) => {
                const isPaidWaiting =
                  sub.payment_status === 'paid_pending_admin' || sub.status === 'pending_activation';
                const isDoneActive = sub.payment_status === 'done' && sub.status === 'active';
                const isDeactivated = sub.status === 'deactivated' || sub.payment_status === 'deactivated_by_admin';
                const uid = String(sub.user_id || sub.id);

                return (
                  <tr
                    key={uid}
                    className={`hover:bg-[#FAF9F6] transition-colors ${
                      isDeactivated ? 'bg-[#FEF2F2]/40' : isPaidWaiting ? 'bg-[#FEF8E6]/40' : ''
                    }`}
                  >
                    <td className="px-6 py-4">
                      <div className="font-bold text-[#1A1918]">{sub.store_name || 'Partner Store'}</div>
                      <div className="text-xs text-[#6B6760]">
                        {sub.partner_name} · {sub.partner_email || sub.partner_phone || 'N/A'}
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5 font-bold text-[#1A1918]">
                        <CreditCard className="w-3.5 h-3.5 text-[#8B6F3D]" />
                        <span>{sub.plan_name || sub.plan}</span>
                      </div>
                      <span className="text-xs font-extrabold text-[#047857]">
                        ₹{sub.amount || 0}{' '}
                        {sub.plan === 'yearly' ? '(Annual)' : sub.plan === 'monthly' ? '(Monthly)' : '(Trial)'}
                      </span>
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          isDeactivated
                            ? 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]'
                            : isPaidWaiting
                            ? 'bg-[#FEF8E6] text-[#92400E] border-[#FDE68A]'
                            : isDoneActive
                            ? 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]'
                            : sub.status === 'expired'
                            ? 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]'
                            : 'bg-[#F4F1EA] text-[#1A1918] border-[#E4DFD4]'
                        }`}
                      >
                        {isDeactivated
                          ? 'Deactivated by Admin'
                          : isPaidWaiting
                          ? 'Paid • Needs Activation'
                          : isDoneActive
                          ? 'Active & Verified'
                          : sub.status === 'expired'
                          ? 'Expired'
                          : `${sub.days_remaining ?? 7}d Free Trial`}
                      </span>
                      {(sub.razorpay_payment_id || sub.razorpay_order_id || sub.transaction_ref) && (
                        <div className="text-[11px] font-mono text-[#6B6760] mt-1">
                          {sub.razorpay_payment_id || sub.transaction_ref || sub.razorpay_order_id}
                        </div>
                      )}
                      {isDeactivated && sub.deactivation_reason && (
                        <div className="text-[11px] text-[#991B1B] mt-1">{sub.deactivation_reason}</div>
                      )}
                    </td>

                    <td className="px-6 py-4 text-xs text-[#6B6760]">
                      <div>Created: {sub.create_date ? new Date(sub.create_date).toLocaleDateString('en-IN') : 'N/A'}</div>
                      <div>
                        Expires:{' '}
                        {sub.expire_date || sub.expires_at
                          ? new Date(sub.expire_date || sub.expires_at).toLocaleDateString('en-IN')
                          : 'N/A'}
                      </div>
                    </td>

                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                        {sub.plan !== 'trial_7d' && sub.plan !== 'deactivated' && !isDoneActive && (
                          <button
                            onClick={() => handleManualActivatePlan(sub)}
                            disabled={activatingUserId === uid}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#047857] hover:bg-[#065F46] text-white cursor-pointer"
                          >
                            {activatingUserId === uid ? 'Wait...' : `Activate ₹${sub.amount}`}
                          </button>
                        )}

                        {(sub.plan === 'trial_7d' || isDeactivated) && (
                          <>
                            <button
                              onClick={() => handleManualActivatePlan(sub, 'monthly')}
                              disabled={activatingUserId === uid}
                              className="px-2.5 py-1.5 rounded-lg bg-[#1A1918] hover:bg-[#3A3734] text-white text-xs font-bold cursor-pointer"
                            >
                              +₹99 Mo
                            </button>
                            <button
                              onClick={() => handleManualActivatePlan(sub, 'yearly')}
                              disabled={activatingUserId === uid}
                              className="px-2.5 py-1.5 rounded-lg bg-[#8B6F3D] hover:bg-[#735A30] text-white text-xs font-bold cursor-pointer"
                            >
                              +₹1,188 Yr
                            </button>
                          </>
                        )}

                        {!isDeactivated && (
                          <button
                            onClick={() =>
                              setDeactivateTarget({
                                kind: 'plan',
                                userId: uid,
                                label: `${sub.store_name || sub.partner_name} (${sub.plan_name || sub.plan})`,
                              })
                            }
                            disabled={activatingUserId === uid}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[#FEF2F2] hover:bg-[#DC2626] hover:text-white text-[#991B1B] border border-[#FECACA] transition-colors cursor-pointer"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>Deactivate Plan</span>
                          </button>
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
    <section className="rounded-2xl bg-white border border-[#E6E2D8] overflow-hidden shadow-xs">
      <div className="p-5 sm:p-6 border-b border-[#EFECE4] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-xl font-bold text-[#1A1918] flex items-center gap-2.5">
            <Receipt className="w-5 h-5 text-[#8B1E24]" />
            <span>Razorpay Audit Ledger ({paymentLogs.length})</span>
          </h2>
          <p className="text-xs text-[#6B6760] mt-1">
            Audit trail from Cloud SQL &amp; Firestore — orders, captures, admin overrides &amp; deactivations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'success', 'created', 'failed'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setLogFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize border transition-colors cursor-pointer ${
                logFilter === tab
                  ? 'bg-[#1A1918] text-white border-[#1A1918]'
                  : 'bg-[#FAF9F6] text-[#6B6760] border-[#E6E2D8] hover:text-[#1A1918]'
              }`}
            >
              {tab === 'success' ? 'Captured / Active' : tab === 'created' ? 'Orders / Pending' : tab}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-[#3E3B36]">
          <thead className="bg-[#FAF9F6] text-[11px] uppercase tracking-wider font-bold text-[#6B6760] border-b border-[#EFECE4]">
            <tr>
              <th className="px-5 py-3.5">Partner &amp; Plan</th>
              <th className="px-5 py-3.5">Event &amp; Status</th>
              <th className="px-5 py-3.5">Gateway</th>
              <th className="px-5 py-3.5">Razorpay IDs</th>
              <th className="px-5 py-3.5">Details</th>
              <th className="px-5 py-3.5">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1EFE9]">
            {loadingLogs ? (
              <tr>
                <td colSpan={6} className="text-center py-8 text-[#8D877D]">
                  Loading payment logs...
                </td>
              </tr>
            ) : (() => {
              const filteredLogs = paymentLogs.filter((l) => {
                const st = String(l.status || '').toLowerCase();
                if (logFilter === 'success') return ['captured', 'active', 'verified', 'done'].includes(st);
                if (logFilter === 'created')
                  return ['created', 'attempted', 'authorized', 'paid_pending_admin', 'pending'].includes(st);
                if (logFilter === 'failed')
                  return st === 'failed' || st === 'deactivated' || Boolean(l.error_code);
                return true;
              });
              if (filteredLogs.length === 0) {
                return (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-[#8D877D]">
                      No payment logs match this filter.
                    </td>
                  </tr>
                );
              }
              return filteredLogs.map((log) => {
                const st = String(log.status || '').toLowerCase();
                const isSuccess = ['captured', 'active', 'verified', 'done'].includes(st);
                const isFail = st === 'failed' || st === 'deactivated' || Boolean(log.error_code);
                return (
                  <tr key={log.id} className="hover:bg-[#FAF9F6] transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="font-bold text-[#1A1918]">{log.store_name || log.partner_name}</div>
                      <div className="text-[11px] text-[#6B6760]">
                        {log.plan_name} · <span className="text-[#047857] font-bold">₹{log.amount}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-bold text-[#1A1918] uppercase text-[11px]">
                        {String(log.event_type || '').replace(/_/g, ' ')}
                      </div>
                      <span
                        className={`inline-flex mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          isSuccess
                            ? 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]'
                            : isFail
                            ? 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]'
                            : 'bg-[#FEF8E6] text-[#92400E] border-[#FDE68A]'
                        }`}
                      >
                        {String(log.status || '').toUpperCase()}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-[#1A1918]">{log.gateway}</div>
                      <div className="text-[11px] text-[#6B6760]">{log.payment_method || 'razorpay'}</div>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-[11px] text-[#4B4843]">
                      {log.razorpay_order_id && <div>Ord: {log.razorpay_order_id}</div>}
                      {log.razorpay_payment_id && (
                        <div className="text-[#047857]">Pay: {log.razorpay_payment_id}</div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 max-w-xs">
                      <div className="text-[#1A1918]">{log.message || '-'}</div>
                      {log.error_description && (
                        <div className="text-[#991B1B] text-[11px] mt-0.5">{log.error_description}</div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-[#6B6760] whitespace-nowrap">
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

  const renderMessagesSection = () => (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Personal Direct Message Composer */}
      <div className="lg:col-span-5 rounded-2xl bg-white border border-[#E6E2D8] p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#EFECE4] pb-3.5">
          <div>
            <h2 className="font-serif text-xl font-bold text-[#1A1918] flex items-center gap-2">
              <Mail className="w-5 h-5 text-[#8B1E24]" />
              <span>Dispatch Personal Message</span>
            </h2>
            <p className="text-xs text-[#6B6760] mt-0.5">
              Delivers live via Socket.io + stores in recipient&apos;s Admin Inbox
            </p>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#FAF9F6] border border-[#E6E2D8]">
          <button
            type="button"
            onClick={() => setMsgMode('individual')}
            className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              msgMode === 'individual' ? 'bg-[#1A1918] text-white' : 'text-[#6B6760] hover:text-[#1A1918]'
            }`}
          >
            1-on-1 Personal
          </button>
          <button
            type="button"
            onClick={() => setMsgMode('group')}
            className={`py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              msgMode === 'group' ? 'bg-[#1A1918] text-white' : 'text-[#6B6760] hover:text-[#1A1918]'
            }`}
          >
            Group Broadcast
          </button>
        </div>

        <form onSubmit={handleSendPersonalMessage} className="space-y-3.5 text-xs">
          {msgMode === 'individual' ? (
            <>
              <div>
                <label className="block font-bold text-[#4B4843] mb-1.5 uppercase tracking-wider text-[10px]">
                  Filter Recipient Role
                </label>
                <div className="flex gap-2">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'customer', label: 'Clients (Customers)' },
                    { id: 'dukandar', label: 'Shopkeepers (Partners)' },
                  ].map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setRecipientFilter(r.id as any);
                        const match = users.find((u) => r.id === 'all' || u.role === r.id);
                        if (match) setSelectedRecipientId(match.id);
                      }}
                      className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                        recipientFilter === r.id
                          ? 'bg-[#FDF1EF] border-[#8B1E24] text-[#8B1E24]'
                          : 'bg-[#FAF9F6] border-[#DDD7CB] text-[#6B6760]'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#4B4843] mb-1 uppercase tracking-wider text-[10px]">
                  Select Recipient *
                </label>
                <select
                  value={selectedRecipientId}
                  onChange={(e) => setSelectedRecipientId(e.target.value)}
                  className="w-full bg-[#FAF9F6] border border-[#DDD7CB] focus:border-[#1A1918] focus:bg-white rounded-xl px-3 py-2.5 text-[#1A1918] font-medium outline-none"
                >
                  {selectableRecipients.length === 0 ? (
                    <option value="">No users available</option>
                  ) : (
                    selectableRecipients.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.full_name} ({u.role === 'dukandar' ? 'Shopkeeper' : 'Client'}) — {u.store_name || u.email || u.phone}
                      </option>
                    ))
                  )}
                </select>
              </div>
            </>
          ) : (
            <div>
              <label className="block font-bold text-[#4B4843] mb-1 uppercase tracking-wider text-[10px]">
                Audience Group *
              </label>
              <select
                value={targetGroup}
                onChange={(e) => setTargetGroup(e.target.value as any)}
                className="w-full bg-[#FAF9F6] border border-[#DDD7CB] focus:border-[#1A1918] rounded-xl px-3 py-2.5 text-[#1A1918] font-medium outline-none"
              >
                <option value="all">All Clients &amp; Shopkeepers ({users.length})</option>
                <option value="customers">All Clients / Customers ({customerUsersCount})</option>
                <option value="dukandar">All Shopkeepers / Partners ({partnerUsersCount})</option>
              </select>
            </div>
          )}

          <div>
            <label className="block font-bold text-[#4B4843] mb-1 uppercase tracking-wider text-[10px]">
              Subject / Heading
            </label>
            <input
              type="text"
              value={msgSubject}
              onChange={(e) => setMsgSubject(e.target.value)}
              placeholder="e.g. Account Verification Update or Important Offer Notice"
              className="w-full bg-[#FAF9F6] border border-[#DDD7CB] focus:border-[#1A1918] focus:bg-white rounded-xl px-3 py-2.5 text-[#1A1918] outline-none"
            />
          </div>

          <div>
            <label className="block font-bold text-[#4B4843] mb-1 uppercase tracking-wider text-[10px]">
              Personal Message *
            </label>
            <textarea
              rows={4}
              value={msgBody}
              onChange={(e) => setMsgBody(e.target.value)}
              placeholder="Write your direct personal message to this customer or shopkeeper..."
              className="w-full bg-[#FAF9F6] border border-[#DDD7CB] focus:border-[#1A1918] focus:bg-white rounded-xl px-3 py-2.5 text-[#1A1918] outline-none resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={sendingMsg || !msgBody.trim()}
            className="w-full py-3 rounded-xl bg-[#8B1E24] hover:bg-[#1A1918] text-white font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>
              {sendingMsg
                ? 'Delivering...'
                : msgMode === 'individual'
                ? 'Send Personal Message'
                : 'Dispatch Group Message'}
            </span>
          </button>
        </form>
      </div>

      {/* Sent Messages History Ledger */}
      <div className="lg:col-span-7 rounded-2xl bg-white border border-[#E6E2D8] overflow-hidden shadow-xs flex flex-col">
        <div className="p-5 border-b border-[#EFECE4] flex items-center justify-between">
          <div>
            <h3 className="font-serif text-lg font-bold text-[#1A1918]">
              Sent Admin Messages Ledger ({adminMessages.length})
            </h3>
            <p className="text-xs text-[#6B6760]">Audit of direct messages sent to clients and shopkeepers</p>
          </div>
          <button
            onClick={fetchAdminMessages}
            className="p-2 rounded-lg bg-[#FAF9F6] border border-[#E6E2D8] text-[#4B4843] hover:text-[#1A1918] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingMessages ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="divide-y divide-[#F1EFE9] max-h-[520px] overflow-y-auto">
          {loadingMessages ? (
            <div className="p-10 text-center text-xs text-[#8D877D]">Loading sent messages...</div>
          ) : adminMessages.length === 0 ? (
            <div className="p-10 text-center text-xs text-[#8D877D]">
              No personal admin messages sent yet. Use the composer on the left to message any client or shopkeeper.
            </div>
          ) : (
            adminMessages.map((m) => (
              <div key={m.id} className="p-4 hover:bg-[#FAF9F6] transition-colors">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-[#1A1918]">{m.recipient_name}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          m.recipient_role === 'dukandar'
                            ? 'bg-[#FEF8E6] text-[#92400E] border-[#FDE68A]'
                            : 'bg-[#F4F1EA] text-[#1A1918] border-[#E4DFD4]'
                        }`}
                      >
                        {m.recipient_role === 'dukandar' ? 'Shopkeeper' : 'Client'}
                      </span>
                      {m.store_name && (
                        <span className="text-[11px] font-medium text-[#8B6F3D]">· {m.store_name}</span>
                      )}
                    </div>
                    <div className="text-xs font-bold text-[#8B1E24] mt-1">{m.subject}</div>
                  </div>
                  <span className="text-[11px] text-[#8D877D] whitespace-nowrap">
                    {m.created_at ? new Date(m.created_at).toLocaleString('en-IN') : ''}
                  </span>
                </div>
                <p className="text-xs text-[#3E3B36] mt-1.5 leading-relaxed bg-[#FAF9F6] p-2.5 rounded-lg border border-[#EFECE4]">
                  {m.message}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-[#E6E2D8] text-[#1A1918]">
      {/* Classical Brand Crest Header */}
      <div className="p-5 border-b border-[#EFECE4] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#1A1918] flex items-center justify-center text-[#F4C542] shadow-xs">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-serif text-lg font-bold text-[#1A1918] tracking-tight">LocalSetu</span>
              <span className="px-1.5 py-0.5 text-[9px] font-extrabold uppercase rounded bg-[#FDF1EF] text-[#8B1E24] border border-[#F3D2CE]">
                Admin
              </span>
            </div>
            <p className="text-[11px] text-[#6B6760] truncate max-w-[155px]">parthchauhan417418@gmail.com</p>
          </div>
        </div>
        <button
          onClick={() => setMobileSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-[#6B6760] hover:text-[#1A1918] hover:bg-[#FAF9F6]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div>
          <p className="px-3 mb-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#8D877D]">
            Governance Suite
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
                      ? 'bg-[#1A1918] text-white shadow-xs'
                      : 'text-[#4B4843] hover:text-[#1A1918] hover:bg-[#FAF9F6]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-[#F4C542]' : 'text-[#8D877D]'}`} />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isActive ? 'bg-white/15 text-white border-transparent' : item.badgeTone
                      }`}
                    >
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
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#8D877D]">
              All App Page Routes
            </p>
            <span className="text-[10px] font-bold text-[#8D877D]">{appPageRoutes.length}</span>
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
                      ? 'bg-[#FDF1EF] text-[#8B1E24] border border-[#F3D2CE] font-bold'
                      : 'text-[#4B4843] hover:text-[#1A1918] hover:bg-[#FAF9F6]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className={`w-3.5 h-3.5 flex-shrink-0 ${route.current ? 'text-[#8B1E24]' : 'text-[#8D877D]'}`} />
                    <div className="min-w-0">
                      <div className="truncate font-semibold">{route.label}</div>
                      <div className="text-[10px] font-mono text-[#8D877D] truncate">
                        {route.displayPath || route.path}
                      </div>
                    </div>
                  </div>
                  <span className="px-1.5 py-0.5 text-[9px] font-bold rounded bg-[#F4F1EA] text-[#6B6760] flex-shrink-0">
                    {route.tag}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Footer Gateway & Sign Out */}
      <div className="p-4 border-t border-[#EFECE4] space-y-2.5 bg-[#FAF9F6]">
        <div className="flex items-center justify-between text-[11px] px-2.5 py-1.5 rounded-lg bg-white border border-[#E6E2D8]">
          <span className="text-[#6B6760] font-medium">Razorpay Gateway</span>
          <span
            className={`font-extrabold uppercase ${
              razorpayMode === 'sandbox' ? 'text-[#B45309]' : 'text-[#047857]'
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
          className="w-full flex items-center justify-center gap-2 text-xs font-bold px-3 py-2 rounded-xl bg-white hover:bg-[#FEF2F2] hover:text-[#991B1B] text-[#4B4843] border border-[#E6E2D8] transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out Superadmin</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#1A1918] flex">
      {/* Crisp Toast Notification */}
      {actionNotice && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl border shadow-lg flex items-center gap-2.5 text-xs font-bold ${
            actionNotice.type === 'success'
              ? 'bg-white border-[#A7F3D0] text-[#065F46]'
              : 'bg-white border-[#FECACA] text-[#991B1B]'
          }`}
        >
          {actionNotice.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#047857]" />
          ) : (
            <AlertCircle className="w-4 h-4 text-[#DC2626]" />
          )}
          <span>{actionNotice.message}</span>
        </div>
      )}

      {/* Fixed White Sidebar */}
      <aside className="hidden lg:block w-72 flex-shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#1A1918]/40 backdrop-blur-xs" onClick={() => setMobileSidebarOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] h-full z-10 shadow-xl">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Top Header */}
        <header className="border-b border-[#E6E2D8] bg-white/95 backdrop-blur sticky top-0 z-30 px-4 sm:px-7 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-[#FAF9F6] border border-[#E6E2D8] text-[#1A1918]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-serif text-lg sm:text-2xl font-bold text-[#1A1918] truncate">
                {sectionTitles[activeSection].title}
              </h1>
              <p className="text-[11px] sm:text-xs text-[#6B6760] truncate">
                {sectionTitles[activeSection].subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => setActiveSection('messages')}
              className="hidden sm:flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl bg-[#FDF1EF] hover:bg-[#8B1E24] hover:text-white text-[#8B1E24] border border-[#F3D2CE] transition-colors cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Message User</span>
            </button>

            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl bg-[#1A1918] hover:bg-[#8B1E24] text-white transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Add Store</span>
            </button>

            <button
              onClick={refreshAllData}
              title="Refresh Data"
              className="p-2 rounded-xl bg-[#FAF9F6] border border-[#E6E2D8] hover:border-[#1A1918] text-[#4B4843] transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 ${
                  loadingStores || loadingUsers || loadingSubs || loadingLogs ? 'animate-spin' : ''
                }`}
              />
            </button>
          </div>
        </header>

        <main className="p-4 sm:p-7 space-y-6 max-w-7xl w-full mx-auto">
          {/* Classical KPI Strip */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <button
              onClick={() => setActiveSection('stores')}
              className="text-left p-5 rounded-2xl bg-white border border-[#E6E2D8] hover:border-[#1A1918] transition-all shadow-xs cursor-pointer"
            >
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B6760]">
                    Total Storefronts
                  </p>
                  <h3 className="font-serif text-3xl font-bold text-[#1A1918] mt-1">{stores.length}</h3>
                  <span className="inline-flex items-center text-xs font-semibold text-[#047857] mt-2">
                    {liveOpenCount} Live Open · {verifiedCount} Verified
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#F4F1EA] text-[#1A1918] border border-[#E4DFD4]">
                  <Store className="w-5 h-5" />
                </div>
              </div>
            </button>

            <button
              onClick={() => setActiveSection('users')}
              className="text-left p-5 rounded-2xl bg-white border border-[#E6E2D8] hover:border-[#1A1918] transition-all shadow-xs cursor-pointer"
            >
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B6760]">
                    Clients &amp; Shopkeepers
                  </p>
                  <h3 className="font-serif text-3xl font-bold text-[#1A1918] mt-1">{users.length}</h3>
                  <span className="inline-flex items-center text-xs font-semibold text-[#6B6760] mt-2">
                    {customerUsersCount} Clients · {partnerUsersCount} Partners
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#FDF1EF] text-[#8B1E24] border border-[#F3D2CE]">
                  <Users className="w-5 h-5" />
                </div>
              </div>
            </button>

            <button
              onClick={() => setActiveSection('subscriptions')}
              className="text-left p-5 rounded-2xl bg-white border border-[#E6E2D8] hover:border-[#1A1918] transition-all shadow-xs cursor-pointer"
            >
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B6760]">
                    Active Subscriptions
                  </p>
                  <h3 className="font-serif text-3xl font-bold text-[#1A1918] mt-1">{activePaidSubs.length}</h3>
                  <span className="inline-flex items-center text-xs font-semibold text-[#047857] mt-2">
                    ₹{totalRevenueInr.toLocaleString('en-IN')} Verified Revenue
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#FEF8E6] text-[#B45309] border border-[#FDE68A]">
                  <Crown className="w-5 h-5" />
                </div>
              </div>
            </button>

            <button
              onClick={() => setActiveSection('messages')}
              className="text-left p-5 rounded-2xl bg-white border border-[#E6E2D8] hover:border-[#1A1918] transition-all shadow-xs cursor-pointer"
            >
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B6760]">
                    Direct Admin Messages
                  </p>
                  <h3 className="font-serif text-3xl font-bold text-[#1A1918] mt-1">{adminMessages.length}</h3>
                  <span className="inline-flex items-center text-xs font-semibold text-[#8B1E24] mt-2">
                    {capturedLogsCount} Paid Logs · {failedLogsCount} Failed
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]">
                  <Activity className="w-5 h-5" />
                </div>
              </div>
            </button>
          </section>

          {/* Overview Analytics + All Sections */}
          {activeSection === 'overview' && (
            <>
              <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="p-6 rounded-2xl bg-white border border-[#E6E2D8] space-y-4 shadow-xs">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-base font-bold text-[#1A1918] flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-[#8B1E24]" />
                      <span>Store Governance Breakdown</span>
                    </h3>
                    <button
                      onClick={() => setActiveSection('stores')}
                      className="text-xs font-bold text-[#8B1E24] hover:underline flex items-center gap-0.5 cursor-pointer"
                    >
                      Manage Stores <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="space-y-3 text-xs">
                    {[
                      { label: 'Verified & Live', count: verifiedCount, color: 'bg-[#047857]' },
                      { label: 'Pending Review', count: pendingCount, color: 'bg-[#B45309]' },
                      { label: 'Rejected KYC', count: rejectedCount, color: 'bg-[#DC2626]' },
                    ].map((row) => {
                      const pct = stores.length > 0 ? Math.round((row.count / stores.length) * 100) : 0;
                      return (
                        <div key={row.label} className="space-y-1.5">
                          <div className="flex justify-between text-[#3E3B36] font-semibold">
                            <span>{row.label}</span>
                            <span>
                              {row.count} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-[#F1EFE9] overflow-hidden">
                            <div className={`h-full rounded-full ${row.color}`} style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="p-6 rounded-2xl bg-white border border-[#E6E2D8] space-y-4 shadow-xs">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-base font-bold text-[#1A1918] flex items-center gap-2">
                      <Radio className="w-4 h-4 text-[#8B6F3D]" />
                      <span>Account Control &amp; Quick Navigation</span>
                    </h3>
                    <button
                      onClick={() => setActiveSection('users')}
                      className="text-xs font-bold text-[#8B1E24] hover:underline flex items-center gap-0.5 cursor-pointer"
                    >
                      Accounts ({users.length}) <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-[#EFECE4]">
                      <div className="text-[#6B6760] font-medium">Deactivated Accounts</div>
                      <div className="font-serif text-xl font-bold text-[#991B1B] mt-0.5">
                        {deactivatedUsersCount} Users
                      </div>
                    </div>
                    <div className="p-3.5 rounded-xl bg-[#FAF9F6] border border-[#EFECE4]">
                      <div className="text-[#6B6760] font-medium">Pending Approvals</div>
                      <div className="font-serif text-xl font-bold text-[#B45309] mt-0.5">
                        {pendingSubs.length} Partners
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Link
                      href="/merchant"
                      target="_blank"
                      className="px-3.5 py-2 rounded-xl bg-[#FAF9F6] hover:bg-[#F4F1EA] border border-[#E6E2D8] text-xs font-bold text-[#1A1918] flex items-center gap-1.5"
                    >
                      <Store className="w-3.5 h-3.5 text-[#8B1E24]" /> Open Merchant Studio
                    </Link>
                    <Link
                      href="/explore"
                      target="_blank"
                      className="px-3.5 py-2 rounded-xl bg-[#FAF9F6] hover:bg-[#F4F1EA] border border-[#E6E2D8] text-xs font-bold text-[#1A1918] flex items-center gap-1.5"
                    >
                      <Compass className="w-3.5 h-3.5 text-[#8B6F3D]" /> Open Customer Radar
                    </Link>
                  </div>
                </div>
              </section>

              {renderUsersSection()}
              {renderSubscriptionsSection()}
              {renderMessagesSection()}
              {renderStoresSection()}
              {renderPaymentLogsSection()}
            </>
          )}

          {activeSection === 'stores' && renderStoresSection()}
          {activeSection === 'products' && renderProductsSection()}
          {activeSection === 'users' && renderUsersSection()}
          {activeSection === 'subscriptions' && renderSubscriptionsSection()}
          {activeSection === 'payment_logs' && renderPaymentLogsSection()}
          {activeSection === 'messages' && renderMessagesSection()}
        </main>
      </div>

      {/* DEACTIVATE CONFIRMATION MODAL (Account or Subscription Plan) */}
      {deactivateTarget && (
        <div className="fixed inset-0 z-50 bg-[#1A1918]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmDeactivateModal}
            className="bg-white border border-[#E6E2D8] rounded-2xl w-full max-w-md p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#EFECE4] pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]">
                  <Ban className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif text-lg font-bold text-[#1A1918]">
                    {deactivateTarget.kind === 'account'
                      ? 'Deactivate User Account?'
                      : deactivateTarget.kind === 'plan'
                        ? 'Deactivate Subscription Plan?'
                        : deactivateTarget.kind === 'product_warn'
                          ? 'Send Warning to Shopkeeper?'
                          : deactivateTarget.kind === 'product_deactivate'
                            ? 'Deactivate Product Listing?'
                            : 'Ban Product Listing?'}
                  </h3>
                  <p className="text-xs text-[#6B6760]">{deactivateTarget.label}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDeactivateTarget(null);
                  setDeactivateReason('');
                }}
                className="text-[#8D877D] hover:text-[#1A1918] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {deactivateTarget.kind.startsWith('product_') && (
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Misleading price or fake MRP',
                  'Blurry or mismatched product image',
                  'Prohibited / counterfeit item',
                  'Expired stock or incorrect details',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setDeactivateReason(preset)}
                    className="px-2.5 py-1 rounded-lg bg-[#FAF9F6] hover:bg-[#F4F1EA] border border-[#E6E2D8] text-[11px] font-semibold text-[#4B4843] cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            )}

            <div className="text-xs">
              <label className="block font-bold text-[#4B4843] mb-1.5 uppercase tracking-wider text-[10px]">
                {deactivateTarget.kind === 'product_warn'
                  ? 'Warning Message (Sent live & push notification to Shopkeeper)'
                  : 'Action Reason (Shown to Shopkeeper / User)'}
              </label>
              <input
                type="text"
                value={deactivateReason}
                onChange={(e) => setDeactivateReason(e.target.value)}
                placeholder={
                  deactivateTarget.kind === 'account'
                    ? 'e.g. Policy violation or customer verification pending'
                    : deactivateTarget.kind === 'plan'
                      ? 'e.g. Plan suspended by Admin or payment disputed'
                      : 'e.g. Misleading price or prohibited product image'
                }
                className="w-full bg-[#FAF9F6] border border-[#DDD7CB] focus:border-[#1A1918] focus:bg-white rounded-xl px-3 py-2.5 text-[#1A1918] outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setDeactivateTarget(null);
                  setDeactivateReason('');
                }}
                className="px-4 py-2 rounded-xl bg-[#FAF9F6] border border-[#E6E2D8] text-[#4B4843] hover:text-[#1A1918] text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className={`px-4 py-2 rounded-xl text-white text-xs font-bold cursor-pointer ${
                  deactivateTarget.kind === 'product_warn'
                    ? 'bg-[#B45309] hover:bg-[#92400E]'
                    : 'bg-[#DC2626] hover:bg-[#991B1B]'
                }`}
              >
                {deactivateTarget.kind === 'product_warn'
                  ? 'Send Warning'
                  : deactivateTarget.kind === 'product_ban'
                    ? 'Confirm Ban'
                    : 'Confirm Deactivate'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CREATE MODAL: Add New Store */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-[#1A1918]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E6E2D8] rounded-2xl w-full max-w-lg p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#EFECE4] pb-3">
              <h3 className="font-serif text-lg font-bold text-[#1A1918] flex items-center gap-2">
                <Plus className="w-5 h-5 text-[#8B1E24]" />
                <span>Add New Storefront</span>
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-[#8D877D] hover:text-[#1A1918] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateStore} className="space-y-3 text-xs">
              <div>
                <label className="block text-[#4B4843] font-bold mb-1">Store Name *</label>
                <input
                  type="text"
                  required
                  value={newStore.store_name}
                  onChange={(e) => setNewStore({ ...newStore, store_name: e.target.value })}
                  placeholder="e.g. Anand Dairy & Sweets"
                  className="w-full bg-[#FAF9F6] border border-[#DDD7CB] rounded-xl px-3 py-2 text-[#1A1918] outline-none focus:border-[#1A1918]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#4B4843] font-bold mb-1">Category</label>
                  <select
                    value={newStore.category}
                    onChange={(e) => setNewStore({ ...newStore, category: e.target.value })}
                    className="w-full bg-[#FAF9F6] border border-[#DDD7CB] rounded-xl px-3 py-2 text-[#1A1918] outline-none focus:border-[#1A1918]"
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
                  <label className="block text-[#4B4843] font-bold mb-1">Business Type</label>
                  <select
                    value={newStore.business_offering_type}
                    onChange={(e) => setNewStore({ ...newStore, business_offering_type: e.target.value })}
                    className="w-full bg-[#FAF9F6] border border-[#DDD7CB] rounded-xl px-3 py-2 text-[#1A1918] outline-none focus:border-[#1A1918]"
                  >
                    <option value="product_selling">Product Selling</option>
                    <option value="service_providing">Service Providing</option>
                    <option value="both">Both</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[#4B4843] font-bold mb-1">Phone Contact</label>
                <input
                  type="text"
                  value={newStore.phone_contact}
                  onChange={(e) => setNewStore({ ...newStore, phone_contact: e.target.value })}
                  placeholder="e.g. 9811002233"
                  className="w-full bg-[#FAF9F6] border border-[#DDD7CB] rounded-xl px-3 py-2 text-[#1A1918] outline-none focus:border-[#1A1918]"
                />
              </div>

              <div>
                <label className="block text-[#4B4843] font-bold mb-1">Address *</label>
                <input
                  type="text"
                  required
                  value={newStore.address_line}
                  onChange={(e) => setNewStore({ ...newStore, address_line: e.target.value })}
                  placeholder="e.g. Shop 4, Main Market, Sector 12"
                  className="w-full bg-[#FAF9F6] border border-[#DDD7CB] rounded-xl px-3 py-2 text-[#1A1918] outline-none focus:border-[#1A1918]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#4B4843] font-bold mb-1">City</label>
                  <input
                    type="text"
                    value={newStore.city}
                    onChange={(e) => setNewStore({ ...newStore, city: e.target.value })}
                    className="w-full bg-[#FAF9F6] border border-[#DDD7CB] rounded-xl px-3 py-2 text-[#1A1918] outline-none focus:border-[#1A1918]"
                  />
                </div>
                <div>
                  <label className="block text-[#4B4843] font-bold mb-1">Pincode</label>
                  <input
                    type="text"
                    value={newStore.pincode}
                    onChange={(e) => setNewStore({ ...newStore, pincode: e.target.value })}
                    className="w-full bg-[#FAF9F6] border border-[#DDD7CB] rounded-xl px-3 py-2 text-[#1A1918] outline-none focus:border-[#1A1918]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#4B4843] font-bold mb-1">Verification Status</label>
                <select
                  value={newStore.verification_status}
                  onChange={(e) => setNewStore({ ...newStore, verification_status: e.target.value as any })}
                  className="w-full bg-[#FAF9F6] border border-[#DDD7CB] rounded-xl px-3 py-2 text-[#1A1918] outline-none focus:border-[#1A1918]"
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
                  className="px-4 py-2 rounded-xl bg-[#FAF9F6] border border-[#E6E2D8] text-[#4B4843] font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-[#1A1918] hover:bg-[#8B1E24] text-white font-bold disabled:opacity-50 cursor-pointer"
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
        <div className="fixed inset-0 z-50 bg-[#1A1918]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E6E2D8] rounded-2xl w-full max-w-lg p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#EFECE4] pb-3">
              <h3 className="font-serif text-lg font-bold text-[#1A1918] flex items-center gap-2">
                <Edit className="w-5 h-5 text-[#8B1E24]" />
                <span>Edit Store: {currentEditStore.store_name}</span>
              </h3>
              <button
                onClick={() => {
                  setShowEditModal(false);
                  setCurrentEditStore(null);
                }}
                className="text-[#8D877D] hover:text-[#1A1918] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditStore} className="space-y-3 text-xs">
              <div>
                <label className="block text-[#4B4843] font-bold mb-1">Store Name</label>
                <input
                  type="text"
                  required
                  value={currentEditStore.store_name}
                  onChange={(e) => setCurrentEditStore({ ...currentEditStore, store_name: e.target.value })}
                  className="w-full bg-[#FAF9F6] border border-[#DDD7CB] rounded-xl px-3 py-2 text-[#1A1918] outline-none focus:border-[#1A1918]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#4B4843] font-bold mb-1">Category</label>
                  <select
                    value={currentEditStore.category}
                    onChange={(e) => setCurrentEditStore({ ...currentEditStore, category: e.target.value })}
                    className="w-full bg-[#FAF9F6] border border-[#DDD7CB] rounded-xl px-3 py-2 text-[#1A1918] outline-none focus:border-[#1A1918]"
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
                  <label className="block text-[#4B4843] font-bold mb-1">Status</label>
                  <select
                    value={currentEditStore.verification_status}
                    onChange={(e) =>
                      setCurrentEditStore({
                        ...currentEditStore,
                        verification_status: e.target.value as any,
                      })
                    }
                    className="w-full bg-[#FAF9F6] border border-[#DDD7CB] rounded-xl px-3 py-2 text-[#1A1918] outline-none focus:border-[#1A1918]"
                  >
                    <option value="verified">Verified</option>
                    <option value="pending">Pending</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[#4B4843] font-bold mb-1">Phone Contact</label>
                <input
                  type="text"
                  value={currentEditStore.phone_contact || ''}
                  onChange={(e) => setCurrentEditStore({ ...currentEditStore, phone_contact: e.target.value })}
                  className="w-full bg-[#FAF9F6] border border-[#DDD7CB] rounded-xl px-3 py-2 text-[#1A1918] outline-none focus:border-[#1A1918]"
                />
              </div>

              <div>
                <label className="block text-[#4B4843] font-bold mb-1">Address</label>
                <input
                  type="text"
                  value={currentEditStore.address_line}
                  onChange={(e) => setCurrentEditStore({ ...currentEditStore, address_line: e.target.value })}
                  className="w-full bg-[#FAF9F6] border border-[#DDD7CB] rounded-xl px-3 py-2 text-[#1A1918] outline-none focus:border-[#1A1918]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#4B4843] font-bold mb-1">City</label>
                  <input
                    type="text"
                    value={currentEditStore.city}
                    onChange={(e) => setCurrentEditStore({ ...currentEditStore, city: e.target.value })}
                    className="w-full bg-[#FAF9F6] border border-[#DDD7CB] rounded-xl px-3 py-2 text-[#1A1918] outline-none focus:border-[#1A1918]"
                  />
                </div>
                <div>
                  <label className="block text-[#4B4843] font-bold mb-1">Pincode</label>
                  <input
                    type="text"
                    value={currentEditStore.pincode}
                    onChange={(e) => setCurrentEditStore({ ...currentEditStore, pincode: e.target.value })}
                    className="w-full bg-[#FAF9F6] border border-[#DDD7CB] rounded-xl px-3 py-2 text-[#1A1918] outline-none focus:border-[#1A1918]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="editLiveOpen"
                  checked={Boolean(currentEditStore.is_live_open)}
                  onChange={(e) => setCurrentEditStore({ ...currentEditStore, is_live_open: e.target.checked })}
                  className="rounded accent-[#8B1E24]"
                />
                <label htmlFor="editLiveOpen" className="text-[#4B4843] font-bold cursor-pointer">
                  Counter Currently Live Open on Radar
                </label>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                    setCurrentEditStore(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#FAF9F6] border border-[#E6E2D8] text-[#4B4843] font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-[#1A1918] hover:bg-[#8B1E24] text-white font-bold disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Updating...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE STORE MODAL */}
      {storeToDelete && (
        <div className="fixed inset-0 z-50 bg-[#1A1918]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#FECACA] rounded-2xl w-full max-w-md p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-serif text-lg font-bold text-[#1A1918]">Delete Storefront?</h3>
                <p className="text-xs text-[#6B6760]">This action is permanent and cannot be undone.</p>
              </div>
            </div>

            <p className="text-xs text-[#4B4843] bg-[#FAF9F6] p-3 rounded-xl border border-[#EFECE4]">
              Are you sure you want to delete <strong className="text-[#1A1918]">{storeToDelete.store_name}</strong>?
              All associated products and media will be removed.
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStoreToDelete(null)}
                className="px-4 py-2 rounded-xl bg-[#FAF9F6] border border-[#E6E2D8] text-[#4B4843] text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleDeleteStore}
                className="px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-[#991B1B] text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? 'Deleting...' : 'Yes, Delete Store'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* MEDIA LIGHTBOX MODAL (STORE BANNER / DP / CUSTOMER & SHOPKEEPER AVATAR) */}
      {mediaPreview && (
        <div
          onClick={() => setMediaPreview(null)}
          className="fixed inset-0 z-50 bg-[#1A1918]/80 backdrop-blur-xs flex items-center justify-center p-4 cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-[#E6E2D8] rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl cursor-default"
          >
            <div className="px-5 py-3.5 border-b border-[#EFECE4] flex items-center justify-between">
              <div>
                <h4 className="font-serif font-bold text-[#1A1918] text-sm">{mediaPreview.title}</h4>
                {mediaPreview.subtitle && (
                  <p className="text-[11px] text-[#6B6760]">{mediaPreview.subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setMediaPreview(null)}
                className="px-2.5 py-1 rounded-lg bg-[#FAF9F6] border border-[#E6E2D8] text-xs font-bold text-[#1A1918] cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="bg-[#FAF9F6] p-4 flex items-center justify-center max-h-[70vh]">
              <img
                src={mediaPreview.url}
                alt={mediaPreview.title}
                className="max-h-[60vh] w-auto rounded-xl object-contain border border-[#E6E2D8]"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
