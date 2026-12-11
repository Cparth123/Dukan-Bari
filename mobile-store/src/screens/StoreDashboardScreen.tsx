import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  TextInput,
  Modal,
  Alert,
  Linking,
  ActivityIndicator,
  Switch,
  Platform,
  StatusBar,
  KeyboardAvoidingView,
  Image,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useResponsive } from '../utils/responsive';
import {
  Store,
  MapPin,
  MessageCircle,
  Sparkles,
  ShoppingBag,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  Send,
  Zap,
  Phone,
  X,
  Share2,
  Star,
  Clock,
  Navigation2,
  RotateCcw,
  LogOut,
  ChevronRight,
  ShieldCheck,
  Percent,
  ArrowLeft,
  Camera,
  UploadCloud,
  ImageIcon,
  Bell,
  Edit3,
  Pencil,
  CreditCard,
  RefreshCw,
  Check,
  CheckCheck,
  ChevronDown,
} from 'lucide-react-native';
import { THEME, RADIUS } from '../theme/designSystem';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import * as Notifications from 'expo-notifications';
import { api } from '../lib/api';
import { getSocket, toggleStoreLiveStatus, sendChatMessage, emitTyping, emitStopTyping, emitMarkSeen } from '../lib/socket';
import PartnerSubscriptionSection from '../components/PartnerSubscriptionSection';
import InteractiveGoogleRadarMap, { RadarStore } from '../components/InteractiveGoogleRadarMap';
import { DashboardCardSkeleton, ProductGridSkeleton, SyncTransactionBanner } from '../components/SkeletonLoader';
import SelectDropdownModal, {
  SELLER_BUSINESS_CATEGORIES,
  DAILY_TIME_SLOTS,
} from '../components/SelectDropdownModal';

try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
} catch { }

