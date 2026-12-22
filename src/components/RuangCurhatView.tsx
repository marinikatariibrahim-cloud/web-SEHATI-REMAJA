import { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  EyeOff,
  Loader2,
  Phone,
  RefreshCw,
  Send,
  UserCheck,
} from 'lucide-react';
import { CURHAT_TOPICS, generateAnonymousAlias } from '../data/screeningData';
import type { CounselingBooking, ScreeningResult, SecretMessageReceipt } from '../types';
import { submitBooking, submitSecretMessage } from '../utils/api';
import { CatMascot } from './CatMascot';

interface RuangCurhatViewProps {
  latestResult?: ScreeningResult | null;
}

type TrackTab = 'terbuka' | 'secret';

function isValidIndonesianPhone(raw: string): boolean {
  const digits = raw.replace(/[^\d+]/g, '');
  return /^(\+62|62|0)\d{8,13}$/.test(digits);
}

function buildZoneSummary(result?: ScreeningResult | null): string | undefined {
  if (!result) return undefined;
  const zoneLabel =
    result.zone === 'hijau'
      ? 'Zona Hijau'
      : result.zone === 'kuning'
        ? 'Zona Kuning'
        : 'Zona Merah';
  const kind = result.type === 'cepat' ? 'Evaluasi 3 Menit' : 'Skrining Lengkap';
  return `${zoneLabel} (${kind} · ${result.mentalScoreLabel} · ${result.nutritionScoreLabel})`;
}

