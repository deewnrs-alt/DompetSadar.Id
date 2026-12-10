import type {
  CashflowTimelinePoint,
  CashflowWarning,
  FinancialRecapSummary,
  FinancialSnapshot,
  FinancialState,
  FinancialTransaction,
  FundRunwayProjection,
  RecapCategoryStat,
  RunwayStatus,
  SimulationImpact,
  SimulationInput,
} from '../types/finance';
import { addDaysISO, daysBetween, formatDateID, formatMonthYearID, formatRupiah, todayISO } from '../utils/formatters';

const RECAP_COLORS = [
  '#B9A2E8',
  '#9BCBF3',
  '#A8DCC5',
  '#F6D77A',
  '#F5B99F',
  '#ED9D9D',
  '#D8C8F4',
];

export function calculateFinancialSnapshot(state: FinancialState): FinancialSnapshot {
  const actualBalance = Number.isFinite(state.account.actualBalance)
    ? state.account.actualBalance
    : 0;

  const totalExpectedIncome = state.incomeSources
    .filter((s) => !s.isReceived)
    .reduce((sum, s) => sum + Math.max(0, s.amount), 0);

  const totalReceivedIncomeFromSources = state.incomeSources
    .filter((s) => s.isReceived)
    .reduce((sum, s) => sum + Math.max(0, s.amount), 0);

  const totalActualIncomeTx = state.transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + Math.max(0, t.amount), 0);

  const totalActualExpenseTx = state.transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + Math.max(0, t.amount), 0);

  const unpaidNeeds = state.plannedNeeds.filter((n) => n.status === 'unpaid');
  const paidNeeds = state.plannedNeeds.filter((n) => n.status === 'paid');

  const totalUnpaidNeeds = unpaidNeeds.reduce((sum, n) => sum + Math.max(0, n.amount), 0);
  const totalPaidNeeds = paidNeeds.reduce((sum, n) => sum + Math.max(0, n.amount), 0);

  // Separate savings and emergency fund strictly
  const savingsAllocations = state.allocations.filter((a) => a.type === 'savings');
  const emergencyAllocations = state.allocations.filter((a) => a.type === 'emergency');
  const otherAllocations = state.allocations.filter(
    (a) => a.type !== 'savings' && a.type !== 'emergency'
  );

  const savingsAllocated = savingsAllocations.reduce(
    (sum, a) => sum + Math.max(0, a.allocatedAmount),
    0
  );
  const emergencyAllocated = emergencyAllocations.reduce(
    (sum, a) => sum + Math.max(0, a.allocatedAmount),
    0
  );

  const savingsReserved = savingsAllocations
    .filter((a) => a.isProtected)
    .reduce((sum, a) => sum + Math.max(0, a.allocatedAmount), 0);

  const emergencyReserved = emergencyAllocations
    .filter((a) => a.isProtected)
    .reduce((sum, a) => sum + Math.max(0, a.allocatedAmount), 0);

  // Prevent double-counting: if a protected non-savings/non-emergency allocation
  // is linked to unpaid needs (e.g., Pendidikan allocation covering unpaid UKT Rp300.000),
  // subtract the linked unpaid needs from that protected allocation so it is only deducted ONCE.
  let otherProtectedReserved = 0;
  let deductedDoubleCountOffset = 0;

  for (const alloc of otherAllocations) {
    if (!alloc.isProtected || alloc.allocatedAmount <= 0) continue;
    const linkedUnpaidSum = unpaidNeeds
      .filter((need) => need.linkedAllocationId === alloc.id)
      .reduce((sum, need) => sum + Math.max(0, need.amount), 0);

    const netProtected = Math.max(0, alloc.allocatedAmount - linkedUnpaidSum);
    deductedDoubleCountOffset += Math.min(alloc.allocatedAmount, linkedUnpaidSum);
    otherProtectedReserved += netProtected;
  }

  const totalProtectedReserves = savingsReserved + emergencyReserved + otherProtectedReserved;
  const totalAllocatedAmount = state.allocations.reduce(
    (sum, a) => sum + Math.max(0, a.allocatedAmount),
    0
  );
  const unallocatedBalance = actualBalance - totalAllocatedAmount;
  const isOverAllocated = totalAllocatedAmount > Math.max(0, actualBalance);

  // Safe-to-Spend NEVER clamped to 0 so negative deficit is clearly surfaced
  const safeToSpend = actualBalance - totalUnpaidNeeds - totalProtectedReserves;

  return {
    actualBalance,
    totalExpectedIncome,
    totalReceivedIncomeFromSources,
    totalActualIncomeTx,
    totalActualExpenseTx,
    totalUnpaidNeeds,
    totalPaidNeeds,
    savingsAllocated,
    emergencyAllocated,
    savingsReserved,
    emergencyReserved,
    otherProtectedReserved,
    totalProtectedReserves,
    totalAllocatedAmount,
    unallocatedBalance,
    isOverAllocated,
    safeToSpend,
    isNegativeSafeToSpend: safeToSpend < 0,
    breakdown: {
      actualBalance,
      unpaidObligationsTotal: totalUnpaidNeeds,
      savingsReserved,
      emergencyReserved,
      otherProtectedReserved,
      deductedDoubleCountOffset,
      safeToSpend,
    },
  };
}

