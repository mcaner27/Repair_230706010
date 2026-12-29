import type { User } from '@/types/api';

const STORAGE_KEY = 'tsrts_active_user';

let currentUser: User | null = loadStoredUser();

function loadStoredUser(): User | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<User>;
    if (
      typeof parsed.id === 'number' &&
      typeof parsed.fullName === 'string' &&
      (parsed.role === 'CUSTOMER' ||
        parsed.role === 'SERVICE_EMPLOYEE' ||
        parsed.role === 'TECHNICIAN')
    ) {
      return { id: parsed.id, fullName: parsed.fullName, role: parsed.role };
    }
    return null;
  } catch {
    return null;
  }
}

export function getSessionUser(): User | null {
  return currentUser;
}

export function setSessionUser(user: User | null): void {
  currentUser = user;
  try {
    if (typeof window === 'undefined') return;
    if (user) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors (private browsing, quota, etc.)
  }
}
