/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
      colors: {
        ink: "#16191c",
        brand: {
          50: "#eef6f2",
          100: "#d5eadf",
          200: "#a9d3bd",
          500: "#1a8a5f",
          600: "#0f7a52",
          700: "#0b6545",
          800: "#0a5139",
          900: "#083d2c",
        },
      },
      maxWidth: { page: "1240px" },
    },
  },
  plugins: [require("@tailwindcss/line-clamp")],
};
