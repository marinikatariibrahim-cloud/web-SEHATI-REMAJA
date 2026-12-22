import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Check,
  EyeOff,
  Inbox,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Phone,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type { AdminDashboardData, EmailDeliveryRecord, RiskLevel } from '../types';
import {
  addAdminRecipient,
  deleteAdminRecipient,
  fetchAdminDashboard,
  fetchAdminStatus,
  loginAdmin,
  sendAdminTestEmail,
  setupAdminPasscode,
  toggleAdminRecipient,
  updateAdminBookingStatus,
  updateAdminMessage,
} from '../utils/api';
import { CatMascot } from './CatMascot';

interface AdminPanelViewProps {
  token: string | null;
  onAuthChange: (token: string | null) => void;
}

type AdminTab = 'analytics' | 'inbox' | 'emails';
type InboxTab = 'tickets' | 'secret';

const RISK_LABEL: Record<RiskLevel, { text: string; className: string }> = {
  aman: { text: 'Normal', className: 'text-[#1C5A3C]' },
  perlu_pantau: { text: 'Perlu Dipantau', className: 'text-[#785210]' },
  kritis: { text: 'Prioritas Tinggi', className: 'text-[#892C27]' },
};

const DELIVERY_LABEL: Record<
  EmailDeliveryRecord['status'],
  { label: string; className: string }
> = {
  terkirim: { label: 'Email terkirim', className: 'text-[#1C5A3C]' },
  tersimpan_belum_terkirim: { label: 'Menunggu provider email', className: 'text-[#785210]' },
  tanpa_email: { label: 'Belum ada email aktif', className: 'text-[#556A61]' },
  gagal: { label: 'Gagal kirim email', className: 'text-[#892C27]' },
};