export function resolveNextIncomeDate(state: FinancialState, referenceTodayISO = todayISO()): string | null {
  const candidates: string[] = [];
  if (state.account.nextIncomeDate && /^\d{4}-\d{2}-\d{2}$/.test(state.account.nextIncomeDate)) {
    candidates.push(state.account.nextIncomeDate);
  }
  for (const source of state.incomeSources) {
    if (source.nextExpectedDate && /^\d{4}-\d{2}-\d{2}$/.test(source.nextExpectedDate)) {
      if (daysBetween(referenceTodayISO, source.nextExpectedDate) >= 0) {
        candidates.push(source.nextExpectedDate);
      }
    }
  }
  if (candidates.length === 0) return null;
  candidates.sort();
  // Prefer earliest future date >= today if available
  const future = candidates.find((d) => daysBetween(referenceTodayISO, d) >= 0);
  return future ?? candidates[0];
}

export function calculateFundRunway(
  state: FinancialState,
  snapshotInput?: FinancialSnapshot,
  referenceTodayISO = todayISO()
): FundRunwayProjection {
  const snapshot = snapshotInput ?? calculateFinancialSnapshot(state);
  const nextIncomeDate = resolveNextIncomeDate(state, referenceTodayISO);
  const rawDaysUntilIncome = nextIncomeDate ? daysBetween(referenceTodayISO, nextIncomeDate) : null;
  const daysUntilNextIncome = rawDaysUntilIncome !== null ? Math.max(0, rawDaysUntilIncome) : null;

  // Determine daily routine burn rate without blindly dividing balance by days
  const thirtyDaysAgoISO = addDaysISO(referenceTodayISO, -30);
  const recentVariableExpenses = state.transactions.filter(
    (t) =>
      t.type === 'expense' &&
      !t.linkedNeedId &&
      t.date >= thirtyDaysAgoISO &&
      t.date <= referenceTodayISO
  );

  let estimatedDailyBurn = 0;
  let burnRateSource: FundRunwayProjection['burnRateSource'] = 'none';

  const routineNeeds = state.plannedNeeds.filter(
    (n) =>
      n.status === 'unpaid' &&
      (n.category === 'Kebutuhan rutin' || n.category === 'Transportasi')
  );
  const routineNeedsSum = routineNeeds.reduce((sum, n) => sum + Math.max(0, n.amount), 0);

  if (recentVariableExpenses.length >= 2) {
    const earliestDate = recentVariableExpenses.reduce(
      (min, t) => (t.date < min ? t.date : min),
      referenceTodayISO
    );
    const spanDays = Math.max(7, Math.min(30, daysBetween(earliestDate, referenceTodayISO) + 1));
    const totalVar = recentVariableExpenses.reduce((sum, t) => sum + Math.max(0, t.amount), 0);
    estimatedDailyBurn = Math.round(totalVar / spanDays);
    burnRateSource = 'actual_transactions';
  } else if (state.account.dailyBurnFallback > 0) {
    estimatedDailyBurn = state.account.dailyBurnFallback;
    burnRateSource = 'fallback_estimate';
  } else if (routineNeedsSum > 0 && daysUntilNextIncome && daysUntilNextIncome > 0) {
    estimatedDailyBurn = Math.round(routineNeedsSum / daysUntilNextIncome);
    burnRateSource = 'planned_routine';
  }

  // Check data completeness
  const missingDataHints: string[] = [];
  if (!nextIncomeDate) {
    missingDataHints.push('Tanggal perkiraan pemasukan berikutnya belum diisi.');
  }
  if (state.incomeSources.length === 0) {
    missingDataHints.push('Belum ada sumber pemasukan yang tercatat.');
  }
  if (estimatedDailyBurn <= 0 && state.plannedNeeds.filter((n) => n.status === 'unpaid').length === 0) {
    missingDataHints.push('Belum ada estimasi pengeluaran harian atau kebutuhan rutin.');
  }

  const isIncompleteData = !nextIncomeDate || (estimatedDailyBurn <= 0 && snapshot.totalUnpaidNeeds === 0);

  // Free cash available for chronological cashflow simulation (excludes protected savings/emergency)
  const freeCashForRunway = snapshot.actualBalance - snapshot.totalProtectedReserves;

  // Separate one-off/scheduled obligations from daily burn when simulating day-by-day:
  // If burnRateSource === 'planned_routine', those routine needs are already smoothed into estimatedDailyBurn,
  // so only deduct non-routine obligations on their exact due dates to avoid double-counting!
  const unpaidNeeds = state.plannedNeeds.filter((n) => n.status === 'unpaid');
  const scheduledNeeds =
    burnRateSource === 'planned_routine'
      ? unpaidNeeds.filter((n) => n.category !== 'Kebutuhan rutin' && n.category !== 'Transportasi')
      : unpaidNeeds;

  const horizonDays = Math.min(120, Math.max(45, (daysUntilNextIncome ?? 30) + 10));
  const timeline: CashflowTimelinePoint[] = [];
  const cashflowWarnings: CashflowWarning[] = [];

  let runningBalance = freeCashForRunway;
  let runwayDays = 0;
  let depletionDate: string | null = null;
  let firstDeficitRecorded = false;

  // Account for any overdue unpaid obligations right at Day 0
  const overdueNeeds = scheduledNeeds.filter((n) => daysBetween(referenceTodayISO, n.dueDate) < 0);
  const overdueAmount = overdueNeeds.reduce((s, n) => s + Math.max(0, n.amount), 0);

  for (let day = 0; day <= horizonDays; day++) {
    const currentISO = addDaysISO(referenceTodayISO, day);
    const dueToday = scheduledNeeds.filter((n) => n.dueDate === currentISO);
    const dueTodayAmount =
      dueToday.reduce((sum, n) => sum + Math.max(0, n.amount), 0) + (day === 0 ? overdueAmount : 0);

    const eventNames = [
      ...(day === 0 ? overdueNeeds.map((n) => `${n.name} (Lewat jatuh tempo)`) : []),
      ...dueToday.map((n) => n.name),
    ];

    if (day > 0) {
      runningBalance -= estimatedDailyBurn;
    }
    runningBalance -= dueTodayAmount;

    const isDeficit = runningBalance < 0;

    timeline.push({
      date: currentISO,
      dayIndex: day,
      projectedBalance: Math.round(runningBalance),
      obligationsDueToday: dueTodayAmount,
      eventNames,
      isDeficit,
    });

    if (!isDeficit) {
      runwayDays = day;
    } else if (!firstDeficitRecorded) {
      firstDeficitRecorded = true;
      depletionDate = currentISO;
    }

    if (
      dueTodayAmount > 0 &&
      isDeficit &&
      (daysUntilNextIncome === null || day <= daysUntilNextIncome)
    ) {
      cashflowWarnings.push({
        date: currentISO,
        title: eventNames.join(', ') || 'Jatuh tempo kewajiban',
        shortfallAmount: Math.abs(Math.round(runningBalance)),
        message: `Pada ${formatDateID(currentISO, true)}, dana proyeksi kurang ${formatRupiah(
          Math.abs(runningBalance)
        )} setelah membayar ${eventNames.join(', ')}.`,
        severity: 'danger',
      });
    }
  }

  if (!firstDeficitRecorded && runningBalance >= 0) {
    runwayDays = horizonDays;
  }

  // If next income arrives before depletion, check if cashflow dips before nextIncomeDate
  const bufferDays = daysUntilNextIncome !== null ? runwayDays - daysUntilNextIncome : null;

  if (
    firstDeficitRecorded &&
    depletionDate &&
    daysUntilNextIncome !== null &&
    runwayDays < daysUntilNextIncome &&
    cashflowWarnings.length === 0
  ) {
    cashflowWarnings.push({
      date: depletionDate,
      title: 'Dana menipis sebelum pemasukan berikutnya',
      shortfallAmount: Math.abs(
        Math.round(timeline[Math.min(daysUntilNextIncome, timeline.length - 1)]?.projectedBalance ?? 0)
      ),
      message: `Dana diperkirakan habis pada ${formatDateID(depletionDate, true)} (${
        daysUntilNextIncome - runwayDays
      } hari sebelum pemasukan berikutnya).`,
      severity: 'warning',
    });
  }

  let status: RunwayStatus = 'Data belum lengkap';
  if (!isIncompleteData && daysUntilNextIncome !== null) {
    const thresholdDays = state.account.cashflowAlertThresholdDays || 5;
    if (snapshot.safeToSpend < 0 || runwayDays < daysUntilNextIncome || cashflowWarnings.length > 0) {
      status = 'Berisiko';
    } else if ((bufferDays !== null && bufferDays <= thresholdDays) || snapshot.safeToSpend < estimatedDailyBurn * 3) {
      status = 'Perlu perhatian';
    } else {
      status = 'Aman';
    }
  }

  return {
    actualBalance: snapshot.actualBalance,
    freeCashForRunway,
    nextIncomeDate,
    daysUntilNextIncome,
    estimatedDailyBurn,
    burnRateSource,
    runwayDays,
    depletionDate,
    bufferDays,
    status,
    isIncompleteData,
    missingDataHints,
    timeline,
    cashflowWarnings,
  };
}

