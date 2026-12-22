import { useState } from 'react';
import {
  ArrowRight,
  Check,
  ClipboardList,
  Compass,
  HeartHandshake,
  Share2,
  Timer,
} from 'lucide-react';
import type { AppRoute, ScreeningResult } from '../types';
import { CatMascot } from './CatMascot';
import { SafeImage } from './SafeImage';

const HERO_IMG = '/src/assets/images/hero_sehati_remaja_1797953072946.jpg';
const NUTRITION_IMG = '/src/assets/images/wellness_nutrition_1797953072576.jpg';
const COUNSELING_IMG = '/src/assets/images/counseling_space_1797953072389.jpg';

interface HomeViewProps {
  history: ScreeningResult[];
  onNavigate: (route: AppRoute) => void;
  onViewResult: (result: ScreeningResult) => void;
}

const ZONE_TEXT: Record<string, { label: string; className: string }> = {
  hijau: { label: 'Zona Hijau', className: 'text-[#1C5A3C]' },
  kuning: { label: 'Zona Kuning', className: 'text-[#785210]' },
  merah: { label: 'Zona Merah', className: 'text-[#892C27]' },
};

export function HomeView({ history, onNavigate, onViewResult }: HomeViewProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyQuickLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}?mode=cepat`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    }
  };

  const latest = history[0];

  return (
    <div className="space-y-12 md:space-y-16 animate-gentle-fade">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center py-2 lg:py-4">
          <p className="text-xs md:text-sm text-[#356783] font-medium mb-3">
            Ruang kesehatan remaja · Putri &amp; putra · Tanpa login
          </p>
          <h1 className="font-display text-[clamp(2.15rem,4.5vw,3.45rem)] leading-[1.12] tracking-[-0.02em] text-[#1C2A25] max-w-2xl">
            Kenali kabar tubuh dan hatimu dalam 3 menit
          </h1>
          <p className="mt-4 text-[15px] md:text-base text-[#465A52] leading-relaxed max-w-xl">
            Cek cepat tingkat stres, pola tidur, gizi, dan kesehatan reproduksi sesuai profilmu langsung dari ponsel. Dapatkan status zona serta dua aksi kecil yang mudah dilakukan hari ini.
          </p>

          {/* Mochi Mascot Greeting */}
          <CatMascot
            mood="happy"
            size="sm"
            tone="cream"
            title="Hai, aku Mochi — teman skriningmu!"
            message="Aku bakal menemani di setiap langkah, menyemangati saat mengisi kuesioner, dan mengingatkan dengan lembut kalau ada pertanyaan yang terlewat."
            className="mt-5 max-w-xl"
          />

          <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('quick')}
              className="min-h-[48px] px-6 py-3 rounded-xl bg-[#3B6B5C] text-white text-sm md:text-[15px] font-medium inline-flex items-center justify-center gap-2 hover:bg-[#2F574A] active:scale-[0.99] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#3B6B5C]"
            >
              <Timer className="w-4 h-4 shrink-0" />
              <span>Mulai Evaluasi 3 Menit</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('comprehensive')}
              className="min-h-[48px] px-5 py-3 rounded-xl border border-[#C9D8D0] bg-white text-[#1C2A25] text-sm md:text-[15px] font-medium inline-flex items-center justify-center gap-2 hover:bg-[#EDF4F0] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B6B5C]"
            >
              <ClipboardList className="w-4 h-4 shrink-0 text-[#3B6B5C]" />
              <span>Skrining Lengkap 5 Tahap</span>
            </button>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#556A61]">
            <button
              type="button"
              onClick={handleCopyQuickLink}
              className="inline-flex items-center gap-1.5 text-[#356783] hover:text-[#23485E] font-medium transition-colors cursor-pointer py-1"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Tautan WhatsApp disalin</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Salin tautan cepat untuk grup WhatsApp</span>
                </>
              )}
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onNavigate('guide')}
              className="inline-flex items-center gap-1.5 hover:text-[#1C2A25] transition-colors cursor-pointer py-1"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Lihat arsitektur &amp; logika skor</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="h-full min-h-[260px] lg:min-h-[380px] rounded-3xl overflow-hidden border border-[#DCE6E0] bg-[#EDF4F0]">
            <SafeImage
              src={HERO_IMG}
              alt="Sudut belajar tenang dengan buku catatan sage green, teh hangat, dan cahaya pagi"
              fallbackLabel="Ruang tenang Sehati Remaja"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Latest saved result strip if available */}
      {latest && (
        <section
          aria-label="Riwayat evaluasi terakhir"
          className="rounded-2xl border border-[#DCE6E0] bg-white px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#556A61]">
              <span>Hasil terakhirmu</span>
              <span aria-hidden="true">·</span>
              <span>{latest.type === 'cepat' ? 'Evaluasi 3 Menit' : 'Skrining Lengkap'}</span>
              <span aria-hidden="true">·</span>
              <span className={`font-semibold ${ZONE_TEXT[latest.zone].className}`}>
                {ZONE_TEXT[latest.zone].label}
              </span>
            </div>
            <p className="text-sm font-medium text-[#1C2A25]">
              Aksi ganda aktif: {latest.mentalHabit.title} &amp; {latest.nutritionHabit.title}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onViewResult(latest)}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-[#C9D8D0] text-sm font-medium text-[#1C2A25] hover:bg-[#EDF4F0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Buka Ringkasan
          </button>
        </section>
      )}

      {/* Three Main Pathways */}
      <section className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 border-b border-[#DCE6E0] pb-4">
          <div>
            <h2 className="font-display text-2xl md:text-3xl text-[#1C2A25]">
              Pilih langkah yang paling pas hari ini
            </h2>
            <p className="text-sm text-[#4F635B] mt-1">
              Semua jalur dirancang ringan di ponsel dan langsung memberikan rekomendasi aksi yang membumi.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {/* Card 1: Quick */}
          <button
            type="button"
            onClick={() => onNavigate('quick')}
            className="text-left group rounded-3xl border border-[#DCE6E0] bg-white p-6 flex flex-col justify-between hover:border-[#9EB7AA] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B6B5C]"
          >
            <div>
              <p className="text-xs text-[#556A61] mb-3 tabular-nums">01 · 3 menit · Tanpa login</p>
              <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#EDF4F8] mb-5 flex flex-col justify-between p-5 border border-[#D7E4EC]">
                <div className="flex items-center justify-between text-[#356783]">
                  <Timer className="w-6 h-6" strokeWidth={1.7} />
                  <span className="text-xs font-semibold tabular-nums">6 pertanyaan</span>
                </div>
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-[#284D63] border-b border-[#D1E0E9] pb-1.5">
                    <span>Kondisi mental &amp; tidur</span>
                    <span className="font-semibold tabular-nums">3 soal</span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#284D63] border-b border-[#D1E0E9] pb-1.5">
                    <span>Beban ganda gizi &amp; TTD</span>
                    <span className="font-semibold tabular-nums">3 soal</span>
                  </div>
                  <div className="text-xs text-[#456B82]">
                    Langsung keluar Zona Hijau, Kuning, atau Merah.
                  </div>
                </div>
              </div>
              <h3 className="text-lg font-semibold text-[#1C2A25] group-hover:text-[#2F574A] transition-colors">
                Evaluasi Terpadu 3 Menit
              </h3>
              <p className="mt-2 text-sm text-[#4F635B] leading-relaxed">
                Cek kilat ramah tautan WhatsApp untuk memetakan stres harian, jam tidur, paparan gawai, sarapan, minuman manis, dan 5L/TTD sesuai gender.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-[#3B6B5C]">
              Mulai sekarang <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </button>

          {/* Card 2: Comprehensive */}
          <button
            type="button"
            onClick={() => onNavigate('comprehensive')}
            className="text-left group rounded-3xl border border-[#DCE6E0] bg-white p-6 flex flex-col justify-between hover:border-[#9EB7AA] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B6B5C]"
          >
            <div>
              <p className="text-xs text-[#556A61] mb-3 tabular-nums">02 · 10–12 menit · 5 modul</p>
              <div className="aspect-[4/3] rounded-2xl overflow-hidden mb-5 border border-[#E2EAE6] bg-[#EDF4F0]">
                <SafeImage
                  src={NUTRITION_IMG}
                  alt="Bekal makan siang sehat berisi nasi, tempe, telur rebus, sayur hijau, buah, dan botol air biru pastel"
                  fallbackLabel="Gizi & kesehatan remaja"
                  className="w-full h-full object-cover"
                />
              </div>
              <h3 className="text-lg font-semibold text-[#1C2A25] group-hover:text-[#2F574A] transition-colors">
                Skrining Komprehensif
              </h3>
              <p className="mt-2 text-sm text-[#4F635B] leading-relaxed">
                Kuesioner bertahap mencakup Sosiodemografi &amp; IMT otomatis, IPAQ, FFQ, Kesehatan Reproduksi adaptif sesuai gender, serta SDQ remaja 25 item.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-[#3B6B5C]">
              Buka 5 tahap <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </button>

          {/* Card 3: Ruang Curhat */}
          <button
            type="button"
            onClick={() => onNavigate('curhat')}
            className="text-left group rounded-3xl border border-[#DCE6E0] bg-white p-6 flex flex-col justify-between hover:border-[#9EB7AA] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B6B5C]"
          >
            <div>
              <p className="text-xs text-[#556A61] mb-3 tabular-nums">03 · 2 jalur · Filter keamanan</p>
              <div className="aspect-[4/3] rounded-2xl overflow-hidden mb-5 border border-[#E2EAE6] bg-[#EDF4F0]">
                <SafeImage
                  src={COUNSELING_IMG}
                  alt="Ruang konseling sekolah tenang dengan dua kursi sage green dan tirai putih terang"
                  fallbackLabel="Ruang Curhat Dua Jalur"
                  className="w-full h-full object-cover"
                />
              </div>
              <h3 className="text-lg font-semibold text-[#1C2A25] group-hover:text-[#2F574A] transition-colors">
                Ruang Curhat Dua Jalur
              </h3>
              <p className="mt-2 text-sm text-[#4F635B] leading-relaxed">
                Pilih Jalur Terbuka bersama Guru BK / konselor sebaya PIK-R, atau Mode Secret anonim dengan deteksi otomatis kata kunci berisiko.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-[#3B6B5C]">
              Masuk ruang aman <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </button>
        </div>
      </section>

      {/* Quiet Reassurance Strip */}
      <section className="rounded-3xl bg-[#EDF4F0] border border-[#D5E2DB] p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#2F574A]">
            <HeartHandshake className="w-4 h-4" />
            <span>Pendampingan Empatis &amp; Edukatif</span>
          </div>
          <h2 className="font-display text-2xl text-[#1C2A25]">
            Bukan diagnosis medis, melainkan peta awal untuk merawat diri
          </h2>
          <p className="text-sm text-[#465A52] leading-relaxed">
            Hasil skriningmu bersifat edukatif sebagai langkah awal mengenali kondisi tubuh dan emosi. Jika hasilmu berada di Zona Merah atau kamu sedang ingin ditemani bercerita, silakan gunakan Ruang Curhat untuk terhubung dengan Guru BK atau konselor sebaya PIK-R.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('guide')}
          className="min-h-[46px] px-5 py-2.5 rounded-xl bg-white border border-[#C9D8D0] text-sm font-medium text-[#1C2A25] hover:bg-[#F7FAF8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Pelajari Logika Zona
        </button>
      </section>
    </div>
  );
}
