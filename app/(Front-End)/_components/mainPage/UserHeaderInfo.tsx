"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLogoutMutation } from "@/feature/slice/auth/authSlice";
import baseApiSlice from "@/feature/slice/baseApi";
import {
  messageSlice,
  useGetUnreadMessagesCountQuery,
} from "@/feature/slice/message/messageSlice";
import {
  industryMessageSlice,
  useGetIndustryUnreadMessagesCountQuery,
} from "@/feature/slice/message/industryMessageSlice";
import { useGetNotificationCountQuery } from "@/feature/slice/notifications/notificationSlice";
import { onboardingReset } from "@/feature/slice/onboarding/onboardingSlice";
import { resetPostComposeState } from "@/feature/slice/postCompose/postComposeSlice";
import { useGetUserProfileQuery } from "@/feature/slice/user/userSlice";
import { persistor } from "@/feature/store";
import { disconnectEcho } from "@/lib/echo";
import {
  getInvalidationTagsForNotification,
  getRealtimeNotificationPopupMeta,
} from "@/lib/notificationUtils";
import { subscribeUserChannel } from "@/lib/userChannel";
import { clearToken } from "@/lib/token";
import emptyImage from "@/public/empty_user.jpg";
import { ShieldCheck } from "lucide-react";
import {
  CompanyIcon,
  DashboardIcon,
  LogoutIcon,
  MessageIcon,
  NotificationIcon,
  PublicationsMenueIcon,
  MenueArrowDownIcon,
  BillingIcon,
  SettingIcon,
  SingleUserIcon,
  UserCircleIcon,
} from "@/public/svgIcons/Icons";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { FaCrown } from "react-icons/fa";
import { useDispatch, useStore } from "react-redux";

