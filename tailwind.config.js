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
        // GitHub-inspired color palette for light mode
        github: {
          border: '#d0d7de',
          bg: '#ffffff',
          fg: '#24292f',
          muted: '#57606a',
        },
        // Dark mode colors (GitHub dark dimmed - better contrast)
        'dark-github': {
          border: '#3d444d',
          bg: '#0d1117',
          fg: '#e6edf3',
          muted: '#9198a1',
          bgSecondary: '#161b22',
          bgTertiary: '#21262d',
        }
      },
    },
  },
  plugins: [],
}
