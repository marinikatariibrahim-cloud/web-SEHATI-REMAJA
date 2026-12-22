import {
  DEFAULT_CRITICAL_KEYWORDS,
  DEFAULT_WATCH_KEYWORDS,
  SDQ_ITEMS,
} from '../data/screeningData';
import type {
  ComprehensiveFormData,
  FemaleReproData,
  FFQData,
  FFQFrequency,
  Gender,
  IPAQData,
  MaleReproData,
  MicroHabit,
  QuickAnswers,
  RiskLevel,
  ScreeningResult,
  SDQResponse,
  SDQScoreResult,
  SubMetric,
  TriageZone,
} from '../types';

export function calculateIMT(weightKg: number, heightCm: number): {
  value: number;
  category: string;
  zone: TriageZone;
  note: string;
} {
  if (!weightKg || !heightCm || heightCm < 80 || weightKg < 15) {
    return {
      value: 0,
      category: 'Belum dihitung',
      zone: 'kuning',
      note: 'Isi berat badan (kg) dan tinggi badan (cm) untuk melihat IMT otomatis.',
    };
  }
  const heightM = heightCm / 100;
  const imt = weightKg / (heightM * heightM);
  const rounded = Math.round(imt * 10) / 10;

  if (rounded < 17.0) {
    return {
      value: rounded,
      category: 'Sangat Kurus',
      zone: 'merah',
      note: 'Perlu pendampingan gizi di UKS/Puskesmas untuk meningkatkan asupan energi dan protein.',
    };
  }
  if (rounded < 18.5) {
    return {
      value: rounded,
      category: 'Kurus Ringan',
      zone: 'kuning',
      note: 'Tambahkan porsi karbohidrat kompleks dan camilan tinggi protein sehat.',
    };
  }
  if (rounded < 25.0) {
    return {
      value: rounded,
      category: 'Normal',
      zone: 'hijau',
      note: 'Proporsi berat dan tinggi badan berada pada rentang sehat.',
    };
  }
  if (rounded < 27.0) {
    return {
      value: rounded,
      category: 'Berat Lebih',
      zone: 'kuning',
      note: 'Perbanyak aktivitas fisik ringan harian dan kurangi minuman berpemanis.',
    };
  }
  return {
    value: rounded,
    category: 'Obesitas',
    zone: 'merah',
    note: 'Disarankan berkonsultasi santai dengan tenaga gizi/UKS untuk pola makan seimbang.',
  };
}

export function scoreIPAQ(ipaq: IPAQData): {
  totalMet: number;
  vigorousMet: number;
  moderateMet: number;
  walkingMet: number;
  category: 'Rendah' | 'Sedang' | 'Tinggi';
  sedentaryRisk: boolean;
  zone: TriageZone;
} {
  const vigorousDays = Math.max(0, Number(ipaq.vigorousDays) || 0);
  const vigorousMin = Math.max(0, Number(ipaq.vigorousMinPerDay) || 0);
  const moderateDays = Math.max(0, Number(ipaq.moderateDays) || 0);
  const moderateMin = Math.max(0, Number(ipaq.moderateMinPerDay) || 0);
  const walkingDays = Math.max(0, Number(ipaq.walkingDays) || 0);
  const walkingMin = Math.max(0, Number(ipaq.walkingMinPerDay) || 0);
  const sittingHours = Math.max(0, Number(ipaq.sittingHoursPerDay) || 0);

  const vigorousMet = vigorousDays * vigorousMin * 8.0;
  const moderateMet = moderateDays * moderateMin * 4.0;
  const walkingMet = walkingDays * walkingMin * 3.3;
  const totalMet = Math.round(vigorousMet + moderateMet + walkingMet);

  const totalDays = vigorousDays + moderateDays + walkingDays;
  let category: 'Rendah' | 'Sedang' | 'Tinggi' = 'Rendah';

  if (
    (vigorousDays >= 3 && totalMet >= 1500) ||
    (totalDays >= 7 && totalMet >= 3000)
  ) {
    category = 'Tinggi';
  } else if (
    (vigorousDays >= 3 && vigorousMin >= 20) ||
    (moderateDays + walkingDays >= 5 && (moderateMin >= 30 || walkingMin >= 30)) ||
    totalMet >= 600
  ) {
    category = 'Sedang';
  }

  const sedentaryRisk = sittingHours >= 8;
  const zone: TriageZone =
    category === 'Tinggi' || (category === 'Sedang' && !sedentaryRisk)
      ? 'hijau'
      : category === 'Sedang' || (!sedentaryRisk && totalMet >= 300)
        ? 'kuning'
        : 'merah';

  return { totalMet, vigorousMet, moderateMet, walkingMet, category, sedentaryRisk, zone };
}

