'use client';

import React, { useState, useRef, useEffect } from 'react';
import { X, PenTool, Type, Upload, Eraser, Check, Trash2 } from 'lucide-react';

interface SignatureModalProps {
  open: boolean;
  onClose: () => void;
  onApplySignature: (blob: Blob, label?: string) => void;
}

const SIGNATURE_COLORS = [
  { name: 'Ink Black', value: '#0F172A' },
  { name: 'Royal Blue', value: '#1D4ED8' },
  { name: 'Emerald', value: '#047857' },
  { name: 'Crimson', value: '#B91C1C' },
];

const SCRIPT_STYLES = [
  { label: 'Classic Italic Serif', css: 'italic 600 54px Georgia, "Times New Roman", serif' },
  { label: 'Editorial Script', css: 'italic 500 56px "Brush Script MT", "Apple Chancery", cursive' },
  { label: 'Executive Sans', css: 'italic 700 46px "Trebuchet MS", system-ui, sans-serif' },
  { label: 'Refined Garamond', css: 'italic 400 56px Palatino, "Palatino Linotype", serif' },
  { label: 'Signature Bold', css: 'italic 800 50px Verdana, sans-serif' },
  { label: 'Light Calligraphic', css: 'italic 300 58px Baskerville, Georgia, serif' },
];

const SAVED_SIGNATURES_KEY = 'iodye-saved-signatures-v1';

interface SavedSig {
  id: string;
  dataUrl: string;
  label: string;
}

function cropCanvasToContentBlob(source: HTMLCanvasElement): Promise<Blob | null> {
  const ctx = source.getContext('2d');
  if (!ctx) return Promise.resolve(null);
  const { width, height } = source;
  const imgData = ctx.getImageData(0, 0, width, height).data;

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const alpha = imgData[(y * width + x) * 4 + 3];
      if (alpha > 8) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return Promise.resolve(null);

  const pad = 12;
  const sx = Math.max(0, minX - pad);
  const sy = Math.max(0, minY - pad);
  const sw = Math.min(width - sx, maxX - minX + pad * 2 + 1);
  const sh = Math.min(height - sy, maxY - minY + pad * 2 + 1);

  const out = document.createElement('canvas');
  out.width = sw;
  out.height = sh;
  const oCtx = out.getContext('2d')!;
  oCtx.drawImage(source, sx, sy, sw, sh, 0, 0, sw, sh);

  return new Promise((resolve) => out.toBlob((b) => resolve(b), 'image/png'));
}

