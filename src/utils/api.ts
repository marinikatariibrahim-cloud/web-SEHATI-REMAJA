import type {
  AdminDashboardData,
  CounselingBooking,
  EmailDeliveryRecord,
  EmailRecipient,
  ScreeningResult,
  SecretMessage,
  SecretMessageReceipt,
} from '../types';

async function parseJson<T>(resp: Response): Promise<T> {
  const data = (await resp.json().catch(() => ({}))) as T & { error?: string };
  if (!resp.ok) {
    throw new Error(data.error || 'Terjadi kendala saat menghubungi server.');
  }
  return data;
}

export async function recordScreeningStat(result: ScreeningResult): Promise<void> {
  try {
    await fetch('/api/screenings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: result.type,
        gender: result.gender,
        zone: result.zone,
        sdqShortCategory: result.sdqDetail?.shortCategory,
      }),
    });
  } catch {
    // Non-blocking stat record
  }
}

export async function submitBooking(payload: {
  nickname: string;
  grade: string;
  phoneNumber: string;
  counselorType: 'guru_bk' | 'pik_r';
  topic: string;
  preferredDay: string;
  preferredSlot: string;
  contactNote: string;
  zoneSummary?: string;
  zone?: 'hijau' | 'kuning' | 'merah';
}): Promise<{ booking: CounselingBooking; emailStatus: EmailDeliveryRecord['status'] }> {
  const resp = await fetch('/api/bookings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJson(resp);
}

export async function submitSecretMessage(payload: {
  alias: string;
  topic: string;
  content: string;
  zoneSummary?: string;
  zone?: 'hijau' | 'kuning' | 'merah';
}): Promise<{ receipt: SecretMessageReceipt; emailStatus: EmailDeliveryRecord['status'] }> {
  const resp = await fetch('/api/secret-messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJson(resp);
}

export async function fetchAdminStatus(): Promise<{
  mode: 'env' | 'claimed' | 'needs_setup';
  configured: boolean;
}> {
  const resp = await fetch('/api/admin/status');
  return parseJson(resp);
}

export async function setupAdminPasscode(passcode: string): Promise<{ token: string }> {
  const resp = await fetch('/api/admin/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  return parseJson(resp);
}

export async function loginAdmin(passcode: string): Promise<{ token: string }> {
  const resp = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  return parseJson(resp);
}

function authHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

export async function fetchAdminDashboard(token: string): Promise<AdminDashboardData> {
  const resp = await fetch('/api/admin/dashboard', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJson(resp);
}

export async function updateAdminBookingStatus(
  token: string,
  id: string,
  status: 'terjadwal' | 'selesai'
): Promise<{ booking: CounselingBooking }> {
  const resp = await fetch(`/api/admin/bookings/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify({ status }),
  });
  return parseJson(resp);
}

export async function updateAdminMessage(
  token: string,
  id: string,
  patch: { handled?: boolean; counselorReply?: string }
): Promise<{ message: SecretMessage }> {
  const resp = await fetch(`/api/admin/messages/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify(patch),
  });
  return parseJson(resp);
}

export async function addAdminRecipient(
  token: string,
  email: string,
  label: string
): Promise<{ recipient: EmailRecipient }> {
  const resp = await fetch('/api/admin/recipients', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ email, label }),
  });
  return parseJson(resp);
}

export async function toggleAdminRecipient(
  token: string,
  id: string,
  active: boolean
): Promise<{ recipient: EmailRecipient }> {
  const resp = await fetch(`/api/admin/recipients/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify({ active }),
  });
  return parseJson(resp);
}

export async function deleteAdminRecipient(token: string, id: string): Promise<{ ok: boolean }> {
  const resp = await fetch(`/api/admin/recipients/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJson(resp);
}

export async function sendAdminTestEmail(
  token: string
): Promise<{ delivery: EmailDeliveryRecord }> {
  const resp = await fetch('/api/admin/test-email', {
    method: 'POST',
    headers: authHeaders(token),
  });
  return parseJson(resp);
}
