"use client";

import { SafeImage } from "@/app/(Front-End)/_components/adminDashboard/usermanagement/userDetails/UserDetailsUi";
import {
  type AdminGroupMember,
  useGetAdminGroupMembersQuery,
  useGetAdminGroupQuery,
  useRestoreAdminGroupMutation,
  useSuspendAdminGroupMutation,
} from "@/feature/slice/admin/groups/adminGroupApi";
import {
  Ban,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Flag,
  Globe,
  Lock,
  MapPin,
  Newspaper,
  RotateCcw,
  Search,
  ShieldAlert,
  Users,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useAdminInspector } from "./AdminInspectorContext";
import Image from "next/image";
import emptyImage from "@/public/empty_user.jpg";

const errorMessage = (error: unknown, fallback: string) =>
  (error as { data?: { message?: string } })?.data?.message || fallback;

/**
 * A member-created group: who runs it, how active it is, its members, and
 * the suspend / restore control. Suspending hides the group and every post
 * in it from members until restored; the creator is told why.
 */
export default function GroupInspectorView({ groupId }: { groupId: number }) {
  const { openUser } = useAdminInspector();
  const { data, isLoading, isError, refetch } = useGetAdminGroupQuery(groupId);
  const [restoreGroup, { isLoading: isRestoring }] = useRestoreAdminGroupMutation();
  const [suspending, setSuspending] = useState(false);
  const group = data?.data;

  if (isLoading) {
    return (
      <div className="space-y-4 py-1" aria-busy="true">
        <div className="h-24 animate-pulse rounded-xl bg-gray-100" />
        <div className="h-20 animate-pulse rounded-xl bg-gray-100" />
        <div className="h-40 animate-pulse rounded-xl bg-gray-100" />
      </div>
    );
  }

  if (isError || !group) {
    return (
      <div role="alert" className="py-10 text-center text-sm">
        <p className="text-red-600">This group could not be loaded.</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="mt-3 rounded-lg bg-[#04A1B7] px-4 py-2 font-medium text-white hover:bg-[#038A9D] cursor-pointer"
        >
          Try again
        </button>
      </div>
    );
  }

  const restore = async () => {
    try {
      const res = await restoreGroup(group.id).unwrap();
      toast.success(res.message);
    } catch (error) {
      toast.error(errorMessage(error, "Failed to restore the group."));
    }
  };

  const stats = [
    { label: "Members", value: group.counts.active_members, icon: Users },
    { label: "Posts", value: group.counts.posts, icon: Newspaper },
    { label: "Posts (30 days)", value: group.counts.posts_last_30_days, icon: Newspaper },
    { label: "Open reports", value: group.counts.open_reports, icon: Flag, alert: group.counts.open_reports > 0 },
  ];

  return (
    <div className="space-y-5 text-sm">
      {group.is_suspended && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
          <p className="flex items-center gap-1.5 font-semibold">
            <ShieldAlert className="h-3.5 w-3.5" /> Suspended {group.suspended_at_formatted ? `on ${group.suspended_at_formatted}` : ""}
            {group.suspended_by ? ` by ${group.suspended_by.name}` : ""}
          </p>
          <p className="mt-1">
            Hidden from members together with its posts. Only the creator can still open it and see the reason
            {group.suspension_reason ? (
              <>
                : <span className="font-medium">“{group.suspension_reason}”</span>
              </>
            ) : (
              "."
            )}
          </p>
        </div>
      )}

      {suspending && <SuspendGroupForm groupId={group.id} groupName={group.name} onDone={() => setSuspending(false)} />}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-gray-50 text-gray-400">
            <SafeImage src={group.logo_url} alt={group.name} className="object-cover" fallback={<UsersRound className="h-7 w-7" />} />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold text-gray-900">{group.name}</h2>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
              <GroupTypeBadge type={group.type} />
              <span className="rounded-full border border-gray-200 bg-gray-50 px-2 py-0.5 font-medium text-gray-600">
                {group.discoverability === "unlisted" ? "Unlisted" : "Listed in search"}
              </span>
              <span className="text-gray-500">Created {group.created_at_formatted ?? "—"}</span>
            </div>
          </div>
        </div>

        {!suspending &&
          (group.is_suspended ? (
            <button
              type="button"
              disabled={isRestoring}
              onClick={() => void restore()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" /> {isRestoring ? "Restoring…" : "Restore group"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSuspending(true)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
            >
              <Ban className="h-3.5 w-3.5" /> Suspend group
            </button>
          ))}
      </div>

      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className={`rounded-lg border px-3 py-2.5 ${stat.alert ? "border-amber-200 bg-amber-50/70" : "border-gray-100 bg-gray-50/60"}`}
          >
            <dt className="flex items-center gap-1.5 text-xs text-gray-500">
              <stat.icon className="h-3.5 w-3.5" /> {stat.label}
            </dt>
            <dd className={`mt-0.5 text-lg font-semibold tabular-nums ${stat.alert ? "text-amber-800" : "text-gray-900"}`}>
              {stat.value.toLocaleString()}
            </dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap gap-2 text-xs">
        <Link
          href={`/dashboard/post-management?group_id=${group.id}`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 font-semibold text-gray-700 hover:border-[#04A1B7]/40 hover:text-[#04A1B7]"
        >
          <Newspaper className="h-3.5 w-3.5" /> Review this group&apos;s posts
        </Link>
        {!group.is_suspended && (
          <a
            href={group.public_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 font-semibold text-gray-700 hover:border-[#04A1B7]/40 hover:text-[#04A1B7]"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Open on site
          </a>
        )}
      </div>

      {(group.description || group.rules) && (
        <section className="grid gap-4 sm:grid-cols-2">
          {group.description && (
            <div>
              <h3 className="mb-1.5 text-xs font-semibold text-gray-900">About</h3>
              <p className="line-clamp-6 whitespace-pre-line leading-relaxed text-gray-700">{group.description}</p>
            </div>
          )}
          {group.rules && (
            <div>
              <h3 className="mb-1.5 text-xs font-semibold text-gray-900">Group rules</h3>
              <p className="line-clamp-6 whitespace-pre-line leading-relaxed text-gray-700">{group.rules}</p>
            </div>
          )}
        </section>
      )}

      <section className="grid gap-4 sm:grid-cols-2">
        <div>
          <h3 className="mb-2 text-xs font-semibold text-gray-900">Created by</h3>
          {group.creator ? (
            <PersonButton person={group.creator} onClick={() => group.creator && openUser(group.creator.id)} />
          ) : (
            <p className="text-gray-400">No creator on record.</p>
          )}
          {group.admins.filter((admin) => admin.id !== group.creator?.id).length > 0 && (
            <>
              <h3 className="mb-2 mt-3 text-xs font-semibold text-gray-900">Other group admins</h3>
              <div className="space-y-2">
                {group.admins
                  .filter((admin) => admin.id !== group.creator?.id)
                  .map((admin) => (
                    <PersonButton key={admin.id} person={admin} onClick={() => openUser(admin.id)} />
                  ))}
              </div>
            </>
          )}
        </div>
        <div className="space-y-1.5 text-xs">
          <h3 className="mb-2 text-xs font-semibold text-gray-900">Settings</h3>
          {group.location && (
            <p className="flex items-center gap-1.5 text-gray-700">
              <MapPin className="h-3.5 w-3.5 text-gray-400" /> {group.location}
            </p>
          )}
          {group.industry.length > 0 && <p className="text-gray-700">Topics: {group.industry.join(", ")}</p>}
          <p className="text-gray-700">Member invites: {group.allow_member_invites ? "Allowed" : "Admins only"}</p>
          <p className="text-gray-700">Post approval: {group.require_post_approval ? "Required" : "Not required"}</p>
          <p className="text-gray-500">
            {group.counts.banned_members} banned · {group.counts.pending_invitations} pending invitation
            {group.counts.pending_invitations === 1 ? "" : "s"} · {group.counts.hidden_posts} hidden post
            {group.counts.hidden_posts === 1 ? "" : "s"} · {group.counts.reports} report{group.counts.reports === 1 ? "" : "s"} ever
          </p>
        </div>
      </section>

      <GroupMembersList groupId={group.id} />
    </div>
  );
}

export function GroupTypeBadge({ type }: { type: string }) {
  const isPrivate = type === "private";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${
        isPrivate ? "border-violet-200 bg-violet-50 text-violet-700" : "border-sky-200 bg-sky-50 text-sky-700"
      }`}
    >
      {isPrivate ? <Lock className="h-3 w-3" /> : <Globe className="h-3 w-3" />}
      {isPrivate ? "Private" : "Public"}
    </span>
  );
}

function PersonButton({ person, onClick }: { person: { name: string; email?: string | null; profile_image_url?: string | null }; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="group flex items-center gap-2.5 text-left cursor-pointer" title="View user details">
      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gray-100 text-gray-400">
        <SafeImage src={person.profile_image_url} alt="" className="object-cover" fallback={<Image src={emptyImage} alt="" fill sizes="36px" className="object-cover" />} />
      </span>
      <span className="min-w-0">
        <span className="block truncate font-medium text-gray-900 group-hover:text-[#04A1B7] group-hover:underline">{person.name}</span>
        {person.email && <span className="block truncate text-xs text-gray-500">{person.email}</span>}
      </span>
    </button>
  );
}

/** Reason is required (5–1000 chars): the group creator is shown it. */
function SuspendGroupForm({ groupId, groupName, onDone }: { groupId: number; groupName: string; onDone: () => void }) {
  const [reason, setReason] = useState("");
  const [suspendGroup, { isLoading }] = useSuspendAdminGroupMutation();
  const tooShort = reason.trim().length < 5;

  const submit = async () => {
    try {
      const res = await suspendGroup({ id: groupId, reason: reason.trim() }).unwrap();
      toast.success(res.message);
      onDone();
    } catch (error) {
      toast.error(errorMessage(error, "Failed to suspend the group."));
    }
  };

  return (
    <section className="rounded-xl border border-red-200 bg-red-50/40 p-4">
      <h3 className="font-semibold text-gray-900">Suspend “{groupName}”?</h3>
      <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-gray-600">
        <li>The group and all its posts are hidden from members, search and feeds.</li>
        <li>It is frozen: nobody can join, post or invite, and its admins cannot edit it or ban members.</li>
        <li>The creator is notified with the reason below. Open reports on the group are closed.</li>
        <li>Nothing is deleted — you can restore the group at any time.</li>
      </ul>
      <textarea
        autoFocus
        rows={3}
        maxLength={1000}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="e.g. The group is used to share hateful content, which breaks the Community Guidelines."
        aria-label="Suspension reason"
        className="mt-3 w-full rounded-lg border border-gray-200 bg-white p-2.5 text-sm outline-none focus:border-red-300 focus:ring-2 focus:ring-red-100"
      />
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="text-[11px] text-gray-500">{tooShort ? "Reason shown to the creator — at least 5 characters." : `${reason.trim().length}/1000`}</span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={isLoading}
            onClick={onDone}
            className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isLoading || tooShort}
            onClick={() => void submit()}
            className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50 cursor-pointer"
          >
            {isLoading ? "Suspending…" : "Suspend group"}
          </button>
        </div>
      </div>
    </section>
  );
}

function GroupMembersList({ groupId }: { groupId: number }) {
  const { openUser } = useAdminInspector();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | "active" | "banned">("all");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, isFetching, isError } = useGetAdminGroupMembersQuery({
    id: groupId,
    search: search || undefined,
    status,
    page,
    per_page: 8,
  });
  const members = data?.data ?? [];
  const pagination = data?.pagination;

  return (
    <section>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-semibold text-gray-900">
          Members {pagination ? <span className="font-normal text-gray-500">({pagination.total.toLocaleString()})</span> : null}
        </h3>
        <div className="flex items-center gap-2">
          <label className="relative">
            <span className="sr-only">Search members</span>
            <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search members"
              className="h-8 w-44 rounded-md border border-gray-200 pl-7 pr-2 text-xs outline-none focus:border-[#04A1B7] focus:ring-2 focus:ring-[#04A1B7]/15"
            />
          </label>
          <select
            aria-label="Member status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as typeof status);
              setPage(1);
            }}
            className="h-8 rounded-md border border-gray-200 bg-white px-2 text-xs outline-none focus:border-[#04A1B7]"
          >
            <option value="all">All</option>
            <option value="active">Active</option>
            <option value="banned">Banned</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="h-32 animate-pulse rounded-lg bg-gray-100" />
      ) : isError ? (
        <p role="alert" className="text-xs text-red-600">
          Members could not be loaded.
        </p>
      ) : members.length === 0 ? (
        <p className="rounded-lg border border-dashed border-gray-200 py-6 text-center text-xs text-gray-500">No members match.</p>
      ) : (
        <ul className={`divide-y divide-gray-100 rounded-lg border border-gray-100 ${isFetching ? "opacity-60" : ""}`}>
          {members.map((member) => (
            <MemberRow key={member.id} member={member} onOpen={() => openUser(member.id)} />
          ))}
        </ul>
      )}

      {pagination && pagination.last_page > 1 && (
        <div className="mt-2 flex items-center justify-end gap-2 text-xs text-gray-500">
          <span>
            Page {pagination.current_page} of {pagination.last_page}
          </span>
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="inline-flex items-center rounded-md border border-gray-200 bg-white px-2 py-1 disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Prev
          </button>
          <button
            type="button"
            disabled={page >= pagination.last_page}
            onClick={() => setPage((p) => p + 1)}
            className="inline-flex items-center rounded-md border border-gray-200 bg-white px-2 py-1 disabled:opacity-40 cursor-pointer"
          >
            Next <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </section>
  );
}

function MemberRow({ member, onOpen }: { member: AdminGroupMember; onOpen: () => void }) {
  return (
    <li className="flex items-center justify-between gap-3 px-3 py-2">
      <PersonButton person={member} onClick={onOpen} />
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5 text-[11px]">
        {member.is_creator ? (
          <span className="rounded-full bg-[#04A1B7]/10 px-2 py-0.5 font-semibold text-[#04A1B7]">Creator</span>
        ) : member.role === "admin" ? (
          <span className="rounded-full bg-gray-100 px-2 py-0.5 font-semibold text-gray-700">Admin</span>
        ) : null}
        {member.status === "banned" && <span className="rounded-full bg-red-50 px-2 py-0.5 font-semibold text-red-700">Banned</span>}
        {member.is_suspended && <span className="rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-700">Account suspended</span>}
        <span className="text-gray-400">Joined {member.joined_at_formatted ?? "—"}</span>
      </div>
    </li>
  );
}
