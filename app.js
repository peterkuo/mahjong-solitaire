'use strict';

// Mahjong Solitaire core controller, 3D SVG board renderer, persistence, backup & bilingual UI.

const APP_SLUG = 'mahjong-solitaire';
const LANG_KEY = 'mahjong-solitaire.language';
const STATE_KEY = 'mahjong-solitaire.state.v1';
const SCHEMA_VERSION = 1;

const SVG_NS = 'http://www.w3.org/2000/svg';
const TILE_W = 60;
const TILE_H = 80;
const HALF_W = TILE_W / 2;
const HALF_H = TILE_H / 2;
const DZ_X = -6;
const DZ_Y = -8;
const SIDE_X = 6;
const SIDE_Y = 8;

const el = id => document.getElementById(id);
const helpDialog = el('helpDialog');
const winDialog = el('winDialog');
const confirmDialog = el('confirmDialog');
const language = el('language');
const toast = el('toast');

let toastTimer = 0;
let flashTimer = 0;
let tickTimer = 0;
let undoSnapshot = null;
let undoSnapshotTimer = 0;
let pendingConfirmAction = null;
let hintIndex = 0;
let currentHintIds = [];
let selectedId = null;
let availablePairs = [];
let freeSet = new Set();
let isZoomed = false;
let languageChoice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { languageChoice ||= matchLanguage(localStorage.getItem(LANG_KEY)); } catch {}

const DEFAULT_SETTINGS = {
  highlightFree: true,
  cornerIndex: true,
  largePrint: false,
  sound: true,
  theme: 'jade'
};

let state = createEmptyState();

function createEmptyState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    layoutId: 'turtle',
    seed: randomSeed(),
    tiles: [],
    history: [],
    elapsedSec: 0,
    hintsUsed: 0,
    shufflesUsed: 0,
    won: false,
    winsCount: 0,
    bestTimes: {},
    settings: { ...DEFAULT_SETTINGS }
  };
}

function randomSeed() {
  return Math.floor(10000 + Math.random() * 89999);
}

function currentLangCode() {
  return languageChoice || detectLanguage(navigator.languages, navigator.language);
}

function gt() {
  return getGameStrings(currentLangCode());
}

function formatText(template, vars) {
  return String(template).replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : ''));
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
}

function layoutName(layoutId) {
  const g = gt();
  return g.layouts[layoutId] || getLayout(layoutId).nameEn;
}

function tileLabel(tile) {
  const zh = currentLangCode() === 'zh-TW';
  if (tile.suit === 'dot') return zh ? tile.value + '筒' : tile.value + ' Dots';
  if (tile.suit === 'bam') return zh ? tile.value + '條' : tile.value + ' Bamboo';
  if (tile.suit === 'wan') return zh ? tile.value + '萬' : tile.value + ' Characters';
  if (tile.suit === 'wind') {
    const map = zh ? { E: '東風', S: '南風', W: '西風', N: '北風' } : { E: 'East Wind', S: 'South Wind', W: 'West Wind', N: 'North Wind' };
    return map[tile.value] || tile.value;
  }
  if (tile.suit === 'dragon') {
    const map = zh ? { R: '紅中', G: '青發', W: '白板' } : { R: 'Red Dragon', G: 'Green Dragon', W: 'White Dragon' };
    return map[tile.value] || tile.value;
  }
  if (tile.suit === 'flower') return zh ? '花牌 ' + tile.value : 'Flower ' + tile.value;
  if (tile.suit === 'season') return zh ? '季牌 ' + tile.value : 'Season ' + tile.value;
  return tile.suit;
}

// Required hook for site.js so installed-app updates never reload mid-game.
function hasUnsavedGameWork() {
  return state.history.length > 0 && !state.won && state.tiles.length > 0;
}