export function simulateScenario(
  state: FinancialState,
  currentSnapshot: FinancialSnapshot,
  currentRunway: FundRunwayProjection,
  input: SimulationInput,
  referenceTodayISO = todayISO()
): SimulationImpact {
  const cost = Math.max(0, input.amount);
  const delayDays = Math.max(0, input.delayIncomeDays ?? 0);

  const simulatedBalance = currentSnapshot.actualBalance - cost;
  const simulatedNextIncomeDate =
    delayDays > 0 && currentRunway.nextIncomeDate
      ? addDaysISO(currentRunway.nextIncomeDate, delayDays)
      : state.account.nextIncomeDate;

  const simulatedState: FinancialState = {
    ...state,
    account: {
      ...state.account,
      actualBalance: simulatedBalance,
      nextIncomeDate: simulatedNextIncomeDate,
    },
  };

  const simSnapshot = calculateFinancialSnapshot(simulatedState);
  const simRunway = calculateFundRunway(simulatedState, simSnapshot, referenceTodayISO);

  const coversUnpaidNeeds = simulatedBalance >= currentSnapshot.totalUnpaidNeeds;
  const freeCashAfterNeeds = simulatedBalance - currentSnapshot.totalUnpaidNeeds;

  // Check if purchase dips into savings or emergency reserves
  let savingsAfterImpact = currentSnapshot.savingsReserved;
  let emergencyAfterImpact = currentSnapshot.emergencyReserved;
  let impactsSavingsOrEmergency = false;

  if (simSnapshot.safeToSpend < 0) {
    const deficit = Math.abs(simSnapshot.safeToSpend);
    if (currentSnapshot.savingsReserved > 0 || currentSnapshot.emergencyReserved > 0) {
      impactsSavingsOrEmergency = true;
      const takeFromSavings = Math.min(currentSnapshot.savingsReserved, deficit);
      savingsAfterImpact = Math.max(0, currentSnapshot.savingsReserved - takeFromSavings);
      const remainingDeficit = Math.max(0, deficit - takeFromSavings);
      emergencyAfterImpact = Math.max(0, currentSnapshot.emergencyReserved - remainingDeficit);
    }
  }

  let riskLevel: SimulationImpact['riskLevel'] = 'aman';
  let recommendation =
    'Pengeluaran ini masih berada di dalam batas Safe-to-Spend dan tidak mengganggu kewajiban maupun dana cadanganmu.';

  if (!coversUnpaidNeeds || freeCashAfterNeeds < 0) {
    riskLevel = 'berisiko';
    recommendation =
      'Peringatan: Saldo setelah skenario ini tidak cukup menutup kewajiban yang belum dibayar. Sebaiknya tunda atau cari alternatif lebih hemat.';
  } else if (simSnapshot.safeToSpend < 0 || simRunway.status === 'Berisiko') {
    riskLevel = 'berisiko';
    recommendation =
      'Skenario ini membuat Safe-to-Spend menjadi negatif dan berisiko membuat dana habis sebelum pemasukan berikutnya. Pertimbangkan menunggu 24-48 jam atau memilih opsi lebih terjangkau.';
  } else if (simRunway.status === 'Perlu perhatian' || simSnapshot.safeToSpend < currentSnapshot.safeToSpend * 0.35) {
    riskLevel = 'hati-hati';
    recommendation =
      'Secara teknis masih bisa dilakukan, tetapi buffer dana menjelang pemasukan berikutnya menjadi tipis. Pastikan tidak ada pengeluaran mendadak.';
  }

  return {
    balanceBefore: currentSnapshot.actualBalance,
    balanceAfter: simulatedBalance,
    safeToSpendBefore: currentSnapshot.safeToSpend,
    safeToSpendAfter: simSnapshot.safeToSpend,
    unpaidNeedsTotal: currentSnapshot.totalUnpaidNeeds,
    coversUnpaidNeeds,
    impactsSavingsOrEmergency,
    savingsAfterImpact,
    emergencyAfterImpact,
    runwayDaysBefore: currentRunway.runwayDays,
    runwayDaysAfter: simRunway.runwayDays,
    runwayStatusBefore: currentRunway.status,
    runwayStatusAfter: simRunway.status,
    recommendation,
    riskLevel,
  };
}

