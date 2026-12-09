"use client";

import {
  REPORT_TARGET_KIND,
  useAdminInspector,
} from "@/app/(Front-End)/_components/adminDashboard/inspector/AdminInspectorContext";
import { useGetAdminUserInsightsQuery } from "@/feature/slice/admin/user-management";
import type {
  AdminUserDetails,
  GetUserInsightsParams,
  UserInsightSection,
} from "@/feature/slice/admin/user-management/userTypes";
import { CommentIcon, LikeIcon } from "@/public/svgIcons/Icons";
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Image as ImageIcon,
  KeyRound,
  Lock,
  MessageSquare,
  ShieldCheck,
} from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import {
  BoolChip,
  Card,
  deviceLabel,
  EmptyState,
  InfoRow,
  knownLocation,
  money,
  PersonCell,
  Pill,
  StatRow,
  SubTabs,
} from "./UserDetailsUi";

type Row = Record<string, any>;

/* ------------------------------------------------------------------ */
/* Generic paginated list                                             */
/* ------------------------------------------------------------------ */

function InsightList({
  userId,
  section,
  params,
  empty,
  renderRow,
}: {
  userId: number;
  section: UserInsightSection;
  params?: Pick<GetUserInsightsParams, "status" | "direction" | "state">;
  empty: string;
  renderRow: (row: Row) => React.ReactNode;
}) {
  const [page, setPage] = useState(1);
  const { data, isLoading, isFetching, isError, refetch } = useGetAdminUserInsightsQuery({
    userId,
    section,
    page,
    per_page: 10,
    ...params,
  });

  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-14 animate-pulse rounded-lg bg-gray-100" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <p className="py-6 text-center text-red-600">
        Could not load this list.{" "}
        <button type="button" onClick={() => refetch()} className="font-semibold underline cursor-pointer">
          Retry
        </button>
      </p>
    );
  }

  const rows = data?.data ?? [];
  const pagination = data?.pagination;

  if (rows.length === 0) {
    return <EmptyState text={empty} />;
  }

  return (
    <div className="space-y-2">
      <ul className={`divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white ${isFetching ? "opacity-60" : ""}`}>
        {rows.map((row) => (
          <li key={row.id} className="px-3 py-2.5">
            {renderRow(row)}
          </li>
        ))}
      </ul>
      {pagination && (
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>
            {pagination.total.toLocaleString()} total · page {pagination.current_page} of {pagination.last_page}
          </span>
          {pagination.last_page > 1 && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="inline-flex items-center gap-0.5 rounded-md border border-gray-200 bg-white px-2 py-1 text-gray-700 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </button>
              <button
                type="button"
                disabled={page >= pagination.last_page}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-0.5 rounded-md border border-gray-200 bg-white px-2 py-1 text-gray-700 disabled:opacity-40 cursor-pointer"
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function RowLayout({ main, meta, aside }: { main: React.ReactNode; meta?: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0 flex-1">
        {main}
        {meta && <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-gray-500">{meta}</p>}
      </div>
      {aside && <div className="flex shrink-0 flex-col items-end gap-1 text-xs text-gray-500">{aside}</div>}
    </div>
  );
}

function PostLink({ post }: { post: Row | null }) {
  const { openPost } = useAdminInspector();
  if (!post) return <span className="italic text-gray-400">post no longer exists</span>;
  return (
    <>
      <button type="button" onClick={() => openPost(post.id)} className="font-medium text-[#04A1B7] hover:underline cursor-pointer">
        post #{post.id}
      </button>
      {post.excerpt ? <span className="truncate">“{post.excerpt}”</span> : null}
      {post.is_hidden && <Pill tone="red">hidden</Pill>}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Overview previews                                                  */
/* ------------------------------------------------------------------ */

/** The five most recent rows of a section, for the Overview tab. */
function RecentRows({
  userId,
  section,
  empty,
  renderRow,
}: {
  userId: number;
  section: UserInsightSection;
  empty: string;
  renderRow: (row: Row) => React.ReactNode;
}) {
  const { data, isLoading, isError, refetch } = useGetAdminUserInsightsQuery({ userId, section, page: 1, per_page: 5 });

  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-10 animate-pulse rounded-lg bg-gray-100" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <p className="py-4 text-center text-xs text-red-600">
        Could not load.{" "}
        <button type="button" onClick={() => refetch()} className="font-semibold underline cursor-pointer">
          Retry
        </button>
      </p>
    );
  }

  const rows = data?.data ?? [];
  if (rows.length === 0) return <p className="py-6 text-center text-xs text-gray-500">{empty}</p>;

  return (
    <ul className="-my-1 divide-y divide-gray-100">
      {rows.map((row) => (
        <li key={row.id} className="py-2">
          {renderRow(row)}
        </li>
      ))}
    </ul>
  );
}

export function RecentPosts({ userId }: { userId: number }) {
  const { openPost } = useAdminInspector();
  return (
    <RecentRows
      userId={userId}
      section="posts"
      empty="No posts yet."
      renderRow={(post) => (
        <button
          type="button"
          onClick={() => openPost(post.id)}
          title="View post details"
          className="group flex w-full items-center gap-3 text-left cursor-pointer"
        >
          <span className="min-w-0 flex-1">
            <span className="line-clamp-1 text-gray-800 group-hover:text-[#04A1B7]">
              {post.excerpt || <span className="italic text-gray-400">Media-only post</span>}
            </span>
            <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-gray-500">
              <span>{post.created_at}</span>
              <span className="inline-flex items-center gap-1"><LikeIcon className="h-3 w-3" /> {post.total_like}</span>
              <span className="inline-flex items-center gap-1"><CommentIcon className="h-3 w-3" /> {post.total_comment}</span>
            </span>
          </span>
          {post.status === "hidden" ? <Pill tone="red">hidden</Pill> : <ChevronRight className="h-4 w-4 shrink-0 text-gray-300 group-hover:text-[#04A1B7]" />}
        </button>
      )}
    />
  );
}

export function RecentSignIns({ userId }: { userId: number }) {
  return (
    <RecentRows
      userId={userId}
      section="logins"
      empty="No sign-ins recorded."
      renderRow={(login) => (
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-gray-800">{deviceLabel(login.browser, login.device) || "Unknown device"}</p>
            <p className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-gray-500">
              <span>{login.login_at}</span>
              {knownLocation(login.location) && <span>· {login.location}</span>}
              {login.ip_address && <span className="font-mono">· {login.ip_address}</span>}
            </p>
          </div>
          {login.status && !["success", "successful"].includes(String(login.status).toLowerCase()) ? (
            <Pill>{login.status}</Pill>
          ) : login.is_active ? (
            <Pill tone="green">active</Pill>
          ) : null}
        </div>
      )}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Activity                                                           */
/* ------------------------------------------------------------------ */

export function ActivityTab({ user }: { user: AdminUserDetails }) {
  const [view, setView] = useState<"posts" | "comments" | "replies">("posts");
  const { openPost } = useAdminInspector();
  const counts = user.counts ?? {};

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SubTabs
          value={view}
          onChange={setView}
          options={[
            { id: "posts", label: "Posts", count: counts.posts },
            { id: "comments", label: "Comments", count: counts.comments },
            { id: "replies", label: "Replies", count: counts.replies },
          ]}
        />
        <span className="text-xs text-gray-500">{(counts.likes_given ?? 0).toLocaleString()} posts liked</span>
      </div>

      {view === "posts" && (
        <InsightList
          key="posts"
          userId={user.id}
          section="posts"
          empty="No posts yet."
          renderRow={(post) => (
            <button
              type="button"
              onClick={() => openPost(post.id)}
              title="View post details"
              className="flex w-full items-center gap-3 text-left cursor-pointer group"
            >
              <span className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-gray-50 text-gray-300">
                {post.thumbnail_url ? (
                  <Image src={post.thumbnail_url} alt="" fill unoptimized className="object-cover" />
                ) : post.media_count ? (
                  <ImageIcon className="h-4 w-4" />
                ) : (
                  <MessageSquare className="h-4 w-4" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-1 text-gray-800 group-hover:text-[#04A1B7]">
                  {post.excerpt || <span className="italic text-gray-400">Media-only post</span>}
                </span>
                <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-gray-500">
                  <span>#{post.id}</span>
                  <span>{post.created_at}</span>
                  <span className="capitalize">{post.type} post</span>
                  {post.context_name && <span>· {post.context_name}</span>}
                  <span className="inline-flex items-center gap-1"><LikeIcon className="h-3 w-3" /> {post.total_like}</span>
                  <span className="inline-flex items-center gap-1"><CommentIcon className="h-3 w-3" /> {post.total_comment}</span>
                </span>
                {post.status === "hidden" && post.hidden_reason && (
                  <span className="mt-0.5 block text-xs text-red-600">Hidden: {post.hidden_reason}</span>
                )}
              </span>
              {post.status === "hidden" ? <Pill tone="red">hidden</Pill> : <ChevronRight className="h-4 w-4 text-gray-300" />}
            </button>
          )}
        />
      )}

      {(view === "comments" || view === "replies") && (
        <InsightList
          key={view}
          userId={user.id}
          section={view}
          empty={view === "comments" ? "No comments yet." : "No replies yet."}
          renderRow={(item) => (
            <RowLayout
              main={
                <p className="whitespace-pre-wrap break-words text-gray-800">
                  {item.reply_to && <span className="mr-1 font-semibold text-[#04A1B7]">@{item.reply_to.name}</span>}
                  {item.body || <span className="italic text-gray-400">Image only</span>}
                </p>
              }
              meta={
                <>
                  <span>{item.created_at}</span>
                  <span>· On</span>
                  <PostLink post={item.post} />
                  {item.as_company && <Pill tone="blue">as company</Pill>}
                </>
              }
              aside={<span className="inline-flex items-center gap-1"><LikeIcon className="h-3 w-3" /> {item.like_count}</span>}
            />
          )}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Network                                                            */
/* ------------------------------------------------------------------ */

type NetworkView = "connections" | "pending_sent" | "pending_received" | "followers" | "following" | "groups" | "company_follows" | "blocked_by_user" | "blocked_this_user";

export function NetworkTab({ user }: { user: AdminUserDetails }) {
  const [view, setView] = useState<NetworkView>("connections");
  const counts = user.counts ?? {};
  const messaging = user.messaging;

  const personRow = (row: Row, note?: string) => (
    <RowLayout main={<PersonCell person={row.person} />} aside={<span>{note ?? row.created_at}</span>} />
  );

  return (
    <div className="space-y-4">
      <Card title="Direct messages" icon={<Lock className="h-4 w-4 text-gray-400" />}>
        <div className="grid gap-2 sm:grid-cols-3">
          {[
            { label: "Conversations", value: (messaging?.conversations ?? 0).toLocaleString() },
            { label: "Messages sent", value: (messaging?.messages_sent ?? 0).toLocaleString() },
            { label: "Last message sent", value: messaging?.last_message_at ?? "—" },
          ].map((stat) => (
            <div key={stat.label} className="rounded-lg border border-gray-100 bg-gray-50/60 p-3">
              <p className="text-xs text-gray-500">{stat.label}</p>
              <p className="mt-1 font-semibold tabular-nums text-gray-900">{stat.value}</p>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-gray-500">
          Message content is private. Reported messages can be reviewed in the Trust &amp; Safety queue.
        </p>
      </Card>

      <SubTabs
        value={view}
        onChange={setView}
        options={[
          { id: "connections", label: "Connections", count: counts.connections },
          { id: "pending_sent", label: "Requests sent", count: counts.pending_sent },
          { id: "pending_received", label: "Requests received", count: counts.pending_received },
          { id: "followers", label: "Followers", count: counts.followers },
          { id: "following", label: "Following", count: counts.following },
          { id: "groups", label: "Groups", count: counts.groups },
          { id: "company_follows", label: "Companies followed", count: counts.company_follows },
          { id: "blocked_by_user", label: "Blocked", count: counts.blocked_by_user },
          { id: "blocked_this_user", label: "Blocked by others", count: counts.blocked_this_user },
        ]}
      />

      {(view === "connections" || view === "pending_sent" || view === "pending_received") && (
        <InsightList
          key={view}
          userId={user.id}
          section="connections"
          params={{ status: view === "connections" ? "accepted" : view }}
          empty="Nothing here."
          renderRow={(row) => personRow(row, view === "connections" ? `Connected ${row.responded_at ?? row.created_at}` : `Sent ${row.created_at}`)}
        />
      )}
      {(view === "followers" || view === "following") && (
        <InsightList key={view} userId={user.id} section={view} empty="Nothing here." renderRow={(row) => personRow(row, `Since ${row.created_at}`)} />
      )}
      {(view === "blocked_by_user" || view === "blocked_this_user") && (
        <InsightList
          key={view}
          userId={user.id}
          section="blocks"
          params={{ direction: view === "blocked_by_user" ? "by_user" : "of_user" }}
          empty={view === "blocked_by_user" ? "This member hasn't blocked anyone." : "No one has blocked this member."}
          renderRow={(row) => personRow(row, `Blocked ${row.created_at}`)}
        />
      )}
      {view === "groups" && (
        <InsightList
          key="groups"
          userId={user.id}
          section="groups"
          empty="Not a member of any group."
          renderRow={(row) => (
            <RowLayout
              main={<p className="font-medium text-gray-900">{row.group?.name ?? "Deleted group"}</p>}
              meta={
                <>
                  <span className="capitalize">{row.group?.type ?? ""} group</span>
                  <span>· joined {row.created_at}</span>
                </>
              }
              aside={
                <div className="flex gap-1">
                  {row.is_creator && <Pill tone="blue">creator</Pill>}
                  {row.role && <Pill tone="gray">{row.role}</Pill>}
                  {row.status && <Pill>{row.status}</Pill>}
                </div>
              }
            />
          )}
        />
      )}
      {view === "company_follows" && (
        <InsightList
          key="company_follows"
          userId={user.id}
          section="company_follows"
          empty="Not following any company pages."
          renderRow={(row) => (
            <RowLayout
              main={
                <p className="flex items-center gap-1.5 font-medium text-gray-900">
                  <Building2 className="h-3.5 w-3.5 text-gray-400" /> {row.company?.name ?? "Deleted company"}
                </p>
              }
              aside={<span>Since {row.created_at}</span>}
            />
          )}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Trust & Safety                                                     */
/* ------------------------------------------------------------------ */

/** "Product #221" — opens the reported item in the inspector when it has an admin view. */
function ReportTargetLink({ type, id, label }: { type: string | null; id: number | null; label: string }) {
  const inspector = useAdminInspector();
  const kind = type ? REPORT_TARGET_KIND[type] : undefined;
  const text = `${label}${id ? ` #${id}` : ""}`;

  if (!kind || !id || kind === "report") return <span className="text-gray-600">{text}</span>;

  const open = {
    user: inspector.openUser,
    post: inspector.openPost,
    job: inspector.openJob,
    product: inspector.openProduct,
    publication: inspector.openPublication,
    company: inspector.openCompany,
    group: inspector.openGroup,
  }[kind];

  return (
    <button
      type="button"
      onClick={() => open(id)}
      title={`View this ${label.toLowerCase()}`}
      className="text-[#04A1B7] hover:underline cursor-pointer"
    >
      {text}
    </button>
  );
}

export function TrustSafetyTab({ user }: { user: AdminUserDetails }) {
  const counts = user.counts ?? {};
  const moderation = user.moderation;
  const { openReport } = useAdminInspector();
  const [view, setView] = useState<"reports_against" | "reports_filed">("reports_against");
  // Start on the moderation queue when something is waiting for a decision.
  const [state, setState] = useState<"all" | "open" | "closed">((counts.open_reports_against ?? 0) > 0 ? "open" : "all");

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-4">
        {[
          { label: "Open reports", value: counts.open_reports_against ?? 0, tone: (counts.open_reports_against ?? 0) > 0 ? "text-amber-700" : "" },
          { label: "Reports against", value: counts.reports_against ?? 0, tone: "" },
          { label: "Reports filed", value: counts.reports_filed ?? 0, tone: "" },
          { label: "Hidden posts", value: moderation?.hidden_posts ?? 0, tone: (moderation?.hidden_posts ?? 0) > 0 ? "text-red-600" : "" },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-gray-200 bg-white p-3">
            <p className="text-xs text-gray-500">{stat.label}</p>
            <p className={`mt-1 text-xl font-semibold tabular-nums ${stat.tone || "text-gray-900"}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <SubTabs
          value={view}
          onChange={setView}
          options={[
            { id: "reports_against", label: "Reports against this member", count: counts.reports_against },
            { id: "reports_filed", label: "Reports filed by this member", count: counts.reports_filed },
          ]}
        />
        <label className="flex items-center gap-2 text-xs text-gray-500">
          Show
          <select
            value={state}
            onChange={(e) => setState(e.target.value as typeof state)}
            className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-800 outline-none focus:border-[#04A1B7] cursor-pointer"
          >
            <option value="open">Open (needs decision)</option>
            <option value="closed">Closed</option>
            <option value="all">All reports</option>
          </select>
        </label>
      </div>

      <InsightList
        key={`${view}-${state}`}
        userId={user.id}
        section={view}
        params={{ state }}
        empty={
          state === "open"
            ? "No open reports — nothing is waiting for a decision."
            : view === "reports_against"
              ? "No one has reported this member."
              : "This member hasn't reported anyone."
        }
        renderRow={(report) => (
          <div className="flex items-start gap-3">
            <span
              aria-hidden
              className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${report.is_open ? "bg-amber-500" : "bg-gray-300"}`}
            />
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="flex flex-wrap items-center gap-1.5 text-gray-900">
                <span className="font-semibold">{report.reason}</span>
                <span className="text-gray-400">·</span>
                <ReportTargetLink type={report.target_type} id={report.target_id} label={report.target_label} />
                <span className="text-xs text-gray-400">· Report #{report.id}</span>
              </p>
              {report.details && <p className="line-clamp-2 text-gray-700">“{report.details}”</p>}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                <span className="flex items-center gap-2">
                  {view === "reports_against" ? "Reported by" : "Against"} <PersonCell person={report.person} note={report.created_at} />
                </span>
                {report.reviewer && (
                  <span>
                    Reviewed by {report.reviewer} · {report.reviewed_at}
                  </span>
                )}
              </div>
              {report.admin_note && (
                <p className="line-clamp-2 rounded-md bg-gray-50 px-2 py-1 text-xs text-gray-600">
                  <span className="font-semibold">Moderator note:</span> {report.admin_note}
                </p>
              )}
            </div>
            <div className="flex shrink-0 flex-col items-end gap-2">
              <div className="flex flex-wrap justify-end gap-1">
                <Pill>{report.status}</Pill>
                {report.moderation_action && report.moderation_action !== "none" && (
                  <Pill tone="red">{report.moderation_action}</Pill>
                )}
              </div>
              <button
                type="button"
                onClick={() => openReport(report.id)}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  report.is_open
                    ? "bg-[#04A1B7] text-white hover:bg-[#038A9D]"
                    : "border border-gray-200 bg-white text-gray-700 hover:border-[#04A1B7]/40 hover:text-[#04A1B7]"
                }`}
              >
                {report.is_open ? "Review & take action" : "View report"}
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Security                                                           */
/* ------------------------------------------------------------------ */

export function SecurityTab({ user }: { user: AdminUserDetails }) {
  const [view, setView] = useState<"logins" | "security_events">("logins");
  const security = user.security;
  const counts = user.counts ?? {};

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Sign-in methods" icon={<KeyRound className="h-4 w-4 text-gray-400" />}>
          <dl className="divide-y divide-gray-100">
            <InfoRow label="Password">
              <BoolChip value={Boolean(security?.has_password)} yes="Set" no="Not set" />
            </InfoRow>
            <InfoRow label="Two-factor auth">
              <BoolChip value={Boolean(security?.two_factor_enabled)} yes="Enabled" no="Off" />
              {security?.two_factor_enabled_at && <span className="text-xs text-gray-500">since {security.two_factor_enabled_at}</span>}
            </InfoRow>
            <InfoRow label="Linked accounts">
              {security?.linked_accounts?.length
                ? security.linked_accounts.map((provider) => <Pill key={provider} tone="blue">{provider}</Pill>)
                : "—"}
            </InfoRow>
            <InfoRow label="Recovery email">
              {security?.recovery_email ? (
                <>
                  <span className="break-all">{security.recovery_email}</span>
                  <BoolChip value={security.recovery_email_verified} yes="Verified" no="Unverified" />
                </>
              ) : (
                "—"
              )}
            </InfoRow>
          </dl>
        </Card>
        <Card title="Devices & sessions" icon={<ShieldCheck className="h-4 w-4 text-gray-400" />}>
          <dl className="divide-y divide-gray-100">
            <StatRow label="Active sessions" value={user.active_sessions ?? 0} />
            <StatRow label="Push-enabled devices" value={security?.push_devices ?? 0} />
            <StatRow label="Total sign-ins" value={counts.logins ?? 0} />
            <StatRow label="Security events" value={counts.security_events ?? 0} />
          </dl>
        </Card>
      </div>

      <SubTabs
        value={view}
        onChange={setView}
        options={[
          { id: "logins", label: "Sign-in history", count: counts.logins },
          { id: "security_events", label: "Security events", count: counts.security_events },
        ]}
      />

      {view === "logins" ? (
        <InsightList
          key="logins"
          userId={user.id}
          section="logins"
          empty="No sign-ins recorded."
          renderRow={(login) => (
            <RowLayout
              main={<p className="font-medium text-gray-900">{deviceLabel(login.browser, login.device) || "Unknown device"}</p>}
              meta={
                <>
                  <span>{login.login_at}</span>
                  <span>· {knownLocation(login.location) || "Location unknown"}</span>
                  <span className="font-mono">· {login.ip_address || "no IP"}</span>
                </>
              }
              aside={
                <div className="flex gap-1">
                  {login.status && <Pill>{login.status}</Pill>}
                  {login.is_active && <Pill tone="green">active session</Pill>}
                  {login.is_trusted && <Pill tone="blue">trusted</Pill>}
                </div>
              }
            />
          )}
        />
      ) : (
        <InsightList
          key="security_events"
          userId={user.id}
          section="security_events"
          empty="No security events recorded."
          renderRow={(event) => (
            <RowLayout
              main={<p className="font-medium text-gray-900">{event.event_label}</p>}
              meta={
                <>
                  <span>{event.created_at}</span>
                  {event.ip_address && <span className="font-mono">· {event.ip_address}</span>}
                  {event.user_agent && <span className="max-w-[420px] truncate">· {event.user_agent}</span>}
                </>
              }
              aside={<Pill tone={event.severity === "critical" ? "red" : event.severity === "warning" ? "amber" : "gray"}>{event.severity}</Pill>}
            />
          )}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Billing                                                            */
/* ------------------------------------------------------------------ */

export function BillingTab({ user }: { user: AdminUserDetails }) {
  const [view, setView] = useState<"transactions" | "subscriptions" | "boosts">("transactions");
  const counts = user.counts ?? {};
  const sub = user.subscription;

  return (
    <div className="space-y-4">
      <Card title="Current plan" icon={<CreditCard className="h-4 w-4 text-gray-400" />}>
        {sub?.plan_name ? (
          <dl className="grid gap-3 sm:grid-cols-4">
            <div>
              <dt className="text-xs text-gray-500">Plan</dt>
              <dd className="mt-0.5 font-semibold text-gray-900">{sub.plan_name}</dd>
            </div>
            <div>
              <dt className="text-xs text-gray-500">Status</dt>
              <dd className="mt-0.5"><Pill>{sub.status || (sub.is_subscribed ? "active" : "inactive")}</Pill></dd>
            </div>
            <div>
              <dt className="text-xs text-gray-500">Price</dt>
              <dd className="mt-0.5 text-gray-900">{sub.billing_rate ? `${money(sub.billing_rate)} / ${sub.billing_cycle || "period"}` : "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-gray-500">Renewal</dt>
              <dd className="mt-0.5 text-gray-900">
                {sub.cancel_at_period_end ? <span className="font-medium text-amber-700">Cancels at period end</span> : "Renews automatically"}
              </dd>
            </div>
          </dl>
        ) : (
          <p className="text-gray-500">On the free Basic plan.</p>
        )}
        {user.security?.billing_customer_id && (
          <p className="mt-3 text-xs text-gray-500">
            Billing customer ID: <span className="font-mono">{user.security.billing_customer_id}</span>
          </p>
        )}
      </Card>

      <SubTabs
        value={view}
        onChange={setView}
        options={[
          { id: "transactions", label: "Payments", count: counts.transactions },
          { id: "subscriptions", label: "Subscription history", count: counts.subscriptions },
          { id: "boosts", label: "Boost campaigns", count: counts.boosts },
        ]}
      />

      {view === "transactions" && (
        <InsightList
          key="transactions"
          userId={user.id}
          section="transactions"
          empty="No payments yet."
          renderRow={(tx) => (
            <RowLayout
              main={<p className="font-medium text-gray-900">{tx.description}</p>}
              meta={
                <>
                  <span>{tx.paid_at}</span>
                  {tx.card && <span>· {tx.card}</span>}
                  {tx.reference && <span className="font-mono">· {tx.reference}</span>}
                </>
              }
              aside={
                <>
                  <span className="text-sm font-semibold text-gray-900">{money(tx.amount, tx.currency)}</span>
                  <div className="flex gap-1">
                    <Pill>{tx.status}</Pill>
                    {Number(tx.refunded_amount) > 0 && <Pill tone="amber">{`refunded ${money(tx.refunded_amount, tx.currency)}`}</Pill>}
                  </div>
                </>
              }
            />
          )}
        />
      )}
      {view === "subscriptions" && (
        <InsightList
          key="subscriptions"
          userId={user.id}
          section="subscriptions"
          empty="No subscription history."
          renderRow={(s) => (
            <RowLayout
              main={<p className="font-medium text-gray-900">{s.plan_name ?? "Plan"}{s.billing_rate ? ` · ${money(s.billing_rate)} / ${s.billing_cycle}` : ""}</p>}
              meta={
                <>
                  <span>{s.current_period_start ?? s.created_at} → {s.current_period_end ?? s.ends_at ?? "—"}</span>
                  {s.platform && <span className="capitalize">· via {s.store || s.platform}</span>}
                  {s.canceled_at && <span>· canceled {s.canceled_at}</span>}
                </>
              }
              aside={<Pill>{s.status}</Pill>}
            />
          )}
        />
      )}
      {view === "boosts" && (
        <InsightList
          key="boosts"
          userId={user.id}
          section="boosts"
          empty="No boost campaigns."
          renderRow={(b) => (
            <RowLayout
              main={<p className="font-medium text-gray-900">{b.item_title ?? b.item_type}</p>}
              meta={
                <>
                  <span>{b.starts_at ?? "—"} → {b.ends_at ?? "—"}</span>
                  {b.company && <span>· {b.company}</span>}
                  <span>· {b.impressions.toLocaleString()} impressions · {b.clicks.toLocaleString()} clicks</span>
                </>
              }
              aside={
                <>
                  <span className="text-sm font-semibold text-gray-900">{money(b.amount_paid, b.currency)}</span>
                  <Pill>{b.status}</Pill>
                </>
              }
            />
          )}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Business                                                           */
/* ------------------------------------------------------------------ */

export function BusinessTab({ user }: { user: AdminUserDetails }) {
  const [view, setView] = useState<"jobs" | "job_applications" | "products" | "publications">("jobs");
  const counts = user.counts ?? {};
  const company = user.industry;

  const itemRow = (row: Row, title: string) => (
    <RowLayout
      main={<p className="font-medium text-gray-900">{title}</p>}
      meta={
        <>
          {row.reference && <span className="font-mono">{row.reference}</span>}
          {row.company && <span>· {row.company}</span>}
          <span>· {row.created_at}</span>
          {row.views !== undefined && <span>· {Number(row.views).toLocaleString()} views</span>}
          {row.applications !== undefined && <span>· {row.applications} applicants</span>}
        </>
      }
      aside={
        <div className="flex flex-col items-end gap-1">
          <div className="flex gap-1">
            <Pill>{row.status}</Pill>
            {row.is_boosted && <Pill tone="blue">boosted</Pill>}
          </div>
          {row.rejection_reason && <span className="max-w-[240px] truncate text-red-600">{row.rejection_reason}</span>}
        </div>
      }
    />
  );

  return (
    <div className="space-y-4">
      <Card title="Company page" icon={<Building2 className="h-4 w-4 text-gray-400" />}>
        {company ? (
          <dl className="grid gap-3 sm:grid-cols-4">
            <div><dt className="text-xs text-gray-500">Name</dt><dd className="mt-0.5 font-semibold text-gray-900">{company.name}</dd></div>
            <div><dt className="text-xs text-gray-500">Industry</dt><dd className="mt-0.5 capitalize text-gray-900">{company.industry ? String(company.industry).replaceAll("_", " ") : "—"}</dd></div>
            <div><dt className="text-xs text-gray-500">Size</dt><dd className="mt-0.5 text-gray-900">{company.company_size || "—"}</dd></div>
            <div><dt className="text-xs text-gray-500">Website</dt><dd className="mt-0.5 break-all text-gray-900">{company.website || "—"}</dd></div>
          </dl>
        ) : (
          <p className="text-gray-500">This member does not manage a company page.</p>
        )}
      </Card>

      <SubTabs
        value={view}
        onChange={setView}
        options={[
          { id: "jobs", label: "Jobs posted", count: counts.jobs },
          { id: "job_applications", label: "Job applications", count: counts.job_applications },
          { id: "products", label: "Products", count: counts.products },
          { id: "publications", label: "Publications", count: counts.publications },
        ]}
      />

      {view === "jobs" && <InsightList key="jobs" userId={user.id} section="jobs" empty="No jobs posted." renderRow={(row) => itemRow(row, row.title)} />}
      {view === "job_applications" && (
        <InsightList
          key="job_applications"
          userId={user.id}
          section="job_applications"
          empty="No job applications."
          renderRow={(row) => itemRow(row, row.job_title ?? "Job no longer exists")}
        />
      )}
      {view === "products" && <InsightList key="products" userId={user.id} section="products" empty="No products." renderRow={(row) => itemRow(row, row.title)} />}
      {view === "publications" && (
        <InsightList key="publications" userId={user.id} section="publications" empty="No publications." renderRow={(row) => itemRow(row, row.title)} />
      )}
    </div>
  );
}
