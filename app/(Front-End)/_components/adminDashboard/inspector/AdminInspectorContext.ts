"use client";

import { createContext, useContext } from "react";

export type InspectorKind = "user" | "post" | "report" | "job" | "product" | "publication" | "company" | "group";

export type InspectorView = { kind: InspectorKind; id: number };

export interface AdminInspectorApi {
  /** Show a user's quick view. Opens the inspector, or navigates inside it if already open. */
  openUser: (id: number) => void;
  /** Show a post's details. Opens the inspector, or navigates inside it if already open. */
  openPost: (id: number) => void;
  /**
   * Review a safety report and take a moderation decision. With `replace`,
   * the current report view is swapped out (e.g. "Next report") instead of
   * growing the back stack.
   */
  openReport: (id: number, options?: { replace?: boolean }) => void;
  /** Job posting details with status / reject controls. */
  openJob: (id: number) => void;
  /** Product details with status / reject controls. */
  openProduct: (id: number) => void;
  /** Publication details with publish / deactivate control. */
  openPublication: (id: number) => void;
  /** Company (industry) page details with pause / resume control. */
  openCompany: (id: number) => void;
  /** Member-created group with members and the suspend / restore control. */
  openGroup: (id: number) => void;
  /** Go back one step; closes the inspector when on the first view. */
  back: () => void;
  /** Close the inspector entirely (e.g. when leaving for a full page). */
  close: () => void;
}

/** Maps a report target type to the inspector view that can show it. */
export const REPORT_TARGET_KIND: Record<string, InspectorKind | undefined> = {
  user: "user",
  post: "post",
  job: "job",
  product: "product",
  publication: "publication",
  industry: "company",
  group: "group",
};

export const AdminInspectorContext = createContext<AdminInspectorApi | null>(null);

/**
 * Open users, posts, reports and listings in the single admin inspector
 * modal. Navigating from one record to another stays inside the same modal
 * with a Back button, instead of stacking modals on top of each other.
 */
export function useAdminInspector(): AdminInspectorApi {
  const api = useContext(AdminInspectorContext);
  if (!api) {
    throw new Error("useAdminInspector must be used inside <AdminInspectorProvider>.");
  }
  return api;
}
