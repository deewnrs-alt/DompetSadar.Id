import React from 'react';
import { ArrowRight, CheckCircle2, PlayCircle } from 'lucide-react';
import { DompetMascot } from '../components/DompetMascot';
import { FeatureSpotIllustration, HeroSceneIllustration } from '../components/PageIllustrations';

interface LandingPageProps {
  onStartOnboarding: () => void;
  onGoToLogin: () => void;
  onTryDemo: () => void;
}

const BENEFITS = [
  {
    title: 'Kenali Siklus Danamu.',
    description: 'Ketahui kapan uang masuk dan kapan kebutuhan harus dibayar.',
    bg: 'bg-[#EBF5FE]',
    border: 'border-[#CFE5FA]',
    accentText: 'text-[#1E5C8A]',
    iconVariant: 'cycle' as const,
  },
  {
    title: 'Cek Sebelum Check-Out.',
    description: 'Pastikan pengeluaran tidak mengganggu kebutuhan berikutnya.',
    bg: 'bg-[#FFF0E8]',
    border: 'border-[#F7D7C7]',
    accentText: 'text-[#8B3E22]',
    iconVariant: 'simulator' as const,
  },
  {
    title: 'Rencanakan Lebih Tenang.',
    description:
      'Pahami kondisi keuangan dan pertimbangkan alternatif sebelum mengambil keputusan.',
    bg: 'bg-[#E9F8F1]',
    border: 'border-[#C8ECDA]',
    accentText: 'text-[#1C6B4B]',
    iconVariant: 'allocation' as const,
  },
];