export function calculateFinancialRecap(
  transactions: FinancialTransaction[],
  mode: 'monthly' | 'all',
  selectedMonth: number,
  selectedYear: number
): FinancialRecapSummary {
  const filtered =
    mode === 'all'
      ? transactions
      : transactions.filter((t) => {
          if (!/^\d{4}-\d{2}-\d{2}/.test(t.date)) return false;
          const [y, m] = t.date.split('-').map(Number);
          return y === selectedYear && m - 1 === selectedMonth;
        });

  const periodLabel =
    mode === 'all' ? 'Riwayat Keseluruhan' : formatMonthYearID(selectedMonth, selectedYear);

  if (filtered.length === 0) {
    return {
      periodLabel,
      hasTransactions: false,
      totalActualIncome: 0,
      totalActualExpense: 0,
      netCashflow: 0,
      transactionCount: 0,
      incomeCount: 0,
      expenseCount: 0,
      topExpenseCategory: null,
      top5Expenses: [],
      categoryBreakdown: [],
      previousMonthComparison: null,
      balanceChange: 0,
      insights: [],
    };
  }

  const incomeTx = filtered.filter((t) => t.type === 'income');
  const expenseTx = filtered.filter((t) => t.type === 'expense');

  const totalActualIncome = incomeTx.reduce((s, t) => s + Math.max(0, t.amount), 0);
  const totalActualExpense = expenseTx.reduce((s, t) => s + Math.max(0, t.amount), 0);
  const netCashflow = totalActualIncome - totalActualExpense;

  const categoryMap = new Map<string, { amount: number; count: number }>();
  for (const tx of expenseTx) {
    const prev = categoryMap.get(tx.category) ?? { amount: 0, count: 0 };
    categoryMap.set(tx.category, {
      amount: prev.amount + Math.max(0, tx.amount),
      count: prev.count + 1,
    });
  }

  const categoryBreakdown: RecapCategoryStat[] = Array.from(categoryMap.entries())
    .sort((a, b) => b[1].amount - a[1].amount)
    .map(([category, data], index) => ({
      category,
      amount: data.amount,
      percentage: totalActualExpense > 0 ? Math.round((data.amount / totalActualExpense) * 100) : 0,
      count: data.count,
      color: RECAP_COLORS[index % RECAP_COLORS.length],
    }));

  const topExpenseCategory = categoryBreakdown[0] ?? null;
  const top5Expenses = [...expenseTx].sort((a, b) => b.amount - a.amount).slice(0, 5);

  let previousMonthComparison: FinancialRecapSummary['previousMonthComparison'] = null;
  if (mode === 'monthly') {
    const prevMonth = selectedMonth === 0 ? 11 : selectedMonth - 1;
    const prevYear = selectedMonth === 0 ? selectedYear - 1 : selectedYear;
    const prevTx = transactions.filter((t) => {
      if (t.type !== 'expense' || !/^\d{4}-\d{2}-\d{2}/.test(t.date)) return false;
      const [y, m] = t.date.split('-').map(Number);
      return y === prevYear && m - 1 === prevMonth;
    });

    if (prevTx.length > 0) {
      const previousTotalExpense = prevTx.reduce((s, t) => s + Math.max(0, t.amount), 0);
      const differenceAmount = totalActualExpense - previousTotalExpense;
      const differencePercent =
        previousTotalExpense > 0
          ? Math.round((differenceAmount / previousTotalExpense) * 100)
          : 0;
      const trend =
        differenceAmount > 0 ? 'naik' : differenceAmount < 0 ? 'turun' : 'stabil';

      previousMonthComparison = {
        previousPeriodLabel: formatMonthYearID(prevMonth, prevYear),
        previousTotalExpense,
        differenceAmount,
        differencePercent,
        trend,
      };
    }
  }

  const insights: string[] = [];
  if (topExpenseCategory) {
    insights.push(
      `Pos pengeluaran terbesarmu di ${periodLabel} adalah ${topExpenseCategory.category} sebesar ${formatRupiah(
        topExpenseCategory.amount
      )} (${topExpenseCategory.percentage}% dari total pengeluaran).`
    );
  }
  if (totalActualIncome > 0) {
    if (netCashflow >= 0) {
      insights.push(
        `Arus kas bersih tercatat positif ${formatRupiah(
          netCashflow
        )}. Kamu berhasil menjaga pengeluaran di bawah pemasukan aktual.`
      );
    } else {
      insights.push(
        `Pengeluaran aktual melampaui pemasukan sebesar ${formatRupiah(
          Math.abs(netCashflow)
        )}. Evaluasi kembali pos non-prioritas untuk siklus berikutnya.`
      );
    }
  }
  if (previousMonthComparison) {
    const absDiff = formatRupiah(Math.abs(previousMonthComparison.differenceAmount));
    if (previousMonthComparison.trend === 'turun') {
      insights.push(
        `Pengeluaranmu turun ${absDiff} (${Math.abs(
          previousMonthComparison.differencePercent
        )}%) dibanding ${previousMonthComparison.previousPeriodLabel}. Pertahankan ritme hematmu!`
      );
    } else if (previousMonthComparison.trend === 'naik') {
      insights.push(
        `Pengeluaranmu naik ${absDiff} (${previousMonthComparison.differencePercent}%) dibanding ${previousMonthComparison.previousPeriodLabel}. Cek apakah kenaikan berasal dari kebutuhan akademik atau konsumsi harian.`
      );
    }
  }

  return {
    periodLabel,
    hasTransactions: true,
    totalActualIncome,
    totalActualExpense,
    netCashflow,
    transactionCount: filtered.length,
    incomeCount: incomeTx.length,
    expenseCount: expenseTx.length,
    topExpenseCategory,
    top5Expenses,
    categoryBreakdown,
    previousMonthComparison,
    balanceChange: netCashflow,
    insights,
  };
}
