/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        pc: {
          black: '#ffffff',     // mapped to white
          dark: '#f9fafb',      // mapped to off-white
          smoke: '#f3f4f6',     // mapped to light gray
          card: '#ffffff',      // mapped to white
          green: '#22c72c',
          'green-dark': '#1a9421',
          'green-light': '#3ddb47',
          gold: '#faa500',
          'gold-dark': '#d38b00',
          'gold-light': '#f8ca31',
          muted: '#4b5563',     // darker gray for contrast
          border: '#faa500',    // mapped to gold for gold outlines
          'border-light': '#f8ca31',
          // Fall / October Refresh tokens
          forest: '#0e3822',
          'forest-light': '#14532d',
          amber: '#f59e0b',
          'amber-dark': '#d97706',
          cream: '#fef3c7',
        },
      },
      fontFamily: {
        sans: ['var(--font-custom)', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['var(--font-custom)', 'system-ui', 'sans-serif'],
        admin: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        blog: ['system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-out',
        'fade-in-up': 'fadeInUp 0.6s ease-out',
        'slide-right': 'slideRight 0.3s ease-out',
        'slide-left': 'slideLeft 0.3s ease-out',
        'scale-in': 'scaleIn 0.2s ease-out',
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
        'float': 'float 6s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideRight: {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        slideLeft: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 20px rgba(16, 185, 129, 0.15)' },
          '50%': { boxShadow: '0 0 40px rgba(16, 185, 129, 0.3)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'hero-gradient': 'linear-gradient(135deg, #0a0a0a 0%, #0d2818 45%, #0a0a0a 100%)',
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
};
