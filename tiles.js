'use strict';

// Pure inline SVG artwork for all 144 classic Mahjong Solitaire tiles.
// Zero external fonts, images, or CDNs — crisp high-contrast vector faces on every platform.

const TILE_PALETTE = {
  ink: '#1e2822',
  red: '#b92d27',
  green: '#1b6d3c',
  blue: '#1a4c82',
  amber: '#9c6210',
  plum: '#8d2b5c',
  soft: '#6a746c'
};

const WAN_KANJI = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
const WIND_KANJI = { E: '東', S: '南', W: '西', N: '北' };
const WIND_LABEL = { E: 'E', S: 'S', W: 'W', N: 'N' };
const FLOWER_META = [
  { char: '梅', num: '1', label: 'Plum', color: '#a82c58' },
  { char: '蘭', num: '2', label: 'Orchid', color: '#5c3c8c' },
  { char: '竹', num: '3', label: 'Bamboo', color: '#1b6d3c' },
  { char: '菊', num: '4', label: 'Chrysanthemum', color: '#b56c12' }
];
const SEASON_META = [
  { char: '春', num: '1', label: 'Spring', color: '#2b7a4b' },
  { char: '夏', num: '2', label: 'Summer', color: '#b92d27' },
  { char: '秋', num: '3', label: 'Autumn', color: '#b55e14' },
  { char: '冬', num: '4', label: 'Winter', color: '#1a4c82' }
];

// Canonical matching key: any two tiles with identical matchKey form a legal pair.
function tileMatchKey(tile) {
  if (tile.suit === 'flower') return 'flower';
  if (tile.suit === 'season') return 'season';
  return tile.suit + ':' + tile.value;
}

function createDeck(count = 144) {
  const pairs = [];
  if (count === 72) {
    // Balanced relaxed 72-tile set (36 pairs): 1-4 Dots/Bamboo/Wan, 3 Dragons, East Wind, 4 Flowers, 4 Seasons
    const types = [];
    for (let v = 1; v <= 4; v++) {
      types.push({ suit: 'dot', value: v });
      types.push({ suit: 'bam', value: v });
      types.push({ suit: 'wan', value: v });
    }
    types.push({ suit: 'dragon', value: 'R' });
    types.push({ suit: 'dragon', value: 'G' });
    types.push({ suit: 'dragon', value: 'W' });
    types.push({ suit: 'wind', value: 'E' });
    for (const t of types) {
      pairs.push([{ ...t }, { ...t }]);
      pairs.push([{ ...t }, { ...t }]);
    }
    pairs.push([{ suit: 'flower', value: 1 }, { suit: 'flower', value: 2 }]);
    pairs.push([{ suit: 'flower', value: 3 }, { suit: 'flower', value: 4 }]);
    pairs.push([{ suit: 'season', value: 1 }, { suit: 'season', value: 2 }]);
    pairs.push([{ suit: 'season', value: 3 }, { suit: 'season', value: 4 }]);
    return pairs;
  }

  // Authentic classic 144-tile set (72 pairs)
  for (let v = 1; v <= 9; v++) {
    for (const suit of ['dot', 'bam', 'wan']) {
      pairs.push([{ suit, value: v }, { suit, value: v }]);
      pairs.push([{ suit, value: v }, { suit, value: v }]);
    }
  }
  for (const v of ['E', 'S', 'W', 'N']) {
    pairs.push([{ suit: 'wind', value: v }, { suit: 'wind', value: v }]);
    pairs.push([{ suit: 'wind', value: v }, { suit: 'wind', value: v }]);
  }
  for (const v of ['R', 'G', 'W']) {
    pairs.push([{ suit: 'dragon', value: v }, { suit: 'dragon', value: v }]);
    pairs.push([{ suit: 'dragon', value: v }, { suit: 'dragon', value: v }]);
  }
  pairs.push([{ suit: 'flower', value: 1 }, { suit: 'flower', value: 2 }]);
  pairs.push([{ suit: 'flower', value: 3 }, { suit: 'flower', value: 4 }]);
  pairs.push([{ suit: 'season', value: 1 }, { suit: 'season', value: 2 }]);
  pairs.push([{ suit: 'season', value: 3 }, { suit: 'season', value: 4 }]);
  return pairs;
}

