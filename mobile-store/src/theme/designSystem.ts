import { Platform } from 'react-native';

/**
 * Shared Editorial & Hyperlocal Design System for LocalSetu (Customer & Partner Apps)
 * Combines warm cream/stone editorial surfaces, crisp serif display typography,
 * Neobank-clean profile/billing cards, and amber/terracotta accents.
 */
export const THEME = {
  // Core Canvas & Surfaces (Images 1, 2, 3)
  bg: '#F6F5F0',          // Warm stone/cream off-white canvas
  card: '#FFFFFF',        // Crisp pure white cards & bottom bars
  surfaceAlt: '#EFECE6',  // Soft linen/taupe product backdrop (Image 3)
  surfaceMuted: '#F1EFEA',// Subtle pill & icon frame
  border: '#E6E3DC',      // Hairline warm border

  // Ink & Typography
  ink: '#1A1918',         // Deep charcoal/espresso ink
  inkSecondary: '#4B4843',
  inkSoft: '#4B4843',
  muted: '#78736A',
  mutedLight: '#9E998F',
  inkInverse: '#FFFFFF',

  // Brand & Status Accents (Image 1 Amber, Image 2 Emerald/Obsidian, Image 3 Terracotta)
  crimson: '#C63D2F',     // Primary editorial CTA & active bottom tab accent (Image 3)
  crimsonSoft: '#FDF1EF',
  amber: '#F4C542',       // Delivery/Hero card & live status highlight (Image 1)
  amberDark: '#9A6E04',
  amberSoft: '#FEF8E6',
  emerald: '#1F8A5B',     // Live open / active plan / captured badge
  emeraldSoft: '#EAF6F0',
  danger: '#C63D2F',
  dangerSoft: '#FEF2F2',

  // Map Surfaces (Image 1 warm cartographic palette)
  mapBg: '#EAECE4',
  mapRoad: '#D8DAD0',
  mapPark: '#DCE8D5',
  mapWater: '#D5E5EE',

  // Fonts (Editorial serif display from Image 3 + clean sans UI body)
  displayFont: Platform.select({
    ios: 'Georgia',
    android: 'serif',
    default: 'Georgia, serif',
  }),
  bodyFont: Platform.select({
    ios: 'System',
    android: 'sans-serif',
    default: 'System',
  }),
  monoFont: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    default: 'monospace',
  }),
} as const;

export const RADIUS = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  pill: 999,
} as const;
