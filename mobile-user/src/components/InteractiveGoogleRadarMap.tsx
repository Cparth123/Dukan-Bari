import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Linking,
} from 'react-native';
import { WebView } from 'react-native-webview';
import {
  Compass,
  Navigation2,
  ExternalLink,
  MessageCircle,
  Crosshair,
  ZoomIn,
  ZoomOut,
  X,
  MapPin,
  ChevronRight,
  Store as StoreIcon,
} from 'lucide-react-native';
import { THEME, RADIUS } from '../theme/designSystem';

export interface RadarStore {
  id: string;
  name: string;
  category: string;
  address: string;
  distance: number;
  walkMinutes: number;
  isOpen: boolean;
  phone: string;
  rating: number;
  lat?: number;
  lng?: number;
  latitude?: number;
  longitude?: number;
}

interface InteractiveGoogleRadarMapProps {
  userLocation: { lat: number; lng: number };
  stores: RadarStore[];
  radiusKm: number;
  selectedStore: RadarStore | null;
  onSelectStore: (store: RadarStore | null) => void;
  onOpenDetails?: (store: RadarStore) => void;
  onChatStore: (store: RadarStore) => void;
  onSwitchToList?: () => void;
  height?: number;
  showBottomList?: boolean;
}

export default function InteractiveGoogleRadarMap({
  userLocation,
  stores,
  radiusKm = 5,
  selectedStore,
  onSelectStore,
  onOpenDetails,
  onChatStore,
  onSwitchToList,
  height = 350,
  showBottomList = true,
}: InteractiveGoogleRadarMapProps) {
  const mapContainerId = useRef(`leaflet-map-${Math.random().toString(36).slice(2, 9)}`).current;
  const mapInstanceRef = useRef<any>(null);
  const markersLayerRef = useRef<any>(null);
  const webViewRef = useRef<WebView | null>(null);

  const [mapLoaded, setMapLoaded] = useState(false);
  const [activeRadiusKm, setActiveRadiusKm] = useState(radiusKm);
  const [localSelected, setLocalSelected] = useState<RadarStore | null>(selectedStore);

  useEffect(() => {
    setActiveRadiusKm(radiusKm);
  }, [radiusKm]);

  useEffect(() => {
    setLocalSelected(selectedStore);
  }, [selectedStore]);

  const activeStore = localSelected || selectedStore;

  const getStoreCoords = (s: RadarStore, idx: number): [number, number] => {
    const rawLat = s.lat ?? s.latitude;
    const rawLng = s.lng ?? s.longitude;
    const baseLat = userLocation.lat || 21.1702;
    const baseLng = userLocation.lng || 72.8311;

    if (rawLat && rawLng && !(rawLat === baseLat && rawLng === baseLng)) {
      return [Number(rawLat), Number(rawLng)];
    }
    const angle = (idx * 137.5) * (Math.PI / 180);
    const distDeg = Math.min(Math.max(s.distance || 0.4, 0.2), activeRadiusKm) / 111.32;
    return [
      Number((baseLat + Math.cos(angle) * distDeg).toFixed(6)),
      Number((baseLng + Math.sin(angle) * distDeg).toFixed(6)),
    ];
  };

  const getGoogleMapsNavUrl = (store: RadarStore, idx = 0) => {
    const [lat, lng] = getStoreCoords(store, idx);
    const dest = store.address ? `${lat},${lng}` : `${lat},${lng}`;
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}&travelmode=driving`;
  };

  // Web Leaflet Initializer
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    let isMounted = true;
    const loadLeaflet = () => {
      if (!document.getElementById('leaflet-css')) {
        const link = document.createElement('link');
        link.id = 'leaflet-css';
        link.rel = 'stylesheet';
        link.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
        document.head.appendChild(link);
      }
      if ((window as any).L) {
        if (isMounted) setMapLoaded(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
      script.async = true;
      script.onload = () => {
        if (isMounted) setMapLoaded(true);
      };
      document.body.appendChild(script);
    };
    loadLeaflet();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web' || !mapLoaded) return;
    const L = (window as any).L;
    if (!L) return;
    const el = document.getElementById(mapContainerId);
    if (!el || mapInstanceRef.current) return;

    const map = L.map(mapContainerId, {
      center: [userLocation.lat || 21.1702, userLocation.lng || 72.8311],
      zoom: 14,
      zoomControl: false,
    });
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    return () => {
      try {
        map.remove();
        mapInstanceRef.current = null;
      } catch {}
    };
  }, [mapLoaded]);

  useEffect(() => {
    if (Platform.OS !== 'web' || !mapInstanceRef.current) return;
    const L = (window as any).L;
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!L || !layer) return;

    layer.clearLayers();
    const uLat = userLocation.lat || 21.1702;
    const uLng = userLocation.lng || 72.8311;

    L.circle([uLat, uLng], {
      radius: activeRadiusKm * 1000,
      color: '#1A1918',
      weight: 1.5,
      dashArray: '5, 5',
      fillColor: '#F4C542',
      fillOpacity: 0.08,
    }).addTo(layer);

    const userIcon = L.divIcon({
      className: 'custom-user-gps-marker',
      html: `<div style="width:26px;height:26px;border-radius:13px;background:#F4C542;border:3px solid #1A1918;box-shadow:0 3px 10px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;font-weight:900;font-size:10px;color:#1A1918;">YOU</div>`,
      iconSize: [26, 26],
      iconAnchor: [13, 13],
    });
    L.marker([uLat, uLng], { icon: userIcon }).bindTooltip('You (Current Location)').addTo(layer);

    stores.forEach((store, idx) => {
      const [sLat, sLng] = getStoreCoords(store, idx);
      const isSelected = activeStore?.id === store.id;
      const bg = store.isOpen ? '#1F8A5B' : '#C63D2F';
      const icon = L.divIcon({
        className: 'custom-store-pinpoint-marker',
        html: `<div style="min-width:26px;height:26px;padding:0 6px;border-radius:13px;background:${bg};border:2.5px solid ${isSelected ? '#F4C542' : '#FFFFFF'};color:#FFFFFF;font-weight:800;font-size:11px;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 8px rgba(0,0,0,0.3);">${idx + 1}</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const marker = L.marker([sLat, sLng], { icon }).addTo(layer);
      marker.bindTooltip(`${store.name}`, { direction: 'top', offset: [0, -10] });
      marker.on('click', () => {
        setLocalSelected(store);
        onSelectStore(store);
      });

      if (isSelected) {
        L.polyline([[uLat, uLng], [sLat, sLng]], { color: '#1A1918', weight: 3, dashArray: '6, 5' }).addTo(layer);
        map.panTo([sLat, sLng]);
      }
    });
  }, [stores, userLocation, activeRadiusKm, activeStore?.id, mapLoaded]);

  // Native WebView Interactive OpenStreetMap + Leaflet HTML Payload
  const nativeMapHtml = useMemo(() => {
    const uLat = userLocation.lat || 21.1702;
    const uLng = userLocation.lng || 72.8311;
    const markersData = stores.map((s, idx) => {
      const [lat, lng] = getStoreCoords(s, idx);
      return {
        idx: idx + 1,
        id: String(s.id),
        name: String(s.name || 'Shop').replace(/</g, '&lt;'),
        category: String(s.category || 'Store').replace(/</g, '&lt;'),
        address: String(s.address || 'Local Market').replace(/</g, '&lt;'),
        distance: s.distance,
        isOpen: Boolean(s.isOpen),
        lat,
        lng,
      };
    });

    const selectedId = activeStore?.id ? String(activeStore.id) : null;

    return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: #EAECE4; font-family: -apple-system, sans-serif; }
    .custom-div { background: transparent; border: none; }
    .leaflet-popup-content-wrapper { border-radius: 12px; padding: 2px; box-shadow: 0 8px 20px rgba(26,25,24,0.18); }
    .pop-title { font-weight: 800; font-size: 13px; color: #1A1918; margin-bottom: 2px; }
    .pop-addr { font-size: 11px; color: #78736A; margin-bottom: 6px; }
    .pop-btn { display: inline-block; background: #1A1918; color: #fff; font-size: 11px; font-weight: 700; padding: 5px 9px; border-radius: 6px; text-decoration: none; margin-right: 4px; cursor: pointer; border: none; }
    .pop-btn-red { background: #C63D2F; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    const uLat = ${uLat};
    const uLng = ${uLng};
    const radiusMeters = ${Math.max(activeRadiusKm, 0.5) * 1000};
    const stores = ${JSON.stringify(markersData)};
    const selectedId = ${JSON.stringify(selectedId)};

    const map = L.map('map', { center: [uLat, uLng], zoom: 14, zoomControl: false });
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      maxZoom: 19,
      attribution: ''
    }).addTo(map);

    L.circle([uLat, uLng], {
      radius: radiusMeters,
      color: '#1A1918',
      weight: 1.5,
      dashArray: '5,5',
      fillColor: '#F4C542',
      fillOpacity: 0.10
    }).addTo(map);

    const userIcon = L.divIcon({
      className: 'custom-div',
      html: '<div style="width:30px;height:30px;border-radius:15px;background:#F4C542;border:3px solid #1A1918;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:9px;color:#1A1918;box-shadow:0 3px 10px rgba(0,0,0,0.35);">YOU</div>',
      iconSize: [30, 30],
      iconAnchor: [15, 15]
    });
    L.marker([uLat, uLng], { icon: userIcon }).bindPopup('<div class="pop-title">Your Live Location</div><div class="pop-addr">' + uLat.toFixed(4) + ', ' + uLng.toFixed(4) + '</div>').addTo(map);

    let routeLine = null;
    window.selectShopMarker = function(id) {
      const target = stores.find(s => s.id === id);
      if (!target) return;
      if (routeLine) map.removeLayer(routeLine);
      routeLine = L.polyline([[uLat, uLng], [target.lat, target.lng]], { color: '#1A1918', weight: 3, dashArray: '6, 5' }).addTo(map);
      map.panTo([target.lat, target.lng], { animate: true });
    };

    stores.forEach(s => {
      const isSel = selectedId && s.id === selectedId;
      const color = s.isOpen ? '#1F8A5B' : '#C63D2F';
      const icon = L.divIcon({
        className: 'custom-div',
        html: '<div style="min-width:26px;height:26px;padding:0 6px;border-radius:13px;background:' + color + ';border:2.5px solid ' + (isSel ? '#F4C542' : '#FFFFFF') + ';color:#FFFFFF;font-weight:800;font-size:11px;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 8px rgba(0,0,0,0.3);">' + s.idx + '</div>',
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });
      const marker = L.marker([s.lat, s.lng], { icon }).addTo(map);
      marker.bindTooltip(s.name, { permanent: false, direction: 'top', offset: [0, -10] });
      marker.on('click', () => {
        window.selectShopMarker(s.id);
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'selectStore', id: s.id }));
        }
      });
      if (isSel) {
        routeLine = L.polyline([[uLat, uLng], [s.lat, s.lng]], { color: '#1A1918', weight: 3, dashArray: '6, 5' }).addTo(map);
      }
    });

    window.zoomInMap = () => map.zoomIn();
    window.zoomOutMap = () => map.zoomOut();
    window.recenterMap = () => map.setView([uLat, uLng], 14, { animate: true });
  </script>
