import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Modal,
  Alert,
  Linking,
  Animated,
  Platform,
  StatusBar,
  KeyboardAvoidingView,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useResponsive } from '../utils/responsive';
import {
  Store,
  MapPin,
  Search,
  Radar,
  Phone,
  MessageCircle,
  Sparkles,
  ShoppingBag,
  X,
  Send,
  Zap,
  Settings,
  Bell,
  Compass,
  Tag,
  ArrowUpRight,
  RefreshCw,
  ShoppingBasket,
  Milk,
  Pill,
  Utensils,
  Coffee,
  Scissors,
  Smartphone,
  Calculator,
  Receipt,
  Scale,
  Stethoscope,
  Laptop,
  Wrench,
  BookOpen,
  Briefcase,
} from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { sendChatMessage, getSocket } from '../lib/socket';
import { api } from '../lib/api';
import InteractiveGoogleRadarMap from '../components/InteractiveGoogleRadarMap';
import { StoreListSkeleton, SyncTransactionBanner } from '../components/SkeletonLoader';
import { THEME, RADIUS } from '../theme/designSystem';

interface ShowcaseProduct {
  name: string;
  price: number;
  weight?: string;
  imageUrl?: string;
  image_url?: string;
}

interface CatalogItem {
  id?: string;
  name: string;
  price: number;
  mrp?: number;
  unit?: string;
  type: 'product' | 'service';
  desc: string;
  stockStatus?: string;
  imageUrl?: string;
  image_url?: string;
}

export interface StoreItem {
  id: string;
  name: string;
  category: string;
  badgeTitle: string;
  address: string;
  distance: number;
  walkMinutes: number;
  isOpen: boolean;
  statusBadge: string;
  activeDeal?: string;
  phone: string;
  rating: number;
  bannerColor: string;
  banner_url?: string;
  logo_url?: string;
  lat?: number;
  lng?: number;
  latitude?: number;
  longitude?: number;
  showcaseProducts: ShowcaseProduct[];
  catalog: CatalogItem[];
}

const CAT_ASSETS = {
  all: require('../../assets/categories/all_shops.jpg'),
  grocery: require('../../assets/categories/grocery.jpg'),
  dairy: require('../../assets/categories/dairy_bakery.jpg'),
  medical: require('../../assets/categories/pharmacy_medical.jpg'),
  food: require('../../assets/categories/street_food.jpg'),
  saloon: require('../../assets/categories/saloon.jpg'),
  tech: require('../../assets/categories/tech_repair.jpg'),
  finance: require('../../assets/categories/ca_finance.jpg'),
};

interface CategoryPillMeta {
  id: string;
  label: string;
  image: any;
  tint: string;
  Icon: any;
  keywords: string[];
}

const SHOP_CATEGORIES: CategoryPillMeta[] = [
  { id: 'All', label: 'All Shops', image: CAT_ASSETS.all, tint: '#7F1D1D', Icon: Store, keywords: [] },
  {
    id: 'Grocery & Kirana',
    label: 'Grocery & Kirana',
    image: CAT_ASSETS.grocery,
    tint: '#14532D',
    Icon: ShoppingBasket,
    keywords: ['grocery', 'kirana', 'general store', 'supermarket', 'provision'],
  },
  {
    id: 'Dairy, Milk & Bakery',
    label: 'Dairy & Bakery',
    image: CAT_ASSETS.dairy,
    tint: '#78350F',
    Icon: Milk,
    keywords: ['dairy', 'milk', 'bakery', 'sweet', 'cake'],
  },
  {
    id: 'Pharmacy & Medical',
    label: 'Pharmacy & Medical',
    image: CAT_ASSETS.medical,
    tint: '#0F766E',
    Icon: Pill,
    keywords: ['pharmacy', 'medical', 'chemist', 'medicine'],
  },
  {
    id: 'Panipuri & Chaat Lari',
    label: 'Chaat & Snacks',
    image: CAT_ASSETS.food,
    tint: '#9A3412',
    Icon: Utensils,
    keywords: ['panipuri', 'chaat', 'fast food', 'snacks', 'restaurant'],
  },
  {
    id: 'Chai Kitli & Nasta Point',
    label: 'Chai & Nasta',
    image: CAT_ASSETS.food,
    tint: '#7C2D12',
    Icon: Coffee,
    keywords: ['chai', 'kitli', 'nasta', 'tea', 'cafe'],
  },
  {
    id: 'Electronics & Mobile',
    label: 'Electronics',
    image: CAT_ASSETS.tech,
    tint: '#1E3A8A',
    Icon: Smartphone,
    keywords: ['electronic', 'mobile', 'appliance', 'phone'],
  },
  {
    id: 'Hair Saloon & Grooming',
    label: 'Saloon & Care',
    image: CAT_ASSETS.saloon,
    tint: '#581C87',
    Icon: Scissors,
    keywords: ['saloon', 'salon', 'grooming', 'barber', 'parlour'],
  },
  {
    id: 'Pan Masala & Paan Parlour',
    label: 'Paan Parlour',
    image: CAT_ASSETS.all,
    tint: '#3F6212',
    Icon: Store,
    keywords: ['pan', 'paan', 'masala'],
  },
  {
    id: 'Mochi & Shoe Repair',
    label: 'Shoe & Repair',
    image: CAT_ASSETS.tech,
    tint: '#334155',
    Icon: Wrench,
    keywords: ['mochi', 'shoe', 'footwear', 'repair'],
  },
];

const PROFESSIONAL_CATEGORIES: CategoryPillMeta[] = [
  {
    id: 'CA & Tax Consultant',
    label: 'CA & Tax Audit',
    image: CAT_ASSETS.finance,
    tint: '#1E293B',
    Icon: Calculator,
    keywords: ['ca', 'chartered', 'tax', 'audit', 'income tax'],
  },
  {
    id: 'Accountant & GST',
    label: 'Accountant & GST',
    image: CAT_ASSETS.finance,
    tint: '#0F172A',
    Icon: Receipt,
    keywords: ['account', 'gst', 'bookkeep', 'billing', 'itr'],
  },
  {
    id: 'Advocate & Legal Services',
    label: 'Advocate & Legal',
    image: CAT_ASSETS.finance,
    tint: '#4C1D95',
    Icon: Scale,
    keywords: ['advocate', 'legal', 'lawyer', 'notary', 'court'],
  },
  {
    id: 'Doctor & Clinic',
    label: 'Doctor & Clinic',
    image: CAT_ASSETS.medical,
    tint: '#065F46',
    Icon: Stethoscope,
    keywords: ['doctor', 'clinic', 'hospital', 'dental', 'physio'],
  },
  {
    id: 'Architect & Interior',
    label: 'Architect & Decor',
    image: CAT_ASSETS.all,
    tint: '#831843',
    Icon: Compass,
    keywords: ['architect', 'interior', 'civil', 'builder'],
  },
  {
    id: 'IT & Digital Studio',
    label: 'IT & Web Service',
    image: CAT_ASSETS.tech,
    tint: '#1D4ED8',
    Icon: Laptop,
    keywords: ['it', 'web', 'software', 'digital', 'computer'],
  },
  {
    id: 'Electrician & AC Repair',
    label: 'AC & Electrician',
    image: CAT_ASSETS.tech,
    tint: '#B45309',
    Icon: Zap,
    keywords: ['electrician', 'ac repair', 'plumber', 'technician'],
  },
  {
    id: 'Tutor & Coaching',
    label: 'Tutor & Classes',
    image: CAT_ASSETS.finance,
    tint: '#0369A1',
    Icon: BookOpen,
    keywords: ['tutor', 'coach', 'classes', 'tuition', 'education'],
  },
];

