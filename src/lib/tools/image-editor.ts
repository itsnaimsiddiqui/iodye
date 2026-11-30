export type ImageFormat = 'image/jpeg' | 'image/png' | 'image/webp';

export type AspectRatioPreset = 'free' | '1:1' | '16:9' | '9:16' | '4:3' | '3:2';

export interface CropRect {
  x: number; // 0 to 100 percentage
  y: number; // 0 to 100 percentage
  width: number; // 0 to 100 percentage
  height: number; // 0 to 100 percentage
}

export interface ImageAdjustments {
  brightness: number; // -100 to 100
  contrast: number; // -100 to 100
  saturation: number; // -100 to 100
  grayscale: number; // 0 to 100
  sepia: number; // 0 to 100
  blur: number; // 0 to 20 px
}

export interface ImageTransform {
  rotation: number; // 0, 90, 180, 270 (or free degrees)
  flipH: boolean;
  flipV: boolean;
}

export interface ProcessedImageResult {
  blob: Blob;
  dataUrl: string;
  sizeBytes: number;
  width: number;
  height: number;
  format: ImageFormat;
}

export const MAX_SAFE_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB
export const MAX_ABSOLUTE_FILE_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB

export const SUPPORTED_INPUT_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/gif',
  'image/svg+xml',
  'image/bmp',
  'image/x-icon',
];

/**
 * Validates file format and size for browser memory safety
 */
export function validateImageFile(file: File): {
  valid: boolean;
  error?: string;
  warning?: string;
} {
  const isImageMime =
    file.type.startsWith('image/') ||
    /\.(jpg|jpeg|png|webp|avif|gif|svg|bmp|ico)$/i.test(file.name);

  if (!isImageMime) {
    return {
      valid: false,
      error:
        'Unsupported file format. Please upload a standard image file (JPEG, PNG, WebP, AVIF, GIF, SVG, BMP, or ICO).',
    };
  }

  if (file.size > MAX_ABSOLUTE_FILE_SIZE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `File is too large (${sizeMb} MB). To prevent browser crashes and memory limits, please select an image under 50 MB.`,
    };
  }

  if (file.size > MAX_SAFE_FILE_SIZE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: true,
      warning: `This image is large (${sizeMb} MB). Processing high-resolution images in the browser may take a few moments.`,
    };
  }

  return { valid: true };
}

/**
 * Formats bytes to human-readable size
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(i === 0 ? 0 : 1))} ${sizes[i]}`;
}

/**
 * Builds CSS filter string for canvas 2D context
 */
export function buildCanvasFilterString(adjustments: ImageAdjustments): string {
  const brightness = 1 + adjustments.brightness / 100;
  const contrast = 1 + adjustments.contrast / 100;
  const saturate = 1 + adjustments.saturation / 100;
  const grayscale = adjustments.grayscale / 100;
  const sepia = adjustments.sepia / 100;
  const blur = adjustments.blur;

  const filters: string[] = [];
  if (brightness !== 1) filters.push(`brightness(${brightness.toFixed(2)})`);
  if (contrast !== 1) filters.push(`contrast(${contrast.toFixed(2)})`);
  if (saturate !== 1) filters.push(`saturate(${saturate.toFixed(2)})`);
  if (grayscale > 0) filters.push(`grayscale(${grayscale.toFixed(2)})`);
  if (sepia > 0) filters.push(`sepia(${sepia.toFixed(2)})`);
  if (blur > 0) filters.push(`blur(${blur}px)`);

  return filters.length > 0 ? filters.join(' ') : 'none';
}

/**
 * Parses aspect ratio preset to numeric ratio (w / h)
 */
export function parseAspectRatioPreset(preset: AspectRatioPreset): number | null {
  switch (preset) {
    case '1:1':
      return 1;
    case '16:9':
      return 16 / 9;
    case '9:16':
      return 9 / 16;
    case '4:3':
      return 4 / 3;
    case '3:2':
      return 3 / 2;
    default:
      return null;
  }
}

/**
 * Renders transformed (rotated, flipped, filter-adjusted) base canvas before crop
 */