function showToast(message, durationMs = 2000, actionLabel = null, onAction = null) {
  if (!toast) return;
  clearTimeout(toastTimer);
  toast.replaceChildren();
  const text = document.createElement('span');
  text.textContent = String(message ?? '');
  toast.append(text);
  toast.classList.toggle('has-action', Boolean(actionLabel && typeof onAction === 'function'));
  if (actionLabel && typeof onAction === 'function') {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toast-action';
    btn.textContent = actionLabel;
    btn.onclick = () => {
      hideToast();
      onAction();
    };
    toast.append(btn);
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(hideToast, durationMs);
}

function hideToast() {
  clearTimeout(toastTimer);
  if (!toast) return;
  toast.classList.remove('show', 'has-action');
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
}

// Global defensive error recovery escape hatch
function showErrorEscape() {
  const box = el('errorEscape');
  if (!box) return;
  el('errorEscapeText').textContent = gt().errorMsg;
  el('errorRecoverBtn').textContent = gt().errorBtn;
  box.hidden = false;
}
window.addEventListener('error', showErrorEscape);
window.addEventListener('unhandledrejection', showErrorEscape);

// Storage & validation
function isValidTile(t) {
  if (!t || typeof t !== 'object') return false;
  if (!Number.isInteger(t.id) || typeof t.x !== 'number' || typeof t.y !== 'number' || !Number.isInteger(t.z)) return false;
  if (!['dot', 'bam', 'wan', 'wind', 'dragon', 'flower', 'season'].includes(t.suit)) return false;
  return t.value !== undefined && t.value !== null;
}

function normalizeSettings(raw) {
  const s = raw && typeof raw === 'object' ? raw : {};
  const theme = ['jade', 'walnut', 'linen'].includes(s.theme) ? s.theme : 'jade';
  return {
    highlightFree: s.highlightFree !== false,
    cornerIndex: s.cornerIndex !== false,
    largePrint: Boolean(s.largePrint),
    sound: s.sound !== false,
    theme
  };
}

function saveState() {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {
    // Private browsing or quota limits must never crash gameplay.
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const s = createEmptyState();
    s.layoutId = getLayout(parsed.layoutId).id;
    s.seed = Number.isInteger(parsed.seed) && parsed.seed > 0 ? parsed.seed : randomSeed();
    s.tiles = Array.isArray(parsed.tiles) && parsed.tiles.every(isValidTile) ? parsed.tiles : [];
    s.history = Array.isArray(parsed.history) ? parsed.history.filter(pair => Array.isArray(pair) && pair.length === 2 && pair.every(isValidTile)) : [];
    s.elapsedSec = Number.isFinite(parsed.elapsedSec) && parsed.elapsedSec >= 0 ? Math.floor(parsed.elapsedSec) : 0;
    s.hintsUsed = Number.isInteger(parsed.hintsUsed) && parsed.hintsUsed >= 0 ? parsed.hintsUsed : 0;
    s.shufflesUsed = Number.isInteger(parsed.shufflesUsed) && parsed.shufflesUsed >= 0 ? parsed.shufflesUsed : 0;
    s.won = Boolean(parsed.won);
    s.winsCount = Number.isInteger(parsed.winsCount) && parsed.winsCount >= 0 ? parsed.winsCount : 0;
    if (parsed.bestTimes && typeof parsed.bestTimes === 'object') {
      for (const [k, v] of Object.entries(parsed.bestTimes)) {
        if (LAYOUT_DEFS.some(d => d.id === k) && Number.isFinite(v) && v >= 0) {
          s.bestTimes[k] = Math.floor(v);
        }
      }
    }
    s.settings = normalizeSettings(parsed.settings);
    return s;
  } catch {
    return null;
  }
}

// Parse optional deep link hash: #layout=lotus&seed=12345
function parseHashDeal() {
  const hash = location.hash ? location.hash.slice(1) : '';
  if (!hash) return null;
  const params = new URLSearchParams(hash);
  const layoutParam = params.get('layout');
  const seedParam = params.get('seed');
  if (!layoutParam && !seedParam) return null;
  const layoutId = LAYOUT_DEFS.some(d => d.id === layoutParam) ? layoutParam : state.layoutId;
  const seedNum = Number(seedParam);
  const seed = Number.isInteger(seedNum) && seedNum > 0 && seedNum <= 9999999 ? seedNum : randomSeed();
  return { layoutId, seed };
}

function clearHash() {
  if (location.protocol === 'file:' || !location.hash) return;
  try {
    history.replaceState(null, '', location.pathname + location.search);
  } catch {}
}

// SVG icon helpers for topbar buttons (zero emoji UI icons!)
function renderTopbarIcons() {
  const soundBtn = el('soundToggle');
  const zoomBtn = el('zoomToggle');
  const g = gt();
  if (state.settings.sound) {
    soundBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.8a9 9 0 0 1 0 12.4"/></svg>';
    soundBtn.setAttribute('aria-label', g.soundOn);
    soundBtn.setAttribute('aria-pressed', 'true');
  } else {
    soundBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M22 9l-6 6M16 9l6 6"/></svg>';
    soundBtn.setAttribute('aria-label', g.soundOff);
    soundBtn.setAttribute('aria-pressed', 'false');
  }
  if (isZoomed) {
    zoomBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M8 11h6"/></svg>';
    zoomBtn.setAttribute('aria-label', g.zoomOut);
    zoomBtn.setAttribute('aria-pressed', 'true');
  } else {
    zoomBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M11 8v6M8 11h6"/></svg>';
    zoomBtn.setAttribute('aria-label', g.zoomIn);
    zoomBtn.setAttribute('aria-pressed', 'false');
  }
}

function populateLayoutSelect() {
  const select = el('layoutSelect');
  const prev = state.layoutId;
  select.replaceChildren();
  for (const def of LAYOUT_DEFS) {
    select.add(new Option(layoutName(def.id), def.id));
  }
  select.value = prev;
}

function applyThemeAndSettingsUI() {
  document.body.dataset.theme = state.settings.theme;
  TileAudio.setEnabled(state.settings.sound);
  el('optHighlight').checked = state.settings.highlightFree;
  el('optIndex').checked = state.settings.cornerIndex;
  el('optLargePrint').checked = state.settings.largePrint;
  el('optSound').checked = state.settings.sound;
  el('optTheme').value = state.settings.theme;
  renderTopbarIcons();
}

function renderStatsDialog() {
  const g = gt();
  const box = el('statsSummary');
  box.replaceChildren();
  const totalCard = document.createElement('div');
  totalCard.className = 'stat-card';
  totalCard.innerHTML = `<span></span><b></b>`;
  totalCard.firstChild.textContent = g.gamesWon;
  totalCard.lastChild.textContent = String(state.winsCount);
  box.append(totalCard);

  const curBest = state.bestTimes[state.layoutId];
  const curCard = document.createElement('div');
  curCard.className = 'stat-card';
  curCard.innerHTML = `<span></span><b></b>`;
  curCard.firstChild.textContent = g.bestTime + ' · ' + layoutName(state.layoutId).split(' · ')[0];
  curCard.lastChild.textContent = curBest !== undefined ? formatTime(curBest) : g.noBest;
  box.append(curCard);
}

function translate() {
  const code = currentLangCode();
  const t = messages[code];
  const g = getGameStrings(code);
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  document.title = g.title;

  language.options[0].textContent = t.auto;
  language.value = languageChoice || 'auto';
  for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', t[id]);
  for (const node of document.querySelectorAll('[data-text]')) {
    if (t[node.dataset.text]) node.textContent = t[node.dataset.text];
  }

  el('appTitle').textContent = g.title;
  el('layoutLabel').textContent = g.layout;
  el('layoutSelect').setAttribute('aria-label', g.layout);
  el('leftLabel').textContent = g.left;
  el('pairsLabel').textContent = g.pairs;
  el('timeLabel').textContent = g.time;
  el('undoLabel').textContent = g.undo;
  el('hintLabel').textContent = g.hint;
  el('shuffleLabel').textContent = g.shuffle;
  el('newGameLabel').textContent = g.newGame;
  el('deadlockText').textContent = g.deadlockMsg;
  el('deadlockShuffleBtn').textContent = g.deadlockBtn;
  el('errorEscapeText').textContent = g.errorMsg;
  el('errorRecoverBtn').textContent = g.errorBtn;

  el('settingsHeading').textContent = g.settingsHeading;
  el('optHighlightLabel').textContent = g.optHighlight;
  el('optIndexLabel').textContent = g.optIndex;
  el('optLargePrintLabel').textContent = g.optLargePrint;
  el('optSoundLabel').textContent = g.optSound;
  el('optThemeLabel').textContent = g.optTheme;
  const themeSel = el('optTheme');
  themeSel.options[0].textContent = g.themeJade;
  themeSel.options[1].textContent = g.themeWalnut;
  themeSel.options[2].textContent = g.themeLinen;

  el('howToHeading').textContent = g.howToHeading;
  el('howToBody').innerHTML = g.howToHtml;
  el('statsHeading').textContent = g.statsHeading;
  el('exportBackupBtn').textContent = g.exportBackup;
  el('importBackupBtn').textContent = g.importBackup;
  el('sharePuzzleBtn').textContent = g.sharePuzzle;
  el('backupNote').textContent = g.backupNote;

  el('winTitle').textContent = g.winTitle;
  el('winShareBtn').textContent = g.winShare;
  el('winReplayBtn').textContent = g.winReplay;
  el('winNextBtn').textContent = g.winNext;
  el('winClose').setAttribute('aria-label', t.close);
  el('confirmClose').setAttribute('aria-label', t.close);
  el('confirmCancelBtn').textContent = g.confirmCancel;

  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: APP_SLUG, v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }

  populateLayoutSelect();
  renderTopbarIcons();
  renderStatsDialog();
  updateHud();
}