export default function StoreDashboardScreen() {
  const {
    store,
    subscription,
    signOut,
    clearCache,
    toggleLiveStatus,
    updateCoordinates,
    deleteAccount,
    updateStoreProfile,
    syncStoreState,
    refreshSubscription,
    syncSubscription,
    activateSubscription,
  } = useAuth();

  // Active Tab: 1. Profile, 2. Products, 3. Deals, 4. Nearby, 5. Chats, 6. Reviews, 7. Subscription
  const [activeTab, setActiveTab] = useState<'profile' | 'products' | 'deals' | 'nearby' | 'chats' | 'reviews' | 'subscription'>('profile');

  useEffect(() => {
    refreshSubscription();
  }, [store?.id]);

  useEffect(() => {
    if (subscription?.status === 'expired' || subscription?.status === 'deactivated') {
      setActiveTab('subscription');
    }
  }, [subscription?.status]);

  // Tab 1: Store Profile & Location State
  const [storeName, setStoreName] = useState(store?.storeName || (store as any)?.name || '');
  const [category, setCategory] = useState(store?.category || 'General Store');
  const [offeringType, setOfferingType] = useState<'selling' | 'services' | 'hybrid'>('selling');
  const [primaryPhone, setPrimaryPhone] = useState(store?.phoneContact || (store as any)?.phone || '');
  const [whatsappPhone, setWhatsappPhone] = useState(store?.phoneContact || (store as any)?.phone || '');
  const [openTime, setOpenTime] = useState('08:30 AM');
  const [closeTime, setCloseTime] = useState('10:00 PM');
  const [stateName, setStateName] = useState('Gujarat');
  const [cityName, setCityName] = useState('');
  const [pincode, setPincode] = useState('');
  const [address, setAddress] = useState(store?.addressLine || (store as any)?.address || '');
  const [latitude, setLatitude] = useState(String(store?.latitude || 21.1702));
  const [longitude, setLongitude] = useState(String(store?.longitude || 72.8311));
  const [savingProfile, setSavingProfile] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  // Store Banner & Logo Upload State
  const [bannerUrl, setBannerUrl] = useState((store as any)?.banner_url || (store as any)?.bannerUrl || '');
  const [logoUrl, setLogoUrl] = useState((store as any)?.logo_url || (store as any)?.logoUrl || '');
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  // Sync profile fields whenever store object is loaded/updated
  useEffect(() => {
    if (store) {
      const s = store as any;
      if (store.storeName || s.name) setStoreName(store.storeName || s.name);
      if (store.category) setCategory(store.category);
      if (s.business_offering_type) {
        const t = String(s.business_offering_type);
        setOfferingType(t.includes('service') ? 'services' : t.includes('hybrid') ? 'hybrid' : 'selling');
      }
      if (store.phoneContact || s.phone) {
        setPrimaryPhone(store.phoneContact || s.phone);
      }
      if (s.whatsapp_number || store.phoneContact || s.phone) {
        setWhatsappPhone(s.whatsapp_number || store.phoneContact || s.phone);
      }
      if (s.standard_open_time) setOpenTime(s.standard_open_time);
      if (s.standard_close_time) setCloseTime(s.standard_close_time);
      if (s.state) setStateName(s.state);
      if (s.city) setCityName(s.city);
      if (s.pincode) setPincode(s.pincode);
      if (store.addressLine || s.address) setAddress(store.addressLine || s.address);
      if (store.latitude) setLatitude(String(store.latitude));
      if (store.longitude) setLongitude(String(store.longitude));
      if (s.banner_url !== undefined) setBannerUrl(s.banner_url || '');
      if (s.logo_url !== undefined) setLogoUrl(s.logo_url || '');
    }
  }, [store]);

  // Tab 2: Products & Services State
  const [products, setProducts] = useState<any[]>([]);
  const [newProdName, setNewProdName] = useState('');
  const [newProdCategory, setNewProdCategory] = useState('Dairy');
  const [newProdPrice, setNewProdPrice] = useState('');
  const [newProdMrp, setNewProdMrp] = useState('');
  const [newProdInStock, setNewProdInStock] = useState(true);
  const [newProdImage, setNewProdImage] = useState('');
  const [uploadingProdImg, setUploadingProdImg] = useState(false);
  const [showAddProdModal, setShowAddProdModal] = useState(false);

  // Edit Product State
  const [editingProduct, setEditingProduct] = useState<any | null>(null);
  const [editProdName, setEditProdName] = useState('');
  const [editProdCategory, setEditProdCategory] = useState('');
  const [editProdPrice, setEditProdPrice] = useState('');
  const [editProdMrp, setEditProdMrp] = useState('');
  const [editProdInStock, setEditProdInStock] = useState(true);
  const [editProdImage, setEditProdImage] = useState('');
  const [uploadingEditProdImg, setUploadingEditProdImg] = useState(false);
  const [savingEditProd, setSavingEditProd] = useState(false);

  // Tab 3: Deals State
  const [deals, setDeals] = useState<any[]>([]);
  const [dealTitle, setDealTitle] = useState('');
  const [dealDiscount, setDealDiscount] = useState('FLAT 20% OFF');
  const [dealDescription, setDealDescription] = useState('');

  // Edit Deal Modal State
  const [editingDeal, setEditingDeal] = useState<any | null>(null);
  const [editDealTitle, setEditDealTitle] = useState('');
  const [editDealDiscount, setEditDealDiscount] = useState('');
  const [editDealDesc, setEditDealDesc] = useState('');
  const [editDealActive, setEditDealActive] = useState(true);
  const [savingEditDeal, setSavingEditDeal] = useState(false);

  // Tab 4: Nearby Shops State
  const [nearbyShops, setNearbyShops] = useState<any[]>([]);
  const [selectedNearbyStore, setSelectedNearbyStore] = useState<RadarStore | null>(null);

  // Sync, Skeleton & Pending Transaction Indicator State
  const [loadingDashboard, setLoadingDashboard] = useState(true);
  const [syncingData, setSyncingData] = useState(false);
  const [previewMedia, setPreviewMedia] = useState<{ url: string; title: string } | null>(null);
  const [dropdownKind, setDropdownKind] = useState<'category' | 'open_time' | 'close_time' | null>(null);
  const [pendingTxLabel, setPendingTxLabel] = useState<string | null>(null);

  // Tab 5: Chats State
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeChat, setActiveChat] = useState<any | null>(null);
  const [chatMessages, setChatMessages] = useState<
    Array<{
      id?: string;
      sender: 'user' | 'store';
      text: string;
      media_url?: string | null;
      media_type?: string;
      is_read?: boolean;
      time: string;
    }>
  >([]);
  const [chatInput, setChatInput] = useState('');
  const [instantQuotePrice, setInstantQuotePrice] = useState('');
  const [customerTypingConvId, setCustomerTypingConvId] = useState<string | null>(null);
  const typingTimeoutRef = useRef<any>(null);
  const activeChatRef = useRef<any>(null);

  useEffect(() => {
    activeChatRef.current = activeChat;
  }, [activeChat]);

  // Live Push Notification & In-app Alert State
  const [incomingAlert, setIncomingAlert] = useState<{ senderName: string; text: string; convId: string } | null>(null);

  // Tab 6: Customer Reviews State
  const [reviews, setReviews] = useState<any[]>([]);

  const loadStoreData = useCallback(async (isManualSync = false) => {
    if (isManualSync) setSyncingData(true);
    try {
      if (store?.id) {
        const storeRes = await api.stores.getById(store.id).catch(() => null);
        if (storeRes?.store) {
          const full = storeRes.store;
          setStoreName(full.name || full.store_name || '');
          setCategory(full.category || 'General Store');
          const ot = String(full.business_offering_type || 'product_selling');
          setOfferingType(ot.includes('service') ? 'services' : ot.includes('hybrid') ? 'hybrid' : 'selling');
          setPrimaryPhone(full.phone || full.phone_contact || '');
          setWhatsappPhone(full.whatsapp_number || full.phone || '');
          setOpenTime(full.standard_open_time || '08:30 AM');
          setCloseTime(full.standard_close_time || '10:00 PM');
          setStateName(full.state || 'Gujarat');
          setCityName(full.city || 'Surat');
          setPincode(full.pincode || '395004');
          setAddress(full.address || full.address_line || '');
          if (full.latitude !== undefined) setLatitude(String(full.latitude));
          if (full.longitude !== undefined) setLongitude(String(full.longitude));
          setBannerUrl(full.banner_url || full.bannerUrl || '');
          setLogoUrl(full.logo_url || full.logoUrl || '');
          syncStoreState({
            storeName: full.name || full.store_name,
            category: full.category,
            phoneContact: full.phone,
            whatsapp_number: full.whatsapp_number,
            addressLine: full.address,
            city: full.city,
            state: full.state,
            pincode: full.pincode,
            standard_open_time: full.standard_open_time,
            standard_close_time: full.standard_close_time,
            business_offering_type: full.business_offering_type,
            banner_url: full.banner_url || full.bannerUrl || null,
            logo_url: full.logo_url || full.logoUrl || null,
            isLiveOpen: full.is_live_open ?? true,
            latitude: Number(full.latitude) || 21.1702,
            longitude: Number(full.longitude) || 72.8311,
          });
        }

        const prodRes = await api.products.listByStore(store.id).catch(() => ({ products: [] }));
        if (prodRes?.products) {
          setProducts(prodRes.products);
        }

        const offersRes = await api.offers.list({ store_id: store.id }).catch(() => null);
        if (offersRes?.offers) {
          setDeals(offersRes.offers.map((o: any) => ({
            id: o.id,
            title: o.title,
            description: o.description || '',
            discount: o.discount_tag || (o.discount_percentage ? `${o.discount_percentage}% OFF` : (o.discount_type || 'Special Deal')),
            active: o.is_active ?? true,
          })));
        }

        // Nearby Shops (real registered stores from DB, excluding self)
        const storesRes = await api.stores.list().catch(() => ({ stores: [] }));
        if (storesRes?.stores) {
          const others = storesRes.stores
            .filter((s: any) => s.id !== store.id)
            .map((s: any, idx: number) => ({
              id: s.id,
              name: s.name || s.store_name,
              category: s.category || 'General Store',
              address: `${s.address || s.address_line || ''}${s.city ? ', ' + s.city : ''}` || 'Local Market Area',
              distanceKm: Number(s.distance_km) || parseFloat((0.3 + (idx + 1) * 0.25).toFixed(1)),
              distance: `${s.distance_km || (0.3 + (idx + 1) * 0.25).toFixed(1)} km`,
              walkMinutes: Math.round(3 + (idx + 1) * 2),
              isOpen: s.is_live_open ?? true,
              phone: s.phone || s.phone_contact || '',
              rating: Number(s.rating) || 4.8,
              lat: Number(s.latitude) || 21.1702,
              lng: Number(s.longitude) || 72.8311,
            }));
          setNearbyShops(others);
        }

        const revRes = await api.reviews.listByStore(store.id).catch(() => ({ reviews: [] }));
        if (revRes?.reviews) {
          setReviews(revRes.reviews);
        }

        const convRes = await api.conversations.list().catch(() => ({ conversations: [] }));
        if (convRes?.conversations) {
          setConversations(
            convRes.conversations.map((c: any) => ({
              id: c.id,
              customerName: c.customer_name || c.customer?.full_name || c.users?.full_name || 'Customer Shopper',
              customerAvatar: c.customer_avatar || c.customer?.avatar_url || c.users?.avatar_url || null,
              lastMessage: c.last_message || 'Inquiring about store items',
              time: c.last_message_at ? new Date(c.last_message_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recently',
              unread: c.unread_count_store > 0,
            }))
          );
        }
      }
    } catch (err) {
      console.warn('Store data load notice:', err);
    } finally {
      setLoadingDashboard(false);
      setSyncingData(false);
    }
  }, [store?.id]);

  // 1. Load initial data from backend API & wire sockets
  useEffect(() => {
    let isMounted = true;
    let activeSocket: any = null;

    loadStoreData(false);

    // Socket: Join store room & radar and subscribe to ALL real-time mutations
    if (store?.id) {
      getSocket().then((socket) => {
        activeSocket = socket;
        socket.emit('join_store', store.id);
        socket.emit('join_radar');

        const handleIncoming = (msg: any) => {
          if (!isMounted) return;
          const text = msg.text || msg.content || '';
          if (!text && !msg.media_url) return;
          const msgId = msg.id;
          const isUser = msg.sender_role === 'customer' || (msg.sender_id && msg.sender_id !== store?.id && msg.sender_role !== 'dukandar');

          // Trigger Live Push Notification & In-App Alert if message from customer
          if (isUser) {
            setCustomerTypingConvId(null);
            try {
              Notifications.scheduleNotificationAsync({
                content: {
                  title: `New Message from ${msg.sender_name || 'Customer'}`,
                  body: text,
                  sound: 'default',
                  data: { conversationId: msg.conversation_id },
                },
                trigger: null,
              }).catch(() => {});
            } catch {}

            if (activeChatRef.current?.id === msg.conversation_id) {
              emitMarkSeen(msg.conversation_id).catch(() => {});
              api.conversations.markSeen(msg.conversation_id).catch(() => {});
            }

            setIncomingAlert({
              senderName: msg.sender_name || 'Customer Shopper',
              text,
              convId: msg.conversation_id,
            });
            setTimeout(() => setIncomingAlert(null), 6500);
          }

          setActiveChat((currentChat: any) => {
            if (currentChat && (msg.conversation_id === currentChat.id || !msg.conversation_id)) {
              setChatMessages((prev) => {
                // Deduplicate by message ID
                if (msgId && prev.some((m) => m.id === msgId)) return prev;

                // Replace optimistic temp message if matching text & sender
                const tempIdx = prev.findIndex(
                  (m) => (m.id?.startsWith('temp_') || !m.id) && m.text === text && m.sender === (isUser ? 'user' : 'store')
                );
                if (tempIdx !== -1) {
                  const updated = [...prev];
                  updated[tempIdx] = {
                    id: msgId || updated[tempIdx].id,
                    sender: isUser ? 'user' : 'store',
                    text,
                    media_url: msg.media_url || null,
                    media_type: msg.media_type || 'none',
                    time: new Date(msg.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                  };
                  return updated;
                }

                return [
                  ...prev,
                  {
                    id: msgId || `msg_${Date.now()}`,
                    sender: isUser ? 'user' : 'store',
                    text,
                    media_url: msg.media_url || null,
                    media_type: msg.media_type || 'none',
                    time: new Date(msg.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                  },
                ];
              });
            }
            return currentChat;
          });

          // Also update conversations list
          setConversations((prev) => {
            const incomingAvatar = msg.customer_avatar || (isUser ? msg.sender_avatar : null) || null;
            const foundIdx = prev.findIndex((c) => c.id === msg.conversation_id);
            if (foundIdx !== -1) {
              const updated = [...prev];
              updated[foundIdx] = {
                ...updated[foundIdx],
                customerAvatar: updated[foundIdx].customerAvatar || incomingAvatar,
                lastMessage: text,
                time: 'Just now',
                unread: isUser,
              };
              return updated;
            }
            return [
              {
                id: msg.conversation_id || `conv_${Date.now()}`,
                customerName: msg.sender_name || 'Customer Shopper',
                customerAvatar: incomingAvatar,
                lastMessage: text,
                time: 'Just now',
                unread: isUser,
              },
              ...prev,
            ];
          });
        };

        // Listen to both direct room messages and store chat notifications
        socket.on('new_message', handleIncoming);
        socket.on('chat_notification', (data: any) => {
          if (data?.message) handleIncoming(data.message);
        });

        // Live sync store updates (banner, logo, profile, status)
        socket.on('store_updated', (ev: any) => {
          if (!isMounted || !ev) return;
          const sid = String(ev.storeId || ev.store_id || ev.store?.id || '');
          if (sid === String(store.id) && ev.store) {
            const full = ev.store;
            if (full.banner_url !== undefined) setBannerUrl(full.banner_url || '');
            if (full.logo_url !== undefined) setLogoUrl(full.logo_url || '');
            if (full.name) setStoreName(full.name);
            syncStoreState({
              storeName: full.name || full.store_name,
              banner_url: full.banner_url ?? null,
              logo_url: full.logo_url ?? null,
              isLiveOpen: full.is_live_open ?? true,
            });
          } else if (sid && sid !== String(store.id)) {
            setNearbyShops((prev) =>
              prev.map((sh) =>
                sh.id === sid
                  ? { ...sh, name: ev.store?.name || sh.name, category: ev.store?.category || sh.category, isOpen: ev.store?.is_live_open ?? sh.isOpen }
                  : sh
              )
            );
          }
        });

        socket.on('store_status_changed', (ev: any) => {
          if (!isMounted || !ev) return;
          const sid = String(ev.storeId || ev.store_id || '');
          const open = Boolean(ev.is_live_open ?? ev.isLiveOpen);
          if (sid === String(store.id)) {
            syncStoreState({ isLiveOpen: open });
          } else {
            setNearbyShops((prev) => prev.map((sh) => (sh.id === sid ? { ...sh, isOpen: open } : sh)));
          }
        });

        // Live sync product CRUD
        socket.on('product_added', (ev: any) => {
          if (!isMounted || !ev?.product) return;
          if (String(ev.storeId || ev.store_id) !== String(store.id)) return;
          setProducts((prev) => (prev.some((p) => p.id === ev.product.id) ? prev : [ev.product, ...prev]));
        });

        socket.on('product_updated', (ev: any) => {
          if (!isMounted || !ev?.product) return;
          if (String(ev.storeId || ev.store_id) !== String(store.id)) return;
          setProducts((prev) => prev.map((p) => (p.id === ev.product.id ? { ...p, ...ev.product } : p)));
        });

        socket.on('product_deleted', (ev: any) => {
          if (!isMounted || !ev?.productId) return;
          if (String(ev.storeId || ev.store_id) !== String(store.id)) return;
          setProducts((prev) => prev.filter((p) => p.id !== ev.productId));
        });

        socket.on('product_moderated', (ev: any) => {
          if (!isMounted || !ev?.productId) return;
          if (String(ev.storeId || ev.store_id) !== String(store.id)) return;
          if (ev.product) {
            setProducts((prev) => prev.map((p) => (p.id === ev.product.id ? { ...p, ...ev.product } : p)));
          }
          const actionLabel =
            ev.action === 'ban'
              ? 'Product Listing BANNED'
              : ev.action === 'deactivate'
                ? 'Product Listing Deactivated'
                : ev.action === 'warn'
                  ? 'Admin Warning on Listing'
                  : 'Product Listing Restored';
          Alert.alert(actionLabel, ev.reason || 'Check Products tab for updated status.');
        });

        // Live sync offers/deals CRUD
        socket.on('offer_created', (ev: any) => {
          if (!isMounted || !ev?.offer) return;
          if (String(ev.storeId || ev.store_id) !== String(store.id)) return;
          const o = ev.offer;
          setDeals((prev) =>
            prev.some((d) => d.id === o.id)
              ? prev
              : [{ id: o.id, title: o.title, description: o.description || '', discount: o.discount_tag || 'Special Deal', active: o.is_active ?? true }, ...prev]
          );
        });

        socket.on('offer_updated', (ev: any) => {
          if (!isMounted || !ev?.offer) return;
          if (String(ev.storeId || ev.store_id) !== String(store.id)) return;
          const o = ev.offer;
          setDeals((prev) =>
            prev.map((d) =>
              d.id === o.id
                ? { ...d, title: o.title, description: o.description || '', discount: o.discount_tag || d.discount, active: o.is_active ?? d.active }
                : d
            )
          );
        });

        socket.on('offer_deleted', (ev: any) => {
          if (!isMounted || !ev?.offerId) return;
          setDeals((prev) => prev.filter((d) => d.id !== ev.offerId));
        });

        // Live sync incoming customer reviews
        socket.on('new_review', (ev: any) => {
          if (!isMounted || !ev?.review) return;
          if (String(ev.storeId || ev.store_id) !== String(store.id)) return;
          setReviews((prev) => (prev.some((r) => r.id === ev.review.id) ? prev : [ev.review, ...prev]));
        });

        // Live sync subscription manual activation from Admin Portal
        socket.on('subscription_activated', (ev: any) => {
          if (!isMounted || !ev) return;
          if (ev.subscription) {
            syncSubscription(ev.subscription);
            if (ev.subscription.status === 'active') {
              Alert.alert(
                'Plan Activated!',
                `Your ${ev.subscription.plan_name} (₹${ev.subscription.amount}) is now ACTIVE!`
              );
            }
          } else {
            refreshSubscription();
          }
        });
        socket.on('subscription_updated', (ev: any) => {
          if (!isMounted || !ev?.subscription) return;
          syncSubscription(ev.subscription);
          if (ev.subscription.status === 'deactivated') {
            Alert.alert(
              'Subscription Deactivated',
              ev.subscription.deactivation_reason || 'Your partner subscription plan was deactivated by Platform Admin.'
            );
            setActiveTab('subscription');
          }
        });
        socket.on('admin_direct_message', (rec: any) => {
          if (!isMounted || !rec?.message) return;
          try {
            Notifications.scheduleNotificationAsync({
              content: {
                title: `Admin: ${rec.subject || 'Personal Message'}`,
                body: rec.message,
              },
              trigger: null,
            }).catch(() => {});
          } catch {}
          setIncomingAlert({
            senderName: `Admin • ${rec.subject || 'Direct Notice'}`,
            text: rec.message,
            convId: '',
          });
          setTimeout(() => setIncomingAlert(null), 7000);
          Alert.alert(rec.subject || 'Personal Message from LocalSetu Admin', rec.message);
        });
        socket.on('account_deactivated', (ev: any) => {
          if (!isMounted) return;
          Alert.alert(
            'Account Deactivated',
            ev?.reason ? `Deactivated by Platform Admin: ${ev.reason}` : 'Your account has been deactivated by Platform Admin.'
          );
          signOut();
        });

        socket.on('user_typing', (ev: any) => {
          if (!isMounted || !ev) return;
          if (ev.sender_role === 'customer' && ev.conversation_id) {
            setCustomerTypingConvId(String(ev.conversation_id));
          }
        });

        socket.on('user_stop_typing', (ev: any) => {
          if (!isMounted || !ev) return;
          if (ev.sender_role === 'customer') {
            setCustomerTypingConvId(null);
          }
        });

        socket.on('messages_seen', (ev: any) => {
          if (!isMounted || !ev) return;
          if (ev.viewer_role === 'customer') {
            setChatMessages((prev) =>
              prev.map((m) => (m.sender === 'store' ? { ...m, is_read: true } : m))
            );
          }
        });
      });
    }

    return () => {
      isMounted = false;
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (activeSocket) {
        activeSocket.off('new_message');
        activeSocket.off('chat_notification');
        activeSocket.off('store_updated');
        activeSocket.off('store_status_changed');
        activeSocket.off('product_added');
        activeSocket.off('product_updated');
        activeSocket.off('product_deleted');
        activeSocket.off('offer_created');
        activeSocket.off('offer_updated');
        activeSocket.off('offer_deleted');
        activeSocket.off('new_review');
        activeSocket.off('subscription_activated');
        activeSocket.off('subscription_updated');
        activeSocket.off('admin_direct_message');
        activeSocket.off('account_deactivated');
        activeSocket.off('user_typing');
        activeSocket.off('user_stop_typing');
        activeSocket.off('messages_seen');
      }
    };
  }, [store?.id, loadStoreData]);

  // Calculated Reviews stats (strictly real data)
  const reviewCount = reviews.length;
  const avgRating = reviews.length > 0
    ? (reviews.reduce((acc, r) => acc + (Number(r.rating) || 5), 0) / reviews.length).toFixed(1)
    : '0.0';

  const starCounts = [5, 4, 3, 2, 1].map((s) => ({
    star: s,
    count: reviews.filter((r) => Math.round(Number(r.rating)) === s).length,
    percentage: reviews.length > 0
      ? Math.round((reviews.filter((r) => Math.round(Number(r.rating)) === s).length / reviews.length) * 100)
      : 0,
  }));

  // Handle Pick Store Banner
  const handlePickBanner = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission Denied', 'Please allow photo gallery access to upload a store banner.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setUploadingBanner(true);
        const asset = result.assets[0];
        const payload = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
        const uploadRes = await api.upload.image(payload, 'dukan-bari/banners', bannerUrl);
        if (uploadRes?.url) {
          setBannerUrl(uploadRes.url);
          syncStoreState({ banner_url: uploadRes.url });
          if (store?.id) {
            await api.stores.update(store.id, { banner_url: uploadRes.url });
          }
          Alert.alert('Banner Saved', 'Store banner image updated in Cloud SQL and synced live!');
        }
      }
    } catch (e: any) {
      Alert.alert('Upload Notice', e.message || 'Failed to upload banner');
    } finally {
      setUploadingBanner(false);
    }
  };

  // Handle Pick Store Logo / Avatar
  const handlePickLogo = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission Denied', 'Please allow photo gallery access to upload a store logo.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setUploadingLogo(true);
        const asset = result.assets[0];
        const payload = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
        const uploadRes = await api.upload.image(payload, 'dukan-bari/logos', logoUrl);
        if (uploadRes?.url) {
          setLogoUrl(uploadRes.url);
          syncStoreState({ logo_url: uploadRes.url });
          if (store?.id) {
            await api.stores.update(store.id, { logo_url: uploadRes.url });
          }
          Alert.alert('Avatar Saved', 'Store logo/avatar updated in Cloud SQL and synced live!');
        }
      }
    } catch (e: any) {
      Alert.alert('Upload Notice', e.message || 'Failed to upload logo');
    } finally {
      setUploadingLogo(false);
    }
  };

  // Handle Pick Product Image
  const handlePickProductImage = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission Denied', 'Please allow photo gallery access to upload product image.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setUploadingProdImg(true);
        const asset = result.assets[0];
        const payload = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
        const uploadRes = await api.upload.image(payload, 'dukan-bari/products', newProdImage);
        if (uploadRes?.url) {
          setNewProdImage(uploadRes.url);
        }
      }
    } catch (e: any) {
      Alert.alert('Upload Notice', e.message || 'Failed to upload product image');
    } finally {
      setUploadingProdImg(false);
    }
  };

  // Handle Save Store Profile
  const handleSaveProfile = async () => {
    setSavingProfile(true);
    setPendingTxLabel('Syncing store profile updates to Cloud DB...');
    try {
      const lat = parseFloat(latitude) || 21.1702;
      const lng = parseFloat(longitude) || 72.8311;

      const mappedOffering =
        offeringType === 'services' ? 'service_only' : offeringType === 'hybrid' ? 'hybrid' : 'product_selling';

      if (store?.id) {
        await api.stores.update(store.id, {
          name: storeName,
          category,
          business_offering_type: mappedOffering,
          address,
          state: stateName,
          city: cityName,
          pincode,
          phone: primaryPhone,
          whatsapp_number: whatsappPhone,
          standard_open_time: openTime,
          standard_close_time: closeTime,
          latitude: lat,
          longitude: lng,
          banner_url: bannerUrl || null,
          logo_url: logoUrl || null,
        });
        syncStoreState({
          storeName,
          category,
          business_offering_type: mappedOffering,
          addressLine: address,
          state: stateName,
          city: cityName,
          pincode,
          phoneContact: primaryPhone,
          whatsapp_number: whatsappPhone,
          standard_open_time: openTime,
          standard_close_time: closeTime,
          latitude: lat,
          longitude: lng,
          banner_url: bannerUrl || null,
          logo_url: logoUrl || null,
        });
      }
      setSavingProfile(false);
      setPendingTxLabel(null);
      Alert.alert('Store Profile Saved', 'Updated in Cloud SQL database and broadcasted on live radar!');
    } catch (err: any) {
      setSavingProfile(false);
      setPendingTxLabel(null);
      Alert.alert('Save Error', err.message || 'Failed to update store');
    }
  };

  // Handle GPS Auto-detect
  const handleGetGps = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Please allow GPS location permission to get store coordinates.');
        return;
      }
      const loc = await Location.getCurrentPositionAsync({});
      setLatitude(loc.coords.latitude.toFixed(4));
      setLongitude(loc.coords.longitude.toFixed(4));
      Alert.alert('GPS Coordinates Synced', `Lat: ${loc.coords.latitude.toFixed(4)}, Lng: ${loc.coords.longitude.toFixed(4)}`);
    } catch {
      setLatitude('21.1702');
      setLongitude('72.8311');
      Alert.alert('GPS Location Set', 'Coordinates set to Katargam, Surat (21.1702, 72.8311)');
    }
  };

  // Handle Add Product
  const handleAddProduct = async () => {
    if (!newProdName.trim() || !newProdPrice.trim()) {
      Alert.alert('Required', 'Please enter Product Title and Price');
      return;
    }
    const priceNum = parseFloat(newProdPrice) || 0;
    const mrpNum = parseFloat(newProdMrp) || priceNum;
    const payload = {
      store_id: store?.id,
      name: newProdName.trim(),
      title: newProdName.trim(),
      category: newProdCategory,
      price: mrpNum > priceNum ? mrpNum : priceNum,
      offer_price: priceNum,
      sale_price: priceNum,
      mrp: mrpNum > priceNum ? mrpNum : undefined,
      image_url: newProdImage || undefined,
      in_stock: newProdInStock,
    };

    setPendingTxLabel(`Publishing "${newProdName.trim()}" to storefront...`);
    try {
      const res = store?.id ? await api.products.create(payload) : null;
      const savedProd = res?.product || { id: `prod_${Date.now()}`, ...payload };
      setProducts((prev) => (prev.some((p) => p.id === savedProd.id) ? prev : [savedProd, ...prev]));
      setShowAddProdModal(false);
      setNewProdName('');
      setNewProdPrice('');
      setNewProdMrp('');
      setNewProdImage('');
      Alert.alert('Product Published', `"${savedProd.name}" is now live in Cloud SQL & store catalog!`);
    } catch (err: any) {
      Alert.alert('Add Product Failed', err.message || 'Could not save product to Firebase DB.');
    } finally {
      setPendingTxLabel(null);
    }
  };

  // Handle Delete Product
  const handleDeleteProduct = (id: string) => {
    Alert.alert('Delete Product', 'Remove this product permanently from your store catalog?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setPendingTxLabel('Deleting product from catalog & syncing...');
          try {
            await api.products.delete(id);
            setProducts((prev) => prev.filter((p) => p.id !== id));
          } catch (err: any) {
            Alert.alert('Delete Failed', err.message || 'Could not delete product.');
          } finally {
            setPendingTxLabel(null);
          }
        },
      },
    ]);
  };

  // Handle Open Edit Product Modal
  const handleOpenEditProduct = (p: any) => {
    setEditingProduct(p);
    setEditProdName(p.name || p.title || '');
    setEditProdCategory(p.category || 'General');
    setEditProdPrice(String(p.offer_price || p.sale_price || p.price || ''));
    setEditProdMrp(p.mrp ? String(p.mrp) : (p.price && p.offer_price && p.price > p.offer_price ? String(p.price) : ''));
    setEditProdInStock(p.in_stock !== false);
    setEditProdImage(p.image_url || p.imageUrl || '');
  };

  // Handle Pick Image for Edit Product
  const handlePickEditProductImage = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission Denied', 'Please allow photo gallery access to upload product image.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setUploadingEditProdImg(true);
        const asset = result.assets[0];
        const payload = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
        const uploadRes = await api.upload.image(payload, 'dukan-bari/products', editProdImage);
        if (uploadRes?.url) {
          setEditProdImage(uploadRes.url);
        }
      }
    } catch (e: any) {
      Alert.alert('Upload Notice', e.message || 'Failed to upload product image');
    } finally {
      setUploadingEditProdImg(false);
    }
  };

  // Handle Save Edited Product
  const handleSaveEditProduct = async () => {
    if (!editingProduct) return;
    if (!editProdName.trim()) {
      Alert.alert('Required', 'Please enter product title');
      return;
    }
    const priceVal = parseFloat(editProdPrice);
    if (isNaN(priceVal) || priceVal < 0) {
      Alert.alert('Required', 'Please enter a valid price');
      return;
    }

    setSavingEditProd(true);
    const mrpVal = parseFloat(editProdMrp) || priceVal;
    const updates = {
      name: editProdName.trim(),
      title: editProdName.trim(),
      category: editProdCategory || 'General',
      price: mrpVal > priceVal ? mrpVal : priceVal,
      offer_price: priceVal,
      sale_price: priceVal,
      mrp: mrpVal > priceVal ? mrpVal : undefined,
      in_stock: editProdInStock,
      image_url: editProdImage || undefined,
      imageUrl: editProdImage || undefined,
    };

    setPendingTxLabel('Updating product details...');
    try {
      const updRes = await api.products.update(editingProduct.id, updates);
      const savedProd = updRes?.product ? { ...updates, ...updRes.product } : updates;
      setProducts((prev) =>
        prev.map((item) => (item.id === editingProduct.id ? { ...item, ...savedProd } : item))
      );
      setEditingProduct(null);
      Alert.alert('Product Updated', `"${updates.name}" has been updated live in catalog!`);
    } catch (err: any) {
      Alert.alert('Update Failed', err.message || 'Could not update product');
    } finally {
      setSavingEditProd(false);
      setPendingTxLabel(null);
    }
  };

  // Handle Broadcast Deal
  const handlePublishDeal = async () => {
    if (!dealTitle.trim()) {
      Alert.alert('Required', 'Please enter a deal title');
      return;
    }
    const cleanTitle = dealTitle.trim();
    const cleanTag = dealDiscount.trim() || 'SPECIAL DEAL';
    const cleanDesc = dealDescription.trim();
    setPendingTxLabel('Publishing flash deal to nearby radar...');
    try {
      const res = await api.offers.create({
        store_id: store?.id,
        title: cleanTitle,
        description: cleanDesc,
        discount_tag: cleanTag,
        radius_km: 5,
        is_active: true,
      });
      const o = res?.offer;
      const newDeal = {
        id: o?.id || `deal_${Date.now()}`,
        title: o?.title || cleanTitle,
        description: o?.description || cleanDesc,
        discount: o?.discount_tag || cleanTag,
        active: o?.is_active ?? true,
      };
      setDeals((prev) => (prev.some((d) => d.id === newDeal.id) ? prev : [newDeal, ...prev]));
      setDealTitle('');
      setDealDescription('');
      Alert.alert('Deal Published!', `Push alert "${newDeal.discount}: ${newDeal.title}" saved to Firebase DB and broadcasted to customer radar!`);
    } catch (err: any) {
      Alert.alert('Publish Failed', err.message || 'Could not publish deal to Firebase DB.');
    } finally {
      setPendingTxLabel(null);
    }
  };

  const handleOpenEditDeal = (d: any) => {
    setEditingDeal(d);
    setEditDealTitle(d.title || '');
    setEditDealDiscount(d.discount || 'FLAT 20% OFF');
    setEditDealDesc(d.description || '');
    setEditDealActive(d.active !== false);
  };

  const handleSaveEditDeal = async () => {
    if (!editingDeal || !editDealTitle.trim()) {
      Alert.alert('Required', 'Please enter a deal title');
      return;
    }
    setSavingEditDeal(true);
    try {
      const res = await api.offers.update(editingDeal.id, {
        title: editDealTitle.trim(),
        discount_tag: editDealDiscount.trim() || 'SPECIAL DEAL',
        description: editDealDesc.trim(),
        is_active: editDealActive,
      });
      const o = res?.offer;
      setDeals((prev) =>
        prev.map((d) =>
          d.id === editingDeal.id
            ? {
              ...d,
              title: o?.title || editDealTitle.trim(),
              discount: o?.discount_tag || editDealDiscount.trim() || d.discount,
              description: o?.description ?? editDealDesc.trim(),
              active: o?.is_active ?? editDealActive,
            }
            : d
        )
      );
      setEditingDeal(null);
      Alert.alert('Deal Updated', 'Offer updated in Firebase DB & broadcasted live!');
    } catch (err: any) {
      Alert.alert('Update Failed', err.message || 'Could not update deal.');
    } finally {
      setSavingEditDeal(false);
    }
  };

  const handleDeleteDeal = (id: string) => {
    Alert.alert('Delete Deal / Offer', 'Remove this offer permanently?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setPendingTxLabel('Deleting flash deal...');
          try {
            await api.offers.delete(id);
            setDeals((prev) => prev.filter((d) => d.id !== id));
          } catch (err: any) {
            Alert.alert('Delete Failed', err.message || 'Could not delete deal.');
          } finally {
            setPendingTxLabel(null);
          }
        },
      },
    ]);
  };

  // Handle Select Conversation from list
  const handleSelectChat = async (c: any) => {
    setActiveChat(c);
    setConversations((prev) => prev.map((item) => (item.id === c.id ? { ...item, unread: false } : item)));
    try {
      const socket = await getSocket();
      socket.emit('join_conversation', c.id);
      emitMarkSeen(c.id).catch(() => {});
      api.conversations.markSeen(c.id).catch(() => {});

      const res = await api.conversations.getMessages(c.id).catch(() => ({ messages: [] }));
      if (res?.messages && res.messages.length > 0) {
        setChatMessages(
          res.messages.map((m: any) => ({
            id: m.id,
            sender: m.sender_role === 'dukandar' ? 'store' : 'user',
            text: m.text || m.content,
            media_url: m.media_url || null,
            media_type: m.media_type || 'none',
            is_read: Boolean(m.is_read),
            time: new Date(m.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          }))
        );
      } else {
        setChatMessages([]);
      }
    } catch (err) {
      console.warn('Error loading chat messages:', err);
    }
  };

  const handleChatInputChange = (val: string) => {
    setChatInput(val);
    if (!activeChat?.id) return;
    emitTyping(activeChat.id, store?.storeName).catch(() => {});
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      emitStopTyping(activeChat.id).catch(() => {});
    }, 1600);
  };

  // Handle Live Chat Send
  const handleSendChatMessage = async () => {
    if (!chatInput.trim() && !instantQuotePrice.trim()) return;
    const textToSend = instantQuotePrice.trim()
      ? `Special Counter Discount Quote: ₹${instantQuotePrice.trim()}! Please confirm for instant packing.`
      : chatInput.trim();

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    if (activeChat?.id) emitStopTyping(activeChat.id).catch(() => {});

    const tempId = `temp_${Date.now()}`;
    setChatMessages((prev) => [
      ...prev,
      { id: tempId, sender: 'store', text: textToSend, is_read: false, time: 'Just now' },
    ]);
    setChatInput('');
    setInstantQuotePrice('');

    if (activeChat) {
      try {
        await sendChatMessage({
          conversationId: activeChat.id,
          content: textToSend,
          senderId: store?.id,
        });
      } catch (err: any) {
        api.conversations.sendMessage(activeChat.id, { text: textToSend }).catch(() => { });
      }
    }
  };

  const handleClearCache = async () => {
    try {
      await clearCache();
      try {
        await api.auth.resetDatabase();
      } catch { }
      Alert.alert('App Cache Purged', 'All local storage cache and database memory have been reset to clean state.');
    } catch (e: any) {
      Alert.alert('Notice', 'Cache reset complete.');
    }
  };

  const handleDeleteStoreAccount = () => {
    Alert.alert(
      '⚠️ Delete Store & Account Permanently?',
      'Are you absolutely sure you want to permanently delete your Dukandar Partner Account?\n\nThis will permanently remove your store, all catalog products, customer chats, messages, deals, and customer reviews from the Cloud SQL database across all tables. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Permanently Delete',
          style: 'destructive',
          onPress: async () => {
            setDeletingAccount(true);
            const { error } = await deleteAccount();
            setDeletingAccount(false);
            if (error) {
              Alert.alert('Deletion Error', error.message || 'Could not delete store account.');
            } else {
              Alert.alert('Store Account Deleted', 'Your store and all associated data have been permanently wiped.');
            }
          },
        },
      ]
    );
  };

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out and clear your partner session token from this device?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log Out', style: 'destructive', onPress: () => signOut() },
      ]
    );
  };

  const isLive = store?.isLiveOpen ?? true;

  const TABS = [
    { id: 'profile', label: '1. Store Profile & Location' },
    { id: 'products', label: `2. Products & Services (${products.length})` },
    { id: 'deals', label: `3. Deals & Offers (${deals.length})` },
    { id: 'nearby', label: `4. Nearby Shops (${nearbyShops.length})` },
    { id: 'chats', label: `5. Live Customer Chats (${conversations.length})` },
    { id: 'reviews', label: `6. Customer Reviews (${reviewCount})` },
    {
      id: 'subscription',
      label: subscription?.status === 'active'
        ? `7. Plan: ${subscription.plan === 'yearly' ? '₹1,188/yr' : '₹99/mo'}`
        : subscription?.status === 'pending_activation'
          ? '7. Plan: Pending 24h'
          : `7. Plans & Razorpay (${subscription?.days_remaining ?? 7}d Trial)`,
    },
  ];

  const { height: windowHeight, topInset, bottomInset, isSmallPhone, isTablet, horizontalPad, contentMaxWidth, modalMaxWidth, scaleFont } = useResponsive();
  const chatBoxHeight = Math.min(Math.max(windowHeight * 0.34, 210), 360);
  const currentBottomGroup: 'store' | 'catalog' | 'chats' | 'billing' =
    activeTab === 'products' || activeTab === 'deals'
      ? 'catalog'
      : activeTab === 'chats' || activeTab === 'reviews'
        ? 'chats'
        : activeTab === 'subscription'
          ? 'billing'
          : 'store';

  return (
    <View style={[styles.container, { minHeight: windowHeight }]}>
      <StatusBar barStyle="dark-content" backgroundColor={THEME.card} translucent={Platform.OS === 'android'} />
      {/* 1. TOP BAR (Editorial Unified Header) */}
      <View style={[styles.topBar, { paddingTop: topInset + 8, paddingHorizontal: horizontalPad }]}>
        <View style={{ width: '100%', maxWidth: contentMaxWidth, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={[styles.brandRow, { flex: 1, minWidth: 0, marginRight: 8 }]}>
            <View style={styles.logoBadge}>
              <Store size={isSmallPhone ? 18 : 20} color={THEME.ink} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[styles.brandTitle, { fontSize: scaleFont(17) }]} numberOfLines={1}>
                {isSmallPhone ? 'LocalSetu' : 'LocalSetu Partner'}
              </Text>
              <Text style={styles.brandSubtitle} numberOfLines={1}>Merchant Studio</Text>
            </View>
          </View>

          <View style={[styles.topRightActions, isSmallPhone && { gap: 5 }]}>
            {/* Live Open/Closed Status Toggle */}
            <TouchableOpacity
              style={[
                styles.statusToggleBtn,
                { backgroundColor: isLive ? THEME.emerald : THEME.crimson },
                isSmallPhone && { paddingHorizontal: 8, paddingVertical: 5 },
              ]}
              onPress={toggleLiveStatus}
            >
              <View style={styles.statusDot} />
              <Text style={styles.statusToggleText}>
                {isLive ? (isSmallPhone ? 'OPEN' : 'LIVE OPEN') : 'CLOSED'}
              </Text>
            </TouchableOpacity>

            {/* Right Top Corner Data Sync Button */}
            <TouchableOpacity
              style={styles.logoutHeaderBtn}
              onPress={() => {
                loadStoreData(true);
                refreshSubscription();
              }}
              disabled={syncingData}
              accessibilityLabel="Sync Store Data"
            >
              {syncingData ? (
                <ActivityIndicator size="small" color={THEME.crimson} />
              ) : (
                <RefreshCw size={16} color={THEME.ink} />
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.logoutHeaderBtn} onPress={handleSignOut}>
              <LogOut size={16} color={THEME.ink} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* SUBSCRIPTION / 7-DAY TRIAL STATUS STRIP */}
      {subscription && (
        <TouchableOpacity
          style={[
            styles.subStripBar,
            subscription.status === 'expired'
              ? styles.subStripExpired
              : subscription.status === 'pending_activation'
                ? styles.subStripPending
                : subscription.status === 'active'
                  ? styles.subStripActive
                  : styles.subStripTrial,
          ]}
          onPress={() => setActiveTab('subscription')}
          activeOpacity={0.85}
        >
          <View style={{ width: '100%', maxWidth: contentMaxWidth, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <Text
              style={[
                styles.subStripText,
                subscription.status === 'expired' && { color: '#991b1b' },
                subscription.status === 'pending_activation' && { color: '#92400e' },
              ]}
              numberOfLines={1}
            >
              {subscription.status === 'active'
                ? `👑 ${subscription.plan_name} Active • ${subscription.days_remaining}d left`
                : subscription.status === 'pending_activation'
                  ? `⏳ ${subscription.plan_name} (₹${subscription.amount}) Paid • Activating within 24 hrs`
                  : subscription.status === 'expired'
                    ? '⚠️ 7-Day Trial Ended • Tap to Select ₹99 or ₹1,188 Plan'
                    : `⏳ 7-Day Free Trial: ${subscription.days_remaining} day${subscription.days_remaining === 1 ? '' : 's'} left • Upgrade ₹99/mo`}
            </Text>
            <Text style={styles.subStripCta}>
              {subscription.status === 'active' || subscription.status === 'pending_activation' ? 'Status' : 'Plans'} →
            </Text>
          </View>
        </TouchableOpacity>
      )}

      {/* FLOATING INCOMING CHAT PUSH ALERT */}
      {incomingAlert && (
        <TouchableOpacity
          style={[styles.incomingAlertCard, { maxWidth: contentMaxWidth, width: '100%', alignSelf: 'center' }]}
          onPress={() => {
            setActiveTab('chats');
            const targetConv = conversations.find((c) => c.id === incomingAlert.convId);
            if (targetConv) handleSelectChat(targetConv);
            setIncomingAlert(null);
          }}
          activeOpacity={0.9}
        >
          <View style={styles.incomingAlertIconBox}>
            <Bell size={18} color="#ffffff" />
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={styles.incomingAlertSender}>{incomingAlert.senderName}</Text>
              <Text style={styles.incomingAlertPill}>Live Chat Alert</Text>
            </View>
            <Text style={styles.incomingAlertBody} numberOfLines={1}>{incomingAlert.text}</Text>
          </View>
          <TouchableOpacity onPress={() => setIncomingAlert(null)} style={{ padding: 4 }}>
            <X size={16} color="#64748b" />
          </TouchableOpacity>
        </TouchableOpacity>
      )}

      {/* 2. SEGMENTED SUB-TAB SWITCHER (Within Current Bottom Nav Group) */}
      {currentBottomGroup !== 'billing' && (
        <View style={styles.tabBarWrapper}>
          <View style={[styles.tabsScroll, styles.segmentedSubRow, contentMaxWidth ? { maxWidth: contentMaxWidth, alignSelf: 'center', width: '100%' } : undefined]}>
            {currentBottomGroup === 'store' && (
              <>
                <TouchableOpacity
                  style={[styles.tabPill, activeTab === 'profile' && styles.tabPillActive]}
                  onPress={() => setActiveTab('profile')}
                >
                  <Text style={[styles.tabPillText, activeTab === 'profile' && styles.tabPillTextActive]}>
                    Store Profile & Location
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.tabPill, activeTab === 'nearby' && styles.tabPillActive]}
                  onPress={() => setActiveTab('nearby')}
                >
                  <Text style={[styles.tabPillText, activeTab === 'nearby' && styles.tabPillTextActive]}>
                    Nearby Radar ({nearbyShops.length})
                  </Text>
                </TouchableOpacity>
              </>
            )}

            {currentBottomGroup === 'catalog' && (
              <>
                <TouchableOpacity
                  style={[styles.tabPill, activeTab === 'products' && styles.tabPillActive]}
                  onPress={() => setActiveTab('products')}
                >
                  <Text style={[styles.tabPillText, activeTab === 'products' && styles.tabPillTextActive]}>
                    Products ({products.length})
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.tabPill, activeTab === 'deals' && styles.tabPillActive]}
                  onPress={() => setActiveTab('deals')}
                >
                  <Text style={[styles.tabPillText, activeTab === 'deals' && styles.tabPillTextActive]}>
                    Flash Deals ({deals.length})
                  </Text>
                </TouchableOpacity>
              </>
            )}

            {currentBottomGroup === 'chats' && (
              <>
                <TouchableOpacity
                  style={[styles.tabPill, activeTab === 'chats' && styles.tabPillActive]}
                  onPress={() => setActiveTab('chats')}
                >
                  <Text style={[styles.tabPillText, activeTab === 'chats' && styles.tabPillTextActive]}>
                    Live Chats ({conversations.length})
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.tabPill, activeTab === 'reviews' && styles.tabPillActive]}
                  onPress={() => setActiveTab('reviews')}
                >
                  <Text style={[styles.tabPillText, activeTab === 'reviews' && styles.tabPillTextActive]}>
                    Reviews ({reviewCount})
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      )}

      {/* 3. TAB CONTENT */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: horizontalPad, paddingBottom: bottomInset + 36 },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ width: '100%', maxWidth: contentMaxWidth, alignSelf: 'center' }}>
            {(syncingData || pendingTxLabel) && (
              <SyncTransactionBanner label={pendingTxLabel || 'Syncing store catalog & DB updates...'} />
            )}
            {loadingDashboard && activeTab === 'profile' ? (
              <DashboardCardSkeleton rows={4} />
            ) : null}
            {/* TAB 1: STORE PROFILE & LOCATION */}
            {!loadingDashboard && activeTab === 'profile' && (
              <View style={styles.tabContentCard}>
                <Text style={styles.cardSectionTitle}>Store Profile & Digital Identity</Text>
                <Text style={styles.cardSectionSub}>
                  All details sync live with Cloud SQL PostgreSQL & customer 5 km radar map.
                </Text>

                {/* STORE STOREFRONT BANNER */}
                <View style={styles.mediaUploadSection}>
                  <Text style={styles.inputLabel}>STORE STOREFRONT BANNER</Text>
                  <View style={styles.bannerPreviewBox}>
                    {bannerUrl ? (
                      <Image source={{ uri: bannerUrl }} style={styles.bannerPreviewImg} />
                    ) : (
                      <View style={styles.bannerPlaceholder}>
                        <ImageIcon size={32} color="#94a3b8" />
                        <Text style={styles.bannerPlaceholderText}>No storefront banner uploaded</Text>
                        <Text style={styles.bannerPlaceholderSub}>Displays on customer 5 km radar map and store profile</Text>
                      </View>
                    )}
                    <TouchableOpacity
                      style={styles.bannerUploadBtn}
                      onPress={handlePickBanner}
                      disabled={uploadingBanner}
                    >
                      {uploadingBanner ? (
                        <ActivityIndicator size="small" color="#ffffff" />
                      ) : (
                        <>
                          <Camera size={14} color="#ffffff" />
                          <Text style={styles.bannerUploadBtnText}>
                            {bannerUrl ? 'Change Banner' : 'Upload Banner'}
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>

                {/* STORE LOGO / AVATAR */}
                <View style={styles.logoUploadRow}>
                  <View style={styles.logoContainer}>
                    {logoUrl ? (
                      <Image source={{ uri: logoUrl }} style={styles.logoImg} />
                    ) : (
                      <View style={styles.logoPlaceholder}>
                        <Store size={28} color={THEME.ink} />
                      </View>
                    )}
                    <TouchableOpacity
                      style={styles.logoEditBadge}
                      onPress={handlePickLogo}
                      disabled={uploadingLogo}
                    >
                      {uploadingLogo ? (
                        <ActivityIndicator size="small" color="#ffffff" />
                      ) : (
                        <Camera size={12} color="#ffffff" />
                      )}
                    </TouchableOpacity>
                  </View>
                  <View style={{ flex: 1, marginLeft: 14 }}>
                    <Text style={styles.logoTitle}>Store Logo / Avatar</Text>
                    <Text style={styles.logoSub}>Shown on store pinpoints, chat headers and search cards</Text>
                    <TouchableOpacity
                      style={styles.logoPickBtn}
                      onPress={handlePickLogo}
                      disabled={uploadingLogo}
                    >
                      <Text style={styles.logoPickBtnText}>
                        {logoUrl ? 'Change Logo Photo' : 'Upload Logo'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>STORE / BUSINESS NAME *</Text>
                  <TextInput
                    style={styles.textInput}
                    value={storeName}
                    onChangeText={setStoreName}
                    placeholder="delux"
                    placeholderTextColor="#94a3b8"
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>SELLER BUSINESS CATEGORY *</Text>
                  <TouchableOpacity
                    style={styles.dropdownTrigger}
                    activeOpacity={0.85}
                    onPress={() => setDropdownKind('category')}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                      <ShoppingBag size={16} color={THEME.crimson} />
                      <Text style={styles.dropdownTriggerText} numberOfLines={1}>
                        {category || 'Select Seller Category'}
                      </Text>
                    </View>
                    <ChevronDown size={18} color={THEME.muted} />
                  </TouchableOpacity>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>OFFERING TYPE *</Text>
                  <View style={styles.offeringRow}>
                    <TouchableOpacity
                      style={[styles.offeringBtn, offeringType === 'selling' && styles.offeringBtnActive]}
                      onPress={() => setOfferingType('selling')}
                    >
                      <Text style={[styles.offeringText, offeringType === 'selling' && styles.offeringTextActive]}>
                        Selling Items
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.offeringBtn, offeringType === 'services' && styles.offeringBtnActive]}
                      onPress={() => setOfferingType('services')}
                    >
                      <Text style={[styles.offeringText, offeringType === 'services' && styles.offeringTextActive]}>
                        Services/Advice
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.offeringBtn, offeringType === 'hybrid' && styles.offeringBtnActive]}
                      onPress={() => setOfferingType('hybrid')}
                    >
                      <Text style={[styles.offeringText, offeringType === 'hybrid' && styles.offeringTextActive]}>
                        Both (Hybrid)
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.inputRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>PRIMARY PHONE CONTACT *</Text>
                    <TextInput
                      style={styles.textInput}
                      value={primaryPhone}
                      onChangeText={setPrimaryPhone}
                      keyboardType="phone-pad"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>WHATSAPP NUMBER *</Text>
                    <TextInput
                      style={styles.textInput}
                      value={whatsappPhone}
                      onChangeText={setWhatsappPhone}
                      keyboardType="phone-pad"
                    />
                  </View>
                </View>

                <View style={styles.inputRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>DAILY OPEN TIME</Text>
                    <TouchableOpacity
                      style={styles.dropdownTrigger}
                      activeOpacity={0.85}
                      onPress={() => setDropdownKind('open_time')}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                        <Clock size={14} color={THEME.muted} />
                        <Text style={styles.dropdownTriggerText} numberOfLines={1}>
                          {openTime || '08:30 AM'}
                        </Text>
                      </View>
                      <ChevronDown size={16} color={THEME.muted} />
                    </TouchableOpacity>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.inputLabel}>DAILY CLOSE TIME</Text>
                    <TouchableOpacity
                      style={styles.dropdownTrigger}
                      activeOpacity={0.85}
                      onPress={() => setDropdownKind('close_time')}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                        <Clock size={14} color={THEME.muted} />
                        <Text style={styles.dropdownTriggerText} numberOfLines={1}>
                          {closeTime || '10:00 PM'}
                        </Text>
                      </View>
                      <ChevronDown size={16} color={THEME.muted} />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>FULL PHYSICAL ADDRESS (STREET / LANDMARK) *</Text>
                  <TextInput
                    style={styles.textInput}
                    value={address}
                    onChangeText={setAddress}
                    placeholder="katargam, Surat"
                    placeholderTextColor="#94a3b8"
                  />
                </View>

                {/* GPS Coordinates & Radar Sync */}
                <View style={styles.gpsSection}>
                  <View style={styles.gpsHeader}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, minWidth: 160 }}>
                      <Navigation2 size={16} color={THEME.crimson} />
                      <Text style={styles.gpsTitle} numberOfLines={2}>Store GPS Coordinates</Text>
                    </View>
                    <TouchableOpacity style={styles.getGpsBtn} onPress={handleGetGps}>
                      <Text style={styles.getGpsText}>Get Real GPS Location</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.inputRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.inputLabel}>LATITUDE (LAT)</Text>
                      <TextInput
                        style={[styles.textInput, styles.gpsInput]}
                        value={latitude}
                        onChangeText={setLatitude}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.inputLabel}>LONGITUDE (LNG)</Text>
                      <TextInput
                        style={[styles.textInput, styles.gpsInput]}
                        value={longitude}
                        onChangeText={setLongitude}
                        keyboardType="numeric"
                      />
                    </View>
                  </View>
                </View>

                {/* Save Profile Button */}
                <TouchableOpacity
                  style={styles.saveProfileBtn}
                  onPress={handleSaveProfile}
                  disabled={savingProfile}
                >
                  {savingProfile ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <>
                      <CheckCircle2 size={18} color="#ffffff" />
                      <Text style={styles.saveProfileText}>Save Store Profile</Text>
                    </>
                  )}
                </TouchableOpacity>

                {/* Danger Zone: Permanent Account Deletion */}
                <View style={styles.dangerZoneCard}>
                  <Text style={styles.dangerZoneTitle}>Partner Account Management</Text>
                  <Text style={styles.dangerZoneSub}>
                    Permanently delete store profile, catalogue products, live chats and reviews from database.
                  </Text>

                  {/* <TouchableOpacity
                style={[styles.deleteAccountBtn, { backgroundColor: '#f8fafc', borderColor: '#cbd5e1', marginBottom: 12 }]}
                onPress={handleClearCache}
              >
                <RotateCcw size={16} color="#475569" />
                <Text style={[styles.deleteAccountBtnText, { color: '#475569' }]}>Clear App Cache & Reset Storage</Text>
              </TouchableOpacity> */}

                  <TouchableOpacity
                    style={styles.deleteAccountBtn}
                    onPress={handleDeleteStoreAccount}
                    disabled={deletingAccount}
                  >
                    {deletingAccount ? (
                      <ActivityIndicator size="small" color="#dc2626" />
                    ) : (
                      <>
                        <Trash2 size={16} color="#dc2626" />
                        <Text style={styles.deleteAccountBtnText}>Delete Store & Account Permanently</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* TAB 2: PRODUCTS & SERVICES */}
            {activeTab === 'products' && (
              <View style={styles.tabContentCard}>
                <View style={styles.tabHeaderRow}>
                  <View style={{ flex: 1, minWidth: 0, marginRight: 10 }}>
                    <Text style={styles.cardSectionTitle}>Products &amp; Services</Text>
                    <Text style={styles.cardSectionSub}>Connected directly to Cloud SQL</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.addItemBtn}
                    onPress={() => setShowAddProdModal(true)}
                  >
                    <Plus size={15} color="#ffffff" />
                    <Text style={styles.addItemText}>Add Item</Text>
                  </TouchableOpacity>
                </View>

                {loadingDashboard ? (
                  <ProductGridSkeleton count={4} />
                ) : products.length === 0 ? (
                  <View style={styles.emptyBox}>
                    <ShoppingBag size={36} color="#94a3b8" />
                    <Text style={styles.emptyTitle}>No catalogue items yet</Text>
                    <Text style={styles.emptySub}>Add daily dairy, grocery, bakery or service items for customers</Text>
                  </View>
                ) : (
                  <View style={styles.boutiqueProdGrid}>
                    {products.map((item) => (
                      <View key={item.id} style={[styles.boutiqueProdCard, isTablet && styles.boutiqueProdCardTablet]}>
                        <View style={styles.boutiqueProdImgBox}>
                          {item.imageUrl || item.image_url ? (
                            <Image source={{ uri: item.imageUrl || item.image_url }} style={styles.boutiqueProdImg} />
                          ) : (
                            <View style={styles.boutiqueProdImgFallback}>
                              <ShoppingBag size={28} color={THEME.muted} />
                            </View>
                          )}
                          <View style={styles.boutiqueFloatingActions}>
                            <TouchableOpacity
                              style={styles.boutiqueActionCircle}
                              onPress={() => handleOpenEditProduct(item)}
                            >
                              <Edit3 size={13} color={THEME.ink} />
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={[styles.boutiqueActionCircle, { backgroundColor: THEME.crimsonSoft }]}
                              onPress={() => handleDeleteProduct(item.id)}
                            >
                              <Trash2 size={13} color={THEME.crimson} />
                            </TouchableOpacity>
                          </View>
                          <View style={[styles.boutiqueStockBadge, item.in_stock === false && styles.stockPillOut]}>
                            <Text style={[styles.stockPillText, item.in_stock === false && styles.stockPillTextOut]}>
                              {item.in_stock !== false ? 'In Stock' : 'Out'}
                            </Text>
                          </View>
                        </View>

                        <Text style={styles.catalogItemTitle} numberOfLines={1}>{item.name || item.title}</Text>
                        <Text style={styles.catalogItemCat} numberOfLines={1}>{item.category || 'General'}</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 3 }}>
                          <Text style={styles.catalogItemPrice}>₹{item.price}</Text>
                          {item.mrp && Number(item.mrp) > Number(item.price) && (
                            <Text style={styles.catalogItemMrp}>₹{item.mrp}</Text>
                          )}
                        </View>
                        {item.moderation_status && item.moderation_status !== 'active' && (
                          <View
                            style={[
                              styles.modStatusCard,
                              item.moderation_status === 'banned'
                                ? styles.modCardBanned
                                : item.moderation_status === 'deactivated'
                                  ? styles.modCardDeactivated
                                  : styles.modCardWarned,
                            ]}
                          >
                            <Text
                              style={[
                                styles.modStatusLabel,
                                item.moderation_status === 'banned'
                                  ? { color: '#991b1b' }
                                  : item.moderation_status === 'deactivated'
                                    ? { color: '#9a3412' }
                                    : { color: '#92400e' },
                              ]}
                            >
                              {item.moderation_status === 'banned'
                                ? '🚫 BANNED BY ADMIN'
                                : item.moderation_status === 'deactivated'
                                  ? '⏸ DEACTIVATED BY ADMIN'
                                  : `⚠️ ADMIN WARNING${item.warning_count ? ` (#${item.warning_count})` : ''}`}
                            </Text>
                            {item.moderation_reason ? (
                              <Text style={styles.modReasonText} numberOfLines={2}>
                                {item.moderation_reason}
                              </Text>
                            ) : null}
                          </View>
                        )}
                      </View>
                    ))}
                  </View>
                )}
              </View>
            )}

            {/* TAB 3: DEALS & OFFERS */}
            {activeTab === 'deals' && (
              <View style={styles.tabContentCard}>
                <Text style={styles.cardSectionTitle}>Deals & Flash Promotions</Text>
                <Text style={styles.cardSectionSub}>Broadcast discount alerts to customers within 5 km radar</Text>

                <View style={styles.dealCreateCard}>
                  <Text style={styles.inputLabel}>DEAL / DISCOUNT TITLE *</Text>
                  <TextInput
                    style={styles.textInput}
                    value={dealTitle}
                    onChangeText={setDealTitle}
                    placeholder="e.g. FLAT 20% OFF on Fresh Paneer & Milk"
                    placeholderTextColor="#94a3b8"
                  />

                  <Text style={[styles.inputLabel, { marginTop: 10 }]}>DISCOUNT TAG</Text>
                  <TextInput
                    style={styles.textInput}
                    value={dealDiscount}
                    onChangeText={setDealDiscount}
                    placeholder="FLAT 20% OFF"
                    placeholderTextColor="#94a3b8"
                  />

                  <Text style={[styles.inputLabel, { marginTop: 10 }]}>DESCRIPTION (OPTIONAL)</Text>
                  <TextInput
                    style={styles.textInput}
                    value={dealDescription}
                    onChangeText={setDealDescription}
                    placeholder="Valid for walk-in & pickup orders today"
                    placeholderTextColor="#94a3b8"
                  />

                  <TouchableOpacity style={styles.publishDealBtn} onPress={handlePublishDeal}>
                    <Sparkles size={16} color="#ffffff" />
                    <Text style={styles.publishDealText}>Publish Deal on Radar</Text>
                  </TouchableOpacity>
                </View>

                {deals.length === 0 ? (
                  <View style={styles.emptyBox}>
                    <Sparkles size={36} color="#94a3b8" />
                    <Text style={styles.emptyTitle}>No active deals yet</Text>
                    <Text style={styles.emptySub}>Create and broadcast a flash deal or discount to shoppers within 5 km</Text>
                  </View>
                ) : (
                  <View style={styles.itemsList}>
                    {deals.map((d) => (
                      <View key={d.id} style={styles.dealItemCard}>
                        <View style={{ flex: 1, marginRight: 8 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <View style={[styles.activeDealBadge, !d.active && { backgroundColor: '#94a3b8' }]}>
                              <Text style={styles.activeDealBadgeText}>{d.active ? (d.discount || 'LIVE') : 'PAUSED'}</Text>
                            </View>
                            <Text style={styles.dealItemTitle}>{d.title}</Text>
                          </View>
                          {!!d.description && <Text style={[styles.dealItemTag, { color: '#475569' }]}>{d.description}</Text>}
                          <Text style={styles.dealItemTag}>⚡ {d.active ? 'Live Hyperlocal Promo' : 'Inactive Offer'}</Text>
                        </View>
                        <View style={styles.catalogItemActions}>
                          <TouchableOpacity style={styles.editItemBtn} onPress={() => handleOpenEditDeal(d)}>
                            <Edit3 size={15} color={THEME.ink} />
                          </TouchableOpacity>
                          <TouchableOpacity style={styles.deleteItemBtn} onPress={() => handleDeleteDeal(d.id)}>
                            <Trash2 size={15} color="#ef4444" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            )}

            {/* TAB 4: NEARBY SHOPS MAP + BOTTOM LIST */}
            {activeTab === 'nearby' && (
              <View style={styles.tabContentCard}>
                <Text style={styles.cardSectionTitle}>Nearby Shops Map &amp; Directory</Text>
                <Text style={styles.cardSectionSub}>
                  Your live store marker, nearby shopkeepers on interactive map, direct GPS navigation &amp; shop details
                </Text>

                <InteractiveGoogleRadarMap
                  userLocation={{
                    lat: parseFloat(latitude) || store?.latitude || 21.1702,
                    lng: parseFloat(longitude) || store?.longitude || 72.8311,
                  }}
                  stores={nearbyShops.map((shop) => ({
                    id: shop.id,
                    name: shop.name,
                    category: shop.category,
                    address: shop.address || 'Local Market Area',
                    distance: shop.distanceKm || parseFloat(String(shop.distance)) || 0.8,
                    walkMinutes: shop.walkMinutes || 8,
                    isOpen: shop.isOpen,
                    phone: shop.phone || '',
                    rating: shop.rating || 4.8,
                    lat: shop.lat || 21.1702,
                    lng: shop.lng || 72.8311,
                  }))}
                  radiusKm={5}
                  selectedStore={selectedNearbyStore}
                  onSelectStore={(st) => setSelectedNearbyStore(st)}
                  onOpenDetails={(st) => {
                    Alert.alert(
                      st.name,
                      `Category: ${st.category}\nStatus: ${st.isOpen ? 'OPEN NOW' : 'CLOSED'}\nDistance: ${st.distance} km\nAddress: ${st.address}`,
                      [
                        { text: 'Close', style: 'cancel' },
                        {
                          text: 'Open Map Navigate',
                          onPress: () =>
                            Linking.openURL(
                              `https://www.google.com/maps/dir/?api=1&destination=${st.lat || 21.1702},${st.lng || 72.8311}&travelmode=driving`
                            ).catch(() => {}),
                        },
                      ]
                    );
                  }}
                  onChatStore={(st) => {
                    if (st.phone) {
                      Linking.openURL(`tel:${st.phone}`).catch(() => {});
                    } else {
                      Alert.alert(st.name, st.address);
                    }
                  }}
                  showBottomList={true}
                  height={330}
                />
              </View>
            )}

            {/* TAB 5: LIVE CUSTOMER CHATS */}
            {activeTab === 'chats' && (
              <View style={styles.tabContentCard}>
                <Text style={styles.cardSectionTitle}>Live Customer Chats</Text>
                <Text style={styles.cardSectionSub}>Real-time shopper enquiries & direct counter price quotes</Text>

                {activeChat ? (
                  <View style={styles.activeChatBox}>
                    <View style={styles.activeChatHeader}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                        <TouchableOpacity
                          style={styles.activeChatBackBtn}
                          onPress={() => setActiveChat(null)}
                        >
                          <ArrowLeft size={16} color={THEME.crimson} />
                        </TouchableOpacity>
                        <TouchableOpacity
                          activeOpacity={0.85}
                          onPress={() =>
                            activeChat.customerAvatar &&
                            setPreviewMedia({
                              url: activeChat.customerAvatar,
                              title: activeChat.customerName || 'Customer DP',
                            })
                          }
                          style={styles.convAvatar}
                        >
                          {activeChat.customerAvatar ? (
                            <Image source={{ uri: activeChat.customerAvatar }} style={styles.convAvatarImg} />
                          ) : (
                            <Text style={styles.convAvatarText}>
                              {activeChat.customerName ? activeChat.customerName[0].toUpperCase() : 'C'}
                            </Text>
                          )}
                        </TouchableOpacity>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.activeChatCustomerName} numberOfLines={1}>
                            {activeChat.customerName}
                          </Text>
                          {customerTypingConvId === activeChat.id && (
                            <Text style={styles.typingIndicatorSmall}>Customer is typing...</Text>
                          )}
                        </View>
                      </View>
                      <TouchableOpacity onPress={() => setActiveChat(null)}>
                        <X size={18} color="#64748b" />
                      </TouchableOpacity>
                    </View>

                    <ScrollView style={[styles.chatMessagesArea, { height: chatBoxHeight }]} nestedScrollEnabled>
                      {chatMessages.map((m, idx) => (
                        <View
                          key={idx}
                          style={[
                            styles.chatBubble,
                            m.sender === 'store' ? styles.chatBubbleStore : styles.chatBubbleUser,
                          ]}
                        >
                          {m.media_url ? (
                            <TouchableOpacity
                              activeOpacity={0.9}
                              onPress={() =>
                                m.media_url &&
                                setPreviewMedia({
                                  url: m.media_url,
                                  title: m.sender === 'store' ? 'Counter Photo' : `${activeChat.customerName} Photo`,
                                })
                              }
                            >
                              <Image source={{ uri: m.media_url }} style={styles.chatMediaImage} resizeMode="cover" />
                            </TouchableOpacity>
                          ) : null}
                          {m.text ? (
                            <Text style={[styles.chatBubbleText, m.sender === 'store' && { color: '#ffffff' }]}>
                              {m.text}
                            </Text>
                          ) : null}
                          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4, marginTop: 3 }}>
                            <Text style={{ fontSize: 9.5, color: m.sender === 'store' ? '#D6D3CD' : THEME.muted }}>
                              {m.time}
                            </Text>
                            {m.sender === 'store' && (
                              m.is_read ? (
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                                  <CheckCheck size={11} color={THEME.amber} />
                                  <Text style={{ fontSize: 9.5, fontWeight: '700', color: THEME.amber }}>Seen</Text>
                                </View>
                              ) : (
                                <Check size={11} color="#B8B3A8" />
                              )
                            )}
                          </View>
                        </View>
                      ))}
                      {customerTypingConvId === activeChat.id && (
                        <View style={[styles.chatBubble, styles.chatBubbleUser]}>
                          <Text style={[styles.chatBubbleText, { fontStyle: 'italic', color: THEME.muted }]}>
                            Customer is typing...
                          </Text>
                        </View>
                      )}
                    </ScrollView>

                    {/* Instant Quote Shortcut */}
                    <View style={styles.instantQuoteRow}>
                      <Text style={styles.instantQuoteLabel}>Quick Quote (₹):</Text>
                      <TextInput
                        style={styles.instantQuoteInput}
                        placeholder="250"
                        placeholderTextColor="#94a3b8"
                        keyboardType="numeric"
                        value={instantQuotePrice}
                        onChangeText={setInstantQuotePrice}
                      />
                      <TouchableOpacity style={styles.sendQuoteBtn} onPress={handleSendChatMessage}>
                        <Text style={styles.sendQuoteText}>Send Quote</Text>
                      </TouchableOpacity>
                    </View>

                    {/* Chat Input */}
                    <View style={styles.chatInputRow}>
                      <TextInput
                        style={styles.chatTextInput}
                        placeholder="Type counter reply..."
                        placeholderTextColor="#94a3b8"
                        value={chatInput}
                        onChangeText={handleChatInputChange}
                      />
                      <TouchableOpacity style={styles.chatSendBtn} onPress={handleSendChatMessage}>
                        <Send size={16} color="#ffffff" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  conversations.length === 0 ? (
                    <View style={styles.emptyBox}>
                      <MessageCircle size={36} color="#94a3b8" />
                      <Text style={styles.emptyTitle}>No live customer chats yet</Text>
                      <Text style={styles.emptySub}>When shoppers send you price quotes or product enquiries, they appear here live</Text>
                    </View>
                  ) : (
                    <View style={styles.itemsList}>
                      {conversations.map((c) => (
                        <TouchableOpacity
                          key={c.id}
                          style={styles.conversationCard}
                          onPress={() => handleSelectChat(c)}
                        >
                          <TouchableOpacity
                            activeOpacity={0.85}
                            onPress={() =>
                              c.customerAvatar
                                ? setPreviewMedia({ url: c.customerAvatar, title: c.customerName || 'Customer DP' })
                                : handleSelectChat(c)
                            }
                            style={styles.convAvatar}
                          >
                            {c.customerAvatar ? (
                              <Image source={{ uri: c.customerAvatar }} style={styles.convAvatarImg} />
                            ) : (
                              <Text style={styles.convAvatarText}>
                                {c.customerName ? c.customerName[0].toUpperCase() : 'C'}
                              </Text>
                            )}
                          </TouchableOpacity>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.convCustomerName}>{c.customerName}</Text>
                            <Text style={styles.convLastMsg} numberOfLines={1}>
                              {customerTypingConvId === c.id ? 'Typing...' : c.lastMessage}
                            </Text>
                          </View>
                          <Text style={styles.convTime}>{c.time}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )
                )}
              </View>
            )}

            {/* TAB 6: CUSTOMER REVIEWS */}
            {activeTab === 'reviews' && (
              <View style={styles.tabContentCard}>
                <Text style={styles.cardSectionTitle}>Store Customer Reviews & Rating</Text>
                <Text style={styles.cardSectionSub}>Verified neighborhood reviews from Cloud SQL PostgreSQL</Text>

                {/* Score Summary Box */}
                <View style={styles.reviewsSummaryCard}>
                  <View style={styles.bigRatingBox}>
                    <Text style={styles.bigRatingNumber}>{avgRating}</Text>
                    <View style={{ flexDirection: 'row', gap: 2, marginVertical: 4 }}>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          size={14}
                          color="#f59e0b"
                          fill={s <= Math.round(Number(avgRating)) ? '#f59e0b' : 'transparent'}
                        />
                      ))}
                    </View>
                    <Text style={styles.bigRatingReviewsCount}>{reviewCount} verified reviews</Text>
                  </View>

                  <View style={styles.ratingBarsList}>
                    {starCounts.map((item) => (
                      <View key={item.star} style={styles.ratingBarRow}>
                        <Text style={styles.ratingBarLabel}>{item.star}★</Text>
                        <View style={styles.ratingBarTrack}>
                          <View style={[styles.ratingBarFill, { width: `${item.percentage}%` }]} />
                        </View>
                        <Text style={styles.ratingBarCount}>{item.count}</Text>
                      </View>
                    ))}
                  </View>
                </View>

                {/* Customer Reviews Feed */}
                <View style={styles.reviewsList}>
                  {reviews.length === 0 ? (
                    <View style={styles.emptyBox}>
                      <Star size={36} color="#94a3b8" />
                      <Text style={styles.emptyTitle}>No Customer Reviews Yet</Text>
                      <Text style={styles.emptySub}>When customers rate your shop on their app, verified reviews will appear here live.</Text>
                    </View>
                  ) : (
                    reviews.map((r, idx) => (
                      <View key={r.id || idx} style={styles.singleReviewCard}>
                        <View style={styles.reviewHeaderRow}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                            <TouchableOpacity
                              activeOpacity={0.85}
                              onPress={() =>
                                (r.user_avatar || r.avatar_url) &&
                                setPreviewMedia({
                                  url: r.user_avatar || r.avatar_url,
                                  title: r.user_name || r.userName || 'Customer DP',
                                })
                              }
                              style={styles.reviewAvatarCircle}
                            >
                              {r.user_avatar || r.avatar_url ? (
                                <Image
                                  source={{ uri: r.user_avatar || r.avatar_url }}
                                  style={styles.reviewAvatarImg}
                                />
                              ) : (
                                <Text style={styles.reviewAvatarFallback}>
                                  {(r.user_name || r.userName || 'C')[0].toUpperCase()}
                                </Text>
                              )}
                            </TouchableOpacity>
                            <Text style={styles.reviewAuthor}>{r.user_name || r.userName || 'Customer'}</Text>
                          </View>
                          <View style={{ flexDirection: 'row', gap: 1 }}>
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                size={12}
                                color="#f59e0b"
                                fill={s <= Number(r.rating) ? '#f59e0b' : 'transparent'}
                              />
                            ))}
                          </View>
                        </View>
                        <Text style={styles.reviewBody}>{r.comment || 'Excellent shop, clean counter, polite service!'}</Text>
                      </View>
                    ))
                  )}
                </View>
              </View>
            )}

            {/* TAB 7: SUBSCRIPTION & RAZORPAY PLANS */}
            {activeTab === 'subscription' && (
              <View style={styles.tabContentCard}>
                <Text style={styles.cardSectionTitle}>Partner Subscription & Razorpay Plans</Text>
                <Text style={styles.cardSectionSub}>
                  Includes 7-day free trial from account signup, followed by Monthly (₹99) or Annual (₹1,188) plans powered by Razorpay (UPI, Cards, Netbanking).
                </Text>
                <PartnerSubscriptionSection
                  subscription={subscription}
                  onActivatePlan={activateSubscription}
                  onSyncSubscription={syncSubscription}
                  onRefreshSubscription={refreshSubscription}
                  storeName={storeName || store?.storeName}
                />
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* IMAGE 3 STICKY EDITORIAL BOTTOM TAB BAR */}
      <View style={[styles.bottomNavBar, { paddingBottom: Math.max(bottomInset, 8) }]}>
        <TouchableOpacity
          style={styles.bottomNavItem}
          onPress={() => setActiveTab('profile')}
        >
          <Store
            size={21}
            color={currentBottomGroup === 'store' ? THEME.crimson : THEME.muted}
          />
          <Text
            style={[
              styles.bottomNavLabel,
              currentBottomGroup === 'store' && styles.bottomNavLabelActive,
            ]}
          >
            Store
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.bottomNavItem}
          onPress={() => setActiveTab('products')}
        >
          <ShoppingBag
            size={21}
            color={currentBottomGroup === 'catalog' ? THEME.crimson : THEME.muted}
          />
          <Text
            style={[
              styles.bottomNavLabel,
              currentBottomGroup === 'catalog' && styles.bottomNavLabelActive,
            ]}
          >
            Catalog
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.bottomNavItem}
          onPress={() => setActiveTab('chats')}
        >
          <MessageCircle
            size={21}
            color={currentBottomGroup === 'chats' ? THEME.crimson : THEME.muted}
          />
          <Text
            style={[
              styles.bottomNavLabel,
              currentBottomGroup === 'chats' && styles.bottomNavLabelActive,
            ]}
          >
            Chats
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.bottomNavItem}
          onPress={() => setActiveTab('subscription')}
        >
          <CreditCard
            size={21}
            color={currentBottomGroup === 'billing' ? THEME.crimson : THEME.muted}
          />
          <Text
            style={[
              styles.bottomNavLabel,
              currentBottomGroup === 'billing' && styles.bottomNavLabelActive,
            ]}
          >
            Billing
          </Text>
        </TouchableOpacity>
      </View>

      {/* ADD ITEM MODAL */}
      <Modal visible={showAddProdModal} transparent animationType="slide">
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={[styles.modalCard, { maxWidth: modalMaxWidth, width: '100%', alignSelf: 'center', maxHeight: windowHeight * 0.88, paddingBottom: bottomInset + 20 }]}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Add Product to Catalogue</Text>
                <TouchableOpacity onPress={() => setShowAddProdModal(false)}>
                  <X size={20} color="#64748b" />
                </TouchableOpacity>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>PRODUCT TITLE *</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="e.g. Amul Gold Milk 500ml"
                  placeholderTextColor="#94a3b8"
                  value={newProdName}
                  onChangeText={setNewProdName}
                />
              </View>

              <View style={styles.inputRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>SELLING PRICE (₹) *</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="34"
                    placeholderTextColor="#94a3b8"
                    keyboardType="numeric"
                    value={newProdPrice}
                    onChangeText={setNewProdPrice}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>MRP (₹)</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="36"
                    placeholderTextColor="#94a3b8"
                    keyboardType="numeric"
                    value={newProdMrp}
                    onChangeText={setNewProdMrp}
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>PRODUCT PHOTO</Text>
                <View style={styles.prodImgPickerRow}>
                  {newProdImage ? (
                    <View style={styles.prodImgPreviewWrap}>
                      <Image source={{ uri: newProdImage }} style={styles.prodImgPreview} />
                      <TouchableOpacity
                        style={styles.removeProdImgBtn}
                        onPress={() => setNewProdImage('')}
                      >
                        <X size={12} color="#ffffff" />
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={styles.prodImgPickBox}
                      onPress={handlePickProductImage}
                      disabled={uploadingProdImg}
                    >
                      {uploadingProdImg ? (
                        <ActivityIndicator size="small" color={THEME.crimson} />
                      ) : (
                        <>
                          <Camera size={20} color={THEME.crimson} />
                          <Text style={styles.prodImgPickText}>Upload Product Photo</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  )}
                  {newProdImage ? (
                    <TouchableOpacity
                      style={styles.changeProdImgBtn}
                      onPress={handlePickProductImage}
                      disabled={uploadingProdImg}
                    >
                      <Text style={styles.changeProdImgBtnText}>Change Photo</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>

              <TouchableOpacity style={styles.saveProfileBtn} onPress={handleAddProduct}>
                <Text style={styles.saveProfileText}>Publish to Storefront</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* EDIT PRODUCT MODAL */}
      <Modal visible={!!editingProduct} transparent animationType="slide">
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={[styles.modalCard, { maxWidth: modalMaxWidth, width: '100%', alignSelf: 'center', maxHeight: windowHeight * 0.88, paddingBottom: bottomInset + 20 }]}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View style={styles.modalHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Edit3 size={18} color={THEME.crimson} />
                  <Text style={styles.modalTitle}>Edit Catalogue Product</Text>
                </View>
                <TouchableOpacity onPress={() => setEditingProduct(null)}>
                  <X size={20} color="#64748b" />
                </TouchableOpacity>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>PRODUCT TITLE *</Text>
                <TextInput
                  style={styles.textInput}
                  value={editProdName}
                  onChangeText={setEditProdName}
                  placeholder="Product name"
                  placeholderTextColor="#94a3b8"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>CATEGORY</Text>
                <TextInput
                  style={styles.textInput}
                  value={editProdCategory}
                  onChangeText={setEditProdCategory}
                  placeholder="e.g. Dairy, Grocery, Bakery"
                  placeholderTextColor="#94a3b8"
                />
              </View>

              <View style={styles.inputRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>SELLING PRICE (₹) *</Text>
                  <TextInput
                    style={styles.textInput}
                    value={editProdPrice}
                    onChangeText={setEditProdPrice}
                    keyboardType="numeric"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>MRP (₹)</Text>
                  <TextInput
                    style={styles.textInput}
                    value={editProdMrp}
                    onChangeText={setEditProdMrp}
                    keyboardType="numeric"
                  />
                </View>
              </View>

              {/* In-Stock Status Toggle */}
              <View style={styles.stockToggleRow}>
                <Text style={styles.inputLabel}>STOCK AVAILABILITY</Text>
                <TouchableOpacity
                  style={[styles.stockToggleBtn, editProdInStock ? styles.stockToggleIn : styles.stockToggleOut]}
                  onPress={() => setEditProdInStock(!editProdInStock)}
                >
                  <Text style={[styles.stockToggleText, editProdInStock ? styles.stockToggleTextIn : styles.stockToggleTextOut]}>
                    {editProdInStock ? '✓ IN STOCK (Available)' : '✗ OUT OF STOCK'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Product Photo Edit */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>PRODUCT PHOTO</Text>
                <View style={styles.prodImgPickerRow}>
                  {editProdImage ? (
                    <View style={styles.prodImgPreviewWrap}>
                      <Image source={{ uri: editProdImage }} style={styles.prodImgPreview} />
                      <TouchableOpacity
                        style={styles.removeProdImgBtn}
                        onPress={() => setEditProdImage('')}
                      >
                        <X size={12} color="#ffffff" />
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={styles.prodImgPickBox}
                      onPress={handlePickEditProductImage}
                      disabled={uploadingEditProdImg}
                    >
                      {uploadingEditProdImg ? (
                        <ActivityIndicator size="small" color={THEME.crimson} />
                      ) : (
                        <>
                          <Camera size={20} color={THEME.crimson} />
                          <Text style={styles.prodImgPickText}>Upload Product Photo</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  )}
                  {editProdImage ? (
                    <TouchableOpacity
                      style={styles.changeProdImgBtn}
                      onPress={handlePickEditProductImage}
                      disabled={uploadingEditProdImg}
                    >
                      {uploadingEditProdImg ? (
                        <ActivityIndicator size="small" color={THEME.crimson} />
                      ) : (
                        <Text style={styles.changeProdImgBtnText}>Change Photo</Text>
                      )}
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>

              <TouchableOpacity
                style={styles.saveProfileBtn}
                onPress={handleSaveEditProduct}
                disabled={savingEditProd}
              >
                {savingEditProd ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.saveProfileText}>Save Changes (Sync Cloud SQL)</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* EDIT DEAL / OFFER MODAL */}
      <Modal visible={!!editingDeal} transparent animationType="slide">
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={[styles.modalCard, { maxWidth: modalMaxWidth, width: '100%', alignSelf: 'center', maxHeight: windowHeight * 0.88, paddingBottom: bottomInset + 20 }]}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View style={styles.modalHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Edit3 size={18} color={THEME.crimson} />
                  <Text style={styles.modalTitle}>Edit Deal / Promotion</Text>
                </View>
                <TouchableOpacity onPress={() => setEditingDeal(null)}>
                  <X size={20} color="#64748b" />
                </TouchableOpacity>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>DEAL TITLE *</Text>
                <TextInput
                  style={styles.textInput}
                  value={editDealTitle}
                  onChangeText={setEditDealTitle}
                  placeholder="Deal title"
                  placeholderTextColor="#94a3b8"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>DISCOUNT TAG</Text>
                <TextInput
                  style={styles.textInput}
                  value={editDealDiscount}
                  onChangeText={setEditDealDiscount}
                  placeholder="FLAT 20% OFF"
                  placeholderTextColor="#94a3b8"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>DESCRIPTION</Text>
                <TextInput
                  style={styles.textInput}
                  value={editDealDesc}
                  onChangeText={setEditDealDesc}
                  placeholder="Offer details"
                  placeholderTextColor="#94a3b8"
                />
              </View>

              <View style={styles.stockToggleRow}>
                <Text style={styles.inputLabel}>OFFER STATUS</Text>
                <TouchableOpacity
                  style={[styles.stockToggleBtn, editDealActive ? styles.stockToggleIn : styles.stockToggleOut]}
                  onPress={() => setEditDealActive(!editDealActive)}
                >
                  <Text style={[styles.stockToggleText, editDealActive ? styles.stockToggleTextIn : styles.stockToggleTextOut]}>
                    {editDealActive ? '✓ LIVE ACTIVE ON RADAR' : '✗ PAUSED'}
                  </Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.saveProfileBtn}
                onPress={handleSaveEditDeal}
                disabled={savingEditDeal}
              >
                {savingEditDeal ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.saveProfileText}>Update Deal (Sync Cloud SQL)</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* SELLER CATEGORY / DAILY TIME DROPDOWN PICKER */}
      <SelectDropdownModal
        visible={dropdownKind !== null}
        title={
          dropdownKind === 'category'
            ? 'Select Seller Business Category'
            : dropdownKind === 'open_time'
              ? 'Select Daily Open Time'
              : 'Select Daily Close Time'
        }
        options={dropdownKind === 'category' ? SELLER_BUSINESS_CATEGORIES : DAILY_TIME_SLOTS}
        selectedValue={
          dropdownKind === 'category'
            ? category
            : dropdownKind === 'open_time'
              ? openTime
              : closeTime
        }
        searchable={dropdownKind === 'category'}
        onSelect={(val) => {
          if (dropdownKind === 'category') setCategory(val);
          else if (dropdownKind === 'open_time') setOpenTime(val);
          else if (dropdownKind === 'close_time') setCloseTime(val);
        }}
        onClose={() => setDropdownKind(null)}
      />

      {/* FULLSCREEN IMAGE / CUSTOMER DP LIGHTBOX */}
      <Modal visible={!!previewMedia} transparent animationType="fade">
        <View style={styles.mediaPreviewBackdrop}>
          <TouchableOpacity
            style={styles.mediaPreviewClose}
            onPress={() => setPreviewMedia(null)}
          >
            <X size={20} color="#ffffff" />
          </TouchableOpacity>
          {previewMedia ? (
            <View style={styles.mediaPreviewCard}>
              <Image
                source={{ uri: previewMedia.url }}
                style={styles.mediaPreviewImage}
                resizeMode="contain"
              />
              <Text style={styles.mediaPreviewTitle}>{previewMedia.title}</Text>
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
  topBar: {
    backgroundColor: THEME.card,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: THEME.amber,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontFamily: THEME.displayFont,
    color: THEME.ink,
    fontSize: 16,
    fontWeight: '700',
  },
  brandSubtitle: {
    color: THEME.muted,
    fontSize: 10.5,
    fontWeight: '600',
  },
  topRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reviewScorePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: THEME.surfaceAlt,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  reviewScoreText: {
    color: THEME.ink,
    fontSize: 11,
    fontWeight: '800',
  },
  statusToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#ffffff',
  },
  statusToggleText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  logoutHeaderBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: THEME.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: THEME.border,
  },
  tabBarWrapper: {
    backgroundColor: THEME.card,
    borderBottomWidth: 1,
    borderColor: THEME.border,
  },
  tabsScroll: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  segmentedSubRow: {
    flexDirection: 'row',
  },
  tabPill: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 99,
    backgroundColor: THEME.surfaceAlt,
    borderWidth: 1,
    borderColor: THEME.border,
    alignItems: 'center',
  },
  tabPillActive: {
    backgroundColor: THEME.ink,
    borderColor: THEME.ink,
  },
  tabPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  tabPillTextActive: {
    color: '#ffffff',
    fontWeight: '800',
  },
  scrollContent: {
    padding: 12,
    paddingBottom: 40,
  },
  tabContentCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardSectionTitle: {
    fontFamily: THEME.displayFont,
    fontSize: 19,
    fontWeight: '700',
    color: THEME.ink,
  },
  cardSectionSub: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 12,
  },
  inputRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#475569',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 44,
    fontSize: 13.5,
    color: '#0f172a',
    backgroundColor: '#f8fafc',
  },
  offeringRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  offeringBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
    alignItems: 'center',
  },
  offeringBtnActive: {
    backgroundColor: THEME.crimsonSoft,
    borderColor: THEME.crimson,
  },
  offeringText: {
    fontSize: 11,
    color: THEME.muted,
    fontWeight: '700',
  },
  offeringTextActive: {
    color: THEME.crimson,
    fontWeight: '800',
  },
  gpsSection: {
    backgroundColor: THEME.bg,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: THEME.border,
    marginBottom: 14,
  },
  gpsHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  gpsTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: THEME.ink,
    flexShrink: 1,
  },
  getGpsBtn: {
    backgroundColor: THEME.ink,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    flexShrink: 0,
  },
  getGpsText: {
    color: '#ffffff',
    fontSize: 10.5,
    fontWeight: '800',
  },
  gpsInput: {
    backgroundColor: '#ffffff',
    fontFamily: 'monospace',
    fontWeight: '700',
  },
  saveProfileBtn: {
    backgroundColor: THEME.crimson,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 10,
    marginTop: 6,
  },
  saveProfileText: {
    color: '#ffffff',
    fontSize: 13.5,
    fontWeight: '800',
  },
  tabHeaderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  addItemBtn: {
    backgroundColor: THEME.crimson,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    flexShrink: 0,
  },
  addItemText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#334155',
    marginTop: 8,
  },
  emptySub: {
    fontSize: 11,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 4,
  },
  itemsList: {
    gap: 10,
  },
  catalogCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  catalogItemTitle: {
    fontFamily: THEME.displayFont,
    fontSize: 14.5,
    fontWeight: '700',
    color: THEME.ink,
    marginTop: 6,
  },
  catalogItemCat: {
    fontSize: 11,
    color: THEME.muted,
    marginTop: 1,
  },
  catalogItemPrice: {
    fontSize: 14,
    fontWeight: '800',
    color: THEME.ink,
  },
  catalogItemMrp: {
    fontSize: 11,
    color: '#94a3b8',
    textDecorationLine: 'line-through',
  },
  stockPill: {
    backgroundColor: '#dcfce7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  stockPillOut: {
    backgroundColor: '#fee2e2',
  },
  stockPillText: {
    fontSize: 9,
    color: '#15803d',
    fontWeight: '800',
  },
  stockPillTextOut: {
    color: '#b91c1c',
  },
  subStripBar: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderBottomWidth: 1,
  },
  subStripTrial: {
    backgroundColor: THEME.amberSoft,
    borderBottomColor: '#EAD07A',
  },
  subStripActive: {
    backgroundColor: '#ecfdf5',
    borderBottomColor: '#a7f3d0',
  },
  subStripExpired: {
    backgroundColor: '#fef2f2',
    borderBottomColor: '#fecaca',
  },
  subStripPending: {
    backgroundColor: '#fffbeb',
    borderBottomColor: '#fde68a',
  },
  subStripText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '800',
    color: THEME.ink,
  },
  subStripCta: {
    fontSize: 11.5,
    fontWeight: '900',
    color: THEME.crimson,
  },
  catalogItemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  editItemBtn: {
    padding: 8,
    backgroundColor: THEME.surfaceAlt,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  deleteItemBtn: {
    padding: 8,
    backgroundColor: '#fef2f2',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  stockToggleRow: {
    marginBottom: 12,
  },
  stockToggleBtn: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 4,
  },
  stockToggleIn: {
    backgroundColor: '#dcfce7',
    borderWidth: 1.5,
    borderColor: '#86efac',
  },
  stockToggleOut: {
    backgroundColor: '#fee2e2',
    borderWidth: 1.5,
    borderColor: '#fca5a5',
  },
  stockToggleText: {
    fontSize: 12,
    fontWeight: '800',
  },
  stockToggleTextIn: {
    color: '#15803d',
  },
  stockToggleTextOut: {
    color: '#b91c1c',
  },
  dealCreateCard: {
    backgroundColor: '#f8fafc',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 14,
  },
  publishDealBtn: {
    backgroundColor: '#ea580c',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 10,
  },
  publishDealText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  dealItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    backgroundColor: '#fff7ed',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#fed7aa',
  },
  dealItemTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#9a3412',
  },
  dealItemTag: {
    fontSize: 10,
    color: '#c2410c',
    marginTop: 2,
  },
  activeDealBadge: {
    backgroundColor: '#ea580c',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  activeDealBadgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '900',
  },
  nearbyShopCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  nearbyShopName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
  },
  nearbyShopCat: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 1,
  },
  nearbyShopDist: {
    fontSize: 10.5,
    color: THEME.crimson,
    fontWeight: '700',
    marginTop: 2,
  },
  nearbyStatusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  nearbyStatusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  conversationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    backgroundColor: THEME.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  convAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: THEME.ink,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: THEME.border,
  },
  convAvatarImg: {
    width: '100%',
    height: '100%',
  },
  chatMediaImage: {
    width: 190,
    height: 140,
    borderRadius: 10,
    marginBottom: 6,
    backgroundColor: '#e2e8f0',
  },
  reviewAvatarCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: THEME.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: THEME.border,
  },
  reviewAvatarImg: {
    width: '100%',
    height: '100%',
  },
  reviewAvatarFallback: {
    fontSize: 11,
    fontWeight: '800',
    color: THEME.ink,
  },
  mediaPreviewBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  mediaPreviewClose: {
    position: 'absolute',
    top: 46,
    right: 22,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  mediaPreviewCard: {
    width: '100%',
    maxWidth: 460,
    alignItems: 'center',
  },
  mediaPreviewImage: {
    width: '100%',
    height: 340,
    borderRadius: 16,
  },
  mediaPreviewTitle: {
    marginTop: 12,
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
  modStatusCard: {
    marginTop: 6,
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderWidth: 1,
  },
  modCardBanned: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
  },
  modCardDeactivated: {
    backgroundColor: '#fff7ed',
    borderColor: '#fed7aa',
  },
  modCardWarned: {
    backgroundColor: '#fffbeb',
    borderColor: '#fde68a',
  },
  modStatusLabel: {
    fontSize: 9.5,
    fontWeight: '900',
  },
  modReasonText: {
    fontSize: 10,
    color: '#475569',
    marginTop: 2,
    lineHeight: 13,
  },
  dropdownTrigger: {
    backgroundColor: THEME.surfaceAlt,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  dropdownTriggerText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: THEME.ink,
    flexShrink: 1,
  },
  convAvatarText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '800',
  },
  convCustomerName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
  },
  convLastMsg: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  convTime: {
    fontSize: 10,
    color: '#94a3b8',
  },
  activeChatBox: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 12,
  },
  activeChatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 8,
  },
  activeChatCustomerName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
  },
  chatMessagesArea: {
    height: 180,
    marginBottom: 10,
  },
  chatBubble: {
    padding: 10,
    borderRadius: 12,
    marginBottom: 6,
    maxWidth: '80%',
  },
  chatBubbleStore: {
    backgroundColor: THEME.ink,
    alignSelf: 'flex-end',
  },
  chatBubbleUser: {
    backgroundColor: '#ffffff',
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  chatBubbleText: {
    fontSize: 12,
    color: '#0f172a',
  },
  instantQuoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: THEME.amberSoft,
    padding: 8,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#EAD07A',
  },
  instantQuoteLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: THEME.ink,
  },
  instantQuoteInput: {
    width: 60,
    backgroundColor: '#ffffff',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: THEME.border,
    paddingHorizontal: 8,
    paddingVertical: 2,
    fontSize: 12,
    fontWeight: '800',
    color: THEME.ink,
    textAlign: 'center',
  },
  sendQuoteBtn: {
    backgroundColor: THEME.crimson,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  sendQuoteText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  chatInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chatTextInput: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: THEME.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 12,
  },
  chatSendBtn: {
    backgroundColor: THEME.crimson,
    padding: 8,
    borderRadius: 8,
  },
  reviewsSummaryCard: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 12,
  },
  bigRatingBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingRight: 14,
    borderRightWidth: 1,
    borderColor: '#e2e8f0',
  },
  bigRatingNumber: {
    fontSize: 32,
    fontWeight: '900',
    color: '#0f172a',
  },
  bigRatingReviewsCount: {
    fontSize: 10,
    color: '#64748b',
    fontWeight: '700',
  },
  ratingBarsList: {
    flex: 1,
    gap: 4,
  },
  ratingBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ratingBarLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#475569',
    width: 20,
  },
  ratingBarTrack: {
    flex: 1,
    height: 6,
    backgroundColor: '#f1f5f9',
    borderRadius: 3,
    overflow: 'hidden',
  },
  ratingBarFill: {
    height: '100%',
    backgroundColor: '#f59e0b',
    borderRadius: 3,
  },
  ratingBarCount: {
    fontSize: 10,
    color: '#94a3b8',
    width: 14,
    textAlign: 'right',
  },
  reviewsList: {
    gap: 10,
  },
  singleReviewCard: {
    backgroundColor: '#f8fafc',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  reviewHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  reviewAuthor: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0f172a',
  },
  reviewBody: {
    fontSize: 11,
    color: '#334155',
    lineHeight: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 36,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0f172a',
  },
  activeChatBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dangerZoneCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#fca5a5',
    padding: 14,
    marginTop: 16,
    gap: 6,
  },
  dangerZoneTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: '#0f172a',
  },
  dangerZoneSub: {
    fontSize: 11,
    color: '#64748b',
    lineHeight: 16,
    marginBottom: 4,
  },
  deleteAccountBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#fef2f2',
    borderWidth: 1.5,
    borderColor: '#fca5a5',
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 4,
  },
  deleteAccountBtnText: {
    color: '#dc2626',
    fontSize: 13,
    fontWeight: '800',
  },
  // Floating Push Alert Banner
  incomingAlertCard: {
    backgroundColor: '#ffffff',
    borderBottomWidth: 2,
    borderBottomColor: THEME.crimson,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  incomingAlertIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: THEME.amber,
    alignItems: 'center',
    justifyContent: 'center',
  },
  incomingAlertSender: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0f172a',
  },
  incomingAlertPill: {
    fontSize: 10,
    fontWeight: '800',
    color: '#15803d',
    backgroundColor: '#dcfce7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  incomingAlertBody: {
    fontSize: 11,
    color: '#475569',
    marginTop: 2,
  },
  // Media Upload Section
  mediaUploadSection: {
    marginBottom: 16,
  },
  bannerPreviewBox: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#f8fafc',
    position: 'relative',
    height: 140,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bannerPreviewImg: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  bannerPlaceholder: {
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  bannerPlaceholderText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#475569',
    marginTop: 6,
  },
  bannerPlaceholderSub: {
    fontSize: 10,
    color: '#94a3b8',
    textAlign: 'center',
    marginTop: 2,
  },
  bannerUploadBtn: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  bannerUploadBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },
  logoUploadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    padding: 12,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  logoContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    position: 'relative',
  },
  logoImg: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: THEME.border,
  },
  logoPlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: THEME.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: THEME.border,
  },
  logoEditBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: THEME.crimson,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  logoTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: THEME.ink,
  },
  logoSub: {
    fontSize: 10,
    color: THEME.muted,
    marginTop: 2,
  },
  logoPickBtn: {
    marginTop: 6,
    alignSelf: 'flex-start',
  },
  logoPickBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: THEME.crimson,
  },
  // Product Catalog Item Thumbnails
  catalogItemThumb: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: '#e2e8f0',
  },
  catalogItemThumbPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Modal Product Photo Picker
  prodImgPickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 4,
  },
  prodImgPreviewWrap: {
    width: 64,
    height: 64,
    borderRadius: 8,
    position: 'relative',
    overflow: 'visible',
  },
  prodImgPreview: {
    width: 64,
    height: 64,
    borderRadius: 8,
  },
  removeProdImgBtn: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
  },
  prodImgPickBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderStyle: 'dashed',
    backgroundColor: '#f8fafc',
  },
  prodImgPickText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.crimson,
  },
  changeProdImgBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  changeProdImgBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: THEME.crimson,
  },
  boutiqueProdGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  boutiqueProdCard: {
    width: '48%',
    marginBottom: 8,
  },
  boutiqueProdCardTablet: {
    width: '31.5%',
  },
  boutiqueProdImgBox: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: RADIUS.md,
    backgroundColor: THEME.surfaceAlt,
    borderWidth: 1,
    borderColor: THEME.border,
    overflow: 'hidden',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  boutiqueProdImg: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  boutiqueProdImgFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  boutiqueFloatingActions: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    gap: 5,
  },
  boutiqueActionCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: THEME.border,
  },
  boutiqueStockBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: THEME.emeraldSoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  bottomNavBar: {
    flexDirection: 'row',
    backgroundColor: THEME.card,
    borderTopWidth: 1,
    borderTopColor: THEME.border,
    paddingTop: 8,
    elevation: 10,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: -2 },
  },
  bottomNavItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  bottomNavLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: THEME.muted,
  },
  bottomNavLabelActive: {
    color: THEME.crimson,
    fontWeight: '700',
  },
  typingIndicatorSmall: {
    fontSize: 10.5,
    fontWeight: '700',
    color: THEME.emerald,
  },
});