function drawDot(cx, cy, r, color) {
  return (
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${(r * 0.62).toFixed(2)}" fill="none" stroke="#fbf8ef" stroke-width="${Math.max(1.2, r * 0.16).toFixed(2)}"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${(r * 0.25).toFixed(2)}" fill="#fbf8ef"/>`
  );
}

function renderDots(val) {
  const { red, green, blue } = TILE_PALETTE;
  const map = {
    1: () =>
      `<circle cx="30" cy="41" r="19" fill="${blue}"/>` +
      `<circle cx="30" cy="41" r="14.5" fill="none" stroke="#fbf8ef" stroke-width="2"/>` +
      `<circle cx="30" cy="41" r="9.5" fill="${green}"/>` +
      `<circle cx="30" cy="41" r="6" fill="${red}"/>` +
      `<circle cx="30" cy="41" r="2.6" fill="#fbf8ef"/>`,
    2: () => drawDot(30, 25, 11.5, green) + drawDot(30, 57, 11.5, blue),
    3: () => drawDot(17, 21, 9.5, blue) + drawDot(30, 41, 9.5, red) + drawDot(43, 61, 9.5, green),
    4: () =>
      drawDot(19, 25, 9.8, blue) + drawDot(41, 25, 9.8, green) +
      drawDot(19, 57, 9.8, green) + drawDot(41, 57, 9.8, blue),
    5: () =>
      drawDot(18, 22, 8.6, blue) + drawDot(42, 22, 8.6, green) +
      drawDot(30, 41, 8.6, red) +
      drawDot(18, 60, 8.6, green) + drawDot(42, 60, 8.6, blue),
    6: () =>
      drawDot(20, 20, 8.5, green) + drawDot(40, 20, 8.5, green) +
      drawDot(20, 41, 8.5, red) + drawDot(40, 41, 8.5, red) +
      drawDot(20, 62, 8.5, red) + drawDot(40, 62, 8.5, red),
    7: () =>
      drawDot(17, 18, 7.3, green) + drawDot(30, 23, 7.3, green) + drawDot(43, 28, 7.3, green) +
      drawDot(20, 46, 7.6, red) + drawDot(40, 46, 7.6, red) +
      drawDot(20, 64, 7.6, red) + drawDot(40, 64, 7.6, red),
    8: () =>
      drawDot(20, 17, 7.1, blue) + drawDot(40, 17, 7.1, blue) +
      drawDot(20, 33, 7.1, blue) + drawDot(40, 33, 7.1, blue) +
      drawDot(20, 49, 7.1, blue) + drawDot(40, 49, 7.1, blue) +
      drawDot(20, 65, 7.1, blue) + drawDot(40, 65, 7.1, blue),
    9: () => {
      const rows = [[19, blue], [41, red], [63, green]];
      let s = '';
      for (const [y, c] of rows) {
        s += drawDot(15, y, 7.2, c) + drawDot(30, y, 7.2, c) + drawDot(45, y, 7.2, c);
      }
      return s;
    }
  };
  return map[val] ? map[val]() : '';
}

function drawStick(cx, cy, h, color, tilt = 0) {
  const w = 6.8;
  const x = cx - w / 2;
  const y = cy - h / 2;
  const tf = tilt ? ` transform="rotate(${tilt} ${cx} ${cy})"` : '';
  return (
    `<g${tf}>` +
    `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w}" height="${h}" rx="3.2" fill="${color}"/>` +
    `<rect x="${(x + 1.2).toFixed(1)}" y="${(y + 1.5).toFixed(1)}" width="1.6" height="${(h - 3).toFixed(1)}" rx="0.8" fill="#fbf8ef" opacity="0.45"/>` +
    `<line x1="${(x - 0.8).toFixed(1)}" y1="${cy.toFixed(1)}" x2="${(x + w + 0.8).toFixed(1)}" y2="${cy.toFixed(1)}" stroke="#fbf8ef" stroke-width="1.5"/>` +
    `</g>`
  );
}

