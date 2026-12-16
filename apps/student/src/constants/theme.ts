/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#0a0a0a',
    background: '#ffffff',
    backgroundElement: '#f5f5f5',
    backgroundSelected: '#e5e5e5',
    textSecondary: '#737373',
    primary: '#047857',
    primaryForeground: '#ffffff',
    border: '#e5e5e5',
    destructive: '#e7000b',
    warning: '#f59e0b',
  },
  dark: {
    text: '#fafafa',
    background: '#0a0a0a',
    backgroundElement: '#262626',
    backgroundSelected: '#333333',
    textSecondary: '#a3a3a3',
    primary: '#10b981',
    primaryForeground: '#052e1f',
    border: '#2e2e2e',
    destructive: '#ff6467',
    warning: '#fbbf24',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;

export const Gradients = {
  light: {
    hero: ['#064e3b', '#047857', '#10b981'],
    button: ['#047857', '#059669'],
  },
  dark: {
    hero: ['#022c22', '#065f46', '#059669'],
    button: ['#10b981', '#34d399'],
  },
} as const;
