import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  HelpCircle,
  LogOut,
  RotateCcw,
  Save,
  Settings2,
} from 'lucide-react';
import { FeatureSpotIllustration } from '../components/PageIllustrations';
import type { FinancialState, StudentCycleType, UserAccount } from '../types/finance';
import { formatRupiah, sanitizeRupiahInput } from '../utils/formatters';

interface ProfilePageProps {
  state: FinancialState;
  isDemoMode: boolean;
  onUpdateAccount: (updates: Partial<UserAccount>) => Promise<void>;
  onResetDemo: () => void;
  onLogout: () => void;
}

const CYCLE_OPTIONS: StudentCycleType[] = [
  'Mahasiswa dengan uang saku bulanan',
  'Mahasiswa penerima beasiswa',
  'Mahasiswa magang',
  'Mahasiswa freelance',
  'Kombinasi beberapa sumber pemasukan',
  'Lainnya',
];

const FAQ_ITEMS = [
  {
    q: 'Apa bedanya Safe-to-Spend dengan Saldo Aktual?',
    a: 'Saldo Aktual adalah seluruh uang yang ada di rekening atau dompetmu sekarang. Safe-to-Spend adalah sisa dana yang benar-benar aman dibelanjakan setelah dikurangi kewajiban belum dibayar, tabungan, dan dana darurat.',
  },
  {
    q: 'Mengapa Tabungan dan Dana Darurat dipisahkan?',
    a: 'Tabungan digunakan untuk tujuan terencana seperti membeli laptop atau ikut seminar, sedangkan Dana Darurat disiapkan khusus untuk kondisi tak terduga seperti sakit atau perbaikan mendadak.',
  },
  {
    q: 'Apakah simulasi pembelian langsung memotong saldo?',
    a: 'Tidak. Simulasi hanya menghitung proyeksi dampak. Saldo aktual baru berubah jika kamu mengonfirmasi tombol "Catat sebagai Transaksi Aktual".',
  },
];

