// Helpers for the retro camera: asset cut-out, capture, and photo-strip compositing.
// Only the provided /assets/*.jpg files are used. Nothing here creates image files.

export const FRAME = { width: 736, height: 1308, exportScale: 2 };
export const CAPTURE = { width: 840, height: 600 };

// Inner photo areas in 5.jpg (pixels of the 736 × 1308 artwork), clockwise from top-left.
export const PHOTO_SLOTS = [
  [
    [-0.4, 272.2],
    [213.7, 225.1],
    [252.0, 369.8],
    [30.6, 423.0],
  ],
  [
    [37.7, 452.9],
    [261.1, 400.2],
    [299.3, 557.3],
    [74.4, 610.3],
  ],
  [
    [79.9, 641.6],
    [307.2, 587.9],
    [350.9, 751.3],
    [117.7, 806.3],
  ],
  [
    [124.9, 841.2],
    [359.1, 785.0],
    [403.5, 951.3],
    [165.6, 1007.4],
  ],
];

export const FLOWER_ROI = { x: 330, y: 840, w: 170, h: 180 };

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${src}`));
    img.src = src;
  });
}

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Turn the white studio background of 4.jpg transparent at runtime, in memory. */
export async function makeCameraCutout(src) {
  const img = await loadImage(src);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = frame.data;

  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const min = Math.min(r, g, b);
    const max = Math.max(r, g, b);
    const chroma = max - min;
    let alpha = (246 - min) / 10;
    if (alpha < 0) alpha = 0;
    if (alpha > 1) alpha = 1;
    if (chroma > 28) alpha = 1;
    d[i + 3] = Math.round(alpha * 255);
  }

  ctx.putImageData(frame, 0, 0);
  return canvas.toDataURL('image/png');
}

/** Turn the white surround of 3.jpg transparent at runtime (flood-fill from the corners). */
export async function makeCornerCutout(src) {
  const img = await loadImage(src);
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const frame = ctx.getImageData(0, 0, w, h);
  const d = frame.data;
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const eligible = (px, py) => {
    const i = (py * w + px) * 4;
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    return Math.min(r, g, b) > 200 && Math.max(r, g, b) - Math.min(r, g, b) < 35;
  };

  const seed = (px, py) => {
    const idx = py * w + px;
    if (!visited[idx] && eligible(px, py)) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };
  for (let x = 0; x < w; x += 1) {
    seed(x, 0);
    seed(x, h - 1);
  }
  for (let y = 0; y < h; y += 1) {
    seed(0, y);
    seed(w - 1, y);
  }

  while (head < tail) {
    const cur = queue[head++];
    const cx = cur % w;
    const cy = (cur / w) | 0;
    if (cx > 0) seed(cx - 1, cy);
    if (cx < w - 1) seed(cx + 1, cy);
    if (cy > 0) seed(cx, cy - 1);
    if (cy < h - 1) seed(cx, cy + 1);
  }

  for (let i = 0; i < visited.length; i += 1) {
    if (visited[i]) d[i * 4 + 3] = 0;
  }
  ctx.putImageData(frame, 0, 0);
  return canvas.toDataURL('image/png');
}

/** Draw a centered crop of a video frame into a square-ish capture canvas. */
export function captureVideoFrame(video) {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return null;

  const { width, height } = CAPTURE;
  const targetAspect = width / height;
  let sw = vw;
  let sh = vw / targetAspect;
  if (sh > vh) {
    sh = vh;
    sw = vh * targetAspect;
  }
  const sx = (vw - sw) / 2;
  const sy = (vh - sh) / 2;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.save();
  ctx.translate(width, 0);
  ctx.scale(-1, 1); // match the mirrored live preview
  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, width, height);
  ctx.restore();
  return canvas;
}

/** Normalise an uploaded image into the same capture size and aspect. */
export async function captureImageFile(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const { width, height } = CAPTURE;
    const targetAspect = width / height;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    let sw = iw;
    let sh = iw / targetAspect;
    if (sh > ih) {
      sh = ih;
      sw = ih * targetAspect;
    }
    const sx = (iw - sw) / 2;
    const sy = (ih - sh) / 2;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, width, height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function solveLinear(matrix, vector) {
  const n = vector.length;
  const a = matrix.map((row, i) => [...row, vector[i]]);

  for (let col = 0; col < n; col += 1) {
    let pivot = col;
    for (let row = col + 1; row < n; row += 1) {
      if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
    }
    [a[col], a[pivot]] = [a[pivot], a[col]];
    const div = a[col][col] || 1e-12;
    for (let k = col; k <= n; k += 1) a[col][k] /= div;
    for (let row = 0; row < n; row += 1) {
      if (row === col) continue;
      const factor = a[row][col];
      if (!factor) continue;
      for (let k = col; k <= n; k += 1) a[row][k] -= factor * a[col][k];
    }
  }
  return a.map((row) => row[n]);
}

/** Homography mapping destination (x, y) → source (u, v). */
function destToSourceHomography(dst, src) {
  const A = [];
  const b = [];
  for (let i = 0; i < 4; i += 1) {
    const [x, y] = dst[i];
    const [u, v] = src[i];
    A.push([x, y, 1, 0, 0, 0, -x * u, -y * u]);
    A.push([0, 0, 0, x, y, 1, -x * v, -y * v]);
    b.push(u, v);
  }
  return solveLinear(A, b);
}

function insetQuad(quad, factor) {
  const cx = (quad[0][0] + quad[1][0] + quad[2][0] + quad[3][0]) / 4;
  const cy = (quad[0][1] + quad[1][1] + quad[2][1] + quad[3][1]) / 4;
  return quad.map(([x, y]) => [cx + (x - cx) * factor, cy + (y - cy) * factor]);
}

/** Build a mask of the white flower that sits in front of the strip's last slot. */
function getFlowerMask(frameImg) {
  const W = FRAME.width;
  const H = FRAME.height;
  const base = document.createElement('canvas');
  base.width = W;
  base.height = H;
  const bctx = base.getContext('2d', { willReadFrequently: true });
  bctx.drawImage(frameImg, 0, 0, W, H);
  const pixels = bctx.getImageData(0, 0, W, H).data;

  const { x: rx, y: ry, w: rw, h: rh } = FLOWER_ROI;
  const eligible = new Uint8Array(rw * rh);
  const mask = new Uint8Array(rw * rh);

  for (let y = 0; y < rh; y += 1) {
    const py = ry + y;
    for (let x = 0; x < rw; x += 1) {
      const px = rx + x;
      if (py < 872) continue;
      if (py < 948 && px < 433 - 1.02 * (py - 873) - 2) continue;
      const i = (py * W + px) * 4;
      const r = pixels[i];
      const g = pixels[i + 1];
      const b = pixels[i + 2];
      const min = Math.min(r, g, b);
      const max = Math.max(r, g, b);
      if (min > 130 && max - min < 70) eligible[y * rw + x] = 1;
    }
  }

  // Seed on a clearly white petal pixel, then flood-fill through the petals.
  let seed = -1;
  const seedX = Math.min(rw - 1, 450 - rx);
  const seedY = Math.min(rh - 1, 930 - ry);
  if (eligible[seedY * rw + seedX]) seed = seedY * rw + seedX;
  if (seed < 0) {
    outer: for (let y = 0; y < rh; y += 1) {
      for (let x = 0; x < rw; x += 1) {
        if (eligible[y * rw + x]) {
          seed = y * rw + x;
          break outer;
        }
      }
    }
  }
  if (seed < 0) return { mask, rw, rh };

  const queue = new Int32Array(rw * rh);
  let head = 0;
  let tail = 0;
  queue[tail++] = seed;
  mask[seed] = 1;
  while (head < tail) {
    const cur = queue[head++];
    const cx = cur % rw;
    const cy = (cur / rw) | 0;
    if (cx > 0) {
      const n = cur - 1;
      if (eligible[n] && !mask[n]) { mask[n] = 1; queue[tail++] = n; }
    }
    if (cx < rw - 1) {
      const n = cur + 1;
      if (eligible[n] && !mask[n]) { mask[n] = 1; queue[tail++] = n; }
    }
    if (cy > 0) {
      const n = cur - rw;
      if (eligible[n] && !mask[n]) { mask[n] = 1; queue[tail++] = n; }
    }
    if (cy < rh - 1) {
      const n = cur + rw;
      if (eligible[n] && !mask[n]) { mask[n] = 1; queue[tail++] = n; }
    }
  }
  return { mask, rw, rh };
}

/**
 * Composite the frame + captured photos into `canvas`.
 * The canvas should be FRAME.width * scale wide (export uses scale = 2).
 */
export function compositeStrip(canvas, frameImg, photos, filter = 'vintage') {
  if (!canvas || !frameImg || !photos?.length) return;

  const scale = canvas.width / FRAME.width;
  const fw = canvas.width;
  const fh = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.clearRect(0, 0, fw, fh);
  ctx.drawImage(frameImg, 0, 0, fw, fh);

  // Snapshot the flower area so it can be laid back on top of the photos.
  const { x: rx, y: ry, w: rw, h: rh } = FLOWER_ROI;
  const roi = {
    x: Math.floor(rx * scale),
    y: Math.floor(ry * scale),
    w: Math.ceil(rw * scale),
    h: Math.ceil(rh * scale),
  };
  const flowerOriginal = ctx.getImageData(roi.x, roi.y, roi.w, roi.h);
  const { mask, rw: mw, rh: mh } = getFlowerMask(frameImg);

  const sourceData = photos.map((photo) => {
    const c = document.createElement('canvas');
    c.width = photo.width;
    c.height = photo.height;
    const pctx = c.getContext('2d', { willReadFrequently: true });
    pctx.drawImage(photo, 0, 0);
    return {
      data: pctx.getImageData(0, 0, c.width, c.height).data,
      w: c.width,
      h: c.height,
    };
  });

  const slotCount = PHOTO_SLOTS.length;
  for (let slot = 0; slot < slotCount; slot += 1) {
    const photo = sourceData[slot % sourceData.length];
    const quad = insetQuad(PHOTO_SLOTS[slot], 0.993).map(([x, y]) => [x * scale, y * scale]);
    const H = destToSourceHomography(quad, [
      [0, 0],
      [photo.w - 1, 0],
      [photo.w - 1, photo.h - 1],
      [0, photo.h - 1],
    ]);

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const [x, y] of quad) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
    const x0 = Math.max(0, Math.floor(minX));
    const y0 = Math.max(0, Math.floor(minY));
    const x1 = Math.min(fw, Math.ceil(maxX));
    const y1 = Math.min(fh, Math.ceil(maxY));
    const bw = x1 - x0;
    const bh = y1 - y0;
    if (bw <= 0 || bh <= 0) continue;

    const region = ctx.getImageData(x0, y0, bw, bh);
    const out = region.data;
    const src = photo.data;
    const sw = photo.w;
    const sh = photo.h;
    const maxU = sw - 1.001;
    const maxV = sh - 1.001;

    for (let py = 0; py < bh; py += 1) {
      const y = y0 + py + 0.5;
      for (let px = 0; px < bw; px += 1) {
        const x = x0 + px + 0.5;
        const denom = H[6] * x + H[7] * y + 1;
        if (denom === 0) continue;
        const u = (H[0] * x + H[1] * y + H[2]) / denom;
        const v = (H[3] * x + H[4] * y + H[5]) / denom;
        if (u < 0 || v < 0 || u >= maxU || v >= maxV) continue;

        const iu = u | 0;
        const iv = v | 0;
        const fu = u - iu;
        const fv = v - iv;
        const i00 = (iv * sw + iu) * 4;
        const i10 = i00 + 4;
        const i01 = i00 + sw * 4;
        const i11 = i01 + 4;
        const w00 = (1 - fu) * (1 - fv);
        const w10 = fu * (1 - fv);
        const w01 = (1 - fu) * fv;
        const w11 = fu * fv;

        let r = src[i00] * w00 + src[i10] * w10 + src[i01] * w01 + src[i11] * w11;
        let g = src[i00 + 1] * w00 + src[i10 + 1] * w10 + src[i01 + 1] * w01 + src[i11 + 1] * w11;
        let b = src[i00 + 2] * w00 + src[i10 + 2] * w10 + src[i01 + 2] * w01 + src[i11 + 2] * w11;

        const nx = u / sw - 0.5;
        const ny = v / sh - 0.5;
        const vignette = 1 - 0.32 * (nx * nx * 1.5 + ny * ny);
        const noise =
          (Math.sin((x + 13.1) * 12.9898 + (y + 7.7) * 78.233 + slot * 3.17) * 43758.5453) % 1;

        if (filter === 'bw') {
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const c = (lum - 128) * 1.08 + 128 + (noise - 0.5) * 10;
          r = c + 4;
          g = c + 1;
          b = c - 3;
        } else if (filter === 'color') {
          const c = (val) => (val - 128) * 1.04 + 128 + (noise - 0.5) * 4;
          r = (c(r) - 128) * 1.05 + 132;
          g = (c(g) - 128) * 1.05 + 129;
          b = (c(b) - 128) * 1.05 + 124;
        } else {
          // Subtle vintage: mostly desaturated, warm highlights, soft grain.
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const warmR = lum * 1.03 + 17;
          const warmG = lum * 0.94 + 10;
          const warmB = lum * 0.8 + 4;
          const mix = 0.15;
          r = (r * mix + warmR * (1 - mix) - 128) * 1.04 + 128 + (noise - 0.5) * 9;
          g = (g * mix + warmG * (1 - mix) - 128) * 1.04 + 128 + (noise - 0.5) * 9;
          b = (b * mix + warmB * (1 - mix) - 128) * 1.04 + 128 + (noise - 0.5) * 9;
        }

        r *= vignette;
        g *= vignette;
        b *= vignette;

        const o = (py * bw + px) * 4;
        out[o] = r < 0 ? 0 : r > 255 ? 255 : r;
        out[o + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
        out[o + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
        out[o + 3] = 255;
      }
    }
    ctx.putImageData(region, x0, y0);
  }

  // Put the white flower back on top where it overlaps the last photo.
  const restored = flowerOriginal.data;
  for (let py = 0; py < roi.h; py += 1) {
    const baseY = ((roi.y + py + 0.5) / scale) | 0;
    const my = baseY - ry;
    if (my < 0 || my >= mh) continue;
    for (let px = 0; px < roi.w; px += 1) {
      const baseX = ((roi.x + px + 0.5) / scale) | 0;
      const mx = baseX - rx;
      if (mx < 0 || mx >= mw) continue;
      if (!mask[my * mw + mx]) continue;
      const o = (py * roi.w + px) * 4;
      restored[o + 3] = 255;
    }
  }
  ctx.putImageData(flowerOriginal, roi.x, roi.y);
}
