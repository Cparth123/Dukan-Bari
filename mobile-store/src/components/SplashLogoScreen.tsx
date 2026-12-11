import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing, StatusBar, Platform } from 'react-native';
import { Store, ShieldCheck } from 'lucide-react-native';
import { THEME } from '../theme/designSystem';

export default function SplashLogoScreen({
  title = 'LocalSetu Partner',
  subtitle = 'Verifying session & subscription plan...',
}: {
  title?: string;
  subtitle?: string;
}) {
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const spinAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    const spinLoop = Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 3600,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    pulseLoop.start();
    spinLoop.start();

    return () => {
      pulseLoop.stop();
      spinLoop.stop();
    };
  }, [pulseAnim, spinAnim]);

  const logoScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.95, 1.07],
  });

  const ringScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.24],
  });

  const ringOpacity = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.55, 0.12],
  });

  const spin = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={THEME.bg} translucent={Platform.OS === 'android'} />

      <View style={styles.logoStage}>
        <Animated.View
          style={[
            styles.outerHalo,
            {
              opacity: ringOpacity,
              transform: [{ scale: ringScale }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.dashedOrbit,
            {
              transform: [{ rotate: spin }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.logoBadge,
            {
              transform: [{ scale: logoScale }],
            },
          ]}
        >
          <Store size={38} color={THEME.ink} />
        </Animated.View>
      </View>

      <Text style={styles.brandTitle}>{title}</Text>
      <Text style={styles.brandTagline}>Merchant Studio • Live Counter Control</Text>

      <View style={styles.statusPill}>
        <ShieldCheck size={14} color={THEME.crimson} />
        <Text style={styles.statusText}>{subtitle}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  logoStage: {
    width: 140,
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  outerHalo: {
    position: 'absolute',
    width: 118,
    height: 118,
    borderRadius: 59,
    backgroundColor: THEME.amber,
  },
  dashedOrbit: {
    position: 'absolute',
    width: 126,
    height: 126,
    borderRadius: 63,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: THEME.crimson,
    opacity: 0.45,
  },
  logoBadge: {
    width: 86,
    height: 86,
    borderRadius: 28,
    backgroundColor: THEME.amber,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: THEME.ink,
    shadowColor: THEME.ink,
    shadowOpacity: 0.14,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  brandTitle: {
    fontFamily: THEME.displayFont,
    fontSize: 30,
    fontWeight: '700',
    color: THEME.ink,
    letterSpacing: -0.4,
  },
  brandTagline: {
    fontSize: 13,
    color: THEME.muted,
    fontWeight: '600',
    marginTop: 4,
    marginBottom: 22,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: THEME.card,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  statusText: {
    fontSize: 12,
    color: THEME.ink,
    fontWeight: '700',
  },
});
