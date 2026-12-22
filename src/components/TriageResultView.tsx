import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  HeartHandshake,
  Pause,
  Play,
  Printer,
  RotateCcw,
  Share2,
  ShieldAlert,
  Utensils,
  Wind,
} from 'lucide-react';
import type { ScreeningResult, TriageZone } from '../types';
import { loadTtdChecks, saveTtdChecks } from '../utils/storage';
import { CatMascot, type CatMood } from './CatMascot';

interface TriageResultViewProps {
  result: ScreeningResult;
  onRetake: () => void;
  onOpenCurhat: () => void;
  onBackHome: () => void;
}

const ZONE_STYLE: Record<
  TriageZone,
  {
    bg: string;
    border: string;
    text: string;
    label: string;
    icon: typeof CheckCircle2;
    catMood: CatMood;
    catLine: string;
  }
> = {
  hijau: {
    bg: 'bg-[#EAF5EE]',
    border: 'border-[#B6D8C3]',
    text: 'text-[#1C5A3C]',
    label: 'Zona Hijau · Kondisi Baik / Aman',
    icon: CheckCircle2,
    catMood: 'happy',
    catLine: 'Mochi ikut senang! Pertahankan kebiasaan baikmu setiap hari.',
  },
  kuning: {
    bg: 'bg-[#FDF5E4]',
    border: 'border-[#E8CFA0]',
    text: 'text-[#785210]',
    label: 'Zona Kuning · Perlu Perhatian / Pencegahan',
    icon: AlertTriangle,
    catMood: 'concerned',
    catLine: 'Yuk pelan-pelan perbaiki bareng Mochi dari dua aksi kecil di bawah.',
  },
  merah: {
    bg: 'bg-[#FCEBEA]',
    border: 'border-[#E6BAB7]',
    text: 'text-[#892C27]',
    label: 'Zona Merah · Risiko Tinggi / Perlu Pendampingan',
    icon: ShieldAlert,
    catMood: 'care',
    catLine: 'Mochi ada di sampingmu. Kamu tidak harus melewati ini sendirian.',
  },
};

const WEEK_LABELS = ['Mgg 1', 'Mgg 2', 'Mgg 3', 'Mgg 4'];

