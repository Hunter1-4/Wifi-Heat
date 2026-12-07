'use strict';

// ═══════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════

// AP model presets: {txPower24, txPower5, txPower6, gain24, gain5, gain6} all in dBm/dBi
const AP_PRESETS = {
  cisco_9115:   { name: 'Cisco Catalyst 9115', txPower24: 20, txPower5: 20, txPower6: 0,  gain24: 3, gain5: 4, gain6: 0  },
  cisco_9120:   { name: 'Cisco Catalyst 9120', txPower24: 20, txPower5: 20, txPower6: 0, gain24: 3, gain5: 5, gain6: 0   },
  ruckus_r550:  { name: 'Ruckus R550',         txPower24: 23, txPower5: 23, txPower6: 0,  gain24: 3, gain5: 4, gain6: 0  },
  ruckus_r750:  { name: 'Ruckus R750',         txPower24: 23, txPower5: 23, txPower6: 0, gain24: 4, gain5: 5, gain6: 0   },
  meraki_mr46:  { name: 'Meraki MR46',         txPower24: 20, txPower5: 20, txPower6: 0,  gain24: 3, gain5: 5, gain6: 0  },
  generic:      { name: 'Generic AP',          txPower24: 20, txPower5: 20, txPower6: 20, gain24: 3, gain5: 4, gain6: 4  },
};

// UniFi: [2.4 tx, gain, 5 tx, gain, 6 tx, gain] from techspecs.ui.com, Dec 2026. 0 = no radio.
const UNIFI_APS = {
  'U7 Lite': [23, 4, 24, 5, 0, 0],
  'U7 Long-Range': [26, 4, 27, 6, 0, 0],
  'U7 Pro': [23, 4, 26, 6, 23, 5.8],
  'U7 Pro Max': [23, 4, 29, 6, 23, 5.9],
  'U7 Pro XG': [23, 4, 26, 5, 24, 6],
  'U7 Pro XGS': [23, 4, 29, 6, 24, 6],
  'U7 Pro Wall': [22, 4, 26, 5, 23, 6],
  'U7 Pro XG Wall': [23, 4, 26, 6, 24, 6],
  'U7 In-Wall': [23, 4, 24, 8, 0, 0],
  'U7 Pro Outdoor': [23, 8, 26, 11, 26, 10],
  'U7 Outdoor': [23, 8, 26, 12.5, 0, 0],
  'U7 Mesh': [23, 3, 24, 6, 0, 0],
  'U7 Mesh Wall': [23, 6, 24, 6, 0, 0],
  'U7 Industrial': [23, 8, 24, 10, 0, 0],
  'E7': [23, 5, 30, 6, 24, 6],
  'E7 Campus': [23, 9, 30, 12, 30, 12],
  'E7 Campus Indoor': [23, 9, 30, 12, 30, 12],
  'U6 Lite': [23, 2.8, 23, 3, 0, 0],
  'U6+': [23, 3, 23, 5.4, 0, 0],
  'U6 Pro': [22, 4, 26, 6, 0, 0],
  'U6 Long-Range': [26, 4, 26, 5.5, 0, 0],
  'U6 Enterprise': [22, 3.2, 26, 5.3, 26, 6],
  'U6 Enterprise In-Wall': [22, 4, 26, 5.8, 26, 5.8],
  'U6 In-Wall': [22, 5, 26, 5.9, 0, 0],
  'U6 Mesh': [22, 3, 26, 5, 0, 0],
  'U6 Mesh Pro': [22, 8, 27, 8, 0, 0],
  'U6 Extender': [22, 5, 26, 6, 0, 0],
  'UAP AC Lite': [20, 3, 20, 3, 0, 0],
  'UAP AC LR': [24, 3, 22, 3, 0, 0],
  'UAP AC Pro': [22, 3, 22, 3, 0, 0],
  'UAP nanoHD': [23, 2.8, 26, 3, 0, 0],
  'UAP In-Wall HD': [23, 1.8, 26, 4, 0, 0],
  'UAP AC In-Wall': [20, 1, 20, 2, 0, 0],
  'UAP AC Mesh': [20, 3, 20, 4, 0, 0],
  'UAP AC Mesh Pro': [22, 8, 22, 8, 0, 0],
};
for (const [model, [txPower24, gain24, txPower5, gain5, txPower6, gain6]] of Object.entries(UNIFI_APS)) {
  AP_PRESETS['unifi:' + model] = { name: 'UniFi ' + model, txPower24, txPower5, txPower6, gain24, gain5, gain6 };
}

const WALL_TYPES = {
  opening:   { label: 'Opening / Doorway',       attn24:  0, attn5:  0, attn6:  0, color: '#22c55e' },
  drywall:   { label: 'Drywall / Gypsum',        attn24:  3, attn5:  4, attn6:  5, color: '#94a3b8' },
  wood_ext:  { label: 'Wood Frame Exterior',     attn24:  5, attn5:  7, attn6:  9, color: '#a16207' },
  brick:     { label: 'Brick Exterior',          attn24:  8, attn5: 10, attn6: 12, color: '#b45309' },
  cmu:       { label: 'CMU Block',               attn24: 12, attn5: 15, attn6: 18, color: '#6b7280' },
  concrete:  { label: 'Reinforced Concrete',     attn24: 20, attn5: 25, attn6: 28, color: '#374151' },
  glass:     { label: 'Standard Glass',          attn24:  2, attn5:  3, attn6:  4, color: '#38bdf8' },
  loe_glass: { label: 'Low-E Glass',             attn24:  8, attn5: 12, attn6: 15, color: '#0ea5e9' },
  metal:     { label: 'Metal / Steel Door',      attn24: 15, attn5: 20, attn6: 22, color: '#78716c' },
  foil:      { label: 'Foil-backed Insulation',  attn24: 10, attn5: 15, attn6: 17, color: '#fbbf24' },
};

// Drawing scales as feet of building per inch of paper
const DRAWING_SCALES = [
  ['1/16" = 1\'', 16], ['3/32" = 1\'', 32 / 3], ['1/8" = 1\'', 8], ['3/16" = 1\'', 16 / 3],
  ['1/4" = 1\'', 4], ['3/8" = 1\'', 8 / 3], ['1/2" = 1\'', 2], ['1" = 10\'', 10],
  ['1" = 20\'', 20], ['1" = 30\'', 30], ['1" = 40\'', 40], ['1" = 50\'', 50], ['1" = 60\'', 60],
];
const DEFAULT_SCALE_FT_PER_IN = 8;  // 1/8" = 1'
const GUESS_IMAGE_WIDTH_FT = 100;   // images carry no paper size

// ═══════════════════════════════════════════════════════════════
// STATE
// ═══════════════════════════════════════════════════════════════

const state = {
  // Floor plan
  planImg: null,
  planDataUrl: null,

  // Viewport
  offsetX: 0, offsetY: 0, zoom: 1,

  // Scale: pixels per foot in world coords
  pixelsPerFoot: null,
  pxPerInch: null,       // plan pixels per paper inch (PDF plans only)
  scaleLabel: '',
  scaleConfirmed: false, // false while the scale is only a guess
  pendingTool: null,     // tool to return to once setup is done
  ruler: null,           // {p1, p2} for the Measure tool
  trace: null,           // corners while the user traces the exterior walls
  perimeter: null,       // finished exterior outline, world coords
  materials: { interior: 'drywall', exterior: 'brick' },

  // Data
  walls: [],          // {id, p1:{x,y}, p2:{x,y}, typeKey}
  measurements: [],   // {id, gx, gy, cx, cy, r24, r5, r6, ch24, ch5, ch6, snr24, snr5, snr6, notes}

  // Tools
  activeTool: 'pan',
  activeWallType: 'drywall',
  activeBand: '5',
  gridSizeFt: 20,

  // Mode
  appMode: 'survey',   // 'survey' | 'predictive'

  // AP placements (predictive mode)
  apPlacements: [],    // {id, wx, wy, name, txPower24, txPower5, txPower6, gain24, gain5, gain6}
  selectedApId: null,

  // Drawing state
  isPanning: false,
  panStartMouse: null,
  panStartOffset: null,
  wallDrawStart: null,   // world coords of wall start point
  scalePoint1: null,
  scalePoint2: null,
  scaleMeasureFt: null,
  scalePending: false,

  // Selection
  selectedMeasId: null,
  selectedCell: null,   // {gx, gy, cx, cy} in world coords

  // Undo stack (walls only for simplicity)
  undoStack: [],

  // Mouse (screen coords)
  mouseX: 0, mouseY: 0,
};

// ═══════════════════════════════════════════════════════════════
// CANVAS REFS
// ═══════════════════════════════════════════════════════════════

const cv = {
  floor:   null, heatmap: null, walls: null,
  grid:    null, points:  null, logo:  null, ui: null,
};
const ctx = {};
let canvasWrap;

function initCanvases() {
  canvasWrap = document.getElementById('canvas-wrap');
  for (const key of Object.keys(cv)) {
    cv[key] = document.getElementById('canvas-' + key);
    ctx[key] = cv[key].getContext('2d');
  }
  resizeCanvases();
  new ResizeObserver(resizeCanvases).observe(canvasWrap);
}

function resizeCanvases() {
  const w = canvasWrap.clientWidth;
  const h = canvasWrap.clientHeight;
  for (const c of Object.values(cv)) { c.width = w; c.height = h; }
  redrawAll();
}

// ═══════════════════════════════════════════════════════════════
// COORDINATE HELPERS
// ═══════════════════════════════════════════════════════════════

function worldToScreen(wx, wy) {
  return { x: wx * state.zoom + state.offsetX, y: wy * state.zoom + state.offsetY };
}
function screenToWorld(sx, sy) {
  return { x: (sx - state.offsetX) / state.zoom, y: (sy - state.offsetY) / state.zoom };
}
function snapToGrid(wx, wy) {
  if (!state.pixelsPerFoot) return { gx: 0, gy: 0, cx: wx, cy: wy };
  const gsz = state.gridSizeFt * state.pixelsPerFoot;
  const gx = Math.floor(wx / gsz);
  const gy = Math.floor(wy / gsz);
  return { gx, gy, cx: (gx + 0.5) * gsz, cy: (gy + 0.5) * gsz };
}

// ═══════════════════════════════════════════════════════════════
// DRAWING
// ═══════════════════════════════════════════════════════════════

function clearCanvas(key) {
  ctx[key].clearRect(0, 0, cv[key].width, cv[key].height);
}

function drawFloorPlan() {
  clearCanvas('floor');
  if (!state.planImg) return;
  const opacity = document.getElementById('layer-plan-opacity').value / 100;
  const show = document.getElementById('layer-plan').checked;
  if (!show) return;
  ctx.floor.save();
  ctx.floor.globalAlpha = opacity;
  ctx.floor.drawImage(state.planImg,
    state.offsetX, state.offsetY,
    state.planImg.width * state.zoom,
    state.planImg.height * state.zoom);
  ctx.floor.restore();
}

function drawWalls() {
  clearCanvas('walls');
  if (!document.getElementById('layer-walls').checked) return;
  for (const w of state.walls) {
    const p1s = worldToScreen(w.p1.x, w.p1.y);
    const p2s = worldToScreen(w.p2.x, w.p2.y);
    const wt = WALL_TYPES[w.typeKey] || WALL_TYPES.drywall;
    ctx.walls.save();
    ctx.walls.strokeStyle = wt.color;
    ctx.walls.lineWidth = w.typeKey === 'opening' ? 2 : (w.typeKey === 'concrete' || w.typeKey === 'cmu' ? 5 : 3);
    ctx.walls.lineCap = 'round';
    if (w.typeKey === 'opening') ctx.walls.setLineDash([6, 4]);
    ctx.walls.beginPath();
    ctx.walls.moveTo(p1s.x, p1s.y);
    ctx.walls.lineTo(p2s.x, p2s.y);
    ctx.walls.stroke();
    ctx.walls.restore();
  }
}

