import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#EAF8F7',
          100: '#D5EFE7',
          200: '#AEE4DB',
          500: '#38C6BB',
          600: '#159F9B',
          700: '#116F70',
          800: '#0C5254',
        },
        champagne: {
          50: '#FBF8F1',
          100: '#F3EBDA',
          200: '#E4D3B1',
          400: '#D3B884',
          500: '#C7A66B',
          600: '#A9884E',
          700: '#7C6134',
        },
        ivory: {
          50: '#F9FCFC',
          100: '#F4F8F8',
          200: '#E7F2F8',
        },
        sage: {
          50: '#EDF7F5',
          100: '#D5EFE7',
          200: '#B8E3DA',
        },
        sky: {
          200: '#E7F2F8',
          400: '#8EC9E8',
        },
        surface: '#FFFFFF',
        ink: {
          DEFAULT: '#30494C',
          muted: '#5A7376',
          subtle: '#7C9497',
        },
      },
      backgroundImage: {
        'emerald-gradient':
          'linear-gradient(135deg, #22B5AD 0%, #159F9B 48%, #116F70 100%)',
        'emerald-gradient-hover':
          'linear-gradient(135deg, #2BC4BC 0%, #18ADA9 48%, #137F80 100%)',
        'ivory-ambient':
          'radial-gradient(ellipse 68% 42% at 12% 0%, rgba(56, 198, 187, 0.12), transparent 60%), radial-gradient(ellipse 60% 42% at 92% 6%, rgba(231, 242, 248, 0.95), transparent 62%), linear-gradient(180deg, #F6FAFA 0%, #F4F8F8 48%, #E7F2F8 100%)',
        'champagne-hairline':
          'linear-gradient(90deg, rgba(199,166,107,0) 0%, rgba(228,211,177,0.88) 32%, rgba(199,166,107,0.95) 50%, rgba(228,211,177,0.88) 68%, rgba(199,166,107,0) 100%)',
      },
      boxShadow: {
        surface:
          '0 1px 2px rgba(17, 111, 112, 0.05), 0 10px 26px -12px rgba(21, 159, 155, 0.14), inset 0 1px 0 rgba(255, 255, 255, 1)',
        'surface-hover':
          '0 6px 16px -4px rgba(17, 111, 112, 0.09), 0 16px 32px -12px rgba(21, 159, 155, 0.20), inset 0 1px 0 rgba(255, 255, 255, 1)',
        modal:
          '0 22px 48px -14px rgba(17, 111, 112, 0.24), 0 6px 18px -6px rgba(17, 111, 112, 0.12)',
        'emerald-btn':
          '0 1px 2px rgba(17, 111, 112, 0.24), 0 6px 18px -4px rgba(56, 198, 187, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.34)',
        'emerald-btn-hover':
          '0 2px 6px rgba(17, 111, 112, 0.28), 0 10px 24px -4px rgba(56, 198, 187, 0.54), inset 0 1px 0 rgba(255, 255, 255, 0.44)',
        'focus-emerald':
          '0 0 0 3.5px rgba(56, 198, 187, 0.30), 0 1px 2px rgba(21, 159, 155, 0.08)',
      },
      transitionDuration: {
        ui: '200ms',
        panel: '220ms',
      },
      keyframes: {
        'modal-in': {
          '0%': { opacity: '0', transform: 'translateY(6px) scale(0.97)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'backdrop-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'drawer-in': {
          '0%': { opacity: '0', transform: 'translateX(16px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
      },
      animation: {
        'modal-in': 'modal-in 210ms cubic-bezier(0.16, 1, 0.3, 1) both',
        'backdrop-in': 'backdrop-in 180ms ease-out both',
        'drawer-in': 'drawer-in 220ms cubic-bezier(0.16, 1, 0.3, 1) both',
      },
    },
  },
  plugins: [],
};

export default config;
