import QRCode from 'qrcode';

export type QRErrorCorrection = 'L' | 'M' | 'Q' | 'H';

export interface QRCodeOptions {
  text: string;
  size?: number;
  margin?: number;
  errorCorrectionLevel?: QRErrorCorrection;
  darkColor?: string;
  lightColor?: string;
}

export interface WifiConfig {
  ssid: string;
  password?: string;
  encryption: 'WPA' | 'WEP' | 'nopass';
  hidden?: boolean;
}

/**
 * Encodes Wi-Fi credentials into standard Wi-Fi QR string
 */
export function formatWifiString(config: WifiConfig): string {
  const { ssid, password = '', encryption, hidden = false } = config;
  const escapedSsid = ssid.replace(/([\\;,:"])/g, '\\$1');
  const escapedPassword = password.replace(/([\\;,:"])/g, '\\$1');
  return `WIFI:S:${escapedSsid};T:${encryption};P:${escapedPassword};${hidden ? 'H:true;' : ''};`;
}

/**
 * Generates QR Code as a PNG Data URL
 */
export async function generateQrPngDataUrl(options: QRCodeOptions): Promise<string> {
  const {
    text,
    size = 384,
    margin = 2,
    errorCorrectionLevel = 'M',
    darkColor = '#0f172a',
    lightColor = '#ffffff',
  } = options;

  if (!text || text.trim() === '') {
    return '';
  }

  return QRCode.toDataURL(text, {
    width: size,
    margin,
    errorCorrectionLevel,
    color: {
      dark: darkColor,
      light: lightColor,
    },
  });
}

/**
 * Generates QR Code as an SVG string
 */
export async function generateQrSvgString(options: QRCodeOptions): Promise<string> {
  const {
    text,
    size = 384,
    margin = 2,
    errorCorrectionLevel = 'M',
    darkColor = '#0f172a',
    lightColor = '#ffffff',
  } = options;

  if (!text || text.trim() === '') {
    return '';
  }

  return QRCode.toString(text, {
    type: 'svg',
    width: size,
    margin,
    errorCorrectionLevel,
    color: {
      dark: darkColor,
      light: lightColor,
    },
  });
}
