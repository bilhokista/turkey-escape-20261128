// Every surface texture is painted at start-up on a canvas: grass, barn planks, kitchen tiles,
// leaf litter, the farmer's plaid, tablecloths and painted signs. Nothing is downloaded.
import * as THREE from '../../vendor/three.module.min.js';
import { createRandom } from '../core/random.js';

function paint(width, height, draw, repeatX = 1, repeatY = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function speckle(ctx, w, h, rng, colors, count, size) {
  for (let i = 0; i < count; i += 1) {
    ctx.fillStyle = rng.pick(colors);
    const s = size * (0.5 + rng());
    ctx.fillRect(rng() * w, rng() * h, s, s * 0.6);
  }
}

/** Dry autumn grass with tufts and fallen leaves. */
export function grassTexture() {
  const rng = createRandom(11);
  return paint(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#a39b45';
    ctx.fillRect(0, 0, w, h);
    speckle(ctx, w, h, rng, ['#b6a94f', '#8f8a3a', '#c2b35a', '#86803a'], 900, 6);
    speckle(ctx, w, h, rng, ['#d86a25', '#c9452a', '#e8a33a'], 40, 7);
  }, 6, 60);
}

/** Packed dirt for the farmyard's lane. */
export function dirtTexture() {
  const rng = createRandom(12);
  return paint(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#b98a55';
    ctx.fillRect(0, 0, w, h);
    speckle(ctx, w, h, rng, ['#a87a48', '#c89a62', '#9a6c40', '#d2a872'], 700, 5);
  }, 3, 40);
}

/** Barn floor boards, running along the track. */
export function plankTexture() {
  const rng = createRandom(13);
  return paint(256, 256, (ctx, w, h) => {
    const boards = 8;
    for (let i = 0; i < boards; i += 1) {
      const shade = 0.85 + rng() * 0.25;
      ctx.fillStyle = `rgb(${Math.round(150 * shade)},${Math.round(98 * shade)},${Math.round(56 * shade)})`;
      ctx.fillRect((i * w) / boards, 0, w / boards, h);
      ctx.fillStyle = '#4a2a14';
      ctx.fillRect((i * w) / boards, 0, 2, h);
      const seam = rng() * h;
      ctx.fillRect((i * w) / boards, seam, w / boards, 2);
    }
    speckle(ctx, w, h, rng, ['rgba(70,40,20,0.35)', 'rgba(230,190,120,0.25)'], 300, 3);
  }, 3, 30);
}

/** Cream and terracotta kitchen tiles. */
export function tileTexture() {
  return paint(128, 128, (ctx, w, h) => {
    const n = 4;
    for (let y = 0; y < n; y += 1) {
      for (let x = 0; x < n; x += 1) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#f1e2c2' : '#d68a5e';
        ctx.fillRect((x * w) / n, (y * h) / n, w / n, h / n);
      }
    }
    ctx.strokeStyle = 'rgba(80,40,20,0.35)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= n; i += 1) {
      ctx.beginPath(); ctx.moveTo((i * w) / n, 0); ctx.lineTo((i * w) / n, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, (i * h) / n); ctx.lineTo(w, (i * h) / n); ctx.stroke();
    }
  }, 6, 45);
}

/** Forest floor of red, orange and gold leaves. */
export function leafLitterTexture() {
  const rng = createRandom(14);
  return paint(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#7a4a26';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 520; i += 1) {
      ctx.fillStyle = rng.pick(['#c8401f', '#e7822a', '#e9b43a', '#9b3b1c', '#b86a2a']);
      ctx.beginPath();
      ctx.ellipse(rng() * w, rng() * h, 4 + rng() * 5, 2 + rng() * 3, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 5, 30);
}

/** Red-and-black plaid for the farmer's shirt. */
export function plaidTexture() {
  return paint(64, 64, (ctx, w, h) => {
    ctx.fillStyle = '#c23a2b';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(40,16,12,0.55)';
    for (let i = 0; i < 4; i += 1) {
      ctx.fillRect(i * 16 + 4, 0, 6, h);
      ctx.fillRect(0, i * 16 + 4, w, 6);
    }
    ctx.fillStyle = 'rgba(255,220,180,0.35)';
    for (let i = 0; i < 4; i += 1) {
      ctx.fillRect(i * 16 + 13, 0, 1, h);
      ctx.fillRect(0, i * 16 + 13, w, 1);
    }
  }, 2, 2);
}

/** Red gingham for tablecloths (Tom hides underneath). */
export function ginghamTexture() {
  return paint(64, 64, (ctx, w, h) => {
    ctx.fillStyle = '#fbf1e0';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(200,40,40,0.55)';
    for (let i = 0; i < 4; i += 2) {
      ctx.fillRect(i * 16, 0, 16, h);
      ctx.fillRect(0, i * 16, w, 16);
    }
  }, 3, 3);
}

/** Barn siding boards with dark seams, for walls. */
export function sidingTexture(base = '#a8322a') {
  return paint(128, 128, (ctx, w, h) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(40,10,8,0.45)';
    for (let i = 0; i < 8; i += 1) ctx.fillRect((i * w) / 8, 0, 2, h);
  }, 8, 1);
}

/** A hand-painted wooden sign with bold lettering, painted at `width` x `height` pixels. */
export function signTexture(lines, background = '#8a5a30', ink = '#fff4d6', width = 512, height = 256) {
  const texture = paint(width, height, (ctx, w, h) => {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let i = 0; i < 5; i += 1) ctx.fillRect(0, (i * h) / 5, w, 3);
    ctx.strokeStyle = '#3a2010';
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // The biggest lettering that still fits the board's widest line.
    let size = lines.length > 1 ? 92 : 120;
    const fontAt = (px) => `900 ${px}px "Trebuchet MS", "DejaVu Sans", Arial, sans-serif`;
    ctx.font = fontAt(size);
    const widest = Math.max(...lines.map((line) => ctx.measureText(line).width));
    if (widest > w - 60) size = Math.floor(size * ((w - 60) / widest));
    ctx.font = fontAt(size);
    lines.forEach((line, i) => {
      const y = h / 2 + (i - (lines.length - 1) / 2) * size * 1.05;
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#3a2010';
      ctx.strokeText(line, w / 2, y);
      ctx.fillText(line, w / 2, y);
    });
  });
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

/** Warning chevrons painted on the floor where an oven blasts or a knife slides. */
export function chevronTexture(color = '#ff7a1a') {
  return paint(128, 64, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = color;
    for (let i = -1; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 32, 0);
      ctx.lineTo(i * 32 + 16, 0);
      ctx.lineTo(i * 32 + 40, h / 2);
      ctx.lineTo(i * 32 + 16, h);
      ctx.lineTo(i * 32, h);
      ctx.lineTo(i * 32 + 24, h / 2);
      ctx.closePath();
      ctx.fill();
    }
  }, 6, 1);
}

/** A round icon (the "!" or "?" over the farmer's head) for a sprite. */
export function bubbleTexture(symbol, fill, ink = '#2b170c') {
  const texture = paint(128, 160, (ctx, w) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(w / 2, 62, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w / 2 - 16, 108);
    ctx.lineTo(w / 2, 150);
    ctx.lineTo(w / 2 + 16, 108);
    ctx.fill();
    ctx.fillStyle = ink;
    ctx.font = '900 84px "Trebuchet MS", "DejaVu Sans", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(symbol, w / 2, 66);
  });
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}
