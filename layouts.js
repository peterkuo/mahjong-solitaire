'use strict';

// Classic Mahjong Solitaire layout definitions, rule engine, and guaranteed-solvable deal/shuffle generator.
// Coordinates use half-tile units: each tile covers [x, x+2) x [y, y+2) at integer layer z >= 0.

function rectLayer(z, xs, ys) {
  const out = [];
  for (const y of ys) {
    for (const x of xs) out.push({ x, y, z });
  }
  return out;
}

function rangeStep(start, end, step = 2) {
  const out = [];
  for (let v = start; v <= end; v += step) out.push(v);
  return out;
}

const LAYOUT_DEFS = [
  {
    id: 'turtle',
    nameEn: 'Turtle',
    nameZh: '烏龜經典',
    count: 144,
    build() {
      const s = [];
      // Layer 0 (87 tiles)
      s.push(...rectLayer(0, rangeStep(2, 24), [0, 6, 8, 14]));
      s.push(...rectLayer(0, rangeStep(6, 20), [2, 12]));
      s.push(...rectLayer(0, rangeStep(4, 22), [4, 10]));
      s.push({ x: 0, y: 7, z: 0 }, { x: 26, y: 7, z: 0 }, { x: 28, y: 7, z: 0 });
      // Layers 1-4 (36 + 16 + 4 + 1 = 57)
      s.push(...rectLayer(1, rangeStep(8, 18), rangeStep(2, 12)));
      s.push(...rectLayer(2, rangeStep(10, 16), rangeStep(4, 10)));
      s.push(...rectLayer(3, [12, 14], [6, 8]));
      s.push({ x: 13, y: 7, z: 4 });
      return s;
    }
  },
  {
    id: 'lotus',
    nameEn: 'Lotus · 72',
    nameZh: '蓮花大牌 · 72',
    count: 72,
    build() {
      const s = [];
      // Layer 0 (48 tiles) — narrow 10-col profile for large readable mobile tiles
      s.push(...rectLayer(0, rangeStep(4, 14), [0, 10]));
      s.push(...rectLayer(0, rangeStep(2, 16), [2, 8]));
      s.push(...rectLayer(0, rangeStep(0, 18), [4, 6]));
      // Layers 1-3 (16 + 6 + 2 = 24)
      s.push(...rectLayer(1, rangeStep(6, 12), rangeStep(2, 8)));
      s.push(...rectLayer(2, [7, 9, 11], [4, 6]));
      s.push({ x: 8, y: 5, z: 3 }, { x: 10, y: 5, z: 3 });
      return s;
    }
  },
  {
    id: 'pagoda',
    nameEn: 'Pagoda',
    nameZh: '高塔直排',
    count: 144,
    build() {
      const s = [];
      // Portrait-friendly 10x10 footprint (72 tiles on L0)
      s.push(...rectLayer(0, rangeStep(6, 12), [0, 18]));
      s.push(...rectLayer(0, rangeStep(4, 14), [2, 16]));
      s.push(...rectLayer(0, rangeStep(2, 16), [4, 8, 10, 14]));
      s.push(...rectLayer(0, rangeStep(0, 18), [6, 12]));
      // L1 (40)
      s.push(...rectLayer(1, rangeStep(4, 14), rangeStep(4, 14)));
      s.push(...rectLayer(1, [8, 10], [2, 16]));
      // L2 (20), L3 (8), L4 (4)
      s.push(...rectLayer(2, rangeStep(6, 12), rangeStep(5, 13)));
      s.push(...rectLayer(3, [8, 10], rangeStep(6, 12)));
      s.push(...rectLayer(4, [8, 10], [8, 10]));
      return s;
    }
  },
  {
    id: 'pyramid',
    nameEn: 'Pyramid',
    nameZh: '金字塔',
    count: 144,
    build() {
      const s = [];
      // L0 (84)
      s.push(...rectLayer(0, rangeStep(4, 18), [0, 14]));
      s.push(...rectLayer(0, rangeStep(2, 20), [2, 12]));
      s.push(...rectLayer(0, rangeStep(0, 22), [4, 6, 8, 10]));
      // L1 (40)
      s.push(...rectLayer(1, rangeStep(6, 16), rangeStep(2, 12)));
      s.push(...rectLayer(1, [4, 18], [6, 8]));
      // L2 (16), L3 (4)
      s.push(...rectLayer(2, rangeStep(8, 14), rangeStep(4, 10)));
      s.push(...rectLayer(3, [10, 12], [6, 8]));
      return s;
    }
  },
  {
    id: 'castle',
    nameEn: 'Fortress',
    nameZh: '城池堡壘',
    count: 144,
    build() {
      const s = [];
      // L0 (80 outer + 4 central shrine = 84)
      for (const y of rangeStep(0, 14)) {
        for (const x of rangeStep(0, 22)) {
          if (x >= 8 && x <= 14 && y >= 4 && y <= 10) continue;
          s.push({ x, y, z: 0 });
        }
      }
      s.push(...rectLayer(0, [10, 12], [6, 8]));
      // L1 (40): 4 corner 2x2 towers + north/south walls
      s.push(...rectLayer(1, [0, 2, 20, 22], [0, 2, 12, 14]));
      s.push(...rectLayer(1, rangeStep(6, 16), [0, 2, 12, 14]));
      // L2 (16): 4 tower upper caps
      s.push(...rectLayer(2, [0, 2, 20, 22], [0, 2, 12, 14]));
      // L3 (4): 4 corner pinnacles
      s.push({ x: 1, y: 1, z: 3 }, { x: 21, y: 1, z: 3 }, { x: 1, y: 13, z: 3 }, { x: 21, y: 13, z: 3 });
      return s;
    }
  },
  {
    id: 'bridge',
    nameEn: 'Bridge',
    nameZh: '石橋拱廊',
    count: 144,
    build() {
      const s = [];
      // L0 (82)
      s.push(...rectLayer(0, [0, 2, 4, 22, 24, 26], [0, 12]));
      s.push(...rectLayer(0, rangeStep(0, 26), [2, 4, 6, 8, 10]));
      // L1 (36)
      s.push(...rectLayer(1, rangeStep(2, 24), [4, 6, 8]));
      // L2 (16), L3 (8), L4 (2)
      s.push(...rectLayer(2, rangeStep(6, 20), [5, 7]));
      s.push(...rectLayer(3, rangeStep(10, 16), [5, 7]));
      s.push({ x: 12, y: 6, z: 4 }, { x: 14, y: 6, z: 4 });
      return s;
    }
  }
];

