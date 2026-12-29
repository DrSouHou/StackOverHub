/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        canvas: {
          DEFAULT: 'var(--color-canvas)',
          soft: 'var(--color-canvas-soft)',
          dark: 'var(--color-canvas-dark)',
        },
        surface: {
          DEFAULT: 'var(--color-surface)',
          hover: 'var(--color-surface-hover)',
          subtle: 'var(--color-surface-subtle)',
          elevated: 'var(--color-surface-elevated)',
        },
        'muted-ui': {
          DEFAULT: 'var(--color-border)',
          light: 'var(--color-border-light)',
          dark: 'var(--color-border-dark)',
        },
        ink: {
          DEFAULT: 'var(--color-ink)',
          light: 'var(--color-ink-light)',
          muted: 'var(--color-ink-muted)',
          faint: 'var(--color-ink-faint)',
          dark: 'var(--color-ink-dark)',
        },
        cta: {
          DEFAULT: 'var(--color-cta-bg)',
          text: 'var(--color-cta-text)',
          hover: 'var(--color-cta-hover)',
        },
        accent: {
          success: '#3B6E52', // Muted Forest Green
          'success-soft': 'var(--color-accent-success-soft)',
          warning: '#B87D3B', // Warm Ochre
          'warning-soft': 'var(--color-accent-warning-soft)',
          danger: '#9E3B3B',  // Muted Crimson
          'danger-soft': 'var(--color-accent-danger-soft)',
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      boxShadow: {
        'subtle': '0 1px 3px 0 rgba(0, 0, 0, 0.06), 0 1px 2px 0 rgba(0, 0, 0, 0.04)',
        'card': '0 2px 8px -1px rgba(0, 0, 0, 0.12), 0 2px 4px -2px rgba(0, 0, 0, 0.06)',
        'modal': '0 12px 30px -5px rgba(0, 0, 0, 0.25), 0 8px 12px -6px rgba(0, 0, 0, 0.15)',
      },
      borderRadius: {
        'card': '6px',
        'badge': '4px',
      }
    },
  },
  plugins: [],
}
