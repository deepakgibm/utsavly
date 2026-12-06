'use client';

export interface ImageDimensionInfo {
  width: number;
  height: number;
  isLowResolution: boolean;
}

export interface FaceFocusDetectionResult {
  focalX: number;
  focalY: number;
  autoDetectedFocal: boolean;
  detectedFaceCount: number;
  method: 'native-face-detector' | 'local-portrait-heuristic' | 'default-portrait-safe';
}

export async function readImageDimensions(source: File | string): Promise<ImageDimensionInfo> {
  if (typeof window === 'undefined') {
    return { width: 1200, height: 800, isLowResolution: false };
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    let objectUrl: string | null = null;
    if (typeof source !== 'string') {
      objectUrl = URL.createObjectURL(source);
    } else {
      img.crossOrigin = 'anonymous';
    }

    img.onload = () => {
      const width = img.naturalWidth || 0;
      const height = img.naturalHeight || 0;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      resolve({
        width,
        height,
        isLowResolution: width < 600 || height < 450,
      });
    };

    img.onerror = () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read image dimensions. Please choose a valid JPG, PNG, or WebP photo.'));
    };

    img.src = typeof source === 'string' ? source : objectUrl!;
  });
}

function isSkinToneRgb(r: number, g: number, b: number): boolean {
  // Normalized YCbCr chrominance bounds covering diverse South Asian and global skin tones
  const y = 0.299 * r + 0.587 * g + 0.114 * b;
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  return y > 45 && y < 235 && cb >= 77 && cb <= 128 && cr >= 133 && cr <= 176 && r > b;
}

/**
 * Detects prominent face/portrait focal coordinates locally in the browser.
 * Never transmits image data to external third-party AI APIs.
 */
export async function detectLocalFaceFocus(
  source: File | string,
): Promise<FaceFocusDetectionResult> {
  if (typeof window === 'undefined') {
    return {
      focalX: 50,
      focalY: 25,
      autoDetectedFocal: false,
      detectedFaceCount: 0,
      method: 'default-portrait-safe',
    };
  }

  let objectUrl: string | null = null;
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      if (typeof source !== 'string') {
        objectUrl = URL.createObjectURL(source);
        el.src = objectUrl;
      } else {
        el.crossOrigin = 'anonymous';
        el.src = source;
      }
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image load failed'));
    });

    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    if (!w || !h) {
      return {
        focalX: 50,
        focalY: 25,
        autoDetectedFocal: false,
        detectedFaceCount: 0,
        method: 'default-portrait-safe',
      };
    }

    // 1. Progressive enhancement: native browser FaceDetector API (Chromium on supported OS)
    const GlobalFaceDetector = (
      window as unknown as {
        FaceDetector?: new (opts?: { fastMode?: boolean; maxDetectedFaces?: number }) => {
          detect: (image: HTMLImageElement) => Promise<
            Array<{ boundingBox: { x: number; y: number; width: number; height: number } }>
          >;
        };
      }
    ).FaceDetector;

    if (GlobalFaceDetector) {
      try {
        const detector = new GlobalFaceDetector({ fastMode: true, maxDetectedFaces: 6 });
        const faces = await detector.detect(img);
        if (faces && faces.length > 0) {
          let sumX = 0;
          let sumY = 0;
          let sumWeight = 0;
          for (const f of faces) {
            const box = f.boundingBox;
            const area = Math.max(1, box.width * box.height);
            const cx = box.x + box.width * 0.5;
            // Bias slightly above center of bounding box so hair & eyes remain inside frame
            const cy = box.y + box.height * 0.4;
            sumX += cx * area;
            sumY += cy * area;
            sumWeight += area;
          }
          return {
            focalX: Math.round(Math.min(90, Math.max(10, (sumX / sumWeight / w) * 100))),
            focalY: Math.round(Math.min(85, Math.max(8, (sumY / sumWeight / h) * 100))),
            autoDetectedFocal: true,
            detectedFaceCount: faces.length,
            method: 'native-face-detector',
          };
        }
      } catch {
        // Fall through cleanly to local canvas portrait analyzer
      }
    }

    // 2. Local offscreen canvas portrait subject / skin-cluster heuristic
    const sampleW = 96;
    const sampleH = Math.max(48, Math.min(128, Math.round((h / w) * sampleW)));
    const canvas = document.createElement('canvas');
    canvas.width = sampleW;
    canvas.height = sampleH;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (ctx) {
      ctx.drawImage(img, 0, 0, sampleW, sampleH);
      const { data } = ctx.getImageData(0, 0, sampleW, sampleH);

      // Focus portrait search in upper-to-mid 78% of frame, excluding outer 6% margins
      const minX = Math.floor(sampleW * 0.06);
      const maxX = Math.ceil(sampleW * 0.94);
      const minY = Math.floor(sampleH * 0.04);
      const maxY = Math.ceil(sampleH * 0.78);

      let weightedX = 0;
      let weightedY = 0;
      let weightTotal = 0;

      for (let py = minY; py < maxY; py++) {
        // Slightly prioritize upper-half pixels where faces typically sit
        const verticalBias = 1.25 - (py / sampleH) * 0.6;
        for (let px = minX; px < maxX; px++) {
          const idx = (py * sampleW + px) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          if (isSkinToneRgb(r, g, b)) {
            weightedX += px * verticalBias;
            weightedY += py * verticalBias;
            weightTotal += verticalBias;
          }
        }
      }

      const roiPixels = (maxX - minX) * (maxY - minY);
      const density = weightTotal / Math.max(1, roiPixels);
      if (density >= 0.015 && density <= 0.55) {
        const focalX = Math.round(Math.min(85, Math.max(15, (weightedX / weightTotal / sampleW) * 100)));
        const focalY = Math.round(Math.min(70, Math.max(10, (weightedY / weightTotal / sampleH) * 100)));
        return {
          focalX,
          focalY,
          autoDetectedFocal: true,
          detectedFaceCount: 1,
          method: 'local-portrait-heuristic',
        };
      }
    }
  } catch {
    // CORS-tainted external image or unsupported canvas decode -> fall back safely
  } finally {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }

  return {
    focalX: 50,
    focalY: 25,
    autoDetectedFocal: false,
    detectedFaceCount: 0,
    method: 'default-portrait-safe',
  };
}