const PROTECTIVE_POINTS: Record<FFQFrequency, number> = {
  harian_lebih: 4,
  harian: 3,
  mingguan_3_6: 2,
  mingguan_1_2: 1,
  jarang: 0,
};

const RISK_POINTS: Record<FFQFrequency, number> = {
  harian_lebih: 0,
  harian: 1,
  mingguan_3_6: 2,
  mingguan_1_2: 3,
  jarang: 4,
};

export function scoreFFQ(ffq: FFQData): {
  score: number;
  maxScore: number;
  category: 'Seimbang' | 'Perlu Perbaikan' | 'Risiko Beban Ganda Gizi';
  zone: TriageZone;
  notes: string[];
} {
  const protectiveKeys = ['karbo', 'protein_hewani', 'protein_nabati', 'sayur', 'buah'];
  const riskKeys = ['cepat_saji', 'minuman_manis'];

  let score = 0;
  const notes: string[] = [];

  for (const key of protectiveKeys) {
    const val = ffq[key];
    if (val) score += PROTECTIVE_POINTS[val];
  }
  for (const key of riskKeys) {
    const val = ffq[key];
    if (val) score += RISK_POINTS[val];
  }

  if (
    ffq.sayur === 'jarang' ||
    ffq.sayur === 'mingguan_1_2' ||
    ffq.buah === 'jarang' ||
    ffq.buah === 'mingguan_1_2'
  ) {
    notes.push('Asupan sayur atau buah masih kurang dari anjuran harian.');
  }
  if (ffq.protein_hewani === 'jarang' || ffq.protein_hewani === 'mingguan_1_2') {
    notes.push('Sumber zat besi dari protein hewani perlu ditingkatkan untuk menjaga energi dan mencegah anemia.');
  }
  if (ffq.minuman_manis === 'harian' || ffq.minuman_manis === 'harian_lebih') {
    notes.push('Frekuensi minuman manis tinggi, berisiko memicu lonjakan gula dan rasa cepat lelah.');
  }
  if (ffq.cepat_saji === 'harian' || ffq.cepat_saji === 'harian_lebih') {
    notes.push('Makanan cepat saji/instan terlalu sering dikonsumsi.');
  }

  const maxScore = 28;
  let category: 'Seimbang' | 'Perlu Perbaikan' | 'Risiko Beban Ganda Gizi' = 'Seimbang';
  let zone: TriageZone = 'hijau';

  if (score <= 12) {
    category = 'Risiko Beban Ganda Gizi';
    zone = 'merah';
  } else if (score <= 19) {
    category = 'Perlu Perbaikan';
    zone = 'kuning';
  }

  return { score, maxScore, category, zone, notes };
}

