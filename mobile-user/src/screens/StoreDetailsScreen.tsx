import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Image,
  TextInput,
  Modal,
  Alert,
  Linking,
  ActivityIndicator,
  Platform,
  StatusBar,
  KeyboardAvoidingView,
} from 'react-native';
import { useResponsive } from '../utils/responsive';
import {
  ArrowLeft,
  Star,
  MapPin,
  Clock,
  Phone,
  MessageCircle,
  Share2,
  Navigation2,
  ShoppingBag,
  X,
  Send,
  Store as StoreIcon,
  Package,
  Compass,
  Heart,
  Tag,
  Sparkles,
  RefreshCw,
} from 'lucide-react-native';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { getSocket } from '../lib/socket';
import InteractiveGoogleRadarMap, { RadarStore } from '../components/InteractiveGoogleRadarMap';
import { ProductGridSkeleton, SyncTransactionBanner } from '../components/SkeletonLoader';
import { THEME, RADIUS } from '../theme/designSystem';

const CATEGORY_BANNERS: Record<string, string> = {
  grocery: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&auto=format&fit=crop&q=80',
  kirana: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&auto=format&fit=crop&q=80',
  dairy: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&auto=format&fit=crop&q=80',
  bakery: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&auto=format&fit=crop&q=80',
  sweets: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=800&auto=format&fit=crop&q=80',
  chaat: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=800&auto=format&fit=crop&q=80',
  salon: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800&auto=format&fit=crop&q=80',
  beauty: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=800&auto=format&fit=crop&q=80',
  pharmacy: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=800&auto=format&fit=crop&q=80',
  chemist: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=800&auto=format&fit=crop&q=80',
  electronics: 'https://images.unsplash.com/photo-1550009158-9ebf69173e03?w=800&auto=format&fit=crop&q=80',
  default: 'https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=800&auto=format&fit=crop&q=80',
};

function getFallbackCategoryBanner(category?: string): string {
  if (!category) return CATEGORY_BANNERS.default;
  const lower = category.toLowerCase();
  for (const [key, url] of Object.entries(CATEGORY_BANNERS)) {
    if (lower.includes(key)) return url;
  }
  return CATEGORY_BANNERS.default;
}

