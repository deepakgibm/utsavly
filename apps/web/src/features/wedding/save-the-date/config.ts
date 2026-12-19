export function isSaveTheDateBuildFlagEnabled(): boolean {
  const val = (process.env.NEXT_PUBLIC_ENABLE_SAVE_THE_DATE || '').trim().toLowerCase();
  return val === 'true' || val === '1' || val === 'yes';
}

export const SAVE_THE_DATE_CANVAS_BASE_WIDTH = 420;

export const SAVE_THE_DATE_ORIENTATION_META = {
  portrait: { label: 'Portrait (5:7)', width: 420, height: 588, exportScale: 3 },
  square: { label: 'Square (1:1)', width: 420, height: 420, exportScale: 3 },
  story: { label: 'Story (9:16)', width: 396, height: 704, exportScale: 3 },
} as const;
