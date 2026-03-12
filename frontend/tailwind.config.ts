/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./lib/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        lime: "#c8ff00",
        ink: "#0a0a0a",
        paper: "#f5f0e8",
        card: "#141414",
      },
    },
  },
  plugins: [],
};
