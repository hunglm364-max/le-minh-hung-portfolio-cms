/**
 * Theme helpers shared by the public site and admin (preview + contrast checks).
 */
import { DEFAULT_THEME } from "./model.js";

const FONT_SPECS = {
  "Playfair Display": "ital,wght@0,500;0,600;1,500;1,600",
  Fraunces: "ital,wght@0,500;0,600;1,500;1,600",
  "Cormorant Garamond": "ital,wght@0,500;0,600;1,500;1,600",
  "Libre Caslon Text": "ital,wght@0,400;0,700;1,400",
  "DM Serif Display": "ital@0;1",
  Newsreader: "ital,wght@0,500;0,600;1,500;1,600",
  "DM Sans": "wght@400;500;600;700",
  Inter: "wght@400;500;600;700",
  Manrope: "wght@400;500;600;700",
  "IBM Plex Sans": "wght@400;500;600;700",
  "Work Sans": "wght@400;500;600;700",
  "Source Sans 3": "wght@400;500;600;700",
};

export const fontsHref = (theme = DEFAULT_THEME) => {
  const families = [theme.bodyFont || DEFAULT_THEME.bodyFont, theme.headingFont || DEFAULT_THEME.headingFont]
    .filter((f, i, all) => FONT_SPECS[f] && all.indexOf(f) === i)
    .map((f) => `family=${encodeURIComponent(f).replace(/%20/g, "+")}:${FONT_SPECS[f]}`);
  families.push("family=DM+Mono:wght@400;500");
  return `https://fonts.googleapis.com/css2?${families.join("&")}&display=swap`;
};

const isHex = (v) => /^#[0-9a-f]{6}$/i.test(v || "");

export const themeVars = (theme = {}) => {
  const t = { ...DEFAULT_THEME, ...theme };
  const pick = (key) => (isHex(t[key]) ? t[key] : DEFAULT_THEME[key]);
  const quote = (f) => `'${String(f).replace(/[^\w\s-]/g, "")}'`;
  return [
    `--paper:${pick("paper")}`,
    `--ink:${pick("ink")}`,
    `--accent:${pick("accent")}`,
    `--surface:${pick("surface")}`,
    `--serif:${quote(t.headingFont)},Georgia,serif`,
    `--sans:${quote(t.bodyFont)},system-ui,sans-serif`,
  ].join(";");
};

/* WCAG contrast helpers */
const channel = (c) => {
  const v = c / 255;
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const luminance = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
};
export const contrast = (a, b) => {
  if (!isHex(a) || !isHex(b)) return 0;
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};
