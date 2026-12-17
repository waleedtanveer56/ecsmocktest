import { ENGI_PROMO_SESSION_KEY } from '../config/socialAndPromo';

export interface SessionStorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

function getSafeSessionStorage(storage?: SessionStorageLike | null): SessionStorageLike | null {
  if (storage !== undefined) return storage;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      return window.sessionStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function isPromoDismissedForSession(storage?: SessionStorageLike | null): boolean {
  const store = getSafeSessionStorage(storage);
  if (!store) return false;
  try {
    return store.getItem(ENGI_PROMO_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export function markPromoDismissedForSession(storage?: SessionStorageLike | null): void {
  const store = getSafeSessionStorage(storage);
  if (!store) return;
  try {
    store.setItem(ENGI_PROMO_SESSION_KEY, '1');
  } catch {
    // Graceful no-op when sessionStorage is unavailable or blocked
  }
}

export function shouldScheduleEngiPromoPopup(params: {
  pathname: string;
  hasInProgressExam: boolean;
  inMemoryDismissed: boolean;
  storage?: SessionStorageLike | null;
}): boolean {
  const cleanPath = params.pathname.split('#')[0] || '/';
  if (cleanPath !== '/') return false;
  if (params.hasInProgressExam) return false;
  if (params.inMemoryDismissed) return false;
  if (isPromoDismissedForSession(params.storage)) return false;
  return true;
}