export function renderTransformedBaseCanvas(
  sourceImage: HTMLImageElement,
  transform: ImageTransform,
  adjustments: ImageAdjustments
): HTMLCanvasElement {
  const rotRad = (transform.rotation * Math.PI) / 180;
  const isPerpendicular = Math.abs(transform.rotation % 180) === 90;

  const naturalWidth = sourceImage.naturalWidth || sourceImage.width;
  const naturalHeight = sourceImage.naturalHeight || sourceImage.height;

  const transformedWidth = isPerpendicular ? naturalHeight : naturalWidth;
  const transformedHeight = isPerpendicular ? naturalWidth : naturalHeight;

  const transCanvas = document.createElement('canvas');
  transCanvas.width = transformedWidth;
  transCanvas.height = transformedHeight;
  const transCtx = transCanvas.getContext('2d');

  if (!transCtx) {
    throw new Error('Canvas 2D context not available');
  }

  // Apply filters
  transCtx.filter = buildCanvasFilterString(adjustments);

  // Position at center of transformed canvas
  transCtx.translate(transformedWidth / 2, transformedHeight / 2);

  // Rotation
  transCtx.rotate(rotRad);

  // Flips
  const scaleX = transform.flipH ? -1 : 1;
  const scaleY = transform.flipV ? -1 : 1;
  transCtx.scale(scaleX, scaleY);

  // Draw source image centered
  transCtx.drawImage(
    sourceImage,
    -naturalWidth / 2,
    -naturalHeight / 2,
    naturalWidth,
    naturalHeight
  );

  return transCanvas;
}

/**
 * Crops a subregion from a base canvas
 */
export function cropFromCanvas(
  baseCanvas: HTMLCanvasElement,
  crop: CropRect
): HTMLCanvasElement {
  const transformedWidth = baseCanvas.width;
  const transformedHeight = baseCanvas.height;

  const cropPixelX = Math.round((crop.x / 100) * transformedWidth);
  const cropPixelY = Math.round((crop.y / 100) * transformedHeight);
  const cropPixelW = Math.max(1, Math.round((crop.width / 100) * transformedWidth));
  const cropPixelH = Math.max(1, Math.round((crop.height / 100) * transformedHeight));

  const outputCanvas = document.createElement('canvas');
  outputCanvas.width = cropPixelW;
  outputCanvas.height = cropPixelH;
  const outCtx = outputCanvas.getContext('2d');

  if (!outCtx) {
    throw new Error('Output canvas 2D context not available');
  }

  outCtx.drawImage(
    baseCanvas,
    cropPixelX,
    cropPixelY,
    cropPixelW,
    cropPixelH,
    0,
    0,
    cropPixelW,
    cropPixelH
  );

  return outputCanvas;
}

/**
 * Calculates pixel rectangle from percentage crop and dimensions
 */
export function calculateCropPixels(
  crop: CropRect,
  width: number,
  height: number
): { x: number; y: number; width: number; height: number } {
  const x = Math.max(0, Math.round((crop.x / 100) * width));
  const y = Math.max(0, Math.round((crop.y / 100) * height));
  const w = Math.max(1, Math.min(width - x, Math.round((crop.width / 100) * width)));
  const h = Math.max(1, Math.min(height - y, Math.round((crop.height / 100) * height)));
  return { x, y, width: w, height: h };
}

/**
 * Calculates centered crop rectangle for an aspect ratio preset
 */
export function calculateAspectRatioCrop(
  preset: AspectRatioPreset,
  imageWidth: number,
  imageHeight: number
): CropRect {
  const ratio = parseAspectRatioPreset(preset);
  if (!ratio || imageWidth <= 0 || imageHeight <= 0) {
    return { x: 0, y: 0, width: 100, height: 100 };
  }

  const imageRatio = imageWidth / imageHeight;

  if (imageRatio > ratio) {
    // Image is wider than desired ratio: full height, centered reduced width
    const newWidthPercent = Math.min(100, Math.max(5, (ratio / imageRatio) * 100));
    return {
      x: (100 - newWidthPercent) / 2,
      y: 0,
      width: newWidthPercent,
      height: 100,
    };
  } else {
    // Image is taller than desired ratio: full width, centered reduced height
    const newHeightPercent = Math.min(100, Math.max(5, (imageRatio / ratio) * 100));
    return {
      x: 0,
      y: (100 - newHeightPercent) / 2,
      width: 100,
      height: newHeightPercent,
    };
  }
}

