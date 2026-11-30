export const STORAGE_KEYS = {
  PRODUCTS: 'nbs_products_v1',
  CATEGORIES: 'nbs_categories_v1',
  ORDERS: 'nbs_orders_v1',
  CART: 'nbs_cart_v1',
  CUSTOMER_SESSION: 'nbs_customer_session_v1',
  ADMIN_SESSION: 'nbs_admin_session_v1',
  USERS: 'nbs_users_v1',
  LAST_VIEW: 'nbs_last_view_v1',
} as const;

export function safeReadStorage<T>(
  key: string,
  fallback: T,
  validator?: (value: unknown) => value is T
): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (validator && !validator(parsed)) {
      return fallback;
    }
    return parsed as T;
  } catch {
    return fallback;
  }
}

export function safeReadInitialCollection<T>(
  key: string,
  createInitial: () => T[],
  itemValidator?: (item: unknown) => item is T
): T[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) {
      return createInitial();
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return createInitial();
    }
    if (itemValidator) {
      return parsed.filter(itemValidator);
    }
    return parsed as T[];
  } catch {
    return createInitial();
  }
}

export function safeWriteStorage<T>(key: string, value: T): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function safeRemoveStorage(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage removal errors
  }
}

export function clearAllNbsStorage(): void {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith('nbs_')) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      window.localStorage.removeItem(k);
    }
  } catch {
    // Fallback explicit removal
    Object.values(STORAGE_KEYS).forEach((k) => safeRemoveStorage(k));
  }
}
