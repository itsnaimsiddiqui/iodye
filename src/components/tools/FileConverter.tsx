'use client';

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  Upload,
  ArrowRight,
  Check,
  Copy,
  Download,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
  FileCode2,
  ImageIcon,
  RotateCcw,
  FileCheck2,
  ClipboardPaste,
  Printer,
} from 'lucide-react';
import {
  SourceFormat,
  TargetFormat,
  DataFormat,
  ImageTargetFormat,
  OfficeBinaryFormat,
  FORMAT_CATALOG,
  SUPPORTED_CONVERTER_EXTENSIONS,
  MAX_CONVERTER_FILE_SIZE_BYTES,
  DataIntegrityReport,
  detectFormatFromFile,
  detectFormatFromText,
  getCompatibleTargets,
  isImageFormat,
  isOfficeBinaryFormat,
  convertTextData,
  convertImageElement,
} from '@/lib/tools/file-converter';
import {
  BinaryConversionOutput,
  convertDocumentFile,
  convertTextDataToBinaryDocument,
  isOle2BinaryHeader,
} from '@/lib/tools/office-converter';
import { formatFileSize } from '@/lib/tools/image-editor';
import { useDonate } from '@/components/support/DonateContext';

const SAMPLE_DATA = `[
  {
    "id": 101,
    "name": "Naim Siddiqui",
    "city": "Dhaka, Bangladesh",
    "role": "Architect",
    "active": true
  },
  {
    "id": 102,
    "name": "Aria Rahman",
    "city": "London, UK",
    "role": "Designer",
    "active": true
  }
]`;

