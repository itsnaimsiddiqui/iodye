import {
  AnnotatedPage,
  AnnotationElement,
  RawImageBytesEntry,
  drawAnnotationElement,
  exportAnnotatedPagesToPdfBytes,
  getElementBounds,
  normalizeBox,
  renderAnnotatedPageToCanvas,
} from './annotator';

interface RgbComponents {
  r: number;
  g: number;
  b: number;
}

function parseHexToRgb(hex: string | undefined, fallback: RgbComponents = { r: 0.06, g: 0.09, b: 0.16 }): RgbComponents {
  if (!hex) return fallback;
  const clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    return {
      r: parseInt(clean[0] + clean[0], 16) / 255,
      g: parseInt(clean[1] + clean[1], 16) / 255,
      b: parseInt(clean[2] + clean[2], 16) / 255,
    };
  }
  if (clean.length >= 6 && /^[0-9a-fA-F]{6}/.test(clean)) {
    return {
      r: parseInt(clean.slice(0, 2), 16) / 255,
      g: parseInt(clean.slice(2, 4), 16) / 255,
      b: parseInt(clean.slice(4, 6), 16) / 255,
    };
  }
  return fallback;
}

function isWinAnsiSafe(text: string): boolean {
  // Printable ASCII + Latin-1 supplement (\u00A0-\u00FF) supported cleanly by PDF StandardFonts
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code === 10 || code === 13 || code === 9) continue;
    if (code < 32 || (code > 126 && (code < 160 || code > 255))) {
      return false;
    }
  }
  return true;
}

function buildRoundedRectSvgPath(x: number, y: number, w: number, h: number, r: number): string {
  const rad = Math.min(Math.max(0, r), w / 2, h / 2);
  if (rad <= 0.1) {
    return `M ${x} ${y} L ${x + w} ${y} L ${x + w} ${y + h} L ${x} ${y + h} Z`;
  }
  return [
    `M ${x + rad} ${y}`,
    `L ${x + w - rad} ${y}`,
    `Q ${x + w} ${y} ${x + w} ${y + rad}`,
    `L ${x + w} ${y + h - rad}`,
    `Q ${x + w} ${y + h} ${x + w - rad} ${y + h}`,
    `L ${x + rad} ${y + h}`,
    `Q ${x} ${y + h} ${x} ${y + h - rad}`,
    `L ${x} ${y + rad}`,
    `Q ${x} ${y} ${x + rad} ${y}`,
    'Z',
  ].join(' ');
}

function buildFreehandSvgPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    return `M ${points[0].x} ${points[0].y} L ${points[0].x + 0.1} ${points[0].y + 0.1}`;
  }
  const cmds: string[] = [`M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`];
  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i].x + points[i + 1].x) / 2;
    const midY = (points[i].y + points[i + 1].y) / 2;
    cmds.push(`Q ${points[i].x.toFixed(2)} ${points[i].y.toFixed(2)} ${midX.toFixed(2)} ${midY.toFixed(2)}`);
  }
  const last = points[points.length - 1];
  cmds.push(`L ${last.x.toFixed(2)} ${last.y.toFixed(2)}`);
  return cmds.join(' ');
}

function buildArrowheadSvgPath(fromX: number, fromY: number, toX: number, toY: number, headLength: number): string {
  const angle = Math.atan2(toY - fromY, toX - fromX);
  const p1x = toX - headLength * Math.cos(angle - Math.PI / 7);
  const p1y = toY - headLength * Math.sin(angle - Math.PI / 7);
  const p2x = toX - headLength * 0.72 * Math.cos(angle);
  const p2y = toY - headLength * 0.72 * Math.sin(angle);
  const p3x = toX - headLength * Math.cos(angle + Math.PI / 7);
  const p3y = toY - headLength * Math.sin(angle + Math.PI / 7);
  return `M ${toX.toFixed(2)} ${toY.toFixed(2)} L ${p1x.toFixed(2)} ${p1y.toFixed(2)} L ${p2x.toFixed(2)} ${p2y.toFixed(2)} L ${p3x.toFixed(2)} ${p3y.toFixed(2)} Z`;
}

