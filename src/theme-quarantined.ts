import { colors } from './colors';
import { applyCSSProperties, setCSSProperties } from './lib/theme-utils';

// Quarantined theme token fix - better Radix Theme alignment
// This version uses proper alpha overlays for Radix gray tokens
// and preserves the existing theme.ts for easy revert
export const createQuarantinedThemeCSS = () => {
  const root = document.documentElement;
  
  // Apply all color tokens as CSS custom properties
  applyCSSProperties(root, colors);

  // Map Radix gray scale to properly aligned alpha values
  // instead of solid colors for better component compatibility
  setCSSProperties(root, {
    'gray-1': colors.background.primary,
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

  // Properly aligned alpha overlays for built-in components
  setCSSProperties(root, {
    'gray-a1': 'rgba(255, 255, 255, 0.02)',
    'gray-a2': 'rgba(255, 255, 255, 0.04)',
    'gray-a3': 'rgba(255, 255, 255, 0.06)',
    'gray-a4': 'rgba(255, 255, 255, 0.08)',
    'gray-a5': 'rgba(255, 255, 255, 0.10)',
    'gray-a6': 'rgba(255, 255, 255, 0.12)',
    'gray-a7': 'rgba(255, 255, 255, 0.14)',
    'gray-a8': 'rgba(255, 255, 255, 0.16)',
    'gray-a9': 'rgba(255, 255, 255, 0.18)',
    'gray-a10': 'rgba(255, 255, 255, 0.20)',
    'gray-a11': 'rgba(255, 255, 255, 0.22)',
    'gray-a12': 'rgba(255, 255, 255, 0.24)',
  });

  // Green accent colors (Costa scale approximation) 
  // Better aligned to Radix semantic scale expectations
  setCSSProperties(root, {
    'green-1': colors.background.primary2,
    'green-2': colors.background.secondary,
    'green-3': colors.interactiveHover,   
    'green-4': colors.interactiveFocus,   
    'green-5': colors.interactiveActive,  
    'green-6': colors.accent.primary,
    'green-7': colors.accent.primary,
    'green-8': colors.accent.primary,
    'green-9': colors.accent.primary,
    'green-10': colors.jellybeans.highland,
    'green-11': colors.pastel.sage,
    'green-12': colors.pastel.cotton,
  });

  // Alpha overlays for green that work with Radix components
  setCSSProperties(root, {
    'green-a1': 'rgba(85, 102, 51, 0.02)',
    'green-a2': 'rgba(85, 102, 51, 0.04)',
    'green-a3': 'rgba(85, 102, 51, 0.06)',
    'green-a4': 'rgba(85, 102, 51, 0.08)',
    'green-a5': 'rgba(85, 102, 51, 0.10)',
    'green-a6': 'rgba(85, 102, 51, 0.12)',
    'green-a7': 'rgba(85, 102, 51, 0.14)',
    'green-a8': 'rgba(85, 102, 51, 0.16)',
    'green-a9': 'rgba(85, 102, 51, 0.18)',
    'green-a10': 'rgba(85, 102, 51, 0.20)',
    'green-a11': 'rgba(85, 102, 51, 0.22)',
    'green-a12': 'rgba(85, 102, 51, 0.24)',
  });

  // Set custom font family for Radix Theme
  setCSSProperties(root, {
    'font-family': "'Fira Code', 'SF Mono', 'Monaco', 'Cascadia Code', 'Roboto Mono', monospace"
  });

  // Semantic surface/panel colors (used by overlays like dropdowns)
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