function drawGrid() {
  clearCanvas('grid');
  if (!document.getElementById('layer-grid').checked) return;
  if (!state.pixelsPerFoot) return;
  const gsz = state.gridSizeFt * state.pixelsPerFoot;
  const W = cv.grid.width, H = cv.grid.height;
  ctx.grid.save();
  ctx.grid.strokeStyle = 'rgba(37,99,235,0.55)';
  ctx.grid.lineWidth = 1;

  // vertical lines
  const startX = Math.floor(-state.offsetX / state.zoom / gsz) * gsz;
  for (let wx = startX; ; wx += gsz) {
    const sx = wx * state.zoom + state.offsetX;
    if (sx > W) break;
    ctx.grid.beginPath();
    ctx.grid.moveTo(sx, 0);
    ctx.grid.lineTo(sx, H);
    ctx.grid.stroke();
    // label
    const col = Math.round(wx / gsz);
    if (col >= 0) {
      ctx.grid.fillStyle = 'rgba(37,99,235,0.95)';
      ctx.grid.font = '10px system-ui';
      ctx.grid.fillText('C' + col, sx + 2, 12);
    }
  }

  // horizontal lines
  const startY = Math.floor(-state.offsetY / state.zoom / gsz) * gsz;
  for (let wy = startY; ; wy += gsz) {
    const sy = wy * state.zoom + state.offsetY;
    if (sy > H) break;
    ctx.grid.beginPath();
    ctx.grid.moveTo(0, sy);
    ctx.grid.lineTo(W, sy);
    ctx.grid.stroke();
    const row = Math.round(wy / gsz);
    if (row >= 0) {
      ctx.grid.fillStyle = 'rgba(37,99,235,0.95)';
      ctx.grid.font = '10px system-ui';
      ctx.grid.fillText('R' + row, 2, sy + 11);
    }
  }

  // highlight selected cell
  if (state.selectedCell && document.getElementById('layer-grid').checked) {
    const gsz = state.gridSizeFt * state.pixelsPerFoot;
    const sx = state.selectedCell.gx * gsz * state.zoom + state.offsetX;
    const sy = state.selectedCell.gy * gsz * state.zoom + state.offsetY;
    const sw = gsz * state.zoom;
    ctx.grid.strokeStyle = 'rgba(59,130,246,0.8)';
    ctx.grid.lineWidth = 2;
    ctx.grid.strokeRect(sx, sy, sw, sw);
    ctx.grid.fillStyle = 'rgba(59,130,246,0.08)';
    ctx.grid.fillRect(sx, sy, sw, sw);
  }

  ctx.grid.restore();
}

function drawPoints() {
  clearCanvas('points');
  if (!document.getElementById('layer-points').checked) return;
  for (const m of state.measurements) {
    const sc = worldToScreen(m.cx, m.cy);
    const rssi = getBandRSSI(m, state.activeBand);
    const col = rssi !== null ? rssiToHex(rssi) : '#888';
    const isSelected = m.id === state.selectedMeasId;

    ctx.points.save();
    // size the circle around the number so it always fits
    const label = rssi !== null ? String(rssi) : '';
    ctx.points.font = `bold ${isSelected ? 16 : 14}px Arial`;
    const radius = Math.max(isSelected ? 20 : 17, ctx.points.measureText(label).width / 2 + 6);
    ctx.points.beginPath();
    ctx.points.arc(sc.x, sc.y, radius, 0, Math.PI * 2);
    ctx.points.fillStyle = col;
    ctx.points.fill();
    ctx.points.strokeStyle = isSelected ? '#2563eb' : '#111';
    ctx.points.lineWidth = isSelected ? 3 : 1.5;
    ctx.points.stroke();

    if (label) {
      // black on light colours, white on dark ones
      const [r, g, bl] = rssiToRGB(rssi);
      ctx.points.fillStyle = r * 0.3 + g * 0.59 + bl * 0.11 > 110 ? '#000' : '#fff';
      ctx.points.textAlign = 'center';
      ctx.points.textBaseline = 'middle';
      ctx.points.fillText(label, sc.x, sc.y + 1);
    }
    ctx.points.restore();
  }
  drawAPs();
}

function drawUIOverlay() {
  clearCanvas('ui');
  const W = cv.ui.width, H = cv.ui.height;

  // Scale calibration in progress
  if (state.scalePending) {
    if (state.scalePoint1) {
      const p1s = worldToScreen(state.scalePoint1.x, state.scalePoint1.y);
      ctx.ui.save();
      ctx.ui.strokeStyle = '#fbbf24';
      ctx.ui.fillStyle = '#fbbf24';
      ctx.ui.lineWidth = 2;
      ctx.ui.setLineDash([5, 3]);
      ctx.ui.beginPath();
      ctx.ui.moveTo(p1s.x, p1s.y);
      const end = state.scalePoint2 ? worldToScreen(state.scalePoint2.x, state.scalePoint2.y) : { x: state.mouseX, y: state.mouseY };
      ctx.ui.lineTo(end.x, end.y);
      ctx.ui.stroke();
      ctx.ui.beginPath();
      ctx.ui.arc(p1s.x, p1s.y, 5, 0, Math.PI * 2);
      ctx.ui.fill();
      ctx.ui.restore();
    }
  }

  // Measure tool
  if (state.activeTool === 'ruler' && state.ruler && state.pixelsPerFoot) {
    const a = worldToScreen(state.ruler.p1.x, state.ruler.p1.y);
    const end = state.ruler.p2;
    const b = end ? worldToScreen(end.x, end.y) : { x: state.mouseX, y: state.mouseY };
    const label = formatFeet(Math.hypot(b.x - a.x, b.y - a.y) / state.zoom / state.pixelsPerFoot);
    ctx.ui.save();
    ctx.ui.strokeStyle = '#e11d48';
    ctx.ui.lineWidth = 2;
    ctx.ui.beginPath();
    ctx.ui.moveTo(a.x, a.y);
    ctx.ui.lineTo(b.x, b.y);
    ctx.ui.stroke();
    ctx.ui.font = 'bold 13px system-ui';
    const w = ctx.ui.measureText(label).width + 10;
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    ctx.ui.fillStyle = '#e11d48';
    ctx.ui.fillRect(mx - w / 2, my - 22, w, 18);
    ctx.ui.fillStyle = '#fff';
    ctx.ui.textAlign = 'center';
    ctx.ui.fillText(label, mx, my - 9);
    ctx.ui.restore();
  }

  // Tracing the exterior walls
  if (state.trace && state.trace.length) {
    const pts = state.trace.map(p => worldToScreen(p.x, p.y));
    ctx.ui.save();
    ctx.ui.strokeStyle = '#e11d48';
    ctx.ui.fillStyle = '#e11d48';
    ctx.ui.lineWidth = 3;
    ctx.ui.beginPath();
    ctx.ui.moveTo(pts[0].x, pts[0].y);
    pts.slice(1).forEach(p => ctx.ui.lineTo(p.x, p.y));
    ctx.ui.lineTo(state.mouseX, state.mouseY);
    ctx.ui.stroke();
    for (const [i, p] of pts.entries()) {
      ctx.ui.beginPath();
      ctx.ui.arc(p.x, p.y, i === 0 ? 7 : 4, 0, Math.PI * 2);
      ctx.ui.fill();
    }
    ctx.ui.restore();
  }

  // Hover cell highlight (measure tool)
  if (state.activeTool === 'measure' && state.pixelsPerFoot && state.planImg) {
    const world = screenToWorld(state.mouseX, state.mouseY);
    const cell = snapToGrid(world.x, world.y);
    const gsz = state.gridSizeFt * state.pixelsPerFoot;
    const sx = cell.gx * gsz * state.zoom + state.offsetX;
    const sy = cell.gy * gsz * state.zoom + state.offsetY;
    const sw = gsz * state.zoom;
    ctx.ui.save();
    ctx.ui.fillStyle = 'rgba(59,130,246,0.15)';
    ctx.ui.fillRect(sx, sy, sw, sw);
    ctx.ui.strokeStyle = 'rgba(59,130,246,0.6)';
    ctx.ui.lineWidth = 1.5;
    ctx.ui.strokeRect(sx, sy, sw, sw);
    ctx.ui.restore();
  }

  // Crosshair for wall and scale tools
  if (state.scalePending && state.planImg) {
    ctx.ui.save();
    ctx.ui.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.ui.lineWidth = 1;
    ctx.ui.setLineDash([4, 4]);
    ctx.ui.beginPath();
    ctx.ui.moveTo(state.mouseX, 0); ctx.ui.lineTo(state.mouseX, H);
    ctx.ui.moveTo(0, state.mouseY); ctx.ui.lineTo(W, state.mouseY);
    ctx.ui.stroke();
    ctx.ui.restore();
  }
}

function drawAPs() {
  // APs are drawn on the points canvas (above walls/grid)
  for (const ap of state.apPlacements) {
    const sc = worldToScreen(ap.wx, ap.wy);
    const isSelected = ap.id === state.selectedApId;
    ctx.points.save();
    // Outer ring
    ctx.points.beginPath();
    ctx.points.arc(sc.x, sc.y, isSelected ? 14 : 11, 0, Math.PI * 2);
    ctx.points.fillStyle = isSelected ? 'rgba(59,130,246,0.3)' : 'rgba(59,130,246,0.15)';
    ctx.points.fill();
    ctx.points.strokeStyle = '#3b82f6';
    ctx.points.lineWidth = isSelected ? 2 : 1.5;
    ctx.points.stroke();
    // Inner dot
    ctx.points.beginPath();
    ctx.points.arc(sc.x, sc.y, 5, 0, Math.PI * 2);
    ctx.points.fillStyle = '#3b82f6';
    ctx.points.fill();
    // Label
    ctx.points.fillStyle = '#fff';
    ctx.points.font = '10px system-ui';
    ctx.points.textAlign = 'center';
    ctx.points.fillText(ap.name || 'AP', sc.x, sc.y + 22);
    ctx.points.restore();
  }
}

function redrawAll() {
  updateSteps();
  drawLogo();
  updateScrollbars();
  drawFloorPlan();
  drawHeatmapLayer();
  drawWalls();
  drawGrid();
  clearCanvas('points');
  if (state.appMode === 'survey') drawPoints();
  else drawAPs();
  drawUIOverlay();
}

// ═══════════════════════════════════════════════════════════════
// HEAT MAP
// ═══════════════════════════════════════════════════════════════

function getBandRSSI(m, band) {
  const v = band === '2.4' ? m.r24 : band === '5' ? m.r5 : m.r6;
  return (v !== null && v !== undefined && v !== '') ? parseFloat(v) : null;
}

function getWallAttn(wall, band) {
  const wt = WALL_TYPES[wall.typeKey] || WALL_TYPES.drywall;
  return band === '2.4' ? wt.attn24 : band === '5' ? wt.attn5 : wt.attn6;
}

function segmentsIntersect(p1, p2, p3, p4) {
  const d1x = p2.x - p1.x, d1y = p2.y - p1.y;
  const d2x = p4.x - p3.x, d2y = p4.y - p3.y;
  const cross = d1x * d2y - d1y * d2x;
  if (Math.abs(cross) < 1e-10) return false;
  const dx = p3.x - p1.x, dy = p3.y - p1.y;
  const t = (dx * d2y - dy * d2x) / cross;
  const u = (dx * d1y - dy * d1x) / cross;
  return t > 0.01 && t < 0.99 && u >= 0 && u <= 1;
}

const COVER_FT = 30; // survey colours stop this far from a reading

function isCovered(wx, wy, points) {
  const reach = COVER_FT * state.pixelsPerFoot;
  return points.some(p => Math.hypot(wx - p.x, wy - p.y) <= reach);
}

// Walls between two points: how many, and their total loss
function wallsBetween(a, b, band) {
  let count = 0, loss = 0;
  for (const w of state.walls) {
    if (!segmentsIntersect(a, b, w.p1, w.p2)) continue;
    const attn = getWallAttn(w, band);
    if (attn > 0) { count++; loss += attn; }
  }
  return { count, loss };
}

