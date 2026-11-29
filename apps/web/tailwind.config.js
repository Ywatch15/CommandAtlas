/** @type {import('tailwindcss').Config} */
const config = {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}', './lib/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        recessed: 'var(--bg-recessed)',
        sidebar: 'var(--bg-sidebar)',
        base: 'var(--bg-base)',
        canvas: 'var(--bg-canvas)',
        surface: 'var(--bg-surface)',
        elevated: 'var(--bg-elevated)',
        hover: 'var(--bg-hover)',
        'border-subtle': 'var(--border-subtle)',
        'border-section': 'var(--border-section)',
        'text-primary': 'var(--text-primary)',
        'text-secondary': 'var(--text-secondary)',
        'text-muted': 'var(--text-muted)',
        'accent-primary': 'var(--accent-primary)',
        'accent-foreground': 'var(--accent-foreground)',
        'accent-soft': 'var(--accent-soft)',
        'accent-2': 'var(--accent-2)',
        'accent-bg': 'var(--accent-bg)',
        'surface-hi': 'var(--surface-hi)',
        success: 'var(--success)',
        warning: 'var(--warning)',
        danger: 'var(--danger)',
      },
      fontFamily: {
        heading: ['var(--font-heading)'],
        ui: ['var(--font-ui)'],
        sans: ['var(--font-ui)'],
        display: ['var(--font-heading)'],
        mono: ['var(--font-mono)'],
      },
      backgroundImage: {
        'gradient-accent': 'var(--gradient-accent)',
        'hero-glow': 'var(--glow)',
      },
      borderRadius: {
        sm: 'var(--radius-sm)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
      },
      transitionDuration: {
        fast: 'var(--duration-fast)',
        normal: 'var(--duration-normal)',
        slow: 'var(--duration-slow)',
      },
      transitionTimingFunction: {
        'ca-out': 'var(--ease-out)',
        'ca-in-out': 'var(--ease-in-out)',
      },
    },
  },
  plugins: [],
};

export default config;
