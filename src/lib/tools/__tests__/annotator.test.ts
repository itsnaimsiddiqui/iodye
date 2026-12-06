import { describe, it, expect } from 'vitest';
import {
  AnnotationElement,
  getElementBounds,
  hitTestElement,
  findTopmostHitElement,
  applyElementResize,
  moveElement,
  reorderElement,
  getNextCalloutNumber,
  clampZoom,
  normalizeBox,
} from '../annotator';

describe('Annotate & Markup Engine', () => {
  it('normalizes negative-dimension boxes created by reverse dragging', () => {
    expect(normalizeBox({ x: 200, y: 150, width: -80, height: -50 })).toEqual({
      x: 120,
      y: 100,
      width: 80,
      height: 50,
    });
  });

  it('hit-tests arrow segments, overlaid images, ellipses, and skips locked elements', () => {
    const overlayImg: AnnotationElement = {
      id: 'ov1',
      type: 'image-overlay',
      x: 100,
      y: 100,
      width: 300,
      height: 200,
      imageId: 'img_1',
      name: 'Reference',
      naturalWidth: 600,
      naturalHeight: 400,
      borderRadius: 8,
      borderWidth: 2,
      borderColor: '#0EA5E9',
      shadow: true,
    };

    const arrowOnTop: AnnotationElement = {
      id: 'arr1',
      type: 'arrow',
      x1: 120,
      y1: 120,
      x2: 260,
      y2: 260,
      color: '#EF4444',
      strokeWidth: 4,
    };

    const lockedRect: AnnotationElement = {
      id: 'rect_locked',
      type: 'rect',
      x: 90,
      y: 90,
      width: 350,
      height: 250,
      color: '#10B981',
      strokeWidth: 4,
      fillOpacity: 0.2,
      cornerRadius: 4,
      locked: true,
    };

    // Diagonal point (190, 190) intersects both overlay image AND arrowOnTop,
    // and topmost unlocked element must resolve to arrowOnTop!
    const topHit = findTopmostHitElement([overlayImg, arrowOnTop, lockedRect], { x: 190, y: 190 });
    expect(topHit?.id).toBe('arr1');

    // Point on overlay image away from arrow hits overlayImg cleanly
    const overlayHit = findTopmostHitElement([overlayImg, arrowOnTop, lockedRect], { x: 350, y: 150 });
    expect(overlayHit?.id).toBe('ov1');

    const oval: AnnotationElement = {
      id: 'oval1',
      type: 'ellipse',
      x: 100,
      y: 100,
      width: 200,
      height: 100,
      color: '#EF4444',
      strokeWidth: 4,
      fillOpacity: 0,
    };
    expect(hitTestElement(oval, { x: 200, y: 100 }, 8)).toBe(true); // top perimeter
    expect(hitTestElement(oval, { x: 200, y: 150 }, 8)).toBe(false); // hollow center
  });

  it('resizes overlay images with aspect lock and adjusts arrow endpoints cleanly', () => {
    const overlayImg: AnnotationElement = {
      id: 'ov1',
      type: 'image-overlay',
      x: 50,
      y: 50,
      width: 200,
      height: 100,
      imageId: 'img_1',
      name: 'Snippet',
      naturalWidth: 400,
      naturalHeight: 200,
      borderRadius: 4,
      borderWidth: 0,
      borderColor: '#000',
      shadow: false,
    };

    const resized = applyElementResize(overlayImg, 'se', 100, 10, true);
    expect(resized.type).toBe('image-overlay');
    if (resized.type === 'image-overlay') {
      expect(resized.width).toBe(300);
      expect(resized.height).toBe(150); // aspect ratio 2:1 preserved!
    }

    const arrow: AnnotationElement = {
      id: 'a1',
      type: 'arrow',
      x1: 10,
      y1: 20,
      x2: 100,
      y2: 200,
      color: '#EF4444',
      strokeWidth: 4,
    };
    const resizedArrow = applyElementResize(arrow, 'end', 40, -20);
    if (resizedArrow.type === 'arrow') {
      expect(resizedArrow.x1).toBe(10);
      expect(resizedArrow.x2).toBe(140);
      expect(resizedArrow.y2).toBe(180);
    }

    const moved = moveElement(arrow, 15, -5);
    if (moved.type === 'arrow') {
      expect(moved.x1).toBe(25);
      expect(moved.y1).toBe(15);
      expect(moved.x2).toBe(115);
      expect(moved.y2).toBe(195);
    }
  });

  it('reorders z-index layers cleanly so markups stay above overlaid pictures', () => {
    const items: AnnotationElement[] = [
      { id: 'img', type: 'redact', x: 0, y: 0, width: 100, height: 100, mode: 'solid', color: '#000' },
      { id: 'box', type: 'rect', x: 10, y: 10, width: 50, height: 50, color: '#EF4444', strokeWidth: 3, fillOpacity: 0, cornerRadius: 4 },
      { id: 'arr', type: 'line', x1: 0, y1: 0, x2: 50, y2: 50, color: '#0284C7', strokeWidth: 3 },
    ];

    expect(reorderElement(items, 'img', 'front').map((x) => x.id)).toEqual(['box', 'arr', 'img']);
    expect(reorderElement(items, 'arr', 'backward').map((x) => x.id)).toEqual(['img', 'arr', 'box']);
    expect(reorderElement(items, 'arr', 'back').map((x) => x.id)).toEqual(['arr', 'img', 'box']);
  });

  it('auto-increments step callout numbers and computes callout bounds with label', () => {
    const elements: AnnotationElement[] = [
      { id: 'c1', type: 'callout', x: 100, y: 100, radius: 18, number: 1, label: 'Click here', color: '#EF4444', textColor: '#FFF' },
      { id: 'c2', type: 'callout', x: 220, y: 180, radius: 18, number: 3, label: '', color: '#0284C7', textColor: '#FFF' },
    ];
    expect(getNextCalloutNumber(elements)).toBe(4);
    expect(getNextCalloutNumber([])).toBe(1);

    const boundsWithLabel = getElementBounds(elements[0]);
    const boundsNoLabel = getElementBounds(elements[1]);
    expect(boundsWithLabel.width).toBeGreaterThan(boundsNoLabel.width);
    expect(clampZoom(5)).toBe(3.0);
    expect(clampZoom(0.05)).toBe(0.2);
  });
});