// Estimates signal where no reading was taken.
// With the AP marked: start from the physics model and correct it by how far off
// the model was at readings behind the same number of walls.
// Without it: carry nearby readings across, taking off the walls in between.
function surveyEstimator(meas, band) {
  const oneFoot = state.pixelsPerFoot;
  const aps = state.apPlacements.filter(ap => predictiveRSSI_AP(ap.wx, ap.wy, [ap], band) !== null);

  const wallsToSource = p => {
    let best = null, count = 0;
    for (const ap of aps) {
      const v = predictiveRSSI_AP(p.x, p.y, [ap], band);
      if (best === null || v > best) { best = v; count = wallsBetween(p, { x: ap.wx, y: ap.wy }, band).count; }
    }
    return { model: best, count };
  };

  const readings = meas.map(m => {
    const p = { x: m.cx, y: m.cy }, rssi = getBandRSSI(m, band);
    const source = aps.length ? wallsToSource(p) : null;
    return { p, rssi, count: source?.count, error: source ? rssi - source.model : 0 };
  });

  return (wx, wy) => {
    const p = { x: wx, y: wy };
    if (!isCovered(wx, wy, readings.map(r => r.p))) return null;
    const here = aps.length ? wallsToSource(p) : null;
    let sum = 0, total = 0;
    for (const r of readings) {
      const dist = Math.hypot(wx - r.p.x, wy - r.p.y);
      if (dist < oneFoot) return r.rssi;
      let value, weight = (oneFoot / dist) ** 2;
      if (here) {
        value = r.error;
        weight *= 0.05 ** Math.abs(here.count - r.count); // same wall count dominates
      } else {
        const between = wallsBetween(p, r.p, band);
        value = r.rssi - between.loss;
        weight *= 0.1 ** between.count;                   // same room dominates
      }
      sum += weight * value;
      total += weight;
    }
    return here ? here.model + sum / total : sum / total;
  };
}

function rssiToRGB(rssi) {
  if (rssi === null) return null;
  if (rssi >= -55) return [0,   160,  70]; // excellent - dark green
  if (rssi >= -67) return [76,  217,  50]; // good - green (voice and video)
  if (rssi >= -80) return [255, 230,   0]; // weak - yellow (basic use)
  if (rssi >= -90) return [255,  23,  68]; // unreliable - red
  return                  [110,   0,   0]; // no usable signal - dark red
}

function rssiToHex(rssi) {
  const rgb = rssiToRGB(rssi);
  if (!rgb) return '#888';
  return '#' + rgb.map(c => c.toString(16).padStart(2, '0')).join('');
}

// Heat map rendered once in floor-plan coordinates, then drawn with the
// current pan/zoom so it stays aligned with the plan.
let heatmapImage = null;
let heatmapDetail = 400;   // long side in pixels; lower while an AP is dragged
let apDrag = null;         // {ap, dx, dy, moved}
let dragFrame = 0;

// Redraw coverage after an AP is placed or moved, without pressing Generate
function autoGenerate() {
  if (!state.planImg || !state.pixelsPerFoot) return;
  if (state.appMode !== 'predictive') { refreshHeatmap(); return; }
  if (!state.perimeter) {
    document.getElementById('sb-hint').textContent = 'Trace Exterior Walls to see coverage';
    return;
  }
  if (!state.apPlacements.length) { clearHeatmap(); return; }
  const band = state.activeBand;
  renderHeatmap((wx, wy) => predictiveRSSI_AP(wx, wy, state.apPlacements, band));
}

function apAt(sx, sy) {
  return state.apPlacements.find(ap => {
    const p = worldToScreen(ap.wx, ap.wy);
    return Math.hypot(sx - p.x, sy - p.y) < 16;
  });
}

function dragAP(world) {
  apDrag.ap.wx = world.x - apDrag.dx;
  apDrag.ap.wy = world.y - apDrag.dy;
  apDrag.moved = true;
  redrawAll();
  if (dragFrame) return; // one rough redraw at a time
  dragFrame = requestAnimationFrame(() => {
    dragFrame = 0;
    if (!apDrag) return;
    heatmapDetail = 160;
    autoGenerate();
    heatmapDetail = 400;
  });
}

// Three box blurs in a row, close to a Gaussian
function blur(src, w, h, r) {
  let a = Float32Array.from(src), b = new Float32Array(src.length);
  const pass = (lines, len, step, lineStep) => {
    for (let line = 0; line < lines; line++) {
      const base = line * lineStep;
      let total = 0;
      for (let i = 0; i < Math.min(r, len); i++) total += a[base + i * step];
      for (let i = 0; i < len; i++) {
        if (i + r < len) total += a[base + (i + r) * step];
        if (i - r - 1 >= 0) total -= a[base + (i - r - 1) * step];
        b[base + i * step] = total / (2 * r + 1);
      }
    }
    [a, b] = [b, a];
  };
  for (let n = 0; n < 3; n++) { pass(h, w, 1, w); pass(w, h, w, 1); }
  return a;
}

// Colours blend into each other; the stops sit inside the legend's bands
const COLOR_STOPS = [
  [-95, [110, 0, 0]], [-86, [255, 23, 68]], [-80, [255, 190, 0]], [-74, [255, 230, 0]],
  [-65, [76, 217, 50]], [-50, [0, 160, 70]],
];

function signalColor(rssi) {
  let i = COLOR_STOPS.findIndex(([v]) => v >= rssi);
  if (i === 0) return COLOR_STOPS[0][1];
  if (i < 0) return COLOR_STOPS[COLOR_STOPS.length - 1][1];
  const [v0, c0] = COLOR_STOPS[i - 1], [v1, c1] = COLOR_STOPS[i];
  const t = (rssi - v0) / (v1 - v0);
  return c0.map((c, j) => Math.round(c + (c1[j] - c) * t));
}

function renderHeatmap(sample) {
  const W = state.planImg.width, H = state.planImg.height;
  const k = Math.min(1, heatmapDetail / Math.max(W, H)); // heat map pixels per plan pixel
  const off = document.createElement('canvas');
  off.width = Math.max(1, Math.round(W * k));
  off.height = Math.max(1, Math.round(H * k));
  const octx = off.getContext('2d');
  const n = off.width * off.height;
  const value = new Float32Array(n), covered = new Float32Array(n);
  for (let y = 0; y < off.height; y++) {
    for (let x = 0; x < off.width; x++) {
      const v = sample((x + 0.5) * W / off.width, (y + 0.5) * H / off.height);
      if (v === null) continue;
      const i = y * off.width + x;
      value[i] = v;
      covered[i] = 1;
    }
  }

  // Radio signal does not stop on a hard line: soften wall shadows and the
  // coverage edge over a few feet
  const radius = Math.max(1, Math.round((state.appMode === 'predictive' ? 1 : 3) * state.pixelsPerFoot * k));
  const sum = blur(value, off.width, off.height, radius);
  const share = blur(covered, off.width, off.height, radius);
  // what a fully covered sheet would blur to, so the paper edges do not fade
  const full = blur(new Float32Array(n).fill(1), off.width, off.height, radius);

  const imgData = octx.createImageData(off.width, off.height);
  const data = imgData.data;
  for (let i = 0; i < n; i++) {
    if (share[i] < 0.02) continue;
    const rgb = signalColor(sum[i] / share[i]);
    data[i * 4] = rgb[0]; data[i * 4 + 1] = rgb[1]; data[i * 4 + 2] = rgb[2];
    let alpha = 210 * Math.min(1, share[i] / full[i] * 1.4);
    if (state.perimeter) {
      const p = { x: (i % off.width + 0.5) * W / off.width, y: (Math.floor(i / off.width) + 0.5) * H / off.height };
      if (!insideOutline(p, state.perimeter)) {
        const left = OUTSIDE_FT - distToOutline(p, state.perimeter) / state.pixelsPerFoot;
        alpha *= Math.max(0, Math.min(1, left / 4));
      }
    }
    data[i * 4 + 3] = Math.round(alpha);
  }
  octx.putImageData(imgData, 0, 0);
  heatmapImage = off;
  drawHeatmapLayer();
  updateSteps();
}

function clearHeatmap() {
  heatmapImage = null;
  clearCanvas('heatmap');
  updateSteps();
}

function generateHeatmap() {
  clearHeatmap();
  if (!requireSetup()) return;
  if (!state.planImg || !state.pixelsPerFoot) {
    alert('Load a floor plan and set the scale first.');
    return;
  }
  if (state.appMode === 'predictive') { generatePredictiveHeatmap(); return; }

  const band = state.activeBand;
  const activeMeas = state.measurements.filter(m => getBandRSSI(m, band) !== null);
  if (!activeMeas.length) { alert(`No ${band} GHz readings entered yet.`); return; }
  renderHeatmap(surveyEstimator(activeMeas, band));
  if (!state.walls.length) {
    document.getElementById('sb-hint').textContent = 'No walls yet: use Trace Exterior Walls so skipped squares account for them';
  }
}

// Redraw an existing survey map after its readings or walls change
function refreshHeatmap() {
  if (!heatmapImage) return;
  const band = state.activeBand;
  if (state.appMode === 'predictive') {
    if (state.apPlacements.length) renderHeatmap((wx, wy) => predictiveRSSI_AP(wx, wy, state.apPlacements, band));
    else clearHeatmap();
    return;
  }
  const meas = state.measurements.filter(m => getBandRSSI(m, band) !== null);
  if (meas.length) renderHeatmap(surveyEstimator(meas, band));
  else clearHeatmap();
}

function drawHeatmapLayer() {
  clearCanvas('heatmap');
  if (!heatmapImage || !state.planImg || !document.getElementById('layer-heatmap').checked) return;
  ctx.heatmap.save();
  ctx.heatmap.globalAlpha = document.getElementById('layer-heatmap-opacity').value / 100;
  ctx.heatmap.drawImage(heatmapImage, state.offsetX, state.offsetY,
    state.planImg.width * state.zoom, state.planImg.height * state.zoom);
  ctx.heatmap.restore();
}

// ═══════════════════════════════════════════════════════════════
// PREDICTIVE AP HEAT MAP
// ═══════════════════════════════════════════════════════════════

// Indoor path loss (dB): free space for the first metre, then a steeper falloff
// because furniture, people and ceilings absorb signal. 2 would be open air.
const INDOOR_EXPONENT = 3;

function pathLoss_dB(distMeters, freqMHz) {
  if (distMeters < 0.3) distMeters = 0.3; // min 1 foot
  const firstMetre = 20 * Math.log10(freqMHz) - 27.55;
  return firstMetre + 10 * (distMeters < 1 ? 2 : INDOOR_EXPONENT) * Math.log10(distMeters);
}

// Best-AP received signal at world coords (wx,wy) using FSPL + wall losses
function predictiveRSSI_AP(wx, wy, apList, band) {
  if (!state.pixelsPerFoot) return null;
  const freqMHz = band === '2.4' ? 2437 : band === '5' ? 5500 : 6000;
  let best = null;

  for (const ap of apList) {
    const txPower = band === '2.4' ? ap.txPower24 : band === '5' ? ap.txPower5 : ap.txPower6;
    const gain    = band === '2.4' ? ap.gain24    : band === '5' ? ap.gain5    : ap.gain6;
    if (txPower === 0 && gain === 0) continue; // band not supported by this AP

    const dxW = wx - ap.wx, dyW = wy - ap.wy;
    const distPx = Math.sqrt(dxW * dxW + dyW * dyW);
    if (distPx < 0.5) { best = txPower + gain; continue; } // right on the AP

    const distFt = distPx / state.pixelsPerFoot;
    const distM  = distFt * 0.3048;

    // Wall losses along the ray from AP to this point
    let wallAttn = 0;
    for (const w of state.walls) {
      if (segmentsIntersect({ x: wx, y: wy }, { x: ap.wx, y: ap.wy }, w.p1, w.p2)) {
        wallAttn += getWallAttn(w, band);
      }
    }

    const rssi = txPower + gain - pathLoss_dB(distM, freqMHz) - wallAttn;
    if (best === null || rssi > best) best = rssi;
  }
  return best;
}

