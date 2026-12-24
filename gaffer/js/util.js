/* GAFFER - helpers: seeded randomness, formatting, badges, icons */
const U = {
  // Seeded RNG. State lives in a plain object {s} so it can be saved.
  next(o) { o.s = (o.s + 0x6D2B79F5) | 0; let t = o.s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; },
  int(o, a, b) { return a + Math.floor(U.next(o) * (b - a + 1)); },
  rng(o, a, b) { return a + U.next(o) * (b - a); },
  pick(o, arr) { return arr[Math.floor(U.next(o) * arr.length)]; },
  chance(o, p) { return U.next(o) < p; },
  gauss(o) { return (U.next(o) + U.next(o) + U.next(o) + U.next(o) - 2) * 1.73; },
  weighted(o, arr, fn) { let t = 0; const w = arr.map(x => { const v = Math.max(0, fn(x)); t += v; return v; }); let r = U.next(o) * t; for (let i = 0; i < arr.length; i++) { r -= w[i]; if (r <= 0) return arr[i]; } return arr[arr.length - 1]; },
  shuffle(o, arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(U.next(o) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  poisson(o, l) { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= U.next(o); } while (p > L); return k - 1; },
  hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; },
  seed() { return (Math.random() * 4294967296) >>> 0; },
  clamp(v, a, b) { return v < a ? a : v > b ? b : v; },
  avg(a) { return a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0; },
  sum(a, f) { return a.reduce((x, y) => x + f(y), 0); },
  money(k) { const n = Math.abs(k), s = k < 0 ? '-' : ''; if (n >= 1000) return s + '£' + (n / 1000).toFixed(n >= 100000 ? 0 : n >= 10000 ? 1 : 2) + 'M'; if (n >= 10 || n === 0) return s + '£' + Math.round(n) + 'k'; return s + '£' + n.toFixed(1) + 'k'; },
  ord(n) { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); },
  clean(s) { return String(s || '').replace(/[<>&"'`]/g, '').trim(); },
  today() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); },
  rgb(h) { return [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)); },
  lum(h) { const [r, g, b] = U.rgb(h); return (r * .299 + g * .587 + b * .114) / 255; },
  dist(a, b) { const x = U.rgb(a), y = U.rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); },
  ink(h) { return U.lum(h) > .55 ? '#0d1413' : '#ffffff'; }
};

/* ---- Generated club badges: shape + pattern + emblem ---- */
const BADGE = {
  shapes: ['M50 4 L92 16 V50 C92 74 72 90 50 97 C28 90 8 74 8 50 V16 Z', 'M50 4 A46 46 0 1 0 50.01 4 Z', 'M50 3 L95 50 L50 97 L5 50 Z', 'M27 7 H73 L96 50 L73 93 H27 L4 50 Z', 'M10 6 H90 V62 L50 96 L10 62 Z'],
  patterns: [c => '', c => `<path d="M50 0H100V100H50Z" fill="${c}"/>`, c => `<path d="M20 0H38V100H20ZM62 0H80V100H62Z" fill="${c}"/>`, c => `<path d="M0 16L16 0L100 84L84 100Z" fill="${c}"/>`, c => `<path d="M0 62L50 30L100 62V82L50 50L0 82Z" fill="${c}"/>`, c => `<path d="M0 34H100V66H0Z" fill="${c}"/>`],
  emblems: ['M50 24l7.6 16 17.4 2-13 12 3.600 17.500L50 62.500 34.400 71.500 38 54 25 42l17.400-2z', 'M34 72V38h-4V26h8v6h7v-6h10v6h7v-6h8v12h-4v34H56V58a6 6 0 0 0-12 0v14z', 'M56 20L30 56h16l-4 26 28-38H53z', 'M50 20L70 46H61L74 62H55V78H45V62H26L39 46H30z', 'M24 66V36l14 12 12-20 12 20 14-12v30z', 'M28 26h44v18H56v34H44V44H28z', 'M50 24a7 7 0 0 1 4 12.700V44h12v8H54v16c7-1 12-5 14-11l7 3c-4 11-13 17-25 17s-21-6-25-17l7-3c2 6 7 10 14 11V52H34v-8h12v-7.300A7 7 0 0 1 50 24z', 'M22 44c9-9 19-9 28 0s19 9 28 0v11c-9 9-19 9-28 0s-19-9-28 0zM22 62c9-9 19-9 28 0s19 9 28 0v8c-9 9-19 9-28 0s-19-9-28 0z'],
  make(o) { return { s: U.int(o, 0, 4), p: U.int(o, 0, 5), e: U.int(o, 0, 7) }; },
  svg(cl, size = 40) {
    const { s, p, e } = cl.bd, [a, b] = cl.col, id = 'b' + s + p + e + a.slice(1) + b.slice(1);
    const on = p === 0 ? b : (U.lum(a) + U.lum(b)) / 2 > .5 ? '#10161a' : '#ffffff';
    return `<svg class="badge" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true"><clipPath id="${id}"><path d="${BADGE.shapes[s]}"/></clipPath><g clip-path="url(#${id})"><rect width="100" height="100" fill="${a}"/>${BADGE.patterns[p](b)}<path d="${BADGE.emblems[e]}" fill="${on}" stroke="${on === '#ffffff' ? '#10161a' : '#ffffff'}" stroke-opacity=".35" stroke-width="2"/></g><path d="${BADGE.shapes[s]}" fill="none" stroke="${U.lum(a) < .25 ? '#dfe5df' : b}" stroke-width="4"/></svg>`;
  }
};

