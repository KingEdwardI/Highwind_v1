import { colors } from './colors';
import { applyCSSProperties, setCSSProperties } from './lib/theme-utils';

// Create CSS custom properties for Radix theme
export const createThemeCSS = () => {
  const root = document.documentElement;
  
  // Apply all color tokens as CSS custom properties
  applyCSSProperties(root, colors);

  // Map specific Radix variables to our colors
  // Use super dark green as the app background
  setCSSProperties(root, {
    'gray-1': colors.background.primary2,
    'gray-2': colors.background.secondary,
    'gray-3': colors.background.tertiary,
    'gray-4': colors.background.overlay,
    'gray-5': colors.foreground.muted,
    'gray-6': colors.foreground.tertiary,
    'gray-7': colors.foreground.secondary,
    'gray-8': colors.foreground.primary,
    'gray-9': colors.foreground.primary,
    'gray-10': colors.foreground.primary,
    'gray-11': colors.foreground.primary,
    'gray-12': colors.foreground.primary,
  });

  // Green accent colors (Costa scale approximation)
  // Lower numbers are softer tints used for subtle backgrounds/soft variants
  setCSSProperties(root, {
    'green-1': colors.background.primary2,
    'green-2': colors.background.secondary,
    'green-3': colors.interactiveHover,   // subtle tint
    'green-4': colors.interactiveFocus,   // stronger tint
    'green-5': colors.interactiveActive,  // active tint
    // Mid steps remain close to the base Costa tone
    'green-6': colors.accent.primary,
    'green-7': colors.accent.primary,
    'green-8': colors.accent.primary,
    // 9 is the primary solid background color used by solid buttons
    'green-9': colors.accent.primary,
    // 10/11 are foreground on green solids; choose lighter readable tones
    'green-10': colors.jellybeans.highland,
    'green-11': colors.pastel.sage,
    // 12 is highest-contrast text on green
    'green-12': colors.pastel.cotton,
  });

  // (Using Radix default red scale)

  // Set custom font family for Radix Theme
  setCSSProperties(root, {
    'font-family': "'Fira Code', 'SF Mono', 'Monaco', 'Cascadia Code', 'Roboto Mono', monospace"
  });

  // Border colors (alpha variants for Radix components)
  setCSSProperties(root, {
    'gray-a1': colors.borderSubtle,
    'gray-a2': colors.borderDefault,
    'gray-a3': colors.borderEmphasis,
    'gray-a4': colors.borderDefault,
    'gray-a5': colors.borderDefault,
    'gray-a6': colors.borderDefault,
    'gray-a7': colors.borderDefault,
    'gray-a8': colors.borderDefault,
    'gray-a9': colors.borderDefault,
    'gray-a10': colors.borderDefault,
    'gray-a11': colors.borderDefault,
    'gray-a12': colors.borderDefault,
  });

  // Semantic surface/panel colors (used by overlays like dropdowns)
  // Dark, mossy panel with coconut text and costa/dell accents
  setCSSProperties(root, {
    'color-surface': colors.jellybeans.forest,
    'color-panel': colors.jellybeans.forest,
    'color-overlay': colors.background.overlay,
    'color-surface-text': colors.jellybeans.coconut,
  });

  // Dropdown-specific tokens (neutral dark grey variant)
  setCSSProperties(root, {
    'dropdown-bg': colors.background.secondary,
    'dropdown-border': colors.borderSubtle,
    'dropdown-text': colors.foreground.primary,
    'dropdown-muted': colors.foreground.tertiary,
    'dropdown-separator': colors.borderSubtle,
    // Neutral overlays for states
    'dropdown-hover': 'rgba(255, 255, 255, 0.06)',
    'dropdown-focus': 'rgba(255, 255, 255, 0.08)',
    'dropdown-active': 'rgba(255, 255, 255, 0.12)',
  });

  // Layout sizing tokens
  setCSSProperties(root, {
    'size-sidebar': '240px',
    'size-header': '80px',
    'size-statusbar': '40px',
    'size-input-min': '56px',
  });

  // Spacing tokens
  setCSSProperties(root, {
    'space-page-x': '24px',
    'space-page-y': '24px',
  });

  // Z-index tokens
  setCSSProperties(root, {
    'z-overlay': '1000',
    'z-fab': '850',
  });

  // Scrollbar / gutter tokens
  setCSSProperties(root, {
    'size-scrollbar': '12px',
    'gutter-scrollbar': '12px',
  });
};

// Export colors for direct use
export { colors };
