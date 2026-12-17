// Draws Pip, the mascot, in every pose the site uses and writes the SVG files.
// Run with `npm run draw:pip` after changing a shape or colour here.
import { writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const C = {
  head: '#fff1c4',
  shine: '#ffffff',
  screen: '#1f4a57',
  eye: '#9ff5d4',
  cheek: '#ff8fa3',
  body: '#ffc23d',
  arm: '#f2a81d',
  belly: '#fff1c4',
  leg: '#3fb0b4',
  foot: '#2e8f93',
  leaf1: '#5cc46a',
  leaf2: '#8bd96b',
  stem: '#2f6b3a',
  shadow: 'rgba(31,74,87,.14)',
};

// Where each hand ends up: [left, right].
const ARMS = {
  rest: [
    [40, 172],
    [160, 172],
  ],
  wave: [
    [40, 172],
    [194, 104],
  ],
  cheer: [
    [6, 104],
    [194, 104],
  ],
  hold: [
    [40, 172],
    [178, 160],
  ],
  raise: [
    [40, 172],
    [190, 112],
  ],
};

const arm = (x1, y1, x2, y2) =>
  `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${C.arm}" stroke-width="16" stroke-linecap="round"/>`;
const hand = (x, y) => `<circle cx="${x}" cy="${y}" r="11" fill="${C.body}"/>`;

function eyes(face) {
  const e = C.eye;
  const arc = (x) =>
    `<path d="M${x - 9} 94 q9 -13 18 0" stroke="${e}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
  const dot = (x, y = 89) =>
    `<circle cx="${x}" cy="${y}" r="8" fill="${e}"/><circle cx="${x + 3}" cy="${y - 3}" r="2.5" fill="#fff"/>`;
  switch (face) {
    case 'open':
      return dot(78) + dot(122);
    case 'wink':
      return dot(78) + arc(122);
    case 'focus':
      return (
        `<rect x="68" y="86" width="20" height="7" rx="3.5" fill="${e}"/><rect x="112" y="86" width="20" height="7" rx="3.5" fill="${e}"/>` +
        `<path d="M66 76 l22 4 M134 76 l-22 4" stroke="${e}" stroke-width="4" stroke-linecap="round"/>`
      );
    case 'think':
      return dot(81, 85) + dot(125, 85);
    case 'cool':
      return '<rect x="56" y="80" width="88" height="6" rx="3" fill="#0b0f14"/><rect x="58" y="80" width="38" height="22" rx="9" fill="#0b0f14"/><rect x="104" y="80" width="38" height="22" rx="9" fill="#0b0f14"/><path d="M66 86 l8 -4 M112 86 l8 -4" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>';
    default:
      return arc(78) + arc(122);
  }
}

function mouth(face) {
  const e = C.eye;
  if (face === 'open') return `<path d="M89 104 q11 16 22 0 z" fill="${e}"/>`;
  if (face === 'think') return `<circle cx="104" cy="108" r="4" fill="${e}"/>`;
  if (face === 'focus')
    return `<path d="M93 108 h14" stroke="${e}" stroke-width="5" stroke-linecap="round"/>`;
  return `<path d="M91 104 q9 8 18 0" stroke="${e}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
}

// Props drawn around the right hand at (x, y).
const HELD = {
  key: (x, y) =>
    `<circle cx="${x}" cy="${y - 26}" r="13" fill="none" stroke="#f2b21d" stroke-width="8"/><rect x="${x - 4}" y="${y - 14}" width="8" height="46" rx="3" fill="#f2b21d"/><rect x="${x + 2}" y="${y + 18}" width="12" height="7" rx="2" fill="#f2b21d"/><rect x="${x + 2}" y="${y + 28}" width="9" height="6" rx="2" fill="#f2b21d"/>`,
  map: (x, y) =>
    `<g transform="translate(${x - 8} ${y - 40}) rotate(-8)"><rect width="50" height="38" rx="4" fill="#f6e3b4"/><path d="M17 0v38M33 0v38" stroke="#d9bf86" stroke-width="2"/><path d="M6 30 q10 -16 20 -6 t18 -14" stroke="#c13629" stroke-width="3" stroke-dasharray="4 3" fill="none"/><path d="M40 6 l5 5 m0 -5 l-5 5" stroke="#c13629" stroke-width="3" stroke-linecap="round"/></g>`,
  blocks: (x, y) =>
    `<g transform="translate(${x - 14} ${y - 52})"><rect width="40" height="15" rx="4" fill="#6a45c4"/><rect x="6" y="16" width="40" height="15" rx="4" fill="#ff7a59"/><rect x="-2" y="32" width="40" height="15" rx="4" fill="#3fb0b4"/><path d="M6 7.5h14M12 23.5h20M4 39.5h12" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>`,
  net: (x, y) =>
    `<path d="M${x} ${y} L${x + 22} ${y - 46}" stroke="#8a5a36" stroke-width="6" stroke-linecap="round"/><circle cx="${x + 32}" cy="${y - 66}" r="22" fill="rgba(255,255,255,.75)" stroke="#8a5a36" stroke-width="5"/><g transform="translate(${x + 32} ${y - 66})"><ellipse rx="9" ry="7" fill="#e5484d"/><path d="M0 -7v14" stroke="#7a1f22" stroke-width="2"/><circle cx="-4" cy="-1" r="1.6" fill="#7a1f22"/><circle cx="4" cy="2" r="1.6" fill="#7a1f22"/><path d="M-9 -3l-4 -2M-9 3l-4 2M9 -3l4 -2M9 3l4 2" stroke="#7a1f22" stroke-width="2" stroke-linecap="round"/></g>`,
  flag: (x, y) =>
    `<path d="M${x} ${y + 30} V${y - 62}" stroke="#5a3d2b" stroke-width="6" stroke-linecap="round"/><path d="M${x + 2} ${y - 62} h38 l-10 13 l10 13 h-38 z" fill="#e5484d"/>`,
};
const EXTRA = {
  stars: () =>
    [
      [30, 40, 1],
      [170, 30, 0.8],
      [186, 70, 0.6],
      [14, 80, 0.55],
    ]
      .map(
        ([x, y, s]) =>
          `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -14 L4 -4 L14 0 L4 4 L0 14 L-4 4 L-14 0 L-4 -4 Z" fill="#ffc800"/>`,
      )
      .join(''),
  question: () =>
    '<g transform="translate(164 30)"><circle r="20" fill="#fff"/><path d="M-7 -5 q0 -9 8 -9 q8 0 8 7 q0 5 -6 7 q-3 1 -3 5" stroke="#1f4a57" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="0" cy="12" r="3" fill="#1f4a57"/></g>',
};

export function drawPip({ pose = 'rest', face = 'happy', prop = null } = {}) {
  const [[lx, ly], [rx, ry]] = ARMS[pose];
  const held = HELD[prop]
    ? `<g transform="translate(${rx} ${ry}) scale(1.45) translate(${-rx} ${-ry})">${HELD[prop](rx, ry)}</g>`
    : '';
  // Props held out to the side need a wider picture.
  const width = ['map', 'blocks', 'net', 'flag'].includes(prop) ? 282 : 224;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 -6 ${width} 230">` +
    `<ellipse cx="100" cy="211" rx="62" ry="8" fill="${C.shadow}"/>` +
    `<rect x="70" y="176" width="22" height="30" rx="10" fill="${C.leg}"/><rect x="108" y="176" width="22" height="30" rx="10" fill="${C.leg}"/>` +
    `<rect x="64" y="198" width="32" height="12" rx="6" fill="${C.foot}"/><rect x="104" y="198" width="32" height="12" rx="6" fill="${C.foot}"/>` +
    arm(58, 142, lx, ly) +
    arm(142, 142, rx, ry) +
    `<rect x="50" y="122" width="100" height="66" rx="30" fill="${C.body}"/><circle cx="100" cy="158" r="13" fill="${C.belly}"/>` +
    hand(lx, ly) +
    held +
    hand(rx, ry) +
    `<path d="M100 42 V18" stroke="${C.stem}" stroke-width="6" stroke-linecap="round"/>` +
    `<path d="M99 22 q-30 2 -22 -20 q22 -4 22 20z" fill="${C.leaf1}"/><path d="M101 24 q2 -26 26 -20 q4 20 -26 20z" fill="${C.leaf2}"/>` +
    `<rect x="26" y="38" width="148" height="100" rx="42" fill="${C.head}"/>` +
    `<path d="M46 60 q8 -10 24 -12" stroke="${C.shine}" stroke-width="8" fill="none" stroke-linecap="round"/>` +
    `<rect x="44" y="56" width="112" height="64" rx="26" fill="${C.screen}"/>` +
    `<ellipse cx="62" cy="106" rx="9" ry="6" fill="${C.cheek}"/><ellipse cx="138" cy="106" rx="9" ry="6" fill="${C.cheek}"/>` +
    eyes(face) +
    mouth(face) +
    (EXTRA[prop]?.() ?? '') +
    '</svg>\n'
  );
}

export const poses = {
  mascot: { pose: 'wave', face: 'happy' },
  'pip/rest': { pose: 'rest', face: 'happy' },
  'pip/wave': { pose: 'wave', face: 'open' },
  'pip/cheer': { pose: 'cheer', face: 'open', prop: 'stars' },
  'pip/think': { pose: 'rest', face: 'think', prop: 'question' },
  'pip/cool': { pose: 'wave', face: 'cool' },
  'pip/escape': { pose: 'rest', face: 'open', prop: 'key' },
  'pip/adventure': { pose: 'hold', face: 'happy', prop: 'map' },
  'pip/builder': { pose: 'hold', face: 'focus', prop: 'blocks' },
  'pip/debug': { pose: 'hold', face: 'wink', prop: 'net' },
  'pip/lab': { pose: 'raise', face: 'happy', prop: 'flag' },
};

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = new URL('../assets/', import.meta.url);
  mkdirSync(new URL('pip/', root), { recursive: true });
  for (const [name, options] of Object.entries(poses)) {
    writeFileSync(new URL(`${name}.svg`, root), drawPip(options));
  }
  console.log(`Drew ${Object.keys(poses).length} poses into assets/.`);
}
