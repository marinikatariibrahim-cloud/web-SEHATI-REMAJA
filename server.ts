import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';

type Gender = 'perempuan' | 'laki-laki';
type TriageZone = 'hijau' | 'kuning' | 'merah';
type RiskLevel = 'aman' | 'perlu_pantau' | 'kritis';

interface EmailDeliveryRecord {
  status: 'terkirim' | 'tersimpan_belum_terkirim' | 'tanpa_email' | 'gagal';
  recipientCount: number;
  provider: 'resend' | 'formspree' | 'none';
  note: string;
  attemptedAt: string;
}

interface EmailRecipient {
  id: string;
  email: string;
  label: string;
  active: boolean;
  createdAt: string;
}

interface ScreeningStatRecord {
  id: string;
  type: 'cepat' | 'lengkap';
  gender: Gender;
  zone: TriageZone;
  sdqShortCategory?: 'Normal' | 'Borderline' | 'Abnormal';
  createdAt: string;
}

interface StoredBooking {
  id: string;
  ticketCode: string;
  createdAt: string;
  nickname: string;
  grade: string;
  phoneNumber: string;
  counselorType: 'guru_bk' | 'pik_r';
  topic: string;
  preferredDay: string;
  preferredSlot: string;
  contactNote: string;
  zoneSummary?: string;
  zone?: TriageZone;
  status: 'terjadwal' | 'selesai';
  emailDelivery: EmailDeliveryRecord;
}

interface StoredSecretMessage {
  id: string;
  ticketCode: string;
  alias: string;
  createdAt: string;
  topic: string;
  content: string;
  zoneSummary?: string;
  zone?: TriageZone;
  riskLevel: RiskLevel;
  matchedKeywords: string[];
  handled: boolean;
  counselorReply?: string;
  emailDelivery: EmailDeliveryRecord;
}

interface StoreData {
  adminCred: { salt: string; hash: string } | null;
  emailRecipients: EmailRecipient[];
  screenings: ScreeningStatRecord[];
  bookings: StoredBooking[];
  secretMessages: StoredSecretMessage[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid store path configuration');
}

const SESSION_SECRET = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

const CRITICAL_KEYWORDS = [
  'menyakiti diri',
  'melukai diri',
  'self harm',
  'self-harm',
  'bunuh diri',
  'ingin mati',
  'pengen mati',
  'mau mati',
  'akhiri hidup',
  'mengakhiri hidup',
  'silet',
  'sayat',
  'overdosis',
  'tidak mau hidup',
  'gak mau hidup',
  'lelah hidup',
  'suicide',
];

const WATCH_KEYWORDS = [
  'putus asa',
  'dibully',
  'di-bully',
  'perundungan',
  'bully',
  'dilecehkan',
  'dipukul',
  'kekerasan',
  'takut pulang',
  'sendirian',
  'kesepian',
  'depresi',
  'panik terus',
  'menangis setiap hari',
  'pingsan',
  'overthinking parah',
];

function createEmptyStore(): StoreData {
  return {
    adminCred: null,
    emailRecipients: [],
    screenings: [],
    bookings: [],
    secretMessages: [],
  };
}

function readStore(): StoreData {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      return createEmptyStore();
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      adminCred: parsed.adminCred ?? null,
      emailRecipients: Array.isArray(parsed.emailRecipients) ? parsed.emailRecipients : [],
      screenings: Array.isArray(parsed.screenings) ? parsed.screenings : [],
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      secretMessages: Array.isArray(parsed.secretMessages) ? parsed.secretMessages : [],
    };
  } catch {
    return createEmptyStore();
  }
}

function writeStore(data: StoreData): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tempPath = path.resolve(DATA_DIR, `store.${process.pid}.tmp`);
  if (!tempPath.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp store path');
  }
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempPath, STORE_PATH);
}

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE ?? '').trim();
}

