export type StudentCycleType =
  | 'Mahasiswa dengan uang saku bulanan'
  | 'Mahasiswa penerima beasiswa'
  | 'Mahasiswa magang'
  | 'Mahasiswa freelance'
  | 'Kombinasi beberapa sumber pemasukan'
  | 'Lainnya';

export type IncomeCategory =
  | 'Uang saku'
  | 'Beasiswa'
  | 'Freelance'
  | 'Magang'
  | 'Lainnya';

export type IncomeFrequency =
  | 'Mingguan'
  | 'Bulanan'
  | 'Setiap beberapa bulan'
  | 'Tidak tetap'
  | 'Sekali saja';

export type NeedCategory =
  | 'Kebutuhan rutin'
  | 'UKT'
  | 'Praktikum'
  | 'Buku dan perlengkapan kuliah'
  | 'Tugas kelompok'
  | 'Organisasi'
  | 'KKN atau kegiatan akademik lainnya'
  | 'Transportasi'
  | 'Lain-lain';

export type NeedStatus = 'unpaid' | 'paid';

export type AllocationType =
  | 'needs'
  | 'education'
  | 'transport'
  | 'savings'
  | 'emergency'
  | 'custom';

export type TransactionType = 'income' | 'expense';

export type ScenarioType = 'purchase' | 'unexpected' | 'comparison';
export type ScenarioPriority = 'rendah' | 'sedang' | 'tinggi';
export type ScenarioStatus = 'simulated' | 'waiting' | 'confirmed' | 'cancelled';

export interface UserAccount {
  ownerId: string;
  displayName: string;
  email: string;
  studentStatus: string;
  cycleType: StudentCycleType | string;
  financialPeriodLabel: string;
  onboardingCompleted: boolean;
  actualBalance: number;
  nextIncomeDate: string;
  currency: 'IDR';
  emergencyFundTarget: number;
  savingsGoalTarget: number;
  dailyBurnFallback: number;
  notificationsEnabled: boolean;
  reducedMotion: boolean;
  cashflowAlertThresholdDays: number;
}

export interface IncomeSource {
  id: string;
  ownerId: string;
  name: string;
  category: IncomeCategory;
  amount: number;
  receivedDate: string;
  frequency: IncomeFrequency;
  nextExpectedDate: string;
  isReceived: boolean;
  notes: string;
}

export interface PlannedNeed {
  id: string;
  ownerId: string;
  name: string;
  category: NeedCategory;
  amount: number;
  dueDate: string;
  status: NeedStatus;
  isObligation: boolean;
  linkedAllocationId: string;
  paidTransactionId: string;
  notes: string;
}

export interface FundAllocation {
  id: string;
  ownerId: string;
  name: string;
  type: AllocationType;
  allocatedAmount: number;
  targetAmount: number;
  percentage: number;
  goalName: string;
  isProtected: boolean;
  color: string;
}

export interface FinancialTransaction {
  id: string;
  ownerId: string;
  type: TransactionType;
  name: string;
  category: string;
  amount: number;
  date: string;
  linkedNeedId: string;
  linkedSourceId: string;
  linkedAllocationId: string;
  notes: string;
}

export interface FinancialScenario {
  id: string;
  ownerId: string;
  scenarioType: ScenarioType;
  title: string;
  category: string;
  amount: number;
  priority: ScenarioPriority;
  plannedDate: string;
  delayDays: number;
  waitingPeriodHours: number;
  waitingUntil: string;
  status: ScenarioStatus;
  convertedTxId: string;
  notes: string;
}

export interface FinancialState {
  account: UserAccount;
  incomeSources: IncomeSource[];
  plannedNeeds: PlannedNeed[];
  allocations: FundAllocation[];
  transactions: FinancialTransaction[];
  scenarios: FinancialScenario[];
}

export interface SafeToSpendBreakdown {
  actualBalance: number;
  unpaidObligationsTotal: number;
  savingsReserved: number;
  emergencyReserved: number;
  otherProtectedReserved: number;
  deductedDoubleCountOffset: number;
  safeToSpend: number;
}

