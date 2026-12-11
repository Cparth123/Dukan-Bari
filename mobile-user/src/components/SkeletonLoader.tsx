import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, ViewStyle } from 'react-native';
import { RefreshCw } from 'lucide-react-native';
import { THEME, RADIUS } from '../theme/designSystem';

export function SkeletonBox({
  width = '100%',
  height = 16,
  borderRadius = 8,
  style,
}: {
  width?: number | `${number}%`;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}) {
  const pulse = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 650, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.45, duration: 650, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.View
      style={[
        {
          width: width as any,
          height,
          borderRadius,
          backgroundColor: THEME.surfaceAlt,
          opacity: pulse,
        },
        style,
      ]}
    />
  );
}

export function StoreListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <View style={{ gap: 14, marginTop: 6 }}>
      {Array.from({ length: count }).map((_, idx) => (
        <View key={idx} style={styles.card}>
          <SkeletonBox height={74} borderRadius={12} style={{ marginBottom: 12 }} />
          <View style={styles.rowBetween}>
            <SkeletonBox width="38%" height={20} borderRadius={99} />
            <SkeletonBox width={54} height={20} borderRadius={99} />
          </View>
          <SkeletonBox width="78%" height={14} style={{ marginTop: 10 }} />
          <View style={styles.chipsRow}>
            <SkeletonBox width="47%" height={36} borderRadius={8} />
            <SkeletonBox width="47%" height={36} borderRadius={8} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function ProductGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <View style={styles.gridWrap}>
      {Array.from({ length: count }).map((_, idx) => (
        <View key={idx} style={styles.gridCard}>
          <SkeletonBox height={145} borderRadius={12} />
          <SkeletonBox width="75%" height={14} style={{ marginTop: 8 }} />
          <SkeletonBox width="42%" height={14} style={{ marginTop: 6 }} />
        </View>
      ))}
    </View>
  );
}

export function SyncTransactionBanner({ label = 'Syncing pending changes with Cloud DB...' }: { label?: string }) {
  return (
    <View style={styles.syncBanner}>
      <RefreshCw size={13} color={THEME.ink} />
      <Text style={styles.syncText} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: THEME.card,
    borderRadius: RADIUS.xl,
    padding: 14,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  chipsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  gridCard: {
    width: '48%',
    marginBottom: 8,
  },
  syncBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: THEME.amberSoft,
    borderWidth: 1,
    borderColor: '#EAD07A',
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 12,
  },
  syncText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.ink,
    flex: 1,
  },
});
