/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Graphite ramp. Surfaces stay neutral; the covers carry the color.
        deep: '#0f0f10',
        canvas: '#07070a',
        surface: 'rgba(255, 255, 255, 0.05)',
        raised: 'rgba(255, 255, 255, 0.08)',
        hover: 'rgba(255, 255, 255, 0.12)',
        line: 'rgba(255, 255, 255, 0.1)',
        ink: '#ededed',
        soft: '#a1a1a6',
        muted: '#85858b',
        // The one accent: SoundSwipe pink. Primary action, selection, match rate.
        pink: '#ff227a',
        'pink-hover': '#ff4a93',
        positive: '#4cc38a',
        negative: '#e5484d',
        // Printed split sheet.
        paper: '#efe9de',
        'paper-ink': '#1f1b16',
        'stamp-ink': '#d1196f',
      },
      borderRadius: {
        tag: '10px',
        ctrl: '14px',
        card: '24px',
        panel: '34px',
      },
      boxShadow: {
        top: 'inset 0 1px 0 rgba(255, 255, 255, 0.18), inset 0 -1px 0 rgba(255, 255, 255, 0.04)',
        float: '0 24px 60px -12px rgba(0, 0, 0, 0.6), 0 2px 8px rgba(0, 0, 0, 0.25)',
      },
      fontFamily: {
        sans: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        mono: ['"Space Mono"', 'ui-monospace', 'monospace'],
        logo: ['"Chakra Petch"', 'system-ui', 'sans-serif'],
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
}
