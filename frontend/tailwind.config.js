/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        surface: "#0d0d14",
        card: "#13131f",
        border: "#1e1e30",
        accent: "#6366f1",
        "accent-dim": "#4f52c8",
      },
    },
  },
  plugins: [],
};
