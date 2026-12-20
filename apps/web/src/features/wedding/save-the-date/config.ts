import { resolveSaveTheDateDimensions, type SaveTheDateOrientation } from '@utsavly/shared';

export function isSaveTheDateBuildFlagEnabled(): boolean {
  const val = (process.env.NEXT_PUBLIC_ENABLE_SAVE_THE_DATE || '').trim().toLowerCase();
  return val === 'true' || val === '1' || val === 'yes';
}

export const SAVE_THE_DATE_CANVAS_BASE_WIDTH = 420;

export const SAVE_THE_DATE_ORIENTATION_META: Record<
  SaveTheDateOrientation,
  {
    label: string;
    dimensionsLabel: string;
    width: number;
    height: number;
    exportWidth: number;
    exportHeight: number;
    exportScale: number;
  }
> = {
  portrait: {
    label: 'Classic Portrait (5:7)',
    dimensionsLabel: '1080 × 1512 px',
    width: 420,
    height: 588,
    exportWidth: 1080,
    exportHeight: 1512,
    exportScale: 3,
  },
  story: {
    label: 'Portrait Full / Story (9:16)',
    dimensionsLabel: '1080 × 1920 px',
    width: 396,
    height: 704,
    exportWidth: 1080,
    exportHeight: 1920,
    exportScale: 3,
  },
  'social-portrait': {
    label: 'Portrait Social Post (4:5)',
    dimensionsLabel: '1080 × 1350 px',
    width: 420,
    height: 525,
    exportWidth: 1080,
    exportHeight: 1350,
    exportScale: 3,
  },
  square: {
    label: 'Square Post (1:1)',
    dimensionsLabel: '1080 × 1080 px',
    width: 420,
    height: 420,
    exportWidth: 1080,
    exportHeight: 1080,
    exportScale: 3,
  },
  landscape: {
    label: 'Landscape Widescreen (16:9)',
    dimensionsLabel: '1920 × 1080 px',
    width: 640,
    height: 360,
    exportWidth: 1920,
    exportHeight: 1080,
    exportScale: 3,
  },
  custom: {
    label: 'Custom Dimensions',
    dimensionsLabel: 'Custom px',
    width: 420,
    height: 525,
    exportWidth: 1080,
    exportHeight: 1350,
    exportScale: 3,
  },
};

export { resolveSaveTheDateDimensions };
