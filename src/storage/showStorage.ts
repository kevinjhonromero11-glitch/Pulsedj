import { ShowData } from '../types/soundboard';
import { createDefaultShow } from '../data/defaultBanks';

const STORAGE_KEY = 'pulsepad_dj_show_v1';

export function loadShowFromStorage(): ShowData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultShow();
    const parsed = JSON.parse(raw) as ShowData;
    if (!parsed || !Array.isArray(parsed.banks) || parsed.banks.length === 0) {
      return createDefaultShow();
    }
    return parsed;
  } catch {
    return createDefaultShow();
  }
}

export function saveShowToStorage(show: ShowData): boolean {
  try {
    const updated: ShowData = {
      ...show,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return true;
  } catch {
    return false;
  }
}

export function exportShowAsJson(show: ShowData) {
  const payload = JSON.stringify(
    {
      ...show,
      exportedAt: new Date().toISOString(),
      note: 'Local uploaded audio files stay stored in this browser IndexedDB.',
    },
    null,
    2
  );
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = (show.showName || 'pulsepad-show').toLowerCase().replace(/[^a-z0-9-_]+/g, '-');
  a.href = url;
  a.download = `${safeName}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function parseImportedShowFile(file: File): Promise<ShowData> {
  const text = await file.text();
  const parsed = JSON.parse(text) as Partial<ShowData>;
  if (!parsed || !Array.isArray(parsed.banks) || parsed.banks.length === 0) {
    throw new Error('Invalid show file format. Expected PulsePad DJ JSON with banks.');
  }
  const fallback = createDefaultShow();
  return {
    version: 1,
    showName: typeof parsed.showName === 'string' ? parsed.showName : file.name.replace(/\.json$/i, ''),
    updatedAt: new Date().toISOString(),
    settings: {
      ...fallback.settings,
      ...(parsed.settings ?? {}),
      activeBankId: parsed.banks[0].id,
    },
    banks: parsed.banks,
  };
}