// Game engine operations
function startNewDeal(layoutId = state.layoutId, seed = randomSeed(), keepUndoSnapshot = false) {
  if (keepUndoSnapshot && state.tiles.length > 0 && !state.won && state.history.length > 0) {
    undoSnapshot = JSON.parse(JSON.stringify({
      layoutId: state.layoutId,
      seed: state.seed,
      tiles: state.tiles,
      history: state.history,
      elapsedSec: state.elapsedSec,
      hintsUsed: state.hintsUsed,
      shufflesUsed: state.shufflesUsed,
      won: state.won
    }));
    clearTimeout(undoSnapshotTimer);
    undoSnapshotTimer = setTimeout(() => { undoSnapshot = null; }, 5500);
  }
  state.layoutId = getLayout(layoutId).id;
  state.seed = seed;
  state.tiles = generateDeal(state.layoutId, state.seed, createDeck);
  state.history = [];
  state.elapsedSec = 0;
  state.hintsUsed = 0;
  state.shufflesUsed = 0;
  state.won = false;
  selectedId = null;
  currentHintIds = [];
  hintIndex = 0;
  el('layoutSelect').value = state.layoutId;
  saveState();
  renderBoard();
  updateHud();
  renderStatsDialog();
  startTimer();
}

function restoreUndoSnapshot() {
  if (!undoSnapshot) return;
  clearTimeout(undoSnapshotTimer);
  const snap = undoSnapshot;
  undoSnapshot = null;
  state.layoutId = snap.layoutId;
  state.seed = snap.seed;
  state.tiles = snap.tiles;
  state.history = snap.history;
  state.elapsedSec = snap.elapsedSec;
  state.hintsUsed = snap.hintsUsed;
  state.shufflesUsed = snap.shufflesUsed;
  state.won = snap.won;
  selectedId = null;
  currentHintIds = [];
  hintIndex = 0;
  el('layoutSelect').value = state.layoutId;
  saveState();
  renderBoard();
  updateHud();
  startTimer();
  showToast(gt().dealRestored, 1800);
}

