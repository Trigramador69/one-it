import type { Config } from 'tailwindcss';

// Two color layers, both driven by CSS variables:
// - brand.*  → fixed ONE platform palette (globals.css), for the platform chrome.
// - venue.*  → per-boliche theme, injected in runtime from the [venueSlug]
//   layout with venues.theme. No venue-specific color lives in this config.
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          ink: 'var(--brand-ink)',
          surface: 'var(--brand-surface)',
          'surface-2': 'var(--brand-surface-2)',
          line: 'var(--brand-line)',
          text: 'var(--brand-text)',
          muted: 'var(--brand-muted)',
          magenta: 'var(--brand-magenta)',
          amber: 'var(--brand-amber)',
        },
        venue: {
          primary: 'var(--venue-primary)',
          secondary: 'var(--venue-secondary)',
          accent: 'var(--venue-accent)',
        },
      },
      fontFamily: {
        display: ['var(--font-display)', 'sans-serif'],
        sans: ['var(--font-sans)', 'sans-serif'],
        mono: ['var(--font-mono)', 'monospace'],
      },
    },
  },
  plugins: [],
};

export default config;