export function TriageResultView({
  result,
  onRetake,
  onOpenCurhat,
  onBackHome,
}: TriageResultViewProps) {
  const z = ZONE_STYLE[result.zone];
  const ZoneIcon = z.icon;

  // Interactive 2-minute box breathing timer (4-4-4)
  const [breathingOpen, setBreathingOpen] = useState(false);
  const [running, setRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(120);

  // Interactive TTD weekly checklist
  const [ttdChecks, setTtdChecks] = useState<Record<string, boolean>>(() => loadTtdChecks());
  const [copiedSummary, setCopiedSummary] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const elapsed = 120 - secondsLeft;
  const phaseIndex = Math.floor((elapsed % 12) / 4);
  const phaseText =
    secondsLeft === 0
      ? 'Selesai — rasakan tubuhmu lebih rileks'
      : ['Tarik napas pelan (4 detik)', 'Tahan lembut (4 detik)', 'Hembuskan perlahan (4 detik)'][phaseIndex];

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  const toggleTtdWeek = (weekKey: string) => {
    const next = { ...ttdChecks, [weekKey]: !ttdChecks[weekKey] };
    setTtdChecks(next);
    saveTtdChecks(next);
  };

  const handleShareSummary = async () => {
    const summaryText = `Ringkasan Sehati Remaja (${result.type === 'cepat' ? 'Evaluasi 3 Menit' : 'Skrining Lengkap'}): ${z.label}\n• Aksi Mental: ${result.mentalHabit.title}\n• Aksi Gizi: ${result.nutritionHabit.title}`;
    try {
      await navigator.clipboard.writeText(summaryText);
    } catch {
      // fallback silently
    }
    setCopiedSummary(true);
    window.setTimeout(() => setCopiedSummary(false), 2600);
  };

  const formattedDate = new Date(result.createdAt).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-gentle-fade">
      {/* Triage Zone Banner */}
      <section className={`rounded-3xl border ${z.border} ${z.bg} p-6 md:p-9`}>
        <div className="flex flex-col md:flex-row md:items-center gap-5 md:gap-7">
          <div className="flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className={`inline-flex items-center gap-2 text-sm font-semibold ${z.text}`}>
                <ZoneIcon className="w-5 h-5 shrink-0" />
                <span>{z.label}</span>
              </div>
              <span className="text-xs text-[#4A5E56] tabular-nums">
                {result.type === 'cepat' ? 'Evaluasi 3 Menit' : 'Skrining Komprehensif'} · {result.gender === 'perempuan' ? 'Putri' : 'Putra'} · {formattedDate}
              </span>
            </div>

            <h1 className="font-display text-2xl md:text-4xl text-[#1C2A25] leading-tight">
              {result.headline}
            </h1>
            <p className="mt-3 text-[15px] text-[#354640] leading-relaxed max-w-2xl">
              {result.summary}
            </p>
          </div>

          <div className="flex md:flex-col items-center gap-3 md:w-40 shrink-0">
            <CatMascot mood={z.catMood} size="lg" variant="avatar" />
            <p className={`text-xs md:text-center font-medium leading-snug ${z.text}`}>
              {z.catLine}
            </p>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-black/10 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <div className="text-xs text-[#4F635B]">Ringkasan Triase</div>
            <div className="font-semibold text-[#1C2A25] mt-0.5 tabular-nums">{result.totalScoreLabel}</div>
          </div>
          <div>
            <div className="text-xs text-[#4F635B]">Fokus Mental</div>
            <div className="font-semibold text-[#1C2A25] mt-0.5 tabular-nums">{result.mentalScoreLabel}</div>
          </div>
          <div>
            <div className="text-xs text-[#4F635B]">Fokus Gizi</div>
            <div className="font-semibold text-[#1C2A25] mt-0.5 tabular-nums">{result.nutritionScoreLabel}</div>
          </div>
        </div>

        {result.redFlags.length > 0 && (
          <div className="mt-5 pt-4 border-t border-black/10">
            <div className={`text-xs font-semibold mb-1.5 ${z.text}`}>Catatan prioritas yang perlu diperhatikan:</div>
            <ul className="space-y-1 text-sm text-[#354640] list-disc list-inside">
              {result.redFlags.map((flag, i) => (
                <li key={i}>{flag}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Priority Support Banner for Red Zone (links to Ruang Curhat, no emergency hotline) */}
      {result.zone === 'merah' && (
        <section className="rounded-2xl border border-[#E6BAB7] bg-white p-5 md:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[#892C27]">Langkah pendampingan yang disarankan</h2>
            <p className="text-sm text-[#4F635B] leading-relaxed">
              Bercerita kepada Guru BK atau konselor sebaya PIK-R melalui Ruang Curhat dapat membantumu merasa lebih tenang dan ditemani.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenCurhat}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#3B6B5C] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#2F574A] cursor-pointer whitespace-nowrap"
            >
              <HeartHandshake className="w-4 h-4" />
              <span>Buka Ruang Curhat</span>
            </button>
          </div>
        </section>
      )}

      {/* Dual Action Micro-Habits */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-2xl text-[#1C2A25]">Rekomendasi Aksi Ganda</h2>
          <p className="text-sm text-[#4F635B] mt-1">
            Mulai dari dua kebiasaan kecil saja—satu untuk menenangkan pikiran dan satu untuk menguatkan tubuh.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
          {/* Mental Micro-Habit */}
          <div className="rounded-3xl border border-[#CFDFE9] bg-[#F4F9FC] p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#356783] mb-3">
                <span className="inline-flex items-center gap-1.5">
                  <Wind className="w-4 h-4" />
                  1 Kebiasaan Kecil Kesehatan Mental
                </span>
                <span>{result.mentalHabit.duration}</span>
              </div>
              <h3 className="text-lg font-semibold text-[#1C2A25]">{result.mentalHabit.title}</h3>
              <p className="mt-2 text-sm text-[#3F535E] leading-relaxed">{result.mentalHabit.action}</p>
            </div>

            {result.mentalHabit.hasBreathingTimer && (
              <div className="mt-5 pt-4 border-t border-[#D3E2EB]">
                {!breathingOpen ? (
                  <button
                    type="button"
                    onClick={() => setBreathingOpen(true)}
                    className="min-h-[44px] w-full rounded-xl bg-[#356783] text-white text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[#29536B] transition-colors cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                    <span>Mulai Relaksasi Napas 2 Menit</span>
                  </button>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[#2A536A]">{phaseText}</span>
                      <span className="font-display text-base font-bold text-[#1C2A25] tabular-nums">
                        {formatTime(secondsLeft)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#DCE8F0] overflow-hidden">
                      <div
                        className="h-full bg-[#356783] transition-all duration-500"
                        style={{ width: `${Math.round(((120 - secondsLeft) / 120) * 100)}%` }}
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setRunning((r) => !r)}
                        className="flex-1 min-h-[40px] rounded-xl bg-[#356783] text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-[#29536B] cursor-pointer"
                      >
                        {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        <span>{running ? 'Jeda' : secondsLeft === 120 ? 'Mulai' : 'Lanjutkan'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRunning(false);
                          setSecondsLeft(120);
                        }}
                        className="min-h-[40px] px-3.5 rounded-xl border border-[#C3D6E2] bg-white text-xs font-medium text-[#2A536A] hover:bg-[#EAF2F7] cursor-pointer"
                      >
                        Ulangi
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Nutrition Micro-Habit */}
          <div className="rounded-3xl border border-[#D5E2DB] bg-[#F2F7F4] p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#2F574A] mb-3">
                <span className="inline-flex items-center gap-1.5">
                  <Utensils className="w-4 h-4" />
                  {result.gender === 'perempuan'
                    ? '1 Kebiasaan Kecil Gizi & TTD'
                    : '1 Kebiasaan Kecil Gizi & Stamina'}
                </span>
                <span>{result.nutritionHabit.duration}</span>
              </div>
              <h3 className="text-lg font-semibold text-[#1C2A25]">{result.nutritionHabit.title}</h3>
              <p className="mt-2 text-sm text-[#43564E] leading-relaxed">{result.nutritionHabit.action}</p>
            </div>

            {result.nutritionHabit.hasChecklist && (
              <div className="mt-5 pt-4 border-t border-[#D3E0D8]">
                <div className="text-xs font-medium text-[#2F574A] mb-2.5">
                  {result.nutritionHabit.checklistTitle ?? 'Checklist pengingat mingguan (4 minggu):'}
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {WEEK_LABELS.map((label, idx) => {
                    const key = `${result.gender}_week_${idx + 1}`;
                    const checked = Boolean(ttdChecks[key]);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggleTtdWeek(key)}
                        className={`min-h-[42px] rounded-xl border text-xs font-medium inline-flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                          checked
                            ? 'bg-[#3B6B5C] border-[#3B6B5C] text-white'
                            : 'bg-white border-[#C9D8D0] text-[#32463E] hover:bg-[#E7F0EB]'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5" />}
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Detailed Metrics Table */}
      <section className="rounded-3xl border border-[#DCE6E0] bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E7EEEA]">
          <h2 className="font-display text-xl text-[#1C2A25]">Rincian Indikator</h2>
        </div>
        <div className="divide-y divide-[#E7EEEA]">
          {result.metrics.map((m) => {
            const mz = ZONE_STYLE[m.zone];
            return (
              <div key={m.label} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5 max-w-xl">
                  <div className="text-sm font-semibold text-[#1C2A25]">{m.label}</div>
                  {m.note && <p className="text-xs text-[#556A61] leading-relaxed">{m.note}</p>}
                </div>
                <div className="flex sm:flex-col sm:items-end items-center justify-between gap-2 shrink-0">
                  <span className="text-sm font-bold text-[#1C2A25] tabular-nums">{m.value}</span>
                  <span className={`text-xs font-semibold ${mz.text}`}>{m.status}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SDQ 5-Subscale Breakdown if Comprehensive */}
      {result.sdqDetail && (
        <section className="rounded-3xl border border-[#DCE6E0] bg-white p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
            <h2 className="font-display text-xl text-[#1C2A25]">Profil 5 Sub-Skala SDQ</h2>
            <span className="text-xs text-[#556A61] tabular-nums">
              Total Kesulitan: {result.sdqDetail.totalDifficulties} / 40 ({result.sdqDetail.category})
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'Gejala Emosional', value: result.sdqDetail.emotional, max: 10, positive: false },
              { label: 'Masalah Perilaku', value: result.sdqDetail.conduct, max: 10, positive: false },
              { label: 'Hiperaktivitas', value: result.sdqDetail.hyperactivity, max: 10, positive: false },
              { label: 'Teman Sebaya', value: result.sdqDetail.peer, max: 10, positive: false },
              { label: 'Prososial (Kekuatan)', value: result.sdqDetail.prosocial, max: 10, positive: true },
            ].map((sub) => (
              <div key={sub.label} className="rounded-2xl bg-[#F7FAF8] border border-[#E2EAE6] p-4 space-y-2">
                <div className="text-xs text-[#4F635B]">{sub.label}</div>
                <div className="font-display text-2xl font-bold text-[#1C2A25] tabular-nums">
                  {sub.value}
                  <span className="text-xs text-[#6B7E76]"> / {sub.max}</span>
                </div>
                <div className="h-1.5 rounded-full bg-[#E1EAE5] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${sub.positive ? 'bg-[#3B6B5C]' : 'bg-[#356783]'}`}
                    style={{ width: `${(sub.value / sub.max) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-[#556A61] leading-relaxed">
            Total kesulitan dihitung dari jumlah 4 sub-skala kesulitan (Emosional + Perilaku + Hiperaktivitas + Teman Sebaya). Klasifikasi remaja adaptif: <strong>Normal (Stabil)</strong> 0–15, <strong>Borderline (Rentan / Butuh Dukungan Ringan)</strong> 16–19, <strong>Abnormal (Risiko Tinggi / Perlu Pendampingan Profesional)</strong> 20–40. Sub-skala Prososial menilai empati dan kepedulian.
          </p>
        </section>
      )}

      {/* Next Step Actions */}
      <div className="flex flex-wrap items-center gap-3 pt-2 no-print">
        <button
          type="button"
          onClick={onOpenCurhat}
          className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#3B6B5C] text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-[#2F574A] transition-colors cursor-pointer"
        >
          <HeartHandshake className="w-4 h-4" />
          <span>Lanjut ke Ruang Curhat</span>
        </button>

        <button
          type="button"
          onClick={handleShareSummary}
          className="min-h-[46px] px-4 py-2.5 rounded-xl border border-[#C9D8D0] bg-white text-sm font-medium text-[#1C2A25] inline-flex items-center gap-2 hover:bg-[#EDF4F0] transition-colors cursor-pointer"
        >
          {copiedSummary ? <Check className="w-4 h-4 text-[#1C5A3C]" /> : <Share2 className="w-4 h-4" />}
          <span>{copiedSummary ? 'Ringkasan Disalin' : 'Salin Ringkasan'}</span>
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-[46px] px-4 py-2.5 rounded-xl border border-[#C9D8D0] bg-white text-sm font-medium text-[#1C2A25] inline-flex items-center gap-2 hover:bg-[#EDF4F0] transition-colors cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          <span>Cetak / PDF</span>
        </button>

        <button
          type="button"
          onClick={onRetake}
          className="min-h-[46px] px-4 py-2.5 rounded-xl text-sm font-medium text-[#465A52] inline-flex items-center gap-1.5 hover:text-[#1C2A25] hover:bg-[#EDF4F0] transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Ulangi</span>
        </button>

        <button
          type="button"
          onClick={onBackHome}
          className="min-h-[46px] px-4 py-2.5 rounded-xl text-sm font-medium text-[#465A52] hover:text-[#1C2A25] transition-colors cursor-pointer sm:ml-auto"
        >
          Kembali ke Beranda
        </button>
      </div>
    </div>
  );
}
