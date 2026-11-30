import { STORY_MORAL, STORY_PANELS, STORY_TITLE, StoryPanel } from '../data/storybook';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawRoundedBox(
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

function drawPanel(
  ctx: CanvasRenderingContext2D,
  panel: StoryPanel,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  cardW: number,
  cardH: number,
  imgH: number,
  showBubbles: boolean,
): void {
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#D5DFCE';
  ctx.lineWidth = 2;
  drawRoundedBox(ctx, x, y, cardW, cardH, 16);
  ctx.fill();
  ctx.stroke();

  const imgPad = 14;
  const iw = cardW - imgPad * 2;
  const ih = imgH - imgPad;
  const ix = x + imgPad;
  const iy = y + imgPad;

  ctx.save();
  drawRoundedBox(ctx, ix, iy, iw, ih, 10);
  ctx.clip();

  if (img) {
    // Cover-crop cleanly to preserve aspect ratio without stretching
    const scale = Math.max(iw / img.width, ih / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, ix + (iw - dw) / 2, iy + (ih - dh) / 2, dw, dh);
  } else {
    ctx.fillStyle = '#E6EFE0';
    ctx.fillRect(ix, iy, iw, ih);
  }

  if (showBubbles && panel.speechBubble) {
    ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
    const lines = wrapLines(ctx, panel.speechBubble.text, iw * 0.62);
    const boxW = Math.min(
      iw * 0.72,
      Math.max(...lines.map((l) => ctx.measureText(l).width)) + 28,
    );
    const boxH = lines.length * 22 + 22;
    const bx =
      panel.speechBubble.position === 'top-right' ? ix + iw - boxW - 14 : ix + 14;
    const by = iy + 14;

    ctx.fillStyle = 'rgba(255, 253, 248, 0.94)';
    ctx.strokeStyle = '#2B422E';
    ctx.lineWidth = 2;
    drawRoundedBox(ctx, bx, by, boxW, boxH, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#1B2E1E';
    lines.forEach((line, li) => {
      ctx.fillText(line, bx + 14, by + 26 + li * 22);
    });
  }
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#245830';
  ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`Panel ${panel.id}`, x + 18, y + imgH + 28);

  ctx.fillStyle = '#242F25';
  ctx.font = '500 17px "Plus Jakarta Sans", sans-serif';
  const capLines = wrapLines(ctx, panel.caption, cardW - 36);
  capLines.slice(0, 3).forEach((line, li) => {
    ctx.fillText(line, x + 18, y + imgH + 56 + li * 23);
  });
}

export async function exportSixPanelStorybookPng(showBubbles: boolean): Promise<void> {
  const pageW = 1920;
  const pageH = 1580;
  const canvas = document.createElement('canvas');
  canvas.width = pageW;
  canvas.height = pageH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  ctx.fillStyle = '#F7F8F3';
  ctx.fillRect(0, 0, pageW, pageH);

  ctx.strokeStyle = '#C9D6C1';
  ctx.lineWidth = 3;
  drawRoundedBox(ctx, 28, 28, pageW - 56, pageH - 56, 20);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#1E4627';
  ctx.font = '700 54px Fraunces, Georgia, serif';
  ctx.fillText(STORY_TITLE, pageW / 2, 108);

  ctx.fillStyle = '#4A634D';
  ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('A Children’s Woodland Storybook', pageW / 2, 144);

  const loaded = await Promise.all(
    STORY_PANELS.map(async (panel) => {
      try {
        return await loadImage(panel.imageSrc);
      } catch {
        return null;
      }
    }),
  );

  const marginX = 72;
  const gapX = 36;
  const gapY = 38;
  const startY = 186;

  // Row 1: Panels 1-3 (3 across, exact 3:2 aspect)
  const row1W = (pageW - marginX * 2 - gapX * 2) / 3;
  const row1ImgH = Math.round(row1W * (2 / 3));
  const row1H = row1ImgH + 132;
  for (let i = 0; i < 3; i++) {
    const x = marginX + i * (row1W + gapX);
    drawPanel(ctx, STORY_PANELS[i], loaded[i], x, startY, row1W, row1H, row1ImgH, showBubbles);
  }

  // Row 2: Panels 4-5 (2 balanced wider panels, exact 3:2 aspect)
  const row2Y = startY + row1H + gapY;
  const row2W = (pageW - marginX * 2 - gapX) / 2;
  const row2ImgH = Math.round(row2W * (2 / 3));
  const row2H = row2ImgH + 132;
  for (let i = 3; i < STORY_PANELS.length; i++) {
    const col = i - 3;
    const x = marginX + col * (row2W + gapX);
    drawPanel(ctx, STORY_PANELS[i], loaded[i], x, row2Y, row2W, row2H, row2ImgH, showBubbles);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#1E4627';
  ctx.font = '600 32px Fraunces, Georgia, serif';
  ctx.fillText(`Moral: “${STORY_MORAL}”`, pageW / 2, pageH - 64);

  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = 'fox-and-wolf-sheeps-storybook.png';
  document.body.appendChild(a);
  a.click();
  a.remove();
}
