import { colors } from './colors';

// Create CSS custom properties for Radix theme
export const createThemeCSS = () => {
  const root = document.documentElement;
  
  // Set CSS custom properties
  Object.entries(colors).forEach(([key, value]) => {
    if (typeof value === 'string') {
      root.style.setProperty(`--${key}`, value);
    } else if (typeof value === 'object') {
      Object.entries(value).forEach(([subKey, subValue]) => {
        root.style.setProperty(`--${key}-${subKey}`, subValue);
      });
    }
  });

  // Map specific Radix variables to our colors
  // Use super dark green as the app background
  root.style.setProperty('--gray-1', colors.background.primary2);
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

  // Green accent colors (Costa scale approximation)
  // Lower numbers are softer tints used for subtle backgrounds/soft variants
  root.style.setProperty('--green-1', colors.background.primary2);
  root.style.setProperty('--green-2', colors.background.secondary);
  root.style.setProperty('--green-3', colors.interactiveHover);   // subtle tint
  root.style.setProperty('--green-4', colors.interactiveFocus);   // stronger tint
  root.style.setProperty('--green-5', colors.interactiveActive);  // active tint
  // Mid steps remain close to the base Costa tone
  root.style.setProperty('--green-6', colors.accent.primary);
  root.style.setProperty('--green-7', colors.accent.primary);
  root.style.setProperty('--green-8', colors.accent.primary);
  // 9 is the primary solid background color used by solid buttons
  root.style.setProperty('--green-9', colors.accent.primary);
  // 10/11 are foreground on green solids; choose lighter readable tones
  root.style.setProperty('--green-10', colors.jellybeans.highland);
  root.style.setProperty('--green-11', colors.pastelSage);
  // 12 is highest-contrast text on green
  root.style.setProperty('--green-12', colors.pastelCotton);

  // Set custom font family for Radix Theme
  root.style.setProperty('--font-family', "'Fira Code', 'SF Mono', 'Monaco', 'Cascadia Code', 'Roboto Mono', monospace");

  // Border colors
  root.style.setProperty('--gray-a1', colors.borderSubtle);
  root.style.setProperty('--gray-a2', colors.borderDefault);
  root.style.setProperty('--gray-a3', colors.borderEmphasis);
  root.style.setProperty('--gray-a4', colors.borderDefault);
  root.style.setProperty('--gray-a5', colors.borderDefault);
  root.style.setProperty('--gray-a6', colors.borderDefault);
  root.style.setProperty('--gray-a7', colors.borderDefault);
  root.style.setProperty('--gray-a8', colors.borderDefault);
  root.style.setProperty('--gray-a9', colors.borderDefault);
  root.style.setProperty('--gray-a10', colors.borderDefault);
  root.style.setProperty('--gray-a11', colors.borderDefault);
  root.style.setProperty('--gray-a12', colors.borderDefault);

  // Semantic surface/panel colors (used by overlays like dropdowns)
  // Dark, mossy panel with coconut text and costa/dell accents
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
  // Neutral overlays for states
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

  // Z-index tokens (if needed)
  root.style.setProperty('--z-overlay', '1000');
  root.style.setProperty('--z-fab', '850');

  // Scrollbar / gutter tokens
  root.style.setProperty('--size-scrollbar', '12px');
  root.style.setProperty('--gutter-scrollbar', '12px');
};

// Export colors for direct use
export { colors };