export function scoreFemaleReproductive(repro: FemaleReproData): {
  riskPoints: number;
  category: 'Baik & Terjaga' | 'Perlu Perhatian' | 'Perlu Pemeriksaan';
  zone: TriageZone;
  flags: string[];
} {
  let riskPoints = 0;
  const flags: string[] = [];

  if (repro.hasMenstruated === 'sudah') {
    if (repro.cycleRegularity === 'tidak_teratur') {
      riskPoints += 2;
      flags.push('Siklus menstruasi belum teratur.');
    } else if (repro.cycleRegularity === 'kadang_tidak') {
      riskPoints += 1;
    }

    if (repro.durationDays === 'lebih_7' || repro.durationDays === 'kurang_3') {
      riskPoints += 1;
      flags.push('Durasi menstruasi di luar rentang umum (3–7 hari).');
    }

    if (repro.dysmenorrhea === 'berat') {
      riskPoints += 2;
      flags.push('Nyeri haid (dismenore) berat yang mengganggu aktivitas sekolah.');
    } else if (repro.dysmenorrhea === 'sedang') {
      riskPoints += 1;
    }

    if (repro.padChangeFreq === 'kurang_3x') {
      riskPoints += 1;
      flags.push('Frekuensi ganti pembalut masih jarang (< 3 kali/hari).');
    }
  }

  if (repro.hygieneWash === 'jarang_kering') {
    riskPoints += 1;
    flags.push('Kebersihan dan kelembapan area reproduksi perlu dijaga lebih baik.');
  } else if (repro.hygieneWash === 'sering_sabun_wangi') {
    riskPoints += 1;
    flags.push('Sebaiknya hindari sabun kewanitaan berpewangi agar pH alami tetap seimbang.');
  }

  if (repro.keputihanAbnormal === 'abnormal') {
    riskPoints += 2;
    flags.push('Terdapat tanda keputihan abnormal (berbau/gatal/berwarna) — disarankan cek ke UKS/Puskesmas.');
  }

  if (repro.anemiaHistory === 'ya_terdiagnosis') {
    riskPoints += 2;
    flags.push('Memiliki riwayat anemia terdiagnosis.');
  } else if (repro.anemiaHistory === 'pernah_gejala') {
    riskPoints += 1;
    flags.push('Sering merasakan gejala 5L (lemah, letih, lesu, lelah, lalai).');
  }

  if (repro.ttdConsumption === 'tidak_pernah') {
    riskPoints += 2;
    flags.push('Belum rutin mengonsumsi Tablet Tambah Darah (TTD).');
  } else if (repro.ttdConsumption === 'kadang') {
    riskPoints += 1;
  }

  if (riskPoints >= 5) {
    return { riskPoints, category: 'Perlu Pemeriksaan', zone: 'merah', flags };
  }
  if (riskPoints >= 2) {
    return { riskPoints, category: 'Perlu Perhatian', zone: 'kuning', flags };
  }
  return { riskPoints, category: 'Baik & Terjaga', zone: 'hijau', flags };
}

export function scoreMaleReproductive(repro: MaleReproData): {
  riskPoints: number;
  category: 'Baik & Terjaga' | 'Perlu Perhatian' | 'Perlu Pemeriksaan';
  zone: TriageZone;
  flags: string[];
} {
  let riskPoints = 0;
  const flags: string[] = [];

  if (repro.wetDream === 'sudah_bingung') {
    riskPoints += 1;
    flags.push('Membutuhkan edukasi pubertas yang nyaman tentang mimpi basah.');
  }

  if (repro.maleHygiene === 'sering_lembap_gatal') {
    riskPoints += 2;
    flags.push('Keluhan lembap/gatal pada area reproduksi perlu diperiksa dan dijaga kebersihannya.');
  } else if (repro.maleHygiene === 'kadang_lupa') {
    riskPoints += 1;
  }

  if (repro.smokingVape === 'rutin') {
    riskPoints += 3;
    flags.push('Kebiasaan merokok/vape rutin berdampak pada kesehatan paru, stamina, dan reproduksi.');
  } else if (repro.smokingVape === 'kadang') {
    riskPoints += 2;
    flags.push('Penggunaan rokok/vape sesekali berisiko berkembang menjadi ketergantungan.');
  } else if (repro.smokingVape === 'pernah_coba') {
    riskPoints += 1;
  }

  if (repro.boundariesUnderstanding === 'belum_paham') {
    riskPoints += 2;
    flags.push('Perlu penguatan pemahaman batasan fisik dan kesehatan reproduksi remaja putra.');
  } else if (repro.boundariesUnderstanding === 'cukup_paham') {
    riskPoints += 1;
  }

  if (repro.maleAnemiaSymptoms === 'sering_5l') {
    riskPoints += 2;
    flags.push('Gejala 5L sering muncul — pertimbangkan cek gizi dan kecukupan zat besi.');
  } else if (repro.maleAnemiaSymptoms === 'kadang_5l') {
    riskPoints += 1;
  }

  if (riskPoints >= 5) {
    return { riskPoints, category: 'Perlu Pemeriksaan', zone: 'merah', flags };
  }
  if (riskPoints >= 2) {
    return { riskPoints, category: 'Perlu Perhatian', zone: 'kuning', flags };
  }
  return { riskPoints, category: 'Baik & Terjaga', zone: 'hijau', flags };
}