function recomputeBoardLogic() {
  freeSet = computeFreeSet(state.tiles);
  availablePairs = findAvailableMoves(state.tiles, tileMatchKey);
}

function updateHud() {
  recomputeBoardLogic();
  el('statLeft').textContent = String(state.tiles.length);
  el('statPairs').textContent = String(availablePairs.length);
  el('statTime').textContent = formatTime(state.elapsedSec);
  el('undoBtn').disabled = state.history.length === 0 || state.won;
  el('hintBtn').disabled = state.tiles.length === 0 || state.won;
  el('shuffleBtn').disabled = state.tiles.length < 2 || state.won;
  el('deadlockBanner').hidden = !(availablePairs.length === 0 && state.tiles.length > 0 && !state.won);
  el('boardSvg').setAttribute('aria-label', formatText(gt().boardAria, {
    left: state.tiles.length,
    pairs: availablePairs.length
  }));
}

function startTimer() {
  clearInterval(tickTimer);
  tickTimer = setInterval(() => {
    if (document.visibilityState !== 'visible' || state.won || state.tiles.length === 0) return;
    if (helpDialog.open || winDialog.open || confirmDialog.open) return;
    state.elapsedSec += 1;
    el('statTime').textContent = formatTime(state.elapsedSec);
    if (state.elapsedSec % 10 === 0) saveState();
  }, 1000);
}

// Compute tight steady SVG viewBox for the FULL layout (prevents board jumping as tiles clear!)
let cachedBoundsKey = '';
let cachedViewBox = '0 0 100 100';

function getLayoutViewBox() {
  const key = state.layoutId;
  if (key !== cachedBoundsKey) {
    const pos = getLayout(state.layoutId).build();
    const b = computeBoardBounds(pos);
    const minX = b.minX * HALF_W + b.maxZ * DZ_X - 10;
    const minY = b.minY * HALF_H + b.maxZ * DZ_Y - 10;
    const maxX = b.maxX * HALF_W + SIDE_X + 12;
    const maxY = b.maxY * HALF_H + SIDE_Y + 12;
    cachedBoundsKey = key;
    cachedViewBox = `${minX} ${minY} ${maxX - minX} ${maxY - minY}`;
  }
  return cachedViewBox;
}