function wrapTextForPdfFont(
  font: { widthOfTextAtSize: (t: string, size: number) => number },
  text: string,
  fontSizePt: number,
  maxWidthPt: number
): string[] {
  const out: string[] = [];
  const limit = Math.max(20, maxWidthPt);
  for (const para of text.split('\n')) {
    if (!para) {
      out.push('');
      continue;
    }
    const words = para.split(/(\s+)/);
    let line = '';
    for (const seg of words) {
      const candidate = line + seg;
      if (font.widthOfTextAtSize(candidate, fontSizePt) <= limit || !line) {
        line = candidate;
      } else {
        out.push(line.trimEnd());
        line = seg.trimStart();
      }
    }
    if (line) out.push(line.trimEnd());
  }
  return out.length > 0 ? out : [''];
}

async function canvasToPngBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Canvas PNG encode failed.'))), 'image/png');
  });
  return new Uint8Array(await blob.arrayBuffer());
}

async function canvasSourceToPngBytes(
  source: CanvasImageSource,
  targetW?: number,
  targetH?: number,
  borderRadiusPx = 0
): Promise<Uint8Array> {
  const srcW =
    source instanceof HTMLImageElement
      ? source.naturalWidth || source.width
      : source instanceof HTMLCanvasElement
      ? source.width
      : 800;
  const srcH =
    source instanceof HTMLImageElement
      ? source.naturalHeight || source.height
      : source instanceof HTMLCanvasElement
      ? source.height
      : 600;
  const w = Math.max(1, Math.round(targetW || srcW));
  const h = Math.max(1, Math.round(targetH || srcH));

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  if (borderRadiusPx > 0) {
    const rad = Math.min(borderRadiusPx, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(rad, 0);
    ctx.lineTo(w - rad, 0);
    ctx.quadraticCurveTo(w, 0, w, rad);
    ctx.lineTo(w, h - rad);
    ctx.quadraticCurveTo(w, h, w - rad, h);
    ctx.lineTo(rad, h);
    ctx.quadraticCurveTo(0, h, 0, h - rad);
    ctx.lineTo(0, rad);
    ctx.quadraticCurveTo(0, 0, rad, 0);
    ctx.closePath();
    ctx.clip();
  }
  ctx.drawImage(source, 0, 0, w, h);
  return await canvasToPngBytes(c);
}

async function renderSingleElementHiResPng(
  el: AnnotationElement,
  imageMap: Map<string, CanvasImageSource>,
  scale = 4
): Promise<{ pngBytes: Uint8Array; bounds: { x: number; y: number; width: number; height: number } } | null> {
  if (typeof document === 'undefined') return null;
  const b = getElementBounds(el);
  const pad = 6;
  const w = Math.max(4, b.width + pad * 2);
  const h = Math.max(4, b.height + pad * 2);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.setTransform(scale, 0, 0, scale, -(b.x - pad) * scale, -(b.y - pad) * scale);
  drawAnnotationElement(ctx, el, imageMap);
  const pngBytes = await canvasToPngBytes(canvas);
  return {
    pngBytes,
    bounds: { x: b.x - pad, y: b.y - pad, width: w, height: h },
  };
}

/**
 * Exports annotated/edited pages directly onto the ORIGINAL VECTOR PDF pages via pdf-lib!
 * - Source PDF pages keep 100% of their original vector text, fonts, paths, and infinite sharpness.
 * - Added shapes, lines, arrows, freehand ink, whiteout, stamps, notes, callouts, and Latin text
 *   are drawn as native PDF vectors & selectable text.
 * - Placed pictures, signatures, and non-Latin Unicode text (e.g. Bengali) embed cleanly at full DPI.
 */
export async function exportVectorEditedPdfBytes(
  pages: AnnotatedPage[],
  imageMap: Map<string, CanvasImageSource>,
  pdfSources: Map<string, Uint8Array>,
  rawImageBytesMap?: Map<string, RawImageBytesEntry>
): Promise<Uint8Array> {
  try {
    const pdfLib = await import('pdf-lib');
    const { PDFDocument, StandardFonts, rgb, degrees, LineCapStyle } = pdfLib;

    const outPdf = await PDFDocument.create();
    const loadedSources = new Map<string, Awaited<ReturnType<typeof PDFDocument.load>>>();

    const getSourceDoc = async (sourceKey: string) => {
      const existing = loadedSources.get(sourceKey);
      if (existing) return existing;
      const bytes = pdfSources.get(sourceKey);
      if (!bytes) return null;
      const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
      loadedSources.set(sourceKey, doc);
      return doc;
    };

    const embeddedFontCache = new Map<string, Awaited<ReturnType<typeof outPdf.embedFont>>>();
    const getFont = async (fontFamily: string | undefined, bold: boolean, italic: boolean) => {
      const fam = (fontFamily || '').toLowerCase();
      let name = StandardFonts.Helvetica;
      if (fam.includes('courier') || fam.includes('mono')) {
        if (bold && italic) name = StandardFonts.CourierBoldOblique;
        else if (bold) name = StandardFonts.CourierBold;
        else if (italic) name = StandardFonts.CourierOblique;
        else name = StandardFonts.Courier;
      } else if (fam.includes('times') || fam.includes('georgia') || fam.includes('serif')) {
        if (bold && italic) name = StandardFonts.TimesRomanBoldItalic;
        else if (bold) name = StandardFonts.TimesRomanBold;
        else if (italic) name = StandardFonts.TimesRomanItalic;
        else name = StandardFonts.TimesRoman;
      } else {
        if (bold && italic) name = StandardFonts.HelveticaBoldOblique;
        else if (bold) name = StandardFonts.HelveticaBold;
        else if (italic) name = StandardFonts.HelveticaOblique;
        else name = StandardFonts.Helvetica;
      }

      const cached = embeddedFontCache.get(name);
      if (cached) return cached;
      const embedded = await outPdf.embedFont(name);
      embeddedFontCache.set(name, embedded);
      return embedded;
    };

    const embeddedImageCache = new Map<string, Awaited<ReturnType<typeof outPdf.embedPng>>>();
    const embedRawOrCanvasImage = async (
      imageId: string,
      borderRadiusPx = 0,
      targetW?: number,
      targetH?: number
    ) => {
      const cacheKey = `${imageId}_r${Math.round(borderRadiusPx)}`;
      const cached = embeddedImageCache.get(cacheKey);
      if (cached) return cached;

      const raw = borderRadiusPx === 0 ? rawImageBytesMap?.get(imageId) : undefined;
      if (raw) {
        const mime = raw.mimeType.toLowerCase();
        if (mime === 'image/jpeg' || mime === 'image/jpg') {
          const jpg = await outPdf.embedJpg(raw.bytes);
          embeddedImageCache.set(cacheKey, jpg);
          return jpg;
        }
        if (mime === 'image/png') {
          const png = await outPdf.embedPng(raw.bytes);
          embeddedImageCache.set(cacheKey, png);
          return png;
        }
      }

      const source = imageMap.get(imageId);
      if (!source || typeof document === 'undefined') return null;
      const pngBytes = await canvasSourceToPngBytes(source, targetW, targetH, borderRadiusPx * 2);
      const png = await outPdf.embedPng(pngBytes);
      embeddedImageCache.set(cacheKey, png);
      return png;
    };

    const toPdfRgb = (hex: string | undefined, fallback?: RgbComponents) => {
      const c = parseHexToRgb(hex, fallback);
      return rgb(c.r, c.g, c.b);
    };

    for (const pg of pages) {
      let destW = Math.max(1, (pg.width * 72) / 150);
      let destH = Math.max(1, (pg.height * 72) / 150);
      let destPage: ReturnType<typeof outPdf.addPage>;

      // 1. Source PDF page -> copy & embed ORIGINAL VECTOR STREAM untouched!
      if (pg.pdfSource) {
        const srcDoc = await getSourceDoc(pg.pdfSource.sourceKey);
        if (srcDoc && pg.pdfSource.pageIndex < srcDoc.getPageCount()) {
          const srcPage = srcDoc.getPage(pg.pdfSource.pageIndex);
          const crop = srcPage.getCropBox() || srcPage.getMediaBox();
          const origRot = ((srcPage.getRotation().angle % 360) + 360) % 360;
          const userRot = pg.rotationDeg ?? 0;
          const totalRot = (((origRot + userRot) % 360) + 360) % 360;
          const swap = totalRot === 90 || totalRot === 270;

          destW = swap ? crop.height : crop.width;
          destH = swap ? crop.width : crop.height;
          destPage = outPdf.addPage([destW, destH]);

          const embeddedPage = await outPdf.embedPage(srcPage, {
            left: crop.x,
            bottom: crop.y,
            right: crop.x + crop.width,
            top: crop.y + crop.height,
          });

          const drawOpts =
            totalRot === 90
              ? { x: 0, y: destH, rotate: degrees(-90) }
              : totalRot === 180
              ? { x: destW, y: destH, rotate: degrees(-180) }
              : totalRot === 270
              ? { x: destW, y: 0, rotate: degrees(90) }
              : { x: 0, y: 0 };

          destPage.drawPage(embeddedPage, drawOpts);
        } else {
          destPage = outPdf.addPage([destW, destH]);
        }
      } else if (pg.baseImageId) {
        // 2. Base Image page -> embed raw image bytes losslessly without re-compression
        destPage = outPdf.addPage([destW, destH]);
        const embeddedBase = await embedRawOrCanvasImage(pg.baseImageId, 0);
        if (embeddedBase) {
          const rot = pg.rotationDeg ?? 0;
          const drawOpts =
            rot === 90
              ? { x: 0, y: destH, width: destH, height: destW, rotate: degrees(-90) }
              : rot === 180
              ? { x: destW, y: destH, width: destW, height: destH, rotate: degrees(-180) }
              : rot === 270
              ? { x: destW, y: 0, width: destH, height: destW, rotate: degrees(90) }
              : { x: 0, y: 0, width: destW, height: destH };
          destPage.drawImage(embeddedBase, drawOpts);
        }
      } else {
        // 3. Blank Document page -> pure crisp vector white page
        destPage = outPdf.addPage([destW, destH]);
      }

      const ptPerPx = destW / Math.max(1, pg.width);

      // 4. Overlay every annotation as true PDF Vector / Raw Embedded Image
      for (const el of pg.elements) {
        const elOpacity = el.opacity ?? 1;

        switch (el.type) {
          case 'rect': {
            const b = normalizeBox({ x: el.x, y: el.y, width: el.width, height: el.height });
            const svgD = buildRoundedRectSvgPath(b.x, b.y, b.width, b.height, el.cornerRadius);
            destPage.drawSvgPath(svgD, {
              x: 0,
              y: destH,
              scale: ptPerPx,
              borderColor: toPdfRgb(el.color),
              borderWidth: Math.max(0.5, el.strokeWidth * ptPerPx),
              borderOpacity: elOpacity,
              ...(el.fillOpacity > 0
                ? { color: toPdfRgb(el.color), opacity: el.fillOpacity * elOpacity }
                : {}),
            });
            break;
          }

          case 'ellipse': {
            const b = normalizeBox({ x: el.x, y: el.y, width: el.width, height: el.height });
            destPage.drawEllipse({
              x: (b.x + b.width / 2) * ptPerPx,
              y: destH - (b.y + b.height / 2) * ptPerPx,
              xScale: Math.max(0.5, (b.width / 2) * ptPerPx),
              yScale: Math.max(0.5, (b.height / 2) * ptPerPx),
              borderColor: toPdfRgb(el.color),
              borderWidth: Math.max(0.5, el.strokeWidth * ptPerPx),
              borderOpacity: elOpacity,
              ...(el.fillOpacity > 0
                ? { color: toPdfRgb(el.color), opacity: el.fillOpacity * elOpacity }
                : {}),
            });
            break;
          }

          case 'highlight-box': {
            const b = normalizeBox({ x: el.x, y: el.y, width: el.width, height: el.height });
            destPage.drawRectangle({
              x: b.x * ptPerPx,
              y: destH - (b.y + b.height) * ptPerPx,
              width: b.width * ptPerPx,
              height: b.height * ptPerPx,
              color: toPdfRgb(el.color),
              opacity: elOpacity * 0.34,
            });
            break;
          }

          case 'line': {
            destPage.drawLine({
              start: { x: el.x1 * ptPerPx, y: destH - el.y1 * ptPerPx },
              end: { x: el.x2 * ptPerPx, y: destH - el.y2 * ptPerPx },
              thickness: Math.max(0.5, el.strokeWidth * ptPerPx),
              color: toPdfRgb(el.color),
              opacity: elOpacity,
              lineCap: LineCapStyle.Round,
            });
            break;
          }

          case 'arrow': {
            const headLen = Math.max(14, el.strokeWidth * 3.8);
            const len = Math.hypot(el.x2 - el.x1, el.y2 - el.y1);
            const angle = Math.atan2(el.y2 - el.y1, el.x2 - el.x1);
            const trim = Math.min(len * 0.3, headLen * 0.55);

            const sx = el.doubleHead ? el.x1 + trim * Math.cos(angle) : el.x1;
            const sy = el.doubleHead ? el.y1 + trim * Math.sin(angle) : el.y1;
            const ex = el.x2 - trim * Math.cos(angle);
            const ey = el.y2 - trim * Math.sin(angle);
            const clr = toPdfRgb(el.color);

            destPage.drawLine({
              start: { x: sx * ptPerPx, y: destH - sy * ptPerPx },
              end: { x: ex * ptPerPx, y: destH - ey * ptPerPx },
              thickness: Math.max(0.5, el.strokeWidth * ptPerPx),
              color: clr,
              opacity: elOpacity,
              lineCap: LineCapStyle.Round,
            });

            destPage.drawSvgPath(buildArrowheadSvgPath(el.x1, el.y1, el.x2, el.y2, headLen), {
              x: 0,
              y: destH,
              scale: ptPerPx,
              color: clr,
              opacity: elOpacity,
            });
            if (el.doubleHead) {
              destPage.drawSvgPath(buildArrowheadSvgPath(el.x2, el.y2, el.x1, el.y1, headLen), {
                x: 0,
                y: destH,
                scale: ptPerPx,
                color: clr,
                opacity: elOpacity,
              });
            }
            break;
          }

          case 'pen':
          case 'highlighter': {
            const d = buildFreehandSvgPath(el.points);
            if (!d) break;
            const isHl = el.type === 'highlighter';
            const swPx = isHl ? Math.max(16, el.strokeWidth * 3.5) : el.strokeWidth;
            destPage.drawSvgPath(d, {
              x: 0,
              y: destH,
              scale: ptPerPx,
              borderColor: toPdfRgb(el.color),
              borderWidth: Math.max(0.5, swPx * ptPerPx),
              borderLineCap: LineCapStyle.Round,
              borderOpacity: isHl ? elOpacity * 0.36 : elOpacity,
            });
            break;
          }

          case 'redact': {
            const b = normalizeBox({ x: el.x, y: el.y, width: el.width, height: el.height });
            if (el.mode === 'whiteout' || el.mode === 'solid') {
              destPage.drawRectangle({
                x: b.x * ptPerPx,
                y: destH - (b.y + b.height) * ptPerPx,
                width: b.width * ptPerPx,
                height: b.height * ptPerPx,
                color: el.mode === 'whiteout' ? rgb(1, 1, 1) : toPdfRgb(el.color, { r: 0.06, g: 0.09, b: 0.16 }),
                opacity: elOpacity,
              });
            } else if (typeof document !== 'undefined') {
              // Pixelate mode: render only that redacted patch at 2x so the rest of the PDF stays 100% vector
              const fullCanvas = renderAnnotatedPageToCanvas(
                { ...pg, elements: [el] },
                imageMap,
                null,
                null,
                undefined,
                2
              );
              const rx = Math.max(0, Math.round(b.x * 2));
              const ry = Math.max(0, Math.round(b.y * 2));
              const rw = Math.max(2, Math.min(fullCanvas.width - rx, Math.round(b.width * 2)));
              const rh = Math.max(2, Math.min(fullCanvas.height - ry, Math.round(b.height * 2)));
              const patch = document.createElement('canvas');
              patch.width = rw;
              patch.height = rh;
              const pCtx = patch.getContext('2d');
              if (pCtx) {
                pCtx.drawImage(fullCanvas, rx, ry, rw, rh, 0, 0, rw, rh);
                const pngBytes = await canvasToPngBytes(patch);
                const embeddedPatch = await outPdf.embedPng(pngBytes);
                destPage.drawImage(embeddedPatch, {
                  x: b.x * ptPerPx,
                  y: destH - (b.y + b.height) * ptPerPx,
                  width: b.width * ptPerPx,
                  height: b.height * ptPerPx,
                });
              }
            }
            break;
          }

          case 'text': {
            const txt = el.text || 'Text note';
            if (!isWinAnsiSafe(txt)) {
              const fallback = await renderSingleElementHiResPng(el, imageMap, 4);
              if (fallback) {
                const img = await outPdf.embedPng(fallback.pngBytes);
                destPage.drawImage(img, {
                  x: fallback.bounds.x * ptPerPx,
                  y: destH - (fallback.bounds.y + fallback.bounds.height) * ptPerPx,
                  width: fallback.bounds.width * ptPerPx,
                  height: fallback.bounds.height * ptPerPx,
                });
              }
              break;
            }

            const b = normalizeBox({ x: el.x, y: el.y, width: el.width, height: el.height });
            const font = await getFont(el.fontFamily, el.bold, !!el.italic);
            const fontPt = Math.max(6, el.fontSize * ptPerPx);
            const padXPt = 12 * ptPerPx;
            const padYPt = 8 * ptPerPx;
            const lines = wrapTextForPdfFont(font, txt, fontPt, b.width * ptPerPx - padXPt * 2);
            const lineHPt = fontPt * 1.32;
            const boxHPt = Math.max(b.height * ptPerPx, lines.length * lineHPt + padYPt * 2);
            const boxWPt = b.width * ptPerPx;
            const boxXPt = b.x * ptPerPx;
            const boxTopY = destH - b.y * ptPerPx;

            if (el.bgOpacity > 0) {
              const cardPath = buildRoundedRectSvgPath(
                b.x,
                b.y,
                b.width,
                boxHPt / Math.max(0.01, ptPerPx),
                8
              );
              destPage.drawSvgPath(cardPath, {
                x: 0,
                y: destH,
                scale: ptPerPx,
                color: toPdfRgb(el.bgColor, { r: 1, g: 1, b: 1 }),
                opacity: el.bgOpacity * elOpacity,
                ...(el.bgColor.toUpperCase() !== '#FFFFFF'
                  ? {
                      borderColor: toPdfRgb(el.color),
                      borderWidth: 1.2 * ptPerPx,
                      borderOpacity: 0.25 * elOpacity,
                    }
                  : {}),
              });
            }

            const align = el.align || 'left';
            const clr = toPdfRgb(el.color);
            lines.forEach((ln, idx) => {
              const lw = font.widthOfTextAtSize(ln, fontPt);
              const lineX =
                align === 'center'
                  ? boxXPt + (boxWPt - lw) / 2
                  : align === 'right'
                  ? boxXPt + boxWPt - padXPt - lw
                  : boxXPt + padXPt;
              const baselineY = boxTopY - padYPt - fontPt * 0.85 - idx * lineHPt;
              destPage.drawText(ln, {
                x: lineX,
                y: baselineY,
                size: fontPt,
                font,
                color: clr,
                opacity: elOpacity,
              });
            });
            break;
          }

          case 'stamp': {
            const label = el.label.toUpperCase();
            const sublabel = el.sublabel || '';
            if (!isWinAnsiSafe(label) || (sublabel && !isWinAnsiSafe(sublabel))) {
              const fallback = await renderSingleElementHiResPng(el, imageMap, 4);
              if (fallback) {
                const img = await outPdf.embedPng(fallback.pngBytes);
                destPage.drawImage(img, {
                  x: fallback.bounds.x * ptPerPx,
                  y: destH - (fallback.bounds.y + fallback.bounds.height) * ptPerPx,
                  width: fallback.bounds.width * ptPerPx,
                  height: fallback.bounds.height * ptPerPx,
                });
              }
              break;
            }

            const b = normalizeBox({ x: el.x, y: el.y, width: el.width, height: el.height });
            const clr = toPdfRgb(el.color);
            const outerSw = Math.max(1.2, b.height * 0.065 * ptPerPx);

            destPage.drawSvgPath(buildRoundedRectSvgPath(b.x, b.y, b.width, b.height, 10), {
              x: 0,
              y: destH,
              scale: ptPerPx,
              color: clr,
              opacity: el.filled ? elOpacity : elOpacity * 0.08,
              borderColor: clr,
              borderWidth: outerSw,
              borderOpacity: elOpacity,
            });
            destPage.drawSvgPath(
              buildRoundedRectSvgPath(b.x + 6, b.y + 6, Math.max(4, b.width - 12), Math.max(4, b.height - 12), 6),
              {
                x: 0,
                y: destH,
                scale: ptPerPx,
                borderColor: clr,
                borderWidth: Math.max(0.5, 1.2 * ptPerPx),
                borderOpacity: elOpacity,
              }
            );

            const fontBold = await getFont(undefined, true, false);
            const mainPx = Math.max(
              14,
              Math.min(Math.round(b.height * 0.42), Math.round((b.width * 1.15) / Math.max(4, label.length)))
            );
            const mainPt = mainPx * ptPerPx;
            const textColor = el.filled ? rgb(1, 1, 1) : clr;
            const lw = fontBold.widthOfTextAtSize(label, mainPt);
            const centerX = (b.x + b.width / 2) * ptPerPx;
            const labelCenterY = destH - (sublabel ? b.y + b.height * 0.42 : b.y + b.height / 2) * ptPerPx;

            destPage.drawText(label, {
              x: centerX - lw / 2,
              y: labelCenterY - mainPt * 0.34,
              size: mainPt,
              font: fontBold,
              color: textColor,
              opacity: elOpacity,
            });

            if (sublabel) {
              const subPt = Math.max(6, Math.round(mainPx * 0.52) * ptPerPx);
              const sw = fontBold.widthOfTextAtSize(sublabel, subPt);
              const subY = destH - (b.y + b.height * 0.74) * ptPerPx;
              destPage.drawText(sublabel, {
                x: centerX - sw / 2,
                y: subY - subPt * 0.34,
                size: subPt,
                font: fontBold,
                color: textColor,
                opacity: elOpacity,
              });
            }
            break;
          }

          case 'note': {
            const txt = el.text || 'Sticky feedback note...';
            if (!isWinAnsiSafe(txt)) {
              const fallback = await renderSingleElementHiResPng(el, imageMap, 4);
              if (fallback) {
                const img = await outPdf.embedPng(fallback.pngBytes);
                destPage.drawImage(img, {
                  x: fallback.bounds.x * ptPerPx,
                  y: destH - (fallback.bounds.y + fallback.bounds.height) * ptPerPx,
                  width: fallback.bounds.width * ptPerPx,
                  height: fallback.bounds.height * ptPerPx,
                });
              }
              break;
            }

            const b = normalizeBox({ x: el.x, y: el.y, width: el.width, height: el.height });
            destPage.drawSvgPath(buildRoundedRectSvgPath(b.x, b.y, b.width, b.height, 10), {
              x: 0,
              y: destH,
              scale: ptPerPx,
              color: toPdfRgb(el.color, { r: 0.996, g: 0.94, b: 0.54 }),
              opacity: elOpacity,
              borderColor: rgb(0.06, 0.09, 0.16),
              borderWidth: Math.max(0.5, 1.2 * ptPerPx),
              borderOpacity: 0.2 * elOpacity,
            });
            destPage.drawRectangle({
              x: b.x * ptPerPx,
              y: destH - (b.y + 26) * ptPerPx,
              width: b.width * ptPerPx,
              height: 26 * ptPerPx,
              color: rgb(0.06, 0.09, 0.16),
              opacity: 0.08 * elOpacity,
            });

            const boldFont = await getFont(undefined, true, false);
            const regFont = await getFont(undefined, false, false);
            const headerPt = 12 * ptPerPx;
            destPage.drawText('NOTE', {
              x: (b.x + 12) * ptPerPx,
              y: destH - (b.y + 17) * ptPerPx,
              size: headerPt,
              font: boldFont,
              color: rgb(0.06, 0.09, 0.16),
              opacity: elOpacity,
            });

            const fontSizePx = Math.max(14, Math.min(20, Math.round(b.width * 0.075)));
            const bodyPt = fontSizePx * ptPerPx;
            const lines = wrapTextForPdfFont(regFont, txt, bodyPt, (b.width - 24) * ptPerPx);
            let cy = b.y + 36;
            for (const ln of lines) {
              if (cy + fontSizePx > b.y + b.height - 8) break;
              destPage.drawText(ln, {
                x: (b.x + 12) * ptPerPx,
                y: destH - (cy + fontSizePx * 0.85) * ptPerPx,
                size: bodyPt,
                font: regFont,
                color: rgb(0.06, 0.09, 0.16),
                opacity: elOpacity,
              });
              cy += fontSizePx * 1.32;
            }
            break;
          }

          case 'callout': {
            if (el.label.trim() && !isWinAnsiSafe(el.label)) {
              const fallback = await renderSingleElementHiResPng(el, imageMap, 4);
              if (fallback) {
                const img = await outPdf.embedPng(fallback.pngBytes);
                destPage.drawImage(img, {
                  x: fallback.bounds.x * ptPerPx,
                  y: destH - (fallback.bounds.y + fallback.bounds.height) * ptPerPx,
                  width: fallback.bounds.width * ptPerPx,
                  height: fallback.bounds.height * ptPerPx,
                });
              }
              break;
            }

            const r = el.radius;
            const cxPt = el.x * ptPerPx;
            const cyPt = destH - el.y * ptPerPx;
            const rPt = r * ptPerPx;

            destPage.drawEllipse({
              x: cxPt,
              y: cyPt,
              xScale: rPt,
              yScale: rPt,
              color: toPdfRgb(el.color),
              borderColor: rgb(1, 1, 1),
              borderWidth: Math.max(0.8, 2.5 * ptPerPx),
              opacity: elOpacity,
              borderOpacity: elOpacity,
            });

            const boldFont = await getFont(undefined, true, false);
            const numPt = Math.round(r * 1.05) * ptPerPx;
            const numStr = String(el.number);
            const nw = boldFont.widthOfTextAtSize(numStr, numPt);
            destPage.drawText(numStr, {
              x: cxPt - nw / 2,
              y: cyPt - numPt * 0.34,
              size: numPt,
              font: boldFont,
              color: toPdfRgb(el.textColor, { r: 1, g: 1, b: 1 }),
              opacity: elOpacity,
            });

            if (el.label.trim()) {
              const lbl = el.label.trim();
              const lblPx = Math.max(14, Math.round(r * 0.85));
              const lblPt = lblPx * ptPerPx;
              const textW = boldFont.widthOfTextAtSize(lbl, lblPt);
              const tagXPt = (el.x + r + 8) * ptPerPx;
              const tagHPt = Math.max(r * 1.75, lblPx + 12) * ptPerPx;
              const tagWPt = textW + 20 * ptPerPx;
              const tagTopPx = el.y - tagHPt / (2 * ptPerPx);

              destPage.drawSvgPath(
                buildRoundedRectSvgPath(el.x + r + 8, tagTopPx, tagWPt / ptPerPx, tagHPt / ptPerPx, 8),
                {
                  x: 0,
                  y: destH,
                  scale: ptPerPx,
                  color: rgb(0.06, 0.09, 0.16),
                  borderColor: toPdfRgb(el.color),
                  borderWidth: Math.max(0.8, 2 * ptPerPx),
                  opacity: elOpacity,
                  borderOpacity: elOpacity,
                }
              );
              destPage.drawText(lbl, {
                x: tagXPt + 10 * ptPerPx,
                y: cyPt - lblPt * 0.34,
                size: lblPt,
                font: boldFont,
                color: rgb(1, 1, 1),
                opacity: elOpacity,
              });
            }
            break;
          }

          case 'image-overlay': {
            const b = normalizeBox({ x: el.x, y: el.y, width: el.width, height: el.height });
            const embedded = await embedRawOrCanvasImage(
              el.imageId,
              el.borderRadius,
              b.width * 2,
              b.height * 2
            );
            if (embedded) {
              destPage.drawImage(embedded, {
                x: b.x * ptPerPx,
                y: destH - (b.y + b.height) * ptPerPx,
                width: b.width * ptPerPx,
                height: b.height * ptPerPx,
                opacity: elOpacity,
              });
            }
            if (el.borderWidth > 0) {
              destPage.drawSvgPath(buildRoundedRectSvgPath(b.x, b.y, b.width, b.height, el.borderRadius), {
                x: 0,
                y: destH,
                scale: ptPerPx,
                borderColor: toPdfRgb(el.borderColor),
                borderWidth: Math.max(0.15, el.borderWidth * ptPerPx),
                borderOpacity: elOpacity,
              });
            }
            break;
          }
        }
      }
    }

    return await outPdf.save();
  } catch (err) {
    console.warn('Vector PDF preservation fallback to high-DPI canvas PDF:', err);
    return await exportAnnotatedPagesToPdfBytes(pages, imageMap, 2);
  }
}