export function scoreSDQ(answers: Record<number, SDQResponse>): SDQScoreResult {
  let emotional = 0;
  let conduct = 0;
  let hyperactivity = 0;
  let peer = 0;
  let prosocial = 0;

  for (const item of SDQ_ITEMS) {
    const raw = answers[item.number] ?? 0;
    const val = item.reverse ? 2 - raw : raw;

    switch (item.subscale) {
      case 'emotional':
        emotional += val;
        break;
      case 'conduct':
        conduct += val;
        break;
      case 'hyperactivity':
        hyperactivity += val;
        break;
      case 'peer':
        peer += val;
        break;
      case 'prosocial':
        prosocial += val;
        break;
    }
  }

  const totalDifficulties = emotional + conduct + hyperactivity + peer;
  let category: SDQScoreResult['category'] = 'Normal (Stabil)';
  let shortCategory: SDQScoreResult['shortCategory'] = 'Normal';
  let zone: TriageZone = 'hijau';

  if (totalDifficulties >= 20) {
    category = 'Abnormal (Risiko Tinggi / Perlu Pendampingan Profesional)';
    shortCategory = 'Abnormal';
    zone = 'merah';
  } else if (totalDifficulties >= 16) {
    category = 'Borderline (Rentan / Butuh Dukungan Ringan)';
    shortCategory = 'Borderline';
    zone = 'kuning';
  }

  return {
    emotional,
    conduct,
    hyperactivity,
    peer,
    prosocial,
    totalDifficulties,
    category,
    shortCategory,
    zone,
  };
}

