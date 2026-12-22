import { ArrowRight } from 'lucide-react';
import type { AppRoute } from '../types';

interface ArchitectureGuideViewProps {
  onNavigate: (route: AppRoute) => void;
}

export function ArchitectureGuideView({ onNavigate }: ArchitectureGuideViewProps) {
  return (
    <div className="max-w-4xl mx-auto space-y-10 animate-gentle-fade">
      <div>
        <p className="text-xs font-medium text-[#356783] mb-1">Dokumentasi Sistem Prototipe</p>
        <h1 className="font-display text-2xl md:text-4xl text-[#1C2A25]">
          Arsitektur Halaman &amp; Logika Skoring Zona
        </h1>
        <p className="text-sm text-[#4F635B] mt-2 leading-relaxed max-w-2xl">
          Ringkasan struktur navigasi (Sitemap &amp; User Flow) serta rumus klasifikasi otomatis Zona Hijau, Kuning, dan Merah yang berjalan langsung di dalam aplikasi ini.
        </p>
      </div>

      {/* 1. SITEMAP & USER FLOW */}
      <section className="rounded-3xl border border-[#DCE6E0] bg-white p-6 md:p-8 space-y-6">
        <div>
          <h2 className="font-display text-2xl text-[#1C2A25]">1. Sitemap &amp; Alur Pengguna</h2>
          <p className="text-sm text-[#4F635B] mt-1">
            Setiap jalur bermuara pada Triase Zona + Rekomendasi Aksi Ganda serta terhubung dengan Ruang Curhat &amp; Dasbor Pemilik Web.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-stretch">
          <div className="rounded-2xl border border-[#D5E2DB] bg-[#F2F7F4] p-4 space-y-2">
            <div className="text-xs font-semibold text-[#3B6B5C]">Tahap 01 · Masuk</div>
            <div className="text-sm font-bold text-[#1C2A25]">Beranda &amp; Tautan WA</div>
            <p className="text-xs text-[#4F635B] leading-relaxed">
              Akses langsung via beranda atau tautan kilat <span className="font-semibold text-[#1C2A25]">?mode=cepat</span> tanpa login. Semua pilihan dimulai kosong dan ramah di ponsel.
            </p>
          </div>

          <div className="rounded-2xl border border-[#CFDFE9] bg-[#F2F8FC] p-4 space-y-2">
            <div className="text-xs font-semibold text-[#356783]">Tahap 02 · Skrining</div>
            <div className="text-sm font-bold text-[#1C2A25]">Dua Pilihan Alur</div>
            <ul className="text-xs text-[#4F635B] space-y-1.5 leading-relaxed">
              <li>• <strong>Evaluasi 3 Menit:</strong> Gender + 3 mental + 3 gizi.</li>
              <li>• <strong>Skrining Lengkap:</strong> 5 tahap wajib isi dengan cabang Kespro Putri/Putra &amp; SDQ remaja 25 item.</li>
            </ul>
          </div>

          <div className="rounded-2xl border border-[#E8CFA0] bg-[#FDF8EC] p-4 space-y-2">
            <div className="text-xs font-semibold text-[#785210]">Tahap 03 · Triase</div>
            <div className="text-sm font-bold text-[#1C2A25]">Zona &amp; Maskot Mochi</div>
            <p className="text-xs text-[#4F635B] leading-relaxed">
              Klasifikasi otomatis Hijau/Kuning/Merah lengkap dengan ekspresi kucing Mochi, 1 aksi kecil mental (timer napas 2 mnt), dan 1 aksi kecil gizi sesuai gender.
            </p>
          </div>

          <div className="rounded-2xl border border-[#DCE6E0] bg-[#F7FAF8] p-4 space-y-2">
            <div className="text-xs font-semibold text-[#3B6B5C]">Tahap 04 · Lanjut</div>
            <div className="text-sm font-bold text-[#1C2A25]">Curhat &amp; Dasbor Admin</div>
            <ul className="text-xs text-[#4F635B] space-y-1.5 leading-relaxed">
              <li>• <strong>Jalur Terbuka:</strong> Tiket + nomor WA aktif.</li>
              <li>• <strong>Mode Secret:</strong> Anonim + ID tiket otomatis.</li>
              <li>• <strong>Dasbor Admin:</strong> Grafik, kotak masuk, &amp; daftar email.</li>
            </ul>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('quick')}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#3B6B5C] text-white text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#2F574A] cursor-pointer"
          >
            <span>Uji Evaluasi 3 Menit</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('comprehensive')}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-[#C9D8D0] bg-white text-[#1C2A25] text-xs font-medium hover:bg-[#EDF4F0] cursor-pointer"
          >
            Uji Skrining 5 Tahap
          </button>
          <button
            type="button"
            onClick={() => onNavigate('curhat')}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-[#C9D8D0] bg-white text-[#1C2A25] text-xs font-medium hover:bg-[#EDF4F0] cursor-pointer"
          >
            Uji Filter Moderasi Curhat
          </button>
        </div>
      </section>

      {/* 2. LOGIKA SKORING */}
      <section className="rounded-3xl border border-[#DCE6E0] bg-white overflow-hidden">
        <div className="px-6 md:px-8 py-5 border-b border-[#E7EEEA]">
          <h2 className="font-display text-2xl text-[#1C2A25]">2. Logika Skoring Triase Zona</h2>
          <p className="text-sm text-[#4F635B] mt-1">
            Aturan transparan berbasis poin risiko untuk memudahkan validasi bersama Guru BK, pembina UKS, dan tenaga gizi.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#F2F7F4] border-b border-[#DCE6E0] text-xs text-[#32463E]">
              <tr>
                <th className="text-left px-6 py-3 font-medium">Modul / Instrumen</th>
                <th className="text-left px-4 py-3 font-medium text-[#1C5A3C]">Zona Hijau</th>
                <th className="text-left px-4 py-3 font-medium text-[#785210]">Zona Kuning</th>
                <th className="text-left px-6 py-3 font-medium text-[#892C27]">Zona Merah</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7EEEA] text-xs leading-relaxed">
              <tr>
                <td className="px-6 py-4 font-semibold text-[#1C2A25]">
                  Evaluasi Cepat 3 Menit
                  <div className="font-normal text-[#556A61] mt-0.5">6 soal × 0–2 poin (maks 12)</div>
                </td>
                <td className="px-4 py-4 tabular-nums text-[#2E4039]">Total 0–3, tiap domain ≤ 2</td>
                <td className="px-4 py-4 tabular-nums text-[#2E4039]">Total 4–7, atau salah satu domain 3–4</td>
                <td className="px-6 py-4 tabular-nums text-[#2E4039]">Total ≥ 8, atau salah satu domain ≥ 5</td>
              </tr>
              <tr>
                <td className="px-6 py-4 font-semibold text-[#1C2A25]">
                  IMT (Berat / Tinggi²)
                  <div className="font-normal text-[#556A61] mt-0.5">kg/m² otomatis</div>
                </td>
                <td className="px-4 py-4 tabular-nums text-[#2E4039]">18,5 – 24,9 (Normal)</td>
                <td className="px-4 py-4 tabular-nums text-[#2E4039]">17,0–18,4 atau 25,0–26,9</td>
                <td className="px-6 py-4 tabular-nums text-[#2E4039]">&lt; 17,0 atau ≥ 27,0</td>
              </tr>
              <tr>
                <td className="px-6 py-4 font-semibold text-[#1C2A25]">
                  IPAQ Aktivitas Fisik
                  <div className="font-normal text-[#556A61] mt-0.5">MET-mnt/mgg (8 / 4 / 3,3)</div>
                </td>
                <td className="px-4 py-4 tabular-nums text-[#2E4039]">Tinggi, atau Sedang &amp; duduk &lt; 8 jam</td>
                <td className="px-4 py-4 tabular-nums text-[#2E4039]">Sedang dengan duduk ≥ 8 jam, atau ≥ 300 MET</td>
                <td className="px-6 py-4 tabular-nums text-[#2E4039]">Rendah (&lt; 600 MET) &amp; duduk tinggi</td>
              </tr>
              <tr>
                <td className="px-6 py-4 font-semibold text-[#1C2A25]">
                  FFQ Pola Pangan
                  <div className="font-normal text-[#556A61] mt-0.5">Skor seimbang 0–28</div>
                </td>
                <td className="px-4 py-4 tabular-nums text-[#2E4039]">20 – 28 (Seimbang)</td>
                <td className="px-4 py-4 tabular-nums text-[#2E4039]">13 – 19 (Perlu Perbaikan)</td>
                <td className="px-6 py-4 tabular-nums text-[#2E4039]">≤ 12 (Risiko Beban Ganda)</td>
              </tr>
              <tr>
                <td className="px-6 py-4 font-semibold text-[#1C2A25]">
                  Reproduksi (Putri &amp; Putra)
                  <div className="font-normal text-[#556A61] mt-0.5">Cabang dinamis sesuai gender</div>
                </td>
                <td className="px-4 py-4 tabular-nums text-[#2E4039]">0 – 1 poin risiko</td>
                <td className="px-4 py-4 tabular-nums text-[#2E4039]">2 – 4 poin risiko</td>
                <td className="px-6 py-4 tabular-nums text-[#2E4039]">≥ 5 poin risiko</td>
              </tr>
              <tr>
                <td className="px-6 py-4 font-semibold text-[#1C2A25]">
                  SDQ Remaja Adaptif (25 Item)
                  <div className="font-normal text-[#556A61] mt-0.5">Total Kesulitan (4 sub-skala, 0–40)</div>
                </td>
                <td className="px-4 py-4 tabular-nums text-[#2E4039]">0 – 15 Normal (Stabil)</td>
                <td className="px-4 py-4 tabular-nums text-[#2E4039]">16 – 19 Borderline (Rentan)</td>
                <td className="px-6 py-4 tabular-nums text-[#2E4039]">20 – 40 Abnormal (Risiko Tinggi)</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="px-6 md:px-8 py-4 bg-[#F7FAF8] border-t border-[#E7EEEA] text-xs text-[#4F635B] leading-relaxed">
          <strong>Aturan Triase Gabungan (Skrining Komprehensif):</strong> Jika skor SDQ berada di Zona Merah (Abnormal), atau terdapat ≥ 2 modul merah, atau 1 modul merah disertai ≥ 2 modul kuning, maka hasil akhir ditetapkan sebagai <strong>Zona Merah</strong>. Selain itu, jika ada 1 modul merah atau ≥ 2 modul kuning, hasil menjadi <strong>Zona Kuning</strong>. Sisanya diklasifikasikan sebagai <strong>Zona Hijau</strong>.
        </div>
      </section>
    </div>
  );
}