function generatePredictiveHeatmap() {
  if (!state.apPlacements.length) {
    alert('Place at least one AP first (Place AP tool, key A).');
    return;
  }
  const band = state.activeBand;
  renderHeatmap((wx, wy) => predictiveRSSI_AP(wx, wy, state.apPlacements, band));
}

// ═══════════════════════════════════════════════════════════════
// TOOL HANDLERS
// ═══════════════════════════════════════════════════════════════

function handleMouseDown(e) {
  e.preventDefault();
  document.activeElement.blur();
  const rect = cv.ui.getBoundingClientRect();
  const sx = e.clientX - rect.left;
  const sy = e.clientY - rect.top;

  if (state.trace && e.button !== 1) {
    if (e.button === 2) { state.trace.pop(); drawUIOverlay(); } else traceClick(sx, sy);
    return;
  }

  const grabbed = e.button === 0 && !state.scalePending && (state.activeTool === 'pan' || state.activeTool === 'placeap') && apAt(sx, sy);
  if (grabbed) {
    const world = screenToWorld(sx, sy);
    apDrag = { ap: grabbed, dx: world.x - grabbed.wx, dy: world.y - grabbed.wy, moved: false };
    selectAP(grabbed.id);
    cv.ui.style.cursor = 'grabbing';
    return;
  }

  if (e.button === 2) {
    // Right-click cancels wall drawing
    if (state.activeTool === 'wall') state.wallDrawStart = null;
    drawUIOverlay();
    return;
  }

  if (e.button === 1 || (state.activeTool === 'pan' && !state.scalePending)) {
    state.isPanning = true;
    state.panStartMouse = { x: sx, y: sy };
    state.panStartOffset = { x: state.offsetX, y: state.offsetY };
    cv.ui.style.cursor = 'grabbing';
    return;
  }

  if (state.activeTool === 'ruler' && state.planImg && !state.scalePending) {
    const world = screenToWorld(sx, sy);
    if (!state.ruler || state.ruler.p2) state.ruler = { p1: world, p2: null };
    else state.ruler.p2 = world;
    drawUIOverlay();
    return;
  }

  if (state.scalePending) {
    if (state.scalePoint2) return;
    const world = screenToWorld(sx, sy);
    if (!state.scalePoint1) {
      state.scalePoint1 = world;
      document.getElementById('sb-hint').textContent = 'Scale: now click the second point';
    } else {
      if (Math.hypot(world.x - state.scalePoint1.x, world.y - state.scalePoint1.y) < 1) return;
      state.scalePoint2 = world;
      drawUIOverlay();
      askScaleDistance();
    }
    return;
  }

  if (state.activeTool === 'measure' && state.planImg) {
    if (!state.pixelsPerFoot) {
      alert('Set the scale first (Toolbar → Set Scale).');
      return;
    }
    const world = screenToWorld(sx, sy);
    const cell = snapToGrid(world.x, world.y);
    selectCell(cell);
    return;
  }

  if (state.activeTool === 'erase' && state.planImg) {
    const world = screenToWorld(sx, sy);
    eraseAt(world.x, world.y);
    return;
  }

  if (state.activeTool === 'placeap' && state.planImg) {
    if (!state.pixelsPerFoot) { alert('Set the scale first (Toolbar → Set Scale).'); return; }
    const world = screenToWorld(sx, sy);
    // Check if clicking near an existing AP (select it)
    for (const ap of state.apPlacements) {
      const dxA = sx - worldToScreen(ap.wx, ap.wy).x;
      const dyA = sy - worldToScreen(ap.wx, ap.wy).y;
      if (Math.sqrt(dxA*dxA + dyA*dyA) < 16) {
        selectAP(ap.id);
        return;
      }
    }
    // Otherwise place a new AP
    const newAp = {
      id: Date.now() + Math.random(),
      wx: world.x, wy: world.y,
      ...AP_PRESETS[document.getElementById('place-model').value],
    };
    newAp.preset = document.getElementById('place-model').value;
    newAp.name += ' #' + (state.apPlacements.length + 1);
    state.apPlacements.push(newAp);
    selectAP(newAp.id);
    updateAPStats();
    updateAPList();
    redrawAll();
    autoGenerate();
    return;
  }
}

function handleMouseMove(e) {
  const rect = cv.ui.getBoundingClientRect();
  state.mouseX = e.clientX - rect.left;
  state.mouseY = e.clientY - rect.top;

  if (apDrag) { dragAP(screenToWorld(state.mouseX, state.mouseY)); return; }

  if (state.isPanning) {
    state.offsetX = state.panStartOffset.x + (state.mouseX - state.panStartMouse.x);
    state.offsetY = state.panStartOffset.y + (state.mouseY - state.panStartMouse.y);
    redrawAll();
    return;
  }

  // Update status bar coords
  const world = screenToWorld(state.mouseX, state.mouseY);
  const ftx = state.pixelsPerFoot ? (world.x / state.pixelsPerFoot).toFixed(0) : '—';
  const fty = state.pixelsPerFoot ? (world.y / state.pixelsPerFoot).toFixed(0) : '—';
  document.getElementById('sb-coords').textContent = `X: ${ftx}ft  Y: ${fty}ft`;

  if (state.pixelsPerFoot) {
    const cell = snapToGrid(world.x, world.y);
    let text = `Cell C${cell.gx}R${cell.gy}`;
    if (state.appMode === 'predictive' && state.apPlacements.length) {
      const band = state.activeBand;
      let best = null, walls = 0;
      for (const ap of state.apPlacements) {
        const v = predictiveRSSI_AP(world.x, world.y, [ap], band);
        if (v === null || (best !== null && v <= best)) continue;
        best = v;
        walls = wallsBetween(world, { x: ap.wx, y: ap.wy }, band).count;
      }
      if (best !== null) text += `  ·  ${Math.round(best)} dBm through ${walls} wall${walls === 1 ? '' : 's'}`;
    }
    document.getElementById('sb-cell').textContent = text;
  }

  drawUIOverlay();
}

function handleMouseUp(e) {
  if (apDrag) {
    const { moved } = apDrag;
    apDrag = null;
    cv.ui.style.cursor = getCursor();
    if (moved) { updateAPList(); autoGenerate(); }
    return;
  }
  if (state.isPanning) {
    state.isPanning = false;
    cv.ui.style.cursor = getCursor();
  }
}

function handleWheel(e) {
  e.preventDefault();
  const rect = cv.ui.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;
  const delta = e.deltaY > 0 ? 0.9 : 1.1;
  const newZoom = Math.max(0.1, Math.min(10, state.zoom * delta));
  state.offsetX = mx - (mx - state.offsetX) * (newZoom / state.zoom);
  state.offsetY = my - (my - state.offsetY) * (newZoom / state.zoom);
  state.zoom = newZoom;
  redrawAll();
}

function getCursor() {
  if (state.activeTool === 'pan')     return 'grab';
  if (state.activeTool === 'erase')   return 'cell';
  if (state.activeTool === 'placeap') return 'copy';
  return 'crosshair';
}

// ═══════════════════════════════════════════════════════════════
// WALL OPERATIONS
// ═══════════════════════════════════════════════════════════════

function addWall(p1, p2, typeKey) {
  const wall = { id: Date.now() + Math.random(), p1: {...p1}, p2: {...p2}, typeKey };
  state.walls.push(wall);
  state.undoStack.push({ type: 'wall', id: wall.id });
  updateStats();
  drawWalls();
  refreshHeatmap();
}

function eraseAt(wx, wy) {
  const hitRadius = 8 / state.zoom;

  // Check walls (distance from point to segment)
  for (let i = state.walls.length - 1; i >= 0; i--) {
    const w = state.walls[i];
    if (pointToSegmentDist(wx, wy, w.p1.x, w.p1.y, w.p2.x, w.p2.y) < hitRadius) {
      state.walls.splice(i, 1);
      updateStats();
      drawWalls();
      refreshHeatmap();
      return;
    }
  }

  // Check measurements (survey mode)
  for (let i = state.measurements.length - 1; i >= 0; i--) {
    const m = state.measurements[i];
    const d = Math.sqrt((wx - m.cx) ** 2 + (wy - m.cy) ** 2);
    if (d < hitRadius * 3) {
      if (state.selectedMeasId === m.id) { state.selectedMeasId = null; state.selectedCell = null; hideMeasForm(); }
      state.measurements.splice(i, 1);
      updateStats();
      updateMeasList();
      redrawAll();
      return;
    }
  }

  // Check APs (predictive mode)
  for (let i = state.apPlacements.length - 1; i >= 0; i--) {
    const ap = state.apPlacements[i];
    const d = Math.sqrt((wx - ap.wx) ** 2 + (wy - ap.wy) ** 2);
    if (d < hitRadius * 4) {
      if (state.selectedApId === ap.id) { state.selectedApId = null; hideAPForm(); }
      state.apPlacements.splice(i, 1);
      updateAPStats();
      updateAPList();
      redrawAll();
      autoGenerate();
      return;
    }
  }
}

function pointToSegmentDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.sqrt((px - x1) ** 2 + (py - y1) ** 2);
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.sqrt((px - (x1 + t * dx)) ** 2 + (py - (y1 + t * dy)) ** 2);
}

// ═══════════════════════════════════════════════════════════════
// SCALE CALIBRATION
// ═══════════════════════════════════════════════════════════════

function startScaleCalibration() {
  state.scalePoint1 = null;
  state.scalePoint2 = null;
  state.scalePending = true;
  document.getElementById('modal-scale').style.display = 'none';
  setActiveTool('pan'); // allow pan while calibrating
  cv.ui.style.cursor = 'crosshair';
  document.getElementById('sb-hint').textContent = 'Scale: click the first point, then the second';
}

function cancelScaleCalibration() {
  state.scalePending = false;
  state.scalePoint1 = null;
  state.scalePoint2 = null;
  document.getElementById('modal-distance').style.display = 'none';
  document.getElementById('modal-scale').style.display = 'none';
  drawUIOverlay();
}

// Both points are down: ask how far apart they really are
function askScaleDistance() {
  const input = document.getElementById('scale-dist-ft');
  input.value = '';
  document.getElementById('modal-distance').style.display = 'flex';
  input.focus();
}

function setScale(pixelsPerFoot, label) {
  state.pixelsPerFoot = pixelsPerFoot;
  state.scaleLabel = label;
  showScale();
  clearHeatmap();
  regridMeasurements();
}

function showScale() {
  const text = state.pixelsPerFoot ? (state.scaleLabel || state.pixelsPerFoot.toFixed(2) + ' px/ft') : 'Not set';
  document.getElementById('stat-scale').textContent = text;
  document.getElementById('sb-scale').textContent = 'Scale: ' + text;
}

function openScaleDialog() {
  if (!state.planImg) { alert('Load a floor plan first.'); return; }
  const select = document.getElementById('scale-select');
  select.disabled = document.getElementById('scale-measure').disabled = !state.pxPerInch;
  document.getElementById('scale-note').textContent = state.pxPerInch ? ''
    : 'Drawing scales need a PDF plan. For an image, use a known dimension below.';
  document.getElementById('modal-scale').style.display = 'flex';
}

// Apply the picked drawing scale and switch to the Measure tool
function applyScaleAndMeasure() {
  const [label, feetPerInch] = DRAWING_SCALES[document.getElementById('scale-select').value];
  setScale(state.pxPerInch / feetPerInch, label);
  document.getElementById('modal-scale').style.display = 'none';
  setActiveTool('ruler');
  confirmScale();
}

function formatFeet(feet) {
  const inches = Math.round(feet * 12);
  return `${Math.floor(inches / 12)}' ${inches % 12}"`;
}

