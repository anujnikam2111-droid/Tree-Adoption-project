/** @type {import('tailwindcss').Config} */
export default {
  content: {
    relative: true,
    files: [
      "./index.html",
      "./src/**/*.{js,ts,jsx,tsx}",
    ],
  },
  theme: {
    extend: {
      colors: {
        // Forest Green Primary
        forest: {
          50: '#f0f7f4',
          100: '#dbece3',
          200: '#b9dbc9',
          300: '#8ec3a9',
          400: '#5fa584',
          500: '#3d8866',
          600: '#2d6d51',
          700: '#1b4332', // Core Primary
          800: '#153729',
          900: '#0f291f',
          950: '#071610',
        },
        // Leaf Green Secondary
        leaf: {
          50: '#f2fcf5',
          100: '#e1f8ea',
          200: '#c3f1d4',
          300: '#94e4b5',
          400: '#5ccf8f',
          500: '#34b771', // Core Secondary
          600: '#259458',
          700: '#1f7547',
          800: '#1d5d3b',
          900: '#194c32',
        },
        // Warm Off-White / Light Surfaces
        warm: {
          50: '#fbfbf9', // Main Page Background
          100: '#f5f6f2', // Neutral Surface Light
          200: '#ebeee6', // Surface Border / Subtle Accent
          300: '#dde2d6',
          400: '#c5cdc0',
          500: '#a3ad9c',
        },
        // Dark Charcoal Text & High-Contrast Elements
        charcoal: {
          950: '#0e1713',
          900: '#16221c', // Primary Heading & Text
          800: '#223129', // Body Text
          700: '#33443b', // Secondary Text
          600: '#4d6055', // Muted Text
          500: '#6f8377', // Placeholder / Subtext
          400: '#98a9a0',
          300: '#c2ccc7',
          200: '#e1e6e3',
          100: '#f0f3f1',
        },
        // Semantic Success, Warning, Error
        status: {
          success: {
            bg: '#edfcf2',
            border: '#bbf7d0',
            text: '#15803d',
            icon: '#16a34a',
          },
          warning: {
            bg: '#fffbeb',
            border: '#fde68a',
            text: '#b45309',
            icon: '#d97706',
          },
          error: {
            bg: '#fef2f2',
            border: '#fecaca',
            text: '#b91c1c',
            icon: '#dc2626',
          },
          info: {
            bg: '#f0f9ff',
            border: '#bae6fd',
            text: '#0369a1',
            icon: '#0284c7',
          }
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Outfit', 'Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        'subtle': '0 1px 3px 0 rgba(16, 24, 40, 0.05), 0 1px 2px -1px rgba(16, 24, 40, 0.05)',
        'card': '0 2px 6px -1px rgba(27, 67, 50, 0.06), 0 2px 4px -2px rgba(27, 67, 50, 0.04)',
        'card-hover': '0 10px 20px -3px rgba(27, 67, 50, 0.08), 0 4px 6px -4px rgba(27, 67, 50, 0.04)',
        'dropdown': '0 12px 28px -4px rgba(22, 34, 28, 0.12), 0 4px 8px -2px rgba(22, 34, 28, 0.06)',
        'modal': '0 20px 40px -6px rgba(15, 41, 31, 0.18), 0 8px 16px -4px rgba(15, 41, 31, 0.08)',
      },
      borderRadius: {
        'xl': '0.875rem',
        '2xl': '1.125rem',
        '3xl': '1.5rem',
      }
    },
  },
  plugins: [],
}