/* ---- Line icons ---- */
const ICO = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', squad: 'M8 4l4 2 4-2 5 4-3 4-1-1v9H7v-9l-1 1-3-4z', board: 'M4 4h16v16H4zM8 8l3 3M11 8l-3 3M15 16a1.500 1.500 0 1 0 .01 0M8 17c4 0 3-5 8-6', swap: 'M4 8h14l-4-4M20 16H6l4 4', club: 'M4 20V9l8-5 8 5v11M4 20h16M9 20v-6h6v6',
  back: 'M15 5l-7 7 7 7', gear: 'M12 9a3 3 0 1 0 .01 0M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M18.400 5.600l-2.100 2.100M7.700 16.300l-2.100 2.100', cup: 'M7 4h10v6a5 5 0 0 1-10 0zM7 6H4c0 4 1 5 3 5M17 6h3c0 4-1 5-3 5M12 15v4M8 20h8', cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', duo: 'M8 8a3 3 0 1 0 .01 0M16 8a3 3 0 1 0 .01 0M3 20c0-4 2-6 5-6s4 2 4 2 1-2 4-2 5 2 5 6', bolt: 'M13 3L5 14h6l-1 7 8-11h-6z',
  star: 'M12 4l2.400 5 5.600.700-4 3.900 1 5.400-5-2.700L7 19l1-5.400-4-3.900 5.600-.700z', play: 'M7 4l13 8-13 8z', pause: 'M7 5h3v14H7zM14 5h3v14h-3z', lock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3', eye: 'M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7s-7-2-10-7zM12 9a3 3 0 1 0 .01 0', note: 'M5 4h14v16H5zM9 9h6M9 13h6', tick: 'M5 13l4 4L19 7', x: 'M6 6l12 12M18 6L6 18', heart: 'M12 20C4 14 3 11 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500C21 11 20 14 12 20z', up: 'M12 19V5M6 11l6-6 6 6', chart: 'M5 20V11M12 20V5M19 20v-6', kid: 'M12 4a3.500 3.500 0 1 0 .01 0M5 20c0-5 3-7 7-7s7 2 7 7', fire: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-6 2 1 3 2 3 4 1-2 2-5 1-9z', snd: 'M4 9v6h4l5 4V5L8 9zM17 8c2 2 2 6 0 8'
};
const ico = (n, s = 22) => `<svg class="ico" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICO[n]}"/></svg>`;