/**
 * Renders transformed and cropped image onto an HTMLCanvasElement
 */
export function renderProcessedCanvas(
  sourceImage: HTMLImageElement,
  transform: ImageTransform,
  crop: CropRect,
  adjustments: ImageAdjustments
): HTMLCanvasElement {
  const baseCanvas = renderTransformedBaseCanvas(sourceImage, transform, adjustments);
  return cropFromCanvas(baseCanvas, crop);
}

/**
 * Compresses canvas to blob with optional target file size optimization
 */
export async function exportCanvasToBlob(
  canvas: HTMLCanvasElement,
  format: ImageFormat,
  targetSizeBytes?: number,
  baseQuality = 0.92
): Promise<ProcessedImageResult> {
  const getBlob = (c: HTMLCanvasElement, q: number): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      c.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error('Failed to generate image Blob'));
        },
        format,
        q
      );
    });
  };

  // If no target size is requested, or format is PNG (lossless), do direct export
  if (!targetSizeBytes || targetSizeBytes <= 0 || format === 'image/png') {
    const blob = await getBlob(canvas, baseQuality);
    const dataUrl = URL.createObjectURL(blob);
    return {
      blob,
      dataUrl,
      sizeBytes: blob.size,
      width: canvas.width,
      height: canvas.height,
      format,
    };
  }

  // Target size optimization (binary search quality + downscale if necessary)
  let workingCanvas = canvas;
  let currentQuality = baseQuality;
  let bestBlob = await getBlob(workingCanvas, currentQuality);

  // If initial export is already under target size, return it
  if (bestBlob.size <= targetSizeBytes) {
    const dataUrl = URL.createObjectURL(bestBlob);
    return {
      blob: bestBlob,
      dataUrl,
      sizeBytes: bestBlob.size,
      width: workingCanvas.width,
      height: workingCanvas.height,
      format,
    };
  }

  // Binary search quality between 0.1 and 0.95
  let minQ = 0.08;
  let maxQ = 0.92;
  let attempts = 0;

  while (attempts < 6 && maxQ - minQ > 0.05) {
    attempts++;
    const testQ = (minQ + maxQ) / 2;
    const testBlob = await getBlob(workingCanvas, testQ);

    if (testBlob.size <= targetSizeBytes) {
      bestBlob = testBlob;
      currentQuality = testQ;
      minQ = testQ; // Try to get higher quality while staying under target
    } else {
      maxQ = testQ; // Reduce quality
    }
  }

  // If even at lowest quality it exceeds target size, downscale canvas dimensions
  if (bestBlob.size > targetSizeBytes) {
    let downscaleAttempts = 0;
    while (bestBlob.size > targetSizeBytes && downscaleAttempts < 5) {
      downscaleAttempts++;
      const nextW = Math.max(32, Math.round(workingCanvas.width * 0.8));
      const nextH = Math.max(32, Math.round(workingCanvas.height * 0.8));

      const scaledCanvas = document.createElement('canvas');
      scaledCanvas.width = nextW;
      scaledCanvas.height = nextH;
      const sCtx = scaledCanvas.getContext('2d');
      if (sCtx) {
        sCtx.drawImage(workingCanvas, 0, 0, nextW, nextH);
        workingCanvas = scaledCanvas;
        bestBlob = await getBlob(workingCanvas, 0.75);
      } else {
        break;
      }
    }
  }

  const dataUrl = URL.createObjectURL(bestBlob);
  return {
    blob: bestBlob,
    dataUrl,
    sizeBytes: bestBlob.size,
    width: workingCanvas.width,
    height: workingCanvas.height,
    format,
  };
}