function finishScaleCalibration() {
  const ft = parseFloat(document.getElementById('scale-dist-ft').value);
  if (!ft || ft <= 0) { alert('Enter the distance in feet.'); return; }
  const p1 = state.scalePoint1, p2 = state.scalePoint2;
  setScale(Math.hypot(p2.x - p1.x, p2.y - p1.y) / ft, 'from two points');
  document.getElementById('modal-distance').style.display = 'none';
  document.getElementById('scale-dist-ft').blur();
  state.scalePending = false;
  state.scalePoint1 = null;
  state.scalePoint2 = null;
  cv.ui.style.cursor = getCursor();
  confirmScale();
  document.getElementById('sb-hint').textContent = 'Scale set. Use Enter Reading (M) or Place AP (A).';
  redrawAll();
}

// ═══════════════════════════════════════════════════════════════
// MEASUREMENT FORM
// ═══════════════════════════════════════════════════════════════

function selectCell(cell) {
  state.selectedCell = cell;
  // Check if there's already a measurement here
  const existing = state.measurements.find(m => m.gx === cell.gx && m.gy === cell.gy);
  state.selectedMeasId = existing ? existing.id : null;
  showMeasForm(cell, existing);
  drawGrid();
  drawPoints();
}

function showMeasForm(cell, existing) {
  document.getElementById('cell-label').innerHTML =
    `Cell <strong>C${cell.gx} R${cell.gy}</strong>`;
  document.getElementById('meas-form').style.display = '';
  document.getElementById('f-rssi-24').value = existing?.r24 ?? '';
  document.getElementById('f-ch-24').value   = existing?.ch24 ?? '';
  document.getElementById('f-snr-24').value  = existing?.snr24 ?? '';
  document.getElementById('f-rssi-5').value  = existing?.r5 ?? '';
  document.getElementById('f-ch-5').value    = existing?.ch5 ?? '';
  document.getElementById('f-snr-5').value   = existing?.snr5 ?? '';
  document.getElementById('f-rssi-6').value  = existing?.r6 ?? '';
  document.getElementById('f-ch-6').value    = existing?.ch6 ?? '';
  document.getElementById('f-snr-6').value   = existing?.snr6 ?? '';
  document.getElementById('f-notes').value   = existing?.notes ?? '';
  // cursor goes in the box for the band being viewed
  document.getElementById('f-rssi-' + (state.activeBand === '2.4' ? '24' : state.activeBand)).focus();
}

function hideMeasForm() {
  document.getElementById('meas-form').style.display = 'none';
  document.getElementById('cell-label').textContent =
    'Select a grid square with the Enter Reading tool (M)';
}

function saveMeasurement() {
  if (!state.selectedCell) return;
  const cell = state.selectedCell;

  // RSSI is always negative, so "65" means -65
  for (const id of ['f-rssi-24', 'f-rssi-5', 'f-rssi-6']) {
    const input = document.getElementById(id);
    const v = parseFloat(input.value);
    input.value = Number.isFinite(v) ? String(-Math.abs(v)) : '';
  }

  const r24 = document.getElementById('f-rssi-24').value.trim();
  const r5  = document.getElementById('f-rssi-5').value.trim();
  const r6  = document.getElementById('f-rssi-6').value.trim();

  if (!r24 && !r5 && !r6) {
    alert('Enter at least one RSSI reading.');
    return;
  }

  const existing = state.measurements.find(m => m.gx === cell.gx && m.gy === cell.gy);
  if (existing) {
    existing.r24   = r24 || null; existing.ch24  = document.getElementById('f-ch-24').value || null;
    existing.snr24 = document.getElementById('f-snr-24').value || null;
    existing.r5    = r5  || null; existing.ch5   = document.getElementById('f-ch-5').value  || null;
    existing.snr5  = document.getElementById('f-snr-5').value  || null;
    existing.r6    = r6  || null; existing.ch6   = document.getElementById('f-ch-6').value  || null;
    existing.snr6  = document.getElementById('f-snr-6').value  || null;
    existing.notes = document.getElementById('f-notes').value;
  } else {
    state.measurements.push({
      id:    Date.now() + Math.random(),
      gx: cell.gx, gy: cell.gy,
      cx: cell.cx, cy: cell.cy,
      r24:   r24 || null,  ch24:  document.getElementById('f-ch-24').value  || null,
      snr24: document.getElementById('f-snr-24').value || null,
      r5:    r5  || null,  ch5:   document.getElementById('f-ch-5').value   || null,
      snr5:  document.getElementById('f-snr-5').value  || null,
      r6:    r6  || null,  ch6:   document.getElementById('f-ch-6').value   || null,
      snr6:  document.getElementById('f-snr-6').value  || null,
      notes: document.getElementById('f-notes').value,
    });
  }

  updateStats();
  updateMeasList();
  drawPoints();
  refreshHeatmap();

  // Auto-advance: move to the next cell to the right
  if (state.pixelsPerFoot && state.activeTool === 'measure') {
    const gsz = state.gridSizeFt * state.pixelsPerFoot;
    const nextCell = { gx: cell.gx + 1, gy: cell.gy, cx: cell.cx + gsz, cy: cell.cy };
    state.selectedCell = nextCell;
    showMeasForm(nextCell, state.measurements.find(m => m.gx === nextCell.gx && m.gy === nextCell.gy));
    drawGrid();
  }
}

function deleteSelectedMeasurement() {
  if (!state.selectedCell) return;
  const idx = state.measurements.findIndex(m => m.gx === state.selectedCell.gx && m.gy === state.selectedCell.gy);
  if (idx !== -1) state.measurements.splice(idx, 1);
  state.selectedMeasId = null;
  updateStats();
  updateMeasList();
  drawPoints();
  refreshHeatmap();
  drawGrid();
  hideMeasForm();
  state.selectedCell = null;
}

// ═══════════════════════════════════════════════════════════════
// UI HELPERS
// ═══════════════════════════════════════════════════════════════

// Readings and APs mean nothing without a real scale and the walls, so ask
// for whichever step is missing
function requireSetup(tool) {
  if (!state.planImg) { alert('Step 1: load a floor plan first.'); return false; }
  if (!state.scaleConfirmed) {
    state.pendingTool = tool || null;
    openScaleDialog();
    return false;
  }
  if (!state.perimeter) {
    state.pendingTool = tool || null;
    openWallsDialog();
    return false;
  }
  return true;
}

function confirmScale() {
  state.scaleConfirmed = true;
  updateSteps();
  // carry on to the walls if that was where we were headed
  if (state.pendingTool && !state.perimeter) openWallsDialog();
  else if (state.pendingTool) { const tool = state.pendingTool; state.pendingTool = null; setActiveTool(tool); }
}

function updateSteps() {
  const box = document.getElementById('steps');
  if (!box) return;
  const survey = state.appMode === 'survey';
  const steps = [
    ['Load plan', !!state.planImg, loadFloorPlan],
    ['Set scale', state.scaleConfirmed, openScaleDialog],
    ['Trace exterior walls', !!state.perimeter, openWallsDialog],
    survey ? ['Enter readings', state.measurements.length > 0, () => setActiveTool('measure')]
           : ['Place APs', state.apPlacements.length > 0, () => setActiveTool('placeap')],
  ];
  if (survey) steps.push(['Generate heat map', !!heatmapImage, generateHeatmap]);
  const next = steps.findIndex(step => !step[1]);

  box.style.display = state.planImg ? 'flex' : 'none';
  box.innerHTML = '';
  steps.forEach(([label, done, action], i) => {
    const button = document.createElement('button');
    button.className = 'step' + (done ? ' done' : '') + (i === next ? ' next' : '');
    button.textContent = `${done ? '✓' : i + 1}  ${label}`;
    button.onclick = () => {
      state.pendingTool = null;
      if (i > 2 && !requireSetup(i === 3 ? (survey ? 'measure' : 'placeap') : null)) return;
      action();
    };
    box.appendChild(button);
  });
}

function setActiveTool(tool) {
  if ((tool === 'measure' || tool === 'placeap') && !requireSetup(tool)) return;
  state.activeTool = tool;
  state.wallDrawStart = null;
  state.ruler = null;
  document.querySelectorAll('.tool-btn').forEach(b => b.classList.toggle('active', b.dataset.tool === tool));
  cv.ui.style.cursor = getCursor();
  document.getElementById('sb-tool').textContent = 'Tool: ' + { pan: 'Pan', measure: 'Enter Reading', erase: 'Erase', placeap: 'Place AP', ruler: 'Measure' }[tool];

  const hints = {
    pan:     'Click+drag to pan  ·  Scroll to zoom',
    wall:    'Click to start wall segment  ·  Click to end  ·  Right-click to cancel',
    measure: 'Click a grid square to enter RSSI readings  ·  Enter saves and advances',
    ruler:   'Click two points to measure the distance between them',
    erase:   'Click a wall segment or measurement dot to delete it',
    placeap: 'Click to place an AP  ·  Drag an AP to move it  ·  Coverage updates by itself',
  };
  document.getElementById('sb-hint').textContent = hints[tool] || '';
}

function updateStats() {
  updateSteps();
  document.getElementById('stat-count').textContent = state.measurements.length;
  document.getElementById('stat-walls').textContent = state.walls.length;
  document.getElementById('meas-count').textContent = state.measurements.length;

  const band = state.activeBand;
  const vals = state.measurements.map(m => getBandRSSI(m, band)).filter(v => v !== null);
  if (vals.length) {
    document.getElementById('stat-best').textContent  = Math.max(...vals) + ' dBm';
    document.getElementById('stat-worst').textContent = Math.min(...vals) + ' dBm';
  } else {
    document.getElementById('stat-best').textContent  = '—';
    document.getElementById('stat-worst').textContent = '—';
  }
}

const esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

function updateMeasList() {
  const list = document.getElementById('meas-list');
  list.innerHTML = '';
  for (const m of state.measurements) {
    const div = document.createElement('div');
    div.className = 'meas-entry' + (m.id === state.selectedMeasId ? ' selected' : '');
    div.innerHTML = `
      <div class="meas-loc">C${m.gx} R${m.gy}${m.notes ? ' · ' + esc(m.notes) : ''}</div>
      <div class="meas-vals">
        ${m.r24 ? `<span class="meas-val"><span class="lbl">2.4G </span>${esc(m.r24)} dBm</span>` : ''}
        ${m.r5  ? `<span class="meas-val"><span class="lbl">5G </span>${esc(m.r5)} dBm</span>` : ''}
        ${m.r6  ? `<span class="meas-val"><span class="lbl">6G </span>${esc(m.r6)} dBm</span>` : ''}
      </div>`;
    div.addEventListener('click', () => {
      state.selectedMeasId = m.id;
      state.selectedCell = { gx: m.gx, gy: m.gy, cx: m.cx, cy: m.cy };
      setActiveTool('measure');
      showMeasForm({ gx: m.gx, gy: m.gy, cx: m.cx, cy: m.cy }, m);
      updateMeasList();
      drawPoints();
      drawGrid();
      // Pan to the measurement
      const sc = worldToScreen(m.cx, m.cy);
      const W = cv.ui.width, H = cv.ui.height;
      state.offsetX += W / 2 - sc.x;
      state.offsetY += H / 2 - sc.y;
      redrawAll();
    });
    list.appendChild(div);
  }
}

// ═══════════════════════════════════════════════════════════════
// AP MANAGEMENT (predictive mode)
// ═══════════════════════════════════════════════════════════════

function selectAP(id) {
  state.selectedApId = id;
  const ap = state.apPlacements.find(a => a.id === id);
  if (!ap) return;
  document.getElementById('ap-select-label').style.display = 'none';
  document.getElementById('ap-form').style.display = '';
  document.getElementById('ap-name').value    = ap.name;
  document.getElementById('ap-tx24').value    = ap.txPower24;
  document.getElementById('ap-gain24').value  = ap.gain24;
  document.getElementById('ap-tx5').value     = ap.txPower5;
  document.getElementById('ap-gain5').value   = ap.gain5;
  document.getElementById('ap-tx6').value     = ap.txPower6;
  document.getElementById('ap-gain6').value   = ap.gain6;
  document.getElementById('ap-preset').value  = ap.preset || '';
  updateAPList();
  redrawAll();
}

