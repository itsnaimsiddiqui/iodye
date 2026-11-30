'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Download,
  Copy,
  Check,
  Link as LinkIcon,
  Wifi,
  Mail,
  Phone,
  Settings2,
  ShieldCheck,
  QrCode as QrIcon,
  Coffee,
} from 'lucide-react';
import {
  generateQrPngDataUrl,
  generateQrSvgString,
  formatWifiString,
  QRErrorCorrection,
} from '@/lib/tools/qr-code';
import { useDonate } from '@/components/support/DonateContext';

type InputMode = 'url' | 'wifi' | 'email' | 'phone';

export function QrCodeGenerator() {
  const [mode, setMode] = useState<InputMode>('url');
  const { triggerActionDonatePrompt, openDonate } = useDonate();

  // Input state
  const [rawText, setRawText] = useState('https://iodye.com');
  const [wifiSsid, setWifiSsid] = useState('');
  const [wifiPass, setWifiPass] = useState('');
  const [wifiEnc, setWifiEnc] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');
  const [wifiHidden, setWifiHidden] = useState(false);
  const [emailTo, setEmailTo] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');

  // QR Customization
  const [errorCorrection, setErrorCorrection] = useState<QRErrorCorrection>('M');
  const [darkColor, setDarkColor] = useState('#0f172a');
  const [lightColor, setLightColor] = useState('#ffffff');
  const [exportSize, setExportSize] = useState<number>(512);

  // Output state
  const [previewDataUrl, setPreviewDataUrl] = useState<string>('');
  const [svgMarkup, setSvgMarkup] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  // Compute effective text to encode based on mode
  const effectivePayload = React.useMemo(() => {
    switch (mode) {
      case 'url':
        return rawText.trim();
      case 'wifi':
        if (!wifiSsid.trim()) return '';
        return formatWifiString({
          ssid: wifiSsid,
          password: wifiPass,
          encryption: wifiEnc,
          hidden: wifiHidden,
        });
      case 'email':
        if (!emailTo.trim()) return '';
        const params = new URLSearchParams();
        if (emailSubject) params.set('subject', emailSubject);
        if (emailBody) params.set('body', emailBody);
        const query = params.toString();
        return `mailto:${emailTo.trim()}${query ? `?${query}` : ''}`;
      case 'phone':
        if (!phoneNumber.trim()) return '';
        return `tel:${phoneNumber.trim()}`;
      default:
        return '';
    }
  }, [mode, rawText, wifiSsid, wifiPass, wifiEnc, wifiHidden, emailTo, emailSubject, emailBody, phoneNumber]);

  // Generate QR Code previews whenever payload or options change
  useEffect(() => {
    let isCancelled = false;

    async function generate() {
      if (!effectivePayload) {
        setPreviewDataUrl('');
        setSvgMarkup('');
        return;
      }

      setIsGenerating(true);
      try {
        const [pngUrl, svg] = await Promise.all([
          generateQrPngDataUrl({
            text: effectivePayload,
            size: 400,
            margin: 2,
            errorCorrectionLevel: errorCorrection,
            darkColor,
            lightColor,
          }),
          generateQrSvgString({
            text: effectivePayload,
            size: 400,
            margin: 2,
            errorCorrectionLevel: errorCorrection,
            darkColor,
            lightColor,
          }),
        ]);

        if (!isCancelled) {
          setPreviewDataUrl(pngUrl);
          setSvgMarkup(svg);
        }
      } catch (err) {
        console.error('QR generation error:', err);
      } finally {
        if (!isCancelled) {
          setIsGenerating(false);
        }
      }
    }

    const timer = setTimeout(generate, 80);
    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [effectivePayload, errorCorrection, darkColor, lightColor]);

  // Download high-resolution PNG
  const handleDownloadPng = useCallback(async () => {
    if (!effectivePayload) return;
    try {
      const highResDataUrl = await generateQrPngDataUrl({
        text: effectivePayload,
        size: exportSize,
        margin: 2,
        errorCorrectionLevel: errorCorrection,
        darkColor,
        lightColor,
      });

      const a = document.createElement('a');
      a.href = highResDataUrl;
      a.download = `iodye-qr-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      triggerActionDonatePrompt('QR Code Generator');
    } catch (err) {
      console.error('Failed to download PNG:', err);
    }
  }, [effectivePayload, exportSize, errorCorrection, darkColor, lightColor, triggerActionDonatePrompt]);

  // Download clean vector SVG
  const handleDownloadSvg = useCallback(async () => {
    if (!effectivePayload) return;
    try {
      const svg = await generateQrSvgString({
        text: effectivePayload,
        size: exportSize,
        margin: 2,
        errorCorrectionLevel: errorCorrection,
        darkColor,
        lightColor,
      });

      const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `iodye-qr-${Date.now()}.svg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      triggerActionDonatePrompt('QR Code Generator');
    } catch (err) {
      console.error('Failed to download SVG:', err);
    }
  }, [effectivePayload, exportSize, errorCorrection, darkColor, lightColor, triggerActionDonatePrompt]);

  // Copy PNG image to clipboard
  const handleCopyImage = useCallback(async () => {
    if (!previewDataUrl) return;
    try {
      const res = await fetch(previewDataUrl);
      const blob = await res.blob();
      await navigator.clipboard.write([
        new ClipboardItem({
          'image/png': blob,
        }),
      ]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      triggerActionDonatePrompt('QR Code Generator');
    } catch {
      // If image copy is blocked by browser permissions, copy payload text
      await navigator.clipboard.writeText(effectivePayload);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      triggerActionDonatePrompt('QR Code Generator');
    }
  }, [previewDataUrl, effectivePayload, triggerActionDonatePrompt]);

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Form & Settings */}
        <div className="lg:col-span-7 space-y-6">
          {/* Mode Switcher */}
          <div className="bg-slate-100 dark:bg-slate-900/90 p-1.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center gap-1">
            <button
              type="button"
              onClick={() => setMode('url')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-medium transition ${
                mode === 'url'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <LinkIcon className="w-3.5 h-3.5" />
              <span>URL / Text</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('wifi')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-medium transition ${
                mode === 'wifi'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Wifi className="w-3.5 h-3.5" />
              <span>Wi-Fi</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('email')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-medium transition ${
                mode === 'email'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Email</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('phone')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-medium transition ${
                mode === 'phone'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Phone</span>
            </button>
          </div>

          {/* Form Inputs Container */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
            {mode === 'url' && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
                  Destination URL or Text
                </label>
                <textarea
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder="https://example.com or any text content..."
                  rows={4}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 text-sm leading-relaxed"
                />
              </div>
            )}

            {mode === 'wifi' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                    Wi-Fi Name (Network Name)
                  </label>
                  <input
                    type="text"
                    value={wifiSsid}
                    onChange={(e) => setWifiSsid(e.target.value)}
                    placeholder="e.g. Home_Network_5G"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                    Password
                  </label>
                  <input
                    type="text"
                    value={wifiPass}
                    onChange={(e) => setWifiPass(e.target.value)}
                    placeholder="Network password"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                      Security Type
                    </label>
                    <select
                      value={wifiEnc}
                      onChange={(e) => setWifiEnc(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                    >
                      <option value="WPA">WPA / WPA2 / WPA3</option>
                      <option value="WEP">WEP</option>
                      <option value="nopass">No Password (Open)</option>
                    </select>
                  </div>

                  <div className="flex items-center pt-6">
                    <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={wifiHidden}
                        onChange={(e) => setWifiHidden(e.target.checked)}
                        className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                      />
                      <span>Hidden Network</span>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {mode === 'email' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                    Recipient Email
                  </label>
                  <input
                    type="email"
                    value={emailTo}
                    onChange={(e) => setEmailTo(e.target.value)}
                    placeholder="hello@example.com"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500/20 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                    Subject (Optional)
                  </label>
                  <input
                    type="text"
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    placeholder="Quick question regarding..."
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500/20 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                    Body Message (Optional)
                  </label>
                  <textarea
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                    placeholder="Pre-filled message..."
                    rows={2}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500/20 text-sm"
                  />
                </div>
              </div>
            )}

            {mode === 'phone' && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-1.5">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="+1 (555) 000-0000"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500/20 text-sm"
                />
              </div>
            )}
          </div>

          {/* Customization Settings */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <Settings2 className="w-4 h-4 text-brand-500" />
              <span>QR Style & Precision</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  QR Code Color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={darkColor}
                    onChange={(e) => setDarkColor(e.target.value)}
                    className="w-9 h-9 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent"
                  />
                  <input
                    type="text"
                    value={darkColor}
                    onChange={(e) => setDarkColor(e.target.value)}
                    className="w-24 px-2 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                  <button
                    type="button"
                    onClick={() => setDarkColor('#0f172a')}
                    className="text-[11px] text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 underline"
                  >
                    Reset
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Background Color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={lightColor}
                    onChange={(e) => setLightColor(e.target.value)}
                    className="w-9 h-9 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent"
                  />
                  <input
                    type="text"
                    value={lightColor}
                    onChange={(e) => setLightColor(e.target.value)}
                    className="w-24 px-2 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                  <button
                    type="button"
                    onClick={() => setLightColor('#ffffff')}
                    className="text-[11px] text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 underline"
                  >
                    White
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Error Correction Level
                </label>
                <select
                  value={errorCorrection}
                  onChange={(e) => setErrorCorrection(e.target.value as QRErrorCorrection)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                >
                  <option value="L">Low (7% recovery)</option>
                  <option value="M">Medium (15% recovery)</option>
                  <option value="Q">Quartile (25% recovery)</option>
                  <option value="H">High (30% recovery - for logos/prints)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Export Resolution (PNG)
                </label>
                <select
                  value={exportSize}
                  onChange={(e) => setExportSize(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-slate-100 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                >
                  <option value={256}>256 × 256 px (Standard)</option>
                  <option value={512}>512 × 512 px (High-Res)</option>
                  <option value={1024}>1024 × 1024 px (Ultra 4K Print)</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Live QR Preview & Actions */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm flex flex-col items-center justify-center text-center">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-5">
              Live Scannable Preview
            </h3>

            {/* QR Card Container */}
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm transition-all inline-flex items-center justify-center bg-white">
              {previewDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewDataUrl}
                  alt="Generated QR Code"
                  width={240}
                  height={240}
                  className="w-60 h-60 object-contain rounded-lg"
                />
              ) : (
                <div className="w-60 h-60 flex flex-col items-center justify-center text-slate-400 p-4">
                  <QrIcon className="w-12 h-12 stroke-[1.5] mb-2 text-slate-300 dark:text-slate-600" />
                  <p className="text-xs">Enter content to generate your live QR code</p>
                </div>
              )}
            </div>

            <p className="text-xs text-slate-400 dark:text-slate-500 mt-4 max-w-xs truncate">
              {effectivePayload ? effectivePayload : 'No content'}
            </p>

            {/* Action Buttons */}
            <div className="w-full mt-6 space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  disabled={!previewDataUrl}
                  className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold shadow-sm disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  <Download className="w-4 h-4" />
                  <span>Download PNG</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadSvg}
                  disabled={!svgMarkup}
                  className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold border border-slate-200 dark:border-slate-700 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  <Download className="w-4 h-4" />
                  <span>Download SVG</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleCopyImage}
                disabled={!previewDataUrl}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800/80 text-slate-700 dark:text-slate-300 text-xs font-medium shadow-xs disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-500" />
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                      Copied to Clipboard!
                    </span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copy to Clipboard</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => openDonate('QR Code Generator')}
                className="w-full flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-amber-700 dark:text-amber-300 bg-amber-50/80 dark:bg-amber-950/30 hover:bg-amber-100 dark:hover:bg-amber-900/40 border border-amber-200/60 dark:border-amber-800/60 text-xs font-semibold transition"
              >
                <Coffee className="w-3.5 h-3.5 text-amber-500" />
                <span>Support the creator with a coffee ☕</span>
              </button>
            </div>

            {/* Privacy note */}
            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>Private & Secure • Generated directly on your device</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
