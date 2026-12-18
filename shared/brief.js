// Shared by the server and the browser.
// A "brief" is a small JSON description of one design option. The AI only writes briefs;
// the hand-built section library in src/ turns each brief into a polished page.

export const HEROES = ['orb', 'particles', 'blocks', 'waves'];
export const LAYOUTS = ['centered', 'split', 'editorial'];
export const MOTIONS = ['calm', 'lively'];
export const RADII = ['sharp', 'soft', 'round'];

// Fonts are bundled with the app (@fontsource), so only these names are allowed.
export const HEADING_FONTS = ['Fraunces', 'Instrument Serif', 'Space Grotesk', 'Syne', 'Unbounded', 'Bricolage Grotesque'];
export const BODY_FONTS = ['Inter', 'DM Sans', 'Manrope', 'Plus Jakarta Sans'];

// The four directions every request returns, one each, so the options never look alike.
export const DIRECTIONS = [
  { id: 'minimal-luxury', label: 'Minimal luxury', hero: 'orb', layout: 'centered', motion: 'calm', radius: 'round' },
  { id: 'bold-editorial', label: 'Bold editorial', hero: 'blocks', layout: 'editorial', motion: 'lively', radius: 'sharp' },
  { id: 'immersive-3d', label: 'Immersive 3D', hero: 'particles', layout: 'centered', motion: 'calm', radius: 'soft' },
  { id: 'playful-gradient', label: 'Playful gradient', hero: 'waves', layout: 'split', motion: 'lively', radius: 'round' },
];