export const ProfilePage: React.FC<ProfilePageProps> = ({
  state,
  isDemoMode,
  onUpdateAccount,
  onResetDemo,
  onLogout,
}) => {
  const [displayName, setDisplayName] = useState(state.account.displayName);
  const [studentStatus, setStudentStatus] = useState(state.account.studentStatus);
  const [cycleType, setCycleType] = useState(state.account.cycleType);
  const [periodLabel, setPeriodLabel] = useState(state.account.financialPeriodLabel);
  const [savingsTarget, setSavingsTarget] = useState(state.account.savingsGoalTarget);
  const [emergencyTarget, setEmergencyTarget] = useState(state.account.emergencyFundTarget);
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    state.account.notificationsEnabled
  );
  const [reducedMotion, setReducedMotion] = useState(state.account.reducedMotion);
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedOk(false);
    try {
      await onUpdateAccount({
        displayName: displayName.trim() || state.account.displayName,
        studentStatus: studentStatus.trim(),
        cycleType,
        financialPeriodLabel: periodLabel.trim() || 'Siklus Berjalan',
        savingsGoalTarget: savingsTarget,
        emergencyFundTarget: emergencyTarget,
        notificationsEnabled,
        reducedMotion,
      });
      setSavedOk(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-slide-up">
      {/* Header */}
      <section className="rounded-[2rem] bg-gradient-to-r from-[#FFF7E8] via-[#F4EEFC] to-[#EBF5FE] border border-[#E5DFF2] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <FeatureSpotIllustration variant="profile" size={72} />
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#302B3A]">
              {state.account.displayName}
            </h1>
            <p className="text-sm font-bold text-[#5C4591]">{state.account.email}</p>
            <p className="text-xs text-[#777384] mt-0.5">
              {state.account.studentStatus} · {state.account.cycleType} · Mata Uang Rupiah (IDR)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {isDemoMode && (
            <button
              type="button"
              onClick={onResetDemo}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#FEF8E2] border border-[#E8D28C] text-xs font-extrabold text-[#7A5B0C]"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Data Demo</span>
            </button>
          )}
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#FDECEC] border border-[#ED9D9D] text-xs font-extrabold text-[#8F2929]"
          >
            <LogOut className="w-4 h-4" />
            <span>{isDemoMode ? 'Keluar Demo' : 'Logout'}</span>
          </button>
        </div>
      </section>

      {/* Edit Profile & Financial Preferences */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-7 rounded-3xl bg-white border border-[#E5DFF2] p-6 space-y-4"
        >
          <div className="flex items-center gap-2">
            <Settings2 className="w-5 h-5 text-[#5C4591]" />
            <h2 className="font-display text-xl font-bold text-[#302B3A]">
              Edit Profil &amp; Pengaturan Keuangan
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#5A5568] mb-1">Nama Panggilan</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={80}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD5EA] text-sm font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5A5568] mb-1">Status Mahasiswa</label>
              <input
                type="text"
                value={studentStatus}
                onChange={(e) => setStudentStatus(e.target.value)}
                maxLength={80}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD5EA] text-sm font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5A5568] mb-1">
                Tipe Siklus Pemasukan
              </label>
              <select
                value={cycleType}
                onChange={(e) => setCycleType(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD5EA] text-sm font-semibold"
              >
                {CYCLE_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5A5568] mb-1">
                Label Periode Keuangan
              </label>
              <input
                type="text"
                value={periodLabel}
                onChange={(e) => setPeriodLabel(e.target.value)}
                maxLength={80}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] border border-[#DCD5EA] text-sm font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1C6B4B] mb-1">
                Target Tabungan (Rp)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={savingsTarget ? savingsTarget.toLocaleString('id-ID') : ''}
                onChange={(e) => setSavingsTarget(sanitizeRupiahInput(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#E9F8F1]/60 border border-[#C7EBDA] text-sm font-bold tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#8B3E22] mb-1">
                Target Dana Darurat (Rp)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={emergencyTarget ? emergencyTarget.toLocaleString('id-ID') : ''}
                onChange={(e) => setEmergencyTarget(sanitizeRupiahInput(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFF0E8]/60 border border-[#F7D7C7] text-sm font-bold tabular-nums"
              />
            </div>
          </div>

          <div className="pt-2 space-y-2.5">
            <label className="flex items-center justify-between gap-3 rounded-2xl bg-[#FAF9F6] border border-[#EDE8F5] px-4 py-3 text-sm font-bold">
              <span>Aktifkan pengingat &amp; peringatan arus kas</span>
              <input
                type="checkbox"
                checked={notificationsEnabled}
                onChange={(e) => setNotificationsEnabled(e.target.checked)}
              />
            </label>
            <label className="flex items-center justify-between gap-3 rounded-2xl bg-[#FAF9F6] border border-[#EDE8F5] px-4 py-3 text-sm font-bold">
              <span>Kurangi animasi tampilan (Reduced Motion)</span>
              <input
                type="checkbox"
                checked={reducedMotion}
                onChange={(e) => setReducedMotion(e.target.checked)}
              />
            </label>
          </div>

          <div className="pt-2 flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#B9A2E8] hover:bg-[#A68CE0] text-sm font-extrabold text-[#302B3A] transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
            </button>
            {savedOk && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1C6B4B]">
                <CheckCircle2 className="w-4 h-4" /> Perubahan tersimpan
              </span>
            )}
          </div>
        </form>

        {/* Right column: Income Summary + FAQ + About */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-3xl bg-white border border-[#E5DFF2] p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#302B3A]">
              Ringkasan Sumber Pemasukan
            </h2>
            {state.incomeSources.length === 0 ? (
              <p className="text-xs text-[#777384]">Belum ada sumber pemasukan tercatat.</p>
            ) : (
              <div className="space-y-2">
                {state.incomeSources.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-2xl bg-[#FAF9F6] border border-[#EDE8F5] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-extrabold text-[#302B3A] truncate">{s.name}</p>
                      <p className="text-[#777384]">
                        {s.category} · {s.frequency}
                      </p>
                    </div>
                    <span className="font-extrabold text-[#302B3A] tabular-nums shrink-0">
                      {formatRupiah(s.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bantuan & FAQ */}
          <div className="rounded-3xl bg-white border border-[#E5DFF2] p-6 space-y-3">
            <div className="flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-[#1E5C8A]" />
              <h2 className="font-display text-lg font-bold text-[#302B3A]">Bantuan &amp; FAQ</h2>
            </div>

            <div className="space-y-2">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={idx} className="rounded-2xl bg-[#FAF9F6] border border-[#EDE8F5]">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full px-4 py-3 text-left flex items-center justify-between gap-2 text-xs font-extrabold text-[#302B3A]"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="px-4 pb-3 text-xs text-[#5A5568] leading-relaxed">{item.a}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-3xl bg-[#F4EEFC] border border-[#D8C8F4] p-5 space-y-1.5">
            <h3 className="font-display text-base font-bold text-[#302B3A]">Tentang DompetSadar</h3>
            <p className="text-xs text-[#5A5568] leading-relaxed">
              DompetSadar adalah asisten perencanaan dan pengambilan keputusan keuangan berbasis
              siklus pemasukan mahasiswa. Seluruh perhitungan dijalankan secara transparan oleh mesin
              kalkulasi internal.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