function scryptHash(secret: string, saltHex: string): Promise<string> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(secret, Buffer.from(saltHex, 'hex'), 64, (err, derived) => {
      if (err) reject(err);
      else resolve(derived.toString('hex'));
    });
  });
}

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function safeEqualText(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function signAdminToken(): string {
  const payload = Buffer.from(
    JSON.stringify({ role: 'owner', exp: Date.now() + SESSION_TTL_MS }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return decoded.role === 'owner' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Akses ditolak. Silakan masuk sebagai Pemilik Web.' });
    return;
  }
  const token = auth.slice(7).trim();
  if (!verifyAdminToken(token)) {
    res.status(401).json({ error: 'Sesi berakhir. Silakan masuk kembali.' });
    return;
  }
  next();
}

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function cleanMultiline(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 160;
}

function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/[^\d+]/g, '');
  return /^(\+62|62|0)\d{8,13}$/.test(digits);
}

function moderateTextServer(text: string): { riskLevel: RiskLevel; matchedKeywords: string[] } {
  const normalized = text.toLowerCase();
  const criticalHits = CRITICAL_KEYWORDS.filter((kw) => normalized.includes(kw));
  if (criticalHits.length > 0) {
    return { riskLevel: 'kritis', matchedKeywords: Array.from(new Set(criticalHits)) };
  }
  const watchHits = WATCH_KEYWORDS.filter((kw) => normalized.includes(kw));
  if (watchHits.length > 0) {
    return { riskLevel: 'perlu_pantau', matchedKeywords: Array.from(new Set(watchHits)) };
  }
  return { riskLevel: 'aman', matchedKeywords: [] };
}

