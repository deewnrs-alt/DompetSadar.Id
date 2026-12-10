import type { FinancialState, OnboardingDraft } from '../types/finance';

const ONBOARDING_DRAFT_KEY = 'dompetsadar_onboarding_draft_v1';
const DEMO_STATE_KEY = 'dompetsadar_demo_sasa_v1';

export function saveOnboardingDraft(draft: OnboardingDraft): void {
  try {
    localStorage.setItem(ONBOARDING_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadOnboardingDraft(): OnboardingDraft | null {
  try {
    const raw = localStorage.getItem(ONBOARDING_DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as OnboardingDraft;
  } catch {
    return null;
  }
}

export function clearOnboardingDraft(): void {
  try {
    localStorage.removeItem(ONBOARDING_DRAFT_KEY);
  } catch {
    // Ignore
  }
}

export function saveDemoState(state: FinancialState): void {
  try {
    localStorage.setItem(DEMO_STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignore
  }
}

export function loadDemoState(): FinancialState | null {
  try {
    const raw = localStorage.getItem(DEMO_STATE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as FinancialState;
  } catch {
    return null;
  }
}

export function clearDemoState(): void {
  try {
    localStorage.removeItem(DEMO_STATE_KEY);
  } catch {
    // Ignore
  }
}
