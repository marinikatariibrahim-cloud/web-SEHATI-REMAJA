import type { CounselingBooking, ScreeningResult, SecretMessage } from '../types';

const KEYS = {
  HISTORY: 'sehati_remaja_history_v2',
  BOOKINGS: 'sehati_remaja_bookings_v1',
  SECRET: 'sehati_remaja_secret_messages_v1',
  TTD_CHECKS: 'sehati_remaja_ttd_checks_v1',
  KEYWORDS: 'sehati_remaja_custom_keywords_v1',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function loadHistory(): ScreeningResult[] {
  return readJson<ScreeningResult[]>(KEYS.HISTORY, []);
}

export function saveScreeningResult(result: ScreeningResult): ScreeningResult[] {
  const existing = loadHistory();
  const updated = [result, ...existing].slice(0, 15);
  writeJson(KEYS.HISTORY, updated);
  return updated;
}

export function clearHistory(): void {
  writeJson(KEYS.HISTORY, []);
}

export function loadBookings(): CounselingBooking[] {
  return readJson<CounselingBooking[]>(KEYS.BOOKINGS, []);
}

export function saveBooking(booking: CounselingBooking): CounselingBooking[] {
  const existing = loadBookings();
  const updated = [booking, ...existing];
  writeJson(KEYS.BOOKINGS, updated);
  return updated;
}

export function toggleBookingStatus(id: string): CounselingBooking[] {
  const updated = loadBookings().map((b) =>
    b.id === id
      ? { ...b, status: (b.status === 'terjadwal' ? 'selesai' : 'terjadwal') as 'terjadwal' | 'selesai' }
      : b
  );
  writeJson(KEYS.BOOKINGS, updated);
  return updated;
}

export function loadSecretMessages(): SecretMessage[] {
  return readJson<SecretMessage[]>(KEYS.SECRET, []);
}

export function saveSecretMessage(msg: SecretMessage): SecretMessage[] {
  const existing = loadSecretMessages();
  const updated = [msg, ...existing];
  writeJson(KEYS.SECRET, updated);
  return updated;
}

export function updateSecretMessage(
  id: string,
  patch: Partial<Pick<SecretMessage, 'handled' | 'counselorReply'>>
): SecretMessage[] {
  const updated = loadSecretMessages().map((m) => (m.id === id ? { ...m, ...patch } : m));
  writeJson(KEYS.SECRET, updated);
  return updated;
}

export function loadTtdChecks(): Record<string, boolean> {
  return readJson<Record<string, boolean>>(KEYS.TTD_CHECKS, {});
}

export function saveTtdChecks(checks: Record<string, boolean>): void {
  writeJson(KEYS.TTD_CHECKS, checks);
}

export function loadCustomKeywords(): string[] {
  return readJson<string[]>(KEYS.KEYWORDS, []);
}

export function saveCustomKeywords(list: string[]): void {
  writeJson(KEYS.KEYWORDS, list);
}
