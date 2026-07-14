import { defineTheme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';

/**
 * Geist theme for Astryx.
 *
 * Maps the QHXH design tokens from design.md to Astryx CSS custom properties.
 * This theme extends the Astryx neutral theme and overrides only the values
 * that differ from Geist.
 *
 * The project currently ships a single Light theme; dark mode values can be
 * added later when /design.dark.md is authored.
 */
export const geistTheme = defineTheme({
  name: 'geist',
  extends: neutralTheme,
  tokens: {
    // Primary text / icons
    '--color-text-primary': '#171717',
    '--color-icon-primary': '#171717',

    // Secondary text / icons
    '--color-text-secondary': '#4d4d4d',
    '--color-icon-secondary': '#4d4d4d',

    // Accent (links, focus, success states)
    '--color-accent': '#006bff',
    '--color-text-accent': '#006bff',
    '--color-icon-accent': '#006bff',
    '--color-accent-muted': '#006bff1a',
    '--color-on-accent': '#ffffff',

    // Backgrounds
    '--color-background-surface': '#ffffff',
    '--color-background-body': '#fafafa',
    '--color-background-card': '#ffffff',
    '--color-background-popover': '#ffffff',
    '--color-background-muted': '#f2f2f2',

    // Neutral / border
    '--color-neutral': '#0000000d',
    '--color-border': '#00000014',
    '--color-border-emphasized': '#00000036',

    // State
    '--color-overlay': '#00000066',
    '--color-overlay-hover': '#0000000d',
    '--color-overlay-pressed': '#0000001a',

    // Status
    '--color-success': '#28a948',
    '--color-success-muted': '#28a9481a',
    '--color-on-success': '#ffffff',
    '--color-error': '#ea001d',
    '--color-error-muted': '#ea001d1a',
    '--color-on-error': '#ffffff',
    '--color-warning': '#ffae00',
    '--color-warning-muted': '#ffae001a',
    '--color-on-warning': '#171717',

    // Radius
    '--radius-inner': '6px',
    '--radius-element': '6px',
    '--radius-container': '12px',
    '--radius-page': '16px',

    // Typography
    '--font-family-body':
      'Geist Sans, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    '--font-family-heading':
      'Geist Sans, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    '--font-family-code':
      'Geist Mono, ui-monospace, "SF Mono", Monaco, Consolas, "Liberation Mono", "Courier New", monospace',

    // Motion
    '--duration-fast': '150ms',
    '--duration-fast-min': '130ms',
    '--duration-fast-max': '200ms',
    '--duration-medium': '200ms',
    '--duration-medium-min': '180ms',
    '--duration-medium-max': '250ms',
    '--duration-slow': '300ms',
    '--duration-slow-min': '250ms',
    '--duration-slow-max': '350ms',
    '--ease-standard': 'cubic-bezier(0.175, 0.885, 0.32, 1.1)',
  },
  components: {
    button: {
      base: {
        fontWeight: '500',
      },
    },
  },
});

export type GeistTheme = typeof geistTheme;
