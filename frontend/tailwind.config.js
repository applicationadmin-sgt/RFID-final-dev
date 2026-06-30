/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    // Scaled down font sizes to make UI 10% smaller by default
    fontSize: {
      'xs': ['0.6875rem', { lineHeight: '0.875rem' }], // 11px instead of 12px
      'sm': ['0.7875rem', { lineHeight: '1rem' }], // 12.6px instead of 14px  
      'base': ['0.875rem', { lineHeight: '1.25rem' }], // 14px instead of 16px
      'lg': ['0.9375rem', { lineHeight: '1.375rem' }], // 15px instead of 18px
      'xl': ['1.125rem', { lineHeight: '1.5rem' }], // 18px instead of 20px
      '2xl': ['1.375rem', { lineHeight: '1.75rem' }], // 22px instead of 24px
      '3xl': ['1.6875rem', { lineHeight: '2rem' }], // 27px instead of 30px
      '4xl': ['2rem', { lineHeight: '2.25rem' }], // 32px instead of 36px
      '5xl': ['2.625rem', { lineHeight: '2.75rem' }], // 42px instead of 48px
      '6xl': ['3.375rem', { lineHeight: '3.5rem' }], // 54px instead of 60px
    },
    // Scaled down spacing
    spacing: {
      '0': '0px',
      '0.5': '0.1125rem', // ~1.8px instead of 2px
      '1': '0.225rem', // ~3.6px instead of 4px
      '1.5': '0.3375rem', // ~5.4px instead of 6px
      '2': '0.45rem', // ~7.2px instead of 8px
      '2.5': '0.5625rem', // ~9px instead of 10px
      '3': '0.675rem', // ~10.8px instead of 12px
      '3.5': '0.7875rem', // ~12.6px instead of 14px
      '4': '0.9rem', // ~14.4px instead of 16px
      '5': '1.125rem', // ~18px instead of 20px
      '6': '1.35rem', // ~21.6px instead of 24px
      '7': '1.575rem', // ~25.2px instead of 28px
      '8': '1.8rem', // ~28.8px instead of 32px
      '9': '2.025rem', // ~32.4px instead of 36px
      '10': '2.25rem', // ~36px instead of 40px
      '11': '2.475rem', // ~39.6px instead of 44px
      '12': '2.7rem', // ~43.2px instead of 48px
      '14': '3.15rem', // ~50.4px instead of 56px
      '16': '3.6rem', // ~57.6px instead of 64px
      '20': '4.5rem', // ~72px instead of 80px
      '24': '5.4rem', // ~86.4px instead of 96px
      '28': '6.3rem', // ~100.8px instead of 112px
      '32': '7.2rem', // ~115.2px instead of 128px
      '36': '8.1rem', // ~129.6px instead of 144px
      '40': '9rem', // ~144px instead of 160px
      '44': '9.9rem', // ~158.4px instead of 176px
      '48': '10.8rem', // ~172.8px instead of 192px
      '52': '11.7rem', // ~187.2px instead of 208px
      '56': '12.6rem', // ~201.6px instead of 224px
      '60': '13.5rem', // ~216px instead of 240px
      '64': '14.4rem', // ~230.4px instead of 256px
      '72': '16.2rem', // ~259.2px instead of 288px
      '80': '18rem', // ~288px instead of 320px
      '96': '21.6rem', // ~345.6px instead of 384px
    },
    container: {
      center: true,
      padding: "1.8rem", // Scaled down from 2rem
      screens: {
        "2xl": "1260px", // Scaled down from 1400px
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "#287094", // Deep Blue
          50: "#e6f3f8",
          100: "#b3dce9",
          200: "#80c5da",
          300: "#4daecb",
          400: "#1a97bc",
          500: "#287094", // Primary
          600: "#205a77",
          700: "#18445a",
          800: "#102e3d",
          900: "#081820",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "#D4D4CE", // Light Gray-Beige
          50: "#fafafa",
          100: "#f4f4f4",
          200: "#e4e4e4",
          300: "#d4d4d4",
          400: "#a3a3a3",
          500: "#D4D4CE", // Secondary
          600: "#737373",
          700: "#525252",
          800: "#404040",
          900: "#262626",
          foreground: "hsl(var(--secondary-foreground))",
        },
        accent: {
          DEFAULT: "#F6F6F6", // Very Light Gray
          500: "#F6F6F6",
          foreground: "hsl(var(--accent-foreground))",
        },
        navy: {
          DEFAULT: "#023246", // Dark Navy Blue
          50: "#e6f2f5",
          100: "#b3d9e2",
          200: "#80c0cf",
          300: "#4da7bc",
          400: "#1a8ea9",
          500: "#023246", // Navy
          600: "#01283a",
          700: "#011e2e",
          800: "#011422",
          900: "#000a16",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        // Role-based card colors
        student: {
          DEFAULT: "#3B82F6", // Blue
          50: "#eff6ff",
          500: "#3B82F6",
          600: "#2563eb",
        },
        faculty: {
          DEFAULT: "#F97316", // Orange
          50: "#fff7ed",
          500: "#F97316",
          600: "#ea580c",
        },
        staff: {
          DEFAULT: "#9333EA", // Purple
          50: "#faf5ff",
          500: "#9333EA",
          600: "#7c3aed",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 1.8px)", // Scaled down from 2px
        sm: "calc(var(--radius) - 3.6px)", // Scaled down from 4px
      },
      keyframes: {
        "accordion-down": {
          from: { height: 0 },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: 0 },
        },
        "fade-in": {
          "0%": { opacity: 0, transform: "translateY(9px)" }, // Scaled down from 10px
          "100%": { opacity: 1, transform: "translateY(0)" },
        },
        "slide-in": {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(0)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 0.3s ease-out",
        "slide-in": "slide-in 0.3s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
}