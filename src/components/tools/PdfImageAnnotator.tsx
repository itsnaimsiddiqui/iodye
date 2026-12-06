'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  MousePointer2,
  MoveUpRight,
  Square,
  Circle,
  Minus,
  Pencil,
  Highlighter,
  Type,
  Hash,
  EyeOff,
  ImagePlus,
  Upload,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Download,
  Copy,
  Check,
  Trash2,
  ArrowUp,
  ArrowDown,
  Lock,
  Unlock,
  Layers,
  ChevronLeft,
  ChevronRight,
  Plus,
  FilePlus2,
  CopyPlus,
  X,
  FileText,
  Sparkles,
} from 'lucide-react';
import {
  AnnotationToolType,
  AnnotationElement,
  AnnotatedPage,
  HandlePosition,
  Point,
  FEEDBACK_COLOR_PRESETS,
  HIGHLIGHTER_COLOR_PRESETS,
  createAnnotationId,
  clampZoom,
  normalizeBox,
  findTopmostHitElement,
  hitTestHandle,
  moveElement,
  applyElementResize,
  reorderElement,
  getNextCalloutNumber,
  getElementDisplayName,
  drawAnnotationElement,
  drawSelectionChrome,
  exportAnnotatedPagesToPdfBytes,
  exportAnnotatedPageToImageBlob,
} from '@/lib/tools/annotator';
import { loadPdfDocument } from '@/lib/tools/office-converter';

interface DragState {
  mode: 'create' | 'move' | 'resize';
  startPoint: Point;
  elementId?: string;
  handle?: HandlePosition;
  originalElement?: AnnotationElement;
  draftElement?: AnnotationElement;
}

const TOOL_BUTTONS: Array<{
  id: AnnotationToolType;
  label: string;
  shortcut: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'select', label: 'Select / Move', shortcut: 'V', icon: MousePointer2 },
  { id: 'arrow', label: 'Arrow', shortcut: 'A', icon: MoveUpRight },
  { id: 'rect', label: 'Box / Rect', shortcut: 'R', icon: Square },
  { id: 'ellipse', label: 'Circle / Oval', shortcut: 'O', icon: Circle },
  { id: 'line', label: 'Line', shortcut: 'L', icon: Minus },
  { id: 'text', label: 'Text Note', shortcut: 'T', icon: Type },
  { id: 'callout', label: 'Step Callout', shortcut: 'C', icon: Hash },
  { id: 'pen', label: 'Freehand Pen', shortcut: 'P', icon: Pencil },
  { id: 'highlighter', label: 'Highlighter', shortcut: 'H', icon: Highlighter },
  { id: 'redact', label: 'Blur / Redact', shortcut: 'B', icon: EyeOff },
];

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