export function FileConverter() {
  const { triggerActionDonatePrompt } = useDonate();

  const [mode, setMode] = useState<'empty' | 'text' | 'image' | 'document'>('empty');
  const [fileName, setFileName] = useState<string>('converted-data');
  const [sourceSizeBytes, setSourceSizeBytes] = useState<number>(0);

  // Formats
  const [sourceFormat, setSourceFormat] = useState<SourceFormat>('json');
  const [targetFormat, setTargetFormat] = useState<TargetFormat>('csv');

  // Text / Data state
  const [inputText, setInputText] = useState<string>('');
  const [outputText, setOutputText] = useState<string>('');

  // Image / Document Binary state
  const [sourceImageEl, setSourceImageEl] = useState<HTMLImageElement | null>(null);
  const [sourcePreviewUrl, setSourcePreviewUrl] = useState<string | null>(null);
  const [sourceDocBytes, setSourceDocBytes] = useState<Uint8Array | null>(null);
  const [binaryOutput, setBinaryOutput] = useState<BinaryConversionOutput | null>(null);
  const [convertedBlob, setConvertedBlob] = useState<Blob | null>(null);
  const [convertedBlobUrl, setConvertedBlobUrl] = useState<string | null>(null);

  // Integrity & status
  const [integrity, setIntegrity] = useState<DataIntegrityReport | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [copied, setCopied] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const sourcePreviewUrlRef = useRef<string | null>(null);
  const convertedBlobUrlRef = useRef<string | null>(null);

  sourcePreviewUrlRef.current = sourcePreviewUrl;
  convertedBlobUrlRef.current = convertedBlobUrl;

  // Compatible targets for the current source format
  const compatibleTargets = useMemo(
    () => getCompatibleTargets(sourceFormat),
    [sourceFormat]
  );

  // Keep targetFormat valid whenever sourceFormat changes
  useEffect(() => {
    if (!compatibleTargets.includes(targetFormat)) {
      setTargetFormat(compatibleTargets[0]);
    }
  }, [compatibleTargets, targetFormat]);

  // Cleanup object URLs only on unmount
  useEffect(() => {
    return () => {
      if (sourcePreviewUrlRef.current) URL.revokeObjectURL(sourcePreviewUrlRef.current);
      if (convertedBlobUrlRef.current) URL.revokeObjectURL(convertedBlobUrlRef.current);
    };
  }, []);

  // Handle uploaded file
  const handleFile = useCallback((file: File) => {
    setErrorMsg(null);
    setWarningMsg(null);

    const detected = detectFormatFromFile(file.name, file.type);
    if (!detected) {
      setErrorMsg(
        `Unsupported format for "${file.name}". Supports PDF, Word (.docx), PowerPoint (.pptx), Excel (.xlsx), JSON, CSV, TSV, YAML, XML, Markdown, HTML, TXT, and images (PNG, JPEG, WebP, SVG, GIF, BMP, AVIF).`
      );
      return;
    }

    if (file.size > MAX_CONVERTER_FILE_SIZE_BYTES) {
      const mb = (file.size / (1024 * 1024)).toFixed(1);
      setWarningMsg(
        `This file is large (${mb} MB). Processing entirely in browser memory may take a few seconds.`
      );
    }

    const baseName = file.name.replace(/\.[^/.]+$/, '') || 'converted-file';
    setFileName(baseName);
    setSourceSizeBytes(file.size);
    setSourceFormat(detected);

    const targets = getCompatibleTargets(detected);
    if (detected === 'png') setTargetFormat('pdf');
    else setTargetFormat(targets[0]);

    if (isOfficeBinaryFormat(detected)) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const buffer = e.target?.result as ArrayBuffer | null;
        if (!buffer) {
          setErrorMsg('Failed to read the selected document.');
          return;
        }
        const bytes = new Uint8Array(buffer);
        if (detected !== 'pdf' && isOle2BinaryHeader(bytes)) {
          setErrorMsg(
            `Legacy 97-2003 binary "${file.name}" cannot be converted safely in browser-only mode without formatting loss. Please open it in Microsoft Office / Google Workspace and save as .docx, .pptx, or .xlsx.`
          );
          return;
        }
        setSourceDocBytes(bytes);
        setSourceImageEl(null);
        setInputText('');
        setOutputText('');
        setBinaryOutput(null);
        setSourcePreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return null;
        });
        setMode('document');
      };
      reader.onerror = () => {
        setErrorMsg('Failed to read the selected document.');
      };
      reader.readAsArrayBuffer(file);
    } else if (isImageFormat(detected)) {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        setSourcePreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
        setSourceImageEl(img);
        setSourceDocBytes(null);
        setBinaryOutput(null);
        setInputText('');
        setOutputText('');
        setMode('image');
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        setErrorMsg('Could not decode this image file. The file may be damaged or unsupported by your browser.');
      };
      img.src = url;
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = (e.target?.result as string) || '';
        setInputText(text);
        setSourceImageEl(null);
        setSourceDocBytes(null);
        setBinaryOutput(null);
        setSourcePreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return null;
        });
        setMode('text');
      };
      reader.onerror = () => {
        setErrorMsg('Failed to read the selected file.');
      };
      reader.readAsText(file, 'UTF-8');
    }
  }, []);

  // Perform live text/data conversion (including text -> PDF / DOCX!)
  useEffect(() => {
    if (
      mode !== 'text' ||
      isImageFormat(sourceFormat) ||
      isOfficeBinaryFormat(sourceFormat) ||
      ['png', 'jpg', 'webp'].includes(targetFormat)
    ) {
      return;
    }

    if (!inputText.trim()) {
      setOutputText('');
      setBinaryOutput(null);
      setIntegrity(null);
      setErrorMsg(null);
      return;
    }

    if (targetFormat === 'pdf' || targetFormat === 'docx') {
      let active = true;
      setIsConverting(true);
      setErrorMsg(null);

      convertTextDataToBinaryDocument(
        inputText,
        sourceFormat as DataFormat,
        targetFormat,
        fileName
      )
        .then((res) => {
          if (!active) {
            URL.revokeObjectURL(res.dataUrl);
            return;
          }
          setOutputText('');
          setBinaryOutput(res);
          setConvertedBlob(res.blob);
          setConvertedBlobUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return res.dataUrl;
          });
          setIntegrity(res.integrity);
        })
        .catch((err) => {
          if (active) {
            setBinaryOutput(null);
            setIntegrity(null);
            setErrorMsg(err instanceof Error ? err.message : 'Conversion failed.');
          }
        })
        .finally(() => {
          if (active) setIsConverting(false);
        });

      return () => {
        active = false;
      };
    }

    try {
      setBinaryOutput(null);
      const res = convertTextData(
        inputText,
        sourceFormat as DataFormat,
        targetFormat as DataFormat
      );
      setOutputText(res.outputText);
      setIntegrity(res.integrity);
      setErrorMsg(null);
    } catch (err) {
      setOutputText('');
      setIntegrity(null);
      setErrorMsg(err instanceof Error ? err.message : 'Conversion failed.');
    }
  }, [mode, inputText, sourceFormat, targetFormat, fileName]);

  // Perform live Office / PDF document conversion
  useEffect(() => {
    if (mode !== 'document' || !sourceDocBytes || !isOfficeBinaryFormat(sourceFormat)) return;

    let active = true;
    setIsConverting(true);
    setErrorMsg(null);

    convertDocumentFile(sourceDocBytes, sourceFormat as OfficeBinaryFormat, targetFormat, fileName)
      .then((res) => {
        if (!active) {
          URL.revokeObjectURL(res.dataUrl);
          return;
        }
        setBinaryOutput(res);
        setConvertedBlob(res.blob);
        setConvertedBlobUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return res.dataUrl;
        });
        setOutputText(res.previewText || '');
        setIntegrity(res.integrity);
      })
      .catch((err) => {
        if (active) {
          setBinaryOutput(null);
          setIntegrity(null);
          setErrorMsg(err instanceof Error ? err.message : 'Document conversion failed.');
        }
      })
      .finally(() => {
        if (active) setIsConverting(false);
      });

    return () => {
      active = false;
    };
  }, [mode, sourceDocBytes, sourceFormat, targetFormat, fileName]);

  // Perform live image conversion
  useEffect(() => {
    if (mode !== 'image' || !sourceImageEl) return;
    if (!['png', 'jpg', 'webp', 'pdf'].includes(targetFormat)) return;

    let active = true;
    setIsConverting(true);
    setErrorMsg(null);

    convertImageElement(sourceImageEl, targetFormat as ImageTargetFormat)
      .then((res) => {
        if (!active) {
          URL.revokeObjectURL(res.dataUrl);
          return;
        }
        setConvertedBlob(res.blob);
        setConvertedBlobUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return res.dataUrl;
        });
        setIntegrity(res.integrity);
      })
      .catch((err) => {
        if (active) {
          setErrorMsg(err instanceof Error ? err.message : 'Image conversion failed.');
        }
      })
      .finally(() => {
        if (active) setIsConverting(false);
      });

    return () => {
      active = false;
    };
  }, [mode, sourceImageEl, targetFormat]);

  const handleLoadSample = () => {
    setFileName('sample-users');
    setSourceSizeBytes(new Blob([SAMPLE_DATA]).size);
    setSourceFormat('json');
    setTargetFormat('csv');
    setInputText(SAMPLE_DATA);
    setSourceImageEl(null);
    setErrorMsg(null);
    setWarningMsg(null);
    setMode('text');
  };

  const handleStartPasteMode = () => {
    setFileName('pasted-data');
    setSourceSizeBytes(0);
    setSourceFormat('json');
    setTargetFormat('csv');
    setInputText('');
    setOutputText('');
    setIntegrity(null);
    setErrorMsg(null);
    setMode('text');
  };

  const handleCopyOutput = async () => {
    if (!outputText) return;
    try {
      await navigator.clipboard.writeText(outputText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      triggerActionDonatePrompt('File Converter');
    } catch {
      setErrorMsg('Unable to copy to clipboard.');
    }
  };

  const handleDownload = () => {
    const targetMeta = FORMAT_CATALOG[targetFormat];
    const outFileName = binaryOutput?.outputFileName || `${fileName}.${targetMeta.extension}`;

    if (mode === 'text' && targetFormat !== 'pdf' && targetFormat !== 'docx' && outputText) {
      const blob = new Blob([outputText], { type: targetMeta.mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = outFileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      triggerActionDonatePrompt('File Converter');
    } else if (convertedBlobUrl) {
      const a = document.createElement('a');
      a.href = convertedBlobUrl;
      a.download = outFileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      triggerActionDonatePrompt('File Converter');
    }
  };

  const handlePrintVectorPdf = () => {
    if (!binaryOutput?.printableHtml) return;
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.srcdoc = binaryOutput.printableHtml;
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

  const handleReset = () => {
    setMode('empty');
    setInputText('');
    setOutputText('');
    setSourceImageEl(null);
    setSourceDocBytes(null);
    setBinaryOutput(null);
    setConvertedBlob(null);
    setIntegrity(null);
    setErrorMsg(null);
    setWarningMsg(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6">
      <input
        ref={fileInputRef}
        type="file"
        accept={SUPPORTED_CONVERTER_EXTENSIONS}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
        }}
      />

      {mode === 'empty' ? (
        /* Upload / Paste Landing Card */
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
            if (f) handleFile(f);
          }}
          className={`bg-white dark:bg-slate-900 border-2 border-dashed rounded-3xl p-8 sm:p-12 text-center transition-all shadow-xs ${
            isDragging
              ? 'border-brand-500 bg-brand-50/40 dark:bg-brand-950/30'
              : 'border-slate-300 dark:border-slate-800 hover:border-brand-500/50'
          }`}
        >
          <div className="flex flex-col items-center justify-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center">
              <Upload className="w-8 h-8 stroke-[1.75]" />
            </div>

            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Drop any file to convert safely
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-xl mx-auto leading-relaxed">
                Supports <span className="font-medium text-slate-700 dark:text-slate-300">Word (.docx), PowerPoint (.pptx), Excel (.xlsx), PDF</span>, data formats (<span className="font-medium text-slate-700 dark:text-slate-300">JSON, CSV, TSV, YAML, XML, Markdown, HTML, TXT</span>), and images (<span className="font-medium text-slate-700 dark:text-slate-300">PNG, JPEG, WebP, SVG, GIF, BMP, AVIF</span>).
                Zero uploads — processed privately on your device.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-sm font-semibold shadow-sm transition"
              >
                <FileCode2 className="w-4 h-4" />
                <span>Select File</span>
              </button>

              <button
                type="button"
                onClick={handleStartPasteMode}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm font-medium transition"
              >
                <ClipboardPaste className="w-4 h-4 text-brand-500" />
                <span>Paste Text / Data</span>
              </button>

              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-sm font-medium transition"
              >
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>Try Sample JSON</span>
              </button>
            </div>

            {errorMsg && (
              <div className="mt-4 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2 text-left max-w-lg">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Active Converter Workspace */
        <div className="space-y-5">
          {/* Top Bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300">
                {mode === 'image' ? (
                  <ImageIcon className="w-4 h-4" />
                ) : (
                  <FileCode2 className="w-4 h-4" />
                )}
              </div>
              <div>
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  {fileName}.{FORMAT_CATALOG[sourceFormat]?.extension || sourceFormat}
                </p>
                <p className="text-slate-400 dark:text-slate-500 text-[11px]">
                  Detected: {FORMAT_CATALOG[sourceFormat]?.label || sourceFormat.toUpperCase()}
                  {sourceSizeBytes > 0 ? ` • ${formatFileSize(sourceSizeBytes)}` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium transition"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Another</span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-medium transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Start Over</span>
              </button>
            </div>
          </div>

          {warningMsg && (
            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-900/60 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-500" />
              <span>{warningMsg}</span>
            </div>
          )}

          {/* Format Selection Bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Choose Output Format
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Only lossless and data-safe formats compatible with your file are shown.
                </p>
              </div>

              {mode === 'text' && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-500 dark:text-slate-400">Source:</span>
                  <select
                    value={sourceFormat}
                    onChange={(e) => setSourceFormat(e.target.value as DataFormat)}
                    aria-label="Source format"
                    className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  >
                    {(['json', 'csv', 'tsv', 'yaml', 'xml', 'markdown', 'html', 'txt'] as DataFormat[]).map(
                      (fmt) => (
                        <option key={fmt} value={fmt}>
                          {FORMAT_CATALOG[fmt].label}
                        </option>
                      )
                    )}
                  </select>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {compatibleTargets.map((fmt) => {
                const info = FORMAT_CATALOG[fmt];
                const isSelected = targetFormat === fmt;
                return (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setTargetFormat(fmt)}
                    className={`p-3 rounded-2xl border text-left transition ${
                      isSelected
                        ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/40 ring-1 ring-brand-500/30'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-xs font-bold ${
                          isSelected
                            ? 'text-brand-700 dark:text-brand-300'
                            : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {info.label}
                      </span>
                      <span className="text-[10px] font-mono uppercase text-slate-400">
                        .{info.extension}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
                      {info.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Data Integrity Verification Banner */}
          {integrity && !errorMsg && (
            <div className="p-4 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-900/50 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-semibold text-xs sm:text-sm">
                  <FileCheck2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>{integrity.summary}</span>
                </div>
                <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300">
                  {integrity.encoding} • {integrity.status === 'lossless' ? 'Lossless' : 'Data-Safe'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-emerald-700 dark:text-emerald-400">
                {integrity.checks.map((check) => (
                  <span key={check} className="inline-flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" />
                    <span>{check}</span>
                  </span>
                ))}
              </div>

              {integrity.warnings.length > 0 && (
                <div className="pt-1.5 border-t border-emerald-200/60 dark:border-emerald-800/50 space-y-1">
                  {integrity.warnings.map((w) => (
                    <p key={w} className="text-[11px] text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                      <span>{w}</span>
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}

          {errorMsg && (
            <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Conversion paused to protect your data</p>
                <p className="mt-0.5">{errorMsg}</p>
              </div>
            </div>
          )}

          {/* Side-by-Side Preview & Output */}
          {mode === 'text' ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Source Input */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 shadow-sm flex flex-col space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <span>Source ({FORMAT_CATALOG[sourceFormat]?.label})</span>
                  <button
                    type="button"
                    onClick={() => {
                      const guessed = detectFormatFromText(inputText);
                      setSourceFormat(guessed);
                    }}
                    className="text-[11px] normal-case font-medium text-brand-600 dark:text-brand-400 hover:underline"
                  >
                    Auto-detect format
                  </button>
                </div>

                <textarea
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Paste your JSON, CSV, TSV, YAML, XML, Markdown, or HTML here..."
                  rows={14}
                  spellCheck={false}
                  className="w-full flex-1 font-mono text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/20 resize-y leading-relaxed"
                />
              </div>

              {/* Converted Output */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 shadow-sm flex flex-col space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span>Output ({FORMAT_CATALOG[targetFormat]?.label})</span>
                  </span>
                  <span className="text-[11px] font-mono normal-case text-slate-400">
                    {targetFormat === 'pdf' || targetFormat === 'docx'
                      ? convertedBlob
                        ? formatFileSize(convertedBlob.size)
                        : '0 B'
                      : outputText
                      ? formatFileSize(new Blob([outputText]).size)
                      : '0 B'}
                  </span>
                </div>

                {targetFormat === 'pdf' || targetFormat === 'docx' ? (
                  <div className="flex-1 min-h-[300px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col items-center justify-center text-center space-y-3">
                    {isConverting ? (
                      <span className="text-xs text-slate-400 animate-pulse">
                        Building {FORMAT_CATALOG[targetFormat]?.label} cleanly on your device...
                      </span>
                    ) : binaryOutput ? (
                      <>
                        <div className="w-14 h-14 rounded-2xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold text-xs uppercase">
                          {binaryOutput.extension}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {binaryOutput.outputFileName}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Ready to download ({formatFileSize(binaryOutput.blob.size)})
                          </p>
                        </div>
                      </>
                    ) : (
                      <span className="text-xs text-slate-400">
                        Enter content on the left to generate {targetFormat.toUpperCase()}...
                      </span>
                    )}
                  </div>
                ) : (
                  <textarea
                    readOnly
                    value={outputText}
                    placeholder="Converted output will appear here..."
                    rows={14}
                    spellCheck={false}
                    className="w-full flex-1 font-mono text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 text-slate-800 dark:text-slate-200 focus:outline-none resize-y leading-relaxed"
                  />
                )}

                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                  {targetFormat !== 'pdf' && targetFormat !== 'docx' && (
                    <button
                      type="button"
                      onClick={handleCopyOutput}
                      disabled={!outputText}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition disabled:opacity-40"
                    >
                      {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                      <span>{copied ? 'Copied!' : 'Copy Output'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleDownload}
                    disabled={
                      targetFormat === 'pdf' || targetFormat === 'docx'
                        ? !convertedBlobUrl || isConverting
                        : !outputText
                    }
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold shadow-sm transition disabled:opacity-40"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download .{FORMAT_CATALOG[targetFormat]?.extension}</span>
                  </button>
                </div>
              </div>
            </div>
          ) : mode === 'document' ? (
            /* Office & PDF Conversion Preview */
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <span>{FORMAT_CATALOG[sourceFormat]?.label}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-brand-500" />
                  <span>{FORMAT_CATALOG[targetFormat]?.label}</span>
                </div>
                {binaryOutput && (
                  <span className="text-xs font-mono text-slate-500">
                    {binaryOutput.outputFileName} • {formatFileSize(binaryOutput.blob.size)}
                  </span>
                )}
              </div>

              {isConverting ? (
                <div className="min-h-[260px] flex flex-col items-center justify-center text-slate-400 text-xs space-y-2">
                  <span className="animate-pulse font-medium">
                    Processing {FORMAT_CATALOG[sourceFormat]?.label} locally on your device...
                  </span>
                </div>
              ) : binaryOutput ? (
                <div className="space-y-4">
                  {/* Visual Preview for Single-Page Image Export */}
                  {(binaryOutput.extension === 'png' || binaryOutput.extension === 'jpg') && (
                    <div className="h-72 rounded-2xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-center p-3 overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={binaryOutput.dataUrl}
                        alt="Converted PDF page"
                        className="max-h-full max-w-full object-contain rounded-lg shadow-xs"
                      />
                    </div>
                  )}

                  {/* Binary Output Summary Card when binary or ZIP */}
                  {['pdf', 'docx', 'zip'].includes(binaryOutput.extension) && (
                    <div className="rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-2xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold text-xs uppercase shrink-0">
                          {binaryOutput.extension}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {binaryOutput.outputFileName}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {formatFileSize(binaryOutput.blob.size)} • Ready to download
                          </p>
                        </div>
                      </div>

                      <div className="w-full sm:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        {binaryOutput.printableHtml && (
                          <button
                            type="button"
                            onClick={handlePrintVectorPdf}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-brand-500 text-slate-700 dark:text-slate-200 text-xs font-semibold transition cursor-pointer"
                            title="Open browser print dialog to Save as Vector PDF with selectable text"
                          >
                            <Printer className="w-4 h-4 text-brand-500" />
                            <span>Save Vector PDF (Print)</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleDownload}
                          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs sm:text-sm font-semibold shadow-sm transition cursor-pointer"
                        >
                          <Download className="w-4 h-4" />
                          <span>Download .{binaryOutput.extension.toUpperCase()}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Extracted / Converted Text Preview */}
                  {binaryOutput.previewText && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        <span>Content Preview</span>
                        <button
                          type="button"
                          onClick={handleCopyOutput}
                          className="inline-flex items-center gap-1 text-[11px] normal-case font-medium text-brand-600 dark:text-brand-400 hover:underline"
                        >
                          {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copied ? 'Copied!' : 'Copy Content'}</span>
                        </button>
                      </div>
                      <textarea
                        readOnly
                        value={binaryOutput.previewText}
                        rows={11}
                        spellCheck={false}
                        className="w-full font-mono text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 text-slate-800 dark:text-slate-200 focus:outline-none resize-y leading-relaxed"
                      />
                    </div>
                  )}
                </div>
              ) : null}

              <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  <span>Processed privately in your browser</span>
                </div>

                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={!binaryOutput || isConverting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs sm:text-sm font-semibold shadow-sm transition disabled:opacity-40"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    Download {binaryOutput ? `.${binaryOutput.extension.toUpperCase()}` : FORMAT_CATALOG[targetFormat]?.label}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            /* Image / PDF Conversion Preview */
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Original ({FORMAT_CATALOG[sourceFormat]?.label})
                  </p>
                  <div className="h-64 rounded-2xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-center p-3 overflow-hidden">
                    {sourcePreviewUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={sourcePreviewUrl}
                        alt="Original source"
                        className="max-h-full max-w-full object-contain rounded-lg"
                      />
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <ArrowRight className="w-3.5 h-3.5 text-brand-500" />
                      <span>Converted ({FORMAT_CATALOG[targetFormat]?.label})</span>
                    </span>
                    {convertedBlob && (
                      <span className="font-mono normal-case text-slate-500">
                        {formatFileSize(convertedBlob.size)}
                      </span>
                    )}
                  </div>

                  <div className="h-64 rounded-2xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-center p-3 overflow-hidden">
                    {isConverting ? (
                      <span className="text-xs text-slate-400 animate-pulse">
                        Converting safely on device...
                      </span>
                    ) : targetFormat === 'pdf' && convertedBlobUrl ? (
                      <div className="text-center space-y-2">
                        <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center font-bold text-xs">
                          PDF
                        </div>
                        <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                          {fileName}.pdf ready
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Full native resolution embedded
                        </p>
                      </div>
                    ) : convertedBlobUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={convertedBlobUrl}
                        alt="Converted result"
                        className="max-h-full max-w-full object-contain rounded-lg"
                      />
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  <span>Processed privately in your browser</span>
                </div>

                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={!convertedBlobUrl || isConverting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs sm:text-sm font-semibold shadow-sm transition disabled:opacity-40"
                >
                  <Download className="w-4 h-4" />
                  <span>Download {FORMAT_CATALOG[targetFormat]?.label}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
