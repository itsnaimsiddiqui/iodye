import { zipSync } from 'fflate';
import { createMultiPagePdfFromCanvasPages } from './file-converter';

export type AnnotationToolType =
  | 'select'
  | 'pan'
  | 'arrow'
  | 'rect'
  | 'ellipse'
  | 'line'
  | 'pen'
  | 'highlighter'
  | 'eraser'
  | 'highlight-box'
  | 'text'
  | 'callout'
  | 'stamp'
  | 'note'
  | 'redact'
  | 'image-overlay';

export interface Point {
  x: number;
  y: number;
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type HandlePosition =
  | 'nw'
  | 'n'
  | 'ne'
  | 'e'
  | 'se'
  | 's'
  | 'sw'
  | 'w'
  | 'start'
  | 'end';

export interface ResizeHandle {
  position: HandlePosition;
  x: number;
  y: number;
}

interface BaseAnnotation {
  id: string;
  opacity?: number;
  locked?: boolean;
}

export interface RectAnnotation extends BaseAnnotation {
  type: 'rect';
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  strokeWidth: number;
  fillOpacity: number;
  cornerRadius: number;
}

export interface EllipseAnnotation extends BaseAnnotation {
  type: 'ellipse';
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  strokeWidth: number;
  fillOpacity: number;
}

export interface HighlightBoxAnnotation extends BaseAnnotation {
  type: 'highlight-box';
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
}

export interface LineArrowAnnotation extends BaseAnnotation {
  type: 'arrow' | 'line';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  strokeWidth: number;
  doubleHead?: boolean;
}

export interface FreehandAnnotation extends BaseAnnotation {
  type: 'pen' | 'highlighter';
  points: Point[];
  color: string;
  strokeWidth: number;
}

export interface TextAnnotation extends BaseAnnotation {
  type: 'text';
  x: number;
  y: number;
  width: number;
  height: number;
  text: string;
  color: string;
  fontSize: number;
  fontFamily?: string;
  bold: boolean;
  italic?: boolean;
  align?: 'left' | 'center' | 'right';
  bgColor: string;
  bgOpacity: number;
}

export interface CalloutAnnotation extends BaseAnnotation {
  type: 'callout';
  x: number;
  y: number;
  radius: number;
  number: number;
  label: string;
  color: string;
  textColor: string;
}

export interface StampAnnotation extends BaseAnnotation {
  type: 'stamp';
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  sublabel?: string;
  color: string;
  filled?: boolean;
}

export interface StickyNoteAnnotation extends BaseAnnotation {
  type: 'note';
  x: number;
  y: number;
  width: number;
  height: number;
  text: string;
  color: string;
}

export interface RedactAnnotation extends BaseAnnotation {
  type: 'redact';
  x: number;
  y: number;
  width: number;
  height: number;
  mode: 'whiteout' | 'pixelate' | 'solid';
  color: string;
}

export interface ImageOverlayAnnotation extends BaseAnnotation {
  type: 'image-overlay';
  x: number;
  y: number;
  width: number;
  height: number;
  imageId: string;
  name: string;
  naturalWidth: number;
  naturalHeight: number;
  borderRadius: number;
  borderWidth: number;
  borderColor: string;
  shadow: boolean;
}

export type AnnotationElement =
  | RectAnnotation
  | EllipseAnnotation
  | HighlightBoxAnnotation
  | LineArrowAnnotation
  | FreehandAnnotation
  | TextAnnotation
  | CalloutAnnotation
  | StampAnnotation
  | StickyNoteAnnotation
  | RedactAnnotation
  | ImageOverlayAnnotation;

export interface PdfSearchRun {
  str: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PdfSourceRef {
  sourceKey: string;
  pageIndex: number;
}

export interface RawImageBytesEntry {
  bytes: Uint8Array;
  mimeType: string;
}

export interface AnnotatedPage {
  id: string;
  pageNumber: number;
  width: number;
  height: number;
  backgroundColor: string;
  baseImageId?: string;
  pdfSource?: PdfSourceRef;
  rotationDeg?: 0 | 90 | 180 | 270;
  searchRuns?: PdfSearchRun[];
  elements: AnnotationElement[];
}

export const PDF_TEXT_FONT_FAMILIES = [
  { label: 'Helvetica / Sans', value: 'Helvetica, Arial, system-ui, sans-serif' },
  { label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
  { label: 'Times New Roman', value: '"Times New Roman", Times, Georgia, serif' },
  { label: 'Georgia', value: 'Georgia, serif' },
  { label: 'Courier Mono', value: '"Courier New", Courier, monospace' },
  { label: 'Verdana', value: 'Verdana, Geneva, sans-serif' },
  { label: 'Trebuchet', value: '"Trebuchet MS", sans-serif' },
  { label: 'Impact', value: 'Impact, Charcoal, sans-serif' },
];

export const FEEDBACK_COLOR_PRESETS = [
  { name: 'Alert Red', value: '#EF4444' },
  { name: 'Amber Gold', value: '#F59E0B' },
  { name: 'Emerald Green', value: '#10B981' },
  { name: 'Sky Blue', value: '#0284C7' },
  { name: 'Violet', value: '#7C3AED' },
  { name: 'Ink Dark', value: '#0F172A' },
  { name: 'Clean White', value: '#FFFFFF' },
];

export const HIGHLIGHTER_COLOR_PRESETS = [
  { name: 'Yellow', value: '#FACC15' },
  { name: 'Lime', value: '#4ADE80' },
  { name: 'Cyan', value: '#38BDF8' },
  { name: 'Pink', value: '#F472B6' },
];

export const PRESET_STAMPS: Array<{ label: string; color: string; category: 'approval' | 'status' | 'action' }> = [
  { label: 'APPROVED', color: '#15803D', category: 'approval' },
  { label: 'NOT APPROVED', color: '#B91C1C', category: 'approval' },
  { label: 'ACCEPTED', color: '#047857', category: 'approval' },
  { label: 'REJECTED', color: '#DC2626', category: 'approval' },
  { label: 'VERIFIED', color: '#0369A1', category: 'approval' },
  { label: 'COMPLETED', color: '#0D9488', category: 'status' },
  { label: 'DRAFT', color: '#475569', category: 'status' },
  { label: 'FINAL', color: '#1D4ED8', category: 'status' },
  { label: 'REVISED', color: '#7C3AED', category: 'status' },
  { label: 'PAID', color: '#15803D', category: 'status' },
  { label: 'CONFIDENTIAL', color: '#B91C1C', category: 'status' },
  { label: 'TOP SECRET', color: '#991B1B', category: 'status' },
  { label: 'VOID', color: '#DC2626', category: 'status' },
  { label: 'EXPIRED', color: '#B45309', category: 'status' },
  { label: 'SIGN HERE', color: '#0284C7', category: 'action' },
  { label: 'INITIAL HERE', color: '#0284C7', category: 'action' },
  { label: 'FOR COMMENT', color: '#D97706', category: 'action' },
  { label: 'INFORMATION ONLY', color: '#334155', category: 'action' },
  { label: 'WITNESS', color: '#0F172A', category: 'action' },
  { label: 'FOR PUBLIC RELEASE', color: '#047857', category: 'action' },
];

export function createAnnotationId(prefix = 'ann'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function clampZoom(zoom: number): number {
  return Math.min(4.0, Math.max(0.2, Math.round(zoom * 100) / 100));
}

/**
 * Computes optimal physical backing-store scale factor for crystal-sharp HiDPI + zoomed rendering.
 */
export function computeCanvasBackingScale(
  logicalW: number,
  logicalH: number,
  zoom: number,
  devicePixelRatio = 1,
  maxCanvasPixels = 6144
): number {
  const safeDpr = Math.max(1, Math.min(2.5, devicePixelRatio || 1));
  const desired = Math.max(1, zoom * safeDpr);
  const maxDim = Math.max(1, logicalW, logicalH);
  const capByDim = Math.max(1, maxCanvasPixels / maxDim);
  return Math.max(1, Math.min(4.0, desired, capByDim));
}

export function normalizeBox(box: BoundingBox): BoundingBox {
  const x = box.width < 0 ? box.x + box.width : box.x;
  const y = box.height < 0 ? box.y + box.height : box.y;
  return {
    x,
    y,
    width: Math.abs(box.width),
    height: Math.abs(box.height),
  };
}

/**
 * Computes the axis-aligned bounding box for any annotation, stamp, note, or overlaid image.
 */
export function getElementBounds(el: AnnotationElement): BoundingBox {
  switch (el.type) {
    case 'rect':
    case 'ellipse':
    case 'highlight-box':
    case 'text':
    case 'stamp':
    case 'note':
    case 'redact':
    case 'image-overlay':
      return normalizeBox({ x: el.x, y: el.y, width: el.width, height: el.height });

    case 'arrow':
    case 'line': {
      const minX = Math.min(el.x1, el.x2);
      const minY = Math.min(el.y1, el.y2);
      return {
        x: minX,
        y: minY,
        width: Math.max(1, Math.abs(el.x2 - el.x1)),
        height: Math.max(1, Math.abs(el.y2 - el.y1)),
      };
    }

    case 'pen':
    case 'highlighter': {
      if (el.points.length === 0) return { x: 0, y: 0, width: 1, height: 1 };
      let minX = el.points[0].x;
      let maxX = el.points[0].x;
      let minY = el.points[0].y;
      let maxY = el.points[0].y;
      for (const p of el.points) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
      return {
        x: minX,
        y: minY,
        width: Math.max(4, maxX - minX),
        height: Math.max(4, maxY - minY),
      };
    }

    case 'callout': {
      const labelExtraW = el.label.trim() ? Math.min(260, el.label.trim().length * 10 + 30) : 0;
      return {
        x: el.x - el.radius,
        y: el.y - el.radius,
        width: el.radius * 2 + labelExtraW,
        height: el.radius * 2,
      };
    }
  }
}

function distToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const projX = a.x + t * dx;
  const projY = a.y + t * dy;
  return Math.hypot(p.x - projX, p.y - projY);
}

/**
 * Checks whether a canvas-space coordinate intersects an annotation element.
 */
export function hitTestElement(el: AnnotationElement, point: Point, tolerance = 10): boolean {
  switch (el.type) {
    case 'line':
    case 'arrow':
      return (
        distToSegment(point, { x: el.x1, y: el.y1 }, { x: el.x2, y: el.y2 }) <=
        tolerance + el.strokeWidth / 2
      );

    case 'pen':
    case 'highlighter': {
      const thresh = tolerance + el.strokeWidth / 2;
      if (el.points.length === 1) {
        return Math.hypot(point.x - el.points[0].x, point.y - el.points[0].y) <= thresh;
      }
      for (let i = 1; i < el.points.length; i++) {
        if (distToSegment(point, el.points[i - 1], el.points[i]) <= thresh) {
          return true;
        }
      }
      return false;
    }

    case 'ellipse': {
      const b = normalizeBox({ x: el.x, y: el.y, width: el.width, height: el.height });
      const rx = Math.max(1, b.width / 2);
      const ry = Math.max(1, b.height / 2);
      const cx = b.x + rx;
      const cy = b.y + ry;
      const nx = (point.x - cx) / rx;
      const ny = (point.y - cy) / ry;
      const normDist = Math.sqrt(nx * nx + ny * ny);
      if (el.fillOpacity > 0.05) {
        return normDist <= 1.0 + tolerance / Math.min(rx, ry);
      }
      const radialMargin = (tolerance + el.strokeWidth) / Math.max(1, Math.min(rx, ry));
      return Math.abs(normDist - 1.0) <= Math.max(0.18, radialMargin);
    }

    case 'rect': {
      const b = normalizeBox({ x: el.x, y: el.y, width: el.width, height: el.height });
      const pad = tolerance + el.strokeWidth / 2;
      const withinOuter =
        point.x >= b.x - pad &&
        point.x <= b.x + b.width + pad &&
        point.y >= b.y - pad &&
        point.y <= b.y + b.height + pad;
      if (!withinOuter) return false;
      if (el.fillOpacity > 0.05 || b.width < pad * 3 || b.height < pad * 3) {
        return true;
      }
      const strictlyInside =
        point.x > b.x + pad &&
        point.x < b.x + b.width - pad &&
        point.y > b.y + pad &&
        point.y < b.y + b.height - pad;
      return !strictlyInside;
    }

    case 'callout': {
      const b = getElementBounds(el);
      return (
        point.x >= b.x - tolerance &&
        point.x <= b.x + b.width + tolerance &&
        point.y >= b.y - tolerance &&
        point.y <= b.y + b.height + tolerance
      );
    }

    case 'highlight-box':
    case 'text':
    case 'stamp':
    case 'note':
    case 'redact':
    case 'image-overlay': {
      const b = normalizeBox({ x: el.x, y: el.y, width: el.width, height: el.height });
      return (
        point.x >= b.x - tolerance &&
        point.x <= b.x + b.width + tolerance &&
        point.y >= b.y - tolerance &&
        point.y <= b.y + b.height + tolerance
      );
    }
  }
}

/**
 * Finds the topmost unlocked element under the cursor (top z-index first).
 */
export function findTopmostHitElement(
  elements: AnnotationElement[],
  point: Point,
  tolerance = 10
): AnnotationElement | null {
  for (let i = elements.length - 1; i >= 0; i--) {
    const el = elements[i];
    if (!el.locked && hitTestElement(el, point, tolerance)) {
      return el;
    }
  }
  return null;
}

/**
 * Generates interactive drag handles for a selected element.
 */
export function getResizeHandles(el: AnnotationElement): ResizeHandle[] {
  if (el.type === 'line' || el.type === 'arrow') {
    return [
      { position: 'start', x: el.x1, y: el.y1 },
      { position: 'end', x: el.x2, y: el.y2 },
    ];
  }

  if (el.type === 'pen' || el.type === 'highlighter' || el.type === 'callout') {
    return [];
  }

  const b = getElementBounds(el);
  return [
    { position: 'nw', x: b.x, y: b.y },
    { position: 'n', x: b.x + b.width / 2, y: b.y },
    { position: 'ne', x: b.x + b.width, y: b.y },
    { position: 'e', x: b.x + b.width, y: b.y + b.height / 2 },
    { position: 'se', x: b.x + b.width, y: b.y + b.height },
    { position: 's', x: b.x + b.width / 2, y: b.y + b.height },
    { position: 'sw', x: b.x, y: b.y + b.height },
    { position: 'w', x: b.x, y: b.y + b.height / 2 },
  ];
}

export function hitTestHandle(
  el: AnnotationElement,
  point: Point,
  tolerance = 12
): HandlePosition | null {
  const handles = getResizeHandles(el);
  for (const h of handles) {
    if (Math.hypot(point.x - h.x, point.y - h.y) <= tolerance) {
      return h.position;
    }
  }
  return null;
}

/**
 * Translates an element cleanly by (dx, dy) in canvas space.
 */
export function moveElement(el: AnnotationElement, dx: number, dy: number): AnnotationElement {
  switch (el.type) {
    case 'rect':
    case 'ellipse':
    case 'highlight-box':
    case 'text':
    case 'callout':
    case 'stamp':
    case 'note':
    case 'redact':
    case 'image-overlay':
      return { ...el, x: el.x + dx, y: el.y + dy };
    case 'arrow':
    case 'line':
      return { ...el, x1: el.x1 + dx, y1: el.y1 + dy, x2: el.x2 + dx, y2: el.y2 + dy };
    case 'pen':
    case 'highlighter':
      return {
        ...el,
        points: el.points.map((p) => ({ x: p.x + dx, y: p.y + dy })),
      };
  }
}

/**
 * Applies interactive corner/edge/endpoint resizing to a cloned element.
 */
export function applyElementResize(
  original: AnnotationElement,
  handle: HandlePosition,
  deltaX: number,
  deltaY: number,
  keepAspect = false
): AnnotationElement {
  if (original.type === 'line' || original.type === 'arrow') {
    if (handle === 'start') {
      return { ...original, x1: original.x1 + deltaX, y1: original.y1 + deltaY };
    }
    if (handle === 'end') {
      return { ...original, x2: original.x2 + deltaX, y2: original.y2 + deltaY };
    }
    return original;
  }

  if (
    original.type !== 'rect' &&
    original.type !== 'ellipse' &&
    original.type !== 'highlight-box' &&
    original.type !== 'text' &&
    original.type !== 'stamp' &&
    original.type !== 'note' &&
    original.type !== 'redact' &&
    original.type !== 'image-overlay'
  ) {
    return original;
  }

  const base = normalizeBox({
    x: original.x,
    y: original.y,
    width: original.width,
    height: original.height,
  });
  let { x, y, width, height } = base;
  const minSize = 16;

  if (handle.includes('e')) {
    width = Math.max(minSize, base.width + deltaX);
  }
  if (handle.includes('s')) {
    height = Math.max(minSize, base.height + deltaY);
  }
  if (handle.includes('w')) {
    const newW = Math.max(minSize, base.width - deltaX);
    x = base.x + (base.width - newW);
    width = newW;
  }
  if (handle.includes('n')) {
    const newH = Math.max(minSize, base.height - deltaY);
    y = base.y + (base.height - newH);
    height = newH;
  }

  const isCorner = handle.length === 2;
  if (keepAspect && isCorner && base.height > 0) {
    const aspect = base.width / base.height;
    const adjustedH = Math.max(minSize, Math.round(width / aspect));
    if (handle.includes('n')) {
      y = base.y + (base.height - adjustedH);
    }
    height = adjustedH;
  }

  return { ...original, x, y, width, height };
}

/**
 * Reorders an element within the z-order stack cleanly.
 */
export function reorderElement(
  elements: AnnotationElement[],
  id: string,
  direction: 'forward' | 'backward' | 'front' | 'back'
): AnnotationElement[] {
  const idx = elements.findIndex((el) => el.id === id);
  if (idx === -1) return elements;
  const copy = [...elements];
  const [item] = copy.splice(idx, 1);

  switch (direction) {
    case 'front':
      copy.push(item);
      break;
    case 'back':
      copy.unshift(item);
      break;
    case 'forward':
      copy.splice(Math.min(copy.length, idx + 1), 0, item);
      break;
    case 'backward':
      copy.splice(Math.max(0, idx - 1), 0, item);
      break;
  }

  return copy;
}

/**
 * Returns the next sequential numbered step value for Callout annotations.
 */
export function getNextCalloutNumber(elements: AnnotationElement[]): number {
  let maxNum = 0;
  for (const el of elements) {
    if (el.type === 'callout' && el.number > maxNum) {
      maxNum = el.number;
    }
  }
  return maxNum + 1;
}

export function getElementDisplayName(el: AnnotationElement): string {
  switch (el.type) {
    case 'image-overlay':
      return el.name || 'Overlay Image';
    case 'arrow':
      return el.doubleHead ? 'Double Arrow' : 'Arrow';
    case 'line':
      return 'Line';
    case 'rect':
      return 'Box / Rect';
    case 'ellipse':
      return 'Circle / Oval';
    case 'highlight-box':
      return 'Text Highlight';
    case 'pen':
      return 'Marker Stroke';
    case 'highlighter':
      return 'Free Highlighter';
    case 'text':
      return el.text.trim() ? `Text: ${el.text.trim().slice(0, 18)}` : 'Text Box';
    case 'stamp':
      return `Stamp: ${el.label}`;
    case 'note':
      return el.text.trim() ? `Note: ${el.text.trim().slice(0, 16)}` : 'Sticky Note';
    case 'callout':
      return `Step #${el.number}${el.label ? `: ${el.label.slice(0, 14)}` : ''}`;
    case 'redact':
      return el.mode === 'whiteout'
        ? 'Whiteout Cover'
        : el.mode === 'pixelate'
        ? 'Blur / Pixelate'
        : 'Solid Blackout';
  }
}

/* -------------------------------------------------------------------------- */
/*                       Page Organization State Helpers                      */
/* -------------------------------------------------------------------------- */

export function renumberPages(pages: AnnotatedPage[]): AnnotatedPage[] {
  return pages.map((p, idx) => ({ ...p, pageNumber: idx + 1 }));
}

function rotatePointInPage(pt: Point, oldW: number, oldH: number, deltaDeg: 90 | -90): Point {
  if (deltaDeg === 90) {
    return { x: oldH - pt.y, y: pt.x };
  }
  return { x: pt.y, y: oldW - pt.x };
}

function rotateBoxInPage(
  x: number,
  y: number,
  width: number,
  height: number,
  oldW: number,
  oldH: number,
  deltaDeg: 90 | -90
): BoundingBox {
  const b = normalizeBox({ x, y, width, height });
  if (deltaDeg === 90) {
    return {
      x: oldH - (b.y + b.height),
      y: b.x,
      width: b.height,
      height: b.width,
    };
  }
  return {
    x: b.y,
    y: oldW - (b.x + b.width),
    width: b.height,
    height: b.width,
  };
}

/**
 * Rotates a page cleanly by +90 (clockwise) or -90 (counter-clockwise) degrees,
 * transforming page dimensions and element positions consistently.
 */
export function rotatePageState(page: AnnotatedPage, deltaDeg: 90 | -90): AnnotatedPage {
  const prevRot = page.rotationDeg ?? 0;
  const nextRot = (((prevRot + deltaDeg) % 360) + 360) % 360 as 0 | 90 | 180 | 270;
  const oldW = page.width;
  const oldH = page.height;

  const rotatedElements: AnnotationElement[] = page.elements.map((el) => {
    switch (el.type) {
      case 'rect':
      case 'ellipse':
      case 'highlight-box':
      case 'text':
      case 'stamp':
      case 'note':
      case 'redact':
      case 'image-overlay': {
        const nb = rotateBoxInPage(el.x, el.y, el.width, el.height, oldW, oldH, deltaDeg);
        return { ...el, ...nb };
      }
      case 'arrow':
      case 'line': {
        const p1 = rotatePointInPage({ x: el.x1, y: el.y1 }, oldW, oldH, deltaDeg);
        const p2 = rotatePointInPage({ x: el.x2, y: el.y2 }, oldW, oldH, deltaDeg);
        return { ...el, x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y };
      }
      case 'pen':
      case 'highlighter':
        return {
          ...el,
          points: el.points.map((p) => rotatePointInPage(p, oldW, oldH, deltaDeg)),
        };
      case 'callout': {
        const np = rotatePointInPage({ x: el.x, y: el.y }, oldW, oldH, deltaDeg);
        return { ...el, x: np.x, y: np.y };
      }
    }
  });

  return {
    ...page,
    width: oldH,
    height: oldW,
    rotationDeg: nextRot,
    elements: rotatedElements,
  };
}

export function duplicatePageAt(pages: AnnotatedPage[], index: number): AnnotatedPage[] {
  const src = pages[index];
  if (!src) return pages;
  const cloned: AnnotatedPage = {
    ...src,
    id: createAnnotationId('page'),
    elements: src.elements.map((el) => ({ ...el, id: createAnnotationId(el.type) })),
  };
  const next = [...pages];
  next.splice(index + 1, 0, cloned);
  return renumberPages(next);
}

export function movePageIndex(
  pages: AnnotatedPage[],
  fromIdx: number,
  toIdx: number
): AnnotatedPage[] {
  if (
    fromIdx < 0 ||
    fromIdx >= pages.length ||
    toIdx < 0 ||
    toIdx >= pages.length ||
    fromIdx === toIdx
  ) {
    return pages;
  }
  const copy = [...pages];
  const [item] = copy.splice(fromIdx, 1);
  copy.splice(toIdx, 0, item);
  return renumberPages(copy);
}

export function deletePagesByIds(pages: AnnotatedPage[], idsToDelete: Set<string>): AnnotatedPage[] {
  const remaining = pages.filter((p) => !idsToDelete.has(p.id));
  if (remaining.length === 0) return pages; // Keep at least 1 page safely
  return renumberPages(remaining);
}

/* -------------------------------------------------------------------------- */
/*                         Canvas Rendering Engine                            */
/* -------------------------------------------------------------------------- */

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }
  return hex;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(Math.max(0, r), w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawArrowhead(
  ctx: CanvasRenderingContext2D,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  headLength: number
) {
  const angle = Math.atan2(toY - fromY, toX - fromX);
  ctx.beginPath();
  ctx.moveTo(toX, toY);
  ctx.lineTo(
    toX - headLength * Math.cos(angle - Math.PI / 7),
    toY - headLength * Math.sin(angle - Math.PI / 7)
  );
  ctx.lineTo(
    toX - headLength * 0.72 * Math.cos(angle),
    toY - headLength * 0.72 * Math.sin(angle)
  );
  ctx.lineTo(
    toX - headLength * Math.cos(angle + Math.PI / 7),
    toY - headLength * Math.sin(angle + Math.PI / 7)
  );
  ctx.closePath();
  ctx.fill();
}

function drawFreehandSmooth(ctx: CanvasRenderingContext2D, points: Point[]) {
  if (points.length === 0) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  if (points.length === 1) {
    ctx.lineTo(points[0].x + 0.1, points[0].y + 0.1);
  } else {
    for (let i = 1; i < points.length - 1; i++) {
      const midX = (points[i].x + points[i + 1].x) / 2;
      const midY = (points[i].y + points[i + 1].y) / 2;
      ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY);
    }
    const last = points[points.length - 1];
    ctx.lineTo(last.x, last.y);
  }
  ctx.stroke();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const out: string[] = [];
  const paragraphs = text.split('\n');
  const limit = Math.max(40, maxWidth);

  for (const para of paragraphs) {
    if (!para) {
      out.push('');
      continue;
    }
    const words = para.split(/(\s+)/);
    let line = '';
    for (const seg of words) {
      const candidate = line + seg;
      if (ctx.measureText(candidate).width <= limit || !line) {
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

function applyPixelateRegion(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number
) {
  const rx = Math.max(0, Math.round(x));
  const ry = Math.max(0, Math.round(y));
  const rw = Math.max(0, Math.round(width));
  const rh = Math.max(0, Math.round(height));
  if (rw <= 2 || rh <= 2) return;

  const transform = typeof ctx.getTransform === 'function' ? ctx.getTransform() : { a: 1, d: 1 };
  const scaleX = Math.max(0.1, Math.abs(transform.a || 1));
  const scaleY = Math.max(0.1, Math.abs(transform.d || 1));

  const srcX = Math.max(0, Math.round(rx * scaleX));
  const srcY = Math.max(0, Math.round(ry * scaleY));
  const srcW = Math.min(ctx.canvas.width - srcX, Math.round(rw * scaleX));
  const srcH = Math.min(ctx.canvas.height - srcY, Math.round(rh * scaleY));
  if (srcW <= 2 || srcH <= 2) return;

  const blockSize = Math.max(10, Math.round(Math.min(srcW, srcH) / 7));
  const smallW = Math.max(2, Math.ceil(srcW / blockSize));
  const smallH = Math.max(2, Math.ceil(srcH / blockSize));

  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = smallW;
  tempCanvas.height = smallH;
  const tCtx = tempCanvas.getContext('2d');
  if (!tCtx) return;

  tCtx.drawImage(ctx.canvas, srcX, srcY, srcW, srcH, 0, 0, smallW, smallH);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tempCanvas, 0, 0, smallW, smallH, rx, ry, rw, rh);
  ctx.restore();
}

/**
 * Draws an individual annotation, stamp, sticky note, or overlaid image onto the 2D canvas context.
 */
export function drawAnnotationElement(
  ctx: CanvasRenderingContext2D,
  el: AnnotationElement,
  imageMap: Map<string, CanvasImageSource>
) {
  ctx.save();
  ctx.globalAlpha = el.opacity ?? 1;

  switch (el.type) {
    case 'image-overlay': {
      const b = normalizeBox({ x: el.x, y: el.y, width: el.width, height: el.height });
      const img = imageMap.get(el.imageId);
      if (el.shadow) {
        ctx.shadowColor = 'rgba(15, 23, 42, 0.24)';
        ctx.shadowBlur = 18;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 6;
      }

      if (el.borderRadius > 0) {
        ctx.save();
        drawRoundedRectPath(ctx, b.x, b.y, b.width, b.height, el.borderRadius);
        ctx.clip();
        if (img) {
          ctx.drawImage(img, b.x, b.y, b.width, b.height);
        } else {
          ctx.fillStyle = '#E2E8F0';
          ctx.fillRect(b.x, b.y, b.width, b.height);
        }
        ctx.restore();
      } else if (img) {
        ctx.drawImage(img, b.x, b.y, b.width, b.height);
      } else {
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(b.x, b.y, b.width, b.height);
      }

      ctx.shadowColor = 'transparent';
      if (el.borderWidth > 0) {
        ctx.strokeStyle = el.borderColor;
        ctx.lineWidth = el.borderWidth;
        drawRoundedRectPath(ctx, b.x, b.y, b.width, b.height, el.borderRadius);
        ctx.stroke();
      }
      break;
    }

    case 'rect': {
      const b = normalizeBox({ x: el.x, y: el.y, width: el.width, height: el.height });
      drawRoundedRectPath(ctx, b.x, b.y, b.width, b.height, el.cornerRadius);
      if (el.fillOpacity > 0) {
        ctx.fillStyle = hexToRgba(el.color, el.fillOpacity);
        ctx.fill();
      }
      ctx.strokeStyle = el.color;
      ctx.lineWidth = el.strokeWidth;
      ctx.lineJoin = 'round';
      ctx.stroke();
      break;
    }

    case 'ellipse': {
      const b = normalizeBox({ x: el.x, y: el.y, width: el.width, height: el.height });
      const rx = Math.max(1, b.width / 2);
      const ry = Math.max(1, b.height / 2);
      ctx.beginPath();
      ctx.ellipse(b.x + rx, b.y + ry, rx, ry, 0, 0, Math.PI * 2);
      if (el.fillOpacity > 0) {
        ctx.fillStyle = hexToRgba(el.color, el.fillOpacity);
        ctx.fill();
      }
      ctx.strokeStyle = el.color;
      ctx.lineWidth = el.strokeWidth;
      ctx.stroke();
      break;
    }

    case 'highlight-box': {
      const b = normalizeBox({ x: el.x, y: el.y, width: el.width, height: el.height });
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = (el.opacity ?? 1) * 0.45;
      ctx.fillStyle = el.color;
      drawRoundedRectPath(ctx, b.x, b.y, b.width, b.height, 4);
      ctx.fill();
      ctx.restore();
      break;
    }

    case 'line': {
      ctx.strokeStyle = el.color;
      ctx.lineWidth = el.strokeWidth;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(el.x1, el.y1);
      ctx.lineTo(el.x2, el.y2);
      ctx.stroke();
      break;
    }

    case 'arrow': {
      const headLen = Math.max(14, el.strokeWidth * 3.8);
      const len = Math.hypot(el.x2 - el.x1, el.y2 - el.y1);
      const angle = Math.atan2(el.y2 - el.y1, el.x2 - el.x1);
      const trim = Math.min(len * 0.3, headLen * 0.55);

      const startX = el.doubleHead ? el.x1 + trim * Math.cos(angle) : el.x1;
      const startY = el.doubleHead ? el.y1 + trim * Math.sin(angle) : el.y1;
      const endX = el.x2 - trim * Math.cos(angle);
      const endY = el.y2 - trim * Math.sin(angle);

      ctx.strokeStyle = el.color;
      ctx.fillStyle = el.color;
      ctx.lineWidth = el.strokeWidth;
      ctx.lineCap = 'round';

      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      drawArrowhead(ctx, el.x1, el.y1, el.x2, el.y2, headLen);
      if (el.doubleHead) {
        drawArrowhead(ctx, el.x2, el.y2, el.x1, el.y1, headLen);
      }
      break;
    }

    case 'pen': {
      ctx.strokeStyle = el.color;
      ctx.lineWidth = el.strokeWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      drawFreehandSmooth(ctx, el.points);
      break;
    }

    case 'highlighter': {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = (el.opacity ?? 1) * 0.42;
      ctx.strokeStyle = el.color;
      ctx.lineWidth = Math.max(16, el.strokeWidth * 3.5);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      drawFreehandSmooth(ctx, el.points);
      ctx.restore();
      break;
    }

    case 'redact': {
      const b = normalizeBox({ x: el.x, y: el.y, width: el.width, height: el.height });
      if (el.mode === 'whiteout') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(b.x, b.y, b.width, b.height);
      } else if (el.mode === 'pixelate') {
        applyPixelateRegion(ctx, b.x, b.y, b.width, b.height);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = 1;
        ctx.strokeRect(b.x, b.y, b.width, b.height);
      } else {
        ctx.fillStyle = el.color || '#0F172A';
        ctx.fillRect(b.x, b.y, b.width, b.height);
      }
      break;
    }

    case 'text': {
      const b = normalizeBox({ x: el.x, y: el.y, width: el.width, height: el.height });
      const padX = 12;
      const padY = 8;
      const family = el.fontFamily || 'Helvetica, Arial, system-ui, sans-serif';
      const font = `${el.italic ? 'italic ' : ''}${el.bold ? '700' : '500'} ${el.fontSize}px ${family}`;
      ctx.font = font;
      const lines = wrapTextLines(ctx, el.text || 'Text note', b.width - padX * 2);
      const lineHeight = el.fontSize * 1.32;
      const renderedH = Math.max(b.height, lines.length * lineHeight + padY * 2);

      if (el.bgOpacity > 0) {
        ctx.fillStyle = hexToRgba(el.bgColor, el.bgOpacity);
        drawRoundedRectPath(ctx, b.x, b.y, b.width, renderedH, 8);
        ctx.fill();
        if (el.bgColor.toUpperCase() !== '#FFFFFF') {
          ctx.strokeStyle = hexToRgba(el.color, 0.25);
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }

      ctx.fillStyle = el.color;
      ctx.textBaseline = 'top';
      const align = el.align || 'left';
      ctx.textAlign = align;
      const textX =
        align === 'center'
          ? b.x + b.width / 2
          : align === 'right'
          ? b.x + b.width - padX
          : b.x + padX;

      let cursorY = b.y + padY;
      for (const ln of lines) {
        ctx.fillText(ln, textX, cursorY);
        cursorY += lineHeight;
      }
      break;
    }

    case 'stamp': {
      const b = normalizeBox({ x: el.x, y: el.y, width: el.width, height: el.height });
      ctx.fillStyle = el.filled ? el.color : hexToRgba(el.color, 0.08);
      drawRoundedRectPath(ctx, b.x, b.y, b.width, b.height, 10);
      ctx.fill();

      ctx.strokeStyle = el.color;
      ctx.lineWidth = Math.max(3, Math.round(b.height * 0.065));
      drawRoundedRectPath(ctx, b.x, b.y, b.width, b.height, 10);
      ctx.stroke();

      // Inner hairline seal border
      ctx.lineWidth = 1.2;
      drawRoundedRectPath(ctx, b.x + 6, b.y + 6, Math.max(4, b.width - 12), Math.max(4, b.height - 12), 6);
      ctx.stroke();

      const mainFontSize = Math.max(14, Math.min(Math.round(b.height * 0.42), Math.round((b.width * 1.15) / Math.max(4, el.label.length))));
      ctx.fillStyle = el.filled ? '#FFFFFF' : el.color;
      ctx.font = `800 ${mainFontSize}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        el.label.toUpperCase(),
        b.x + b.width / 2,
        el.sublabel ? b.y + b.height * 0.42 : b.y + b.height / 2 + 1
      );

      if (el.sublabel) {
        const subFontSize = Math.max(10, Math.round(mainFontSize * 0.52));
        ctx.font = `600 ${subFontSize}px system-ui, -apple-system, sans-serif`;
        ctx.fillText(el.sublabel, b.x + b.width / 2, b.y + b.height * 0.74);
      }
      break;
    }

    case 'note': {
      const b = normalizeBox({ x: el.x, y: el.y, width: el.width, height: el.height });
      ctx.shadowColor = 'rgba(15, 23, 42, 0.2)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 4;

      ctx.fillStyle = el.color || '#FEF08A';
      drawRoundedRectPath(ctx, b.x, b.y, b.width, b.height, 10);
      ctx.fill();

      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Top sticky note header strip
      ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
      ctx.fillRect(b.x, b.y, b.width, 26);

      ctx.fillStyle = '#0F172A';
      ctx.font = '700 12px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('NOTE', b.x + 12, b.y + 13);

      const fontSize = Math.max(14, Math.min(20, Math.round(b.width * 0.075)));
      ctx.font = `500 ${fontSize}px system-ui, -apple-system, sans-serif`;
      ctx.textBaseline = 'top';
      const lines = wrapTextLines(ctx, el.text || 'Sticky feedback note...', b.width - 24);
      let cy = b.y + 36;
      for (const ln of lines) {
        if (cy + fontSize > b.y + b.height - 8) break;
        ctx.fillText(ln, b.x + 12, cy);
        cy += fontSize * 1.32;
      }
      break;
    }

    case 'callout': {
      const r = el.radius;
      ctx.shadowColor = 'rgba(15, 23, 42, 0.25)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 3;

      ctx.beginPath();
      ctx.arc(el.x, el.y, r, 0, Math.PI * 2);
      ctx.fillStyle = el.color;
      ctx.fill();

      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = el.textColor || '#FFFFFF';
      ctx.font = `700 ${Math.round(r * 1.05)}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(el.number), el.x, el.y + 1);

      if (el.label.trim()) {
        const fontSize = Math.max(14, Math.round(r * 0.85));
        ctx.font = `600 ${fontSize}px system-ui, -apple-system, sans-serif`;
        const textW = ctx.measureText(el.label.trim()).width;
        const tagX = el.x + r + 8;
        const tagH = Math.max(r * 1.75, fontSize + 12);
        const tagY = el.y - tagH / 2;
        const tagW = textW + 20;

        ctx.fillStyle = '#0F172A';
        drawRoundedRectPath(ctx, tagX, tagY, tagW, tagH, 8);
        ctx.fill();
        ctx.strokeStyle = el.color;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(el.label.trim(), tagX + 10, el.y + 1);
      }
      break;
    }
  }

  ctx.restore();
}

/**
 * Draws the page base (respecting rotationDeg) + all annotation elements onto a canvas.
 */
export function renderAnnotatedPageToCanvas(
  page: AnnotatedPage,
  imageMap: Map<string, CanvasImageSource>,
  selectedElementId?: string | null,
  draftElement?: AnnotationElement | null,
  highlightBoxes?: BoundingBox[],
  backingScale = 1
): HTMLCanvasElement {
  const safeScale = Math.max(1, backingScale);
  const logicalW = Math.max(1, Math.round(page.width));
  const logicalH = Math.max(1, Math.round(page.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(logicalW * safeScale));
  canvas.height = Math.max(1, Math.round(logicalH * safeScale));
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(safeScale, 0, 0, safeScale, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  ctx.fillStyle = page.backgroundColor || '#FFFFFF';
  ctx.fillRect(0, 0, logicalW, logicalH);

  if (page.baseImageId) {
    const baseImg = imageMap.get(page.baseImageId);
    if (baseImg) {
      const rot = page.rotationDeg ?? 0;
      if (rot === 0) {
        ctx.drawImage(baseImg, 0, 0, logicalW, logicalH);
      } else {
        ctx.save();
        ctx.translate(logicalW / 2, logicalH / 2);
        ctx.rotate((rot * Math.PI) / 180);
        const swap = rot === 90 || rot === 270;
        const dw = swap ? logicalH : logicalW;
        const dh = swap ? logicalW : logicalH;
        ctx.drawImage(baseImg, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
      }
    }
  }

  if (highlightBoxes && highlightBoxes.length > 0) {
    ctx.save();
    for (const hb of highlightBoxes) {
      ctx.fillStyle = 'rgba(250, 204, 21, 0.45)';
      ctx.strokeStyle = '#EAB308';
      ctx.lineWidth = 2;
      ctx.fillRect(hb.x - 3, hb.y - 3, hb.width + 6, hb.height + 6);
      ctx.strokeRect(hb.x - 3, hb.y - 3, hb.width + 6, hb.height + 6);
    }
    ctx.restore();
  }

  for (const el of page.elements) {
    drawAnnotationElement(ctx, el, imageMap);
  }

  if (draftElement) {
    drawAnnotationElement(ctx, draftElement, imageMap);
  }

  if (selectedElementId) {
    const selected = page.elements.find((el) => el.id === selectedElementId);
    if (selected) {
      drawSelectionChrome(ctx, selected);
    }
  }

  return canvas;
}

/**
 * Draws the interactive selection outline & corner handles onto an already-rendered canvas.
 * Scales stroke & handle size inversely by `viewZoom` so dots/lines never bloat when zoomed in.
 */
export function drawSelectionChrome(
  ctx: CanvasRenderingContext2D,
  el: AnnotationElement,
  viewZoom = 1
) {
  ctx.save();
  const bounds = getElementBounds(el);
  const invScale = 1 / Math.max(0.25, viewZoom);

  ctx.strokeStyle = '#0EA5E9';
  ctx.lineWidth = 1.25 * invScale;
  ctx.setLineDash([5 * invScale, 3.5 * invScale]);
  ctx.strokeRect(bounds.x, bounds.y, bounds.width, bounds.height);
  ctx.setLineDash([]);

  const handleRadius = 4.5 * invScale;
  const handles = getResizeHandles(el);
  for (const h of handles) {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 1.5 * invScale;
    ctx.beginPath();
    ctx.arc(h.x, h.y, handleRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Exports all annotated pages into a crisp 300 DPI lossless (/FlateDecode) multi-page PDF binary.
 */
export async function exportAnnotatedPagesToPdfBytes(
  pages: AnnotatedPage[],
  imageMap: Map<string, CanvasImageSource>,
  exportScale = 2
): Promise<Uint8Array> {
  const canvases = pages.map((pg) => {
    const cappedScale = Math.max(
      1,
      Math.min(exportScale, 4200 / Math.max(1, pg.width, pg.height))
    );
    return renderAnnotatedPageToCanvas(pg, imageMap, null, null, undefined, cappedScale);
  });
  return await createMultiPagePdfFromCanvasPages(canvases, 300);
}

/**
 * Renders a single page cleanly to PNG or JPG Blob at high sharpness.
 */
export async function exportAnnotatedPageToImageBlob(
  page: AnnotatedPage,
  imageMap: Map<string, CanvasImageSource>,
  format: 'png' | 'jpg' = 'png',
  exportScale = 1.5
): Promise<Blob> {
  const cappedScale = Math.max(
    1,
    Math.min(exportScale, 4200 / Math.max(1, page.width, page.height))
  );
  const canvas = renderAnnotatedPageToCanvas(page, imageMap, null, null, undefined, cappedScale);
  const mime = format === 'png' ? 'image/png' : 'image/jpeg';
  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Image export failed.'))),
      mime,
      format === 'jpg' ? 0.96 : undefined
    );
  });
}

/**
 * Exports every annotated page cleanly as PNG images inside a single ZIP archive.
 */
export async function exportAnnotatedPagesToZipBlob(
  pages: AnnotatedPage[],
  imageMap: Map<string, CanvasImageSource>
): Promise<Blob> {
  const files: Record<string, Uint8Array> = {};
  for (let i = 0; i < pages.length; i++) {
    const blob = await exportAnnotatedPageToImageBlob(pages[i], imageMap, 'png');
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const padded = String(i + 1).padStart(2, '0');
    files[`page-${padded}.png`] = bytes;
  }
  const zipped = zipSync(files, { level: 0 });
  return new Blob([zipped.buffer as ArrayBuffer], { type: 'application/zip' });
}