function renderBoard(flashBlockedId = null) {
  recomputeBoardLogic();
  const svg = el('boardSvg');
  svg.setAttribute('viewBox', getLayoutViewBox());
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

  // Sort strictly by painter's order (z ASC, y ASC, x ASC) so extruded bottom-right bevels overlap naturally.
  const ordered = [...state.tiles].sort((a, b) => (a.z - b.z) || (a.y - b.y) || (a.x - b.x));
  const showIndex = state.settings.cornerIndex;
  const largePrint = state.settings.largePrint;
  const highlightFree = state.settings.highlightFree;
  const g = gt();

  const parts = [
    `<defs>` +
    `<linearGradient id="mjFace" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0%" stop-color="#fffdf5"/><stop offset="100%" stop-color="#f2ece0"/>` +
    `</linearGradient>` +
    `<filter id="mjShadow" x="-15%" y="-15%" width="140%" height="145%">` +
    `<feDropShadow dx="1.8" dy="2.8" stdDeviation="2.1" flood-color="#0b1812" flood-opacity="0.34"/>` +
    `</filter>` +
    `</defs>`
  ];

  for (const tile of ordered) {
    const px = tile.x * HALF_W + tile.z * DZ_X;
    const py = tile.y * HALF_H + tile.z * DZ_Y;
    const isFree = freeSet.has(tile.id);
    const isSelected = selectedId === tile.id;
    const isHinted = currentHintIds.includes(tile.id);
    const isFlash = flashBlockedId === tile.id;
    const liftY = isSelected ? -5 : 0;
    const classes = ['mj-tile'];
    if (isFree) classes.push('free');
    else if (highlightFree) classes.push('blocked');
    if (isSelected) classes.push('selected');
    if (isHinted) classes.push('hinted');
    if (isFlash) classes.push('flash-blocked');

    const tileState = isSelected ? g.tileSelected : (isFree ? g.tileFree : g.tileBlocked);
    const aria = formatText(g.tileAria, {
      label: tileLabel(tile),
      layer: tile.z + 1,
      state: tileState
    });

    // Extruded ceramic ivory rim + rich jade green backing slab
    const face = renderTileFace(tile, { showIndex, largePrint });
    const shadowAttr = tile.z === 0 ? '' : ' filter="url(#mjShadow)"';
    parts.push(
      `<g class="${classes.join(' ')}" data-id="${tile.id}" role="button" tabindex="${isFree ? '0' : '-1'}" aria-label="${aria}" transform="translate(${px} ${py + liftY})"${shadowAttr}>` +
      // Outer jade slab (bottom-right depth)
      `<path d="M${SIDE_X},${SIDE_Y} H${TILE_W + SIDE_X - 6} Q${TILE_W + SIDE_X},${SIDE_Y} ${TILE_W + SIDE_X},${SIDE_Y + 6} V${TILE_H + SIDE_Y - 6} Q${TILE_W + SIDE_X},${TILE_H + SIDE_Y} ${TILE_W + SIDE_X - 6},${TILE_H + SIDE_Y} H${SIDE_X + 6} Q${SIDE_X},${TILE_H + SIDE_Y} ${SIDE_X},${TILE_H + SIDE_Y - 6} Z" fill="#2c634d"/>` +
      // Mid ivory bevel
      `<rect x="3" y="4" width="${TILE_W}" height="${TILE_H}" rx="7" fill="#d9d1be" stroke="#b9b09a" stroke-width="0.7"/>` +
      // Main tile face
      `<rect class="tile-face" x="0" y="0" width="${TILE_W}" height="${TILE_H}" rx="7" fill="url(#mjFace)" stroke="#cec6b2" stroke-width="1"/>` +
      // Inner subtle recessed frame
      `<rect x="3.5" y="3.5" width="${TILE_W - 7}" height="${TILE_H - 7}" rx="5" fill="none" stroke="#ebe4d4" stroke-width="0.8"/>` +
      // Tile SVG artwork
      face +
      // Subtle dim overlay when blocked (only if highlightFree enabled)
      `<rect class="tile-shade" x="0" y="0" width="${TILE_W}" height="${TILE_H}" rx="7" fill="#3a4540" opacity="0" pointer-events="none"/>` +
      // Selection / Hint crisp tint overlays
      `<rect class="tile-glow" x="0" y="0" width="${TILE_W}" height="${TILE_H}" rx="7" fill="#f5b335" opacity="0" pointer-events="none"/>` +
      `<rect class="tile-hint-ring" x="-2" y="-2" width="${TILE_W + 4}" height="${TILE_H + 4}" rx="9" fill="none" stroke="#24b378" stroke-width="3.5" opacity="0" pointer-events="none"/>` +
      `</g>`
    );
  }

  svg.innerHTML = parts.join('');
}

function flashBlockedTile(tile) {
  TileAudio.blocked();
  const info = getBlockInfo(tile, state.tiles);
  const g = gt();
  showToast(info.coveredAbove ? g.blockedTop : g.blockedSides, 1800);
  renderBoard(tile.id);
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => renderBoard(), 320);
}