function hideAPForm() {
  document.getElementById('ap-select-label').style.display = '';
  document.getElementById('ap-form').style.display = 'none';
}

function saveAP() {
  setTimeout(autoGenerate);
  if (!state.selectedApId) return;
  const ap = state.apPlacements.find(a => a.id === state.selectedApId);
  if (!ap) return;
  ap.name       = document.getElementById('ap-name').value || ('AP-' + state.apPlacements.indexOf(ap));
  const num = (id, fallback) => {
    const v = parseFloat(document.getElementById(id).value);
    return Number.isFinite(v) ? v : fallback;
  };
  ap.txPower24  = num('ap-tx24', 20);
  ap.gain24     = num('ap-gain24', 3);
  ap.txPower5   = num('ap-tx5', 20);
  ap.gain5      = num('ap-gain5', 4);
  ap.txPower6   = num('ap-tx6', 20);
  ap.gain6      = num('ap-gain6', 4);
  updateAPStats();
  updateAPList();
  redrawAll();
}

function deleteSelectedAP() {
  setTimeout(autoGenerate);
  if (!state.selectedApId) return;
  state.apPlacements = state.apPlacements.filter(a => a.id !== state.selectedApId);
  state.selectedApId = null;
  hideAPForm();
  updateAPStats();
  updateAPList();
  redrawAll();
}

function updateAPStats() {
  updateSteps();
  document.getElementById('ap-count').textContent = state.apPlacements.length;
}

function updateAPList() {
  const list = document.getElementById('ap-list');
  list.innerHTML = '';
  state.apPlacements.forEach((ap, idx) => {
    const bands = [ap.txPower24 ? '2.4G' : '', ap.txPower5 ? '5G' : '', ap.txPower6 ? '6G' : ''].filter(Boolean).join(' · ');
    const div = document.createElement('div');
    div.className = 'ap-entry' + (ap.id === state.selectedApId ? ' selected' : '');
    div.innerHTML = `
      <div class="ap-icon">📡</div>
      <div class="ap-info">
        <div class="ap-name">${esc(ap.name || 'AP-' + (idx+1))}</div>
        <div class="ap-bands">${bands} · ${ap.txPower5}/${ap.gain5} dBm/dBi</div>
      </div>`;
    div.addEventListener('click', () => {
      selectAP(ap.id);
      // Pan to AP
      const sc = worldToScreen(ap.wx, ap.wy);
      state.offsetX += cv.ui.width/2 - sc.x;
      state.offsetY += cv.ui.height/2 - sc.y;
      redrawAll();
    });
    list.appendChild(div);
  });
}

function applyPreset(presetKey) {
  const preset = AP_PRESETS[presetKey];
  if (!preset) return;
  document.getElementById('ap-name').value   = preset.name;
  document.getElementById('ap-tx24').value   = preset.txPower24;
  document.getElementById('ap-gain24').value = preset.gain24;
  document.getElementById('ap-tx5').value    = preset.txPower5;
  document.getElementById('ap-gain5').value  = preset.gain5;
  document.getElementById('ap-tx6').value    = preset.txPower6;
  document.getElementById('ap-gain6').value  = preset.gain6;
}

function setMode(mode) {
  state.appMode = mode;
  document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));

  const isSurvey = mode === 'survey';
  document.getElementById('survey-panel').style.display = isSurvey ? '' : 'none';
  document.getElementById('ap-panel').style.display     = isSurvey ? 'none' : '';

  document.querySelectorAll('.survey-only').forEach(el => el.style.display = isSurvey ? '' : 'none');
  document.querySelectorAll('.predictive-only').forEach(el => el.style.display = isSurvey ? 'none' : '');

  // Switch to sensible default tool
  if (mode === 'predictive' && state.activeTool === 'measure') setActiveTool('placeap');
  if (mode === 'survey'     && state.activeTool === 'placeap') setActiveTool('pan');

  clearHeatmap();
  redrawAll();
}

// ═══════════════════════════════════════════════════════════════
// FILE OPERATIONS (via Electron API)
// ═══════════════════════════════════════════════════════════════

const PDF_LONG_SIDE = 3000; // pixels, enough to zoom in on a large drawing

// Returns the chosen page of a PDF as a PNG data URL, or null if cancelled
async function pdfToDataUrl(bytes) {
  const pdfjs = await import('./vendor/pdfjs/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = './vendor/pdfjs/pdf.worker.min.mjs';
  const task = pdfjs.getDocument({
    data: bytes,
    cMapUrl: './vendor/pdfjs/cmaps/',
    cMapPacked: true,
    standardFontDataUrl: './vendor/pdfjs/standard_fonts/',
    isEvalSupported: false,
  });
  try {
    const doc = await task.promise;
    const pageNo = doc.numPages > 1 ? await choosePdfPage(doc) : 1;
    if (!pageNo) return null;
    const page = await doc.getPage(pageNo);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: PDF_LONG_SIDE / Math.max(base.width, base.height) });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
    return { dataUrl: canvas.toDataURL('image/png'), pxPerInch: viewport.scale * 72 };
  } finally {
    await task.destroy();
  }
}

// Shows a thumbnail of every page; resolves to the page clicked, or null
function choosePdfPage(doc) {
  const modal = document.getElementById('modal-pdf');
  const grid = document.getElementById('pdf-grid');
  document.getElementById('pdf-count').textContent = doc.numPages;
  grid.innerHTML = '';
  modal.style.display = 'flex';

  return new Promise(resolve => {
    let open = true;
    const done = page => {
      open = false;
      modal.style.display = 'none';
      grid.innerHTML = '';
      resolve(page);
    };
    document.getElementById('pdf-cancel').onclick = () => done(null);

    const cards = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const card = document.createElement('button');
      card.className = 'pdf-card';
      card.innerHTML = `<div class="pdf-thumb"></div><span>Page ${n}</span>`;
      card.onclick = () => done(n);
      grid.appendChild(card);
      cards.push(card);
    }

    // draw the previews one at a time; a page can be picked before they finish
    (async () => {
      for (let n = 1; n <= doc.numPages && open; n++) {
        const page = await doc.getPage(n);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: 360 / Math.max(base.width, base.height) });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
        cards[n - 1].firstChild.appendChild(canvas);
      }
    })().catch(() => {}); // the document closes once a page is chosen
  });
}

async function loadFloorPlan() {
  const result = await window.electronAPI.openImage();
  if (result) await showFloorPlan(result);
}

async function showFloorPlan(result) {
  if (result.pdf) {
    document.getElementById('sb-hint').textContent = 'Reading PDF…';
    try {
      const converted = await pdfToDataUrl(result.pdf);
      if (!converted) return;
      result = converted;
    } catch (e) {
      alert('Could not read that PDF: ' + e.message);
      return;
    }
  }
  const img = new Image();
  img.onload = () => {
    state.planImg = img;
    state.planDataUrl = result.dataUrl;
    clearHeatmap();
    // Provisional scale so the grid shows at once
    state.walls = state.walls.filter(w => !w.auto);
    state.trace = null;
    state.perimeter = null;
    state.pxPerInch = result.pxPerInch || null;
    state.scaleConfirmed = false;
    state.pendingTool = null;
    state.ruler = null;
    if (state.pxPerInch) setScale(state.pxPerInch / DEFAULT_SCALE_FT_PER_IN, '1/8" = 1\' (check this)');
    else setScale(img.width / GUESS_IMAGE_WIDTH_FT, `guess: plan is ${GUESS_IMAGE_WIDTH_FT} ft wide`);
    updateStats();
    // Fit to window
    fitPlanToWindow();
    document.getElementById('canvas-placeholder').classList.add('hidden');
    document.getElementById('sb-hint').textContent = 'Grid placed with a guessed scale  ·  Next: step 2, Set scale';
    redrawAll();
  };
  img.src = result.dataUrl;
}

function fitPlanToWindow() {
  if (!state.planImg) return;
  const W = cv.floor.width, H = cv.floor.height;
  const pad = 40;
  const scaleX = (W - pad * 2) / state.planImg.width;
  const scaleY = (H - pad * 2) / state.planImg.height;
  state.zoom = Math.min(scaleX, scaleY);
  state.offsetX = (W - state.planImg.width * state.zoom) / 2;
  state.offsetY = (H - state.planImg.height * state.zoom) / 2;
}

async function saveProject() {
  const data = {
    version: 2,
    planDataUrl: state.planDataUrl,
    pixelsPerFoot: state.pixelsPerFoot,
    pxPerInch: state.pxPerInch,
    perimeter: state.perimeter,
    scaleConfirmed: state.scaleConfirmed,
    materials: state.materials,
    scaleLabel: state.scaleLabel,
    gridSizeFt: state.gridSizeFt,
    walls: state.walls,
    measurements: state.measurements,
    apPlacements: state.apPlacements,
    viewport: { offsetX: state.offsetX, offsetY: state.offsetY, zoom: state.zoom },
  };
  const ok = await window.electronAPI.saveProject(data);
  if (ok) document.getElementById('sb-hint').textContent = 'Project saved.';
}

async function openProject() {
  const data = await window.electronAPI.openProject();
  if (!data) return;

  clearHeatmap();
  state.planImg = null;
  state.planDataUrl = null;
  state.undoStack = [];
  state.selectedCell = null;
  state.selectedMeasId = null;
  state.selectedApId = null;
  hideMeasForm();
  hideAPForm();
  document.getElementById('canvas-placeholder').classList.remove('hidden');
  document.getElementById('stat-scale').textContent = 'Not set';
  document.getElementById('sb-scale').textContent = 'Scale: not set';
  state.walls        = data.walls || [];
  state.measurements = data.measurements || [];
  state.apPlacements = data.apPlacements || [];
  state.pixelsPerFoot = data.pixelsPerFoot || null;
  state.pxPerInch = data.pxPerInch || null;
  state.perimeter = data.perimeter || null;
  state.scaleConfirmed = data.scaleConfirmed ?? !!data.pixelsPerFoot;
  state.pendingTool = null;
  state.materials = data.materials || state.materials;
  state.trace = null;
  state.scaleLabel = data.scaleLabel || '';
  state.ruler = null;
  state.gridSizeFt   = data.gridSizeFt || 20;
  document.getElementById('grid-size-input').value = state.gridSizeFt;

  if (data.viewport) {
    state.offsetX = data.viewport.offsetX;
    state.offsetY = data.viewport.offsetY;
    state.zoom    = data.viewport.zoom;
  }

  if (data.planDataUrl) {
    const img = new Image();
    img.onload = () => {
      state.planImg = img;
      state.planDataUrl = data.planDataUrl;
      document.getElementById('canvas-placeholder').classList.add('hidden');
      updateStats();
      updateMeasList();
      updateAPStats();
      updateAPList();
      redrawAll();
    };
    img.src = data.planDataUrl;
  } else {
    updateStats();
    updateMeasList();
    updateAPStats();
    updateAPList();
    redrawAll();
  }

  showScale();
}

function composeExport() {
  // Composite all visible layers onto one offscreen canvas
  const W = cv.floor.width, H = cv.floor.height;
  const off = document.createElement('canvas');
  off.width = W; off.height = H;
  const octx = off.getContext('2d');

  octx.fillStyle = '#fff';
  octx.fillRect(0, 0, W, H);

  if (document.getElementById('layer-plan').checked)    octx.drawImage(cv.floor, 0, 0);
  if (document.getElementById('layer-heatmap').checked) octx.drawImage(cv.heatmap, 0, 0);
  if (document.getElementById('layer-grid').checked && document.getElementById('export-grid').checked) octx.drawImage(cv.grid, 0, 0);
  if (document.getElementById('layer-points').checked)  octx.drawImage(cv.points, 0, 0);
  octx.drawImage(cv.logo, 0, 0);

  return off;
}

