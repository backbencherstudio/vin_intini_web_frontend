"use client";

import { createContext, useContext } from "react";

export type InspectorView =
  | { kind: "user"; id: number }
  | { kind: "post"; id: number }
  | { kind: "report"; id: number };

export interface AdminInspectorApi {
  /** Show a user's details. Opens the inspector, or navigates inside it if already open. */
  openUser: (id: number) => void;
  /** Show a post's details. Opens the inspector, or navigates inside it if already open. */
  openPost: (id: number) => void;
  /** Review a safety report and take a moderation decision. */
  openReport: (id: number) => void;
  /** Go back one step; closes the inspector when on the first view. */
  back: () => void;
  /** Close the inspector entirely (e.g. when leaving for a full page). */
  close: () => void;
}

export const AdminInspectorContext = createContext<AdminInspectorApi | null>(null);

/**
 * Open users and posts in the single admin inspector modal. Navigating from
 * one record to another stays inside the same modal with a Back button,
 * instead of stacking modals on top of each other.
 */
export function useAdminInspector(): AdminInspectorApi {
  const api = useContext(AdminInspectorContext);
  if (!api) {
    throw new Error("useAdminInspector must be used inside <AdminInspectorProvider>.");
  }
  return api;
}
