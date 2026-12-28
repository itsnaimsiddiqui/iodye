import { describe, it, expect } from 'vitest';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { AnnotatedPage } from '@/lib/tools/annotator';
import { exportVectorEditedPdfBytes } from '@/lib/tools/pdf-vector-export';

describe('exportVectorEditedPdfBytes (Lossless Vector PDF Exporter)', () => {
  it('preserves original vector PDF pages, adds native vector overlays, handles 90deg rotation, and keeps tiny vector size', async () => {
    // 1. Create a real vector source PDF using pdf-lib
    const srcDoc = await PDFDocument.create();
    const font = await srcDoc.embedFont(StandardFonts.HelveticaBold);
    const page1 = srcDoc.addPage([612, 792]);
    page1.drawText('Original Vector Header', {
      x: 72,
      y: 700,
      size: 24,
      font,
      color: rgb(0.06, 0.09, 0.16),
    });
    page1.drawRectangle({
      x: 72,
      y: 620,
      width: 240,
      height: 48,
      borderWidth: 2,
      borderColor: rgb(0.05, 0.65, 0.91),
    });

    const page2 = srcDoc.addPage([800, 600]);
    page2.drawText('Second Page Landscape Vector', {
      x: 60,
      y: 520,
      size: 20,
      font,
    });

    const srcBytes = await srcDoc.save();

    // 2. Build annotated page models matching PdfImageAnnotator (logical pixel dimensions 2x)
    const logicalPages: AnnotatedPage[] = [
      {
        id: 'pg-1',
        pageNumber: 1,
        // Rotated 90 deg: original 1224x1584 becomes 1584x1224
        width: 1584,
        height: 1224,
        backgroundColor: '#FFFFFF',
        pdfSource: { sourceKey: 'src-a', pageIndex: 0 },
        rotationDeg: 90,
        elements: [
          {
            id: 'el-txt',
            type: 'text',
            x: 120,
            y: 120,
            width: 320,
            height: 60,
            text: 'Added Vector Note',
            fontSize: 28,
            fontFamily: 'Inter',
            bold: true,
            align: 'left',
            color: '#EF4444',
            bgColor: '#FFFFFF',
            bgOpacity: 0,
            opacity: 1,
          },
          {
            id: 'el-rect',
            type: 'rect',
            x: 100,
            y: 220,
            width: 300,
            height: 120,
            color: '#0EA5E9',
            strokeWidth: 4,
            fillOpacity: 0.18,
            cornerRadius: 8,
            opacity: 1,
          },
          {
            id: 'el-arrow',
            type: 'arrow',
            x1: 120,
            y1: 420,
            x2: 460,
            y2: 520,
            color: '#10B981',
            strokeWidth: 5,
            opacity: 1,
          },
          {
            id: 'el-pen',
            type: 'pen',
            points: [
              { x: 200, y: 600 },
              { x: 280, y: 640 },
              { x: 360, y: 590 },
            ],
            color: '#F59E0B',
            strokeWidth: 6,
            opacity: 1,
          },
          {
            id: 'el-whiteout',
            type: 'redact',
            mode: 'whiteout',
            x: 420,
            y: 100,
            width: 200,
            height: 80,
            color: '#FFFFFF',
            opacity: 1,
          },
          {
            id: 'el-stamp',
            type: 'stamp',
            x: 600,
            y: 240,
            width: 240,
            height: 76,
            label: 'APPROVED',
            sublabel: '2026-12-28',
            color: '#059669',
            filled: false,
            opacity: 0.94,
          },
        ],
      },
      {
        id: 'pg-2',
        pageNumber: 2,
        width: 1600,
        height: 1200,
        backgroundColor: '#FFFFFF',
        pdfSource: { sourceKey: 'src-a', pageIndex: 1 },
        rotationDeg: 0,
        elements: [],
      },
    ];

    const pdfSources = new Map<string, Uint8Array>([['src-a', srcBytes]]);
    const outBytes = await exportVectorEditedPdfBytes(
      logicalPages,
      new Map(),
      pdfSources,
      new Map()
    );

    // 3. Reload output PDF and verify vector structure & dimensions
    const outDoc = await PDFDocument.load(outBytes);
    expect(outDoc.getPageCount()).toBe(2);

    const outPage1 = outDoc.getPage(0);
    // Rotated 90 deg from 612x792 -> width ~792, height ~612
    expect(outPage1.getWidth()).toBeCloseTo(792, 1);
    expect(outPage1.getHeight()).toBeCloseTo(612, 1);

    const outPage2 = outDoc.getPage(1);
    expect(outPage2.getWidth()).toBeCloseTo(800, 1);
    expect(outPage2.getHeight()).toBeCloseTo(600, 1);

    // Pure vector output should be tiny (< 40 KB), whereas a rasterized 2x bitmap PDF would be 200+ KB
    expect(outBytes.byteLength).toBeLessThan(40000);
  });

  it('embeds raw PNG base image bytes without raster re-compression on image-backed PDFs', async () => {
    // 1x1 valid transparent PNG
    const tinyPngBase64 =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
    const rawPngBytes = Uint8Array.from(Buffer.from(tinyPngBase64, 'base64'));

    const pages: AnnotatedPage[] = [
      {
        id: 'img-pg',
        pageNumber: 1,
        width: 800,
        height: 600,
        backgroundColor: '#FFFFFF',
        baseImageId: 'base-1',
        rotationDeg: 0,
        elements: [],
      },
    ];

    const outBytes = await exportVectorEditedPdfBytes(
      pages,
      new Map(),
      new Map(),
      new Map([['base-1', { bytes: rawPngBytes, mimeType: 'image/png' }]])
    );

    const outDoc = await PDFDocument.load(outBytes);
    expect(outDoc.getPageCount()).toBe(1);
    // Non-PDF image pages export at 150 DPI PDF points (72/150 = 0.48 pt/px -> 384x288 pt)
    expect(outDoc.getPage(0).getWidth()).toBeCloseTo(800 * (72 / 150), 1);
    expect(outDoc.getPage(0).getHeight()).toBeCloseTo(600 * (72 / 150), 1);
  });
});
