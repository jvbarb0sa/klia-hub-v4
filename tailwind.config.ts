import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        display: ["var(--font-display)"],
        mono: ["var(--font-mono)"],
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        "black-haze": {
          50: "hsl(var(--black-haze-50))",
          100: "hsl(var(--black-haze-100))",
          200: "hsl(var(--black-haze-200))",
          300: "hsl(var(--black-haze-300))",
          400: "hsl(var(--black-haze-400))",
          500: "hsl(var(--black-haze-500))",
          600: "hsl(var(--black-haze-600))",
          700: "hsl(var(--black-haze-700))",
          800: "hsl(var(--black-haze-800))",
          900: "hsl(var(--black-haze-900))",
          950: "hsl(var(--black-haze-950))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        brand: {
          500: "hsl(var(--primary))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
        navy: {
          DEFAULT: "hsl(var(--navy))",
          hover: "hsl(var(--navy-hover))",
          active: "hsl(var(--navy-active))",
          light: "hsl(var(--navy-light))",
        },
        status: {
          active: "hsl(var(--status-active))",
          cooling: "hsl(var(--status-cooling))",
          risk: "hsl(var(--status-risk))",
          lost: "hsl(var(--status-lost))",
          success: "hsl(var(--status-success))",
          warning: "hsl(var(--status-warning))",
          error: "hsl(var(--status-error))",
          info: "hsl(var(--status-info))",
        },
        success: {
          DEFAULT: "hsl(var(--status-success))",
          foreground: "hsl(var(--status-success))",
        },
        chart: {
          "1": "hsl(var(--chart-1))",
          "2": "hsl(var(--chart-2))",
          "3": "hsl(var(--chart-3))",
          "4": "hsl(var(--chart-4))",
          "5": "hsl(var(--chart-5))",
          axis: "hsl(var(--chart-axis))",
          grid: "hsl(var(--chart-grid))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      /**
       * Z-index scale (single source of truth).
       * Use estes tokens — nunca z-50 / z-[100] arbitrarios.
       *
       *   base                0   conteudo padrao
       *   map                 0   Leaflet/maps confinados em stacking context
       *   sticky             20   headers sticky de secao
       *   nav                30   MobileHeader / MobileBottomNav
       *   dropdown           40   tooltip, popover, select, dropdown,
       *                           hover-card, menubar, context-menu, mention
       *   overlay            50   backdrop de Dialog/AlertDialog/Sheet/Drawer
       *   modal              60   conteudo de Dialog/AlertDialog/Sheet/Drawer
       *   popover-in-modal   70   popover/select/tooltip dentro de um modal
       *   toast              80   toasts/notificacoes
       *   tour               90   onboarding/tour, sempre acima de tudo
       */
      zIndex: {
        base: "0",
        map: "0",
        sticky: "20",
        nav: "30",
        overlay: "50",
        modal: "60",
        // dropdown fica acima de modal para que Select/Popover/Tooltip
        // abertos DENTRO de Dialogs (via Radix Portal) renderizem corretamente.
        dropdown: "70",
        toast: "80",
        tour: "90",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0", opacity: "0" },
          to: {
            height: "var(--radix-accordion-content-height)",
            opacity: "1",
          },
        },
        "accordion-up": {
          from: {
            height: "var(--radix-accordion-content-height)",
            opacity: "1",
          },
          to: { height: "0", opacity: "0" },
        },
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        shake: {
          "0%, 100%": { transform: "translateX(0)" },
          "10%, 30%, 50%, 70%, 90%": { transform: "translateX(-4px)" },
          "20%, 40%, 60%, 80%": { transform: "translateX(4px)" },
        },
        "fade-out-down": {
          "0%": { opacity: "1", transform: "translateY(0)" },
          "100%": { opacity: "0", transform: "translateY(10px)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.15s ease-out",
        "accordion-up": "accordion-up 0.15s ease-out",
        "fade-in": "fade-in 0.15s ease-out",
        shake: "shake 0.5s ease-in-out",
        "fade-out-down": "fade-out-down 0.2s ease-in forwards",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;