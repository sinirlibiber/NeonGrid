/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        'ng-bg':      '#020507',
        'ng-surface': '#060d10',
        'ng-border':  '#0f2535',
        'ng-green':   '#00ff88',
        'ng-red':     '#ff3366',
        'ng-blue':    '#0099ff',
        'ng-text':    '#d0e8f0',
        'ng-muted':   '#3a5a6a',
      },
      fontFamily: {
        display: ['Bebas Neue', 'sans-serif'],
        mono:    ['DM Mono', 'monospace'],
        sans:    ['Barlow', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
