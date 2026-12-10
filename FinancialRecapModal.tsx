import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  PlusCircle,
  Sparkles,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import type { FinancialTransaction } from '../types/finance';
import { calculateFinancialRecap } from '../services/calculationEngine';
import { formatDateID, formatRupiah } from '../utils/formatters';
import { DompetMascot } from './DompetMascot';

interface FinancialRecapModalProps {
  open: boolean;
  onClose: () => void;
  transactions: FinancialTransaction[];
  displayName: string;
  onGoToPlanning: () => void;
}

const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const FinancialRecapModal: React.FC<FinancialRecapModalProps> = ({
  open,
  onClose,
  transactions,
  displayName,
  onGoToPlanning,
}) => {
  const now = new Date();
  const [periodMode, setPeriodMode] = useState<'monthly' | 'all'>('monthly');
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth());
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const [slideIndex, setSlideIndex] = useState<number>(0);

  const availableYears = useMemo(() => {
    const years = new Set<number>([now.getFullYear(), now.getFullYear() - 1]);
    for (const tx of transactions) {
      const y = Number(tx.date.slice(0, 4));
      if (Number.isFinite(y) && y > 2000) years.add(y);
    }
    return Array.from(years).sort((a, b) => b - a);
  }, [transactions, now]);

  const recap = useMemo(
    () => calculateFinancialRecap(transactions, periodMode, selectedMonth, selectedYear),
    [transactions, periodMode, selectedMonth, selectedYear]
  );

  if (!open) return null;

  const totalSlides = 7;

  const slideStyles = [
    'from-[#F4EEFC] via-[#FFF7E8] to-[#EBF5FE]',
    'from-[#EBF5FE] via-[#FAF9F6] to-[#E9F8F1]',
    'from-[#FEF8E2] via-[#FFF0E8] to-[#F4EEFC]',
    'from-[#FFF0E8] via-[#FAF9F6] to-[#FEF8E2]',
    'from-[#E9F8F1] via-[#EBF5FE] to-[#F4EEFC]',
    'from-[#F4EEFC] via-[#E9F8F1] to-[#FFF7E8]',
    'from-[#E9F8F1] via-[#FEF8E2] to-[#F4EEFC]',
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#302B3A]/55 backdrop-blur-xs p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Financial Recap DompetSadar"
    >
      <div className="w-full max-w-2xl bg-white rounded-[2rem] border border-[#E5DFF2] shadow-2xl overflow-hidden animate-fade-slide-up my-auto">
        {/* Top Controls: Period Selector + Close */}
        <div className="px-5 py-4 border-b border-[#EDE8F5] flex flex-wrap items-center justify-between gap-3 bg-[#FAF9F6]">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#5C4591]" />
            <span className="font-display font-bold text-base text-[#302B3A]">
              Financial Recap
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center p-1 rounded-full bg-white border border-[#E2DCEB]">
              <button
                type="button"
                onClick={() => {
                  setPeriodMode('monthly');
                  setSlideIndex(0);
                }}
                className={`px-3 py-1 rounded-full text-xs font-extrabold transition-colors ${
                  periodMode === 'monthly'
                    ? 'bg-[#B9A2E8] text-[#302B3A]'
                    : 'text-[#777384] hover:text-[#302B3A]'
                }`}
              >
                Bulanan
              </button>
              <button
                type="button"
                onClick={() => {
                  setPeriodMode('all');
                  setSlideIndex(0);
                }}
                className={`px-3 py-1 rounded-full text-xs font-extrabold transition-colors ${
                  periodMode === 'all'
                    ? 'bg-[#B9A2E8] text-[#302B3A]'
                    : 'text-[#777384] hover:text-[#302B3A]'
                }`}
              >
                Semua Riwayat
              </button>
            </div>

            {periodMode === 'monthly' && (
              <div className="flex items-center gap-1.5">
                <select
                  value={selectedMonth}
                  onChange={(e) => {
                    setSelectedMonth(Number(e.target.value));
                    setSlideIndex(0);
                  }}
                  aria-label="Pilih bulan recap"
                  className="px-2.5 py-1.5 rounded-xl bg-white border border-[#E2DCEB] text-xs font-bold text-[#302B3A]"
                >
                  {MONTHS_ID.map((m, idx) => (
                    <option key={m} value={idx}>
                      {m}
                    </option>
                  ))}
                </select>
                <select
                  value={selectedYear}
                  onChange={(e) => {
                    setSelectedYear(Number(e.target.value));
                    setSlideIndex(0);
                  }}
                  aria-label="Pilih tahun recap"
                  className="px-2.5 py-1.5 rounded-xl bg-white border border-[#E2DCEB] text-xs font-bold text-[#302B3A]"
                >
                  {availableYears.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full bg-white border border-[#E2DCEB] text-[#5A5568] hover:text-[#302B3A]"
              aria-label="Tutup Financial Recap"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Empty State if no actual transactions */}
        {!recap.hasTransactions ? (
          <div className="p-8 sm:p-10 text-center space-y-4">
            <div className="flex justify-center">
              <DompetMascot mood="thinking" size={110} showCoins={false} />
            </div>
            <h3 className="font-display text-2xl font-bold text-[#302B3A]">
              Belum Ada Transaksi Aktual di {recap.periodLabel}
            </h3>
            <p className="text-sm text-[#777384] max-w-md mx-auto leading-relaxed">
              Financial Recap hanya menghitung pemasukan dan pengeluaran yang benar-benar sudah
              terjadi. Kebutuhan yang baru direncanakan tidak dimasukkan ke statistik recap.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToPlanning();
                }}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#B9A2E8] hover:bg-[#A68CE0] text-sm font-extrabold text-[#302B3A]"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Catat Transaksi Pertama</span>
              </button>
            </div>
          </div>
        ) : (
          <div className={`bg-gradient-to-br ${slideStyles[slideIndex]} p-6 sm:p-8`}>
            {/* Story Progress Bars */}
            <div className="grid grid-cols-7 gap-1.5 mb-6">
              {Array.from({ length: totalSlides }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSlideIndex(idx)}
                  aria-label={`Slide ${idx + 1}`}
                  className={`h-2 rounded-full transition-all ${
                    idx === slideIndex
                      ? 'bg-[#302B3A]'
                      : idx < slideIndex
                      ? 'bg-[#B9A2E8]'
                      : 'bg-[#302B3A]/15'
                  }`}
                />
              ))}
            </div>

            {/* Slide Content */}
            <div className="min-h-[320px] flex flex-col justify-between">
              {slideIndex === 0 && (
                <div className="text-center space-y-4 py-4 animate-fade-slide-up">
                  <div className="flex justify-center">
                    <DompetMascot mood="celebrate" size={126} showCoins />
                  </div>
                  <p className="text-xs font-extrabold uppercase tracking-widest text-[#5C4591]">
                    {recap.periodLabel}
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#302B3A]">
                    Your Money Wrapped
                  </h2>
                  <p className="text-sm sm:text-base text-[#5A5568] max-w-md mx-auto">
                    Hai <strong>{displayName}</strong>! Selama periode ini kamu mencatat{' '}
                    <strong className="tabular-nums">{recap.transactionCount}</strong> transaksi
                    aktual. Yuk lihat ke mana saja uangmu mengalir!
                  </p>
                </div>
              )}

              {slideIndex === 1 && (
                <div className="space-y-5 animate-fade-slide-up">
                  <div>
                    <p className="text-xs font-extrabold text-[#1E5C8A]">
                      Ringkasan Arus Kas Aktual · {recap.periodLabel}
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#302B3A] mt-1">
                      Ini total pengeluaranmu periode ini.
                    </h2>
                  </div>

                  <div className="rounded-3xl bg-white/90 border border-[#E5DFF2] p-5">
                    <p className="text-xs font-bold text-[#777384]">Total Pengeluaran Aktual</p>
                    <p className="font-display text-3xl sm:text-4xl font-bold text-[#302B3A] tabular-nums mt-1">
                      {formatRupiah(recap.totalActualExpense)}
                    </p>
                    <p className="text-xs text-[#777384] mt-1 tabular-nums">
                      Dari {recap.expenseCount} transaksi pengeluaran tercatat
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-white/85 border border-[#C7EBDA] p-4">
                      <p className="text-xs font-bold text-[#1C6B4B]">Total Pemasukan Aktual</p>
                      <p className="text-xl font-extrabold text-[#1C6B4B] tabular-nums mt-1">
                        {formatRupiah(recap.totalActualIncome)}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-white/85 border border-[#E2DCEB] p-4">
                      <p className="text-xs font-bold text-[#777384]">Selisih Pemasukan &amp; Keluar</p>
                      <p
                        className={`text-xl font-extrabold tabular-nums mt-1 ${
                          recap.netCashflow >= 0 ? 'text-[#1C6B4B]' : 'text-[#8F2929]'
                        }`}
                      >
                        {recap.netCashflow >= 0 ? '+' : ''}
                        {formatRupiah(recap.netCashflow)}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {slideIndex === 2 && (
                <div className="space-y-5 animate-fade-slide-up">
                  <div>
                    <p className="text-xs font-extrabold text-[#7A5B0C]">Porsi Pengeluaran</p>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#302B3A] mt-1">
                      Kategori yang paling banyak menghabiskan uangmu.
                    </h2>
                  </div>

                  {recap.topExpenseCategory ? (
                    <div className="rounded-3xl bg-white/90 border border-[#F5E4AE] p-5 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-xs font-bold text-[#777384]">Kategori Terbesar</p>
                        <p className="font-display text-2xl font-bold text-[#302B3A] mt-0.5">
                          {recap.topExpenseCategory.category}
                        </p>
                        <p className="text-sm font-extrabold text-[#7A5B0C] tabular-nums mt-1">
                          {formatRupiah(recap.topExpenseCategory.amount)} ·{' '}
                          {recap.topExpenseCategory.percentage}% dari pengeluaran
                        </p>
                      </div>
                      <div className="w-16 h-16 rounded-2xl bg-[#FEF8E2] border border-[#F6D77A] flex items-center justify-center font-display text-xl font-bold text-[#7A5B0C] tabular-nums shrink-0">
                        {recap.topExpenseCategory.percentage}%
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm font-bold text-[#777384]">
                      Belum ada transaksi pengeluaran pada periode ini.
                    </p>
                  )}

                  <div className="space-y-2.5 bg-white/85 rounded-3xl p-4 border border-[#EDE8F5]">
                    {recap.categoryBreakdown.map((cat) => (
                      <div key={cat.category} className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className="text-[#302B3A]">{cat.category}</span>
                          <span className="tabular-nums text-[#5A5568]">
                            {formatRupiah(cat.amount)} ({cat.percentage}%)
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full bg-[#EDE8F5] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${cat.percentage}%`, backgroundColor: cat.color }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {slideIndex === 3 && (
                <div className="space-y-4 animate-fade-slide-up">
                  <div>
                    <p className="text-xs font-extrabold text-[#8B3E22]">Transaksi Terbesar</p>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#302B3A] mt-1">
                      Lima pengeluaran terbesarmu.
                    </h2>
                  </div>

                  {recap.top5Expenses.length === 0 ? (
                    <div className="rounded-3xl bg-white/90 p-6 text-center text-sm font-bold text-[#777384]">
                      Belum ada transaksi pengeluaran tercatat di periode ini.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {recap.top5Expenses.map((tx, idx) => (
                        <div
                          key={tx.id}
                          className="flex items-center justify-between gap-3 rounded-2xl bg-white/90 border border-[#F2DFD5] px-4 py-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-7 h-7 rounded-xl bg-[#FFF0E8] text-[#8B3E22] font-display font-bold text-xs flex items-center justify-center shrink-0">
                              #{idx + 1}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-extrabold text-[#302B3A] truncate">
                                {tx.name}
                              </p>
                              <p className="text-xs text-[#777384] truncate">
                                {tx.category} · {formatDateID(tx.date, true)}
                              </p>
                            </div>
                          </div>
                          <span className="text-sm font-extrabold text-[#302B3A] tabular-nums shrink-0">
                            {formatRupiah(tx.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {slideIndex === 4 && (
                <div className="space-y-5 animate-fade-slide-up">
                  <div>
                    <p className="text-xs font-extrabold text-[#1C6B4B]">Perbandingan Periode</p>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#302B3A] mt-1">
                      Begini perbandingan pengeluaranmu dengan bulan sebelumnya.
                    </h2>
                  </div>

                  {recap.previousMonthComparison ? (
                    <div className="rounded-3xl bg-white/90 border border-[#CFE5FA] p-6 space-y-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                            recap.previousMonthComparison.trend === 'turun'
                              ? 'bg-[#E9F8F1] text-[#1C6B4B]'
                              : 'bg-[#FFF0E8] text-[#8B3E22]'
                          }`}
                        >
                          {recap.previousMonthComparison.trend === 'turun' ? (
                            <TrendingDown className="w-6 h-6" />
                          ) : (
                            <TrendingUp className="w-6 h-6" />
                          )}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-[#777384]">
                            Dibanding {recap.previousMonthComparison.previousPeriodLabel}
                          </p>
                          <p className="font-display text-2xl font-bold text-[#302B3A] tabular-nums">
                            {recap.previousMonthComparison.trend === 'turun'
                              ? `Hemat ${formatRupiah(
                                  Math.abs(recap.previousMonthComparison.differenceAmount)
                                )}`
                              : recap.previousMonthComparison.trend === 'naik'
                              ? `Naik ${formatRupiah(recap.previousMonthComparison.differenceAmount)}`
                              : 'Stabil sama persis'}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#EDE8F5] tabular-nums">
                        <div>
                          <p className="text-xs text-[#777384]">
                            {recap.previousMonthComparison.previousPeriodLabel}
                          </p>
                          <p className="text-base font-extrabold text-[#302B3A]">
                            {formatRupiah(recap.previousMonthComparison.previousTotalExpense)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-[#777384]">{recap.periodLabel}</p>
                          <p className="text-base font-extrabold text-[#302B3A]">
                            {formatRupiah(recap.totalActualExpense)}
                          </p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-3xl bg-white/90 border border-[#E5DFF2] p-6 space-y-2">
                      <div className="flex items-center gap-2 text-sm font-extrabold text-[#5C4591]">
                        <Calendar className="w-4 h-4" />
                        <span>Perbandingan Bulan Sebelumnya Belum Tersedia</span>
                      </div>
                      <p className="text-sm text-[#5A5568] leading-relaxed">
                        {periodMode === 'all'
                          ? 'Mode Riwayat Keseluruhan menampilkan gabungan seluruh bulan. Pilih mode Bulanan untuk membandingkan antarbulan.'
                          : 'Belum ada transaksi tercatat pada bulan sebelumnya, sehingga DompetSadar tidak menampilkan persentase perbandingan.'}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {slideIndex === 5 && (
                <div className="space-y-5 animate-fade-slide-up">
                  <div>
                    <p className="text-xs font-extrabold text-[#5C4591]">Your Financial Insight</p>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#302B3A] mt-1">
                      Pola Keuangan {displayName}
                    </h2>
                  </div>

                  <div className="space-y-3">
                    {recap.insights.map((insight, i) => (
                      <div
                        key={i}
                        className="rounded-2xl bg-white/90 border border-[#E5DFF2] p-4 text-sm font-semibold text-[#302B3A] leading-relaxed"
                      >
                        {insight}
                      </div>
                    ))}
                    <div className="rounded-2xl bg-[#F4EEFC] border border-[#D8C8F4] p-4 flex items-center justify-between">
                      <span className="text-xs font-bold text-[#5C4591]">
                        Perubahan Saldo Bersih Periode Ini
                      </span>
                      <span className="text-base font-extrabold text-[#302B3A] tabular-nums">
                        {recap.balanceChange >= 0 ? '+' : ''}
                        {formatRupiah(recap.balanceChange)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {slideIndex === 6 && (
                <div className="text-center space-y-5 py-4 animate-fade-slide-up">
                  <div className="flex justify-center">
                    <DompetMascot mood="waving" size={116} showCoins />
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#302B3A] max-w-lg mx-auto">
                    Yuk, buat rencana keuangan yang lebih baik untuk bulan berikutnya!
                  </h2>
                  <p className="text-sm text-[#5A5568] max-w-md mx-auto">
                    Evaluasi kebutuhan rutin, pisahkan tabungan &amp; dana darurat, lalu gunakan
                    Simulator sebelum check-out barang baru.
                  </p>
                  <div className="flex flex-wrap justify-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onGoToPlanning();
                      }}
                      className="px-6 py-3 rounded-full bg-[#B9A2E8] hover:bg-[#A68CE0] text-sm font-extrabold text-[#302B3A]"
                    >
                      Atur Rencana Siklus Berikutnya
                    </button>
                  </div>
                </div>
              )}

              {/* Slide Navigation */}
              <div className="mt-8 pt-4 border-t border-[#302B3A]/10 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
                  disabled={slideIndex === 0}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#E2DCEB] text-xs font-extrabold text-[#302B3A] disabled:opacity-40"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Sebelumnya</span>
                </button>

                <span className="text-xs font-bold text-[#777384] tabular-nums">
                  {slideIndex + 1} / {totalSlides}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    slideIndex < totalSlides - 1 ? setSlideIndex((i) => i + 1) : onClose()
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#302B3A] text-white text-xs font-extrabold"
                >
                  <span>{slideIndex < totalSlides - 1 ? 'Lanjut' : 'Selesai'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
