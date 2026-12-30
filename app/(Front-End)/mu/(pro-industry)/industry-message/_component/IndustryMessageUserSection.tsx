"use client";

import Search from "@/components/reusable/Search";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  industryMessageSlice,
  useArchiveIndustryMessageMutation,
  useDeleteIndustryConversationMutation,
  useGetIndustryConversationListQuery,
  useLazySearchIndustryUsersQuery,
  useMarkReadIndustryMessageMutation,
  useMarkUnReadIndustryMessageMutation,
  useStartIndustryConversationWithUserMutation,
  useUnarchiveIndustryMessageMutation,
} from "@/feature/slice/message/industryMessageSlice";
import baseApiSlice from "@/feature/slice/baseApi";
import { useGetUserProfileQuery } from "@/feature/slice/user/userSlice";
import type { AppDispatch } from "@/feature/store";
import { subscribeUserChannel } from "@/lib/userChannel";
import { truncateText } from "@/lib/utils";
import emptyImage from "@/public/empty_user.jpg";
import { MessageIcon, VerifyBadgeIcon } from "@/public/svgIcons/Icons";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { Archive, ArchiveRestore, Check, Loader2, ShieldBan, Trash2 } from "lucide-react";
import Image from "next/image";
import {
  useParams,
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { IoMdDoneAll } from "react-icons/io";
import { useDispatch } from "react-redux";
import {
  BlockedUsersModal,
  ConfirmDialog,
  ConversationRowActions,
} from "@/app/(Front-End)/mu/message/_component/MessagingModals";

dayjs.extend(relativeTime);

function IndustryMessageUserSection() {
  const dispatch = useDispatch() as AppDispatch;
  const router = useRouter();
  const params = useParams();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: profileData } = useGetUserProfileQuery("profile");
  const currentUserId = profileData?.user?.id;
  const activeTab = searchParams.get("tab") ?? "all";
  const searchQuery = searchParams.get("search") ?? "";

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [pendingDeleteConv, setPendingDeleteConv] = useState<any>(null);
  const [isDeletingConv, setIsDeletingConv] = useState(false);
  const [showBlockedModal, setShowBlockedModal] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const { data, isLoading } = useGetIndustryConversationListQuery({
    status: activeTab,
    mode: "industry",
    search: searchQuery,
  });

  const [triggerUserSearch, { data: searchResults, isFetching: isSearchFetching }] =
    useLazySearchIndustryUsersQuery();

  const [startConversation, { isLoading: isStartingConv }] =
    useStartIndustryConversationWithUserMutation();
  const [markRead] = useMarkReadIndustryMessageMutation();
  const [markUnRead] = useMarkUnReadIndustryMessageMutation();
  const [archive] = useArchiveIndustryMessageMutation();
  const [unarchive] = useUnarchiveIndustryMessageMutation();
  const [deleteConversation] = useDeleteIndustryConversationMutation();

  useEffect(() => {
    if (!currentUserId) return;

    return subscribeUserChannel(currentUserId, {
      onArchivedIndustryConversationUpdated: () => {
        dispatch(
          baseApiSlice.util.invalidateTags([
            { type: "industryConversationList", id: "archived" },
          ]),
        );
      },
    });
  }, [currentUserId, dispatch]);

  // Search platform users when typing in search bar
  useEffect(() => {
    if (searchQuery.trim().length >= 2) {
      triggerUserSearch(searchQuery.trim());
      setIsDropdownOpen(true);
    } else {
      setIsDropdownOpen(false);
    }
  }, [searchQuery, triggerUserSearch]);

  // Click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const setTab = (tab: string) => {
    const currentParams = new URLSearchParams(searchParams.toString());
    currentParams.set("tab", tab);
    router.replace(`${pathname}?${currentParams.toString()}`, { scroll: false });
  };

  const messageType = [
    { id: 1, name: "all" },
    { id: 2, name: "unread" },
    { id: 3, name: "archived" },
  ];

  const buildConversationHref = (messageId: number) => {
    const query = searchParams.toString();
    return query
      ? `/mu/industry-message/${messageId}?${query}`
      : `/mu/industry-message/${messageId}`;
  };

  const prefetchIndustryMessages = industryMessageSlice.usePrefetch(
    "getIndustryConversationMessages",
  );

  const handlePrefetchConversation = (messageId: number) => {
    if (!messageId || Number(params?.id) === Number(messageId)) return;
    router.prefetch(buildConversationHref(messageId));
    prefetchIndustryMessages(messageId, { ifOlderThan: 30 });
  };

  const handleReadMessage = (messageId: number) => {
    router.push(buildConversationHref(messageId));
  };

  const handleToggleRead = async (msg: any) => {
    try {
      if (msg.unread_count > 0) {
        await markRead(msg.id).unwrap();
      } else {
        await markUnRead(msg.id).unwrap();
        if (Number(params?.id) === Number(msg.id)) {
          const query = searchParams.toString();
          router.push(query ? `/mu/industry-message?${query}` : "/mu/industry-message");
        }
      }
    } catch (error: any) {
      toast.error(error?.data?.message || "Could not update read status.");
    }
  };

  const handleToggleArchive = async (msg: any) => {
    try {
      if (msg.is_archived) {
        await unarchive(msg.id).unwrap();
        toast.success("Chat unarchived.");
      } else {
        await archive(msg.id).unwrap();
        toast.success("Chat archived.");
      }
      if (Number(params?.id) === Number(msg.id)) {
        router.push("/mu/industry-message");
      }
    } catch (error: any) {
      toast.error(error?.data?.message || "Could not update archive status.");
    }
  };

  const handleConfirmDeleteConversation = async () => {
    if (!pendingDeleteConv) return;
    setIsDeletingConv(true);
    try {
      await deleteConversation(pendingDeleteConv.id).unwrap();
      toast.success("Conversation deleted.");
      if (Number(params?.id) === Number(pendingDeleteConv.id)) {
        router.push("/mu/industry-message");
      }
      setPendingDeleteConv(null);
    } catch (error: any) {
      toast.error(error?.data?.message || "Could not delete conversation.");
    } finally {
      setIsDeletingConv(false);
    }
  };

  const handleStartConversation = async (userId: number) => {
    try {
      const response = await startConversation(userId).unwrap();
      setIsDropdownOpen(false);
      const currentParams = new URLSearchParams(searchParams.toString());
      currentParams.delete("search");
      const queryString = currentParams.toString();
      router.push(`/mu/industry-message/${response.data.id}${queryString ? `?${queryString}` : ""}`);
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to start conversation.");
    }
  };

  const searchedUsersList = searchResults?.data || [];

  return (
    <div className="w-full flex flex-col h-[calc(100dvh-92px)] min-h-[220px] md:h-[calc(100dvh-140px)] md:min-h-[480px] md:max-h-[720px] bg-white">
      {/* Sidebar Header: Search + Segmented Filter Tabs */}
      <div className="px-3 pt-3 pb-2.5 border-b border-gray-100 space-y-2.5 bg-white">
        <div ref={searchContainerRef} className="relative">
          <Search
            placeHolder="Search messages or find users..."
            className="rounded-xl! bg-[#F3F5F7]! border-transparent! focus:bg-white! focus:border-primaryColor/40! h-10! py-2!"
          />

          {isDropdownOpen && (
            <div className="absolute top-full left-0 w-full mt-1.5 bg-white border border-gray-200 rounded-xl shadow-xl z-50 overflow-hidden max-h-80 flex flex-col">
            <div className="px-3 py-2 bg-gray-50 border-b border-gray-100 flex justify-between items-center text-xs font-semibold text-gray-500 uppercase tracking-wider">
              <span>Direct Message Users</span>
              {isSearchFetching && (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-primaryColor" />
              )}
            </div>

            <div className="overflow-y-auto flex-1 divide-y divide-gray-100">
              {isSearchFetching && searchedUsersList.length === 0 ? (
                <div className="p-4 text-center text-xs text-gray-400 flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-primaryColor" />
                  Searching users…
                </div>
              ) : searchedUsersList.length > 0 ? (
                searchedUsersList.map((targetUser: any) => (
                  <div
                    key={targetUser.id}
                    onClick={() => handleStartConversation(targetUser.id)}
                    className="p-2.5 flex items-center justify-between gap-3 hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-sm overflow-hidden shrink-0">
                        <Image
                          src={targetUser?.profile_image_url || emptyImage}
                          width={32}
                          height={32}
                          className="w-full h-full object-cover"
                          alt={targetUser?.name || "User"}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {targetUser?.name}
                          </p>
                          {targetUser?.has_premium && (
                            <VerifyBadgeIcon className="w-3.5 h-3.5 text-primaryColor shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-gray-400 truncate">
                          {targetUser?.title || "Mind Unite Member"}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isStartingConv}
                      className="text-primaryColor cursor-pointer hover:bg-primaryColor/10 p-1.5 rounded-full transition-colors shrink-0"
                      title="Direct Message"
                    >
                      <MessageIcon className="w-4 h-4" />
                    </button>
                  </div>
                ))
              ) : (
                <div className="p-4 text-center text-xs text-gray-400">
                  No users found for &quot;{searchQuery}&quot;
                </div>
              )}
            </div>
          </div>
        )}
        </div>

        {/* Status Filter Tabs + Blocked Users */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex-1 flex items-center p-1 rounded-xl bg-[#F3F5F7] gap-0.5 overflow-x-auto scrollbar-hide">
            {messageType.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.name)}
                className={`flex-1 py-1.5 px-3 rounded-lg capitalize text-xs transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === item?.name
                    ? "bg-primaryColor text-white font-semibold shadow-xs"
                    : "text-descriptionColor hover:text-headerColor hover:bg-white/60 font-medium"
                }`}
              >
                {item.name}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setShowBlockedModal(true)}
            aria-label="Manage blocked users"
            title="Blocked users"
            className="p-2 rounded-xl bg-[#F3F5F7] text-gray-500 hover:text-headerColor hover:bg-gray-200/70 transition cursor-pointer shrink-0"
          >
            <ShieldBan className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Industry Conversation List */}
      <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar py-2 px-2 space-y-0.5">
        {isLoading ? (
          <div className="p-6 text-center text-gray-400 text-sm flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-primaryColor" />
            Loading conversations…
          </div>
        ) : data?.data?.length > 0 ? (
          data?.data?.map((msg: any) => {
            const hasUnread = msg?.unread_count > 0;
            return (
              <ContextMenu key={msg.id}>
                <ContextMenuTrigger asChild>
                  <div
                    onClick={() => handleReadMessage(msg.id)}
                    onMouseEnter={() => handlePrefetchConversation(msg.id)}
                    onFocus={() => handlePrefetchConversation(msg.id)}
                    className={`group/row px-2.5 py-2.5 rounded-xl flex items-center cursor-pointer gap-3 text-left transition-all ${
                      Number(params?.id) === msg.id
                        ? "bg-[#E8F6F8] ring-1 ring-[#BDE4EB]/80"
                        : "hover:bg-[#F5F7FA]"
                    }`}
                  >
                    <div className="w-10 h-10 overflow-hidden rounded-full ring-1 ring-black/5 shrink-0">
                      <Image
                        src={msg?.user?.profile_image_url || emptyImage}
                        width={40}
                        height={40}
                        className="w-full h-full object-center object-cover"
                        alt=""
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center gap-1.5">
                        <div className="flex gap-1.5 items-center min-w-0">
                          <p className={`text-sm truncate ${hasUnread ? "font-semibold text-gray-900" : "font-medium"}`}>
                            {msg?.user?.name}
                          </p>
                          {msg?.user?.has_premium && (
                            <VerifyBadgeIcon className="w-3.5 h-3.5 text-primaryColor shrink-0" />
                          )}
                        </div>
                        <span className="text-xs text-gray-400 whitespace-nowrap shrink-0">
                          {msg?.last_message?.created_at
                            ? dayjs(msg.last_message.created_at).fromNow()
                            : ""}
                        </span>
                      </div>
                      <p className={`text-xs flex items-center justify-between gap-1.5 truncate mt-0.5 ${hasUnread ? "text-gray-800 font-medium" : "text-gray-500"}`}>
                        <span className="truncate">
                          {msg.last_message?.message
                            ? truncateText(msg.last_message?.message, 30)
                            : msg.last_message?.type === "audio" ||
                                msg.last_message?.type === "voice"
                              ? "Sent a voice message"
                              : msg.last_message?.type === "file" ||
                                  msg.last_message?.type === "image" ||
                                  msg.last_message?.type === "pdf" ||
                                  msg.last_message?.type === "document" ||
                                  msg.last_message?.type === "archive" ||
                                  msg.last_message?.type === "other"
                                ? "Sent an attachment"
                                : msg.last_message?.type === "video"
                                  ? "Sent a video"
                                  : "No messages yet"}
                        </span>
                        {hasUnread ? (
                          <span className="bg-redColor inline text-white text-xs px-2 rounded-full shrink-0">
                            {msg?.unread_count}
                          </span>
                        ) : msg?.last_message?.is_mine ? (
                          msg?.last_message?.is_seen ? (
                            <Image
                              src={msg?.user?.profile_image_url || emptyImage}
                              width={16}
                              height={16}
                              className="w-4 h-4 rounded-full object-cover shrink-0"
                              alt="Seen"
                              title={msg?.user?.name ? `Seen by ${msg.user.name}` : "Seen"}
                            />
                          ) : (
                            <Check
                              className="w-3.5 h-3.5 text-gray-400 shrink-0"
                              aria-label="Sent"
                            />
                          )
                        ) : null}
                      </p>
                    </div>
                    <ConversationRowActions
                      isArchived={Boolean(msg?.is_archived)}
                      hasUnread={hasUnread}
                      onToggleArchive={() => void handleToggleArchive(msg)}
                      onToggleRead={() => void handleToggleRead(msg)}
                      onRequestDelete={() => setPendingDeleteConv(msg)}
                    />
                  </div>
                </ContextMenuTrigger>

                <ContextMenuContent className="w-48">
                  <ContextMenuItem
                    onSelect={() => void handleToggleArchive(msg)}
                    className="cursor-pointer flex items-center gap-2 text-gray-700"
                  >
                    {msg?.is_archived ? (
                      <>
                        <ArchiveRestore className="w-4 h-4 text-gray-600" />
                        <span>Unarchive Chat</span>
                      </>
                    ) : (
                      <>
                        <Archive className="w-4 h-4 text-gray-600" />
                        <span>Archive Chat</span>
                      </>
                    )}
                  </ContextMenuItem>
                  <ContextMenuItem
                    onSelect={() => void handleToggleRead(msg)}
                    className="cursor-pointer flex items-center gap-2 text-gray-700"
                  >
                    {hasUnread ? (
                      <>
                        <Check className="w-4 h-4 text-gray-600" />
                        <span>Mark as Read</span>
                      </>
                    ) : (
                      <>
                        <IoMdDoneAll className="w-4 h-4 text-gray-600" />
                        <span>Mark as Unread</span>
                      </>
                    )}
                  </ContextMenuItem>
                  <ContextMenuItem
                    onSelect={() => setPendingDeleteConv(msg)}
                    className="cursor-pointer flex items-center gap-2 text-gray-700"
                  >
                    <Trash2 className="w-4 h-4 text-gray-600" />
                    <span>Delete Chat</span>
                  </ContextMenuItem>
                </ContextMenuContent>
              </ContextMenu>
            );
          })
        ) : (
          <div className="p-6 text-center text-gray-400 text-sm">
            No industry conversations found.
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDeleteConv)}
        title="Delete conversation?"
        description={`This will clear chat history with ${pendingDeleteConv?.user?.name || "this user"} from your inbox. They will still keep their copy.`}
        confirmLabel="Delete Chat"
        destructive
        isLoading={isDeletingConv}
        onCancel={() => setPendingDeleteConv(null)}
        onConfirm={() => void handleConfirmDeleteConversation()}
      />

      <BlockedUsersModal
        open={showBlockedModal}
        onClose={() => setShowBlockedModal(false)}
      />
    </div>
  );
}

export default IndustryMessageUserSection;

