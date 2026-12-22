import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, RotateCcw } from 'lucide-react';
import {
  FFQ_ITEMS,
  FFQ_OPTIONS,
  GRADE_OPTIONS,
  LIVING_ENV_OPTIONS,
  POCKET_MONEY_OPTIONS,
  SDQ_ITEMS,
} from '../data/screeningData';
import type {
  ComprehensiveFormData,
  FFQFrequency,
  Gender,
  ScreeningResult,
  SDQResponse,
} from '../types';
import { calculateIMT, scoreComprehensive, scoreIPAQ } from '../utils/scoring';
import { CatMascot } from './CatMascot';

interface ComprehensiveScreeningViewProps {
  onComplete: (result: ScreeningResult) => void;
  onBackHome: () => void;
}

const STEP_META = [
  { id: 0, title: 'Sosiodemografi', short: 'Bio' },
  { id: 1, title: 'Aktivitas Fisik', short: 'IPAQ' },
  { id: 2, title: 'Pola Makan', short: 'FFQ' },
  { id: 3, title: 'Kesehatan Reproduksi', short: 'Kespro' },
  { id: 4, title: 'Perilaku & Emosi', short: 'SDQ' },
];

// Strictly empty/neutral state factory — zero automatic selections
function createEmptyForm(): ComprehensiveFormData {
  return {
    socio: {
      nameOrInitial: '',
      age: '',
      grade: '',
      gender: '',
      weightKg: '',
      heightCm: '',
      pocketMoney: '',
      livingEnvironment: '',
    },
    ipaq: {
      vigorousDays: '',
      vigorousMinPerDay: '',
      moderateDays: '',
      moderateMinPerDay: '',
      walkingDays: '',
      walkingMinPerDay: '',
      sittingHoursPerDay: '',
    },
    ffq: {},
    femaleRepro: {
      hasMenstruated: '',
      cycleRegularity: '',
      durationDays: '',
      dysmenorrhea: '',
      padChangeFreq: '',
      hygieneWash: '',
      keputihanAbnormal: '',
      anemiaHistory: '',
      ttdConsumption: '',
    },
    maleRepro: {
      wetDream: '',
      maleHygiene: '',
      smokingVape: '',
      boundariesUnderstanding: '',
      maleAnemiaSymptoms: '',
    },
    sdq: {},
  };
}

const SDQ_SCALE_OPTIONS: { value: SDQResponse; label: string }[] = [
  { value: 0, label: 'Tidak Benar' },
  { value: 1, label: 'Agak Benar' },
  { value: 2, label: 'Selalu Benar' },
];

const IPAQ_KEYS: (keyof ComprehensiveFormData['ipaq'])[] = [
  'vigorousDays',
  'vigorousMinPerDay',
  'moderateDays',
  'moderateMinPerDay',
  'walkingDays',
  'walkingMinPerDay',
  'sittingHoursPerDay',
];

