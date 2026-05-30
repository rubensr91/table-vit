const PAGE_SIZE_STORAGE_KEY = 'shared-table.pagesize.max-visible-rows';

export interface SharedTablePageSizeSnapshot {
  pageSize: number;
  resolutionKey: string | null;
}

function getLocalStorageApi(): Storage | null {
  const candidate = globalThis.localStorage as Partial<Storage> | undefined;

  if (!candidate || typeof candidate.getItem !== 'function' || typeof candidate.setItem !== 'function') {
    return null;
  }

  return candidate as Storage;
}

export function buildSharedTablePageSizeStorageKey(_tableKey: string): string {
  return PAGE_SIZE_STORAGE_KEY;
}

export function readSharedTablePageSize(storageKey: string | null): SharedTablePageSizeSnapshot | null {
  if (!storageKey) {
    return null;
  }

  const storageApi = getLocalStorageApi();
  if (!storageApi) {
    return null;
  }

  try {
    const rawValue = storageApi.getItem(storageKey);
    if (!rawValue) {
      return null;
    }

    if (rawValue.trim().startsWith('{')) {
      const parsedValue = JSON.parse(rawValue) as Partial<SharedTablePageSizeSnapshot>;
      if (typeof parsedValue.pageSize === 'number' && Number.isFinite(parsedValue.pageSize) && parsedValue.pageSize > 0) {
        return {
          pageSize: Math.max(1, parsedValue.pageSize),
          resolutionKey: typeof parsedValue.resolutionKey === 'string' ? parsedValue.resolutionKey : null
        };
      }
    }

    const parsedValue = Number.parseInt(rawValue, 10);
    return Number.isFinite(parsedValue) && parsedValue > 0 ? { pageSize: parsedValue, resolutionKey: null } : null;
  } catch {
    return null;
  }
}

export function resolveSharedTableInitialPageSize(storageKey: string | null, fallbackPageSize: number): number {
  const snapshot = readSharedTablePageSize(storageKey);
  const currentResolutionKey = getResolutionKey();

  if (snapshot && isCompatibleResolution(snapshot.resolutionKey, currentResolutionKey)) {
    return snapshot.pageSize;
  }

  return Math.max(1, fallbackPageSize);
}

export function writeSharedTablePageSize(storageKey: string | null, snapshot: SharedTablePageSizeSnapshot): void {
  if (!storageKey) {
    return;
  }

  const storageApi = getLocalStorageApi();
  if (!storageApi) {
    return;
  }

  try {
    storageApi.setItem(storageKey, JSON.stringify({
      pageSize: Math.max(1, snapshot.pageSize),
      resolutionKey: snapshot.resolutionKey
    }));
  } catch {
    return;
  }
}

function getResolutionKey(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  return window.innerWidth + 'x' + window.innerHeight;
}

function isCompatibleResolution(storedResolutionKey: string | null, currentResolutionKey: string | null): boolean {
  return storedResolutionKey === null || storedResolutionKey === currentResolutionKey;
}
