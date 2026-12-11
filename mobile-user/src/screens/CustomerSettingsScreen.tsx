import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Switch,
  Alert,
  TextInput,
  ActivityIndicator,
  Platform,
  StatusBar,
  KeyboardAvoidingView,
  Image,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { useResponsive } from '../utils/responsive';
import {
  User,
  MapPin,
  Bell,
  Volume2,
  ShieldCheck,
  MessageCircle,
  ShoppingBag,
  LogOut,
  ChevronRight,
  ExternalLink,
  Sparkles,
  HelpCircle,
  RotateCcw,
  ArrowLeft,
  Trash2,
  Save,
  Edit3,
  Home,
  Phone,
  CheckCircle2,
  Camera,
  RefreshCw,
} from 'lucide-react-native';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '../lib/api';
import { StoreListSkeleton, SyncTransactionBanner } from '../components/SkeletonLoader';
import { THEME } from '../theme/designSystem';

export default function CustomerSettingsScreen({ navigation }: any) {
  const { user, signOut, refreshUser, updateProfile, deleteAccount } = useAuth();

  // Profile Edit State
  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber || '');
  const [address, setAddress] = useState(user?.address || '');
  const [latitude, setLatitude] = useState(String(user?.latitude || 21.1702));
  const [longitude, setLongitude] = useState(String(user?.longitude || 72.8311));
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [syncingProfile, setSyncingProfile] = useState(false);
  const [pendingTxn, setPendingTxn] = useState<string | null>(null);

  // Settings State
  const [pushEnabled, setPushEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [dealsAlerts, setDealsAlerts] = useState(true);
  const [currentGps, setCurrentGps] = useState(
    user?.latitude && user?.longitude
      ? `${Number(user.latitude).toFixed(4)}°N, ${Number(user.longitude).toFixed(4)}°E (Saved Profile GPS)`
      : '21.1702°N, 72.8311°E (Surat, Gujarat)'
  );
  const [refreshingLocation, setRefreshingLocation] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('dukan_customer_notif_prefs').then((raw) => {
      if (raw) {
        try {
          const p = JSON.parse(raw);
          if (p.pushEnabled !== undefined) setPushEnabled(Boolean(p.pushEnabled));
          if (p.soundEnabled !== undefined) setSoundEnabled(Boolean(p.soundEnabled));
          if (p.dealsAlerts !== undefined) setDealsAlerts(Boolean(p.dealsAlerts));
        } catch {}
      }
    }).catch(() => {});
  }, []);

  const saveNotifPrefs = (next: { pushEnabled?: boolean; soundEnabled?: boolean; dealsAlerts?: boolean }) => {
    const merged = {
      pushEnabled: next.pushEnabled ?? pushEnabled,
      soundEnabled: next.soundEnabled ?? soundEnabled,
      dealsAlerts: next.dealsAlerts ?? dealsAlerts,
    };
    AsyncStorage.setItem('dukan_customer_notif_prefs', JSON.stringify(merged)).catch(() => {});
  };

  const handleTestNotification = async () => {
    try {
      const perm = await Notifications.requestPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission Needed', 'Please enable notification permission in Android Settings for LocalSetu Customer.');
        return;
      }
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'LocalSetu Live Alerts',
          importance: Notifications.AndroidImportance.MAX,
          sound: 'default',
          enableVibrate: true,
        });
      }
      await Notifications.scheduleNotificationAsync({
        content: {
          title: '🔔 LocalSetu Live Notifications Active!',
          body: 'You will receive instant alerts for shopkeeper messages, flash deals & open stores.',
          sound: soundEnabled ? 'default' : undefined,
        },
        trigger: null,
      });
    } catch (e: any) {
      Alert.alert('Notification Test', e?.message || 'Could not trigger local notification.');
    }
  };

  useEffect(() => {
    if (user) {
      setFullName(user.fullName || '');
      setPhoneNumber(user.phoneNumber || '');
      setAddress(user.address || '');
      if (user.latitude) setLatitude(String(user.latitude));
      if (user.longitude) setLongitude(String(user.longitude));
      if (user.avatar_url) setAvatarUrl(user.avatar_url);
    }
  }, [user]);

  const handlePickAvatar = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission Denied', 'Please allow gallery access to upload a profile avatar.');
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
        setUploadingAvatar(true);
        setPendingTxn('Uploading & syncing profile photo...');
        const asset = result.assets[0];
        const payload = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
        const uploadRes = await api.upload.image(payload, 'dukan-bari/avatars', avatarUrl);
        if (uploadRes?.url) {
          setAvatarUrl(uploadRes.url);
          await updateProfile({ avatar_url: uploadRes.url }).catch(() => {});
          Alert.alert('Avatar Updated', 'Profile avatar image updated and synced live!');
        }
      }
    } catch (e: any) {
      Alert.alert('Upload Notice', e.message || 'Failed to upload avatar');
    } finally {
      setUploadingAvatar(false);
      setPendingTxn(null);
    }
  };

  const handleSyncProfile = async () => {
    setSyncingProfile(true);
    setPendingTxn('Syncing latest account data...');
    try {
      await refreshUser();
    } finally {
      setSyncingProfile(false);
      setPendingTxn(null);
    }
  };

  const handleRefreshLocation = async () => {
    setRefreshingLocation(true);
    setPendingTxn('Syncing live device GPS coordinates...');
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Please grant location permissions to sync with nearby stores.');
        setRefreshingLocation(false);
        return;
      }
      const loc = await Location.getCurrentPositionAsync({});
      const latVal = loc.coords.latitude;
      const lngVal = loc.coords.longitude;
      setLatitude(String(latVal));
      setLongitude(String(lngVal));
      setCurrentGps(`${latVal.toFixed(4)}°N, ${lngVal.toFixed(4)}°E (Live GPS)`);
      Alert.alert('Location Updated', `Device GPS synced: ${latVal.toFixed(4)}, ${lngVal.toFixed(4)}`);
    } catch {
      setCurrentGps('21.1702°N, 72.8311°E (Katargam, Surat)');
    } finally {
      setRefreshingLocation(false);
      setPendingTxn(null);
    }
  };

  const handleSaveProfile = async () => {
    if (!fullName.trim()) {
      Alert.alert('Required', 'Please enter your Full Name');
      return;
    }
    setSaving(true);
    setPendingTxn('Saving profile & address updates...');
    const parsedLat = parseFloat(latitude) || 21.1702;
    const parsedLng = parseFloat(longitude) || 72.8311;
    const { error } = await updateProfile({
      fullName: fullName.trim(),
      phoneNumber: phoneNumber.trim(),
      address: address.trim(),
      latitude: parsedLat,
      longitude: parsedLng,
    });
    setSaving(false);
    setPendingTxn(null);
    if (error) {
      Alert.alert('Update Failed', error.message || 'Could not update profile');
    } else {
      setIsEditing(false);
      setCurrentGps(`${parsedLat.toFixed(4)}°N, ${parsedLng.toFixed(4)}°E (Saved Profile GPS)`);
      Alert.alert('Profile Saved', 'Your name, mobile number, address, and GPS coordinates have been saved!');
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      '⚠️ Delete Account Permanently?',
      'Are you absolutely sure you want to permanently delete your account?\n\nAll your profile details, chat conversations, messages, reverse enquiries, and reviews will be permanently wiped from the database across all tables. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Permanently Delete',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            setPendingTxn('Removing account & synced records...');
            const { error } = await deleteAccount();
            setDeleting(false);
            setPendingTxn(null);
            if (error) {
              Alert.alert('Deletion Notice', error.message || 'Failed to delete account. Please try again.');
            } else {
              Alert.alert('Account Deleted', 'Your account and all associated records have been permanently removed.');
            }
          },
        },
      ]
    );
  };

  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out and clear your session token?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log Out', style: 'destructive', onPress: () => signOut() },
      ]
    );
  };

  const { height: windowHeight, topInset, bottomInset, horizontalPad, contentMaxWidth, isSmallPhone, scaleFont } = useResponsive();
  const showBack = navigation?.canGoBack?.() ?? false;

  return (
    <View style={[styles.container, { minHeight: windowHeight }]}>
      <StatusBar barStyle="dark-content" backgroundColor={THEME.card} translucent={Platform.OS === 'android'} />
      {/* 1. Image-2 Style Minimal Light Profile Header */}
      <View style={[styles.headerBar, { paddingTop: topInset + 10 }]}>
        {showBack ? (
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
            accessibilityLabel="Back"
          >
            <ArrowLeft size={20} color={THEME.ink} />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 28 }} />
        )}
        <Text style={[styles.headerTitle, { fontSize: scaleFont(18) }]} numberOfLines={1}>Profile</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <TouchableOpacity
            onPress={handleSyncProfile}
            disabled={syncingProfile}
            style={{
              width: 32,
              height: 32,
              borderRadius: 10,
              backgroundColor: THEME.surfaceAlt,
              borderWidth: 1,
              borderColor: THEME.border,
              alignItems: 'center',
              justifyContent: 'center',
            }}
            accessibilityLabel="Sync Account Data"
          >
            {syncingProfile ? (
              <ActivityIndicator size="small" color={THEME.ink} />
            ) : (
              <RefreshCw size={15} color={THEME.ink} />
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerRightBtn}
            onPress={() => setIsEditing((v) => !v)}
          >
            <Text style={styles.headerRightText}>{isEditing ? 'Done' : 'Edit'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPad, paddingBottom: bottomInset + 28 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ width: '100%', maxWidth: contentMaxWidth, alignSelf: 'center' }}>
        {pendingTxn && <SyncTransactionBanner label={pendingTxn} />}
        {syncingProfile ? (
          <View style={{ marginBottom: 14 }}>
            <StoreListSkeleton count={1} />
          </View>
        ) : null}
        {/* 2. Image-2 Centered Avatar + Personal Info Card */}
        <View style={styles.avatarHero}>
          <View style={styles.avatarWrap}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatarImg} />
            ) : (
              <View style={styles.avatarBox}>
                <Text style={styles.avatarText}>
                  {(user?.fullName || 'Customer User')[0].toUpperCase()}
                </Text>
              </View>
            )}
            <TouchableOpacity
              style={styles.avatarCameraBadge}
              onPress={handlePickAvatar}
              disabled={uploadingAvatar}
            >
              {uploadingAvatar ? (
                <ActivityIndicator size="small" color={THEME.ink} />
              ) : (
                <Edit3 size={13} color={THEME.ink} />
              )}
            </TouchableOpacity>
          </View>
          <Text style={styles.heroUserName} numberOfLines={1}>{user?.fullName || 'Customer User'}</Text>
          <View style={styles.vipBadge}>
            <Sparkles size={10} color={THEME.amberDark} />
            <Text style={styles.vipBadgeText}>
              Account: {user?.accountStatus === 'inactive' ? 'Inactive' : 'Active'}
            </Text>
          </View>
        </View>

        <View style={styles.profileCard}>
          <View style={styles.personalInfoHead}>
            <Text style={styles.sectionTitle}>Personal info</Text>
            <TouchableOpacity onPress={() => setIsEditing(!isEditing)}>
              <Text style={styles.editLinkText}>{isEditing ? 'Cancel' : 'Edit'}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.infoRowItem}>
            <User size={16} color={THEME.muted} />
            <View style={{ flex: 1 }}>
              <Text style={styles.infoRowLabel}>Name</Text>
              <Text style={styles.infoRowVal}>{user?.fullName || 'Customer User'}</Text>
            </View>
          </View>

          <View style={styles.infoRowItem}>
            <ShieldCheck size={16} color={THEME.muted} />
            <View style={{ flex: 1 }}>
              <Text style={styles.infoRowLabel}>E-mail</Text>
              <Text style={styles.infoRowVal} numberOfLines={1}>{user?.email || 'customer@dukanbari.com'}</Text>
            </View>
          </View>

          <View style={styles.infoRowItem}>
            <Phone size={16} color={THEME.muted} />
            <View style={{ flex: 1 }}>
              <Text style={styles.infoRowLabel}>Phone number</Text>
              <Text style={styles.infoRowVal}>{user?.phoneNumber || '+91 9876543210'}</Text>
            </View>
          </View>

          <View style={[styles.infoRowItem, { borderBottomWidth: 0, paddingBottom: 0 }]}>
            <Home size={16} color={THEME.muted} />
            <View style={{ flex: 1 }}>
              <Text style={styles.infoRowLabel}>Home address</Text>
              <Text style={styles.infoRowVal} numberOfLines={2}>{user?.address || 'Tap Edit to set delivery address'}</Text>
            </View>
          </View>

          <View style={styles.idRow}>
            <Text style={styles.idLabel}>Account ID</Text>
            <Text style={[styles.idValue, { flexShrink: 1, marginLeft: 8 }]} numberOfLines={1} ellipsizeMode="middle">
              {user?.id || 'usr_customer_74a269b0'}
            </Text>
          </View>

          {/* EDIT FORM (Visible when isEditing === true) */}
          {isEditing && (
            <View style={styles.editFormBox}>
              <Text style={styles.editFormTitle}>Edit Profile & Delivery Address</Text>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Full Name</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Rahul Sharma"
                  value={fullName}
                  onChangeText={setFullName}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Mobile Phone Number</Text>
                <TextInput
                  style={styles.input}
                  placeholder="9876543210"
                  keyboardType="phone-pad"
                  value={phoneNumber}
                  onChangeText={setPhoneNumber}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Delivery Address (Home/Office)</Text>
                <TextInput
                  style={[styles.input, { height: 60, textAlignVertical: 'top' }]}
                  placeholder="Flat No, Building, Street, Area, City"
                  multiline
                  value={address}
                  onChangeText={setAddress}
                />
              </View>

              <View style={styles.coordRow}>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.inputLabel}>Latitude</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="21.1702"
                    keyboardType="numeric"
                    value={latitude}
                    onChangeText={setLatitude}
                  />
                </View>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.inputLabel}>Longitude</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="72.8311"
                    keyboardType="numeric"
                    value={longitude}
                    onChangeText={setLongitude}
                  />
                </View>
              </View>

              <View style={styles.editFormActions}>
                <TouchableOpacity
                  style={styles.syncGpsBtn}
                  onPress={handleRefreshLocation}
                  disabled={refreshingLocation}
                >
                  <MapPin size={14} color={THEME.crimson} />
                  <Text style={styles.syncGpsBtnText}>
                    {refreshingLocation ? 'Reading GPS...' : 'Use Device GPS'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.saveProfileBtn}
                  onPress={handleSaveProfile}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <>
                      <Save size={16} color="#ffffff" />
                      <Text style={styles.saveProfileBtnText}>Save Changes</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        {/* 3. Live Location & Radar Sync */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <MapPin size={18} color={THEME.crimson} />
            <Text style={styles.sectionTitle}>Neighborhood GPS Discovery</Text>
          </View>
          <Text style={styles.sectionSub}>
            Your active discovery radar uses this device location to detect stores within 5 km:
          </Text>
          <View style={styles.gpsBox}>
            <View style={styles.livePulseDot} />
            <Text style={styles.gpsText}>{currentGps}</Text>
          </View>
          <TouchableOpacity
            style={styles.refreshLocBtn}
            onPress={handleRefreshLocation}
            disabled={refreshingLocation}
          >
            <RotateCcw size={14} color={THEME.crimson} />
            <Text style={styles.refreshLocText}>
              {refreshingLocation ? 'Syncing device GPS...' : 'Refresh GPS Radar Location'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* 4. Push Notification Settings */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Bell size={18} color="#059669" />
            <Text style={styles.sectionTitle}>Push Notifications & Live Alerts</Text>
          </View>

          <View style={styles.settingRow}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.settingLabel}>Live Chat Messages</Text>
              <Text style={styles.settingSub}>Instant alerts when a shopkeeper replies or sends quotes</Text>
            </View>
            <Switch
              value={pushEnabled}
              onValueChange={(v) => { setPushEnabled(v); saveNotifPrefs({ pushEnabled: v }); }}
              trackColor={{ false: THEME.border, true: THEME.crimsonSoft }}
              thumbColor={pushEnabled ? THEME.crimson : '#f8fafc'}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.settingRow}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.settingLabel}>Sound & Vibration</Text>
              <Text style={styles.settingSub}>Play audio chime when dukandar accepts walk enquiry</Text>
            </View>
            <Switch
              value={soundEnabled}
              onValueChange={(v) => { setSoundEnabled(v); saveNotifPrefs({ soundEnabled: v }); }}
              trackColor={{ false: THEME.border, true: THEME.crimsonSoft }}
              thumbColor={soundEnabled ? THEME.crimson : '#f8fafc'}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.settingRow}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.settingLabel}>Flash Deals within 5 km</Text>
              <Text style={styles.settingSub}>Notify when neighborhood stores announce 20%+ discounts</Text>
            </View>
            <Switch
              value={dealsAlerts}
              onValueChange={(v) => { setDealsAlerts(v); saveNotifPrefs({ dealsAlerts: v }); }}
              trackColor={{ false: THEME.border, true: THEME.crimsonSoft }}
              thumbColor={dealsAlerts ? THEME.crimson : '#f8fafc'}
            />
          </View>

          <TouchableOpacity
            style={[styles.refreshLocBtn, { marginTop: 10 }]}
            onPress={handleTestNotification}
          >
            <Bell size={14} color={THEME.crimson} />
            <Text style={styles.refreshLocText}>Test Push Notification Alert Now</Text>
          </TouchableOpacity>
        </View>

        {/* 5. Account Actions */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <ShieldCheck size={18} color="#0f172a" />
            <Text style={styles.sectionTitle}>Dukan Bari Trust & Privacy</Text>
          </View>

          <TouchableOpacity
            style={styles.actionRow}
            onPress={() => Alert.alert('Privacy Policy', 'Dukan Bari respects your privacy. All location data is strictly used for radar store distance calculations.')}
          >
            <Text style={styles.actionText}>Privacy & Data Protection</Text>
            <ChevronRight size={16} color="#94a3b8" />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.actionRow}
            onPress={() => Alert.alert('Customer Care', 'Email: help@dukanbari.com\nWhatsApp Support: +91 9876543210')}
          >
            <Text style={styles.actionText}>Customer Support & WhatsApp Helpdesk</Text>
            <ChevronRight size={16} color="#94a3b8" />
          </TouchableOpacity>
        </View>

        {/* 6. Account Security & Danger Zone */}
        <View style={styles.dangerZoneCard}>
          <Text style={styles.dangerZoneTitle}>Account Management</Text>
          
          <TouchableOpacity style={styles.logoutBtn} onPress={handleSignOut}>
            <LogOut size={17} color="#0f172a" />
            <Text style={styles.logoutBtnText}>Log Out (Clear Device Session Token)</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.deleteAccountBtn}
            onPress={handleDeleteAccount}
            disabled={deleting}
          >
            {deleting ? (
              <ActivityIndicator size="small" color="#dc2626" />
            ) : (
              <>
                <Trash2 size={17} color="#dc2626" />
                <Text style={styles.deleteAccountBtnText}>Delete Account Permanently (Purge All Data)</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <Text style={styles.versionText}>Dukan Bari Customer v1.0.0 (Cloud SQL Active)</Text>
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
  headerBar: {
    backgroundColor: THEME.card,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
  },
  backBtn: {
    padding: 4,
  },
  headerTitle: {
    fontFamily: THEME.displayFont,
    color: THEME.ink,
    fontSize: 18,
    fontWeight: '700',
  },
  headerRightBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: THEME.surfaceAlt,
  },
  headerRightText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.ink,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  avatarHero: {
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 18,
  },
  heroUserName: {
    fontFamily: THEME.displayFont,
    fontSize: 20,
    fontWeight: '700',
    color: THEME.ink,
    marginTop: 10,
  },
  profileCard: {
    backgroundColor: THEME.card,
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: THEME.border,
    elevation: 2,
  },
  personalInfoHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  editLinkText: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.crimson,
  },
  infoRowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#F2EFE9',
  },
  infoRowLabel: {
    fontSize: 11,
    color: THEME.muted,
    fontWeight: '600',
  },
  infoRowVal: {
    fontSize: 13.5,
    color: THEME.ink,
    fontWeight: '700',
    marginTop: 1,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  avatarWrap: {
    width: 84,
    height: 84,
    borderRadius: 42,
    position: 'relative',
  },
  avatarImg: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 2.5,
    borderColor: THEME.card,
  },
  avatarCameraBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: THEME.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: THEME.border,
    elevation: 3,
  },
  avatarBox: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: THEME.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: THEME.displayFont,
    color: '#ffffff',
    fontSize: 30,
    fontWeight: '700',
  },
  userName: {
    fontSize: 16,
    fontWeight: '900',
    color: THEME.ink,
  },
  vipBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: THEME.amberSoft,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    marginTop: 4,
    borderWidth: 1,
    borderColor: '#F5DF98',
  },
  vipBadgeText: {
    fontSize: 10.5,
    color: THEME.amberDark,
    fontWeight: '800',
  },
  userPhone: {
    fontSize: 12,
    color: THEME.muted,
    marginTop: 2,
    fontWeight: '600',
  },
  userEmail: {
    fontSize: 11,
    color: THEME.muted,
    marginTop: 1,
  },
  idRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderColor: '#F2EFE9',
  },
  idLabel: {
    fontSize: 11,
    color: THEME.muted,
    fontWeight: '600',
  },
  idValue: {
    fontSize: 11,
    fontFamily: THEME.monoFont,
    color: THEME.ink,
    fontWeight: '700',
  },
  sectionCard: {
    backgroundColor: THEME.card,
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: THEME.border,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  sectionTitle: {
    fontFamily: THEME.displayFont,
    fontSize: 15,
    fontWeight: '700',
    color: THEME.ink,
  },
  sectionSub: {
    fontSize: 11.5,
    color: THEME.muted,
    marginBottom: 10,
    lineHeight: 16,
  },
  gpsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: THEME.bg,
    padding: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: THEME.border,
    marginBottom: 10,
  },
  livePulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: THEME.emerald,
  },
  gpsText: {
    fontSize: 12,
    fontFamily: THEME.monoFont,
    color: THEME.ink,
    fontWeight: '700',
  },
  refreshLocBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: THEME.border,
    backgroundColor: THEME.surfaceAlt,
  },
  refreshLocText: {
    fontSize: 12,
    color: THEME.ink,
    fontWeight: '800',
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  settingLabel: {
    fontSize: 13.5,
    fontWeight: '700',
    color: THEME.ink,
  },
  settingSub: {
    fontSize: 11,
    color: THEME.muted,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#F2EFE9',
    marginVertical: 4,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  actionText: {
    fontSize: 13,
    fontWeight: '600',
    color: THEME.inkSecondary,
  },
  userAddress: {
    fontSize: 11,
    color: THEME.crimson,
    fontWeight: '600',
    marginTop: 4,
  },
  editToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: THEME.surfaceAlt,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  editToggleBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: THEME.ink,
  },
  editFormBox: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#F2EFE9',
  },
  editFormTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: THEME.ink,
    marginBottom: 10,
  },
  inputGroup: {
    marginBottom: 10,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.muted,
    marginBottom: 4,
  },
  input: {
    backgroundColor: THEME.bg,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: THEME.ink,
  },
  coordRow: {
    flexDirection: 'row',
    gap: 10,
  },
  editFormActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 8,
  },
  syncGpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: THEME.border,
    backgroundColor: THEME.surfaceAlt,
  },
  syncGpsBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.ink,
  },
  saveProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: THEME.crimson,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
  },
  saveProfileBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  dangerZoneCard: {
    backgroundColor: THEME.card,
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#F4CFC9',
    gap: 8,
  },
  dangerZoneTitle: {
    fontFamily: THEME.displayFont,
    fontSize: 14,
    fontWeight: '700',
    color: THEME.ink,
    marginBottom: 4,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: THEME.surfaceAlt,
    borderWidth: 1,
    borderColor: THEME.border,
    paddingVertical: 12,
    borderRadius: 12,
  },
  logoutBtnText: {
    color: THEME.ink,
    fontSize: 13,
    fontWeight: '700',
  },
  deleteAccountBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: THEME.crimsonSoft,
    borderWidth: 1.2,
    borderColor: '#EFA9A0',
    paddingVertical: 12,
    borderRadius: 12,
  },
  deleteAccountBtnText: {
    color: THEME.crimson,
    fontSize: 13,
    fontWeight: '800',
  },
  versionText: {
    textAlign: 'center',
    fontSize: 11,
    color: THEME.muted,
    marginTop: 16,
  },
});

