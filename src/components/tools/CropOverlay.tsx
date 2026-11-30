'use client';

import React, { useRef, useState, useMemo } from 'react';
import { CropRect, AspectRatioPreset, parseAspectRatioPreset } from '@/lib/tools/image-editor';

interface CropOverlayProps {
  crop: CropRect;
  onChangeCrop: (crop: CropRect) => void;
  aspectRatio: AspectRatioPreset;
  naturalWidth: number;
  naturalHeight: number;
}

interface DragState {
  pointerId: number;
  action: 'move' | 'create' | 'tl' | 'tr' | 'bl' | 'br' | 't' | 'b' | 'l' | 'r';
  startX: number;
  startY: number;
  initialCrop: CropRect;
  containerRect: DOMRect;
}

export function CropOverlay({
  crop,
  onChangeCrop,
  aspectRatio,
  naturalWidth,
  naturalHeight,
}: CropOverlayProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<DragState | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const pixelWidth = useMemo(
    () => Math.max(1, Math.round((crop.width / 100) * naturalWidth)),
    [crop.width, naturalWidth]
  );

  const pixelHeight = useMemo(
    () => Math.max(1, Math.round((crop.height / 100) * naturalHeight)),
    [crop.height, naturalHeight]
  );

  const handlePointerDown = (
    e: React.PointerEvent,
    action: 'move' | 'create' | 'tl' | 'tr' | 'bl' | 'br' | 't' | 'b' | 'l' | 'r'
  ) => {
    e.preventDefault();
    e.stopPropagation();

    if (!overlayRef.current) return;
    const rect = overlayRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture fails in test or unsupported environment
    }

    dragStateRef.current = {
      pointerId: e.pointerId,
      action,
      startX: e.clientX,
      startY: e.clientY,
      initialCrop: { ...crop },
      containerRect: rect,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const state = dragStateRef.current;
    if (!state || state.pointerId !== e.pointerId) return;

    const { action, startX, startY, initialCrop, containerRect } = state;
    const deltaXPercent = ((e.clientX - startX) / containerRect.width) * 100;
    const deltaYPercent = ((e.clientY - startY) / containerRect.height) * 100;

    const targetRatio = parseAspectRatioPreset(aspectRatio);
    const ratioInPercent =
      targetRatio && naturalWidth > 0 && naturalHeight > 0
        ? targetRatio * (naturalHeight / naturalWidth)
        : null;

    const MIN_SIZE = 4; // minimum 4% size for usability

    let newCrop = { ...initialCrop };

    if (action === 'move') {
      let nx = initialCrop.x + deltaXPercent;
      let ny = initialCrop.y + deltaYPercent;

      nx = Math.max(0, Math.min(100 - initialCrop.width, nx));
      ny = Math.max(0, Math.min(100 - initialCrop.height, ny));

      newCrop = {
        ...initialCrop,
        x: nx,
        y: ny,
      };
    } else if (action === 'create') {
      const originX = Math.max(
        0,
        Math.min(100, ((startX - containerRect.left) / containerRect.width) * 100)
      );
      const originY = Math.max(
        0,
        Math.min(100, ((startY - containerRect.top) / containerRect.height) * 100)
      );
      const curX = Math.max(
        0,
        Math.min(100, ((e.clientX - containerRect.left) / containerRect.width) * 100)
      );
      const curY = Math.max(
        0,
        Math.min(100, ((e.clientY - containerRect.top) / containerRect.height) * 100)
      );

      let left = Math.min(originX, curX);
      let top = Math.min(originY, curY);
      let width = Math.abs(curX - originX);
      let height = Math.abs(curY - originY);

      if (ratioInPercent) {
        height = width / ratioInPercent;
        if (top + height > 100) {
          height = 100 - top;
          width = height * ratioInPercent;
        }
        if (left + width > 100) {
          width = 100 - left;
          height = width / ratioInPercent;
        }
      }

      if (width >= MIN_SIZE && height >= MIN_SIZE) {
        newCrop = {
          x: Math.max(0, Math.min(100 - width, left)),
          y: Math.max(0, Math.min(100 - height, top)),
          width,
          height,
        };
      }
    } else if (!ratioInPercent) {
      // Freeform Resizing
      let { x, y, width, height } = initialCrop;

      if (action === 'br') {
        width = Math.max(MIN_SIZE, Math.min(100 - initialCrop.x, initialCrop.width + deltaXPercent));
        height = Math.max(MIN_SIZE, Math.min(100 - initialCrop.y, initialCrop.height + deltaYPercent));
      } else if (action === 'r') {
        width = Math.max(MIN_SIZE, Math.min(100 - initialCrop.x, initialCrop.width + deltaXPercent));
      } else if (action === 'b') {
        height = Math.max(MIN_SIZE, Math.min(100 - initialCrop.y, initialCrop.height + deltaYPercent));
      } else if (action === 'tl') {
        const right = initialCrop.x + initialCrop.width;
        const bottom = initialCrop.y + initialCrop.height;
        x = Math.max(0, Math.min(right - MIN_SIZE, initialCrop.x + deltaXPercent));
        y = Math.max(0, Math.min(bottom - MIN_SIZE, initialCrop.y + deltaYPercent));
        width = right - x;
        height = bottom - y;
      } else if (action === 't') {
        const bottom = initialCrop.y + initialCrop.height;
        y = Math.max(0, Math.min(bottom - MIN_SIZE, initialCrop.y + deltaYPercent));
        height = bottom - y;
      } else if (action === 'l') {
        const right = initialCrop.x + initialCrop.width;
        x = Math.max(0, Math.min(right - MIN_SIZE, initialCrop.x + deltaXPercent));
        width = right - x;
      } else if (action === 'tr') {
        const bottom = initialCrop.y + initialCrop.height;
        y = Math.max(0, Math.min(bottom - MIN_SIZE, initialCrop.y + deltaYPercent));
        height = bottom - y;
        width = Math.max(MIN_SIZE, Math.min(100 - initialCrop.x, initialCrop.width + deltaXPercent));
      } else if (action === 'bl') {
        const right = initialCrop.x + initialCrop.width;
        x = Math.max(0, Math.min(right - MIN_SIZE, initialCrop.x + deltaXPercent));
        width = right - x;
        height = Math.max(MIN_SIZE, Math.min(100 - initialCrop.y, initialCrop.height + deltaYPercent));
      }

      newCrop = { x, y, width, height };
    } else {
      // Locked Aspect Ratio Resizing
      let { x, y, width, height } = initialCrop;

      if (action === 'br') {
        let w = initialCrop.width + deltaXPercent;
        let h = w / ratioInPercent;
        if (initialCrop.x + w > 100) {
          w = 100 - initialCrop.x;
          h = w / ratioInPercent;
        }
        if (initialCrop.y + h > 100) {
          h = 100 - initialCrop.y;
          w = h * ratioInPercent;
        }
        width = Math.max(MIN_SIZE, w);
        height = Math.max(MIN_SIZE / ratioInPercent, h);
        newCrop = { x: initialCrop.x, y: initialCrop.y, width, height };
      } else if (action === 'tl') {
        const right = initialCrop.x + initialCrop.width;
        const bottom = initialCrop.y + initialCrop.height;
        let w = initialCrop.width - deltaXPercent;
        let h = w / ratioInPercent;
        if (right - w < 0) {
          w = right;
          h = w / ratioInPercent;
        }
        if (bottom - h < 0) {
          h = bottom;
          w = h * ratioInPercent;
        }
        w = Math.max(MIN_SIZE, Math.min(right, w));
        h = Math.max(MIN_SIZE / ratioInPercent, Math.min(bottom, h));
        newCrop = { x: right - w, y: bottom - h, width: w, height: h };
      } else if (action === 'tr') {
        const left = initialCrop.x;
        const bottom = initialCrop.y + initialCrop.height;
        let w = initialCrop.width + deltaXPercent;
        let h = w / ratioInPercent;
        if (left + w > 100) {
          w = 100 - left;
          h = w / ratioInPercent;
        }
        if (bottom - h < 0) {
          h = bottom;
          w = h * ratioInPercent;
        }
        w = Math.max(MIN_SIZE, Math.min(100 - left, w));
        h = Math.max(MIN_SIZE / ratioInPercent, Math.min(bottom, h));
        newCrop = { x: left, y: bottom - h, width: w, height: h };
      } else if (action === 'bl') {
        const right = initialCrop.x + initialCrop.width;
        const top = initialCrop.y;
        let w = initialCrop.width - deltaXPercent;
        let h = w / ratioInPercent;
        if (right - w < 0) {
          w = right;
          h = w / ratioInPercent;
        }
        if (top + h > 100) {
          h = 100 - top;
          w = h * ratioInPercent;
        }
        w = Math.max(MIN_SIZE, Math.min(right, w));
        h = Math.max(MIN_SIZE / ratioInPercent, Math.min(100 - top, h));
        newCrop = { x: right - w, y: top, width: w, height: h };
      } else if (action === 'r' || action === 'l') {
        const sign = action === 'r' ? 1 : -1;
        let w = initialCrop.width + sign * deltaXPercent;
        let h = w / ratioInPercent;
        const cy = initialCrop.y + initialCrop.height / 2;
        let ny = cy - h / 2;

        if (ny < 0) {
          ny = 0;
          h = Math.min(100, cy * 2);
          w = h * ratioInPercent;
        }
        if (ny + h > 100) {
          h = Math.min(100, (100 - cy) * 2);
          ny = cy - h / 2;
          w = h * ratioInPercent;
        }
        if (action === 'r') {
          w = Math.min(100 - initialCrop.x, w);
          x = initialCrop.x;
        } else {
          const right = initialCrop.x + initialCrop.width;
          w = Math.min(right, w);
          x = right - w;
        }
        width = Math.max(MIN_SIZE, w);
        height = width / ratioInPercent;
        newCrop = { x, y: ny, width, height };
      } else if (action === 't' || action === 'b') {
        const sign = action === 'b' ? 1 : -1;
        let h = initialCrop.height + sign * deltaYPercent;
        let w = h * ratioInPercent;
        const cx = initialCrop.x + initialCrop.width / 2;
        let nx = cx - w / 2;

        if (nx < 0) {
          nx = 0;
          w = Math.min(100, cx * 2);
          h = w / ratioInPercent;
        }
        if (nx + w > 100) {
          w = Math.min(100, (100 - cx) * 2);
          nx = cx - w / 2;
          h = w / ratioInPercent;
        }
        if (action === 'b') {
          h = Math.min(100 - initialCrop.y, h);
          y = initialCrop.y;
        } else {
          const bottom = initialCrop.y + initialCrop.height;
          h = Math.min(bottom, h);
          y = bottom - h;
        }
        height = Math.max(MIN_SIZE / ratioInPercent, h);
        width = height * ratioInPercent;
        newCrop = { x: nx, y, width, height };
      }
    }

    onChangeCrop(newCrop);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (dragStateRef.current?.pointerId === e.pointerId) {
      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture fails
      }
      dragStateRef.current = null;
      setIsDragging(false);
    }
  };

  return (
    <div
      ref={overlayRef}
      className="absolute inset-0 select-none touch-none overflow-hidden cursor-crosshair z-10"
      onPointerDown={(e) => handlePointerDown(e, 'create')}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {/* Crop Box with Shroud Shadow */}
      <div
        style={{
          left: `${crop.x}%`,
          top: `${crop.y}%`,
          width: `${crop.width}%`,
          height: `${crop.height}%`,
          boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(0, 0, 0, 0.6)',
        }}
        className={`absolute border-2 border-white transition-shadow duration-75 ${
          isDragging ? 'cursor-grabbing' : 'cursor-move'
        }`}
        onPointerDown={(e) => handlePointerDown(e, 'move')}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        {/* Rule-of-Thirds Grid */}
        <div className="absolute inset-0 pointer-events-none">
          {/* Vertical grid lines */}
          <div className="absolute top-0 bottom-0 left-1/3 w-[1px] bg-white/40 shadow-[0_0_1px_rgba(0,0,0,0.8)]" />
          <div className="absolute top-0 bottom-0 left-2/3 w-[1px] bg-white/40 shadow-[0_0_1px_rgba(0,0,0,0.8)]" />
          {/* Horizontal grid lines */}
          <div className="absolute left-0 right-0 top-1/3 h-[1px] bg-white/40 shadow-[0_0_1px_rgba(0,0,0,0.8)]" />
          <div className="absolute left-0 right-0 top-2/3 h-[1px] bg-white/40 shadow-[0_0_1px_rgba(0,0,0,0.8)]" />
        </div>

        {/* Photoshop-style Corner L-Brackets */}
        {/* Top-Left */}
        <div
          className="absolute -top-[3px] -left-[3px] w-6 h-6 flex items-start justify-start cursor-nwse-resize group"
          onPointerDown={(e) => handlePointerDown(e, 'tl')}
          title="Drag to resize"
        >
          <div className="w-4 h-[3px] bg-white shadow-[0_0_2px_rgba(0,0,0,0.9)]" />
          <div className="absolute top-0 left-0 w-[3px] h-4 bg-white shadow-[0_0_2px_rgba(0,0,0,0.9)]" />
        </div>

        {/* Top-Right */}
        <div
          className="absolute -top-[3px] -right-[3px] w-6 h-6 flex items-start justify-end cursor-nesw-resize group"
          onPointerDown={(e) => handlePointerDown(e, 'tr')}
          title="Drag to resize"
        >
          <div className="w-4 h-[3px] bg-white shadow-[0_0_2px_rgba(0,0,0,0.9)]" />
          <div className="absolute top-0 right-0 w-[3px] h-4 bg-white shadow-[0_0_2px_rgba(0,0,0,0.9)]" />
        </div>

        {/* Bottom-Left */}
        <div
          className="absolute -bottom-[3px] -left-[3px] w-6 h-6 flex items-end justify-start cursor-nesw-resize group"
          onPointerDown={(e) => handlePointerDown(e, 'bl')}
          title="Drag to resize"
        >
          <div className="w-4 h-[3px] bg-white shadow-[0_0_2px_rgba(0,0,0,0.9)]" />
          <div className="absolute bottom-0 left-0 w-[3px] h-4 bg-white shadow-[0_0_2px_rgba(0,0,0,0.9)]" />
        </div>

        {/* Bottom-Right */}
        <div
          className="absolute -bottom-[3px] -right-[3px] w-6 h-6 flex items-end justify-end cursor-nwse-resize group"
          onPointerDown={(e) => handlePointerDown(e, 'br')}
          title="Drag to resize"
        >
          <div className="w-4 h-[3px] bg-white shadow-[0_0_2px_rgba(0,0,0,0.9)]" />
          <div className="absolute bottom-0 right-0 w-[3px] h-4 bg-white shadow-[0_0_2px_rgba(0,0,0,0.9)]" />
        </div>

        {/* Photoshop-style Edge Pill Handles */}
        {/* Top Edge */}
        <div
          className="absolute -top-[4px] left-1/2 -translate-x-1/2 w-8 h-4 flex items-center justify-center cursor-ns-resize"
          onPointerDown={(e) => handlePointerDown(e, 't')}
          title="Drag top edge"
        >
          <div className="w-5 h-[3px] bg-white rounded-xs shadow-[0_0_2px_rgba(0,0,0,0.9)]" />
        </div>

        {/* Bottom Edge */}
        <div
          className="absolute -bottom-[4px] left-1/2 -translate-x-1/2 w-8 h-4 flex items-center justify-center cursor-ns-resize"
          onPointerDown={(e) => handlePointerDown(e, 'b')}
          title="Drag bottom edge"
        >
          <div className="w-5 h-[3px] bg-white rounded-xs shadow-[0_0_2px_rgba(0,0,0,0.9)]" />
        </div>

        {/* Left Edge */}
        <div
          className="absolute top-1/2 -left-[4px] -translate-y-1/2 w-4 h-8 flex items-center justify-center cursor-ew-resize"
          onPointerDown={(e) => handlePointerDown(e, 'l')}
          title="Drag left edge"
        >
          <div className="w-[3px] h-5 bg-white rounded-xs shadow-[0_0_2px_rgba(0,0,0,0.9)]" />
        </div>

        {/* Right Edge */}
        <div
          className="absolute top-1/2 -right-[4px] -translate-y-1/2 w-4 h-8 flex items-center justify-center cursor-ew-resize"
          onPointerDown={(e) => handlePointerDown(e, 'r')}
          title="Drag right edge"
        >
          <div className="w-[3px] h-5 bg-white rounded-xs shadow-[0_0_2px_rgba(0,0,0,0.9)]" />
        </div>

        {/* Dimension HUD Badge */}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-slate-950/90 text-white font-mono text-[11px] font-medium tracking-wide shadow-lg border border-white/20 backdrop-blur-xs select-none pointer-events-none whitespace-nowrap">
          {pixelWidth} × {pixelHeight} px
          {aspectRatio !== 'free' && (
            <span className="ml-1.5 text-slate-300 font-sans">({aspectRatio})</span>
          )}
        </div>
      </div>
    </div>
  );
}