function getSafeFormspreeUrl(): string | null {
  const raw = (process.env.FORMSPREE_ENDPOINT ?? '').trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'formspree.io' || parsed.hostname.endsWith('.formspree.io'))
    ) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function getEmailProviderInfo(): {
  provider: 'resend' | 'formspree' | 'none';
  configured: boolean;
  label: string;
} {
  if ((process.env.RESEND_API_KEY ?? '').trim()) {
    return { provider: 'resend', configured: true, label: 'Resend API aktif' };
  }
  if (getSafeFormspreeUrl()) {
    return { provider: 'formspree', configured: true, label: 'Formspree aktif' };
  }
  return {
    provider: 'none',
    configured: false,
    label: 'Menunggu konfigurasi RESEND_API_KEY atau FORMSPREE_ENDPOINT',
  };
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

async function forwardToRecipients(
  recipients: EmailRecipient[],
  subject: string,
  textBody: string
): Promise<EmailDeliveryRecord> {
  const activeEmails = recipients.filter((r) => r.active).map((r) => r.email);
  const attemptedAt = new Date().toISOString();

  if (activeEmails.length === 0) {
    return {
      status: 'tanpa_email',
      recipientCount: 0,
      provider: getEmailProviderInfo().provider,
      note: 'Tersimpan di kotak masuk. Belum ada email penerima aktif di pengaturan Admin.',
      attemptedAt,
    };
  }

  const resendKey = (process.env.RESEND_API_KEY ?? '').trim();
  if (resendKey) {
    try {
      const fromAddr = (process.env.EMAIL_FROM ?? '').trim() || 'Sehati Remaja <onboarding@resend.dev>';
      const htmlBody = `<div style="font-family:'Plus Jakarta Sans',Arial,sans-serif;line-height:1.6;color:#1c2a25;white-space:pre-line">${escapeHtml(textBody)}</div>`;
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddr,
          to: activeEmails,
          subject,
          text: textBody,
          html: htmlBody,
        }),
      });
      if (!resp.ok) {
        return {
          status: 'gagal',
          recipientCount: activeEmails.length,
          provider: 'resend',
          note: `Pengiriman via Resend gagal (status ${resp.status}). Pesan tetap aman di kotak masuk Admin.`,
          attemptedAt,
        };
      }
      return {
        status: 'terkirim',
        recipientCount: activeEmails.length,
        provider: 'resend',
        note: `Terkirim ke ${activeEmails.length} email aktif via Resend.`,
        attemptedAt,
      };
    } catch {
      return {
        status: 'gagal',
        recipientCount: activeEmails.length,
        provider: 'resend',
        note: 'Gagal menghubungi layanan Resend. Pesan tetap aman di kotak masuk Admin.',
        attemptedAt,
      };
    }
  }

  const formspreeUrl = getSafeFormspreeUrl();
  if (formspreeUrl) {
    try {
      const resp = await fetch(formspreeUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          _subject: subject,
          recipients: activeEmails.join(', '),
          message: textBody,
        }),
      });
      if (!resp.ok) {
        return {
          status: 'gagal',
          recipientCount: activeEmails.length,
          provider: 'formspree',
          note: `Pengiriman via Formspree gagal (status ${resp.status}). Pesan tetap aman di kotak masuk Admin.`,
          attemptedAt,
        };
      }
      return {
        status: 'terkirim',
        recipientCount: activeEmails.length,
        provider: 'formspree',
        note: `Diteruskan ke Formspree untuk ${activeEmails.length} email terdaftar.`,
        attemptedAt,
      };
    } catch {
      return {
        status: 'gagal',
        recipientCount: activeEmails.length,
        provider: 'formspree',
        note: 'Gagal menghubungi Formspree. Pesan tetap aman di kotak masuk Admin.',
        attemptedAt,
      };
    }
  }

  return {
    status: 'tersimpan_belum_terkirim',
    recipientCount: activeEmails.length,
    provider: 'none',
    note: `Siap dikirim ke ${activeEmails.length} email aktif. Hubungkan RESEND_API_KEY atau FORMSPREE_ENDPOINT di Secrets untuk pengiriman otomatis.`,
    attemptedAt,
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  // Public: Record anonymized screening completion for owner analytics
  app.post('/api/screenings', (req: Request, res: Response) => {
    const type = req.body?.type;
    const gender = req.body?.gender;
    const zone = req.body?.zone;
    const sdqShortCategory = req.body?.sdqShortCategory;

    if (
      (type !== 'cepat' && type !== 'lengkap') ||
      (gender !== 'perempuan' && gender !== 'laki-laki') ||
      (zone !== 'hijau' && zone !== 'kuning' && zone !== 'merah')
    ) {
      res.status(400).json({ error: 'Data ringkasan skrining tidak valid.' });
      return;
    }

    const record: ScreeningStatRecord = {
      id: `scr-${Date.now()}-${crypto.randomInt(100, 999)}`,
      type,
      gender,
      zone,
      sdqShortCategory:
        sdqShortCategory === 'Normal' ||
        sdqShortCategory === 'Borderline' ||
        sdqShortCategory === 'Abnormal'
          ? sdqShortCategory
          : undefined,
      createdAt: new Date().toISOString(),
    };

    const store = readStore();
    store.screenings = [record, ...store.screenings].slice(0, 2000);
    writeStore(store);

    res.status(201).json({ ok: true, id: record.id });
  });

  // Public: Submit Open-Track consultation booking (with REQUIRED phone/WA)
  app.post('/api/bookings', async (req: Request, res: Response) => {
    const nickname = cleanString(req.body?.nickname, 60);
    const grade = cleanString(req.body?.grade, 40);
    const phoneNumber = cleanString(req.body?.phoneNumber, 24);
    const counselorType = req.body?.counselorType;
    const topic = cleanString(req.body?.topic, 120);
    const preferredDay = cleanString(req.body?.preferredDay, 20);
    const preferredSlot = cleanString(req.body?.preferredSlot, 40);
    const contactNote = cleanMultiline(req.body?.contactNote, 500);
    const zoneSummary = cleanString(req.body?.zoneSummary, 160);
    const zone =
      req.body?.zone === 'hijau' || req.body?.zone === 'kuning' || req.body?.zone === 'merah'
        ? (req.body.zone as TriageZone)
        : undefined;

    if (
      !nickname ||
      !grade ||
      !phoneNumber ||
      !isValidPhone(phoneNumber) ||
      (counselorType !== 'guru_bk' && counselorType !== 'pik_r') ||
      !topic ||
      !preferredDay ||
      !preferredSlot
    ) {
      res.status(400).json({
        error: 'Mohon lengkapi semua kolom wajib termasuk nomor WhatsApp/telepon yang valid.',
      });
      return;
    }

    const store = readStore();
    const ticketCode = `TK-${crypto.randomInt(1000, 9999)}`;
    const subject = `[Sehati Remaja] Tiket Konsultasi ${ticketCode} — ${nickname}`;
    const body = [
      `Tiket Konsultasi Baru (${ticketCode})`,
      `Nama/Inisial: ${nickname}`,
      `Kelas: ${grade}`,
      `No. Telepon / WhatsApp: ${phoneNumber}`,
      `Konselor: ${counselorType === 'guru_bk' ? 'Guru BK Sekolah' : 'Konselor Sebaya (PIK-R)'}`,
      `Topik: ${topic}`,
      `Jadwal Pilihan: ${preferredDay}, ${preferredSlot}`,
      zoneSummary ? `Ringkasan Zona Skrining: ${zoneSummary}` : 'Ringkasan Zona Skrining: Belum mengisi skrining',
      contactNote ? `Catatan Tambahan: ${contactNote}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const emailDelivery = await forwardToRecipients(store.emailRecipients, subject, body);

    const booking: StoredBooking = {
      id: `bk-${Date.now()}-${crypto.randomInt(100, 999)}`,
      ticketCode,
      createdAt: new Date().toISOString(),
      nickname,
      grade,
      phoneNumber,
      counselorType,
      topic,
      preferredDay,
      preferredSlot,
      contactNote,
      zoneSummary: zoneSummary || undefined,
      zone,
      status: 'terjadwal',
      emailDelivery,
    };

    store.bookings = [booking, ...store.bookings].slice(0, 1000);
    writeStore(store);

    // Return ticket confirmation without exposing recipient emails
    res.status(201).json({
      booking: {
        id: booking.id,
        ticketCode: booking.ticketCode,
        createdAt: booking.createdAt,
        nickname: booking.nickname,
        grade: booking.grade,
        phoneNumber: booking.phoneNumber,
        counselorType: booking.counselorType,
        topic: booking.topic,
        preferredDay: booking.preferredDay,
        preferredSlot: booking.preferredSlot,
        contactNote: booking.contactNote,
        zoneSummary: booking.zoneSummary,
        zone: booking.zone,
        status: booking.status,
      },
      emailStatus: booking.emailDelivery.status,
    });
  });

  // Public: Submit Anonymous Secret Message (no name/phone required, auto ticket ID)
  app.post('/api/secret-messages', async (req: Request, res: Response) => {
    const alias = cleanString(req.body?.alias, 50) || `Teman-${crypto.randomInt(100, 999)}`;
    const topic = cleanString(req.body?.topic, 120);
    const content = cleanMultiline(req.body?.content, 3000);
    const zoneSummary = cleanString(req.body?.zoneSummary, 160);
    const zone =
      req.body?.zone === 'hijau' || req.body?.zone === 'kuning' || req.body?.zone === 'merah'
        ? (req.body.zone as TriageZone)
        : undefined;

    if (!topic || content.length < 5) {
      res.status(400).json({ error: 'Pilih topik dan tuliskan ceritamu minimal 5 karakter.' });
      return;
    }

    const store = readStore();
    const ticketCode = `SC-${crypto.randomInt(1000, 9999)}`;
    const mod = moderateTextServer(content);

    const priorityPrefix = mod.riskLevel === 'kritis' ? '[PRIORITAS TINGGI] ' : '';
    const subject = `${priorityPrefix}[Sehati Remaja] Pesan Anonim ${ticketCode}`;
    const body = [
      `Pesan Anonim Baru (${ticketCode})`,
      `Nama Samaran: ${alias}`,
      `Topik: ${topic}`,
      `Tingkat Perhatian: ${
        mod.riskLevel === 'kritis'
          ? 'Prioritas Tinggi'
          : mod.riskLevel === 'perlu_pantau'
            ? 'Perlu Dipantau'
            : 'Normal'
      }`,
      mod.matchedKeywords.length > 0 ? `Kata Kunci Terdeteksi: ${mod.matchedKeywords.join(', ')}` : '',
      zoneSummary ? `Ringkasan Zona Skrining: ${zoneSummary}` : 'Ringkasan Zona Skrining: Tidak dilampirkan',
      '',
      'Isi Pesan:',
      content,
    ]
      .filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''))
      .join('\n');

    const emailDelivery = await forwardToRecipients(store.emailRecipients, subject, body);

    const message: StoredSecretMessage = {
      id: `sc-${Date.now()}-${crypto.randomInt(100, 999)}`,
      ticketCode,
      alias,
      createdAt: new Date().toISOString(),
      topic,
      content,
      zoneSummary: zoneSummary || undefined,
      zone,
      riskLevel: mod.riskLevel,
      matchedKeywords: mod.matchedKeywords,
      handled: false,
      emailDelivery,
    };

    store.secretMessages = [message, ...store.secretMessages].slice(0, 1000);
    writeStore(store);

    // Return receipt without exposing recipient email list
    res.status(201).json({
      receipt: {
        id: message.id,
        ticketCode: message.ticketCode,
        alias: message.alias,
        topic: message.topic,
        createdAt: message.createdAt,
        riskLevel: message.riskLevel,
      },
      emailStatus: message.emailDelivery.status,
    });
  });

  // Admin auth status
  app.get('/api/admin/status', (_req: Request, res: Response) => {
    const envPass = getEnvPasscode();
    const store = readStore();
    if (envPass) {
      res.json({ mode: 'env', configured: true });
      return;
    }
    if (store.adminCred) {
      res.json({ mode: 'claimed', configured: true });
      return;
    }
    res.json({ mode: 'needs_setup', configured: false });
  });

  // One-time admin password setup when ADMIN_PASSCODE env is empty & unclaimed
  app.post('/api/admin/setup', async (req: Request, res: Response) => {
    if (getEnvPasscode()) {
      res.status(409).json({
        error: 'Passcode admin sudah dikunci melalui pengaturan server (ADMIN_PASSCODE).',
      });
      return;
    }
    const store = readStore();
    if (store.adminCred) {
      res.status(409).json({ error: 'Kata sandi Pemilik Web sudah pernah dibuat.' });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 4 || passcode.length > 64) {
      res.status(400).json({ error: 'Gunakan PIN atau kata sandi minimal 4 karakter.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = await scryptHash(passcode, salt);
    store.adminCred = { salt, hash };
    writeStore(store);

    const token = signAdminToken();
    res.status(201).json({ token });
  });

  // Admin login
  app.post('/api/admin/login', async (req: Request, res: Response) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!passcode) {
      res.status(400).json({ error: 'Masukkan PIN atau kata sandi Pemilik Web.' });
      return;
    }

    const envPass = getEnvPasscode();
    if (envPass) {
      if (!safeEqualText(passcode, envPass)) {
        res.status(401).json({ error: 'PIN atau kata sandi tidak sesuai.' });
        return;
      }
      res.json({ token: signAdminToken() });
      return;
    }

    const store = readStore();
    if (!store.adminCred) {
      res.status(400).json({ error: 'Belum ada kata sandi Pemilik Web. Silakan buat terlebih dahulu.' });
      return;
    }

    const derived = await scryptHash(passcode, store.adminCred.salt);
    if (!safeEqualHex(derived, store.adminCred.hash)) {
      res.status(401).json({ error: 'PIN atau kata sandi tidak sesuai.' });
      return;
    }

    res.json({ token: signAdminToken() });
  });

  // Protected: Full dashboard payload
  app.get('/api/admin/dashboard', requireAdmin, (_req: Request, res: Response) => {
    const store = readStore();
    const total = store.screenings.length;
    const zoneCounts = { hijau: 0, kuning: 0, merah: 0 };
    const genderCounts = { perempuan: 0, 'laki-laki': 0 };
    const typeCounts = { cepat: 0, lengkap: 0 };
    const sdqCounts = { Normal: 0, Borderline: 0, Abnormal: 0 };

    for (const s of store.screenings) {
      zoneCounts[s.zone] += 1;
      genderCounts[s.gender] += 1;
      typeCounts[s.type] += 1;
      if (s.sdqShortCategory) sdqCounts[s.sdqShortCategory] += 1;
    }

    res.json({
      stats: {
        totalScreenings: total,
        zoneCounts,
        genderCounts,
        typeCounts,
        sdqCounts,
        totalBookings: store.bookings.length,
        totalSecretMessages: store.secretMessages.length,
        pendingActions:
          store.bookings.filter((b) => b.status === 'terjadwal').length +
          store.secretMessages.filter((m) => !m.handled).length,
        priorityMessages: store.secretMessages.filter(
          (m) => !m.handled && m.riskLevel === 'kritis'
        ).length,
      },
      bookings: store.bookings,
      secretMessages: store.secretMessages,
      emailRecipients: store.emailRecipients,
      emailProvider: getEmailProviderInfo(),
      recentScreenings: store.screenings.slice(0, 12),
    });
  });

  // Protected: Update booking status
  app.patch('/api/admin/bookings/:id', requireAdmin, (req: Request, res: Response) => {
    const store = readStore();
    const id = req.params.id;
    const status = req.body?.status;
    if (status !== 'terjadwal' && status !== 'selesai') {
      res.status(400).json({ error: 'Status tiket tidak valid.' });
      return;
    }
    const idx = store.bookings.findIndex((b) => b.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Tiket tidak ditemukan.' });
      return;
    }
    store.bookings[idx] = { ...store.bookings[idx], status };
    writeStore(store);
    res.json({ booking: store.bookings[idx] });
  });

  // Protected: Update secret message handled state / reply note
  app.patch('/api/admin/messages/:id', requireAdmin, (req: Request, res: Response) => {
    const store = readStore();
    const id = req.params.id;
    const idx = store.secretMessages.findIndex((m) => m.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Pesan tidak ditemukan.' });
      return;
    }
    const handled =
      typeof req.body?.handled === 'boolean' ? req.body.handled : store.secretMessages[idx].handled;
    const counselorReply =
      typeof req.body?.counselorReply === 'string'
        ? cleanMultiline(req.body.counselorReply, 1000)
        : store.secretMessages[idx].counselorReply;

    store.secretMessages[idx] = {
      ...store.secretMessages[idx],
      handled,
      counselorReply,
    };
    writeStore(store);
    res.json({ message: store.secretMessages[idx] });
  });

  // Protected: Email recipients CRUD (Add)
  app.post('/api/admin/recipients', requireAdmin, (req: Request, res: Response) => {
    const email = cleanString(req.body?.email, 160).toLowerCase();
    const label = cleanString(req.body?.label, 60) || 'Penerima Kotak Masuk';

    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Format alamat email tidak valid.' });
      return;
    }

    const store = readStore();
    if (store.emailRecipients.some((r) => r.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'Alamat email ini sudah ada dalam daftar penerima.' });
      return;
    }

    const recipient: EmailRecipient = {
      id: `rcp-${Date.now()}-${crypto.randomInt(100, 999)}`,
      email,
      label,
      active: true,
      createdAt: new Date().toISOString(),
    };
    store.emailRecipients = [recipient, ...store.emailRecipients];
    writeStore(store);
    res.status(201).json({ recipient });
  });

  // Protected: Email recipients CRUD (Toggle Active)
  app.patch('/api/admin/recipients/:id', requireAdmin, (req: Request, res: Response) => {
    const store = readStore();
    const idx = store.emailRecipients.findIndex((r) => r.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Email penerima tidak ditemukan.' });
      return;
    }
    const active =
      typeof req.body?.active === 'boolean' ? req.body.active : store.emailRecipients[idx].active;
    store.emailRecipients[idx] = { ...store.emailRecipients[idx], active };
    writeStore(store);
    res.json({ recipient: store.emailRecipients[idx] });
  });

  // Protected: Email recipients CRUD (Delete)
  app.delete('/api/admin/recipients/:id', requireAdmin, (req: Request, res: Response) => {
    const store = readStore();
    const next = store.emailRecipients.filter((r) => r.id !== req.params.id);
    if (next.length === store.emailRecipients.length) {
      res.status(404).json({ error: 'Email penerima tidak ditemukan.' });
      return;
    }
    store.emailRecipients = next;
    writeStore(store);
    res.json({ ok: true });
  });

  // Protected: Send test email to active recipients
  app.post('/api/admin/test-email', requireAdmin, async (_req: Request, res: Response) => {
    const store = readStore();
    const delivery = await forwardToRecipients(
      store.emailRecipients,
      '[Sehati Remaja] Uji Pengiriman Kotak Masuk',
      'Halo Pemilik Web,\n\nIni adalah pesan uji coba dari Dasbor Sehati Remaja untuk memastikan daftar email penerima aktif telah terhubung dengan baik.'
    );
    res.json({ delivery });
  });

  // Unknown API routes return JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Endpoint tidak ditemukan.' });
  });

  // Mount Vite middleware in dev or serve built assets in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use((_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Sehati Remaja server running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