// A one-page PDF: the picture centred on US Letter, turned to suit its shape
function imageToPdf(canvas) {
  const jpeg = Uint8Array.from(atob(canvas.toDataURL('image/jpeg', 0.95).split(',')[1]), c => c.charCodeAt(0));
  const wide = canvas.width >= canvas.height;
  const pageW = wide ? 792 : 612, pageH = wide ? 612 : 792, margin = 24;
  const k = Math.min((pageW - margin * 2) / canvas.width, (pageH - margin * 2) / canvas.height);
  const w = canvas.width * k, h = canvas.height * k;
  const draw = `q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${((pageW - w) / 2).toFixed(2)} ${((pageH - h) / 2).toFixed(2)} cm /Im Do Q`;

  const text = new TextEncoder();
  const parts = [], offsets = [];
  let length = 0;
  const add = chunk => {
    const bytes = typeof chunk === 'string' ? text.encode(chunk) : chunk;
    parts.push(bytes);
    length += bytes.length;
  };
  const object = (...chunks) => {
    offsets.push(length);
    add(`${offsets.length} 0 obj
`);
    chunks.forEach(add);
    add('\nendobj\n');
  };

  add('%PDF-1.4\n');
  object('<< /Type /Catalog /Pages 2 0 R >>');
  object('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  object(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im 4 0 R >> >> /Contents 5 0 R >>`);
  object(`<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>
stream
`, jpeg, '\nendstream');
  object(`<< /Length ${draw.length} >>
stream
${draw}
endstream`);

  const start = length;
  add(`xref
0 ${offsets.length + 1}
0000000000 65535 f 
`);
  offsets.forEach(o => add(String(o).padStart(10, '0') + ' 00000 n \n'));
  add(`trailer
<< /Size ${offsets.length + 1} /Root 1 0 R >>
startxref
${start}
%%EOF`);

  const pdf = new Uint8Array(length);
  parts.reduce((at, part) => { pdf.set(part, at); return at + part.length; }, 0);
  return pdf;
}

async function exportPDF() {
  if (!state.planImg) { alert('Load a floor plan first.'); return; }
  const ok = await window.electronAPI.exportPDF(imageToPdf(composeExport()));
  if (ok) document.getElementById('sb-hint').textContent = 'PDF saved.';
}

async function printView() {
  await window.electronAPI.print();
}

// ═══════════════════════════════════════════════════════════════
// WALL TYPE LIST
// ═══════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════
// KEYBOARD SHORTCUTS
// ═══════════════════════════════════════════════════════════════

function handleKeyDown(e) {
  const tag = document.activeElement.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') {
    if (document.activeElement.id === 'scale-dist-ft') {
      if (e.key === 'Enter') finishScaleCalibration();
      if (e.key === 'Escape') cancelScaleCalibration();
      return;
    }
    if (document.activeElement.id === 'grid-size-input') {
      if (e.key === 'Enter') document.activeElement.blur();
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (state.appMode === 'predictive') saveAP(); else saveMeasurement(); }
    return;
  }

  if (state.trace && (e.key === 'Enter' || e.key === 'Backspace' || e.key === 'Delete')) {
    e.preventDefault();
    if (e.key === 'Enter') finishTrace(); else { state.trace.pop(); drawUIOverlay(); }
    return;
  }

  if (e.key === 'Escape') {
    state.trace = null;
    state.wallDrawStart = null;
    state.scalePending = false;
    state.selectedCell = null;
    state.selectedMeasId = null;
    hideMeasForm();
    drawGrid();
    drawPoints();
    drawUIOverlay();
  }
  if (e.key === 'v' || e.key === 'V') setActiveTool('pan');
  if (e.key === 'm' || e.key === 'M') { if (state.appMode === 'survey') setActiveTool('measure'); }
  if (e.key === 'a' || e.key === 'A') { setActiveTool('placeap'); }
  if (e.key === 'e' || e.key === 'E') setActiveTool('erase');
  if (e.key === 'd' || e.key === 'D') setActiveTool('ruler');

  if (e.ctrlKey) {
    if (e.key === 'z' || e.key === 'Z') {
      e.preventDefault();
      if (state.undoStack.length) {
        const last = state.undoStack.pop();
        if (last.type === 'wall') {
          state.walls = state.walls.filter(w => w.id !== last.id);
          updateStats(); drawWalls(); refreshHeatmap();
        }
      }
    }
    if (e.key === '=' || e.key === '+') { e.preventDefault(); zoomAround(cv.ui.width/2, cv.ui.height/2, 1.2); }
    if (e.key === '-') { e.preventDefault(); zoomAround(cv.ui.width/2, cv.ui.height/2, 0.85); }
    if (e.key === '0') { e.preventDefault(); fitPlanToWindow(); redrawAll(); }
  }

  if (e.key === 'F5') { e.preventDefault(); generateHeatmap(); }
  if (e.key === 'Delete' || e.key === 'Backspace') {
    if (state.appMode === 'predictive' && state.selectedApId) deleteSelectedAP();
    else if (state.selectedCell) deleteSelectedMeasurement();
  }
}

function zoomAround(cx, cy, factor) {
  const newZoom = Math.max(0.1, Math.min(10, state.zoom * factor));
  state.offsetX = cx - (cx - state.offsetX) * (newZoom / state.zoom);
  state.offsetY = cy - (cy - state.offsetY) * (newZoom / state.zoom);
  state.zoom = newZoom;
  redrawAll();
}

function regridMeasurements() {
  for (const m of state.measurements) Object.assign(m, (({ gx, gy }) => ({ gx, gy }))(snapToGrid(m.cx, m.cy)));
  state.selectedCell = null;
  state.selectedMeasId = null;
  hideMeasForm();
  updateMeasList();
  redrawAll();
}

// ═══════════════════════════════════════════════════════════════
// AUTOMATIC WALLS
// ═══════════════════════════════════════════════════════════════

function openWallsDialog() {
  if (!state.planImg || !state.pixelsPerFoot) { alert('Load a floor plan first.'); return; }
  document.getElementById('walls-scale').textContent = state.scaleLabel || 'set';
  document.getElementById('walls-interior').value = state.materials.interior;
  document.getElementById('walls-exterior').value = state.materials.exterior;
  document.getElementById('modal-walls').style.display = 'flex';
}

function closeWallsDialog() {
  state.materials.interior = document.getElementById('walls-interior').value;
  state.materials.exterior = document.getElementById('walls-exterior').value;
  document.getElementById('modal-walls').style.display = 'none';
}

const OUTSIDE_FT = 20; // no colour farther than this outside the exterior walls

function distToOutline(p, outline) {
  return Math.min(...outline.map((a, i) => {
    const b = outline[(i + 1) % outline.length];
    return pointToSegmentDist(p.x, p.y, a.x, a.y, b.x, b.y);
  }));
}

function insideOutline(p, outline) {
  let inside = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const a = outline[i], b = outline[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < a.x + (p.y - a.y) / (b.y - a.y) * (b.x - a.x)) inside = !inside;
  }
  return inside;
}

function startTrace() {
  setActiveTool('pan');
  state.trace = [];
  cv.ui.style.cursor = 'crosshair';
  document.getElementById('sb-hint').textContent =
    'Click each outside corner of the building  ·  Click the first corner (or press Enter) to finish  ·  Right-click undoes';
}

// A nearly level or plumb segment is made exactly so
function squareUp(point) {
  const last = state.trace[state.trace.length - 1];
  if (!last) return point;
  const dx = Math.abs(point.x - last.x), dy = Math.abs(point.y - last.y);
  if (dy < dx * 0.07) return { x: point.x, y: last.y };
  if (dx < dy * 0.07) return { x: last.x, y: point.y };
  return point;
}

function traceClick(sx, sy) {
  if (state.trace.length >= 3) {
    const first = worldToScreen(state.trace[0].x, state.trace[0].y);
    if (Math.hypot(sx - first.x, sy - first.y) < 12) { finishTrace(); return; }
  }
  state.trace.push(squareUp(screenToWorld(sx, sy)));
  drawUIOverlay();
}

// Exterior walls come from the traced outline; interior walls are found inside it
function finishTrace() {
  if (state.trace.length < 3) { alert('Click at least three corners.'); return; }
  const outline = state.trace;
  state.trace = null;
  state.perimeter = outline;
  cv.ui.style.cursor = getCursor();

  state.walls = state.walls.filter(w => !w.auto); // keep hand-drawn walls
  const add = (p1, p2, typeKey, exterior) =>
    state.walls.push({ id: Date.now() + Math.random(), p1: { ...p1 }, p2: { ...p2 }, typeKey, auto: true, exterior });
  outline.forEach((p, i) => add(p, outline[(i + 1) % outline.length], state.materials.exterior, true));

  const xs = outline.map(p => p.x), ys = outline.map(p => p.y);
  const x = Math.max(0, Math.min(...xs)), y = Math.max(0, Math.min(...ys));
  const area = {
    x, y,
    w: Math.min(state.planImg.width, Math.max(...xs)) - x,
    h: Math.min(state.planImg.height, Math.max(...ys)) - y,
  };
  const resume = state.pendingTool;
  state.pendingTool = null;
  const margin = 1.5 * state.pixelsPerFoot; // the exterior wall's own linework
  let found = 0;
  for (const f of detectWalls(state.planImg, area, state.pixelsPerFoot)) {
    const probes = [0.25, 0.5, 0.75].map(t => ({ x: f.p1.x + (f.p2.x - f.p1.x) * t, y: f.p1.y + (f.p2.y - f.p1.y) * t }));
    if (probes.filter(p => insideOutline(p, outline) && distToOutline(p, outline) > margin).length < 2) continue;
    add(f.p1, f.p2, state.materials.interior, false);
    found++;
  }

  state.undoStack = [];
  clearHeatmap();
  updateStats();
  redrawAll();
  autoGenerate();
  document.getElementById('sb-hint').textContent =
    `${outline.length} exterior walls traced, ${found} interior walls found  ·  Remove any wrong ones with Erase (E)`;
  if (resume) setActiveTool(resume);
}

function wireWallsDialog() {
  for (const id of ['walls-interior', 'walls-exterior']) {
    const select = document.getElementById(id);
    for (const [key, wt] of Object.entries(WALL_TYPES)) {
      if (key !== 'opening') select.add(new Option(`${wt.label} (${wt.attn5} dB at 5 GHz)`, key));
    }
  }
  document.getElementById('btn-detect-walls').addEventListener('click', openWallsDialog);
  document.getElementById('walls-cancel').addEventListener('click', closeWallsDialog);
  document.getElementById('walls-trace').addEventListener('click', () => {
    closeWallsDialog();
    startTrace();
  });
}

// ═══════════════════════════════════════════════════════════════
// LOGO / WATERMARK
// ═══════════════════════════════════════════════════════════════

// Kept with the app, not the project, so it is there for every job
const LOGO_KEY = 'logo';
let logo = { dataUrl: null, position: 'br', size: 20, opacity: 100 };
let logoImg = null;

function drawLogo() {
  if (!ctx.logo) return;
  clearCanvas('logo');
  if (!logoImg || !state.planImg) return;
  const planW = state.planImg.width, planH = state.planImg.height;
  let w = planW * logo.size / 100, h = w * logoImg.height / logoImg.width;
  if (h > planH * 0.9) { w *= planH * 0.9 / h; h = planH * 0.9; }
  const margin = planW * 0.015;
  const x = logo.position === 'center' ? (planW - w) / 2 : logo.position.endsWith('l') ? margin : planW - w - margin;
  const y = logo.position === 'center' ? (planH - h) / 2 : logo.position.startsWith('t') ? margin : planH - h - margin;
  const at = worldToScreen(x, y);
  ctx.logo.save();
  ctx.logo.globalAlpha = logo.opacity / 100;
  ctx.logo.drawImage(logoImg, at.x, at.y, w * state.zoom, h * state.zoom);
  ctx.logo.restore();
}

