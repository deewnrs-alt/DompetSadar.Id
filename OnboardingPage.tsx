import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Edit3 } from 'lucide-react';
import { DompetMascot } from '../components/DompetMascot';
import type {
  IncomeCategory,
  IncomeFrequency,
  OnboardingDraft,
  StudentCycleType,
} from '../types/finance';
import { addDaysISO, formatDateID, formatRupiah, sanitizeRupiahInput, todayISO } from '../utils/formatters';
import { saveOnboardingDraft } from '../services/storageService';

interface OnboardingPageProps {
  initialDraft?: OnboardingDraft | null;
  isAuthenticatedUser?: boolean;
  prefilledName?: string;
  onComplete: (draft: OnboardingDraft) => Promise<void> | void;
  onBackToLanding: () => void;
  submitting?: boolean;
  errorMessage?: string | null;
}

const CYCLE_OPTIONS: StudentCycleType[] = [
  'Mahasiswa dengan uang saku bulanan',
  'Mahasiswa penerima beasiswa',
  'Mahasiswa magang',
  'Mahasiswa freelance',
  'Kombinasi beberapa sumber pemasukan',
  'Lainnya',
];

const INCOME_CATEGORIES: IncomeCategory[] = [
  'Uang saku',
  'Beasiswa',
  'Freelance',
  'Magang',
  'Lainnya',
];

const FREQUENCIES: IncomeFrequency[] = [
  'Mingguan',
  'Bulanan',
  'Setiap beberapa bulan',
  'Tidak tetap',
  'Sekali saja',
];

