import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { CheckCircle2, X } from 'lucide-react';
import { AppShell, type AppNavTab } from './components/AppShell';
import { DompetMascot } from './components/DompetMascot';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FinancialRecapModal } from './components/FinancialRecapModal';
import { createDemoSasaState } from './data/demoData';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { InsightPage } from './pages/InsightPage';
import { LandingPage } from './pages/LandingPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { PlanningPage } from './pages/PlanningPage';
import { ProfilePage } from './pages/ProfilePage';
import { RunwayPage } from './pages/RunwayPage';
import { SimulatorPage } from './pages/SimulatorPage';
import { logoutUser } from './services/authService';
import {
  calculateFinancialRecap,
  calculateFinancialSnapshot,
  calculateFundRunway,
} from './services/calculationEngine';
import {
  deleteAllocationDoc,
  deleteIncomeSourceDoc,
  deletePlannedNeedDoc,
  deleteScenarioDoc,
  deleteTransactionWithBalanceAtomic,
  loadUserFinancialState,
  markNeedPaidAtomic,
  revertNeedUnpaidAtomic,
  saveOnboardingAccount,
  saveTransactionWithBalanceAtomic,
  updateAccountDoc,
  upsertAllocationDoc,
  upsertIncomeSourceDoc,
  upsertPlannedNeedDoc,
  upsertScenarioDoc,
} from './services/databaseService';
import { auth, testConnection } from './services/firebase';
import {
  clearDemoState,
  clearOnboardingDraft,
  loadDemoState,
  loadOnboardingDraft,
  saveDemoState,
} from './services/storageService';
import type {
  FinancialScenario,
  FinancialState,
  FinancialTransaction,
  FundAllocation,
  IncomeSource,
  OnboardingDraft,
  PlannedNeed,
  UserAccount,
} from './types/finance';
import { generateId, todayISO } from './utils/formatters';

type RouteView = 'landing' | 'onboarding' | 'login' | 'register' | 'app';

