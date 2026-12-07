/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        corporate: {
          blue: {
            DEFAULT: '#0a3d62',
            dark: '#072740',
            light: '#3c6382',
            subtle: '#ebf2f7'
          },
          teal: {
            DEFAULT: '#1F4E5F',
            dark: '#163743',
            light: '#2a6980'
          },
          gold: {
            DEFAULT: '#C68A2B',
            dark: '#a16f21',
            light: '#e0a648',
            subtle: '#fdf8ee'
          },
          pink: {
            DEFAULT: '#d98098',
            dark: '#b86077',
            light: '#f0dae9',
            subtle: '#fbf4f9'
          }
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        heading: ['Outfit', 'Inter', 'system-ui', 'sans-serif']
      },
      boxShadow: {
        'corporate': '0 4px 20px -2px rgba(10, 61, 98, 0.08)',
        'corporate-lg': '0 10px 30px -4px rgba(10, 61, 98, 0.12)',
        'gold-glow': '0 0 15px rgba(198, 138, 43, 0.25)'
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        }
      },
      animation: {
        'fade-in': 'fadeIn 0.25s ease-out forwards'
      }
    },
  },
  plugins: [],
};
