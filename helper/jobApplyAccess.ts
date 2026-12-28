/**
 * Who may apply to jobs: members with an active Premium or Industry Pro plan (Industry Pro
 * since the client's decision of 2026-12-28, also to their own company's jobs). Everyone else is
 * sent to the Premium plan. The API enforces the same rule.
 */
export type JobApplyAccess = "apply" | "upgrade";

export const JOB_APPLY_UPGRADE_HREF = "/mu/subscription?plan_type=premium&billing=monthly";

export function jobApplyAccess(
  profile: { subscription?: { plan_type?: string | null } | null } | undefined,
): JobApplyAccess {
  const planType = profile?.subscription?.plan_type;
  return planType === "premium" || planType === "industry" ? "apply" : "upgrade";
}
