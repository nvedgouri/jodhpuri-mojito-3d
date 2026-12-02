import * as THREE from 'three';

/**
 * Generates a tileable normal/bump & roughness texture of chilled PET condensation
 * micro-droplets so studio highlights sparkle naturally on the bottle surface.
 */
export function createCondensationBumpTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  // Deterministic pseudo-random droplets
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1.2 + Math.pow(rand(), 2.4) * 5.2;

    const grad = ctx.createRadialGradient(x - r * 0.2, y - r * 0.2, 0.2, x, y, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.65, '#c4c4c4');
    grad.addColorStop(1, '#808080');

    // Wrap horizontally/vertically for seamless tiling
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const dx = x + ox;
        const dy = y + oy;
        if (dx + r < 0 || dx - r > size || dy + r < 0 || dy - r > size) continue;
        ctx.beginPath();
        ctx.arc(dx, dy, r, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.needsUpdate = true;
  return tex;
}
