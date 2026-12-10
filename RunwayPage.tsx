import React, { useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  CalendarClock,
  CheckCircle2,
  Clock,
  Info,
} from 'lucide-react';
import { FeatureSpotIllustration } from '../components/PageIllustrations';
import type { FinancialSnapshot, FinancialState, FundRunwayProjection } from '../types/finance';
import { formatDateID, formatRupiah, sanitizeRupiahInput } from '../utils/formatters';

interface RunwayPageProps {
  state: FinancialState;
  snapshot: FinancialSnapshot;
  runway: FundRunwayProjection;
  onUpdateRunwaySettings: (nextIncomeDate: string, dailyBurnFallback: number) => Promise<void>;
}

export const RunwayPage: React.FC<RunwayPageProps> = ({
  state,
  snapshot,
  runway,
  onUpdateRunwaySettings,
}) => {
  const [nextIncomeInput, setNextIncomeInput] = useState(state.account.nextIncomeDate);
  const [dailyBurnInput, setDailyBurnInput] = useState(state.account.dailyBurnFallback);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const statusTone = {
    Aman: {
      bg: 'bg-[#E9F8F1]',
      border: 'border-[#C7EBDA]',
      text: 'text-[#1C6B4B]',
      bar: '#A8DCC5',
    },
    'Perlu perhatian': {
      bg: 'bg-[#FEF8E2]',
      border: 'border-[#F5E4AE]',
      text: 'text-[#7A5B0C]',
      bar: '#F6D77A',
    },
    Berisiko: {
      bg: 'bg-[#FDECEC]',
      border: 'border-[#ED9D9D]',
      text: 'text-[#8F2929]',
      bar: '#ED9D9D',
    },
    'Data belum lengkap': {
      bg: 'bg-[#F4EEFC]',
      border: 'border-[#D8C8F4]',
      text: 'text-[#5C4591]',
      bar: '#B9A2E8',
    },
  }[runway.status];

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      await onUpdateRunwaySettings(nextIncomeInput, dailyBurnInput);
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  };

  // Build compact SVG chart path from timeline (max 45 points)
  const chartPoints = runway.timeline.slice(0, Math.max(30, (runway.daysUntilNextIncome ?? 30) + 2));
  const maxVal = Math.max(100_000, ...chartPoints.map((p) => p.projectedBalance));
  const minVal = Math.min(0, ...chartPoints.map((p) => p.projectedBalance));
  const span = Math.max(1, maxVal - minVal);

  const svgWidth = 640;
  const svgHeight = 200;
  const padX = 16;
  const padY = 18;

  const polyline = chartPoints
    .map((pt, i) => {
      const x = padX + (i / Math.max(1, chartPoints.length - 1)) * (svgWidth - padX * 2);
      const y = padY + ((maxVal - pt.projectedBalance) / span) * (svgHeight - padY * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const zeroY = padY + (maxVal / span) * (svgHeight - padY * 2);

  return (
    <div className="space-y-6 animate-fade-slide-up">
      {/* Header Banner */}
      <section className="rounded-[2rem] bg-gradient-to-r from-[#F4EEFC] via-[#EBF5FE] to-[#FAF9F6] border border-[#DFD1F6] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <FeatureSpotIllustration variant="runway" size={72} />
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#302B3A]">
              Fund Runway Tracker
            </h1>
            <p className="text-sm text-[#5A5568] mt-0.5">
              Simulasi kronologis hari demi hari apakah danamu mencukupi sampai pemasukan berikutnya.
            </p>
          </div>
        </div>

        <div className={`px-4 py-2 rounded-full border text-sm font-extrabold ${statusTone.bg} ${statusTone.border} ${statusTone.text}`}>
          Status: {runway.status}
        </div>
      </section>

      {/* Incomplete Data Warning (Never claim Aman when data is missing!) */}
      {runway.isIncompleteData && (
        <section className="rounded-3xl bg-[#F4EEFC] border border-[#D8C8F4] p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[#5C4591]">
            <Info className="w-5 h-5" />
            <span>Hasil Masih Berupa Estimasi — Lengkapi Data Penting</span>
          </div>
          <ul className="list-disc pl-5 text-sm text-[#5A5568] space-y-1">
            {runway.missingDataHints.map((hint, i) => (
              <li key={i}>{hint}</li>
            ))}
          </ul>
        </section>
      )}

      {/* Main Metrics Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="rounded-3xl bg-white border border-[#E5DFF2] p-5">
          <p className="text-xs font-extrabold text-[#777384]">Saldo Aktual &amp; Dana Runway</p>
          <p className="font-display text-2xl font-bold text-[#302B3A] tabular-nums mt-1">
            {formatRupiah(runway.actualBalance)}
          </p>
          <p className="text-xs text-[#5A5568] mt-1 tabular-nums">
            Dana bebas di luar cadangan terlindungi: <strong>{formatRupiah(runway.freeCashForRunway)}</strong>
          </p>
        </div>

        <div className="rounded-3xl bg-[#EBF5FE] border border-[#CFE5FA] p-5">
          <p className="text-xs font-extrabold text-[#1E5C8A]">Pemasukan Berikutnya</p>
          <p className="font-display text-2xl font-bold text-[#302B3A] tabular-nums mt-1">
            {runway.daysUntilNextIncome !== null ? `${runway.daysUntilNextIncome} hari tersisa` : 'Belum diatur'}
          </p>
          <p className="text-xs text-[#1E5C8A] font-bold mt-1">
            {runway.nextIncomeDate
              ? `Tanggal: ${formatDateID(runway.nextIncomeDate)}`
              : 'Atur tanggal perkiraan di bawah'}
          </p>
        </div>

        <div className={`rounded-3xl border p-5 ${statusTone.bg} ${statusTone.border}`}>
          <p className={`text-xs font-extrabold ${statusTone.text}`}>Perkiraan Daya Tahan Dana</p>
          <p className="font-display text-2xl font-bold text-[#302B3A] tabular-nums mt-1">
            {runway.runwayDays} hari
          </p>
          <p className={`text-xs font-bold mt-1 tabular-nums ${statusTone.text}`}>
            {runway.bufferDays !== null
              ? runway.bufferDays >= 0
                ? `Buffer +${runway.bufferDays} hari setelah pemasukan masuk`
                : `Defisit ${Math.abs(runway.bufferDays)} hari sebelum pemasukan masuk`
              : 'Menunggu tanggal pemasukan berikutnya'}
          </p>
        </div>
      </section>

      {/* Progress & Cashflow Journey Chart */}
      <section className="rounded-3xl bg-white border border-[#E5DFF2] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#302B3A]">
              Garis Perjalanan Dana (Proyeksi Arus Kas)
            </h2>
            <p className="text-xs text-[#777384] tabular-nums">
              Memperhitungkan kebutuhan harian ({formatRupiah(runway.estimatedDailyBurn)}/hari) dan
              tanggal jatuh tempo {state.plannedNeeds.filter((n) => n.status === 'unpaid').length} kewajiban belum dibayar.
            </p>
          </div>
          <span className="text-xs font-bold text-[#5C4591]">
            Sumber estimasi harian:{' '}
            {runway.burnRateSource === 'actual_transactions'
              ? 'Riwayat Transaksi Aktual'
              : runway.burnRateSource === 'planned_routine'
              ? 'Rencana Kebutuhan Rutin'
              : runway.burnRateSource === 'fallback_estimate'
              ? 'Estimasi Manual Harian'
              : 'Belum Ada'}
          </span>
        </div>

        {/* Runway Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-[#5A5568] tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <BatteryCharging className="w-4 h-4 text-[#5C4591]" />
              Daya tahan: {runway.runwayDays} hari
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarClock className="w-4 h-4 text-[#1E5C8A]" />
              Target siklus: {runway.daysUntilNextIncome ?? '-'} hari
            </span>
          </div>
          <div className="h-4 rounded-full bg-[#EDE8F5] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${
                  runway.daysUntilNextIncome
                    ? Math.min(
                        100,
                        Math.round((runway.runwayDays / Math.max(1, runway.daysUntilNextIncome)) * 100)
                      )
                    : 40
                }%`,
                backgroundColor: statusTone.bar,
              }}
            />
          </div>
        </div>

        {/* SVG Timeline Chart */}
        <div className="rounded-2xl bg-[#FAF9F6] border border-[#EDE8F5] p-4 overflow-x-auto">
          <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full min-w-[460px] h-48">
            {/* Zero line */}
            <line
              x1={padX}
              y1={zeroY}
              x2={svgWidth - padX}
              y2={zeroY}
              stroke="#ED9D9D"
              strokeDasharray="4 4"
              strokeWidth="1.5"
            />
            <text x={padX} y={Math.max(12, zeroY - 5)} fontSize="10" fontWeight="700" fill="#8F2929">
              Batas Rp0
            </text>

            {/* Balance Trajectory */}
            <polyline
              fill="none"
              stroke="#B9A2E8"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={polyline}
            />

            {/* Highlight points with obligation events */}
            {chartPoints.map((pt, i) => {
              if (pt.obligationsDueToday <= 0) return null;
              const x = padX + (i / Math.max(1, chartPoints.length - 1)) * (svgWidth - padX * 2);
              const y = padY + ((maxVal - pt.projectedBalance) / span) * (svgHeight - padY * 2);
              return (
                <g key={pt.date}>
                  <circle
                    cx={x}
                    cy={y}
                    r="5.5"
                    fill={pt.isDeficit ? '#ED9D9D' : '#F6D77A'}
                    stroke="#302B3A"
                    strokeWidth="2"
                  />
                </g>
              );
            })}
          </svg>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-[#777384] mt-2">
            <span>Hari ini ({formatDateID(chartPoints[0]?.date ?? '', true)})</span>
            <span>Titik kuning/merah = tanggal jatuh tempo kewajiban</span>
            <span>Akhir proyeksi ({formatDateID(chartPoints[chartPoints.length - 1]?.date ?? '', true)})</span>
          </div>
        </div>

        {/* Warnings if any */}
        {runway.cashflowWarnings.length > 0 && (
          <div className="rounded-2xl bg-[#FDECEC] border border-[#ED9D9D] p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#8F2929]">
              <AlertTriangle className="w-4 h-4" />
              <span>Deteksi Tanggal Rawan Arus Kas</span>
            </div>
            {runway.cashflowWarnings.map((w, idx) => (
              <p key={idx} className="text-xs font-semibold text-[#8F2929]">
                {w.message}
              </p>
            ))}
          </div>
        )}
      </section>

      {/* Parameter Calibration Form */}
      <section className="rounded-3xl bg-white border border-[#E5DFF2] p-6">
        <div className="flex items-center gap-2 mb-3">
          <Clock className="w-5 h-5 text-[#5C4591]" />
          <h2 className="font-display text-lg font-bold text-[#302B3A]">
            Sesuaikan Parameter Estimasi Runway
          </h2>
        </div>

        <form onSubmit={handleSaveSettings} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-xs font-bold text-[#5A5568] mb-1">
              Tanggal Pemasukan Berikutnya
            </label>
            <input
              type="date"
              value={nextIncomeInput}
              onChange={(e) => setNextIncomeInput(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD5EA] text-sm font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#5A5568] mb-1">
              Estimasi Kebutuhan Harian Dasar (Rp/hari)
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={dailyBurnInput ? dailyBurnInput.toLocaleString('id-ID') : ''}
              onChange={(e) => setDailyBurnInput(sanitizeRupiahInput(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD5EA] text-sm font-bold tabular-nums"
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-full bg-[#B9A2E8] hover:bg-[#A68CE0] text-xs font-extrabold text-[#302B3A] transition-colors"
            >
              {saving ? 'Menyimpan...' : 'Perbarui Proyeksi'}
            </button>
            {savedNotice && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1C6B4B]">
                <CheckCircle2 className="w-4 h-4" /> Diperbarui
              </span>
            )}
          </div>
        </form>
      </section>
    </div>
  );
};