// ---------- colour helpers ----------
export function normalizeHex(value, fallback) {
  if (typeof value !== 'string') return fallback;
  let v = value.trim().toLowerCase();
  const rgb = v.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
  if (rgb) v = '#' + [rgb[1], rgb[2], rgb[3]].map((n) => Math.min(255, +n).toString(16).padStart(2, '0')).join('');
  if (/^#[0-9a-f]{3}$/.test(v)) v = '#' + v.slice(1).split('').map((c) => c + c).join('');
  return /^#[0-9a-f]{6}$/.test(v) ? v : fallback;
}
const toRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (rgb) => '#' + rgb.map((n) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0')).join('');
export function mix(a, b, t) {
  const A = toRgb(a), B = toRgb(b);
  return toHex(A.map((v, i) => v + (B[i] - v) * t));
}
export function luminance(hex) {
  const [r, g, b] = toRgb(hex).map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
export const isDark = (hex) => luminance(hex) < 0.2;
export function readableOn(bg) {
  return contrast(bg, '#0b0b0f') >= contrast(bg, '#ffffff') ? '#0b0b0f' : '#ffffff';
}
// Push `fg` toward black or white until it reaches `min` contrast against `bg`.
export function ensureContrast(fg, bg, min) {
  if (contrast(fg, bg) >= min) return fg;
  const target = readableOn(bg);
  for (let t = 0.1; t <= 1.0001; t += 0.1) {
    const c = mix(fg, target, t);
    if (contrast(c, bg) >= min) return c;
  }
  return target;
}

// ---------- cleaning AI output ----------
const pick = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback);
const text = (value, fallback, max) => {
  const s = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
  return (s || fallback).slice(0, max);
};

// Takes whatever the AI returned and makes it safe and good-looking:
// known enums only, valid colours, readable contrast, sensible text lengths.
export function sanitizeBrief(raw, index, business) {
  const dir = DIRECTIONS.find((d) => d.id === raw?.direction) || DIRECTIONS[index % 4];
  const fb = fallbackBrief(dir, business, []);
  const p = raw?.palette || {};
  const background = normalizeHex(p.background, fb.palette.background);
  const surface = normalizeHex(p.surface, mix(background, readableOn(background), 0.06));
  const textColor = ensureContrast(normalizeHex(p.text, readableOn(background)), background, 7);
  const muted = ensureContrast(normalizeHex(p.muted, mix(textColor, background, 0.35)), background, 4.5);
  let primary = normalizeHex(p.primary, fb.palette.primary);
  if (contrast(primary, background) < 1.6) primary = ensureContrast(primary, background, 2.2); // button must stand out
  const accent = normalizeHex(p.accent, fb.palette.accent);

  const c = raw?.copy || {};
  const features = Array.from({ length: 3 }, (_, i) => ({
    title: text(c.features?.[i]?.title, fb.copy.features[i].title, 40),
    text: text(c.features?.[i]?.text, fb.copy.features[i].text, 160),
  }));

  return {
    id: `option-${index + 1}`,
    direction: dir.id,
    name: text(raw?.name, dir.label, 32),
    rationale: text(raw?.rationale, fb.rationale, 220),
    hero: pick(raw?.hero, HEROES, dir.hero),
    layout: pick(raw?.layout, LAYOUTS, dir.layout),
    motion: pick(raw?.motion, MOTIONS, dir.motion),
    radius: pick(raw?.radius, RADII, dir.radius),
    palette: { background, surface, text: textColor, muted, primary, onPrimary: readableOn(primary), accent },
    fonts: {
      heading: pick(raw?.fonts?.heading, HEADING_FONTS, fb.fonts.heading),
      body: pick(raw?.fonts?.body, BODY_FONTS, fb.fonts.body),
    },
    copy: {
      brand: text(c.brand, fb.copy.brand, 28),
      eyebrow: text(c.eyebrow, fb.copy.eyebrow, 48),
      headline: text(c.headline, fb.copy.headline, 70),
      subheadline: text(c.subheadline, fb.copy.subheadline, 200),
      cta: text(c.cta, fb.copy.cta, 24),
      secondaryCta: text(c.secondaryCta, fb.copy.secondaryCta, 24),
      features,
      ctaBand: {
        title: text(c.ctaBand?.title, fb.copy.ctaBand.title, 70),
        text: text(c.ctaBand?.text, fb.copy.ctaBand.text, 160),
      },
    },
  };
}

// Always returns exactly 4 options with 4 different heroes.
export function finalizeBriefs(rawList, business) {
  const list = Array.isArray(rawList) ? rawList.slice(0, 4) : [];
  while (list.length < 4) list.push({ direction: DIRECTIONS[list.length].id });
  const briefs = list.map((b, i) => sanitizeBrief(b, i, business));
  const used = new Set();
  for (const b of briefs) {
    if (used.has(b.hero)) b.hero = HEROES.find((h) => !used.has(h));
    used.add(b.hero);
  }
  return briefs;
}

// ---------- offline generator (no AI needed) ----------
// Used when no API key is set, when free limits are hit, and in the demo.
const PALETTES = {
  'minimal-luxury': { background: '#0f2620', primary: '#e8d5b0', accent: '#9fc5b0' },
  'bold-editorial': { background: '#2340ff', primary: '#ffd23f', accent: '#ff7ab6' },
  'immersive-3d': { background: '#070b1a', primary: '#8f7bff', accent: '#3fe0c5' },
  'playful-gradient': { background: '#fbefff', primary: '#e8336f', accent: '#ffb000' },
};
const FONTS = {
  'minimal-luxury': { heading: 'Fraunces', body: 'Manrope' },
  'bold-editorial': { heading: 'Unbounded', body: 'DM Sans' },
  'immersive-3d': { heading: 'Syne', body: 'Inter' },
  'playful-gradient': { heading: 'Bricolage Grotesque', body: 'Plus Jakarta Sans' },
};
const HEADLINES = {
  'minimal-luxury': (n) => `${n}, made with quiet care`,
  'bold-editorial': (n) => `${n} does it differently`,
  'immersive-3d': (n) => `Step into ${n}`,
  'playful-gradient': (n) => `Say hello to ${n}`,
};
const RATIONALES = {
  'minimal-luxury': 'Dark, calm and premium: lots of space, a slow glossy 3D form and a refined serif.',
  'bold-editorial': 'Loud and confident: a huge headline, bright accent blocks and a magazine-style grid.',
  'immersive-3d': 'A deep-space particle field that fills the screen and makes the brand feel futuristic.',
  'playful-gradient': 'Warm, friendly colours with a flowing gradient that feels approachable and fun.',
};

function firstSentence(s) {
  const t = (s || '').trim().split(/(?<=[.!?])\s/)[0] || '';
  return t.length > 12 ? t : '';
}

export function fallbackBrief(dir, business = {}, referenceColors = []) {
  const name = (business.name || 'Your brand').trim();
  const industry = (business.industry || 'business').trim();
  const pal = { ...PALETTES[dir.id] };
  // Let the user's own reference colours steer the more flexible directions.
  const ref = referenceColors.find((c) => contrast(c, pal.background) > 2.5 && luminance(c) > 0.02 && luminance(c) < 0.9);
  if (ref && (dir.id === 'immersive-3d' || dir.id === 'bold-editorial')) pal.primary = ref;
  const bg = pal.background;
  const txt = readableOn(bg) === '#ffffff' ? mix('#ffffff', pal.accent, 0.08) : '#141412';
  return {
    direction: dir.id,
    name: dir.label,
    rationale: RATIONALES[dir.id],
    hero: dir.hero,
    layout: dir.layout,
    motion: dir.motion,
    radius: dir.radius,
    palette: { background: bg, surface: mix(bg, readableOn(bg), 0.06), text: txt, muted: mix(txt, bg, 0.4), primary: pal.primary, accent: pal.accent },
    fonts: FONTS[dir.id],
    copy: {
      brand: name,
      eyebrow: industry.charAt(0).toUpperCase() + industry.slice(1),
      headline: HEADLINES[dir.id](name),
      subheadline:
        firstSentence(business.description) ||
        `Everything your customers love about ${name}, in one beautiful place.`,
      cta: business.goal ? business.goal.slice(0, 24) : 'Get started',
      secondaryCta: 'Learn more',
      features: [
        { title: 'Crafted for you', text: `Built around what ${(business.audience || 'your customers').replace(/^./, (c) => c.toLowerCase())} actually need.` },
        { title: 'Fast and simple', text: 'A clear path from first visit to first booking or purchase.' },
        { title: 'Trusted quality', text: `The standard people expect from a great ${industry.toLowerCase()}.` },
      ],
      ctaBand: { title: `Ready to meet ${name}?`, text: 'It takes less than a minute to get started.' },
    },
  };
}

export function offlineBriefs(business, analysis = []) {
  const refColors = analysis.flatMap((a) => a.colors || []);
  return finalizeBriefs(DIRECTIONS.map((d) => fallbackBrief(d, business, refColors)), business);
}
