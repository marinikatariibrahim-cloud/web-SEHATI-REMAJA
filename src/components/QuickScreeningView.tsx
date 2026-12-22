import { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, RotateCcw } from 'lucide-react';
import { getQuickQuestions } from '../data/screeningData';
import type { Gender, QuickAnswers, ScreeningResult } from '../types';
import { scoreQuickScreening } from '../utils/scoring';
import { CatMascot } from './CatMascot';

interface QuickScreeningViewProps {
  onComplete: (result: ScreeningResult) => void;
  onBackHome: () => void;
}

export function QuickScreeningView({ onComplete, onBackHome }: QuickScreeningViewProps) {
  // Strictly empty/neutral initial state — zero pre-selected answers
  const [step, setStep] = useState(0); // 0 = gender, 1..6 = questions
  const [gender, setGender] = useState<Gender | ''>('');
  const [answers, setAnswers] = useState<Partial<QuickAnswers>>({});
  const [warning, setWarning] = useState<string | null>(null);

  const questions = getQuickQuestions(gender === 'laki-laki' ? 'laki-laki' : 'perempuan');
  const totalSteps = questions.length + 1; // 1 gender + 6 questions = 7
  const progressPercent = Math.round(((step + 1) / totalSteps) * 100);

  const isGenderStep = step === 0;
  const currentQuestion = !isGenderStep ? questions[step - 1] : null;
  const selectedScore = currentQuestion ? answers[currentQuestion.id] : undefined;

  const handleReset = () => {
    setStep(0);
    setGender('');
    setAnswers({});
    setWarning(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectGender = (val: Gender) => {
    setGender(val);
    setWarning(null);
  };

  const handleSelectAnswer = (score: number) => {
    if (!currentQuestion) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: score }));
    setWarning(null);
  };

  const handleNext = () => {
    if (isGenderStep) {
      if (!gender) {
        setWarning('Pilih jenis kelamin terlebih dahulu supaya Mochi bisa menyesuaikan pertanyaan gizi & kesehatan untukmu.');
        return;
      }
      setWarning(null);
      setStep(1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (currentQuestion && selectedScore === undefined) {
      setWarning(`Pertanyaan "${currentQuestion.numberLabel}" belum diisi. Yuk pilih satu jawaban yang paling sesuai dulu.`);
      return;
    }

    setWarning(null);
    if (step < totalSteps - 1) {
      setStep((s) => s + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleJumpStep = (target: number) => {
    // Allow going back freely; block jumping forward past unanswered steps
    if (target <= step) {
      setWarning(null);
      setStep(target);
      return;
    }

    if (!gender) {
      setWarning('Pilih jenis kelamin di langkah pertama sebelum berpindah ke pertanyaan berikutnya.');
      setStep(0);
      return;
    }

    for (let i = 1; i < target; i++) {
      const q = questions[i - 1];
      if (answers[q.id] === undefined) {
        setWarning(`Lengkapi "${q.numberLabel}" terlebih dahulu sebelum melompat ke langkah berikutnya.`);
        setStep(i);
        return;
      }
    }

    setWarning(null);
    setStep(target);
  };

  const handleSubmit = () => {
    if (!gender) {
      setStep(0);
      setWarning('Jenis kelamin belum dipilih. Yuk pilih dulu ya.');
      return;
    }

    const missingIndex = questions.findIndex((q) => answers[q.id] === undefined);
    if (missingIndex !== -1) {
      setStep(missingIndex + 1);
      setWarning(`Masih ada pertanyaan yang terlewat (${questions[missingIndex].numberLabel}). Jawab dulu sebelum melihat hasil.`);
      return;
    }

    const result = scoreQuickScreening(answers as QuickAnswers, gender);
    onComplete(result);
  };

  const isMental = currentQuestion?.domain === 'mental';
  const mascotMood = warning
    ? 'remind'
    : isGenderStep
      ? 'happy'
      : step === totalSteps - 1 && selectedScore !== undefined
        ? 'cheer'
        : isMental
          ? 'thinking'
          : 'cheer';

  const mascotMessage = warning
    ? warning
    : isGenderStep
      ? 'Hai! Aku Mochi. Semua pilihan dimulai dalam keadaan kosong agar hasilnya benar-benar mencerminkan kondisimu hari ini.'
      : isMental
        ? 'Jawab dengan jujur dan santai ya. Tidak ada nilai benar atau salah di sini.'
        : 'Hebat, tinggal beberapa langkah lagi! Jawabanmu membantu Mochi menyiapkan tips gizi yang pas untukmu.';

  const mascotTitle = warning
    ? 'Ups, ada bagian yang terlewat'
    : isGenderStep
      ? 'Selamat datang di Evaluasi 3 Menit'
      : isMental
        ? 'Mochi menemanimu di bagian mental'
        : 'Semangat, sedikit lagi selesai!';

  return (
    <div className="max-w-2xl mx-auto animate-gentle-fade">
      {/* Header row */}
      <div className="flex items-center justify-between gap-3 mb-5">
        <button
          type="button"
          onClick={() => {
            setWarning(null);
            if (step === 0) onBackHome();
            else setStep((s) => s - 1);
          }}
          className="min-h-[44px] px-3 -ml-3 rounded-xl inline-flex items-center gap-1.5 text-sm font-medium text-[#465A52] hover:text-[#1C2A25] hover:bg-[#EDF4F0] transition-colors cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>{step === 0 ? 'Beranda' : 'Sebelumnya'}</span>
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[38px] px-3 rounded-xl text-xs font-medium text-[#556A61] hover:text-[#1C2A25] hover:bg-[#EDF4F0] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <span className="text-xs font-medium text-[#556A61] tabular-nums whitespace-nowrap">
            Langkah {step + 1} / {totalSteps}
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mb-5 space-y-2">
        <div className="h-2 w-full rounded-full bg-[#E3ECE7] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isGenderStep ? 'bg-[#3B6B5C]' : isMental ? 'bg-[#356783]' : 'bg-[#3B6B5C]'
            }`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-xs text-[#556A61]">
          <span>
            {isGenderStep ? 'Pengenalan & Jenis Kelamin' : currentQuestion?.numberLabel}
          </span>
          <span className="tabular-nums">{progressPercent}%</span>
        </div>
      </div>

      {/* Expressive Cat Mascot Companion */}
      <CatMascot
        mood={mascotMood}
        size="sm"
        tone={warning ? 'yellow' : isMental ? 'blue' : 'cream'}
        title={mascotTitle}
        message={mascotMessage}
        className="mb-5"
      />

      {/* Question Card */}
      <div
        key={isGenderStep ? 'gender' : currentQuestion?.id}
        className="rounded-3xl border border-[#DCE6E0] bg-white p-6 md:p-9 animate-gentle-fade"
      >
        {isGenderStep ? (
          <>
            <p className="text-xs font-medium text-[#3B6B5C] mb-2">
              Langkah Awal · Penyesuaian Pertanyaan
            </p>
            <h1 className="font-display text-2xl md:text-[28px] leading-snug text-[#1C2A25]">
              Pilih jenis kelaminmu terlebih dahulu
            </h1>
            <p className="mt-2.5 text-sm text-[#4F635B] leading-relaxed">
              Pilihan ini menyesuaikan pertanyaan gizi (TTD/anemia) dan rekomendasi aksi kecil di akhir evaluasi.
            </p>

            <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {[
                {
                  value: 'perempuan' as const,
                  label: 'Perempuan',
                  sub: 'Termasuk cek gejala 5L & kepatuhan TTD',
                },
                {
                  value: 'laki-laki' as const,
                  label: 'Laki-laki',
                  sub: 'Termasuk cek stamina, 5L & asupan zat besi',
                },
              ].map((opt) => {
                const isSelected = gender === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleSelectGender(opt.value)}
                    className={`min-h-[82px] text-left rounded-2xl border px-5 py-4 flex items-center justify-between gap-3 transition-all cursor-pointer active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B6B5C] ${
                      isSelected
                        ? 'border-[#3B6B5C] bg-[#EDF4F0] text-[#17332A]'
                        : 'border-[#DCE6E0] bg-[#FAFDFB] text-[#1C2A25] hover:border-[#9EB7AA] hover:bg-[#F3F8F5]'
                    }`}
                  >
                    <div>
                      <div className="text-base font-semibold">{opt.label}</div>
                      <div className="text-xs text-[#556A61] mt-1 leading-relaxed">{opt.sub}</div>
                    </div>
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                        isSelected ? 'bg-[#3B6B5C] text-white' : 'border border-[#BFCFC6]'
                      }`}
                    >
                      {isSelected && <CheckCircle2 className="w-4 h-4" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          currentQuestion && (
            <>
              <p className={`text-xs font-medium mb-2 ${isMental ? 'text-[#356783]' : 'text-[#3B6B5C]'}`}>
                {isMental ? 'Bagian 1 · Kondisi Mental (3 Soal)' : 'Bagian 2 · Beban Ganda Gizi (3 Soal)'}
              </p>

              <h1 className="font-display text-2xl md:text-[28px] leading-snug text-[#1C2A25]">
                {currentQuestion.prompt}
              </h1>
              <p className="mt-2.5 text-sm text-[#4F635B] leading-relaxed">
                {currentQuestion.helper}
              </p>

              <div className="mt-7 space-y-3">
                {currentQuestion.options.map((opt) => {
                  const isSelected = selectedScore === opt.score;
                  return (
                    <button
                      key={opt.score}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => handleSelectAnswer(opt.score)}
                      className={`w-full min-h-[64px] text-left rounded-2xl border px-5 py-4 flex items-center justify-between gap-4 transition-all cursor-pointer active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B6B5C] ${
                        isSelected
                          ? isMental
                            ? 'border-[#356783] bg-[#EDF4F8] text-[#163649]'
                            : 'border-[#3B6B5C] bg-[#EDF4F0] text-[#17332A]'
                          : 'border-[#DCE6E0] bg-[#FAFDFB] text-[#1C2A25] hover:border-[#9EB7AA] hover:bg-[#F3F8F5]'
                      }`}
                    >
                      <div>
                        <div className="text-[15px] font-medium">{opt.label}</div>
                        {opt.sublabel && (
                          <div className="text-xs text-[#556A61] mt-0.5">{opt.sublabel}</div>
                        )}
                      </div>
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                          isSelected
                            ? isMental
                              ? 'bg-[#356783] text-white'
                              : 'bg-[#3B6B5C] text-white'
                            : 'border border-[#BFCFC6]'
                        }`}
                      >
                        {isSelected && <CheckCircle2 className="w-4 h-4" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )
        )}

        {/* Footer controls */}
        <div className="mt-8 pt-5 border-t border-[#E6EEEA] flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            {Array.from({ length: totalSteps }).map((_, idx) => {
              const answered =
                idx === 0 ? gender !== '' : answers[questions[idx - 1].id] !== undefined;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleJumpStep(idx)}
                  aria-label={`Ke langkah ${idx + 1}`}
                  className={`h-2.5 rounded-full transition-all cursor-pointer ${
                    idx === step
                      ? 'w-6 bg-[#3B6B5C]'
                      : answered
                        ? 'w-2.5 bg-[#91B4A4]'
                        : 'w-2.5 bg-[#DAE4DF]'
                  }`}
                />
              );
            })}
          </div>

          {step < totalSteps - 1 ? (
            <button
              type="button"
              onClick={handleNext}
              className={`min-h-[46px] px-5 py-2.5 rounded-xl text-white text-sm font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                (isGenderStep ? Boolean(gender) : selectedScore !== undefined)
                  ? 'bg-[#3B6B5C] hover:bg-[#2F574A]'
                  : 'bg-[#94AFA3] hover:bg-[#7F9C8F]'
              }`}
            >
              <span>Lanjut</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              className={`min-h-[46px] px-6 py-2.5 rounded-xl text-white text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                gender && questions.every((q) => answers[q.id] !== undefined)
                  ? 'bg-[#3B6B5C] hover:bg-[#2F574A]'
                  : 'bg-[#94AFA3] hover:bg-[#7F9C8F]'
              }`}
            >
              <span>Selesai &amp; Lihat Zona</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <p className="text-center text-xs text-[#5A6E66] mt-5">
        Semua pertanyaan wajib diisi agar triase akurat. Data hanya disimpan di perangkatmu tanpa perlu akun.
      </p>
    </div>
  );
}