function handleTileActivate(tileId) {
  if (state.won) return;
  const tile = state.tiles.find(t => t.id === tileId);
  if (!tile) return;

  recomputeBoardLogic();
  if (!freeSet.has(tile.id)) {
    flashBlockedTile(tile);
    return;
  }

  if (selectedId === null) {
    selectedId = tile.id;
    TileAudio.clickTile(640);
    renderBoard();
    return;
  }

  if (selectedId === tile.id) {
    selectedId = null;
    TileAudio.clickTile(480);
    renderBoard();
    return;
  }

  const first = state.tiles.find(t => t.id === selectedId);
  if (!first) {
    selectedId = tile.id;
    renderBoard();
    return;
  }

  if (tileMatchKey(first) === tileMatchKey(tile)) {
    // Valid match!
    TileAudio.matchPair();
    state.history.push([first, tile]);
    state.tiles = state.tiles.filter(t => t.id !== first.id && t.id !== tile.id);
    selectedId = null;
    currentHintIds = [];
    hintIndex = 0;

    if (state.tiles.length === 0) {
      handleVictory();
    } else {
      saveState();
      renderBoard();
      updateHud();
    }
  } else {
    // Switch selection seamlessly so elders don't have to unselect first
    selectedId = tile.id;
    TileAudio.clickTile(580);
    renderBoard();
  }
}

function handleVictory() {
  state.won = true;
  state.winsCount += 1;
  const prevBest = state.bestTimes[state.layoutId];
  const isNewBest = prevBest === undefined || state.elapsedSec < prevBest;
  if (isNewBest) state.bestTimes[state.layoutId] = state.elapsedSec;
  saveState();
  renderBoard();
  updateHud();
  renderStatsDialog();
  TileAudio.win();

  const g = gt();
  el('winSub').textContent = formatText(g.winSub, {
    layout: layoutName(state.layoutId),
    seed: state.seed
  }) + (isNewBest ? ' ' + g.winNewBest : '');
  const box = el('winStats');
  box.replaceChildren();
  const entries = [
    [g.winTime, formatTime(state.elapsedSec)],
    [g.winHints, String(state.hintsUsed)],
    [g.winShuffles, String(state.shufflesUsed)]
  ];
  for (const [k, v] of entries) {
    const card = document.createElement('div');
    card.className = 'stat-card';
    card.innerHTML = '<span></span><b></b>';
    card.firstChild.textContent = k;
    card.lastChild.textContent = v;
    box.append(card);
  }
  if (!winDialog.open) winDialog.showModal();
}

function doUndo() {
  if (state.history.length === 0 || state.won) return;
  const pair = state.history.pop();
  state.tiles.push(pair[0], pair[1]);
  selectedId = null;
  currentHintIds = [];
  hintIndex = 0;
  TileAudio.clickTile(500);
  saveState();
  renderBoard();
  updateHud();
  showToast(gt().undoneMsg, 1400);
}

function doHint() {
  if (state.won || state.tiles.length === 0) return;
  recomputeBoardLogic();
  if (availablePairs.length === 0) {
    TileAudio.blocked();
    showToast(gt().noMovesHint, 2400);
    return;
  }
  const pair = availablePairs[hintIndex % availablePairs.length];
  hintIndex += 1;
  state.hintsUsed += 1;
  currentHintIds = [pair[0].id, pair[1].id];
  selectedId = null;
  TileAudio.clickTile(760);
  saveState();
  renderBoard();
}

function doShuffle() {
  if (state.tiles.length < 2 || state.won) return;
  const shuffleSeed = randomSeed() + state.shufflesUsed * 131 + state.tiles.length;
  state.tiles = shuffleRemaining(state.tiles, shuffleSeed, tileMatchKey);
  state.shufflesUsed += 1;
  selectedId = null;
  currentHintIds = [];
  hintIndex = 0;
  TileAudio.shuffle();
  saveState();
  renderBoard();
  updateHud();
  showToast(gt().shuffledMsg, 1800);
}

function askConfirm(title, okText, onConfirm) {
  const g = gt();
  el('confirmTitle').textContent = title;
  el('confirmBody').textContent = g.confirmBody;
  el('confirmOkBtn').textContent = okText;
  pendingConfirmAction = onConfirm;
  confirmDialog.showModal();
}