function getDualHabits(
  zone: TriageZone,
  gender: Gender,
  mentalFocus: 'sleep' | 'stress' | 'screen' | 'general',
  nutritionFocus: 'ttd' | 'breakfast' | 'sugar' | 'protein' | 'vape' | 'general'
): { mentalHabit: MicroHabit; nutritionHabit: MicroHabit } {
  const isFemale = gender === 'perempuan';

  const mentalHabit: MicroHabit =
    zone === 'merah'
      ? {
          category: 'mental',
          title: 'Relaksasi napas 2 menit & sapa satu orang tepercaya',
          action:
            'Saat dada terasa sesak atau pikiran penuh, lakukan napas 4-4-4 selama 2 menit, lalu tulis satu kalimat tentang perasaanmu untuk diceritakan ke Guru BK, konselor sebaya PIK-R, atau orang dewasa yang kamu percaya.',
          duration: '2 menit + 1 pesan dukungan',
          hasBreathingTimer: true,
        }
      : zone === 'kuning'
        ? mentalFocus === 'screen'
          ? {
              category: 'mental',
              title: 'Parkir ponsel 30 menit sebelum tidur',
              action:
                'Aktifkan mode malam dan letakkan ponsel di luar jangkauan tangan 30 menit sebelum tidur untuk meredam FOMO dan overthinking. Ganti dengan napas pelan 2 menit agar kualitas tidur meningkat.',
              duration: '30 menit sebelum tidur',
              hasBreathingTimer: true,
            }
          : mentalFocus === 'sleep'
            ? {
                category: 'mental',
                title: 'Ritual relaksasi napas 2 menit',
                action:
                  'Majukan jam tidurmu 20 menit lebih awal malam ini. Duduk nyaman, tarik napas 4 detik, tahan 4 detik, hembuskan 4 detik sebanyak beberapa putaran sampai bahu terasa rileks.',
                duration: '2 menit sebelum tidur',
                hasBreathingTimer: true,
              }
            : {
                category: 'mental',
                title: 'Jeda napas sore & grounding 2 menit',
                action:
                  'Setiap pulang sekolah, beri dirimu jeda 2 menit tanpa tugas atau layar. Tarik napas dalam dan sebutkan 3 hal kecil yang sudah berhasil kamu lewati hari ini.',
                duration: '2 menit setiap sore',
                hasBreathingTimer: true,
              }
        : {
            category: 'mental',
            title: 'Jaga ritme tidur & jurnal syukur singkat',
            action:
              'Keseimbangan emosimu tampak stabil. Lanjutkan jadwal tidur teratur dan sisihkan 2 menit malam hari untuk menuliskan 1 hal baik yang membuatmu tersenyum hari ini.',
            duration: '2 menit sebelum tidur',
            hasBreathingTimer: true,
          };

  const nutritionHabit: MicroHabit = isFemale
    ? zone === 'merah'
      ? {
          category: 'gizi',
          title: 'Prioritaskan TTD mingguan & sarapan berprotein',
          action:
            'Mulai minggu ini, jadwalkan minum 1 Tablet Tambah Darah (TTD) setelah makan dengan air putih atau jus jeruk (bukan teh/kopi), dan pastikan tidak berangkat sekolah dengan perut kosong.',
          duration: '1 tablet/minggu + sarapan',
          hasChecklist: true,
          checklistTitle: 'Checklist pengingat TTD bulan ini (1 tablet/minggu):',
        }
      : zone === 'kuning'
        ? nutritionFocus === 'ttd'
          ? {
              category: 'gizi',
              title: 'Pengingat TTD satu hari tetap per minggu',
              action:
                'Pilih satu hari favorit (misalnya setiap Jumat atau Minggu) untuk rutin minum 1 tablet TTD setelah makan malam agar tidak mudah lupa dan terhindar dari 5L.',
              duration: '1x seminggu',
              hasChecklist: true,
              checklistTitle: 'Checklist pengingat TTD bulan ini (1 tablet/minggu):',
            }
          : nutritionFocus === 'sugar'
            ? {
                category: 'gizi',
                title: 'Tukar 1 minuman manis dengan air putih dingin',
                action:
                  'Bawa botol air minum sendiri ke sekolah. Ganti satu kebiasaan jajan minuman manis hari ini dengan air putih atau buah potong segar.',
                duration: 'Setiap hari sekolah',
                hasChecklist: true,
                checklistTitle: 'Checklist pengingat TTD bulan ini (1 tablet/minggu):',
              }
            : {
                category: 'gizi',
                title: 'Bekal protein sederhana di pagi hari',
                action:
                  'Siapkan sarapan atau bekal cepat kaya protein seperti 1 butir telur rebus, roti selai kacang, atau susu hangat sebelum jam pelajaran pertama.',
                duration: '5 menit di pagi hari',
                hasChecklist: true,
                checklistTitle: 'Checklist pengingat TTD bulan ini (1 tablet/minggu):',
              }
        : {
            category: 'gizi',
            title: 'Jaga konsistensi TTD & warna piring makan',
            action:
              'Pertahankan kebiasaan makan teraturmu. Pastikan setiap hari ada sayur/buah serta patuhi jadwal 1 tablet TTD setiap minggu.',
            duration: 'Rutin mingguan',
            hasChecklist: true,
            checklistTitle: 'Checklist pengingat TTD bulan ini (1 tablet/minggu):',
          }
    : // Male-specific nutrition & stamina habits
      zone === 'merah'
      ? nutritionFocus === 'vape'
        ? {
            category: 'gizi',
            title: 'Jeda bebas rokok/vape & isi tubuh dengan protein',
            action:
              'Mulai tantangan 7 hari bebas rokok/vape sambil mengganti kebiasaan ngemil/merokok dengan air putih dingin dan bekal tinggi protein (telur, ayam, tempe) agar paru dan stamina kembali prima.',
            duration: 'Tantangan 7 hari',
            hasChecklist: true,
            checklistTitle: 'Checklist konsistensi bekal protein & bebas vape (4 minggu):',
          }
        : {
            category: 'gizi',
            title: 'Wajib sarapan protein & tambah sayur hijau',
            action:
              'Jangan berangkat sekolah dengan perut kosong. Isi pagi dengan sumber protein dan zat besi (telur, tahu/tempe, ikan, atau bayam) serta kurangi minuman manis agar tidak mudah 5L.',
            duration: 'Setiap pagi',
            hasChecklist: true,
            checklistTitle: 'Checklist kebiasaan sarapan protein (4 minggu):',
          }
      : zone === 'kuning'
        ? nutritionFocus === 'sugar'
          ? {
              category: 'gizi',
              title: 'Ganti minuman manis kemasan dengan air putih',
              action:
                'Bawa botol minum isi ulang saat sekolah dan olahraga. Tukar minimal 1 minuman manis per hari dengan air putih agar fokus belajar lebih stabil.',
              duration: 'Setiap hari sekolah',
              hasChecklist: true,
              checklistTitle: 'Checklist tukar minuman manis ke air putih (4 minggu):',
            }
          : {
              category: 'gizi',
              title: 'Bawa bekal protein tinggi dari rumah',
              action:
                'Siapkan bekal praktis seperti telur rebus, roti isi ayam/telur, atau susu untuk menjaga energi tetap kuat hingga pulang sekolah dan mencegah 5L.',
              duration: '5 menit di pagi hari',
              hasChecklist: true,
              checklistTitle: 'Checklist kebiasaan bekal protein (4 minggu):',
            }
        : {
            category: 'gizi',
            title: 'Pertahankan porsi protein, sayur & hidrasi',
            action:
              'Pola makanmu sudah berada di jalur sehat. Pertahankan konsumsi protein hewani/nabati, buah, sayur hijau, serta minimal 8 gelas air putih sehari.',
            duration: 'Rutin harian',
            hasChecklist: true,
            checklistTitle: 'Checklist kebiasaan gizi seimbang (4 minggu):',
          };

  return { mentalHabit, nutritionHabit };
}