function renderBamboo(val) {
  const { red, green, blue } = TILE_PALETTE;
  const map = {
    1: () =>
      // Graceful geometric bamboo bird / emblem — unmistakable 1-Bamboo
      `<g>` +
      `<ellipse cx="30" cy="46" rx="13" ry="15" fill="${green}"/>` +
      `<circle cx="30" cy="27" r="8.5" fill="${green}"/>` +
      `<polygon points="22,25 13,27 22,30" fill="${red}"/>` +
      `<circle cx="27.5" cy="25.5" r="1.9" fill="#fbf8ef"/>` +
      `<path d="M23,44 Q30,36 37,44 Q30,54 23,44Z" fill="${red}" opacity="0.92"/>` +
      `<path d="M24,60 L20,68 L28,63 L30,70 L32,63 L40,68 L36,60Z" fill="${blue}"/>` +
      `<line x1="12" y1="62" x2="48" y2="62" stroke="${green}" stroke-width="2.4" stroke-linecap="round"/>` +
      `</g>`,
    2: () => drawStick(30, 26, 23, blue) + drawStick(30, 56, 23, green),
    3: () => drawStick(30, 26, 23, blue) + drawStick(19, 56, 23, green) + drawStick(41, 56, 23, green),
    4: () =>
      drawStick(19, 26, 23, blue) + drawStick(41, 26, 23, green) +
      drawStick(19, 56, 23, green) + drawStick(41, 56, 23, blue),
    5: () =>
      drawStick(15, 25, 22, green) + drawStick(45, 25, 22, blue) +
      drawStick(30, 41, 22, red) +
      drawStick(15, 57, 22, blue) + drawStick(45, 57, 22, green),
    6: () =>
      drawStick(16, 26, 23, green) + drawStick(30, 26, 23, green) + drawStick(44, 26, 23, green) +
      drawStick(16, 56, 23, blue) + drawStick(30, 56, 23, blue) + drawStick(44, 56, 23, blue),
    7: () =>
      drawStick(30, 19, 17, red) +
      drawStick(16, 40, 17, green) + drawStick(30, 40, 17, blue) + drawStick(44, 40, 17, green) +
      drawStick(16, 61, 17, green) + drawStick(30, 61, 17, blue) + drawStick(44, 61, 17, green),
    8: () =>
      drawStick(16, 24, 19, green) + drawStick(30, 24, 19, blue, 38) + drawStick(30, 24, 19, blue, -38) + drawStick(44, 24, 19, green) +
      drawStick(16, 58, 19, blue) + drawStick(30, 58, 19, green, -38) + drawStick(30, 58, 19, green, 38) + drawStick(44, 58, 19, blue),
    9: () =>
      drawStick(15, 20, 17, red) + drawStick(30, 20, 17, blue) + drawStick(45, 20, 17, green) +
      drawStick(15, 41, 17, red) + drawStick(30, 41, 17, blue) + drawStick(45, 41, 17, green) +
      drawStick(15, 62, 17, red) + drawStick(30, 62, 17, blue) + drawStick(45, 62, 17, green)
  };
  return map[val] ? map[val]() : '';
}

