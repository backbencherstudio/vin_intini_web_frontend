"use client";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import baseApiSlice from "@/feature/slice/baseApi";
import {
  type AdminNotification,
  type AdminNotificationData,
  useGetAdminNotificationsQuery,
  useGetAdminNotificationUnreadCountQuery,
  useMarkAdminNotificationReadMutation,
  useMarkAllAdminNotificationsReadMutation,
} from "@/feature/slice/admin/notifications/adminNotificationApi";
import { useGetUserProfileQuery } from "@/feature/slice/user/userSlice";
import dayjs from "@/lib/dayjs";
import { subscribeUserChannel } from "@/lib/userChannel";
import { AlertTriangle, AtSign, Bell, CreditCard, Flag, Scale } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { IoMdNotifications } from "react-icons/io";
import { useDispatch } from "react-redux";

/** Fallback refresh when the live connection is down. */
const POLL_INTERVAL_MS = 60_000;

/**
 * Admin bell for every admin notification. Updates live over the admin's
 * private channel and falls back to polling. Opening a notification marks it
 * read and follows its action_url (e.g. a report or the Appeals tab).
 */
export default function AdminNotificationBell() {
  const router = useRouter();
  const dispatch = useDispatch();
  const [open, setOpen] = useState(false);

  const { data: me } = useGetUserProfileQuery("user");
  const adminId: number | undefined = me?.user?.id;

  const { data: countData } = useGetAdminNotificationUnreadCountQuery(undefined, { pollingInterval: POLL_INTERVAL_MS });
  const { data, isLoading, isError, refetch } = useGetAdminNotificationsQuery({ limit: 15 }, { skip: !open });
  const [markRead] = useMarkAdminNotificationReadMutation();
  const [markAllRead, { isLoading: isMarkingAll }] = useMarkAllAdminNotificationsReadMutation();

  const unread = countData?.data?.unread_count ?? 0;
  const notifications = data?.data ?? [];

  useEffect(() => {
    if (!adminId) return;

    return subscribeUserChannel(adminId, {
      onNotification: (payload: Partial<AdminNotificationData>) => {
        if (payload?.audience !== "admin") return;

        // Refresh the bell; report alerts also refresh the queue and the sidebar badge,
        // billing alerts the subscription and transaction screens.
        dispatch(
          baseApiSlice.util.invalidateTags(
            payload.report_id || payload.appeal_id
              ? ["adminNotifications", "userReports"]
              : payload.alert_kind === "billing"
                ? ["adminNotifications", "subscription"]
                : payload.alert_kind === "account"
                  ? ["adminNotifications", "User"]
                  : ["adminNotifications"],
          ),
        );
        toast(payload.title ? `${payload.title}` : "New notification", {
          icon: payload.is_high_priority ? "🚨" : "🔔",
        });
      },
    });
  }, [adminId, dispatch]);

  const openAlert = async (notification: AdminNotification) => {
    setOpen(false);
    if (!notification.is_read) {
      // Navigation should not wait on (or fail because of) the read receipt.
      void markRead(notification.id).unwrap().catch(() => undefined);
    }
    if (notification.data.action_url?.startsWith("/dashboard/")) {
      router.push(notification.data.action_url);
    }
  };

  const handleMarkAll = async () => {
    try {
      await markAllRead().unwrap();
    } catch {
      toast.error("Could not mark notifications as read.");
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
          className="relative rounded-full p-1.5 text-gray-600 transition hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primaryColor cursor-pointer"
        >
          <IoMdNotifications className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-none text-white">
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </button>
      </PopoverTrigger>

      <PopoverContent align="end" sideOffset={8} collisionPadding={8} className="w-[22rem] max-w-[calc(100vw-1rem)] p-0">
        <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
          <p className="text-sm font-semibold text-gray-900">
            Notifications
            {unread > 0 && <span className="ml-1.5 text-xs font-medium text-gray-500">({unread} unread)</span>}
          </p>
          {unread > 0 && (
            <button
              type="button"
              disabled={isMarkingAll}
              onClick={() => void handleMarkAll()}
              className="text-xs font-semibold text-[#04A1B7] hover:underline disabled:opacity-50 cursor-pointer"
            >
              Mark all as read
            </button>
          )}
        </div>

        <div className="max-h-[26rem] overflow-y-auto">
          {isLoading ? (
            <div className="space-y-2 p-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-14 animate-pulse rounded-lg bg-gray-100" />
              ))}
            </div>
          ) : isError ? (
            <div className="px-4 py-8 text-center text-sm text-gray-500">
              Could not load notifications.{" "}
              <button type="button" onClick={() => void refetch()} className="font-semibold text-[#04A1B7] hover:underline cursor-pointer">
                Try again
              </button>
            </div>
          ) : notifications.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <IoMdNotifications className="mx-auto h-8 w-8 text-gray-300" />
              <p className="mt-2 text-sm font-medium text-gray-700">You&apos;re all caught up</p>
              <p className="text-xs text-gray-500">New notifications will show up here.</p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {notifications.map((notification) => (
                <li key={notification.id}>
                  <AlertRow notification={notification} onOpen={() => void openAlert(notification)} />
                </li>
              ))}
            </ul>
          )}
        </div>

      </PopoverContent>
    </Popover>
  );
}

function AlertRow({ notification, onOpen }: { notification: AdminNotification; onOpen: () => void }) {
  const { data } = notification;
  // Known kinds get their own icon; any other admin notification uses the bell.
  const Icon = data.is_high_priority
    ? AlertTriangle
    : data.alert_kind === "appeal"
      ? Scale
      : data.alert_kind === "report"
        ? Flag
        : data.alert_kind === "billing"
          ? CreditCard
          : data.alert_kind === "account"
            ? AtSign
            : Bell;
  const iconStyle = data.is_high_priority
    ? "bg-red-50 text-red-600"
    : data.alert_kind === "appeal"
      ? "bg-amber-50 text-amber-600"
      : data.alert_kind === "billing" && data.billing_event === "payment_failed"
        ? "bg-red-50 text-red-600"
        : data.alert_kind === "billing"
          ? "bg-emerald-50 text-emerald-600"
          : data.alert_kind === "account"
            ? "bg-violet-50 text-violet-600"
            : "bg-[#04A1B7]/10 text-[#04A1B7]";

  return (
    <button
      type="button"
      onClick={onOpen}
      className={`flex w-full gap-3 px-4 py-3 text-left transition hover:bg-gray-50 cursor-pointer ${notification.is_read ? "" : "bg-[#04A1B7]/[0.04]"}`}
    >
      <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${iconStyle}`}>
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className={`truncate text-sm ${notification.is_read ? "font-medium text-gray-700" : "font-semibold text-gray-900"}`}>
            {data.title}
          </span>
          {data.is_high_priority && (
            <span className="shrink-0 rounded bg-red-600 px-1.5 text-[9px] font-bold uppercase tracking-wide text-white">High</span>
          )}
        </span>
        <span className="mt-0.5 line-clamp-2 block text-xs text-gray-600">{data.message}</span>
        <span className="mt-1 block text-[11px] text-gray-400">{dayjs(notification.created_at).fromNow()}</span>
      </span>
      {!notification.is_read && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[#04A1B7]" aria-label="Unread" />}
    </button>
  );
}
