import * as THREE from 'three';

let carbonCache: THREE.CanvasTexture | null = null;
let brushedCache: THREE.CanvasTexture | null = null;
let woodCache: THREE.CanvasTexture | null = null;

function configureRepeat(tex: THREE.CanvasTexture, repeatX: number, repeatY: number) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function getCarbonTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  if (carbonCache) return carbonCache;

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#121418';
  ctx.fillRect(0, 0, 64, 64);

  // Diagonal 2x2 twill carbon weave
  for (let y = 0; y < 64; y += 8) {
    for (let x = 0; x < 64; x += 8) {
      const bright = ((x + y) / 8) % 2 === 0;
      const grad = ctx.createLinearGradient(x, y, x + 8, y + 8);
      if (bright) {
        grad.addColorStop(0, '#2c313b');
        grad.addColorStop(0.5, '#1b1f26');
        grad.addColorStop(1, '#262b33');
      } else {
        grad.addColorStop(0, '#0f1115');
        grad.addColorStop(0.5, '#20252d');
        grad.addColorStop(1, '#101217');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, 8, 8);
    }
  }

  carbonCache = configureRepeat(new THREE.CanvasTexture(canvas), 18, 18);
  return carbonCache;
}

export function getBrushedAluminumTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  if (brushedCache) return brushedCache;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#9aa1aa';
  ctx.fillRect(0, 0, 128, 128);

  for (let y = 0; y < 128; y++) {
    const shade = 135 + Math.floor(Math.random() * 48);
    ctx.fillStyle = `rgb(${shade}, ${shade + 3}, ${shade + 7})`;
    ctx.fillRect(0, y, 128, 1);
  }

  brushedCache = configureRepeat(new THREE.CanvasTexture(canvas), 6, 6);
  return brushedCache;
}

export function getWoodVeneerTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  if (woodCache) return woodCache;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#4a2e1b';
  ctx.fillRect(0, 0, 256, 128);

  for (let y = 0; y < 128; y += 2) {
    const wave = Math.sin(y * 0.16) * 8;
    const tone = y % 6 === 0 ? 'rgba(26, 14, 7, 0.45)' : 'rgba(130, 82, 46, 0.28)';
    ctx.strokeStyle = tone;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + wave, 170, y - wave, 256, y);
    ctx.stroke();
  }

  woodCache = configureRepeat(new THREE.CanvasTexture(canvas), 4, 4);
  return woodCache;
}
