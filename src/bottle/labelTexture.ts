import * as THREE from 'three';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawMintLeaf(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  angle: number,
  flip = false
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.scale(flip ? -scale : scale, scale);

  const grad = ctx.createLinearGradient(-40, -95, 45, 55);
  grad.addColorStop(0, '#78be43');
  grad.addColorStop(0.5, '#4c942a');
  grad.addColorStop(1, '#2c681c');

  // Serrated mint leaf outline
  ctx.beginPath();
  ctx.moveTo(0, 62);
  ctx.bezierCurveTo(-36, 44, -52, 8, -44, -26);
  ctx.lineTo(-50, -34);
  ctx.lineTo(-38, -42);
  ctx.lineTo(-42, -55);
  ctx.lineTo(-27, -62);
  ctx.lineTo(-26, -77);
  ctx.lineTo(-12, -82);
  ctx.lineTo(0, -104);
  ctx.lineTo(12, -82);
  ctx.lineTo(26, -77);
  ctx.lineTo(27, -62);
  ctx.lineTo(42, -55);
  ctx.lineTo(38, -42);
  ctx.lineTo(50, -34);
  ctx.lineTo(44, -26);
  ctx.bezierCurveTo(52, 8, 36, 44, 0, 62);
  ctx.closePath();

  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(26, 74, 18, 0.55)';
  ctx.stroke();

  // Central vein & side veins
  ctx.beginPath();
  ctx.moveTo(0, 60);
  ctx.quadraticCurveTo(2, -15, 0, -96);
  ctx.strokeStyle = 'rgba(205, 240, 155, 0.72)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.lineWidth = 1.8;
  for (let i = -3; i <= 2; i++) {
    const vy = i * 19;
    ctx.beginPath();
    ctx.moveTo(0, vy + 10);
    ctx.quadraticCurveTo(-18, vy, -32, vy - 12);
    ctx.moveTo(0, vy + 10);
    ctx.quadraticCurveTo(18, vy, 32, vy - 12);
    ctx.stroke();
  }

  ctx.restore();
}

function drawLimeWedge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rotation: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);

  // Outer rind
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI);
  ctx.closePath();
  ctx.fillStyle = '#539829';
  ctx.fill();

  // Pith
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.89, 0, Math.PI);
  ctx.closePath();
  ctx.fillStyle = '#ecf7d5';
  ctx.fill();

  // Segments
  const segCount = 5;
  for (let i = 0; i < segCount; i++) {
    const a1 = (i / segCount) * Math.PI + 0.06;
    const a2 = ((i + 1) / segCount) * Math.PI - 0.06;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius * 0.8, a1, a2);
    ctx.closePath();
    ctx.fillStyle = '#9dd447';
    ctx.fill();
  }

  // Juicy highlight
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.25, 0, Math.PI);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fill();

  ctx.restore();
}

