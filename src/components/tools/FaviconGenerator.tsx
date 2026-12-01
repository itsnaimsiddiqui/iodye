'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Image as ImageIcon,
  Type,
  Smile,
  Upload,
  Download,
  Package,
  Copy,
  Check,
  ShieldCheck,
  AlertTriangle,
  Globe,
  Code2,
} from 'lucide-react';
import {
  FaviconSourceMode,
  FaviconShape,
  FaviconDesignConfig,
  GeneratedFaviconAsset,
  FAVICON_PNG_VARIANTS,
  renderFaviconPng,
  buildMultiSizeIco,
  buildVectorFaviconSvg,
  buildWebManifest,
  buildFaviconHtmlTags,
  buildZipArchive,
  ZipEntryInput,
} from '@/lib/tools/favicon-generator';
import { formatFileSize } from '@/lib/tools/image-editor';
import { useDonate } from '@/components/support/DonateContext';

const EMOJI_PRESETS = ['🚀', '⚡', '🎨', '🛡️', '💡', '✨', '🔥', '🌍'];

const COLOR_PRESETS = [
  { bg: '#0f172a', grad: '#334155', text: '#ffffff' },
  { bg: '#0284c7', grad: '#6366f1', text: '#ffffff' },
  { bg: '#7c3aed', grad: '#ec4899', text: '#ffffff' },
  { bg: '#059669', grad: '#14b8a6', text: '#ffffff' },
  { bg: '#ea580c', grad: '#f59e0b', text: '#ffffff' },
  { bg: '#ffffff', grad: '#e2e8f0', text: '#0f172a' },
];

