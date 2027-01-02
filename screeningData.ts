import type { Gender, QuickAnswers } from '../types';

export interface QuickQuestion {
  id: keyof QuickAnswers;
  numberLabel: string;
  domain: 'mental' | 'nutrition';
  prompt: string;
  helper: string;
  options: { score: number; label: string; sublabel?: string }[];
}

export function getQuickQuestions(gender: Gender): QuickQuestion[] {
  return [
    {
      id: 'q1' as keyof QuickAnswers,
      numberLabel: 'Pertanyaan 1 dari 6',
      domain: 'mental',
      prompt: 'Dalam 2 minggu terakhir, seberapa sering kamu merasa cemas, gelisah, atau sulit menenangkan pikiran?',
      helper: 'Pilih kondisi yang paling menggambarkan perasaanmu akhir-akhir ini.',
      options: [
        { score: 0, label: 'Tidak pernah / hampir tidak pernah' },
        { score: 1, label: 'Beberapa hari dalam seminggu' },
        { score: 2, label: 'Lebih dari separuh waktu' },
        { score: 3, label: 'Hampir setiap hari' },
      ],
    },
    {
      id: 'q2' as keyof QuickAnswers,
      numberLabel: 'Pertanyaan 2 dari 6',
      domain: 'mental',
      prompt: 'Seberapa sering kamu merasa murung, kehilangan semangat, atau kurang tertarik melakukan kegiatan harian?',
      helper: 'Termasuk saat belajar, berkumpul dengan teman, atau menjalani hobi.',
      options: [
        { score: 0, label: 'Tidak pernah / tetap bersemangat' },
        { score: 1, label: 'Kadang-kadang saja' },
        { score: 2, label: 'Cukup sering dalam seminggu' },
        { score: 3, label: 'Hampir setiap hari' },
      ],
    },
    {
      id: 'q3' as keyof QuickAnswers,
      numberLabel: 'Pertanyaan 3 dari 6',
      domain: 'mental',
      prompt: 'Bagaimana kualitas tidur dan kemampuanmu mengelola stres saat menghadapi tugas atau masalah?',
      helper: 'Perhatikan apakah kamu sering sulit tidur atau mudah kewalahan.',
      options: [
        { score: 0, label: 'Tidur cukup & stres terkendali dengan baik' },
        { score: 1, label: 'Sesekali sulit tidur saat banyak pikiran' },
        { score: 2, label: 'Sering begadang karena cemas / overthinking' },
        { score: 3, label: 'Sangat terganggu hampir setiap malam' },
      ],
    },
    {
      id: 'q4' as keyof QuickAnswers,
      numberLabel: 'Pertanyaan 4 dari 6',
      domain: 'nutrition',
      prompt: 'Seberapa rutin kamu sarapan bergizi dan mengonsumsi sayur serta buah setiap hari?',
      helper: 'Pola makan teratur membantu menjaga energi dan konsentrasi.',
      options: [
        { score: 0, label: 'Rutin setiap hari' },
        { score: 1, label: '3–5 hari dalam seminggu' },
        { score: 2, label: 'Jarang (1–2 hari seminggu)' },
        { score: 3, label: 'Hampir tidak pernah' },
      ],
    },
    {
      id: 'q5' as keyof QuickAnswers,
      numberLabel: 'Pertanyaan 5 dari 6',
      domain: 'nutrition',
      prompt:
        gender === 'perempuan'
          ? 'Apakah kamu sering merasakan gejala 5L (Lemah, Letih, Lesu, Lelah, Lalai) dan rutin minum Tablet Tambah Darah (TTD)?'
          : 'Seberapa sering kamu merasakan gejala 5L (Lemah, Letih, Lesu, Lelah, Lalai) saat beraktivitas?',
      helper:
        gender === 'perempuan'
          ? 'Remaja putri dianjurkan minum 1 tablet TTD setiap minggu untuk mencegah anemia.'
          : 'Gejala 5L dapat menandakan kurangnya asupan zat besi atau istirahat.',
      options:
        gender === 'perempuan'
          ? [
              { score: 0, label: 'Tidak ada gejala 5L & rutin minum TTD mingguan' },
              { score: 1, label: 'Tidak ada gejala 5L, tetapi kadang lupa minum TTD' },
              { score: 2, label: 'Sering merasa 5L / pusing & jarang minum TTD' },
              { score: 3, label: 'Sangat sering 5L / pusing & tidak pernah minum TTD' },
            ]
          : [
              { score: 0, label: 'Stamina bugar, tidak pernah 5L' },
              { score: 1, label: 'Sesekali lelah setelah aktivitas berat' },
              { score: 2, label: 'Sering mengantuk, lemas, atau pusing di siang hari' },
              { score: 3, label: 'Hampir setiap hari merasa lemas dan sulit fokus' },
            ],
    },
    {
      id: 'q6' as keyof QuickAnswers,
      numberLabel: 'Pertanyaan 6 dari 6',
      domain: 'nutrition',
      prompt: 'Seberapa sering kamu mengonsumsi minuman manis kemasan, gorengan berlebihan, atau makanan instan?',
      helper: 'Konsumsi gula, garam, dan lemak berlebih memengaruhi kebugaran remaja.',
      options: [
        { score: 0, label: 'Jarang (< 1 kali seminggu)' },
        { score: 1, label: '1–2 kali seminggu' },
        { score: 2, label: '3–5 kali seminggu' },
        { score: 3, label: 'Hampir setiap hari' },
      ],
    },
  ];
}

