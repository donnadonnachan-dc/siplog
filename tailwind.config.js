/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: 'rgb(var(--c-paper) / <alpha-value>)',
        card: 'rgb(var(--c-card) / <alpha-value>)',
        surface: 'rgb(var(--c-surface) / <alpha-value>)',
        espresso: 'rgb(var(--c-espresso) / <alpha-value>)',
        cocoa: 'rgb(var(--c-cocoa) / <alpha-value>)',
        latte: 'rgb(var(--c-latte) / <alpha-value>)',
        milk: 'rgb(var(--c-milk) / <alpha-value>)',
        muted: 'rgb(var(--c-muted) / <alpha-value>)',
        blush: 'rgb(var(--c-blush) / <alpha-value>)',
        matcha: 'rgb(var(--c-matcha) / <alpha-value>)',
        citrus: 'rgb(var(--c-citrus) / <alpha-value>)',
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"PingFang SC"',
          '"Hiragino Sans GB"',
          '"Microsoft YaHei"',
          'sans-serif',
        ],
        display: ['"DM Serif Display"', 'Georgia', 'serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      boxShadow: {
        card: '0 2px 10px rgba(58, 50, 44, 0.06)',
        float: '0 6px 20px rgb(var(--c-cocoa) / 0.28)',
      },
    },
  },
  plugins: [],
};
