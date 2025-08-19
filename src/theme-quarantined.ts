import { colors } from './colors';

// Quarantined theme token fix - better Radix Theme alignment
// This version uses proper alpha overlays for Radix gray tokens
// and preserves the existing theme.ts for easy revert
export const createQuarantinedThemeCSS = () => {
  const root = document.documentElement;
  
  // Set CSS custom properties for all colors
  Object.entries(colors).forEach(([key, value]) => {
    if (typeof value === 'string') {
      root.style.setProperty(`--${key}`, value);
    } else if (typeof value === 'object') {
      Object.entries(value).forEach(([subKey, subValue]) => {
        root.style.setProperty(`--${key}-${subKey}`, subValue);
      });
    }
  });

  // Map Radix gray scale to properly aligned alpha values
  // instead of solid colors for better component compatibility
  root.style.setProperty('--gray-1', colors.background.primary);
  root.style.setProperty('--gray-2', colors.background.secondary);
  root.style.setProperty('--gray-3', colors.background.tertiary);
  root.style.setProperty('--gray-4', colors.background.overlay);
  root.style.setProperty('--gray-5', colors.foreground.muted);
  root.style.setProperty('--gray-6', colors.foreground.tertiary);
  root.style.setProperty('--gray-7', colors.foreground.secondary);
  root.style.setProperty('--gray-8', colors.foreground.primary);
  root.style.setProperty('--gray-9', colors.foreground.primary);
  root.style.setProperty('--gray-10', colors.foreground.primary);
  root.style.setProperty('--gray-11', colors.foreground.primary);
  root.style.setProperty('--gray-12', colors.foreground.primary);

  // Properly aligned alpha overlays for built-in components
  root.style.setProperty('--gray-a1', 'rgba(255, 255, 255, 0.02)');
  root.style.setProperty('--gray-a2', 'rgba(255, 255, 255, 0.04)');
  root.style.setProperty('--gray-a3', 'rgba(255, 255, 255, 0.06)');
  root.style.setProperty('--gray-a4', 'rgba(255, 255, 255, 0.08)');
  root.style.setProperty('--gray-a5', 'rgba(255, 255, 255, 0.10)');
  root.style.setProperty('--gray-a6', 'rgba(255, 255, 255, 0.12)');
  root.style.setProperty('--gray-a7', 'rgba(255, 255, 255, 0.14)');
  root.style.setProperty('--gray-a8', 'rgba(255, 255, 255, 0.16)');
  root.style.setProperty('--gray-a9', 'rgba(255, 255, 255, 0.18)');
  root.style.setProperty('--gray-a10', 'rgba(255, 255, 255, 0.20)');
  root.style.setProperty('--gray-a11', 'rgba(255, 255, 255, 0.22)');
  root.style.setProperty('--gray-a12', 'rgba(255, 255, 255, 0.24)');

  // Green accent colors (Costa scale approximation) 
  // Better aligned to Radix semantic scale expectations
  root.style.setProperty('--green-1', colors.background.primary2);
  root.style.setProperty('--green-2', colors.background.secondary);
  root.style.setProperty('--green-3', colors.interactiveHover);   
  root.style.setProperty('--green-4', colors.interactiveFocus);   
  root.style.setProperty('--green-5', colors.interactiveActive);  
  root.style.setProperty('--green-6', colors.accent.primary);
  root.style.setProperty('--green-7', colors.accent.primary);
  root.style.setProperty('--green-8', colors.accent.primary);
  root.style.setProperty('--green-9', colors.accent.primary);
  root.style.setProperty('--green-10', colors.jellybeans.highland);
  root.style.setProperty('--green-11', colors.pastelSage);
  root.style.setProperty('--green-12', colors.pastelCotton);

  // Alpha overlays for green that work with Radix components
  root.style.setProperty('--green-a1', 'rgba(85, 102, 51, 0.02)');
  root.style.setProperty('--green-a2', 'rgba(85, 102, 51, 0.04)');
  root.style.setProperty('--green-a3', 'rgba(85, 102, 51, 0.06)');
  root.style.setProperty('--green-a4', 'rgba(85, 102, 51, 0.08)');
  root.style.setProperty('--green-a5', 'rgba(85, 102, 51, 0.10)');
  root.style.setProperty('--green-a6', 'rgba(85, 102, 51, 0.12)');
  root.style.setProperty('--green-a7', 'rgba(85, 102, 51, 0.14)');
  root.style.setProperty('--green-a8', 'rgba(85, 102, 51, 0.16)');
  root.style.setProperty('--green-a9', 'rgba(85, 102, 51, 0.18)');
  root.style.setProperty('--green-a10', 'rgba(85, 102, 51, 0.20)');
  root.style.setProperty('--green-a11', 'rgba(85, 102, 51, 0.22)');
  root.style.setProperty('--green-a12', 'rgba(85, 102, 51, 0.24)');

  // Set custom font family for Radix Theme
  root.style.setProperty('--font-family', "'Fira Code', 'SF Mono', 'Monaco', 'Cascadia Code', 'Roboto Mono', monospace");

  // Semantic surface/panel colors (used by overlays like dropdowns)
  root.style.setProperty('--color-surface', colors.jellybeans.forest);
  root.style.setProperty('--color-panel', colors.jellybeans.forest);
  root.style.setProperty('--color-overlay', colors.background.overlay);
  root.style.setProperty('--color-surface-text', colors.jellybeans.coconut);

  // Dropdown-specific tokens (neutral dark grey variant)
  root.style.setProperty('--dropdown-bg', colors.background.secondary);
  root.style.setProperty('--dropdown-border', colors.borderSubtle);
  root.style.setProperty('--dropdown-text', colors.foreground.primary);
  root.style.setProperty('--dropdown-muted', colors.foreground.tertiary);
  root.style.setProperty('--dropdown-separator', colors.borderSubtle);
  root.style.setProperty('--dropdown-hover', 'rgba(255, 255, 255, 0.06)');
  root.style.setProperty('--dropdown-focus', 'rgba(255, 255, 255, 0.08)');
  root.style.setProperty('--dropdown-active', 'rgba(255, 255, 255, 0.12)');

  // Layout sizing tokens
  root.style.setProperty('--size-sidebar', '240px');
  root.style.setProperty('--size-header', '80px');
  root.style.setProperty('--size-statusbar', '40px');
  root.style.setProperty('--size-input-min', '56px');

  // Spacing tokens
  root.style.setProperty('--space-page-x', '24px');
  root.style.setProperty('--space-page-y', '24px');

  // Z-index tokens
  root.style.setProperty('--z-overlay', '1000');
  root.style.setProperty('--z-fab', '850');

  // Scrollbar / gutter tokens
  root.style.setProperty('--size-scrollbar', '12px');
  root.style.setProperty('--gutter-scrollbar', '12px');
};

// Export colors for direct use
export { colors };