const FIVE_FEATURES = [
  {
    name: 'Income Cycle & Academic Cashflow Planner',
    description:
      'Kelola uang saku, beasiswa, magang, hingga freelance beserta jadwal UKT, praktikum, dan kalender arus kas.',
    bg: 'bg-[#EBF5FE]',
    border: 'border-[#C9E2FA]',
    tagText: 'Sky Blue & Lavender',
    variant: 'cycle' as const,
  },
  {
    name: 'Fund Allocation & Safe-to-Spend',
    description:
      'Pisahkan tabungan dan dana darurat secara jelas, lalu hitung dana yang benar-benar aman dibelanjakan tanpa hitung ganda.',
    bg: 'bg-[#E9F8F1]',
    border: 'border-[#C7EBDA]',
    tagText: 'Mint & Butter Yellow',
    variant: 'allocation' as const,
  },
  {
    name: 'Fund Runway Tracker',
    description:
      'Simulasikan daya tahan dana hari demi hari sampai pemasukan berikutnya lengkap dengan buffer dan deteksi tanggal rawan.',
    bg: 'bg-[#F4EEFC]',
    border: 'border-[#DFD1F6]',
    tagText: 'Lavender & Sky Blue',
    variant: 'runway' as const,
  },
  {
    name: 'Financial Scenario & Trade-Off Simulator',
    description:
      'Uji rencana pembelian, bandingkan alternatif, atau hadapi pengeluaran tak terduga tanpa mengubah saldo aktual sebelum konfirmasi.',
    bg: 'bg-[#FFF0E8]',
    border: 'border-[#F8D6C4]',
    tagText: 'Peach & Soft Coral',
    variant: 'simulator' as const,
  },
  {
    name: 'AI Financial Insight & Decision Assistant',
    description:
      'Diskusikan keputusan keuanganmu dengan asisten AI berbasis data DompetSadar aktual dan hasil perhitungan yang akurat.',
    bg: 'bg-[#FEF8E2]',
    border: 'border-[#F5E4AE]',
    tagText: 'Lavender, Mint & Butter',
    variant: 'ai' as const,
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Masukkan sumber pemasukan dan kebutuhan.',
    desc: 'Catat uang saku, beasiswa, atau freelance beserta kebutuhan rutin dan kewajiban kuliah.',
    bg: 'bg-[#EBF5FE]',
    numBg: 'bg-[#9BCBF3]',
  },
  {
    step: '02',
    title: 'Periksa alokasi dana dan kecukupan uang.',
    desc: 'Lihat Safe-to-Spend, pisahkan tabungan serta dana darurat, dan pantau Fund Runway.',
    bg: 'bg-[#E9F8F1]',
    numBg: 'bg-[#A8DCC5]',
  },
  {
    step: '03',
    title: 'Simulasikan keputusan dan pahami insight keuangan.',
    desc: 'Cek dampak check-out sebelum membeli dan konsultasikan alternatifnya bersama AI.',
    bg: 'bg-[#FFF7E8]',
    numBg: 'bg-[#F6D77A]',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartOnboarding,
  onGoToLogin,
  onTryDemo,
}) => {
  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#302B3A]">
      {/* Header: Logo + 3 Nav Links ONLY (No Masuk / Mulai Sekarang buttons at top-right) */}
      <header className="sticky top-0 z-30 bg-[#FAF9F6]/90 backdrop-blur-md border-b border-[#EDE8F5]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <a href="#top" className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <DompetMascot mood="happy" size={38} showCoins={false} />
            <span className="font-display text-xl font-bold tracking-tight text-[#302B3A]">
              DompetSadar
            </span>
          </a>

          <nav className="flex items-center gap-5 sm:gap-8 text-sm font-bold text-[#5A5568]">
            <a
              href="#manfaat"
              className="hover:text-[#302B3A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Manfaat
            </a>
            <a
              href="#fitur"
              className="hover:text-[#302B3A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              5 Fitur Utama
            </a>
            <a
              href="#cara-kerja"
              className="hover:text-[#302B3A] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Cara Kerja
            </a>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <main id="top">
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-14 md:pt-16 md:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6 animate-fade-slide-up">
              <p className="text-sm font-bold text-[#5C4591] tracking-wide">
                Teman cerdas untuk mengelola keuangan selama masa kuliah.
              </p>

              <div className="space-y-4">
                <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#302B3A] leading-[1.15] text-balance">
                  Kuliah Jalan, Dompet Aman, Masa Depan Nyaman!
                </h1>
                <p className="text-base sm:text-lg text-[#5A5568] leading-relaxed max-w-2xl">
                  Atur uangmu sesuai siklus pemasukan, persiapkan kebutuhan kuliah, dan pikirkan
                  setiap keputusan sebelum check-out.
                </p>
              </div>

              {/* Three Primary Access Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onStartOnboarding}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#B9A2E8] hover:bg-[#A68CE0] text-[#302B3A] font-extrabold text-sm sm:text-base shadow-sm transition-transform active:scale-[0.98] whitespace-nowrap"
                >
                  <span>Mulai Sekarang</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={onGoToLogin}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-white hover:bg-[#F4EEFC] text-[#302B3A] border border-[#D8C8F4] font-extrabold text-sm sm:text-base transition-colors whitespace-nowrap"
                >
                  <span>Masuk</span>
                </button>

                <button
                  type="button"
                  onClick={onTryDemo}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#A8DCC5] hover:bg-[#93D1B6] text-[#1C6B4B] font-extrabold text-sm sm:text-base shadow-sm transition-transform active:scale-[0.98] whitespace-nowrap"
                >
                  <PlayCircle className="w-4 h-4" />
                  <span>Coba Langsung (Data Demo Sasa)</span>
                </button>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-bold text-[#777384]">
                <span>Uang saku bulanan</span>
                <span aria-hidden="true">·</span>
                <span>Beasiswa per semester</span>
                <span aria-hidden="true">·</span>
                <span>Magang &amp; Freelance</span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <HeroSceneIllustration />
            </div>
          </div>
        </section>

        {/* Manfaat Section */}
        <section id="manfaat" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 md:py-16">
          <div className="max-w-2xl mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#302B3A]">
              Kenapa Mahasiswa Membutuhkan DompetSadar?
            </h2>
            <p className="mt-2 text-[#777384] text-base">
              Fokus kami menjawab pertanyaan terpenting: apakah uang yang kamu miliki sekarang cukup
              sampai pemasukan berikutnya diterima?
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {BENEFITS.map((item) => (
              <div
                key={item.title}
                className={`rounded-3xl ${item.bg} border ${item.border} p-6 transition-transform duration-200 hover:-translate-y-1`}
              >
                <FeatureSpotIllustration variant={item.iconVariant} size={68} />
                <h3 className={`mt-4 font-display text-xl font-bold ${item.accentText}`}>
                  {item.title}
                </h3>
                <p className="mt-2 text-sm sm:text-base text-[#302B3A]/85 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 5 Fitur Utama Section */}
        <section id="fitur" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 md:py-16">
          <div className="max-w-2xl mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#302B3A]">
              Lima Fitur Utama yang Saling Terhubung
            </h2>
            <p className="mt-2 text-[#777384] text-base">
              Setiap perubahan pemasukan, kewajiban, alokasi, dan transaksi langsung memperbarui
              perhitungan dan rekomendasi di seluruh aplikasi.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FIVE_FEATURES.map((feat, idx) => (
              <div
                key={feat.name}
                className={`rounded-3xl ${feat.bg} border ${feat.border} p-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-md ${
                  idx === 4 ? 'md:col-span-2 lg:col-span-1' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <FeatureSpotIllustration variant={feat.variant} size={66} />
                  <span className="text-xs font-extrabold text-[#777384] tabular-nums">
                    0{idx + 1}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-[#302B3A]">
                  {feat.name}
                </h3>
                <p className="mt-2 text-sm text-[#5A5568] leading-relaxed">{feat.description}</p>
              </div>
            ))}

            {/* 6th card highlighting Financial Recap */}
            <div className="rounded-3xl bg-[#FFF7E8] border border-[#F3DFB4] p-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-md">
              <div className="flex items-start justify-between gap-4">
                <FeatureSpotIllustration variant="recap" size={66} />
                <span className="text-xs font-extrabold text-[#7A5B0C]">Wrapped</span>
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-[#302B3A]">
                Financial Recap Interaktif
              </h3>
              <p className="mt-2 text-sm text-[#5A5568] leading-relaxed">
                Rangkuman pola transaksi aktual bergaya cerita visual agar kamu mudah mengevaluasi
                pengeluaran setiap bulan.
              </p>
            </div>
          </div>
        </section>

        {/* Cara Kerja Section */}
        <section id="cara-kerja" className="max-w-6xl mx-auto px-4 sm:px-6 py-12 md:py-16">
          <div className="rounded-[2.25rem] bg-white border border-[#E5DFF2] p-6 sm:p-10 shadow-sm">
            <div className="max-w-2xl mb-8">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#302B3A]">
                Cara Kerja DompetSadar
              </h2>
              <p className="mt-2 text-[#777384]">
                Tiga langkah praktis untuk mulai mengelola dana kuliah dengan lebih sadar.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {STEPS.map((item) => (
                <div key={item.step} className={`rounded-3xl ${item.bg} p-6`}>
                  <div
                    className={`w-10 h-10 rounded-2xl ${item.numBg} text-[#302B3A] font-display font-bold flex items-center justify-center text-base`}
                  >
                    {item.step}
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-[#302B3A]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-[#5A5568] leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>

            <div className="mt-8 pt-6 border-t border-[#EDE8F5] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-sm font-bold text-[#1C6B4B]">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>Siap melihat contoh perhitungan Sasa Pratama atau atur dompetmu sendiri?</span>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onStartOnboarding}
                  className="px-5 py-2.5 rounded-full bg-[#B9A2E8] hover:bg-[#A68CE0] text-[#302B3A] font-extrabold text-sm transition-colors whitespace-nowrap"
                >
                  Mulai Sekarang
                </button>
                <button
                  type="button"
                  onClick={onTryDemo}
                  className="px-5 py-2.5 rounded-full bg-[#A8DCC5] hover:bg-[#93D1B6] text-[#1C6B4B] font-extrabold text-sm transition-colors whitespace-nowrap"
                >
                  Coba Data Demo Sasa
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#EDE8F5] bg-white/70 mt-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-md">
            <div className="flex items-center gap-2.5">
              <DompetMascot mood="happy" size={34} showCoins={false} />
              <span className="font-display text-lg font-bold text-[#302B3A]">DompetSadar</span>
            </div>
            <p className="text-sm font-bold text-[#5C4591]">
              Kuliah Jalan, Dompet Aman, Masa Depan Nyaman!
            </p>
            <p className="text-xs text-[#777384] leading-relaxed">
              DompetSadar merupakan aplikasi pendukung perencanaan dan pengambilan keputusan keuangan
              mahasiswa berbasis siklus pemasukan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm font-bold text-[#5A5568]">
            <a href="#manfaat" className="hover:text-[#302B3A] transition-colors">
              Manfaat
            </a>
            <a href="#fitur" className="hover:text-[#302B3A] transition-colors">
              5 Fitur Utama
            </a>
            <a href="#cara-kerja" className="hover:text-[#302B3A] transition-colors">
              Cara Kerja
            </a>
            <button
              type="button"
              onClick={onGoToLogin}
              className="hover:text-[#302B3A] transition-colors"
            >
              Masuk Akun
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