export interface FinancialSnapshot {
  actualBalance: number;
  totalExpectedIncome: number;
  totalReceivedIncomeFromSources: number;
  totalActualIncomeTx: number;
  totalActualExpenseTx: number;
  totalUnpaidNeeds: number;
  totalPaidNeeds: number;
  savingsAllocated: number;
  emergencyAllocated: number;
  savingsReserved: number;
  emergencyReserved: number;
  otherProtectedReserved: number;
  totalProtectedReserves: number;
  totalAllocatedAmount: number;
  unallocatedBalance: number;
  isOverAllocated: boolean;
  safeToSpend: number;
  isNegativeSafeToSpend: boolean;
  breakdown: SafeToSpendBreakdown;
}

export interface CashflowTimelinePoint {
  date: string;
  dayIndex: number;
  projectedBalance: number;
  obligationsDueToday: number;
  eventNames: string[];
  isDeficit: boolean;
}

export interface CashflowWarning {
  date: string;
  title: string;
  shortfallAmount: number;
  message: string;
  severity: 'warning' | 'danger';
}

export type RunwayStatus = 'Aman' | 'Perlu perhatian' | 'Berisiko' | 'Data belum lengkap';

export interface FundRunwayProjection {
  actualBalance: number;
  freeCashForRunway: number;
  nextIncomeDate: string | null;
  daysUntilNextIncome: number | null;
  estimatedDailyBurn: number;
  burnRateSource: 'actual_transactions' | 'planned_routine' | 'fallback_estimate' | 'none';
  runwayDays: number;
  depletionDate: string | null;
  bufferDays: number | null;
  status: RunwayStatus;
  isIncompleteData: boolean;
  missingDataHints: string[];
  timeline: CashflowTimelinePoint[];
  cashflowWarnings: CashflowWarning[];
}

export interface SimulationInput {
  title: string;
  amount: number;
  category: string;
  priority: ScenarioPriority;
  plannedDate: string;
  delayIncomeDays?: number;
  scenarioType: ScenarioType;
}

export interface SimulationImpact {
  balanceBefore: number;
  balanceAfter: number;
  safeToSpendBefore: number;
  safeToSpendAfter: number;
  unpaidNeedsTotal: number;
  coversUnpaidNeeds: boolean;
  impactsSavingsOrEmergency: boolean;
  savingsAfterImpact: number;
  emergencyAfterImpact: number;
  runwayDaysBefore: number;
  runwayDaysAfter: number;
  runwayStatusBefore: RunwayStatus;
  runwayStatusAfter: RunwayStatus;
  recommendation: string;
  riskLevel: 'aman' | 'hati-hati' | 'berisiko';
}

export interface RecapCategoryStat {
  category: string;
  amount: number;
  percentage: number;
  count: number;
  color: string;
}

export interface FinancialRecapSummary {
  periodLabel: string;
  hasTransactions: boolean;
  totalActualIncome: number;
  totalActualExpense: number;
  netCashflow: number;
  transactionCount: number;
  incomeCount: number;
  expenseCount: number;
  topExpenseCategory: RecapCategoryStat | null;
  top5Expenses: FinancialTransaction[];
  categoryBreakdown: RecapCategoryStat[];
  previousMonthComparison: {
    previousPeriodLabel: string;
    previousTotalExpense: number;
    differenceAmount: number;
    differencePercent: number;
    trend: 'naik' | 'turun' | 'stabil';
  } | null;
  balanceChange: number;
  insights: string[];
}

export interface OnboardingDraft {
  displayName: string;
  studentStatus: string;
  cycleType: StudentCycleType;
  primarySourceName: string;
  primarySourceCategory: IncomeCategory;
  primaryIncomeAmount: number;
  actualBalance: number;
  receivedDate: string;
  frequency: IncomeFrequency;
  nextIncomeDate: string;
  routineNeedEstimate: number;
  academicNeedEstimate: number;
  obligationEstimate: number;
  transportEstimate: number;
  savingsTarget: number;
  emergencyFundTarget: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  error?: boolean;
}