export const OnboardingPage: React.FC<OnboardingPageProps> = ({
  initialDraft,
  isAuthenticatedUser = false,
  prefilledName = '',
  onComplete,
  onBackToLanding,
  submitting = false,
  errorMessage = null,
}) => {
  const today = todayISO();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [stepError, setStepError] = useState<string | null>(null);

  const [draft, setDraft] = useState<OnboardingDraft>(() => {
    if (initialDraft) return initialDraft;
    return {
      displayName: prefilledName || '',
      studentStatus: 'Mahasiswa Aktif S1',
      cycleType: 'Mahasiswa dengan uang saku bulanan',
      primarySourceName: 'Uang Saku Bulanan',
      primarySourceCategory: 'Uang saku',
      primaryIncomeAmount: 1_500_000,
      actualBalance: 1_500_000,
      receivedDate: today,
      frequency: 'Bulanan',
      nextIncomeDate: addDaysISO(today, 30),
      routineNeedEstimate: 500_000,
      academicNeedEstimate: 150_000,
      obligationEstimate: 200_000,
      transportEstimate: 150_000,
      savingsTarget: 200_000,
      emergencyFundTarget: 150_000,
    };
  });

  const updateDraft = <K extends keyof OnboardingDraft>(key: K, value: OnboardingDraft[K]) => {
    setDraft((prev) => {
      const next = { ...prev, [key]: value };
      saveOnboardingDraft(next);
      return next;
    });
  };

  const handleNext = () => {
    setStepError(null);
    if (step === 1) {
      if (!draft.displayName.trim()) {
        setStepError('Masukkan nama panggilanmu terlebih dahulu.');
        return;
      }
      if (!draft.studentStatus.trim()) {
        setStepError('Isi status mahasiswamu (misalnya S1 Semester 4).');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (!draft.primarySourceName.trim()) {
        setStepError('Masukkan nama sumber pemasukan utamamu.');
        return;
      }
      if (draft.primaryIncomeAmount < 0 || draft.actualBalance < 0) {
        setStepError('Nominal pemasukan dan saldo tidak boleh negatif.');
        return;
      }
      if (!draft.nextIncomeDate) {
        setStepError('Pilih perkiraan tanggal pemasukan berikutnya.');
        return;
      }
      setStep(3);
    } else if (step === 3) {
      setStep(4);
    }
  };

  const totalNeedsPreview =
    draft.routineNeedEstimate +
    draft.academicNeedEstimate +
    draft.obligationEstimate +
    draft.transportEstimate;

  return (
    <div className="min-h-screen bg-[#FAF9F6] py-8 px-4 sm:px-6 flex flex-col items-center justify-center">
      <div className="w-full max-w-2xl">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-6">
          <button
            type="button"
            onClick={onBackToLanding}
            className="inline-flex items-center gap-2 text-sm font-bold text-[#5A5568] hover:text-[#302B3A] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali</span>
          </button>

          <div className="flex items-center gap-2">
            <DompetMascot mood={step === 4 ? 'celebrate' : 'happy'} size={42} showCoins={false} />
            <span className="font-display font-bold text-lg text-[#302B3A]">DompetSadar</span>
          </div>
        </div>

        {/* Step Progress Indicator */}
        <div className="mb-6 bg-white rounded-3xl border border-[#E5DFF2] p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold text-[#777384] mb-2">
            <span>Langkah {step} dari 4</span>
            <span>{Math.round((step / 4) * 100)}%</span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[1, 2, 3, 4].map((num) => (
              <div
                key={num}
                className={`h-2.5 rounded-full transition-colors duration-300 ${
                  num <= step ? 'bg-[#B9A2E8]' : 'bg-[#EDE8F5]'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Card Container */}
        <div className="bg-white rounded-[2rem] border border-[#E5DFF2] p-6 sm:p-8 shadow-sm animate-fade-slide-up">
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#302B3A]">
                  Kenalan dulu yuk! 👋
                </h1>
                <p className="mt-1 text-sm text-[#777384]">
                  Informasi ini membantu DompetSadar menyesuaikan perencanaan dengan ritme kuliahmu.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-[#302B3A] mb-1.5">
                    Nama panggilan
                  </label>
                  <input
                    type="text"
                    value={draft.displayName}
                    onChange={(e) => updateDraft('displayName', e.target.value)}
                    placeholder="Contoh: Bima, Nadya, Sasa"
                    maxLength={80}
                    className="w-full px-4 py-3 rounded-2xl bg-[#FAF9F6] border border-[#DCD5EA] focus:outline-none focus:border-[#B9A2E8] text-sm font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#302B3A] mb-1.5">
                    Status mahasiswa
                  </label>
                  <input
                    type="text"
                    value={draft.studentStatus}
                    onChange={(e) => updateDraft('studentStatus', e.target.value)}
                    placeholder="Contoh: Mahasiswa S1 Semester 4 / D3 / Pascasarjana"
                    maxLength={80}
                    className="w-full px-4 py-3 rounded-2xl bg-[#FAF9F6] border border-[#DCD5EA] focus:outline-none focus:border-[#B9A2E8] text-sm font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#302B3A] mb-2">
                    Tipe siklus keuanganmu
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {CYCLE_OPTIONS.map((option) => {
                      const active = draft.cycleType === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => updateDraft('cycleType', option)}
                          className={`text-left px-4 py-3 rounded-2xl border text-sm font-bold transition-all ${
                            active
                              ? 'bg-[#F4EEFC] border-[#B9A2E8] text-[#302B3A] shadow-xs'
                              : 'bg-[#FAF9F6] border-[#E5DFF2] text-[#5A5568] hover:bg-[#F7F4FC]'
                          }`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#302B3A]">
                  Dari mana sumber danamu? 💰
                </h1>
                <p className="mt-1 text-sm text-[#777384]">
                  Kamu bisa menambah lebih dari satu sumber pemasukan setelah selesai nanti.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-bold text-[#302B3A] mb-1.5">
                    Nama sumber pemasukan utama
                  </label>
                  <input
                    type="text"
                    value={draft.primarySourceName}
                    onChange={(e) => updateDraft('primarySourceName', e.target.value)}
                    placeholder="Contoh: Uang Saku Bulanan / Beasiswa KIP"
                    maxLength={100}
                    className="w-full px-4 py-3 rounded-2xl bg-[#FAF9F6] border border-[#DCD5EA] focus:outline-none focus:border-[#9BCBF3] text-sm font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#302B3A] mb-1.5">
                    Kategori pemasukan
                  </label>
                  <select
                    value={draft.primarySourceCategory}
                    onChange={(e) =>
                      updateDraft('primarySourceCategory', e.target.value as IncomeCategory)
                    }
                    className="w-full px-4 py-3 rounded-2xl bg-[#FAF9F6] border border-[#DCD5EA] focus:outline-none focus:border-[#9BCBF3] text-sm font-semibold"
                  >
                    {INCOME_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#302B3A] mb-1.5">
                    Periode penerimaan
                  </label>
                  <select
                    value={draft.frequency}
                    onChange={(e) => updateDraft('frequency', e.target.value as IncomeFrequency)}
                    className="w-full px-4 py-3 rounded-2xl bg-[#FAF9F6] border border-[#DCD5EA] focus:outline-none focus:border-[#9BCBF3] text-sm font-semibold"
                  >
                    {FREQUENCIES.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#302B3A] mb-1.5">
                    Jumlah pemasukan (Rp)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={draft.primaryIncomeAmount ? draft.primaryIncomeAmount.toLocaleString('id-ID') : ''}
                    onChange={(e) =>
                      updateDraft('primaryIncomeAmount', sanitizeRupiahInput(e.target.value))
                    }
                    placeholder="1.500.000"
                    className="w-full px-4 py-3 rounded-2xl bg-[#FAF9F6] border border-[#DCD5EA] focus:outline-none focus:border-[#9BCBF3] text-sm font-bold tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#302B3A] mb-1.5">
                    Saldo / dana tersedia saat ini (Rp)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={draft.actualBalance ? draft.actualBalance.toLocaleString('id-ID') : ''}
                    onChange={(e) => updateDraft('actualBalance', sanitizeRupiahInput(e.target.value))}
                    placeholder="1.500.000"
                    className="w-full px-4 py-3 rounded-2xl bg-[#FAF9F6] border border-[#DCD5EA] focus:outline-none focus:border-[#9BCBF3] text-sm font-bold tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#302B3A] mb-1.5">
                    Tanggal penerimaan terakhir
                  </label>
                  <input
                    type="date"
                    value={draft.receivedDate}
                    onChange={(e) => updateDraft('receivedDate', e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl bg-[#FAF9F6] border border-[#DCD5EA] focus:outline-none focus:border-[#9BCBF3] text-sm font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#302B3A] mb-1.5">
                    Perkiraan pemasukan berikutnya
                  </label>
                  <input
                    type="date"
                    value={draft.nextIncomeDate}
                    onChange={(e) => updateDraft('nextIncomeDate', e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl bg-[#FAF9F6] border border-[#DCD5EA] focus:outline-none focus:border-[#9BCBF3] text-sm font-semibold"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#302B3A]">
                  Rencana kebutuhan siklus ini 📚
                </h1>
                <p className="mt-1 text-sm text-[#777384]">
                  Isi estimasi kebutuhanmu. Tabungan dan Dana Darurat dipisahkan agar tujuanmu tetap aman.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-[#302B3A] mb-1.5">
                    Kebutuhan rutin (makan &amp; harian)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={draft.routineNeedEstimate ? draft.routineNeedEstimate.toLocaleString('id-ID') : ''}
                    onChange={(e) =>
                      updateDraft('routineNeedEstimate', sanitizeRupiahInput(e.target.value))
                    }
                    placeholder="500.000"
                    className="w-full px-4 py-3 rounded-2xl bg-[#FAF9F6] border border-[#DCD5EA] focus:outline-none focus:border-[#A8DCC5] text-sm font-bold tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#302B3A] mb-1.5">
                    Kebutuhan akademik (buku, tugas)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={draft.academicNeedEstimate ? draft.academicNeedEstimate.toLocaleString('id-ID') : ''}
                    onChange={(e) =>
                      updateDraft('academicNeedEstimate', sanitizeRupiahInput(e.target.value))
                    }
                    placeholder="150.000"
                    className="w-full px-4 py-3 rounded-2xl bg-[#FAF9F6] border border-[#DCD5EA] focus:outline-none focus:border-[#A8DCC5] text-sm font-bold tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#302B3A] mb-1.5">
                    Kewajiban wajib (UKT, kos, tagihan)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={draft.obligationEstimate ? draft.obligationEstimate.toLocaleString('id-ID') : ''}
                    onChange={(e) =>
                      updateDraft('obligationEstimate', sanitizeRupiahInput(e.target.value))
                    }
                    placeholder="200.000"
                    className="w-full px-4 py-3 rounded-2xl bg-[#FAF9F6] border border-[#DCD5EA] focus:outline-none focus:border-[#A8DCC5] text-sm font-bold tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-[#302B3A] mb-1.5">
                    Transportasi
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={draft.transportEstimate ? draft.transportEstimate.toLocaleString('id-ID') : ''}
                    onChange={(e) =>
                      updateDraft('transportEstimate', sanitizeRupiahInput(e.target.value))
                    }
                    placeholder="150.000"
                    className="w-full px-4 py-3 rounded-2xl bg-[#FAF9F6] border border-[#DCD5EA] focus:outline-none focus:border-[#A8DCC5] text-sm font-bold tabular-nums"
                  />
                </div>

                <div className="p-4 rounded-2xl bg-[#E9F8F1] border border-[#C7EBDA]">
                  <label className="block text-sm font-bold text-[#1C6B4B] mb-1.5">
                    Target Tabungan (Tujuan Khusus)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={draft.savingsTarget ? draft.savingsTarget.toLocaleString('id-ID') : ''}
                    onChange={(e) => updateDraft('savingsTarget', sanitizeRupiahInput(e.target.value))}
                    placeholder="200.000"
                    className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#B2E2CB] focus:outline-none text-sm font-bold tabular-nums"
                  />
                  <p className="mt-1 text-xs text-[#1C6B4B]/80">
                    Untuk tujuan spesifik seperti laptop, seminar, atau rencana masa depan.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#FFF0E8] border border-[#F7D7C7]">
                  <label className="block text-sm font-bold text-[#8B3E22] mb-1.5">
                    Target Dana Darurat (Terpisah)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={draft.emergencyFundTarget ? draft.emergencyFundTarget.toLocaleString('id-ID') : ''}
                    onChange={(e) =>
                      updateDraft('emergencyFundTarget', sanitizeRupiahInput(e.target.value))
                    }
                    placeholder="150.000"
                    className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#F2C3AC] focus:outline-none text-sm font-bold tabular-nums"
                  />
                  <p className="mt-1 text-xs text-[#8B3E22]/80">
                    Cadangan mendesak seperti kesehatan atau perbaikan mendadak.
                  </p>
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row items-center gap-4 bg-[#E9F8F1] border border-[#C7EBDA] rounded-3xl p-5">
                <DompetMascot mood="celebrate" size={88} showCoins />
                <div>
                  <h1 className="font-display text-xl sm:text-2xl font-bold text-[#1C6B4B]">
                    Yeay! Dompetmu siap direncanakan. Yuk, mulai kelola keuangan dengan lebih sadar! 🎉
                  </h1>
                  <p className="mt-1 text-sm text-[#302B3A]/80">
                    Periksa kembali ringkasan di bawah ini. Kamu masih bisa kembali mengedit sebelum
                    melanjutkan.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="rounded-2xl bg-[#FAF9F6] border border-[#E5DFF2] p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#777384]">Profil Mahasiswa</span>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#5C4591] hover:underline"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </button>
                  </div>
                  <p className="font-extrabold text-[#302B3A]">{draft.displayName}</p>
                  <p className="text-[#5A5568]">{draft.studentStatus}</p>
                  <p className="text-xs text-[#777384]">{draft.cycleType}</p>
                </div>

                <div className="rounded-2xl bg-[#EBF5FE] border border-[#CFE5FA] p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#1E5C8A]">Pemasukan &amp; Saldo</span>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#1E5C8A] hover:underline"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </button>
                  </div>
                  <p className="font-extrabold text-[#302B3A] tabular-nums">
                    Saldo Aktual: {formatRupiah(draft.actualBalance)}
                  </p>
                  <p className="text-[#302B3A]/85 tabular-nums">
                    {draft.primarySourceName} ({formatRupiah(draft.primaryIncomeAmount)} ·{' '}
                    {draft.frequency})
                  </p>
                  <p className="text-xs text-[#1E5C8A]">
                    Pemasukan berikutnya: {formatDateID(draft.nextIncomeDate, true)}
                  </p>
                </div>

                <div className="sm:col-span-2 rounded-2xl bg-[#FEF8E2] border border-[#F5E4AE] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#7A5B0C]">
                      Kebutuhan, Kewajiban &amp; Dana Cadangan
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#7A5B0C] hover:underline"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Edit
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 tabular-nums">
                    <div>
                      <p className="text-xs text-[#777384]">Kebutuhan Rutin</p>
                      <p className="font-bold">{formatRupiah(draft.routineNeedEstimate)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#777384]">Akademik</p>
                      <p className="font-bold">{formatRupiah(draft.academicNeedEstimate)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#777384]">Kewajiban Wajib</p>
                      <p className="font-bold">{formatRupiah(draft.obligationEstimate)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#777384]">Transportasi</p>
                      <p className="font-bold">{formatRupiah(draft.transportEstimate)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#1C6B4B]">Target Tabungan</p>
                      <p className="font-bold text-[#1C6B4B]">{formatRupiah(draft.savingsTarget)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[#8B3E22]">Target Dana Darurat</p>
                      <p className="font-bold text-[#8B3E22]">
                        {formatRupiah(draft.emergencyFundTarget)}
                      </p>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-[#F2DEA0] flex items-center justify-between text-xs font-bold text-[#7A5B0C] tabular-nums">
                    <span>Total Rencana Kebutuhan &amp; Kewajiban</span>
                    <span>{formatRupiah(totalNeedsPreview)}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {(stepError || errorMessage) && (
            <div className="mt-5 rounded-2xl bg-[#FDECEC] border border-[#ED9D9D] px-4 py-3 text-sm font-bold text-[#8F2929]">
              {stepError || errorMessage}
            </div>
          )}

          {/* Footer Buttons */}
          <div className="mt-8 flex items-center justify-between gap-3">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => {
                  setStepError(null);
                  setStep((s) => (s - 1) as 1 | 2 | 3 | 4);
                }}
                disabled={submitting}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#FAF9F6] border border-[#DCD5EA] hover:bg-[#F4EEFC] text-sm font-bold text-[#302B3A] transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Sebelumnya</span>
              </button>
            ) : (
              <div />
            )}

            {step < 4 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#B9A2E8] hover:bg-[#A68CE0] text-sm font-extrabold text-[#302B3A] transition-colors shadow-sm"
              >
                <span>Lanjut</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onComplete(draft)}
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#A8DCC5] hover:bg-[#91D2B5] text-sm font-extrabold text-[#1C6B4B] transition-colors shadow-sm disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'Menyimpan...'
                    : isAuthenticatedUser
                    ? 'Simpan & Masuk Dashboard'
                    : 'Lanjut Buat Akun DompetSadar'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
