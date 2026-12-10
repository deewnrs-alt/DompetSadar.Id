import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  CheckCircle2,
  Clock,
  Scale,
  ShoppingBag,
  Trash2,
  Zap,
} from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { FeatureSpotIllustration } from '../components/PageIllustrations';
import { simulateScenario } from '../services/calculationEngine';
import type {
  FinancialScenario,
  FinancialSnapshot,
  FinancialState,
  FundRunwayProjection,
  NeedCategory,
  ScenarioPriority,
} from '../types/finance';
import {
  addDaysISO,
  formatDateID,
  formatRupiah,
  generateId,
  sanitizeRupiahInput,
  todayISO,
} from '../utils/formatters';

interface SimulatorPageProps {
  state: FinancialState;
  snapshot: FinancialSnapshot;
  runway: FundRunwayProjection;
  onSaveScenario: (scenario: FinancialScenario, isNew: boolean) => Promise<void>;
  onDeleteScenario: (scenarioId: string) => Promise<void>;
  onConfirmAsActualTransaction: (scenario: FinancialScenario) => Promise<void>;
}

const CATEGORIES: NeedCategory[] = [
  'Kebutuhan rutin',
  'UKT',
  'Praktikum',
  'Buku dan perlengkapan kuliah',
  'Tugas kelompok',
  'Organisasi',
  'KKN atau kegiatan akademik lainnya',
  'Transportasi',
  'Lain-lain',
];

const UNEXPECTED_PRESETS = [
  { label: 'Pemasukan terlambat', amount: 0, delayDays: 14, category: 'Lain-lain' },
  { label: 'Perbaikan laptop', amount: 450_000, delayDays: 0, category: 'Buku dan perlengkapan kuliah' },
  { label: 'Kebutuhan mendadak', amount: 300_000, delayDays: 0, category: 'Lain-lain' },
  { label: 'Pengeluaran akademik tambahan', amount: 250_000, delayDays: 0, category: 'Praktikum' },
  { label: 'Nominal khusus', amount: 0, delayDays: 0, category: 'Lain-lain' },
];

