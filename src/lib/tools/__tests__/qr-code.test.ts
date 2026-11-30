import { describe, it, expect } from 'vitest';
import { formatWifiString, generateQrPngDataUrl, generateQrSvgString } from '../qr-code';

describe('QR Code Generation Helpers', () => {
  it('formats Wi-Fi strings according to QR spec', () => {
    const wifi = formatWifiString({
      ssid: 'Office_WiFi',
      password: 'SecretPassword123',
      encryption: 'WPA',
    });
    expect(wifi).toBe('WIFI:S:Office_WiFi;T:WPA;P:SecretPassword123;;');
  });

  it('generates a valid PNG data URL', async () => {
    const dataUrl = await generateQrPngDataUrl({
      text: 'https://iodye.com',
      size: 256,
    });
    expect(dataUrl).toMatch(/^data:image\/png;base64,/);
  });

  it('generates valid SVG markup', async () => {
    const svg = await generateQrSvgString({
      text: 'https://iodye.com',
    });
    expect(svg).toContain('<svg');
    expect(svg).toContain('</svg>');
  });

  it('returns empty string when input is empty', async () => {
    const dataUrl = await generateQrPngDataUrl({ text: '' });
    expect(dataUrl).toBe('');

    const svg = await generateQrSvgString({ text: '  ' });
    expect(svg).toBe('');
  });
});
