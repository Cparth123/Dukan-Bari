import { Platform, StatusBar, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const isSmallPhone = width < 360;
  const isTablet = width >= 600;
  const isLandscape = width > height;

  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 24) : 0
  );
  const bottomInset = Math.max(insets.bottom, 12);

  const scaleFont = (size: number) => {
    const factor = isSmallPhone ? 0.92 : isTablet ? 1.08 : 1;
    return Math.round(size * factor * 10) / 10;
  };

  return {
    width,
    height,
    isSmallPhone,
    isTablet,
    isLandscape,
    topInset,
    bottomInset,
    horizontalPad: isSmallPhone ? 10 : isTablet ? 20 : 14,
    contentMaxWidth: isTablet ? 760 : undefined,
    authCardMaxWidth: 480,
    modalMaxWidth: 540,
    scaleFont,
  };
}
