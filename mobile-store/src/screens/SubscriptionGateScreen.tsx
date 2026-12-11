import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, StatusBar, Platform, ActivityIndicator } from 'react-native';
import { RefreshCw, LogOut, AlertTriangle, Crown } from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';
import { useResponsive } from '../utils/responsive';
import PartnerSubscriptionSection from '../components/PartnerSubscriptionSection';
import { DashboardCardSkeleton, SyncTransactionBanner } from '../components/SkeletonLoader';
import { THEME, RADIUS } from '../theme/designSystem';

export default function SubscriptionGateScreen() {
  const {
    store,
    subscription,
    signOut,
    refreshSubscription,
    syncSubscription,
    activateSubscription,
  } = useAuth();
  const { topInset, bottomInset, horizontalPad, contentMaxWidth } = useResponsive();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshSubscription();
    } finally {
      setRefreshing(false);
    }
  };

  const isDeactivated = subscription?.status === 'deactivated';

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={THEME.card} translucent={Platform.OS === 'android'} />

      {/* Top Header with Sync Button Right Top Corner & Back to Login */}
      <View style={[styles.header, { paddingTop: topInset + 10, paddingHorizontal: horizontalPad }]}>
        <View style={{ flex: 1, minWidth: 0, marginRight: 10 }}>
          <Text style={styles.brandOverline}>PARTNER ACCESS GATE</Text>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {store?.storeName || 'LocalSetu Partner'}
          </Text>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.syncIconBtn} onPress={handleRefresh} disabled={refreshing}>
            {refreshing ? (
              <ActivityIndicator size="small" color={THEME.ink} />
            ) : (
              <RefreshCw size={17} color={THEME.ink} />
            )}
          </TouchableOpacity>
          <TouchableOpacity style={styles.loginBackBtn} onPress={signOut}>
            <LogOut size={15} color={THEME.crimson} />
            <Text style={styles.loginBackText}>Login</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingHorizontal: horizontalPad, paddingBottom: bottomInset + 28 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ width: '100%', maxWidth: contentMaxWidth, alignSelf: 'center' }}>
          {/* Sync / Pending Transaction Banner & Skeleton */}
          {refreshing ? (
            <View style={{ marginBottom: 14 }}>
              <SyncTransactionBanner label="Syncing subscription status with server..." />
              <View style={{ marginTop: 10 }}>
                <DashboardCardSkeleton />
              </View>
            </View>
          ) : null}

          {/* Alert Banner Explaining Why Dashboard Is Locked */}
          <View style={styles.alertCard}>
            <View style={styles.alertIconCircle}>
              {isDeactivated ? (
                <AlertTriangle size={20} color={THEME.crimson} />
              ) : (
                <Crown size={20} color={THEME.crimson} />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.alertTitle}>
                {isDeactivated
                  ? 'Subscription Plan Deactivated'
                  : 'Active Subscription Required to Open Dashboard'}
              </Text>
              <Text style={styles.alertDesc}>
                {isDeactivated
                  ? subscription?.deactivation_reason ||
                    'Your partner subscription was deactivated by Admin. Choose or renew a plan below to unlock Merchant Studio.'
                  : 'Your 7-day partner trial or previous plan is not active. Complete Razorpay checkout below or tap Refresh Status after payment verification.'}
              </Text>
            </View>
          </View>

          <PartnerSubscriptionSection
            subscription={subscription}
            onActivatePlan={activateSubscription}
            onSyncSubscription={syncSubscription}
            onRefreshSubscription={refreshSubscription}
            storeName={store?.storeName}
          />
        </View>
      </ScrollView>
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
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandOverline: {
    fontSize: 10,
    fontWeight: '800',
    color: THEME.crimson,
    letterSpacing: 0.7,
  },
  headerTitle: {
    fontFamily: THEME.displayFont,
    fontSize: 20,
    fontWeight: '700',
    color: THEME.ink,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  syncIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: THEME.surfaceAlt,
    borderWidth: 1,
    borderColor: THEME.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: THEME.crimsonSoft,
    borderWidth: 1,
    borderColor: '#F3C7C1',
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 99,
  },
  loginBackText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.crimson,
  },
  scrollContent: {
    paddingTop: 14,
  },
  alertCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: THEME.crimsonSoft,
    borderWidth: 1,
    borderColor: '#F3C7C1',
    borderRadius: RADIUS.xl,
    padding: 15,
    marginBottom: 14,
  },
  alertIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertTitle: {
    fontFamily: THEME.displayFont,
    fontSize: 16,
    fontWeight: '700',
    color: THEME.ink,
  },
  alertDesc: {
    fontSize: 12.5,
    color: '#572420',
    lineHeight: 18,
    marginTop: 4,
  },
});
