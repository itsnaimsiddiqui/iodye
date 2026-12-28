'use client';

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  MousePointer2,
  Hand,
  MoveUpRight,
  Square,
  Circle,
  Minus,
  Pencil,
  Highlighter,
  Eraser,
  Type,
  Hash,
  EyeOff,
  ImagePlus,
  Upload,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Check,
  Trash2,
  ArrowUp,
  ArrowDown,
  Lock,
  Unlock,
  Layers,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Plus,
  FilePlus2,
  CopyPlus,
  X,
  Sparkles,
  PenTool,
  Stamp,
  StickyNote,
  LayoutGrid,
  Search,
  Printer,
  RotateCw,
  FolderPlus,
  Maximize2,
  Expand,
  Minimize2,
  AlignLeft,
  AlignCenter,
  AlignRight,
} from 'lucide-react';
import {
  AnnotationToolType,
  AnnotationElement,
  AnnotatedPage,
  BoundingBox,
  HandlePosition,
  PdfSearchRun,
  Point,
  RawImageBytesEntry,
  FEEDBACK_COLOR_PRESETS,
  HIGHLIGHTER_COLOR_PRESETS,
  PDF_TEXT_FONT_FAMILIES,
  createAnnotationId,
  clampZoom,
  computeCanvasBackingScale,
  normalizeBox,
  findTopmostHitElement,
  hitTestHandle,
  moveElement,
  applyElementResize,
  reorderElement,
  getNextCalloutNumber,
  getElementDisplayName,
  rotatePageState,
  duplicatePageAt,
  movePageIndex,
  deletePagesByIds,
  renumberPages,
  drawAnnotationElement,
  drawSelectionChrome,
  renderAnnotatedPageToCanvas,
  exportAnnotatedPageToImageBlob,
  exportAnnotatedPagesToZipBlob,
} from '@/lib/tools/annotator';
import { exportVectorEditedPdfBytes } from '@/lib/tools/pdf-vector-export';
import { loadPdfDocument } from '@/lib/tools/office-converter';
import { SignatureModal } from './annotator/SignatureModal';
import { StampModal } from './annotator/StampModal';
import { ManagePagesModal } from './annotator/ManagePagesModal';
import { ExportModal, AnnotatorExportFormat } from './annotator/ExportModal';

interface DragState {
  mode: 'create' | 'move' | 'resize' | 'pan' | 'erase';
  startPoint: Point;
  clientStart?: Point;
  scrollStart?: Point;
  elementId?: string;
  handle?: HandlePosition;
  originalElement?: AnnotationElement;
  draftElement?: AnnotationElement;
}

interface SearchMatch {
  pageIndex: number;
  box: BoundingBox;
}

async function fileToHtmlImage(file: File | Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Could not decode image file.'));
      img.src = url;
    });
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function canvasToHtmlImage(canvas: HTMLCanvasElement): Promise<HTMLImageElement> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Failed to snapshot PDF page.'))), 'image/png');
  });
  return await fileToHtmlImage(blob);
}

function downloadBlobFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function PdfImageAnnotator() {
  const [pages, setPages] = useState<AnnotatedPage[]>([]);
  const [currentPageIdx, setCurrentPageIdx] = useState(0);
  const [sourceFileName, setSourceFileName] = useState('edited-document');
  const [sourceKind, setSourceKind] = useState<'empty' | 'pdf' | 'image' | 'board'>('empty');

  // Tool & style state
  const [activeTool, setActiveTool] = useState<AnnotationToolType>('select');
  const [activeShapeTool, setActiveShapeTool] = useState<'arrow' | 'line' | 'rect' | 'ellipse'>('arrow');
  const [shapesMenuOpen, setShapesMenuOpen] = useState(false);
  const [addPagesMenuOpen, setAddPagesMenuOpen] = useState(false);

  const [activeColor, setActiveColor] = useState('#EF4444');
  const [highlighterColor, setHighlighterColor] = useState('#FACC15');
  const [strokeWidth, setStrokeWidth] = useState(4);
  const [fillTint, setFillTint] = useState(false);
  const [doubleHead, setDoubleHead] = useState(false);

  // Rich Text controls (PDFServices-style)
  const [fontSize, setFontSize] = useState(20);
  const [fontFamily, setFontFamily] = useState(PDF_TEXT_FONT_FAMILIES[0].value);
  const [textBold, setTextBold] = useState(false);
  const [textItalic, setTextItalic] = useState(false);
  const [textAlign, setTextAlign] = useState<'left' | 'center' | 'right'>('left');
  const [textBgMode, setTextBgMode] = useState<'white' | 'dark' | 'none'>('none');

  // Whiteout / Redact mode (default Whiteout for PDF editing)
  const [redactMode, setRedactMode] = useState<'whiteout' | 'pixelate' | 'solid'>('whiteout');

  // Selection, editing, undo/redo & UI panels
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [editingDraftValue, setEditingDraftValue] = useState('');
  const [zoom, setZoom] = useState(1);
  const [isSpacePanning, setIsSpacePanning] = useState(false);
  const [keepAspectOnImageResize, setKeepAspectOnImageResize] = useState(true);
  const [showPagesRail, setShowPagesRail] = useState(true);
  const [showLayersPanel, setShowLayersPanel] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [thumbs, setThumbs] = useState<Record<string, string>>({});

  // Feature Modals
  const [signModalOpen, setSignModalOpen] = useState(false);
  const [stampModalOpen, setStampModalOpen] = useState(false);
  const [managePagesOpen, setManagePagesOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);

  // In-PDF Text Search
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);

  // Undo / redo history snapshots
  const [history, setHistory] = useState<AnnotatedPage[][]>([]);
  const [redoStack, setRedoStack] = useState<AnnotatedPage[][]>([]);

  // Async feedback & status
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  // Persistent DOM refs & offscreen image/PDF page registries
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const studioRef = useRef<HTMLDivElement | null>(null);
  const nativeFsActiveRef = useRef(false);
  const isFullscreenRef = useRef(false);
  isFullscreenRef.current = isFullscreen;
  const baseFileInputRef = useRef<HTMLInputElement | null>(null);
  const mergeFileInputRef = useRef<HTMLInputElement | null>(null);
  const overlayFileInputRef = useRef<HTMLInputElement | null>(null);
  const imageMapRef = useRef<Map<string, CanvasImageSource>>(new Map());
  const pdfPagesMapRef = useRef<
    Map<
      string,
      {
        pdfPage: {
          getViewport: (opts: { scale: number }) => { width: number; height: number; transform: number[] };
          render: (opts: {
            canvas: HTMLCanvasElement;
            canvasContext: CanvasRenderingContext2D;
            viewport: unknown;
          }) => { promise: Promise<void>; cancel?: () => void };
        };
        logicalPdfScale: number;
      }
    >
  >(new Map());
  const pdfHiResCacheRef = useRef<Map<string, { scale: number; canvas: HTMLCanvasElement }>>(new Map());
  const pdfSourcesRef = useRef<Map<string, Uint8Array>>(new Map());
  const rawImageBytesRef = useRef<Map<string, RawImageBytesEntry>>(new Map());
  const dragRef = useRef<DragState | null>(null);
  const spacePressedRef = useRef(false);
  const draftRenderRef = useRef<AnnotationElement | null>(null);
  const pagesRef = useRef<AnnotatedPage[]>(pages);
  pagesRef.current = pages;

  const currentPage = pages[currentPageIdx] ?? null;
  const selectedElement =
    currentPage?.elements.find((el) => el.id === selectedId) ?? null;

  /* -------------------------------------------------------------------------- */
  /*                           In-PDF Search Computation                        */
  /* -------------------------------------------------------------------------- */

  const searchMatches = useMemo<SearchMatch[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const found: SearchMatch[] = [];
    pages.forEach((pg, pageIndex) => {
      for (const run of pg.searchRuns || []) {
        if (run.str.toLowerCase().includes(q)) {
          found.push({
            pageIndex,
            box: { x: run.x, y: run.y, width: run.width, height: run.height },
          });
        }
      }
      for (const el of pg.elements) {
        if (el.type === 'text' && el.text.toLowerCase().includes(q)) {
          found.push({
            pageIndex,
            box: { x: el.x, y: el.y, width: el.width, height: el.height },
          });
        }
      }
    });
    return found;
  }, [pages, searchQuery]);

  const currentPageHighlightBoxes = useMemo(() => {
    if (!searchOpen || searchMatches.length === 0) return [];
    return searchMatches
      .filter((m) => m.pageIndex === currentPageIdx)
      .map((m) => m.box);
  }, [currentPageIdx, searchMatches, searchOpen]);

  const jumpToSearchMatch = useCallback(
    (nextIndex: number) => {
      if (searchMatches.length === 0) return;
      const wrapped = ((nextIndex % searchMatches.length) + searchMatches.length) % searchMatches.length;
      setActiveMatchIdx(wrapped);
      const match = searchMatches[wrapped];
      setCurrentPageIdx(match.pageIndex);
      setSelectedId(null);
    },
    [searchMatches]
  );

  /* -------------------------------------------------------------------------- */
  /*                        History & Page Mutation Helpers                     */
  /* -------------------------------------------------------------------------- */

  const commitPagesWithHistory = useCallback(
    (updater: (prev: AnnotatedPage[]) => AnnotatedPage[]) => {
      setPages((prev) => {
        const next = updater(prev);
        setHistory((h) => [...h.slice(-39), prev]);
        setRedoStack([]);
        return next;
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const previous = h[h.length - 1];
      setRedoStack((r) => [...r, pagesRef.current]);
      setPages(previous);
      setCurrentPageIdx((idx) => Math.min(idx, Math.max(0, previous.length - 1)));
      setSelectedId(null);
      setEditingTextId(null);
      return h.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setRedoStack((r) => {
      if (r.length === 0) return r;
      const next = r[r.length - 1];
      setHistory((h) => [...h, pagesRef.current]);
      setPages(next);
      setCurrentPageIdx((idx) => Math.min(idx, Math.max(0, next.length - 1)));
      setSelectedId(null);
      setEditingTextId(null);
      return r.slice(0, -1);
    });
  }, []);

  const updateElementById = useCallback(
    (id: string, patch: Partial<AnnotationElement>, recordHistory = true) => {
      const applyPatch = (prev: AnnotatedPage[]) =>
        prev.map((pg, idx) =>
          idx !== currentPageIdx
            ? pg
            : {
                ...pg,
                elements: pg.elements.map((el) =>
                  el.id === id ? ({ ...el, ...patch } as AnnotationElement) : el
                ),
              }
        );

      if (recordHistory) {
        commitPagesWithHistory(applyPatch);
      } else {
        setPages(applyPatch);
      }
    },
    [commitPagesWithHistory, currentPageIdx]
  );

  const deleteSelectedElement = useCallback(() => {
    if (!selectedId) return;
    const idToDelete = selectedId;
    commitPagesWithHistory((prev) =>
      prev.map((pg, idx) =>
        idx !== currentPageIdx
          ? pg
          : { ...pg, elements: pg.elements.filter((el) => el.id !== idToDelete) }
      )
    );
    setSelectedId(null);
    setEditingTextId(null);
  }, [commitPagesWithHistory, currentPageIdx, selectedId]);

  const duplicateSelectedElement = useCallback(() => {
    if (!selectedElement) return;
    const clone = moveElement(
      { ...selectedElement, id: createAnnotationId(selectedElement.type) },
      24,
      24
    );
    commitPagesWithHistory((prev) =>
      prev.map((pg, idx) =>
        idx !== currentPageIdx ? pg : { ...pg, elements: [...pg.elements, clone] }
      )
    );
    setSelectedId(clone.id);
  }, [commitPagesWithHistory, currentPageIdx, selectedElement]);

  /* -------------------------------------------------------------------------- */
  /*                    Auto Fit, Live Canvas & Thumbnail Sync                  */
  /* -------------------------------------------------------------------------- */

  const fitZoomToPage = useCallback((pageWidth: number, pageHeight: number) => {
    const container = viewportRef.current;
    if (!container) {
      setZoom(pageWidth > 1200 ? 0.65 : 0.9);
      return;
    }
    const availW = Math.max(300, container.clientWidth - 64);
    const availH = Math.max(320, container.clientHeight - 64);
    const fit = Math.min(availW / pageWidth, availH / pageHeight, 1.0);
    setZoom(clampZoom(fit));
  }, []);

  const drawLiveCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !currentPage) return;

    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const logicalW = Math.max(1, Math.round(currentPage.width));
    const logicalH = Math.max(1, Math.round(currentPage.height));
    const backingScale = computeCanvasBackingScale(logicalW, logicalH, zoom, dpr, 6144);
    const targetPixelW = Math.max(1, Math.round(logicalW * backingScale));
    const targetPixelH = Math.max(1, Math.round(logicalH * backingScale));

    if (canvas.width !== targetPixelW) {
      canvas.width = targetPixelW;
    }
    if (canvas.height !== targetPixelH) {
      canvas.height = targetPixelH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(backingScale, 0, 0, backingScale, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, logicalW, logicalH);
    ctx.fillStyle = currentPage.backgroundColor || '#FFFFFF';
    ctx.fillRect(0, 0, logicalW, logicalH);

    if (currentPage.baseImageId) {
      const hiResEntry = pdfHiResCacheRef.current.get(currentPage.baseImageId);
      const baseSource = hiResEntry?.canvas || imageMapRef.current.get(currentPage.baseImageId);
      if (baseSource) {
        const rot = currentPage.rotationDeg ?? 0;
        if (rot === 0) {
          ctx.drawImage(baseSource, 0, 0, logicalW, logicalH);
        } else {
          ctx.save();
          ctx.translate(logicalW / 2, logicalH / 2);
          ctx.rotate((rot * Math.PI) / 180);
          const swap = rot === 90 || rot === 270;
          const dw = swap ? logicalH : logicalW;
          const dh = swap ? logicalW : logicalH;
          ctx.drawImage(baseSource, -dw / 2, -dh / 2, dw, dh);
          ctx.restore();
        }
      }
    }

    if (currentPageHighlightBoxes.length > 0) {
      ctx.save();
      for (const hb of currentPageHighlightBoxes) {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.45)';
        ctx.strokeStyle = '#EAB308';
        ctx.lineWidth = 2;
        ctx.fillRect(hb.x - 3, hb.y - 3, hb.width + 6, hb.height + 6);
        ctx.strokeRect(hb.x - 3, hb.y - 3, hb.width + 6, hb.height + 6);
      }
      ctx.restore();
    }

    const activeDrag = dragRef.current;
    for (const el of currentPage.elements) {
      const renderedEl =
        activeDrag && activeDrag.elementId === el.id && activeDrag.draftElement
          ? activeDrag.draftElement
          : el;
      drawAnnotationElement(ctx, renderedEl, imageMapRef.current);
    }

    if (draftRenderRef.current) {
      drawAnnotationElement(ctx, draftRenderRef.current, imageMapRef.current);
    }

    if (selectedId && !activeDrag?.draftElement) {
      const sel = currentPage.elements.find((e) => e.id === selectedId);
      if (sel) drawSelectionChrome(ctx, sel, zoom);
    } else if (selectedId && activeDrag?.elementId === selectedId && activeDrag.draftElement) {
      drawSelectionChrome(ctx, activeDrag.draftElement, zoom);
    }
  }, [currentPage, currentPageHighlightBoxes, selectedId, zoom]);

  useEffect(() => {
    drawLiveCanvas();
  }, [drawLiveCanvas]);

  // Dynamically re-render current PDF page via PDF.js at zoomed Retina pixels so text stays 100% razor-sharp!
  useEffect(() => {
    if (!currentPage?.baseImageId) return;
    const baseId = currentPage.baseImageId;
    const pdfEntry = pdfPagesMapRef.current.get(baseId);
    if (!pdfEntry) return;

    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const rot = currentPage.rotationDeg ?? 0;
    const unrotatedW = rot === 90 || rot === 270 ? currentPage.height : currentPage.width;
    const unrotatedH = rot === 90 || rot === 270 ? currentPage.width : currentPage.height;
    const targetScale = computeCanvasBackingScale(unrotatedW, unrotatedH, zoom, dpr, 6144);
    const cached = pdfHiResCacheRef.current.get(baseId);

    // Re-render whenever we need higher detail (>5% more scale) or first crisp zoom
    if (cached && cached.scale >= targetScale - 0.05) {
      return;
    }

    let cancelled = false;
    let activeTask: { promise: Promise<void>; cancel?: () => void } | null = null;

    const timer = setTimeout(async () => {
      if (cancelled) return;
      try {
        const viewport = pdfEntry.pdfPage.getViewport({
          scale: pdfEntry.logicalPdfScale * targetScale,
        });
        const hiCanvas = document.createElement('canvas');
        hiCanvas.width = Math.max(1, Math.round(unrotatedW * targetScale));
        hiCanvas.height = Math.max(1, Math.round(unrotatedH * targetScale));
        const hiCtx = hiCanvas.getContext('2d');
        if (!hiCtx) return;

        hiCtx.fillStyle = '#FFFFFF';
        hiCtx.fillRect(0, 0, hiCanvas.width, hiCanvas.height);

        activeTask = pdfEntry.pdfPage.render({
          canvas: hiCanvas,
          canvasContext: hiCtx,
          viewport,
        });
        await activeTask.promise;
        if (cancelled) return;

        pdfHiResCacheRef.current.set(baseId, { scale: targetScale, canvas: hiCanvas });
        drawLiveCanvas();
      } catch {
        // Cancelled or interrupted render when zooming rapidly — harmless
      }
    }, 65);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      if (activeTask?.cancel) {
        try {
          activeTask.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, [currentPage?.baseImageId, currentPage?.height, currentPage?.rotationDeg, currentPage?.width, drawLiveCanvas, zoom]);

  // Generate crisp low-overhead page thumbnails for sidebar & Manage Pages modal
  useEffect(() => {
    if (pages.length === 0) {
      setThumbs({});
      return;
    }

    const timer = setTimeout(() => {
      const nextThumbs: Record<string, string> = {};
      for (const pg of pages) {
        try {
          const rendered = renderAnnotatedPageToCanvas(pg, imageMapRef.current, null, null);
          const thumbW = 190;
          const thumbH = Math.max(80, Math.round((rendered.height / Math.max(1, rendered.width)) * thumbW));
          const small = document.createElement('canvas');
          small.width = thumbW;
          small.height = thumbH;
          const sCtx = small.getContext('2d');
          if (sCtx) {
            sCtx.drawImage(rendered, 0, 0, thumbW, thumbH);
            nextThumbs[pg.id] = small.toDataURL('image/jpeg', 0.78);
          }
        } catch {
          // Safe fallback if canvas unreadable
        }
      }
      setThumbs(nextThumbs);
    }, 140);

    return () => clearTimeout(timer);
  }, [pages]);

  /* -------------------------------------------------------------------------- */
  /*                   PDF / Image File Decoder (Open or Merge)                 */
  /* -------------------------------------------------------------------------- */

  const decodeFileToPages = useCallback(async (file: File): Promise<AnnotatedPage[]> => {
    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (isPdf) {
      const pdfjsLib = await import('pdfjs-dist');
      const bytes = new Uint8Array(await file.arrayBuffer());
      // Keep an isolated copy before pdfjs-dist worker potentially transfers/detaches the buffer
      const sourceKey = createAnnotationId('pdfsrc');
      pdfSourcesRef.current.set(sourceKey, bytes.slice());
      const pdf = await loadPdfDocument(bytes);
      const parsedPages: AnnotatedPage[] = [];

      for (let p = 1; p <= pdf.numPages; p++) {
        setLoadingMsg(`Rendering PDF page ${p} of ${pdf.numPages}...`);
        const page = await pdf.getPage(p);
        const baseViewport = page.getViewport({ scale: 1 });
        const targetScale = Math.min(2.2, Math.max(1.4, 1520 / Math.max(1, baseViewport.width)));
        const viewport = page.getViewport({ scale: targetScale });

        const offCanvas = document.createElement('canvas');
        offCanvas.width = Math.round(viewport.width);
        offCanvas.height = Math.round(viewport.height);
        const ctx = offCanvas.getContext('2d')!;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, offCanvas.width, offCanvas.height);

        await page.render({ canvas: offCanvas, canvasContext: ctx, viewport }).promise;

        // Extract searchable PDF text coordinates for instant Search highlight
        const searchRuns: PdfSearchRun[] = [];
        try {
          const textContent = await page.getTextContent();
          for (const raw of textContent.items) {
            if ('str' in raw && raw.str.trim() && Array.isArray(raw.transform)) {
              const tx = pdfjsLib.Util.transform(viewport.transform, raw.transform);
              const fontH = Math.max(10, Math.hypot(tx[2], tx[3]));
              const w = Math.max(8, (raw.width || 10) * viewport.scale);
              searchRuns.push({
                str: raw.str,
                x: tx[4],
                y: tx[5] - fontH,
                width: w,
                height: fontH * 1.15,
              });
            }
          }
        } catch {
          // Non-fatal if PDF has no text layer
        }

        const baseId = createAnnotationId('pdfpg');
        imageMapRef.current.set(baseId, offCanvas);
        pdfPagesMapRef.current.set(baseId, {
          pdfPage: page as unknown as {
            getViewport: (opts: { scale: number }) => { width: number; height: number; transform: number[] };
            render: (opts: {
              canvas: HTMLCanvasElement;
              canvasContext: CanvasRenderingContext2D;
              viewport: unknown;
            }) => { promise: Promise<void>; cancel?: () => void };
          },
          logicalPdfScale: targetScale,
        });
        void canvasToHtmlImage; // keep helper cleanly unused if unneeded

        parsedPages.push({
          id: createAnnotationId('page'),
          pageNumber: p,
          width: offCanvas.width,
          height: offCanvas.height,
          backgroundColor: '#FFFFFF',
          baseImageId: baseId,
          pdfSource: { sourceKey, pageIndex: p - 1 },
          rotationDeg: 0,
          searchRuns,
          elements: [],
        });
      }
      return parsedPages;
    }

    if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|svg|bmp)$/i.test(file.name)) {
      const img = await fileToHtmlImage(file);
      const imgId = createAnnotationId('baseimg');
      imageMapRef.current.set(imgId, img);
      try {
        const imgBytes = new Uint8Array(await file.arrayBuffer());
        rawImageBytesRef.current.set(imgId, {
          bytes: imgBytes,
          mimeType: file.type || 'image/png',
        });
      } catch {
        // Non-fatal; exporter falls back to canvas encoding
      }

      return [
        {
          id: createAnnotationId('page'),
          pageNumber: 1,
          width: Math.max(100, img.naturalWidth || img.width),
          height: Math.max(100, img.naturalHeight || img.height),
          backgroundColor: '#FFFFFF',
          baseImageId: imgId,
          rotationDeg: 0,
          elements: [],
        },
      ];
    }

    throw new Error('Please select a PDF (.pdf) or an Image file (PNG, JPG, WebP, SVG).');
  }, []);

  const loadBaseFile = useCallback(
    async (file: File) => {
      setErrorMsg(null);
      setIsLoading(true);
      setLoadingMsg(`Loading ${file.name}...`);
      try {
        pdfHiResCacheRef.current.clear();
        const cleanBase = file.name.replace(/\.[^.]+$/, '') || 'edited-document';
        const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
        const decoded = await decodeFileToPages(file);

        setPages(renumberPages(decoded));
        setCurrentPageIdx(0);
        setSourceKind(isPdf ? 'pdf' : 'image');
        setSourceFileName(`${cleanBase}-edited`);
        setHistory([]);
        setRedoStack([]);
        setSelectedId(null);
        setEditingTextId(null);
        if (decoded[0]) {
          setTimeout(() => fitZoomToPage(decoded[0].width, decoded[0].height), 40);
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to open file.');
      } finally {
        setIsLoading(false);
        setLoadingMsg('');
      }
    },
    [decodeFileToPages, fitZoomToPage]
  );

  const appendPagesFromFile = useCallback(
    async (file: File) => {
      setErrorMsg(null);
      setIsLoading(true);
      setLoadingMsg(`Merging ${file.name}...`);
      try {
        const incoming = await decodeFileToPages(file);
        const startIdx = pagesRef.current.length;
        commitPagesWithHistory((prev) => renumberPages([...prev, ...incoming]));
        setCurrentPageIdx(startIdx);
        setSelectedId(null);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to merge document.');
      } finally {
        setIsLoading(false);
        setLoadingMsg('');
      }
    },
    [commitPagesWithHistory, decodeFileToPages]
  );

  const createBlankBoard = useCallback(
    (preset: 'portrait' | 'landscape' = 'portrait') => {
      const width = preset === 'portrait' ? 1240 : 1500;
      const height = preset === 'portrait' ? 1754 : 960;
      const page: AnnotatedPage = {
        id: createAnnotationId('page'),
        pageNumber: 1,
        width,
        height,
        backgroundColor: '#FFFFFF',
        rotationDeg: 0,
        elements: [],
      };
      setPages([page]);
      setCurrentPageIdx(0);
      setSourceKind('board');
      setSourceFileName('new-document');
      setHistory([]);
      setRedoStack([]);
      setSelectedId(null);
      setEditingTextId(null);
      setActiveTool('text');
      setTimeout(() => fitZoomToPage(width, height), 40);
    },
    [fitZoomToPage]
  );

  /**
   * Places any picture OR signature cleanly on top of the current page.
   */
  const addOverlayImageFile = useCallback(
    async (file: File | Blob, fileName = 'Overlay Image', isSignature = false) => {
      if (!currentPage) {
        if (file instanceof File) {
          await loadBaseFile(file);
        } else {
          await loadBaseFile(new File([file], 'pasted-image.png', { type: file.type || 'image/png' }));
        }
        return;
      }

      try {
        const img = await fileToHtmlImage(file);
        const natW = Math.max(40, img.naturalWidth || img.width);
        const natH = Math.max(40, img.naturalHeight || img.height);
        const imageId = createAnnotationId(isSignature ? 'sig' : 'ovimg');
        imageMapRef.current.set(imageId, img);
        try {
          const rawBytes = new Uint8Array(await file.arrayBuffer());
          rawImageBytesRef.current.set(imageId, {
            bytes: rawBytes,
            mimeType: file.type || 'image/png',
          });
        } catch {
          // Non-fatal; exporter falls back to canvas encoding
        }

        const maxOverlayW = currentPage.width * (isSignature ? 0.28 : 0.48);
        const maxOverlayH = currentPage.height * (isSignature ? 0.16 : 0.48);
        const scale = Math.min(1, maxOverlayW / natW, maxOverlayH / natH);
        const w = Math.max(60, Math.round(natW * scale));
        const h = Math.max(36, Math.round(natH * scale));
        const x = Math.round((currentPage.width - w) / 2);
        const y = Math.round((currentPage.height - h) / 2);

        const overlayEl: AnnotationElement = {
          id: createAnnotationId('img'),
          type: 'image-overlay',
          x,
          y,
          width: w,
          height: h,
          imageId,
          name: fileName.replace(/\.[^.]+$/, ''),
          naturalWidth: natW,
          naturalHeight: natH,
          borderRadius: 0,
          borderWidth: 0,
          borderColor: '#0EA5E9',
          shadow: false,
          opacity: 1,
        };

        commitPagesWithHistory((prev) =>
          prev.map((pg, idx) =>
            idx !== currentPageIdx
              ? pg
              : { ...pg, elements: [...pg.elements, overlayEl] }
          )
        );
        setSelectedId(overlayEl.id);
        setActiveTool('select');
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to place image.');
      }
    },
    [commitPagesWithHistory, currentPage, currentPageIdx, loadBaseFile]
  );

  const handlePlaceStamp = useCallback(
    (stamp: { label: string; sublabel?: string; color: string; filled: boolean }) => {
      if (!currentPage) return;
      const w = Math.min(340, Math.max(220, Math.round(currentPage.width * 0.24)));
      const h = stamp.sublabel ? 92 : 76;
      const stampEl: AnnotationElement = {
        id: createAnnotationId('stamp'),
        type: 'stamp',
        x: Math.round((currentPage.width - w) / 2),
        y: Math.round((currentPage.height - h) / 2),
        width: w,
        height: h,
        label: stamp.label,
        sublabel: stamp.sublabel,
        color: stamp.color,
        filled: stamp.filled,
        opacity: 0.94,
      };
      commitPagesWithHistory((prev) =>
        prev.map((pg, idx) =>
          idx !== currentPageIdx ? pg : { ...pg, elements: [...pg.elements, stampEl] }
        )
      );
      setSelectedId(stampEl.id);
      setActiveTool('select');
    },
    [commitPagesWithHistory, currentPage, currentPageIdx]
  );

  /* -------------------------------------------------------------------------- */
  /*                       Keyboard Shortcuts & Clipboard Paste                 */
  /* -------------------------------------------------------------------------- */

  useEffect(() => {
    const onPaste = async (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            e.preventDefault();
            if (pagesRef.current.length === 0) {
              await loadBaseFile(new File([blob], 'pasted-screenshot.png', { type: blob.type || 'image/png' }));
            } else {
              await addOverlayImageFile(blob, 'Pasted Overlay');
            }
            return;
          }
        }
      }
    };

    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [addOverlayImageFile, loadBaseFile]);

  const toggleFullscreen = useCallback(async () => {
    if (!isFullscreenRef.current) {
      setIsFullscreen(true);
      try {
        if (
          studioRef.current &&
          typeof studioRef.current.requestFullscreen === 'function' &&
          !document.fullscreenElement
        ) {
          await studioRef.current.requestFullscreen();
        }
      } catch {
        // CSS viewport fullscreen remains active if native browser fullscreen is unavailable
      }
    } else {
      setIsFullscreen(false);
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen();
        }
      } catch {
        // Ignore exitFullscreen errors
      }
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      const active = Boolean(document.fullscreenElement);
      if (active) {
        nativeFsActiveRef.current = true;
        setIsFullscreen(true);
      } else if (nativeFsActiveRef.current) {
        nativeFsActiveRef.current = false;
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isFullscreen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        if (e.key === 'Escape') {
          setEditingTextId(null);
          target.blur();
        }
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'f') {
        if (pagesRef.current.length > 0) {
          e.preventDefault();
          setSearchOpen(true);
        }
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        duplicateSelectedElement();
        return;
      }

      // Spacebar Hold-to-Pan
      if (e.code === 'Space') {
        e.preventDefault();
        if (!spacePressedRef.current) {
          spacePressedRef.current = true;
          setIsSpacePanning(true);
        }
        return;
      }

      // Zoom In / Out / Fit / 100% Keyboard Shortcuts (+, -, 0, 1 with or without Ctrl/Cmd)
      const isZoomInKey = e.key === '+' || e.key === '=' || e.code === 'NumpadAdd';
      const isZoomOutKey = e.key === '-' || e.key === '_' || e.code === 'NumpadSubtract';
      if (isZoomInKey) {
        e.preventDefault();
        setZoom((z) => clampZoom(z + 0.15));
        return;
      }
      if (isZoomOutKey) {
        e.preventDefault();
        setZoom((z) => clampZoom(z - 0.15));
        return;
      }
      if (e.key === '0' && (e.metaKey || e.ctrlKey || !e.shiftKey)) {
        const pg = pagesRef.current[currentPageIdx];
        if (pg) {
          e.preventDefault();
          fitZoomToPage(pg.width, pg.height);
        }
        return;
      }
      if (e.key === '1' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setZoom(1);
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedId) {
          e.preventDefault();
          deleteSelectedElement();
        }
        return;
      }

      if (e.key === 'Escape') {
        if (selectedId || editingTextId || shapesMenuOpen || addPagesMenuOpen) {
          setSelectedId(null);
          setEditingTextId(null);
          setShapesMenuOpen(false);
          setAddPagesMenuOpen(false);
          setActiveTool('select');
        } else if (isFullscreenRef.current) {
          void toggleFullscreen();
        }
        return;
      }

      if (!e.metaKey && !e.ctrlKey && !e.altKey) {
        if (e.key.toLowerCase() === 'f') {
          e.preventDefault();
          void toggleFullscreen();
          return;
        }
        const keyMap: Record<string, AnnotationToolType> = {
          v: 'select',
          a: 'arrow',
          r: 'rect',
          o: 'ellipse',
          l: 'line',
          t: 'text',
          c: 'callout',
          n: 'note',
          p: 'pen',
          h: 'highlight-box',
          e: 'eraser',
          b: 'redact',
        };
        const mapped = keyMap[e.key.toLowerCase()];
        if (mapped) {
          setActiveTool(mapped);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        spacePressedRef.current = false;
        setIsSpacePanning(false);
      }
    };

    const onBlur = () => {
      spacePressedRef.current = false;
      setIsSpacePanning(false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [
    addPagesMenuOpen,
    currentPageIdx,
    deleteSelectedElement,
    duplicateSelectedElement,
    editingTextId,
    fitZoomToPage,
    handleRedo,
    handleUndo,
    selectedId,
    shapesMenuOpen,
    toggleFullscreen,
  ]);

  // Smooth Ctrl/Cmd + Wheel or Trackpad Pinch-to-Zoom on Canvas Viewport
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.1 : -0.1;
        setZoom((z) => clampZoom(z + delta));
      }
    };
    vp.addEventListener('wheel', onWheel, { passive: false });
    return () => vp.removeEventListener('wheel', onWheel);
  }, [pages.length]);

  /* -------------------------------------------------------------------------- */
  /*                      Pointer Interactions on Canvas                        */
  /* -------------------------------------------------------------------------- */

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const logicalW = currentPage?.width || canvas.width;
    const logicalH = currentPage?.height || canvas.height;
    const scaleX = logicalW / Math.max(1, rect.width);
    const scaleY = logicalH / Math.max(1, rect.height);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const eraseAtPoint = (pt: Point) => {
    if (!currentPage) return;
    const hit = findTopmostHitElement(currentPage.elements, pt, 16 / Math.max(0.35, zoom));
    if (hit) {
      commitPagesWithHistory((prev) =>
        prev.map((pg, idx) =>
          idx !== currentPageIdx
            ? pg
            : { ...pg, elements: pg.elements.filter((el) => el.id !== hit.id) }
        )
      );
    }
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!currentPage) return;
    if (e.button !== 0 && e.button !== 1) return;
    setShapesMenuOpen(false);
    setAddPagesMenuOpen(false);
    if (editingTextId) {
      setEditingTextId(null);
    }

    const pt = getCanvasPoint(e);
    e.currentTarget.setPointerCapture(e.pointerId);

    // 0. Pan Hand tool OR Space+Drag OR Middle-Mouse Drag
    if (activeTool === 'pan' || spacePressedRef.current || e.button === 1) {
      if (e.button === 1) e.preventDefault();
      const vp = viewportRef.current;
      dragRef.current = {
        mode: 'pan',
        startPoint: pt,
        clientStart: { x: e.clientX, y: e.clientY },
        scrollStart: { x: vp?.scrollLeft ?? 0, y: vp?.scrollTop ?? 0 },
      };
      return;
    }

    // 0b. Eraser tool
    if (activeTool === 'eraser') {
      eraseAtPoint(pt);
      dragRef.current = { mode: 'erase', startPoint: pt };
      return;
    }

    // 1. Check active resize handle on already-selected element
    if (selectedElement && !selectedElement.locked) {
      const handle = hitTestHandle(selectedElement, pt, 10 / Math.max(0.25, zoom));
      if (handle) {
        dragRef.current = {
          mode: 'resize',
          startPoint: pt,
          elementId: selectedElement.id,
          handle,
          originalElement: selectedElement,
          draftElement: selectedElement,
        };
        return;
      }
    }

    // 2. Select mode: hit-test topmost element
    if (activeTool === 'select') {
      const hit = findTopmostHitElement(currentPage.elements, pt, 12 / Math.max(0.35, zoom));
      if (hit) {
        setSelectedId(hit.id);
        dragRef.current = {
          mode: 'move',
          startPoint: pt,
          elementId: hit.id,
          originalElement: hit,
          draftElement: hit,
        };
      } else {
        setSelectedId(null);
      }
      drawLiveCanvas();
      return;
    }

    // 3. Instant-click tools: Text Box, Sticky Note, or Step Callout
    if (activeTool === 'text') {
      const newText: AnnotationElement = {
        id: createAnnotationId('txt'),
        type: 'text',
        x: Math.round(pt.x),
        y: Math.round(pt.y),
        width: 260,
        height: Math.round(fontSize * 1.9 + 16),
        text: 'Type text here...',
        color: activeColor,
        fontSize,
        fontFamily,
        bold: textBold,
        italic: textItalic,
        align: textAlign,
        bgColor: textBgMode === 'dark' ? '#0F172A' : '#FFFFFF',
        bgOpacity: textBgMode === 'none' ? 0 : 0.94,
      };
      commitPagesWithHistory((prev) =>
        prev.map((pg, idx) =>
          idx !== currentPageIdx ? pg : { ...pg, elements: [...pg.elements, newText] }
        )
      );
      setSelectedId(newText.id);
      setEditingTextId(newText.id);
      setEditingDraftValue(newText.text);
      setActiveTool('select');
      return;
    }

    if (activeTool === 'note') {
      const newNote: AnnotationElement = {
        id: createAnnotationId('note'),
        type: 'note',
        x: Math.round(pt.x),
        y: Math.round(pt.y),
        width: 240,
        height: 150,
        text: 'Feedback note...',
        color: '#FEF08A',
      };
      commitPagesWithHistory((prev) =>
        prev.map((pg, idx) =>
          idx !== currentPageIdx ? pg : { ...pg, elements: [...pg.elements, newNote] }
        )
      );
      setSelectedId(newNote.id);
      setEditingTextId(newNote.id);
      setEditingDraftValue(newNote.text);
      setActiveTool('select');
      return;
    }

    if (activeTool === 'callout') {
      const nextNum = getNextCalloutNumber(currentPage.elements);
      const radius = Math.max(16, Math.round(currentPage.width * 0.015));
      const newCallout: AnnotationElement = {
        id: createAnnotationId('step'),
        type: 'callout',
        x: Math.round(pt.x),
        y: Math.round(pt.y),
        radius,
        number: nextNum,
        label: '',
        color: activeColor,
        textColor: activeColor === '#FFFFFF' ? '#0F172A' : '#FFFFFF',
      };
      commitPagesWithHistory((prev) =>
        prev.map((pg, idx) =>
          idx !== currentPageIdx ? pg : { ...pg, elements: [...pg.elements, newCallout] }
        )
      );
      setSelectedId(newCallout.id);
      setEditingTextId(newCallout.id);
      setEditingDraftValue('');
      return;
    }

    // 4. Drag-to-draw shape / markup tools
    let draft: AnnotationElement | null = null;
    if (activeTool === 'arrow' || activeTool === 'line') {
      draft = {
        id: createAnnotationId(activeTool),
        type: activeTool,
        x1: pt.x,
        y1: pt.y,
        x2: pt.x,
        y2: pt.y,
        color: activeColor,
        strokeWidth,
        ...(activeTool === 'arrow' ? { doubleHead } : {}),
      };
    } else if (activeTool === 'rect') {
      draft = {
        id: createAnnotationId('rect'),
        type: 'rect',
        x: pt.x,
        y: pt.y,
        width: 1,
        height: 1,
        color: activeColor,
        strokeWidth,
        fillOpacity: fillTint ? 0.14 : 0,
        cornerRadius: 6,
      };
    } else if (activeTool === 'ellipse') {
      draft = {
        id: createAnnotationId('oval'),
        type: 'ellipse',
        x: pt.x,
        y: pt.y,
        width: 1,
        height: 1,
        color: activeColor,
        strokeWidth,
        fillOpacity: fillTint ? 0.14 : 0,
      };
    } else if (activeTool === 'highlight-box') {
      draft = {
        id: createAnnotationId('hlbox'),
        type: 'highlight-box',
        x: pt.x,
        y: pt.y,
        width: 1,
        height: 1,
        color: highlighterColor,
      };
    } else if (activeTool === 'redact') {
      draft = {
        id: createAnnotationId('redact'),
        type: 'redact',
        x: pt.x,
        y: pt.y,
        width: 1,
        height: 1,
        mode: redactMode,
        color: '#0F172A',
      };
    } else if (activeTool === 'pen' || activeTool === 'highlighter') {
      draft = {
        id: createAnnotationId(activeTool),
        type: activeTool,
        points: [pt],
        color: activeTool === 'highlighter' ? highlighterColor : activeColor,
        strokeWidth,
      };
    }

    if (draft) {
      setSelectedId(null);
      draftRenderRef.current = draft;
      dragRef.current = {
        mode: 'create',
        startPoint: pt,
        draftElement: draft,
      };
      drawLiveCanvas();
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const active = dragRef.current;
    if (!active || !currentPage) return;

    if (active.mode === 'pan' && active.clientStart && active.scrollStart && viewportRef.current) {
      viewportRef.current.scrollLeft = active.scrollStart.x - (e.clientX - active.clientStart.x);
      viewportRef.current.scrollTop = active.scrollStart.y - (e.clientY - active.clientStart.y);
      return;
    }

    const pt = getCanvasPoint(e);
    if (active.mode === 'erase') {
      eraseAtPoint(pt);
      return;
    }

    const dx = pt.x - active.startPoint.x;
    const dy = pt.y - active.startPoint.y;

    if (active.mode === 'move' && active.originalElement) {
      active.draftElement = moveElement(active.originalElement, dx, dy);
      drawLiveCanvas();
      return;
    }

    if (active.mode === 'resize' && active.originalElement && active.handle) {
      const keepAspect =
        active.originalElement.type === 'image-overlay' ? keepAspectOnImageResize : e.shiftKey;
      active.draftElement = applyElementResize(
        active.originalElement,
        active.handle,
        dx,
        dy,
        keepAspect
      );
      drawLiveCanvas();
      return;
    }

    if (active.mode === 'create' && active.draftElement) {
      const d = active.draftElement;
      if (d.type === 'arrow' || d.type === 'line') {
        active.draftElement = { ...d, x2: pt.x, y2: pt.y };
      } else if (
        d.type === 'rect' ||
        d.type === 'ellipse' ||
        d.type === 'highlight-box' ||
        d.type === 'redact'
      ) {
        active.draftElement = { ...d, width: dx, height: dy };
      } else if (d.type === 'pen' || d.type === 'highlighter') {
        const last = d.points[d.points.length - 1];
        if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 3) {
          active.draftElement = { ...d, points: [...d.points, pt] };
        }
      }
      draftRenderRef.current = active.draftElement;
      drawLiveCanvas();
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const active = dragRef.current;
    if (!active || !currentPage) return;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (active.mode === 'pan' || active.mode === 'erase') {
      dragRef.current = null;
      return;
    }

    const pt = getCanvasPoint(e);
    const movedDist = Math.hypot(pt.x - active.startPoint.x, pt.y - active.startPoint.y);

    if (active.mode === 'move' && active.elementId && active.draftElement && movedDist > 1.5) {
      const finalized = active.draftElement;
      const targetId = active.elementId;
      commitPagesWithHistory((prev) =>
        prev.map((pg, idx) =>
          idx !== currentPageIdx
            ? pg
            : {
                ...pg,
                elements: pg.elements.map((el) => (el.id === targetId ? finalized : el)),
              }
        )
      );
    } else if (active.mode === 'resize' && active.elementId && active.draftElement && movedDist > 1.5) {
      const finalized = active.draftElement;
      const targetId = active.elementId;
      commitPagesWithHistory((prev) =>
        prev.map((pg, idx) =>
          idx !== currentPageIdx
            ? pg
            : {
                ...pg,
                elements: pg.elements.map((el) => (el.id === targetId ? finalized : el)),
              }
        )
      );
    } else if (active.mode === 'create' && active.draftElement) {
      let finalized: AnnotationElement | null = active.draftElement;

      if (finalized.type === 'arrow' || finalized.type === 'line') {
        if (Math.hypot(finalized.x2 - finalized.x1, finalized.y2 - finalized.y1) < 8) {
          finalized = null;
        }
      } else if (
        finalized.type === 'rect' ||
        finalized.type === 'ellipse' ||
        finalized.type === 'highlight-box' ||
        finalized.type === 'redact'
      ) {
        const box = normalizeBox({
          x: finalized.x,
          y: finalized.y,
          width: finalized.width,
          height: finalized.height,
        });
        if (box.width < 8 || box.height < 8) {
          finalized = null;
        } else {
          finalized = { ...finalized, x: box.x, y: box.y, width: box.width, height: box.height };
        }
      }

      if (finalized) {
        const toAdd = finalized;
        commitPagesWithHistory((prev) =>
          prev.map((pg, idx) =>
            idx !== currentPageIdx ? pg : { ...pg, elements: [...pg.elements, toAdd] }
          )
        );
        setSelectedId(toAdd.id);
      }
    }

    dragRef.current = null;
    draftRenderRef.current = null;
    drawLiveCanvas();
  };

  const handleCanvasDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!currentPage) return;
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const pt = {
      x: ((e.clientX - rect.left) * currentPage.width) / Math.max(1, rect.width),
      y: ((e.clientY - rect.top) * currentPage.height) / Math.max(1, rect.height),
    };
    const hit = findTopmostHitElement(currentPage.elements, pt, 12);
    if (hit && (hit.type === 'text' || hit.type === 'callout' || hit.type === 'note')) {
      setSelectedId(hit.id);
      setEditingTextId(hit.id);
      setEditingDraftValue(hit.type === 'callout' ? hit.label : hit.text);
    }
  };

  /* -------------------------------------------------------------------------- */
  /*                           Page Management Actions                          */
  /* -------------------------------------------------------------------------- */

  const handleAddBlankPage = (insertAfterIdx = pages.length - 1) => {
    const refPage = currentPage;
    const width = refPage?.width ?? 1240;
    const height = refPage?.height ?? 1754;
    const newPage: AnnotatedPage = {
      id: createAnnotationId('page'),
      pageNumber: 1,
      width,
      height,
      backgroundColor: '#FFFFFF',
      rotationDeg: 0,
      elements: [],
    };
    const targetIdx = Math.min(pages.length, Math.max(0, insertAfterIdx + 1));
    commitPagesWithHistory((prev) => {
      const next = [...prev];
      next.splice(targetIdx, 0, newPage);
      return renumberPages(next);
    });
    setCurrentPageIdx(targetIdx);
    setSelectedId(null);
    setAddPagesMenuOpen(false);
  };

  const handleRotatePages = (ids: Set<string>, delta: 90 | -90) => {
    commitPagesWithHistory((prev) =>
      prev.map((pg) => (ids.has(pg.id) ? rotatePageState(pg, delta) : pg))
    );
  };

  const handleDuplicatePages = (ids: Set<string>) => {
    commitPagesWithHistory((prev) => {
      const next: AnnotatedPage[] = [];
      for (const pg of prev) {
        next.push(pg);
        if (ids.has(pg.id)) {
          next.push({
            ...pg,
            id: createAnnotationId('page'),
            elements: pg.elements.map((el) => ({ ...el, id: createAnnotationId(el.type) })),
          });
        }
      }
      return renumberPages(next);
    });
  };

  const handleDeletePages = (ids: Set<string>) => {
    commitPagesWithHistory((prev) => deletePagesByIds(prev, ids));
    setCurrentPageIdx((idx) => Math.max(0, Math.min(idx, Math.max(0, pages.length - ids.size - 1))));
    setSelectedId(null);
  };

  /* -------------------------------------------------------------------------- */
  /*                               Export Actions                               */
  /* -------------------------------------------------------------------------- */

  const buildHighResExportImageMap = useCallback(
    async (targetPages: AnnotatedPage[], scaleMultiplier = 2): Promise<Map<string, CanvasImageSource>> => {
      const exportMap = new Map<string, CanvasImageSource>(imageMapRef.current);

      for (let i = 0; i < targetPages.length; i++) {
        const pg = targetPages[i];
        const baseId = pg.baseImageId;
        if (!baseId) continue;

        const pdfEntry = pdfPagesMapRef.current.get(baseId);
        if (!pdfEntry) continue;

        const cached = pdfHiResCacheRef.current.get(baseId);
        if (cached && cached.scale >= scaleMultiplier) {
          exportMap.set(baseId, cached.canvas);
          continue;
        }

        setLoadingMsg(`Rendering high-DPI page ${i + 1} of ${targetPages.length}...`);
        const rot = pg.rotationDeg ?? 0;
        const unrotatedW = rot === 90 || rot === 270 ? pg.height : pg.width;
        const unrotatedH = rot === 90 || rot === 270 ? pg.width : pg.height;
        const safeScale = Math.min(scaleMultiplier, 4200 / Math.max(1, unrotatedW, unrotatedH));
        const viewport = pdfEntry.pdfPage.getViewport({
          scale: pdfEntry.logicalPdfScale * safeScale,
        });

        const hiCanvas = document.createElement('canvas');
        hiCanvas.width = Math.max(1, Math.round(unrotatedW * safeScale));
        hiCanvas.height = Math.max(1, Math.round(unrotatedH * safeScale));
        const hiCtx = hiCanvas.getContext('2d');
        if (hiCtx) {
          hiCtx.fillStyle = '#FFFFFF';
          hiCtx.fillRect(0, 0, hiCanvas.width, hiCanvas.height);
          await pdfEntry.pdfPage.render({ canvas: hiCanvas, canvasContext: hiCtx, viewport }).promise;
          pdfHiResCacheRef.current.set(baseId, { scale: safeScale, canvas: hiCanvas });
          exportMap.set(baseId, hiCanvas);
        }
      }

      return exportMap;
    },
    []
  );

  const handleExportFormat = async (outBaseName: string, format: AnnotatorExportFormat) => {
    if (pages.length === 0) return;
    setIsLoading(true);
    setLoadingMsg(
      format === 'pdf'
        ? 'Preserving original vector PDF & lossless layers...'
        : `Preparing high-resolution ${format.toUpperCase()}...`
    );
    try {
      setSourceFileName(outBaseName);
      if (format === 'pdf') {
        const pdfBytes = await exportVectorEditedPdfBytes(
          pages,
          imageMapRef.current,
          pdfSourcesRef.current,
          rawImageBytesRef.current
        );
        downloadBlobFile(new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' }), `${outBaseName}.pdf`);
      } else if (format === 'zip') {
        const exportMap = await buildHighResExportImageMap(pages, 1.5);
        const zipBlob = await exportAnnotatedPagesToZipBlob(pages, exportMap);
        downloadBlobFile(zipBlob, `${outBaseName}-pages.zip`);
      } else if (currentPage) {
        const exportMap = await buildHighResExportImageMap([currentPage], 2);
        const imgBlob = await exportAnnotatedPageToImageBlob(currentPage, exportMap, format, 2);
        const pageSuffix = pages.length > 1 ? `-p${currentPage.pageNumber}` : '';
        downloadBlobFile(imgBlob, `${outBaseName}${pageSuffix}.${format}`);
      }
      setExportModalOpen(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setIsLoading(false);
      setLoadingMsg('');
    }
  };

  const handleExportSelectedPdf = async (selectedIds: Set<string>) => {
    const subset = pages.filter((p) => selectedIds.has(p.id));
    if (subset.length === 0) return;
    setIsLoading(true);
    setLoadingMsg(`Exporting ${subset.length} lossless page(s)...`);
    try {
      const pdfBytes = await exportVectorEditedPdfBytes(
        subset,
        imageMapRef.current,
        pdfSourcesRef.current,
        rawImageBytesRef.current
      );
      downloadBlobFile(
        new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' }),
        `${sourceFileName}-selected.pdf`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to export selected pages.');
    } finally {
      setIsLoading(false);
      setLoadingMsg('');
    }
  };

  const handleCopyCurrentPage = async () => {
    if (!currentPage) return;
    try {
      const blob = await exportAnnotatedPageToImageBlob(currentPage, imageMapRef.current, 'png');
      if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        setCopiedNotice(true);
        setTimeout(() => setCopiedNotice(false), 2000);
      } else {
        setErrorMsg('Clipboard image copy is not supported in this browser; please use Export.');
      }
    } catch {
      setErrorMsg('Could not copy image to clipboard. Try Download PNG instead.');
    }
  };

  const handlePrintPages = () => {
    if (pages.length === 0) return;
    const dataUrls = pages.map((pg) =>
      renderAnnotatedPageToCanvas(pg, imageMapRef.current, null, null).toDataURL('image/png')
    );
    const html = `<!doctype html><html><head><title>${sourceFileName}</title><style>@page{margin:0}body{margin:0;background:#fff}img{width:100%;height:auto;display:block;page-break-after:always}img:last-child{page-break-after:auto}</style></head><body>${dataUrls
      .map((u) => `<img src="${u}" />`)
      .join('')}</body></html>`;
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.srcdoc = html;
    document.body.appendChild(iframe);
    iframe.onload = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } finally {
        setTimeout(() => {
          if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        }, 60_000);
      }
    };
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    if (
      pages.length > 0 &&
      (file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|svg)$/i.test(file.name))
    ) {
      await addOverlayImageFile(file, file.name);
    } else if (pages.length > 0 && file.name.toLowerCase().endsWith('.pdf')) {
      await appendPagesFromFile(file);
    } else {
      await loadBaseFile(file);
    }
  };

  const isShapeActive =
    activeTool === 'arrow' || activeTool === 'line' || activeTool === 'rect' || activeTool === 'ellipse';
  const isDrawActive = activeTool === 'pen' || activeTool === 'highlighter' || activeTool === 'eraser';

  return (
    <div
      ref={studioRef}
      className={
        isFullscreen
          ? 'fixed inset-0 z-[45] w-screen h-screen bg-white dark:bg-slate-950 flex flex-col overflow-hidden'
          : 'w-full space-y-4'
      }
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingFile(true);
      }}
      onDragLeave={() => setIsDraggingFile(false)}
      onDrop={handleDrop}
    >
      {/* Hidden File Inputs */}
      <input
        ref={baseFileInputRef}
        type="file"
        accept="application/pdf,.pdf,image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void loadBaseFile(f);
          e.target.value = '';
        }}
      />
      <input
        ref={mergeFileInputRef}
        type="file"
        accept="application/pdf,.pdf,image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void appendPagesFromFile(f);
          e.target.value = '';
        }}
      />
      <input
        ref={overlayFileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void addOverlayImageFile(f, f.name);
          e.target.value = '';
        }}
      />

      {/* Empty Landing Dropzone */}
      {pages.length === 0 ? (
        <div
          className={`relative rounded-3xl border-2 border-dashed p-8 sm:p-12 text-center transition-all bg-white dark:bg-slate-900/90 shadow-xs ${
            isFullscreen ? 'flex-1 m-4 sm:m-6 flex flex-col justify-center overflow-y-auto' : ''
          } ${
            isDraggingFile
              ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/30 scale-[1.005]'
              : 'border-slate-300 dark:border-slate-700'
          }`}
        >
          <div className="flex justify-end mb-4 sm:mb-0 sm:absolute sm:top-5 sm:right-5">
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-emerald-500 text-xs font-medium text-slate-700 dark:text-slate-200 transition cursor-pointer"
              title={isFullscreen ? 'Exit Full Screen (F / Esc)' : 'Full Screen Studio (F)'}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Expand className="w-3.5 h-3.5 text-emerald-600" />}
              <span>{isFullscreen ? 'Exit Full Screen' : 'Full Screen'}</span>
            </button>
          </div>
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <Sparkles className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
                Edit, Sign, Annotate &amp; Organize PDFs or Pictures — Free &amp; Private
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                Add text, sign electronically, stamp, whiteout or blur sensitive info, highlight, search PDF text,{' '}
                <strong className="text-slate-700 dark:text-slate-200">
                  overlay another picture and mark across both
                </strong>
                , and merge or split pages — 100% locally on your device.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => baseFileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold shadow-sm transition cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Upload PDF or Picture to Edit</span>
              </button>

              <button
                type="button"
                onClick={() => createBlankBoard('portrait')}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-medium transition cursor-pointer"
              >
                <FilePlus2 className="w-4 h-4 text-emerald-600" />
                <span>Start Blank Document</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-slate-400 dark:text-slate-500 pt-1">
              <span>Zero Sign-Up &amp; Zero Paywall</span>
              <span>•</span>
              <span>100% Browser Processing</span>
              <span>•</span>
              <span>
                Press <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono">Ctrl+V</kbd> to paste screenshot
              </span>
            </div>
          </div>

          {isLoading && (
            <div className="mt-6 text-xs font-medium text-emerald-600 dark:text-emerald-400 animate-pulse">
              {loadingMsg || 'Loading document...'}
            </div>
          )}
          {errorMsg && (
            <div className="mt-4 max-w-md mx-auto p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {errorMsg}
            </div>
          )}
        </div>
      ) : (
        /* Full PDFServices-Inspired Studio Container */
        <div
          className={
            isFullscreen
              ? 'flex-1 min-h-0 bg-white dark:bg-slate-950 flex flex-col overflow-hidden'
              : 'rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-sm overflow-hidden flex flex-col'
          }
        >
          {/* 1. Slim Top Document Action Header */}
          <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => baseFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-emerald-500 transition cursor-pointer"
                title="Open a different PDF or Picture"
              >
                <Upload className="w-3.5 h-3.5 text-emerald-600" />
                <span className="hidden sm:inline">Open</span>
              </button>

              <button
                type="button"
                onClick={() => mergeFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-emerald-500 transition cursor-pointer"
                title="Merge / append pages from another PDF or image"
              >
                <FolderPlus className="w-3.5 h-3.5 text-brand-500" />
                <span className="hidden md:inline">Merge PDF</span>
              </button>

              <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 mx-0.5" />

              <button
                type="button"
                onClick={handleUndo}
                disabled={history.length === 0}
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 disabled:opacity-35 transition cursor-pointer disabled:cursor-not-allowed"
                title="Undo (Ctrl+Z)"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Undo</span>
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={redoStack.length === 0}
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 disabled:opacity-35 transition cursor-pointer disabled:cursor-not-allowed"
                title="Redo (Ctrl+Shift+Z)"
              >
                <Redo2 className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Redo</span>
              </button>

              <span className="hidden xl:inline-block text-xs font-mono text-slate-400 pl-2 truncate max-w-[200px]">
                {sourceFileName}.pdf
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setManagePagesOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900 transition cursor-pointer"
              >
                <LayoutGrid className="w-3.5 h-3.5 text-brand-500" />
                <span className="hidden sm:inline">Manage Pages</span>
              </button>

              <button
                type="button"
                onClick={() => setSearchOpen((s) => !s)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                  searchOpen
                    ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900'
                }`}
                title="Search document text (Ctrl+F)"
              >
                <Search className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Search</span>
              </button>

              <button
                type="button"
                onClick={handlePrintPages}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 transition cursor-pointer hidden sm:inline-flex"
                title="Print Document"
              >
                <Printer className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setShowLayersPanel((s) => !s)}
                className={`p-1.5 rounded-lg border text-xs transition cursor-pointer ${
                  showLayersPanel
                    ? 'bg-brand-50 dark:bg-brand-950/60 border-brand-200 dark:border-brand-800 text-brand-600 dark:text-brand-400'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900'
                }`}
                title="Toggle Layers Sidebar"
              >
                <Layers className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition cursor-pointer ${
                  isFullscreen
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900'
                }`}
                title={isFullscreen ? 'Exit Full Screen (F / Esc)' : 'Full Screen Playground (F)'}
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Expand className="w-3.5 h-3.5" />}
                <span className="hidden md:inline">{isFullscreen ? 'Exit Full' : 'Full Screen'}</span>
              </button>

              <button
                type="button"
                onClick={() => setExportModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white shadow-xs transition cursor-pointer"
              >
                <span>Done</span>
                <Check className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* 2. Primary Horizontal Editing Ribbon (PDFServices-style Icons + Labels) */}
          <div className="px-3 py-1.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 flex items-center gap-1 overflow-x-auto text-[11px]">
            {[
              { id: 'select' as const, label: 'Select', icon: MousePointer2, shortcut: 'V' },
              { id: 'text' as const, label: 'Add Text', icon: Type, shortcut: 'T' },
            ].map((item) => {
              const Icon = item.icon;
              const active = activeTool === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTool(item.id)}
                  title={`${item.label} (${item.shortcut})`}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium shrink-0 transition cursor-pointer ${
                    active
                      ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setSignModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium shrink-0 text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition cursor-pointer"
              title="Draw, Type, or Upload Signature"
            >
              <PenTool className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Sign</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTool(isDrawActive ? activeTool : 'pen')}
              title="Freehand Marker / Highlighter / Eraser (P)"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium shrink-0 transition cursor-pointer ${
                isDrawActive
                  ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
              }`}
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Draw</span>
            </button>

            {/* Shapes Group Selector */}
            <div className="relative shrink-0">
              <div className="inline-flex items-center">
                <button
                  type="button"
                  onClick={() => setActiveTool(activeShapeTool)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-l-lg font-medium transition cursor-pointer ${
                    isShapeActive
                      ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                  }`}
                >
                  {activeShapeTool === 'arrow' ? (
                    <MoveUpRight className="w-3.5 h-3.5" />
                  ) : activeShapeTool === 'line' ? (
                    <Minus className="w-3.5 h-3.5" />
                  ) : activeShapeTool === 'rect' ? (
                    <Square className="w-3.5 h-3.5" />
                  ) : (
                    <Circle className="w-3.5 h-3.5" />
                  )}
                  <span className="capitalize">{activeShapeTool === 'ellipse' ? 'Circle' : activeShapeTool}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShapesMenuOpen((o) => !o)}
                  className={`px-1 py-1.5 rounded-r-lg transition cursor-pointer ${
                    isShapeActive
                      ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                      : 'text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                  }`}
                  title="Choose shape"
                >
                  <ChevronDown className="w-3 h-3" />
                </button>
              </div>

              {shapesMenuOpen && (
                <div className="fixed sm:absolute left-4 sm:left-0 top-auto mt-1 w-40 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-xl p-1 z-40">
                  {(
                    [
                      { id: 'arrow', label: 'Arrow', icon: MoveUpRight },
                      { id: 'rect', label: 'Box / Rect', icon: Square },
                      { id: 'ellipse', label: 'Circle / Oval', icon: Circle },
                      { id: 'line', label: 'Straight Line', icon: Minus },
                    ] as const
                  ).map((sh) => {
                    const Icon = sh.icon;
                    return (
                      <button
                        key={sh.id}
                        type="button"
                        onClick={() => {
                          setActiveShapeTool(sh.id);
                          setActiveTool(sh.id);
                          setShapesMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-left text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900 cursor-pointer"
                      >
                        <Icon className="w-3.5 h-3.5 text-brand-500" />
                        <span>{sh.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setActiveTool('highlight-box')}
              title="Highlight Text Box (H)"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium shrink-0 transition cursor-pointer ${
                activeTool === 'highlight-box'
                  ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
              }`}
            >
              <Highlighter className="w-3.5 h-3.5 text-amber-500" />
              <span>Highlight</span>
            </button>

            <button
              type="button"
              onClick={() => setStampModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium shrink-0 text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition cursor-pointer"
              title="Place Official or Custom Stamp"
            >
              <Stamp className="w-3.5 h-3.5" />
              <span>Stamp</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTool('note')}
              title="Sticky Note Comment (N)"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium shrink-0 transition cursor-pointer ${
                activeTool === 'note'
                  ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
              }`}
            >
              <StickyNote className="w-3.5 h-3.5 text-amber-500" />
              <span>Note</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTool('callout')}
              title="Numbered Step Callout (C)"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium shrink-0 transition cursor-pointer ${
                activeTool === 'callout'
                  ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
              }`}
            >
              <Hash className="w-3.5 h-3.5" />
              <span>Steps</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTool('redact')}
              title="Whiteout / Blur / Blackout Sensitive Info (B)"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium shrink-0 transition cursor-pointer ${
                activeTool === 'redact'
                  ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
              }`}
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>Whiteout</span>
            </button>

            <button
              type="button"
              onClick={() => overlayFileInputRef.current?.click()}
              title="Place another Picture on top so you can mark over both (or Ctrl+V)"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-semibold shrink-0 text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/60 border border-sky-200/80 dark:border-sky-800/80 hover:bg-sky-100 dark:hover:bg-sky-900/70 transition cursor-pointer ml-1"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              <span>+ Picture</span>
            </button>
          </div>

          {/* 3. Contextual Formatting Sub-Toolbar */}
          <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-wrap items-center gap-3 text-xs">
            {/* Draw Sub-Modes (Marker, Highlighter, Eraser) */}
            {isDrawActive && (
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900 p-0.5 rounded-lg">
                {(
                  [
                    { id: 'pen', label: 'Marker', icon: Pencil },
                    { id: 'highlighter', label: 'Highlighter', icon: Highlighter },
                    { id: 'eraser', label: 'Eraser', icon: Eraser },
                  ] as const
                ).map((dm) => {
                  const Icon = dm.icon;
                  return (
                    <button
                      key={dm.id}
                      type="button"
                      onClick={() => setActiveTool(dm.id)}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
                        activeTool === dm.id
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-500'
                      }`}
                    >
                      <Icon className="w-3 h-3" />
                      <span>{dm.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Color Swatches */}
            {selectedElement?.type !== 'image-overlay' &&
              activeTool !== 'redact' &&
              activeTool !== 'eraser' && (
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-medium text-slate-400">Color</span>
                  {(activeTool === 'highlighter' ||
                  activeTool === 'highlight-box' ||
                  selectedElement?.type === 'highlighter' ||
                  selectedElement?.type === 'highlight-box'
                    ? HIGHLIGHTER_COLOR_PRESETS
                    : FEEDBACK_COLOR_PRESETS
                  ).map((preset) => {
                    const currentClr =
                      selectedElement && 'color' in selectedElement
                        ? selectedElement.color
                        : activeTool === 'highlighter' || activeTool === 'highlight-box'
                        ? highlighterColor
                        : activeColor;
                    const isActive = currentClr.toLowerCase() === preset.value.toLowerCase();
                    return (
                      <button
                        key={preset.value}
                        type="button"
                        onClick={() => {
                          if (
                            activeTool === 'highlighter' ||
                            activeTool === 'highlight-box' ||
                            selectedElement?.type === 'highlighter' ||
                            selectedElement?.type === 'highlight-box'
                          ) {
                            setHighlighterColor(preset.value);
                          } else {
                            setActiveColor(preset.value);
                          }
                          if (selectedElement && 'color' in selectedElement) {
                            updateElementById(selectedElement.id, { color: preset.value });
                          }
                        }}
                        className={`w-5 h-5 rounded-full border transition cursor-pointer ${
                          isActive
                            ? 'ring-2 ring-brand-500 ring-offset-1 dark:ring-offset-slate-950 scale-110'
                            : 'border-slate-300 dark:border-slate-700'
                        }`}
                        style={{ backgroundColor: preset.value }}
                        title={preset.name}
                      />
                    );
                  })}
                  <input
                    type="color"
                    value={
                      selectedElement && 'color' in selectedElement
                        ? selectedElement.color
                        : activeTool === 'highlighter' || activeTool === 'highlight-box'
                        ? highlighterColor
                        : activeColor
                    }
                    onChange={(e) => {
                      const clr = e.target.value;
                      if (activeTool === 'highlighter' || activeTool === 'highlight-box') {
                        setHighlighterColor(clr);
                      } else {
                        setActiveColor(clr);
                      }
                      if (selectedElement && 'color' in selectedElement) {
                        updateElementById(selectedElement.id, { color: clr }, false);
                      }
                    }}
                    className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                    title="Custom Color"
                  />
                </div>
              )}

            {/* Stroke Size */}
            {(isShapeActive ||
              activeTool === 'pen' ||
              activeTool === 'highlighter' ||
              (selectedElement &&
                'strokeWidth' in selectedElement)) && (
              <div className="flex items-center gap-2 border-l border-slate-200 dark:border-slate-800 pl-3">
                <span className="text-[11px] text-slate-400">Size</span>
                <input
                  type="range"
                  min={2}
                  max={14}
                  value={
                    selectedElement && 'strokeWidth' in selectedElement
                      ? selectedElement.strokeWidth
                      : strokeWidth
                  }
                  onChange={(e) => {
                    const sw = Number(e.target.value);
                    setStrokeWidth(sw);
                    if (selectedElement && 'strokeWidth' in selectedElement) {
                      updateElementById(selectedElement.id, { strokeWidth: sw }, false);
                    }
                  }}
                  className="w-20 accent-emerald-600 cursor-pointer"
                />
                <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300 w-7">
                  {selectedElement && 'strokeWidth' in selectedElement
                    ? selectedElement.strokeWidth
                    : strokeWidth}
                  px
                </span>
              </div>
            )}

            {/* Fill Tint & Double Arrow */}
            {(activeTool === 'rect' ||
              activeTool === 'ellipse' ||
              selectedElement?.type === 'rect' ||
              selectedElement?.type === 'ellipse') && (
              <button
                type="button"
                onClick={() => {
                  const nextTint = !(selectedElement && 'fillOpacity' in selectedElement
                    ? selectedElement.fillOpacity > 0
                    : fillTint);
                  setFillTint(nextTint);
                  if (
                    selectedElement &&
                    (selectedElement.type === 'rect' || selectedElement.type === 'ellipse')
                  ) {
                    updateElementById(selectedElement.id, { fillOpacity: nextTint ? 0.14 : 0 });
                  }
                }}
                className={`px-2 py-1 rounded-md border text-[11px] font-medium cursor-pointer transition ${
                  (selectedElement && 'fillOpacity' in selectedElement
                    ? selectedElement.fillOpacity > 0
                    : fillTint)
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                Fill Tint
              </button>
            )}

            {(activeTool === 'arrow' || selectedElement?.type === 'arrow') && (
              <button
                type="button"
                onClick={() => {
                  const nextDouble = !(selectedElement?.type === 'arrow'
                    ? selectedElement.doubleHead
                    : doubleHead);
                  setDoubleHead(nextDouble);
                  if (selectedElement?.type === 'arrow') {
                    updateElementById(selectedElement.id, { doubleHead: nextDouble });
                  }
                }}
                className={`px-2 py-1 rounded-md border text-[11px] font-medium cursor-pointer transition ${
                  (selectedElement?.type === 'arrow' ? selectedElement.doubleHead : doubleHead)
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                Double Arrow
              </button>
            )}

            {/* Full PDFServices-Style Text Controls */}
            {(activeTool === 'text' || selectedElement?.type === 'text') && (
              <div className="flex flex-wrap items-center gap-1.5 border-l border-slate-200 dark:border-slate-800 pl-3">
                <select
                  value={selectedElement?.type === 'text' ? selectedElement.fontFamily || fontFamily : fontFamily}
                  onChange={(e) => {
                    const ff = e.target.value;
                    setFontFamily(ff);
                    if (selectedElement?.type === 'text') {
                      updateElementById(selectedElement.id, { fontFamily: ff });
                    }
                  }}
                  className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
                >
                  {PDF_TEXT_FONT_FAMILIES.map((f) => (
                    <option key={f.label} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>

                <input
                  type="number"
                  min={10}
                  max={72}
                  value={selectedElement?.type === 'text' ? selectedElement.fontSize : fontSize}
                  onChange={(e) => {
                    const fs = Math.max(10, Math.min(72, Number(e.target.value) || 20));
                    setFontSize(fs);
                    if (selectedElement?.type === 'text') {
                      updateElementById(selectedElement.id, { fontSize: fs });
                    }
                  }}
                  className="w-12 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-transparent font-mono text-[11px]"
                />

                <button
                  type="button"
                  onClick={() => {
                    const nextB = !(selectedElement?.type === 'text' ? selectedElement.bold : textBold);
                    setTextBold(nextB);
                    if (selectedElement?.type === 'text') {
                      updateElementById(selectedElement.id, { bold: nextB });
                    }
                  }}
                  className={`px-2 py-0.5 rounded border font-bold text-[11px] cursor-pointer ${
                    (selectedElement?.type === 'text' ? selectedElement.bold : textBold)
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-transparent'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  B
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextI = !(selectedElement?.type === 'text' ? !!selectedElement.italic : textItalic);
                    setTextItalic(nextI);
                    if (selectedElement?.type === 'text') {
                      updateElementById(selectedElement.id, { italic: nextI });
                    }
                  }}
                  className={`px-2 py-0.5 rounded border italic font-serif text-[11px] cursor-pointer ${
                    (selectedElement?.type === 'text' ? selectedElement.italic : textItalic)
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-transparent'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  I
                </button>

                <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded overflow-hidden">
                  {(
                    [
                      { id: 'left', icon: AlignLeft },
                      { id: 'center', icon: AlignCenter },
                      { id: 'right', icon: AlignRight },
                    ] as const
                  ).map((al) => {
                    const Icon = al.icon;
                    const curAl = selectedElement?.type === 'text' ? selectedElement.align || 'left' : textAlign;
                    return (
                      <button
                        key={al.id}
                        type="button"
                        onClick={() => {
                          setTextAlign(al.id);
                          if (selectedElement?.type === 'text') {
                            updateElementById(selectedElement.id, { align: al.id });
                          }
                        }}
                        className={`p-1 cursor-pointer ${
                          curAl === al.id ? 'bg-slate-200 dark:bg-slate-700' : ''
                        }`}
                      >
                        <Icon className="w-3 h-3" />
                      </button>
                    );
                  })}
                </div>

                <select
                  value={
                    selectedElement?.type === 'text'
                      ? selectedElement.bgOpacity === 0
                        ? 'none'
                        : selectedElement.bgColor === '#0F172A'
                        ? 'dark'
                        : 'white'
                      : textBgMode
                  }
                  onChange={(e) => {
                    const mode = e.target.value as 'white' | 'dark' | 'none';
                    setTextBgMode(mode);
                    if (selectedElement?.type === 'text') {
                      updateElementById(selectedElement.id, {
                        bgColor: mode === 'dark' ? '#0F172A' : '#FFFFFF',
                        bgOpacity: mode === 'none' ? 0 : 0.94,
                      });
                    }
                  }}
                  className="px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
                >
                  <option value="none">No Card Fill</option>
                  <option value="white">White Card</option>
                  <option value="dark">Dark Card</option>
                </select>
              </div>
            )}

            {/* Whiteout / Redact Mode */}
            {(activeTool === 'redact' || selectedElement?.type === 'redact') && (
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-slate-400">Cover Mode</span>
                {(
                  [
                    { id: 'whiteout', label: 'Whiteout (Cover Text)' },
                    { id: 'pixelate', label: 'Blur / Pixelate' },
                    { id: 'solid', label: 'Solid Black' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setRedactMode(m.id);
                      if (selectedElement?.type === 'redact') {
                        updateElementById(selectedElement.id, { mode: m.id });
                      }
                    }}
                    className={`px-2.5 py-0.5 rounded border text-[11px] font-medium cursor-pointer ${
                      (selectedElement?.type === 'redact' ? selectedElement.mode : redactMode) === m.id
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-transparent'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            )}

            {/* Overlay Picture / Signature Styling */}
            {selectedElement?.type === 'image-overlay' && (
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-slate-400">Opacity</span>
                  <input
                    type="range"
                    min={20}
                    max={100}
                    value={Math.round((selectedElement.opacity ?? 1) * 100)}
                    onChange={(e) =>
                      updateElementById(selectedElement.id, { opacity: Number(e.target.value) / 100 }, false)
                    }
                    className="w-20 accent-emerald-600 cursor-pointer"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-slate-400">
                    Round ({selectedElement.borderRadius}px)
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={40}
                    value={selectedElement.borderRadius}
                    onChange={(e) =>
                      updateElementById(selectedElement.id, { borderRadius: Number(e.target.value) }, false)
                    }
                    className="w-16 accent-emerald-600 cursor-pointer"
                  />
                </div>
                <label className="inline-flex items-center gap-1 text-[11px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={keepAspectOnImageResize}
                    onChange={(e) => setKeepAspectOnImageResize(e.target.checked)}
                    className="rounded accent-emerald-600"
                  />
                  <span>Lock Aspect</span>
                </label>
                <button
                  type="button"
                  onClick={() => updateElementById(selectedElement.id, { shadow: !selectedElement.shadow })}
                  className={`px-2 py-0.5 rounded border text-[11px] cursor-pointer ${
                    selectedElement.shadow ? 'bg-emerald-50 border-emerald-300 text-emerald-700' : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  Shadow
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateElementById(selectedElement.id, {
                      borderWidth: selectedElement.borderWidth > 0 ? 0 : 3,
                    })
                  }
                  className={`px-2 py-0.5 rounded border text-[11px] cursor-pointer ${
                    selectedElement.borderWidth > 0 ? 'bg-emerald-50 border-emerald-300 text-emerald-700' : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  Frame
                </button>
                {selectedElement.borderWidth > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-700">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-slate-400">Width</span>
                      <input
                        type="range"
                        min={0.2}
                        max={24}
                        step={0.1}
                        value={selectedElement.borderWidth}
                        onChange={(e) =>
                          updateElementById(
                            selectedElement.id,
                            { borderWidth: Math.round(Number(e.target.value) * 10) / 10 },
                            false
                          )
                        }
                        className="w-20 accent-emerald-600 cursor-pointer"
                      />
                      <input
                        type="number"
                        min={0.1}
                        max={24}
                        step={0.1}
                        value={Number(selectedElement.borderWidth.toFixed(1))}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          if (!Number.isNaN(v)) {
                            updateElementById(
                              selectedElement.id,
                              { borderWidth: Math.max(0.1, Math.min(24, Math.round(v * 10) / 10)) },
                              false
                            );
                          }
                        }}
                        className="w-14 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-mono text-slate-700 dark:text-slate-200"
                        title="Exact frame width in px (e.g. 0.5, 0.6, 0.7)"
                      />
                      <span className="text-[10px] text-slate-400">px</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-[11px] text-slate-400">Color</span>
                      {['#0EA5E9', '#EF4444', '#10B981', '#F59E0B', '#0F172A', '#FFFFFF'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => updateElementById(selectedElement.id, { borderColor: c })}
                          className={`w-4 h-4 rounded-full border cursor-pointer transition ${
                            selectedElement.borderColor.toLowerCase() === c.toLowerCase()
                              ? 'ring-2 ring-emerald-500 ring-offset-1 dark:ring-offset-slate-900 border-slate-400'
                              : 'border-slate-300 dark:border-slate-600'
                          }`}
                          style={{ backgroundColor: c }}
                          title={`Frame color ${c}`}
                        />
                      ))}
                      <input
                        type="color"
                        value={selectedElement.borderColor}
                        onChange={(e) =>
                          updateElementById(selectedElement.id, { borderColor: e.target.value }, false)
                        }
                        className="w-6 h-5 p-0 border border-slate-300 dark:border-slate-600 rounded cursor-pointer bg-transparent"
                        title="Custom frame color"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Quick Selection Actions (Z-Order, Duplicate, Delete) */}
            {selectedElement && (
              <div className="ml-auto flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    commitPagesWithHistory((prev) =>
                      prev.map((pg, idx) =>
                        idx !== currentPageIdx
                          ? pg
                          : { ...pg, elements: reorderElement(pg.elements, selectedElement.id, 'forward') }
                      )
                    )
                  }
                  className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                  title="Bring Forward"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    commitPagesWithHistory((prev) =>
                      prev.map((pg, idx) =>
                        idx !== currentPageIdx
                          ? pg
                          : { ...pg, elements: reorderElement(pg.elements, selectedElement.id, 'backward') }
                      )
                    )
                  }
                  className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                  title="Send Backward"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={duplicateSelectedElement}
                  className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                  title="Duplicate (Ctrl+D)"
                >
                  <CopyPlus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={deleteSelectedElement}
                  className="p-1 rounded hover:bg-rose-50 dark:hover:bg-rose-950/60 text-rose-600 dark:text-rose-400 cursor-pointer"
                  title="Delete (Backspace)"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Search Document Bar (PDFServices-style) */}
          {searchOpen && (
            <div className="px-3 py-2 bg-amber-50/80 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800/70 flex flex-wrap items-center gap-2 text-xs">
              <Search className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setActiveMatchIdx(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    jumpToSearchMatch(activeMatchIdx + (e.shiftKey ? -1 : 1));
                  }
                }}
                placeholder="Search text inside PDF pages & text annotations..."
                className="flex-1 min-w-[200px] px-2.5 py-1 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 text-xs focus:outline-none"
              />
              <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                {searchMatches.length === 0
                  ? '0 of 0'
                  : `${(activeMatchIdx % searchMatches.length) + 1} of ${searchMatches.length}`}
              </span>
              <button
                type="button"
                disabled={searchMatches.length === 0}
                onClick={() => jumpToSearchMatch(activeMatchIdx - 1)}
                className="px-2 py-1 rounded border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={searchMatches.length === 0}
                onClick={() => jumpToSearchMatch(activeMatchIdx + 1)}
                className="px-2 py-1 rounded border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  setSearchQuery('');
                }}
                className="px-2 py-1 text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}

          {/* Inline Text / Sticky Note / Step Callout Editor */}
          {editingTextId &&
            selectedElement &&
            (selectedElement.type === 'text' ||
              selectedElement.type === 'note' ||
              selectedElement.type === 'callout') && (
              <div className="px-3 py-2 bg-emerald-50/80 dark:bg-emerald-950/40 border-b border-emerald-200 dark:border-emerald-800/70 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  {selectedElement.type === 'text'
                    ? 'Edit Text:'
                    : selectedElement.type === 'note'
                    ? 'Edit Note:'
                    : `Step #${selectedElement.number} Label:`}
                </span>
                <input
                  type="text"
                  autoFocus
                  value={editingDraftValue}
                  placeholder={
                    selectedElement.type === 'callout'
                      ? 'Optional label beside step badge...'
                      : 'Type text...'
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    setEditingDraftValue(val);
                    if (selectedElement.type === 'callout') {
                      updateElementById(selectedElement.id, { label: val }, false);
                    } else {
                      updateElementById(selectedElement.id, { text: val }, false);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === 'Escape') {
                      setEditingTextId(null);
                    }
                  }}
                  className="flex-1 min-w-[220px] px-2.5 py-1 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
                <button
                  type="button"
                  onClick={() => setEditingTextId(null)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700 text-white text-xs font-medium cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Done</span>
                </button>
              </div>
            )}

          {/* 4. Studio Body: Left Pages Sidebar + Interactive Center Canvas + Right Layers */}
          <div
            className={
              isFullscreen
                ? 'flex flex-col md:flex-row flex-1 min-h-0 relative'
                : 'flex flex-col md:flex-row min-h-[580px] max-h-[76vh] relative'
            }
          >
            {/* Left Page Thumbnails Rail (PDFServices-style) */}
            {showPagesRail && (
              <div className="w-full md:w-44 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 flex flex-col max-h-40 md:max-h-none shrink-0">
                <div className="p-2 border-b border-slate-200 dark:border-slate-800 relative flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => setAddPagesMenuOpen((o) => !o)}
                    className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Add pages</span>
                    <ChevronDown className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPagesRail(false)}
                    className="p-1 text-slate-400 hover:text-slate-700 hidden md:inline-flex cursor-pointer"
                    title="Hide pages rail"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>

                  {addPagesMenuOpen && (
                    <div className="absolute left-2 top-full mt-1 w-40 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-xl p-1 z-40 text-xs">
                      <button
                        type="button"
                        onClick={() => handleAddBlankPage(currentPageIdx)}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900 cursor-pointer"
                      >
                        Blank page here
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAddPagesMenuOpen(false);
                          mergeFileInputRef.current?.click();
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900 cursor-pointer"
                      >
                        From PDF / Image...
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex-1 overflow-x-auto md:overflow-y-auto p-2 flex md:flex-col gap-2">
                  {pages.map((pg, idx) => {
                    const isActive = idx === currentPageIdx;
                    return (
                      <div
                        key={pg.id}
                        onClick={() => {
                          setCurrentPageIdx(idx);
                          setSelectedId(null);
                        }}
                        className={`group shrink-0 w-24 md:w-full rounded-xl p-1.5 border-2 cursor-pointer transition bg-white dark:bg-slate-950 ${
                          isActive
                            ? 'border-emerald-600 ring-2 ring-emerald-500/20'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
                        }`}
                      >
                        <div className="aspect-[3/4] rounded-lg bg-slate-100 dark:bg-slate-900 flex items-center justify-center overflow-hidden">
                          {thumbs[pg.id] ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={thumbs[pg.id]} alt={`Page ${idx + 1}`} className="max-h-full max-w-full object-contain" />
                          ) : (
                            <span className="text-[11px] text-slate-400">{idx + 1}</span>
                          )}
                        </div>
                        <div className="mt-1 px-0.5 flex items-center justify-between text-[10px]">
                          <span className="font-mono font-semibold text-slate-500">
                            {idx + 1}
                          </span>
                          <div
                            className="hidden group-hover:flex items-center gap-0.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => handleRotatePages(new Set([pg.id]), 90)}
                              className="p-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
                              title="Rotate 90°"
                            >
                              <RotateCw className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => commitPagesWithHistory((p) => duplicatePageAt(p, idx))}
                              className="p-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
                              title="Duplicate page"
                            >
                              <CopyPlus className="w-3 h-3" />
                            </button>
                            {pages.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleDeletePages(new Set([pg.id]))}
                                className="p-0.5 rounded hover:bg-rose-50 text-rose-500 cursor-pointer"
                                title="Delete page"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Center Viewport + Floating Bottom Navigation Pill */}
            <div className="flex-1 relative flex flex-col overflow-hidden bg-[#EEF2F6] dark:bg-[#0B0F17]">
              {!showPagesRail && (
                <button
                  type="button"
                  onClick={() => setShowPagesRail(true)}
                  className="absolute top-3 left-3 z-20 px-2.5 py-1 rounded-lg bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 text-[11px] font-medium shadow-sm cursor-pointer"
                >
                  Show Pages ({pages.length})
                </button>
              )}

              <div
                ref={viewportRef}
                className={`flex-1 overflow-auto p-4 sm:p-8 ${
                  isDraggingFile ? 'ring-2 ring-inset ring-emerald-500' : ''
                }`}
              >
                {currentPage && (
                  <div className="min-w-full w-max flex justify-center">
                    <div
                      className="relative shadow-xl border border-slate-300/80 dark:border-slate-800 bg-white shrink-0 mb-14"
                      style={{
                        width: Math.round(currentPage.width * zoom),
                        height: Math.round(currentPage.height * zoom),
                      }}
                    >
                      <canvas
                        ref={canvasRef}
                        onPointerDown={handleCanvasPointerDown}
                        onPointerMove={handleCanvasPointerMove}
                        onPointerUp={handleCanvasPointerUp}
                        onDoubleClick={handleCanvasDoubleClick}
                        className={`w-full h-full touch-none block ${
                          activeTool === 'pan' || isSpacePanning
                            ? 'cursor-grab active:cursor-grabbing'
                            : activeTool === 'select'
                            ? 'cursor-default'
                            : 'cursor-crosshair'
                        }`}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Floating Bottom-Center Dark Pill (PDFServices-style Page & Zoom Controls) */}
              {currentPage && (
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-slate-900/90 text-white shadow-xl backdrop-blur-md text-xs">
                  <button
                    type="button"
                    disabled={currentPageIdx === 0}
                    onClick={() => {
                      setCurrentPageIdx((i) => Math.max(0, i - 1));
                      setSelectedId(null);
                    }}
                    className="p-1 rounded-full hover:bg-white/15 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                    title="Previous Page"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-1.5 font-mono text-[11px] tabular-nums">
                    {currentPageIdx + 1} / {pages.length}
                  </span>
                  <button
                    type="button"
                    disabled={currentPageIdx >= pages.length - 1}
                    onClick={() => {
                      setCurrentPageIdx((i) => Math.min(pages.length - 1, i + 1));
                      setSelectedId(null);
                    }}
                    className="p-1 rounded-full hover:bg-white/15 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                    title="Next Page"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>

                  <div className="h-3.5 w-px bg-white/20 mx-1" />

                  <button
                    type="button"
                    onClick={() => setZoom((z) => clampZoom(z - 0.15))}
                    className="p-1 rounded-full hover:bg-white/15 cursor-pointer"
                    title="Zoom Out (- or Ctrl+-)"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => fitZoomToPage(currentPage.width, currentPage.height)}
                    className="px-1.5 font-mono text-[11px] hover:text-emerald-300 cursor-pointer"
                    title="Fit to screen (0)"
                  >
                    {Math.round(zoom * 100)}%
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => clampZoom(z + 0.15))}
                    className="p-1 rounded-full hover:bg-white/15 cursor-pointer"
                    title="Zoom In (+ or Ctrl++)"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>

                  <div className="h-3.5 w-px bg-white/20 mx-1" />

                  <button
                    type="button"
                    onClick={() => setActiveTool(activeTool === 'pan' ? 'select' : 'pan')}
                    className={`p-1 rounded-full cursor-pointer ${
                      activeTool === 'pan' ? 'bg-emerald-500 text-white' : 'hover:bg-white/15'
                    }`}
                    title="Pan / Scroll Hand Tool"
                  >
                    <Hand className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => fitZoomToPage(currentPage.width, currentPage.height)}
                    className="p-1 rounded-full hover:bg-white/15 cursor-pointer"
                    title="Fit Page (0)"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void toggleFullscreen()}
                    className={`p-1 rounded-full cursor-pointer ${
                      isFullscreen ? 'bg-emerald-500 text-white' : 'hover:bg-white/15'
                    }`}
                    title={isFullscreen ? 'Exit Full Screen (F / Esc)' : 'Full Screen Playground (F)'}
                  >
                    {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Expand className="w-3.5 h-3.5" />}
                  </button>
                </div>
              )}

              {isLoading && (
                <div className="absolute inset-0 bg-white/75 dark:bg-slate-950/75 backdrop-blur-xs flex items-center justify-center z-30">
                  <div className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-medium shadow-lg">
                    {loadingMsg || 'Processing...'}
                  </div>
                </div>
              )}
            </div>

            {/* Right Layers Inspector */}
            {showLayersPanel && currentPage && (
              <div className="w-full md:w-56 border-t md:border-t-0 md:border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-col max-h-48 md:max-h-none shrink-0">
                <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Layers ({currentPage.elements.length + (currentPage.baseImageId ? 1 : 0)})
                  </span>
                  <button
                    type="button"
                    onClick={() => overlayFileInputRef.current?.click()}
                    className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    + Picture
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-2 space-y-1 text-xs">
                  {[...currentPage.elements].reverse().map((el) => {
                    const isSel = el.id === selectedId;
                    return (
                      <div
                        key={el.id}
                        onClick={() => {
                          setSelectedId(el.id);
                          setActiveTool('select');
                        }}
                        className={`flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg cursor-pointer transition ${
                          isSel
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-700 dark:text-slate-300 border border-transparent'
                        }`}
                      >
                        <span className="truncate font-medium">
                          {getElementDisplayName(el)}
                        </span>
                        <div
                          className="flex items-center gap-0.5 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => updateElementById(el.id, { locked: !el.locked })}
                            className="p-1 rounded hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-400 cursor-pointer"
                            title={el.locked ? 'Unlock' : 'Lock'}
                          >
                            {el.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              commitPagesWithHistory((prev) =>
                                prev.map((pg, idx) =>
                                  idx !== currentPageIdx
                                    ? pg
                                    : { ...pg, elements: pg.elements.filter((x) => x.id !== el.id) }
                                )
                              );
                              if (selectedId === el.id) setSelectedId(null);
                            }}
                            className="p-1 rounded hover:bg-rose-100 text-slate-400 hover:text-rose-600 cursor-pointer"
                            title="Remove"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  <div className="flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 text-slate-500 border border-slate-200/60 dark:border-slate-800/60">
                    <span className="truncate">
                      {sourceKind === 'pdf'
                        ? `PDF Page ${currentPage.pageNumber}`
                        : sourceKind === 'image'
                        ? 'Base Picture'
                        : 'Page Canvas'}
                    </span>
                    <Lock className="w-3 h-3 shrink-0 opacity-60" />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Error / Tips Strip */}
          {errorMsg ? (
            <div className="px-3 py-2 bg-rose-50 dark:bg-rose-950/60 border-t border-rose-200 dark:border-rose-800 flex items-center justify-between text-xs text-rose-700 dark:text-rose-300">
              <span>{errorMsg}</span>
              <button type="button" onClick={() => setErrorMsg(null)} className="underline font-medium cursor-pointer">
                Dismiss
              </button>
            </div>
          ) : (
            <div className="px-3 py-1.5 bg-slate-50 dark:bg-slate-900/70 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span>
                Tip: Hold <strong>Space + Drag</strong> to pan when zoomed • Shortcuts: <kbd className="font-mono">+</kbd>/<kbd className="font-mono">-</kbd> Zoom, <kbd className="font-mono">0</kbd> Fit, <kbd className="font-mono">F</kbd> Full Screen, <kbd className="font-mono">Ctrl+F</kbd> Search
              </span>
              <span className="hidden sm:inline">
                Double-click text/notes/steps to edit • <strong>Done ✓</strong> saves 300 DPI lossless PDF
              </span>
            </div>
          )}

          {/* Modals inside studio container so they render cleanly in browser Top Layer during native Fullscreen */}
          <SignatureModal
            open={signModalOpen}
            onClose={() => setSignModalOpen(false)}
            onApplySignature={(blob, label) => void addOverlayImageFile(blob, label || 'Signature', true)}
          />

          <StampModal
            open={stampModalOpen}
            onClose={() => setStampModalOpen(false)}
            onPlaceStamp={handlePlaceStamp}
          />

          <ManagePagesModal
            open={managePagesOpen}
            pages={pages}
            thumbs={thumbs}
            onClose={() => setManagePagesOpen(false)}
            onRotatePages={handleRotatePages}
            onDuplicatePages={handleDuplicatePages}
            onDeletePages={handleDeletePages}
            onMovePage={(fromIdx, toIdx) => {
              commitPagesWithHistory((prev) => movePageIndex(prev, fromIdx, toIdx));
              setCurrentPageIdx(toIdx);
            }}
            onAddBlankPage={() => handleAddBlankPage(pages.length - 1)}
            onMergePdfFile={() => mergeFileInputRef.current?.click()}
            onExportSelectedPdf={(ids) => void handleExportSelectedPdf(ids)}
            onJumpToPage={(idx) => {
              setCurrentPageIdx(idx);
              setSelectedId(null);
            }}
          />

          <ExportModal
            open={exportModalOpen}
            defaultFileName={sourceFileName}
            pageCount={pages.length}
            currentPageNumber={(currentPage?.pageNumber ?? 1)}
            isExporting={isLoading}
            onClose={() => setExportModalOpen(false)}
            onExport={(name, fmt) => void handleExportFormat(name, fmt)}
            onCopyImage={() => void handleCopyCurrentPage()}
            onPrint={handlePrintPages}
            copied={copiedNotice}
          />
        </div>
      )}
    </div>
  );
}