export function PdfImageAnnotator() {
  const [pages, setPages] = useState<AnnotatedPage[]>([]);
  const [currentPageIdx, setCurrentPageIdx] = useState(0);
  const [sourceFileName, setSourceFileName] = useState('annotated-feedback');
  const [sourceKind, setSourceKind] = useState<'empty' | 'pdf' | 'image' | 'board'>('empty');

  // Tool & style state
  const [activeTool, setActiveTool] = useState<AnnotationToolType>('arrow');
  const [activeColor, setActiveColor] = useState('#EF4444');
  const [highlighterColor, setHighlighterColor] = useState('#FACC15');
  const [strokeWidth, setStrokeWidth] = useState(4);
  const [fillTint, setFillTint] = useState(false);
  const [doubleHead, setDoubleHead] = useState(false);
  const [fontSize, setFontSize] = useState(22);
  const [textBold, setTextBold] = useState(true);
  const [textBgMode, setTextBgMode] = useState<'white' | 'dark' | 'none'>('white');
  const [redactMode, setRedactMode] = useState<'pixelate' | 'solid'>('pixelate');

  // Selection, editing, undo/redo
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [editingDraftValue, setEditingDraftValue] = useState('');
  const [zoom, setZoom] = useState(1);
  const [keepAspectOnImageResize, setKeepAspectOnImageResize] = useState(true);
  const [showLayersPanel, setShowLayersPanel] = useState(true);

  // Undo / redo history snapshots of pages array
  const [history, setHistory] = useState<AnnotatedPage[][]>([]);
  const [redoStack, setRedoStack] = useState<AnnotatedPage[][]>([]);

  // Async feedback & status
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  // Persistent DOM refs & offscreen image registry
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const baseFileInputRef = useRef<HTMLInputElement | null>(null);
  const overlayFileInputRef = useRef<HTMLInputElement | null>(null);
  const imageMapRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const dragRef = useRef<DragState | null>(null);
  const draftRenderRef = useRef<AnnotationElement | null>(null);
  const pagesRef = useRef<AnnotatedPage[]>(pages);
  pagesRef.current = pages;

  const currentPage = pages[currentPageIdx] ?? null;
  const selectedElement =
    currentPage?.elements.find((el) => el.id === selectedId) ?? null;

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
    const clone = moveElement({ ...selectedElement, id: createAnnotationId(selectedElement.type) }, 24, 24);
    commitPagesWithHistory((prev) =>
      prev.map((pg, idx) =>
        idx !== currentPageIdx ? pg : { ...pg, elements: [...pg.elements, clone] }
      )
    );
    setSelectedId(clone.id);
  }, [commitPagesWithHistory, currentPageIdx, selectedElement]);

  /* -------------------------------------------------------------------------- */
  /*                           Auto Fit & Canvas Render                         */
  /* -------------------------------------------------------------------------- */

  const fitZoomToPage = useCallback((pageWidth: number, pageHeight: number) => {
    const container = viewportRef.current;
    if (!container) {
      setZoom(pageWidth > 1200 ? 0.65 : 0.9);
      return;
    }
    const availW = Math.max(320, container.clientWidth - 48);
    const availH = Math.max(320, container.clientHeight - 48);
    const fit = Math.min(availW / pageWidth, availH / pageHeight, 1.0);
    setZoom(clampZoom(fit));
  }, []);

  const drawLiveCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !currentPage) return;

    if (canvas.width !== Math.round(currentPage.width)) {
      canvas.width = Math.round(currentPage.width);
    }
    if (canvas.height !== Math.round(currentPage.height)) {
      canvas.height = Math.round(currentPage.height);
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = currentPage.backgroundColor || '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (currentPage.baseImageId) {
      const baseImg = imageMapRef.current.get(currentPage.baseImageId);
      if (baseImg) {
        ctx.drawImage(baseImg, 0, 0, canvas.width, canvas.height);
      }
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
      if (sel) drawSelectionChrome(ctx, sel);
    } else if (selectedId && activeDrag?.elementId === selectedId && activeDrag.draftElement) {
      drawSelectionChrome(ctx, activeDrag.draftElement);
    }
  }, [currentPage, selectedId]);

  useEffect(() => {
    drawLiveCanvas();
  }, [drawLiveCanvas]);

  /* -------------------------------------------------------------------------- */
  /*                     Load Base PDF / Image / Blank Board                    */
  /* -------------------------------------------------------------------------- */

  const loadBaseFile = useCallback(
    async (file: File) => {
      setErrorMsg(null);
      setIsLoading(true);
      setLoadingMsg(`Loading ${file.name}...`);

      try {
        const cleanBase = file.name.replace(/\.[^.]+$/, '') || 'annotated-document';
        const isPdf =
          file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

        if (isPdf) {
          const bytes = new Uint8Array(await file.arrayBuffer());
          const pdf = await loadPdfDocument(bytes);
          const loadedPages: AnnotatedPage[] = [];

          for (let p = 1; p <= pdf.numPages; p++) {
            setLoadingMsg(`Rendering PDF page ${p} of ${pdf.numPages}...`);
            const page = await pdf.getPage(p);
            const baseViewport = page.getViewport({ scale: 1 });
            // Keep crisp ~1500-1800px width while staying snappy for huge pages
            const targetScale = Math.min(2.0, Math.max(1.25, 1480 / Math.max(1, baseViewport.width)));
            const viewport = page.getViewport({ scale: targetScale });

            const offCanvas = document.createElement('canvas');
            offCanvas.width = Math.round(viewport.width);
            offCanvas.height = Math.round(viewport.height);
            const ctx = offCanvas.getContext('2d')!;
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, offCanvas.width, offCanvas.height);

            await page.render({ canvas: offCanvas, canvasContext: ctx, viewport }).promise;
            const img = await canvasToHtmlImage(offCanvas);
            const baseId = createAnnotationId('pdfpg');
            imageMapRef.current.set(baseId, img);

            loadedPages.push({
              id: createAnnotationId('page'),
              pageNumber: p,
              width: offCanvas.width,
              height: offCanvas.height,
              backgroundColor: '#FFFFFF',
              baseImageId: baseId,
              elements: [],
            });
          }

          setPages(loadedPages);
          setCurrentPageIdx(0);
          setSourceKind('pdf');
          setSourceFileName(`${cleanBase}-annotated`);
          setHistory([]);
          setRedoStack([]);
          setSelectedId(null);
          setEditingTextId(null);
          if (loadedPages[0]) {
            setTimeout(() => fitZoomToPage(loadedPages[0].width, loadedPages[0].height), 40);
          }
        } else if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|svg|bmp)$/i.test(file.name)) {
          const img = await fileToHtmlImage(file);
          const imgId = createAnnotationId('baseimg');
          imageMapRef.current.set(imgId, img);

          const page: AnnotatedPage = {
            id: createAnnotationId('page'),
            pageNumber: 1,
            width: Math.max(100, img.naturalWidth || img.width),
            height: Math.max(100, img.naturalHeight || img.height),
            backgroundColor: '#FFFFFF',
            baseImageId: imgId,
            elements: [],
          };

          setPages([page]);
          setCurrentPageIdx(0);
          setSourceKind('image');
          setSourceFileName(`${cleanBase}-annotated`);
          setHistory([]);
          setRedoStack([]);
          setSelectedId(null);
          setEditingTextId(null);
          setTimeout(() => fitZoomToPage(page.width, page.height), 40);
        } else {
          setErrorMsg('Please select a PDF (.pdf) or an Image file (PNG, JPG, WebP, SVG).');
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to open file.');
      } finally {
        setIsLoading(false);
        setLoadingMsg('');
      }
    },
    [fitZoomToPage]
  );

  const createBlankBoard = useCallback(
    (preset: 'landscape' | 'portrait' = 'landscape') => {
      const width = preset === 'landscape' ? 1400 : 1240;
      const height = preset === 'landscape' ? 900 : 1754;
      const page: AnnotatedPage = {
        id: createAnnotationId('page'),
        pageNumber: 1,
        width,
        height,
        backgroundColor: '#FFFFFF',
        elements: [],
      };
      setPages([page]);
      setCurrentPageIdx(0);
      setSourceKind('board');
      setSourceFileName('feedback-board');
      setHistory([]);
      setRedoStack([]);
      setSelectedId(null);
      setEditingTextId(null);
      setActiveTool('arrow');
      setTimeout(() => fitZoomToPage(width, height), 40);
    },
    [fitZoomToPage]
  );

  /**
   * Adds another picture cleanly ON TOP of the current PDF/picture so the user
   * can resize/position it and annotate across both layers seamlessly.
   */
  const addOverlayImageFile = useCallback(
    async (file: File | Blob, fileName = 'Overlay Image') => {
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
        const imageId = createAnnotationId('ovimg');
        imageMapRef.current.set(imageId, img);

        // Fit cleanly within ~45% of the current canvas so user sees both images immediately
        const maxOverlayW = currentPage.width * 0.48;
        const maxOverlayH = currentPage.height * 0.48;
        const scale = Math.min(1, maxOverlayW / natW, maxOverlayH / natH);
        const w = Math.max(60, Math.round(natW * scale));
        const h = Math.max(60, Math.round(natH * scale));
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
          borderRadius: 8,
          borderWidth: 2,
          borderColor: '#0EA5E9',
          shadow: true,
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
        setErrorMsg(err instanceof Error ? err.message : 'Failed to place overlay picture.');
      }
    },
    [commitPagesWithHistory, currentPage, currentPageIdx, loadBaseFile]
  );

  /* -------------------------------------------------------------------------- */
  /*                       Keyboard Shortcuts & Clipboard Paste                 */
  /* -------------------------------------------------------------------------- */

  useEffect(() => {
    const onPaste = async (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        if (e.key === 'Escape') {
          setEditingTextId(null);
          target.blur();
        }
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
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

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedId) {
          e.preventDefault();
          deleteSelectedElement();
        }
        return;
      }

      if (e.key === 'Escape') {
        setSelectedId(null);
        setEditingTextId(null);
        setActiveTool('select');
        return;
      }

      if (!e.metaKey && !e.ctrlKey && !e.altKey) {
        const keyMap: Record<string, AnnotationToolType> = {
          v: 'select',
          a: 'arrow',
          r: 'rect',
          o: 'ellipse',
          l: 'line',
          t: 'text',
          c: 'callout',
          p: 'pen',
          h: 'highlighter',
          b: 'redact',
        };
        const mapped = keyMap[e.key.toLowerCase()];
        if (mapped) {
          setActiveTool(mapped);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleteSelectedElement, duplicateSelectedElement, handleRedo, handleUndo, selectedId]);

  /* -------------------------------------------------------------------------- */
  /*                      Pointer Interactions on Canvas                        */
  /* -------------------------------------------------------------------------- */

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!currentPage || e.button !== 0) return;
    if (editingTextId) {
      setEditingTextId(null);
    }

    const pt = getCanvasPoint(e);
    e.currentTarget.setPointerCapture(e.pointerId);

    // 1. Check active resize handle on already-selected element
    if (selectedElement && !selectedElement.locked) {
      const handle = hitTestHandle(selectedElement, pt, 14 / Math.max(0.35, zoom));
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

    // 3. Instant-click tools: Text Note or Numbered Step Callout
    if (activeTool === 'text') {
      const newText: AnnotationElement = {
        id: createAnnotationId('txt'),
        type: 'text',
        x: Math.round(pt.x),
        y: Math.round(pt.y),
        width: 240,
        height: Math.round(fontSize * 1.9 + 16),
        text: 'Add instruction or feedback...',
        color: activeColor,
        fontSize,
        bold: textBold,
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

    // 4. Drag-to-draw shape tools (arrow, rect, ellipse, line, pen, highlighter, redact)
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

    const pt = getCanvasPoint(e);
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
      } else if (d.type === 'rect' || d.type === 'ellipse' || d.type === 'redact') {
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
      x: ((e.clientX - rect.left) * canvas.width) / Math.max(1, rect.width),
      y: ((e.clientY - rect.top) * canvas.height) / Math.max(1, rect.height),
    };
    const hit = findTopmostHitElement(currentPage.elements, pt, 12);
    if (hit && (hit.type === 'text' || hit.type === 'callout')) {
      setSelectedId(hit.id);
      setEditingTextId(hit.id);
      setEditingDraftValue(hit.type === 'text' ? hit.text : hit.label);
    }
  };

  /* -------------------------------------------------------------------------- */
  /*                               Export Actions                               */
  /* -------------------------------------------------------------------------- */

  const handleExportPdf = async () => {
    if (pages.length === 0) return;
    setIsLoading(true);
    setLoadingMsg(`Exporting ${pages.length}-page PDF locally...`);
    try {
      const pdfBytes = await exportAnnotatedPagesToPdfBytes(pages, imageMapRef.current);
      const blob = new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${sourceFileName}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'PDF export failed.');
    } finally {
      setIsLoading(false);
      setLoadingMsg('');
    }
  };

  const handleExportImage = async (format: 'png' | 'jpg') => {
    if (!currentPage) return;
    try {
      const blob = await exportAnnotatedPageToImageBlob(currentPage, imageMapRef.current, format);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const pageSuffix = pages.length > 1 ? `-p${currentPage.pageNumber}` : '';
      a.download = `${sourceFileName}${pageSuffix}.${format}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Image export failed.');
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
        setErrorMsg('Clipboard image copy is not supported in this browser; please use Download PNG.');
      }
    } catch {
      setErrorMsg('Could not copy image to clipboard. Try Download PNG instead.');
    }
  };

  const handleAddBlankPage = () => {
    const refPage = currentPage;
    const width = refPage?.width ?? 1240;
    const height = refPage?.height ?? 1754;
    const newPage: AnnotatedPage = {
      id: createAnnotationId('page'),
      pageNumber: pages.length + 1,
      width,
      height,
      backgroundColor: '#FFFFFF',
      elements: [],
    };
    commitPagesWithHistory((prev) => [...prev, newPage]);
    setCurrentPageIdx(pages.length);
    setSelectedId(null);
  };

  /* -------------------------------------------------------------------------- */
  /*                              Drag-Drop Handling                            */
  /* -------------------------------------------------------------------------- */

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    if (
      pages.length > 0 &&
      (file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|svg)$/i.test(file.name))
    ) {
      // Dropping an image onto an active board overlays it cleanly on top!
      await addOverlayImageFile(file, file.name);
    } else {
      await loadBaseFile(file);
    }
  };

  /* -------------------------------------------------------------------------- */
  /*                                   Render                                   */
  /* -------------------------------------------------------------------------- */

  return (
    <div
      className="w-full space-y-4"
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

      {/* Empty Landing Workspace */}
      {pages.length === 0 ? (
        <div
          className={`relative rounded-2xl border-2 border-dashed p-8 sm:p-12 text-center transition-all bg-white dark:bg-slate-900/90 ${
            isDraggingFile
              ? 'border-brand-500 bg-brand-50/40 dark:bg-brand-950/30 scale-[1.01]'
              : 'border-slate-300 dark:border-slate-700'
          }`}
        >
          <div className="max-w-xl mx-auto space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-brand-500/10 dark:bg-brand-500/20 text-brand-600 dark:text-brand-400 flex items-center justify-center mx-auto">
              <Sparkles className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                Open a PDF or Picture to Annotate &amp; Give Visual Feedback
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                Mark with arrows, boxes, numbered steps, highlights, blur sensitive info, or{' '}
                <strong className="text-slate-700 dark:text-slate-200">
                  place another picture on top and annotate across both
                </strong>{' '}
                — 100% locally in your browser.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => baseFileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-sm transition cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Open PDF or Image</span>
              </button>

              <button
                type="button"
                onClick={() => createBlankBoard('landscape')}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-medium transition cursor-pointer"
              >
                <FilePlus2 className="w-4 h-4 text-brand-500" />
                <span>Start Blank Feedback Board</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-400 dark:text-slate-500 pt-2">
              <span>Multi-page PDF supported</span>
              <span>•</span>
              <span>PNG / JPG / WebP / SVG</span>
              <span>•</span>
              <span>
                Press <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono">Ctrl+V</kbd> to paste screenshot
              </span>
            </div>
          </div>

          {isLoading && (
            <div className="mt-6 text-xs font-medium text-brand-600 dark:text-brand-400 animate-pulse">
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
        /* Active Studio Container */
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-sm overflow-hidden flex flex-col">
          {/* Top Action & Export Header */}
          <div className="px-3 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 flex flex-wrap items-center justify-between gap-2">
            {/* Left: File + Place Picture Overlay */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => baseFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-brand-500 transition cursor-pointer"
                title="Open a different PDF or base image"
              >
                <Upload className="w-3.5 h-3.5 text-brand-500" />
                <span className="hidden sm:inline">Open File</span>
              </button>

              <button
                type="button"
                onClick={() => overlayFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/70 transition cursor-pointer"
                title="Place another picture on top so you can mark over both"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>+ Place Picture</span>
              </button>

              <div className="h-5 w-px bg-slate-200 dark:bg-slate-800 mx-0.5 hidden sm:block" />

              <button
                type="button"
                onClick={handleUndo}
                disabled={history.length === 0}
                className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 disabled:opacity-35 transition cursor-pointer disabled:cursor-not-allowed"
                title="Undo (Ctrl+Z)"
              >
                <Undo2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={redoStack.length === 0}
                className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 disabled:opacity-35 transition cursor-pointer disabled:cursor-not-allowed"
                title="Redo (Ctrl+Shift+Z)"
              >
                <Redo2 className="w-4 h-4" />
              </button>
            </div>

            {/* Center: Multi-Page PDF Switcher + Zoom */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-1.5 py-1 text-xs">
                <button
                  type="button"
                  disabled={currentPageIdx === 0}
                  onClick={() => {
                    setCurrentPageIdx((i) => Math.max(0, i - 1));
                    setSelectedId(null);
                  }}
                  className="p-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                  title="Previous page"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="px-1.5 font-mono text-[11px] text-slate-700 dark:text-slate-200">
                  Page {currentPageIdx + 1}/{pages.length}
                </span>
                <button
                  type="button"
                  disabled={currentPageIdx >= pages.length - 1}
                  onClick={() => {
                    setCurrentPageIdx((i) => Math.min(pages.length - 1, i + 1));
                    setSelectedId(null);
                  }}
                  className="p-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                  title="Next page"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleAddBlankPage}
                  className="p-0.5 rounded text-brand-600 dark:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-950/40 cursor-pointer"
                  title="Add blank page"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-1.5 py-1 text-xs">
                <button
                  type="button"
                  onClick={() => setZoom((z) => clampZoom(z - 0.15))}
                  className="p-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                  title="Zoom out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => currentPage && fitZoomToPage(currentPage.width, currentPage.height)}
                  className="px-1.5 font-mono text-[11px] text-slate-700 dark:text-slate-200 hover:text-brand-600 cursor-pointer"
                  title="Fit to screen"
                >
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => clampZoom(z + 0.15))}
                  className="p-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                  title="Zoom in"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Right: Export & Copy Actions */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopyCurrentPage}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-emerald-500 transition cursor-pointer"
                title="Copy annotated image directly to clipboard"
              >
                {copiedNotice ? (
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                )}
                <span className="hidden md:inline">{copiedNotice ? 'Copied!' : 'Copy'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleExportImage('png')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-brand-500 transition cursor-pointer"
                title="Download current page as crisp PNG"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                <span>PNG</span>
              </button>

              <button
                type="button"
                onClick={handleExportPdf}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-900 hover:bg-slate-800 dark:bg-brand-600 dark:hover:bg-brand-500 text-white transition shadow-xs cursor-pointer disabled:opacity-50"
                title={`Export ${pages.length > 1 ? `all ${pages.length} pages` : 'annotated page'} as PDF`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Export PDF</span>
              </button>

              <button
                type="button"
                onClick={() => setShowLayersPanel((s) => !s)}
                className={`p-1.5 rounded-lg border text-xs transition cursor-pointer ${
                  showLayersPanel
                    ? 'bg-brand-50 dark:bg-brand-950/60 border-brand-200 dark:border-brand-800 text-brand-600 dark:text-brand-400'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
                title="Toggle Layers & Pages sidebar"
              >
                <Layers className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Contextual Properties Strip */}
          <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-wrap items-center gap-3 text-xs">
            {/* Color Swatches */}
            {selectedElement?.type !== 'image-overlay' && activeTool !== 'redact' && (
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-medium text-slate-400 mr-0.5">Color</span>
                {(activeTool === 'highlighter' || selectedElement?.type === 'highlighter'
                  ? HIGHLIGHTER_COLOR_PRESETS
                  : FEEDBACK_COLOR_PRESETS
                ).map((preset) => {
                  const currentClr =
                    selectedElement && 'color' in selectedElement
                      ? selectedElement.color
                      : activeTool === 'highlighter'
                      ? highlighterColor
                      : activeColor;
                  const isActive = currentClr.toLowerCase() === preset.value.toLowerCase();
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => {
                        if (activeTool === 'highlighter' || selectedElement?.type === 'highlighter') {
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
                      : activeTool === 'highlighter'
                      ? highlighterColor
                      : activeColor
                  }
                  onChange={(e) => {
                    const clr = e.target.value;
                    if (activeTool === 'highlighter') setHighlighterColor(clr);
                    else setActiveColor(clr);
                    if (selectedElement && 'color' in selectedElement) {
                      updateElementById(selectedElement.id, { color: clr }, false);
                    }
                  }}
                  className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                  title="Custom Color"
                />
              </div>
            )}

            {/* Stroke Width (for shapes/arrows/pen) */}
            {(activeTool === 'arrow' ||
              activeTool === 'rect' ||
              activeTool === 'ellipse' ||
              activeTool === 'line' ||
              activeTool === 'pen' ||
              activeTool === 'highlighter' ||
              (selectedElement &&
                (selectedElement.type === 'arrow' ||
                  selectedElement.type === 'rect' ||
                  selectedElement.type === 'ellipse' ||
                  selectedElement.type === 'line' ||
                  selectedElement.type === 'pen' ||
                  selectedElement.type === 'highlighter'))) && (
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
                  className="w-20 accent-brand-500 cursor-pointer"
                />
                <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300 w-6">
                  {selectedElement && 'strokeWidth' in selectedElement
                    ? selectedElement.strokeWidth
                    : strokeWidth}
                  px
                </span>
              </div>
            )}

            {/* Fill Tint for Rect/Ellipse */}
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
                    ? 'bg-brand-50 dark:bg-brand-950/60 border-brand-300 dark:border-brand-700 text-brand-700 dark:text-brand-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                Fill Tint
              </button>
            )}

            {/* Double-head toggle for Arrow */}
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
                    ? 'bg-brand-50 dark:bg-brand-950/60 border-brand-300 dark:border-brand-700 text-brand-700 dark:text-brand-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                Double Arrow
              </button>
            )}

            {/* Text Properties */}
            {(activeTool === 'text' || selectedElement?.type === 'text') && (
              <div className="flex flex-wrap items-center gap-2 border-l border-slate-200 dark:border-slate-800 pl-3">
                <label className="text-[11px] text-slate-400">Font</label>
                <input
                  type="number"
                  min={12}
                  max={72}
                  value={selectedElement?.type === 'text' ? selectedElement.fontSize : fontSize}
                  onChange={(e) => {
                    const fs = Math.max(12, Math.min(72, Number(e.target.value) || 20));
                    setFontSize(fs);
                    if (selectedElement?.type === 'text') {
                      updateElementById(selectedElement.id, { fontSize: fs });
                    }
                  }}
                  className="w-14 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 bg-transparent font-mono text-[11px]"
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
                  <option value="white">Light Card</option>
                  <option value="dark">Dark Card</option>
                  <option value="none">Transparent</option>
                </select>
              </div>
            )}

            {/* Redact Mode */}
            {(activeTool === 'redact' || selectedElement?.type === 'redact') && (
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-slate-400">Style</span>
                {(['pixelate', 'solid'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setRedactMode(m);
                      if (selectedElement?.type === 'redact') {
                        updateElementById(selectedElement.id, { mode: m });
                      }
                    }}
                    className={`px-2.5 py-0.5 rounded border text-[11px] font-medium capitalize cursor-pointer ${
                      (selectedElement?.type === 'redact' ? selectedElement.mode : redactMode) === m
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-transparent'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {m === 'pixelate' ? 'Blur / Pixelate' : 'Solid Black'}
                  </button>
                ))}
              </div>
            )}

            {/* Overlay Image Selected Properties */}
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
                      updateElementById(
                        selectedElement.id,
                        { opacity: Number(e.target.value) / 100 },
                        false
                      )
                    }
                    className="w-20 accent-brand-500 cursor-pointer"
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-slate-400">Round</span>
                  <input
                    type="range"
                    min={0}
                    max={40}
                    value={selectedElement.borderRadius}
                    onChange={(e) =>
                      updateElementById(
                        selectedElement.id,
                        { borderRadius: Number(e.target.value) },
                        false
                      )
                    }
                    className="w-16 accent-brand-500 cursor-pointer"
                  />
                </div>

                <label className="inline-flex items-center gap-1 text-[11px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={keepAspectOnImageResize}
                    onChange={(e) => setKeepAspectOnImageResize(e.target.checked)}
                    className="rounded accent-brand-500"
                  />
                  <span>Lock Aspect</span>
                </label>

                <button
                  type="button"
                  onClick={() =>
                    updateElementById(selectedElement.id, { shadow: !selectedElement.shadow })
                  }
                  className={`px-2 py-0.5 rounded border text-[11px] cursor-pointer ${
                    selectedElement.shadow
                      ? 'bg-brand-50 dark:bg-brand-950/50 border-brand-300 dark:border-brand-700 text-brand-700 dark:text-brand-300'
                      : 'border-slate-200 dark:border-slate-700'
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
                    selectedElement.borderWidth > 0
                      ? 'bg-brand-50 dark:bg-brand-950/50 border-brand-300 dark:border-brand-700 text-brand-700 dark:text-brand-300'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  Frame
                </button>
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

          {/* Inline Text / Callout Label Editor Bar when active */}
          {editingTextId && selectedElement && (selectedElement.type === 'text' || selectedElement.type === 'callout') && (
            <div className="px-3 py-2 bg-brand-50/80 dark:bg-brand-950/40 border-b border-brand-200 dark:border-brand-800/70 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-brand-700 dark:text-brand-300">
                {selectedElement.type === 'text' ? 'Edit Note:' : `Step #${selectedElement.number} Label:`}
              </span>
              <input
                type="text"
                autoFocus
                value={editingDraftValue}
                placeholder={
                  selectedElement.type === 'text'
                    ? 'Type your feedback note...'
                    : 'Optional label beside step badge (e.g. Fix spacing)...'
                }
                onChange={(e) => {
                  const val = e.target.value;
                  setEditingDraftValue(val);
                  if (selectedElement.type === 'text') {
                    updateElementById(selectedElement.id, { text: val }, false);
                  } else {
                    updateElementById(selectedElement.id, { label: val }, false);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === 'Escape') {
                    setEditingTextId(null);
                  }
                }}
                className="flex-1 min-w-[220px] px-2.5 py-1 rounded-lg border border-brand-300 dark:border-brand-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500/30"
              />
              <button
                type="button"
                onClick={() => setEditingTextId(null)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-600 text-white text-xs font-medium cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Done</span>
              </button>
            </div>
          )}

          {/* Main Studio Body: Left Tool Dock + Interactive Canvas + Right Layers */}
          <div className="flex flex-col md:flex-row min-h-[540px] max-h-[75vh]">
            {/* Tool Dock */}
            <div className="flex md:flex-col items-center gap-1 p-2 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 overflow-x-auto md:overflow-y-auto shrink-0">
              {TOOL_BUTTONS.map((tool) => {
                const Icon = tool.icon;
                const active = activeTool === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => setActiveTool(tool.id)}
                    title={`${tool.label} (${tool.shortcut})`}
                    className={`flex items-center justify-center w-9 h-9 rounded-xl transition shrink-0 cursor-pointer ${
                      active
                        ? 'bg-brand-600 text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                );
              })}

              <div className="w-px h-6 md:w-6 md:h-px bg-slate-200 dark:bg-slate-800 my-1 shrink-0" />

              <button
                type="button"
                onClick={() => overlayFileInputRef.current?.click()}
                title="Place Overlay Picture (or Ctrl+V)"
                className="flex items-center justify-center w-9 h-9 rounded-xl text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/60 transition shrink-0 cursor-pointer"
              >
                <ImagePlus className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Canvas Viewport */}
            <div
              ref={viewportRef}
              className={`flex-1 relative overflow-auto bg-slate-100 dark:bg-[#0B0F17] p-4 sm:p-6 flex items-start justify-center ${
                isDraggingFile ? 'ring-2 ring-inset ring-brand-500' : ''
              }`}
            >
              {currentPage && (
                <div
                  className="relative shadow-xl border border-slate-300/80 dark:border-slate-800 bg-white shrink-0"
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
                      activeTool === 'select' ? 'cursor-default' : 'cursor-crosshair'
                    }`}
                  />
                </div>
              )}

              {isLoading && (
                <div className="absolute inset-0 bg-white/75 dark:bg-slate-950/75 backdrop-blur-xs flex items-center justify-center z-20">
                  <div className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-medium shadow-lg">
                    {loadingMsg || 'Processing...'}
                  </div>
                </div>
              )}
            </div>

            {/* Right Layers & Pages Inspector */}
            {showLayersPanel && currentPage && (
              <div className="w-full md:w-60 border-t md:border-t-0 md:border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-col max-h-56 md:max-h-none shrink-0">
                <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Layers ({currentPage.elements.length + (currentPage.baseImageId ? 1 : 0)})
                  </span>
                  <button
                    type="button"
                    onClick={() => overlayFileInputRef.current?.click()}
                    className="text-[11px] font-medium text-brand-600 dark:text-brand-400 hover:underline cursor-pointer"
                  >
                    + Overlay
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-2 space-y-1 text-xs">
                  {/* Show top z-order first */}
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
                            ? 'bg-brand-50 dark:bg-brand-950/60 border border-brand-200 dark:border-brand-800 text-brand-700 dark:text-brand-300'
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
                            className="p-1 rounded hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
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
                            className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-950/60 text-slate-400 hover:text-rose-600 cursor-pointer"
                            title="Remove layer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {/* Locked Base Document / Photo Layer */}
                  <div className="flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900/70 text-slate-500 dark:text-slate-400 border border-slate-200/60 dark:border-slate-800/60">
                    <span className="truncate">
                      {sourceKind === 'pdf'
                        ? `Base PDF Page ${currentPage.pageNumber}`
                        : sourceKind === 'image'
                        ? 'Base Picture'
                        : 'Canvas Background'}
                    </span>
                    <Lock className="w-3 h-3 shrink-0 opacity-60" />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Tips Bar */}
          {errorMsg ? (
            <div className="px-3 py-2 bg-rose-50 dark:bg-rose-950/60 border-t border-rose-200 dark:border-rose-800 flex items-center justify-between text-xs text-rose-700 dark:text-rose-300">
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                className="underline font-medium cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          ) : (
            <div className="px-3 py-1.5 bg-slate-50 dark:bg-slate-900/70 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
              <span>
                Tip: Click <strong>+ Place Picture</strong> (or press <strong>Ctrl+V</strong> / drag-drop an image) to overlay a second screenshot, resize it, and mark over both!
              </span>
              <span className="hidden sm:inline">
                Double-click text/step callouts to edit • Delete/Backspace removes selected
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