export function RuangCurhatView({ latestResult }: RuangCurhatViewProps) {
  const [tab, setTab] = useState<TrackTab>('terbuka');

  // Open-track consultation state (strictly empty defaults)
  const [nickname, setNickname] = useState('');
  const [grade, setGrade] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [counselorType, setCounselorType] = useState<'guru_bk' | 'pik_r' | ''>('');
  const [openTopic, setOpenTopic] = useState('');
  const [preferredDay, setPreferredDay] = useState('');
  const [preferredSlot, setPreferredSlot] = useState('');
  const [contactNote, setContactNote] = useState('');
  const [includeZoneSummary, setIncludeZoneSummary] = useState(Boolean(latestResult));
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState<CounselingBooking | null>(null);

  // Secret anonymous mode state (auto alias only; topic & message empty)
  const [alias, setAlias] = useState(() => generateAnonymousAlias());
  const [secretTopic, setSecretTopic] = useState('');
  const [secretContent, setSecretContent] = useState('');
  const [secretError, setSecretError] = useState<string | null>(null);
  const [secretSubmitting, setSecretSubmitting] = useState(false);
  const [secretSubmitted, setSecretSubmitted] = useState<SecretMessageReceipt | null>(null);

  const zoneSummaryText = buildZoneSummary(latestResult);

  const handleBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const missing: string[] = [];
    if (!counselorType) missing.push('Pilihan konselor (Guru BK / PIK-R)');
    if (!nickname.trim()) missing.push('Nama panggilan/inisial');
    if (!grade) missing.push('Kelas');
    if (!phoneNumber.trim()) missing.push('Nomor Telepon / WhatsApp aktif');
    else if (!isValidIndonesianPhone(phoneNumber))
      missing.push('Format Nomor WhatsApp/Telepon belum valid (contoh: 081234567890)');
    if (!openTopic) missing.push('Topik utama');
    if (!preferredDay) missing.push('Hari pilihan');
    if (!preferredSlot) missing.push('Waktu pilihan');

    if (missing.length > 0) {
      setBookingError(`Yuk lengkapi dulu: ${missing.join(', ')}.`);
      return;
    }

    setBookingError(null);
    setBookingSubmitting(true);
    try {
      const resp = await submitBooking({
        nickname: nickname.trim(),
        grade,
        phoneNumber: phoneNumber.trim(),
        counselorType: counselorType as 'guru_bk' | 'pik_r',
        topic: openTopic,
        preferredDay,
        preferredSlot,
        contactNote: contactNote.trim(),
        zoneSummary: includeZoneSummary ? zoneSummaryText : undefined,
        zone: includeZoneSummary ? latestResult?.zone : undefined,
      });

      setBookingSuccess(resp.booking);
      setNickname('');
      setGrade('');
      setPhoneNumber('');
      setCounselorType('');
      setOpenTopic('');
      setPreferredDay('');
      setPreferredSlot('');
      setContactNote('');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setBookingError(
        err instanceof Error ? err.message : 'Belum berhasil menyimpan tiket konsultasi. Coba lagi ya.'
      );
    } finally {
      setBookingSubmitting(false);
    }
  };

  const handleSecretSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!secretTopic) {
      setSecretError('Pilih topik cerita terlebih dahulu ya.');
      return;
    }
    if (secretContent.trim().length < 5) {
      setSecretError('Tuliskan minimal beberapa kata agar konselor dapat memahami ceritamu.');
      return;
    }

    setSecretError(null);
    setSecretSubmitting(true);
    try {
      const resp = await submitSecretMessage({
        alias,
        topic: secretTopic,
        content: secretContent.trim(),
        zoneSummary: includeZoneSummary ? zoneSummaryText : undefined,
        zone: includeZoneSummary ? latestResult?.zone : undefined,
      });

      setSecretSubmitted(resp.receipt);
      setSecretContent('');
      setSecretTopic('');
      setAlias(generateAnonymousAlias());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSecretError(
        err instanceof Error ? err.message : 'Belum berhasil mengirim pesan anonim. Coba lagi ya.'
      );
    } finally {
      setSecretSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-gentle-fade">
      {/* Header */}
      <div>
        <p className="text-xs font-semibold text-[#3B6B5C] mb-1">Dukungan Aman &amp; Rahasia</p>
        <h1 className="font-display text-3xl md:text-4xl font-bold text-[#1C2A25]">
          Ruang Curhat Dua Jalur
        </h1>
        <p className="text-sm text-[#4F635B] mt-2 max-w-xl leading-relaxed">
          Pilih jalur yang membuatmu paling nyaman: jadwalkan konsultasi langsung agar konselor dapat menghubungimu kembali, atau kirim cerita secara anonim.
        </p>
      </div>

      {/* Track Selector (Two participant tracks only — no Admin tab exposed here) */}
      <div className="grid grid-cols-2 gap-1.5 p-1.5 bg-[#EAF0EC] rounded-2xl">
        <button
          type="button"
          onClick={() => {
            setTab('terbuka');
            setSecretError(null);
          }}
          className={`min-h-[46px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'terbuka'
              ? 'bg-white text-[#1C2A25] shadow-sm'
              : 'text-[#4F635B] hover:text-[#1C2A25]'
          }`}
        >
          <UserCheck className="w-4 h-4 shrink-0" />
          <span>Jalur Terbuka</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setTab('secret');
            setBookingError(null);
          }}
          className={`min-h-[46px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'secret'
              ? 'bg-white text-[#1C2A25] shadow-sm'
              : 'text-[#4F635B] hover:text-[#1C2A25]'
          }`}
        >
          <EyeOff className="w-4 h-4 shrink-0" />
          <span>Mode Secret (Anonim)</span>
        </button>
      </div>

      {/* TRACK 1: JALUR TERBUKA */}
      {tab === 'terbuka' && (
        <div className="space-y-6 animate-gentle-fade">
          {bookingSuccess && (
            <div className="rounded-3xl border border-[#B6D8C3] bg-[#EAF5EE] p-5 sm:p-6 space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-[#1C5A3C] shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-[#1C5A3C]">
                    Tiket konsultasi berhasil dikirim ke kotak masuk konselor
                  </div>
                  <h2 className="font-display text-2xl font-bold text-[#143D29] mt-0.5">
                    Kode Tiket: {bookingSuccess.ticketCode}
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#C4DFCE] text-sm">
                <div>
                  <div className="text-xs text-[#3C644F]">Nama / Kelas</div>
                  <div className="font-semibold text-[#1C2A25]">
                    {bookingSuccess.nickname} · {bookingSuccess.grade}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#3C644F]">No. Telepon / WhatsApp Aktif</div>
                  <div className="font-bold text-[#1C2A25] tabular-nums">
                    {bookingSuccess.phoneNumber}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#3C644F]">Konselor &amp; Jadwal</div>
                  <div className="font-semibold text-[#1C2A25]">
                    {bookingSuccess.counselorType === 'guru_bk'
                      ? 'Guru BK Sekolah'
                      : 'Konselor Sebaya (PIK-R)'}{' '}
                    · {bookingSuccess.preferredDay}, {bookingSuccess.preferredSlot}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#3C644F]">Topik Utama</div>
                  <div className="font-semibold text-[#1C2A25]">{bookingSuccess.topic}</div>
                </div>
              </div>

              {bookingSuccess.zoneSummary && (
                <div className="text-xs text-[#2B533F] pt-1">
                  Ringkasan skrining terlampir: <span className="font-semibold">{bookingSuccess.zoneSummary}</span>
                </div>
              )}
              <p className="text-xs text-[#2B533F] leading-relaxed">
                Simpan kode tiket ini. Konselor akan menghubungimu kembali melalui nomor WhatsApp atau telepon yang tertera.
              </p>
            </div>
          )}

          <form
            onSubmit={handleBookSubmit}
            noValidate
            className="rounded-3xl border border-[#DCE6E0] bg-white p-6 md:p-8 space-y-5"
          >
            <div>
              <h2 className="font-display text-xl md:text-2xl font-bold text-[#1C2A25]">
                Jadwalkan Konsultasi Terbuka
              </h2>
              <p className="text-sm text-[#4F635B] mt-1">
                Sertakan nomor Telepon / WhatsApp aktif agar Guru BK atau konselor sebaya PIK-R dapat menghubungimu kembali.
              </p>
            </div>

            {bookingError && (
              <CatMascot
                mood="remind"
                tone="yellow"
                size="sm"
                title="Ada bagian jadwal yang belum lengkap"
                message={bookingError}
              />
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  key: 'guru_bk' as const,
                  title: 'Guru BK Sekolah',
                  desc: 'Pendampingan profesional, akademik, pribadi, dan dukungan terarah.',
                },
                {
                  key: 'pik_r' as const,
                  title: 'Konselor Sebaya (PIK-R)',
                  desc: 'Ngobrol santai sebaya seputar pertemanan, rasa cemas, dan kesehatan remaja.',
                },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  aria-pressed={counselorType === opt.key}
                  onClick={() => {
                    setBookingError(null);
                    setCounselorType(opt.key);
                  }}
                  className={`text-left rounded-2xl border p-4 transition-colors cursor-pointer ${
                    counselorType === opt.key
                      ? 'border-[#3B6B5C] bg-[#EDF4F0]'
                      : 'border-[#DCE6E0] bg-[#FAFDFB] hover:bg-[#F3F8F5]'
                  }`}
                >
                  <div className="text-sm font-bold text-[#1C2A25]">{opt.title}</div>
                  <p className="text-xs text-[#4F635B] mt-1 leading-relaxed">{opt.desc}</p>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1.5 block">
                <span className="text-sm font-semibold text-[#1C2A25]">
                  Nama Panggilan / Inisial <span className="text-[#892C27]">*</span>
                </span>
                <input
                  type="text"
                  placeholder="Contoh: Nadia atau Raka"
                  value={nickname}
                  onChange={(e) => {
                    setBookingError(null);
                    setNickname(e.target.value);
                  }}
                  className="w-full min-h-[46px] rounded-xl border border-[#CFDCD5] px-4 text-sm bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#3B6B5C]"
                />
              </label>

              <label className="space-y-1.5 block">
                <span className="text-sm font-semibold text-[#1C2A25]">
                  Kelas <span className="text-[#892C27]">*</span>
                </span>
                <select
                  value={grade}
                  onChange={(e) => {
                    setBookingError(null);
                    setGrade(e.target.value);
                  }}
                  className="w-full min-h-[46px] rounded-xl border border-[#CFDCD5] px-4 text-sm bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#3B6B5C]"
                >
                  <option value="">— Pilih kelas —</option>
                  <option value="SMP/MTs Kelas 7">SMP/MTs Kelas 7</option>
                  <option value="SMP/MTs Kelas 8">SMP/MTs Kelas 8</option>
                  <option value="SMP/MTs Kelas 9">SMP/MTs Kelas 9</option>
                  <option value="SMA/SMK Kelas 10">SMA/SMK Kelas 10</option>
                  <option value="SMA/SMK Kelas 11">SMA/SMK Kelas 11</option>
                  <option value="SMA/SMK Kelas 12">SMA/SMK Kelas 12</option>
                </select>
              </label>

              <label className="space-y-1.5 block sm:col-span-2">
                <span className="text-sm font-semibold text-[#1C2A25] inline-flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#3B6B5C]" />
                  Nomor Telepon / WhatsApp Aktif <span className="text-[#892C27]">*</span>
                </span>
                <input
                  type="tel"
                  inputMode="tel"
                  placeholder="Contoh: 081234567890"
                  value={phoneNumber}
                  onChange={(e) => {
                    setBookingError(null);
                    setPhoneNumber(e.target.value);
                  }}
                  className="w-full min-h-[46px] rounded-xl border border-[#CFDCD5] px-4 text-sm bg-[#FAFDFB] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#3B6B5C]"
                />
                <span className="text-xs text-[#5A6E66] block">
                  Akan tercantum pada tiket konsultasimu agar konselor dapat menghubungimu kembali.
                </span>
              </label>

              <label className="space-y-1.5 block sm:col-span-2">
                <span className="text-sm font-semibold text-[#1C2A25]">
                  Topik Utama <span className="text-[#892C27]">*</span>
                </span>
                <select
                  value={openTopic}
                  onChange={(e) => {
                    setBookingError(null);
                    setOpenTopic(e.target.value);
                  }}
                  className="w-full min-h-[46px] rounded-xl border border-[#CFDCD5] px-4 text-sm bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#3B6B5C]"
                >
                  <option value="">— Pilih topik utama —</option>
                  {CURHAT_TOPICS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5 block">
                <span className="text-sm font-semibold text-[#1C2A25]">
                  Hari Pilihan <span className="text-[#892C27]">*</span>
                </span>
                <select
                  value={preferredDay}
                  onChange={(e) => {
                    setBookingError(null);
                    setPreferredDay(e.target.value);
                  }}
                  className="w-full min-h-[46px] rounded-xl border border-[#CFDCD5] px-4 text-sm bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#3B6B5C]"
                >
                  <option value="">— Pilih hari —</option>
                  <option value="Senin">Senin</option>
                  <option value="Selasa">Selasa</option>
                  <option value="Rabu">Rabu</option>
                  <option value="Kamis">Kamis</option>
                  <option value="Jumat">Jumat</option>
                </select>
              </label>

              <label className="space-y-1.5 block">
                <span className="text-sm font-semibold text-[#1C2A25]">
                  Waktu Pilihan <span className="text-[#892C27]">*</span>
                </span>
                <select
                  value={preferredSlot}
                  onChange={(e) => {
                    setBookingError(null);
                    setPreferredSlot(e.target.value);
                  }}
                  className="w-full min-h-[46px] rounded-xl border border-[#CFDCD5] px-4 text-sm bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#3B6B5C]"
                >
                  <option value="">— Pilih waktu —</option>
                  <option value="Istirahat 1 (09.45 WIB)">Istirahat 1 (09.45 WIB)</option>
                  <option value="Istirahat 2 (12.00 WIB)">Istirahat 2 (12.00 WIB)</option>
                  <option value="Sepulang Sekolah (14.30 WIB)">Sepulang Sekolah (14.30 WIB)</option>
                </select>
              </label>

              <label className="space-y-1.5 block sm:col-span-2">
                <span className="text-sm font-semibold text-[#1C2A25]">
                  Catatan Tambahan (Opsional)
                </span>
                <input
                  type="text"
                  placeholder="Misalnya: lebih nyaman mengobrol di ruang privat"
                  value={contactNote}
                  onChange={(e) => setContactNote(e.target.value)}
                  className="w-full min-h-[46px] rounded-xl border border-[#CFDCD5] px-4 text-sm bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#3B6B5C]"
                />
              </label>
            </div>

            {zoneSummaryText && (
              <label className="flex items-start gap-3 rounded-2xl bg-[#F4F8F6] border border-[#DCE6E0] p-3.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeZoneSummary}
                  onChange={(e) => setIncludeZoneSummary(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#3B6B5C]"
                />
                <span className="text-xs text-[#3C5149] leading-relaxed">
                  Sertakan ringkasan hasil skrining terakhirku ({zoneSummaryText}) agar konselor lebih cepat memahami kondisiku.
                </span>
              </label>
            )}

            <button
              type="submit"
              disabled={bookingSubmitting}
              className="min-h-[48px] px-6 py-3 rounded-xl bg-[#3B6B5C] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#2F574A] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {bookingSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Calendar className="w-4 h-4" />
              )}
              <span>{bookingSubmitting ? 'Mengirim tiket...' : 'Kirim Tiket Konsultasi'}</span>
            </button>
          </form>
        </div>
      )}

      {/* TRACK 2: MODE SECRET (ANONIM) */}
      {tab === 'secret' && (
        <div className="space-y-6 animate-gentle-fade">
          {secretSubmitted && (
            <div className="rounded-3xl border border-[#B6D8C3] bg-[#EAF5EE] p-5 sm:p-6 space-y-2">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-[#1C5A3C] shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-[#1C5A3C]">
                    Pesan anonim berhasil terkirim
                  </div>
                  <h2 className="font-display text-2xl font-bold text-[#143D29] mt-0.5">
                    ID Tiket Anonim: {secretSubmitted.ticketCode}
                  </h2>
                  <p className="text-xs text-[#2B533F] mt-1 leading-relaxed">
                    Dikirim sebagai <span className="font-bold">{secretSubmitted.alias}</span> pada topik {secretSubmitted.topic}. Terima kasih sudah berani bercerita — identitas aslimu tetap rahasia.
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="rounded-3xl border border-[#CFDFE9] bg-white p-6 md:p-8 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E3EDF3]">
              <div>
                <h2 className="font-display text-xl md:text-2xl font-bold text-[#1C2A25]">
                  Mode Secret — Cerita Tanpa Nama Asli
                </h2>
                <p className="text-sm text-[#4F635B] mt-1">
                  Tidak perlu mencantumkan nama atau nomor telepon. Setiap pesan mendapat ID tiket otomatis.
                </p>
              </div>
              <div className="flex items-center gap-2 bg-[#EDF4F8] border border-[#CFDFE9] px-3.5 py-2 rounded-xl shrink-0">
                <div>
                  <div className="text-[11px] text-[#4C6575]">Nama samaranmu</div>
                  <div className="text-sm font-bold text-[#1C2A25]">{alias}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setAlias(generateAnonymousAlias())}
                  className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#356783] hover:bg-white transition-colors cursor-pointer"
                  aria-label="Acak ulang nama samaran"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {secretError && (
              <CatMascot
                mood="remind"
                tone="yellow"
                size="sm"
                title="Lengkapi dulu sebelum mengirim"
                message={secretError}
              />
            )}

            <form onSubmit={handleSecretSubmit} noValidate className="space-y-4">
              <label className="space-y-1.5 block">
                <span className="text-sm font-semibold text-[#1C2A25]">
                  Topik Cerita <span className="text-[#892C27]">*</span>
                </span>
                <select
                  value={secretTopic}
                  onChange={(e) => {
                    setSecretError(null);
                    setSecretTopic(e.target.value);
                  }}
                  className="w-full min-h-[46px] rounded-xl border border-[#C8DAE5] px-4 text-sm bg-[#F8FBFD] focus:outline-none focus:ring-2 focus:ring-[#356783]"
                >
                  <option value="">— Pilih topik cerita —</option>
                  {CURHAT_TOPICS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5 block">
                <span className="text-sm font-semibold text-[#1C2A25]">
                  Tuliskan ceritamu dengan tenang <span className="text-[#892C27]">*</span>
                </span>
                <textarea
                  rows={5}
                  value={secretContent}
                  onChange={(e) => {
                    setSecretError(null);
                    setSecretContent(e.target.value);
                  }}
                  placeholder="Apa yang sedang kamu rasakan atau ingin tanyakan hari ini?"
                  className="w-full rounded-2xl border border-[#C8DAE5] p-4 text-sm bg-[#F8FBFD] text-[#1C2A25] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#356783]"
                />
              </label>

              {zoneSummaryText && (
                <label className="flex items-start gap-3 rounded-2xl bg-[#F4F8FB] border border-[#D4E3ED] p-3.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeZoneSummary}
                    onChange={(e) => setIncludeZoneSummary(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-[#356783]"
                  />
                  <span className="text-xs text-[#375162] leading-relaxed">
                    Lampirkan ringkasan zona skrining terakhirku ({zoneSummaryText}) tanpa identitas asli.
                  </span>
                </label>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <span className="text-xs text-[#556A61]">
                  Pesanmu langsung diteruskan ke kotak masuk pribadi tim konselor &amp; pemilik web.
                </span>
                <button
                  type="submit"
                  disabled={secretSubmitting}
                  className="min-h-[48px] px-6 py-3 rounded-xl bg-[#356783] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#29536B] disabled:opacity-60 transition-colors cursor-pointer shrink-0"
                >
                  {secretSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>{secretSubmitting ? 'Mengirim pesan...' : 'Kirim Secara Anonim'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
