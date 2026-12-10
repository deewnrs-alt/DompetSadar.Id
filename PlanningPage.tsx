import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Circle,
  Edit3,
  Link2,
  PiggyBank,
  Plus,
  Receipt,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wallet,
} from 'lucide-react';
import { ConfirmModal } from '../components/ConfirmModal';
import { FeatureSpotIllustration } from '../components/PageIllustrations';
import { PastelDonutChart } from '../components/PastelDonutChart';
import type {
  AllocationType,
  FinancialSnapshot,
  FinancialState,
  FinancialTransaction,
  FundAllocation,
  FundRunwayProjection,
  IncomeCategory,
  IncomeFrequency,
  IncomeSource,
  NeedCategory,
  PlannedNeed,
} from '../types/finance';
import {
  addDaysISO,
  formatDateID,
  formatRupiah,
  generateId,
  sanitizeRupiahInput,
  todayISO,
} from '../utils/formatters';

interface PlanningPageProps {
  state: FinancialState;
  snapshot: FinancialSnapshot;
  runway: FundRunwayProjection;
  onSaveIncomeSource: (source: IncomeSource, isNew: boolean) => Promise<void>;
  onDeleteIncomeSource: (sourceId: string) => Promise<void>;
  onMarkIncomeReceived: (source: IncomeSource) => Promise<void>;
  onSavePlannedNeed: (need: PlannedNeed, isNew: boolean) => Promise<void>;
  onDeletePlannedNeed: (needId: string) => Promise<void>;
  onToggleNeedPayment: (need: PlannedNeed) => Promise<void>;
  onSaveAllocation: (alloc: FundAllocation, isNew: boolean) => Promise<void>;
  onDeleteAllocation: (allocId: string) => Promise<void>;
  onSaveTransaction: (tx: FinancialTransaction, isNew: boolean, prevTx?: FinancialTransaction) => Promise<void>;
  onDeleteTransaction: (tx: FinancialTransaction) => Promise<void>;
  onOpenRecap: () => void;
}

const INCOME_CATEGORIES: IncomeCategory[] = ['Uang saku', 'Beasiswa', 'Freelance', 'Magang', 'Lainnya'];
const INCOME_FREQUENCIES: IncomeFrequency[] = [
  'Mingguan',
  'Bulanan',
  'Setiap beberapa bulan',
  'Tidak tetap',
  'Sekali saja',
];

