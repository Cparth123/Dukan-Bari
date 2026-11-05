import React, { useState, useEffect, useRef } from 'react';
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
  Animated,
  Dimensions,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import {
  Store,
  MapPin,
  Search,
  Radar,
  Phone,
  MessageCircle,
  Clock,
  Sparkles,
  ShoppingBag,
  Sliders,
  CheckCircle2,
  X,
  ChevronRight,
  Send,
  Zap,
} from 'lucide-react-native';
import { sendChatMessage } from '../lib/socket';
import { supabase } from '../lib/supabase';

const { width } = Dimensions.get('window');

interface ShowcaseProduct {
  name: string;
  price: number;
  weight?: string;
}

interface CatalogItem {
  name: string;
  price: number;
  mrp?: number;
  unit?: string;
  type: 'product' | 'service';
  desc: string;
  stockStatus?: string;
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
  showcaseProducts: ShowcaseProduct[];
  catalog: CatalogItem[];
}

const INITIAL_STORES: StoreItem[] = [
  {
    id: 'store-1',
    name: 'Gupta Kirana & General Store',
    category: 'Grocery & Kirana',
    badgeTitle: 'Verified Dukandar',
    address: 'Shop 4, Main Market, Sector 5',
    distance: 0.4,
    walkMinutes: 4,
    isOpen: true,
    statusBadge: '🟢 LIVE OPEN (Counter Ready)',
    activeDeal: 'FLAT 15% OFF on Dairy & Spices',
    phone: '+919876543210',
    rating: 4.8,
    bannerColor: '#2874f0',
    showcaseProducts: [
      { name: 'Fortune Sunflower Oil 1L', price: 145, weight: '1 Litre' },
      { name: 'Aashirvaad Atta 5kg', price: 230, weight: '5 kg' },
      { name: 'Amul Butter 100g', price: 58, weight: '100g' },
    ],
    catalog: [
      { name: 'Fortune Sunflower Oil 1L', price: 145, mrp: 170, unit: '1L', type: 'product', desc: 'Refined sunflower cooking oil', stockStatus: 'In Stock' },
      { name: 'Aashirvaad Shudh Chakki Atta', price: 230, mrp: 260, unit: '5kg', type: 'product', desc: '100% whole wheat flour', stockStatus: 'In Stock' },
      { name: 'Tata Salt Vaccum Evaporated', price: 28, mrp: 30, unit: '1kg', type: 'product', desc: 'Iodized household salt', stockStatus: 'In Stock' },
      { name: 'Amul Butter 100g', price: 58, mrp: 60, unit: '100g', type: 'product', desc: 'Pasteurized salted butter', stockStatus: 'In Stock' },
    ],
  },
  {
    id: 'store-2',
    name: 'Sharma Ji Panipuri & Chaat Lari',
    category: 'Panipuri & Chaat Lari',
    badgeTitle: 'Famous Local Lari',
    address: 'Corner Stall, Opp Metro Pillar 42',
    distance: 0.2,
    walkMinutes: 2,
    isOpen: true,
    statusBadge: '🟢 SERVING FRESH (10 Pcs ₹30)',
    activeDeal: 'Buy 2 Plate Sevpuri get Extra Sukha Puri',
    phone: '+919811223344',
    rating: 4.9,
    bannerColor: '#fb641b',
    showcaseProducts: [
      { name: 'Pudina Hing Golgappa (6 pcs)', price: 30 },
      { name: 'Special Dahi Batata Puri', price: 60 },
      { name: 'Crispy Bhel Puri', price: 40 },
    ],
    catalog: [
      { name: 'Special Hing Golgappa Plate', price: 30, unit: '6 pcs', type: 'product', desc: 'Mineral water, spicy pudina chutney & aloo chana filling', stockStatus: 'Live Counter' },
      { name: 'Dahi Papdi Chaat', price: 70, unit: '1 Plate', type: 'product', desc: 'Sweet curd, pomegranate & sev topping', stockStatus: 'Live Counter' },
      { name: 'Party Pack Golgappa (50 pcs)', price: 220, unit: 'Pack of 50', type: 'product', desc: 'Includes mint water & boondi for home parties', stockStatus: 'In Stock' },
    ],
  },
  {
    id: 'store-3',
    name: 'Advocate Verma & Legal Associates',
    category: 'Advocate & Legal Services',
    badgeTitle: 'High Court Advocate',
    address: 'Chamber 204, Lawyers Complex',
    distance: 1.1,
    walkMinutes: 12,
    isOpen: true,
    statusBadge: '🟢 CONSULTATION LIVE',
    phone: '+919988776655',
    rating: 4.9,
    bannerColor: '#1e293b',
    showcaseProducts: [
      { name: 'Property Title Verification', price: 1500 },
      { name: 'Affidavit & Stamp Notary', price: 300 },
    ],
    catalog: [
      { name: 'Property Verification & Registry Check', price: 1500, unit: 'Per Property', type: 'service', desc: '30-year encumbrance search & legal clearance report', stockStatus: 'Available' },
      { name: 'Instant Rent Agreement Drafting', price: 600, unit: 'Draft', type: 'service', desc: 'E-stamped notarized rental deed', stockStatus: 'Available' },
      { name: 'Cyber Fraud & Consumer Complaint Filing', price: 2000, unit: 'Case', type: 'service', desc: 'Legal petition drafting & representation', stockStatus: 'Available' },
    ],
  },
  {
    id: 'store-4',
    name: 'Royal Hair Cut & Men Saloon',
    category: 'Hair Saloon & Grooming',
    badgeTitle: 'AC Saloon',
    address: 'Shop 12, Shopping Complex',
    distance: 0.6,
    walkMinutes: 6,
    isOpen: true,
    statusBadge: '🟢 NO QUEUE (2 Chairs Free)',
    activeDeal: 'Haircut + Beard Styling Combo @ ₹180',
    phone: '+919777665544',
    rating: 4.7,
    bannerColor: '#0284c7',
    showcaseProducts: [
      { name: 'Fade Cut & Styling', price: 100 },
      { name: 'Beard Trim & Hot Towel', price: 80 },
    ],
    catalog: [
      { name: 'Signature Haircut & Wash', price: 100, unit: 'Session', type: 'service', desc: 'Modern styling with hair wash', stockStatus: 'No Wait' },
      { name: 'Beard Trimming & Shaping', price: 80, unit: 'Session', type: 'service', desc: 'Razor sharp line-up with herbal cream', stockStatus: 'No Wait' },
      { name: 'Face D-Tan & Massage', price: 250, unit: '30 mins', type: 'service', desc: 'Instant glow tan removal pack', stockStatus: 'Available' },
    ],
  },
  {
    id: 'store-5',
    name: 'Sanjeevani 24x7 Chemist & Medical',
    category: 'Pharmacy & Medical',
    badgeTitle: 'Licensed Chemist',
    address: 'Near Civil Hospital Gate',
    distance: 0.8,
    walkMinutes: 8,
    isOpen: true,
    statusBadge: '🟢 24X7 OPEN (Delivery in 10m)',
    activeDeal: 'FLAT 18% OFF on Generic Medicines',
    phone: '+919666554433',
    rating: 4.9,
    bannerColor: '#16a34a',
    showcaseProducts: [
      { name: 'First Aid Emergency Kit', price: 250 },
      { name: 'Omron BP Monitor', price: 1850 },
    ],
    catalog: [
      { name: 'First Aid Emergency Travel Kit', price: 250, mrp: 300, unit: 'Box', type: 'product', desc: 'Bandages, antiseptic lotion, burn cream & cotton', stockStatus: 'In Stock' },
      { name: 'Pulse Oximeter Digital', price: 499, mrp: 799, unit: 'Piece', type: 'product', desc: 'Instant SpO2 & pulse rate display', stockStatus: 'In Stock' },
    ],
  },
];

