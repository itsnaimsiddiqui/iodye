'use client';

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  Upload,
  Crop,
  RotateCw,
  RotateCcw,
  FlipHorizontal,
  FlipVertical,
  Sliders,
  Download,
  AlertTriangle,
  RotateCcw as ResetIcon,
  Check,
  ShieldCheck,
  Sparkles,
  Coffee,
  FileImage,
  ImageIcon,
  Expand,
  Minimize2,
} from 'lucide-react';
import {
  ImageFormat,
  AspectRatioPreset,
  CropRect,
  ImageAdjustments,
  ImageTransform,
  ProcessedImageResult,
  validateImageFile,
  formatFileSize,
  parseAspectRatioPreset,
  renderTransformedBaseCanvas,
  cropFromCanvas,
  calculateAspectRatioCrop,
  exportCanvasToBlob,
  SUPPORTED_INPUT_MIME_TYPES,
} from '@/lib/tools/image-editor';
import { CropOverlay } from './CropOverlay';
import { useDonate } from '@/components/support/DonateContext';

const DEFAULT_ADJUSTMENTS: ImageAdjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  grayscale: 0,
  sepia: 0,
  blur: 0,
};

const DEFAULT_TRANSFORM: ImageTransform = {
  rotation: 0,
  flipH: false,
  flipV: false,
};

const DEFAULT_CROP: CropRect = {
  x: 0,
  y: 0,
  width: 100,
  height: 100,
};

type ActiveTab = 'crop' | 'rotate' | 'adjust' | 'export';