export const SimulatorPage: React.FC<SimulatorPageProps> = ({
  state,
  snapshot,
  runway,
  onSaveScenario,
  onDeleteScenario,
  onConfirmAsActualTransaction,
}) => {
  const today = todayISO();
  const [simMode, setSimMode] = useState<'purchase' | 'comparison' | 'unexpected'>('purchase');

  // Purchase Simulation State (Free-text item name!)
  const [itemName, setItemName] = useState('Membeli headphone belajar');
  const [itemPrice, setItemPrice] = useState(500_000);
  const [itemCategory, setItemCategory] = useState<string>('Lain-lain');
  const [itemPriority, setItemPriority] = useState<ScenarioPriority>('sedang');
  const [plannedDate, setPlannedDate] = useState(addDaysISO(today, 2));

  // Comparison State
  const [altAName, setAltAName] = useState('Headphone A');
  const [altAPrice, setAltAPrice] = useState(750_000);
  const [altBName, setAltBName] = useState('Headphone B');
  const [altBPrice, setAltBPrice] = useState(500_000);

  // Unexpected Event State
  const [unexpectedTitle, setUnexpectedTitle] = useState('Perbaikan laptop');
  const [unexpectedAmount, setUnexpectedAmount] = useState(450_000);
  const [delayIncomeDays, setDelayIncomeDays] = useState(0);

  // Confirm Modal State
  const [confirmAction, setConfirmAction] = useState<{
    type: 'convert' | 'delete';
    scenario: FinancialScenario;
  } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const purchaseImpact = useMemo(
    () =>
      simulateScenario(state, snapshot, runway, {
        title: itemName || 'Simulasi Pembelian',
        amount: itemPrice,
        category: itemCategory,
        priority: itemPriority,
        plannedDate,
        scenarioType: 'purchase',
      }),
    [state, snapshot, runway, itemName, itemPrice, itemCategory, itemPriority, plannedDate]
  );

  const compImpactA = useMemo(
    () =>
      simulateScenario(state, snapshot, runway, {
        title: altAName || 'Alternatif A',
        amount: altAPrice,
        category: 'Lain-lain',
        priority: 'sedang',
        plannedDate: today,
        scenarioType: 'comparison',
      }),
    [state, snapshot, runway, altAName, altAPrice, today]
  );

  const compImpactB = useMemo(
    () =>
      simulateScenario(state, snapshot, runway, {
        title: altBName || 'Alternatif B',
        amount: altBPrice,
        category: 'Lain-lain',
        priority: 'sedang',
        plannedDate: today,
        scenarioType: 'comparison',
      }),
    [state, snapshot, runway, altBName, altBPrice, today]
  );

  const compImpactDelay = useMemo(
    () =>
      simulateScenario(state, snapshot, runway, {
        title: 'Menunda Pembelian',
        amount: 0,
        category: 'Lain-lain',
        priority: 'rendah',
        plannedDate: addDaysISO(today, 30),
        scenarioType: 'comparison',
      }),
    [state, snapshot, runway, today]
  );

  const unexpectedImpact = useMemo(
    () =>
      simulateScenario(state, snapshot, runway, {
        title: unexpectedTitle || 'Kejadian Tidak Terduga',
        amount: unexpectedAmount,
        category: 'Lain-lain',
        priority: 'tinggi',
        plannedDate: today,
        delayIncomeDays,
        scenarioType: 'unexpected',
      }),
    [state, snapshot, runway, unexpectedTitle, unexpectedAmount, delayIncomeDays, today]
  );

  const handleSaveCurrentScenario = async (waitingHours = 0) => {
    const isUnexpected = simMode === 'unexpected';
    const title = isUnexpected
      ? unexpectedTitle.trim() || 'Kondisi Tidak Terduga'
      : itemName.trim() || 'Simulasi Pembelian';
    const amount = isUnexpected ? unexpectedAmount : itemPrice;
    const waitingUntil =
      waitingHours > 0
        ? new Date(Date.now() + waitingHours * 60 * 60 * 1000).toISOString()
        : '';

    const scenario: FinancialScenario = {
      id: generateId('sc'),
      ownerId: state.account.ownerId,
      scenarioType: isUnexpected ? 'unexpected' : 'purchase',
      title,
      category: isUnexpected ? 'Lain-lain' : itemCategory,
      amount,
      priority: isUnexpected ? 'tinggi' : itemPriority,
      plannedDate: isUnexpected ? today : plannedDate,
      delayDays: isUnexpected ? delayIncomeDays : 0,
      waitingPeriodHours: waitingHours,
      waitingUntil,
      status: waitingHours > 0 ? 'waiting' : 'simulated',
      convertedTxId: '',
      notes:
        waitingHours > 0
          ? `Ditahan ${waitingHours} jam untuk Financial Waiting Period.`
          : 'Disimpan sebagai bahan pertimbangan.',
    };
    await onSaveScenario(scenario, true);
  };

  const activeImpact = simMode === 'unexpected' ? unexpectedImpact : purchaseImpact;
  const riskColors = {
    aman: { bg: 'bg-[#E9F8F1]', border: 'border-[#C7EBDA]', text: 'text-[#1C6B4B]' },
    'hati-hati': { bg: 'bg-[#FEF8E2]', border: 'border-[#F5E4AE]', text: 'text-[#7A5B0C]' },
    berisiko: { bg: 'bg-[#FDECEC]', border: 'border-[#ED9D9D]', text: 'text-[#8F2929]' },
  }[activeImpact.riskLevel];

  return (
    <div className="space-y-6 animate-fade-slide-up">
      {/* Header Banner */}
      <section className="rounded-[2rem] bg-gradient-to-r from-[#FFF0E8] via-[#FEF8E2] to-[#FDECEC] border border-[#F7D7C7] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <FeatureSpotIllustration variant="simulator" size={72} />
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#302B3A]">
              Financial Scenario &amp; Trade-Off Simulator
            </h1>
            <p className="text-sm text-[#5A5568] mt-0.5">
              Pikirkan dampak setiap keputusan sebelum check-out. Simulasi <strong>tidak</strong> mengubah saldo aktual sebelum kamu mengonfirmasinya.
            </p>
          </div>
        </div>
      </section>

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-white border border-[#E5DFF2] w-fit">
        <button
          type="button"
          onClick={() => setSimMode('purchase')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-colors ${
            simMode === 'purchase'
              ? 'bg-[#FFF0E8] text-[#8B3E22]'
              : 'text-[#777384] hover:text-[#302B3A]'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Simulasi Pembelian</span>
        </button>
        <button
          type="button"
          onClick={() => setSimMode('comparison')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-colors ${
            simMode === 'comparison'
              ? 'bg-[#FEF8E2] text-[#7A5B0C]'
              : 'text-[#777384] hover:text-[#302B3A]'
          }`}
        >
          <Scale className="w-4 h-4" />
          <span>Bandingkan Alternatif</span>
        </button>
        <button
          type="button"
          onClick={() => setSimMode('unexpected')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-colors ${
            simMode === 'unexpected'
              ? 'bg-[#FDECEC] text-[#8F2929]'
              : 'text-[#777384] hover:text-[#302B3A]'
          }`}
        >
          <Zap className="w-4 h-4" />
          <span>Kondisi Tidak Terduga</span>
        </button>
      </div>

      {/* MODE 1 & MODE 3: Input + Impact Analysis */}
      {simMode !== 'comparison' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Input Panel */}
          <div className="lg:col-span-5 rounded-3xl bg-white border border-[#F7D7C7] p-6 space-y-4">
            {simMode === 'purchase' ? (
              <>
                <h2 className="font-display text-xl font-bold text-[#302B3A]">
                  Rencana Pembelian / Pengeluaran
                </h2>
                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="sim-item-name"
                      className="block text-xs font-bold text-[#8B3E22] mb-1"
                    >
                      Nama barang atau keperluan (ketik bebas)
                    </label>
                    <input
                      id="sim-item-name"
                      type="text"
                      value={itemName}
                      onChange={(e) => setItemName(e.target.value)}
                      placeholder="Contoh: Membeli laptop, sepatu, servis laptop..."
                      maxLength={120}
                      className="w-full px-4 py-3 rounded-2xl bg-[#FAF9F6] border border-[#F2C3AC] focus:outline-none focus:border-[#8B3E22] text-sm font-semibold text-[#302B3A]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="sim-item-price"
                      className="block text-xs font-bold text-[#8B3E22] mb-1"
                    >
                      Harga / Nominal (Rp)
                    </label>
                    <input
                      id="sim-item-price"
                      type="text"
                      inputMode="numeric"
                      value={itemPrice ? itemPrice.toLocaleString('id-ID') : ''}
                      onChange={(e) => setItemPrice(sanitizeRupiahInput(e.target.value))}
                      placeholder="500.000"
                      className="w-full px-4 py-3 rounded-2xl bg-[#FAF9F6] border border-[#F2C3AC] focus:outline-none focus:border-[#8B3E22] text-sm font-bold tabular-nums"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#8B3E22] mb-1">Kategori</label>
                      <select
                        value={itemCategory}
                        onChange={(e) => setItemCategory(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#F2C3AC] text-sm font-semibold"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#8B3E22] mb-1">Prioritas</label>
                      <select
                        value={itemPriority}
                        onChange={(e) => setItemPriority(e.target.value as ScenarioPriority)}
                        className="w-full px-3 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#F2C3AC] text-sm font-semibold"
                      >
                        <option value="rendah">Rendah (Keinginan)</option>
                        <option value="sedang">Sedang (Penunjang)</option>
                        <option value="tinggi">Tinggi (Mendesak)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#8B3E22] mb-1">
                      Tanggal Rencana Pembelian
                    </label>
                    <input
                      type="date"
                      value={plannedDate}
                      onChange={(e) => setPlannedDate(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#F2C3AC] text-sm font-semibold"
                    />
                  </div>
                </div>
              </>
            ) : (
              <>
                <h2 className="font-display text-xl font-bold text-[#302B3A]">
                  Simulasi Kondisi Tidak Terduga
                </h2>
                <div className="flex flex-wrap gap-2">
                  {UNEXPECTED_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setUnexpectedTitle(preset.label);
                        setUnexpectedAmount(preset.amount);
                        setDelayIncomeDays(preset.delayDays);
                      }}
                      className="px-3 py-1.5 rounded-full bg-[#FFF0E8] hover:bg-[#FDE1D2] border border-[#F5B99F] text-xs font-bold text-[#8B3E22]"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-[#8F2929] mb-1">
                      Nama Kejadian Tidak Terduga (ketik bebas)
                    </label>
                    <input
                      type="text"
                      value={unexpectedTitle}
                      onChange={(e) => setUnexpectedTitle(e.target.value)}
                      placeholder="Contoh: Biaya berobat atau servis laptop"
                      className="w-full px-4 py-3 rounded-2xl bg-[#FAF9F6] border border-[#ED9D9D] text-sm font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#8F2929] mb-1">
                      Estimasi Biaya Tambahan (Rp)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={unexpectedAmount ? unexpectedAmount.toLocaleString('id-ID') : ''}
                      onChange={(e) => setUnexpectedAmount(sanitizeRupiahInput(e.target.value))}
                      className="w-full px-4 py-3 rounded-2xl bg-[#FAF9F6] border border-[#ED9D9D] text-sm font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#8F2929] mb-1">
                      Simulasi Keterlambatan Pemasukan (Hari)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={90}
                      value={delayIncomeDays}
                      onChange={(e) => setDelayIncomeDays(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full px-4 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#ED9D9D] text-sm font-bold tabular-nums"
                    />
                  </div>
                </div>
              </>
            )}

            {/* Action & Financial Waiting Period Buttons */}
            <div className="pt-3 border-t border-[#EDE8F5] space-y-2.5">
              <p className="text-xs font-extrabold text-[#5A5568] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#8B3E22]" />
                <span>Financial Waiting Period (Tunda Keputusan)</span>
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleSaveCurrentScenario(24)}
                  className="px-3.5 py-2 rounded-full bg-[#FEF8E2] hover:bg-[#FCEEBF] border border-[#F5E4AE] text-xs font-extrabold text-[#7A5B0C]"
                >
                  Tahan 24 Jam
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveCurrentScenario(48)}
                  className="px-3.5 py-2 rounded-full bg-[#FEF8E2] hover:bg-[#FCEEBF] border border-[#F5E4AE] text-xs font-extrabold text-[#7A5B0C]"
                >
                  Tahan 48 Jam
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveCurrentScenario(0)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#302B3A] hover:bg-[#453E53] text-xs font-extrabold text-white"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  <span>Simpan Simulasi</span>
                </button>
              </div>
            </div>
          </div>

          {/* Impact Analysis Panel */}
          <div className="lg:col-span-7 space-y-4">
            <div className={`rounded-3xl border p-6 space-y-4 ${riskColors.bg} ${riskColors.border}`}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className={`text-xs font-extrabold uppercase tracking-wider ${riskColors.text}`}>
                    Hasil Simulasi · Risiko {activeImpact.riskLevel}
                  </span>
                  <h2 className="font-display text-2xl font-bold text-[#302B3A] mt-0.5">
                    Dampak terhadap Kondisi Keuanganmu
                  </h2>
                </div>
                {activeImpact.riskLevel === 'aman' ? (
                  <CheckCircle2 className="w-7 h-7 text-[#1C6B4B] shrink-0" />
                ) : (
                  <AlertTriangle className={`w-7 h-7 shrink-0 ${riskColors.text}`} />
                )}
              </div>

              <p className="text-sm font-semibold text-[#302B3A] leading-relaxed">
                {activeImpact.recommendation}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 tabular-nums">
                <div className="rounded-2xl bg-white/90 p-4">
                  <p className="text-xs font-bold text-[#777384]">Saldo Sebelum → Setelah</p>
                  <p className="text-base font-extrabold text-[#302B3A] mt-1">
                    {formatRupiah(activeImpact.balanceBefore)} →{' '}
                    <span className={activeImpact.balanceAfter < 0 ? 'text-[#8F2929]' : ''}>
                      {formatRupiah(activeImpact.balanceAfter)}
                    </span>
                  </p>
                </div>

                <div className="rounded-2xl bg-white/90 p-4">
                  <p className="text-xs font-bold text-[#777384]">Safe-to-Spend Sebelum → Setelah</p>
                  <p className="text-base font-extrabold text-[#302B3A] mt-1">
                    {formatRupiah(activeImpact.safeToSpendBefore)} →{' '}
                    <span
                      className={
                        activeImpact.safeToSpendAfter < 0 ? 'text-[#8F2929]' : 'text-[#1C6B4B]'
                      }
                    >
                      {formatRupiah(activeImpact.safeToSpendAfter)}
                    </span>
                  </p>
                </div>

                <div className="rounded-2xl bg-white/90 p-4">
                  <p className="text-xs font-bold text-[#777384]">Kecukupan Kebutuhan Wajib</p>
                  <p
                    className={`text-sm font-extrabold mt-1 ${
                      activeImpact.coversUnpaidNeeds ? 'text-[#1C6B4B]' : 'text-[#8F2929]'
                    }`}
                  >
                    {activeImpact.coversUnpaidNeeds
                      ? `Aman (kewajiban ${formatRupiah(activeImpact.unpaidNeedsTotal)} tetap tertutup)`
                      : `Terganggu! Saldo tidak cukup menutup kewajiban ${formatRupiah(
                          activeImpact.unpaidNeedsTotal
                        )}`}
                  </p>
                </div>

                <div className="rounded-2xl bg-white/90 p-4">
                  <p className="text-xs font-bold text-[#777384]">Dampak Fund Runway</p>
                  <p className="text-sm font-extrabold text-[#302B3A] mt-1">
                    {activeImpact.runwayDaysBefore} hari ({activeImpact.runwayStatusBefore}) →{' '}
                    {activeImpact.runwayDaysAfter} hari ({activeImpact.runwayStatusAfter})
                  </p>
                </div>
              </div>

              {activeImpact.impactsSavingsOrEmergency && (
                <div className="rounded-2xl bg-white/90 border border-[#ED9D9D] p-3.5 text-xs font-bold text-[#8F2929] tabular-nums">
                  Perhatian: Skenario ini berpotensi menggerus dana cadanganmu. Sisa simulasi Tabungan:{' '}
                  {formatRupiah(activeImpact.savingsAfterImpact)}, Dana Darurat:{' '}
                  {formatRupiah(activeImpact.emergencyAfterImpact)}.
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* MODE 2: MULTI-ALTERNATIVE COMPARISON */
        <section className="space-y-4">
          <div className="rounded-3xl bg-white border border-[#F5E4AE] p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-bold text-[#7A5B0C]">Alternatif A</label>
              <input
                type="text"
                value={altAName}
                onChange={(e) => setAltAName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-[#FAF9F6] border border-[#E5DFF2] text-sm font-semibold"
              />
              <input
                type="text"
                inputMode="numeric"
                value={altAPrice ? altAPrice.toLocaleString('id-ID') : ''}
                onChange={(e) => setAltAPrice(sanitizeRupiahInput(e.target.value))}
                className="w-full px-3.5 py-2 rounded-xl bg-[#FAF9F6] border border-[#E5DFF2] text-sm font-bold tabular-nums"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-[#1C6B4B]">Alternatif B</label>
              <input
                type="text"
                value={altBName}
                onChange={(e) => setAltBName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-[#FAF9F6] border border-[#E5DFF2] text-sm font-semibold"
              />
              <input
                type="text"
                inputMode="numeric"
                value={altBPrice ? altBPrice.toLocaleString('id-ID') : ''}
                onChange={(e) => setAltBPrice(sanitizeRupiahInput(e.target.value))}
                className="w-full px-3.5 py-2 rounded-xl bg-[#FAF9F6] border border-[#E5DFF2] text-sm font-bold tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 tabular-nums">
            {[
              { title: altAName || 'Opsi A', price: altAPrice, impact: compImpactA },
              { title: altBName || 'Opsi B', price: altBPrice, impact: compImpactB },
              { title: 'Menunda Pembelian', price: 0, impact: compImpactDelay },
            ].map((col, idx) => (
              <div
                key={idx}
                className={`rounded-3xl border p-5 space-y-3 ${
                  col.impact.riskLevel === 'aman'
                    ? 'bg-[#E9F8F1] border-[#C7EBDA]'
                    : col.impact.riskLevel === 'hati-hati'
                    ? 'bg-[#FEF8E2] border-[#F5E4AE]'
                    : 'bg-[#FDECEC] border-[#ED9D9D]'
                }`}
              >
                <div>
                  <p className="text-xs font-extrabold uppercase text-[#5A5568]">Opsi {idx + 1}</p>
                  <h3 className="font-display text-xl font-bold text-[#302B3A]">{col.title}</h3>
                  <p className="text-lg font-extrabold text-[#302B3A] mt-0.5">
                    {formatRupiah(col.price)}
                  </p>
                </div>
                <div className="space-y-1.5 text-xs font-bold text-[#302B3A] bg-white/85 rounded-2xl p-3.5">
                  <p>Safe-to-Spend akhir: {formatRupiah(col.impact.safeToSpendAfter)}</p>
                  <p>
                    Runway: {col.impact.runwayDaysAfter} hari ({col.impact.runwayStatusAfter})
                  </p>
                  <p>
                    Kewajiban wajib:{' '}
                    {col.impact.coversUnpaidNeeds ? 'Tetap Aman' : 'Berisiko Terganggu'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Saved Scenarios List */}
      <section className="rounded-3xl bg-white border border-[#E5DFF2] p-6 space-y-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#302B3A]">
            Daftar Simulasi Tersimpan &amp; Masa Tunggu
          </h2>
          <p className="text-xs text-[#777384]">
            Saldo aktual hanya berubah jika kamu menekan <strong>Catat sebagai Transaksi Aktual</strong> dan menyetujuinya.
          </p>
        </div>

        {state.scenarios.length === 0 ? (
          <div className="rounded-2xl bg-[#FAF9F6] border border-[#EDE8F5] p-6 text-center text-sm font-bold text-[#777384]">
            Belum ada simulasi tersimpan. Coba simulasikan rencana pembelian di atas!
          </div>
        ) : (
          <div className="space-y-3">
            {state.scenarios.map((sc) => {
              const isConfirmed = sc.status === 'confirmed';
              return (
                <div
                  key={sc.id}
                  className="rounded-2xl bg-[#FAF9F6] border border-[#E5DFF2] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#777384]">
                      <span>
                        {sc.scenarioType === 'unexpected' ? 'Kondisi Tak Terduga' : 'Simulasi Pembelian'}
                      </span>
                      <span>·</span>
                      <span>Prioritas {sc.priority}</span>
                      <span>·</span>
                      <span
                        className={
                          isConfirmed
                            ? 'text-[#1C6B4B]'
                            : sc.status === 'waiting'
                            ? 'text-[#7A5B0C]'
                            : 'text-[#5C4591]'
                        }
                      >
                        {isConfirmed
                          ? 'Sudah Dikonfirmasi Jadi Transaksi'
                          : sc.status === 'waiting'
                          ? `Masa Tunggu ${sc.waitingPeriodHours} Jam`
                          : 'Masih Simulasi'}
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-[#302B3A]">{sc.title}</h3>
                    <p className="text-xs text-[#777384]">
                      Rencana tanggal: {formatDateID(sc.plannedDate, true)}
                      {sc.notes ? ` · ${sc.notes}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span className="text-base font-extrabold text-[#302B3A] tabular-nums mr-2">
                      {formatRupiah(sc.amount)}
                    </span>
                    {!isConfirmed && sc.amount > 0 && (
                      <button
                        type="button"
                        onClick={() => setConfirmAction({ type: 'convert', scenario: sc })}
                        className="px-4 py-2 rounded-full bg-[#A8DCC5] hover:bg-[#91D2B5] text-xs font-extrabold text-[#1C6B4B]"
                      >
                        Catat sebagai Transaksi Aktual
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setConfirmAction({ type: 'delete', scenario: sc })}
                      className="p-2 rounded-xl bg-white border border-[#E5DFF2] text-[#8F2929]"
                      aria-label={`Hapus simulasi ${sc.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmModal
        open={Boolean(confirmAction)}
        tone={confirmAction?.type === 'convert' ? 'primary' : 'danger'}
        title={
          confirmAction?.type === 'convert'
            ? 'Konfirmasi Catat sebagai Transaksi Aktual?'
            : 'Batalkan & Hapus Simulasi?'
        }
        description={
          confirmAction?.type === 'convert'
            ? `Pengeluaran "${confirmAction.scenario.title}" sebesar ${formatRupiah(
                confirmAction.scenario.amount
              )} akan dicatat ke riwayat transaksi aktual dan langsung mengurangi saldo aktualmu.`
            : `Yakin ingin menghapus simulasi "${confirmAction?.scenario.title ?? ''}"?`
        }
        confirmLabel={
          confirmAction?.type === 'convert' ? 'Ya, Catat Transaksi Aktual' : 'Ya, Hapus Simulasi'
        }
        loading={actionLoading}
        onCancel={() => setConfirmAction(null)}
        onConfirm={async () => {
          if (!confirmAction) return;
          setActionLoading(true);
          try {
            if (confirmAction.type === 'convert') {
              await onConfirmAsActualTransaction(confirmAction.scenario);
            } else {
              await onDeleteScenario(confirmAction.scenario.id);
            }
          } finally {
            setActionLoading(false);
            setConfirmAction(null);
          }
        }}
      />
    </div>
  );
};
