"use client";

import Search from "@/components/reusable/Search";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { useGetMyConnectionsQuery } from "@/feature/slice/connect/connectSlice";
import {
  messageSlice,
  useArchiveMessageMutation,
  useDeleteConversationMutation,
  useGetConversationListQuery,
  useMarkReadMessageMutation,
  useMarkUnReadMessageMutation,
  useStartConversationMutation,
  useUnarchiveMessageMutation,
} from "@/feature/slice/message/messageSlice";
import {
  industryMessageSlice,
  useArchiveIndustryMessageMutation,
  useDeleteIndustryConversationMutation,
  useGetIndustryConversationListQuery,
  useGetIndustryUnreadMessagesCountQuery,
  useMarkReadIndustryMessageMutation,
  useMarkUnReadIndustryMessageMutation,
  useUnarchiveIndustryMessageMutation,
} from "@/feature/slice/message/industryMessageSlice";
import { useGetUserProfileQuery } from "@/feature/slice/user/userSlice";
import baseApiSlice from "@/feature/slice/baseApi";
import { subscribeUserChannel } from "@/lib/userChannel";
import type { AppDispatch } from "@/feature/store";
import { truncateText } from "@/lib/utils";
import emptyImage from "@/public/empty_user.jpg";
import { MessageIcon, VerifyBadgeIcon } from "@/public/svgIcons/Icons";
import dayjs from "dayjs";
import {
  Archive,
  ArchiveRestore,
  ArrowRight,
  Building2,
  Check,
  Loader2,
  ShieldBan,
  Trash2,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
  useParams,
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { IoMdDoneAll } from "react-icons/io";
import { useDispatch } from "react-redux";
import {
  BlockedUsersModal,
  ConfirmDialog,
  ConversationRowActions,
} from "./MessagingModals";

function MessageUserSection() {
  const dispatch = useDispatch() as AppDispatch;
  const router = useRouter();
  const params = useParams();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: profileData } = useGetUserProfileQuery("profile");
  const currentUserId = profileData?.user?.id;
  const ownCompany = profileData?.industry?.company;
  const hasCompany = Boolean(
    profileData?.industry?.has_company || ownCompany?.id,
  );
  const { data: industryOwnerUnreadData } =
    useGetIndustryUnreadMessagesCountQuery(
      { mode: "industry" },
      { skip: !hasCompany || !currentUserId },
    );
  const industryOwnerUnreadCount = Number(
    industryOwnerUnreadData?.data?.unread_conversation_count ?? 0,
  );
  const activeTab = searchParams.get("tab") ?? "all";
  const searchQuery = searchParams.get("search") ?? "";
  const isCompaniesTab = activeTab === "companies";
  const isCompanyRoute = pathname.startsWith("/mu/message/company/");
  const [pendingDeleteConv, setPendingDeleteConv] = useState<any>(null);
  const [isDeletingConv, setIsDeletingConv] = useState(false);
  const [showBlockedModal, setShowBlockedModal] = useState(false);

  // Popup open/close state & ref for click-outside handling
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const { data } = useGetConversationListQuery(
    { status: activeTab, search: searchQuery },
    {
      skip: isCompaniesTab || activeTab === null,
    },
  );

  const {
    data: industryConversationsData,
    isLoading: isIndustryListLoading,
  } = useGetIndustryConversationListQuery(
    {
      mode: "user",
      status: isCompaniesTab ? "all" : activeTab,
      search: searchQuery,
    },
    { skip: activeTab === null },
  );

  // Fetch connections based on search query
  const { data: searchResults, isFetching: isSearchFetching } =
    useGetMyConnectionsQuery(
      { query: `?search=${encodeURIComponent(searchQuery)}&page=1&limit=10` },
      { skip: !searchQuery },
    );

  const [startConversation, { isLoading: isStartingConv }] =
    useStartConversationMutation();
  const [markReadMessage] = useMarkReadMessageMutation();
  const [markUnReadMessage] = useMarkUnReadMessageMutation();
  const [archiveMessage] = useArchiveMessageMutation();
  const [unarchiveMessage] = useUnarchiveMessageMutation();
  const [deleteConversation] = useDeleteConversationMutation();
  const [markReadIndustryMessage] = useMarkReadIndustryMessageMutation();
  const [markUnReadIndustryMessage] = useMarkUnReadIndustryMessageMutation();
  const [archiveIndustryMessage] = useArchiveIndustryMessageMutation();
  const [unarchiveIndustryMessage] = useUnarchiveIndustryMessageMutation();
  const [deleteIndustryConversation] = useDeleteIndustryConversationMutation();
  const prefetchDirectMessages = messageSlice.usePrefetch("getConversationMessages");
  const prefetchIndustryMessages = industryMessageSlice.usePrefetch(
    "getIndustryConversationMessages",
  );

  const unifiedConversations = useMemo(() => {
    const normalize = (item: any, isCompany: boolean) => ({
      ...item,
      _isCompany: isCompany,
      _rowKey: `${isCompany ? "company" : "user"}-${item.id}`,
      _displayName: isCompany ? item.industry?.name : item.user?.name,
      _avatar: isCompany
        ? item.industry?.logo
        : item.user?.profile_image_url,
      _hasPremium: isCompany ? true : Boolean(item.user?.has_premium),
      _emptySubtitle: isCompany
        ? item.industry?.tagline || item.industry?.industry || "Company conversation"
        : "No message available",
      _sortTime: new Date(
        item.last_message?.created_at || item.updated_at || 0,
      ).getTime(),
    });

    const companyRows = (industryConversationsData?.data || []).map((item: any) =>
      normalize(item, true),
    );
    if (isCompaniesTab) {
      return companyRows.sort((a: any, b: any) => b._sortTime - a._sortTime);
    }

    const userRows = (data?.data || []).map((item: any) => normalize(item, false));
    return [...userRows, ...companyRows].sort(
      (a: any, b: any) => b._sortTime - a._sortTime,
    );
  }, [data?.data, industryConversationsData?.data, isCompaniesTab]);

  // Refresh only the archived list in real time when an archived thread receives a message,
  // keeping active lists and the global header unread badge unaffected.
  useEffect(() => {
    if (!currentUserId) return;

    return subscribeUserChannel(currentUserId, {
      onArchivedConversationUpdated: () => {
        dispatch(
          baseApiSlice.util.invalidateTags([
            { type: "conversationList", id: "archived" },
          ]),
        );
      },
      onArchivedIndustryConversationUpdated: () => {
        dispatch(
          baseApiSlice.util.invalidateTags([
            { type: "industryConversationList", id: "archived" },
          ]),
        );
      },
    });
  }, [currentUserId, dispatch]);

  // Open dropdown when user types search
  useEffect(() => {
    if (searchQuery.trim().length > 0) {
      setIsDropdownOpen(true);
    } else {
      setIsDropdownOpen(false);
    }
  }, [searchQuery]);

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
    { id: 2, name: "companies" },
    { id: 3, name: "unread" },
    { id: 4, name: "archived" },
  ];

  const isRowSelected = (row: any) =>
    Number(params?.id) === Number(row.id) &&
    isCompanyRoute === Boolean(row._isCompany);

  const buildConversationHref = (row: any) => {
    const query = searchParams.toString();
    const basePath = row._isCompany
      ? `/mu/message/company/${row.id}`
      : `/mu/message/${row.id}`;
    return query ? `${basePath}?${query}` : basePath;
  };

  const handlePrefetchConversation = (row: any) => {
    if (!row?.id || isRowSelected(row)) return;
    router.prefetch(buildConversationHref(row));
    if (row._isCompany) {
      prefetchIndustryMessages(row.id, { ifOlderThan: 30 });
    } else {
      prefetchDirectMessages(row.id, { ifOlderThan: 30 });
    }
  };

  const handleOpenConversation = (row: any) => {
    router.push(buildConversationHref(row));
  };

  const handleToggleRead = async (row: any) => {
    try {
      if (row.unread_count > 0) {
        if (row._isCompany) {
          await markReadIndustryMessage(row.id).unwrap();
        } else {
          await markReadMessage(row.id).unwrap();
        }
      } else {
        if (row._isCompany) {
          await markUnReadIndustryMessage(row.id).unwrap();
        } else {
          await markUnReadMessage(row.id).unwrap();
        }
        if (isRowSelected(row)) {
          const query = searchParams.toString();
          router.push(query ? `/mu/message?${query}` : "/mu/message");
        }
      }
    } catch (error: any) {
      toast.error(error?.data?.message || "Could not update read status.");
    }
  };

  const handleToggleArchive = async (row: any) => {
    try {
      if (row.is_archived) {
        if (row._isCompany) {
          await unarchiveIndustryMessage(row.id).unwrap();
        } else {
          await unarchiveMessage(row.id).unwrap();
        }
        toast.success("Chat unarchived.");
      } else {
        if (row._isCompany) {
          await archiveIndustryMessage(row.id).unwrap();
        } else {
          await archiveMessage(row.id).unwrap();
        }
        toast.success("Chat archived.");
      }
      if (isRowSelected(row)) {
        router.push("/mu/message");
      }
    } catch (error: any) {
      toast.error(error?.data?.message || "Could not update archive status.");
    }
  };

  const handleConfirmDeleteConversation = async () => {
    if (!pendingDeleteConv) return;
    setIsDeletingConv(true);
    try {
      if (pendingDeleteConv._isCompany) {
        await deleteIndustryConversation(pendingDeleteConv.id).unwrap();
      } else {
        await deleteConversation(pendingDeleteConv.id).unwrap();
      }
      toast.success("Conversation deleted.");
      if (isRowSelected(pendingDeleteConv)) {
        router.push("/mu/message");
      }
      setPendingDeleteConv(null);
    } catch (error: any) {
      toast.error(error?.data?.message || "Could not delete conversation.");
    } finally {
      setIsDeletingConv(false);
    }
  };

  // Start new conversation from searched connection
  const handleStartConversation = async (userId: number) => {
    try {
      const response = await startConversation(userId).unwrap();
      setIsDropdownOpen(false);
      const currentParams = new URLSearchParams(searchParams.toString());
      currentParams.delete("search");
      const queryString = currentParams.toString();
      router.push(
        queryString
          ? `/mu/message/${response.data.id}?${queryString}`
          : `/mu/message/${response.data.id}`,
      );
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to start conversation.");
    }
  };

  const connectionsList =
    searchResults?.data?.data || searchResults?.data || [];

  return (
    <div className="w-full flex flex-col h-[calc(100dvh-92px)] min-h-[220px] md:h-[calc(100dvh-148px)] md:min-h-[480px] md:max-h-[720px] bg-white">
      {/* Sidebar Header: Search + Segmented Filter Tabs */}
      <div className="px-3 pt-3 pb-2.5 border-b border-gray-100 space-y-2.5 bg-white">
        <div ref={searchContainerRef} className="relative">
          <Search
            placeHolder="Search messages or connections..."
            className="rounded-xl! bg-[#F3F5F7]! border-transparent! focus:bg-white! focus:border-primaryColor/40! h-10! py-2!"
          />

          {/* Floating Search Popup */}
          {isDropdownOpen && (
            <div className="absolute top-full left-0 w-full mt-1.5 bg-white border border-gray-200 rounded-xl shadow-xl z-50 overflow-hidden max-h-80 flex flex-col">
            <div className="px-3 py-2 bg-gray-50 border-b border-gray-100 flex justify-between items-center text-xs font-semibold text-gray-500 uppercase tracking-wider">
              <span>My Connections</span>
              {isSearchFetching && (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-primaryColor" />
              )}
            </div>

            <div className="overflow-y-auto flex-1 divide-y divide-gray-100">
              {isSearchFetching && connectionsList.length === 0 ? (
                <div className="p-4 text-center text-xs text-gray-400 flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-primaryColor" />
                  Searching connections...
                </div>
              ) : connectionsList.length > 0 ? (
                connectionsList.map((conn: any) => {
                  const targetUser = conn?.user || conn?.connected_user || conn;
                  return (
                    <div
                      key={conn.id || targetUser.id}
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
                            {targetUser?.title ||
                              targetUser?.headline ||
                              "Connection"}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={isStartingConv}
                        className="text-primaryColor cursor-pointer hover:bg-primaryColor/10 p-1.5 rounded-full transition-colors shrink-0"
                        title="Send Message"
                      >
                        <MessageIcon className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })
              ) : (
                <div className="p-4 text-center text-xs text-gray-400">
                  No connections found for &quot;{searchQuery}&quot;
                </div>
              )}
            </div>
          </div>
        )}
        </div>

        {/* Segmented Tabs + Blocked Users */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex-1 flex items-center p-1 rounded-xl bg-[#F3F5F7] gap-0.5 overflow-x-auto scrollbar-hide">
            {messageType.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.name)}
                className={`flex-1 py-1.5 px-2.5 rounded-lg capitalize text-xs transition-colors cursor-pointer whitespace-nowrap ${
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

        {hasCompany && (industryOwnerUnreadCount > 0 || isCompaniesTab) && (
          <Link
            href="/mu/industry-message"
            className="flex items-center justify-between gap-2.5 rounded-xl border border-primaryColor/25 bg-primaryColor/5 px-3 py-2 transition-colors hover:bg-primaryColor/10"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 shrink-0 overflow-hidden rounded-lg border border-primaryColor/20 bg-white flex items-center justify-center">
                {ownCompany?.logo ? (
                  <Image
                    src={ownCompany.logo}
                    width={32}
                    height={32}
                    unoptimized
                    className="h-full w-full object-cover"
                    alt={ownCompany?.name || "Company"}
                  />
                ) : (
                  <Building2 className="h-4 w-4 text-primaryColor" />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-headerColor">
                  {ownCompany?.name ? `${ownCompany.name} Inbox` : "Company Inbox"}
                </p>
                <p className="truncate text-[11px] text-descriptionColor">
                  {industryOwnerUnreadCount > 0
                    ? `${industryOwnerUnreadCount} unread ${industryOwnerUnreadCount === 1 ? "conversation" : "conversations"}`
                    : "Manage incoming user messages"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {industryOwnerUnreadCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-redColor px-1.5 text-[11px] font-semibold text-white">
                  {industryOwnerUnreadCount > 99 ? "99+" : industryOwnerUnreadCount}
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-primaryColor">
                Open
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>
        )}
      </div>

      {/* Main Conversation List */}
      <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar py-2 px-2 space-y-0.5">
        {isCompaniesTab && isIndustryListLoading && unifiedConversations.length === 0 ? (
          <div className="p-6 text-center text-gray-400 text-sm flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-primaryColor" />
            Loading company chats…
          </div>
        ) : unifiedConversations.length > 0 ? (
          unifiedConversations.map((row: any) => {
            const hasUnread = row?.unread_count > 0;
            const selected = isRowSelected(row);
            return (
              <ContextMenu key={row._rowKey}>
                <ContextMenuTrigger asChild>
                  <div
                    onClick={() => handleOpenConversation(row)}
                    onMouseEnter={() => handlePrefetchConversation(row)}
                    onFocus={() => handlePrefetchConversation(row)}
                    className={`group/row px-2.5 py-2.5 rounded-xl flex items-center cursor-pointer gap-3 text-left transition-all ${
                      selected
                        ? "bg-[#E8F6F8] ring-1 ring-[#BDE4EB]/80"
                        : "hover:bg-[#F5F7FA]"
                    }`}
                  >
                    <div
                      className={`w-10 h-10 overflow-hidden shrink-0 ${
                        row._isCompany
                          ? "rounded-xl border border-gray-200/80"
                          : "rounded-full ring-1 ring-black/5"
                      }`}
                    >
                      <Image
                        src={row._avatar || emptyImage}
                        width={40}
                        height={40}
                        className="w-full h-full object-center object-cover"
                        alt={row._displayName || ""}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center gap-1.5">
                        <div className="flex gap-1.5 items-center min-w-0">
                          <p className={`text-sm truncate ${hasUnread ? "font-semibold text-gray-900" : "font-medium"}`}>
                            {row._displayName}
                          </p>
                          {row._hasPremium && (
                            <VerifyBadgeIcon className="w-3.5 h-3.5 text-primaryColor shrink-0" />
                          )}
                          {row._isCompany && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-primaryColor/10 px-1.5 py-0.5 text-[10px] font-medium text-primaryColor shrink-0">
                              <Building2 className="w-2.5 h-2.5" />
                              Company
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-gray-400 whitespace-nowrap shrink-0">
                          {row?.last_message?.created_at
                            ? dayjs(row.last_message.created_at).fromNow()
                            : ""}
                        </span>
                      </div>
                      <p className={`text-xs flex items-center justify-between gap-1.5 truncate mt-0.5 ${hasUnread ? "text-gray-800 font-medium" : "text-gray-500"}`}>
                        <span className="truncate">
                          {row.last_message?.message
                            ? truncateText(row.last_message.message, 30)
                            : row.last_message?.type === "audio" ||
                                row.last_message?.type === "voice"
                              ? "Sent a voice message"
                              : row.last_message?.type === "file" ||
                                  row.last_message?.type === "image" ||
                                  row.last_message?.type === "pdf" ||
                                  row.last_message?.type === "document" ||
                                  row.last_message?.type === "archive" ||
                                  row.last_message?.type === "other"
                                ? "Sent a file"
                                : row.last_message?.type === "video" ||
                                    row.last_message?.type === "vedio"
                                  ? "Sent a video"
                                  : row._emptySubtitle}
                        </span>
                        {hasUnread ? (
                          <span className="bg-redColor inline text-white text-xs px-2 rounded-full shrink-0">
                            {row?.unread_count}
                          </span>
                        ) : row?.last_message?.is_mine ? (
                          row?.last_message?.is_seen ? (
                            <Image
                              src={row._avatar || emptyImage}
                              width={16}
                              height={16}
                              className="w-4 h-4 rounded-full object-cover shrink-0"
                              alt="Seen"
                              title={row._displayName ? `Seen by ${row._displayName}` : "Seen"}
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
                      isArchived={Boolean(row?.is_archived)}
                      hasUnread={hasUnread}
                      onToggleArchive={() => void handleToggleArchive(row)}
                      onToggleRead={() => void handleToggleRead(row)}
                      onRequestDelete={() => setPendingDeleteConv(row)}
                    />
                  </div>
                </ContextMenuTrigger>

                <ContextMenuContent className="w-48">
                  <ContextMenuItem
                    onSelect={() => void handleToggleArchive(row)}
                    className="cursor-pointer flex items-center gap-2 text-gray-700"
                  >
                    {row?.is_archived ? (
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
                    onSelect={() => void handleToggleRead(row)}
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
                    onSelect={() => setPendingDeleteConv(row)}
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
            {isCompaniesTab
              ? "No company conversations yet. Visit an industry page to send an inquiry!"
              : "No messages found."}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDeleteConv)}
        title="Delete conversation?"
        description={`This will clear chat history with ${pendingDeleteConv?._displayName || "this participant"} from your inbox. They will still keep their copy.`}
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

export default MessageUserSection;
