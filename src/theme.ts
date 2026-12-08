import { useColorScheme } from 'react-native';

/**
 * Design rules (kept deliberately simple):
 * - Large text and large touch targets (min 56pt) so the app works with gloves,
 *   in turbulence, or at a glance.
 * - High contrast, light and dark themes.
 * - System font scaling is never disabled, so iOS "Larger Text" settings apply.
 */
export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;
export const minTouch = 56;

export const fontSize = {
  body: 18,
  label: 16,
  title: 28,
  heading: 22,
  button: 20,
} as const;

const light = {
  background: '#FFFFFF',
  surface: '#F2F4F7',
  text: '#0B0F14',
  textMuted: '#4A5562',
  border: '#C9D1DA',
  primary: '#0B5FFF',
  onPrimary: '#FFFFFF',
  danger: '#C0262D',
  onDanger: '#FFFFFF',
  warningBg: '#FFF4D6',
  warningText: '#5C4300',
  recording: '#C0262D',
};

const dark: typeof light = {
  background: '#0B0F14',
  surface: '#1A2028',
  text: '#F4F6F8',
  textMuted: '#A9B4C0',
  border: '#36414D',
  primary: '#5B95FF',
  onPrimary: '#0B0F14',
  danger: '#FF6B6F',
  onDanger: '#0B0F14',
  warningBg: '#3A2F0A',
  warningText: '#FFE7A3',
  recording: '#FF6B6F',
};

export type Colors = typeof light;

export function useColors(): Colors {
  return useColorScheme() === 'dark' ? dark : light;
}
