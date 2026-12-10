import assert from 'node:assert/strict';
import { createDemoSasaState } from '../data/demoData';
import {
  calculateFinancialRecap,
  calculateFinancialSnapshot,
  calculateFundRunway,
  simulateScenario,
} from './calculationEngine';
import { todayISO } from '../utils/formatters';

function runTests() {
  // 1. Sasa Pratama initial demo numbers consistency
  const sasa = createDemoSasaState();
  const snap = calculateFinancialSnapshot(sasa);
  assert.equal(snap.actualBalance, 1_500_000, 'Sasa initial actual balance must be Rp1.500.000');
  assert.equal(snap.totalUnpaidNeeds, 1_000_000, 'Sasa initial unpaid needs must be Rp1.000.000');
  assert.equal(snap.safeToSpend, 500_000, 'Sasa initial Safe-to-Spend must be Rp500.000');
  assert.equal(snap.savingsReserved, 0, 'Savings reserved starts at 0 in initial demo');
  assert.equal(snap.emergencyReserved, 0, 'Emergency reserved starts at 0 in initial demo');

  // 2. Double-counting prevention test (UKT Rp300.000 example)
  const doubleCountState = createDemoSasaState();
  const eduAlloc = doubleCountState.allocations.find((a) => a.type === 'education')!;
  eduAlloc.isProtected = true;
  eduAlloc.allocatedAmount = 300_000;
  doubleCountState.plannedNeeds = [
    {
      id: 'ukt_test',
      ownerId: 'demo-sasa',
      name: 'UKT Semester',
      category: 'UKT',
      amount: 300_000,
      dueDate: todayISO(),
      status: 'unpaid',
      isObligation: true,
      linkedAllocationId: eduAlloc.id,
      paidTransactionId: '',
      notes: '',
    },
  ];
  const dcSnap = calculateFinancialSnapshot(doubleCountState);
  assert.equal(dcSnap.breakdown.deductedDoubleCountOffset, 300_000, 'Should offset linked unpaid need');
  assert.equal(dcSnap.breakdown.otherProtectedReserved, 0, 'Protected education alloc should not double-deduct UKT');
  assert.equal(dcSnap.safeToSpend, 1_200_000, 'Safe-to-Spend must deduct Rp300.000 only ONCE');

  // 3. Payment status toggle consistency (paying a need must NOT reduce Safe-to-Spend twice)
  const beforePay = calculateFinancialSnapshot(sasa);
  const afterPayState = createDemoSasaState();
  const needToPay = afterPayState.plannedNeeds[2]; // Rp200.000 UKT
  needToPay.status = 'paid';
  needToPay.paidTransactionId = 'tx_paid_ukt';
  afterPayState.account.actualBalance -= needToPay.amount;
  const afterPay = calculateFinancialSnapshot(afterPayState);
  assert.equal(afterPay.actualBalance, 1_300_000);
  assert.equal(afterPay.totalUnpaidNeeds, 800_000);
  assert.equal(
    afterPay.safeToSpend,
    beforePay.safeToSpend,
    'Paying an already-counted unpaid obligation must keep Safe-to-Spend unchanged (no double counting)'
  );

  // 4. Negative Safe-to-Spend must NOT be clamped to 0
  const negState = createDemoSasaState();
  negState.account.actualBalance = 400_000;
  const negSnap = calculateFinancialSnapshot(negState);
  assert.equal(negSnap.safeToSpend, -600_000, 'Negative Safe-to-Spend must remain -600000');
  assert.equal(negSnap.isNegativeSafeToSpend, true);

  // 5. Simulation must NOT mutate actual state
  const runway = calculateFundRunway(sasa, snap);
  const simImpact = simulateScenario(sasa, snap, runway, {
    title: 'Headphone Mahal',
    amount: 750_000,
    category: 'Lain-lain',
    priority: 'rendah',
    plannedDate: todayISO(),
    scenarioType: 'purchase',
  });
  assert.equal(simImpact.safeToSpendAfter, -250_000);
  assert.equal(sasa.account.actualBalance, 1_500_000, 'Simulation must not modify actualBalance');

  // 6. Fund Runway incomplete data must not claim Aman
  const incompleteState = createDemoSasaState();
  incompleteState.account.nextIncomeDate = '';
  incompleteState.incomeSources = [];
  const incompleteRunway = calculateFundRunway(incompleteState);
  assert.equal(incompleteRunway.isIncompleteData, true);
  assert.equal(incompleteRunway.status, 'Data belum lengkap');

  // 7. Financial Recap empty state & single-month no fabricated comparison
  const emptyRecap = calculateFinancialRecap([], 'monthly', 0, 2026);
  assert.equal(emptyRecap.hasTransactions, false);
  assert.equal(emptyRecap.previousMonthComparison, null);

  console.log('All DompetSadar calculationEngine tests passed!');
}

runTests();
