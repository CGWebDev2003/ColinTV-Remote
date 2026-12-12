// Breakpoints als @custom-media aus styles/breakpoints.css in jedes CSS-Modul (Next.js erwartet Plugins als Namen).
const config = {
  plugins: {
    "@csstools/postcss-global-data": { files: ["styles/breakpoints.css"] },
    "postcss-custom-media": {},
  },
};

export default config;