function requestNewDeal() {
  const g = gt();
  if (state.history.length > 0 && !state.won && state.tiles.length > 0) {
    askConfirm(g.confirmTitle, g.confirmOk, () => {
      startNewDeal(state.layoutId, randomSeed(), true);
      showToast(g.newDealStarted, 5000, g.undoRestore, restoreUndoSnapshot);
    });
  } else {
    startNewDeal(state.layoutId, randomSeed(), false);
    showToast(g.newDealStarted, 1500);
  }
}

function requestSwitchLayout(nextLayoutId) {
  if (nextLayoutId === state.layoutId) return;
  const g = gt();
  if (state.history.length > 0 && !state.won && state.tiles.length > 0) {
    el('layoutSelect').value = state.layoutId; // keep current visual until confirmed
    askConfirm(g.confirmSwitchTitle, g.confirmSwitchOk, () => {
      startNewDeal(nextLayoutId, randomSeed(), true);
      showToast(layoutName(nextLayoutId), 5000, g.undoRestore, restoreUndoSnapshot);
    });
  } else {
    startNewDeal(nextLayoutId, randomSeed(), false);
  }
}

// Share readable summary + seeded link (R053 & R102 — zero spoilers)
function buildShareUrl() {
  if (location.protocol === 'file:') return '';
  const base = location.origin + location.pathname;
  return `${base}#layout=${encodeURIComponent(state.layoutId)}&seed=${encodeURIComponent(state.seed)}`;
}

async function shareText(summary) {
  const url = buildShareUrl();
  const payload = url ? `${summary}\n${url}` : summary;
  const g = gt();
  if (navigator.share && url) {
    try {
      await navigator.share({ title: g.title, text: summary, url });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(payload);
    showToast(g.shareCopied, 2000);
  } catch {
    showToast(g.shareFailed, 2600);
  }
}

// JSON Backup Export & Import
function exportBackup() {
  const data = JSON.stringify({
    app: APP_SLUG,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    winsCount: state.winsCount,
    bestTimes: state.bestTimes,
    settings: state.settings
  }, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.setAttribute('href', url);
  a.setAttribute('download', 'mahjong-solitaire-backup.json');
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(gt().backupExported, 2000);
}

function importBackupFile(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      if (!parsed || parsed.app !== APP_SLUG || typeof parsed.winsCount !== 'number') {
        throw Error('invalid');
      }
      state.winsCount = Math.max(state.winsCount, Math.floor(parsed.winsCount));
      if (parsed.bestTimes && typeof parsed.bestTimes === 'object') {
        for (const [k, v] of Object.entries(parsed.bestTimes)) {
          if (LAYOUT_DEFS.some(d => d.id === k) && Number.isFinite(v) && v >= 0) {
            const val = Math.floor(v);
            if (state.bestTimes[k] === undefined || val < state.bestTimes[k]) {
              state.bestTimes[k] = val;
            }
          }
        }
      }
      if (parsed.settings) state.settings = normalizeSettings(parsed.settings);
      saveState();
      applyThemeAndSettingsUI();
      renderStatsDialog();
      renderBoard();
      showToast(gt().backupImported, 2200);
    } catch {
      showToast(gt().backupInvalid, 2400);
    }
  };
  reader.readAsText(file);
}