export function scoreQuickScreening(answers: QuickAnswers, gender: Gender): ScreeningResult {
  const mentalScore = answers.stress + answers.sleep + answers.screenTime; // 0..6
  const nutritionScore = answers.skipMeal + answers.sweetFastFood + answers.anemiaTtd; // 0..6
  const totalScore = mentalScore + nutritionScore; // 0..12

  let zone: TriageZone = 'hijau';
  const redFlags: string[] = [];

  if (answers.stress === 2 && answers.sleep === 2) {
    redFlags.push('Tingkat stres/overthinking tinggi disertai kurang tidur berulang.');
  }
  if (answers.anemiaTtd === 2) {
    redFlags.push(
      gender === 'perempuan'
        ? 'Gejala 5L sering dirasakan dan belum rutin mengonsumsi Tablet Tambah Darah (TTD).'
        : 'Gejala 5L sering dirasakan dengan asupan protein/zat besi yang masih kurang.'
    );
  }

  if (totalScore >= 8 || mentalScore >= 5 || nutritionScore >= 5) {
    zone = 'merah';
  } else if (totalScore >= 4 || mentalScore >= 3 || nutritionScore >= 3) {
    zone = 'kuning';
  }

  const mentalFocus: 'sleep' | 'stress' | 'screen' | 'general' =
    answers.screenTime >= 2
      ? 'screen'
      : answers.sleep >= 2
        ? 'sleep'
        : answers.stress >= 1
          ? 'stress'
          : 'general';

  const nutritionFocus: 'ttd' | 'breakfast' | 'sugar' | 'protein' | 'general' =
    answers.anemiaTtd >= 1
      ? gender === 'perempuan'
        ? 'ttd'
        : 'protein'
      : answers.sweetFastFood >= 1
        ? 'sugar'
        : answers.skipMeal >= 1
          ? 'breakfast'
          : 'general';

  const { mentalHabit, nutritionHabit } = getDualHabits(zone, gender, mentalFocus, nutritionFocus);

  const headlineMap: Record<TriageZone, string> = {
    hijau: 'Zona Hijau — Kondisimu Aman & Baik',
    kuning: 'Zona Kuning — Perlu Perhatian Ringan',
    merah: 'Zona Merah — Tubuh & Pikiranmu Butuh Ditemani',
  };

  const summaryMap: Record<TriageZone, string> = {
    hijau:
      'Rutinitas istirahat, emosi, dan gizimu saat ini berada pada jalur baik. Teruskan kebiasaan kecil agar tetap stabil di tengah aktivitas sekolah.',
    kuning:
      'Ada beberapa tanda kelelahan, pola tidur, atau kebiasaan makan yang mulai mengganggu energi harianmu. Dua langkah kecil di bawah ini bisa membantumu memulihkannya.',
    merah:
      'Hasil evaluasi cepat menunjukkan beban stres, kurang tidur, atau risiko gizi/anemia yang cukup tinggi. Kamu tidak harus menghadapinya sendiri — pertimbangkan untuk berbicara dengan Guru BK atau PIK-R.',
  };

  const mentalZone: TriageZone = mentalScore >= 5 ? 'merah' : mentalScore >= 3 ? 'kuning' : 'hijau';
  const nutritionZone: TriageZone =
    nutritionScore >= 5 ? 'merah' : nutritionScore >= 3 ? 'kuning' : 'hijau';

  const metrics: SubMetric[] = [
    {
      label: 'Kesejahteraan Mental',
      value: `${mentalScore} / 6`,
      status:
        mentalZone === 'hijau' ? 'Baik' : mentalZone === 'kuning' ? 'Perlu perhatian' : 'Risiko tinggi',
      zone: mentalZone,
      note: 'Gabungan tingkat stres harian, rata-rata jam tidur, dan durasi layar sebelum tidur.',
    },
    {
      label: gender === 'perempuan' ? 'Beban Ganda Gizi & TTD' : 'Beban Ganda Gizi & Stamina',
      value: `${nutritionScore} / 6`,
      status:
        nutritionZone === 'hijau'
          ? 'Baik'
          : nutritionZone === 'kuning'
            ? 'Perlu perhatian'
            : 'Risiko tinggi',
      zone: nutritionZone,
      note:
        gender === 'perempuan'
          ? 'Gabungan keteraturan makan, minuman manis/instan, gejala 5L, dan kepatuhan TTD.'
          : 'Gabungan keteraturan makan, minuman manis/instan, gejala 5L, dan asupan zat besi/protein.',
    },
  ];

  return {
    id: `quick-${Date.now()}`,
    type: 'cepat',
    createdAt: new Date().toISOString(),
    gender,
    zone,
    headline: headlineMap[zone],
    summary: summaryMap[zone],
    totalScoreLabel: `${totalScore} / 12 poin risiko`,
    mentalScoreLabel: `${mentalScore} / 6`,
    nutritionScoreLabel: `${nutritionScore} / 6`,
    mentalHabit,
    nutritionHabit,
    metrics,
    redFlags,
  };
}

