import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
  Linking,
  Dimensions,
  Animated,
  Easing,
  LayoutChangeEvent,
} from 'react-native';
import Svg, {
  Circle,
  Line,
  G,
  Text as SvgText,
  Path,
  Defs,
  RadialGradient,
  Stop,
  Rect,
} from 'react-native-svg';
import {
  Compass,
  Navigation2,
  ExternalLink,
  MessageCircle,
  Crosshair,
  ZoomIn,
  ZoomOut,
  Eye,
  EyeOff,
  X,
  MapPin,
  ChevronRight,
  Sparkles,
  Layers,
} from 'lucide-react-native';
import { THEME } from '../theme/designSystem';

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
  onChatStore: (store: RadarStore) => void;
  onSwitchToList?: () => void;
  height?: number;
}

export default function InteractiveGoogleRadarMap({
  userLocation,
  stores,
  radiusKm = 5,
  selectedStore,
  onSelectStore,
  onChatStore,
  onSwitchToList,
  height = 380,
}: InteractiveGoogleRadarMapProps) {
  const mapContainerId = useRef(`leaflet-map-${Math.random().toString(36).slice(2, 9)}`).current;
  const mapInstanceRef = useRef<any>(null);
  const tileLayerRef = useRef<any>(null);
  const markersLayerRef = useRef<any>(null);
  const circlesLayerRef = useRef<any>(null);

  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapLayer, setMapLayer] = useState<'streets' | 'satellite' | 'dark'>('streets');
  const [radarSweepEnabled, setRadarSweepEnabled] = useState(true);
  const [canvasDimensions, setCanvasDimensions] = useState({ width: 340, height });
  const [activeRadiusKm, setActiveRadiusKm] = useState(radiusKm);

  // Sync radius changes
  useEffect(() => {
    setActiveRadiusKm(radiusKm);
  }, [radiusKm]);

  // Animated rotation for native radar sweep beam
  const spinAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let spinLoop: Animated.CompositeAnimation | null = null;
    let pulseLoop: Animated.CompositeAnimation | null = null;

    if (radarSweepEnabled) {
      spinLoop = Animated.loop(
        Animated.timing(spinAnim, {
          toValue: 1,
          duration: 4000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      );
      spinLoop.start();
    } else {
      spinAnim.setValue(0);
    }

    pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.35,
          duration: 1000,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.in(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoop.start();

    return () => {
      spinLoop?.stop();
      pulseLoop?.stop();
    };
  }, [radarSweepEnabled]);

  const spin = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  // 1. Web Leaflet Initializer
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

      if (!document.getElementById('leaflet-marker-custom-css')) {
        const style = document.createElement('style');
        style.id = 'leaflet-marker-custom-css';
        style.innerHTML = `
          .custom-user-gps-marker,
          .custom-store-pinpoint-marker,
          .leaflet-div-icon {
            background: transparent !important;
            border: none !important;
          }
          @keyframes spinSlow {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
        `;
        document.head.appendChild(style);
      }

      if ((window as any).L) {
        initLeafletMap((window as any).L);
      } else {
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js';
        script.async = true;
        script.onload = () => {
          if (isMounted && (window as any).L) {
            initLeafletMap((window as any).L);
          }
        };
        script.onerror = () => {
          console.warn('[Leaflet] CDN failed. Using built-in SVG radar canvas.');
        };
        document.body.appendChild(script);
      }
    };

    loadLeaflet();
    return () => {
      isMounted = false;
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.remove();
        } catch {}
        mapInstanceRef.current = null;
      }
    };
  }, []);

  const initLeafletMap = (L: any) => {
    const container = document.getElementById(mapContainerId);
    if (!container || mapInstanceRef.current) return;

    try {
      const map = L.map(mapContainerId, {
        center: [userLocation.lat, userLocation.lng],
        zoom: activeRadiusKm <= 1 ? 15 : activeRadiusKm <= 2 ? 14 : 13,
        zoomControl: false,
        attributionControl: false,
      });

      const tiles = L.tileLayer('https://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
        maxZoom: 20,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
      }).addTo(map);

      tileLayerRef.current = tiles;
      circlesLayerRef.current = L.layerGroup().addTo(map);
      markersLayerRef.current = L.layerGroup().addTo(map);

      mapInstanceRef.current = map;
      setMapLoaded(true);
      renderLeafletMarkersAndRings(L, map);
    } catch (e) {
      console.warn('[Leaflet] Init error:', e);
    }
  };

  const renderLeafletMarkersAndRings = (L: any, map: any) => {
    if (!circlesLayerRef.current || !markersLayerRef.current) return;
    circlesLayerRef.current.clearLayers();
    markersLayerRef.current.clearLayers();

    // Concentric geofence circles
    const rings = [
      { r: (activeRadiusKm * 1000) * 0.25, color: '#94A396', dash: '4, 4', fill: 0.04 },
      { r: (activeRadiusKm * 1000) * 0.5, color: '#94A396', dash: '4, 4', fill: 0.04 },
      { r: (activeRadiusKm * 1000) * 0.75, color: '#94A396', dash: '4, 4', fill: 0.04 },
      { r: activeRadiusKm * 1000, color: '#C63D2F', dash: undefined, fill: 0.06 },
    ];

    rings.forEach((ring) => {
      L.circle([userLocation.lat, userLocation.lng], {
        radius: ring.r,
        color: ring.color,
        weight: 1.5,
        dashArray: ring.dash,
        fillColor: '#1A1918',
        fillOpacity: ring.fill,
      }).addTo(circlesLayerRef.current);
    });

    // User GPS center blip
    const userIcon = L.divIcon({
      className: 'custom-user-gps-marker',
      html: `
        <div style="position:relative; width:28px; height:28px; display:flex; align-items:center; justify-content:center;">
          <div style="position:absolute; width:28px; height:28px; border-radius:50%; background:rgba(37,99,235,0.3); animation:pulse 2s infinite;"></div>
          <div style="width:14px; height:14px; border-radius:50%; background:#2563eb; border:2.5px solid #ffffff; box-shadow:0 0 10px rgba(37,99,235,0.8); z-index:2;"></div>
        </div>
      `,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });
    L.marker([userLocation.lat, userLocation.lng], { icon: userIcon, zIndexOffset: 1000 }).addTo(markersLayerRef.current);

    // Store markers
    stores.forEach((store) => {
      const lat = store.latitude || store.lat || userLocation.lat + (Math.random() - 0.5) * 0.02;
      const lng = store.longitude || store.lng || userLocation.lng + (Math.random() - 0.5) * 0.02;
      const isSelected = selectedStore?.id === store.id;

      const storeIcon = L.divIcon({
        className: 'custom-store-pinpoint-marker',
        html: `
          <div style="display:flex; flex-direction:column; align-items:center; cursor:pointer; transform:scale(${isSelected ? 1.15 : 1}); transition:transform 0.2s;">
            <div style="background:${isSelected ? '#0284c7' : '#0f172a'}; color:#ffffff; font-size:10px; font-weight:800; padding:2px 7px; border-radius:999px; box-shadow:0 2px 6px rgba(0,0,0,0.3); border:1px solid ${isSelected ? '#38bdf8' : '#334155'}; white-space:nowrap; margin-bottom:2px;">
              ${store.name} • ${store.distance}km
            </div>
            <div style="width:24px; height:24px; border-radius:50%; background:${store.isOpen ? '#10b981' : '#f43f5e'}; border:2.5px solid #ffffff; box-shadow:0 0 10px ${store.isOpen ? 'rgba(16,185,129,0.8)' : 'rgba(244,63,94,0.8)'}; display:flex; align-items:center; justify-content:center; color:#ffffff; font-size:11px; font-weight:bold;">
              📍
            </div>
          </div>
        `,
        iconSize: [80, 50],
        iconAnchor: [40, 48],
      });

      const marker = L.marker([lat, lng], { icon: storeIcon, zIndexOffset: isSelected ? 500 : 100 }).addTo(markersLayerRef.current);
      marker.on('click', () => {
        onSelectStore(store);
      });
    });
  };

  // Sync Leaflet updates
  useEffect(() => {
    if (Platform.OS === 'web' && mapInstanceRef.current && (window as any).L) {
      renderLeafletMarkersAndRings((window as any).L, mapInstanceRef.current);
    }
  }, [stores, selectedStore, activeRadiusKm, userLocation]);

  const handleRecenter = () => {
    onSelectStore(null);
    if (Platform.OS === 'web' && mapInstanceRef.current) {
      mapInstanceRef.current.setView([userLocation.lat, userLocation.lng], activeRadiusKm <= 1 ? 15 : activeRadiusKm <= 2 ? 14 : 13);
    }
  };

  const handleZoomIn = () => {
    const next = Math.max(0.5, activeRadiusKm / 2);
    setActiveRadiusKm(Number(next.toFixed(1)));
    if (Platform.OS === 'web' && mapInstanceRef.current) {
      mapInstanceRef.current.zoomIn();
    }
  };

  const handleZoomOut = () => {
    const next = Math.min(15, activeRadiusKm * 2);
    setActiveRadiusKm(Number(next.toFixed(1)));
    if (Platform.OS === 'web' && mapInstanceRef.current) {
      mapInstanceRef.current.zoomOut();
    }
  };

  const getGoogleMapsNavUrl = (store: RadarStore) => {
    const lat = store.latitude || store.lat || userLocation.lat;
    const lng = store.longitude || store.lng || userLocation.lng;
    return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=walking`;
  };

  // SVG Geometry Calculations
  const onCanvasLayout = (e: LayoutChangeEvent) => {
    const { width, height: h } = e.nativeEvent.layout;
    if (width > 50 && h > 50) {
      setCanvasDimensions({ width, height: h });
    }
  };

  const { width: cWidth, height: cHeight } = canvasDimensions;
  const cx = cWidth / 2;
  const cy = cHeight / 2;
  const R = Math.max(Math.min(cx, cy) - 24, 70);

  // Map stores to 2D SVG radar coordinates
  const projectedStores = stores.map((store) => {
    const storeLat = store.latitude || store.lat || userLocation.lat;
    const storeLng = store.longitude || store.lng || userLocation.lng;

    const dLat = (storeLat - userLocation.lat) * 111.32; // km
    const dLng = (storeLng - userLocation.lng) * (111.32 * Math.cos((userLocation.lat * Math.PI) / 180)); // km
    const directDist = Math.sqrt(dLat * dLat + dLng * dLng);
    const distKm = store.distance || (directDist > 0 ? Number(directDist.toFixed(2)) : 0.4);

    // Angle relative to North (0 = North, PI/2 = East, PI = South, 3PI/2 = West)
    const angle = Math.atan2(dLng, dLat);

    // Map distance proportionally to radar radius
    const scale = Math.min(distKm / Math.max(activeRadiusKm, 0.5), 1);
    const rPixels = Math.max(scale * (R - 12), 26);

    const px = cx + rPixels * Math.sin(angle);
    const py = cy - rPixels * Math.cos(angle);

    return {
      store,
      distKm,
      px,
      py,
      isSelected: selectedStore?.id === store.id,
    };
  });

  return (
    <View style={styles.container}>
      {/* 1. Header Toolbar */}
      <View style={styles.controlsRow}>
        <View style={styles.headerLeft}>
          <View style={styles.radarIconBox}>
            <Compass size={16} color={THEME.ink} />
          </View>
          <View>
            <Text style={styles.radarTitle}>Live GPS Radar</Text>
            <Text style={styles.radarSubtitle}>{activeRadiusKm} km Geofence • {stores.length} Shops</Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity
            style={[styles.sweepBtn, radarSweepEnabled ? styles.sweepBtnOn : styles.sweepBtnOff]}
            onPress={() => setRadarSweepEnabled(!radarSweepEnabled)}
          >
            {radarSweepEnabled ? <Eye size={12} color={THEME.ink} /> : <EyeOff size={12} color="#64748b" />}
            <Text style={[styles.sweepBtnText, radarSweepEnabled && { color: THEME.ink }]}>
              {radarSweepEnabled ? 'Beam ON' : 'Beam OFF'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.iconBtn} onPress={handleRecenter}>
            <Crosshair size={14} color={THEME.ink} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={handleZoomIn}>
            <ZoomIn size={14} color="#334155" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={handleZoomOut}>
            <ZoomOut size={14} color="#334155" />
          </TouchableOpacity>
        </View>
      </View>

      {/* 2. Radar Canvas Container */}
      <View style={[styles.mapCanvasWrapper, { height }]} onLayout={onCanvasLayout}>
        {/* On Web: Render Leaflet Google Map */}
        {Platform.OS === 'web' ? (
          <div
            id={mapContainerId}
            style={{
              width: '100%',
              height: '100%',
              backgroundColor: THEME.mapBg,
              position: 'relative',
              zIndex: 1,
            }}
          />
        ) : (
          /* On Native Android / iOS: Image-1 Inspired Warm Cartographic SVG Radar Canvas */
          <View style={styles.nativeCanvasContainer}>
            <Svg width={cWidth} height={cHeight} style={StyleSheet.absoluteFill}>
              <Defs>
                <RadialGradient id="radarBg" cx="50%" cy="50%" r="50%">
                  <Stop offset="0%" stopColor="#F4F5EF" stopOpacity="1" />
                  <Stop offset="70%" stopColor="#EAECE4" stopOpacity="1" />
                  <Stop offset="100%" stopColor="#E1E4DA" stopOpacity="1" />
                </RadialGradient>
                <RadialGradient id="userGlow" cx="50%" cy="50%" r="50%">
                  <Stop offset="0%" stopColor="#F4C542" stopOpacity="0.85" />
                  <Stop offset="100%" stopColor="#F4C542" stopOpacity="0" />
                </RadialGradient>
              </Defs>

              {/* Soft Cartographic Park & Road Blocks (Image 1 aesthetic) */}
              <Rect x={0} y={0} width={cWidth} height={cHeight} fill="#EAECE4" />
              <Rect x={cWidth * 0.06} y={cHeight * 0.12} width={cWidth * 0.24} height={cHeight * 0.22} rx={12} fill="#DCE8D5" opacity={0.7} />
              <Rect x={cWidth * 0.68} y={cHeight * 0.58} width={cWidth * 0.26} height={cHeight * 0.24} rx={12} fill="#DCE8D5" opacity={0.7} />
              <Line x1={0} y1={cHeight * 0.35} x2={cWidth} y2={cHeight * 0.42} stroke="#FFFFFF" strokeWidth={5} strokeOpacity={0.8} />
              <Line x1={cWidth * 0.32} y1={0} x2={cWidth * 0.48} y2={cHeight} stroke="#FFFFFF" strokeWidth={4} strokeOpacity={0.75} />

              {/* Background Radar Circle */}
              <Circle cx={cx} cy={cy} r={R} fill="url(#radarBg)" fillOpacity={0.65} stroke="#C9C6BC" strokeWidth={1.5} />

              {/* Concentric Geofence Rings */}
              <Circle cx={cx} cy={cy} r={R * 0.25} fill="none" stroke="#C9C6BC" strokeWidth={1} strokeDasharray="3, 3" />
              <Circle cx={cx} cy={cy} r={R * 0.50} fill="none" stroke="#C9C6BC" strokeWidth={1} strokeDasharray="3, 3" />
              <Circle cx={cx} cy={cy} r={R * 0.75} fill="none" stroke="#C9C6BC" strokeWidth={1} strokeDasharray="3, 3" />

              {/* Crosshair Axes */}
              <Line x1={cx - R} y1={cy} x2={cx + R} y2={cy} stroke="#D5D2C8" strokeWidth={1} strokeOpacity={0.85} />
              <Line x1={cx} y1={cy - R} x2={cx} y2={cy + R} stroke="#D5D2C8" strokeWidth={1} strokeOpacity={0.85} />

              {/* Active Route Path to Selected Store (Image 1 black route polyline) */}
              {selectedStore && projectedStores.find((p) => p.store.id === selectedStore.id) && (() => {
                const target = projectedStores.find((p) => p.store.id === selectedStore.id)!;
                return (
                  <Line
                    x1={cx}
                    y1={cy}
                    x2={target.px}
                    y2={target.py}
                    stroke={THEME.ink}
                    strokeWidth={2.5}
                    strokeDasharray="5, 4"
                  />
                );
              })()}

              {/* Range Distance Labels */}
              <SvgText x={cx + 6} y={cy - R * 0.25 + 4} fill="#78736A" fontSize={9} fontWeight="700">
                {(activeRadiusKm * 0.25).toFixed(1)} km
              </SvgText>
              <SvgText x={cx + 6} y={cy - R * 0.50 + 4} fill="#78736A" fontSize={9} fontWeight="700">
                {(activeRadiusKm * 0.50).toFixed(1)} km
              </SvgText>
              <SvgText x={cx + 6} y={cy - R * 0.75 + 4} fill="#78736A" fontSize={9} fontWeight="700">
                {(activeRadiusKm * 0.75).toFixed(1)} km
              </SvgText>
              <SvgText x={cx + 6} y={cy - R + 14} fill={THEME.crimson} fontSize={10} fontWeight="800">
                {activeRadiusKm} km Max
              </SvgText>

              {/* Cardinal Compass Labels */}
              <SvgText x={cx} y={cy - R - 6} fill={THEME.ink} fontSize={11} fontWeight="800" textAnchor="middle">
                N
              </SvgText>
              <SvgText x={cx} y={cy + R + 16} fill="#78736A" fontSize={10} fontWeight="700" textAnchor="middle">
                S
              </SvgText>
              <SvgText x={cx + R + 12} y={cy + 4} fill="#78736A" fontSize={10} fontWeight="700" textAnchor="middle">
                E
              </SvgText>
              <SvgText x={cx - R - 12} y={cy + 4} fill="#78736A" fontSize={10} fontWeight="700" textAnchor="middle">
                W
              </SvgText>

              {/* Store Pinpoints (Image 1 bold dark marker with status dot) */}
              {projectedStores.map(({ store, px, py, isSelected }) => (
                <G key={store.id}>
                  {isSelected && (
                    <Circle cx={px} cy={py} r={16} fill="none" stroke={THEME.crimson} strokeWidth={2.5} strokeDasharray="3, 3" />
                  )}
                  <Circle
                    cx={px}
                    cy={py}
                    r={isSelected ? 12 : 9}
                    fill={store.isOpen ? 'rgba(244, 197, 66, 0.45)' : 'rgba(198, 61, 47, 0.2)'}
                  />
                  <Circle
                    cx={px}
                    cy={py}
                    r={isSelected ? 6.5 : 5}
                    fill={store.isOpen ? THEME.ink : THEME.crimson}
                    stroke="#FFFFFF"
                    strokeWidth={2}
                  />
                  <SvgText
                    x={px}
                    y={py + 16}
                    fill={isSelected ? THEME.crimson : THEME.ink}
                    fontSize={isSelected ? 10.5 : 9}
                    fontWeight="800"
                    textAnchor="middle"
                  >
                    {store.name.length > 12 ? `${store.name.slice(0, 11)}…` : store.name}
                  </SvgText>
                </G>
              ))}

              {/* Center User GPS Marker */}
              <Circle cx={cx} cy={cy} r={16} fill="url(#userGlow)" />
              <Circle cx={cx} cy={cy} r={7} fill={THEME.amber} stroke={THEME.ink} strokeWidth={2} />
              <Circle cx={cx} cy={cy} r={2.2} fill={THEME.ink} />
              <SvgText x={cx} y={cy - 13} fill={THEME.ink} fontSize={9.5} fontWeight="800" textAnchor="middle">
                YOU
              </SvgText>
            </Svg>

            {/* Native Touch Targets Overlaid for Pins */}
            {projectedStores.map(({ store, px, py }) => (
              <TouchableOpacity
                key={`touch-${store.id}`}
                style={[
                  styles.nativeTouchTarget,
                  {
                    left: px - 22,
                    top: py - 22,
                  },
                ]}
                onPress={() => onSelectStore(store)}
                activeOpacity={0.7}
              />
            ))}
          </View>
        )}

        {/* Rotating Radar Sweep Scanner Beam Overlay (NATIVE AND WEB) */}
        {radarSweepEnabled && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.radarSweepOverlay,
              {
                left: cx - R,
                top: cy - R,
                width: R * 2,
                height: R * 2,
                borderRadius: R,
                transform: [{ rotate: spin }],
              },
            ]}
          >
            <View style={[styles.radarSweepWedge, { width: R, height: R, borderTopRightRadius: R }]} />
          </Animated.View>
        )}

        {/* Live GPS Coordinates Top-Right Floating Pill */}
        <View style={styles.gpsFloatingPill}>
          <View style={styles.gpsDot} />
          <Text style={styles.gpsFloatingText}>
            GPS: {userLocation.lat.toFixed(4)}°N, {userLocation.lng.toFixed(4)}°E
          </Text>
        </View>

        {/* 3. Floating Store Radar Inspection Card (Opens on Pin Click) */}
        {selectedStore && (
          <View style={styles.inspectionCard}>
            <View style={styles.cardHeaderRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardStoreName}>{selectedStore.name}</Text>
                <Text style={styles.cardStoreCategory}>
                  {selectedStore.category} • {selectedStore.address || 'Local Market'}
                </Text>
              </View>
              <TouchableOpacity onPress={() => onSelectStore(null)} style={styles.cardCloseBtn}>
                <X size={16} color="#64748b" />
              </TouchableOpacity>
            </View>

            <View style={styles.cardInfoRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Navigation2 size={13} color={THEME.crimson} />
                <Text style={styles.cardDistanceText}>
                  {selectedStore.distance} km away · ~{selectedStore.walkMinutes || Math.round(selectedStore.distance * 12)} min walk
                </Text>
              </View>
              <View style={[styles.cardStatusPill, { backgroundColor: selectedStore.isOpen ? '#dcfce7' : '#fee2e2' }]}>
                <Text style={[styles.cardStatusText, { color: selectedStore.isOpen ? '#15803d' : '#b91c1c' }]}>
                  {selectedStore.isOpen ? '🟢 Live Open' : '🔴 Closed'}
                </Text>
              </View>
            </View>

            <View style={styles.cardActionsRow}>
              <TouchableOpacity
                style={styles.cardMapBtn}
                onPress={() => Linking.openURL(getGoogleMapsNavUrl(selectedStore))}
              >
                <ExternalLink size={13} color="#ffffff" />
                <Text style={styles.cardMapBtnText}>Turn-by-Turn GPS</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.cardChatBtn} onPress={() => onChatStore(selectedStore)}>
                <MessageCircle size={13} color={THEME.ink} />
                <Text style={styles.cardChatBtnText}>Live Chat</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {/* 4. Legend & Distance Range Bar */}
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#10b981' }]} />
          <Text style={styles.legendText}>Live Open</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#ef4444' }]} />
          <Text style={styles.legendText}>Closed</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#2563eb' }]} />
          <Text style={styles.legendText}>You (GPS)</Text>
        </View>
        {onSwitchToList && (
          <TouchableOpacity onPress={onSwitchToList} style={styles.switchLink}>
            <Text style={styles.switchLinkText}>Cards View</Text>
            <ChevronRight size={13} color={THEME.crimson} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: THEME.card,
    borderRadius: 20,
    padding: 12,
    borderWidth: 1,
    borderColor: THEME.border,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  controlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    gap: 6,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  radarIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: THEME.amberSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarTitle: {
    fontFamily: THEME.displayFont,
    fontSize: 14,
    fontWeight: '700',
    color: THEME.ink,
  },
  radarSubtitle: {
    fontSize: 10,
    color: THEME.muted,
    fontWeight: '600',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  sweepBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  sweepBtnOn: {
    backgroundColor: THEME.amberSoft,
    borderColor: THEME.amber,
  },
  sweepBtnOff: {
    backgroundColor: THEME.surfaceMuted,
    borderColor: THEME.border,
  },
  sweepBtnText: {
    fontSize: 10,
    fontWeight: '800',
    color: THEME.ink,
  },
  iconBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: THEME.surfaceMuted,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  mapCanvasWrapper: {
    position: 'relative',
    width: '100%',
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: THEME.mapBg,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  nativeCanvasContainer: {
    width: '100%',
    height: '100%',
    position: 'relative',
    backgroundColor: THEME.mapBg,
  },
  nativeTouchTarget: {
    position: 'absolute',
    width: 44,
    height: 44,
    zIndex: 10,
  },
  radarSweepOverlay: {
    position: 'absolute',
    pointerEvents: 'none',
    zIndex: 5,
    overflow: 'hidden',
  },
  radarSweepWedge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: 'rgba(244, 197, 66, 0.22)',
    borderRightWidth: 2,
    borderRightColor: THEME.amberDark,
  },
  gpsFloatingPill: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: THEME.border,
    zIndex: 15,
  },
  gpsDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: THEME.emerald,
  },
  gpsFloatingText: {
    color: THEME.ink,
    fontSize: 9.5,
    fontWeight: '700',
  },
  inspectionCard: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    right: 10,
    backgroundColor: THEME.card,
    borderRadius: 18,
    padding: 12,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 8,
    borderWidth: 1,
    borderColor: THEME.border,
    zIndex: 25,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  cardStoreName: {
    fontFamily: THEME.displayFont,
    fontSize: 15,
    fontWeight: '700',
    color: THEME.ink,
  },
  cardStoreCategory: {
    fontSize: 11,
    color: THEME.muted,
    marginTop: 1,
  },
  cardCloseBtn: {
    padding: 4,
    borderRadius: 8,
    backgroundColor: THEME.surfaceMuted,
  },
  cardInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  cardDistanceText: {
    fontSize: 11,
    fontWeight: '800',
    color: THEME.ink,
  },
  cardStatusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  cardStatusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  cardActionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  cardMapBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: THEME.ink,
    paddingVertical: 9,
    borderRadius: 12,
  },
  cardMapBtnText: {
    color: '#ffffff',
    fontSize: 11.5,
    fontWeight: '800',
  },
  cardChatBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: THEME.amber,
    paddingVertical: 9,
    borderRadius: 12,
  },
  cardChatBtnText: {
    color: THEME.ink,
    fontSize: 11.5,
    fontWeight: '800',
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 10,
    paddingHorizontal: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  legendText: {
    fontSize: 10,
    color: THEME.muted,
    fontWeight: '700',
  },
  switchLink: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 'auto',
    gap: 2,
  },
  switchLinkText: {
    fontSize: 10.5,
    color: THEME.crimson,
    fontWeight: '800',
  },
});
