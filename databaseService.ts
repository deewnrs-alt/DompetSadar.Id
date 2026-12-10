import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type {
  FinancialScenario,
  FinancialState,
  FinancialTransaction,
  FundAllocation,
  IncomeSource,
  OnboardingDraft,
  PlannedNeed,
  UserAccount,
} from '../types/finance';
import { addDaysISO, generateId, todayISO } from '../utils/formatters';
import { db, handleFirestoreError, OperationType } from './firebase';

function clampString(val: string | undefined, maxLen: number): string {
  return (val ?? '').trim().slice(0, maxLen);
}

function clampNumber(val: number | undefined, min: number, max: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function buildInitialStateFromOnboarding(
  uid: string,
  email: string,
  displayName: string,
  draft: OnboardingDraft
): Omit<FinancialState, 'transactions' | 'scenarios'> {
  const today = todayISO();
  const safeName = clampString(displayName || draft.displayName || 'Mahasiswa', 80) || 'Mahasiswa';
  const nextDate = draft.nextIncomeDate || addDaysISO(today, 30);

  const account: UserAccount = {
    ownerId: uid,
    displayName: safeName,
    email: clampString(email, 160),
    studentStatus: clampString(draft.studentStatus || 'Mahasiswa Aktif S1', 80),
    cycleType: clampString(draft.cycleType || 'Mahasiswa dengan uang saku bulanan', 60),
    financialPeriodLabel: 'Siklus Berjalan',
    onboardingCompleted: true,
    actualBalance: clampNumber(draft.actualBalance, -1_000_000_000, 100_000_000_000),
    nextIncomeDate: clampString(nextDate, 32),
    currency: 'IDR',
    emergencyFundTarget: clampNumber(draft.emergencyFundTarget, 0, 100_000_000_000),
    savingsGoalTarget: clampNumber(draft.savingsTarget, 0, 100_000_000_000),
    dailyBurnFallback:
      draft.routineNeedEstimate > 0 ? Math.max(15000, Math.round(draft.routineNeedEstimate / 30)) : 35000,
    notificationsEnabled: true,
    reducedMotion: false,
    cashflowAlertThresholdDays: 5,
  };

  const incomeSources: IncomeSource[] = [];
  if (draft.primarySourceName.trim() || draft.primaryIncomeAmount > 0) {
    incomeSources.push({
      id: generateId('inc'),
      ownerId: uid,
      name: clampString(draft.primarySourceName || 'Pemasukan Utama', 100),
      category: draft.primarySourceCategory,
      amount: clampNumber(draft.primaryIncomeAmount, 0, 100_000_000_000),
      receivedDate: clampString(draft.receivedDate || today, 32),
      frequency: draft.frequency,
      nextExpectedDate: clampString(nextDate, 32),
      isReceived: true,
      notes: 'Sumber pemasukan utama dari onboarding.',
    });
  }

  const plannedNeeds: PlannedNeed[] = [];
  if (draft.routineNeedEstimate > 0) {
    plannedNeeds.push({
      id: generateId('need'),
      ownerId: uid,
      name: 'Kebutuhan Rutin & Makan',
      category: 'Kebutuhan rutin',
      amount: clampNumber(draft.routineNeedEstimate, 0, 100_000_000_000),
      dueDate: addDaysISO(today, 14),
      status: 'unpaid',
      isObligation: false,
      linkedAllocationId: '',
      paidTransactionId: '',
      notes: 'Estimasi kebutuhan rutin siklus ini.',
    });
  }
  if (draft.academicNeedEstimate > 0) {
    plannedNeeds.push({
      id: generateId('need'),
      ownerId: uid,
      name: 'Kebutuhan Akademik & Kuliah',
      category: 'Buku dan perlengkapan kuliah',
      amount: clampNumber(draft.academicNeedEstimate, 0, 100_000_000_000),
      dueDate: addDaysISO(today, 10),
      status: 'unpaid',
      isObligation: true,
      linkedAllocationId: '',
      paidTransactionId: '',
      notes: 'Rencana kebutuhan akademik dari onboarding.',
    });
  }
  if (draft.obligationEstimate > 0) {
    plannedNeeds.push({
      id: generateId('need'),
      ownerId: uid,
      name: 'Kewajiban Wajib / Tagihan Kuliah',
      category: 'UKT',
      amount: clampNumber(draft.obligationEstimate, 0, 100_000_000_000),
      dueDate: addDaysISO(today, 7),
      status: 'unpaid',
      isObligation: true,
      linkedAllocationId: '',
      paidTransactionId: '',
      notes: 'Kewajiban yang harus diprioritaskan.',
    });
  }
  if (draft.transportEstimate > 0) {
    plannedNeeds.push({
      id: generateId('need'),
      ownerId: uid,
      name: 'Transportasi & Mobilitas',
      category: 'Transportasi',
      amount: clampNumber(draft.transportEstimate, 0, 100_000_000_000),
      dueDate: addDaysISO(today, 15),
      status: 'unpaid',
      isObligation: false,
      linkedAllocationId: '',
      paidTransactionId: '',
      notes: 'Estimasi transportasi siklus ini.',
    });
  }

  const baseBalance = Math.max(1, draft.actualBalance);
  const allocations: FundAllocation[] = [
    {
      id: generateId('alloc'),
      ownerId: uid,
      name: 'Kebutuhan Pokok',
      type: 'needs',
      allocatedAmount: 0,
      targetAmount: clampNumber(draft.routineNeedEstimate, 0, 100_000_000_000),
      percentage: Math.min(100, Math.round((draft.routineNeedEstimate / baseBalance) * 100)),
      goalName: 'Makan & kebutuhan harian',
      isProtected: false,
      color: '#9BCBF3',
    },
    {
      id: generateId('alloc'),
      ownerId: uid,
      name: 'Pendidikan',
      type: 'education',
      allocatedAmount: 0,
      targetAmount: clampNumber(draft.academicNeedEstimate + draft.obligationEstimate, 0, 100_000_000_000),
      percentage: Math.min(
        100,
        Math.round(((draft.academicNeedEstimate + draft.obligationEstimate) / baseBalance) * 100)
      ),
      goalName: 'UKT, praktikum & perlengkapan kuliah',
      isProtected: false,
      color: '#B9A2E8',
    },
    {
      id: generateId('alloc'),
      ownerId: uid,
      name: 'Transportasi',
      type: 'transport',
      allocatedAmount: 0,
      targetAmount: clampNumber(draft.transportEstimate, 0, 100_000_000_000),
      percentage: Math.min(100, Math.round((draft.transportEstimate / baseBalance) * 100)),
      goalName: 'Komuter & bensin kuliah',
      isProtected: false,
      color: '#F6D77A',
    },
    {
      id: generateId('alloc'),
      ownerId: uid,
      name: 'Tabungan',
      type: 'savings',
      allocatedAmount: clampNumber(
        Math.min(draft.savingsTarget, Math.max(0, draft.actualBalance - (draft.routineNeedEstimate + draft.academicNeedEstimate + draft.obligationEstimate + draft.transportEstimate))),
        0,
        100_000_000_000
      ),
      targetAmount: clampNumber(draft.savingsTarget, 0, 100_000_000_000),
      percentage: Math.min(100, Math.round((draft.savingsTarget / baseBalance) * 100)),
      goalName: 'Tabungan Tujuan Mahasiswa',
      isProtected: true,
      color: '#A8DCC5',
    },
    {
      id: generateId('alloc'),
      ownerId: uid,
      name: 'Dana Darurat',
      type: 'emergency',
      allocatedAmount: clampNumber(
        Math.min(
          draft.emergencyFundTarget,
          Math.max(
            0,
            draft.actualBalance -
              (draft.routineNeedEstimate +
                draft.academicNeedEstimate +
                draft.obligationEstimate +
                draft.transportEstimate +
                draft.savingsTarget)
          )
        ),
        0,
        100_000_000_000
      ),
      targetAmount: clampNumber(draft.emergencyFundTarget, 0, 100_000_000_000),
      percentage: Math.min(100, Math.round((draft.emergencyFundTarget / baseBalance) * 100)),
      goalName: 'Cadangan Keadaan Mendesak',
      isProtected: true,
      color: '#F5B99F',
    },
  ];

  return {
    account,
    incomeSources,
    plannedNeeds,
    allocations,
  };
}

export async function saveOnboardingAccount(
  uid: string,
  email: string,
  displayName: string,
  draft: OnboardingDraft
): Promise<FinancialState> {
  const initial = buildInitialStateFromOnboarding(uid, email, displayName, draft);
  const batch = writeBatch(db);
  const userPath = `users/${uid}`;

  try {
    batch.set(doc(db, 'users', uid), {
      ...initial.account,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const src of initial.incomeSources) {
      batch.set(doc(db, 'users', uid, 'incomeSources', src.id), {
        ownerId: uid,
        name: src.name,
        category: src.category,
        amount: src.amount,
        receivedDate: src.receivedDate,
        frequency: src.frequency,
        nextExpectedDate: src.nextExpectedDate,
        isReceived: src.isReceived,
        notes: src.notes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const need of initial.plannedNeeds) {
      batch.set(doc(db, 'users', uid, 'plannedNeeds', need.id), {
        ownerId: uid,
        name: need.name,
        category: need.category,
        amount: need.amount,
        dueDate: need.dueDate,
        status: need.status,
        isObligation: need.isObligation,
        linkedAllocationId: need.linkedAllocationId,
        paidTransactionId: need.paidTransactionId,
        notes: need.notes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const alloc of initial.allocations) {
      batch.set(doc(db, 'users', uid, 'allocations', alloc.id), {
        ownerId: uid,
        name: alloc.name,
        type: alloc.type,
        allocatedAmount: alloc.allocatedAmount,
        targetAmount: alloc.targetAmount,
        percentage: alloc.percentage,
        goalName: alloc.goalName,
        isProtected: alloc.isProtected,
        color: alloc.color,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();

    return {
      ...initial,
      transactions: [],
      scenarios: [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function loadUserFinancialState(uid: string): Promise<FinancialState | null> {
  const userPath = `users/${uid}`;
  try {
    const userSnap = await getDoc(doc(db, 'users', uid));
    if (!userSnap.exists()) {
      return null;
    }

    const accountData = userSnap.data() as UserAccount;

    const [incSnap, needSnap, allocSnap, txSnap, scSnap] = await Promise.all([
      getDocs(query(collection(db, 'users', uid, 'incomeSources'), where('ownerId', '==', uid), limit(100))),
      getDocs(query(collection(db, 'users', uid, 'plannedNeeds'), where('ownerId', '==', uid), limit(150))),
      getDocs(query(collection(db, 'users', uid, 'allocations'), where('ownerId', '==', uid), limit(50))),
      getDocs(query(collection(db, 'users', uid, 'transactions'), where('ownerId', '==', uid), limit(300))),
      getDocs(query(collection(db, 'users', uid, 'scenarios'), where('ownerId', '==', uid), limit(100))),
    ]);

    return {
      account: accountData,
      incomeSources: incSnap.docs.map((d) => ({ ...(d.data() as Omit<IncomeSource, 'id'>), id: d.id })),
      plannedNeeds: needSnap.docs.map((d) => ({ ...(d.data() as Omit<PlannedNeed, 'id'>), id: d.id })),
      allocations: allocSnap.docs.map((d) => ({ ...(d.data() as Omit<FundAllocation, 'id'>), id: d.id })),
      transactions: txSnap.docs.map((d) => ({ ...(d.data() as Omit<FinancialTransaction, 'id'>), id: d.id })),
      scenarios: scSnap.docs.map((d) => ({ ...(d.data() as Omit<FinancialScenario, 'id'>), id: d.id })),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }
}

export async function updateAccountDoc(
  uid: string,
  updates: Partial<
    Pick<
      UserAccount,
      | 'displayName'
      | 'studentStatus'
      | 'cycleType'
      | 'financialPeriodLabel'
      | 'onboardingCompleted'
      | 'actualBalance'
      | 'nextIncomeDate'
      | 'emergencyFundTarget'
      | 'savingsGoalTarget'
      | 'dailyBurnFallback'
      | 'notificationsEnabled'
      | 'reducedMotion'
      | 'cashflowAlertThresholdDays'
    >
  >
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function upsertIncomeSourceDoc(uid: string, source: IncomeSource, isNew: boolean): Promise<void> {
  const path = `users/${uid}/incomeSources/${source.id}`;
  try {
    const payload = {
      ownerId: uid,
      name: clampString(source.name, 100),
      category: source.category,
      amount: clampNumber(source.amount, 0, 100_000_000_000),
      receivedDate: clampString(source.receivedDate, 32),
      frequency: source.frequency,
      nextExpectedDate: clampString(source.nextExpectedDate, 32),
      isReceived: Boolean(source.isReceived),
      notes: clampString(source.notes, 300),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(doc(db, 'users', uid, 'incomeSources', source.id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid, 'incomeSources', source.id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteIncomeSourceDoc(uid: string, sourceId: string): Promise<void> {
  const path = `users/${uid}/incomeSources/${sourceId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'incomeSources', sourceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertPlannedNeedDoc(uid: string, need: PlannedNeed, isNew: boolean): Promise<void> {
  const path = `users/${uid}/plannedNeeds/${need.id}`;
  try {
    const payload = {
      ownerId: uid,
      name: clampString(need.name, 120),
      category: need.category,
      amount: clampNumber(need.amount, 0, 100_000_000_000),
      dueDate: clampString(need.dueDate, 32),
      status: need.status,
      isObligation: Boolean(need.isObligation),
      linkedAllocationId: clampString(need.linkedAllocationId, 128),
      paidTransactionId: clampString(need.paidTransactionId, 128),
      notes: clampString(need.notes, 300),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(doc(db, 'users', uid, 'plannedNeeds', need.id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid, 'plannedNeeds', need.id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deletePlannedNeedDoc(uid: string, needId: string): Promise<void> {
  const path = `users/${uid}/plannedNeeds/${needId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'plannedNeeds', needId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function markNeedPaidAtomic(
  uid: string,
  need: PlannedNeed,
  newBalance: number,
  tx: FinancialTransaction
): Promise<void> {
  const path = `users/${uid}/plannedNeeds/${need.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', uid), {
      actualBalance: clampNumber(newBalance, -1_000_000_000, 100_000_000_000),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', uid, 'plannedNeeds', need.id), {
      status: 'paid',
      paidTransactionId: tx.id,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'users', uid, 'transactions', tx.id), {
      ownerId: uid,
      type: 'expense',
      name: clampString(tx.name, 120),
      category: clampString(tx.category, 60),
      amount: clampNumber(tx.amount, 1, 100_000_000_000),
      date: clampString(tx.date, 32),
      linkedNeedId: need.id,
      linkedSourceId: '',
      linkedAllocationId: clampString(tx.linkedAllocationId, 128),
      notes: clampString(tx.notes, 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function revertNeedUnpaidAtomic(
  uid: string,
  needId: string,
  newBalance: number,
  linkedTxId: string
): Promise<void> {
  const path = `users/${uid}/plannedNeeds/${needId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', uid), {
      actualBalance: clampNumber(newBalance, -1_000_000_000, 100_000_000_000),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', uid, 'plannedNeeds', needId), {
      status: 'unpaid',
      paidTransactionId: '',
      updatedAt: serverTimestamp(),
    });
    if (linkedTxId) {
      batch.delete(doc(db, 'users', uid, 'transactions', linkedTxId));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertAllocationDoc(uid: string, alloc: FundAllocation, isNew: boolean): Promise<void> {
  const path = `users/${uid}/allocations/${alloc.id}`;
  try {
    const payload = {
      ownerId: uid,
      name: clampString(alloc.name, 80),
      type: alloc.type,
      allocatedAmount: clampNumber(alloc.allocatedAmount, 0, 100_000_000_000),
      targetAmount: clampNumber(alloc.targetAmount, 0, 100_000_000_000),
      percentage: clampNumber(alloc.percentage, 0, 100),
      goalName: clampString(alloc.goalName, 120),
      isProtected: Boolean(alloc.isProtected),
      color: clampString(alloc.color, 24),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(doc(db, 'users', uid, 'allocations', alloc.id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid, 'allocations', alloc.id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteAllocationDoc(uid: string, allocId: string): Promise<void> {
  const path = `users/${uid}/allocations/${allocId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'allocations', allocId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveTransactionWithBalanceAtomic(
  uid: string,
  tx: FinancialTransaction,
  newBalance: number,
  isNew: boolean
): Promise<void> {
  const path = `users/${uid}/transactions/${tx.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', uid), {
      actualBalance: clampNumber(newBalance, -1_000_000_000, 100_000_000_000),
      updatedAt: serverTimestamp(),
    });
    const payload = {
      ownerId: uid,
      type: tx.type,
      name: clampString(tx.name, 120),
      category: clampString(tx.category, 60),
      amount: clampNumber(tx.amount, 1, 100_000_000_000),
      date: clampString(tx.date, 32),
      linkedNeedId: clampString(tx.linkedNeedId, 128),
      linkedSourceId: clampString(tx.linkedSourceId, 128),
      linkedAllocationId: clampString(tx.linkedAllocationId, 128),
      notes: clampString(tx.notes, 300),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      batch.set(doc(db, 'users', uid, 'transactions', tx.id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      batch.update(doc(db, 'users', uid, 'transactions', tx.id), payload);
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteTransactionWithBalanceAtomic(
  uid: string,
  txId: string,
  newBalance: number,
  linkedNeedId?: string
): Promise<void> {
  const path = `users/${uid}/transactions/${txId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', uid), {
      actualBalance: clampNumber(newBalance, -1_000_000_000, 100_000_000_000),
      updatedAt: serverTimestamp(),
    });
    batch.delete(doc(db, 'users', uid, 'transactions', txId));
    if (linkedNeedId) {
      batch.update(doc(db, 'users', uid, 'plannedNeeds', linkedNeedId), {
        status: 'unpaid',
        paidTransactionId: '',
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertScenarioDoc(uid: string, sc: FinancialScenario, isNew: boolean): Promise<void> {
  const path = `users/${uid}/scenarios/${sc.id}`;
  try {
    const payload = {
      ownerId: uid,
      scenarioType: sc.scenarioType,
      title: clampString(sc.title, 120),
      category: clampString(sc.category, 60),
      amount: clampNumber(sc.amount, 0, 100_000_000_000),
      priority: sc.priority,
      plannedDate: clampString(sc.plannedDate, 32),
      delayDays: clampNumber(sc.delayDays, 0, 365),
      waitingPeriodHours: clampNumber(sc.waitingPeriodHours, 0, 720),
      waitingUntil: clampString(sc.waitingUntil, 40),
      status: sc.status,
      convertedTxId: clampString(sc.convertedTxId, 128),
      notes: clampString(sc.notes, 300),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(doc(db, 'users', uid, 'scenarios', sc.id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid, 'scenarios', sc.id), payload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteScenarioDoc(uid: string, scenarioId: string): Promise<void> {
  const path = `users/${uid}/scenarios/${scenarioId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'scenarios', scenarioId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
