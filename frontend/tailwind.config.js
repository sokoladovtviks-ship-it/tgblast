/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        od: {
          bg:        '#21252b',
          bg2:       '#282c34',
          bg3:       '#2c313a',
          bg4:       '#353b45',
          border:    '#3e4451',
          text:      '#abb2bf',
          text2:     '#636d83',
          white:     '#d7dae0',
          blue:      '#61afef',
          purple:    '#c678dd',
          cyan:      '#56b6c2',
          green:     '#98c379',
          yellow:    '#e5c07b',
          orange:    '#d19a66',
          red:       '#e06c75',
        }
      },
      fontFamily: {
        sans: ['"Inter"', '"Segoe UI"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"Fira Code"', 'monospace'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in': 'fadeIn 0.2s ease-out',
        'slide-in': 'slideIn 0.2s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideIn: {
          '0%': { transform: 'translateX(-10px)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}