function saveLogo() {
  try { localStorage.setItem(LOGO_KEY, JSON.stringify(logo)); } catch { /* storage full: keep for this run */ }
}

function showLogo() {
  document.getElementById('logo-options').style.display = logo.dataUrl ? '' : 'none';
  document.getElementById('logo-position').value = logo.position;
  document.getElementById('logo-size').value = logo.size;
  document.getElementById('logo-opacity').value = logo.opacity;
  if (!logo.dataUrl) { logoImg = null; drawLogo(); return; }
  const img = new Image();
  img.onload = () => { logoImg = img; drawLogo(); };
  img.src = logo.dataUrl;
}

// Shrinks a large file so it can be remembered
function useLogo(dataUrl) {
  const img = new Image();
  img.onload = () => {
    const k = Math.min(1, 800 / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * k);
    canvas.height = Math.round(img.height * k);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    logo.dataUrl = canvas.toDataURL('image/png');
    saveLogo();
    showLogo();
  };
  img.onerror = () => alert('That file could not be read as a picture.');
  img.src = dataUrl;
}

function wireLogo() {
  try { Object.assign(logo, JSON.parse(localStorage.getItem(LOGO_KEY))); } catch { /* none saved */ }
  document.getElementById('btn-logo').addEventListener('click', async () => {
    const result = await window.electronAPI.openImage();
    if (!result) return;
    if (result.pdf) { alert('Choose a picture file for the logo (PNG or JPG).'); return; }
    useLogo(result.dataUrl);
  });
  document.getElementById('btn-logo-remove').addEventListener('click', () => {
    logo.dataUrl = null;
    saveLogo();
    showLogo();
  });
  for (const [id, key] of [['logo-position', 'position'], ['logo-size', 'size'], ['logo-opacity', 'opacity']]) {
    const control = document.getElementById(id);
    control.addEventListener('input', () => {
      logo[key] = key === 'position' ? control.value : Number(control.value);
      saveLogo();
      drawLogo();
    });
  }
  showLogo();
}

// ═══════════════════════════════════════════════════════════════
// SCROLL BARS
// ═══════════════════════════════════════════════════════════════

const SCROLL_AXES = [
  { id: 'scroll-x', offset: 'offsetX', size: 'width',  pos: 'clientX', start: 'left', length: 'width' },
  { id: 'scroll-y', offset: 'offsetY', size: 'height', pos: 'clientY', start: 'top',  length: 'height' },
];

// How far the view can travel: the plan plus half a screen of slack either side
function scrollRange(axis) {
  const view = cv.floor[axis.size];
  const plan = state.planImg[axis.size] * state.zoom;
  const min = Math.min(0, state[axis.offset] - view / 2);
  const max = Math.max(view, state[axis.offset] + plan + view / 2);
  return { view, min, total: max - min };
}

function updateScrollbars() {
  for (const axis of SCROLL_AXES) {
    const bar = document.getElementById(axis.id);
    bar.style.display = state.planImg ? 'block' : 'none';
    if (!state.planImg) continue;
    const { view, min, total } = scrollRange(axis);
    bar.firstElementChild.style[axis.start] = (-min / total * 100) + '%';
    bar.firstElementChild.style[axis.length] = (view / total * 100) + '%';
  }
}

function wireScrollbars() {
  for (const axis of SCROLL_AXES) {
    const bar = document.getElementById(axis.id);
    bar.addEventListener('mousedown', e => {
      e.preventDefault();
      const rect = bar.getBoundingClientRect();
      const { view, total } = scrollRange(axis);
      const perPixel = total / rect[axis.length]; // fixed for the whole drag
      if (e.target === bar) {                     // click on the track pages along
        const thumb = bar.firstElementChild.getBoundingClientRect();
        state[axis.offset] -= Math.sign(e[axis.pos] - thumb[axis.start]) * view * 0.8;
        redrawAll();
        return;
      }
      let last = e[axis.pos];
      const move = ev => {
        state[axis.offset] -= (ev[axis.pos] - last) * perPixel;
        last = ev[axis.pos];
        redrawAll();
      };
      const up = () => {
        window.removeEventListener('mousemove', move);
        window.removeEventListener('mouseup', up);
      };
      window.addEventListener('mousemove', move);
      window.addEventListener('mouseup', up);
    });
  }
}

// ═══════════════════════════════════════════════════════════════
// MENU EVENT WIRING
// ═══════════════════════════════════════════════════════════════

function wireMenuEvents() {
  const api = window.electronAPI;
  api.onMenu('menu:loadPlan',          () => loadFloorPlan());
  api.onMenu('menu:openProject',       () => openProject());
  api.onMenu('menu:saveProject',       () => saveProject());
  api.onMenu('menu:exportPDF',         () => exportPDF());
  api.onMenu('menu:print',             () => printView());
  api.onMenu('menu:undo',              () => handleKeyDown({ ctrlKey: true, key: 'z', preventDefault: () => {} }));
  api.onMenu('menu:deleteSelected',    () => { if (state.appMode === 'predictive') deleteSelectedAP(); else deleteSelectedMeasurement(); });
  api.onMenu('menu:clearMeasurements', () => { if (confirm('Delete all measurements?')) { state.measurements=[]; updateStats(); updateMeasList(); hideMeasForm(); drawPoints(); }});
  api.onMenu('menu:clearWalls',        () => { if (confirm('Delete all walls?')) { state.walls=[]; state.perimeter=null; updateStats(); drawWalls(); refreshHeatmap(); }});
  api.onMenu('menu:zoomIn',            () => zoomAround(cv.ui.width/2, cv.ui.height/2, 1.2));
  api.onMenu('menu:zoomOut',           () => zoomAround(cv.ui.width/2, cv.ui.height/2, 0.85));
  api.onMenu('menu:fitWindow',         () => { fitPlanToWindow(); redrawAll(); });
  api.onMenu('menu:generateHeatmap',   () => generateHeatmap());
  api.onMenu('menu:shortcuts',         () => { document.getElementById('modal-shortcuts').style.display = 'flex'; });
}

// ═══════════════════════════════════════════════════════════════
// INIT
// ═══════════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
  initCanvases();
  wireWallsDialog();
  wireScrollbars();
  wireLogo();
  const exportGrid = document.getElementById('export-grid');
  exportGrid.checked = localStorage.getItem('exportGrid') !== 'no';
  exportGrid.addEventListener('change', () => localStorage.setItem('exportGrid', exportGrid.checked ? 'yes' : 'no'));
  wireMenuEvents();

  // Canvas events
  cv.ui.addEventListener('mousedown',  handleMouseDown);
  cv.ui.addEventListener('mousemove',  handleMouseMove);
  window.addEventListener('mouseup',    handleMouseUp); // a drag can end off the plan
  cv.ui.addEventListener('wheel',      handleWheel, { passive: false });
  cv.ui.addEventListener('contextmenu', e => e.preventDefault());
  cv.ui.style.cursor = 'grab';

  // Toolbar buttons
  document.getElementById('btn-load-plan').addEventListener('click', loadFloorPlan);
  document.getElementById('btn-load-plan-2').addEventListener('click', loadFloorPlan);
  document.getElementById('btn-gen-heatmap').addEventListener('click', generateHeatmap);
  document.getElementById('btn-clear-heatmap').addEventListener('click', clearHeatmap);
  document.getElementById('btn-export-pdf').addEventListener('click', exportPDF);
  document.getElementById('btn-print').addEventListener('click', printView);
  document.getElementById('btn-save-project').addEventListener('click', saveProject);
  document.getElementById('btn-open-project').addEventListener('click', openProject);

  // Mode toggle
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => setMode(btn.dataset.mode));
  });

  const unifi = document.createElement('optgroup');
  unifi.label = 'UniFi';
  for (const model of Object.keys(UNIFI_APS)) unifi.appendChild(new Option(model, 'unifi:' + model));
  document.getElementById('ap-preset').appendChild(unifi);

  // the list used when placing: the same models as the AP panel, minus "Custom"
  const placeModel = document.getElementById('place-model');
  for (const node of document.getElementById('ap-preset').children) {
    if (node.value !== '' || node.tagName === 'OPTGROUP') placeModel.appendChild(node.cloneNode(true));
  }
  placeModel.value = 'unifi:U7 Pro';
  placeModel.addEventListener('change', () => {
    placeModel.blur();            // so the A key and others keep working
    setActiveTool('placeap');
  });

  // AP panel buttons
  document.getElementById('btn-save-ap').addEventListener('click', saveAP);
  document.getElementById('btn-delete-ap').addEventListener('click', deleteSelectedAP);
  document.getElementById('ap-preset').addEventListener('change', e => {
    if (!e.target.value) return;
    const model = e.target.value;
    applyPreset(model);
    const selected = state.apPlacements.find(a => a.id === state.selectedApId);
    if (selected) selected.preset = model;
    saveAP();                 // picking a model takes effect at once
    e.target.value = model;
  });

  // Band selector
  document.getElementById('band-select').addEventListener('change', e => {
    state.activeBand = e.target.value;
    if (heatmapImage) { clearHeatmap(); generateHeatmap(); }
    updateStats();
    if (state.appMode === 'survey') drawPoints();
    else redrawAll();
  });

  // Grid size
  document.getElementById('grid-size-input').addEventListener('change', e => {
    const v = parseInt(e.target.value);
    if (v >= 5 && v <= 200) { state.gridSizeFt = v; regridMeasurements(); }
  });

  // Tool buttons
  document.querySelectorAll('.tool-btn').forEach(btn => {
    btn.addEventListener('click', () => setActiveTool(btn.dataset.tool));
  });

  // Layer toggles
  ['layer-plan','layer-walls','layer-grid','layer-heatmap','layer-points'].forEach(id => {
    document.getElementById(id).addEventListener('change', redrawAll);
  });
  document.getElementById('layer-plan-opacity').addEventListener('input', drawFloorPlan);
  document.getElementById('layer-heatmap-opacity').addEventListener('input', drawHeatmapLayer);

  // Measurement form
  document.getElementById('btn-save-meas').addEventListener('click', saveMeasurement);
  document.getElementById('btn-delete-meas').addEventListener('click', deleteSelectedMeasurement);

  // Scale modal
  document.getElementById('btn-set-scale').addEventListener('click', openScaleDialog);
  const scaleSelect = document.getElementById('scale-select');
  DRAWING_SCALES.forEach(([label, ft], i) => scaleSelect.add(new Option(label, i, ft === DEFAULT_SCALE_FT_PER_IN, ft === DEFAULT_SCALE_FT_PER_IN)));
  document.getElementById('scale-measure').addEventListener('click', applyScaleAndMeasure);
  document.getElementById('scale-start').addEventListener('click', startScaleCalibration);
  document.getElementById('scale-cancel').addEventListener('click', cancelScaleCalibration);
  document.getElementById('distance-cancel').addEventListener('click', cancelScaleCalibration);
  document.getElementById('distance-ok').addEventListener('click', finishScaleCalibration);

  // Shortcuts modal
  document.getElementById('shortcuts-close').addEventListener('click', () => {
    document.getElementById('modal-shortcuts').style.display = 'none';
  });

  document.querySelectorAll('input[data-num]').forEach(input => {
    input.addEventListener('input', () => {
      const clean = input.value.replace(/\u2212/g, '-').replace(/[^0-9.\-]/g, '');
      if (clean !== input.value) input.value = clean;
    });
    input.addEventListener('focus', () => input.select());
  });

  // In-page messages: the native alert() leaves text boxes dead on Windows
  const msg = document.getElementById('modal-msg');
  const msgOk = document.getElementById('msg-ok');
  window.alert = text => {
    document.getElementById('msg-text').textContent = text;
    msg.style.display = 'flex';
    msgOk.focus();
  };
  msgOk.addEventListener('click', () => { msg.style.display = 'none'; });

  // Keyboard
  document.addEventListener('keydown', handleKeyDown);

  // Initial stats
  updateStats();
  updateAPStats();
  updateAPList();
});