function ZoneDonutChart({
  hijau,
  kuning,
  merah,
}: {
  hijau: number;
  kuning: number;
  merah: number;
}) {
  const total = hijau + kuning + merah;
  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  if (total === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-6 text-center space-y-2">
        <svg viewBox="0 0 150 150" className="w-36 h-36">
          <circle
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            stroke="#E5ECE8"
            strokeWidth="18"
          />
          <text
            x="75"
            y="79"
            textAnchor="middle"
            fill="#556A61"
            fontSize="14"
            fontWeight="700"
          >
            0 peserta
          </text>
        </svg>
        <p className="text-xs text-[#556A61]">
          Belum ada data skrining masuk. Bagikan tautan skrining untuk mulai memantau.
        </p>
      </div>
    );
  }

  const gLen = (hijau / total) * circumference;
  const yLen = (kuning / total) * circumference;
  const rLen = (merah / total) * circumference;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <svg viewBox="0 0 150 150" className="w-40 h-40 shrink-0">
        <circle
          cx="75"
          cy="75"
          r={radius}
          fill="none"
          stroke="#EBF1EE"
          strokeWidth="18"
        />
        {hijau > 0 && (
          <circle
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            stroke="#3B7A5D"
            strokeWidth="18"
            strokeDasharray={`${gLen} ${circumference - gLen}`}
            transform="rotate(-90 75 75)"
          />
        )}
        {kuning > 0 && (
          <circle
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            stroke="#D6A142"
            strokeWidth="18"
            strokeDasharray={`${yLen} ${circumference - yLen}`}
            strokeDashoffset={-gLen}
            transform="rotate(-90 75 75)"
          />
        )}
        {merah > 0 && (
          <circle
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            stroke="#BA5049"
            strokeWidth="18"
            strokeDasharray={`${rLen} ${circumference - rLen}`}
            strokeDashoffset={-(gLen + yLen)}
            transform="rotate(-90 75 75)"
          />
        )}
        <text
          x="75"
          y="72"
          textAnchor="middle"
          fill="#1C2A25"
          fontSize="24"
          fontWeight="800"
        >
          {total}
        </text>
        <text
          x="75"
          y="91"
          textAnchor="middle"
          fill="#556A61"
          fontSize="11"
          fontWeight="600"
        >
          total skrining
        </text>
      </svg>

      <div className="space-y-3 flex-1 w-full">
        {[
          { label: 'Zona Hijau (Aman)', count: hijau, color: '#3B7A5D' },
          { label: 'Zona Kuning (Perhatian)', count: kuning, color: '#D6A142' },
          { label: 'Zona Merah (Prioritas)', count: merah, color: '#BA5049' },
        ].map((row) => {
          const pct = Math.round((row.count / total) * 100);
          return (
            <div key={row.label} className="space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold text-[#1C2A25]">
                <span>{row.label}</span>
                <span className="tabular-nums">
                  {row.count} ({pct}%)
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#EDF2EF] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{ width: `${pct}%`, backgroundColor: row.color }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AdminPanelView({ token, onAuthChange }: AdminPanelViewProps) {
  const [authMode, setAuthMode] = useState<'loading' | 'needs_setup' | 'login'>('loading');
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<AdminTab>('analytics');
  const [inboxTab, setInboxTab] = useState<InboxTab>('tickets');
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [dashLoading, setDashLoading] = useState(false);
  const [dashError, setDashError] = useState<string | null>(null);

  // Recipient form state
  const [newEmail, setNewEmail] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [emailActionMsg, setEmailActionMsg] = useState<string | null>(null);
  const [emailActionErr, setEmailActionErr] = useState<string | null>(null);
  const [testingEmail, setTestingEmail] = useState(false);

  // Load auth status when logged out
  useEffect(() => {
    if (token) return;
    let active = true;
    fetchAdminStatus()
      .then((res) => {
        if (!active) return;
        setAuthMode(res.mode === 'needs_setup' ? 'needs_setup' : 'login');
      })
      .catch(() => {
        if (!active) return;
        setAuthMode('login');
      });
    return () => {
      active = false;
    };
  }, [token]);

  const loadDashboard = useCallback(async (activeToken: string) => {
    setDashLoading(true);
    setDashError(null);
    try {
      const data = await fetchAdminDashboard(activeToken);
      setDashboard(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memuat dasbor.';
      setDashError(msg);
      if (msg.toLowerCase().includes('sesi') || msg.toLowerCase().includes('ditolak')) {
        onAuthChange(null);
      }
    } finally {
      setDashLoading(false);
    }
  }, [onAuthChange]);

  useEffect(() => {
    if (token) {
      void loadDashboard(token);
    }
  }, [token, loadDashboard]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (authMode === 'needs_setup') {
      if (passcode.trim().length < 4) {
        setAuthError('Buat PIN atau kata sandi minimal 4 karakter.');
        return;
      }
      if (passcode !== confirmPasscode) {
        setAuthError('Konfirmasi kata sandi belum sama.');
        return;
      }
      setAuthLoading(true);
      try {
        const res = await setupAdminPasscode(passcode);
        setPasscode('');
        setConfirmPasscode('');
        onAuthChange(res.token);
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Gagal membuat kata sandi.');
      } finally {
        setAuthLoading(false);
      }
      return;
    }

    if (!passcode.trim()) {
      setAuthError('Masukkan PIN atau kata sandi Pemilik Web.');
      return;
    }
    setAuthLoading(true);
    try {
      const res = await loginAdmin(passcode);
      setPasscode('');
      onAuthChange(res.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'PIN atau kata sandi tidak sesuai.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAddRecipient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setEmailActionErr(null);
    setEmailActionMsg(null);
    try {
      await addAdminRecipient(token, newEmail, newLabel);
      setNewEmail('');
      setNewLabel('');
      setEmailActionMsg('Alamat email penerima berhasil ditambahkan.');
      await loadDashboard(token);
    } catch (err) {
      setEmailActionErr(err instanceof Error ? err.message : 'Gagal menambahkan email.');
    }
  };

  const handleToggleRecipient = async (id: string, active: boolean) => {
    if (!token) return;
    setEmailActionErr(null);
    setEmailActionMsg(null);
    try {
      await toggleAdminRecipient(token, id, active);
      await loadDashboard(token);
    } catch (err) {
      setEmailActionErr(err instanceof Error ? err.message : 'Gagal mengubah status email.');
    }
  };

  const handleDeleteRecipient = async (id: string) => {
    if (!token) return;
    setEmailActionErr(null);
    setEmailActionMsg(null);
    try {
      await deleteAdminRecipient(token, id);
      setEmailActionMsg('Alamat email telah dihapus.');
      await loadDashboard(token);
    } catch (err) {
      setEmailActionErr(err instanceof Error ? err.message : 'Gagal menghapus email.');
    }
  };

  const handleTestEmail = async () => {
    if (!token) return;
    setTestingEmail(true);
    setEmailActionErr(null);
    setEmailActionMsg(null);
    try {
      const { delivery } = await sendAdminTestEmail(token);
      if (delivery.status === 'terkirim') {
        setEmailActionMsg(delivery.note);
      } else {
        setEmailActionErr(delivery.note);
      }
    } catch (err) {
      setEmailActionErr(err instanceof Error ? err.message : 'Gagal mengirim email uji coba.');
    } finally {
      setTestingEmail(false);
    }
  };

  // --- UNAUTHENTICATED VIEW (Login or First-Run Setup) ---
  if (!token) {
    return (
      <div className="max-w-md mx-auto py-4 md:py-10 animate-gentle-fade">
        <div className="rounded-3xl border border-[#DCE6E0] bg-white p-6 sm:p-8 space-y-5">
          <div className="flex flex-col items-center text-center space-y-2">
            <CatMascot mood={authError ? 'remind' : 'happy'} size="md" variant="avatar" />
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3B6B5C]">
              <Lock className="w-3.5 h-3.5" />
              <span>Area Khusus Pemilik Web</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-[#1C2A25]">
              {authMode === 'needs_setup'
                ? 'Buat Kata Sandi Admin Pertama'
                : 'Masuk ke Dasbor Admin'}
            </h1>
            <p className="text-xs text-[#4F635B] leading-relaxed">
              {authMode === 'needs_setup'
                ? 'Belum ada kata sandi admin yang diatur di server. Silakan buat PIN atau kata sandi khusus untuk mengunci dasbor dan pengaturan email penerima.'
                : 'Masukkan PIN atau kata sandi Pemilik Web untuk memantau perkembangan peserta, membuka kotak masuk, dan mengelola email tujuan.'}
            </p>
          </div>

          {authMode === 'loading' ? (
            <div className="py-6 flex justify-center text-[#3B6B5C]">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          ) : (
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authError && (
                <div className="rounded-xl border border-[#E8CFA0] bg-[#FDF5E4] px-3.5 py-2.5 text-xs text-[#785210]">
                  {authError}
                </div>
              )}

              <label className="space-y-1.5 block">
                <span className="text-sm font-semibold text-[#1C2A25]">
                  {authMode === 'needs_setup' ? 'PIN / Kata Sandi Baru' : 'PIN / Kata Sandi'}
                </span>
                <input
                  type="password"
                  autoComplete={authMode === 'needs_setup' ? 'new-password' : 'current-password'}
                  placeholder={authMode === 'needs_setup' ? 'Minimal 4 karakter' : 'Masukkan kata sandi'}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  className="w-full min-h-[46px] rounded-xl border border-[#CFDCD5] px-4 text-sm bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#3B6B5C]"
                />
              </label>

              {authMode === 'needs_setup' && (
                <label className="space-y-1.5 block">
                  <span className="text-sm font-semibold text-[#1C2A25]">
                    Konfirmasi Kata Sandi
                  </span>
                  <input
                    type="password"
                    autoComplete="new-password"
                    placeholder="Ulangi kata sandi baru"
                    value={confirmPasscode}
                    onChange={(e) => setConfirmPasscode(e.target.value)}
                    className="w-full min-h-[46px] rounded-xl border border-[#CFDCD5] px-4 text-sm bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#3B6B5C]"
                  />
                </label>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full min-h-[48px] rounded-xl bg-[#3B6B5C] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#2F574A] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {authLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {authMode === 'needs_setup' ? 'Simpan & Buka Dasbor' : 'Masuk Dasbor'}
                </span>
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const stats = dashboard?.stats;
  const totalGender =
    (stats?.genderCounts.perempuan ?? 0) + (stats?.genderCounts['laki-laki'] ?? 0);

  // --- AUTHENTICATED DASHBOARD ---
  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-gentle-fade">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#3B6B5C] mb-1">
            Dasbor Kepemilikan Web · Terproteksi
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-bold text-[#1C2A25]">
            Panel Pemilik Sehati Remaja
          </h1>
          <p className="text-sm text-[#4F635B] mt-1">
            Pantau sebaran skrining peserta, buka tiket konsultasi dan pesan anonim, serta atur daftar email penerima.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => token && void loadDashboard(token)}
            className="min-h-[42px] px-3.5 rounded-xl border border-[#C9D8D0] bg-white text-xs font-semibold text-[#1C2A25] inline-flex items-center gap-1.5 hover:bg-[#EDF4F0] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${dashLoading ? 'animate-spin' : ''}`} />
            <span>Segarkan</span>
          </button>
          <button
            type="button"
            onClick={() => onAuthChange(null)}
            className="min-h-[42px] px-3.5 rounded-xl border border-[#E6BAB7] bg-[#FCEBEA] text-xs font-semibold text-[#892C27] inline-flex items-center gap-1.5 hover:bg-[#F7DCDA] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </div>

      {/* Main tabs */}
      <div className="grid grid-cols-3 gap-1.5 p-1.5 bg-[#EAF0EC] rounded-2xl">
        <button
          type="button"
          onClick={() => setTab('analytics')}
          className={`min-h-[44px] px-2.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            tab === 'analytics'
              ? 'bg-white text-[#1C2A25] shadow-sm'
              : 'text-[#4F635B] hover:text-[#1C2A25]'
          }`}
        >
          <BarChart3 className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">Perkembangan Peserta</span>
          <span className="sm:hidden">Statistik</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('inbox')}
          className={`min-h-[44px] px-2.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            tab === 'inbox'
              ? 'bg-white text-[#1C2A25] shadow-sm'
              : 'text-[#4F635B] hover:text-[#1C2A25]'
          }`}
        >
          <Inbox className="w-4 h-4 shrink-0" />
          <span>
            Kotak Masuk{stats && stats.pendingActions > 0 ? ` (${stats.pendingActions})` : ''}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setTab('emails')}
          className={`min-h-[44px] px-2.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            tab === 'emails'
              ? 'bg-white text-[#1C2A25] shadow-sm'
              : 'text-[#4F635B] hover:text-[#1C2A25]'
          }`}
        >
          <Mail className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">Email Penerima</span>
          <span className="sm:hidden">Email</span>
        </button>
      </div>

      {dashError && (
        <div className="rounded-2xl border border-[#E6BAB7] bg-[#FCEBEA] p-4 text-sm text-[#892C27]">
          {dashError}
        </div>
      )}

      {/* TAB 1: ANALYTICS */}
      {tab === 'analytics' && stats && (
        <div className="space-y-6 animate-gentle-fade">
          {/* KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Skrining', value: stats.totalScreenings, sub: `${stats.typeCounts.cepat} cepat · ${stats.typeCounts.lengkap} lengkap` },
              { label: 'Tiket Konsultasi', value: stats.totalBookings, sub: 'Jalur Terbuka + WA' },
              { label: 'Pesan Anonim', value: stats.totalSecretMessages, sub: `${stats.priorityMessages} prioritas tinggi` },
              { label: 'Perlu Ditindaklanjuti', value: stats.pendingActions, sub: 'Tiket & pesan aktif' },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-2xl border border-[#DCE6E0] bg-white p-5 space-y-1"
              >
                <div className="text-xs font-medium text-[#556A61]">{kpi.label}</div>
                <div className="font-display text-3xl font-extrabold text-[#1C2A25] tabular-nums">
                  {kpi.value}
                </div>
                <div className="text-xs text-[#5A6E66] tabular-nums">{kpi.sub}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {/* Donut Chart: Zone Distribution */}
            <div className="lg:col-span-7 rounded-3xl border border-[#DCE6E0] bg-white p-6 space-y-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#1C2A25]">
                  Sebaran Triase Zona
                </h2>
                <p className="text-xs text-[#556A61] mt-0.5">
                  Persentase peserta berdasarkan hasil Zona Hijau, Kuning, dan Merah.
                </p>
              </div>
              <ZoneDonutChart
                hijau={stats.zoneCounts.hijau}
                kuning={stats.zoneCounts.kuning}
                merah={stats.zoneCounts.merah}
              />
            </div>

            {/* Gender & SDQ Distribution */}
            <div className="lg:col-span-5 rounded-3xl border border-[#DCE6E0] bg-white p-6 space-y-6">
              <div className="space-y-3">
                <h2 className="font-display text-xl font-bold text-[#1C2A25]">
                  Distribusi Gender
                </h2>
                {[
                  { label: 'Perempuan', count: stats.genderCounts.perempuan, color: '#3B6B5C' },
                  { label: 'Laki-laki', count: stats.genderCounts['laki-laki'], color: '#4B82A3' },
                ].map((g) => {
                  const pct = totalGender > 0 ? Math.round((g.count / totalGender) * 100) : 0;
                  return (
                    <div key={g.label} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold text-[#1C2A25]">
                        <span>{g.label}</span>
                        <span className="tabular-nums">
                          {g.count} peserta ({pct}%)
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#EDF2EF] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${pct}%`, backgroundColor: g.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-[#E7EEEA] space-y-2">
                <div className="text-sm font-bold text-[#1C2A25]">
                  Klasifikasi SDQ Remaja (Skrining Lengkap)
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[
                    { label: 'Normal', count: stats.sdqCounts.Normal, text: 'text-[#1C5A3C]', bg: 'bg-[#EAF5EE]' },
                    { label: 'Borderline', count: stats.sdqCounts.Borderline, text: 'text-[#785210]', bg: 'bg-[#FDF5E4]' },
                    { label: 'Abnormal', count: stats.sdqCounts.Abnormal, text: 'text-[#892C27]', bg: 'bg-[#FCEBEA]' },
                  ].map((item) => (
                    <div key={item.label} className={`rounded-xl p-2.5 ${item.bg}`}>
                      <div className={`font-display text-xl font-extrabold tabular-nums ${item.text}`}>
                        {item.count}
                      </div>
                      <div className={`text-[11px] font-semibold ${item.text}`}>{item.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Recent screenings table */}
          <section className="rounded-3xl border border-[#DCE6E0] bg-white overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E7EEEA]">
              <h2 className="font-display text-lg font-bold text-[#1C2A25]">
                Aktivitas Skrining Terbaru
              </h2>
            </div>
            {dashboard.recentScreenings.length === 0 ? (
              <div className="px-6 py-8 text-center text-sm text-[#556A61]">
                Belum ada peserta yang menyelesaikan skrining.
              </div>
            ) : (
              <div className="divide-y divide-[#E7EEEA]">
                {dashboard.recentScreenings.map((item) => (
                  <div
                    key={item.id}
                    className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-2 text-sm"
                  >
                    <div className="flex items-center gap-2 text-xs sm:text-sm">
                      <span className="font-semibold text-[#1C2A25]">
                        {item.type === 'cepat' ? 'Evaluasi 3 Menit' : 'Skrining Lengkap'}
                      </span>
                      <span className="text-[#889B93]">·</span>
                      <span className="text-[#4F635B]">
                        {item.gender === 'perempuan' ? 'Putri' : 'Putra'}
                      </span>
                      {item.sdqShortCategory && (
                        <>
                          <span className="text-[#889B93]">·</span>
                          <span className="text-[#4F635B]">SDQ {item.sdqShortCategory}</span>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      <span
                        className={`font-bold ${
                          item.zone === 'hijau'
                            ? 'text-[#1C5A3C]'
                            : item.zone === 'kuning'
                              ? 'text-[#785210]'
                              : 'text-[#892C27]'
                        }`}
                      >
                        Zona {item.zone[0].toUpperCase() + item.zone.slice(1)}
                      </span>
                      <span className="text-[#5A6E66] tabular-nums">
                        {new Date(item.createdAt).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: UNIFIED INBOX */}
      {tab === 'inbox' && dashboard && (
        <div className="space-y-5 animate-gentle-fade">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setInboxTab('tickets')}
              className={`min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 border cursor-pointer transition-colors ${
                inboxTab === 'tickets'
                  ? 'bg-[#EDF4F0] border-[#3B6B5C] text-[#17332A]'
                  : 'bg-white border-[#DCE6E0] text-[#4F635B] hover:bg-[#F4F8F6]'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span>Tiket Konsultasi ({dashboard.bookings.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setInboxTab('secret')}
              className={`min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 border cursor-pointer transition-colors ${
                inboxTab === 'secret'
                  ? 'bg-[#EDF4F8] border-[#356783] text-[#163649]'
                  : 'bg-white border-[#DCE6E0] text-[#4F635B] hover:bg-[#F4F8FB]'
              }`}
            >
              <EyeOff className="w-4 h-4" />
              <span>Pesan Anonim ({dashboard.secretMessages.length})</span>
            </button>
          </div>

          {inboxTab === 'tickets' && (
            <section className="rounded-3xl border border-[#DCE6E0] bg-white overflow-hidden">
              {dashboard.bookings.length === 0 ? (
                <div className="px-6 py-12 text-center space-y-1">
                  <p className="text-sm font-semibold text-[#1C2A25]">Belum ada tiket konsultasi</p>
                  <p className="text-xs text-[#556A61]">
                    Tiket yang dikirim peserta dari Jalur Terbuka lengkap dengan nomor WhatsApp akan muncul di sini.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#E7EEEA]">
                  {dashboard.bookings.map((b) => {
                    const delivery = b.emailDelivery ? DELIVERY_LABEL[b.emailDelivery.status] : null;
                    const waDigits = b.phoneNumber.replace(/[^\d]/g, '').replace(/^0/, '62');
                    return (
                      <div key={b.id} className="p-5 sm:p-6 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[#556A61]">
                              <span className="font-bold text-[#1C2A25]">{b.ticketCode}</span>
                              <span>·</span>
                              <span>{b.counselorType === 'guru_bk' ? 'Guru BK' : 'PIK-R'}</span>
                              <span>·</span>
                              <span>
                                {new Date(b.createdAt).toLocaleDateString('id-ID', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                })}
                              </span>
                              {delivery && (
                                <>
                                  <span>·</span>
                                  <span className={`font-semibold ${delivery.className}`}>
                                    {delivery.label}
                                  </span>
                                </>
                              )}
                            </div>
                            <h3 className="text-base font-bold text-[#1C2A25]">
                              {b.nickname} ({b.grade}) — {b.topic}
                            </h3>
                          </div>

                          <button
                            type="button"
                            onClick={async () => {
                              if (!token) return;
                              const nextStatus = b.status === 'terjadwal' ? 'selesai' : 'terjadwal';
                              await updateAdminBookingStatus(token, b.id, nextStatus);
                              await loadDashboard(token);
                            }}
                            className={`min-h-[38px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
                              b.status === 'selesai'
                                ? 'bg-[#EAF5EE] border-[#B6D8C3] text-[#1C5A3C]'
                                : 'bg-white border-[#CFDCD5] text-[#32463E] hover:bg-[#EDF4F0]'
                            }`}
                          >
                            {b.status === 'selesai' && <Check className="w-3.5 h-3.5" />}
                            <span>{b.status === 'selesai' ? 'Selesai' : 'Tandai Selesai'}</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-2xl bg-[#F7FAF8] border border-[#E2EAE6] p-3.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-[#3F534B]">
                              <Phone className="w-3.5 h-3.5 text-[#3B6B5C]" />
                              No. Telepon / WA:
                              <strong className="text-[#1C2A25] tabular-nums">{b.phoneNumber}</strong>
                            </span>
                            <a
                              href={`https://wa.me/${waDigits}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[#3B6B5C] font-semibold hover:underline whitespace-nowrap"
                            >
                              Hubungi WA
                            </a>
                          </div>
                          <div className="text-[#3F534B]">
                            Jadwal: <strong className="text-[#1C2A25]">{b.preferredDay}, {b.preferredSlot}</strong>
                          </div>
                          {b.zoneSummary && (
                            <div className="sm:col-span-2 text-[#3F534B]">
                              Status Zona: <strong className="text-[#1C2A25]">{b.zoneSummary}</strong>
                            </div>
                          )}
                          {b.contactNote && (
                            <div className="sm:col-span-2 text-[#3F534B]">
                              Catatan peserta: {b.contactNote}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {inboxTab === 'secret' && (
            <section className="rounded-3xl border border-[#DCE6E0] bg-white overflow-hidden">
              {dashboard.secretMessages.length === 0 ? (
                <div className="px-6 py-12 text-center space-y-1">
                  <p className="text-sm font-semibold text-[#1C2A25]">Belum ada pesan anonim</p>
                  <p className="text-xs text-[#556A61]">
                    Cerita anonim yang dikirim melalui Mode Secret akan tampil di sini secara aman.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#E7EEEA]">
                  {dashboard.secretMessages.map((msg) => {
                    const risk = RISK_LABEL[msg.riskLevel];
                    const delivery = msg.emailDelivery
                      ? DELIVERY_LABEL[msg.emailDelivery.status]
                      : null;
                    return (
                      <div
                        key={msg.id}
                        className={`p-5 sm:p-6 space-y-3 ${
                          msg.riskLevel === 'kritis' && !msg.handled ? 'bg-[#FCEBEA]/35' : ''
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[#556A61]">
                              <span className="font-bold text-[#1C2A25]">{msg.ticketCode}</span>
                              <span>·</span>
                              <span className="font-semibold text-[#356783]">{msg.alias}</span>
                              <span>·</span>
                              <span className={`font-bold ${risk.className}`}>{risk.text}</span>
                              <span>·</span>
                              <span>
                                {new Date(msg.createdAt).toLocaleDateString('id-ID', {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                })}
                              </span>
                              {delivery && (
                                <>
                                  <span>·</span>
                                  <span className={`font-semibold ${delivery.className}`}>
                                    {delivery.label}
                                  </span>
                                </>
                              )}
                            </div>
                            <h3 className="text-sm font-bold text-[#1C2A25]">{msg.topic}</h3>
                          </div>

                          <button
                            type="button"
                            onClick={async () => {
                              if (!token) return;
                              await updateAdminMessage(token, msg.id, { handled: !msg.handled });
                              await loadDashboard(token);
                            }}
                            className={`min-h-[38px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 ${
                              msg.handled
                                ? 'bg-[#EAF5EE] border-[#B6D8C3] text-[#1C5A3C]'
                                : 'bg-white border-[#CFDCD5] text-[#32463E] hover:bg-[#EDF4F0]'
                            }`}
                          >
                            {msg.handled && <Check className="w-3.5 h-3.5" />}
                            <span>{msg.handled ? 'Sudah Ditangani' : 'Tandai Ditangani'}</span>
                          </button>
                        </div>

                        <p className="text-sm text-[#1C2A25] leading-relaxed whitespace-pre-line">
                          {msg.content}
                        </p>

                        {(msg.zoneSummary || msg.matchedKeywords.length > 0) && (
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#4F635B]">
                            {msg.zoneSummary && (
                              <span>
                                Zona: <strong className="text-[#1C2A25]">{msg.zoneSummary}</strong>
                              </span>
                            )}
                            {msg.matchedKeywords.length > 0 && (
                              <span className={risk.className}>
                                Kata kunci: <strong>{msg.matchedKeywords.join(', ')}</strong>
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* TAB 3: EMAIL RECIPIENTS CRUD */}
      {tab === 'emails' && dashboard && (
        <div className="space-y-6 animate-gentle-fade">
          <section className="rounded-3xl border border-[#DCE6E0] bg-white p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-[#1C2A25]">
                  Daftar Email Penerima Kotak Masuk
                </h2>
                <p className="text-xs text-[#4F635B] mt-1 leading-relaxed">
                  Setiap pesan anonim dan tiket konsultasi baru akan otomatis diteruskan ke seluruh email aktif di daftar ini. Hanya Pemilik Web yang dapat melihat dan mengubah daftar ini.
                </p>
              </div>
              <button
                type="button"
                disabled={testingEmail}
                onClick={handleTestEmail}
                className="min-h-[42px] px-4 rounded-xl border border-[#C9D8D0] bg-[#FAF6EE] text-xs font-semibold text-[#354640] inline-flex items-center gap-2 hover:bg-[#F1EAD9] disabled:opacity-60 cursor-pointer shrink-0 whitespace-nowrap"
              >
                {testingEmail ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>Uji Pengiriman</span>
              </button>
            </div>

            <div
              className={`rounded-2xl border px-4 py-3 text-xs leading-relaxed ${
                dashboard.emailProvider.configured
                  ? 'border-[#B6D8C3] bg-[#EAF5EE] text-[#1C5A3C]'
                  : 'border-[#E8CFA0] bg-[#FDF5E4] text-[#785210]'
              }`}
            >
              <strong>Layanan Email Server:</strong> {dashboard.emailProvider.label}
              {!dashboard.emailProvider.configured && (
                <span>
                  . Seluruh pesan tetap tersimpan aman di Kotak Masuk Admin. Tambahkan{' '}
                  <strong>RESEND_API_KEY</strong> (dan opsional <strong>EMAIL_FROM</strong>) atau{' '}
                  <strong>FORMSPREE_ENDPOINT</strong> di pengaturan Secrets untuk pengiriman email keluar otomatis.
                </span>
              )}
            </div>

            {emailActionMsg && (
              <div className="rounded-xl border border-[#B6D8C3] bg-[#EAF5EE] px-4 py-2.5 text-xs font-medium text-[#1C5A3C]">
                {emailActionMsg}
              </div>
            )}
            {emailActionErr && (
              <div className="rounded-xl border border-[#E6BAB7] bg-[#FCEBEA] px-4 py-2.5 text-xs font-medium text-[#892C27]">
                {emailActionErr}
              </div>
            )}

            <form
              onSubmit={handleAddRecipient}
              className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2"
            >
              <input
                type="email"
                required
                placeholder="Contoh: gurubk@sekolah.sch.id"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="sm:col-span-5 min-h-[44px] rounded-xl border border-[#CFDCD5] px-4 text-sm bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#3B6B5C]"
              />
              <input
                type="text"
                placeholder="Label (mis. Koordinator BK)"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                className="sm:col-span-4 min-h-[44px] rounded-xl border border-[#CFDCD5] px-4 text-sm bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#3B6B5C]"
              />
              <button
                type="submit"
                className="sm:col-span-3 min-h-[44px] px-4 rounded-xl bg-[#3B6B5C] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#2F574A] cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Email</span>
              </button>
            </form>
          </section>

          <section className="rounded-3xl border border-[#DCE6E0] bg-white overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E7EEEA] flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#1C2A25]">
                Email Terdaftar ({dashboard.emailRecipients.length})
              </h3>
              <span className="text-xs text-[#556A61] tabular-nums">
                {dashboard.emailRecipients.filter((r) => r.active).length} aktif
              </span>
            </div>

            {dashboard.emailRecipients.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-[#556A61]">
                Belum ada alamat email tujuan. Tambahkan satu atau beberapa email di formulir atas.
              </div>
            ) : (
              <div className="divide-y divide-[#E7EEEA]">
                {dashboard.emailRecipients.map((r) => (
                  <div
                    key={r.id}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-bold text-[#1C2A25]">{r.email}</div>
                      <div className="text-xs text-[#556A61] mt-0.5">
                        {r.label} · {r.active ? 'Aktif menerima pesan' : 'Dijeda sementara'}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleToggleRecipient(r.id, !r.active)}
                        className={`min-h-[38px] px-3.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                          r.active
                            ? 'bg-[#EAF5EE] border-[#B6D8C3] text-[#1C5A3C]'
                            : 'bg-white border-[#CFDCD5] text-[#4F635B] hover:bg-[#EDF4F0]'
                        }`}
                      >
                        {r.active ? 'Aktif' : 'Aktifkan'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteRecipient(r.id)}
                        aria-label={`Hapus ${r.email}`}
                        className="min-h-[38px] min-w-[38px] rounded-xl border border-[#E6BAB7] bg-[#FCEBEA] text-[#892C27] inline-flex items-center justify-center hover:bg-[#F7DCDA] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