// Wire DOM events
function bindEvents() {
  // Language switcher inside Help dialog (R100)
  language.add(new Option('', 'auto'));
  for (const [code, text] of Object.entries(messages)) {
    language.add(new Option(text.name, code));
  }
  language.onchange = () => {
    languageChoice = matchLanguage(language.value);
    try {
      if (languageChoice) localStorage.setItem(LANG_KEY, languageChoice);
      else localStorage.removeItem(LANG_KEY);
    } catch {}
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    translate();
    renderBoard();
  };
  window.addEventListener('languagechange', () => {
    if (!languageChoice) {
      translate();
      renderBoard();
    }
  });

  el('version').textContent = RELEASE;
  el('help').onclick = () => {
    renderStatsDialog();
    helpDialog.showModal();
  };

  el('soundToggle').onclick = () => {
    state.settings.sound = !state.settings.sound;
    applyThemeAndSettingsUI();
    if (state.settings.sound) TileAudio.clickTile(660);
    saveState();
  };

  el('zoomToggle').onclick = () => {
    isZoomed = !isZoomed;
    const scroller = el('boardScroller');
    scroller.classList.toggle('zoomed', isZoomed);
    renderTopbarIcons();
    if (isZoomed) {
      requestAnimationFrame(() => {
        scroller.scrollLeft = Math.max(0, (scroller.scrollWidth - scroller.clientWidth) / 2);
        scroller.scrollTop = Math.max(0, (scroller.scrollHeight - scroller.clientHeight) / 3);
      });
    } else {
      scroller.scrollLeft = 0;
      scroller.scrollTop = 0;
    }
  };

  el('layoutSelect').onchange = e => requestSwitchLayout(e.target.value);
  el('undoBtn').onclick = doUndo;
  el('hintBtn').onclick = doHint;
  el('shuffleBtn').onclick = doShuffle;
  el('deadlockShuffleBtn').onclick = doShuffle;
  el('newGameBtn').onclick = requestNewDeal;
  el('errorRecoverBtn').onclick = () => {
    el('errorEscape').hidden = true;
    const savedSettings = state.settings;
    state = createEmptyState();
    state.settings = savedSettings;
    startNewDeal(state.layoutId, randomSeed(), false);
  };

  // Board click & keyboard delegate
  const svg = el('boardSvg');
  svg.addEventListener('click', e => {
    const node = e.target.closest('.mj-tile');
    if (!node) return;
    handleTileActivate(Number(node.dataset.id));
  });
  svg.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const node = e.target.closest('.mj-tile');
    if (!node) return;
    e.preventDefault();
    handleTileActivate(Number(node.dataset.id));
  });

  // Settings inside Help
  el('optHighlight').onchange = e => {
    state.settings.highlightFree = e.target.checked;
    saveState();
    renderBoard();
  };
  el('optIndex').onchange = e => {
    state.settings.cornerIndex = e.target.checked;
    saveState();
    renderBoard();
  };
  el('optLargePrint').onchange = e => {
    state.settings.largePrint = e.target.checked;
    saveState();
    renderBoard();
  };
  el('optSound').onchange = e => {
    state.settings.sound = e.target.checked;
    applyThemeAndSettingsUI();
    saveState();
  };
  el('optTheme').onchange = e => {
    state.settings.theme = e.target.value;
    applyThemeAndSettingsUI();
    saveState();
  };

  // Backup & Share
  el('exportBackupBtn').onclick = exportBackup;
  el('importBackupBtn').onclick = () => el('importBackupFile').click();
  el('importBackupFile').onchange = e => {
    const file = e.target.files?.[0];
    if (file) importBackupFile(file);
    e.target.value = '';
  };
  el('sharePuzzleBtn').onclick = () => {
    const text = formatText(gt().shareDealText, {
      layout: layoutName(state.layoutId),
      seed: state.seed
    });
    shareText(text);
  };

  // Victory dialog actions
  el('winShareBtn').onclick = () => {
    const text = formatText(gt().shareWinText, {
      layout: layoutName(state.layoutId),
      seed: state.seed,
      time: formatTime(state.elapsedSec),
      hints: state.hintsUsed,
      shuffles: state.shufflesUsed
    });
    shareText(text);
  };
  el('winReplayBtn').onclick = () => {
    winDialog.close();
    startNewDeal(state.layoutId, randomSeed(), false);
  };
  el('winNextBtn').onclick = () => {
    winDialog.close();
    const idx = LAYOUT_DEFS.findIndex(d => d.id === state.layoutId);
    const next = LAYOUT_DEFS[(idx + 1) % LAYOUT_DEFS.length].id;
    startNewDeal(next, randomSeed(), false);
  };

  // Confirm dialog actions
  el('confirmCancelBtn').onclick = () => {
    pendingConfirmAction = null;
    confirmDialog.close();
  };
  el('confirmOkBtn').onclick = () => {
    const fn = pendingConfirmAction;
    pendingConfirmAction = null;
    confirmDialog.close();
    if (typeof fn === 'function') fn();
  };

  // Global keyboard shortcuts
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || helpDialog.open || winDialog.open || confirmDialog.open) return;
    if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && k === 'z') {
      e.preventDefault();
      doUndo();
    } else if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      if (k === 'z') doUndo();
      else if (k === 'h') doHint();
      else if (k === 'escape' && selectedId !== null) {
        selectedId = null;
        renderBoard();
      } else if (k === '?') {
        renderStatsDialog();
        helpDialog.showModal();
      }
    }
  });
}

// Initialize app
function init() {
  const loaded = loadState();
  if (loaded) state = loaded;
  bindEvents();
  translate();
  applyThemeAndSettingsUI();

  const deepDeal = parseHashDeal();
  if (deepDeal) {
    startNewDeal(deepDeal.layoutId, deepDeal.seed, false);
    clearHash();
  } else if (state.tiles.length > 0 && !state.won) {
    el('layoutSelect').value = state.layoutId;
    renderBoard();
    updateHud();
    startTimer();
  } else {
    startNewDeal(state.layoutId, state.seed, false);
  }
}

init();
