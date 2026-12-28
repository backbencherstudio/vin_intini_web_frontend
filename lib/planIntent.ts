/**
 * The plan a visitor picked on the home page's Plans & Pricing before signing up.
 * Kept on this device for two weeks, so after sign-up, onboarding and profile setup the member
 * is offered that plan's checkout instead of having to look for it again.
 */
export type PlanIntent = {
  id: number;
  name: string;
  billingRate: string;
  billingCycle: string;
  savedAt: number;
};

const KEY = "mu_plan_intent";
const MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;

export function savePlanIntent(intent: Omit<PlanIntent, "savedAt">) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...intent, savedAt: Date.now() }));
  } catch {
    // Private mode or storage full: the member can still pick the plan later.
  }
}

export function readPlanIntent(): PlanIntent | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const intent = JSON.parse(raw) as PlanIntent;
    if (
      !Number.isInteger(intent?.id) ||
      intent.id <= 0 ||
      typeof intent.name !== "string" ||
      Date.now() - Number(intent.savedAt) > MAX_AGE_MS
    ) {
      localStorage.removeItem(KEY);
      return null;
    }
    return intent;
  } catch {
    return null;
  }
}

export function clearPlanIntent() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}
