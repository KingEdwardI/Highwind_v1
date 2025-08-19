// Greenhouse Nine Design Tokens - Colors
// Authentic jellybeans.vim theme with marshmallow pastels
// Colors extracted from jellybeans.vim and jellybeans-nvim.lua

export const colors = {
  // Base backgrounds
  backgroundPrimary: '#151515',
  backgroundPrimary2: '#0a1005',
  backgroundSecondary: '#1C1C1C',
  backgroundTertiary: '#262626',
  backgroundOverlay: '#1F1F1F',

  // Foregrounds
  foregroundPrimary: '#E8E8D3',
  foregroundSecondary: '#CCC5C4',
  foregroundTertiary: '#888888',
  foregroundMuted: '#605958',

  // Accents (Costa-forward)
  accentTeal: '#8FBFDC',
  accentRose: '#F0A0C0',
  accentGold: '#FAD07A',
  accentLeaf: '#99AD6A',
  accentSky: '#8197BF',
  accentEmber: '#CF6A4C',
  accentPrimary: '#556633',

  // Pastels
  pastelMint: '#B5E7E7',
  pastelLavender: '#C6B6EE',
  pastelPeach: '#FFB964',
  pastelButter: '#DAD085',
  pastelBlush: '#F0A0C0',
  pastelSage: '#D2EBBE',
  pastelCotton: '#F0F0F0',
  pastelCloud: '#DDDDDD',

  // Extended authentic jellybeans palette
  jellybeansGrape: '#540063',
  jellybeansLime: '#70B950',
  jellybeansOrange: '#902020',
  jellybeansCherry: '#40000A',
  jellybeansBanana: '#B0D0F0',
  jellybeansBlueberry: '#556779',
  jellybeansCoconut: '#F2E5BC',
  jellybeansCoffee: '#302028',
  jellybeansHighland: '#799D6A',
  jellybeansHoki: '#668799',
  jellybeansCosta: '#556633',
  jellybeansCasal: '#2D7067',
  jellybeansCalypso: '#2B5B77',
  jellybeansDell: '#437019',

  // Semantic colors
  semanticSuccess: '#99AD6A',
  semanticWarning: '#FAD07A',
  semanticError: '#902020',
  semanticInfo: '#8FBFDC',

  // Interactive states
  interactiveHover: 'rgba(85, 102, 51, 0.15)',
  interactiveFocus: 'rgba(85, 102, 51, 0.25)',
  interactiveActive: 'rgba(85, 102, 51, 0.35)',
  interactiveDisabled: '#605958',

  // Borders
  borderSubtle: '#262626',
  borderDefault: '#293b0f',
  borderEmphasis: '#799D6A',

  // Grouped views for demos/components that iterate via Object.entries
  background: {
    primary: '#151515',
    primary2: '#0a1005',
    secondary: '#1C1C1C',
    tertiary: '#262626',
    overlay: '#1F1F1F',
  },

  foreground: {
    primary: '#E8E8D3',
    secondary: '#CCC5C4',
    tertiary: '#888888',
    muted: '#605958',
  },

  accent: {
    teal: '#8FBFDC',
    rose: '#F0A0C0',
    gold: '#FAD07A',
    leaf: '#99AD6A',
    sky: '#8197BF',
    ember: '#CF6A4C',
    primary: '#556633',
  },

  pastel: {
    mint: '#B5E7E7',
    lavender: '#C6B6EE',
    peach: '#FFB964',
    butter: '#DAD085',
    blush: '#F0A0C0',
    sage: '#D2EBBE',
    cotton: '#F0F0F0',
    cloud: '#DDDDDD',
    olive: '#A0B276',
    flatmoss: '#A1B376'
  },

  jellybeans: {
    grape: '#540063',
    lime: '#70B950',
    orange: '#902020',
    cherry: '#40000A',
    banana: '#B0D0F0',
    blueberry: '#556779',
    coconut: '#F2E5BC',
    coffee: '#302028',
    highland: '#799D6A',
    hoki: '#668799',
    costa: '#556633',
    casal: '#2D7067',
    calypso: '#2B5B77',
    dell: '#437019',
    forest: '#22261F'
  },

  semantic: {
    success: '#99AD6A',
    warning: '#FAD07A',
    error: '#902020',
    info: '#8FBFDC',
  },
} as const;

export type Colors = typeof colors;