const NEED_CATEGORIES: NeedCategory[] = [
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

const ALLOCATION_COLORS = ['#9BCBF3', '#B9A2E8', '#F6D77A', '#A8DCC5', '#F5B99F', '#ED9D9D'];

export const PlanningPage: React.FC<PlanningPageProps> = ({
  state,
  snapshot,
  runway,
  onSaveIncomeSource,
  onDeleteIncomeSource,
  onMarkIncomeReceived,
  onSavePlannedNeed,
  onDeletePlannedNeed,
  onToggleNeedPayment,
  onSaveAllocation,
  onDeleteAllocation,
  onSaveTransaction,
  onDeleteTransaction,
  onOpenRecap,
}) => {
  const [subTab, setSubTab] = useState<'siklus' | 'alokasi' | 'transaksi'>('siklus');
  const today = todayISO();

  // Confirm delete dialog
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  // Income Source Form
  const [showIncomeForm, setShowIncomeForm] = useState(false);
  const [editingIncomeId, setEditingIncomeId] = useState<string | null>(null);
  const [incName, setIncName] = useState('');
  const [incCategory, setIncCategory] = useState<IncomeCategory>('Uang saku');
  const [incAmount, setIncAmount] = useState(0);
  const [incReceivedDate, setIncReceivedDate] = useState(today);
  const [incFreq, setIncFreq] = useState<IncomeFrequency>('Bulanan');
  const [incNextDate, setIncNextDate] = useState(addDaysISO(today, 30));
  const [incIsReceived, setIncIsReceived] = useState(false);
  const [incNotes, setIncNotes] = useState('');

  // Planned Need Form
  const [showNeedForm, setShowNeedForm] = useState(false);
  const [editingNeedId, setEditingNeedId] = useState<string | null>(null);
  const [needName, setNeedName] = useState('');
  const [needCat, setNeedCat] = useState<NeedCategory>('Kebutuhan rutin');
  const [needAmount, setNeedAmount] = useState(0);
  const [needDueDate, setNeedDueDate] = useState(addDaysISO(today, 7));
  const [needIsObligation, setNeedIsObligation] = useState(true);
  const [needLinkedAlloc, setNeedLinkedAlloc] = useState('');
  const [needNotes, setNeedNotes] = useState('');

  // Allocation Form
  const [showAllocForm, setShowAllocForm] = useState(false);
  const [editingAllocId, setEditingAllocId] = useState<string | null>(null);
  const [allocName, setAllocName] = useState('');
  const [allocType, setAllocType] = useState<AllocationType>('custom');
  const [allocAmount, setAllocAmount] = useState(0);
  const [allocTarget, setAllocTarget] = useState(0);
  const [allocGoalName, setAllocGoalName] = useState('');
  const [allocProtected, setAllocProtected] = useState(false);
  const [allocColor, setAllocColor] = useState('#B9A2E8');

  // Transaction Form
  const [showTxForm, setShowTxForm] = useState(false);
  const [editingTxId, setEditingTxId] = useState<string | null>(null);
  const [txType, setTxType] = useState<'income' | 'expense'>('expense');
  const [txName, setTxName] = useState('');
  const [txCat, setTxCat] = useState('Kebutuhan rutin');
  const [txAmount, setTxAmount] = useState(0);
  const [txDate, setTxDate] = useState(today);
  const [txNotes, setTxNotes] = useState('');

  // Calendar events sorted
  const calendarEvents = useMemo(() => {
    const events: Array<{
      id: string;
      date: string;
      label: string;
      amount: number;
      kind: 'income_expected' | 'need_unpaid' | 'tx_actual';
      statusText: string;
    }> = [];

    for (const s of state.incomeSources) {
      if (s.nextExpectedDate) {
        events.push({
          id: `cal-inc-${s.id}`,
          date: s.nextExpectedDate,
          label: `Masuk: ${s.name}`,
          amount: s.amount,
          kind: 'income_expected',
          statusText: s.isReceived ? 'Siklus Berikutnya' : 'Perkiraan Masuk',
        });
      }
    }

    for (const n of state.plannedNeeds) {
      events.push({
        id: `cal-need-${n.id}`,
        date: n.dueDate,
        label: n.name,
        amount: n.amount,
        kind: 'need_unpaid',
        statusText: n.status === 'paid' ? 'Sudah Dibayar' : n.isObligation ? 'Kewajiban Wajib' : 'Rencana',
      });
    }

    for (const t of state.transactions.slice(0, 10)) {
      events.push({
        id: `cal-tx-${t.id}`,
        date: t.date,
        label: t.name,
        amount: t.amount,
        kind: 'tx_actual',
        statusText: t.type === 'income' ? 'Masuk Aktual' : 'Keluar Aktual',
      });
    }

    return events.sort((a, b) => a.date.localeCompare(b.date));
  }, [state.incomeSources, state.plannedNeeds, state.transactions]);

  const openNewIncome = () => {
    setEditingIncomeId(null);
    setIncName('');
    setIncCategory('Uang saku');
    setIncAmount(0);
    setIncReceivedDate(today);
    setIncFreq('Bulanan');
    setIncNextDate(addDaysISO(today, 30));
    setIncIsReceived(false);
    setIncNotes('');
    setShowIncomeForm(true);
  };

  const openEditIncome = (src: IncomeSource) => {
    setEditingIncomeId(src.id);
    setIncName(src.name);
    setIncCategory(src.category);
    setIncAmount(src.amount);
    setIncReceivedDate(src.receivedDate || today);
    setIncFreq(src.frequency);
    setIncNextDate(src.nextExpectedDate || addDaysISO(today, 30));
    setIncIsReceived(src.isReceived);
    setIncNotes(src.notes);
    setShowIncomeForm(true);
  };

  const submitIncomeForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incName.trim()) return;
    const isNew = !editingIncomeId;
    const item: IncomeSource = {
      id: editingIncomeId ?? generateId('inc'),
      ownerId: state.account.ownerId,
      name: incName.trim(),
      category: incCategory,
      amount: incAmount,
      receivedDate: incIsReceived ? incReceivedDate : '',
      frequency: incFreq,
      nextExpectedDate: incNextDate,
      isReceived: incIsReceived,
      notes: incNotes.trim(),
    };
    await onSaveIncomeSource(item, isNew);
    setShowIncomeForm(false);
  };

  const openNewNeed = () => {
    setEditingNeedId(null);
    setNeedName('');
    setNeedCat('Kebutuhan rutin');
    setNeedAmount(0);
    setNeedDueDate(addDaysISO(today, 7));
    setNeedIsObligation(true);
    setNeedLinkedAlloc('');
    setNeedNotes('');
    setShowNeedForm(true);
  };

  const openEditNeed = (need: PlannedNeed) => {
    setEditingNeedId(need.id);
    setNeedName(need.name);
    setNeedCat(need.category);
    setNeedAmount(need.amount);
    setNeedDueDate(need.dueDate || today);
    setNeedIsObligation(need.isObligation);
    setNeedLinkedAlloc(need.linkedAllocationId || '');
    setNeedNotes(need.notes);
    setShowNeedForm(true);
  };

  const submitNeedForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!needName.trim()) return;
    const isNew = !editingNeedId;
    const existing = editingNeedId
      ? state.plannedNeeds.find((n) => n.id === editingNeedId)
      : undefined;
    const item: PlannedNeed = {
      id: editingNeedId ?? generateId('need'),
      ownerId: state.account.ownerId,
      name: needName.trim(),
      category: needCat,
      amount: needAmount,
      dueDate: needDueDate,
      status: existing?.status ?? 'unpaid',
      isObligation: needIsObligation,
      linkedAllocationId: needLinkedAlloc,
      paidTransactionId: existing?.paidTransactionId ?? '',
      notes: needNotes.trim(),
    };
    await onSavePlannedNeed(item, isNew);
    setShowNeedForm(false);
  };

  const openNewAlloc = () => {
    setEditingAllocId(null);
    setAllocName('');
    setAllocType('custom');
    setAllocAmount(0);
    setAllocTarget(0);
    setAllocGoalName('');
    setAllocProtected(false);
    setAllocColor(ALLOCATION_COLORS[state.allocations.length % ALLOCATION_COLORS.length]);
    setShowAllocForm(true);
  };

  const openEditAlloc = (alloc: FundAllocation) => {
    setEditingAllocId(alloc.id);
    setAllocName(alloc.name);
    setAllocType(alloc.type);
    setAllocAmount(alloc.allocatedAmount);
    setAllocTarget(alloc.targetAmount);
    setAllocGoalName(alloc.goalName);
    setAllocProtected(alloc.isProtected);
    setAllocColor(alloc.color);
    setShowAllocForm(true);
  };

  const submitAllocForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allocName.trim()) return;
    const isNew = !editingAllocId;
    const base = Math.max(1, snapshot.actualBalance);
    const pct = Math.min(100, Math.round((allocAmount / base) * 100));
    const item: FundAllocation = {
      id: editingAllocId ?? generateId('alloc'),
      ownerId: state.account.ownerId,
      name: allocName.trim(),
      type: allocType,
      allocatedAmount: allocAmount,
      targetAmount: allocTarget,
      percentage: pct,
      goalName: allocGoalName.trim(),
      isProtected: allocType === 'savings' || allocType === 'emergency' ? true : allocProtected,
      color: allocColor,
    };
    await onSaveAllocation(item, isNew);
    setShowAllocForm(false);
  };

  const openNewTx = () => {
    setEditingTxId(null);
    setTxType('expense');
    setTxName('');
    setTxCat('Kebutuhan rutin');
    setTxAmount(0);
    setTxDate(today);
    setTxNotes('');
    setShowTxForm(true);
  };

  const openEditTx = (tx: FinancialTransaction) => {
    setEditingTxId(tx.id);
    setTxType(tx.type);
    setTxName(tx.name);
    setTxCat(tx.category);
    setTxAmount(tx.amount);
    setTxDate(tx.date);
    setTxNotes(tx.notes);
    setShowTxForm(true);
  };

  const submitTxForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!txName.trim() || txAmount <= 0) return;
    const isNew = !editingTxId;
    const prevTx = editingTxId ? state.transactions.find((t) => t.id === editingTxId) : undefined;
    const item: FinancialTransaction = {
      id: editingTxId ?? generateId('tx'),
      ownerId: state.account.ownerId,
      type: txType,
      name: txName.trim(),
      category: txCat,
      amount: txAmount,
      date: txDate,
      linkedNeedId: prevTx?.linkedNeedId ?? '',
      linkedSourceId: prevTx?.linkedSourceId ?? '',
      linkedAllocationId: prevTx?.linkedAllocationId ?? '',
      notes: txNotes.trim(),
    };
    await onSaveTransaction(item, isNew, prevTx);
    setShowTxForm(false);
  };

  const askDelete = (title: string, description: string, onConfirm: () => Promise<void>) => {
    setConfirmState({ open: true, title, description, onConfirm });
  };

  const savingsAllocations = state.allocations.filter((a) => a.type === 'savings');
  const emergencyAllocations = state.allocations.filter((a) => a.type === 'emergency');
  const generalAllocations = state.allocations.filter(
    (a) => a.type !== 'savings' && a.type !== 'emergency'
  );

  return (
    <div className="space-y-6 animate-fade-slide-up">
      {/* Header Banner */}
      <section className="rounded-[2rem] bg-gradient-to-r from-[#EBF5FE] via-[#F4EEFC] to-[#E9F8F1] border border-[#DCE8F5] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <FeatureSpotIllustration variant={subTab === 'alokasi' ? 'allocation' : 'cycle'} size={70} />
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#302B3A]">
              Perencanaan &amp; Alokasi Dana
            </h1>
            <p className="text-sm text-[#5A5568] mt-0.5">
              Kelola siklus pemasukan, kebutuhan akademik, Safe-to-Spend, dan transaksi aktualmu.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenRecap}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#F6D77A] hover:bg-[#EFC959] text-xs font-extrabold text-[#302B3A] shrink-0"
        >
          <Sparkles className="w-4 h-4" />
          <span>Financial Recap</span>
        </button>
      </section>

      {/* Segmented Sub-Tab Controls */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-white border border-[#E5DFF2] w-fit">
        <button
          type="button"
          onClick={() => setSubTab('siklus')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-colors ${
            subTab === 'siklus'
              ? 'bg-[#EBF5FE] text-[#1E5C8A]'
              : 'text-[#777384] hover:text-[#302B3A]'
          }`}
        >
          Siklus &amp; Kebutuhan Kuliah
        </button>
        <button
          type="button"
          onClick={() => setSubTab('alokasi')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-colors ${
            subTab === 'alokasi'
              ? 'bg-[#E9F8F1] text-[#1C6B4B]'
              : 'text-[#777384] hover:text-[#302B3A]'
          }`}
        >
          Alokasi &amp; Safe-to-Spend
        </button>
        <button
          type="button"
          onClick={() => setSubTab('transaksi')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-colors ${
            subTab === 'transaksi'
              ? 'bg-[#FEF8E2] text-[#7A5B0C]'
              : 'text-[#777384] hover:text-[#302B3A]'
          }`}
        >
          Transaksi Aktual ({state.transactions.length})
        </button>
      </div>

      {/* TAB 1: INCOME CYCLE & ACADEMIC CASHFLOW PLANNER */}
      {subTab === 'siklus' && (
        <div className="space-y-6">
          {/* Cashflow Warning Banner */}
          {runway.cashflowWarnings.length > 0 && (
            <div className="rounded-3xl bg-[#FDECEC] border border-[#ED9D9D] p-5 space-y-2">
              <div className="flex items-center gap-2 text-sm font-extrabold text-[#8F2929]">
                <AlertTriangle className="w-5 h-5" />
                <span>Peringatan Potensi Kekurangan Dana (Perhitungan Aktual)</span>
              </div>
              {runway.cashflowWarnings.map((w, i) => (
                <p key={i} className="text-sm font-semibold text-[#8F2929]">
                  {w.message}
                </p>
              ))}
            </div>
          )}

          {/* Income Sources */}
          <section className="rounded-3xl bg-white border border-[#CFE5FA] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-[#302B3A]">
                  Sumber Pemasukan Mahasiswa
                </h2>
                <p className="text-xs text-[#777384]">
                  Pemasukan yang masih diperkirakan <strong>tidak</strong> ditambahkan ke saldo aktual sebelum diterima.
                </p>
              </div>
              <button
                type="button"
                onClick={openNewIncome}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#9BCBF3] hover:bg-[#84BDEF] text-xs font-extrabold text-[#1E5C8A]"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Pemasukan</span>
              </button>
            </div>

            {showIncomeForm && (
              <form
                onSubmit={submitIncomeForm}
                className="rounded-2xl bg-[#EBF5FE] border border-[#CFE5FA] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
              >
                <div>
                  <label className="block text-xs font-bold text-[#1E5C8A] mb-1">Nama Sumber</label>
                  <input
                    type="text"
                    required
                    value={incName}
                    onChange={(e) => setIncName(e.target.value)}
                    placeholder="Contoh: Beasiswa Unggulan"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#BFDDF7] text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1E5C8A] mb-1">Kategori</label>
                  <select
                    value={incCategory}
                    onChange={(e) => setIncCategory(e.target.value as IncomeCategory)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#BFDDF7] text-sm font-semibold"
                  >
                    {INCOME_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1E5C8A] mb-1">Nominal (Rp)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={incAmount ? incAmount.toLocaleString('id-ID') : ''}
                    onChange={(e) => setIncAmount(sanitizeRupiahInput(e.target.value))}
                    placeholder="500.000"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#BFDDF7] text-sm font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1E5C8A] mb-1">Frekuensi</label>
                  <select
                    value={incFreq}
                    onChange={(e) => setIncFreq(e.target.value as IncomeFrequency)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#BFDDF7] text-sm font-semibold"
                  >
                    {INCOME_FREQUENCIES.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1E5C8A] mb-1">
                    Perkiraan Masuk Berikutnya
                  </label>
                  <input
                    type="date"
                    value={incNextDate}
                    onChange={(e) => setIncNextDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#BFDDF7] text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1E5C8A] mb-1">Catatan (Opsional)</label>
                  <input
                    type="text"
                    value={incNotes}
                    onChange={(e) => setIncNotes(e.target.value)}
                    placeholder="Keterangan singkat"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#BFDDF7] text-sm font-semibold"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-between gap-3 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-[#302B3A]">
                    <input
                      type="checkbox"
                      checked={incIsReceived}
                      onChange={(e) => setIncIsReceived(e.target.checked)}
                      className="rounded"
                    />
                    <span>Sudah benar-benar diterima (jika dicentang, tanggal terima: {incReceivedDate})</span>
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowIncomeForm(false)}
                      className="px-4 py-2 rounded-full bg-white text-xs font-bold text-[#5A5568]"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-full bg-[#302B3A] text-white text-xs font-extrabold"
                    >
                      {editingIncomeId ? 'Simpan Perubahan' : 'Simpan Sumber'}
                    </button>
                  </div>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {state.incomeSources.map((src) => (
                <div
                  key={src.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                    src.isReceived
                      ? 'bg-[#E9F8F1]/60 border-[#C7EBDA]'
                      : 'bg-[#FEF8E2]/70 border-[#F5E4AE]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold text-[#5A5568]">
                        {src.category} · {src.frequency} ·{' '}
                        <span className={src.isReceived ? 'text-[#1C6B4B]' : 'text-[#7A5B0C]'}>
                          {src.isReceived ? 'Sudah Diterima' : 'Diperkirakan (Belum Masuk Saldo)'}
                        </span>
                      </p>
                      <h3 className="text-base font-extrabold text-[#302B3A] mt-0.5">{src.name}</h3>
                    </div>
                    <span className="text-base font-extrabold text-[#302B3A] tabular-nums shrink-0">
                      {formatRupiah(src.amount)}
                    </span>
                  </div>

                  {src.notes && <p className="text-xs text-[#5A5568]">{src.notes}</p>}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#302B3A]/10 text-xs">
                    <span className="text-[#5A5568] font-bold">
                      Berikutnya: {src.nextExpectedDate ? formatDateID(src.nextExpectedDate, true) : '-'}
                    </span>
                    <div className="flex items-center gap-2">
                      {!src.isReceived && (
                        <button
                          type="button"
                          onClick={() => onMarkIncomeReceived(src)}
                          className="px-3 py-1 rounded-full bg-[#A8DCC5] hover:bg-[#91D2B5] text-[#1C6B4B] font-extrabold"
                        >
                          Catat Sudah Masuk
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditIncome(src)}
                        className="p-1.5 rounded-lg bg-white text-[#5A5568] hover:text-[#302B3A]"
                        aria-label={`Edit ${src.name}`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          askDelete(
                            'Hapus Sumber Pemasukan?',
                            `Yakin ingin menghapus "${src.name}"? Saldo aktual yang sudah ada tidak berubah.`,
                            () => onDeleteIncomeSource(src.id)
                          )
                        }
                        className="p-1.5 rounded-lg bg-white text-[#8F2929] hover:bg-[#FDECEC]"
                        aria-label={`Hapus ${src.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Academic Cashflow Planner (Planned Needs & Obligations) */}
          <section className="rounded-3xl bg-white border border-[#DFD1F6] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-[#302B3A]">
                  Academic Cashflow Planner
                </h2>
                <p className="text-xs text-[#777384]">
                  Menandai kebutuhan sebagai <strong>Sudah Dibayar</strong> otomatis mencatat transaksi pengeluaran aktual dan memperbarui saldo tanpa menghitung ganda.
                </p>
              </div>
              <button
                type="button"
                onClick={openNewNeed}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#B9A2E8] hover:bg-[#A68CE0] text-xs font-extrabold text-[#302B3A]"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Kebutuhan</span>
              </button>
            </div>

            {showNeedForm && (
              <form
                onSubmit={submitNeedForm}
                className="rounded-2xl bg-[#F4EEFC] border border-[#D8C8F4] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
              >
                <div>
                  <label className="block text-xs font-bold text-[#5C4591] mb-1">Nama Kebutuhan</label>
                  <input
                    type="text"
                    required
                    value={needName}
                    onChange={(e) => setNeedName(e.target.value)}
                    placeholder="Contoh: Iuran KKN / Modul Praktikum"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#D8C8F4] text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#5C4591] mb-1">Kategori</label>
                  <select
                    value={needCat}
                    onChange={(e) => setNeedCat(e.target.value as NeedCategory)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#D8C8F4] text-sm font-semibold"
                  >
                    {NEED_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#5C4591] mb-1">Nominal (Rp)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={needAmount ? needAmount.toLocaleString('id-ID') : ''}
                    onChange={(e) => setNeedAmount(sanitizeRupiahInput(e.target.value))}
                    placeholder="150.000"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#D8C8F4] text-sm font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#5C4591] mb-1">Tanggal Jatuh Tempo</label>
                  <input
                    type="date"
                    value={needDueDate}
                    onChange={(e) => setNeedDueDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#D8C8F4] text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#5C4591] mb-1">
                    Kaitkan ke Pos Alokasi (Cegah Hitung Ganda)
                  </label>
                  <select
                    value={needLinkedAlloc}
                    onChange={(e) => setNeedLinkedAlloc(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#D8C8F4] text-sm font-semibold"
                  >
                    <option value="">Tidak dikaitkan</option>
                    {generalAllocations.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#5C4591] mb-1">Catatan (Opsional)</label>
                  <input
                    type="text"
                    value={needNotes}
                    onChange={(e) => setNeedNotes(e.target.value)}
                    placeholder="Keterangan jatuh tempo"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#D8C8F4] text-sm font-semibold"
                  />
                </div>
                <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center justify-between gap-3 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-[#302B3A]">
                    <input
                      type="checkbox"
                      checked={needIsObligation}
                      onChange={(e) => setNeedIsObligation(e.target.checked)}
                    />
                    <span>Tandai sebagai kewajiban wajib (prioritas tinggi)</span>
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowNeedForm(false)}
                      className="px-4 py-2 rounded-full bg-white text-xs font-bold text-[#5A5568]"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-full bg-[#302B3A] text-white text-xs font-extrabold"
                    >
                      {editingNeedId ? 'Simpan Perubahan' : 'Simpan Kebutuhan'}
                    </button>
                  </div>
                </div>
              </form>
            )}

            <div className="space-y-2.5">
              {state.plannedNeeds.length === 0 ? (
                <div className="rounded-2xl bg-[#FAF9F6] border border-[#EDE8F5] p-6 text-center text-sm font-bold text-[#777384]">
                  Belum ada kebutuhan atau kewajiban kuliah yang direncanakan.
                </div>
              ) : (
                state.plannedNeeds
                  .slice()
                  .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
                  .map((need) => {
                    const isPaid = need.status === 'paid';
                    return (
                      <div
                        key={need.id}
                        className={`rounded-2xl border px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                          isPaid
                            ? 'bg-[#E9F8F1]/60 border-[#C7EBDA]'
                            : 'bg-[#FAF9F6] border-[#E5DFF2]'
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={() => onToggleNeedPayment(need)}
                            className="mt-0.5 shrink-0 text-[#5C4591] hover:scale-105 transition-transform"
                            aria-label={isPaid ? `Ubah ${need.name} jadi belum dibayar` : `Tandai ${need.name} sudah dibayar`}
                          >
                            {isPaid ? (
                              <CheckCircle2 className="w-5 h-5 text-[#1C6B4B]" />
                            ) : (
                              <Circle className="w-5 h-5 text-[#9B95A8]" />
                            )}
                          </button>
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-extrabold truncate ${
                                isPaid ? 'line-through text-[#777384]' : 'text-[#302B3A]'
                              }`}
                            >
                              {need.name}
                            </p>
                            <p className="text-xs text-[#777384]">
                              {need.category} · Jatuh tempo {formatDateID(need.dueDate, true)} ·{' '}
                              <span className={isPaid ? 'text-[#1C6B4B] font-bold' : 'text-[#8B3E22] font-bold'}>
                                {isPaid ? 'Sudah Dibayar' : 'Belum Dibayar'}
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                          <span className="text-sm font-extrabold text-[#302B3A] tabular-nums">
                            {formatRupiah(need.amount)}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onToggleNeedPayment(need)}
                              className={`px-3 py-1.5 rounded-full text-xs font-extrabold transition-colors ${
                                isPaid
                                  ? 'bg-white border border-[#C7EBDA] text-[#1C6B4B]'
                                  : 'bg-[#A8DCC5] hover:bg-[#91D2B5] text-[#1C6B4B]'
                              }`}
                            >
                              {isPaid ? 'Batalkan Lunas' : 'Bayar & Catat'}
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditNeed(need)}
                              className="p-1.5 rounded-lg bg-white border border-[#E5DFF2] text-[#5A5568]"
                              aria-label={`Edit ${need.name}`}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                askDelete(
                                  'Hapus Rencana Kebutuhan?',
                                  `Yakin ingin menghapus "${need.name}" dari daftar rencana?`,
                                  () => onDeletePlannedNeed(need.id)
                                )
                              }
                              className="p-1.5 rounded-lg bg-white border border-[#E5DFF2] text-[#8F2929]"
                              aria-label={`Hapus ${need.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          </section>

          {/* Kalender & Timeline Keuangan */}
          <section className="rounded-3xl bg-white border border-[#E5DFF2] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-[#1E5C8A]" />
              <h2 className="font-display text-xl font-bold text-[#302B3A]">
                Kalender &amp; Timeline Arus Kas
              </h2>
            </div>

            {calendarEvents.length === 0 ? (
              <p className="text-sm text-[#777384]">Belum ada jadwal pemasukan atau tagihan.</p>
            ) : (
              <div className="space-y-2">
                {calendarEvents.slice(0, 12).map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-[#FAF9F6] border border-[#EDE8F5] px-4 py-2.5 text-xs sm:text-sm"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                          ev.kind === 'income_expected'
                            ? 'bg-[#9BCBF3]'
                            : ev.kind === 'need_unpaid'
                            ? 'bg-[#F5B99F]'
                            : 'bg-[#A8DCC5]'
                        }`}
                      />
                      <span className="font-bold text-[#5A5568] tabular-nums shrink-0">
                        {formatDateID(ev.date, true)}
                      </span>
                      <span className="font-extrabold text-[#302B3A] truncate">{ev.label}</span>
                      <span className="hidden sm:inline text-xs text-[#777384]">· {ev.statusText}</span>
                    </div>
                    <span className="font-extrabold text-[#302B3A] tabular-nums shrink-0">
                      {formatRupiah(ev.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: FUND ALLOCATION PLANNER & SAFE-TO-SPEND */}
      {subTab === 'alokasi' && (
        <div className="space-y-6">
          {/* Over-allocation or Negative Safe-to-Spend warnings */}
          {snapshot.isOverAllocated && (
            <div className="rounded-3xl bg-[#FEF8E2] border border-[#F5E4AE] p-4 flex items-start gap-3 text-sm font-bold text-[#7A5B0C]">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <span>
                Total dana yang dialokasikan ({formatRupiah(snapshot.totalAllocatedAmount)}) melebihi
                saldo aktual ({formatRupiah(snapshot.actualBalance)}) sebesar{' '}
                {formatRupiah(Math.abs(snapshot.unallocatedBalance))}. Sesuaikan nominal alokasi agar realistis.
              </span>
            </div>
          )}

          {/* Safe-to-Spend Detailed Audit Card */}
          <section
            className={`rounded-3xl border p-6 space-y-4 ${
              snapshot.isNegativeSafeToSpend
                ? 'bg-[#FDECEC] border-[#ED9D9D]'
                : 'bg-[#E9F8F1] border-[#C7EBDA]'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p
                  className={`text-xs font-extrabold ${
                    snapshot.isNegativeSafeToSpend ? 'text-[#8F2929]' : 'text-[#1C6B4B]'
                  }`}
                >
                  Perhitungan Transparan Anti-Hitung Ganda
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#302B3A] mt-0.5 tabular-nums">
                  Safe-to-Spend: {formatRupiah(snapshot.safeToSpend)}
                </h2>
              </div>
              <div className="text-xs font-bold text-[#5A5568] bg-white/85 rounded-2xl px-4 py-2.5 border border-white">
                Rumus: Saldo Aktual - Kewajiban Belum Bayar - Dana Cadangan Terlindungi
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 tabular-nums">
              <div className="rounded-2xl bg-white/85 p-3">
                <p className="text-[11px] font-bold text-[#777384]">Saldo Aktual</p>
                <p className="text-sm font-extrabold text-[#302B3A]">
                  {formatRupiah(snapshot.breakdown.actualBalance)}
                </p>
              </div>
              <div className="rounded-2xl bg-white/85 p-3">
                <p className="text-[11px] font-bold text-[#777384]">Kewajiban Belum Bayar</p>
                <p className="text-sm font-extrabold text-[#8B3E22]">
                  -{formatRupiah(snapshot.breakdown.unpaidObligationsTotal)}
                </p>
              </div>
              <div className="rounded-2xl bg-white/85 p-3">
                <p className="text-[11px] font-bold text-[#777384]">Tabungan Dicadangkan</p>
                <p className="text-sm font-extrabold text-[#1C6B4B]">
                  -{formatRupiah(snapshot.breakdown.savingsReserved)}
                </p>
              </div>
              <div className="rounded-2xl bg-white/85 p-3">
                <p className="text-[11px] font-bold text-[#777384]">Dana Darurat</p>
                <p className="text-sm font-extrabold text-[#8B3E22]">
                  -{formatRupiah(snapshot.breakdown.emergencyReserved)}
                </p>
              </div>
              <div className="rounded-2xl bg-white/85 p-3">
                <p className="text-[11px] font-bold text-[#777384]">Alokasi Terlindungi Lain</p>
                <p className="text-sm font-extrabold text-[#5C4591]">
                  -{formatRupiah(snapshot.breakdown.otherProtectedReserved)}
                </p>
              </div>
            </div>

            {snapshot.breakdown.deductedDoubleCountOffset > 0 && (
              <p className="text-xs font-bold text-[#1C6B4B] flex items-center gap-1.5">
                <Link2 className="w-4 h-4" />
                <span>
                  Pencegahan hitung ganda aktif: {formatRupiah(snapshot.breakdown.deductedDoubleCountOffset)}{' '}
                  kewajiban terkait tidak dikurangi dua kali dari alokasi terlindungi.
                </span>
              </p>
            )}
          </section>

          {/* Donut + Allocation Controls */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 rounded-3xl bg-white border border-[#E5DFF2] p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#302B3A]">Distribusi Alokasi</h2>
              <PastelDonutChart
                slices={state.allocations.map((a) => ({
                  id: a.id,
                  label: a.name,
                  value: a.allocatedAmount,
                  color: a.color,
                  subtitle: a.goalName,
                }))}
                centerLabel="Total Alokasi"
                centerValue={formatRupiah(snapshot.totalAllocatedAmount)}
              />
              <div className="pt-3 border-t border-[#EDE8F5] flex items-center justify-between text-xs font-bold tabular-nums">
                <span className="text-[#777384]">Sisa Dana Belum Dialokasikan</span>
                <span className={snapshot.unallocatedBalance < 0 ? 'text-[#8F2929]' : 'text-[#1C6B4B]'}>
                  {formatRupiah(snapshot.unallocatedBalance)}
                </span>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-3xl bg-white border border-[#E5DFF2] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#302B3A]">
                    Pos Alokasi, Tabungan &amp; Dana Darurat
                  </h2>
                  <p className="text-xs text-[#777384]">
                    Atur nominal masing-masing. Tabungan dan Dana Darurat selalu terpisah.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openNewAlloc}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#A8DCC5] hover:bg-[#91D2B5] text-xs font-extrabold text-[#1C6B4B]"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Pos</span>
                </button>
              </div>

              {showAllocForm && (
                <form
                  onSubmit={submitAllocForm}
                  className="rounded-2xl bg-[#E9F8F1] border border-[#C7EBDA] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3"
                >
                  <div>
                    <label className="block text-xs font-bold text-[#1C6B4B] mb-1">Nama Kategori</label>
                    <input
                      type="text"
                      required
                      value={allocName}
                      onChange={(e) => setAllocName(e.target.value)}
                      placeholder="Contoh: Tabungan Laptop"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#B2E2CB] text-sm font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1C6B4B] mb-1">Jenis Alokasi</label>
                    <select
                      value={allocType}
                      onChange={(e) => setAllocType(e.target.value as AllocationType)}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#B2E2CB] text-sm font-semibold"
                    >
                      <option value="needs">Kebutuhan pokok</option>
                      <option value="education">Pendidikan</option>
                      <option value="transport">Transportasi</option>
                      <option value="savings">Tabungan (Tujuan Khusus)</option>
                      <option value="emergency">Dana Darurat (Terpisah)</option>
                      <option value="custom">Kategori tambahan</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1C6B4B] mb-1">
                      Nominal Dialokasikan Saat Ini (Rp)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={allocAmount ? allocAmount.toLocaleString('id-ID') : ''}
                      onChange={(e) => setAllocAmount(sanitizeRupiahInput(e.target.value))}
                      placeholder="200.000"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#B2E2CB] text-sm font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1C6B4B] mb-1">Target Nominal (Rp)</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={allocTarget ? allocTarget.toLocaleString('id-ID') : ''}
                      onChange={(e) => setAllocTarget(sanitizeRupiahInput(e.target.value))}
                      placeholder="500.000"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#B2E2CB] text-sm font-bold tabular-nums"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#1C6B4B] mb-1">
                      Tujuan / Catatan Alokasi
                    </label>
                    <input
                      type="text"
                      value={allocGoalName}
                      onChange={(e) => setAllocGoalName(e.target.value)}
                      placeholder="Contoh: Beli laptop kuliah / cadangan kesehatan"
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#B2E2CB] text-sm font-semibold"
                    />
                  </div>
                  <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3">
                    <label className="inline-flex items-center gap-2 text-xs font-bold text-[#302B3A]">
                      <input
                        type="checkbox"
                        checked={allocType === 'savings' || allocType === 'emergency' ? true : allocProtected}
                        disabled={allocType === 'savings' || allocType === 'emergency'}
                        onChange={(e) => setAllocProtected(e.target.checked)}
                      />
                      <span>Lindungi dari Safe-to-Spend (tidak bebas dibelanjakan)</span>
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setShowAllocForm(false)}
                        className="px-4 py-2 rounded-full bg-white text-xs font-bold text-[#5A5568]"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 rounded-full bg-[#302B3A] text-white text-xs font-extrabold"
                      >
                        Simpan Alokasi
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {/* Separate Highlight: Tabungan vs Dana Darurat */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#E9F8F1] border border-[#C7EBDA] p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#1C6B4B]">
                    <PiggyBank className="w-4 h-4" />
                    <span>Tabungan (Tujuan Khusus)</span>
                  </div>
                  {savingsAllocations.map((a) => (
                    <div key={a.id} className="bg-white/90 rounded-xl p-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#302B3A] truncate">{a.goalName || a.name}</p>
                        <p className="text-[11px] text-[#777384] tabular-nums">
                          {formatRupiah(a.allocatedAmount)} / target {formatRupiah(a.targetAmount)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openEditAlloc(a)}
                        className="p-1.5 rounded-lg bg-[#E9F8F1] text-[#1C6B4B]"
                        aria-label={`Edit ${a.name}`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="rounded-2xl bg-[#FFF0E8] border border-[#F7D7C7] p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#8B3E22]">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Dana Darurat (Kondisi Tak Terduga)</span>
                  </div>
                  {emergencyAllocations.map((a) => (
                    <div key={a.id} className="bg-white/90 rounded-xl p-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-[#302B3A] truncate">{a.goalName || a.name}</p>
                        <p className="text-[11px] text-[#777384] tabular-nums">
                          {formatRupiah(a.allocatedAmount)} / target {formatRupiah(a.targetAmount)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openEditAlloc(a)}
                        className="p-1.5 rounded-lg bg-[#FFF0E8] text-[#8B3E22]"
                        aria-label={`Edit ${a.name}`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Other Allocations */}
              <div className="space-y-2">
                {generalAllocations.map((alloc) => (
                  <div
                    key={alloc.id}
                    className="rounded-2xl bg-[#FAF9F6] border border-[#E5DFF2] px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0"
                        style={{ backgroundColor: alloc.color }}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-[#302B3A] truncate">{alloc.name}</p>
                        <p className="text-xs text-[#777384] truncate">
                          {alloc.goalName || 'Alokasi operasional'} ·{' '}
                          {alloc.isProtected ? 'Dilindungi di Safe-to-Spend' : 'Pelacakan anggaran'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-extrabold text-[#302B3A] tabular-nums">
                        {formatRupiah(alloc.allocatedAmount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditAlloc(alloc)}
                        className="p-1.5 rounded-lg bg-white border border-[#E5DFF2] text-[#5A5568]"
                        aria-label={`Edit ${alloc.name}`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      {alloc.type === 'custom' && (
                        <button
                          type="button"
                          onClick={() =>
                            askDelete(
                              'Hapus Pos Alokasi?',
                              `Hapus pos alokasi "${alloc.name}"?`,
                              () => onDeleteAllocation(alloc.id)
                            )
                          }
                          className="p-1.5 rounded-lg bg-white border border-[#E5DFF2] text-[#8F2929]"
                          aria-label={`Hapus ${alloc.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: TRANSAKSI AKTUAL */}
      {subTab === 'transaksi' && (
        <section className="rounded-3xl bg-white border border-[#F3DFB4] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-[#302B3A]">
                Riwayat Transaksi Aktual
              </h2>
              <p className="text-xs text-[#777384]">
                Hanya pemasukan dan pengeluaran yang benar-benar terjadi. Digunakan untuk Financial Recap.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={openNewTx}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F6D77A] hover:bg-[#ECC95E] text-xs font-extrabold text-[#302B3A]"
              >
                <Plus className="w-4 h-4" />
                <span>Catat Transaksi</span>
              </button>
            </div>
          </div>

          {showTxForm && (
            <form
              onSubmit={submitTxForm}
              className="rounded-2xl bg-[#FEF8E2] border border-[#F5E4AE] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
            >
              <div>
                <label className="block text-xs font-bold text-[#7A5B0C] mb-1">Jenis Transaksi</label>
                <select
                  value={txType}
                  onChange={(e) => setTxType(e.target.value as 'income' | 'expense')}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#EBD28C] text-sm font-semibold"
                >
                  <option value="expense">Pengeluaran Aktual</option>
                  <option value="income">Pemasukan Aktual</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#7A5B0C] mb-1">Nama Transaksi</label>
                <input
                  type="text"
                  required
                  value={txName}
                  onChange={(e) => setTxName(e.target.value)}
                  placeholder="Contoh: Makan Siang Kantin"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#EBD28C] text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#7A5B0C] mb-1">Kategori</label>
                <select
                  value={txCat}
                  onChange={(e) => setTxCat(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#EBD28C] text-sm font-semibold"
                >
                  {(txType === 'income' ? INCOME_CATEGORIES : NEED_CATEGORIES).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#7A5B0C] mb-1">Nominal (Rp)</label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={txAmount ? txAmount.toLocaleString('id-ID') : ''}
                  onChange={(e) => setTxAmount(sanitizeRupiahInput(e.target.value))}
                  placeholder="25.000"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#EBD28C] text-sm font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#7A5B0C] mb-1">Tanggal</label>
                <input
                  type="date"
                  value={txDate}
                  onChange={(e) => setTxDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#EBD28C] text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#7A5B0C] mb-1">Catatan (Opsional)</label>
                <input
                  type="text"
                  value={txNotes}
                  onChange={(e) => setTxNotes(e.target.value)}
                  placeholder="Keterangan singkat"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#EBD28C] text-sm font-semibold"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3 flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowTxForm(false)}
                  className="px-4 py-2 rounded-full bg-white text-xs font-bold text-[#5A5568]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[#302B3A] text-white text-xs font-extrabold"
                >
                  {editingTxId ? 'Simpan Perubahan' : 'Simpan Transaksi'}
                </button>
              </div>
            </form>
          )}

          {state.transactions.length === 0 ? (
            <div className="rounded-2xl bg-[#FAF9F6] border border-[#EDE8F5] p-8 text-center space-y-2">
              <Receipt className="w-8 h-8 text-[#9B95A8] mx-auto" />
              <p className="text-sm font-bold text-[#302B3A]">Belum ada transaksi aktual tercatat</p>
              <p className="text-xs text-[#777384]">
                Catat pemasukan yang benar-benar masuk atau pengeluaran yang sudah dilakukan.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {state.transactions
                .slice()
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((tx) => (
                  <div
                    key={tx.id}
                    className="rounded-2xl bg-[#FAF9F6] border border-[#EDE8F5] px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          tx.type === 'income'
                            ? 'bg-[#E9F8F1] text-[#1C6B4B]'
                            : 'bg-[#FFF0E8] text-[#8B3E22]'
                        }`}
                      >
                        <Wallet className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-[#302B3A] truncate">{tx.name}</p>
                        <p className="text-xs text-[#777384] truncate">
                          {tx.category} · {formatDateID(tx.date, true)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-sm font-extrabold tabular-nums ${
                          tx.type === 'income' ? 'text-[#1C6B4B]' : 'text-[#302B3A]'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'}
                        {formatRupiah(tx.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditTx(tx)}
                        className="p-1.5 rounded-lg bg-white border border-[#E5DFF2] text-[#5A5568]"
                        aria-label={`Edit ${tx.name}`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          askDelete(
                            'Hapus Transaksi Aktual?',
                            `Hapus "${tx.name}" (${formatRupiah(tx.amount)})? Saldo aktual akan disesuaikan otomatis.`,
                            () => onDeleteTransaction(tx)
                          )
                        }
                        className="p-1.5 rounded-lg bg-white border border-[#E5DFF2] text-[#8F2929]"
                        aria-label={`Hapus ${tx.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </section>
      )}

      <ConfirmModal
        open={Boolean(confirmState?.open)}
        title={confirmState?.title ?? ''}
        description={confirmState?.description ?? ''}
        confirmLabel="Ya, Hapus"
        loading={confirmLoading}
        onCancel={() => setConfirmState(null)}
        onConfirm={async () => {
          if (!confirmState) return;
          setConfirmLoading(true);
          try {
            await confirmState.onConfirm();
          } finally {
            setConfirmLoading(false);
            setConfirmState(null);
          }
        }}
      />
    </div>
  );
};
