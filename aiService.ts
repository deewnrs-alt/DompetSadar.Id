import type {
  ChatMessage,
  FinancialSnapshot,
  FinancialState,
  FundRunwayProjection,
} from '../types/finance';

export interface AiChatResponse {
  reply?: string;
  error?: string;
  code?: string;
}

export function buildSafeAiContext(
  state: FinancialState,
  snapshot: FinancialSnapshot,
  runway: FundRunwayProjection,
  isDemoMode: boolean
) {
  return {
    displayName: state.account.displayName,
    isDemoMode,
    actualBalance: snapshot.actualBalance,
    safeToSpend: snapshot.safeToSpend,
    totalUnpaidNeeds: snapshot.totalUnpaidNeeds,
    savingsReserved: snapshot.savingsReserved,
    emergencyReserved: snapshot.emergencyReserved,
    otherProtectedReserved: snapshot.otherProtectedReserved,
    totalExpectedIncome: snapshot.totalExpectedIncome,
    nextIncomeDate: runway.nextIncomeDate,
    daysUntilNextIncome: runway.daysUntilNextIncome,
    runwayDays: runway.runwayDays,
    runwayStatus: runway.status,
    estimatedDailyBurn: runway.estimatedDailyBurn,
    bufferDays: runway.bufferDays,
    isIncompleteData: runway.isIncompleteData,
    missingDataHints: runway.missingDataHints,
    incomeSourcesSummary: state.incomeSources.map((s) => ({
      name: s.name,
      category: s.category,
      amount: s.amount,
      frequency: s.frequency,
      isReceived: s.isReceived,
      nextExpectedDate: s.nextExpectedDate,
    })),
    unpaidNeedsSummary: state.plannedNeeds
      .filter((n) => n.status === 'unpaid')
      .map((n) => ({
        name: n.name,
        category: n.category,
        amount: n.amount,
        dueDate: n.dueDate,
      })),
    recentTransactionsSummary: [...state.transactions]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 10)
      .map((t) => ({
        type: t.type,
        name: t.name,
        category: t.category,
        amount: t.amount,
        date: t.date,
      })),
    recentScenariosSummary: state.scenarios.slice(0, 5).map((sc) => ({
      title: sc.title,
      amount: sc.amount,
      status: sc.status,
      scenarioType: sc.scenarioType,
    })),
  };
}

export async function sendAiChatMessage(params: {
  message: string;
  history: ChatMessage[];
  state: FinancialState;
  snapshot: FinancialSnapshot;
  runway: FundRunwayProjection;
  isDemoMode: boolean;
}): Promise<{ reply: string }> {
  const { message, history, state, snapshot, runway, isDemoMode } = params;
  const financialContext = buildSafeAiContext(state, snapshot, runway, isDemoMode);

  const response = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message,
      history: history
        .filter((m) => !m.error)
        .map((m) => ({ role: m.role, text: m.text })),
      financialContext,
    }),
  });

  const data = (await response.json()) as AiChatResponse;

  if (!response.ok || !data.reply) {
    throw new Error(data.error || 'Gagal menghubungi DompetSadar AI.');
  }

  return { reply: data.reply };
}