function renderTileFace(tile, opts = {}) {
  const showIndex = opts.showIndex !== false;
  const largePrint = Boolean(opts.largePrint);
  const { ink, red, green, blue, amber, plum } = TILE_PALETTE;
  const fontSerif = 'font-family="Noto Serif TC, PMingLiU, MingLiU, PingFang TC, Hiragino Mincho ProN, Georgia, serif"';
  const fontSans = 'font-family="system-ui, -apple-system, sans-serif"';

  let body = '';
  let indexText = '';
  let indexColor = ink;

  if (tile.suit === 'dot') {
    body = renderDots(tile.value);
    indexText = String(tile.value);
    indexColor = blue;
  } else if (tile.suit === 'bam') {
    body = renderBamboo(tile.value);
    indexText = String(tile.value);
    indexColor = green;
  } else if (tile.suit === 'wan') {
    const numSize = largePrint ? 35 : 30;
    const wanSize = largePrint ? 31 : 27;
    body =
      `<text x="30" y="34" text-anchor="middle" dominant-baseline="middle" font-size="${numSize}" font-weight="900" fill="${ink}" ${fontSerif}>${WAN_KANJI[tile.value]}</text>` +
      `<text x="30" y="61" text-anchor="middle" dominant-baseline="middle" font-size="${wanSize}" font-weight="900" fill="${red}" ${fontSerif}>萬</text>`;
    indexText = String(tile.value);
    indexColor = red;
  } else if (tile.suit === 'wind') {
    const size = largePrint ? 42 : 36;
    body = `<text x="30" y="43" text-anchor="middle" dominant-baseline="middle" font-size="${size}" font-weight="900" fill="${ink}" ${fontSerif}>${WIND_KANJI[tile.value]}</text>`;
    indexText = WIND_LABEL[tile.value];
    indexColor = ink;
  } else if (tile.suit === 'dragon') {
    if (tile.value === 'R') {
      body = `<text x="30" y="43" text-anchor="middle" dominant-baseline="middle" font-size="${largePrint ? 43 : 38}" font-weight="900" fill="${red}" ${fontSerif}>中</text>`;
      indexText = '';
    } else if (tile.value === 'G') {
      body = `<text x="30" y="43" text-anchor="middle" dominant-baseline="middle" font-size="${largePrint ? 42 : 36}" font-weight="900" fill="${green}" ${fontSerif}>發</text>`;
      indexText = '';
    } else {
      body =
        `<rect x="11" y="13" width="38" height="54" rx="4" fill="none" stroke="${blue}" stroke-width="3.6"/>` +
        `<rect x="17" y="19" width="26" height="42" rx="2" fill="none" stroke="${blue}" stroke-width="1.8" stroke-dasharray="4 2.5"/>`;
      indexText = '';
    }
  } else if (tile.suit === 'flower') {
    const meta = FLOWER_META[tile.value - 1];
    body =
      `<circle cx="30" cy="24" r="9.5" fill="none" stroke="${meta.color}" stroke-width="2" opacity="0.35"/>` +
      `<circle cx="30" cy="20" r="3.6" fill="${meta.color}" opacity="0.85"/>` +
      `<circle cx="25.5" cy="24.5" r="3.6" fill="${meta.color}" opacity="0.72"/>` +
      `<circle cx="34.5" cy="24.5" r="3.6" fill="${meta.color}" opacity="0.72"/>` +
      `<circle cx="30" cy="24.5" r="2.1" fill="#f7e3a1"/>` +
      `<text x="30" y="53" text-anchor="middle" dominant-baseline="middle" font-size="${largePrint ? 33 : 29}" font-weight="900" fill="${meta.color}" ${fontSerif}>${meta.char}</text>`;
    indexText = 'F' + meta.num;
    indexColor = plum;
  } else if (tile.suit === 'season') {
    const meta = SEASON_META[tile.value - 1];
    body =
      `<path d="M30,14 L38,26 L30,31 L22,26 Z" fill="${meta.color}" opacity="0.8"/>` +
      `<text x="30" y="53" text-anchor="middle" dominant-baseline="middle" font-size="${largePrint ? 33 : 29}" font-weight="900" fill="${meta.color}" ${fontSerif}>${meta.char}</text>`;
    indexText = 'S' + meta.num;
    indexColor = amber;
  }

  const badge = showIndex && indexText
    ? `<text x="7" y="13.5" font-size="${indexText.length > 1 ? 10 : 12}" font-weight="800" fill="${indexColor}" opacity="0.92" ${fontSans}>${indexText}</text>`
    : '';

  return body + badge;
}

if (typeof module !== 'undefined') {
  module.exports = { tileMatchKey, createDeck, renderTileFace };
}