export const GRADE_OPTIONS = [
  'SMP / MTs',
  'SMA / SMK / MA',
  'Mahasiswa / Perguruan Tinggi',
  'Umum / Bekerja',
];

export const POCKET_MONEY_OPTIONS = [
  '< Rp 10.000 / hari',
  'Rp 10.000 – Rp 20.000 / hari',
  'Rp 20.001 – Rp 35.000 / hari',
  '> Rp 35.000 / hari',
];

export const LIVING_ENV_OPTIONS = [
  'Tinggal bersama orang tua / keluarga',
  'Tinggal di kos / asrama / pesantren',
  'Tinggal bersama kerabat / wali',
];

export const FFQ_OPTIONS = [
  { value: 'tidak_pernah', label: 'Tidak Pernah', shortLabel: 'Tidak Pernah' },
  { value: '1_3_bulan', label: '1–3x / bulan', shortLabel: '1–3x/bln' },
  { value: '1_2_minggu', label: '1–2x / minggu', shortLabel: '1–2x/mgg' },
  { value: '3_6_minggu', label: '3–6x / minggu', shortLabel: '3–6x/mgg' },
  { value: 'setiap_hari', label: 'Setiap hari (≥1x)', shortLabel: 'Tiap Hari' },
];

export const FFQ_ITEMS = [
  { id: 'pokok', group: 'Makanan Pokok', examples: 'Nasi, roti, kentang, jagung, umbi-umbian', isProtective: true },
  { id: 'hewani', group: 'Protein Hewani', examples: 'Telur, ikan, ayam, daging sapi, hati ayam', isProtective: true },
  { id: 'nabati', group: 'Protein Nabati', examples: 'Tempe, tahu, kacang-kacangan, edamame', isProtective: true },
  { id: 'sayur', group: 'Sayuran', examples: 'Bayam, kangkung, brokoli, wortel, sawi', isProtective: true },
  { id: 'buah', group: 'Buah-buahan', examples: 'Pisang, jeruk, pepaya, apel, jambu biji', isProtective: true },
  { id: 'susu', group: 'Susu & Olahannya', examples: 'Susu UHT, yogurt, keju', isProtective: true },
  { id: 'manis', group: 'Minuman & Makanan Manis', examples: 'Teh kemasan, boba, soda, kue manis, cokelat', isProtective: false },
  { id: 'cepat_saji', group: 'Makanan Cepat Saji & Instan', examples: 'Mi instan, gorengan, sosis/nugget, burger', isProtective: false },
];

