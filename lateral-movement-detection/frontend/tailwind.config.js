/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cyber: {
          black: '#04070e',
          darker: '#060b16',
          dark: '#091122',
          card: '#0b162a',
          cardHover: '#0f1e38',
          border: '#162844',
          'border-neon': 'rgba(0, 255, 102, 0.35)',
          neon: '#00ff66',
          'neon-bright': '#00ff88',
          'neon-dim': '#052e16',
          cyan: '#00f0ff',
          danger: '#ff0055',
          warning: '#ffaa00',
          accent: '#00ff66'
        }
      },
      boxShadow: {
        'neon': '0 0 15px rgba(0, 255, 102, 0.35)',
        'neon-lg': '0 0 25px rgba(0, 255, 102, 0.5)',
        'neon-sm': '0 0 8px rgba(0, 255, 102, 0.3)',
        'danger-neon': '0 0 15px rgba(255, 0, 85, 0.4)',
        'cyan-neon': '0 0 15px rgba(0, 240, 255, 0.35)'
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow-pulse': 'glowPulse 2s ease-in-out infinite alternate',
      },
      keyframes: {
        glowPulse: {
          '0%': { boxShadow: '0 0 5px rgba(0, 255, 102, 0.2)' },
          '100%': { boxShadow: '0 0 18px rgba(0, 255, 102, 0.6)' },
        }
      }
    },
  },
  plugins: [],
}