export function FaviconGenerator() {
  const { triggerActionDonatePrompt } = useDonate();

  const [config, setConfig] = useState<FaviconDesignConfig>({
    mode: 'text',
    shape: 'rounded',
    paddingPercent: 8,
    transparentBg: false,
    backgroundColor: '#0284c7',
    useGradient: true,
    gradientColor: '#6366f1',
    text: 'IO',
    textColor: '#ffffff',
    emoji: '🚀',
  });

  const [siteTitle, setSiteTitle] = useState('iodye Studio');
  const [sourceImageEl, setSourceImageEl] = useState<HTMLImageElement | null>(null);
  const [sourceImageName, setSourceImageName] = useState<string>('');
  const [assets, setAssets] = useState<GeneratedFaviconAsset[]>([]);
  const [icoAsset, setIcoAsset] = useState<{ bytes: Uint8Array; dataUrl: string } | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedHtml, setCopiedHtml] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const activeUrlsRef = useRef<string[]>([]);

  const revokeActiveUrls = useCallback(() => {
    activeUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    activeUrlsRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      revokeActiveUrls();
    };
  }, [revokeActiveUrls]);

  // Handle logo/image file upload
  const handleImageFile = useCallback((file: File) => {
    setErrorMsg(null);
    const isImage =
      file.type.startsWith('image/') || /\.(png|jpg|jpeg|webp|svg|gif|bmp|ico)$/i.test(file.name);

    if (!isImage) {
      setErrorMsg('Please select a valid image file (PNG, SVG, JPEG, WebP, or ICO).');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        setSourceImageEl(img);
        setSourceImageName(file.name);
        setConfig((prev) => ({
          ...prev,
          mode: 'image',
          transparentBg: true,
          paddingPercent: 4,
        }));
      };
      img.onerror = () => {
        setErrorMsg('Could not load this image file. Try PNG, SVG, JPEG, or WebP.');
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  }, []);

  // Re-render all favicon PNG variants & multi-size ICO when config or image changes
  useEffect(() => {
    if (config.mode === 'image' && !sourceImageEl) return;

    let cancelled = false;
    setIsGenerating(true);

    const timer = setTimeout(async () => {
      try {
        const renderedAssets: GeneratedFaviconAsset[] = [];
        const newUrls: string[] = [];

        for (const spec of FAVICON_PNG_VARIANTS) {
          const { blob, bytes, dataUrl } = await renderFaviconPng(
            spec.size,
            config,
            sourceImageEl
          );
          newUrls.push(dataUrl);
          renderedAssets.push({
            id: spec.id,
            fileName: spec.fileName,
            size: spec.size,
            purpose: spec.purpose,
            blob,
            bytes,
            dataUrl,
          });
        }

        // Build multi-resolution favicon.ico (16x16, 32x32, 48x48)
        const icoFrames = renderedAssets
          .filter((a) => [16, 32, 48].includes(a.size))
          .map((a) => ({ size: a.size, pngBytes: a.bytes }));
        const icoBytes = buildMultiSizeIco(icoFrames);
        const icoBlob = new Blob([icoBytes.buffer as ArrayBuffer], { type: 'image/x-icon' });
        const icoUrl = URL.createObjectURL(icoBlob);
        newUrls.push(icoUrl);

        if (cancelled) {
          newUrls.forEach((u) => URL.revokeObjectURL(u));
          return;
        }

        revokeActiveUrls();
        activeUrlsRef.current = newUrls;
        setAssets(renderedAssets);
        setIcoAsset({ bytes: icoBytes, dataUrl: icoUrl });
        setErrorMsg(null);
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : 'Failed to render favicon previews.');
        }
      } finally {
        if (!cancelled) setIsGenerating(false);
      }
    }, 90);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [config, sourceImageEl, revokeActiveUrls]);

  const includeSvg = config.mode === 'text' || config.mode === 'emoji';
  const htmlSnippet = buildFaviconHtmlTags(includeSvg);
  const preview32 = assets.find((a) => a.size === 32);
  const preview180 = assets.find((a) => a.size === 180);

  const handleDownloadSingle = (url: string, fileName: string) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    triggerActionDonatePrompt('Favicon Generator');
  };

  const handleDownloadSvg = () => {
    const svg = buildVectorFaviconSvg(config);
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'favicon.svg';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    triggerActionDonatePrompt('Favicon Generator');
  };

  const handleDownloadZip = () => {
    if (!icoAsset || assets.length === 0) return;

    const encoder = new TextEncoder();
    const entries: ZipEntryInput[] = [
      { name: 'favicon.ico', data: icoAsset.bytes },
      ...assets.map((a) => ({ name: a.fileName, data: a.bytes })),
      {
        name: 'site.webmanifest',
        data: encoder.encode(buildWebManifest(siteTitle, config.backgroundColor)),
      },
      {
        name: 'head-tags.html',
        data: encoder.encode(htmlSnippet),
      },
    ];

    if (includeSvg) {
      entries.push({
        name: 'favicon.svg',
        data: encoder.encode(buildVectorFaviconSvg(config)),
      });
    }

    const zipBytes = buildZipArchive(entries);
    const zipBlob = new Blob([zipBytes.buffer as ArrayBuffer], { type: 'application/zip' });
    const url = URL.createObjectURL(zipBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'iodye-favicons.zip';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    triggerActionDonatePrompt('Favicon Generator');
  };

  const handleCopyHtml = async () => {
    try {
      await navigator.clipboard.writeText(htmlSnippet);
      setCopiedHtml(true);
      setTimeout(() => setCopiedHtml(false), 1800);
    } catch {
      setErrorMsg('Unable to copy HTML tags to clipboard.');
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleImageFile(f);
        }}
      />

      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Design & Source Controls (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Source Mode Switcher */}
          <div className="bg-slate-100 dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 grid grid-cols-3 gap-1 text-xs">
            {(
              [
                { id: 'text', label: 'Text', icon: Type },
                { id: 'emoji', label: 'Emoji', icon: Smile },
                { id: 'image', label: 'Image / Logo', icon: ImageIcon },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = config.mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setConfig((prev) => ({ ...prev, mode: tab.id as FaviconSourceMode }))}
                  className={`py-2 px-2 rounded-xl font-medium transition flex items-center justify-center gap-1.5 ${
                    isActive
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-5">
            {/* Mode-Specific Controls */}
            {config.mode === 'text' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                      Initials (1–3)
                    </label>
                    <input
                      type="text"
                      maxLength={3}
                      value={config.text}
                      onChange={(e) => setConfig((prev) => ({ ...prev, text: e.target.value }))}
                      placeholder="IO"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                      Text Color
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={config.textColor}
                        onChange={(e) =>
                          setConfig((prev) => ({ ...prev, textColor: e.target.value }))
                        }
                        className="h-9 w-11 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent"
                      />
                      <span className="text-xs font-mono text-slate-500">{config.textColor}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {config.mode === 'emoji' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                    Pick or Type Emoji
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    value={config.emoji}
                    onChange={(e) => setConfig((prev) => ({ ...prev, emoji: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xl text-center focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {EMOJI_PRESETS.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, emoji: em }))}
                      className={`w-9 h-9 rounded-xl border text-base flex items-center justify-center transition ${
                        config.emoji === em
                          ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {config.mode === 'image' && (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const f = e.dataTransfer.files?.[0];
                  if (f) handleImageFile(f);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-5 text-center cursor-pointer transition ${
                  isDragging
                    ? 'border-brand-500 bg-brand-50/40 dark:bg-brand-950/30'
                    : 'border-slate-300 dark:border-slate-700 hover:border-brand-500/60'
                }`}
              >
                <Upload className="w-6 h-6 mx-auto text-brand-500 mb-2" />
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {sourceImageName ? `Loaded: ${sourceImageName}` : 'Click or drop logo image'}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  PNG, SVG, JPG, WebP supported
                </p>
              </div>
            )}

            {/* Shape Selector */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Icon Shape
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'rounded', label: 'Rounded' },
                    { id: 'circle', label: 'Circle' },
                    { id: 'square', label: 'Square' },
                  ] as { id: FaviconShape; label: string }[]
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, shape: s.id }))}
                    className={`py-2 px-2 rounded-xl text-xs font-medium border transition ${
                      config.shape === s.id
                        ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Background Styling */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Background
                </label>
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.transparentBg}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, transparentBg: e.target.checked }))
                    }
                    className="rounded accent-brand-600"
                  />
                  <span>Transparent</span>
                </label>
              </div>

              {!config.transparentBg && (
                <>
                  <div className="flex flex-wrap gap-2">
                    {COLOR_PRESETS.map((preset) => (
                      <button
                        key={preset.bg}
                        type="button"
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            backgroundColor: preset.bg,
                            gradientColor: preset.grad,
                            textColor: preset.text,
                          }))
                        }
                        style={{
                          background: `linear-gradient(135deg, ${preset.bg}, ${preset.grad})`,
                        }}
                        className="w-7 h-7 rounded-lg border border-slate-300 dark:border-slate-700 shadow-2xs transition hover:scale-110"
                        title="Apply color palette"
                      />
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={config.backgroundColor}
                        onChange={(e) =>
                          setConfig((prev) => ({ ...prev, backgroundColor: e.target.value }))
                        }
                        className="h-8 w-10 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent"
                      />
                      <span className="text-xs font-mono text-slate-500">
                        {config.backgroundColor}
                      </span>
                    </div>

                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={config.useGradient}
                        onChange={(e) =>
                          setConfig((prev) => ({ ...prev, useGradient: e.target.checked }))
                        }
                        className="rounded accent-brand-600"
                      />
                      <span>Gradient</span>
                      {config.useGradient && (
                        <input
                          type="color"
                          value={config.gradientColor}
                          onChange={(e) =>
                            setConfig((prev) => ({ ...prev, gradientColor: e.target.value }))
                          }
                          className="h-6 w-7 rounded border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent ml-auto"
                        />
                      )}
                    </label>
                  </div>
                </>
              )}

              {/* Padding Slider */}
              <div className="pt-1">
                <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 mb-1">
                  <span>Inner Padding</span>
                  <span>{config.paddingPercent}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={25}
                  value={config.paddingPercent}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, paddingPercent: Number(e.target.value) }))
                  }
                  className="w-full accent-brand-600 cursor-pointer"
                />
              </div>
            </div>

            {/* Site Name for Manifest & Tab Preview */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                Website / App Name (for Manifest)
              </label>
              <input
                type="text"
                value={siteTitle}
                onChange={(e) => setSiteTitle(e.target.value)}
                placeholder="My Website"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
          </div>
        </div>

        {/* Right: Live Browser Tab Preview, Package Download & Sizes Grid (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Live Browser Tab Mockup (Light + Dark) */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <Globe className="w-3.5 h-3.5 text-brand-500" />
                <span>Live Browser Tab Preview</span>
              </div>
              {isGenerating && (
                <span className="text-[11px] text-brand-500 animate-pulse">rendering...</span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Light Chrome Tab Mockup */}
              <div className="rounded-2xl bg-slate-100 p-3 border border-slate-200">
                <div className="bg-white rounded-t-xl px-3 py-2 flex items-center gap-2.5 shadow-2xs border border-b-0 border-slate-200/80 max-w-[220px]">
                  {preview32 ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={preview32.dataUrl} alt="Light tab icon" className="w-4 h-4 shrink-0" />
                  ) : (
                    <div className="w-4 h-4 rounded bg-slate-200 shrink-0" />
                  )}
                  <span className="text-xs font-medium text-slate-800 truncate">
                    {siteTitle || 'My Website'}
                  </span>
                </div>
                <div className="bg-white rounded-b-xl px-3 py-1.5 border border-t-slate-100 border-slate-200/80 text-[10px] text-slate-400 truncate">
                  https://example.com
                </div>
              </div>

              {/* Dark Chrome Tab Mockup */}
              <div className="rounded-2xl bg-slate-950 p-3 border border-slate-800">
                <div className="bg-slate-800 rounded-t-xl px-3 py-2 flex items-center gap-2.5 border border-b-0 border-slate-700 max-w-[220px]">
                  {preview32 ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={preview32.dataUrl} alt="Dark tab icon" className="w-4 h-4 shrink-0" />
                  ) : (
                    <div className="w-4 h-4 rounded bg-slate-700 shrink-0" />
                  )}
                  <span className="text-xs font-medium text-slate-100 truncate">
                    {siteTitle || 'My Website'}
                  </span>
                </div>
                <div className="bg-slate-900 rounded-b-xl px-3 py-1.5 border border-slate-800 text-[10px] text-slate-500 truncate">
                  https://example.com
                </div>
              </div>
            </div>

            {/* Download Full ZIP Bundle */}
            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>
                  Includes <code className="font-mono text-slate-700 dark:text-slate-300">favicon.ico</code>, PNGs{includeSvg ? ', SVG' : ''}, &amp; <code className="font-mono text-slate-700 dark:text-slate-300">site.webmanifest</code>
                </span>
              </div>

              <button
                type="button"
                disabled={!icoAsset || assets.length === 0 || isGenerating}
                onClick={handleDownloadZip}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs sm:text-sm font-semibold shadow-sm transition disabled:opacity-40 shrink-0"
              >
                <Package className="w-4 h-4" />
                <span>Download All (.zip)</span>
              </button>
            </div>
          </div>

          {/* Individual Icons Grid */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Individual Icons
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Multi-size favicon.ico row */}
              {icoAsset && (
                <div className="flex items-center justify-between p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40">
                  <div className="flex items-center gap-3 min-w-0">
                    {preview32 && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={preview32.dataUrl} alt="favicon.ico" className="w-8 h-8 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate font-mono">
                        favicon.ico
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        16, 32 &amp; 48px • {formatFileSize(icoAsset.bytes.length)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadSingle(icoAsset.dataUrl, 'favicon.ico')}
                    className="p-2 rounded-xl hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition shrink-0"
                    title="Download favicon.ico"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* SVG row for Text/Emoji mode */}
              {includeSvg && (
                <div className="flex items-center justify-between p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40">
                  <div className="flex items-center gap-3 min-w-0">
                    {preview180 && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={preview180.dataUrl} alt="favicon.svg" className="w-8 h-8 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate font-mono">
                        favicon.svg
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">Scalable vector</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleDownloadSvg}
                    className="p-2 rounded-xl hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition shrink-0"
                    title="Download favicon.svg"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Generated PNG sizes */}
              {assets.map((asset) => (
                <div
                  key={asset.id}
                  className="flex items-center justify-between p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={asset.dataUrl}
                      alt={asset.fileName}
                      className="w-8 h-8 object-contain shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate font-mono">
                        {asset.fileName}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {asset.size}×{asset.size} • {formatFileSize(asset.bytes.length)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadSingle(asset.dataUrl, asset.fileName)}
                    className="p-2 rounded-xl hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition shrink-0"
                    title={`Download ${asset.fileName}`}
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Ready-to-Copy HTML Head Snippet */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <Code2 className="w-3.5 h-3.5 text-brand-500" />
                <span>HTML &lt;head&gt; Tags</span>
              </div>

              <button
                type="button"
                onClick={handleCopyHtml}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 transition"
              >
                {copiedHtml ? (
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedHtml ? 'Copied!' : 'Copy Tags'}</span>
              </button>
            </div>

            <pre className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-700 dark:text-slate-300 overflow-x-auto leading-relaxed">
              {htmlSnippet}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
