import {
  MORAL_TEXT,
  clamp,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  invLerp,
  lerp,
  smoothstep,
} from './types';

const VIEW_W = 1280;
const VIEW_H = 720;

interface CameraState {
  x: number;
  y: number;
  zoom: number;
  shakeX: number;
  shakeY: number;
}

// Cached paper grain pattern so we never re-generate noise pixels every frame
let grainPatternCache: CanvasPattern | null = null;

function getGrainPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (grainPatternCache) return grainPatternCache;
  const off = document.createElement('canvas');
  off.width = 160;
  off.height = 160;
  const octx = off.getContext('2d');
  if (!octx) return null;
  const img = octx.createImageData(160, 160);
  const d = img.data;
  // Deterministic soft storybook watercolor paper grain
  let seed = 1337;
  for (let i = 0; i < d.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const v = 110 + (seed % 46);
    d[i] = v;
    d[i + 1] = v - 4;
    d[i + 2] = v - 12;
    d[i + 3] = 16;
  }
  octx.putImageData(img, 0, 0);
  grainPatternCache = ctx.createPattern(off, 'repeat');
  return grainPatternCache;
}

function getCamera(t: number): CameraState {
  let x = -60;
  let y = 0;
  let zoom = 1;
  let shakeX = 0;
  let shakeY = 0;

  if (t < 2.6) {
    const p = easeInOutCubic(invLerp(0, 2.6, t));
    x = lerp(-125, -60, p);
    y = lerp(-145, 0, p);
    zoom = lerp(1.08, 1.0, p);
  } else if (t < 9.5) {
    const p = easeInOutCubic(invLerp(2.6, 9.5, t));
    x = lerp(-60, 8, p);
    y = 0;
    zoom = lerp(1.0, 1.06, p);
  } else if (t < 14.5) {
    const p = easeInOutCubic(invLerp(9.5, 14.5, t));
    x = lerp(8, 28, p);
    y = lerp(0, 8, p);
    zoom = lerp(1.06, 1.15, p);
  } else if (t < 18.5) {
    const p = easeInOutCubic(invLerp(14.5, 18.5, t));
    x = lerp(28, 165, p);
    y = lerp(8, 4, p);
    zoom = lerp(1.15, 1.08, p);
  } else if (t < 22.5) {
    const p = easeInOutCubic(invLerp(18.5, 22.5, t));
    x = lerp(165, 225, p);
    y = lerp(4, 14, p);
    zoom = lerp(1.08, 1.21, p);
  } else if (t < 28.5) {
    // Cinematic pull-back revealing the curved stepping-stone path around the boulder
    const p = easeInOutCubic(invLerp(22.5, 27.0, t));
    x = lerp(225, 138, p);
    y = lerp(14, -14, p);
    zoom = lerp(1.21, 0.89, p);
  } else if (t < 36.5) {
    const p = easeInOutCubic(invLerp(28.5, 34.0, t));
    x = lerp(138, 185, p);
    y = lerp(-14, -10, p);
    zoom = lerp(0.89, 1.04, p);
  } else {
    // Crane up gracefully into the sunlit forest canopy for the moral
    const p = easeInOutCubic(invLerp(36.5, 41.8, t));
    x = lerp(185, 165, p);
    y = lerp(-10, -225, p);
    zoom = lerp(1.04, 1.1, p);
  }

  // Gentle comical boulder-strain tremble
  if (t >= 19.6 && t <= 28.8) {
    const strainPulse = Math.max(0, Math.sin((t - 19.6) * 14));
    const amp = (t < 23.0 ? 2.8 : 1.4) * strainPulse;
    shakeX = Math.sin(t * 47) * amp;
    shakeY = Math.cos(t * 53) * amp * 0.7;
  } else if (t >= 29.5 && t <= 30.2) {
    const heaveFade = 1 - invLerp(29.5, 30.2, t);
    shakeX = Math.sin(t * 55) * 4.5 * heaveFade;
    shakeY = Math.cos(t * 61) * 3.2 * heaveFade;
  }

  return { x, y, zoom, shakeX, shakeY };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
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

function drawSkyAndSunbeams(ctx: CanvasRenderingContext2D, t: number, cam: CameraState): void {
  const skyGrad = ctx.createLinearGradient(0, -320, 0, VIEW_H);
  skyGrad.addColorStop(0, '#FCEAB8');
  skyGrad.addColorStop(0.45, '#F5D38E');
  skyGrad.addColorStop(1, '#DCE2B5');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Soft warm morning sun halo
  const sunX = 880 - cam.x * 0.08;
  const sunY = 120 - cam.y * 0.18;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 24, sunX, sunY, 420);
  sunGlow.addColorStop(0, 'rgba(255, 250, 224, 0.92)');
  sunGlow.addColorStop(0.35, 'rgba(255, 232, 165, 0.45)');
  sunGlow.addColorStop(1, 'rgba(255, 232, 165, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Volumetric diagonal forest sunbeams gently breathing
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const beamX = 240 + i * 270 - cam.x * 0.14;
    const sway = Math.sin(t * 0.6 + i * 1.4) * 14;
    const beamAlpha = 0.09 + 0.03 * Math.sin(t * 0.9 + i);
    const beamGrad = ctx.createLinearGradient(beamX, 0, beamX + 160, VIEW_H);
    beamGrad.addColorStop(0, `rgba(255, 247, 204, ${beamAlpha * 1.4})`);
    beamGrad.addColorStop(1, 'rgba(255, 247, 204, 0)');
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(beamX - 40 + sway, -40);
    ctx.lineTo(beamX + 65 + sway, -40);
    ctx.lineTo(beamX + 260 + sway, VIEW_H + 40);
    ctx.lineTo(beamX + 80 + sway, VIEW_H + 40);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawDistantForest(ctx: CanvasRenderingContext2D, t: number, cam: CameraState): void {
  // Layer 1: Misty far woodland hills
  ctx.save();
  const px1 = -cam.x * 0.18;
  const py1 = -cam.y * 0.22;
  ctx.translate(px1, py1);

  ctx.fillStyle = '#8FB094';
  ctx.beginPath();
  ctx.moveTo(-400, 720);
  for (let x = -400; x <= 1900; x += 140) {
    const h = 395 + Math.sin(x * 0.0055) * 42 + Math.cos(x * 0.012) * 18;
    ctx.lineTo(x, h);
  }
  ctx.lineTo(1900, 820);
  ctx.closePath();
  ctx.fill();

  // Distant pine silhouettes
  ctx.fillStyle = '#759B7E';
  for (let i = -3; i < 16; i++) {
    const tx = i * 115 + (i % 2) * 24;
    const baseY = 435 + Math.sin(i * 1.3) * 16;
    const treeH = 125 + (i % 3) * 28;
    ctx.beginPath();
    ctx.moveTo(tx, baseY - treeH);
    ctx.lineTo(tx - 46, baseY);
    ctx.lineTo(tx + 46, baseY);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Layer 2: Mid-distant soft olive forest & birch trunks
  ctx.save();
  const px2 = -cam.x * 0.42;
  const py2 = -cam.y * 0.45;
  ctx.translate(px2, py2);

  ctx.fillStyle = '#5B8666';
  ctx.beginPath();
  ctx.moveTo(-400, 760);
  for (let x = -400; x <= 2000; x += 120) {
    const h = 448 + Math.sin(x * 0.007 + 1.2) * 28;
    ctx.lineTo(x, h);
  }
  ctx.lineTo(2000, 840);
  ctx.closePath();
  ctx.fill();

  // Soft painterly birch & oak trunks in mid-distance
  const midTrees = [-140, 80, 290, 520, 760, 1020, 1260, 1510];
  midTrees.forEach((tx, idx) => {
    const isBirch = idx % 2 === 0;
    const w = isBirch ? 22 : 34;
    ctx.fillStyle = isBirch ? '#DDD2BE' : '#5E4B3E';
    ctx.fillRect(tx, 70, w, 430);

    if (isBirch) {
      ctx.fillStyle = '#8F8474';
      for (let b = 0; b < 6; b++) {
        ctx.fillRect(tx + 3, 140 + b * 55 + (idx % 3) * 8, w * 0.45, 3);
      }
    }

    // Swaying mid-ground foliage clusters
    const sway = Math.sin(t * 0.8 + idx) * 4;
    ctx.fillStyle = idx % 3 === 0 ? '#4B7B54' : '#3F6C4B';
    ctx.beginPath();
    ctx.arc(tx + w / 2 + sway, 120 + (idx % 2) * 28, 86, 0, Math.PI * 2);
    ctx.arc(tx - 38 + sway, 155 + (idx % 2) * 20, 62, 0, Math.PI * 2);
    ctx.arc(tx + w + 36 + sway, 148, 66, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
}

function drawWorldEnvironment(ctx: CanvasRenderingContext2D, t: number): void {
  // Lush sunlit meadow floor
  const meadowGrad = ctx.createLinearGradient(0, 445, 0, 760);
  meadowGrad.addColorStop(0, '#7CA25B');
  meadowGrad.addColorStop(0.45, '#5E8547');
  meadowGrad.addColorStop(1, '#3E5E33');
  ctx.fillStyle = meadowGrad;
  ctx.beginPath();
  ctx.moveTo(-400, 470);
  ctx.quadraticCurveTo(320, 442, 850, 456);
  ctx.quadraticCurveTo(1320, 466, 1750, 448);
  ctx.lineTo(1750, 860);
  ctx.lineTo(-400, 860);
  ctx.closePath();
  ctx.fill();

  // Warm main dirt trail along the forest floor
  ctx.fillStyle = '#D2B486';
  ctx.beginPath();
  ctx.moveTo(-360, 565);
  ctx.bezierCurveTo(60, 540, 390, 575, 650, 562);
  ctx.bezierCurveTo(840, 550, 1020, 558, 1480, 560);
  ctx.lineTo(1480, 618);
  ctx.bezierCurveTo(1000, 616, 820, 608, 640, 618);
  ctx.bezierCurveTo(360, 632, 40, 600, -360, 620);
  ctx.closePath();
  ctx.fill();

  // Curved secret stepping-stone side path looping gently BEHIND the boulder!
  ctx.save();
  ctx.fillStyle = '#DFC79C';
  ctx.beginPath();
  ctx.moveTo(570, 556);
  ctx.bezierCurveTo(640, 488, 790, 474, 945, 504);
  ctx.bezierCurveTo(1000, 514, 1045, 535, 1082, 554);
  ctx.lineTo(1042, 566);
  ctx.bezierCurveTo(995, 546, 945, 526, 895, 518);
  ctx.bezierCurveTo(780, 500, 675, 512, 622, 562);
  ctx.closePath();
  ctx.fill();

  // Neat stepping stones along the secret side path
  const stones = [
    { x: 645, y: 534, rx: 18, ry: 8 },
    { x: 705, y: 512, rx: 20, ry: 8 },
    { x: 775, y: 500, rx: 22, ry: 9 },
    { x: 848, y: 502, rx: 21, ry: 9 },
    { x: 916, y: 512, rx: 19, ry: 8 },
    { x: 980, y: 528, rx: 20, ry: 8 },
  ];
  stones.forEach((s) => {
    ctx.fillStyle = '#9EA296';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, s.rx, s.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6C7065';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  });
  ctx.restore();

  // Left-side mossy tree stump (where Wolf dramatically lands)
  drawMossyStump(ctx, 435, 562);

  // Sunny mossy overlook ledge on the far right (where Fox rests happily at the end)
  drawOverlookLedge(ctx, 1175, 456);

  // Midground large framing oak trunks & canopy arches
  drawStorybookTree(ctx, 40, 535, 58, '#6B4938', '#3F6F49', t, 0);
  drawStorybookTree(ctx, 1345, 530, 64, '#5E4132', '#3A6944', t, 2);

  // Tiny wild mushrooms & clover patches
  drawMushroom(ctx, 210, 598, 1.0);
  drawMushroom(ctx, 232, 606, 0.72);
  drawMushroom(ctx, 560, 622, 0.85);
  drawWildflowers(ctx, t);
}

function drawMossyStump(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.translate(x, y);
  // Shadow
  ctx.fillStyle = 'rgba(30, 44, 24, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 8, 52, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Trunk body
  ctx.fillStyle = '#7C563E';
  ctx.strokeStyle = '#3E2A1E';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-40, 6);
  ctx.quadraticCurveTo(-34, -22, -32, -46);
  ctx.lineTo(32, -46);
  ctx.quadraticCurveTo(35, -20, 44, 6);
  ctx.quadraticCurveTo(0, 14, -40, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Top wood ring
  ctx.fillStyle = '#CFA97E';
  ctx.beginPath();
  ctx.ellipse(0, -46, 32, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Moss tuft on edge
  ctx.fillStyle = '#6A964D';
  ctx.beginPath();
  ctx.ellipse(-22, -38, 12, 7, -0.2, 0, Math.PI * 2);
  ctx.ellipse(-10, -35, 9, 5, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawOverlookLedge(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.translate(x, y);
  // Earthy mound
  ctx.fillStyle = '#6B5B4A';
  ctx.strokeStyle = '#3E3328';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-115, 110);
  ctx.quadraticCurveTo(-95, 16, -64, 0);
  ctx.lineTo(130, -8);
  ctx.lineTo(160, 115);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lush moss cap
  ctx.fillStyle = '#739D52';
  ctx.beginPath();
  ctx.moveTo(-72, 6);
  ctx.quadraticCurveTo(20, -14, 134, -6);
  ctx.quadraticCurveTo(136, 18, 95, 22);
  ctx.quadraticCurveTo(15, 18, -68, 22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3E5A2B';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawStorybookTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  trunkW: number,
  barkColor: string,
  leafColor: string,
  t: number,
  phase: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = barkColor;
  ctx.strokeStyle = '#312118';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-trunkW * 0.72, 12);
  ctx.quadraticCurveTo(-trunkW * 0.48, -140, -trunkW * 0.42, -520);
  ctx.lineTo(trunkW * 0.42, -520);
  ctx.quadraticCurveTo(trunkW * 0.48, -140, trunkW * 0.75, 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Canopy leaves overhead
  const sway = Math.sin(t * 0.9 + phase) * 6;
  ctx.fillStyle = leafColor;
  ctx.beginPath();
  ctx.arc(sway, -470, 140, 0, Math.PI * 2);
  ctx.arc(-85 + sway, -430, 96, 0, Math.PI * 2);
  ctx.arc(92 + sway, -435, 104, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMushroom(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#F2E8D5';
  ctx.strokeStyle = '#4A3628';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(-4, -14, 8, 15, 3);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#D65A42';
  ctx.beginPath();
  ctx.arc(0, -14, 12, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFF7EA';
  ctx.beginPath();
  ctx.arc(-4, -19, 2.2, 0, Math.PI * 2);
  ctx.arc(4, -17, 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWildflowers(ctx: CanvasRenderingContext2D, t: number): void {
  const spots = [
    { x: 145, y: 525, c: '#F8D46B' },
    { x: 168, y: 534, c: '#FFF5DC' },
    { x: 515, y: 530, c: '#F8D46B' },
    { x: 675, y: 492, c: '#FFF5DC' },
    { x: 865, y: 482, c: '#F8D46B' },
    { x: 1120, y: 585, c: '#F8D46B' },
  ];
  spots.forEach((f, idx) => {
    const sway = Math.sin(t * 2.0 + idx) * 2.5;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.strokeStyle = '#3C6235';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.quadraticCurveTo(sway * 0.5, 4, sway, -2);
    ctx.stroke();

    ctx.fillStyle = f.c;
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(sway + Math.cos(a) * 4, -2 + Math.sin(a) * 4, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#E08E36';
    ctx.beginPath();
    ctx.arc(sway, -2, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

function drawGoldenBerryBush(ctx: CanvasRenderingContext2D, t: number): void {
  const bx = 1045;
  const by = 548;

  // How many golden berries remain on the bush? (6 originally, plucked during 26.5..28.2s)
  const pluckProgress = invLerp(26.5, 28.2, t);
  const remaining = Math.max(0, 6 - Math.floor(pluckProgress * 6.4));

  ctx.save();
  ctx.translate(bx, by);

  // Warm golden aura around the sunlit bush while berries remain
  if (remaining > 0) {
    const glowR = 95 + Math.sin(t * 2.8) * 6;
    const glow = ctx.createRadialGradient(0, -45, 10, 0, -45, glowR);
    glow.addColorStop(0, 'rgba(255, 224, 110, 0.52)');
    glow.addColorStop(1, 'rgba(255, 224, 110, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -45, glowR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(28, 42, 24, 0.24)';
  ctx.beginPath();
  ctx.ellipse(0, 6, 72, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Lush rounded bush silhouette
  const rustle = t >= 26.4 && t <= 28.5 ? Math.sin(t * 24) * 2.5 : Math.sin(t * 1.4) * 1.2;
  ctx.fillStyle = '#2F5D3E';
  ctx.strokeStyle = '#1D3B26';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(-36 + rustle, -32, 34, 0, Math.PI * 2);
  ctx.arc(36 + rustle, -30, 34, 0, Math.PI * 2);
  ctx.arc(0 + rustle, -56, 44, 0, Math.PI * 2);
  ctx.arc(-18 + rustle, -22, 32, 0, Math.PI * 2);
  ctx.arc(20 + rustle, -22, 32, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner lighter leaf highlights
  ctx.fillStyle = '#447A50';
  ctx.beginPath();
  ctx.arc(-10 + rustle, -56, 26, 0, Math.PI * 2);
  ctx.arc(22 + rustle, -40, 20, 0, Math.PI * 2);
  ctx.fill();

  // Golden berries!
  const berryPos = [
    { x: -24, y: -52 },
    { x: 6, y: -70 },
    { x: 28, y: -48 },
    { x: -12, y: -32 },
    { x: 14, y: -28 },
    { x: -34, y: -28 },
  ];
  for (let i = 0; i < remaining; i++) {
    const bp = berryPos[i];
    const pulse = 1 + 0.06 * Math.sin(t * 4 + i);
    ctx.save();
    ctx.translate(bp.x + rustle, bp.y);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#F7B928';
    ctx.strokeStyle = '#8C5310';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glossy highlight
    ctx.fillStyle = '#FFF5B8';
    ctx.beginPath();
    ctx.arc(-3, -3, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawGiantBoulder(ctx: CanvasRenderingContext2D, t: number): void {
  // Boulder starts at x=815, trembles during push, rolls aside to x=910 at 29.4..30.6s
  let bx = 815;
  let rot = 0;

  if (t >= 19.6 && t < 29.4) {
    const creep = invLerp(19.6, 29.4, t) * 14;
    const wobble = Math.sin(t * 16) * 1.4;
    bx = 815 + creep + wobble;
    rot = (creep / 80) * 0.2;
  } else if (t >= 29.4) {
    const rollP = easeOutCubic(invLerp(29.4, 30.8, t));
    bx = lerp(829, 922, rollP);
    rot = lerp(0.18, 1.35, rollP);
  }

  const by = 526;

  ctx.save();
  // Ground shadow
  ctx.fillStyle = 'rgba(28, 36, 22, 0.32)';
  ctx.beginPath();
  ctx.ellipse(bx, 588, 86, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(bx, by);
  ctx.rotate(rot);

  // Massive rounded granite boulder
  const rockGrad = ctx.createRadialGradient(-24, -28, 14, 0, 0, 94);
  rockGrad.addColorStop(0, '#ABA79C');
  rockGrad.addColorStop(0.6, '#848076');
  rockGrad.addColorStop(1, '#5D5A52');

  ctx.fillStyle = rockGrad;
  ctx.strokeStyle = '#3A3732';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-76, 18);
  ctx.bezierCurveTo(-84, -36, -48, -74, 4, -76);
  ctx.bezierCurveTo(60, -78, 86, -34, 80, 20);
  ctx.bezierCurveTo(72, 66, -68, 68, -76, 18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cracks & texture lines
  ctx.strokeStyle = 'rgba(52, 48, 43, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-26, -42);
  ctx.lineTo(-10, -24);
  ctx.lineTo(-22, -6);
  ctx.moveTo(28, 12);
  ctx.lineTo(44, 24);
  ctx.stroke();

  // Lush moss cap
  ctx.fillStyle = '#6A974C';
  ctx.strokeStyle = '#3C5B2A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-44, -52);
  ctx.quadraticCurveTo(4, -84, 52, -46);
  ctx.quadraticCurveTo(22, -38, -2, -46);
  ctx.quadraticCurveTo(-24, -40, -44, -52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawBasket(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  berryType: 'red' | 'golden',
  scale = 1,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Handle
  ctx.strokeStyle = '#7A4F2B';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -4, 14, Math.PI, 0);
  ctx.stroke();

  // Berries inside
  const fill = berryType === 'red' ? '#D84E43' : '#F7B928';
  const stroke = berryType === 'red' ? '#7C2620' : '#8C5310';
  [-7, 0, 7].forEach((bx, i) => {
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(bx, -5 - (i === 1 ? 3 : 0), 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Woven wicker basket body
  ctx.fillStyle = '#C99559';
  ctx.strokeStyle = '#6B4423';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-17, -4);
  ctx.lineTo(17, -4);
  ctx.lineTo(12, 11);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Rim
  ctx.fillStyle = '#D9AA6E';
  ctx.beginPath();
  ctx.roundRect(-18, -6, 36, 4.5, 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawCleverFox(ctx: CanvasRenderingContext2D, t: number): void {
  // Compute Fox world position & action state across timeline
  let x = 220;
  let y = 576;
  let facing = 1; // 1 = right, -1 = left
  let walkCycle = 0;
  let isWalking = false;
  let isSeated = false;
  let basketMode: 'carrying' | 'ground' | 'hidden' = 'carrying';
  let basketGolden = false;

  if (t < 6.4) {
    // Trots calmly into the glade
    const p = easeOutCubic(invLerp(0.8, 6.4, t));
    x = lerp(-40, 290, p);
    y = 576;
    isWalking = t >= 0.8 && t < 6.35;
    walkCycle = t * 7.2;
  } else if (t < 11.4) {
    // Stands calmly watching Wolf boast
    x = 290;
    y = 576;
    basketMode = t > 10.6 ? 'ground' : 'carrying';
  } else if (t < 18.8) {
    // Calmly thinks, gets idea, bows & points toward boulder
    x = 290;
    y = 576;
    basketMode = 'ground';
  } else if (t < 22.8) {
    // Picks basket up calmly & watches Wolf start pushing
    x = 290;
    y = 576;
    basketMode = t < 22.0 ? 'ground' : 'carrying';
  } else if (t < 26.6) {
    // Tiptoes smoothly along the curved stepping-stone path BEHIND the boulder!
    const p = easeInOutCubic(invLerp(22.8, 26.6, t));
    // Bezier-like curve from (290, 576) -> (780, 502) -> (985, 548)
    const u = 1 - p;
    x = u * u * 290 + 2 * u * p * 775 + p * p * 988;
    y = u * u * 576 + 2 * u * p * 492 + p * p * 552;
    isWalking = true;
    walkCycle = t * 9.5;
  } else if (t < 28.4) {
    // Plucking golden berries happily at the bush
    x = 988;
    y = 552;
    basketGolden = t > 27.1;
  } else if (t < 30.2) {
    // Trots up onto the sunny mossy overlook ledge!
    const p = easeInOutCubic(invLerp(28.4, 30.2, t));
    x = lerp(988, 1175, p);
    y = lerp(552, 456, p) - Math.sin(p * Math.PI) * 26;
    isWalking = true;
    walkCycle = t * 8.5;
    basketGolden = true;
  } else {
    // Sitting calmly on the sunlit ledge facing left toward the Wolf
    x = 1175;
    y = 456;
    facing = -1;
    isSeated = true;
    basketMode = 'ground';
    basketGolden = true;
  }

  // Draw ground basket if set down nearby
  if (basketMode === 'ground') {
    const bx = isSeated ? x - 44 : x + 30;
    const by = isSeated ? y - 6 : y - 6;
    drawBasket(ctx, bx, by, basketGolden ? 'golden' : 'red', 1);
  }

  ctx.save();
  // Ground shadow
  ctx.fillStyle = 'rgba(26, 38, 20, 0.25)';
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 34, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  const bob = isWalking ? Math.abs(Math.sin(walkCycle)) * 5 : Math.sin(t * 2.4) * 1.4;
  ctx.translate(x, y - bob);
  ctx.scale(facing, 1);

  // Polite bow tilt during 14.8..16.4s
  const bowFactor =
    t >= 14.8 && t <= 16.4 ? Math.sin(invLerp(14.8, 16.4, t) * Math.PI) : 0;

  // Fluffy swishing tail
  const tailSway = Math.sin(t * 3.6) * 0.16;
  ctx.save();
  ctx.translate(-22, isSeated ? -20 : -30);
  ctx.rotate(-0.45 + tailSway);
  ctx.fillStyle = '#D9682B';
  ctx.strokeStyle = '#3B2516';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-34, -18, -56, -8, -54, 14);
  ctx.bezierCurveTo(-48, 28, -20, 22, 0, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cream tail tip
  ctx.fillStyle = '#FAF1E0';
  ctx.beginPath();
  ctx.ellipse(-44, 6, 12, 10, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Legs
  const stride = isWalking ? Math.sin(walkCycle) * 10 : 0;
  ctx.strokeStyle = '#3B2516';
  ctx.lineWidth = 2.2;
  if (!isSeated) {
    // Back leg
    ctx.fillStyle = '#3A2922';
    ctx.beginPath();
    ctx.roundRect(-14 - stride * 0.7, -22, 9, 24, 4);
    ctx.fill();
    ctx.stroke();
    // Front leg
    ctx.beginPath();
    ctx.roundRect(7 + stride * 0.7, -22, 9, 24, 4);
    ctx.fill();
    ctx.stroke();
  } else {
    // Relaxed seated paws tucked nicely
    ctx.fillStyle = '#3A2922';
    ctx.beginPath();
    ctx.ellipse(-12, -4, 12, 6, 0.1, 0, Math.PI * 2);
    ctx.ellipse(10, -4, 12, 6, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Torso (rotates softly for bow)
  ctx.save();
  ctx.translate(0, isSeated ? -20 : -34);
  ctx.rotate(bowFactor * 0.24);

  ctx.fillStyle = '#D9682B';
  ctx.strokeStyle = '#3B2516';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, 0, 23, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cream chest bib
  ctx.fillStyle = '#FAF1E0';
  ctx.beginPath();
  ctx.ellipse(7, 2, 13, 20, -0.1, 0, Math.PI * 2);
  ctx.fill();

  // Cozy sage-green neckerchief
  ctx.fillStyle = '#5D8768';
  ctx.strokeStyle = '#2B4431';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-14, -18);
  ctx.quadraticCurveTo(2, -10, 16, -18);
  ctx.lineTo(14, -10);
  ctx.quadraticCurveTo(2, -3, -12, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Expressive Fox Arm & Gesture
  const isThinking = t >= 11.4 && t < 14.5;
  const isPointing = t >= 14.8 && t < 17.5;
  const isTossing = t >= 33.4 && t < 34.6;
  const isWaving = t >= 34.6;

  ctx.save();
  ctx.translate(12, -8);
  let armAngle = 0.2;
  if (isThinking) armAngle = -1.15;
  else if (isPointing) armAngle = -0.35 + Math.sin(t * 5) * 0.08;
  else if (isTossing) armAngle = lerp(-0.3, -1.6, invLerp(33.4, 34.0, t));
  else if (isWaving) armAngle = -1.45 + Math.sin(t * 7.5) * 0.3;
  else if (basketMode === 'carrying') armAngle = 0.32;

  ctx.rotate(armAngle);
  ctx.fillStyle = '#D9682B';
  ctx.strokeStyle = '#3B2516';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-4, 0, 9, 22, 4.5);
  ctx.fill();
  ctx.stroke();

  // Little dark paw
  ctx.fillStyle = '#3A2922';
  ctx.beginPath();
  ctx.arc(0.5, 22, 5, 0, Math.PI * 2);
  ctx.fill();

  // Carried basket hangs gently from paw
  if (basketMode === 'carrying') {
    ctx.save();
    ctx.translate(4, 24);
    ctx.rotate(-armAngle);
    drawBasket(ctx, 0, 4, basketGolden ? 'golden' : 'red', 0.88);
    ctx.restore();
  }
  ctx.restore();

  // Head
  ctx.save();
  const headTilt = isThinking ? -0.14 : bowFactor * 0.15;
  ctx.translate(2, -32);
  ctx.rotate(headTilt);

  // Ears
  const earTwitch = t >= 12.0 && t <= 14.8 ? Math.sin(t * 14) * 0.1 : 0;
  [
    { ex: -13, rot: -0.25 + earTwitch },
    { ex: 11, rot: 0.22 - earTwitch * 0.5 },
  ].forEach((e) => {
    ctx.save();
    ctx.translate(e.ex, -16);
    ctx.rotate(e.rot);
    ctx.fillStyle = '#D9682B';
    ctx.strokeStyle = '#3B2516';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-8, 6);
    ctx.lineTo(0, -18);
    ctx.lineTo(8, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner cream ear
    ctx.fillStyle = '#FAF1E0';
    ctx.beginPath();
    ctx.moveTo(-4, 4);
    ctx.lineTo(0, -10);
    ctx.lineTo(4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });

  // Main head shape
  ctx.fillStyle = '#D9682B';
  ctx.strokeStyle = '#3B2516';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, 0, 24, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Snout + cheek ruff
  ctx.fillStyle = '#FAF1E0';
  ctx.beginPath();
  ctx.moveTo(-18, 4);
  ctx.quadraticCurveTo(0, -4, 27, 4);
  ctx.quadraticCurveTo(14, 19, -8, 17);
  ctx.quadraticCurveTo(-20, 14, -18, 4);
  ctx.closePath();
  ctx.fill();

  // Cute nose
  ctx.fillStyle = '#2B1D14';
  ctx.beginPath();
  ctx.ellipse(25, 3, 4.2, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rosy cheek blush
  ctx.fillStyle = 'rgba(232, 110, 88, 0.38)';
  ctx.beginPath();
  ctx.ellipse(-2, 7, 5, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes (blinking smoothly every few seconds)
  const blink = Math.sin(t * 1.9) > 0.96;
  ctx.fillStyle = '#2B1D14';
  if (blink || isWaving) {
    // Happy crescent or blink
    ctx.strokeStyle = '#2B1D14';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(8, -4, 4.5, Math.PI, 0);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(8, -4, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(9.2, -5.2, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gentle knowing smile
  ctx.strokeStyle = '#3B2516';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(14, 7, 6, 0.1, 1.1);
  ctx.stroke();

  // Warm golden "clever idea" sparkle cue above Fox's ear (14.3s - 15.6s)
  if (t >= 14.3 && t <= 15.7) {
    const sp = smoothstep(14.3, 14.6, t) * (1 - smoothstep(15.3, 15.7, t));
    drawSparkleStar(ctx, 0, -44, 14 * sp, '#FFD75E', t * 5);
  }

  ctx.restore(); // head
  ctx.restore(); // torso
  ctx.restore(); // fox root
}

function drawBoastfulWolf(ctx: CanvasRenderingContext2D, t: number): void {
  let x = 435;
  let y = 520;
  let facing = -1; // -1 = faces left toward Fox, 1 = faces right toward boulder
  let pose:
    | 'hidden'
    | 'leap'
    | 'boast'
    | 'flex'
    | 'greedy'
    | 'march'
    | 'push'
    | 'heave'
    | 'victory'
    | 'shock'
    | 'sheepish' = 'hidden';

  if (t < 5.0) {
    return;
  } else if (t < 6.0) {
    // Dramatic leap onto mossy stump!
    pose = 'leap';
    const p = invLerp(5.0, 5.8, t);
    x = lerp(520, 435, clamp(p, 0, 1));
    y = lerp(310, 514, easeInOutCubic(clamp(p, 0, 1))) - Math.sin(clamp(p, 0, 1) * Math.PI) * 60;
    facing = -1;
  } else if (t < 7.4) {
    pose = 'boast';
    x = 435;
    y = 514;
    facing = -1;
  } else if (t < 10.2) {
    // Hops down in front of Fox and flexes muscles proudly
    pose = 'flex';
    const hopP = easeOutCubic(invLerp(7.4, 8.0, t));
    x = lerp(435, 388, hopP);
    y = lerp(514, 578, hopP) - Math.sin(hopP * Math.PI) * 28;
    facing = -1;
  } else if (t < 16.3) {
    // Listens smugly, then turns right to look at the golden berries
    pose = 'boast';
    x = 388;
    y = 578;
    facing = t > 13.6 ? 1 : -1;
  } else if (t < 17.6) {
    // Eyes sparkle with greed, waves Fox off dismissively
    pose = 'greedy';
    x = 388;
    y = 578;
    facing = 1;
  } else if (t < 19.6) {
    // Marches pompously toward the giant boulder
    pose = 'march';
    const p = easeInOutCubic(invLerp(17.6, 19.6, t));
    x = lerp(388, 718, p);
    y = 578;
    facing = 1;
  } else if (t < 29.4) {
    // Straining with comical effort against the boulder!
    pose = 'push';
    const creep = invLerp(19.6, 29.4, t) * 14;
    x = 718 + creep;
    y = 578;
    facing = 1;
  } else if (t < 30.8) {
    // Final heroic heave!
    pose = 'heave';
    const p = easeOutCubic(invLerp(29.4, 30.8, t));
    x = lerp(732, 792, p);
    y = 578;
    facing = 1;
  } else if (t < 31.6) {
    // Strikes a triumphant double-bicep victory pose (eyes shut!)
    pose = 'victory';
    x = 792;
    y = 578;
    facing = 1;
  } else if (t < 34.4) {
    // Jaw drops, ears flop down in comical disbelief!
    pose = 'shock';
    x = 792;
    y = 578;
    facing = 1;
  } else {
    // Catches the kind berry and scratches his head sheepishly
    pose = 'sheepish';
    x = 792;
    y = 578;
    facing = 1;
  }

  ctx.save();
  // Dust puffs on landing (5.8..6.5s) and boulder heave (29.5..30.5s)
  if (t >= 5.75 && t <= 6.5) {
    const dp = invLerp(5.75, 6.5, t);
    ctx.fillStyle = `rgba(235, 224, 198, ${(1 - dp) * 0.7})`;
    ctx.beginPath();
    ctx.arc(x - 26 - dp * 22, 520 - dp * 12, 10 + dp * 10, 0, Math.PI * 2);
    ctx.arc(x + 26 + dp * 22, 520 - dp * 10, 9 + dp * 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(24, 34, 20, 0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 46, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  const marchBob = pose === 'march' ? Math.abs(Math.sin(t * 9)) * 7 : 0;
  const strainQuiver = pose === 'push' ? Math.sin(t * 36) * 2.2 : 0;
  ctx.translate(x + strainQuiver, y - marchBob);
  ctx.scale(facing, 1);

  // Body lean forward when pushing boulder
  const bodyLean = pose === 'push' ? 0.42 : pose === 'heave' ? 0.52 : 0;

  // Bushy wolf tail
  ctx.save();
  ctx.translate(-30, -38);
  const tailDroop = pose === 'shock' || pose === 'sheepish' ? 0.55 : -0.25 + Math.sin(t * 3) * 0.1;
  ctx.rotate(tailDroop);
  ctx.fillStyle = '#4B5969';
  ctx.strokeStyle = '#232B35';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-42, -16, -64, 4, -52, 22);
  ctx.bezierCurveTo(-36, 32, -12, 18, 0, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Legs
  const stride = pose === 'march' ? Math.sin(t * 9) * 14 : 0;
  const kneeTremble = pose === 'push' ? Math.sin(t * 32) * 2 : 0;
  ctx.fillStyle = '#465463';
  ctx.strokeStyle = '#232B35';
  ctx.lineWidth = 2.5;
  if (pose === 'push' || pose === 'heave') {
    // Braced wide stance pushing boulder
    ctx.beginPath();
    ctx.roundRect(-34 + kneeTremble, -34, 14, 36, 6);
    ctx.roundRect(6 - kneeTremble, -30, 14, 32, 6);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.roundRect(-20 - stride * 0.7, -34, 13, 36, 6);
    ctx.roundRect(8 + stride * 0.7, -34, 13, 36, 6);
    ctx.fill();
    ctx.stroke();
  }

  // Broad torso
  ctx.save();
  ctx.translate(0, -54);
  ctx.rotate(bodyLean);

  // Puff chest bigger during boast/flex/victory!
  const chestScale = pose === 'flex' || pose === 'victory' || pose === 'boast' ? 1.1 : 1.0;
  ctx.save();
  ctx.scale(chestScale, 1);
  ctx.fillStyle = '#5B6B7D';
  ctx.strokeStyle = '#232B35';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pale silver belly
  ctx.fillStyle = '#DCE2E8';
  ctx.beginPath();
  ctx.ellipse(10, 4, 18, 30, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Wolf Head
  ctx.save();
  const headDrop = pose === 'shock' ? 0.08 : pose === 'sheepish' ? 0.14 : -0.05;
  ctx.translate(8, -50);
  ctx.rotate(headDrop);

  // Ears (flop straight down on shock!)
  const flopAngle = pose === 'shock' ? 1.35 : pose === 'sheepish' ? 0.75 : 0;
  [
    { ex: -16, baseRot: -0.22 - flopAngle },
    { ex: 14, baseRot: 0.2 + flopAngle * 0.7 },
  ].forEach((e) => {
    ctx.save();
    ctx.translate(e.ex, -22);
    ctx.rotate(e.baseRot);
    ctx.fillStyle = '#4B5969';
    ctx.strokeStyle = '#232B35';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-10, 8);
    ctx.lineTo(0, -24);
    ctx.lineTo(10, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });

  // Head silhouette
  ctx.fillStyle = '#5B6B7D';
  ctx.strokeStyle = '#232B35';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(0, 0, 29, 25, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Snout
  ctx.fillStyle = '#DCE2E8';
  ctx.strokeStyle = '#232B35';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(8, -5, 32, 22, 10);
  ctx.fill();
  ctx.stroke();

  // Comical jaw-drop mouth on shock!
  if (pose === 'shock') {
    ctx.fillStyle = '#2B1D24';
    ctx.beginPath();
    ctx.ellipse(22, 18, 10, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (pose === 'push' || pose === 'heave') {
    // Gritted teeth strain
    ctx.fillStyle = '#FFFDF8';
    ctx.strokeStyle = '#232B35';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(14, 7, 16, 7, 3);
    ctx.fill();
    ctx.stroke();
  } else if (pose === 'sheepish') {
    // Gentle sheepish smile
    ctx.strokeStyle = '#232B35';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(20, 8, 7, 0.2, 1.3);
    ctx.stroke();
  } else {
    // Smug grin
    ctx.strokeStyle = '#232B35';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(18, 5, 10, 0.15, 1.25);
    ctx.stroke();
  }

  // Big black nose
  ctx.fillStyle = '#1E242B';
  ctx.beginPath();
  ctx.ellipse(37, -1, 6, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rosy effort cheeks when pushing
  if (pose === 'push' || pose === 'heave') {
    ctx.fillStyle = 'rgba(224, 92, 82, 0.55)';
    ctx.beginPath();
    ctx.ellipse(6, 8, 9, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Eyes & Expressive Eyebrows
  if (pose === 'push' || pose === 'heave' || pose === 'victory') {
    // Tightly squeezed shut > < eyes
    ctx.strokeStyle = '#1E242B';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(4, -10);
    ctx.lineTo(13, -5);
    ctx.lineTo(4, 0);
    ctx.stroke();
  } else if (pose === 'shock') {
    // Giant wide surprised eyes
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#1E242B';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(10, -7, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1E242B';
    ctx.beginPath();
    ctx.arc(12, -7, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (pose === 'greedy') {
    // Sparkling golden stars in eyes!
    drawSparkleStar(ctx, 10, -7, 9, '#FFD54F', t * 6);
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#1E242B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(10, -7, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1E242B';
    ctx.beginPath();
    ctx.arc(11.5, -7, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Thick proud eyebrow
    ctx.strokeStyle = '#232B35';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    if (pose === 'sheepish') {
      ctx.moveTo(3, -15);
      ctx.lineTo(16, -18);
    } else {
      ctx.moveTo(3, -17);
      ctx.lineTo(16, -13);
    }
    ctx.stroke();
  }

  // Cartoon sweat droplets while straining!
  if (pose === 'push') {
    for (let s = 0; s < 2; s++) {
      const sp = ((t * 1.9 + s * 0.5) % 1);
      const sx = -14 - s * 10 - sp * 14;
      const sy = -18 - Math.sin(sp * Math.PI) * 16 + sp * 12;
      ctx.fillStyle = `rgba(173, 224, 248, ${(1 - sp) * 0.9})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore(); // head

  // Arms (flexing, pushing, or scratching head sheepishly!)
  ctx.fillStyle = '#5B6B7D';
  ctx.strokeStyle = '#232B35';
  ctx.lineWidth = 2.6;

  if (pose === 'flex' || pose === 'victory') {
    // Double bicep flex!
    const bounce = Math.sin(t * 7) * 0.08;
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * 24, -14);
      ctx.rotate(side * (-1.3 + bounce));
      ctx.beginPath();
      ctx.roundRect(-6, -8, 28, 15, 7);
      ctx.fill();
      ctx.stroke();
      // Forearm curled up
      ctx.translate(22, 0);
      ctx.rotate(side * -1.4);
      ctx.beginPath();
      ctx.roundRect(-6, -6, 22, 13, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
  } else if (pose === 'push' || pose === 'heave') {
    // Both heavy arms braced straight against the boulder
    ctx.save();
    ctx.translate(18, -12);
    ctx.rotate(-0.22);
    ctx.beginPath();
    ctx.roundRect(0, -7, 40, 15, 7);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (pose === 'sheepish') {
    // One paw scratching back of head, other holding caught golden berry!
    ctx.save();
    ctx.translate(-14, -18);
    ctx.rotate(-2.3 + Math.sin(t * 7) * 0.12);
    ctx.beginPath();
    ctx.roundRect(-5, -6, 30, 13, 6);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(18, -2);
    ctx.rotate(0.2);
    ctx.beginPath();
    ctx.roundRect(0, -6, 28, 12, 6);
    ctx.fill();
    ctx.stroke();
    if (t >= 34.5) {
      // Gifted golden berry resting in his outstretched paw!
      ctx.fillStyle = '#F7B928';
      ctx.strokeStyle = '#8C5310';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(31, -4, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  } else {
    // Confident crossed / swinging arm
    const swing = pose === 'march' ? Math.sin(t * 9) * 0.4 : 0.15;
    ctx.save();
    ctx.translate(10, -8);
    ctx.rotate(swing);
    ctx.beginPath();
    ctx.roundRect(-6, 0, 13, 30, 6);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore(); // torso
  ctx.restore(); // wolf root
}

function drawTossedGoldenBerry(ctx: CanvasRenderingContext2D, t: number): void {
  if (t < 33.6 || t > 34.55) return;
  const p = invLerp(33.6, 34.55, t);
  const bx = lerp(1150, 845, p);
  const by = lerp(420, 520, p) - Math.sin(p * Math.PI) * 145;

  ctx.save();
  ctx.translate(bx, by);
  ctx.fillStyle = '#F7B928';
  ctx.strokeStyle = '#8C5310';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFF5B8';
  ctx.beginPath();
  ctx.arc(-2.5, -2.5, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSparkleStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  rot: number,
): void {
  if (size <= 0.5) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.lineTo(Math.cos(a) * size, Math.sin(a) * size);
    ctx.lineTo(Math.cos(a + Math.PI / 4) * (size * 0.28), Math.sin(a + Math.PI / 4) * (size * 0.28));
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawForegroundDetails(ctx: CanvasRenderingContext2D, t: number, cam: CameraState): void {
  // Floating golden pollen motes & playful butterflies in world space
  for (let i = 0; i < 22; i++) {
    const mx = ((i * 157 + t * 18) % 1650) - 200;
    const my = 150 + ((i * 89) % 410) + Math.sin(t * 1.4 + i) * 18;
    const alpha = 0.35 + 0.35 * Math.sin(t * 2.2 + i * 1.7);
    ctx.fillStyle = `rgba(255, 238, 168, ${alpha})`;
    ctx.beginPath();
    ctx.arc(mx, my, 2.2 + (i % 3) * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cheerful fluttery butterfly near the berry bush / wolf at the finale
  const bfx = 920 + Math.sin(t * 1.1) * 140;
  const bfy = 415 + Math.cos(t * 1.8) * 35;
  const wingFlap = Math.abs(Math.sin(t * 12));
  ctx.save();
  ctx.translate(bfx, bfy);
  ctx.fillStyle = '#F7C95B';
  ctx.strokeStyle = '#6A471A';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(-4 * wingFlap, -2, 6 * Math.max(0.25, wingFlap), 4.5, -0.4, 0, Math.PI * 2);
  ctx.ellipse(4 * wingFlap, -2, 6 * Math.max(0.25, wingFlap), 4.5, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Parallax foreground ferns & canopy framing silhouettes
  ctx.save();
  const px = -cam.x * 1.22;
  const py = -cam.y * 1.1;
  ctx.translate(px, py);

  const ferns = [-120, 120, 560, 1140, 1460];
  ferns.forEach((fx, i) => {
    const sway = Math.sin(t * 1.3 + i) * 6;
    ctx.fillStyle = '#25442A';
    for (let f = -2; f <= 2; f++) {
      ctx.beginPath();
      ctx.ellipse(fx + f * 22 + sway, 705 - Math.abs(f) * 8, 16, 48, f * 0.32, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Overhead canopy boughs revealed especially when camera cranes up at the end
  ctx.fillStyle = '#2C4E32';
  for (let i = -2; i < 10; i++) {
    const cx = i * 210 + Math.sin(t * 0.6 + i) * 5;
    ctx.beginPath();
    ctx.arc(cx, -120, 120, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTitleAndMoralOverlays(ctx: CanvasRenderingContext2D, t: number): void {
  // Subtle warm cinema vignette
  const vig = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.36, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.68);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(18, 22, 16, 0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Opening title veil (0.0s .. 2.7s)
  if (t < 2.8) {
    const fadeOut = 1 - smoothstep(1.9, 2.8, t);
    ctx.save();
    ctx.globalAlpha = fadeOut;
    ctx.fillStyle = 'rgba(20, 26, 20, 0.38)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#FBF5E6';
    ctx.font = '600 54px Fraunces, Georgia, serif';
    ctx.fillText('The Clever Fox & The Wolf', VIEW_W / 2, VIEW_H / 2 - 8);

    ctx.fillStyle = 'rgba(247, 226, 174, 0.92)';
    ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('A Woodland Fable', VIEW_W / 2, VIEW_H / 2 + 34);
    ctx.restore();
  }

  // Closing Readable On-Screen Moral Card (37.2s .. 44.0s)
  if (t >= 37.2) {
    const fadeIn = easeOutBack(clamp(invLerp(37.2, 38.6, t), 0, 1));
    const alpha = smoothstep(37.2, 38.4, t);

    ctx.save();
    ctx.globalAlpha = alpha;

    // Measured dark scrim over sunlit canopy for crisp >7:1 contrast
    ctx.fillStyle = 'rgba(14, 20, 16, 0.56)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    const cardW = 860;
    const cardH = 264;
    const cardX = (VIEW_W - cardW) / 2;
    const cardY = (VIEW_H - cardH) / 2;

    ctx.translate(VIEW_W / 2, VIEW_H / 2);
    ctx.scale(lerp(0.95, 1, fadeIn), lerp(0.95, 1, fadeIn));
    ctx.translate(-VIEW_W / 2, -VIEW_H / 2);

    // Warm storybook parchment-slate card
    ctx.fillStyle = 'rgba(22, 29, 24, 0.9)';
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 20);
    ctx.fill();

    ctx.strokeStyle = 'rgba(245, 205, 118, 0.45)';
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, cardX + 10, cardY + 10, cardW - 20, cardH - 20, 14);
    ctx.stroke();

    ctx.textAlign = 'center';

    // Kicker
    ctx.fillStyle = '#F2C96B';
    ctx.font = '600 15px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Moral of the Fable', VIEW_W / 2, cardY + 56);

    // Readable moral sentence (wrapped cleanly on 2 balanced lines)
    ctx.fillStyle = '#FCF7EA';
    ctx.font = '600 40px Fraunces, Georgia, serif';
    ctx.fillText('“Cleverness is stronger than', VIEW_W / 2, cardY + 124);
    ctx.fillText('greed and strength.”', VIEW_W / 2, cardY + 178);

    // Subtle decorative divider dot + Finis
    ctx.fillStyle = 'rgba(242, 201, 107, 0.7)';
    ctx.fillRect(VIEW_W / 2 - 36, cardY + 204, 72, 1.5);

    ctx.fillStyle = 'rgba(242, 234, 216, 0.78)';
    ctx.font = '500 14px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('The End', VIEW_W / 2, cardY + 232);

    ctx.restore();
  }

  // Subtle paper grain texture overlay for warm picture-book feel
  const grain = getGrainPattern(ctx);
  if (grain) {
    ctx.save();
    ctx.fillStyle = grain;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.restore();
  }
}

export function renderFableFrame(ctx: CanvasRenderingContext2D, t: number): void {
  const cam = getCamera(t);

  ctx.save();
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);

  // 1. Sky & drifting sunbeams
  drawSkyAndSunbeams(ctx, t, cam);

  // 2. Parallax woodland ridges & distant birch/oak trunks
  drawDistantForest(ctx, t, cam);

  // 3. Main camera world transform
  ctx.save();
  ctx.translate(VIEW_W / 2 + cam.shakeX, VIEW_H / 2 + cam.shakeY);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-VIEW_W / 2 - cam.x, -VIEW_H / 2 - cam.y);

  drawWorldEnvironment(ctx, t);
  drawGoldenBerryBush(ctx, t);

  // Depth-sort Fox behind the giant boulder while walking the curved side path (23.0s..26.5s)
  const foxBehindBoulder = t >= 23.0 && t <= 26.5;
  if (foxBehindBoulder) {
    drawCleverFox(ctx, t);
    drawGiantBoulder(ctx, t);
    drawBoastfulWolf(ctx, t);
  } else {
    drawGiantBoulder(ctx, t);
    drawBoastfulWolf(ctx, t);
    drawCleverFox(ctx, t);
  }

  drawTossedGoldenBerry(ctx, t);
  ctx.restore();

  // 4. Foreground parallax ferns, butterflies, pollen motes & canopy boughs
  drawForegroundDetails(ctx, t, cam);

  // 5. Storybook vignette, paper grain, opening title & readable closing moral card
  drawTitleAndMoralOverlays(ctx, t);

  ctx.restore();
}

export { MORAL_TEXT };