export function scoreComprehensive(data: ComprehensiveFormData): ScreeningResult {
  const gender: Gender = data.socio.gender === 'laki-laki' ? 'laki-laki' : 'perempuan';
  const imt = calculateIMT(Number(data.socio.weightKg), Number(data.socio.heightCm));
  const ipaq = scoreIPAQ(data.ipaq);
  const ffq = scoreFFQ(data.ffq);
  const repro =
    gender === 'perempuan'
      ? scoreFemaleReproductive(data.femaleRepro)
      : scoreMaleReproductive(data.maleRepro);
  const sdq = scoreSDQ(data.sdq);

  const zones: TriageZone[] = [imt.zone, ipaq.zone, ffq.zone, repro.zone, sdq.zone];
  const redCount = zones.filter((z) => z === 'merah').length;
  const yellowCount = zones.filter((z) => z === 'kuning').length;

  let zone: TriageZone = 'hijau';
  if (sdq.zone === 'merah' || redCount >= 2 || (redCount >= 1 && yellowCount >= 2)) {
    zone = 'merah';
  } else if (redCount >= 1 || yellowCount >= 2 || sdq.zone === 'kuning') {
    zone = 'kuning';
  }

  const redFlags: string[] = [];
  if (sdq.zone === 'merah') {
    redFlags.push(
      `Skor total kesulitan SDQ (${sdq.totalDifficulties}/40) masuk kategori ${sdq.category}.`
    );
  }
  if (imt.zone === 'merah') {
    redFlags.push(`IMT ${imt.value} (${imt.category}) membutuhkan pemantauan gizi.`);
  }
  if (ffq.zone === 'merah') {
    redFlags.push('Pola konsumsi pangan harian menunjukkan risiko beban ganda gizi.');
  }
  if (repro.flags.length > 0 && repro.zone !== 'hijau') {
    redFlags.push(...repro.flags.slice(0, 2));
  }

  const mentalFocus: 'sleep' | 'stress' | 'screen' | 'general' =
    sdq.hyperactivity >= 5 ? 'screen' : sdq.emotional >= 5 ? 'stress' : 'general';

  const nutritionFocus: 'ttd' | 'breakfast' | 'sugar' | 'protein' | 'vape' | 'general' =
    gender === 'laki-laki' &&
    (data.maleRepro.smokingVape === 'rutin' || data.maleRepro.smokingVape === 'kadang')
      ? 'vape'
      : gender === 'perempuan' && data.femaleRepro.ttdConsumption !== 'rutin_mingguan'
        ? 'ttd'
        : data.ffq.minuman_manis === 'harian' || data.ffq.minuman_manis === 'harian_lebih'
          ? 'sugar'
          : 'protein';

  const { mentalHabit, nutritionHabit } = getDualHabits(zone, gender, mentalFocus, nutritionFocus);

  const displayName = data.socio.nameOrInitial.trim();
  const headlineMap: Record<TriageZone, string> = {
    hijau: displayName
      ? `Zona Hijau — Profil Kesehatan ${displayName} Stabil`
      : 'Zona Hijau — Profil Kesehatanmu Stabil',
    kuning: displayName
      ? `Zona Kuning — Beberapa Aspek ${displayName} Perlu Dikuatkan`
      : 'Zona Kuning — Beberapa Aspek Perlu Dikuatkan',
    merah: displayName
      ? `Zona Merah — ${displayName}, Kami Anjurkan Pendampingan`
      : 'Zona Merah — Direkomendasikan Pendampingan Terarah',
  };

  const summaryMap: Record<TriageZone, string> = {
    hijau:
      'Dari kelima modul (IMT, aktivitas fisik IPAQ, pola makan FFQ, kesehatan reproduksi, dan SDQ remaja), kondisi fisik serta emosionalmu secara keseluruhan berada dalam rentang aman.',
    kuning:
      'Beberapa modul menunjukkan area pencegahan yang baik untuk mulai diperbaiki secara perlahan—baik dari pola makan, aktivitas fisik, kesehatan reproduksi, maupun keseimbangan emosi.',
    merah:
      'Ditemukan indikator risiko tinggi pada satu atau beberapa modul utama. Kami sangat menganjurkanmu menjadwalkan obrolan santai bersama Guru BK, petugas UKS, atau konselor sebaya PIK-R.',
  };

  const metrics: SubMetric[] = [
    {
      label: 'Indeks Massa Tubuh (IMT)',
      value: `${imt.value} kg/m²`,
      status: imt.category,
      zone: imt.zone,
      note: imt.note,
    },
    {
      label: 'Aktivitas Fisik (IPAQ)',
      value: `${ipaq.totalMet.toLocaleString('id-ID')} MET-mnt/mgg`,
      status: ipaq.category,
      zone: ipaq.zone,
      note: ipaq.sedentaryRisk
        ? `Waktu duduk tinggi (${data.ipaq.sittingHoursPerDay} jam/hari). Sisipkan peregangan tiap 1 jam.`
        : `Waktu duduk ${data.ipaq.sittingHoursPerDay} jam/hari.`,
    },
    {
      label: 'Pola Konsumsi (FFQ)',
      value: `${ffq.score} / ${ffq.maxScore}`,
      status: ffq.category,
      zone: ffq.zone,
      note: ffq.notes[0] ?? 'Kombinasi pangan pokok, protein, sayur, dan buah sudah cukup beragam.',
    },
    {
      label:
        gender === 'perempuan'
          ? 'Kesehatan Reproduksi Putri & TTD'
          : 'Kesehatan Reproduksi Putra & Kebiasaan Sehat',
      value: `Skor risiko ${repro.riskPoints}`,
      status: repro.category,
      zone: repro.zone,
      note:
        repro.flags[0] ??
        (gender === 'perempuan'
          ? 'Kebersihan menstruasi, kesehatan reproduksi, dan kepatuhan TTD terjaga baik.'
          : 'Kebersihan diri, pemahaman batasan fisik, dan gaya hidup bebas rokok/vape terjaga baik.'),
    },
    {
      label: 'Perilaku & Emosional (SDQ Remaja)',
      value: `${sdq.totalDifficulties} / 40`,
      status: sdq.shortCategory,
      zone: sdq.zone,
      note: `${sdq.category} · Kekuatan prososial: ${sdq.prosocial} / 10.`,
    },
  ];

  return {
    id: `full-${Date.now()}`,
    type: 'lengkap',
    createdAt: new Date().toISOString(),
    gender,
    nameOrInitial: displayName || undefined,
    zone,
    headline: headlineMap[zone],
    summary: summaryMap[zone],
    totalScoreLabel: `${redCount} merah · ${yellowCount} kuning · ${zones.length - redCount - yellowCount} hijau`,
    mentalScoreLabel: `SDQ ${sdq.totalDifficulties}/40 (${sdq.shortCategory})`,
    nutritionScoreLabel: `IMT ${imt.value} · FFQ ${ffq.score}/${ffq.maxScore}`,
    mentalHabit,
    nutritionHabit,
    metrics,
    sdqDetail: sdq,
    redFlags,
  };
}

export function moderateText(
  text: string,
  customCriticalKeywords: string[] = DEFAULT_CRITICAL_KEYWORDS,
  customWatchKeywords: string[] = DEFAULT_WATCH_KEYWORDS
): {
  riskLevel: RiskLevel;
  matchedKeywords: string[];
} {
  const normalized = text.toLowerCase();
  const criticalHits = customCriticalKeywords.filter(
    (kw) => kw.trim().length > 0 && normalized.includes(kw.toLowerCase().trim())
  );
  if (criticalHits.length > 0) {
    return { riskLevel: 'kritis', matchedKeywords: Array.from(new Set(criticalHits)) };
  }

  const watchHits = customWatchKeywords.filter(
    (kw) => kw.trim().length > 0 && normalized.includes(kw.toLowerCase().trim())
  );
  if (watchHits.length > 0) {
    return { riskLevel: 'perlu_pantau', matchedKeywords: Array.from(new Set(watchHits)) };
  }

  return { riskLevel: 'aman', matchedKeywords: [] };
}