const ALL_CATEGORY_META: CategoryPillMeta[] = [...SHOP_CATEGORIES, ...PROFESSIONAL_CATEGORIES];

export default function HomeScreen({ navigation, forcedView }: { navigation: any; forcedView?: 'list' | 'radar' | 'deals' }) {
  const { user, signOut } = useAuth();
  const [stores, setStores] = useState<StoreItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [maxDistance, setMaxDistance] = useState(5.0);
  const [viewMode, setViewMode] = useState<'list' | 'radar'>(forcedView === 'radar' ? 'radar' : 'list');
  const [loadingStores, setLoadingStores] = useState(true);
  const [syncingData, setSyncingData] = useState(false);

  useEffect(() => {
    if (forcedView === 'radar') {
      setViewMode('radar');
    } else if (forcedView === 'list' || forcedView === 'deals') {
      setViewMode('list');
    }
  }, [forcedView]);

  // Radar Animation
  const radarAnim = useRef(new Animated.Value(0)).current;

  // Selected Store Modal
  const [selectedStore, setSelectedStore] = useState<StoreItem | null>(null);

  // Reverse Enquiry Modal
  const [enquiryModalVisible, setEnquiryModalVisible] = useState(false);
  const [enquiryText, setEnquiryText] = useState('');

  // 1-to-1 Live Socket Chat Modal
  const [chatStore, setChatStore] = useState<StoreItem | null>(null);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<Array<{ sender: 'user' | 'store'; text: string; time: string }>>([
    { sender: 'store', text: 'Namaste! Live counter pickup & 10-minute local delivery available. What do you need?', time: 'Just now' },
  ]);

  // Live Customer Notification Banner State
  const [incomingAlert, setIncomingAlert] = useState<{
    title: string;
    body: string;
    storeId?: string;
    storeName?: string;
  } | null>(null);
  const seenNotifIdsRef = useRef<Set<string>>(new Set());

  const triggerCustomerAlert = async ({
    title,
    body,
    type = 'general',
    storeId,
    storeName,
  }: {
    title: string;
    body: string;
    type?: 'chat' | 'deal' | 'general';
    storeId?: string;
    storeName?: string;
  }) => {
    try {
      const rawPrefs = await AsyncStorage.getItem('dukan_customer_notif_prefs');
      const prefs = rawPrefs ? JSON.parse(rawPrefs) : { pushEnabled: true, soundEnabled: true, dealsAlerts: true };
      if (prefs.pushEnabled === false) return;
      if (type === 'deal' && prefs.dealsAlerts === false) return;

      setIncomingAlert({ title, body, storeId, storeName });
      setTimeout(() => setIncomingAlert(null), 6500);

      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          sound: prefs.soundEnabled !== false ? 'default' : undefined,
          data: { storeId, storeName },
        },
        trigger: null,
      }).catch(() => {});
    } catch {}
  };

  const loadStores = useCallback(async (isManualSync = false) => {
    if (isManualSync) setSyncingData(true);
    try {
      const [res, offersRes] = await Promise.all([
        api.stores.list(),
        api.offers.list().catch(() => ({ offers: [] })),
      ]);
      const dbStores = res.stores;
      const dbOffers: any[] = offersRes?.offers || [];

      if (dbStores && dbStores.length > 0) {
        const mapped: StoreItem[] = dbStores.map((s: any, idx: number) => {
          const storeOffer = dbOffers.find((o: any) => String(o.store_id) === String(s.id) && o.is_active !== false);
          const prods = (s.products || []).map((p: any) => ({
            id: p.id,
            name: p.name || p.title,
            price: Number(p.offer_price || p.price) || 0,
            mrp: p.price ? Number(p.price) : undefined,
            unit: p.unit || '1 Unit',
            type: 'product' as const,
            desc: p.description || '',
            stockStatus: p.in_stock !== false ? 'In Stock' : 'Out of Stock',
            imageUrl: p.image_url || p.imageUrl || undefined,
            image_url: p.image_url || p.imageUrl || undefined,
          }));

          const showcase = prods.slice(0, 3).map((p: any) => ({
            name: p.name,
            price: p.price,
            weight: p.unit,
            imageUrl: p.imageUrl,
            image_url: p.image_url,
          }));

          return {
            id: s.id,
            name: s.name || s.store_name,
            category: s.category || 'Grocery & Kirana',
            badgeTitle: s.category || 'Verified Dukandar',
            address: `${s.address || s.address_line || ''}${s.city ? ', ' + s.city : ''}`,
            distance: s.distance_km || parseFloat((0.3 + idx * 0.25).toFixed(1)),
            walkMinutes: Math.round(3 + idx * 2),
            isOpen: s.is_live_open ?? true,
            statusBadge: s.is_live_open ? 'OPEN NOW' : 'CLOSED',
            activeDeal: storeOffer ? `${storeOffer.discount_tag || 'DEAL'}: ${storeOffer.title}` : 'Verified Local Store',
            phone: s.phone || s.phone_contact || '',
            rating: Number(s.rating) || 5.0,
            bannerColor: idx % 3 === 0 ? '#1A1918' : idx % 3 === 1 ? '#31424A' : '#6D2820',
            banner_url: s.banner_url || s.bannerUrl || undefined,
            logo_url: s.logo_url || s.logoUrl || undefined,
            lat: Number(s.latitude) || 21.1702,
            lng: Number(s.longitude) || 72.8311,
            latitude: Number(s.latitude) || 21.1702,
            longitude: Number(s.longitude) || 72.8311,
            showcaseProducts: showcase.length > 0 ? showcase : [{ name: 'Counter Order & Pickup', price: 0 }],
            catalog:
              prods.length > 0
                ? prods
                : [{ name: 'Counter Order & Pickup', price: 0, unit: 'Service', type: 'service' as const, desc: 'Direct counter service', stockStatus: 'Available' }],
          };
        });

        setStores(mapped);
      } else {
        setStores([]);
      }
    } catch (e) {
      console.warn('Failed to load live stores from Backend API:', e);
    } finally {
      setLoadingStores(false);
      setSyncingData(false);
    }
  }, []);

  useEffect(() => {
    Animated.loop(
      Animated.timing(radarAnim, {
        toValue: 1,
        duration: 3500,
        useNativeDriver: true,
      })
    ).start();

    loadStores(false);

    let socketRef: any = null;
    const handleLiveRefresh = () => {
      loadStores();
    };
    const handleStoreDeleted = (ev: any) => {
      const sid = String(ev?.storeId || ev?.store_id || '');
      if (sid) {
        setStores((prev) => prev.filter((s) => String(s.id) !== sid));
      }
      loadStores();
    };
    const handleFlashOffer = (offer: any) => {
      loadStores();
      if (offer?.title) {
        const key = `offer_${offer.id || offer.title}`;
        if (seenNotifIdsRef.current.has(key)) return;
        seenNotifIdsRef.current.add(key);
        triggerCustomerAlert({
          title: `Flash Deal: ${offer.store_name || 'Nearby Store'}`,
          body: `${offer.discount_tag || 'DEAL'} — ${offer.title}`,
          type: 'deal',
          storeId: offer.store_id,
          storeName: offer.store_name,
        });
      }
    };
    const handleStoreStatus = (ev: any) => {
      loadStores();
      if (ev?.is_live_open === true || ev?.isLiveOpen === true) {
        const sid = String(ev.storeId || ev.store_id || '');
        const key = `status_${sid}_${Date.now().toString().slice(0, -4)}`;
        if (!seenNotifIdsRef.current.has(key)) {
          seenNotifIdsRef.current.add(key);
          triggerCustomerAlert({
            title: `${ev.store_name || 'Nearby Store'} is Now OPEN!`,
            body: 'Counter ready for instant pickup & live chat orders.',
            type: 'general',
            storeId: sid,
            storeName: ev.store_name,
          });
        }
      }
    };
    const handleChatNotif = (payload: any) => {
      const msg = payload?.message || payload;
      if (!msg) return;
      if (msg.sender_role && msg.sender_role !== 'dukandar') return;
      const text = msg.text || msg.content;
      if (!text) return;
      const key = `msg_${msg.id || text}`;
      if (seenNotifIdsRef.current.has(key)) return;
      seenNotifIdsRef.current.add(key);
      const sName = payload?.store_name || msg.store_name || 'Shopkeeper';
      const sId = payload?.store_id || msg.store_id;
      triggerCustomerAlert({
        title: `Reply from ${sName}`,
        body: text,
        type: 'chat',
        storeId: sId,
        storeName: sName,
      });
    };
    const handleEnquiryBid = (payload: any) => {
      const bid = payload?.bid;
      if (!bid) return;
      triggerCustomerAlert({
        title: 'New Counter Quote Received!',
        body: bid.message ? `${bid.message}${bid.price ? ` (₹${bid.price})` : ''}` : `Price quote: ₹${bid.price || 0}`,
        type: 'general',
        storeId: bid.store_id,
      });
    };
    const handleAdminDirectMessage = (rec: any) => {
      if (!rec?.message) return;
      triggerCustomerAlert({
        title: `Admin: ${rec.subject || 'Personal Notice'}`,
        body: rec.message,
        type: 'general',
      });
      Alert.alert(rec.subject || 'Personal Message from LocalSetu Admin', rec.message);
    };
    const handleAccountDeactivated = (ev: any) => {
      Alert.alert(
        'Account Deactivated',
        ev?.reason ? `Deactivated by Platform Admin: ${ev.reason}` : 'Your account has been deactivated by Platform Admin.'
      );
      signOut();
    };

    getSocket().then((s) => {
      socketRef = s;
      const joinRooms = () => {
        s.emit('join_radar');
        if (user?.id) s.emit('join_user', user.id);
      };
      joinRooms();
      s.on('connect', joinRooms);
      s.on('store_status_changed', handleStoreStatus);
      s.on('store_updated', handleLiveRefresh);
      s.on('store_deleted', handleStoreDeleted);
      s.on('product_added', handleLiveRefresh);
      s.on('product_updated', handleLiveRefresh);
      s.on('product_deleted', handleLiveRefresh);
      s.on('offer_created', handleLiveRefresh);
      s.on('offer_updated', handleLiveRefresh);
      s.on('offer_deleted', handleLiveRefresh);
      s.on('new_flash_offer', handleFlashOffer);
      s.on('new_review', handleLiveRefresh);
      s.on('chat_notification', handleChatNotif);
      s.on('new_message', handleChatNotif);
      s.on('new_enquiry_bid', handleEnquiryBid);
      s.on('admin_direct_message', handleAdminDirectMessage);
      s.on('account_deactivated', handleAccountDeactivated);
    });

    return () => {
      if (socketRef) {
        socketRef.off('connect');
        socketRef.off('store_status_changed', handleStoreStatus);
        socketRef.off('store_updated', handleLiveRefresh);
        socketRef.off('store_deleted', handleStoreDeleted);
        socketRef.off('product_added', handleLiveRefresh);
        socketRef.off('product_updated', handleLiveRefresh);
        socketRef.off('product_deleted', handleLiveRefresh);
        socketRef.off('offer_created', handleLiveRefresh);
        socketRef.off('offer_updated', handleLiveRefresh);
        socketRef.off('offer_deleted', handleLiveRefresh);
        socketRef.off('new_flash_offer', handleFlashOffer);
        socketRef.off('new_review', handleLiveRefresh);
        socketRef.off('chat_notification', handleChatNotif);
        socketRef.off('new_message', handleChatNotif);
        socketRef.off('new_enquiry_bid', handleEnquiryBid);
        socketRef.off('admin_direct_message', handleAdminDirectMessage);
        socketRef.off('account_deactivated', handleAccountDeactivated);
      }
    };
  }, [user?.id]);

  const selectedCategoryMeta = ALL_CATEGORY_META.find((c) => c.id === selectedCategory);

  const baseFiltered = stores.filter((s) => {
    const storeCatLower = (s.category || '').toLowerCase();
    const matchesCategory =
      selectedCategory === 'All' ||
      s.category === selectedCategory ||
      Boolean(
        selectedCategoryMeta &&
          selectedCategoryMeta.keywords.some((kw) => storeCatLower.includes(kw))
      );
    const matchesDistance = s.distance <= maxDistance;
    const matchesSearch =
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.showcaseProducts.some((p) => p.name.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesDistance && matchesSearch;
  });

  const liveDealStores = baseFiltered.filter((s) => s.activeDeal && !s.activeDeal.startsWith('Verified Local Store'));
  const filteredStores = forcedView === 'deals' && liveDealStores.length > 0 ? liveDealStores : baseFiltered;
  const nearestOpenStore = filteredStores.find((s) => s.isOpen) || filteredStores[0] || null;

  const handleBroadcastEnquiry = async () => {
    if (!enquiryText.trim()) return;
    const cleanQuery = enquiryText.trim();
    try {
      await api.enquiries.create({
        category: selectedCategory !== 'All' ? selectedCategory : 'General',
        query: cleanQuery,
        latitude: user?.latitude || 21.1702,
        longitude: user?.longitude || 72.8311,
      });
    } catch {}
    Alert.alert(
      'Radar Broadcast Sent!',
      `Your request "${cleanQuery}" was beamed to live Dukandars within ${maxDistance} km. You will receive notifications when shops quote!`
    );
    setEnquiryText('');
    setEnquiryModalVisible(false);
  };

  const handleSendMessage = () => {
    if (!chatInput.trim() || !chatStore) return;
    const userMsg = chatInput.trim();
    setChatMessages((prev) => [...prev, { sender: 'user', text: userMsg, time: 'Now' }]);
    setChatInput('');

    sendChatMessage({
      conversationId: `conv-${chatStore.id}`,
      content: userMsg,
      mediaType: 'none',
    });

    setTimeout(() => {
      setChatMessages((prev) => [
        ...prev,
        {
          sender: 'store',
          text: 'Haanji bilkul available hai! Ready pack karke rakh rahe hain. Aap counter se le lijiye ya delivery kar dein?',
          time: 'Just now',
        },
      ]);
    }, 1200);
  };

  const { height: windowHeight, topInset, bottomInset, isSmallPhone, isTablet, horizontalPad, modalMaxWidth, scaleFont } = useResponsive();
  const listMaxWidth = isTablet ? 920 : undefined;

  return (
    <View style={[styles.container, { minHeight: windowHeight }]}>
      <StatusBar barStyle="dark-content" backgroundColor={THEME.bg} translucent={Platform.OS === 'android'} />

      {/* 1. Editorial Warm Header */}
      <View style={[styles.header, { paddingTop: topInset + 10, paddingHorizontal: horizontalPad }]}>
        <View style={{ width: '100%', maxWidth: listMaxWidth, alignSelf: 'center' }}>
          <View style={styles.topRow}>
            <View style={styles.brandContainer}>
              <View style={styles.logoBadge}>
                <Store color={THEME.ink} size={17} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={styles.brandTitleRow}>
                  <Text style={[styles.brandTitle, { fontSize: scaleFont(21) }]} numberOfLines={1}>
                    {forcedView === 'deals' ? 'Flash Deals' : 'LocalSetu'}
                  </Text>
                  <View style={styles.amberBadge}>
                    <Text style={styles.amberBadgeText}>
                      {viewMode === 'radar' ? 'RADAR LIVE' : '10 MIN'}
                    </Text>
                  </View>
                </View>
                <View style={styles.locationInline}>
                  <MapPin size={12} color={THEME.crimson} />
                  <Text style={styles.locationInlineText} numberOfLines={1}>
                    {user?.address || 'Surat Market Area'} • {maxDistance} km
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.userActions}>
              <TouchableOpacity
                style={styles.iconCircleBtn}
                onPress={() => loadStores(true)}
                disabled={syncingData}
                accessibilityLabel="Sync Stores"
              >
                {syncingData ? (
                  <ActivityIndicator size="small" color={THEME.crimson} />
                ) : (
                  <RefreshCw size={17} color={THEME.ink} />
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.iconCircleBtn}
                onPress={() => setViewMode(viewMode === 'list' ? 'radar' : 'list')}
                accessibilityLabel="Toggle Radar Map"
              >
                <Radar size={18} color={viewMode === 'radar' ? THEME.crimson : THEME.ink} />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.iconCircleBtn}
                onPress={() => navigation.navigate('Settings')}
                accessibilityLabel="Customer Settings"
              >
                <Settings size={18} color={THEME.ink} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Search Pill Bar */}
          <View style={styles.searchBar}>
            <Search size={17} color={THEME.muted} />
            <TextInput
              placeholder="Search grocery, bakery, pharmacy, chaat..."
              placeholderTextColor={THEME.mutedLight}
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <X size={16} color={THEME.muted} />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      {/* Floating Notification Banner */}
      {incomingAlert && (
        <TouchableOpacity
          style={[styles.incomingAlertBanner, { maxWidth: listMaxWidth, width: '92%', alignSelf: 'center' }]}
          activeOpacity={0.9}
          onPress={() => {
            const sid = incomingAlert.storeId;
            const sname = incomingAlert.storeName;
            setIncomingAlert(null);
            if (sid) {
              navigation.navigate('Chat', { storeId: sid, storeName: sname || 'Local Store' });
            }
          }}
        >
          <View style={styles.incomingAlertIcon}>
            <Bell size={16} color={THEME.ink} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.incomingAlertTitle} numberOfLines={1}>{incomingAlert.title}</Text>
            <Text style={styles.incomingAlertBody} numberOfLines={2}>{incomingAlert.body}</Text>
          </View>
          <TouchableOpacity onPress={() => setIncomingAlert(null)} style={{ padding: 4 }}>
            <X size={16} color={THEME.mutedLight} />
          </TouchableOpacity>
        </TouchableOpacity>
      )}

      {/* 2. Main Body: Radar Map OR Discovery List */}
      {viewMode === 'radar' ? (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 12, paddingBottom: 28 }}>
          {/* Radius Filter Row in Radar mode too */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
            {[0.5, 1.0, 2.0, 5.0, 10.0].map((dist) => (
              <TouchableOpacity
                key={dist}
                onPress={() => setMaxDistance(dist)}
                style={[styles.radiusPill, maxDistance === dist && styles.radiusPillActive]}
              >
                <Text style={[styles.radiusPillText, maxDistance === dist && styles.radiusPillTextActive]}>
                  {dist} km
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <InteractiveGoogleRadarMap
            userLocation={{ lat: user?.latitude || 21.1702, lng: user?.longitude || 72.8311 }}
            stores={filteredStores.map((s) => ({
              id: s.id,
              name: s.name,
              category: s.category,
              address: s.address,
              distance: s.distance,
              walkMinutes: s.walkMinutes,
              isOpen: s.isOpen,
              phone: s.phone,
              rating: s.rating,
              lat: s.lat ?? s.latitude ?? 21.1702,
              lng: s.lng ?? s.longitude ?? 72.8311,
              latitude: s.latitude ?? s.lat ?? 21.1702,
              longitude: s.longitude ?? s.lng ?? 72.8311,
            }))}
            radiusKm={maxDistance}
            selectedStore={
              selectedStore
                ? {
                    id: selectedStore.id,
                    name: selectedStore.name,
                    category: selectedStore.category,
                    address: selectedStore.address,
                    distance: selectedStore.distance,
                    walkMinutes: selectedStore.walkMinutes,
                    isOpen: selectedStore.isOpen,
                    phone: selectedStore.phone,
                    rating: selectedStore.rating,
                    lat: selectedStore.lat ?? 21.1702,
                    lng: selectedStore.lng ?? 72.8311,
                  }
                : null
            }
            onSelectStore={(st) => {
              if (st) {
                const found = stores.find((s) => s.id === st.id) || null;
                setSelectedStore(found);
              } else {
                setSelectedStore(null);
              }
            }}
            onOpenDetails={(st) => {
              const found = stores.find((s) => s.id === st.id);
              if (found) navigation.navigate('StoreDetails', { storeId: found.id, storeData: found });
            }}
            onChatStore={(st) => {
              navigation.navigate('Chat', { storeId: st.id, storeName: st.name, storePhone: st.phone });
            }}
            onSwitchToList={() => setViewMode('list')}
            showBottomList={true}
          />
        </ScrollView>
      ) : (
        <ScrollView
          style={[styles.storeList, { paddingHorizontal: horizontalPad }]}
          contentContainerStyle={{ paddingTop: 6, paddingBottom: 32, maxWidth: listMaxWidth, width: '100%', alignSelf: 'center' }}
          showsVerticalScrollIndicator={false}
        >
          {/* Image 1 Honey-Amber Nearest Counter Hero Card */}
          {nearestOpenStore ? (
            <TouchableOpacity
              style={styles.amberHeroCard}
              activeOpacity={0.9}
              onPress={() => navigation.navigate('StoreDetails', { storeId: nearestOpenStore.id, storeData: nearestOpenStore })}
            >
              <View style={styles.amberHeroTopRow}>
                <View style={styles.amberHeroPill}>
                  <Text style={styles.amberHeroPillText}>
                    {forcedView === 'deals' && liveDealStores.length > 0 ? 'TOP FLASH OFFER' : 'NEAREST OPEN COUNTER'}
                  </Text>
                </View>
                <View style={styles.amberArrowCircle}>
                  <ArrowUpRight size={15} color={THEME.amber} />
                </View>
              </View>

              <Text style={styles.amberHeroTitle} numberOfLines={1}>
                {nearestOpenStore.name}
              </Text>
              <Text style={styles.amberHeroSub} numberOfLines={1}>
                {nearestOpenStore.category} • {nearestOpenStore.distance} km ({nearestOpenStore.walkMinutes} min walk)
              </Text>

              <View style={styles.amberHeroFooter}>
                <View style={styles.amberStatusTag}>
                  <View style={[styles.statusDot, { backgroundColor: nearestOpenStore.isOpen ? THEME.emerald : THEME.crimson }]} />
                  <Text style={styles.amberStatusTagText}>
                    {nearestOpenStore.isOpen ? 'Ready for 10m pickup' : 'Closed now'}
                  </Text>
                </View>
                <Text style={styles.amberRatingText}>★ {nearestOpenStore.rating.toFixed(1)}</Text>
              </View>
            </TouchableOpacity>
          ) : null}

          {/* Image 1 Four Rounded Quick-Action Tiles */}
          <View style={styles.quickActionGrid}>
            <TouchableOpacity
              style={styles.quickTile}
              onPress={() => {
                if (navigation.getParent) {
                  setViewMode('radar');
                }
                try {
                  navigation.navigate('MapTab');
                } catch {
                  setViewMode('radar');
                }
              }}
            >
              <View style={styles.quickTileIconBox}>
                <Compass size={19} color={THEME.ink} />
              </View>
              <Text style={styles.quickTileLabel} numberOfLines={1}>Live Map</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.quickTile} onPress={() => setEnquiryModalVisible(true)}>
              <View style={[styles.quickTileIconBox, { backgroundColor: THEME.crimsonSoft }]}>
                <Zap size={19} color={THEME.crimson} />
              </View>
              <Text style={styles.quickTileLabel} numberOfLines={1}>Enquiry</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickTile}
              onPress={() => {
                try {
                  navigation.navigate('DealsTab');
                } catch {}
              }}
            >
              <View style={[styles.quickTileIconBox, { backgroundColor: THEME.amberSoft }]}>
                <Tag size={19} color={THEME.ink} />
              </View>
              <Text style={styles.quickTileLabel} numberOfLines={1}>Deals</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.quickTile}
              onPress={() => navigation.navigate('Settings')}
            >
              <View style={styles.quickTileIconBox}>
                <Settings size={19} color={THEME.ink} />
              </View>
              <Text style={styles.quickTileLabel} numberOfLines={1}>Prefs</Text>
            </TouchableOpacity>
          </View>

          {/* Distance Radius Selector */}
          <View style={styles.filterRowWrap}>
            <Text style={styles.filterSectionLabel}>RADIUS</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {[0.5, 1.0, 2.0, 5.0, 10.0].map((dist) => (
                <TouchableOpacity
                  key={dist}
                  onPress={() => setMaxDistance(dist)}
                  style={[styles.radiusPill, maxDistance === dist && styles.radiusPillActive]}
                >
                  <Text style={[styles.radiusPillText, maxDistance === dist && styles.radiusPillTextActive]}>
                    {dist} km
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Line 1: Daily Shops & Markets with Background Images & Icons */}
          <Text style={styles.catGroupLabel}>SHOPS & DAILY MARKETS</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
            {SHOP_CATEGORIES.map((cat) => {
              const IconComp = cat.Icon;
              const isSelected = selectedCategory === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  activeOpacity={0.86}
                  onPress={() => setSelectedCategory(cat.id)}
                  style={[
                    styles.catImageCard,
                    { backgroundColor: cat.tint },
                    isSelected && styles.catImageCardActive,
                  ]}
                >
                  <Image source={cat.image} style={styles.catImageBg} resizeMode="cover" />
                  <View
                    style={[
                      styles.catImageScrim,
                      isSelected && styles.catImageScrimActive,
                    ]}
                  />
                  <View style={styles.catImageTopRow}>
                    <View style={[styles.catIconBadge, isSelected && styles.catIconBadgeActive]}>
                      <IconComp size={13} color={isSelected ? THEME.crimson : '#ffffff'} />
                    </View>
                  </View>
                  <Text style={styles.catImageLabel} numberOfLines={2}>
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Line 2: Professional Shops & Service Providers (CA, Accountant, Advocate, Doctor, etc.) */}
          <View style={styles.catGroupHeadRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Briefcase size={11} color={THEME.crimson} />
              <Text style={styles.catGroupLabel}>PROFESSIONAL SHOPS & SERVICE PROVIDERS</Text>
            </View>
            {selectedCategory !== 'All' && (
              <TouchableOpacity onPress={() => setSelectedCategory('All')}>
                <Text style={styles.catClearLink}>Reset All</Text>
              </TouchableOpacity>
            )}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
            {PROFESSIONAL_CATEGORIES.map((cat) => {
              const IconComp = cat.Icon;
              const isSelected = selectedCategory === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  activeOpacity={0.86}
                  onPress={() => setSelectedCategory(cat.id)}
                  style={[
                    styles.catImageCard,
                    { backgroundColor: cat.tint },
                    isSelected && styles.catImageCardActive,
                  ]}
                >
                  <Image source={cat.image} style={styles.catImageBg} resizeMode="cover" />
                  <View
                    style={[
                      styles.catImageScrim,
                      isSelected && styles.catImageScrimActive,
                    ]}
                  />
                  <View style={styles.catImageTopRow}>
                    <View style={[styles.catIconBadge, isSelected && styles.catIconBadgeActive]}>
                      <IconComp size={13} color={isSelected ? THEME.crimson : '#ffffff'} />
                    </View>
                  </View>
                  <Text style={styles.catImageLabel} numberOfLines={2}>
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Section Heading */}
          <View style={styles.listHeaderRow}>
            <Text style={styles.listSectionTitle}>
              {forcedView === 'deals'
                ? liveDealStores.length > 0
                  ? `${liveDealStores.length} Active Flash Offers`
                  : 'Nearby Verified Counters'
                : `${filteredStores.length} Stores Nearby`}
            </Text>
            <View style={styles.liveSyncChip}>
              <View style={styles.liveDot} />
              <Text style={styles.liveSyncText}>Live GPS</Text>
            </View>
          </View>

          {forcedView === 'deals' && liveDealStores.length === 0 && filteredStores.length > 0 && (
            <View style={styles.dealsFallbackNote}>
              <Text style={styles.dealsFallbackText}>
                No flash coupon tags active right now — showing verified neighborhood counters.
              </Text>
            </View>
          )}

          {/* Stores Feed */}
          {syncingData && !loadingStores && <SyncTransactionBanner label="Syncing nearby stores & offers..." />}

          {loadingStores ? (
            <StoreListSkeleton count={3} />
          ) : filteredStores.length === 0 ? (
            <View style={styles.emptyStoreBox}>
              <Store size={40} color={THEME.mutedLight} />
              <Text style={styles.emptyStoreTitle}>No Dukans Found in {maxDistance} km</Text>
              <Text style={styles.emptyStoreSub}>
                Widen your radar distance or clear the category filter to discover local counters.
              </Text>
            </View>
          ) : (
            <View style={isTablet ? styles.storeGridWrap : undefined}>
              {filteredStores.map((store) => (
                <View key={store.id} style={[styles.storeCard, isTablet && styles.storeCardTablet]}>
                  {/* Clean Editorial Store Banner */}
                  <TouchableOpacity
                    activeOpacity={0.92}
                    onPress={() => navigation.navigate('StoreDetails', { storeId: store.id, storeData: store })}
                    style={[styles.cardHeader, { backgroundColor: store.bannerColor }]}
                  >
                    {store.banner_url ? (
                      <Image source={{ uri: store.banner_url }} style={styles.cardHeaderBannerImg} />
                    ) : null}
                    <View style={styles.cardHeaderOverlay} />

                    <View style={styles.cardHeaderLeft}>
                      {store.logo_url ? (
                        <Image source={{ uri: store.logo_url }} style={styles.cardStoreLogo} />
                      ) : (
                        <View style={styles.cardStoreLogoFallback}>
                          <Store color={THEME.ink} size={18} />
                        </View>
                      )}
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={[styles.cardTitle, { fontSize: scaleFont(16) }]} numberOfLines={1}>
                          {store.name}
                        </Text>
                        <Text style={styles.cardCategory} numberOfLines={1}>
                          {store.category}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.distanceBadge}>
                      <Text style={styles.distanceText}>{store.distance} km</Text>
                      <Text style={styles.walkTime}>{store.walkMinutes} min</Text>
                    </View>
                  </TouchableOpacity>

                  {/* Card Body */}
                  <View style={styles.cardBody}>
                    <View style={styles.statusPillRow}>
                      <View style={[styles.statusBadgeChip, !store.isOpen && styles.statusBadgeChipClosed]}>
                        <View style={[styles.statusDot, { backgroundColor: store.isOpen ? THEME.emerald : THEME.crimson }]} />
                        <Text style={[styles.storeStatusBadge, !store.isOpen && styles.storeStatusClosed]}>
                          {store.statusBadge}
                        </Text>
                      </View>
                      <View style={styles.ratingPill}>
                        <Text style={styles.ratingBadge}>★ {store.rating.toFixed(1)}</Text>
                      </View>
                    </View>

                    {store.activeDeal && (
                      <View style={styles.dealPill}>
                        <Sparkles size={13} color={THEME.crimson} />
                        <Text style={[styles.dealText, { flex: 1 }]} numberOfLines={1}>
                          {store.activeDeal}
                        </Text>
                      </View>
                    )}

                    <Text style={styles.addressLine} numberOfLines={1}>
                      {store.address || 'Local Market Area'}
                    </Text>

                    {/* Popular Products Strip */}
                    <View style={styles.showcaseBox}>
                      <Text style={styles.showcaseLabel}>FEATURED AT COUNTER</Text>
                      <View style={styles.showcaseChips}>
                        {store.showcaseProducts.map((p, idx) => (
                          <View key={idx} style={styles.productChip}>
                            {p.imageUrl || p.image_url ? (
                              <Image source={{ uri: p.imageUrl || p.image_url }} style={styles.productChipThumb} />
                            ) : null}
                            <Text style={styles.productChipName} numberOfLines={1}>
                              {p.name}
                            </Text>
                            {p.price > 0 && <Text style={styles.productChipPrice}>₹{p.price}</Text>}
                          </View>
                        ))}
                      </View>
                    </View>

                    {/* Editorial Action Row */}
                    <View style={styles.actionRow}>
                      <TouchableOpacity
                        style={styles.catalogBtn}
                        onPress={() => navigation.navigate('StoreDetails', { storeId: store.id, storeData: store })}
                      >
                        <ShoppingBag size={14} color={THEME.ink} />
                        <Text style={styles.catalogBtnText} numberOfLines={1}>
                          {isSmallPhone ? 'Catalog' : 'Browse Catalog'}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.chatActionBtn}
                        onPress={() => navigation.navigate('Chat', { storeId: store.id, storeName: store.name, storePhone: store.phone })}
                      >
                        <MessageCircle size={14} color={THEME.card} />
                        <Text style={styles.chatActionBtnText} numberOfLines={1}>
                          Live Chat
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.callActionBtn}
                        onPress={() => Linking.openURL(`tel:${store.phone}`)}
                      >
                        <Phone size={15} color={THEME.emerald} />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      )}

      {/* Store Catalog Quick Modal (preserved) */}
      <Modal visible={!!selectedStore} animationType="slide">
        {selectedStore && (
          <View style={[styles.modalSafe, { paddingTop: topInset + 6, paddingBottom: bottomInset }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalStoreName}>{selectedStore.name}</Text>
                <Text style={styles.modalCategory}>{selectedStore.category}</Text>
              </View>
              <TouchableOpacity onPress={() => setSelectedStore(null)} style={styles.closeModalBtn}>
                <X size={20} color={THEME.ink} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={styles.modalBannerCard}>
                <Text style={styles.modalAddress}>{selectedStore.address}</Text>
                <Text style={styles.modalDist}>
                  Distance: {selectedStore.distance} km • {selectedStore.walkMinutes} min walk
                </Text>
                <View style={styles.modalContactRow}>
                  <TouchableOpacity
                    style={styles.modalCallBtn}
                    onPress={() => Linking.openURL(`tel:${selectedStore.phone}`)}
                  >
                    <Phone size={14} color="#ffffff" />
                    <Text style={styles.modalBtnText}>Call Dukan</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.modalChatBtn}
                    onPress={() => {
                      const st = selectedStore;
                      setSelectedStore(null);
                      if (st?.id) {
                        navigation.navigate('Chat', { storeId: st.id, storeName: st.name });
                      }
                    }}
                  >
                    <MessageCircle size={14} color="#ffffff" />
                    <Text style={styles.modalBtnText}>Live Socket Chat</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <Text style={styles.catalogSectionTitle}>IN-STORE CATALOG & SERVICES</Text>

              {selectedStore.catalog.map((item, idx) => (
                <View key={idx} style={styles.catalogItemCard}>
                  <View style={{ flex: 1 }}>
                    <View style={styles.catalogBadgeRow}>
                      <Text style={styles.catalogTypeBadge}>{item.type === 'service' ? 'SERVICE' : 'PRODUCT'}</Text>
                      {item.stockStatus && <Text style={styles.catalogStockBadge}>{item.stockStatus}</Text>}
                    </View>
                    <Text style={styles.catalogItemTitle}>{item.name}</Text>
                    {!!item.desc && <Text style={styles.catalogItemDesc}>{item.desc}</Text>}
                    <View style={styles.priceRow}>
                      <Text style={styles.catalogItemPrice}>₹{item.price}</Text>
                      {item.mrp && item.mrp > item.price && <Text style={styles.catalogItemMrp}>₹{item.mrp}</Text>}
                      {item.unit && <Text style={styles.catalogItemUnit}>/ {item.unit}</Text>}
                    </View>
                  </View>

                  <TouchableOpacity
                    style={styles.orderEnquireBtn}
                    onPress={() => {
                      const st = selectedStore;
                      setSelectedStore(null);
                      if (st?.id) {
                        navigation.navigate('Chat', {
                          storeId: st.id,
                          storeName: st.name,
                          initialMsg: `Hi, I am interested in ordering: "${item.name}" (₹${item.price}). Is it ready?`,
                        });
                      }
                    }}
                  >
                    <Text style={styles.orderEnquireText}>Enquire</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          </View>
        )}
      </Modal>

      {/* Reverse Enquiry Modal */}
      <Modal visible={enquiryModalVisible} transparent animationType="fade">
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
          <View style={[styles.enquiryCardModal, { maxWidth: modalMaxWidth }]}>
            <View style={styles.enquiryModalHeader}>
              <View style={styles.enquiryModalIcon}>
                <Zap size={18} color={THEME.amber} />
              </View>
              <Text style={styles.enquiryModalTitle}>Radar Reverse Enquiry</Text>
              <TouchableOpacity onPress={() => setEnquiryModalVisible(false)}>
                <X size={20} color={THEME.muted} />
              </TouchableOpacity>
            </View>

            <Text style={styles.enquiryModalSub}>
              Tell local shops what item or service you need. Counters within {maxDistance} km receive your request live.
            </Text>

            <TextInput
              style={styles.enquiryInput}
              placeholder="E.g. Need 5L Mustard Oil or urgent pharmacy item..."
              placeholderTextColor={THEME.mutedLight}
              multiline
              numberOfLines={4}
              value={enquiryText}
              onChangeText={setEnquiryText}
            />

            <TouchableOpacity style={styles.broadcastBtn} onPress={handleBroadcastEnquiry}>
              <Radar size={17} color="#ffffff" />
              <Text style={styles.broadcastBtnText}>Broadcast to Nearby Shops</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Fallback Quick Chat Modal */}
      <Modal visible={!!chatStore} animationType="slide">
        {chatStore && (
          <View style={[styles.modalSafe, { paddingTop: topInset + 6, paddingBottom: bottomInset }]}>
            <View style={styles.chatHeader}>
              <View style={styles.chatHeaderInfo}>
                <View style={styles.chatAvatar}>
                  <Store size={18} color={THEME.amber} />
                </View>
                <View>
                  <Text style={styles.chatTitle}>{chatStore.name}</Text>
                  <Text style={styles.chatOnlineText}>Connected via Socket.io Live Desk</Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => setChatStore(null)}>
                <X size={22} color={THEME.ink} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.chatBody}>
              {chatMessages.map((msg, i) => (
                <View
                  key={i}
                  style={[styles.chatBubble, msg.sender === 'user' ? styles.chatBubbleUser : styles.chatBubbleStore]}
                >
                  <Text style={[styles.chatBubbleText, msg.sender === 'user' ? styles.chatTextUser : styles.chatTextStore]}>
                    {msg.text}
                  </Text>
                  <Text style={styles.chatTime}>{msg.time}</Text>
                </View>
              ))}
            </ScrollView>

            <View style={styles.chatQuickChips}>
              <TouchableOpacity style={styles.quickPrompt} onPress={() => setChatInput('Is this available right now for pickup?')}>
                <Text style={styles.quickPromptText}>Ready for pickup?</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.quickPrompt} onPress={() => setChatInput('Can you do local delivery?')}>
                <Text style={styles.quickPromptText}>Delivery available?</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.chatInputRow}>
              <TextInput
                style={styles.chatInput}
                placeholder="Type your message..."
                placeholderTextColor={THEME.mutedLight}
                value={chatInput}
                onChangeText={setChatInput}
              />
              <TouchableOpacity style={styles.sendBtn} onPress={handleSendMessage}>
                <Send size={17} color="#ffffff" />
              </TouchableOpacity>
            </View>
          </View>
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
  header: {
    backgroundColor: THEME.card,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
    marginRight: 8,
  },
  logoBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: THEME.amber,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  brandTitle: {
    fontFamily: THEME.displayFont,
    fontWeight: '700',
    color: THEME.ink,
    letterSpacing: -0.3,
  },
  amberBadge: {
    backgroundColor: THEME.surfaceAlt,
    borderWidth: 1,
    borderColor: THEME.border,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 99,
  },
  amberBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: THEME.crimson,
    letterSpacing: 0.4,
  },
  locationInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  locationInlineText: {
    fontSize: 12,
    color: THEME.muted,
    fontWeight: '500',
    flex: 1,
  },
  userActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: THEME.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: THEME.border,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.bg,
    borderRadius: RADIUS.md,
    paddingHorizontal: 13,
    paddingVertical: Platform.OS === 'ios' ? 10 : 8,
    borderWidth: 1,
    borderColor: THEME.border,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: THEME.ink,
    paddingVertical: 0,
  },
  incomingAlertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.ink,
    marginTop: 10,
    borderRadius: RADIUS.lg,
    padding: 12,
    gap: 10,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  incomingAlertIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: THEME.amber,
    alignItems: 'center',
    justifyContent: 'center',
  },
  incomingAlertTitle: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  incomingAlertBody: {
    color: '#D6D3CD',
    fontSize: 11.5,
    marginTop: 2,
  },
  amberHeroCard: {
    backgroundColor: THEME.amber,
    borderRadius: RADIUS.xl,
    padding: 18,
    marginTop: 8,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E5B42F',
    shadowColor: '#1A1918',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  amberHeroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  amberHeroPill: {
    backgroundColor: 'rgba(26,25,24,0.1)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
  },
  amberHeroPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: THEME.ink,
    letterSpacing: 0.6,
  },
  amberArrowCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: THEME.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amberHeroTitle: {
    fontFamily: THEME.displayFont,
    fontSize: 22,
    fontWeight: '700',
    color: THEME.ink,
  },
  amberHeroSub: {
    fontSize: 13,
    color: '#3F3A28',
    fontWeight: '600',
    marginTop: 4,
  },
  amberHeroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  amberStatusTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: THEME.card,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  amberStatusTagText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: THEME.ink,
  },
  amberRatingText: {
    fontSize: 13,
    fontWeight: '800',
    color: THEME.ink,
  },
  quickActionGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  quickTile: {
    flex: 1,
    backgroundColor: THEME.card,
    borderRadius: RADIUS.lg,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: THEME.border,
  },
  quickTileIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: THEME.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  quickTileLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: THEME.ink,
  },
  filterRowWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  filterSectionLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    color: THEME.muted,
    letterSpacing: 0.7,
  },
  radiusPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
    backgroundColor: THEME.card,
    borderWidth: 1,
    borderColor: THEME.border,
    marginRight: 7,
  },
  radiusPillActive: {
    backgroundColor: THEME.ink,
    borderColor: THEME.ink,
  },
  radiusPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: THEME.muted,
  },
  radiusPillTextActive: {
    color: '#ffffff',
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 99,
    backgroundColor: THEME.surfaceAlt,
    marginRight: 8,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  categoryChipActive: {
    backgroundColor: THEME.crimson,
    borderColor: THEME.crimson,
  },
  categoryChipText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: THEME.inkSoft,
  },
  categoryChipTextActive: {
    color: '#ffffff',
  },
  catGroupHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
    marginTop: 2,
  },
  catGroupLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    color: THEME.muted,
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  catClearLink: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.crimson,
  },
  catImageCard: {
    width: 118,
    height: 68,
    borderRadius: 14,
    marginRight: 9,
    overflow: 'hidden',
    padding: 8,
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderColor: 'rgba(15, 23, 42, 0.14)',
  },
  catImageCardActive: {
    borderColor: THEME.crimson,
    borderWidth: 2,
  },
  catImageBg: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  catImageScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.54)',
  },
  catImageScrimActive: {
    backgroundColor: 'rgba(139, 30, 36, 0.72)',
  },
  catImageTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  catIconBadge: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  catIconBadgeActive: {
    backgroundColor: '#ffffff',
  },
  catImageLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#ffffff',
    lineHeight: 14,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  storeList: {
    flex: 1,
  },
  listHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  listSectionTitle: {
    fontFamily: THEME.displayFont,
    fontSize: 19,
    fontWeight: '700',
    color: THEME.ink,
  },
  liveSyncChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: THEME.emeraldSoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 99,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: THEME.emerald,
  },
  liveSyncText: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.emerald,
  },
  dealsFallbackNote: {
    backgroundColor: THEME.amberSoft,
    padding: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: '#EAD07A',
    marginBottom: 12,
  },
  dealsFallbackText: {
    fontSize: 12,
    color: THEME.ink,
    fontWeight: '600',
  },
  emptyStoreBox: {
    backgroundColor: THEME.card,
    borderRadius: RADIUS.xl,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: THEME.border,
  },
  emptyStoreTitle: {
    fontFamily: THEME.displayFont,
    fontSize: 17,
    fontWeight: '700',
    color: THEME.ink,
    marginTop: 10,
  },
  emptyStoreSub: {
    fontSize: 13,
    color: THEME.muted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  storeGridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  storeCard: {
    backgroundColor: THEME.card,
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: THEME.border,
    marginBottom: 16,
    shadowColor: '#1A1918',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  storeCardTablet: {
    width: '48.5%',
  },
  cardHeader: {
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'relative',
    minHeight: 74,
  },
  cardHeaderBannerImg: {
    ...StyleSheet.absoluteFillObject,
    resizeMode: 'cover',
  },
  cardHeaderOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(26, 25, 24, 0.56)',
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
    marginRight: 8,
    zIndex: 2,
  },
  cardStoreLogo: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  cardStoreLogoFallback: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: THEME.amber,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontFamily: THEME.displayFont,
    fontWeight: '700',
    color: '#ffffff',
  },
  cardCategory: {
    fontSize: 12,
    color: '#EDEAE3',
    marginTop: 2,
  },
  distanceBadge: {
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    zIndex: 2,
  },
  distanceText: {
    fontSize: 12,
    fontWeight: '800',
    color: THEME.ink,
  },
  walkTime: {
    fontSize: 10,
    color: THEME.muted,
    fontWeight: '600',
  },
  cardBody: {
    padding: 14,
  },
  statusPillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  statusBadgeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: THEME.emeraldSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
  },
  statusBadgeChipClosed: {
    backgroundColor: THEME.crimsonSoft,
  },
  storeStatusBadge: {
    fontSize: 10.5,
    fontWeight: '800',
    color: THEME.emerald,
    letterSpacing: 0.4,
  },
  storeStatusClosed: {
    color: THEME.crimson,
  },
  ratingPill: {
    backgroundColor: THEME.amberSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
  },
  ratingBadge: {
    fontSize: 12,
    fontWeight: '800',
    color: THEME.ink,
  },
  dealPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: THEME.crimsonSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
    marginBottom: 8,
  },
  dealText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.crimson,
  },
  addressLine: {
    fontSize: 12.5,
    color: THEME.muted,
    marginBottom: 10,
  },
  showcaseBox: {
    backgroundColor: THEME.bg,
    borderRadius: RADIUS.md,
    padding: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  showcaseLabel: {
    fontSize: 9.5,
    fontWeight: '800',
    color: THEME.muted,
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  showcaseChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  productChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: THEME.card,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: THEME.border,
    maxWidth: '48%',
  },
  productChipThumb: {
    width: 20,
    height: 20,
    borderRadius: 5,
  },
  productChipName: {
    fontSize: 11.5,
    fontWeight: '600',
    color: THEME.ink,
    flexShrink: 1,
  },
  productChipPrice: {
    fontSize: 11.5,
    fontWeight: '800',
    color: THEME.crimson,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  catalogBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: THEME.surfaceAlt,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: RADIUS.md,
    paddingVertical: 10,
    paddingHorizontal: 10,
  },
  catalogBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: THEME.ink,
  },
  chatActionBtn: {
    flex: 0.9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: THEME.ink,
    borderRadius: RADIUS.md,
    paddingVertical: 10,
    paddingHorizontal: 10,
  },
  chatActionBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#ffffff',
  },
  callActionBtn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    backgroundColor: THEME.emeraldSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSafe: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: THEME.card,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
  },
  modalStoreName: {
    fontFamily: THEME.displayFont,
    fontSize: 20,
    fontWeight: '700',
    color: THEME.ink,
  },
  modalCategory: {
    fontSize: 12.5,
    color: THEME.muted,
    marginTop: 2,
  },
  closeModalBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: THEME.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    padding: 16,
  },
  modalBannerCard: {
    backgroundColor: THEME.card,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: THEME.border,
    marginBottom: 16,
  },
  modalAddress: {
    fontSize: 13.5,
    fontWeight: '600',
    color: THEME.ink,
  },
  modalDist: {
    fontSize: 12,
    color: THEME.muted,
    marginTop: 4,
  },
  modalContactRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  modalCallBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: THEME.emerald,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
  },
  modalChatBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: THEME.crimson,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
  },
  modalBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 12.5,
  },
  catalogSectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: THEME.muted,
    letterSpacing: 0.7,
    marginBottom: 10,
  },
  catalogItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.card,
    padding: 14,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: THEME.border,
    marginBottom: 10,
    gap: 10,
  },
  catalogBadgeRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 4,
  },
  catalogTypeBadge: {
    fontSize: 10,
    fontWeight: '800',
    color: THEME.ink,
    backgroundColor: THEME.amberSoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  catalogStockBadge: {
    fontSize: 10,
    fontWeight: '700',
    color: THEME.emerald,
  },
  catalogItemTitle: {
    fontFamily: THEME.displayFont,
    fontSize: 16,
    fontWeight: '700',
    color: THEME.ink,
  },
  catalogItemDesc: {
    fontSize: 12,
    color: THEME.muted,
    marginTop: 2,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 5,
  },
  catalogItemPrice: {
    fontSize: 15,
    fontWeight: '800',
    color: THEME.crimson,
  },
  catalogItemMrp: {
    fontSize: 12,
    color: THEME.mutedLight,
    textDecorationLine: 'line-through',
  },
  catalogItemUnit: {
    fontSize: 11.5,
    color: THEME.muted,
  },
  orderEnquireBtn: {
    backgroundColor: THEME.crimson,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
  },
  orderEnquireText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(26,25,24,0.52)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  enquiryCardModal: {
    width: '100%',
    backgroundColor: THEME.card,
    borderRadius: RADIUS.xl,
    padding: 20,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  enquiryModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  enquiryModalIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: THEME.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  enquiryModalTitle: {
    fontFamily: THEME.displayFont,
    fontSize: 19,
    fontWeight: '700',
    color: THEME.ink,
    flex: 1,
  },
  enquiryModalSub: {
    fontSize: 13,
    color: THEME.muted,
    lineHeight: 19,
    marginBottom: 14,
  },
  enquiryInput: {
    backgroundColor: THEME.bg,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: THEME.border,
    padding: 12,
    minHeight: 96,
    textAlignVertical: 'top',
    fontSize: 14,
    color: THEME.ink,
    marginBottom: 14,
  },
  broadcastBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: THEME.crimson,
    borderRadius: RADIUS.md,
    paddingVertical: 13,
  },
  broadcastBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    backgroundColor: THEME.card,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
  },
  chatHeaderInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  chatAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: THEME.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatTitle: {
    fontFamily: THEME.displayFont,
    fontSize: 16,
    fontWeight: '700',
    color: THEME.ink,
  },
  chatOnlineText: {
    fontSize: 11,
    color: THEME.emerald,
    fontWeight: '600',
  },
  chatBody: {
    flex: 1,
    padding: 14,
  },
  chatBubble: {
    padding: 12,
    borderRadius: RADIUS.lg,
    marginBottom: 10,
    maxWidth: '82%',
  },
  chatBubbleUser: {
    backgroundColor: THEME.ink,
    alignSelf: 'flex-end',
  },
  chatBubbleStore: {
    backgroundColor: THEME.card,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: THEME.border,
  },
  chatBubbleText: {
    fontSize: 13.5,
  },
  chatTextUser: {
    color: '#ffffff',
  },
  chatTextStore: {
    color: THEME.ink,
  },
  chatTime: {
    fontSize: 10,
    color: THEME.mutedLight,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  chatQuickChips: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  quickPrompt: {
    backgroundColor: THEME.surfaceAlt,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  quickPromptText: {
    fontSize: 12,
    color: THEME.ink,
    fontWeight: '600',
  },
  chatInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: THEME.card,
    borderTopWidth: 1,
    borderTopColor: THEME.border,
    gap: 8,
  },
  chatInput: {
    flex: 1,
    backgroundColor: THEME.bg,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: THEME.border,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: THEME.ink,
    fontSize: 14,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.md,
    backgroundColor: THEME.crimson,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