function UserHeaderInfo() {
  const { data: userProfileData } = useGetUserProfileQuery("user");
  const [logout] = useLogoutMutation();
  const dispatch = useDispatch();
  const reduxStore = useStore();

  const [unreadCount, setUnreadCount] = useState(0);
  const [industryUnreadCount, setIndustryUnreadCount] = useState(0);
  const [industryOwnerUnreadCount, setIndustryOwnerUnreadCount] = useState(0);
  const [newMessagePopup, setNewMessagePopup] = useState<{
    key: number;
    sender: string;
    subtitle?: string;
    image: string | StaticImageData;
    text: string;
    href: string;
  } | null>(null);
  const [newNotificationPopup, setNewNotificationPopup] = useState<{
    key: number;
    sender: string;
    image: string | null;
    text: string;
    href: string;
    isSystem: boolean;
  } | null>(null);
  const popupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notifPopupTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasCompany = Boolean(
    userProfileData?.industry?.has_company ||
      userProfileData?.industry?.company?.id
  );
  const {
    data: unreadMessagesCountData,
    fulfilledTimeStamp: unreadCountFulfilledAt,
  } = useGetUnreadMessagesCountQuery("unreadMessagesCount");
  const {
    data: industryUnreadCountData,
    fulfilledTimeStamp: industryUnreadFulfilledAt,
  } = useGetIndustryUnreadMessagesCountQuery(
    { mode: "user" },
    { skip: !userProfileData?.user?.id },
  );
  const {
    data: industryOwnerUnreadCountData,
    fulfilledTimeStamp: industryOwnerUnreadFulfilledAt,
  } = useGetIndustryUnreadMessagesCountQuery(
    { mode: "industry" },
    { skip: !userProfileData?.user?.id || !hasCompany },
  );

  useEffect(() => {
    if (userProfileData?.success) {
      dispatch(onboardingReset());
    }
  }, [userProfileData?.success, dispatch]);

  const router = useRouter();
  const patheName = usePathname();
  const pathnameRef = useRef(patheName);
  useEffect(() => {
    pathnameRef.current = patheName;
  }, [patheName]);

  const { data: notificationCountData } =
    useGetNotificationCountQuery("notificationCount");

  useEffect(() => {
    const convCount = unreadMessagesCountData?.data?.unread_conversation_count;
    if (typeof convCount === "number") {
      setUnreadCount(convCount);
    }
  }, [unreadMessagesCountData, unreadCountFulfilledAt]);

  useEffect(() => {
    const convCount = industryUnreadCountData?.data?.unread_conversation_count;
    if (typeof convCount === "number") {
      setIndustryUnreadCount(convCount);
    }
  }, [industryUnreadCountData, industryUnreadFulfilledAt]);

  useEffect(() => {
    const convCount =
      industryOwnerUnreadCountData?.data?.unread_conversation_count;
    if (typeof convCount === "number") {
      setIndustryOwnerUnreadCount(convCount);
    } else if (!hasCompany) {
      setIndustryOwnerUnreadCount(0);
    }
  }, [hasCompany, industryOwnerUnreadCountData, industryOwnerUnreadFulfilledAt]);

  useEffect(() => {
    const userId = userProfileData?.user?.id;
    if (!userId) return;

    const showIncomingPopup = (
      sender: string,
      image: string | StaticImageData,
      lastMessage: any,
      href = "/mu/message",
      subtitle?: string,
    ) => {
      if (!lastMessage) return;
      const text = lastMessage?.message
        ? lastMessage.message
        : lastMessage?.type === "audio" || lastMessage?.type === "voice"
          ? "Sent a voice message"
          : lastMessage?.type === "file" ||
              lastMessage?.type === "video" ||
              lastMessage?.type === "image" ||
              lastMessage?.type === "pdf" ||
              lastMessage?.type === "document" ||
              lastMessage?.type === "archive" ||
              lastMessage?.type === "other"
            ? "Sent an attachment"
            : "You have a new message";
      setNewMessagePopup({
        key: Date.now(),
        sender: sender || "New message",
        subtitle,
        image: image || emptyImage,
        text,
        href,
      });
      if (popupTimerRef.current) clearTimeout(popupTimerRef.current);
      popupTimerRef.current = setTimeout(() => {
        setNewMessagePopup(null);
        popupTimerRef.current = null;
      }, 4000);
    };

    const isViewingAnyPath = (prefixes: string[], convId: any) =>
      convId != null &&
      prefixes.some((prefix) => pathnameRef.current === `${prefix}/${convId}`);

    const syncSeenState = (
      slice: typeof messageSlice | typeof industryMessageSlice,
      endpointName: "getConversationList" | "getIndustryConversationList",
      listTag: "conversationList" | "industryConversationList",
      messageTagType: "message" | "industryMessage",
      activePathPrefixes: string[],
      data: any,
    ) => {
      if (Number(data?.reader_id) === Number(userId)) {
        dispatch(baseApiSlice.util.invalidateTags([listTag]));
        return;
      }

      const convId = Number(data?.conversation_id);
      const lastReadId = Number(data?.last_read_message_id ?? 0);
      const viewingThisChat = isViewingAnyPath(activePathPrefixes, data?.conversation_id);

      if (convId && lastReadId) {
        const invalidated = baseApiSlice.util.selectInvalidatedBy(
          reduxStore.getState() as any,
          [listTag],
        );
        for (const entry of invalidated) {
          if (entry.endpointName === endpointName) {
            dispatch(
              (slice.util.updateQueryData as any)(
                endpointName,
                entry.originalArgs,
                (draft: any) => {
                  const row = draft?.data?.find(
                    (conv: any) => Number(conv?.id) === convId,
                  );
                  if (
                    row?.last_message?.is_mine &&
                    Number(row.last_message.id) <= lastReadId
                  ) {
                    row.last_message.is_seen = true;
                  }
                },
              ),
            );
          }
        }
      }

      const tags: any[] = [listTag];
      if (!viewingThisChat && data?.conversation_id) {
        tags.push({ type: messageTagType, id: String(data.conversation_id) });
      }
      dispatch(baseApiSlice.util.invalidateTags(tags));
    };

    const unsubscribe = subscribeUserChannel(userId, {
      onConversationUpdated: (data: any) => {
        const viewingThisChat =
          data?.conversation_id != null &&
          pathnameRef.current === `/mu/message/${data.conversation_id}`;
        const isTabVisible =
          typeof document === "undefined" || document.visibilityState === "visible";

        // Skip stale server unread count broadcasts when this exact chat is open and visible;
        // the active view handles marking read and refetches the true server unread total.
        if (
          !(viewingThisChat && isTabVisible) &&
          typeof data?.unread_conversation_count === "number"
        ) {
          setUnreadCount(data.unread_conversation_count);
        }

        const tags: any[] = ["conversationList"];
        if (!viewingThisChat && data?.conversation_id && data?.last_message) {
          tags.push({ type: "message", id: String(data.conversation_id) });
        }
        dispatch(baseApiSlice.util.invalidateTags(tags));

        if (!viewingThisChat && data?.user && data?.last_message) {
          showIncomingPopup(
            data.user?.name,
            data.user?.profile_image_url,
            data.last_message,
            `/mu/message/${data.conversation_id}`,
          );
        }
      },
      onConversationRead: (data: any) => {
        syncSeenState(
          messageSlice,
          "getConversationList",
          "conversationList",
          "message",
          ["/mu/message"],
          data,
        );
      },
      onIndustryConversationUpdated: (data: any) => {
        const viewingThisChat = isViewingAnyPath(
          ["/mu/industry-message", "/mu/message/company"],
          data?.conversation_id,
        );
        const isTabVisible =
          typeof document === "undefined" || document.visibilityState === "visible";

        const tags: any[] = ["industryConversationList"];
        if (!viewingThisChat && data?.conversation_id && data?.last_message) {
          tags.push({ type: "industryMessage", id: String(data.conversation_id) });
        }
        dispatch(baseApiSlice.util.invalidateTags(tags));

        const scope =
          data?.scope ||
          (data?.last_message?.sender_type === "user"
            ? "industry"
            : data?.last_message?.sender_type === "industry"
              ? "user"
              : null);

        if (
          !(viewingThisChat && isTabVisible) &&
          typeof data?.unread_conversation_count === "number"
        ) {
          if (scope === "industry" && hasCompany) {
            setIndustryOwnerUnreadCount(data.unread_conversation_count);
          } else if (scope === "user") {
            setIndustryUnreadCount(data.unread_conversation_count);
          }
        }

        if (!viewingThisChat && data?.last_message) {
          if (data.last_message.sender_type === "industry") {
            showIncomingPopup(
              data?.industry?.name || "Company Message",
              data?.industry?.logo || emptyImage,
              data.last_message,
              `/mu/message/company/${data.conversation_id}`,
            );
          } else if (data.last_message.sender_type === "user" && hasCompany) {
            showIncomingPopup(
              data?.user?.name || "New Inquiry",
              data?.user?.profile_image_url || emptyImage,
              data.last_message,
              `/mu/industry-message/${data.conversation_id}`,
              data?.industry?.name ? `to ${data.industry.name}` : "Company Inbox",
            );
          }
        }
      },
      onIndustryConversationRead: (data: any) => {
        syncSeenState(
          industryMessageSlice,
          "getIndustryConversationList",
          "industryConversationList",
          "industryMessage",
          ["/mu/industry-message", "/mu/message/company"],
          data,
        );
      },
      onNotification: (data: any) => {
        dispatch(
          baseApiSlice.util.invalidateTags(
            getInvalidationTagsForNotification(data) as any,
          ),
        );

        if (pathnameRef.current === "/mu/notification") {
          return;
        }

        const meta = getRealtimeNotificationPopupMeta(data);
        if (!meta) return;

        setNewMessagePopup(null);
        setNewNotificationPopup({
          key: Date.now(),
          ...meta,
        });
        if (notifPopupTimerRef.current) {
          clearTimeout(notifPopupTimerRef.current);
        }
        notifPopupTimerRef.current = setTimeout(() => {
          setNewNotificationPopup(null);
          notifPopupTimerRef.current = null;
        }, 4500);
      },
      onBlockUpdated: () => {
        dispatch(
          baseApiSlice.util.invalidateTags([
            "Safety",
            "conversationList",
            "industryConversationList",
            { type: "message", id: "LIST" },
            { type: "industryMessage", id: "LIST" },
          ]),
        );
      },
    });

    return () => {
      unsubscribe();
      if (popupTimerRef.current) clearTimeout(popupTimerRef.current);
      if (notifPopupTimerRef.current) clearTimeout(notifPopupTimerRef.current);
    };
  }, [dispatch, hasCompany, reduxStore, userProfileData?.user?.id]);

  const totalUnreadMessages =
    unreadCount + industryUnreadCount + industryOwnerUnreadCount;

  const handleLogout = async () => {
    try {
      await logout().unwrap();
    } catch (error) {
      console.error("Error occurred while logging out:", error);
    } finally {
      try {
        localStorage.removeItem("mu_user_tier");
      } catch {
        // ignore
      }
      disconnectEcho();
      await clearToken();
      router.replace("/login");
      dispatch(baseApiSlice.util.resetApiState());
      dispatch(onboardingReset());
      dispatch(resetPostComposeState());
      await persistor?.purge();
    }
  };
  const isMessagePage = patheName.startsWith("/mu/message");
  const isNotificationPage = patheName === "/mu/notification";

  // Track cached tier from localStorage to eliminate any flash during page transition / loading
  const [cachedTier, setCachedTier] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      try {
        return localStorage.getItem("mu_user_tier");
      } catch {
        return null;
      }
    }
    return null;
  });

  const isLoaded = Boolean(userProfileData?.user || userProfileData?.success);

  const isIndustry = isLoaded
    ? userProfileData?.subscription?.plan_type === "industry" || hasCompany
    : cachedTier === "industry";
  const isPremium = isLoaded
    ? !isIndustry &&
      (userProfileData?.subscription?.plan_type === "premium" ||
        Boolean(userProfileData?.subscription?.is_subscribed))
    : cachedTier === "premium";
  // After a Premium plan ends the member can still open their publications (to see or delete them).
  const showPublications =
    isPremium ||
    (isLoaded && !isIndustry && Number(userProfileData?.my_publications_count ?? 0) > 0);

  useEffect(() => {
    if (isLoaded) {
      const activeTier = isIndustry
        ? "industry"
        : isPremium
          ? "premium"
          : "basic";
      try {
        localStorage.setItem("mu_user_tier", activeTier);
      } catch {
        // ignore
      }
      setCachedTier(activeTier);
    }
  }, [isLoaded, isIndustry, isPremium]);

  const userTierConfig = isIndustry
    ? {
        label: "Industry Pro",
        borderClass: "border-[#FACC15]",
        ringGradient: null,
        badgeClass: "bg-[#FACC15]/20 border border-[#FACC15]/50 text-[#854D0E] font-semibold",
        iconColor: "text-[#CA8A04]",
        isCrown: true,
      }
    : isPremium
    ? {
        label: "Premium User",
        borderClass: "border-purple-600",
        ringGradient: null,
        badgeClass: "bg-purple-50 border border-purple-200 text-purple-700",
        iconColor: "text-purple-600",
        isCrown: true,
      }
    : {
        label: "Basic User",
        borderClass: "border-[#1BAABE]",
        ringGradient: null,
        badgeClass: "bg-[#1BAABE]/10 border border-[#1BAABE]/30 text-[#1BAABE]",
        iconColor: "text-[#1BAABE]",
        isCrown: false,
      };

  return (
    <div>
      <div className="flex items-center gap-2 lg:gap-5 justify-end w-full">
        <div className="flex items-center gap-3 sm:gap-4 lg:gap-5 justify-between">
          {isIndustry && hasCompany && userProfileData?.industry?.company?.id && (
            <>
              <Link
                href={`/mu/industry-profile/${userProfileData?.industry?.company?.id}`}
                title="Industry Dashboard"
                aria-label="Industry Dashboard"
                className={`hidden min-[1132px]:flex w-fit flex-col items-center gap-1 whitespace-nowrap text-sm transition hover:text-headerColor ${
                  patheName.startsWith("/mu/industry-profile")
                    ? "text-headerColor"
                    : "text-grayColor1"
                }`}
              >
                <DashboardIcon className="h-4.5 w-4.5 shrink-0" />
                <span>Dashboard</span>
              </Link>
              <span
                className="hidden min-[1132px]:block h-7 w-px bg-gray-200"
                aria-hidden="true"
              />
            </>
          )}
          {showPublications && (
            <>
              <Link
                href="/mu/premium/publications"
                title="Publications"
                aria-label="Publications"
                className={`hidden min-[1132px]:flex w-fit flex-col items-center gap-1 whitespace-nowrap text-sm transition hover:text-headerColor ${
                  patheName.startsWith("/mu/premium/publications")
                    ? "text-headerColor"
                    : "text-grayColor1"
                }`}
              >
                <PublicationsMenueIcon className="h-4.5 w-4.5 shrink-0" />
                <span>Publications</span>
              </Link>
              <span
                className="hidden min-[1132px]:block h-7 w-px bg-gray-200"
                aria-hidden="true"
              />
            </>
          )}
          <div className="relative flex items-center">
            {!isNotificationPage && newNotificationPopup && (
              <div
                key={newNotificationPopup.key}
                role="button"
                tabIndex={0}
                onClick={() => {
                  const targetHref = newNotificationPopup.href || "/mu/notification";
                  setNewNotificationPopup(null);
                  router.push(targetHref);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    const targetHref = newNotificationPopup.href || "/mu/notification";
                    setNewNotificationPopup(null);
                    router.push(targetHref);
                  }
                }}
                className="animate-pop-in absolute top-full right-0 mt-2 z-50 w-64 rounded-lg bg-white shadow-lg border border-gray-100 p-3 cursor-pointer hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-start gap-2.5">
                  <div className="w-10 h-10 shrink-0 overflow-hidden rounded-full border border-primaryColor/40 flex items-center justify-center bg-bgColor">
                    {newNotificationPopup.isSystem ? (
                      <div className="w-full h-full bg-[#e8f8f9] text-primaryColor flex items-center justify-center">
                        <ShieldCheck className="w-5 h-5 text-primaryColor" />
                      </div>
                    ) : (
                      <Image
                        src={newNotificationPopup.image || emptyImage}
                        width={150}
                        height={150}
                        unoptimized
                        className="rounded-full w-full h-full object-center object-cover"
                        alt=""
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-headerColor truncate">
                      {newNotificationPopup.sender}{" "}
                      <span className="inline-block w-2 h-2 rounded-full bg-primaryColor"></span>
                    </p>
                    <p className="text-xs text-gray-600 line-clamp-2 mt-0.5 wrap-break-words">
                      {newNotificationPopup.text}
                    </p>
                  </div>
                </div>
              </div>
            )}
            <Link
              href={`/mu/notification`}
              className="relative flex justify-center items-center "
            >
              {notificationCountData?.data?.unread_count > 0 && (
                <span className="absolute -top-2 -right-2 flex justify-center items-center text-[0.625rem] w-4 h-4 text-whiteColor rounded-full bg-redColor">
                  {notificationCountData?.data?.unread_count > 99
                    ? "99+"
                    : notificationCountData?.data?.unread_count}
                </span>
              )}
              <NotificationIcon className="text-grayColor1" />
            </Link>
          </div>
          <div className="relative flex items-center">
            {!isMessagePage && newMessagePopup && (
              <div
                key={newMessagePopup.key}
                role="button"
                tabIndex={0}
                onClick={() => {
                  const targetHref = newMessagePopup.href || "/mu/message";
                  setNewMessagePopup(null);
                  router.push(targetHref);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    const targetHref = newMessagePopup.href || "/mu/message";
                    setNewMessagePopup(null);
                    router.push(targetHref);
                  }
                }}
                className="animate-pop-in absolute top-full right-0 mt-2 z-50 w-64 rounded-lg bg-white shadow-lg border border-gray-100 p-3 cursor-pointer hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-start gap-2.5">
                  <div className="w-10 h-10 shrink-0 overflow-hidden rounded-sm">
                    <Image
                      src={newMessagePopup?.image}
                      width={150}
                      height={150}
                      unoptimized
                      className="rounded-sm w-full border border-primaryColor h-full object-center object-cover"
                      alt=""
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-headerColor truncate">
                      {newMessagePopup.sender}{" "}
                      <span className="inline-block w-2 h-2 rounded-full bg-green-600"></span>
                    </p>
                    {newMessagePopup.subtitle && (
                      <p className="text-[11px] font-medium text-primaryColor truncate">
                        {newMessagePopup.subtitle}
                      </p>
                    )}
                    <p className="text-xs text-gray-500 line-clamp-2 mt-0.5 wrap-break-words">
                      {newMessagePopup.text}
                    </p>
                  </div>
                </div>
              </div>
            )}
            <Link
              href="/mu/message"
              className="flex justify-center relative items-center"
            >
              {totalUnreadMessages > 0 && (
                <span className="absolute -top-2 -right-2 flex justify-center items-center text-[0.625rem] w-4 h-4 text-whiteColor rounded-full bg-redColor">
                  {totalUnreadMessages > 99 ? "99+" : totalUnreadMessages}
                </span>
              )}
              <MessageIcon className="text-grayColor1" />
            </Link>
          </div>

          <div className="  relative sm:ml-0">
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild className="cursor-pointer">
                <div className="group flex gap-1.5 items-center">
                  <div className="flex items-center rounded-full cursor-pointer hover:opacity-90">
                    {userTierConfig.ringGradient ? (
                      <div
                        className="w-8.5 h-8.5 lg:w-11 lg:h-11 rounded-full p-[2.5px] lg:p-[3px] shadow-xs flex items-center justify-center shrink-0"
                        style={{ background: userTierConfig.ringGradient }}
                      >
                        <div className="w-full h-full rounded-full overflow-hidden bg-white">
                          <Image
                            src={
                              userProfileData?.user?.profile_image_url || emptyImage
                            }
                            alt="Admin Avatar"
                            width={150}
                            height={150}
                            unoptimized
                            className="rounded-full w-full object-cover h-full"
                          />
                        </div>
                      </div>
                    ) : (
                      <div
                        className={`w-8.5 h-8.5 lg:w-11 lg:h-11 border-[3px] lg:border-[3.5px] ${userTierConfig.borderClass} rounded-full overflow-hidden shadow-xs`}
                      >
                        <Image
                          src={
                            userProfileData?.user?.profile_image_url || emptyImage
                          }
                          alt="Admin Avatar"
                          width={150}
                          height={150}
                          unoptimized
                          className="rounded-full w-full object-cover h-full"
                        />
                      </div>
                    )}
                  </div>

                  {/*
                    Same caret as the Network menus, flipped while open. Those menus stack an
                    18px icon, a 4px gap and a 20px label, so their caret sits 11px below the
                    header's centre line; drop this one by the same amount where they show.
                  */}
                  <button
                    type="button"
                    aria-label="Open account menu"
                    className="cursor-pointer flex items-center min-[1132px]:translate-y-[11px]"
                  >
                    <MenueArrowDownIcon className="h-3 w-3 text-grayColor1 transition-transform duration-200 group-hover:text-headerColor group-data-[state=open]:rotate-180 group-data-[state=open]:text-headerColor" />
                  </button>
                </div>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                className="w-60 border border-gray-200 bg-white p-3 text-gray-900 shadow-xl"
              >
                <div className="">
                  <div className="flex items-center gap-2 border-b border-gray-200 pb-2">
                    {userTierConfig.ringGradient ? (
                      <div
                        className="h-13 w-13 shrink-0 rounded-full p-[3.5px] shadow-xs flex items-center justify-center"
                        style={{ background: userTierConfig.ringGradient }}
                      >
                        <div className="w-full h-full rounded-full overflow-hidden bg-white">
                          <Image
                            src={
                              userProfileData?.user?.profile_image_url || emptyImage
                            }
                            alt="Admin Avatar"
                            width={150}
                            height={150}
                            className="rounded-full object-cover w-full h-full"
                          />
                        </div>
                      </div>
                    ) : (
                      <div
                        className={`h-13 w-13 shrink-0 overflow-hidden rounded-full border-[4px] ${userTierConfig.borderClass} shadow-xs`}
                      >
                        <Image
                          src={
                            userProfileData?.user?.profile_image_url || emptyImage
                          }
                          alt="Admin Avatar"
                          width={150}
                          height={150}
                          className="rounded-full object-cover w-full h-full"
                        />
                      </div>
                    )}
                    <div>
                      <p className="mb-1 pl-1 text-base font-semibold text-gray-900">
                        {userProfileData?.user?.first_name +
                          " " +
                          userProfileData?.user?.last_name || "Vin Intini"}
                      </p>
                      <div
                        className={`inline-flex items-center justify-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold capitalize tracking-wide ${userTierConfig.badgeClass}`}
                      >
                        {userTierConfig.isCrown ? (
                          <FaCrown
                            size={14}
                            className={userTierConfig.iconColor}
                          />
                        ) : (
                          <SingleUserIcon className={`h-3.5 w-3.5 ${userTierConfig.iconColor}`} />
                        )}
                        <span>{userTierConfig.label}</span>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="space-y-0.5 py-1.5">
                  <DropdownMenuItem asChild>
                    <Link
                      href={`/mu/profile`}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-sm px-2 py-1 text-gray-800 hover:bg-gray-100 hover:text-gray-950"
                    >
                      <UserCircleIcon className="h-5 w-5 text-grayColor1" />
                      Profile
                    </Link>
                  </DropdownMenuItem>

                  <DropdownMenuItem asChild>
                    <Link
                      href={`/mu/settings/general`}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-sm px-2 py-1 text-gray-800 hover:bg-gray-100 hover:text-gray-950"
                    >
                      <SettingIcon className="h-5 w-5 text-grayColor1" />
                      Settings
                    </Link>
                  </DropdownMenuItem>

                  <DropdownMenuItem asChild>
                    <Link
                      href={`/mu/settings/billing-history`}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-sm px-2 py-1 text-gray-800 hover:bg-gray-100 hover:text-gray-950"
                    >
                      <BillingIcon className="h-5 w-5 text-grayColor1" />
                      Billing History
                    </Link>
                  </DropdownMenuItem>
                  {(isPremium ||
                    (!hasCompany &&
                      Number(userProfileData?.my_publications_count ?? 0) >
                        0)) && (
                    <DropdownMenuItem asChild>
                      <Link
                        href={`/mu/premium/publications`}
                        className="flex w-full cursor-pointer items-center gap-2 rounded-sm px-2 py-1 text-gray-800 hover:bg-gray-100 hover:text-gray-950"
                      >
                        <PublicationsMenueIcon className="h-5 w-5 text-grayColor1" />
                        Publications
                      </Link>
                    </DropdownMenuItem>
                  )}

                  {hasCompany && (
                    <DropdownMenuItem asChild>
                      <Link
                        href={`/mu/industry-profile/${userProfileData?.industry?.company?.id}`}
                        className="flex w-full cursor-pointer items-center gap-2 rounded-sm px-2 py-1 text-gray-800 hover:bg-gray-100 hover:text-gray-950"
                      >
                        <DashboardIcon className="h-5 w-5 text-grayColor1" />
                        Industry Dashboard
                      </Link>
                    </DropdownMenuItem>
                  )}
                  {!hasCompany && !isPremium && (
                    <DropdownMenuItem asChild>
                      <Link
                        href={
                          !isIndustry
                            ? `/mu/subscription?billing=monthly&plan_type=industry`
                            : `/mu/create-company-page/`
                        }
                        className="flex w-full cursor-pointer items-center gap-2 rounded-sm px-2 py-1 text-gray-800 hover:bg-gray-100 hover:text-gray-950"
                      >
                        <CompanyIcon className="h-5 w-5 text-grayColor1" />
                        Create a Company Page
                      </Link>
                    </DropdownMenuItem>
                  )}
                </div>
                <div className="border-t border-gray-200 pt-2">
                  <button
                    onClick={handleLogout}
                    className="group flex w-full cursor-pointer items-center gap-2 px-2 py-1 font-semibold text-gray-800 hover:bg-redColor/8 hover:text-redColor"
                  >
                    <LogoutIcon className="h-4 w-4 group-hover:text-redColor group-hover:fill-redColor" />
                    Log Out
                  </button>
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </div>
  );
}

export default UserHeaderInfo;