export const SDQ_ITEMS = Array.from({ length: 25 }, (_, idx) => {
  const num = idx + 1;
  const statements: Record<number, { text: string; tag: string }> = {
    1: { text: 'Saya berusaha bersikap baik kepada orang lain dan peduli dengan perasaan mereka.', tag: 'Prososial' },
    2: { text: 'Saya gelisah, tidak bisa diam terlalu lama.', tag: 'Hiperaktivitas' },
    3: { text: 'Saya sering mengeluh sakit kepala, sakit perut, atau merasa tidak enak badan.', tag: 'Emosional' },
    4: { text: 'Saya mau berbagi dengan teman sebaya (makanan, catatan, barang).', tag: 'Prososial' },
    5: { text: 'Saya sering marah meledak-ledak dan sulit mengendalikan emosi.', tag: 'Perilaku' },
    6: { text: 'Saya lebih suka menyendiri daripada bergabung dengan kegiatan bersama teman.', tag: 'Teman Sebaya' },
    7: { text: 'Saya biasanya melakukan apa yang diminta oleh orang tua atau guru.', tag: 'Perilaku' },
    8: { text: 'Saya banyak merasa khawatir atau overthinking terhadap berbagai hal.', tag: 'Emosional' },
    9: { text: 'Saya siap menolong jika ada teman atau keluarga yang terluka, sedih, atau kesulitan.', tag: 'Prososial' },
    10: { text: 'Saya terus-menerus bergerak gelisah atau tidak tenang saat duduk belajar.', tag: 'Hiperaktivitas' },
    11: { text: 'Saya memiliki setidaknya satu orang teman dekat yang bisa dipercaya.', tag: 'Teman Sebaya' },
    12: { text: 'Saya sering bertengkar atau berdebat kasar dengan orang lain.', tag: 'Perilaku' },
    13: { text: 'Saya sering merasa tidak bahagia, murung, atau mudah menangis.', tag: 'Emosional' },
    14: { text: 'Pada umumnya teman-teman sebaya menyukai dan menerima saya.', tag: 'Teman Sebaya' },
    15: { text: 'Perhatian saya mudah teralihkan sehingga sulit berkonsentrasi penuh.', tag: 'Hiperaktivitas' },
    16: { text: 'Saya merasa gugup atau kehilangan percaya diri dalam situasi baru.', tag: 'Emosional' },
    17: { text: 'Saya bersikap ramah kepada adik kelas atau anak-anak yang lebih muda.', tag: 'Prososial' },
    18: { text: 'Saya sering dituduh berbohong atau tidak jujur oleh orang di sekitar.', tag: 'Perilaku' },
    19: { text: 'Saya sering menjadi sasaran ejekan, perundungan, atau dikucilkan teman.', tag: 'Teman Sebaya' },
    20: { text: 'Saya sering menawarkan diri membantu orang tua, guru, atau teman tanpa diminta.', tag: 'Prososial' },
    21: { text: 'Saya berpikir terlebih dahulu sebelum bertindak atau mengambil keputusan.', tag: 'Hiperaktivitas' },
    22: { text: 'Saya pernah mengambil barang yang bukan milik saya di rumah atau sekolah.', tag: 'Perilaku' },
    23: { text: 'Saya lebih mudah bergaul dengan orang dewasa dibandingkan teman sebaya.', tag: 'Teman Sebaya' },
    24: { text: 'Saya memiliki banyak rasa takut dan mudah merasa cemas.', tag: 'Emosional' },
    25: { text: 'Saya mampu menyelesaikan tugas atau pekerjaan sampai tuntas dengan fokus yang baik.', tag: 'Hiperaktivitas' },
  };
  return {
    number: num,
    text: statements[num].text,
    tag: statements[num].tag,
  };
});

export const CURHAT_TOPICS = [
  { id: 'stres-akademik', label: 'Stres Belajar & Tugas', desc: 'Tekanan ujian, nilai, dan manajemen waktu' },
  { id: 'pertemanan-keluarga', label: 'Pertemanan & Keluarga', desc: 'Konflik dengan teman, pasangan, atau orang tua' },
  { id: 'overthinking-emosi', label: 'Overthinking & Kecemasan', desc: 'Rasa cemas berlebih, sulit tidur, atau burnout' },
  { id: 'gizi-tubuh', label: 'Gizi, Anemia & Citra Tubuh', desc: 'Pola makan, kelelahan 5L, dan kesehatan fisik' },
  { id: 'kespro-pubertas', label: 'Kesehatan Reproduksi', desc: 'Siklus haid, pubertas, dan batasan diri' },
];
export function generateAnonymousAlias(): string {
const adjectives = ['Tenang', 'Hangat', 'Cerah', 'Tangguh', 'Damai', 'Bijak'];
const animals = ['Kucing', 'Rusa', 'Lumba', 'Merpati', 'Panda', 'Rubah'];
const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
const ani = animals[Math.floor(Math.random() * animals.length)];
const num = Math.floor(10 + Math.random() * 90);
return ${adj} ${ani} #${num};
}
