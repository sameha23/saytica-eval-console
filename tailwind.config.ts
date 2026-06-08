import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#1b2a4a",
        accent: "#e8693c",
      },
    },
  },
  plugins: [],
};

export default config;
