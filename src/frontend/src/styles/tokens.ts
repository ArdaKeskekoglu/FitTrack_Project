/**
 * FitTrack – Aqua Pearl & Champagne Merkezi Tasarım Tokenları.
 * Tailwind yapılandırması ve CSS değişkenleri ile birebir senkronizedir.
 */
export const DESIGN_TOKENS = {
  colors: {
    coolPearl: '#F4F8F8',
    pureWhite: '#FFFFFF',
    iceBlue: '#E7F2F8',
    freshMint: '#D5EFE7',
    aqua: '#38C6BB',
    turquoise: '#159F9B',
    deepTeal: '#116F70',
    champagneGold: '#C7A66B',
    slate: '#30494C',
  },
  motion: {
    hoverMs: 200,
    panelMs: 220,
    backdropMs: 180,
  },
  spacing: {
    minTouchTargetPx: 44,
    cardPadding: 'p-5 sm:p-6',
    sectionGap: 'space-y-6',
  },
} as const;

export const FORM_CONTROL_CLASSES = {
  input: 'ft-control',
  select: 'ft-control pr-9',
  textarea: 'ft-control min-h-[88px] resize-y',
  error: 'ft-control-error',
} as const;

export const SURFACE_CLASSES = {
  default: 'ft-surface',
  interactive: 'ft-surface-interactive',
  accent: 'ft-surface-accent',
  tint: 'ft-surface-tint',
  mint: 'ft-surface-mint',
} as const;

export const DROPDOWN_CLASSES = {
  menu: 'ft-dropdown',
  item: 'ft-dropdown-item',
} as const;
