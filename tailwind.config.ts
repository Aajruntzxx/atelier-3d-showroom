import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        display: ['var(--font-space-grotesk)', 'system-ui', 'sans-serif'],
      },
      colors: {
        andesit: '#121417',
        candi: '#1B1E23',
        terakota: {
          DEFAULT: '#C96846',
          hover: '#B85A3A',
        },
        umbul: '#3AA09A',
        lontar: '#F2EFE9',
        kabut: '#9A9DA0',
      },
      boxShadow: {
        panel: '0 24px 64px -20px rgba(0, 0, 0, 0.55)',
      },
    },
  },
  plugins: [],
};

export default config;
