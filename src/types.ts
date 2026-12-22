export type AppRoute = 'home' | 'quick' | 'comprehensive' | 'result' | 'curhat' | 'guide' | 'admin';

export type TriageZone = 'hijau' | 'kuning' | 'merah';

export type RiskLevel = 'aman' | 'perlu_pantau' | 'kritis';

export type Gender = 'perempuan' | 'laki-laki';

export interface QuickOption {
  label: string;
  sublabel?: string;
  score: number; // 0 = baik, 1 = sedang, 2 = risiko
}

export interface QuickQuestion {
  id: keyof QuickAnswers;
  domain: 'mental' | 'gizi';
  numberLabel: string;
  prompt: string;
  helper: string;
  options: QuickOption[];
}

export interface QuickAnswers {
  stress: number;
  sleep: number;
  screenTime: number;
  skipMeal: number;
  sweetFastFood: number;
  anemiaTtd: number;
}

export interface SociodemographyData {
  nameOrInitial: string;
  age: string;
  grade: string;
  gender: Gender | '';
  weightKg: string;
  heightCm: string;
  pocketMoney: string;
  livingEnvironment: string;
}

export interface IPAQData {
  vigorousDays: string;
  vigorousMinPerDay: string;
  moderateDays: string;
  moderateMinPerDay: string;
  walkingDays: string;
  walkingMinPerDay: string;
  sittingHoursPerDay: string;
}

export type FFQFrequency =
  | 'harian_lebih'
  | 'harian'
  | 'mingguan_3_6'
  | 'mingguan_1_2'
  | 'jarang';

export interface FFQItem {
  id: string;
  group: string;
  examples: string;
  isProtective: boolean;
}

export type FFQData = Partial<Record<string, FFQFrequency>>;

export interface FemaleReproData {
  hasMenstruated: 'sudah' | 'belum' | '';
  cycleRegularity: 'teratur' | 'kadang_tidak' | 'tidak_teratur' | '';
  durationDays: 'kurang_3' | 'normal_3_7' | 'lebih_7' | '';
  dysmenorrhea: 'tidak_ada' | 'ringan' | 'sedang' | 'berat' | '';
  padChangeFreq: 'lebih_4x' | 'normal_3_4x' | 'kurang_3x' | '';
  hygieneWash: 'air_bersih_depan_belakang' | 'sering_sabun_wangi' | 'jarang_kering' | '';
  keputihanAbnormal: 'tidak_ada' | 'normal_bening' | 'abnormal' | '';
  anemiaHistory: 'tidak' | 'pernah_gejala' | 'ya_terdiagnosis' | '';
  ttdConsumption: 'rutin_mingguan' | 'kadang' | 'tidak_pernah' | '';
}

export interface MaleReproData {
  wetDream: 'belum' | 'sudah_paham' | 'sudah_bingung' | '';
  maleHygiene: 'bersih_rutin' | 'kadang_lupa' | 'sering_lembap_gatal' | '';
  smokingVape: 'tidak_pernah' | 'pernah_coba' | 'kadang' | 'rutin' | '';
  boundariesUnderstanding: 'sangat_paham' | 'cukup_paham' | 'belum_paham' | '';
  maleAnemiaSymptoms: 'tidak' | 'kadang_5l' | 'sering_5l' | '';
}

export type SDQResponse = 0 | 1 | 2; // 0 = Tidak Benar, 1 = Agak Benar, 2 = Selalu Benar

export type SDQSubscale =
  | 'emotional'
  | 'conduct'
  | 'hyperactivity'
  | 'peer'
  | 'prosocial';

export interface SDQItem {
  number: number;
  text: string;
  subscale: SDQSubscale;
  tag: string;
  reverse?: boolean;
}

export interface ComprehensiveFormData {
  socio: SociodemographyData;
  ipaq: IPAQData;
  ffq: FFQData;
  femaleRepro: FemaleReproData;
  maleRepro: MaleReproData;
  sdq: Record<number, SDQResponse>;
}

export interface MicroHabit {
  category: 'mental' | 'gizi';
  title: string;
  action: string;
  duration: string;
  hasBreathingTimer?: boolean;
  hasChecklist?: boolean;
  checklistTitle?: string;
}

export interface SubMetric {
  label: string;
  value: string;
  status: string;
  zone: TriageZone;
  note?: string;
}

export interface SDQScoreResult {
  emotional: number;
  conduct: number;
  hyperactivity: number;
  peer: number;
  prosocial: number;
  totalDifficulties: number;
  category:
    | 'Normal (Stabil)'
    | 'Borderline (Rentan / Butuh Dukungan Ringan)'
    | 'Abnormal (Risiko Tinggi / Perlu Pendampingan Profesional)';
  shortCategory: 'Normal' | 'Borderline' | 'Abnormal';
  zone: TriageZone;
}

export interface ScreeningResult {
  id: string;
  type: 'cepat' | 'lengkap';
  createdAt: string;
  gender: Gender;
  nameOrInitial?: string;
  zone: TriageZone;
  headline: string;
  summary: string;
  totalScoreLabel: string;
  mentalScoreLabel: string;
  nutritionScoreLabel: string;
  mentalHabit: MicroHabit;
  nutritionHabit: MicroHabit;
  metrics: SubMetric[];
  sdqDetail?: SDQScoreResult;
  redFlags: string[];
}

export interface EmailDeliveryRecord {
  status: 'terkirim' | 'tersimpan_belum_terkirim' | 'tanpa_email' | 'gagal';
  recipientCount: number;
  provider: 'resend' | 'formspree' | 'none';
  note: string;
  attemptedAt: string;
}

export interface EmailRecipient {
  id: string;
  email: string;
  label: string;
  active: boolean;
  createdAt: string;
}

export interface CounselingBooking {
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
  emailDelivery?: EmailDeliveryRecord;
}

export interface SecretMessageReceipt {
  id: string;
  ticketCode: string;
  alias: string;
  topic: string;
  createdAt: string;
  riskLevel: RiskLevel;
}

export interface SecretMessage {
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
  emailDelivery?: EmailDeliveryRecord;
}

export interface AdminDashboardData {
  stats: {
    totalScreenings: number;
    zoneCounts: { hijau: number; kuning: number; merah: number };
    genderCounts: { perempuan: number; 'laki-laki': number };
    typeCounts: { cepat: number; lengkap: number };
    sdqCounts: { Normal: number; Borderline: number; Abnormal: number };
    totalBookings: number;
    totalSecretMessages: number;
    pendingActions: number;
    priorityMessages: number;
  };
  bookings: CounselingBooking[];
  secretMessages: SecretMessage[];
  emailRecipients: EmailRecipient[];
  emailProvider: {
    provider: 'resend' | 'formspree' | 'none';
    configured: boolean;
    label: string;
  };
  recentScreenings: {
    id: string;
    type: 'cepat' | 'lengkap';
    gender: Gender;
    zone: TriageZone;
    sdqShortCategory?: 'Normal' | 'Borderline' | 'Abnormal';
    createdAt: string;
  }[];
}
