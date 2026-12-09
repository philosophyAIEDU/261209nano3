/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#172B4D', 700: '#1F3761', 50: '#EEF1F6' },
        gold: { DEFAULT: '#DDB76B', 600: '#C99D45', 100: '#F6EBD3' },
        ivory: '#FAF8F3',
        lavender: '#EDE9F7',
        teal: { DEFAULT: '#4C9C93', 700: '#357168', 50: '#E7F3F1' },
        ink: '#26354A',
      },
      fontFamily: {
        sans: ['Pretendard Variable', 'Pretendard', '-apple-system', 'BlinkMacSystemFont', 'system-ui', 'Apple SD Gothic Neo', 'Noto Sans KR', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(23,43,77,.06), 0 4px 16px rgba(23,43,77,.06)',
        lift: '0 8px 30px rgba(23,43,77,.12)',
      },
      borderRadius: { xl2: '1.25rem' },
    },
  },
  plugins: [],
}
