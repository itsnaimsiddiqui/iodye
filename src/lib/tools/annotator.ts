import { createMultiPagePdfFromJpegs } from './file-converter';

export type AnnotationToolType =
  | 'select'
  | 'arrow'
  | 'rect'
  | 'ellipse'
  | 'line'
  | 'pen'
  | 'highlighter'
  | 'text'
  | 'callout'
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
  bold: boolean;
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

export interface RedactAnnotation extends BaseAnnotation {
  type: 'redact';
  x: number;
  y: number;
  width: number;
  height: number;
  mode: 'pixelate' | 'solid';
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
  | LineArrowAnnotation
  | FreehandAnnotation
  | TextAnnotation
  | CalloutAnnotation
  | RedactAnnotation
  | ImageOverlayAnnotation;

export interface AnnotatedPage {
  id: string;
  pageNumber: number;
  width: number;
  height: number;
  backgroundColor: string;
  baseImageId?: string;
  elements: AnnotationElement[];
}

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

export function createAnnotationId(prefix = 'ann'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

export function clampZoom(zoom: number): number {
  return Math.min(3.0, Math.max(0.2, Math.round(zoom * 100) / 100));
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
 * Computes the axis-aligned bounding box for any annotation or overlaid image element.
 */
export function getElementBounds(el: AnnotationElement): BoundingBox {
  switch (el.type) {
    case 'rect':
    case 'ellipse':
    case 'text':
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
      return distToSegment(point, { x: el.x1, y: el.y1 }, { x: el.x2, y: el.y2 }) <= tolerance + el.strokeWidth / 2;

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

    case 'text':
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
    case 'text':
    case 'callout':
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
    original.type !== 'text' &&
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
  const minSize = 18;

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
      return 'Rectangle';
    case 'ellipse':
      return 'Circle / Oval';
    case 'pen':
      return 'Freehand Pen';
    case 'highlighter':
      return 'Highlighter';
    case 'text':
      return el.text.trim() ? `Text: ${el.text.trim().slice(0, 18)}` : 'Text Note';
    case 'callout':
      return `Step #${el.number}${el.label ? `: ${el.label.slice(0, 14)}` : ''}`;
    case 'redact':
      return el.mode === 'pixelate' ? 'Blur / Pixelate' : 'Solid Redact';
  }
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
  const rw = Math.min(ctx.canvas.width - rx, Math.round(width));
  const rh = Math.min(ctx.canvas.height - ry, Math.round(height));
  if (rw <= 2 || rh <= 2) return;

  const blockSize = Math.max(10, Math.round(Math.min(rw, rh) / 7));
  const smallW = Math.max(2, Math.ceil(rw / blockSize));
  const smallH = Math.max(2, Math.ceil(rh / blockSize));

  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = smallW;
  tempCanvas.height = smallH;
  const tCtx = tempCanvas.getContext('2d');
  if (!tCtx) return;

  tCtx.drawImage(ctx.canvas, rx, ry, rw, rh, 0, 0, smallW, smallH);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tempCanvas, 0, 0, smallW, smallH, rx, ry, rw, rh);
  ctx.restore();
}

/**
 * Draws an individual annotation or overlaid image onto the 2D canvas context.
 */
export function drawAnnotationElement(
  ctx: CanvasRenderingContext2D,
  el: AnnotationElement,
  imageMap: Map<string, HTMLImageElement>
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
      ctx.globalAlpha = (el.opacity ?? 1) * 0.36;
      ctx.strokeStyle = el.color;
      ctx.lineWidth = Math.max(14, el.strokeWidth * 3.2);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      drawFreehandSmooth(ctx, el.points);
      break;
    }

    case 'redact': {
      const b = normalizeBox({ x: el.x, y: el.y, width: el.width, height: el.height });
      if (el.mode === 'pixelate') {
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
      const font = `${el.bold ? '700' : '500'} ${el.fontSize}px system-ui, -apple-system, sans-serif`;
      ctx.font = font;
      const lines = wrapTextLines(ctx, el.text || 'Text note', b.width - padX * 2);
      const lineHeight = el.fontSize * 1.32;
      const renderedH = Math.max(b.height, lines.length * lineHeight + padY * 2);

      if (el.bgOpacity > 0) {
        ctx.fillStyle = hexToRgba(el.bgColor, el.bgOpacity);
        drawRoundedRectPath(ctx, b.x, b.y, b.width, renderedH, 8);
        ctx.fill();
        ctx.strokeStyle = hexToRgba(el.color, 0.25);
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      ctx.fillStyle = el.color;
      ctx.textBaseline = 'top';
      let cursorY = b.y + padY;
      for (const ln of lines) {
        ctx.fillText(ln, b.x + padX, cursorY);
        cursorY += lineHeight;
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
 * Renders a single AnnotatedPage (base PDF page/image + overlaid images + markups) cleanly to an HTMLCanvasElement.
 */
export function renderAnnotatedPageToCanvas(
  page: AnnotatedPage,
  imageMap: Map<string, HTMLImageElement>,
  selectedElementId?: string | null,
  draftElement?: AnnotationElement | null
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(page.width));
  canvas.height = Math.max(1, Math.round(page.height));
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = page.backgroundColor || '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (page.baseImageId) {
    const baseImg = imageMap.get(page.baseImageId);
    if (baseImg) {
      ctx.drawImage(baseImg, 0, 0, canvas.width, canvas.height);
    }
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
 */
export function drawSelectionChrome(ctx: CanvasRenderingContext2D, el: AnnotationElement) {
  ctx.save();
  const bounds = getElementBounds(el);

  ctx.strokeStyle = '#0EA5E9';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.strokeRect(bounds.x - 4, bounds.y - 4, bounds.width + 8, bounds.height + 8);
  ctx.setLineDash([]);

  const handles = getResizeHandles(el);
  for (const h of handles) {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(h.x, h.y, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Exports all annotated pages into a crisp multi-page PDF binary without uploading anything.
 */
export async function exportAnnotatedPagesToPdfBytes(
  pages: AnnotatedPage[],
  imageMap: Map<string, HTMLImageElement>
): Promise<Uint8Array> {
  const jpegPages: Array<{ jpegBytes: Uint8Array; width: number; height: number }> = [];

  for (const page of pages) {
    const canvas = renderAnnotatedPageToCanvas(page, imageMap, null, null);
    const jpegBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Failed to encode annotated page to JPEG.'))),
        'image/jpeg',
        0.92
      );
    });
    const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
    jpegPages.push({
      jpegBytes,
      width: canvas.width,
      height: canvas.height,
    });
  }

  return createMultiPagePdfFromJpegs(jpegPages);
}

/**
 * Renders the current page cleanly to PNG or JPG Blob.
 */
export async function exportAnnotatedPageToImageBlob(
  page: AnnotatedPage,
  imageMap: Map<string, HTMLImageElement>,
  format: 'png' | 'jpg' = 'png'
): Promise<Blob> {
  const canvas = renderAnnotatedPageToCanvas(page, imageMap, null, null);
  const mime = format === 'png' ? 'image/png' : 'image/jpeg';
  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Image export failed.'))),
      mime,
      format === 'jpg' ? 0.94 : undefined
    );
  });
}
