// Change the name, tagline and logo of the whole website in this one file.
import { motion } from 'motion/react';

export const APP_NAME = 'Cinechit';
export const TAGLINE = 'Pass a film along.';

// To use your own logo picture, put it in a folder named "public" (next to "src"),
// for example public/logo.png, and write '/logo.png' below. Leave '' for the drawn logo.
const LOGO_IMAGE = '';

const COLOR = '#7a1f3d';

// The drawn logo: a ticket slip with a torn-off stub and a play mark.
const SLIP = 'M6 8 H50 a4 4 0 0 1 4 4 V18 a6 6 0 0 0 0 12 V36 a4 4 0 0 1 -4 4 H6 a4 4 0 0 1 -4 -4 V30 a6 6 0 0 0 0 -12 V12 a4 4 0 0 1 4 -4 Z';
const PLAY = 'M17 17 L29 24 L17 31 Z';
const TEAR = 'M39 12 V36';

export function Logo({ className = 'h-9' }) {
  if (LOGO_IMAGE) return <img src={LOGO_IMAGE} alt="" className={`w-auto ${className}`} />;
  return (
    <motion.svg viewBox="0 0 56 48" aria-hidden="true" className={`w-auto ${className}`}
      initial={{ rotate: -14, opacity: 0 }} animate={{ rotate: -5, opacity: 1 }} whileHover={{ rotate: 0 }} transition={{ type: 'spring', stiffness: 160, damping: 14 }}>
      <path d={SLIP} fill={COLOR} />
      <path d={TEAR} stroke="white" strokeWidth="2" strokeDasharray="2 4" strokeLinecap="round" />
      <motion.path d={PLAY} fill="white" initial={{ x: -6, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.3 }} />
    </motion.svg>
  );
}

/** Logo and name side by side. */
export function Brand({ large = false }) {
  return (
    <span className="flex items-center gap-3">
      <Logo className={large ? 'h-14' : 'h-9'} />
      <span className={`font-display font-medium italic tracking-tight ${large ? 'text-5xl' : 'text-3xl'}`}>{APP_NAME}</span>
    </span>
  );
}

/** Sets the browser tab's title and icon. */
export function applyBrand() {
  document.title = APP_NAME;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -4 56 56"><path d="${SLIP}" fill="${COLOR}"/><path d="${PLAY}" fill="white"/></svg>`;
  const icon = document.createElement('link');
  icon.rel = 'icon';
  icon.href = LOGO_IMAGE || `data:image/svg+xml,${encodeURIComponent(svg)}`;
  document.head.appendChild(icon);
}
