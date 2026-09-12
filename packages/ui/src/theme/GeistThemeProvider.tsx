import type { ReactNode } from 'react';
import { Theme } from '@astryxdesign/core/theme';
import { ModalLeakGuard } from '../components/ModalLeakGuard';
import { geistTheme } from './geist-theme';

export interface GeistThemeProviderProps {
  children: ReactNode;
}

/**
 * Applies the QHXH Geist theme to Astryx components.
 *
 * Usage:
 * ```tsx
 * <GeistThemeProvider>
 *   <App />
 * </GeistThemeProvider>
 * ```
 */
export function GeistThemeProvider({ children }: GeistThemeProviderProps) {
  return (
    <Theme theme={geistTheme} mode="light">
      <ModalLeakGuard />
      {children}
    </Theme>
  );
}