function AppContent() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUid, setFirebaseUid] = useState<string | null>(null);
  const [firebaseEmail, setFirebaseEmail] = useState<string>('');
  const [firebaseDisplayName, setFirebaseDisplayName] = useState<string>('');

  const [view, setView] = useState<RouteView>('landing');
  const [activeTab, setActiveTab] = useState<AppNavTab>('beranda');
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [financialState, setFinancialState] = useState<FinancialState | null>(null);

  const [pendingDraft, setPendingDraft] = useState<OnboardingDraft | null>(() => loadOnboardingDraft());
  const [loadingUserState, setLoadingUserState] = useState(false);
  const [submittingOnboarding, setSubmittingOnboarding] = useState(false);
  const [onboardingError, setOnboardingError] = useState<string | null>(null);
  const [showRecapModal, setShowRecapModal] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' } | null>(null);

  const showToast = (message: string, tone: 'success' | 'error' = 'success') => {
    setToast({ message, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 4500);
  };

  useEffect(() => {
    void testConnection().then((res) => {
      if (!res.online && res.message) {
        showToast(res.message, 'error');
      }
    });

    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setFirebaseUid(null);
        setFirebaseEmail('');
        setFirebaseDisplayName('');
        setAuthReady(true);
        return;
      }

      setFirebaseUid(user.uid);
      setFirebaseEmail(user.email || '');
      setFirebaseDisplayName(user.displayName || 'Mahasiswa');
      setIsDemoMode(false);
      setLoadingUserState(true);
      try {
        const existing = await loadUserFinancialState(user.uid);
        if (existing && existing.account.onboardingCompleted) {
          setFinancialState(existing);
          setView('app');
        } else {
          // User registered from Login -> "Daftar di sini" without completing onboarding yet
          setFinancialState(null);
          setView((curr) => (curr === 'register' || curr === 'login' ? 'onboarding' : curr));
        }
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Gagal memuat data akun dari Firestore.',
          'error'
        );
      } finally {
        setLoadingUserState(false);
        setAuthReady(true);
      }
    });

    return unsub;
  }, []);

  // Persist demo changes cleanly to isolated localStorage key
  const updateState = (updater: (prev: FinancialState) => FinancialState) => {
    setFinancialState((prev) => {
      if (!prev) return prev;
      const next = updater(prev);
      if (isDemoMode) {
        saveDemoState(next);
      }
      return next;
    });
  };

  const snapshot = useMemo(
    () => (financialState ? calculateFinancialSnapshot(financialState) : null),
    [financialState]
  );

  const runway = useMemo(
    () => (financialState && snapshot ? calculateFundRunway(financialState, snapshot) : null),
    [financialState, snapshot]
  );

  const now = new Date();
  const currentRecap = useMemo(
    () =>
      financialState
        ? calculateFinancialRecap(
            financialState.transactions,
            'monthly',
            now.getMonth(),
            now.getFullYear()
          )
        : null,
    [financialState, now]
  );

  // Navigation Handlers from Landing Page
  const handleStartOnboarding = () => {
    setIsDemoMode(false);
    setView('onboarding');
  };

  const handleGoToLogin = () => {
    setIsDemoMode(false);
    setView('login');
  };

  const handleTryDemo = () => {
    const savedDemo = loadDemoState() ?? createDemoSasaState();
    saveDemoState(savedDemo);
    setIsDemoMode(true);
    setFinancialState(savedDemo);
    setActiveTab('beranda');
    setView('app');
    showToast('Mode Demonstrasi Sasa Pratama aktif!');
  };

  const handleResetDemo = () => {
    clearDemoState();
    const fresh = createDemoSasaState();
    saveDemoState(fresh);
    setFinancialState(fresh);
    showToast('Data demonstrasi Sasa Pratama berhasil direset ke kondisi awal.');
  };

  const handleLogout = async () => {
    if (isDemoMode) {
      setIsDemoMode(false);
      setFinancialState(null);
      setActiveTab('beranda');
      setView('landing');
      return;
    }
    await logoutUser();
    setFinancialState(null);
    setActiveTab('beranda');
    setView('landing');
    showToast('Berhasil logout dari akun DompetSadar.');
  };

  // Onboarding Completion Handler
  const handleOnboardingComplete = async (draft: OnboardingDraft) => {
    setOnboardingError(null);
    setPendingDraft(draft);

    // If user already signed up (e.g. came from Login -> Daftar di sini), save directly to Firestore
    if (firebaseUid) {
      setSubmittingOnboarding(true);
      try {
        const createdState = await saveOnboardingAccount(
          firebaseUid,
          firebaseEmail,
          draft.displayName || firebaseDisplayName,
          draft
        );
        clearOnboardingDraft();
        setPendingDraft(null);
        setFinancialState(createdState);
        setActiveTab('beranda');
        setView('app');
        showToast('Akun dan rencana DompetSadar berhasil disimpan!');
      } catch (err) {
        setOnboardingError(
          err instanceof Error ? err.message : 'Gagal menyimpan data onboarding ke Firestore.'
        );
      } finally {
        setSubmittingOnboarding(false);
      }
      return;
    }

    // Otherwise came from "Mulai Sekarang" -> proceed to Create Account page
    setView('register');
  };

  // Auth Success Handler
  const handleAuthSuccess = async (params: {
    uid: string;
    email: string;
    displayName: string;
    mode: 'login' | 'register';
  }) => {
    setFirebaseUid(params.uid);
    setFirebaseEmail(params.email);
    setFirebaseDisplayName(params.displayName);

    if (params.mode === 'register') {
      const draftToUse = pendingDraft ?? loadOnboardingDraft();
      if (draftToUse) {
        const createdState = await saveOnboardingAccount(
          params.uid,
          params.email,
          params.displayName || draftToUse.displayName,
          draftToUse
        );
        clearOnboardingDraft();
        setPendingDraft(null);
        setFinancialState(createdState);
        setActiveTab('beranda');
        setView('app');
        showToast('Akun berhasil dibuat! Selamat datang di DompetSadar 🎉');
      } else {
        // Registered via "Daftar di sini" without onboarding yet -> 4-step onboarding
        setView('onboarding');
      }
      return;
    }

    // Login path: load existing data from Firestore
    setLoadingUserState(true);
    try {
      const existing = await loadUserFinancialState(params.uid);
      if (existing && existing.account.onboardingCompleted) {
        setFinancialState(existing);
        setActiveTab('beranda');
        setView('app');
        showToast(`Selamat datang kembali, ${existing.account.displayName}!`);
      } else {
        setView('onboarding');
      }
    } finally {
      setLoadingUserState(false);
    }
  };

  // Financial Mutations (Sync both State and Firestore unless Demo Mode)
  const handleUpdateAccount = async (updates: Partial<UserAccount>) => {
    if (!financialState) return;
    updateState((prev) => ({
      ...prev,
      account: { ...prev.account, ...updates },
    }));
    if (!isDemoMode && firebaseUid) {
      await updateAccountDoc(firebaseUid, updates);
    }
    showToast('Pengaturan berhasil diperbarui.');
  };

  const handleSaveIncomeSource = async (source: IncomeSource, isNew: boolean) => {
    if (!financialState) return;
    const prevSource = financialState.incomeSources.find((s) => s.id === source.id);
    // If newly added and already marked received, add to actualBalance and record transaction
    let balanceDelta = 0;
    let newIncomeTx: FinancialTransaction | null = null;
    if (isNew && source.isReceived && source.amount > 0) {
      balanceDelta = source.amount;
      newIncomeTx = {
        id: generateId('tx'),
        ownerId: financialState.account.ownerId,
        type: 'income',
        name: source.name,
        category: source.category,
        amount: source.amount,
        date: source.receivedDate || todayISO(),
        linkedNeedId: '',
        linkedSourceId: source.id,
        linkedAllocationId: '',
        notes: 'Pemasukan aktual dari sumber pemasukan baru.',
      };
    } else if (!isNew && prevSource && !prevSource.isReceived && source.isReceived && source.amount > 0) {
      balanceDelta = source.amount;
      newIncomeTx = {
        id: generateId('tx'),
        ownerId: financialState.account.ownerId,
        type: 'income',
        name: source.name,
        category: source.category,
        amount: source.amount,
        date: source.receivedDate || todayISO(),
        linkedNeedId: '',
        linkedSourceId: source.id,
        linkedAllocationId: '',
        notes: 'Pemasukan aktual diterima.',
      };
    }

    const nextBalance = financialState.account.actualBalance + balanceDelta;
    updateState((prev) => ({
      ...prev,
      account: { ...prev.account, actualBalance: nextBalance },
      incomeSources: isNew
        ? [...prev.incomeSources, source]
        : prev.incomeSources.map((s) => (s.id === source.id ? source : s)),
      transactions: newIncomeTx ? [newIncomeTx, ...prev.transactions] : prev.transactions,
    }));

    if (!isDemoMode && firebaseUid) {
      await upsertIncomeSourceDoc(firebaseUid, source, isNew);
      if (newIncomeTx) {
        await saveTransactionWithBalanceAtomic(firebaseUid, newIncomeTx, nextBalance, true);
      }
    }
    showToast(isNew ? 'Sumber pemasukan ditambahkan.' : 'Sumber pemasukan diperbarui.');
  };

  const handleDeleteIncomeSource = async (sourceId: string) => {
    updateState((prev) => ({
      ...prev,
      incomeSources: prev.incomeSources.filter((s) => s.id !== sourceId),
    }));
    if (!isDemoMode && firebaseUid) {
      await deleteIncomeSourceDoc(firebaseUid, sourceId);
    }
    showToast('Sumber pemasukan dihapus.');
  };

  const handleMarkIncomeReceived = async (source: IncomeSource) => {
    await handleSaveIncomeSource(
      { ...source, isReceived: true, receivedDate: todayISO() },
      false
    );
  };

  const handleSavePlannedNeed = async (need: PlannedNeed, isNew: boolean) => {
    updateState((prev) => ({
      ...prev,
      plannedNeeds: isNew
        ? [...prev.plannedNeeds, need]
        : prev.plannedNeeds.map((n) => (n.id === need.id ? need : n)),
    }));
    if (!isDemoMode && firebaseUid) {
      await upsertPlannedNeedDoc(firebaseUid, need, isNew);
    }
    showToast(isNew ? 'Rencana kebutuhan ditambahkan.' : 'Rencana kebutuhan diperbarui.');
  };

  const handleDeletePlannedNeed = async (needId: string) => {
    updateState((prev) => ({
      ...prev,
      plannedNeeds: prev.plannedNeeds.filter((n) => n.id !== needId),
    }));
    if (!isDemoMode && firebaseUid) {
      await deletePlannedNeedDoc(firebaseUid, needId);
    }
    showToast('Rencana kebutuhan dihapus.');
  };

  const handleToggleNeedPayment = async (need: PlannedNeed) => {
    if (!financialState) return;
    if (need.status === 'unpaid') {
      const tx: FinancialTransaction = {
        id: generateId('tx'),
        ownerId: financialState.account.ownerId,
        type: 'expense',
        name: `Bayar: ${need.name}`,
        category: need.category,
        amount: Math.max(1, need.amount),
        date: todayISO(),
        linkedNeedId: need.id,
        linkedSourceId: '',
        linkedAllocationId: need.linkedAllocationId,
        notes: 'Pembayaran kebutuhan dari Academic Cashflow Planner.',
      };
      const nextBalance = financialState.account.actualBalance - need.amount;
      updateState((prev) => ({
        ...prev,
        account: { ...prev.account, actualBalance: nextBalance },
        plannedNeeds: prev.plannedNeeds.map((n) =>
          n.id === need.id ? { ...n, status: 'paid', paidTransactionId: tx.id } : n
        ),
        transactions: [tx, ...prev.transactions],
      }));
      if (!isDemoMode && firebaseUid) {
        await markNeedPaidAtomic(firebaseUid, need, nextBalance, tx);
      }
      showToast(`"${need.name}" ditandai lunas dan dicatat sebagai transaksi aktual.`);
    } else {
      const linkedTxId = need.paidTransactionId;
      const linkedTx = financialState.transactions.find((t) => t.id === linkedTxId);
      const restoreAmount = linkedTx ? linkedTx.amount : need.amount;
      const nextBalance = financialState.account.actualBalance + restoreAmount;
      updateState((prev) => ({
        ...prev,
        account: { ...prev.account, actualBalance: nextBalance },
        plannedNeeds: prev.plannedNeeds.map((n) =>
          n.id === need.id ? { ...n, status: 'unpaid', paidTransactionId: '' } : n
        ),
        transactions: prev.transactions.filter((t) => t.id !== linkedTxId),
      }));
      if (!isDemoMode && firebaseUid) {
        await revertNeedUnpaidAtomic(firebaseUid, need.id, nextBalance, linkedTxId);
      }
      showToast(`Status pembayaran "${need.name}" dikembalikan ke belum dibayar.`);
    }
  };

  const handleSaveAllocation = async (alloc: FundAllocation, isNew: boolean) => {
    updateState((prev) => ({
      ...prev,
      allocations: isNew
        ? [...prev.allocations, alloc]
        : prev.allocations.map((a) => (a.id === alloc.id ? alloc : a)),
    }));
    if (!isDemoMode && firebaseUid) {
      await upsertAllocationDoc(firebaseUid, alloc, isNew);
    }
    showToast('Alokasi dana berhasil diperbarui.');
  };

  const handleDeleteAllocation = async (allocId: string) => {
    updateState((prev) => ({
      ...prev,
      allocations: prev.allocations.filter((a) => a.id !== allocId),
    }));
    if (!isDemoMode && firebaseUid) {
      await deleteAllocationDoc(firebaseUid, allocId);
    }
    showToast('Pos alokasi dihapus.');
  };

  const handleSaveTransaction = async (
    tx: FinancialTransaction,
    isNew: boolean,
    prevTx?: FinancialTransaction
  ) => {
    if (!financialState) return;
    const oldEffect = prevTx ? (prevTx.type === 'income' ? prevTx.amount : -prevTx.amount) : 0;
    const newEffect = tx.type === 'income' ? tx.amount : -tx.amount;
    const nextBalance = financialState.account.actualBalance - oldEffect + newEffect;

    updateState((prev) => ({
      ...prev,
      account: { ...prev.account, actualBalance: nextBalance },
      transactions: isNew
        ? [tx, ...prev.transactions]
        : prev.transactions.map((t) => (t.id === tx.id ? tx : t)),
    }));
    if (!isDemoMode && firebaseUid) {
      await saveTransactionWithBalanceAtomic(firebaseUid, tx, nextBalance, isNew);
    }
    showToast(isNew ? 'Transaksi aktual dicatat.' : 'Transaksi aktual diperbarui.');
  };

  const handleDeleteTransaction = async (tx: FinancialTransaction) => {
    if (!financialState) return;
    const deltaReverse = tx.type === 'income' ? -tx.amount : tx.amount;
    const nextBalance = financialState.account.actualBalance + deltaReverse;

    updateState((prev) => ({
      ...prev,
      account: { ...prev.account, actualBalance: nextBalance },
      transactions: prev.transactions.filter((t) => t.id !== tx.id),
      plannedNeeds: tx.linkedNeedId
        ? prev.plannedNeeds.map((n) =>
            n.id === tx.linkedNeedId ? { ...n, status: 'unpaid', paidTransactionId: '' } : n
          )
        : prev.plannedNeeds,
    }));
    if (!isDemoMode && firebaseUid) {
      await deleteTransactionWithBalanceAtomic(
        firebaseUid,
        tx.id,
        nextBalance,
        tx.linkedNeedId || undefined
      );
    }
    showToast('Transaksi aktual dihapus dan saldo disesuaikan.');
  };

  const handleSaveScenario = async (sc: FinancialScenario, isNew: boolean) => {
    updateState((prev) => ({
      ...prev,
      scenarios: isNew
        ? [sc, ...prev.scenarios]
        : prev.scenarios.map((s) => (s.id === sc.id ? sc : s)),
    }));
    if (!isDemoMode && firebaseUid) {
      await upsertScenarioDoc(firebaseUid, sc, isNew);
    }
    showToast(
      sc.status === 'waiting'
        ? `Simulasi ditahan selama ${sc.waitingPeriodHours} jam (Waiting Period).`
        : 'Simulasi disimpan tanpa mengubah saldo aktual.'
    );
  };

  const handleDeleteScenario = async (scenarioId: string) => {
    updateState((prev) => ({
      ...prev,
      scenarios: prev.scenarios.filter((s) => s.id !== scenarioId),
    }));
    if (!isDemoMode && firebaseUid) {
      await deleteScenarioDoc(firebaseUid, scenarioId);
    }
    showToast('Simulasi dihapus.');
  };

  const handleConfirmScenarioAsActual = async (sc: FinancialScenario) => {
    if (!financialState) return;
    const tx: FinancialTransaction = {
      id: generateId('tx'),
      ownerId: financialState.account.ownerId,
      type: 'expense',
      name: sc.title,
      category: sc.category || 'Lain-lain',
      amount: Math.max(1, sc.amount),
      date: todayISO(),
      linkedNeedId: '',
      linkedSourceId: '',
      linkedAllocationId: '',
      notes: 'Dikonfirmasi dari Simulator Keputusan DompetSadar.',
    };
    const nextBalance = financialState.account.actualBalance - sc.amount;
    const updatedSc: FinancialScenario = {
      ...sc,
      status: 'confirmed',
      convertedTxId: tx.id,
    };

    updateState((prev) => ({
      ...prev,
      account: { ...prev.account, actualBalance: nextBalance },
      transactions: [tx, ...prev.transactions],
      scenarios: prev.scenarios.map((s) => (s.id === sc.id ? updatedSc : s)),
    }));
    if (!isDemoMode && firebaseUid) {
      await saveTransactionWithBalanceAtomic(firebaseUid, tx, nextBalance, true);
      await upsertScenarioDoc(firebaseUid, updatedSc, false);
    }
    showToast(`"${sc.title}" dicatat sebagai transaksi aktual.`);
  };

  if (!authReady || loadingUserState) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex flex-col items-center justify-center p-6 text-center">
        <DompetMascot mood="happy" size={110} showCoins className="animate-dompet-float" />
        <p className="mt-4 font-display text-lg font-bold text-[#302B3A]">
          Menyiapkan DompetSadar...
        </p>
        <p className="text-xs text-[#777384] mt-1">Memeriksa sesi autentikasi dan sinkronisasi data.</p>
      </div>
    );
  }

  return (
    <>
      {toast && (
        <div
          role="status"
          className={`fixed top-4 right-4 z-50 max-w-sm rounded-2xl border px-4 py-3 shadow-lg flex items-center gap-2.5 text-xs sm:text-sm font-extrabold animate-fade-slide-up ${
            toast.tone === 'error'
              ? 'bg-[#FDECEC] border-[#ED9D9D] text-[#8F2929]'
              : 'bg-[#E9F8F1] border-[#A8DCC5] text-[#1C6B4B]'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="p-1 rounded-lg hover:bg-black/5"
            aria-label="Tutup notifikasi"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {view === 'landing' && (
        <LandingPage
          onStartOnboarding={handleStartOnboarding}
          onGoToLogin={handleGoToLogin}
          onTryDemo={handleTryDemo}
        />
      )}

      {view === 'onboarding' && (
        <OnboardingPage
          initialDraft={pendingDraft}
          isAuthenticatedUser={Boolean(firebaseUid)}
          prefilledName={firebaseDisplayName}
          onComplete={handleOnboardingComplete}
          onBackToLanding={() => (firebaseUid ? handleLogout() : setView('landing'))}
          submitting={submittingOnboarding}
          errorMessage={onboardingError}
        />
      )}

      {(view === 'login' || view === 'register') && (
        <AuthPage
          initialMode={view}
          prefilledName={pendingDraft?.displayName || ''}
          hasPendingOnboarding={Boolean(pendingDraft)}
          onAuthSuccess={handleAuthSuccess}
          onSwitchMode={(mode) => setView(mode)}
          onBack={() =>
            view === 'register' && pendingDraft ? setView('onboarding') : setView('landing')
          }
        />
      )}

      {view === 'app' && financialState && snapshot && runway && currentRecap && (
        <>
          <AppShell
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            displayName={financialState.account.displayName}
            isDemoMode={isDemoMode}
            reducedMotion={financialState.account.reducedMotion}
            onResetDemo={handleResetDemo}
            onLogout={handleLogout}
          >
            {activeTab === 'beranda' && (
              <DashboardPage
                state={financialState}
                snapshot={snapshot}
                runway={runway}
                recap={currentRecap}
                onNavigate={setActiveTab}
                onOpenRecap={() => setShowRecapModal(true)}
                onUpdateActualBalance={(val) => handleUpdateAccount({ actualBalance: val })}
              />
            )}

            {activeTab === 'perencanaan' && (
              <PlanningPage
                state={financialState}
                snapshot={snapshot}
                runway={runway}
                onSaveIncomeSource={handleSaveIncomeSource}
                onDeleteIncomeSource={handleDeleteIncomeSource}
                onMarkIncomeReceived={handleMarkIncomeReceived}
                onSavePlannedNeed={handleSavePlannedNeed}
                onDeletePlannedNeed={handleDeletePlannedNeed}
                onToggleNeedPayment={handleToggleNeedPayment}
                onSaveAllocation={handleSaveAllocation}
                onDeleteAllocation={handleDeleteAllocation}
                onSaveTransaction={handleSaveTransaction}
                onDeleteTransaction={handleDeleteTransaction}
                onOpenRecap={() => setShowRecapModal(true)}
              />
            )}

            {activeTab === 'runway' && (
              <RunwayPage
                state={financialState}
                snapshot={snapshot}
                runway={runway}
                onUpdateRunwaySettings={async (nextIncomeDate, dailyBurnFallback) => {
                  await handleUpdateAccount({ nextIncomeDate, dailyBurnFallback });
                }}
              />
            )}

            {activeTab === 'simulasi' && (
              <SimulatorPage
                state={financialState}
                snapshot={snapshot}
                runway={runway}
                onSaveScenario={handleSaveScenario}
                onDeleteScenario={handleDeleteScenario}
                onConfirmAsActualTransaction={handleConfirmScenarioAsActual}
              />
            )}

            {activeTab === 'insight' && (
              <InsightPage
                state={financialState}
                snapshot={snapshot}
                runway={runway}
                isDemoMode={isDemoMode}
              />
            )}

            {activeTab === 'profil' && (
              <ProfilePage
                state={financialState}
                isDemoMode={isDemoMode}
                onUpdateAccount={handleUpdateAccount}
                onResetDemo={handleResetDemo}
                onLogout={handleLogout}
              />
            )}
          </AppShell>

          <FinancialRecapModal
            open={showRecapModal}
            onClose={() => setShowRecapModal(false)}
            transactions={financialState.transactions}
            displayName={financialState.account.displayName}
            onGoToPlanning={() => setActiveTab('perencanaan')}
          />
        </>
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
