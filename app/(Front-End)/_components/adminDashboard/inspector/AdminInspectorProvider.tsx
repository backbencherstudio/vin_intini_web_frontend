"use client";

import PostDetailView from "@/app/(Front-End)/_components/adminDashboard/postManagement/PostDetailView";
import {
  DeletePostForm,
  getErrorMessage,
  HidePostForm,
} from "@/app/(Front-End)/_components/adminDashboard/postManagement/PostModerationShared";
import AdminUserQuickView from "@/app/(Front-End)/_components/adminDashboard/usermanagement/AdminUserQuickView";
import ReportReviewPanel from "@/app/(Front-End)/_components/adminDashboard/usermanagement/UserReports/ReportReviewPanel";
import CustomModal from "@/components/reusable/dashboard/CustomModal";
import {
  useDeleteAdminPostMutation,
  useHideAdminPostMutation,
  useRestoreAdminPostMutation,
} from "@/feature/slice/admin/posts/adminPostApi";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { usePathname } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { AdminInspectorContext, type AdminInspectorApi, type InspectorKind, type InspectorView } from "./AdminInspectorContext";
import {
  CompanyInspectorView,
  JobInspectorView,
  ProductInspectorView,
  PublicationInspectorView,
} from "./ContentInspectorViews";
import GroupInspectorView from "./GroupInspectorView";

const VIEW_LABEL: Record<InspectorKind, (id: number) => string> = {
  user: () => "User quick view",
  post: (id) => `Post #${id}`,
  report: (id) => `Report #${id}`,
  job: (id) => `Job posting #${id}`,
  product: (id) => `Product #${id}`,
  publication: (id) => `Publication #${id}`,
  company: (id) => `Company #${id}`,
  group: (id) => `Group #${id}`,
};
const viewLabel = (view: InspectorView) => VIEW_LABEL[view.kind](view.id);

const VIEW_SIZE = {
  user: "md",
  post: "xl",
  report: "lg",
  job: "lg",
  product: "lg",
  publication: "lg",
  company: "lg",
  group: "lg",
} as const satisfies Record<InspectorKind, string>;

/**
 * One modal for inspecting users and posts anywhere in the admin dashboard.
 * Drilling from a user into a post (or a post into a user) pushes a new view
 * inside the same modal with a breadcrumb and Back button — no nested modals.
 * Earlier views stay mounted, so going back restores their tab and scroll.
 *
 * The trail is tied to the page it was opened on, so navigating to another
 * page (e.g. "View full profile") closes the inspector automatically.
 */
export default function AdminInspectorProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [trail, setTrail] = useState<{ path: string; views: InspectorView[] }>({ path: pathname, views: [] });
  const stack = useMemo(() => (trail.path === pathname ? trail.views : []), [trail, pathname]);

  const update = useCallback(
    (change: (views: InspectorView[]) => InspectorView[]) =>
      setTrail((current) => ({ path: pathname, views: change(current.path === pathname ? current.views : []) })),
    [pathname],
  );

  const api = useMemo<AdminInspectorApi>(
    () => ({
      openUser: (id) => update((views) => pushView(views, { kind: "user", id })),
      openPost: (id) => update((views) => pushView(views, { kind: "post", id })),
      openReport: (id, options) =>
        update((views) =>
          options?.replace && views.at(-1)?.kind === "report"
            ? pushView(views.slice(0, -1), { kind: "report", id })
            : pushView(views, { kind: "report", id }),
        ),
      openJob: (id) => update((views) => pushView(views, { kind: "job", id })),
      openProduct: (id) => update((views) => pushView(views, { kind: "product", id })),
      openPublication: (id) => update((views) => pushView(views, { kind: "publication", id })),
      openCompany: (id) => update((views) => pushView(views, { kind: "company", id })),
      openGroup: (id) => update((views) => pushView(views, { kind: "group", id })),
      back: () => update((views) => views.slice(0, -1)),
      close: () => update(() => []),
    }),
    [update],
  );

  const current = stack[stack.length - 1];
  const previous = stack[stack.length - 2];

  return (
    <AdminInspectorContext.Provider value={api}>
      {children}

      <CustomModal
        open={stack.length > 0}
        onOpenChange={(open) => {
          if (!open) api.close();
        }}
        title={current ? viewLabel(current) : ""}
        size={current ? VIEW_SIZE[current.kind] : "md"}
      >
        {stack.length > 1 && previous && (
          <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-gray-100 pb-3 text-sm">
            <button
              type="button"
              onClick={api.back}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-semibold text-gray-700 hover:border-[#04A1B7]/40 hover:text-[#04A1B7] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to {viewLabel(previous)}
            </button>
            <nav aria-label="Breadcrumb" className="flex min-w-0 flex-wrap items-center gap-1 text-xs text-gray-500">
              {stack.map((view, index) => {
                const isLast = index === stack.length - 1;
                return (
                  <span key={`${view.kind}-${view.id}`} className="inline-flex items-center gap-1">
                    {index > 0 && <ChevronRight className="h-3 w-3 text-gray-300" />}
                    {isLast ? (
                      <span className="font-semibold text-gray-800">{viewLabel(view)}</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => update((views) => views.slice(0, index + 1))}
                        className="hover:text-[#04A1B7] hover:underline cursor-pointer"
                      >
                        {viewLabel(view)}
                      </button>
                    )}
                  </span>
                );
              })}
            </nav>
          </div>
        )}

        {stack.map((view, index) => (
          <div key={`${view.kind}-${view.id}`} hidden={index !== stack.length - 1}>
            {view.kind === "user" && <AdminUserQuickView userId={view.id} />}
            {view.kind === "report" && <ReportReviewPanel reportId={view.id} />}
            {view.kind === "job" && <JobInspectorView jobId={view.id} />}
            {view.kind === "product" && <ProductInspectorView productId={view.id} />}
            {view.kind === "publication" && <PublicationInspectorView publicationId={view.id} />}
            {view.kind === "company" && <CompanyInspectorView companyId={view.id} />}
            {view.kind === "group" && <GroupInspectorView groupId={view.id} />}
            {view.kind === "post" && (
              <PostInspectorView
                postId={view.id}
                onDeleted={() => update((views) => views.filter((item) => !(item.kind === "post" && item.id === view.id)))}
              />
            )}
          </div>
        ))}
      </CustomModal>
    </AdminInspectorContext.Provider>
  );
}