export function ImageEditor() {
  const { triggerActionDonatePrompt, openDonate } = useDonate();

  // File & Image State
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [imageElement, setImageElement] = useState<HTMLImageElement | null>(null);
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });

  // Editor Operations State
  const [activeTab, setActiveTab] = useState<ActiveTab>('crop');
  const [aspectRatio, setAspectRatio] = useState<AspectRatioPreset>('free');
  const [crop, setCrop] = useState<CropRect>(DEFAULT_CROP);
  const [transform, setTransform] = useState<ImageTransform>(DEFAULT_TRANSFORM);
  const [adjustments, setAdjustments] = useState<ImageAdjustments>(DEFAULT_ADJUSTMENTS);

  // Export Settings
  const [exportFormat, setExportFormat] = useState<ImageFormat>('image/jpeg');
  const [targetSizePreset, setTargetSizePreset] = useState<string>('original');
  const [customTargetKb, setCustomTargetKb] = useState<number>(200);

  // Status & Output
  const [previewMode, setPreviewMode] = useState<'crop' | 'result'>('crop');
  const [baseDimensions, setBaseDimensions] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);
  const [processedResult, setProcessedResult] = useState<ProcessedImageResult | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const baseCanvasRef = useRef<HTMLCanvasElement>(null);
  const baseTransformedCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const studioRef = useRef<HTMLDivElement | null>(null);
  const nativeFsActiveRef = useRef(false);
  const isFullscreenRef = useRef(false);
  isFullscreenRef.current = isFullscreen;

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
        // Fallback CSS viewport fullscreen remains active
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
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreenRef.current && !document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!isFullscreen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isFullscreen]);

  // Target size in bytes calculation
  const targetSizeBytes = useMemo(() => {
    switch (targetSizePreset) {
      case '50kb':
        return 50 * 1024;
      case '100kb':
        return 100 * 1024;
      case '250kb':
        return 250 * 1024;
      case '500kb':
        return 500 * 1024;
      case '1mb':
        return 1024 * 1024;
      case '2mb':
        return 2 * 1024 * 1024;
      case 'custom':
        return (customTargetKb || 100) * 1024;
      default:
        return undefined;
    }
  }, [targetSizePreset, customTargetKb]);

  // Load image from File
  const handleFile = useCallback((file: File) => {
    const validation = validateImageFile(file);
    if (!validation.valid) {
      setErrorMsg(validation.error || 'Invalid image file');
      setWarningMsg(null);
      return;
    }

    setErrorMsg(null);
    setWarningMsg(validation.warning || null);
    setSourceFile(file);

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        setImageElement(img);
        setImageDimensions({ width: img.naturalWidth, height: img.naturalHeight });
        setCrop(DEFAULT_CROP);
        setTransform(DEFAULT_TRANSFORM);
        setAdjustments(DEFAULT_ADJUSTMENTS);
        setAspectRatio('free');
        setPreviewMode('crop');
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  }, []);

  // Update base transformed canvas (rotation, flips, adjustments)
  useEffect(() => {
    if (!imageElement) return;

    try {
      const base = renderTransformedBaseCanvas(imageElement, transform, adjustments);
      baseTransformedCanvasRef.current = base;
      setBaseDimensions({ width: base.width, height: base.height });

      const canvas = baseCanvasRef.current;
      if (canvas) {
        if (canvas.width !== base.width || canvas.height !== base.height) {
          canvas.width = base.width;
          canvas.height = base.height;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(base, 0, 0);
        }
      }
    } catch (err) {
      console.error('Base rendering failed:', err);
    }
  }, [imageElement, transform, adjustments]);

  // Synchronize base canvas when activeTab or previewMode switches back to crop
  useEffect(() => {
    if (activeTab === 'crop' && previewMode === 'crop' && baseTransformedCanvasRef.current) {
      const timer = setTimeout(() => {
        const target = baseCanvasRef.current;
        const source = baseTransformedCanvasRef.current;
        if (target && source) {
          if (target.width !== source.width || target.height !== source.height) {
            target.width = source.width;
            target.height = source.height;
          }
          const ctx = target.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, target.width, target.height);
            ctx.drawImage(source, 0, 0);
          }
        }
      }, 30);
      return () => clearTimeout(timer);
    }
  }, [activeTab, previewMode, baseDimensions]);

  // Update exported preview whenever edits change
  useEffect(() => {
    if (!imageElement) return;

    let isMounted = true;
    setIsProcessing(true);

    const timer = setTimeout(async () => {
      try {
        const base =
          baseTransformedCanvasRef.current ||
          renderTransformedBaseCanvas(imageElement, transform, adjustments);
        const croppedCanvas = cropFromCanvas(base, crop);

        if (isMounted) {
          const exportResult = await exportCanvasToBlob(
            croppedCanvas,
            exportFormat,
            targetSizeBytes
          );
          setProcessedResult((prev) => {
            if (prev?.dataUrl) URL.revokeObjectURL(prev.dataUrl);
            return exportResult;
          });
        }
      } catch (err) {
        console.error('Rendering failed:', err);
      } finally {
        if (isMounted) setIsProcessing(false);
      }
    }, 60);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [imageElement, transform, crop, adjustments, exportFormat, targetSizeBytes]);

  // Handle Aspect Ratio changes
  const handleAspectRatioChange = (preset: AspectRatioPreset) => {
    setAspectRatio(preset);
    if (!imageElement) return;

    const width = baseDimensions.width || imageDimensions.width;
    const height = baseDimensions.height || imageDimensions.height;
    const newCrop = calculateAspectRatioCrop(preset, width, height);
    setCrop(newCrop);
  };

  // Rotation Helpers
  const rotateClockwise = () => {
    setTransform((prev) => ({
      ...prev,
      rotation: (prev.rotation + 90) % 360,
    }));
    setCrop(DEFAULT_CROP);
    setAspectRatio('free');
  };

  const rotateCounterClockwise = () => {
    setTransform((prev) => ({
      ...prev,
      rotation: (prev.rotation - 90 + 360) % 360,
    }));
    setCrop(DEFAULT_CROP);
    setAspectRatio('free');
  };

  const flipH = () => setTransform((prev) => ({ ...prev, flipH: !prev.flipH }));
  const flipV = () => setTransform((prev) => ({ ...prev, flipV: !prev.flipV }));

  // Reset Edits
  const handleResetEdits = () => {
    setTransform(DEFAULT_TRANSFORM);
    setCrop(DEFAULT_CROP);
    setAdjustments(DEFAULT_ADJUSTMENTS);
    setAspectRatio('free');
  };

  // Download Processed Image
  const handleDownload = useCallback(() => {
    if (!processedResult) return;

    setIsExporting(true);
    try {
      const ext = exportFormat === 'image/jpeg' ? 'jpg' : exportFormat === 'image/webp' ? 'webp' : 'png';
      const baseName = sourceFile?.name ? sourceFile.name.replace(/\.[^/.]+$/, '') : 'iodye-image';
      const fileName = `${baseName}-edited.${ext}`;

      const a = document.createElement('a');
      a.href = processedResult.dataUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      triggerActionDonatePrompt('Image Editor');
    } catch (err) {
      console.error('Download failed:', err);
    } finally {
      setIsExporting(false);
    }
  }, [processedResult, exportFormat, sourceFile, triggerActionDonatePrompt]);

  // Load Sample Image
  const handleLoadSample = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 800;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Draw stylish modern sample gradient with badge
    const grad = ctx.createLinearGradient(0, 0, 1200, 800);
    grad.addColorStop(0, '#0284c7');
    grad.addColorStop(0.5, '#6366f1');
    grad.addColorStop(1, '#a855f7');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 800);

    // Decorative shapes
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.beginPath();
    ctx.arc(300, 250, 180, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(900, 550, 220, 0, Math.PI * 2);
    ctx.fill();

    // Text
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 56px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('iodye Image Studio', 600, 390);

    ctx.font = '28px Inter, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillText('Crop • Rotate • Enhance • Custom File Size', 600, 450);

    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], 'sample-artwork.jpg', { type: 'image/jpeg' });
        handleFile(file);
      }
    }, 'image/jpeg', 0.95);
  };

  return (
    <div
      ref={studioRef}
      className={
        isFullscreen
          ? 'fixed inset-0 z-[45] w-screen h-screen overflow-y-auto bg-slate-50 dark:bg-slate-950 p-4 sm:p-6 space-y-5'
          : 'w-full max-w-5xl mx-auto space-y-6'
      }
    >
      {/* 1. Upload View (when no image is loaded) */}
      {!imageElement ? (
        <div
          className={`relative bg-white dark:bg-slate-900 border-2 border-dashed border-slate-300 dark:border-slate-800 rounded-3xl p-8 sm:p-12 text-center transition-all hover:border-brand-500/50 shadow-xs ${
            isFullscreen ? 'min-h-[calc(100vh-3rem)] flex flex-col justify-center' : ''
          }`}
        >
          <div className="flex justify-end mb-4 sm:mb-0 sm:absolute sm:top-5 sm:right-5">
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-brand-500 text-xs font-medium text-slate-700 dark:text-slate-200 transition cursor-pointer"
              title={isFullscreen ? 'Exit Full Screen (Esc)' : 'Full Screen Workspace'}
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Expand className="w-3.5 h-3.5 text-brand-500" />}
              <span>{isFullscreen ? 'Exit Full Screen' : 'Full Screen'}</span>
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept={SUPPORTED_INPUT_MIME_TYPES.join(',')}
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) handleFile(file);
            }}
            className="flex flex-col items-center justify-center space-y-4"
          >
            <div className="w-16 h-16 rounded-2xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center">
              <Upload className="w-8 h-8 stroke-[1.75]" />
            </div>

            <div className="space-y-1">
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Choose or drop your image here
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Supports all formats (JPEG, PNG, WebP, AVIF, GIF, SVG, BMP, ICO).
                Everything runs privately on your device.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-sm font-semibold shadow-sm transition"
              >
                <FileImage className="w-4 h-4" />
                <span>Select Image</span>
              </button>

              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm font-medium transition"
              >
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>Try Sample Image</span>
              </button>
            </div>

            {errorMsg && (
              <div className="mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* 2. Full Active Editor View */
        <div className={isFullscreen ? 'space-y-5' : 'space-y-6'}>
          {/* Top Info Bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300">
                <ImageIcon className="w-4 h-4" />
              </div>
              <div>
                <p className="font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[200px] sm:max-w-xs">
                  {sourceFile?.name || 'Uploaded Image'}
                </p>
                <p className="text-slate-400 dark:text-slate-500 text-[11px]">
                  Original: {imageDimensions.width} × {imageDimensions.height} px
                  {sourceFile?.size ? ` • ${formatFileSize(sourceFile.size)}` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-medium transition cursor-pointer ${
                  isFullscreen
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
                title={isFullscreen ? 'Exit Full Screen (Esc)' : 'Full Screen Playground'}
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Expand className="w-3.5 h-3.5" />}
                <span>{isFullscreen ? 'Exit Full Screen' : 'Full Screen'}</span>
              </button>

              <button
                type="button"
                onClick={handleResetEdits}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium transition"
                title="Reset all adjustments"
              >
                <ResetIcon className="w-3.5 h-3.5" />
                <span>Reset Edits</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setImageElement(null);
                  setSourceFile(null);
                  setProcessedResult(null);
                  setErrorMsg(null);
                  setWarningMsg(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-medium transition"
              >
                <span>Change Image</span>
              </button>
            </div>
          </div>

          {warningMsg && (
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-900/60 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-500" />
              <span>{warningMsg}</span>
            </div>
          )}

          {/* Main 2-Column Editor Interface */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Canvas Preview (7 cols) */}
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-2">
                  <span>
                    {activeTab === 'crop' && previewMode === 'crop'
                      ? 'Photoshop Crop View'
                      : 'Output Preview'}
                  </span>
                  {isProcessing && (
                    <span className="text-brand-500 animate-pulse text-[11px] font-normal lowercase">
                      updating...
                    </span>
                  )}
                </div>

                {/* View Mode Toggle when on Crop tab */}
                {activeTab === 'crop' && (
                  <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl normal-case font-normal text-xs">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('crop')}
                      className={`px-2.5 py-1 rounded-lg transition ${
                        previewMode === 'crop'
                          ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 font-medium shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      Crop (Drag)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('result')}
                      className={`px-2.5 py-1 rounded-lg transition ${
                        previewMode === 'result'
                          ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 font-medium shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      Preview Cut
                    </button>
                  </div>
                )}
              </div>

              {/* Preview Container */}
              <div
                className={`relative bg-slate-950/5 dark:bg-slate-950/40 rounded-2xl border border-slate-200/60 dark:border-slate-800 flex items-center justify-center p-4 overflow-hidden ${
                  isFullscreen ? 'min-h-[58vh] max-h-[calc(100vh-14rem)]' : 'min-h-[340px] max-h-[520px]'
                }`}
              >
                {activeTab === 'crop' && previewMode === 'crop' ? (
                  <div
                    className={`relative inline-block overflow-hidden rounded-lg shadow-sm ${
                      isFullscreen ? 'max-h-[calc(100vh-16rem)]' : 'max-h-[460px]'
                    }`}
                  >
                    <canvas
                      ref={baseCanvasRef}
                      className={`w-auto max-w-full block object-contain ${
                        isFullscreen ? 'max-h-[calc(100vh-16rem)]' : 'max-h-[460px]'
                      }`}
                    />
                    <CropOverlay
                      crop={crop}
                      onChangeCrop={setCrop}
                      aspectRatio={aspectRatio}
                      naturalWidth={baseDimensions.width || imageDimensions.width}
                      naturalHeight={baseDimensions.height || imageDimensions.height}
                    />
                  </div>
                ) : processedResult ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={processedResult.dataUrl}
                    alt="Edited preview"
                    className={`w-auto max-w-full object-contain rounded-lg shadow-sm ${
                      isFullscreen ? 'max-h-[calc(100vh-16rem)]' : 'max-h-[460px]'
                    }`}
                  />
                ) : (
                  <div className="flex items-center justify-center text-slate-400 text-xs">
                    Rendering preview...
                  </div>
                )}
              </div>

              {/* Output Specs Banner */}
              {processedResult && (
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs text-slate-600 dark:text-slate-400 font-mono">
                  <span>
                    Dimensions: {processedResult.width} × {processedResult.height} px
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-slate-200">
                    File Size: {formatFileSize(processedResult.sizeBytes)}
                  </span>
                </div>
              )}
            </div>

            {/* Right: Controls & Export (5 cols) */}
            <div className="lg:col-span-5 space-y-4">
              {/* Category Tabs */}
              <div className="bg-slate-100 dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 grid grid-cols-4 gap-1 text-xs">
                <button
                  type="button"
                  onClick={() => setActiveTab('crop')}
                  className={`py-2 px-2 rounded-xl font-medium transition flex flex-col items-center gap-1 ${
                    activeTab === 'crop'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Crop className="w-4 h-4" />
                  <span>Crop</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('rotate')}
                  className={`py-2 px-2 rounded-xl font-medium transition flex flex-col items-center gap-1 ${
                    activeTab === 'rotate'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <RotateCw className="w-4 h-4" />
                  <span>Rotate</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('adjust')}
                  className={`py-2 px-2 rounded-xl font-medium transition flex flex-col items-center gap-1 ${
                    activeTab === 'adjust'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Sliders className="w-4 h-4" />
                  <span>Adjust</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('export')}
                  className={`py-2 px-2 rounded-xl font-medium transition flex flex-col items-center gap-1 ${
                    activeTab === 'export'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Download className="w-4 h-4" />
                  <span>Export</span>
                </button>
              </div>

              {/* Panel Content based on Active Tab */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
                {/* 1. Crop Controls */}
                {activeTab === 'crop' && (
                  <div className="space-y-4">
                    {/* Interactive Help Card */}
                    <div className="p-3 rounded-2xl bg-brand-50/70 dark:bg-brand-950/40 border border-brand-200/60 dark:border-brand-900/40 text-xs space-y-1.5">
                      <div className="font-semibold text-brand-900 dark:text-brand-300 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
                        <span>Interactive Mouse Crop</span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-400 text-[11px] leading-relaxed">
                        • Drag inside the box to reposition.
                        <br />
                        • Drag corner brackets or edge bars to resize.
                        <br />• Darkened outer area will be cut away.
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
                        Aspect Ratio Presets
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {(['free', '1:1', '16:9', '9:16', '4:3', '3:2'] as AspectRatioPreset[]).map(
                          (ratio) => (
                            <button
                              key={ratio}
                              type="button"
                              onClick={() => handleAspectRatioChange(ratio)}
                              className={`py-2 px-2 rounded-xl text-xs font-medium border transition ${
                                aspectRatio === ratio
                                  ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 shadow-xs'
                                  : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {ratio === 'free' ? 'Freeform' : ratio}
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    {/* Quick Crop Positioning & Reset */}
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          setCrop((prev) => ({
                            ...prev,
                            x: (100 - prev.width) / 2,
                            y: (100 - prev.height) / 2,
                          }));
                        }}
                        className="py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 transition text-center"
                      >
                        Center Box
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setCrop(DEFAULT_CROP);
                          setAspectRatio('free');
                        }}
                        className="py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 transition text-center"
                      >
                        Reset to Full
                      </button>
                    </div>
                  </div>
                )}

                {/* 2. Rotate & Flip Controls */}
                {activeTab === 'rotate' && (
                  <div className="space-y-4">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                      Orientation & Flips
                    </label>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={rotateClockwise}
                        className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 transition"
                      >
                        <RotateCw className="w-4 h-4 text-brand-500" />
                        <span>Rotate 90° CW</span>
                      </button>

                      <button
                        type="button"
                        onClick={rotateCounterClockwise}
                        className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 transition"
                      >
                        <RotateCcw className="w-4 h-4 text-brand-500" />
                        <span>Rotate 90° CCW</span>
                      </button>

                      <button
                        type="button"
                        onClick={flipH}
                        className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-medium transition ${
                          transform.flipH
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950 text-brand-600 dark:text-brand-400'
                            : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <FlipHorizontal className="w-4 h-4" />
                        <span>Flip Horizontal</span>
                      </button>

                      <button
                        type="button"
                        onClick={flipV}
                        className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-medium transition ${
                          transform.flipV
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950 text-brand-600 dark:text-brand-400'
                            : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <FlipVertical className="w-4 h-4" />
                        <span>Flip Vertical</span>
                      </button>
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 mb-1">
                        <span>Free Rotation Angle</span>
                        <span>{transform.rotation}°</span>
                      </div>
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        value={transform.rotation}
                        onChange={(e) =>
                          setTransform((prev) => ({
                            ...prev,
                            rotation: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-brand-600 cursor-pointer"
                      />
                    </div>
                  </div>
                )}

                {/* 3. Adjustments Controls */}
                {activeTab === 'adjust' && (
                  <div className="space-y-3.5">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                      Color & Tone Adjustments
                    </label>

                    <div>
                      <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 mb-1">
                        <span>Brightness</span>
                        <span>{adjustments.brightness > 0 ? `+${adjustments.brightness}` : adjustments.brightness}</span>
                      </div>
                      <input
                        type="range"
                        min={-80}
                        max={80}
                        value={adjustments.brightness}
                        onChange={(e) =>
                          setAdjustments((prev) => ({
                            ...prev,
                            brightness: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-brand-600 cursor-pointer"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 mb-1">
                        <span>Contrast</span>
                        <span>{adjustments.contrast > 0 ? `+${adjustments.contrast}` : adjustments.contrast}</span>
                      </div>
                      <input
                        type="range"
                        min={-80}
                        max={80}
                        value={adjustments.contrast}
                        onChange={(e) =>
                          setAdjustments((prev) => ({
                            ...prev,
                            contrast: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-brand-600 cursor-pointer"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 mb-1">
                        <span>Saturation</span>
                        <span>{adjustments.saturation > 0 ? `+${adjustments.saturation}` : adjustments.saturation}</span>
                      </div>
                      <input
                        type="range"
                        min={-100}
                        max={100}
                        value={adjustments.saturation}
                        onChange={(e) =>
                          setAdjustments((prev) => ({
                            ...prev,
                            saturation: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-brand-600 cursor-pointer"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 mb-1">
                        <span>Grayscale (B&W)</span>
                        <span>{adjustments.grayscale}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={adjustments.grayscale}
                        onChange={(e) =>
                          setAdjustments((prev) => ({
                            ...prev,
                            grayscale: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-brand-600 cursor-pointer"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 mb-1">
                        <span>Sepia Tone</span>
                        <span>{adjustments.sepia}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={adjustments.sepia}
                        onChange={(e) =>
                          setAdjustments((prev) => ({
                            ...prev,
                            sepia: Number(e.target.value),
                          }))
                        }
                        className="w-full accent-brand-600 cursor-pointer"
                      />
                    </div>
                  </div>
                )}

                {/* 4. Export & Compression Section */}
                {activeTab === 'export' && (
                  <div className="space-y-4">
                    {/* Format Selector */}
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                        Output Format
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {(['image/jpeg', 'image/png', 'image/webp'] as ImageFormat[]).map((fmt) => (
                          <button
                            key={fmt}
                            type="button"
                            onClick={() => setExportFormat(fmt)}
                            className={`py-2 px-2 rounded-xl text-xs font-medium border uppercase transition ${
                              exportFormat === fmt
                                ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                                : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {fmt === 'image/jpeg' ? 'JPEG' : fmt === 'image/png' ? 'PNG' : 'WebP'}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Target File Size (Optimization) */}
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                        Target File Size (Smart Compression)
                      </label>
                      <select
                        value={targetSizePreset}
                        onChange={(e) => setTargetSizePreset(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                      >
                        <option value="original">Original / Best Quality</option>
                        <option value="50kb">Under 50 KB (Avatars / Icons)</option>
                        <option value="100kb">Under 100 KB (Email / Web)</option>
                        <option value="250kb">Under 250 KB (Fast Load)</option>
                        <option value="500kb">Under 500 KB (Social Media)</option>
                        <option value="1mb">Under 1 MB</option>
                        <option value="2mb">Under 2 MB</option>
                        <option value="custom">Custom Target Size (KB)</option>
                      </select>
                    </div>

                    {targetSizePreset === 'custom' && (
                      <div>
                        <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                          Enter Target Size in KB:
                        </label>
                        <input
                          type="number"
                          min={10}
                          max={50000}
                          value={customTargetKb}
                          onChange={(e) => setCustomTargetKb(Number(e.target.value))}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Primary Download Button & Actions */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <button
                    type="button"
                    onClick={handleDownload}
                    disabled={!processedResult || isExporting}
                    className="w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold shadow-sm transition disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Download className="w-4 h-4" />
                    <span>
                      {isExporting
                        ? 'Exporting...'
                        : `Download Image (${formatFileSize(processedResult?.sizeBytes || 0)})`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openDonate('Image Editor')}
                    className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-amber-700 dark:text-amber-300 bg-amber-50/80 dark:bg-amber-950/30 hover:bg-amber-100 dark:hover:bg-amber-900/40 border border-amber-200/60 dark:border-amber-800/60 text-xs font-semibold transition"
                  >
                    <Coffee className="w-3.5 h-3.5 text-amber-500" />
                    <span>Support the creator with a coffee ☕</span>
                  </button>
                </div>
              </div>

              {/* Privacy Footer */}
              <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200/60 dark:border-slate-800 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Private & Secure • Processed directly on your device</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
