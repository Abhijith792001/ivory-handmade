import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    container: { center: true, padding: { DEFAULT: "1rem", sm: "1.5rem", lg: "2rem" }, screens: { "2xl": "1280px" } },
    extend: {
      colors: {
        // 60-30-10 System Tokens
        surface: "#FFFFFF",
        ivory: {
          DEFAULT: "#F7F1E8",
          deep: "#EFE5D6",
          50: "#FAF7F2",
          100: "#F7F1E8",
        },
        border: {
          DEFAULT: "#E8DCCB",
        },
        sage: {
          DEFAULT: "#4F5E3A",
          hover: "#3F4C2E",
          soft: "#E9EDE1",
          dark: "#3F4C2E",
          light: "#64774B",
          50: "#E9EDE1",
        },
        terracotta: {
          DEFAULT: "#B5562F",
          soft: "#F9ECE6",
        },
        text: {
          DEFAULT: "#3B2416",
          muted: "#6B5444",
        },
        "on-sage": "#FFFFFF",

        // Mapped legacy tokens for seamless contrast and compatibility:
        cream: {
          DEFAULT: "#F7F1E8",
          dark: "#EFE5D6",
        },
        beige: {
          DEFAULT: "#EFE5D6",
          dark: "#E8DCCB",
        },
        brown: {
          DEFAULT: "#3B2416",
          light: "#4F5E3A",
          muted: "#6B5444",
        },
        ink: "#3B2416",
        label: "#6B5444",
        muted: {
          DEFAULT: "#6B5444",
          foreground: "#6B5444",
        },

        // shadcn css variable bindings
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: { DEFAULT: "hsl(var(--primary))", foreground: "hsl(var(--primary-foreground))" },
        secondary: { DEFAULT: "hsl(var(--secondary))", foreground: "hsl(var(--secondary-foreground))" },
        accent: { DEFAULT: "hsl(var(--accent))", foreground: "hsl(var(--accent-foreground))" },
        destructive: { DEFAULT: "hsl(var(--destructive))", foreground: "hsl(var(--destructive-foreground))" },
        card: { DEFAULT: "hsl(var(--card))", foreground: "hsl(var(--card-foreground))" },
        popover: { DEFAULT: "hsl(var(--popover))", foreground: "hsl(var(--popover-foreground))" },
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        script: ["var(--font-script)", "cursive"],
      },
      letterSpacing: { logo: "0.24em", label: "0.1em" },
      borderRadius: { lg: "var(--radius)", md: "calc(var(--radius) - 4px)", sm: "calc(var(--radius) - 8px)", "4xl": "2rem" },
      boxShadow: {
        card: "0 1px 2px rgba(59, 36, 22, 0.06), 0 8px 24px rgba(59, 36, 22, 0.06)",
        soft: "0 1px 2px rgba(59, 36, 22, 0.06), 0 8px 24px rgba(59, 36, 22, 0.06)",
        lift: "0 4px 12px rgba(59, 36, 22, 0.08), 0 16px 32px rgba(59, 36, 22, 0.12)",
        frame: "0 18px 30px -10px rgba(59, 36, 22, 0.35), 0 4px 8px rgba(59, 36, 22, 0.15)",
      },
      keyframes: {
        "accordion-down": { from: { height: "0" }, to: { height: "var(--radix-accordion-content-height)" } },
        "accordion-up": { from: { height: "var(--radix-accordion-content-height)" }, to: { height: "0" } },
        float: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-6px)" } },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        float: "float 6s ease-in-out infinite",
      },
    },
  },
  plugins: [animate],
};
export default config;