export function ComprehensiveScreeningView({
  onComplete,
  onBackHome,
}: ComprehensiveScreeningViewProps) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<ComprehensiveFormData>(() => createEmptyForm());
  const [sdqPage, setSdqPage] = useState(0);
  const [validationError, setValidationError] = useState<string | null>(null);

  const imtPreview = useMemo(
    () => calculateIMT(Number(form.socio.weightKg), Number(form.socio.heightCm)),
    [form.socio.weightKg, form.socio.heightCm]
  );

  const ipaqAllFilled = IPAQ_KEYS.every((k) => form.ipaq[k].trim() !== '');
  const ipaqPreview = useMemo(() => scoreIPAQ(form.ipaq), [form.ipaq]);

  const ffqAnsweredCount = FFQ_ITEMS.filter((item) => Boolean(form.ffq[item.id])).length;
  const sdqAnsweredCount = Object.keys(form.sdq).length;
  const sdqSlice = SDQ_ITEMS.slice(sdqPage * 5, sdqPage * 5 + 5);

  const progressPercent = Math.round(((step + 1) / STEP_META.length) * 100);

  const validateStep = (targetStep: number): string[] => {
    const missing: string[] = [];

    if (targetStep === 0) {
      if (!form.socio.nameOrInitial.trim()) missing.push('Nama/Inisial');
      const ageNum = Number(form.socio.age);
      if (!form.socio.age.trim() || ageNum < 10 || ageNum > 21) missing.push('Usia (10–21 tahun)');
      if (!form.socio.grade) missing.push('Kelas/Jenjang');
      if (!form.socio.gender) missing.push('Jenis Kelamin');
      const w = Number(form.socio.weightKg);
      if (!form.socio.weightKg.trim() || w < 15 || w > 180) missing.push('Berat Badan');
      const h = Number(form.socio.heightCm);
      if (!form.socio.heightCm.trim() || h < 80 || h > 220) missing.push('Tinggi Badan');
      if (!form.socio.pocketMoney) missing.push('Uang Saku');
      if (!form.socio.livingEnvironment) missing.push('Lingkungan Tempat Tinggal');
    }

    if (targetStep === 1) {
      if (!form.ipaq.vigorousDays.trim()) missing.push('Hari aktivitas berat');
      if (!form.ipaq.vigorousMinPerDay.trim()) missing.push('Menit aktivitas berat');
      if (!form.ipaq.moderateDays.trim()) missing.push('Hari aktivitas sedang');
      if (!form.ipaq.moderateMinPerDay.trim()) missing.push('Menit aktivitas sedang');
      if (!form.ipaq.walkingDays.trim()) missing.push('Hari berjalan kaki');
      if (!form.ipaq.walkingMinPerDay.trim()) missing.push('Menit berjalan kaki');
      if (!form.ipaq.sittingHoursPerDay.trim()) missing.push('Jam duduk/rebahan');
    }

    if (targetStep === 2) {
      for (const item of FFQ_ITEMS) {
        if (!form.ffq[item.id]) missing.push(item.group);
      }
    }

    if (targetStep === 3) {
      if (!form.socio.gender) {
        missing.push('Jenis Kelamin (pilih di Tahap 1)');
      } else if (form.socio.gender === 'perempuan') {
        const r = form.femaleRepro;
        if (!r.hasMenstruated) missing.push('Status menstruasi');
        if (r.hasMenstruated === 'sudah') {
          if (!r.cycleRegularity) missing.push('Keteraturan siklus haid');
          if (!r.durationDays) missing.push('Durasi haid');
          if (!r.dysmenorrhea) missing.push('Nyeri haid (dismenore)');
          if (!r.padChangeFreq) missing.push('Frekuensi ganti pembalut');
        }
        if (!r.hygieneWash) missing.push('Kebersihan organ reproduksi');
        if (!r.keputihanAbnormal) missing.push('Keluhan keputihan');
        if (!r.anemiaHistory) missing.push('Gejala anemia (5L)');
        if (!r.ttdConsumption) missing.push('Konsumsi TTD');
      } else {
        const m = form.maleRepro;
        if (!m.wetDream) missing.push('Pengalaman mimpi basah');
        if (!m.maleHygiene) missing.push('Kebersihan organ reproduksi');
        if (!m.smokingVape) missing.push('Kebiasaan merokok/vape');
        if (!m.boundariesUnderstanding) missing.push('Pemahaman batasan fisik & kespro');
        if (!m.maleAnemiaSymptoms) missing.push('Keluhan kelelahan/5L');
      }
    }

    if (targetStep === 4) {
      if (sdqAnsweredCount < SDQ_ITEMS.length) {
        missing.push(`${SDQ_ITEMS.length - sdqAnsweredCount} pernyataan SDQ`);
      }
    }

    return missing;
  };

  const isStepComplete = (idx: number) => validateStep(idx).length === 0;

  const scrollTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const clearError = () => {
    if (validationError) setValidationError(null);
  };

  const handleReset = () => {
    setForm(createEmptyForm());
    setStep(0);
    setSdqPage(0);
    setValidationError(null);
    scrollTop();
  };

  const handleSelectGender = (val: Gender) => {
    clearError();
    setForm((prev) => ({
      ...prev,
      socio: { ...prev.socio, gender: val },
    }));
  };

  const handleNext = () => {
    const missing = validateStep(step);
    if (missing.length > 0) {
      const preview = missing.slice(0, 3).join(', ');
      const extra = missing.length > 3 ? ` dan ${missing.length - 3} lainnya` : '';
      setValidationError(`Masih ada bagian yang belum diisi: ${preview}${extra}. Yuk lengkapi dulu agar kita bisa lanjut!`);
      scrollTop();
      return;
    }

    setValidationError(null);
    if (step < STEP_META.length - 1) {
      setStep((s) => s + 1);
      scrollTop();
    }
  };

  const handleTabClick = (target: number) => {
    if (target <= step) {
      setValidationError(null);
      setStep(target);
      scrollTop();
      return;
    }

    // Check every step prior to target
    for (let i = 0; i < target; i++) {
      const missing = validateStep(i);
      if (missing.length > 0) {
        setStep(i);
        const preview = missing.slice(0, 3).join(', ');
        const extra = missing.length > 3 ? ` dan ${missing.length - 3} lainnya` : '';
        setValidationError(`Lengkapi Tahap ${i + 1} (${STEP_META[i].title}) terlebih dahulu: ${preview}${extra}.`);
        scrollTop();
        return;
      }
    }

    setValidationError(null);
    setStep(target);
    scrollTop();
  };

  const setSdqAnswer = (num: number, value: SDQResponse) => {
    clearError();
    setForm((prev) => ({
      ...prev,
      sdq: { ...prev.sdq, [num]: value },
    }));
  };

  const handleSubmitAll = () => {
    const missing = validateStep(4);
    if (missing.length > 0) {
      const firstUnanswered = SDQ_ITEMS.find((item) => form.sdq[item.number] === undefined);
      if (firstUnanswered) {
        setSdqPage(Math.floor((firstUnanswered.number - 1) / 5));
      }
      setValidationError(
        `Masih ada ${SDQ_ITEMS.length - sdqAnsweredCount} pernyataan SDQ yang belum dijawab. Mochi sudah membawamu ke kelompok pertanyaan yang perlu dilengkapi.`
      );
      scrollTop();
      return;
    }
    const result = scoreComprehensive(form);
    onComplete(result);
  };

  const stepMetaMascot = [
    {
      title: 'Hai, kenalan dulu yuk!',
      message: 'Semua kolom sengaja dikosongkan. Pilihan jenis kelaminmu akan menyesuaikan pertanyaan di Tahap 4 secara otomatis.',
      mood: 'happy' as const,
      tone: 'cream' as const,
    },
    {
      title: 'Seberapa aktif tubuhmu minggu ini?',
      message: 'Kalau tidak melakukan suatu aktivitas, cukup ketik angka 0 ya — jangan dikosongkan agar skor IPAQ bisa dihitung akurat.',
      mood: 'cheer' as const,
      tone: 'blue' as const,
    },
    {
      title: 'Ceritakan isi piringmu yuk!',
      message: 'Pilih frekuensi makan tiap kelompok pangan. Tidak ada yang menghakimi, semua demi energi terbaikmu.',
      mood: 'thinking' as const,
      tone: 'sage' as const,
    },
    {
      title:
        form.socio.gender === 'laki-laki'
          ? 'Ruang privat kesehatan remaja putra'
          : 'Ruang privat kesehatan remaja putri',
      message:
        form.socio.gender === 'laki-laki'
          ? 'Pertanyaan ini disesuaikan khusus untuk remaja putra. Jawab sejujurnya karena datamu tetap tersimpan lokal di perangkatmu.'
          : 'Pertanyaan ini disesuaikan khusus untuk remaja putri. Jawab sejujurnya agar Mochi bisa memberi saran haid dan TTD yang tepat.',
      mood: 'thinking' as const,
      tone: 'cream' as const,
    },
    {
      title: 'Tahap terakhir — cek kondisi emosimu',
      message: 'Pernyataan ini diadaptasi untuk keseharian remaja: tugas sekolah, overthinking, FOMO, pertemanan, dan regulasi emosi.',
      mood: 'cheer' as const,
      tone: 'blue' as const,
    },
  ][step];

  return (
    <div className="max-w-4xl mx-auto animate-gentle-fade">
      {/* Top breadcrumb */}
      <div className="flex items-center justify-between gap-3 mb-5">
        <button
          type="button"
          onClick={() => {
            setValidationError(null);
            if (step === 0) onBackHome();
            else {
              setStep((s) => s - 1);
              scrollTop();
            }
          }}
          className="min-h-[44px] px-3 -ml-3 rounded-xl inline-flex items-center gap-1.5 text-sm font-medium text-[#465A52] hover:text-[#1C2A25] hover:bg-[#EDF4F0] transition-colors cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>{step === 0 ? 'Beranda' : 'Tahap Sebelumnya'}</span>
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[38px] px-3 rounded-xl text-xs font-medium text-[#556A61] hover:text-[#1C2A25] hover:bg-[#EDF4F0] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Form</span>
          </button>
          <span className="text-xs font-medium text-[#556A61] tabular-nums whitespace-nowrap">
            Tahap {step + 1} / 5 · {progressPercent}%
          </span>
        </div>
      </div>

      {/* Multi-step progress stepper */}
      <div className="mb-5 space-y-3">
        <div className="h-2 rounded-full bg-[#E3ECE7] overflow-hidden">
          <div
            className="h-full bg-[#3B6B5C] rounded-full transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
          {STEP_META.map((s) => {
            const isActive = step === s.id;
            const isDone = isStepComplete(s.id) && s.id !== step;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleTabClick(s.id)}
                className={`min-h-[44px] rounded-xl px-2 py-2 text-left transition-colors cursor-pointer border ${
                  isActive
                    ? 'border-[#3B6B5C] bg-[#EDF4F0] text-[#1C2A25]'
                    : isDone
                      ? 'border-[#C9DDD2] bg-white text-[#2F574A]'
                      : 'border-transparent bg-transparent text-[#5D7068] hover:bg-[#EEF3F0]'
                }`}
              >
                <div className="flex items-center gap-1 text-[11px] font-medium tabular-nums">
                  {isDone ? <Check className="w-3 h-3 shrink-0" /> : <span>0{s.id + 1}</span>}
                  <span className="hidden sm:inline truncate">{s.title}</span>
                </div>
                <div className="text-[10px] sm:text-xs text-[#556A61] truncate sm:hidden mt-0.5">
                  {s.short}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Cat Mascot Companion / Strict Validation Warning */}
      <CatMascot
        mood={validationError ? 'remind' : stepMetaMascot.mood}
        tone={validationError ? 'yellow' : stepMetaMascot.tone}
        size="sm"
        title={validationError ? 'Tunggu sebentar, masih ada yang kosong' : stepMetaMascot.title}
        message={validationError ?? stepMetaMascot.message}
        className="mb-5"
      />

      {/* Main Step Card */}
      <div className="rounded-3xl border border-[#DCE6E0] bg-white p-5 sm:p-8 space-y-6">
        {/* STEP 1: SOSIODEMOGRAFI & GENDER DINAMIS */}
        {step === 0 && (
          <div className="space-y-6 animate-gentle-fade">
            <div>
              <p className="text-xs font-medium text-[#3B6B5C] mb-1">Modul 1 dari 5</p>
              <h1 className="font-display text-2xl md:text-3xl text-[#1C2A25]">
                Sosiodemografi &amp; IMT Otomatis
              </h1>
              <p className="text-sm text-[#4F635B] mt-1.5 leading-relaxed">
                Lengkapi informasi dasar di bawah ini. Kamu boleh memakai nama panggilan atau inisial saja.
              </p>
            </div>

            {/* Gender Dynamic Branching Selector */}
            <div className="space-y-2">
              <span className="text-sm font-medium text-[#1C2A25] block">
                Jenis Kelamin <span className="text-[#892C27]">*</span>
                <span className="text-xs font-normal text-[#556A61] ml-2">
                  (menentukan pertanyaan Kesehatan Reproduksi di Tahap 4)
                </span>
              </span>
              <div className="grid grid-cols-2 gap-3 max-w-md">
                {[
                  { value: 'perempuan' as const, label: 'Perempuan' },
                  { value: 'laki-laki' as const, label: 'Laki-laki' },
                ].map((opt) => {
                  const selected = form.socio.gender === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => handleSelectGender(opt.value)}
                      className={`min-h-[48px] px-4 rounded-xl border text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#EDF4F0] border-[#3B6B5C] text-[#17332A]'
                          : 'bg-[#FAFDFB] border-[#CFDCD5] text-[#465A52] hover:bg-[#F2F7F4]'
                      }`}
                    >
                      {selected && <CheckCircle2 className="w-4 h-4 text-[#3B6B5C]" />}
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <label className="space-y-1.5 block">
                <span className="text-sm font-medium text-[#1C2A25]">
                  Nama / Inisial <span className="text-[#892C27]">*</span>
                </span>
                <input
                  type="text"
                  placeholder="Contoh: Rina atau R.P."
                  value={form.socio.nameOrInitial}
                  onChange={(e) => {
                    clearError();
                    setForm((p) => ({
                      ...p,
                      socio: { ...p.socio, nameOrInitial: e.target.value },
                    }));
                  }}
                  className="w-full min-h-[46px] rounded-xl border border-[#CFDCD5] px-4 text-sm text-[#1C2A25] bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#3B6B5C]"
                />
              </label>

              <label className="space-y-1.5 block">
                <span className="text-sm font-medium text-[#1C2A25]">
                  Usia (tahun) <span className="text-[#892C27]">*</span>
                </span>
                <input
                  type="number"
                  min={10}
                  max={21}
                  placeholder="Contoh: 15"
                  value={form.socio.age}
                  onChange={(e) => {
                    clearError();
                    setForm((p) => ({
                      ...p,
                      socio: { ...p.socio, age: e.target.value },
                    }));
                  }}
                  className="w-full min-h-[46px] rounded-xl border border-[#CFDCD5] px-4 text-sm text-[#1C2A25] bg-[#FAFDFB] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#3B6B5C]"
                />
              </label>

              <label className="space-y-1.5 block sm:col-span-2">
                <span className="text-sm font-medium text-[#1C2A25]">
                  Kelas / Jenjang Pendidikan <span className="text-[#892C27]">*</span>
                </span>
                <select
                  value={form.socio.grade}
                  onChange={(e) => {
                    clearError();
                    setForm((p) => ({ ...p, socio: { ...p.socio, grade: e.target.value } }));
                  }}
                  className="w-full min-h-[46px] rounded-xl border border-[#CFDCD5] px-4 text-sm text-[#1C2A25] bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#3B6B5C]"
                >
                  <option value="">— Pilih kelas / jenjang —</option>
                  {GRADE_OPTIONS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5 block">
                <span className="text-sm font-medium text-[#1C2A25]">
                  Berat Badan (kg) <span className="text-[#892C27]">*</span>
                </span>
                <input
                  type="number"
                  min={15}
                  max={180}
                  step="0.5"
                  placeholder="Contoh: 50"
                  value={form.socio.weightKg}
                  onChange={(e) => {
                    clearError();
                    setForm((p) => ({
                      ...p,
                      socio: { ...p.socio, weightKg: e.target.value },
                    }));
                  }}
                  className="w-full min-h-[46px] rounded-xl border border-[#CFDCD5] px-4 text-sm text-[#1C2A25] bg-[#FAFDFB] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#3B6B5C]"
                />
              </label>

              <label className="space-y-1.5 block">
                <span className="text-sm font-medium text-[#1C2A25]">
                  Tinggi Badan (cm) <span className="text-[#892C27]">*</span>
                </span>
                <input
                  type="number"
                  min={80}
                  max={220}
                  placeholder="Contoh: 160"
                  value={form.socio.heightCm}
                  onChange={(e) => {
                    clearError();
                    setForm((p) => ({
                      ...p,
                      socio: { ...p.socio, heightCm: e.target.value },
                    }));
                  }}
                  className="w-full min-h-[46px] rounded-xl border border-[#CFDCD5] px-4 text-sm text-[#1C2A25] bg-[#FAFDFB] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#3B6B5C]"
                />
              </label>
            </div>

            {/* Live IMT calculation box */}
            <div className="rounded-2xl border border-[#D5E2DB] bg-[#EDF4F0] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-[#3B6B5C]">
                  Indeks Massa Tubuh (IMT) Otomatis
                </div>
                <div className="font-display text-3xl font-bold text-[#1C2A25] tabular-nums mt-1">
                  {imtPreview.value > 0 ? `${imtPreview.value} kg/m²` : '—'}
                </div>
                <p className="text-xs text-[#43564E] mt-1 leading-relaxed max-w-md">
                  {imtPreview.note}
                </p>
              </div>
              <div className="sm:text-right shrink-0">
                <div className="text-xs text-[#556A61]">Kategori</div>
                <div className="text-base font-semibold text-[#1C2A25]">{imtPreview.category}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <label className="space-y-1.5 block">
                <span className="text-sm font-medium text-[#1C2A25]">
                  Perkiraan Uang Saku Harian <span className="text-[#892C27]">*</span>
                </span>
                <select
                  value={form.socio.pocketMoney}
                  onChange={(e) => {
                    clearError();
                    setForm((p) => ({
                      ...p,
                      socio: { ...p.socio, pocketMoney: e.target.value },
                    }));
                  }}
                  className="w-full min-h-[46px] rounded-xl border border-[#CFDCD5] px-4 text-sm text-[#1C2A25] bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#3B6B5C]"
                >
                  <option value="">— Pilih rentang uang saku —</option>
                  {POCKET_MONEY_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5 block">
                <span className="text-sm font-medium text-[#1C2A25]">
                  Lingkungan Tempat Tinggal <span className="text-[#892C27]">*</span>
                </span>
                <select
                  value={form.socio.livingEnvironment}
                  onChange={(e) => {
                    clearError();
                    setForm((p) => ({
                      ...p,
                      socio: { ...p.socio, livingEnvironment: e.target.value },
                    }));
                  }}
                  className="w-full min-h-[46px] rounded-xl border border-[#CFDCD5] px-4 text-sm text-[#1C2A25] bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#3B6B5C]"
                >
                  <option value="">— Pilih tempat tinggal —</option>
                  {LIVING_ENV_OPTIONS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        )}

        {/* STEP 2: IPAQ */}
        {step === 1 && (
          <div className="space-y-6 animate-gentle-fade">
            <div>
              <p className="text-xs font-medium text-[#3B6B5C] mb-1">Modul 2 dari 5</p>
              <h1 className="font-display text-2xl md:text-3xl text-[#1C2A25]">
                Aktivitas Fisik (IPAQ — 7 Hari Terakhir)
              </h1>
              <p className="text-sm text-[#4F635B] mt-1.5 leading-relaxed">
                Masukkan jumlah hari (0–7) dan durasi rata-rata per hari (minimal 10 menit berturut-turut). Ketik <strong>0</strong> jika tidak melakukan.
              </p>
            </div>

            <div className="divide-y divide-[#E7EEEA]">
              {[
                {
                  title: 'Aktivitas Fisik Berat',
                  desc: 'Lari cepat, futsal/basket kompetitif, bersepeda cepat, latihan beban berat (napas jauh lebih cepat).',
                  daysKey: 'vigorousDays' as const,
                  minKey: 'vigorousMinPerDay' as const,
                  metFactor: '8.0 MET',
                },
                {
                  title: 'Aktivitas Fisik Sedang',
                  desc: 'Bersepeda santai, senam, voli santai, membersihkan rumah agak berat, menari.',
                  daysKey: 'moderateDays' as const,
                  minKey: 'moderateMinPerDay' as const,
                  metFactor: '4.0 MET',
                },
                {
                  title: 'Berjalan Kaki',
                  desc: 'Berjalan menuju sekolah, di lingkungan rumah, atau berjalan santai untuk rekreasi.',
                  daysKey: 'walkingDays' as const,
                  minKey: 'walkingMinPerDay' as const,
                  metFactor: '3.3 MET',
                },
              ].map((block) => (
                <div
                  key={block.title}
                  className="py-5 first:pt-1 grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
                >
                  <div className="md:col-span-6">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#1C2A25]">{block.title}</span>
                      <span className="text-xs font-semibold text-[#556A61] tabular-nums">
                        {block.metFactor}
                      </span>
                    </div>
                    <p className="text-xs text-[#4F635B] mt-1 leading-relaxed">{block.desc}</p>
                  </div>
                  <div className="md:col-span-3">
                    <label className="block space-y-1">
                      <span className="text-xs text-[#556A61]">
                        Hari / minggu <span className="text-[#892C27]">*</span>
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={7}
                        placeholder="0–7"
                        value={form.ipaq[block.daysKey]}
                        onChange={(e) => {
                          clearError();
                          const raw = e.target.value;
                          if (raw !== '' && Number(raw) > 7) return;
                          if (raw !== '' && Number(raw) < 0) return;
                          setForm((p) => ({
                            ...p,
                            ipaq: { ...p.ipaq, [block.daysKey]: raw },
                          }));
                        }}
                        className="w-full min-h-[44px] rounded-xl border border-[#CFDCD5] px-3 text-sm tabular-nums bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#3B6B5C]"
                      />
                    </label>
                  </div>
                  <div className="md:col-span-3">
                    <label className="block space-y-1">
                      <span className="text-xs text-[#556A61]">
                        Menit / hari <span className="text-[#892C27]">*</span>
                      </span>
                      <input
                        type="number"
                        min={0}
                        max={480}
                        placeholder="Contoh: 30"
                        value={form.ipaq[block.minKey]}
                        onChange={(e) => {
                          clearError();
                          const raw = e.target.value;
                          if (raw !== '' && Number(raw) > 480) return;
                          if (raw !== '' && Number(raw) < 0) return;
                          setForm((p) => ({
                            ...p,
                            ipaq: { ...p.ipaq, [block.minKey]: raw },
                          }));
                        }}
                        className="w-full min-h-[44px] rounded-xl border border-[#CFDCD5] px-3 text-sm tabular-nums bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#3B6B5C]"
                      />
                    </label>
                  </div>
                </div>
              ))}

              <div className="pt-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                <div className="md:col-span-9">
                  <div className="text-sm font-semibold text-[#1C2A25]">
                    Waktu Duduk / Rebahan (Sedentari) per Hari <span className="text-[#892C27]">*</span>
                  </div>
                  <p className="text-xs text-[#4F635B] mt-1">
                    Total jam duduk atau rebahan saat belajar, mengerjakan tugas, menonton, atau menggunakan gawai di hari sekolah.
                  </p>
                </div>
                <div className="md:col-span-3">
                  <label className="block space-y-1">
                    <span className="text-xs text-[#556A61]">
                      Jam / hari <span className="text-[#892C27]">*</span>
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={18}
                      placeholder="Contoh: 6"
                      value={form.ipaq.sittingHoursPerDay}
                      onChange={(e) => {
                        clearError();
                        const raw = e.target.value;
                        if (raw !== '' && Number(raw) > 18) return;
                        if (raw !== '' && Number(raw) < 0) return;
                        setForm((p) => ({
                          ...p,
                          ipaq: { ...p.ipaq, sittingHoursPerDay: raw },
                        }));
                      }}
                      className="w-full min-h-[44px] rounded-xl border border-[#CFDCD5] px-3 text-sm tabular-nums bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#3B6B5C]"
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Live IPAQ Score */}
            <div className="rounded-2xl border border-[#CFDFE9] bg-[#EDF4F8] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-[#356783]">Estimasi Skor IPAQ Mingguan</div>
                <div className="font-display text-2xl sm:text-3xl font-bold text-[#1C2A25] tabular-nums mt-1">
                  {ipaqAllFilled
                    ? `${ipaqPreview.totalMet.toLocaleString('id-ID')} MET-menit/minggu`
                    : '—'}
                </div>
                <p className="text-xs text-[#3C5666] mt-1 tabular-nums">
                  {ipaqAllFilled
                    ? `Berat: ${Math.round(ipaqPreview.vigorousMet)} · Sedang: ${Math.round(ipaqPreview.moderateMet)} · Jalan: ${Math.round(ipaqPreview.walkingMet)}`
                    : 'Lengkapi ketujuh kolom di atas untuk menghitung kategori aktivitas otomatis.'}
                </p>
              </div>
              <div className="sm:text-right shrink-0">
                <div className="text-xs text-[#4C6575]">Kategori Aktivitas</div>
                <div className="text-lg font-semibold text-[#1C2A25]">
                  {ipaqAllFilled ? ipaqPreview.category : 'Menunggu'}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: FFQ */}
        {step === 2 && (
          <div className="space-y-6 animate-gentle-fade">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#3B6B5C] mb-1">Modul 3 dari 5</p>
                <h1 className="font-display text-2xl md:text-3xl text-[#1C2A25]">
                  Pola Konsumsi Makanan (FFQ)
                </h1>
                <p className="text-sm text-[#4F635B] mt-1.5 leading-relaxed">
                  Pilih seberapa sering kamu mengonsumsi tiap kelompok pangan selama satu bulan terakhir.
                </p>
              </div>
              <span className="text-xs font-semibold text-[#3B6B5C] tabular-nums">
                Terisi: {ffqAnsweredCount} / {FFQ_ITEMS.length}
              </span>
            </div>

            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto border border-[#DCE6E0] rounded-2xl">
              <table className="w-full text-sm">
                <thead className="bg-[#F2F7F4] border-b border-[#DCE6E0]">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-[#32463E]">
                      Kelompok Pangan
                    </th>
                    {FFQ_OPTIONS.map((opt) => (
                      <th
                        key={opt.value}
                        className="text-center px-2 py-3 text-xs font-medium text-[#465A52]"
                      >
                        {opt.shortLabel}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7EEEA]">
                  {FFQ_ITEMS.map((item) => (
                    <tr key={item.id} className="hover:bg-[#FAFDFB]">
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-[#1C2A25]">
                          {item.group} <span className="text-[#892C27]">*</span>
                        </div>
                        <div className="text-xs text-[#556A61] mt-0.5">{item.examples}</div>
                      </td>
                      {FFQ_OPTIONS.map((opt) => {
                        const selected = form.ffq[item.id] === opt.value;
                        return (
                          <td key={opt.value} className="text-center px-2 py-3">
                            <button
                              type="button"
                              aria-label={`${item.group}: ${opt.label}`}
                              aria-pressed={selected}
                              onClick={() => {
                                clearError();
                                setForm((p) => ({
                                  ...p,
                                  ffq: { ...p.ffq, [item.id]: opt.value as FFQFrequency },
                                }));
                              }}
                              className={`w-9 h-9 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer ${
                                selected
                                  ? item.isProtective
                                    ? 'bg-[#3B6B5C] text-white'
                                    : 'bg-[#356783] text-white'
                                  : 'border border-[#C9D8D0] bg-white hover:bg-[#EDF4F0]'
                              }`}
                            >
                              {selected && <Check className="w-4 h-4" />}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile stacked selector */}
            <div className="md:hidden divide-y divide-[#E7EEEA]">
              {FFQ_ITEMS.map((item) => (
                <div key={item.id} className="py-4 first:pt-1 space-y-2.5">
                  <div>
                    <div className="text-sm font-semibold text-[#1C2A25]">
                      {item.group} <span className="text-[#892C27]">*</span>
                    </div>
                    <div className="text-xs text-[#556A61]">{item.examples}</div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {FFQ_OPTIONS.map((opt) => {
                      const selected = form.ffq[item.id] === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => {
                            clearError();
                            setForm((p) => ({
                              ...p,
                              ffq: { ...p.ffq, [item.id]: opt.value as FFQFrequency },
                            }));
                          }}
                          className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                            selected
                              ? item.isProtective
                                ? 'bg-[#3B6B5C] border-[#3B6B5C] text-white'
                                : 'bg-[#356783] border-[#356783] text-white'
                              : 'bg-[#FAFDFB] border-[#CFDCD5] text-[#32463E]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* STEP 4: KESEHATAN REPRODUKSI (ADAPTIF BERDASARKAN GENDER) */}
        {step === 3 && form.socio.gender === 'perempuan' && (
          <div className="space-y-6 animate-gentle-fade">
            <div>
              <p className="text-xs font-medium text-[#3B6B5C] mb-1">
                Modul 4 dari 5 · Cabang Remaja Putri
              </p>
              <h1 className="font-display text-2xl md:text-3xl text-[#1C2A25]">
                Kesehatan Reproduksi Putri &amp; TTD
              </h1>
              <p className="text-sm text-[#4F635B] mt-1.5 leading-relaxed">
                Menyesuaikan pilihanmu di Tahap 1, pertanyaan berikut berfokus pada siklus haid, kebersihan, keputihan, serta pencegahan anemia &amp; TTD.
              </p>
            </div>

            <div className="space-y-5">
              <div className="space-y-2">
                <span className="text-sm font-medium text-[#1C2A25] block">
                  Apakah kamu sudah mulai mengalami menstruasi? <span className="text-[#892C27]">*</span>
                </span>
                <div className="grid grid-cols-2 gap-3 max-w-md">
                  {[
                    { value: 'sudah' as const, label: 'Sudah' },
                    { value: 'belum' as const, label: 'Belum' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={form.femaleRepro.hasMenstruated === opt.value}
                      onClick={() => {
                        clearError();
                        setForm((p) => ({
                          ...p,
                          femaleRepro: {
                            ...p.femaleRepro,
                            hasMenstruated: opt.value,
                            cycleRegularity: opt.value === 'belum' ? '' : p.femaleRepro.cycleRegularity,
                            durationDays: opt.value === 'belum' ? '' : p.femaleRepro.durationDays,
                            dysmenorrhea: opt.value === 'belum' ? '' : p.femaleRepro.dysmenorrhea,
                            padChangeFreq: opt.value === 'belum' ? '' : p.femaleRepro.padChangeFreq,
                          },
                        }));
                      }}
                      className={`min-h-[46px] rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                        form.femaleRepro.hasMenstruated === opt.value
                          ? 'bg-[#EDF4F0] border-[#3B6B5C] text-[#1C2A25]'
                          : 'bg-[#FAFDFB] border-[#CFDCD5] text-[#465A52]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {form.femaleRepro.hasMenstruated === 'sudah' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-[#E7EEEA]">
                  <label className="space-y-1.5 block">
                    <span className="text-sm font-medium text-[#1C2A25]">
                      Keteraturan Siklus Haid <span className="text-[#892C27]">*</span>
                    </span>
                    <select
                      value={form.femaleRepro.cycleRegularity}
                      onChange={(e) => {
                        clearError();
                        setForm((p) => ({
                          ...p,
                          femaleRepro: {
                            ...p.femaleRepro,
                            cycleRegularity: e.target.value as typeof p.femaleRepro.cycleRegularity,
                          },
                        }));
                      }}
                      className="w-full min-h-[46px] rounded-xl border border-[#CFDCD5] px-4 text-sm bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#3B6B5C]"
                    >
                      <option value="">— Pilih keteraturan siklus —</option>
                      <option value="teratur">Teratur (tiap 21–35 hari)</option>
                      <option value="kadang_tidak">Kadang maju atau mundur</option>
                      <option value="tidak_teratur">Sering tidak teratur / telat &gt; 2 bulan</option>
                    </select>
                  </label>

                  <label className="space-y-1.5 block">
                    <span className="text-sm font-medium text-[#1C2A25]">
                      Lama Durasi Menstruasi <span className="text-[#892C27]">*</span>
                    </span>
                    <select
                      value={form.femaleRepro.durationDays}
                      onChange={(e) => {
                        clearError();
                        setForm((p) => ({
                          ...p,
                          femaleRepro: {
                            ...p.femaleRepro,
                            durationDays: e.target.value as typeof p.femaleRepro.durationDays,
                          },
                        }));
                      }}
                      className="w-full min-h-[46px] rounded-xl border border-[#CFDCD5] px-4 text-sm bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#3B6B5C]"
                    >
                      <option value="">— Pilih durasi haid —</option>
                      <option value="kurang_3">Kurang dari 3 hari</option>
                      <option value="normal_3_7">Normal (3 sampai 7 hari)</option>
                      <option value="lebih_7">Lebih dari 7 hari</option>
                    </select>
                  </label>

                  <label className="space-y-1.5 block">
                    <span className="text-sm font-medium text-[#1C2A25]">
                      Keluhan Nyeri Haid (Dismenore) <span className="text-[#892C27]">*</span>
                    </span>
                    <select
                      value={form.femaleRepro.dysmenorrhea}
                      onChange={(e) => {
                        clearError();
                        setForm((p) => ({
                          ...p,
                          femaleRepro: {
                            ...p.femaleRepro,
                            dysmenorrhea: e.target.value as typeof p.femaleRepro.dysmenorrhea,
                          },
                        }));
                      }}
                      className="w-full min-h-[46px] rounded-xl border border-[#CFDCD5] px-4 text-sm bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#3B6B5C]"
                    >
                      <option value="">— Pilih tingkat nyeri —</option>
                      <option value="tidak_ada">Tidak merasakan nyeri berarti</option>
                      <option value="ringan">Nyeri ringan, masih nyaman beraktivitas</option>
                      <option value="sedang">Nyeri sedang, perlu istirahat atau kompres hangat</option>
                      <option value="berat">Nyeri berat hingga mengganggu belajar</option>
                    </select>
                  </label>

                  <label className="space-y-1.5 block">
                    <span className="text-sm font-medium text-[#1C2A25]">
                      Frekuensi Ganti Pembalut Saat Haid <span className="text-[#892C27]">*</span>
                    </span>
                    <select
                      value={form.femaleRepro.padChangeFreq}
                      onChange={(e) => {
                        clearError();
                        setForm((p) => ({
                          ...p,
                          femaleRepro: {
                            ...p.femaleRepro,
                            padChangeFreq: e.target.value as typeof p.femaleRepro.padChangeFreq,
                          },
                        }));
                      }}
                      className="w-full min-h-[46px] rounded-xl border border-[#CFDCD5] px-4 text-sm bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#3B6B5C]"
                    >
                      <option value="">— Pilih frekuensi ganti —</option>
                      <option value="lebih_4x">Lebih dari 4 kali sehari (tiap 3–4 jam)</option>
                      <option value="normal_3_4x">3 sampai 4 kali sehari</option>
                      <option value="kurang_3x">Kurang dari 3 kali sehari</option>
                    </select>
                  </label>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-[#E7EEEA]">
                <label className="space-y-1.5 block">
                  <span className="text-sm font-medium text-[#1C2A25]">
                    Kebersihan Organ Reproduksi <span className="text-[#892C27]">*</span>
                  </span>
                  <select
                    value={form.femaleRepro.hygieneWash}
                    onChange={(e) => {
                      clearError();
                      setForm((p) => ({
                        ...p,
                        femaleRepro: {
                          ...p.femaleRepro,
                          hygieneWash: e.target.value as typeof p.femaleRepro.hygieneWash,
                        },
                      }));
                    }}
                    className="w-full min-h-[46px] rounded-xl border border-[#CFDCD5] px-4 text-sm bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#3B6B5C]"
                  >
                    <option value="">— Pilih kebiasaan kebersihan —</option>
                    <option value="air_bersih_depan_belakang">
                      Air bersih arah depan ke belakang &amp; dikeringkan
                    </option>
                    <option value="sering_sabun_wangi">
                      Sering memakai sabun pembersih berpewangi
                    </option>
                    <option value="jarang_kering">
                      Jarang dikeringkan sebelum memakai pakaian dalam
                    </option>
                  </select>
                </label>

                <label className="space-y-1.5 block">
                  <span className="text-sm font-medium text-[#1C2A25]">
                    Keluhan Keputihan Abnormal <span className="text-[#892C27]">*</span>
                  </span>
                  <select
                    value={form.femaleRepro.keputihanAbnormal}
                    onChange={(e) => {
                      clearError();
                      setForm((p) => ({
                        ...p,
                        femaleRepro: {
                          ...p.femaleRepro,
                          keputihanAbnormal: e.target.value as typeof p.femaleRepro.keputihanAbnormal,
                        },
                      }));
                    }}
                    className="w-full min-h-[46px] rounded-xl border border-[#CFDCD5] px-4 text-sm bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#3B6B5C]"
                  >
                    <option value="">— Pilih kondisi keputihan —</option>
                    <option value="tidak_ada">Tidak ada keluhan keputihan</option>
                    <option value="normal_bening">
                      Keputihan bening/putih tipis, tidak berbau &amp; tidak gatal
                    </option>
                    <option value="abnormal">
                      Berbau menyengat, gatal, menggumpal, atau kuning/hijau
                    </option>
                  </select>
                </label>

                <label className="space-y-1.5 block">
                  <span className="text-sm font-medium text-[#1C2A25]">
                    Gejala Anemia (5L) <span className="text-[#892C27]">*</span>
                  </span>
                  <select
                    value={form.femaleRepro.anemiaHistory}
                    onChange={(e) => {
                      clearError();
                      setForm((p) => ({
                        ...p,
                        femaleRepro: {
                          ...p.femaleRepro,
                          anemiaHistory: e.target.value as typeof p.femaleRepro.anemiaHistory,
                        },
                      }));
                    }}
                    className="w-full min-h-[46px] rounded-xl border border-[#CFDCD5] px-4 text-sm bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#3B6B5C]"
                  >
                    <option value="">— Pilih riwayat gejala 5L —</option>
                    <option value="tidak">Tidak pernah / jarang merasa 5L</option>
                    <option value="pernah_gejala">Sering pusing, kunang-kunang, atau 5L</option>
                    <option value="ya_terdiagnosis">Pernah dinyatakan anemia / Hb rendah</option>
                  </select>
                </label>

                <label className="space-y-1.5 block">
                  <span className="text-sm font-medium text-[#1C2A25]">
                    Kepatuhan Minum Tablet Tambah Darah (TTD) <span className="text-[#892C27]">*</span>
                  </span>
                  <select
                    value={form.femaleRepro.ttdConsumption}
                    onChange={(e) => {
                      clearError();
                      setForm((p) => ({
                        ...p,
                        femaleRepro: {
                          ...p.femaleRepro,
                          ttdConsumption: e.target.value as typeof p.femaleRepro.ttdConsumption,
                        },
                      }));
                    }}
                    className="w-full min-h-[46px] rounded-xl border border-[#CFDCD5] px-4 text-sm bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#3B6B5C]"
                  >
                    <option value="">— Pilih kepatuhan TTD —</option>
                    <option value="rutin_mingguan">Rutin 1 tablet setiap minggu</option>
                    <option value="kadang">Kadang-kadang / sering lupa</option>
                    <option value="tidak_pernah">Tidak pernah mengonsumsi TTD</option>
                  </select>
                </label>
              </div>
            </div>
          </div>
        )}

        {step === 3 && form.socio.gender === 'laki-laki' && (
          <div className="space-y-6 animate-gentle-fade">
            <div>
              <p className="text-xs font-medium text-[#356783] mb-1">
                Modul 4 dari 5 · Cabang Remaja Putra
              </p>
              <h1 className="font-display text-2xl md:text-3xl text-[#1C2A25]">
                Kesehatan Reproduksi &amp; Pubertas Putra
              </h1>
              <p className="text-sm text-[#4F635B] mt-1.5 leading-relaxed">
                Menyesuaikan pilihanmu di Tahap 1, pertanyaan berikut berfokus pada pubertas remaja putra, kebersihan diri, paparan rokok/vape, serta pemahaman batasan fisik.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <label className="space-y-1.5 block">
                <span className="text-sm font-medium text-[#1C2A25]">
                  Pengalaman Pubertas (Mimpi Basah) <span className="text-[#892C27]">*</span>
                </span>
                <select
                  value={form.maleRepro.wetDream}
                  onChange={(e) => {
                    clearError();
                    setForm((p) => ({
                      ...p,
                      maleRepro: {
                        ...p.maleRepro,
                        wetDream: e.target.value as typeof p.maleRepro.wetDream,
                      },
                    }));
                  }}
                  className="w-full min-h-[46px] rounded-xl border border-[#CFDCD5] px-4 text-sm bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#356783]"
                >
                  <option value="">— Pilih jawaban —</option>
                  <option value="belum">Belum pernah mengalami</option>
                  <option value="sudah_paham">Sudah mengalami &amp; paham itu hal normal</option>
                  <option value="sudah_bingung">Sudah mengalami, tetapi masih bingung / cemas</option>
                </select>
              </label>

              <label className="space-y-1.5 block">
                <span className="text-sm font-medium text-[#1C2A25]">
                  Kebersihan Organ Reproduksi <span className="text-[#892C27]">*</span>
                </span>
                <select
                  value={form.maleRepro.maleHygiene}
                  onChange={(e) => {
                    clearError();
                    setForm((p) => ({
                      ...p,
                      maleRepro: {
                        ...p.maleRepro,
                        maleHygiene: e.target.value as typeof p.maleRepro.maleHygiene,
                      },
                    }));
                  }}
                  className="w-full min-h-[46px] rounded-xl border border-[#CFDCD5] px-4 text-sm bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#356783]"
                >
                  <option value="">— Pilih kebiasaan kebersihan —</option>
                  <option value="bersih_rutin">
                    Rutin membersihkan &amp; ganti pakaian dalam bersih tiap hari
                  </option>
                  <option value="kadang_lupa">
                    Kadang lupa menjaga kering setelah mandi/olahraga
                  </option>
                  <option value="sering_lembap_gatal">
                    Sering terasa lembap, bau, atau gatal di area lipatan
                  </option>
                </select>
              </label>

              <label className="space-y-1.5 block">
                <span className="text-sm font-medium text-[#1C2A25]">
                  Kebiasaan Merokok / Vape <span className="text-[#892C27]">*</span>
                </span>
                <select
                  value={form.maleRepro.smokingVape}
                  onChange={(e) => {
                    clearError();
                    setForm((p) => ({
                      ...p,
                      maleRepro: {
                        ...p.maleRepro,
                        smokingVape: e.target.value as typeof p.maleRepro.smokingVape,
                      },
                    }));
                  }}
                  className="w-full min-h-[46px] rounded-xl border border-[#CFDCD5] px-4 text-sm bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#356783]"
                >
                  <option value="">— Pilih jawaban —</option>
                  <option value="tidak_pernah">Tidak pernah sama sekali</option>
                  <option value="pernah_coba">Pernah mencoba sekali atau dua kali</option>
                  <option value="kadang">Kadang-kadang saat berkumpul dengan teman</option>
                  <option value="rutin">Rutin harian (rokok konvensional atau vape)</option>
                </select>
              </label>

              <label className="space-y-1.5 block">
                <span className="text-sm font-medium text-[#1C2A25]">
                  Pemahaman Batasan Fisik &amp; Kespro <span className="text-[#892C27]">*</span>
                </span>
                <select
                  value={form.maleRepro.boundariesUnderstanding}
                  onChange={(e) => {
                    clearError();
                    setForm((p) => ({
                      ...p,
                      maleRepro: {
                        ...p.maleRepro,
                        boundariesUnderstanding: e.target.value as typeof p.maleRepro.boundariesUnderstanding,
                      },
                    }));
                  }}
                  className="w-full min-h-[46px] rounded-xl border border-[#CFDCD5] px-4 text-sm bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#356783]"
                >
                  <option value="">— Pilih tingkat pemahaman —</option>
                  <option value="sangat_paham">
                    Sangat paham batasan fisik, rasa hormat, &amp; consent
                  </option>
                  <option value="cukup_paham">
                    Cukup paham, tetapi masih ingin belajar lebih jauh
                  </option>
                  <option value="belum_paham">
                    Belum terlalu paham &amp; jarang mendapat informasi yang tepat
                  </option>
                </select>
              </label>

              <label className="space-y-1.5 block sm:col-span-2">
                <span className="text-sm font-medium text-[#1C2A25]">
                  Gejala Kelelahan / 5L (Lemah, Letih, Lesu, Lelah, Lalai) <span className="text-[#892C27]">*</span>
                </span>
                <select
                  value={form.maleRepro.maleAnemiaSymptoms}
                  onChange={(e) => {
                    clearError();
                    setForm((p) => ({
                      ...p,
                      maleRepro: {
                        ...p.maleRepro,
                        maleAnemiaSymptoms: e.target.value as typeof p.maleRepro.maleAnemiaSymptoms,
                      },
                    }));
                  }}
                  className="w-full min-h-[46px] rounded-xl border border-[#CFDCD5] px-4 text-sm bg-[#FAFDFB] focus:outline-none focus:ring-2 focus:ring-[#356783]"
                >
                  <option value="">— Pilih kondisi stamina —</option>
                  <option value="tidak">Jarang merasa 5L, stamina cukup stabil</option>
                  <option value="kadang_5l">Kadang cepat lelah atau mengantuk di siang hari</option>
                  <option value="sering_5l">Sering pusing, lemas, dan kurang fokus (5L)</option>
                </select>
              </label>
            </div>
          </div>
        )}

        {/* STEP 5: SDQ ADAPTIF 25-ITEM */}
        {step === 4 && (
          <div className="space-y-6 animate-gentle-fade">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#356783] mb-1">
                  Modul 5 dari 5 · SDQ Adaptif Remaja (25 Item)
                </p>
                <h1 className="font-display text-2xl md:text-3xl text-[#1C2A25]">
                  Kondisi Perilaku &amp; Emosional Remaja
                </h1>
                <p className="text-sm text-[#4F635B] mt-1.5 leading-relaxed">
                  Jawab berdasarkan keadaan dirimu dalam 6 bulan terakhir. Semua 25 item wajib diisi untuk menghasilkan klasifikasi Normal, Borderline, atau Abnormal.
                </p>
              </div>
              <div className="text-xs font-semibold text-[#356783] shrink-0 tabular-nums">
                Terjawab: {sdqAnsweredCount} / 25
              </div>
            </div>

            {/* Sub-page tabs */}
            <div className="flex items-center gap-1.5 p-1 bg-[#F0F5F2] rounded-xl overflow-x-auto">
              {[0, 1, 2, 3, 4].map((p) => {
                const start = p * 5 + 1;
                const end = start + 4;
                const doneInPage = SDQ_ITEMS.slice(p * 5, p * 5 + 5).every(
                  (item) => form.sdq[item.number] !== undefined
                );
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setSdqPage(p)}
                    className={`flex-1 min-w-[78px] min-h-[38px] px-2.5 rounded-lg text-xs font-medium transition-colors inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer tabular-nums ${
                      sdqPage === p
                        ? 'bg-white text-[#1C2A25] shadow-sm'
                        : 'text-[#4F635B] hover:text-[#1C2A25]'
                    }`}
                  >
                    {doneInPage && <CheckCircle2 className="w-3.5 h-3.5 text-[#3B6B5C]" />}
                    <span>
                      {start}–{end}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="divide-y divide-[#E7EEEA]">
              {sdqSlice.map((item) => {
                const currentVal = form.sdq[item.number];
                return (
                  <div key={item.number} className="py-4 first:pt-1 space-y-3">
                    <div className="flex gap-3 text-sm text-[#1C2A25] leading-relaxed">
                      <span className="text-xs font-semibold text-[#556A61] pt-0.5 w-6 shrink-0 tabular-nums">
                        {item.number}.
                      </span>
                      <div className="space-y-0.5">
                        <span className="font-medium block">{item.text}</span>
                        <span className="text-xs text-[#5C7169]">{item.tag}</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pl-9">
                      {SDQ_SCALE_OPTIONS.map((opt) => {
                        const selected = currentVal === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => setSdqAnswer(item.number, opt.value)}
                            className={`min-h-[42px] px-2 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                              selected
                                ? 'bg-[#356783] border-[#356783] text-white'
                                : 'bg-[#FAFDFB] border-[#CFDCD5] text-[#32463E] hover:bg-[#EDF4F8]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Sub-page controls */}
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={sdqPage === 0}
                onClick={() => setSdqPage((p) => Math.max(0, p - 1))}
                className="min-h-[40px] px-3 rounded-lg text-xs font-medium text-[#465A52] hover:bg-[#EDF4F0] disabled:opacity-30 cursor-pointer"
              >
                Kelompok Sebelumnya
              </button>
              {sdqPage < 4 && (
                <button
                  type="button"
                  onClick={() => setSdqPage((p) => Math.min(4, p + 1))}
                  className="min-h-[40px] px-3.5 rounded-lg text-xs font-medium text-[#356783] bg-[#EDF4F8] hover:bg-[#DFEBF2] cursor-pointer"
                >
                  5 Pernyataan Berikutnya
                </button>
              )}
            </div>
          </div>
        )}

        {/* Navigation footer */}
        <div className="pt-6 border-t border-[#E6EEEA] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setValidationError(null);
              if (step === 0) onBackHome();
              else {
                setStep((s) => s - 1);
                scrollTop();
              }
            }}
            className="min-h-[46px] px-5 py-2.5 rounded-xl border border-[#C9D8D0] bg-white text-sm font-medium text-[#1C2A25] hover:bg-[#EDF4F0] transition-colors cursor-pointer"
          >
            {step === 0 ? 'Batal' : 'Kembali'}
          </button>

          {step < 4 ? (
            <button
              type="button"
              onClick={handleNext}
              className={`min-h-[46px] px-6 py-2.5 rounded-xl text-white text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                isStepComplete(step)
                  ? 'bg-[#3B6B5C] hover:bg-[#2F574A]'
                  : 'bg-[#94AFA3] hover:bg-[#7F9C8F]'
              }`}
            >
              <span>Lanjut ke {STEP_META[step + 1].title}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmitAll}
              className={`min-h-[48px] px-6 py-2.5 rounded-xl text-white text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                isStepComplete(4)
                  ? 'bg-[#3B6B5C] hover:bg-[#2F574A]'
                  : 'bg-[#94AFA3] hover:bg-[#7F9C8F]'
              }`}
            >
              <span>Selesai &amp; Hitung Triase</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