</body>
</html>`;
  }, [userLocation.lat, userLocation.lng, stores, activeRadiusKm, activeStore?.id]);

  const handleRecenter = () => {
    if (Platform.OS === 'web' && mapInstanceRef.current) {
      mapInstanceRef.current.setView([userLocation.lat || 21.1702, userLocation.lng || 72.8311], 14);
    } else {
      webViewRef.current?.injectJavaScript('window.recenterMap && window.recenterMap(); true;');
    }
  };

  const handleZoomIn = () => {
    if (Platform.OS === 'web' && mapInstanceRef.current) {
      mapInstanceRef.current.zoomIn();
    } else {
      webViewRef.current?.injectJavaScript('window.zoomInMap && window.zoomInMap(); true;');
    }
  };

  const handleZoomOut = () => {
    if (Platform.OS === 'web' && mapInstanceRef.current) {
      mapInstanceRef.current.zoomOut();
    } else {
      webViewRef.current?.injectJavaScript('window.zoomOutMap && window.zoomOutMap(); true;');
    }
  };

  const handleSelectStoreItem = (st: RadarStore) => {
    setLocalSelected(st);
    onSelectStore(st);
    if (Platform.OS !== 'web') {
      webViewRef.current?.injectJavaScript(
        `window.selectShopMarker && window.selectShopMarker(${JSON.stringify(String(st.id))}); true;`
      );
    }
  };

  const handleNavigateAddress = (store: RadarStore, idx = 0) => {
    Linking.openURL(getGoogleMapsNavUrl(store, idx)).catch(() => {});
  };

  const handleOpenStoreDetails = (store: RadarStore) => {
    if (onOpenDetails) {
      onOpenDetails(store);
    } else {
      onSelectStore(store);
    }
  };

  return (
    <View style={styles.container}>
      {/* 1. Header Toolbar */}
      <View style={styles.controlsRow}>
        <View style={styles.headerLeft}>
          <View style={styles.radarIconBox}>
            <Compass size={16} color={THEME.ink} />
          </View>
          <View>
            <Text style={styles.radarTitle}>Live Area Map</Text>
            <Text style={styles.radarSubtitle}>
              {activeRadiusKm} km Radius • {stores.length} Shopkeepers
            </Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.iconBtn} onPress={handleRecenter}>
            <Crosshair size={15} color={THEME.crimson} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={handleZoomIn}>
            <ZoomIn size={15} color={THEME.ink} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={handleZoomOut}>
            <ZoomOut size={15} color={THEME.ink} />
          </TouchableOpacity>
        </View>
      </View>

      {/* 2. Interactive Street Map Canvas */}
      <View style={[styles.mapCanvasWrapper, { height }]}>
        {Platform.OS === 'web' ? (
          <div
            id={mapContainerId}
            style={{ width: '100%', height: '100%', backgroundColor: THEME.mapBg }}
          />
        ) : (
          <WebView
            ref={webViewRef}
            source={{ html: nativeMapHtml }}
            style={{ flex: 1, backgroundColor: THEME.mapBg }}
            javaScriptEnabled
            domStorageEnabled
            originWhitelist={['*']}
            nestedScrollEnabled
            onMessage={(event) => {
              try {
                const payload = JSON.parse(event.nativeEvent.data);
                if (payload?.type === 'selectStore' && payload?.id) {
                  const found = stores.find((s) => String(s.id) === String(payload.id));
                  if (found) handleSelectStoreItem(found);
                }
              } catch {}
            }}
          />
        )}

        {/* Selected Marker Floating Store Details Card */}
        {activeStore && (
          <View style={styles.selectedCard}>
            <View style={styles.cardTopRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardStoreTitle} numberOfLines={1}>
                  {activeStore.name}
                </Text>
                <Text style={styles.cardStoreCat} numberOfLines={1}>
                  {activeStore.category} • {activeStore.address}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => {
                  setLocalSelected(null);
                  onSelectStore(null);
                }}
                style={styles.cardCloseBtn}
              >
                <X size={15} color={THEME.muted} />
              </TouchableOpacity>
            </View>

            <View style={styles.cardInfoRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Navigation2 size={13} color={THEME.crimson} />
                <Text style={styles.cardDistanceText}>
                  {activeStore.distance} km · {activeStore.walkMinutes || Math.round(activeStore.distance * 12)} min
                </Text>
              </View>
              <View
                style={[
                  styles.cardStatusPill,
                  { backgroundColor: activeStore.isOpen ? THEME.emeraldSoft : THEME.crimsonSoft },
                ]}
              >
                <Text
                  style={[
                    styles.cardStatusText,
                    { color: activeStore.isOpen ? THEME.emerald : THEME.crimson },
                  ]}
                >
                  {activeStore.isOpen ? 'OPEN NOW' : 'CLOSED'}
                </Text>
              </View>
            </View>

            <View style={styles.cardActionsRow}>
              <TouchableOpacity
                style={styles.cardMapBtn}
                onPress={() => handleNavigateAddress(activeStore)}
              >
                <ExternalLink size={13} color="#ffffff" />
                <Text style={styles.cardMapBtnText}>Navigate</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cardDetailsBtn}
                onPress={() => handleOpenStoreDetails(activeStore)}
              >
                <StoreIcon size={13} color="#ffffff" />
                <Text style={styles.cardMapBtnText}>Details</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cardChatBtn}
                onPress={() => onChatStore(activeStore)}
              >
                <MessageCircle size={13} color={THEME.ink} />
                <Text style={styles.cardChatBtnText}>Chat</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {/* 3. Map Marker Legend Row */}
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: THEME.amber, borderWidth: 1.5, borderColor: THEME.ink }]} />
          <Text style={styles.legendText}>You (Current GPS)</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: THEME.emerald }]} />
          <Text style={styles.legendText}>Open</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: THEME.crimson }]} />
          <Text style={styles.legendText}>Closed</Text>
        </View>
        {onSwitchToList && (
          <TouchableOpacity onPress={onSwitchToList} style={styles.switchLink}>
            <Text style={styles.switchLinkText}>Cards</Text>
            <ChevronRight size={13} color={THEME.crimson} />
          </TouchableOpacity>
        )}
      </View>

      {/* 4. Bottom All Nearby Shopkeepers List with Marker, Address & Direct Map Navigate */}
      {showBottomList && (
        <View style={styles.bottomListWrap}>
          <View style={styles.bottomListHeader}>
            <Text style={styles.bottomListTitle}>All Nearby Shopkeepers ({stores.length})</Text>
            <Text style={styles.bottomListHint}>Tap pin or Map to navigate</Text>
          </View>

          {stores.length === 0 ? (
            <View style={styles.emptyListBox}>
              <MapPin size={22} color={THEME.muted} />
              <Text style={styles.emptyListText}>No shopkeepers found in {activeRadiusKm} km.</Text>
            </View>
          ) : (
            stores.map((st, idx) => {
              const isSelected = activeStore?.id === st.id;
              return (
                <TouchableOpacity
                  key={st.id}
                  activeOpacity={0.9}
                  onPress={() => handleOpenStoreDetails(st)}
                  style={[styles.bottomShopRow, isSelected && styles.bottomShopRowActive]}
                >
                  {/* Numbered Map Marker Pin */}
                  <TouchableOpacity
                    onPress={() => handleSelectStoreItem(st)}
                    style={[
                      styles.markerBadgeCircle,
                      { backgroundColor: st.isOpen ? THEME.emerald : THEME.crimson },
                    ]}
                  >
                    <Text style={styles.markerBadgeNum}>{idx + 1}</Text>
                  </TouchableOpacity>

                  {/* Shopkeeper Name & Full Address */}
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View style={styles.shopTitleRow}>
                      <Text style={styles.bottomShopName} numberOfLines={1}>
                        {st.name}
                      </Text>
                      <Text style={styles.bottomShopDist}>{st.distance} km</Text>
                    </View>
                    <Text style={styles.bottomShopCat} numberOfLines={1}>
                      {st.category} • {st.isOpen ? 'Live Open' : 'Closed'}
                    </Text>
                    <Text style={styles.bottomShopAddr} numberOfLines={2}>
                      📍 {st.address || 'Local Market Area'}
                    </Text>

                    <View style={styles.bottomActionsRow}>
                      <TouchableOpacity
                        style={styles.bottomNavBtn}
                        onPress={() => handleNavigateAddress(st, idx)}
                      >
                        <Navigation2 size={12} color="#ffffff" />
                        <Text style={styles.bottomNavBtnText}>Map Navigate</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.bottomDetailsBtn}
                        onPress={() => handleOpenStoreDetails(st)}
                      >
                        <StoreIcon size={12} color={THEME.ink} />
                        <Text style={styles.bottomDetailsBtnText}>Shop Details</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: THEME.card,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: THEME.border,
    overflow: 'hidden',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    backgroundColor: THEME.card,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  radarIconBox: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: THEME.amber,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarTitle: {
    fontFamily: THEME.displayFont,
    fontSize: 15,
    fontWeight: '700',
    color: THEME.ink,
  },
  radarSubtitle: {
    fontSize: 11,
    color: THEME.muted,
    fontWeight: '600',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: THEME.surfaceAlt,
    borderWidth: 1,
    borderColor: THEME.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapCanvasWrapper: {
    width: '100%',
    position: 'relative',
    backgroundColor: THEME.mapBg,
  },
  selectedCard: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    right: 10,
    backgroundColor: THEME.card,
    borderRadius: RADIUS.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: THEME.border,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardStoreTitle: {
    fontFamily: THEME.displayFont,
    fontSize: 15,
    fontWeight: '700',
    color: THEME.ink,
  },
  cardStoreCat: {
    fontSize: 11.5,
    color: THEME.muted,
    marginTop: 2,
  },
  cardCloseBtn: {
    padding: 4,
  },
  cardInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 7,
    marginBottom: 9,
  },
  cardDistanceText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.ink,
  },
  cardStatusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 99,
  },
  cardStatusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  cardActionsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  cardMapBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: THEME.ink,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
  },
  cardDetailsBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: THEME.crimson,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
  },
  cardMapBtnText: {
    color: '#ffffff',
    fontSize: 11.5,
    fontWeight: '700',
  },
  cardChatBtn: {
    flex: 0.75,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: THEME.surfaceAlt,
    borderWidth: 1,
    borderColor: THEME.border,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
  },
  cardChatBtnText: {
    color: THEME.ink,
    fontSize: 11.5,
    fontWeight: '700',
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 9,
    backgroundColor: THEME.bg,
    borderTopWidth: 1,
    borderTopColor: THEME.border,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 11,
    fontWeight: '600',
    color: THEME.muted,
  },
  switchLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  switchLinkText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: THEME.crimson,
  },
  bottomListWrap: {
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: THEME.border,
    backgroundColor: THEME.card,
    gap: 10,
  },
  bottomListHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  bottomListTitle: {
    fontFamily: THEME.displayFont,
    fontSize: 16,
    fontWeight: '700',
    color: THEME.ink,
  },
  bottomListHint: {
    fontSize: 11,
    color: THEME.muted,
    fontWeight: '600',
  },
  emptyListBox: {
    alignItems: 'center',
    paddingVertical: 18,
    gap: 6,
  },
  emptyListText: {
    fontSize: 12.5,
    color: THEME.muted,
  },
  bottomShopRow: {
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    borderRadius: RADIUS.md,
    backgroundColor: THEME.bg,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  bottomShopRowActive: {
    borderColor: THEME.crimson,
    backgroundColor: THEME.crimsonSoft,
  },
  markerBadgeCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  markerBadgeNum: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  shopTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  bottomShopName: {
    fontFamily: THEME.displayFont,
    fontSize: 14.5,
    fontWeight: '700',
    color: THEME.ink,
    flex: 1,
  },
  bottomShopDist: {
    fontSize: 11.5,
    fontWeight: '800',
    color: THEME.crimson,
  },
  bottomShopCat: {
    fontSize: 11.5,
    color: THEME.muted,
    marginTop: 1,
  },
  bottomShopAddr: {
    fontSize: 12,
    color: THEME.inkSecondary,
    marginTop: 4,
    lineHeight: 16,
  },
  bottomActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  bottomNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: THEME.ink,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
  },
  bottomNavBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  bottomDetailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: THEME.card,
    borderWidth: 1,
    borderColor: THEME.border,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
  },
  bottomDetailsBtnText: {
    color: THEME.ink,
    fontSize: 11,
    fontWeight: '700',
  },
});