function drawWholeLime(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  angle: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  const grad = ctx.createRadialGradient(-rx * 0.3, -ry * 0.35, rx * 0.1, 0, 0, rx * 1.1);
  grad.addColorStop(0, '#c6e86b');
  grad.addColorStop(0.55, '#82be34');
  grad.addColorStop(1, '#457e1d');

  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  // Subtle citrus pores
  ctx.fillStyle = 'rgba(42, 85, 16, 0.2)';
  for (let i = 0; i < 28; i++) {
    const px = Math.sin(i * 19.3) * rx * 0.72;
    const py = Math.cos(i * 11.7) * ry * 0.72;
    ctx.beginPath();
    ctx.arc(px, py, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawPalaceSilhouette(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  scale: number,
  mirror = false
) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(mirror ? -scale : scale, scale);

  const fill = 'rgba(204, 169, 126, 0.62)';
  const stroke = 'rgba(163, 124, 82, 0.45)';
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;

  // Main sandstone facade
  ctx.fillRect(0, -210, 200, 210);
  ctx.strokeRect(0, -210, 200, 210);

  // Jharokha arched windows (2 rows)
  ctx.fillStyle = 'rgba(155, 114, 72, 0.48)';
  for (let row = 0; row < 2; row++) {
    const wy = -175 + row * 72;
    for (let col = 0; col < 3; col++) {
      const wx = 24 + col * 58;
      ctx.beginPath();
      ctx.arc(wx + 16, wy + 18, 16, Math.PI, 0);
      ctx.lineTo(wx + 32, wy + 48);
      ctx.lineTo(wx, wy + 48);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Chhatri domes along roofline
  ctx.fillStyle = fill;
  const domeCenters = [32, 100, 168];
  domeCenters.forEach((dx, idx) => {
    const r = idx === 1 ? 30 : 21;
    const h = idx === 1 ? 36 : 26;
    ctx.fillRect(dx - r * 0.8, -210 - h, r * 1.6, h);
    ctx.beginPath();
    ctx.arc(dx, -210 - h, r, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Finial spire
    ctx.beginPath();
    ctx.moveTo(dx, -210 - h - r);
    ctx.lineTo(dx, -210 - h - r - 18);
    ctx.stroke();
  });

  ctx.restore();
}

function drawMrMojitoMascot(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  ctx.translate(cx, cy);

  // Mint leaves behind character
  drawMintLeaf(ctx, -68, -26, 0.72, -0.58, false);
  drawMintLeaf(ctx, 70, -22, 0.65, 0.62, true);

  // Little cartoon arms
  ctx.strokeStyle = '#182018';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-42, 18);
  ctx.quadraticCurveTo(-68, 22, -74, 4);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(42, 18);
  ctx.quadraticCurveTo(68, 16, 78, -4);
  ctx.stroke();

  // Yellow-lime citrus face
  const faceGrad = ctx.createRadialGradient(-10, -8, 6, 0, 8, 52);
  faceGrad.addColorStop(0, '#fff176');
  faceGrad.addColorStop(0.7, '#f7d832');
  faceGrad.addColorStop(1, '#d9ad14');

  ctx.beginPath();
  ctx.ellipse(0, 10, 44, 46, 0, 0, Math.PI * 2);
  ctx.fillStyle = faceGrad;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#243018';
  ctx.stroke();

  // Green Rajasthani Turban (Pagdi)
  ctx.save();
  ctx.translate(0, -34);

  // Turban crown
  const turbanGrad = ctx.createLinearGradient(-46, -24, 46, 20);
  turbanGrad.addColorStop(0, '#5bb53f');
  turbanGrad.addColorStop(0.5, '#2f7f29');
  turbanGrad.addColorStop(1, '#1d5a1c');

  ctx.beginPath();
  ctx.ellipse(0, -6, 46, 26, -0.05, 0, Math.PI * 2);
  ctx.fillStyle = turbanGrad;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#153e14';
  ctx.stroke();

  // Crossed pagdi wrap bands
  ctx.beginPath();
  ctx.moveTo(-44, 6);
  ctx.quadraticCurveTo(0, -18, 42, 8);
  ctx.quadraticCurveTo(0, 22, -44, 6);
  ctx.fillStyle = '#409931';
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-36, -12);
  ctx.quadraticCurveTo(10, 8, 44, -6);
  ctx.strokeStyle = '#8ce062';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Kalgi ornament on turban
  ctx.beginPath();
  ctx.ellipse(16, -24, 7, 13, 0.25, 0, Math.PI * 2);
  ctx.fillStyle = '#f8c832';
  ctx.fill();
  ctx.strokeStyle = '#153e14';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.restore();

  // Cool black sunglasses
  ctx.fillStyle = '#141715';
  drawRoundedRect(ctx, -36, -6, 32, 22, 8);
  ctx.fill();
  drawRoundedRect(ctx, 4, -6, 32, 22, 8);
  ctx.fill();
  ctx.fillRect(-5, -2, 10, 5);

  // Glossy white highlight on sunglasses
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.moveTo(-30, -2);
  ctx.lineTo(-18, -2);
  ctx.lineTo(-24, 10);
  ctx.lineTo(-32, 10);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(10, -2);
  ctx.lineTo(22, -2);
  ctx.lineTo(16, 10);
  ctx.lineTo(8, 10);
  ctx.closePath();
  ctx.fill();

  // Bold Rajasthani handlebar mustache
  ctx.fillStyle = '#161716';
  ctx.beginPath();
  ctx.moveTo(0, 22);
  ctx.bezierCurveTo(-14, 15, -34, 24, -44, 34);
  ctx.bezierCurveTo(-50, 38, -54, 30, -47, 24);
  ctx.bezierCurveTo(-40, 34, -22, 34, 0, 28);
  ctx.bezierCurveTo(22, 34, 40, 34, 47, 24);
  ctx.bezierCurveTo(54, 30, 50, 38, 44, 34);
  ctx.bezierCurveTo(34, 24, 14, 15, 0, 22);
  ctx.closePath();
  ctx.fill();

  // Confident smile under mustache
  ctx.beginPath();
  ctx.arc(0, 31, 10, 0.15, Math.PI - 0.15);
  ctx.strokeStyle = '#243018';
  ctx.lineWidth = 2.8;
  ctx.stroke();

  ctx.restore();
}

function drawFssaiLogo(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Swoosh top arc (saffron/orange)
  ctx.beginPath();
  ctx.moveTo(-62, -16);
  ctx.quadraticCurveTo(0, -44, 66, -18);
  ctx.strokeStyle = '#ef7f1a';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Swoosh bottom arc (green)
  ctx.beginPath();
  ctx.moveTo(-58, 22);
  ctx.quadraticCurveTo(2, 42, 62, 16);
  ctx.strokeStyle = '#138808';
  ctx.stroke();

  // 'fssai' wordmark
  ctx.font = 'italic 800 50px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1c428a';
  ctx.fillText('fssai', 0, 2);

  ctx.restore();
}

function drawBarcode(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  digits: string
) {
  ctx.save();
  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, x, y, w, h, 8);
  ctx.fill();

  const barAreaX = x + 22;
  const barAreaW = w - 44;
  const barTop = y + 14;
  const barH = h - 46;

  // Deterministic crisp EAN-13 style bar pattern
  const pattern =
    '101001101100101011101001011010101010011010110100110101011010011010110101010011010110101';
  const unit = barAreaW / pattern.length;

  ctx.fillStyle = '#111111';
  for (let i = 0; i < pattern.length; i++) {
    if (pattern[i] === '1') {
      const isGuard = i < 4 || i > pattern.length - 5 || (i > 40 && i < 45);
      ctx.fillRect(
        barAreaX + i * unit,
        barTop,
        Math.ceil(unit * 0.92),
        isGuard ? barH + 10 : barH
      );
    }
  }

  ctx.font = '600 22px monospace';
  ctx.fillStyle = '#141414';
  ctx.textAlign = 'center';
  ctx.fillText(digits, x + w / 2, y + h - 12);
  ctx.restore();
}

export function createLabelTexture(): THREE.CanvasTexture {
  const W = 2400;
  const H = 820;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // 1. Soft cream-to-lime vertical studio gradient across full 360 label
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, '#f8f9ee');
  bgGrad.addColorStop(0.56, '#f2f5e2');
  bgGrad.addColorStop(0.76, '#d9ebae');
  bgGrad.addColorStop(1, '#b7da6a');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle horizontal mist band / hills near lower third
  ctx.fillStyle = 'rgba(155, 204, 82, 0.34)';
  ctx.beginPath();
  ctx.moveTo(0, 620);
  for (let px = 0; px <= W; px += 120) {
    ctx.quadraticCurveTo(px + 60, 590 + Math.sin(px * 0.01) * 18, px + 120, 620);
  }
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  // Subtle airy cloud wisps
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  [260, 740, 1520, 2100].forEach((cx, i) => {
    ctx.beginPath();
    ctx.ellipse(cx, 110 + (i % 2) * 35, 95, 22, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 42, 100 + (i % 2) * 35, 65, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // =========================================================
  // FRONT PANEL (centered at x = 1200, spans ~700..1700)
  // =========================================================
  const FRONT_X = 1200;

  // Rajasthani Palace Silhouettes flanking left & right of front face
  drawPalaceSilhouette(ctx, 730, 645, 0.96, false);
  drawPalaceSilhouette(ctx, 1670, 645, 0.96, true);

  // Fresh mint leaves & limes framing the front label
  drawMintLeaf(ctx, 815, 118, 1.05, 0.45, false);
  drawMintLeaf(ctx, 765, 200, 0.82, -0.35, false);
  drawMintLeaf(ctx, 1595, 115, 0.85, -0.5, true);

  drawMintLeaf(ctx, 815, 590, 1.08, -0.2, false);
  drawMintLeaf(ctx, 760, 665, 0.92, -0.68, false);
  drawWholeLime(ctx, 1600, 585, 62, 76, 0.16);
  drawLimeWedge(ctx, 885, 692, 76, 0.18);
  drawLimeWedge(ctx, 1528, 690, 76, -0.2);

  // Mascot
  drawMrMojitoMascot(ctx, FRONT_X, 155);

  // "Mr. Mojito" wordmark
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 104px "Fraunces", Georgia, serif';
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#ffffff';
  ctx.strokeText('Mr. Mojito', FRONT_X, 286);
  ctx.fillStyle = '#1e5b27';
  ctx.fillText('Mr. Mojito', FRONT_X, 286);
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('®', FRONT_X + 258, 250);
  ctx.restore();

  // "Refreshing & Fizzy" (top)
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#3b2b24';
  ctx.fillText('Refreshing & Fizzy', FRONT_X, 355);

  // "JODHPURI MOJITO" stacked display
  ctx.font = '700 120px "Oswald", Impact, sans-serif';
  ctx.fillStyle = '#7d1d33';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.strokeText('JODHPURI', FRONT_X, 466);
  ctx.fillText('JODHPURI', FRONT_X, 466);

  ctx.strokeText('MOJITO', FRONT_X, 574);
  ctx.fillText('MOJITO', FRONT_X, 574);

  // "Refreshing & Fizzy" (bottom)
  ctx.font = '700 31px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#302a24';
  ctx.fillText('Refreshing & Fizzy', FRONT_X, 628);

  // "Virgin Mojito Flavour" dark green ribbon pill
  drawRoundedRect(ctx, FRONT_X - 188, 650, 376, 52, 26);
  ctx.fillStyle = '#1f5e27';
  ctx.fill();
  ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Virgin Mojito Flavour', FRONT_X, 686);

  // "160 ml"
  ctx.font = '700 36px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#1e301c';
  ctx.fillText('160 ml', FRONT_X, 756);
  ctx.restore();

  // "₹10 MRP" badge on upper-right edge of front face
  ctx.save();
  ctx.translate(1612, 212);
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.fillStyle = '#24662c';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = '700 42px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('₹10', 0, 8);
  ctx.font = '700 21px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('MRP', 0, 38);
  ctx.restore();

  // =========================================================
  // BACK-RIGHT PANEL (Ingredients, FSSAI, MFD/B.No, Barcode)
  // Centered around x = 2050 (spans ~1740..2360)
  // =========================================================
  drawMintLeaf(ctx, 1840, 85, 0.72, 0.5, false);
  drawLimeWedge(ctx, 1730, 680, 56, 0.25);

  ctx.save();
  const BACK_R_X = 1810;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1c2a1d';
  ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Ingredients:', BACK_R_X, 118);

  ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#273628';
  const ingLines = [
    'Carbonated Water, Sugar,',
    'Lime Juice Concentrate,',
    'Mint Extract, Citric Acid',
    '(330), Preservative (211).'
  ];
  ingLines.forEach((line, idx) => {
    ctx.fillText(line, BACK_R_X, 160 + idx * 34);
  });

  // FSSAI logo & Lic. No.
  drawFssaiLogo(ctx, BACK_R_X + 235, 342, 1.05);
  ctx.textAlign = 'center';
  ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#1e2c1f';
  ctx.fillText('14C Lics. No. 14708338337', BACK_R_X + 235, 405);

  // MFD & B.NO boxes
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  drawRoundedRect(ctx, BACK_R_X, 434, 470, 52, 8);
  ctx.fill();
  drawRoundedRect(ctx, BACK_R_X, 498, 470, 52, 8);
  ctx.fill();

  ctx.fillStyle = '#1d2b1e';
  ctx.font = '700 25px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('MFD.', BACK_R_X + 16, 469);
  ctx.fillText('B.NO.', BACK_R_X + 16, 533);
  ctx.font = '600 22px monospace';
  ctx.fillStyle = '#4c5c4d';
  ctx.fillText('02/12/2026', BACK_R_X + 145, 468);
  ctx.fillText('JM-160A', BACK_R_X + 145, 532);

  // Barcode
  drawBarcode(ctx, BACK_R_X, 574, 470, 158, '8  900099  220752');
  ctx.restore();

  // =========================================================
  // BACK-LEFT PANEL (Veg mark, Packed & Marketed By, Best Before)
  // Centered around x = 350 (spans ~60..660)
  // =========================================================
  drawWholeLime(ctx, 620, 595, 54, 66, -0.2);
  drawMintLeaf(ctx, 590, 130, 0.78, -0.4, true);

  ctx.save();
  const BACK_L_X = 92;

  // Green Vegetarian Mark
  ctx.strokeStyle = '#1b7a2a';
  ctx.lineWidth = 4;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(BACK_L_X, 86, 46, 46);
  ctx.strokeRect(BACK_L_X, 86, 46, 46);
  ctx.beginPath();
  ctx.arc(BACK_L_X + 23, 109, 13, 0, Math.PI * 2);
  ctx.fillStyle = '#1b7a2a';
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#1c2a1d';
  ctx.font = '600 25px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Packed & Marketed By:', BACK_L_X + 68, 104);
  ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#1e5b27';
  ctx.fillText('Mr. Mojito Beverages', BACK_L_X + 68, 138);

  ctx.font = '500 23px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#29382a';
  const infoLines = [
    'Plot 42, Marwar Industrial Estate,',
    'Jodhpur - 342003 (Rajasthan), India.',
    'Contains Added Mint & Lime Flavours.',
    'Store in a cool, dry & hygienic place.',
    'Best served chilled. Do not freeze.'
  ];
  infoLines.forEach((line, idx) => {
    ctx.fillText(line, BACK_L_X, 198 + idx * 33);
  });

  // Nutrition summary box
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  drawRoundedRect(ctx, BACK_L_X, 376, 455, 178, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30, 91, 39, 0.2)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#1e5b27';
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('NUTRITION FACTS (Per 100 ml approx.)', BACK_L_X + 18, 410);

  ctx.fillStyle = '#263527';
  ctx.font = '600 21px "Plus Jakarta Sans", sans-serif';
  const nutrRows = [
    ['Energy', '48 kcal'],
    ['Carbohydrates', '12.0 g'],
    ['Total Sugars', '11.5 g'],
    ['Protein / Fat', '0.0 g']
  ];
  nutrRows.forEach(([k, v], i) => {
    const ry = 446 + i * 28;
    ctx.textAlign = 'left';
    ctx.fillText(k, BACK_L_X + 18, ry);
    ctx.textAlign = 'right';
    ctx.fillText(v, BACK_L_X + 436, ry);
  });

  // Best Before 4 Months pill
  ctx.textAlign = 'center';
  drawRoundedRect(ctx, BACK_L_X, 586, 455, 58, 29);
  ctx.fillStyle = '#215f29';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 27px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Best Before 4 Months', BACK_L_X + 227, 624);

  ctx.fillStyle = '#2c3d2c';
  ctx.font = '600 21px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('CRUSH THE BOTTLE AFTER USE', BACK_L_X + 227, 686);
  ctx.restore();

  // Top & bottom subtle crisp trim lines on label
  ctx.fillStyle = 'rgba(30, 91, 39, 0.14)';
  ctx.fillRect(0, 0, W, 5);
  ctx.fillRect(0, H - 5, W, 5);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = 16;
  texture.needsUpdate = true;
  return texture;
}
