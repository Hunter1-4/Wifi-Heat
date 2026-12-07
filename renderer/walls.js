'use strict';

// Finds walls on a floor plan image. Walls are drawn either as one thick line
// or as two thin lines a few inches apart; dimension lines and text are thinner.

// Grow (or shrink) a mask by r pixels with a square brush
function morph(mask, w, h, r, grow) {
  const pass = (src, count, len, step, lineStep) => {
    const out = new Uint8Array(src.length);
    const sum = new Int32Array(len + 1);
    for (let line = 0; line < count; line++) {
      const base = line * lineStep;
      for (let i = 0; i < len; i++) sum[i + 1] = sum[i] + src[base + i * step];
      for (let i = 0; i < len; i++) {
        const a = Math.max(0, i - r), b = Math.min(len, i + r + 1);
        const set = sum[b] - sum[a];
        out[base + i * step] = (grow ? set > 0 : set === b - a) ? 1 : 0;
      }
    }
    return out;
  };
  return pass(pass(mask, h, w, 1, w), w, h, w, 1);
}

// Long runs along one axis, with neighbouring rows merged into one wall
function findRuns(mask, w, h, horizontal, minLen, maxThick) {
  const lines = horizontal ? h : w, len = horizontal ? w : h;
  const at = (line, i) => horizontal ? mask[line * w + i] : mask[i * w + line];
  const done = [];
  let open = [];
  for (let line = 0; line < lines; line++) {
    const next = [];
    for (let i = 0; i < len; i++) {
      if (!at(line, i)) continue;
      let end = i;
      while (end < len && at(line, end)) end++;
      if (end - i >= minLen) {
        const k = open.findIndex(b => Math.min(b.end, end) - Math.max(b.start, i) > 0.5 * Math.min(b.end - b.start, end - i));
        const band = k >= 0 ? open.splice(k, 1)[0] : { first: line, start: i, end };
        band.last = line;
        band.start = Math.min(band.start, i);
        band.end = Math.max(band.end, end);
        next.push(band);
      }
      i = end;
    }
    done.push(...open);
    open = next;
  }
  done.push(...open);
  return done
    .filter(b => b.last - b.first + 1 <= maxThick)
    .map(b => ({ pos: (b.first + b.last + 1) / 2, thick: b.last - b.first + 1, start: b.start, end: b.end }));
}

// A wall is exterior if one side of it faces no other wall
function isExterior(wall, along, across) {
  const blocked = [0, 0], samples = [0.2, 0.35, 0.5, 0.65, 0.8];
  for (const f of samples) {
    const p = wall.start + (wall.end - wall.start) * f;
    if (along.some(o => o !== wall && o.pos < wall.pos - 1 && o.start <= p && o.end >= p)) blocked[0]++;
    if (along.some(o => o !== wall && o.pos > wall.pos + 1 && o.start <= p && o.end >= p)) blocked[1]++;
  }
  return Math.min(...blocked) <= 1;
}

// img: loaded image. area: {x, y, w, h} in image pixels. Returns wall segments.
function detectWalls(img, area, pixelsPerFoot) {
  // work at no more than ~24 px per foot
  const k = Math.min(1, 24 / pixelsPerFoot);
  const ppf = pixelsPerFoot * k;
  const w = Math.max(1, Math.round(area.w * k)), h = Math.max(1, Math.round(area.h * k));
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff';
  g.fillRect(0, 0, w, h);
  g.drawImage(img, area.x, area.y, area.w, area.h, 0, 0, w, h);
  const px = g.getImageData(0, 0, w, h).data;

  let mask = new Uint8Array(w * h);
  for (let i = 0; i < mask.length; i++) {
    mask[i] = (px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11) < 215 ? 1 : 0;      // include gray-shaded walls
  }
  const ink = mask;
  const join = Math.max(1, Math.round(ppf * 0.3));   // fill between double lines
  mask = morph(morph(mask, w, h, join, true), w, h, join, false);
  const thin = Math.max(1, Math.round(ppf * 0.05));  // drop hairlines
  mask = morph(morph(mask, w, h, thin, false), w, h, thin, true);

  const minLen = ppf * 1.75, maxThick = ppf * 2; // closet and chase walls are short
  // Lettering also merges into long blobs, but unlike a wall it has no
  // nearly unbroken line running along it
  const solid = (s, horizontal) => {
    const reach = Math.ceil(s.thick / 2) + 1, limit = horizontal ? h : w;
    for (let line = Math.max(0, Math.floor(s.pos) - reach); line < Math.min(limit, s.pos + reach); line++) {
      let set = 0;
      for (let i = s.start; i < s.end; i++) set += horizontal ? ink[line * w + i] : ink[i * w + line];
      if (set >= 0.8 * (s.end - s.start)) return true;
    }
    return false;
  };
  const horiz = findRuns(mask, w, h, true, minLen, maxThick).filter(s => solid(s, true));
  const vert = findRuns(mask, w, h, false, minLen, maxThick).filter(s => solid(s, false));

  const toPlan = (x, y) => ({ x: area.x + x / k, y: area.y + y / k });
  return [
    ...horiz.map(s => ({ p1: toPlan(s.start, s.pos), p2: toPlan(s.end, s.pos), exterior: isExterior(s, horiz) })),
    ...vert.map(s => ({ p1: toPlan(s.pos, s.start), p2: toPlan(s.pos, s.end), exterior: isExterior(s, vert) })),
  ];
}