const CATEGORIES = [
  'All',
  'Grocery & Kirana',
  'Panipuri & Chaat Lari',
  'Hair Saloon & Grooming',
  'Advocate & Legal Services',
  'Pharmacy & Medical',
  'Pan Masala & Paan Parlour',
  'Mochi & Shoe Repair',
  'Chai Kitli & Nasta Point',
];

export default function HomeScreen({ navigation }: any) {
  const { user, signOut } = useAuth();
  const [stores, setStores] = useState<StoreItem[]>(INITIAL_STORES);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [maxDistance, setMaxDistance] = useState(5.0);
  const [viewMode, setViewMode] = useState<'list' | 'radar'>('list');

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

  useEffect(() => {
    Animated.loop(
      Animated.timing(radarAnim, {
        toValue: 1,
        duration: 3500,
        useNativeDriver: true,
      })
    ).start();

    // Fetch live stores and products from Supabase
    async function loadStores() {
      try {
        const { data: dbStores, error } = await supabase
          .from('stores')
          .select('*, products(*)')
          .order('created_at', { ascending: false });

        if (dbStores && dbStores.length > 0) {
          const mapped: StoreItem[] = dbStores.map((s: any, idx: number) => {
            const prods = (s.products || []).map((p: any) => ({
              name: p.name,
              price: Number(p.price) || 0,
              mrp: p.discount_price ? Number(p.price) + Number(p.discount_price) : undefined,
              unit: '1 Unit',
              type: s.business_offering_type === 'service_providing' ? 'service' : 'product',
              desc: p.description || '',
              stockStatus: p.is_in_stock ? 'In Stock' : 'Out of Stock'
            }));

            const showcase = prods.slice(0, 3).map((p: any) => ({
              name: p.name,
              price: p.price,
              weight: p.unit
            }));

            return {
              id: s.id,
              name: s.store_name,
              category: s.category || 'Grocery & Kirana',
              badgeTitle: s.category || 'Verified Dukandar',
              address: `${s.address_line || ''}${s.city ? ', ' + s.city : ''}`,
              distance: parseFloat((0.3 + (idx * 0.25)).toFixed(1)),
              walkMinutes: Math.round(3 + (idx * 2)),
              isOpen: s.is_live_open ?? true,
              statusBadge: s.is_live_open ? '🟢 LIVE OPEN (Counter Ready)' : '🔴 Store Closed',
              activeDeal: 'Verified Local Store',
              phone: s.phone_contact || '+919876543210',
              rating: Number(s.rating) || 4.8,
              bannerColor: idx % 3 === 0 ? '#2874f0' : idx % 3 === 1 ? '#fb641b' : '#1e293b',
              showcaseProducts: showcase.length > 0 ? showcase : [
                { name: 'Counter Order & Pickup', price: 0 }
              ],
              catalog: prods.length > 0 ? prods : [
                { name: 'Counter Order & Pickup', price: 0, unit: 'Service', type: 'service' as const, desc: 'Direct counter service', stockStatus: 'Available' }
              ]
            };
          });

          setStores(mapped);
        }
      } catch (e) {
        console.warn('Failed to load live stores from Supabase:', e);
      }
    }

    loadStores();

    const channel = supabase
      .channel('public:stores')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stores' }, () => {
        loadStores();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const spin = radarAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const filteredStores = stores.filter((s) => {
    const matchesCategory = selectedCategory === 'All' || s.category === selectedCategory;
    const matchesDistance = s.distance <= maxDistance;
    const matchesSearch =
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.showcaseProducts.some((p) => p.name.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesDistance && matchesSearch;
  });

  const handleBroadcastEnquiry = () => {
    if (!enquiryText.trim()) return;
    Alert.alert(
      '📡 Radar Broadcast Sent!',
      `Your request "${enquiryText}" was beamed to 5 live Dukandars within ${maxDistance} km. You will receive quotes directly in your Chat tab.`
    );
    setEnquiryText('');
    setEnquiryModalVisible(false);
  };

  const handleSendMessage = () => {
    if (!chatInput.trim() || !chatStore) return;
    const userMsg = chatInput.trim();
    setChatMessages((prev) => [
      ...prev,
      { sender: 'user', text: userMsg, time: 'Now' },
    ]);
    setChatInput('');

    // Emit via Socket.io
    sendChatMessage({
      conversationId: `conv-${chatStore.id}`,
      content: userMsg,
      messageType: 'text',
    });

    // Auto dukandar response simulation
    setTimeout(() => {
      setChatMessages((prev) => [
        ...prev,
        {
          sender: 'store',
          text: `Haanji bilkul available hai! Ready pack karke rakh rahe hain. Aap counter se le lijiye ya delivery kar dein?`,
          time: 'Just now',
        },
      ]);
    }, 1200);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* 1. Flipkart-style Header */}
      <View style={styles.header}>
        <View style={styles.topRow}>
          <View style={styles.brandContainer}>
            <View style={styles.logoBadge}>
              <Store color="#2874f0" size={18} />
            </View>
            <View>
              <View style={styles.brandTitleRow}>
                <Text style={styles.brandTitle}>Dukan Bari</Text>
                <View style={styles.plusPill}>
                  <Text style={styles.plusText}>Plus</Text>
                </View>
              </View>
              <Text style={styles.brandSub}>Local Dukans • 10 Min Pickup</Text>
            </View>
          </View>

          <View style={styles.userActions}>
            <TouchableOpacity
              style={styles.radarToggleBtn}
              onPress={() => setViewMode(viewMode === 'list' ? 'radar' : 'list')}
            >
              <Radar size={16} color="#ffe500" />
              <Text style={styles.radarToggleText}>
                {viewMode === 'list' ? 'Radar Map' : 'List View'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.signOutBtn} onPress={signOut}>
              <Text style={styles.signOutText}>Exit</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Location GPS Pill */}
        <View style={styles.locationPill}>
          <MapPin size={14} color="#ffe500" />
          <Text style={styles.locationText} numberOfLines={1}>
            Live GPS: Sector 5, Market Area (Radar Range: {maxDistance} km)
          </Text>
        </View>

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <Search size={18} color="#64748b" />
          <TextInput
            placeholder="Search Golgappe, Atta, Notary, Haircut, Chemist..."
            placeholderTextColor="#94a3b8"
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <X size={16} color="#94a3b8" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* 2. Quick Action Bar */}
      <View style={styles.quickBar}>
        <TouchableOpacity
          style={styles.reverseEnquiryCard}
          onPress={() => setEnquiryModalVisible(true)}
        >
          <View style={styles.enquiryIconBg}>
            <Zap size={18} color="#ffffff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.enquiryTitle}>📡 1-Tap Reverse Enquiry</Text>
            <Text style={styles.enquiryDesc}>
              Can't find an item? Broadcast to all nearby shops for instant price quote
            </Text>
          </View>
          <ChevronRight size={18} color="#2874f0" />
        </TouchableOpacity>
      </View>

      {/* 3. Distance Radius Selector */}
      <View style={styles.radiusContainer}>
        <Text style={styles.radiusLabel}>Radar Distance:</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {[0.5, 1.0, 2.0, 5.0, 10.0].map((dist) => (
            <TouchableOpacity
              key={dist}
              onPress={() => setMaxDistance(dist)}
              style={[
                styles.radiusPill,
                maxDistance === dist && styles.radiusPillActive,
              ]}
            >
              <Text
                style={[
                  styles.radiusPillText,
                  maxDistance === dist && styles.radiusPillTextActive,
                ]}
              >
                Within {dist} km
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* 4. Category Filter Chips */}
      <View style={styles.categoryContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat}
              onPress={() => setSelectedCategory(cat)}
              style={[
                styles.categoryChip,
                selectedCategory === cat && styles.categoryChipActive,
              ]}
            >
              <Text
                style={[
                  styles.categoryChipText,
                  selectedCategory === cat && styles.categoryChipTextActive,
                ]}
              >
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* 5. Main Content: Radar Map View OR List View */}
      {viewMode === 'radar' ? (
        <View style={styles.radarScreenContainer}>
          <View style={styles.radarCircleWrapper}>
            <View style={styles.radarRing3} />
            <View style={styles.radarRing2} />
            <View style={styles.radarRing1} />

            <Animated.View
              style={[
                styles.radarSweepLine,
                {
                  transform: [{ rotate: spin }],
                },
              ]}
            />

            {/* Center User Dot */}
            <View style={styles.userCenterDot}>
              <View style={styles.userPulse} />
              <MapPin size={16} color="#ffffff" />
            </View>

            {/* Store Radar Blips */}
            {filteredStores.map((st, i) => {
              const angles = [45, 120, 210, 300, 160];
              const angle = (angles[i % angles.length] * Math.PI) / 180;
              const r = Math.min(st.distance * 35 + 40, 130);
              const blipX = Math.cos(angle) * r;
              const blipY = Math.sin(angle) * r;

              return (
                <TouchableOpacity
                  key={st.id}
                  style={[
                    styles.radarBlip,
                    {
                      transform: [
                        { translateX: blipX },
                        { translateY: blipY },
                      ],
                    },
                  ]}
                  onPress={() => setSelectedStore(st)}
                >
                  <View style={styles.blipIcon}>
                    <Store size={12} color="#ffffff" />
                  </View>
                  <Text style={styles.blipText} numberOfLines={1}>
                    {st.name.split(' ')[0]} ({st.distance}km)
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.radarFooterNote}>
            Scanning {filteredStores.length} open shops in live GPS range ({maxDistance} km). Tap any pin to open catalog.
          </Text>
        </View>
      ) : (
        <ScrollView
          style={styles.storeList}
          contentContainerStyle={{ paddingBottom: 80 }}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.listHeaderRow}>
            <Text style={styles.listSectionTitle}>
              {filteredStores.length} Dukans Active Around You
            </Text>
            <Text style={styles.listLiveIndicator}>🟢 Live GPS Sync</Text>
          </View>

          {filteredStores.map((store) => (
            <View key={store.id} style={styles.storeCard}>
              {/* Card Banner Header */}
              <View style={[styles.cardHeader, { backgroundColor: store.bannerColor }]}>
                <View style={styles.cardHeaderLeft}>
                  <Text style={styles.cardTitle}>{store.name}</Text>
                  <Text style={styles.cardCategory}>{store.category}</Text>
                </View>
                <View style={styles.distanceBadge}>
                  <Text style={styles.distanceText}>{store.distance} km</Text>
                  <Text style={styles.walkTime}>{store.walkMinutes} min walk</Text>
                </View>
              </View>

              {/* Status & Deal Banner */}
              <View style={styles.cardBody}>
                <View style={styles.statusPillRow}>
                  <Text style={styles.storeStatusBadge}>{store.statusBadge}</Text>
                  <Text style={styles.ratingBadge}>★ {store.rating}</Text>
                </View>

                {store.activeDeal && (
                  <View style={styles.dealPill}>
                    <Sparkles size={14} color="#e11d48" />
                    <Text style={styles.dealText}>{store.activeDeal}</Text>
                  </View>
                )}

                <Text style={styles.addressLine} numberOfLines={1}>
                  📍 {store.address}
                </Text>

                {/* Showcase Items Carousel / Chips */}
                <View style={styles.showcaseBox}>
                  <Text style={styles.showcaseLabel}>POPULAR RIGHT NOW:</Text>
                  <View style={styles.showcaseChips}>
                    {store.showcaseProducts.map((p, idx) => (
                      <View key={idx} style={styles.productChip}>
                        <Text style={styles.productChipName}>{p.name}</Text>
                        <Text style={styles.productChipPrice}>₹{p.price}</Text>
                      </View>
                    ))}
                  </View>
                </View>

                {/* Action Buttons: Catalog, Call, Socket Chat */}
                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={styles.catalogBtn}
                    onPress={() => setSelectedStore(store)}
                  >
                    <ShoppingBag size={15} color="#2874f0" />
                    <Text style={styles.catalogBtnText}>View Catalog</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.chatActionBtn}
                    onPress={() => {
                      setChatStore(store);
                      setChatMessages([
                        {
                          sender: 'store',
                          text: `Namaste! Connected with ${store.name}. How can we serve you today?`,
                          time: 'Just now',
                        },
                      ]);
                    }}
                  >
                    <MessageCircle size={15} color="#ffffff" />
                    <Text style={styles.chatActionBtnText}>Live Chat</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.callActionBtn}
                    onPress={() => Linking.openURL(`tel:${store.phone}`)}
                  >
                    <Phone size={15} color="#16a34a" />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      {/* 6. Store Catalog & Detail Modal */}
      <Modal visible={!!selectedStore} animationType="slide">
        {selectedStore && (
          <SafeAreaView style={styles.modalSafe}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalStoreName}>{selectedStore.name}</Text>
                <Text style={styles.modalCategory}>{selectedStore.category}</Text>
              </View>
              <TouchableOpacity
                onPress={() => setSelectedStore(null)}
                style={styles.closeModalBtn}
              >
                <X size={20} color="#1e293b" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <View style={styles.modalBannerCard}>
                <Text style={styles.modalAddress}>📍 {selectedStore.address}</Text>
                <Text style={styles.modalDist}>
                  Distance: {selectedStore.distance} km • {selectedStore.walkMinutes} min walk away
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
                      setChatStore(st);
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
                      <Text style={styles.catalogTypeBadge}>
                        {item.type === 'service' ? 'SERVICE' : 'PRODUCT'}
                      </Text>
                      {item.stockStatus && (
                        <Text style={styles.catalogStockBadge}>{item.stockStatus}</Text>
                      )}
                    </View>
                    <Text style={styles.catalogItemTitle}>{item.name}</Text>
                    <Text style={styles.catalogItemDesc}>{item.desc}</Text>
                    <View style={styles.priceRow}>
                      <Text style={styles.catalogItemPrice}>₹{item.price}</Text>
                      {item.mrp && <Text style={styles.catalogItemMrp}>₹{item.mrp}</Text>}
                      {item.unit && <Text style={styles.catalogItemUnit}>/ {item.unit}</Text>}
                    </View>
                  </View>

                  <TouchableOpacity
                    style={styles.orderEnquireBtn}
                    onPress={() => {
                      setSelectedStore(null);
                      setChatStore(selectedStore);
                      setChatMessages((prev) => [
                        ...prev,
                        {
                          sender: 'user',
                          text: `Hi, I am interested in ordering: "${item.name}" (₹${item.price}). Is it ready?`,
                          time: 'Now',
                        },
                      ]);
                    }}
                  >
                    <Text style={styles.orderEnquireText}>Enquire</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          </SafeAreaView>
        )}
      </Modal>

      {/* 7. Reverse Enquiry Modal */}
      <Modal visible={enquiryModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.enquiryCardModal}>
            <View style={styles.enquiryModalHeader}>
              <View style={styles.enquiryModalIcon}>
                <Zap size={20} color="#ffffff" />
              </View>
              <Text style={styles.enquiryModalTitle}>Radar Reverse Enquiry</Text>
              <TouchableOpacity onPress={() => setEnquiryModalVisible(false)}>
                <X size={20} color="#64748b" />
              </TouchableOpacity>
            </View>

            <Text style={styles.enquiryModalSub}>
              Tell local shops what product or service you need right now. All shops within {maxDistance} km will get your request instantly.
            </Text>

            <TextInput
              style={styles.enquiryInput}
              placeholder="E.g. Need 5L Mustard Oil or urgent puncture repair or Xerox printout..."
              placeholderTextColor="#94a3b8"
              multiline
              numberOfLines={4}
              value={enquiryText}
              onChangeText={setEnquiryText}
            />

            <TouchableOpacity
              style={styles.broadcastBtn}
              onPress={handleBroadcastEnquiry}
            >
              <Radar size={18} color="#ffffff" />
              <Text style={styles.broadcastBtnText}>Broadcast to Nearby Shops</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* 8. Live 1-on-1 Socket Chat Modal */}
      <Modal visible={!!chatStore} animationType="slide">
        {chatStore && (
          <SafeAreaView style={styles.modalSafe}>
            <View style={styles.chatHeader}>
              <View style={styles.chatHeaderInfo}>
                <View style={styles.chatAvatar}>
                  <Store size={18} color="#ffffff" />
                </View>
                <View>
                  <Text style={styles.chatTitle}>{chatStore.name}</Text>
                  <Text style={styles.chatOnlineText}>🟢 Connected via Socket.io Live Desk</Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => setChatStore(null)}>
                <X size={22} color="#1e293b" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.chatBody}>
              {chatMessages.map((msg, i) => (
                <View
                  key={i}
                  style={[
                    styles.chatBubble,
                    msg.sender === 'user' ? styles.chatBubbleUser : styles.chatBubbleStore,
                  ]}
                >
                  <Text
                    style={[
                      styles.chatBubbleText,
                      msg.sender === 'user' ? styles.chatTextUser : styles.chatTextStore,
                    ]}
                  >
                    {msg.text}
                  </Text>
                  <Text style={styles.chatTime}>{msg.time}</Text>
                </View>
              ))}
            </ScrollView>

            {/* Quick Chips */}
            <View style={styles.chatQuickChips}>
              <TouchableOpacity
                style={styles.quickPrompt}
                onPress={() => setChatInput('Is this available right now for pickup?')}
              >
                <Text style={styles.quickPromptText}>Is this ready for pickup?</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.quickPrompt}
                onPress={() => setChatInput('Can you do home delivery to Sector 5?')}
              >
                <Text style={styles.quickPromptText}>Delivery available?</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.chatInputRow}>
              <TextInput
                style={styles.chatInput}
                placeholder="Type your message or enquiry..."
                placeholderTextColor="#94a3b8"
                value={chatInput}
                onChangeText={setChatInput}
              />
              <TouchableOpacity style={styles.sendBtn} onPress={handleSendMessage}>
                <Send size={18} color="#ffffff" />
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        )}
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f1f3f6',
  },
  header: {
    backgroundColor: '#2874f0',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logoBadge: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  brandTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: '#ffffff',
    fontStyle: 'italic',
  },
  plusPill: {
    backgroundColor: '#1a5bc7',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  plusText: {
    color: '#ffe500',
    fontSize: 10,
    fontWeight: '900',
    fontStyle: 'italic',
  },
  brandSub: {
    color: '#bfdbfe',
    fontSize: 10,
    fontWeight: '600',
  },
  userActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  radarToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#1a5bc7',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#ffe500',
  },
  radarToggleText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  signOutBtn: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  signOutText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 8,
  },
  locationText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '600',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 40,
    gap: 8,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0f172a',
  },
  quickBar: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  reverseEnquiryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 10,
    gap: 10,
    borderWidth: 1,
    borderColor: '#dbeafe',
  },
  enquiryIconBg: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#2874f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  enquiryTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1e3a8a',
  },
  enquiryDesc: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 1,
  },
  radiusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 4,
    gap: 8,
  },
  radiusLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  radiusPill: {
    backgroundColor: '#e2e8f0',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
    marginRight: 6,
  },
  radiusPillActive: {
    backgroundColor: '#2874f0',
  },
  radiusPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  radiusPillTextActive: {
    color: '#ffffff',
  },
  categoryContainer: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  categoryChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    marginRight: 6,
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  categoryChipActive: {
    backgroundColor: '#2874f0',
    borderColor: '#2874f0',
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  categoryChipTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  storeList: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 8,
  },
  listHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  listSectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1e293b',
  },
  listLiveIndicator: {
    fontSize: 11,
    fontWeight: '700',
    color: '#16a34a',
  },
  storeCard: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    marginBottom: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  cardHeaderLeft: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#ffffff',
  },
  cardCategory: {
    fontSize: 11,
    color: '#e2e8f0',
    marginTop: 2,
  },
  distanceBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignItems: 'flex-end',
  },
  distanceText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#ffffff',
  },
  walkTime: {
    fontSize: 9,
    color: '#f8fafc',
  },
  cardBody: {
    padding: 12,
  },
  statusPillRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  storeStatusBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: '#16a34a',
  },
  ratingBadge: {
    backgroundColor: '#16a34a',
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 11,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  dealPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ffe4e6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 8,
  },
  dealText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#e11d48',
  },
  addressLine: {
    fontSize: 11,
    color: '#64748b',
    marginBottom: 8,
  },
  showcaseBox: {
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    padding: 8,
    marginBottom: 10,
  },
  showcaseLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#94a3b8',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  showcaseChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  productChip: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    flexDirection: 'row',
    gap: 6,
  },
  productChipName: {
    fontSize: 11,
    fontWeight: '600',
    color: '#334155',
  },
  productChipPrice: {
    fontSize: 11,
    fontWeight: '800',
    color: '#2874f0',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  catalogBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    paddingVertical: 8,
    borderRadius: 8,
  },
  catalogBtnText: {
    color: '#2874f0',
    fontWeight: '700',
    fontSize: 12,
  },
  chatActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#2874f0',
    paddingVertical: 8,
    borderRadius: 8,
  },
  chatActionBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 12,
  },
  callActionBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#f0fdf4',
    borderWidth: 1,
    borderColor: '#bbf7d0',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Radar Screen Styles
  radarScreenContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0a0f1d',
    padding: 16,
  },
  radarCircleWrapper: {
    width: 300,
    height: 300,
    borderRadius: 150,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  radarRing3: {
    position: 'absolute',
    width: 290,
    height: 290,
    borderRadius: 145,
    borderWidth: 1,
    borderColor: '#1e3a8a',
  },
  radarRing2: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: '#2563eb',
    opacity: 0.6,
  },
  radarRing1: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 1,
    borderColor: '#3b82f6',
    opacity: 0.8,
  },
  radarSweepLine: {
    position: 'absolute',
    width: 145,
    height: 2,
    backgroundColor: '#00ffcc',
    top: 149,
    left: 150,
    transformOrigin: '0% 50%',
    shadowColor: '#00ffcc',
    shadowOpacity: 0.9,
    shadowRadius: 6,
  },
  userCenterDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#2874f0',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
    zIndex: 10,
  },
  userPulse: {
    position: 'absolute',
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#38bdf8',
  },
  radarBlip: {
    position: 'absolute',
    alignItems: 'center',
    zIndex: 5,
  },
  blipIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#fb641b',
    borderWidth: 2,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  blipText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '800',
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
    marginTop: 2,
  },
  radarFooterNote: {
    color: '#94a3b8',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 20,
    paddingHorizontal: 20,
  },

  // Modal Styles
  modalSafe: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  modalStoreName: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
  },
  modalCategory: {
    fontSize: 12,
    color: '#64748b',
  },
  closeModalBtn: {
    padding: 6,
  },
  modalBody: {
    padding: 16,
  },
  modalBannerCard: {
    backgroundColor: '#eff6ff',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#bfdbfe',
  },
  modalAddress: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e3a8a',
  },
  modalDist: {
    fontSize: 12,
    color: '#3b82f6',
    marginTop: 2,
  },
  modalContactRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  modalCallBtn: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#16a34a',
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  modalChatBtn: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#2874f0',
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  modalBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  catalogSectionTitle: {
    fontSize: 12,
    fontWeight: '900',
    color: '#475569',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  catalogItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  catalogBadgeRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 4,
  },
  catalogTypeBadge: {
    fontSize: 9,
    fontWeight: '800',
    color: '#2874f0',
    backgroundColor: '#dbeafe',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
  },
  catalogStockBadge: {
    fontSize: 9,
    fontWeight: '800',
    color: '#16a34a',
    backgroundColor: '#dcfce7',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
  },
  catalogItemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
  },
  catalogItemDesc: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  catalogItemPrice: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
  },
  catalogItemMrp: {
    fontSize: 11,
    color: '#94a3b8',
    textDecorationLine: 'line-through',
  },
  catalogItemUnit: {
    fontSize: 11,
    color: '#64748b',
  },
  orderEnquireBtn: {
    backgroundColor: '#2874f0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  orderEnquireText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '800',
  },

  // Enquiry Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  enquiryCardModal: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    width: '100%',
    maxWidth: 400,
  },
  enquiryModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  enquiryModalIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#2874f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  enquiryModalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
  },
  enquiryModalSub: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 12,
    lineHeight: 16,
  },
  enquiryInput: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    padding: 10,
    fontSize: 13,
    color: '#0f172a',
    height: 90,
    textAlignVertical: 'top',
    marginBottom: 12,
  },
  broadcastBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#2874f0',
    paddingVertical: 12,
    borderRadius: 8,
  },
  broadcastBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '800',
  },

  // Live Socket Chat
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
  },
  chatHeaderInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  chatAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#2874f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0f172a',
  },
  chatOnlineText: {
    fontSize: 10,
    color: '#16a34a',
    fontWeight: '700',
  },
  chatBody: {
    flex: 1,
    padding: 14,
    backgroundColor: '#f1f5f9',
  },
  chatBubble: {
    padding: 10,
    borderRadius: 10,
    marginBottom: 8,
    maxWidth: '80%',
  },
  chatBubbleUser: {
    alignSelf: 'flex-end',
    backgroundColor: '#2874f0',
  },
  chatBubbleStore: {
    alignSelf: 'flex-start',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  chatBubbleText: {
    fontSize: 13,
    lineHeight: 18,
  },
  chatTextUser: {
    color: '#ffffff',
  },
  chatTextStore: {
    color: '#0f172a',
  },
  chatTime: {
    fontSize: 9,
    color: '#94a3b8',
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  chatQuickChips: {
    flexDirection: 'row',
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 6,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  quickPrompt: {
    backgroundColor: '#eff6ff',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  quickPromptText: {
    fontSize: 10,
    color: '#2874f0',
    fontWeight: '600',
  },
  chatInputRow: {
    flexDirection: 'row',
    padding: 10,
    backgroundColor: '#ffffff',
    gap: 8,
    alignItems: 'center',
  },
  chatInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 13,
    color: '#0f172a',
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2874f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
