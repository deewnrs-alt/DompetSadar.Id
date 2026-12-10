import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BatteryCharging,
  Bell,
  Bot,
  Calculator,
  CalendarClock,
  CheckCircle2,
  Coins,
  Pencil,
  PiggyBank,
  Plus,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { DompetMascot } from '../components/DompetMascot';
import { PastelDonutChart } from '../components/PastelDonutChart';
import type { AppNavTab } from '../components/AppShell';
import type {
  FinancialRecapSummary,
  FinancialSnapshot,
  FinancialState,
  FundRunwayProjection,
} from '../types/finance';
import { formatDateID, formatRupiah, sanitizeRupiahInput } from '../utils/formatters';

interface DashboardPageProps {
  state: FinancialState;
  snapshot: FinancialSnapshot;
  runway: FundRunwayProjection;
  recap: FinancialRecapSummary;
  onNavigate: (tab: AppNavTab) => void;
  onOpenRecap: () => void;
  onUpdateActualBalance: (newBalance: number) => Promise<void> | void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  state,
  snapshot,
  runway,
  recap,
  onNavigate,
  onOpenRecap,
  onUpdateActualBalance,
}) => {
  const [editingBalance, setEditingBalance] = useState(false);
  const [balanceInput, setBalanceInput] = useState(String(snapshot.actualBalance));
  const [showNotifPanel, setShowNotifPanel] = useState(false);

  const upcomingNeeds = useMemo(
    () =>
      [...state.plannedNeeds]
        .filter((n) => n.status === 'unpaid')
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 4),
    [state.plannedNeeds]
  );

  const notifications = useMemo(() => {
    const items: Array<{ id: string; title: string; detail: string; tone: 'danger' | 'warning' | 'info' }> = [];
    if (snapshot.isNegativeSafeToSpend) {
      items.push({
        id: 'neg-sts',
        title: 'Safe-to-Spend Negatif',
        detail: `Dana bebasmu minus ${formatRupiah(Math.abs(snapshot.safeToSpend))}. Prioritaskan kewajiban wajib dulu.`,
        tone: 'danger',
      });
    }
    for (const w of runway.cashflowWarnings.slice(0, 2)) {
      items.push({
        id: `warn-${w.date}`,
        title: w.title,
        detail: w.message,
        tone: w.severity,
      });
    }
    if (snapshot.isOverAllocated) {
      items.push({
        id: 'over-alloc',
        title: 'Total Alokasi Melebihi Saldo',
        detail: `Alokasi melebihi saldo sebesar ${formatRupiah(Math.abs(snapshot.unallocatedBalance))}.`,
        tone: 'warning',
      });
    }
    if (items.length === 0) {
      items.push({
        id: 'all-good',
        title: 'Arus Kas Terpantau Stabil',
        detail:
          upcomingNeeds.length > 0
            ? `Ada ${upcomingNeeds.length} rencana kebutuhan yang perlu diperhatikan jadwalnya.`
            : 'Belum ada kewajiban jatuh tempo yang mengkhawatirkan.',
        tone: 'info',
      });
    }
    return items;
  }, [snapshot, runway.cashflowWarnings, upcomingNeeds.length]);

  const statusBadgeConfig = {
    Aman: { bg: 'bg-[#E9F8F1]', text: 'text-[#1C6B4B]', border: 'border-[#B8E6D0]' },
    'Perlu perhatian': { bg: 'bg-[#FEF8E2]', text: 'text-[#7A5B0C]', border: 'border-[#F2DA8E]' },
    Berisiko: { bg: 'bg-[#FDECEC]', text: 'text-[#8F2929]', border: 'border-[#ED9D9D]' },
    'Data belum lengkap': { bg: 'bg-[#F4EEFC]', text: 'text-[#5C4591]', border: 'border-[#D8C8F4]' },
  }[runway.status];

  const mascotMood =
    snapshot.isNegativeSafeToSpend || runway.status === 'Berisiko'
      ? 'warning'
      : runway.status === 'Aman'
      ? 'happy'
      : 'thinking';

  const donutSlices = state.allocations.map((a) => ({
    id: a.id,
    label: a.name,
    value: a.allocatedAmount,
    color: a.color,
    subtitle: a.goalName,
  }));

  const handleSaveBalance = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = sanitizeRupiahInput(balanceInput);
    await onUpdateActualBalance(numeric);
    setEditingBalance(false);
  };

  return (
    <div className="space-y-6 animate-fade-slide-up">
      {/* Top Greeting Header */}
      <section className="rounded-[2rem] bg-gradient-to-r from-[#F4EEFC] via-[#FFF7E8] to-[#EBF5FE] border border-[#E5DFF2] p-5 sm:p-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <DompetMascot mood={mascotMood} size={82} showCoins={false} className="shrink-0" />
          <div>
            <p className="text-xs font-extrabold text-[#5C4591]">
              {state.account.financialPeriodLabel} · {state.account.studentStatus}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#302B3A] mt-0.5">
              Halo, {state.account.displayName}!
            </h1>
            <p className="text-sm text-[#5A5568] mt-1">
              {snapshot.isNegativeSafeToSpend
                ? 'Perhatian: Safe-to-Spend sedang minus, cek prioritas kewajibanmu ya.'
                : runway.status === 'Aman'
                ? 'Dompetmu terencana rapi. Tetap cek simulasi sebelum check-out!'
                : 'Yuk pantau jadwal kebutuhanmu agar dana cukup sampai pemasukan berikutnya.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-end md:self-center relative">
          <button
            type="button"
            onClick={() => setShowNotifPanel((prev) => !prev)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-[#E2DCEB] hover:bg-[#FAF9F6] text-xs font-extrabold text-[#302B3A] shadow-xs"
          >
            <Bell className="w-4 h-4 text-[#5C4591]" />
            <span>Notifikasi ({notifications.length})</span>
          </button>

          <button
            type="button"
            onClick={onOpenRecap}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#F6D77A] hover:bg-[#F0CB5B] text-xs font-extrabold text-[#302B3A] shadow-xs"
          >
            <Sparkles className="w-4 h-4" />
            <span>Financial Recap</span>
          </button>

          {showNotifPanel && (
            <div className="absolute right-0 top-12 z-30 w-80 rounded-3xl bg-white border border-[#E5DFF2] shadow-xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#302B3A]">Info &amp; Peringatan Siklus</span>
                <button
                  type="button"
                  onClick={() => setShowNotifPanel(false)}
                  className="text-xs font-bold text-[#777384] hover:text-[#302B3A]"
                >
                  Tutup
                </button>
              </div>
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-2xl p-3 text-xs ${
                    n.tone === 'danger'
                      ? 'bg-[#FDECEC] text-[#8F2929]'
                      : n.tone === 'warning'
                      ? 'bg-[#FEF8E2] text-[#7A5B0C]'
                      : 'bg-[#E9F8F1] text-[#1C6B4B]'
                  }`}
                >
                  <p className="font-extrabold">{n.title}</p>
                  <p className="mt-0.5 opacity-90">{n.detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4 Primary KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Saldo Aktual */}
        <div className="rounded-3xl bg-[#EBF5FE] border border-[#CFE5FA] p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#1E5C8A]">Saldo Aktual</span>
            <button
              type="button"
              onClick={() => {
                setBalanceInput(String(snapshot.actualBalance));
                setEditingBalance((v) => !v);
              }}
              className="p-1.5 rounded-xl bg-white/80 hover:bg-white text-[#1E5C8A]"
              aria-label="Edit saldo aktual"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          </div>
          {editingBalance ? (
            <form onSubmit={handleSaveBalance} className="mt-2 space-y-2">
              <input
                type="text"
                inputMode="numeric"
                value={balanceInput ? Number(balanceInput).toLocaleString('id-ID') : ''}
                onChange={(e) => setBalanceInput(String(sanitizeRupiahInput(e.target.value)))}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#9BCBF3] text-sm font-extrabold tabular-nums"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="px-3 py-1 rounded-full bg-[#302B3A] text-white text-xs font-bold"
                >
                  Simpan
                </button>
                <button
                  type="button"
                  onClick={() => setEditingBalance(false)}
                  className="px-3 py-1 rounded-full bg-white text-xs font-bold text-[#5A5568]"
                >
                  Batal
                </button>
              </div>
            </form>
          ) : (
            <>
              <p className="font-display text-2xl sm:text-3xl font-bold text-[#302B3A] tabular-nums mt-2">
                {formatRupiah(snapshot.actualBalance)}
              </p>
              <p className="text-xs text-[#1E5C8A] font-bold mt-2 tabular-nums">
                Kewajiban belum bayar: {formatRupiah(snapshot.totalUnpaidNeeds)}
              </p>
            </>
          )}
        </div>

        {/* Safe-to-Spend */}
        <div
          className={`rounded-3xl p-5 flex flex-col justify-between border ${
            snapshot.isNegativeSafeToSpend
              ? 'bg-[#FDECEC] border-[#ED9D9D]'
              : 'bg-[#E9F8F1] border-[#C7EBDA]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`text-xs font-extrabold ${
                snapshot.isNegativeSafeToSpend ? 'text-[#8F2929]' : 'text-[#1C6B4B]'
              }`}
            >
              Safe-to-Spend
            </span>
            <ShieldCheck
              className={`w-4 h-4 ${
                snapshot.isNegativeSafeToSpend ? 'text-[#8F2929]' : 'text-[#1C6B4B]'
              }`}
            />
          </div>
          <p
            className={`font-display text-2xl sm:text-3xl font-bold tabular-nums mt-2 ${
              snapshot.isNegativeSafeToSpend ? 'text-[#8F2929]' : 'text-[#302B3A]'
            }`}
          >
            {formatRupiah(snapshot.safeToSpend)}
          </p>
          <p
            className={`text-xs font-bold mt-2 ${
              snapshot.isNegativeSafeToSpend ? 'text-[#8F2929]' : 'text-[#1C6B4B]'
            }`}
          >
            {snapshot.isNegativeSafeToSpend
              ? 'Defisit! Dana bebas tidak cukup menutup kebutuhan & cadangan.'
              : 'Dana aman dibelanjakan di luar kewajiban & cadangan.'}
          </p>
        </div>

        {/* Pemasukan Berikutnya */}
        <div className="rounded-3xl bg-[#FEF8E2] border border-[#F5E4AE] p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#7A5B0C]">Pemasukan Berikutnya</span>
            <CalendarClock className="w-4 h-4 text-[#7A5B0C]" />
          </div>
          <p className="font-display text-2xl sm:text-3xl font-bold text-[#302B3A] tabular-nums mt-2">
            {runway.daysUntilNextIncome !== null ? `${runway.daysUntilNextIncome} hari lagi` : 'Belum diatur'}
          </p>
          <p className="text-xs font-bold text-[#7A5B0C] mt-2 tabular-nums">
            {runway.nextIncomeDate
              ? `Tanggal: ${formatDateID(runway.nextIncomeDate, true)}`
              : 'Lengkapi tanggal di Perencanaan'}
            {snapshot.totalExpectedIncome > 0
              ? ` · Estimasi masuk ${formatRupiah(snapshot.totalExpectedIncome)}`
              : ''}
          </p>
        </div>

        {/* Status Kecukupan Dana */}
        <div
          className={`rounded-3xl p-5 flex flex-col justify-between border ${statusBadgeConfig.bg} ${statusBadgeConfig.border}`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-xs font-extrabold ${statusBadgeConfig.text}`}>
              Status Kecukupan Dana
            </span>
            <BatteryCharging className={`w-4 h-4 ${statusBadgeConfig.text}`} />
          </div>
          <p className={`font-display text-2xl font-bold mt-2 ${statusBadgeConfig.text}`}>
            {runway.status}
          </p>
          <p className="text-xs font-bold text-[#5A5568] mt-2 tabular-nums">
            {runway.isIncompleteData
              ? 'Lengkapi data tanggal & kebutuhan harian.'
              : `Runway: ${runway.runwayDays} hari · Buffer: ${
                  runway.bufferDays !== null ? `${runway.bufferDays} hari` : '-'
                }`}
          </p>
        </div>
      </section>

      {/* Cashflow Alerts if any */}
      {(snapshot.isNegativeSafeToSpend || runway.cashflowWarnings.length > 0) && (
        <section className="rounded-3xl bg-[#FDECEC] border border-[#ED9D9D] p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[#8F2929]">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>Peringatan Arus Kas Terdeteksi</span>
          </div>
          {snapshot.isNegativeSafeToSpend && (
            <p className="text-sm text-[#8F2929] font-semibold">
              Safe-to-Spend bernilai negatif ({formatRupiah(snapshot.safeToSpend)}). Saldo aktual (
              {formatRupiah(snapshot.actualBalance)}) belum mencukupi total kewajiban belum dibayar
              dan dana yang dicadangkan.
            </p>
          )}
          {runway.cashflowWarnings.map((w, idx) => (
            <p key={idx} className="text-sm text-[#8F2929] font-semibold">
              {w.message}
            </p>
          ))}
        </section>
      )}

      {/* Middle Section: Donut Allocation + Runway Preview & Separate Savings/Emergency */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-3xl bg-white border border-[#E5DFF2] p-6 shadow-xs">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-xl font-bold text-[#302B3A]">
                Grafik Alokasi Dana
              </h2>
              <p className="text-xs text-[#777384]">
                Tabungan dan Dana Darurat dipisahkan secara tegas
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('perencanaan')}
              className="text-xs font-extrabold text-[#5C4591] hover:underline whitespace-nowrap"
            >
              Atur Alokasi →
            </button>
          </div>

          <PastelDonutChart
            slices={donutSlices}
            centerLabel="Total Dialokasikan"
            centerValue={formatRupiah(snapshot.totalAllocatedAmount)}
          />

          {/* Separate Savings & Emergency summary strip */}
          <div className="mt-5 pt-4 border-t border-[#EDE8F5] grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[#E9F8F1] border border-[#C7EBDA] p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <PiggyBank className="w-5 h-5 text-[#1C6B4B]" />
                <div>
                  <p className="text-xs font-extrabold text-[#1C6B4B]">Tabungan</p>
                  <p className="text-[11px] text-[#1C6B4B]/80 tabular-nums">
                    Target {formatRupiah(state.account.savingsGoalTarget)}
                  </p>
                </div>
              </div>
              <span className="text-sm font-extrabold text-[#302B3A] tabular-nums">
                {formatRupiah(snapshot.savingsAllocated)}
              </span>
            </div>

            <div className="rounded-2xl bg-[#FFF0E8] border border-[#F7D7C7] p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-[#8B3E22]" />
                <div>
                  <p className="text-xs font-extrabold text-[#8B3E22]">Dana Darurat</p>
                  <p className="text-[11px] text-[#8B3E22]/80 tabular-nums">
                    Target {formatRupiah(state.account.emergencyFundTarget)}
                  </p>
                </div>
              </div>
              <span className="text-sm font-extrabold text-[#302B3A] tabular-nums">
                {formatRupiah(snapshot.emergencyAllocated)}
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Fund Runway + Recap Preview */}
        <div className="lg:col-span-5 space-y-6">
          {/* Fund Runway Tracker Card */}
          <div className="rounded-3xl bg-white border border-[#E5DFF2] p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-xl font-bold text-[#302B3A]">
                  Fund Runway Tracker
                </h2>
                <p className="text-xs text-[#777384]">
                  Proyeksi daya tahan dana berbasis arus kas
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('runway')}
                className="text-xs font-extrabold text-[#1E5C8A] hover:underline"
              >
                Detail →
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold tabular-nums">
                <span className="text-[#5A5568]">
                  Bertahan {runway.runwayDays} hari (butuh{' '}
                  {runway.daysUntilNextIncome ?? '?'} hari)
                </span>
                <span className={statusBadgeConfig.text}>{runway.status}</span>
              </div>
              <div className="h-3.5 rounded-full bg-[#EDE8F5] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${
                      runway.daysUntilNextIncome
                        ? Math.min(
                            100,
                            Math.round((runway.runwayDays / Math.max(1, runway.daysUntilNextIncome)) * 100)
                          )
                        : 50
                    }%`,
                    backgroundColor:
                      runway.status === 'Aman'
                        ? '#A8DCC5'
                        : runway.status === 'Berisiko'
                        ? '#ED9D9D'
                        : '#F6D77A',
                  }}
                />
              </div>
              <p className="text-xs text-[#777384] tabular-nums">
                Estimasi pengeluaran harian: <strong>{formatRupiah(runway.estimatedDailyBurn)}</strong>/hari
              </p>
            </div>
          </div>

          {/* Financial Recap Card */}
          <div className="rounded-3xl bg-gradient-to-br from-[#FEF8E2] via-[#FFF0E8] to-[#F4EEFC] border border-[#F3DFB4] p-6 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#7A5B0C]" />
                <h2 className="font-display text-xl font-bold text-[#302B3A]">Financial Recap</h2>
              </div>
              <span className="text-xs font-bold text-[#7A5B0C]">{recap.periodLabel}</span>
            </div>

            {recap.hasTransactions ? (
              <div className="grid grid-cols-2 gap-3 tabular-nums">
                <div className="rounded-2xl bg-white/85 p-3">
                  <p className="text-[11px] font-bold text-[#777384]">Masuk Aktual</p>
                  <p className="text-sm font-extrabold text-[#1C6B4B]">
                    {formatRupiah(recap.totalActualIncome)}
                  </p>
                </div>
                <div className="rounded-2xl bg-white/85 p-3">
                  <p className="text-[11px] font-bold text-[#777384]">Keluar Aktual</p>
                  <p className="text-sm font-extrabold text-[#302B3A]">
                    {formatRupiah(recap.totalActualExpense)}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#5A5568]">
                Belum ada transaksi aktual bulan ini. Catat transaksimu untuk membuka cerita Money
                Wrapped!
              </p>
            )}

            <button
              type="button"
              onClick={onOpenRecap}
              className="w-full py-2.5 rounded-full bg-[#302B3A] hover:bg-[#433C50] text-white text-xs font-extrabold transition-colors"
            >
              Buka Money Wrapped ({recap.transactionCount} transaksi)
            </button>
          </div>
        </div>
      </section>

      {/* Upcoming Needs + Quick Feature Access */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Jadwal Kebutuhan Akademik & Rutin */}
        <div className="lg:col-span-6 rounded-3xl bg-white border border-[#E5DFF2] p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-xl font-bold text-[#302B3A]">
                Jadwal Kebutuhan Terdekat
              </h2>
              <p className="text-xs text-[#777384]">
                Kebutuhan rutin &amp; kewajiban akademik yang belum dibayar
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('perencanaan')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#EBF5FE] text-xs font-extrabold text-[#1E5C8A]"
            >
              <Plus className="w-3.5 h-3.5" /> Kelola
            </button>
          </div>

          {upcomingNeeds.length === 0 ? (
            <div className="rounded-2xl bg-[#E9F8F1] p-5 text-center space-y-1">
              <CheckCircle2 className="w-6 h-6 text-[#1C6B4B] mx-auto" />
              <p className="text-sm font-bold text-[#1C6B4B]">
                Semua kebutuhan terjadwal sudah lunas atau belum ada rencana baru.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {upcomingNeeds.map((need) => (
                <div
                  key={need.id}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-[#FAF9F6] border border-[#EDE8F5] px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-[#302B3A] truncate">{need.name}</p>
                    <p className="text-xs text-[#777384]">
                      {need.category} · Jatuh tempo {formatDateID(need.dueDate, true)}
                    </p>
                  </div>
                  <span className="text-sm font-extrabold text-[#302B3A] tabular-nums shrink-0">
                    {formatRupiah(need.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Akses Cepat 5 Fitur Utama */}
        <div className="lg:col-span-6 rounded-3xl bg-white border border-[#E5DFF2] p-6 shadow-xs">
          <h2 className="font-display text-xl font-bold text-[#302B3A] mb-4">
            Akses Cepat Fitur Utama
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onNavigate('perencanaan')}
              className="text-left rounded-2xl bg-[#EBF5FE] hover:bg-[#DFEEFC] border border-[#CFE5FA] p-4 transition-colors"
            >
              <Coins className="w-5 h-5 text-[#1E5C8A]" />
              <p className="mt-2 text-sm font-extrabold text-[#302B3A]">Siklus &amp; Cashflow</p>
              <p className="text-xs text-[#5A5568] mt-0.5">Pemasukan, UKT &amp; transaksi</p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('perencanaan')}
              className="text-left rounded-2xl bg-[#E9F8F1] hover:bg-[#DCF3E8] border border-[#C7EBDA] p-4 transition-colors"
            >
              <Wallet className="w-5 h-5 text-[#1C6B4B]" />
              <p className="mt-2 text-sm font-extrabold text-[#302B3A]">Alokasi &amp; Safe-to-Spend</p>
              <p className="text-xs text-[#5A5568] mt-0.5">Tabungan &amp; dana darurat</p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('runway')}
              className="text-left rounded-2xl bg-[#F4EEFC] hover:bg-[#EAE0FA] border border-[#D8C8F4] p-4 transition-colors"
            >
              <BatteryCharging className="w-5 h-5 text-[#5C4591]" />
              <p className="mt-2 text-sm font-extrabold text-[#302B3A]">Fund Runway Tracker</p>
              <p className="text-xs text-[#5A5568] mt-0.5">Cek daya tahan dana harian</p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('simulasi')}
              className="text-left rounded-2xl bg-[#FFF0E8] hover:bg-[#FDE6D8] border border-[#F7D7C7] p-4 transition-colors"
            >
              <Calculator className="w-5 h-5 text-[#8B3E22]" />
              <p className="mt-2 text-sm font-extrabold text-[#302B3A]">Simulasi Check-Out</p>
              <p className="text-xs text-[#5A5568] mt-0.5">Uji keputusan sebelum beli</p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('insight')}
              className="sm:col-span-2 text-left rounded-2xl bg-[#FEF8E2] hover:bg-[#FDF2CE] border border-[#F5E4AE] p-4 flex items-center justify-between transition-colors"
            >
              <div className="flex items-center gap-3">
                <Bot className="w-6 h-6 text-[#7A5B0C]" />
                <div>
                  <p className="text-sm font-extrabold text-[#302B3A]">
                    Tanya DompetSadar AI Assistant
                  </p>
                  <p className="text-xs text-[#5A5568]">
                    Diskusikan strategi anggaran kuliah &amp; keputusan belanja dengan AI
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[#7A5B0C] shrink-0" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