export function SignatureModal({ open, onClose, onApplySignature }: SignatureModalProps) {
  const [tab, setTab] = useState<'draw' | 'type' | 'upload'>('draw');
  const [penColor, setPenColor] = useState('#0F172A');
  const [typedText, setTypedText] = useState('');
  const [selectedFontIdx, setSelectedFontIdx] = useState(0);
  const [saveForFuture, setSaveForFuture] = useState(true);
  const [hasStroke, setHasStroke] = useState(false);
  const [savedSigs, setSavedSigs] = useState<SavedSig[]>([]);

  const padCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    try {
      const raw = localStorage.getItem(SAVED_SIGNATURES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedSig[];
        if (Array.isArray(parsed)) setSavedSigs(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, [open]);

  if (!open) return null;

  const clearPad = () => {
    const c = padCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    ctx?.clearRect(0, 0, c.width, c.height);
    setHasStroke(false);
  };

  const getPadCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = padCanvasRef.current!;
    const rect = c.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * c.width) / Math.max(1, rect.width),
      y: ((e.clientY - rect.top) * c.height) / Math.max(1, rect.height),
    };
  };

  const handlePadDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = padCanvasRef.current;
    if (!c) return;
    c.setPointerCapture(e.pointerId);
    const pt = getPadCoords(e);
    isDrawingRef.current = true;
    lastPtRef.current = pt;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = penColor;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 1.8, 0, Math.PI * 2);
    ctx.fill();
    setHasStroke(true);
  };

  const handlePadMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !lastPtRef.current) return;
    const c = padCanvasRef.current!;
    const ctx = c.getContext('2d')!;
    const pt = getPadCoords(e);
    ctx.strokeStyle = penColor;
    ctx.lineWidth = 3.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    lastPtRef.current = pt;
  };

  const handlePadUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    isDrawingRef.current = false;
    lastPtRef.current = null;
  };

  const persistIfEnabled = async (blob: Blob, label: string) => {
    if (!saveForFuture) return;
    try {
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.readAsDataURL(blob);
      });
      if (!dataUrl) return;
      const next = [{ id: `sig_${Date.now()}`, dataUrl, label }, ...savedSigs].slice(0, 6);
      setSavedSigs(next);
      localStorage.setItem(SAVED_SIGNATURES_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const handleInsertDraw = async () => {
    const c = padCanvasRef.current;
    if (!c) return;
    const blob = await cropCanvasToContentBlob(c);
    if (!blob) return;
    await persistIfEnabled(blob, 'Hand Signature');
    onApplySignature(blob, 'Signature');
    onClose();
  };

  const handleInsertTyped = async () => {
    const clean = typedText.trim();
    if (!clean) return;
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 170;
    const ctx = canvas.getContext('2d')!;
    ctx.font = SCRIPT_STYLES[selectedFontIdx].css;
    ctx.fillStyle = penColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(clean, canvas.width / 2, canvas.height / 2);

    const blob = await cropCanvasToContentBlob(canvas);
    if (!blob) return;
    await persistIfEnabled(blob, clean);
    onApplySignature(blob, `Sign: ${clean}`);
    onClose();
  };

  const handleUploadFile = async (file: File) => {
    await persistIfEnabled(file, file.name.replace(/\.[^.]+$/, '') || 'Signature');
    onApplySignature(file, 'Signature');
    onClose();
  };

  const handleReuseSaved = async (sig: SavedSig) => {
    const res = await fetch(sig.dataUrl);
    const blob = await res.blob();
    onApplySignature(blob, sig.label);
    onClose();
  };

  const removeSavedSig = (id: string) => {
    const next = savedSigs.filter((s) => s.id !== id);
    setSavedSigs(next);
    try {
      localStorage.setItem(SAVED_SIGNATURES_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Create Your Signature
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Draw, type, or upload a signature — saved locally on your device only.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Tabs & Ink Colors */}
        <div className="px-5 pt-3 pb-2 border-b border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl text-xs">
            {(
              [
                { id: 'draw', label: 'Draw', icon: PenTool },
                { id: 'type', label: 'Type', icon: Type },
                { id: 'upload', label: 'Upload', icon: Upload },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
                    tab === t.id
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {tab !== 'upload' && (
            <div className="flex items-center gap-1.5">
              {SIGNATURE_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setPenColor(c.value)}
                  className={`w-5 h-5 rounded-full border cursor-pointer transition ${
                    penColor === c.value
                      ? 'ring-2 ring-brand-500 ring-offset-1 dark:ring-offset-slate-950 scale-110'
                      : 'border-slate-300 dark:border-slate-700'
                  }`}
                  style={{ backgroundColor: c.value }}
                  title={c.name}
                />
              ))}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {tab === 'draw' && (
            <div className="space-y-2">
              <div className="relative rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-white overflow-hidden">
                <canvas
                  ref={padCanvasRef}
                  width={540}
                  height={190}
                  onPointerDown={handlePadDown}
                  onPointerMove={handlePadMove}
                  onPointerUp={handlePadUp}
                  className="w-full h-44 touch-none cursor-crosshair block"
                />
                {!hasStroke && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-xs text-slate-400">
                    Sign here with mouse, trackpad, or touch
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={clearPad}
                  className="inline-flex items-center gap-1 text-slate-500 hover:text-rose-600 cursor-pointer"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  <span>Clear Pad</span>
                </button>
                <span className="text-slate-400">Transparent PNG exported automatically</span>
              </div>
            </div>
          )}

          {tab === 'type' && (
            <div className="space-y-3">
              <input
                type="text"
                autoFocus
                value={typedText}
                onChange={(e) => setTypedText(e.target.value)}
                placeholder="Type your full name or initials..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/30"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto">
                {SCRIPT_STYLES.map((st, idx) => (
                  <button
                    key={st.label}
                    type="button"
                    onClick={() => setSelectedFontIdx(idx)}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer bg-white ${
                      selectedFontIdx === idx
                        ? 'border-brand-500 ring-2 ring-brand-500/20'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div
                      className="text-2xl truncate"
                      style={{
                        color: penColor,
                        font: st.css.replace(/\d+px/, '24px'),
                      }}
                    >
                      {typedText.trim() || 'Your Signature'}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1">{st.label}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab === 'upload' && (
            <div className="rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleUploadFile(f);
                }}
              />
              <Upload className="w-8 h-8 text-brand-500 mx-auto" />
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Upload a clean PNG, JPG, or WebP photo of your handwritten signature.
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold cursor-pointer"
              >
                Choose Image File
              </button>
            </div>
          )}

          {/* Saved Signatures */}
          {savedSigs.length > 0 && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Saved Signatures (1-Click Place)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {savedSigs.map((sig) => (
                  <div
                    key={sig.id}
                    className="relative group rounded-xl border border-slate-200 dark:border-slate-800 bg-white p-2 flex items-center justify-center h-14 cursor-pointer hover:border-brand-500"
                    onClick={() => void handleReuseSaved(sig)}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={sig.dataUrl} alt={sig.label} className="max-h-full max-w-full object-contain" />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeSavedSig(sig.id);
                      }}
                      className="hidden group-hover:flex absolute top-1 right-1 p-1 rounded-md bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                      title="Delete saved signature"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 flex items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={saveForFuture}
              onChange={(e) => setSaveForFuture(e.target.checked)}
              className="rounded accent-brand-500"
            />
            <span>Save locally for future reuse</span>
          </label>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium cursor-pointer"
            >
              Cancel
            </button>
            {tab === 'draw' && (
              <button
                type="button"
                disabled={!hasStroke}
                onClick={() => void handleInsertDraw()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Place in Document</span>
              </button>
            )}
            {tab === 'type' && (
              <button
                type="button"
                disabled={!typedText.trim()}
                onClick={() => void handleInsertTyped()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Place Signature</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