export default function StoreDetailsScreen({ route, navigation }: any) {
  const { storeId, storeData } = route.params || {};
  const { user } = useAuth();

  const [store, setStore] = useState<any>(storeData || null);
  const [products, setProducts] = useState<any[]>(storeData?.products || storeData?.catalog || []);
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(!storeData);
  const [syncingStore, setSyncingStore] = useState(false);
  const [selectedProdFilter, setSelectedProdFilter] = useState<'all' | 'in_stock' | 'offers'>('all');
  const [favoriteIds, setFavoriteIds] = useState<Record<string, boolean>>({});
  const [activeProduct, setActiveProduct] = useState<any | null>(null);

  // Review modal state
  const [reviewModalVisible, setReviewModalVisible] = useState(false);
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Dynamic media error states
  const [bannerError, setBannerError] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [prodImgErrors, setProdImgErrors] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let isMounted = true;
    let activeSocket: any = null;
    const targetId = store?.id || storeId;

    const fetchStoreDetails = async () => {
      try {
        if (targetId) {
          const res = await api.stores.getById(targetId).catch(() => null);
          if (res?.store && isMounted) {
            setStore(res.store);
            setBannerError(false);
            setLogoError(false);
          }

          const prodRes = await api.products.listByStore(targetId).catch(() => ({ products: [] }));
          if (prodRes?.products && isMounted) {
            setProducts(prodRes.products);
          }

          const revRes = await api.reviews.listByStore(targetId).catch(() => ({ reviews: [] }));
          if (revRes?.reviews && isMounted) {
            setReviews(revRes.reviews);
          }
        }
      } catch (err) {
        console.warn('Error loading store details:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchStoreDetails();

    if (targetId) {
      getSocket().then((socket) => {
        activeSocket = socket;
        socket.emit('join_store', targetId);
        socket.emit('join_radar');

        socket.on('store_updated', (ev: any) => {
          if (!isMounted || !ev) return;
          if (String(ev.storeId || ev.store_id || ev.store?.id) !== String(targetId)) return;
          if (ev.store) {
            setStore((prev: any) => ({ ...(prev || {}), ...ev.store }));
            setBannerError(false);
            setLogoError(false);
          } else {
            fetchStoreDetails();
          }
        });

        socket.on('store_status_changed', (ev: any) => {
          if (!isMounted || !ev) return;
          if (String(ev.storeId || ev.store_id) !== String(targetId)) return;
          const open = Boolean(ev.is_live_open ?? ev.isLiveOpen);
          setStore((prev: any) => (prev ? { ...prev, is_live_open: open, isLiveOpen: open } : prev));
        });

        socket.on('product_added', (ev: any) => {
          if (!isMounted || !ev?.product) return;
          if (String(ev.storeId || ev.store_id) !== String(targetId)) return;
          setProducts((prev) => (prev.some((p) => p.id === ev.product.id) ? prev : [ev.product, ...prev]));
        });

        socket.on('product_updated', (ev: any) => {
          if (!isMounted || !ev?.product) return;
          if (String(ev.storeId || ev.store_id) !== String(targetId)) return;
          setProducts((prev) => prev.map((p) => (p.id === ev.product.id ? { ...p, ...ev.product } : p)));
        });

        socket.on('product_deleted', (ev: any) => {
          if (!isMounted || !ev?.productId) return;
          if (String(ev.storeId || ev.store_id) !== String(targetId)) return;
          setProducts((prev) => prev.filter((p) => p.id !== ev.productId));
        });

        socket.on('new_review', (ev: any) => {
          if (!isMounted || !ev?.review) return;
          if (String(ev.storeId || ev.store_id) !== String(targetId)) return;
          setReviews((prev) => (prev.some((r) => r.id === ev.review.id) ? prev : [ev.review, ...prev]));
        });
      });
    }

    return () => {
      isMounted = false;
      if (activeSocket) {
        activeSocket.off('store_updated');
        activeSocket.off('store_status_changed');
        activeSocket.off('product_added');
        activeSocket.off('product_updated');
        activeSocket.off('product_deleted');
        activeSocket.off('new_review');
      }
    };
  }, [storeId]);

  const displayedProducts = useMemo(() => {
    if (selectedProdFilter === 'in_stock') {
      return products.filter((p) => p.in_stock !== false && p.stockStatus !== 'Out of Stock');
    }
    if (selectedProdFilter === 'offers') {
      return products.filter((p) => Number(p.offer_price || p.price) < Number(p.price || p.mrp || 0));
    }
    return products;
  }, [products, selectedProdFilter]);

  const reviewCount = reviews.length > 0 ? reviews.length : store?.review_count || 1;
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((acc, r) => acc + (Number(r.rating) || 5), 0) / reviews.length).toFixed(1)
      : (Number(store?.rating) || 4.8).toFixed(1);

  const starCounts = [5, 4, 3, 2, 1].map((s) => ({
    star: s,
    count: reviews.filter((r) => Math.round(Number(r.rating)) === s).length,
    percentage:
      reviews.length > 0
        ? (reviews.filter((r) => Math.round(Number(r.rating)) === s).length / reviews.length) * 100
        : s === 5
        ? 85
        : s === 4
        ? 15
        : 0,
  }));

  const handleOpenGoogleMaps = () => {
    const lat = store?.latitude || store?.lat || 21.1702;
    const lng = store?.longitude || store?.lng || 72.8311;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=walking`;
    Linking.openURL(url).catch(() => Alert.alert('Error', 'Unable to open Google Maps'));
  };

  const handleWhatsApp = () => {
    const phone = (store?.whatsapp_number || store?.phone || '9876543210').replace(/[^0-9]/g, '');
    const msg = encodeURIComponent(`Namaste ${store?.name || 'Store'}! I found your shop on LocalSetu and would like to order.`);
    Linking.openURL(`whatsapp://send?phone=+91${phone}&text=${msg}`).catch(() => {
      Linking.openURL(`https://wa.me/91${phone}?text=${msg}`).catch(() => {
        Alert.alert('WhatsApp Error', 'Could not open WhatsApp');
      });
    });
  };

  const handleOpenChat = (initialMsg?: string) => {
    navigation.navigate('Chat', {
      storeId: store?.id,
      storeName: store?.name || 'Local Store',
      storePhone: store?.phone,
      initialMsg,
    });
  };

  const handleSubmitReview = async () => {
    if (!newComment.trim()) {
      Alert.alert('Required', 'Please write a brief comment with your review');
      return;
    }
    setSubmittingReview(true);
    try {
      await api.reviews.create({
        store_id: store?.id || storeId,
        rating: newRating,
        comment: newComment.trim(),
      });
      setSubmittingReview(false);
      setReviewModalVisible(false);
      setNewComment('');
      Alert.alert('Thank You!', 'Your review has been submitted.');

      const updated = await api.reviews.listByStore(store?.id || storeId).catch(() => ({ reviews: [] }));
      if (updated?.reviews) setReviews(updated.reviews);
    } catch (err: any) {
      setSubmittingReview(false);
      Alert.alert('Review Error', err.message || 'Could not submit review. Please try again.');
    }
  };

  const toggleFavorite = (prodKey: string) => {
    setFavoriteIds((prev) => ({ ...prev, [prodKey]: !prev[prodKey] }));
  };

  const { height: windowHeight, topInset, bottomInset, isSmallPhone, isTablet, contentMaxWidth, modalMaxWidth, scaleFont } = useResponsive();
  const heroHeight = isSmallPhone ? 240 : isTablet ? 310 : 270;

  const handleManualSync = async () => {
    const targetId = store?.id || storeId;
    if (!targetId) return;
    setSyncingStore(true);
    try {
      const [res, prodRes, revRes] = await Promise.all([
        api.stores.getById(targetId).catch(() => null),
        api.products.listByStore(targetId).catch(() => ({ products: [] })),
        api.reviews.listByStore(targetId).catch(() => ({ reviews: [] })),
      ]);
      if (res?.store) setStore(res.store);
      if (prodRes?.products) setProducts(prodRes.products);
      if (revRes?.reviews) setReviews(revRes.reviews);
    } finally {
      setSyncingStore(false);
    }
  };

  if (loading && !store) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={THEME.crimson} />
        <Text style={styles.loadingText}>Loading Storefront...</Text>
      </SafeAreaView>
    );
  }

  const isOpen = Boolean(store?.is_live_open ?? store?.isLiveOpen ?? true);
  const userLat = user?.latitude || 21.1702;
  const userLng = user?.longitude || 72.8311;
  const storeLat = Number(store?.latitude || store?.lat || 21.1702);
  const storeLng = Number(store?.longitude || store?.lng || 72.8311);

  const dLat = (storeLat - userLat) * 111.32;
  const dLng = (storeLng - userLng) * (111.32 * Math.cos((userLat * Math.PI) / 180));
  const calcDist = Math.sqrt(dLat * dLat + dLng * dLng);
  const displayDistance = store?.distanceKm || store?.distance || (calcDist > 0 ? calcDist.toFixed(1) : '0.5');
  const walkMins = Math.max(1, Math.round(Number(displayDistance) * 12));

  const radarStore: RadarStore = {
    id: store?.id || storeId || 'store_1',
    name: store?.name || 'Local Store',
    category: store?.category || 'General Store',
    address: store?.address_line || store?.address || 'Local Market',
    distance: Number(displayDistance),
    walkMinutes: walkMins,
    isOpen,
    phone: store?.phone || '9876543210',
    rating: Number(avgRating),
    lat: storeLat,
    lng: storeLng,
    latitude: storeLat,
    longitude: storeLng,
  };

  return (
    <View style={[styles.container, { minHeight: windowHeight }]}>
      <StatusBar barStyle="light-content" backgroundColor={THEME.ink} translucent={Platform.OS === 'android'} />

      <ScrollView
        contentContainerStyle={{ paddingBottom: bottomInset + 32 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ width: '100%', maxWidth: contentMaxWidth, alignSelf: 'center' }}>
          {/* Image 3 Left: Full-bleed Boutique Storefront Hero */}
          <View style={[styles.heroContainer, { height: heroHeight }]}>
            <Image
              source={{
                uri:
                  !bannerError && (store?.banner_url || store?.bannerUrl)
                    ? store?.banner_url || store?.bannerUrl
                    : getFallbackCategoryBanner(store?.category),
              }}
              style={styles.heroImg}
              onError={() => setBannerError(true)}
            />
            <View style={styles.heroScrim} />

            {/* Top Floating Bar inside Hero */}
            <View style={[styles.heroTopBar, { paddingTop: topInset + 10 }]}>
              <TouchableOpacity style={styles.heroBackBtn} onPress={() => navigation.goBack()}>
                <ArrowLeft size={18} color={THEME.ink} />
              </TouchableOpacity>

              <View style={styles.heroCenterLogoRow}>
                {!logoError && (store?.logo_url || store?.logoUrl || store?.avatar_url || store?.avatarUrl) ? (
                  <Image
                    source={{ uri: store?.logo_url || store?.logoUrl || store?.avatar_url || store?.avatarUrl }}
                    style={styles.heroLogoCircle}
                    onError={() => setLogoError(true)}
                  />
                ) : (
                  <View style={styles.heroLogoFallback}>
                    <StoreIcon size={16} color={THEME.ink} />
                  </View>
                )}
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <TouchableOpacity style={styles.heroBackBtn} onPress={handleManualSync} disabled={syncingStore}>
                  {syncingStore ? (
                    <ActivityIndicator size="small" color={THEME.ink} />
                  ) : (
                    <RefreshCw size={16} color={THEME.ink} />
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.heroBackBtn}
                  onPress={() => Alert.alert('Share Store', `Share LocalSetu storefront for ${store?.name}`)}
                >
                  <Share2 size={17} color={THEME.ink} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Editorial Serif Headline + Discover White CTA */}
            <View style={styles.heroContent}>
              <View style={styles.heroStatusRow}>
                <View style={[styles.heroStatusPill, { backgroundColor: isOpen ? THEME.emerald : THEME.crimson }]}>
                  <Text style={styles.heroStatusText}>{isOpen ? 'OPEN NOW' : 'CLOSED'}</Text>
                </View>
                <View style={styles.heroDistPill}>
                  <Text style={styles.heroDistText}>
                    {displayDistance} km • ★ {avgRating}
                  </Text>
                </View>
              </View>

              <Text style={[styles.heroTitle, { fontSize: scaleFont(26) }]} numberOfLines={2}>
                {store?.name || 'Local Store'}
              </Text>
              <Text style={styles.heroSubtitle} numberOfLines={1}>
                {store?.category || 'Local Counter'} • {store?.address_line || store?.address || 'Surat Market'}
              </Text>

              <View style={styles.heroCtaRow}>
                <TouchableOpacity style={styles.discoverWhiteBtn} onPress={() => handleOpenChat()}>
                  <Text style={styles.discoverWhiteBtnText}>Chat Now</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.mapsGhostBtn} onPress={handleOpenGoogleMaps}>
                  <Navigation2 size={14} color="#ffffff" />
                  <Text style={styles.mapsGhostBtnText}>Directions</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Image 3 Circular Category / Filter Shortcuts */}
          <View style={styles.circleShortcutsRow}>
            <TouchableOpacity style={styles.circleShortcutItem} onPress={() => setSelectedProdFilter('all')}>
              <View style={[styles.circleShortcutBubble, selectedProdFilter === 'all' && styles.circleShortcutBubbleActive]}>
                <ShoppingBag size={20} color={selectedProdFilter === 'all' ? '#ffffff' : THEME.ink} />
              </View>
              <Text style={styles.circleShortcutLabel}>All Items</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.circleShortcutItem} onPress={() => setSelectedProdFilter('in_stock')}>
              <View style={[styles.circleShortcutBubble, selectedProdFilter === 'in_stock' && styles.circleShortcutBubbleActive]}>
                <Sparkles size={20} color={selectedProdFilter === 'in_stock' ? '#ffffff' : THEME.ink} />
              </View>
              <Text style={styles.circleShortcutLabel}>Popular</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.circleShortcutItem} onPress={() => setSelectedProdFilter('offers')}>
              <View style={[styles.circleShortcutBubble, selectedProdFilter === 'offers' && styles.circleShortcutBubbleActive]}>
                <Tag size={20} color={selectedProdFilter === 'offers' ? '#ffffff' : THEME.ink} />
              </View>
              <Text style={styles.circleShortcutLabel}>Offers</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.circleShortcutItem} onPress={handleWhatsApp}>
              <View style={styles.circleShortcutBubble}>
                <Phone size={20} color={THEME.emerald} />
              </View>
              <Text style={styles.circleShortcutLabel}>WhatsApp</Text>
            </TouchableOpacity>
          </View>

          {/* Image 3 Left: Popular 2-Column Boutique Product Grid */}
          <View style={styles.catalogSection}>
            <View style={styles.popularHeaderRow}>
              <Text style={styles.popularHeading}>Popular</Text>
              <TouchableOpacity onPress={() => setSelectedProdFilter('all')}>
                <Text style={styles.viewAllLink}>View all ({products.length})</Text>
              </TouchableOpacity>
            </View>

            {syncingStore && <SyncTransactionBanner label="Syncing products & store updates..." />}

            {loading ? (
              <ProductGridSkeleton count={4} />
            ) : displayedProducts.length === 0 ? (
              <View style={styles.emptyCatalogBox}>
                <Package size={36} color={THEME.mutedLight} />
                <Text style={styles.emptyCatalogTitle}>No products match this filter</Text>
                <Text style={styles.emptyCatalogSub}>
                  Ask the counter directly via Live Chat for custom items and live pricing.
                </Text>
                <TouchableOpacity style={styles.askInChatBtn} onPress={() => handleOpenChat()}>
                  <MessageCircle size={14} color="#ffffff" />
                  <Text style={styles.askInChatText}>Ask in Live Chat</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.productGrid2Col}>
                {displayedProducts.map((p, idx) => {
                  const prodKey = String(p.id || idx);
                  const hasImg = !prodImgErrors[prodKey] && Boolean(p.imageUrl || p.image_url);
                  const isFav = Boolean(favoriteIds[prodKey]);
                  const salePrice = Number(p.offer_price || p.price) || 0;
                  const mrpPrice = Number(p.price || p.mrp) || 0;

                  return (
                    <TouchableOpacity
                      key={prodKey}
                      activeOpacity={0.9}
                      onPress={() => setActiveProduct(p)}
                      style={[styles.boutiqueCard, isTablet && styles.boutiqueCardTablet]}
                    >
                      <View style={styles.boutiqueImgFrame}>
                        {hasImg ? (
                          <Image
                            source={{ uri: p.imageUrl || p.image_url }}
                            style={styles.boutiqueImg}
                            onError={() => setProdImgErrors((prev) => ({ ...prev, [prodKey]: true }))}
                          />
                        ) : (
                          <View style={styles.boutiqueImgFallback}>
                            <Package size={34} color={THEME.muted} />
                          </View>
                        )}

                        <TouchableOpacity
                          style={styles.heartFloatingBtn}
                          onPress={(e) => {
                            e.stopPropagation();
                            toggleFavorite(prodKey);
                          }}
                        >
                          <Heart
                            size={16}
                            color={isFav ? THEME.crimson : THEME.ink}
                            fill={isFav ? THEME.crimson : 'transparent'}
                          />
                        </TouchableOpacity>
                      </View>

                      <Text style={styles.boutiqueProdTitle} numberOfLines={1}>
                        {p.title || p.name}
                      </Text>
                      <View style={styles.boutiquePriceRow}>
                        <Text style={styles.boutiquePrice}>{salePrice > 0 ? `₹${salePrice}` : 'On Request'}</Text>
                        {mrpPrice > salePrice && salePrice > 0 && (
                          <Text style={styles.boutiqueMrp}>₹{mrpPrice}</Text>
                        )}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>

          {/* Store Identity Details + Live Hours */}
          <View style={styles.sectionCard}>
            <View style={styles.storeMetaRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sectionTitle}>Store Information</Text>
                <Text style={styles.storeOwnerSubtitle}>
                  Owner: {store?.owner_name || store?.ownerName || 'Verified Merchant'}
                </Text>
              </View>
              <TouchableOpacity style={styles.writeReviewPill} onPress={() => setReviewModalVisible(true)}>
                <Text style={styles.writeReviewPillText}>Rate ★</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.metaInfoLine}>
              <MapPin size={15} color={THEME.crimson} />
              <Text style={styles.metaInfoText}>
                {store?.address_line || store?.address || 'Local Market Area'}
              </Text>
            </View>

            <View style={styles.metaInfoLine}>
              <Clock size={15} color={THEME.emerald} />
              <Text style={styles.metaInfoText}>
                Hours: {store?.standard_open_time || '08:30 AM'} - {store?.standard_close_time || '10:00 PM'}
              </Text>
            </View>

            <View style={styles.quickActionRow}>
              <TouchableOpacity style={styles.quickBtnLight} onPress={handleOpenGoogleMaps}>
                <Navigation2 size={15} color={THEME.ink} />
                <Text style={styles.quickBtnLightText}>Maps</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.quickBtnDark} onPress={() => handleOpenChat()}>
                <MessageCircle size={15} color="#ffffff" />
                <Text style={styles.quickBtnDarkText}>Live Chat</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.quickBtnGreen} onPress={handleWhatsApp}>
                <Phone size={15} color="#ffffff" />
                <Text style={styles.quickBtnDarkText}>WhatsApp</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Live GPS Radar & Walking Route Section */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Compass size={17} color={THEME.crimson} />
                <Text style={styles.sectionTitle}>GPS Radar & Route</Text>
              </View>
              <View style={styles.radarDistancePill}>
                <Text style={styles.radarDistancePillText}>{displayDistance} km</Text>
              </View>
            </View>

            <InteractiveGoogleRadarMap
              userLocation={{ lat: userLat, lng: userLng }}
              stores={[radarStore]}
              radiusKm={Math.max(1, Math.ceil(Number(displayDistance) * 1.5))}
              selectedStore={radarStore}
              onSelectStore={() => {}}
              onChatStore={() => handleOpenChat()}
              height={300}
              showBottomList={false}
            />
          </View>

          {/* Customer Reviews Section */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Star size={17} color={THEME.amber} fill={THEME.amber} />
                <Text style={styles.sectionTitle}>Neighbor Reviews</Text>
              </View>
              <TouchableOpacity style={styles.writeReviewPill} onPress={() => setReviewModalVisible(true)}>
                <Text style={styles.writeReviewPillText}>+ Write Review</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.ratingSummaryRow}>
              <View style={styles.bigScoreBox}>
                <Text style={styles.bigScoreNum}>{avgRating}</Text>
                <View style={{ flexDirection: 'row', gap: 2, marginVertical: 4 }}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      size={13}
                      color={THEME.amber}
                      fill={s <= Math.round(Number(avgRating)) ? THEME.amber : 'transparent'}
                    />
                  ))}
                </View>
                <Text style={styles.bigScoreCount}>{reviewCount} ratings</Text>
              </View>

              <View style={styles.breakdownBars}>
                {starCounts.map((item) => (
                  <View key={item.star} style={styles.barRow}>
                    <Text style={styles.barLabel}>{item.star}★</Text>
                    <View style={styles.barTrack}>
                      <View style={[styles.barFill, { width: `${item.percentage}%` }]} />
                    </View>
                    <Text style={styles.barCount}>{item.count}</Text>
                  </View>
                ))}
              </View>
            </View>

            {reviews.length === 0 ? (
              <View style={styles.noReviewsBox}>
                <Text style={styles.noReviewsText}>
                  No written customer reviews yet. Be the first neighbor to rate this storefront!
                </Text>
              </View>
            ) : (
              <View style={styles.reviewsList}>
                {reviews.map((r, idx) => (
                  <View key={r.id || idx} style={styles.reviewCard}>
                    <View style={styles.reviewCardHeader}>
                      <View style={styles.reviewerAvatar}>
                        <Text style={styles.reviewerAvatarText}>{(r.user_name || r.userName || 'C')[0].toUpperCase()}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.reviewerName}>{r.user_name || r.userName || 'Customer'}</Text>
                        <Text style={styles.reviewDate}>Verified Neighbor</Text>
                      </View>
                      <View style={styles.reviewStarsRow}>
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            size={12}
                            color={THEME.amber}
                            fill={s <= Number(r.rating) ? THEME.amber : 'transparent'}
                          />
                        ))}
                      </View>
                    </View>
                    <Text style={styles.reviewComment}>{r.comment || 'Great experience!'}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      {/* Image 3 Right: Product Detail Screen Modal */}
      <Modal
        visible={!!activeProduct}
        animationType="slide"
        onRequestClose={() => setActiveProduct(null)}
      >
        {activeProduct && (() => {
          const pKey = String(activeProduct.id || activeProduct.name || 'sel');
          const hasImg = !prodImgErrors[pKey] && Boolean(activeProduct.imageUrl || activeProduct.image_url);
          const isFav = Boolean(favoriteIds[pKey]);
          const salePrice = Number(activeProduct.offer_price || activeProduct.price) || 0;
          const origPrice = Number(activeProduct.price || activeProduct.mrp) || 0;

          return (
            <SafeAreaView style={styles.detailModalWrap}>
              {/* Minimal Top Bar */}
              <View style={[styles.detailTopBar, { paddingTop: Platform.OS === 'android' ? topInset + 8 : 8 }]}>
                <TouchableOpacity style={styles.detailTopIconBtn} onPress={() => setActiveProduct(null)}>
                  <ArrowLeft size={20} color={THEME.ink} />
                </TouchableOpacity>
                <Text style={styles.detailTopTitle} numberOfLines={1}>
                  {activeProduct.title || activeProduct.name}
                </Text>
                <TouchableOpacity style={styles.detailTopIconBtn} onPress={() => toggleFavorite(pKey)}>
                  <Heart
                    size={20}
                    color={isFav ? THEME.crimson : THEME.ink}
                    fill={isFav ? THEME.crimson : 'transparent'}
                  />
                </TouchableOpacity>
              </View>

              <ScrollView contentContainerStyle={styles.detailScrollContent}>
                <View style={{ width: '100%', maxWidth: modalMaxWidth, alignSelf: 'center' }}>
                  {/* Square Warm Stone Frame Image */}
                  <View style={styles.detailImageBox}>
                    {hasImg ? (
                      <Image
                        source={{ uri: activeProduct.imageUrl || activeProduct.image_url }}
                        style={styles.detailHeroImage}
                        onError={() => setProdImgErrors((prev) => ({ ...prev, [pKey]: true }))}
                      />
                    ) : (
                      <Package size={64} color={THEME.muted} />
                    )}
                  </View>

                  {/* Title + Right-Aligned Serif Price */}
                  <View style={styles.detailTitlePriceRow}>
                    <Text style={styles.detailTitleText}>{activeProduct.title || activeProduct.name}</Text>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.detailPriceText}>{salePrice > 0 ? `₹${salePrice}` : 'Quote'}</Text>
                      {origPrice > salePrice && salePrice > 0 && (
                        <Text style={styles.detailMrpText}>₹{origPrice}</Text>
                      )}
                    </View>
                  </View>

                  {/* Hairline Specification Table (Image 3 Right) */}
                  <View style={styles.specTable}>
                    <View style={styles.specRow}>
                      <Text style={styles.specLabel}>Category</Text>
                      <Text style={styles.specValue}>{activeProduct.category || store?.category || 'General'}</Text>
                    </View>
                    <View style={styles.specRow}>
                      <Text style={styles.specLabel}>Availability</Text>
                      <Text style={[styles.specValue, { color: activeProduct.in_stock === false ? THEME.crimson : THEME.emerald }]}>
                        {activeProduct.in_stock === false ? 'Out of Stock' : activeProduct.stockStatus || 'In Stock'}
                      </Text>
                    </View>
                    <View style={styles.specRow}>
                      <Text style={styles.specLabel}>Pack / Unit</Text>
                      <Text style={styles.specValue}>{activeProduct.unit || 'Standard Unit'}</Text>
                    </View>
                    <View style={[styles.specRow, { borderBottomWidth: 0 }]}>
                      <Text style={styles.specLabel}>Store</Text>
                      <Text style={styles.specValue}>{store?.name || 'Local Counter'}</Text>
                    </View>
                  </View>

                  {/* Editorial Description */}
                  <Text style={styles.detailDescText}>
                    {activeProduct.description ||
                      activeProduct.desc ||
                      `Freshly available at ${store?.name || 'our counter'}. Ready for 10-minute pickup or quick local counter confirmation via Live Chat.`}
                  </Text>
                </View>
              </ScrollView>

              {/* Wide Crimson Sticky CTA Button (Image 3 Right) */}
              <View style={[styles.detailBottomBar, { paddingBottom: bottomInset + 14 }]}>
                <TouchableOpacity
                  style={styles.detailCrimsonBtn}
                  onPress={() => {
                    const msg = `Hello, I want to order "${activeProduct.title || activeProduct.name}" (${salePrice > 0 ? '₹' + salePrice : 'price check'}). Is it ready at the counter?`;
                    setActiveProduct(null);
                    handleOpenChat(msg);
                  }}
                >
                  <Text style={styles.detailCrimsonBtnText}>Order / Enquire in Live Chat</Text>
                </TouchableOpacity>
              </View>
            </SafeAreaView>
          );
        })()}
      </Modal>

      {/* Rating & Review Modal */}
      <Modal
        visible={reviewModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setReviewModalVisible(false)}
      >
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalOverlay}>
          <View style={[styles.modalCard, { maxWidth: modalMaxWidth, width: '100%', alignSelf: 'center', paddingBottom: bottomInset + 20 }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Rate {store?.name || 'Store'}</Text>
              <TouchableOpacity onPress={() => setReviewModalVisible(false)}>
                <X size={20} color={THEME.muted} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSubtitle}>Tap the stars below to choose your rating:</Text>

            <View style={styles.interactiveStarsRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity key={star} onPress={() => setNewRating(star)} style={styles.starTouch}>
                  <Star size={34} color={THEME.amber} fill={star <= newRating ? THEME.amber : 'transparent'} />
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.modalLabel}>Write your Review Feedback:</Text>
            <TextInput
              style={styles.reviewInput}
              placeholder="Fresh items, fast billing, polite dukandar..."
              placeholderTextColor={THEME.mutedLight}
              multiline
              numberOfLines={4}
              value={newComment}
              onChangeText={setNewComment}
            />

            <TouchableOpacity style={styles.modalSubmitBtn} onPress={handleSubmitReview} disabled={submittingReview}>
              {submittingReview ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <>
                  <Send size={16} color="#ffffff" />
                  <Text style={styles.modalSubmitText}>Submit Customer Review</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: THEME.bg,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: THEME.muted,
    fontWeight: '600',
  },
  heroContainer: {
    position: 'relative',
    backgroundColor: THEME.ink,
    overflow: 'hidden',
  },
  heroImg: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  heroScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(26, 25, 24, 0.50)',
  },
  heroTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    zIndex: 5,
  },
  heroBackBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCenterLogoRow: {
    alignItems: 'center',
  },
  heroLogoCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  heroLogoFallback: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: THEME.amber,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroContent: {
    position: 'absolute',
    bottom: 18,
    left: 18,
    right: 18,
  },
  heroStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  heroStatusPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 99,
  },
  heroStatusText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  heroDistPill: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 99,
  },
  heroDistText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ffffff',
  },
  heroTitle: {
    fontFamily: THEME.displayFont,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: -0.3,
  },
  heroSubtitle: {
    fontSize: 12.5,
    color: '#EFECE6',
    marginTop: 3,
  },
  heroCtaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  discoverWhiteBtn: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: RADIUS.sm,
  },
  discoverWhiteBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.ink,
  },
  mapsGhostBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
  },
  mapsGhostBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#ffffff',
  },
  circleShortcutsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 18,
    paddingHorizontal: 12,
    backgroundColor: THEME.card,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
  },
  circleShortcutItem: {
    alignItems: 'center',
    gap: 6,
  },
  circleShortcutBubble: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: THEME.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: THEME.border,
  },
  circleShortcutBubbleActive: {
    backgroundColor: THEME.ink,
    borderColor: THEME.ink,
  },
  circleShortcutLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: THEME.ink,
  },
  catalogSection: {
    paddingHorizontal: 16,
    paddingTop: 18,
  },
  popularHeaderRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  popularHeading: {
    fontFamily: THEME.displayFont,
    fontSize: 22,
    fontWeight: '700',
    color: THEME.ink,
  },
  viewAllLink: {
    fontSize: 12.5,
    fontWeight: '600',
    color: THEME.muted,
  },
  productGrid2Col: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  boutiqueCard: {
    width: '48%',
    marginBottom: 8,
  },
  boutiqueCardTablet: {
    width: '31.5%',
  },
  boutiqueImgFrame: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: THEME.surfaceAlt,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: THEME.border,
  },
  boutiqueImg: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  boutiqueImgFallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  heartFloatingBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  boutiqueProdTitle: {
    fontFamily: THEME.displayFont,
    fontSize: 14.5,
    fontWeight: '600',
    color: THEME.ink,
    marginTop: 8,
  },
  boutiquePriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 2,
  },
  boutiquePrice: {
    fontSize: 13.5,
    fontWeight: '800',
    color: THEME.ink,
  },
  boutiqueMrp: {
    fontSize: 11.5,
    color: THEME.mutedLight,
    textDecorationLine: 'line-through',
  },
  emptyCatalogBox: {
    backgroundColor: THEME.card,
    borderRadius: RADIUS.xl,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: THEME.border,
  },
  emptyCatalogTitle: {
    fontFamily: THEME.displayFont,
    fontSize: 16,
    fontWeight: '700',
    color: THEME.ink,
    marginTop: 10,
  },
  emptyCatalogSub: {
    fontSize: 12.5,
    color: THEME.muted,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 14,
  },
  askInChatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: THEME.crimson,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
  },
  askInChatText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  sectionCard: {
    backgroundColor: THEME.card,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: RADIUS.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontFamily: THEME.displayFont,
    fontSize: 17,
    fontWeight: '700',
    color: THEME.ink,
  },
  storeMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  storeOwnerSubtitle: {
    fontSize: 12.5,
    color: THEME.muted,
    marginTop: 2,
  },
  metaInfoLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 7,
  },
  metaInfoText: {
    fontSize: 13,
    color: THEME.inkSoft,
    flex: 1,
  },
  quickActionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  quickBtnLight: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: THEME.surfaceAlt,
    borderWidth: 1,
    borderColor: THEME.border,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
  },
  quickBtnLightText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: THEME.ink,
  },
  quickBtnDark: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: THEME.ink,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
  },
  quickBtnGreen: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: THEME.emerald,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
  },
  quickBtnDarkText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#ffffff',
  },
  radarDistancePill: {
    backgroundColor: THEME.amberSoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 99,
  },
  radarDistancePillText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: THEME.ink,
  },
  writeReviewPill: {
    backgroundColor: THEME.crimsonSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
  },
  writeReviewPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.crimson,
  },
  ratingSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 14,
  },
  bigScoreBox: {
    alignItems: 'center',
    backgroundColor: THEME.bg,
    padding: 12,
    borderRadius: RADIUS.md,
    minWidth: 88,
  },
  bigScoreNum: {
    fontFamily: THEME.displayFont,
    fontSize: 28,
    fontWeight: '700',
    color: THEME.ink,
  },
  bigScoreCount: {
    fontSize: 11,
    color: THEME.muted,
    marginTop: 2,
  },
  breakdownBars: {
    flex: 1,
    gap: 4,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  barLabel: {
    width: 24,
    fontSize: 11,
    color: THEME.muted,
    fontWeight: '600',
  },
  barTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: THEME.surfaceAlt,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: THEME.amber,
  },
  barCount: {
    width: 18,
    fontSize: 11,
    color: THEME.muted,
    textAlign: 'right',
  },
  noReviewsBox: {
    backgroundColor: THEME.bg,
    padding: 14,
    borderRadius: RADIUS.md,
  },
  noReviewsText: {
    fontSize: 12.5,
    color: THEME.muted,
    textAlign: 'center',
  },
  reviewsList: {
    gap: 10,
  },
  reviewCard: {
    backgroundColor: THEME.bg,
    padding: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  reviewCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 6,
  },
  reviewerAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: THEME.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewerAvatarText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 13,
  },
  reviewerName: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.ink,
  },
  reviewDate: {
    fontSize: 11,
    color: THEME.muted,
  },
  reviewStarsRow: {
    flexDirection: 'row',
    gap: 2,
  },
  reviewComment: {
    fontSize: 12.5,
    color: THEME.inkSoft,
    lineHeight: 18,
  },
  detailModalWrap: {
    flex: 1,
    backgroundColor: THEME.card,
  },
  detailTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
  },
  detailTopIconBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailTopTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: THEME.ink,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 8,
  },
  detailScrollContent: {
    padding: 20,
    paddingBottom: 30,
  },
  detailImageBox: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: THEME.surfaceAlt,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 20,
  },
  detailHeroImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  detailTitlePriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 16,
  },
  detailTitleText: {
    fontFamily: THEME.displayFont,
    fontSize: 24,
    fontWeight: '700',
    color: THEME.ink,
    flex: 1,
  },
  detailPriceText: {
    fontFamily: THEME.displayFont,
    fontSize: 22,
    fontWeight: '700',
    color: THEME.ink,
  },
  detailMrpText: {
    fontSize: 13,
    color: THEME.mutedLight,
    textDecorationLine: 'line-through',
  },
  specTable: {
    borderTopWidth: 1,
    borderTopColor: THEME.border,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
    marginBottom: 16,
  },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
  },
  specLabel: {
    fontSize: 13.5,
    color: THEME.muted,
    fontWeight: '500',
  },
  specValue: {
    fontSize: 13.5,
    color: THEME.ink,
    fontWeight: '600',
  },
  detailDescText: {
    fontSize: 13.5,
    color: THEME.muted,
    lineHeight: 20,
  },
  detailBottomBar: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: THEME.border,
    backgroundColor: THEME.card,
  },
  detailCrimsonBtn: {
    backgroundColor: THEME.crimson,
    borderRadius: RADIUS.sm,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailCrimsonBtnText: {
    color: '#ffffff',
    fontSize: 14.5,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(26,25,24,0.52)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: THEME.card,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitle: {
    fontFamily: THEME.displayFont,
    fontSize: 19,
    fontWeight: '700',
    color: THEME.ink,
  },
  modalSubtitle: {
    fontSize: 13,
    color: THEME.muted,
    marginBottom: 10,
  },
  interactiveStarsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginVertical: 10,
  },
  starTouch: {
    padding: 4,
  },
  modalLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.ink,
    marginTop: 8,
    marginBottom: 6,
  },
  reviewInput: {
    backgroundColor: THEME.bg,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: THEME.border,
    padding: 12,
    minHeight: 88,
    textAlignVertical: 'top',
    fontSize: 13.5,
    color: THEME.ink,
    marginBottom: 14,
  },
  modalSubmitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: THEME.crimson,
    borderRadius: RADIUS.md,
    paddingVertical: 13,
  },
  modalSubmitText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
});