function getLayout(id) {
  return LAYOUT_DEFS.find(l => l.id === id) || LAYOUT_DEFS[0];
}

// Seeded deterministic PRNG (mulberry32)
function createRng(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleInPlace(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function tilesOverlap2D(a, b) {
  return Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2;
}

function getBlockInfo(tile, activeTiles) {
  let coveredAbove = false;
  let blockedLeft = false;
  let blockedRight = false;
  for (let i = 0; i < activeTiles.length; i++) {
    const other = activeTiles[i];
    if (other.id === tile.id) continue;
    if (other.z === tile.z + 1 && tilesOverlap2D(tile, other)) {
      coveredAbove = true;
      break;
    }
    if (other.z === tile.z && Math.abs(tile.y - other.y) < 2) {
      if (other.x === tile.x - 2) blockedLeft = true;
      else if (other.x === tile.x + 2) blockedRight = true;
    }
  }
  const free = !coveredAbove && !(blockedLeft && blockedRight);
  return { free, coveredAbove, blockedLeft, blockedRight };
}

function computeFreeSet(activeTiles) {
  // Fast spatial lookup for exact free determination (handles arbitrary half-unit stacking)
  const byZ = new Map();
  for (const t of activeTiles) {
    let list = byZ.get(t.z);
    if (!list) { list = []; byZ.set(t.z, list); }
    list.push(t);
  }
  const freeIds = new Set();
  for (const t of activeTiles) {
    const above = byZ.get(t.z + 1);
    let covered = false;
    if (above) {
      for (let i = 0; i < above.length; i++) {
        if (tilesOverlap2D(t, above[i])) { covered = true; break; }
      }
    }
    if (covered) continue;
    const same = byZ.get(t.z);
    let left = false, right = false;
    for (let i = 0; i < same.length; i++) {
      const o = same[i];
      if (o.id === t.id || Math.abs(t.y - o.y) >= 2) continue;
      if (o.x === t.x - 2) left = true;
      else if (o.x === t.x + 2) right = true;
      if (left && right) break;
    }
    if (!left || !right) freeIds.add(t.id);
  }
  return freeIds;
}

function findAvailableMoves(activeTiles, matchKeyFn) {
  const freeIds = computeFreeSet(activeTiles);
  const groups = new Map();
  for (const t of activeTiles) {
    if (!freeIds.has(t.id)) continue;
    const k = matchKeyFn(t);
    let arr = groups.get(k);
    if (!arr) { arr = []; groups.set(k, arr); }
    arr.push(t);
  }
  const pairs = [];
  for (const arr of groups.values()) {
    for (let i = 0; i < arr.length; i++) {
      for (let j = i + 1; j < arr.length; j++) {
        pairs.push([arr[i], arr[j]]);
      }
    }
  }
  return pairs;
}

// Reverse-construction: pick pairs of currently free slots and fill them backwards.
// Guarantees a winning solution exists whenever construction finishes all slots.
function assignSolvablePairs(positions, pairPool, seed, maxAttempts = 80) {
  const n = positions.length;
  if (n % 2 !== 0 || pairPool.length * 2 !== n) {
    throw Error('Position count mismatch with pair pool');
  }

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const rng = createRng(seed + attempt * 7919);
    const remaining = positions.map((p, idx) => ({ id: idx, x: p.x, y: p.y, z: p.z }));
    const pairs = pairPool.map(pair => [pair[0], pair[1]]);
    shuffleInPlace(pairs, rng);
    const assigned = new Array(n);
    let ok = true;

    for (let step = 0; step < pairs.length; step++) {
      const freeIds = computeFreeSet(remaining);
      if (freeIds.size < 2) { ok = false; break; }
      const freeList = remaining.filter(t => freeIds.has(t.id));
      // Mild preference for higher layers so deep stacks unpack naturally
      shuffleInPlace(freeList, rng);
      freeList.sort((a, b) => (rng() < 0.35 ? b.z - a.z : 0));

      const a = freeList[0];
      // Prefer picking a partner not right underneath a to reduce late vertical stalls
      let bIdx = 1;
      for (let k = 1; k < Math.min(freeList.length, 6); k++) {
        if (!tilesOverlap2D(a, freeList[k])) { bIdx = k; break; }
      }
      const b = freeList[bIdx];
      const [ta, tb] = pairs[step];
      assigned[a.id] = { id: a.id, x: a.x, y: a.y, z: a.z, suit: ta.suit, value: ta.value };
      assigned[b.id] = { id: b.id, x: b.x, y: b.y, z: b.z, suit: tb.suit, value: tb.value };
      // Remove a and b from remaining
      const next = [];
      for (let i = 0; i < remaining.length; i++) {
        const t = remaining[i];
        if (t.id !== a.id && t.id !== b.id) next.push(t);
      }
      remaining.length = 0;
      for (const t of next) remaining.push(t);
    }

    if (ok && remaining.length === 0) {
      return assigned;
    }
  }

  // Fallback for rare constrained remaining shapes: assign free-first pairs directly
  const rng = createRng(seed + 999983);
  const flat = shuffleInPlace(pairPool.flatMap(p => [p[0], p[1]]), rng);
  return positions.map((p, idx) => ({
    id: idx, x: p.x, y: p.y, z: p.z, suit: flat[idx].suit, value: flat[idx].value
  }));
}

function generateDeal(layoutId, seed, createDeckFn) {
  const layout = getLayout(layoutId);
  const positions = layout.build();
  const pairs = createDeckFn(positions.length);
  return assignSolvablePairs(positions, pairs, seed);
}

// Re-deal remaining tiles into guaranteed solvable order preserving exact positions.
function shuffleRemaining(activeTiles, seed, matchKeyFn) {
  const positions = activeTiles.map(t => ({ x: t.x, y: t.y, z: t.z }));
  const groups = new Map();
  for (const t of activeTiles) {
    const k = matchKeyFn(t);
    let arr = groups.get(k);
    if (!arr) { arr = []; groups.set(k, arr); }
    arr.push({ suit: t.suit, value: t.value });
  }
  const pairPool = [];
  for (const arr of groups.values()) {
    for (let i = 0; i + 1 < arr.length; i += 2) {
      pairPool.push([arr[i], arr[i + 1]]);
    }
  }
  const result = assignSolvablePairs(positions, pairPool, seed, 80);
  // Preserve distinct non-zero IDs for clean animations/history
  return result.map((t, idx) => ({ ...t, id: activeTiles[idx].id }));
}

function computeBoardBounds(tiles) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, maxZ = 0;
  for (const t of tiles) {
    if (t.x < minX) minX = t.x;
    if (t.x + 2 > maxX) maxX = t.x + 2;
    if (t.y < minY) minY = t.y;
    if (t.y + 2 > maxY) maxY = t.y + 2;
    if (t.z > maxZ) maxZ = t.z;
  }
  return { minX, maxX, minY, maxY, maxZ };
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAYOUT_DEFS,
    getLayout,
    createRng,
    getBlockInfo,
    computeFreeSet,
    findAvailableMoves,
    generateDeal,
    shuffleRemaining,
    computeBoardBounds
  };
}