/** Revisiting a record already in the trail jumps back to it instead of growing the stack. */
function pushView(views: InspectorView[], view: InspectorView): InspectorView[] {
  const existing = views.findIndex((item) => item.kind === view.kind && item.id === view.id);
  return existing >= 0 ? views.slice(0, existing + 1) : [...views, view];
}

/**
 * Post view with hide / restore / delete wired in. Confirmations open as an
 * inline panel above the post, so nothing is ever stacked on the inspector.
 */
function PostInspectorView({ postId, onDeleted }: { postId: number; onDeleted: () => void }) {
  const [pending, setPending] = useState<"hide" | "delete" | null>(null);
  const [hidePost, { isLoading: isHiding }] = useHideAdminPostMutation();
  const [restorePost, { isLoading: isRestoring }] = useRestoreAdminPostMutation();
  const [deletePost, { isLoading: isDeleting }] = useDeleteAdminPostMutation();

  const handleHide = async (reason: string, notifyAuthor: boolean) => {
    try {
      const res = await hidePost({ id: postId, reason, notify_author: notifyAuthor }).unwrap();
      toast.success(res.message);
      setPending(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to hide post."));
    }
  };

  const handleRestore = async () => {
    try {
      const res = await restorePost({ id: postId }).unwrap();
      toast.success(res.message);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to restore post."));
    }
  };

  const handleDelete = async (reason: string, notifyAuthor: boolean) => {
    try {
      const res = await deletePost({ id: postId, reason: reason || undefined, notify_author: notifyAuthor }).unwrap();
      toast.success(res.message);
      setPending(null);
      onDeleted();
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to delete post."));
    }
  };

  return (
    <div className="space-y-4">
      {pending && (
        <section
          className={`rounded-xl border p-4 ${
            pending === "hide" ? "border-amber-200 bg-amber-50/40" : "border-red-200 bg-red-50/40"
          }`}
        >
          <h3 className="mb-2 text-sm font-semibold text-gray-900">
            {pending === "hide" ? "Hide this post?" : "Delete this post permanently?"}
          </h3>
          {pending === "hide" ? (
            <HidePostForm
              count={1}
              isSubmitting={isHiding}
              onClose={() => setPending(null)}
              onConfirm={(reason, notify) => void handleHide(reason, notify)}
            />
          ) : (
            <DeletePostForm
              count={1}
              isSubmitting={isDeleting}
              onClose={() => setPending(null)}
              onConfirm={(reason, notify) => void handleDelete(reason, notify)}
            />
          )}
        </section>
      )}

      <PostDetailView
        postId={postId}
        onHide={() => setPending("hide")}
        onRestore={() => void handleRestore()}
        onDelete={() => setPending("delete")}
        isRestoring={isRestoring}
      />
    </div>
  );
}
