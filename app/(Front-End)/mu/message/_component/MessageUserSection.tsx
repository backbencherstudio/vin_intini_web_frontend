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
  useArchiveMessageMutation,
  useDeleteConversationMutation,
  useGetConversationListQuery,
  useMarkReadMessageMutation,
  useMarkUnReadMessageMutation,
  useStartConversationMutation,
  useUnarchiveMessageMutation,
} from "@/feature/slice/message/messageSlice";
import { useGetIndustryConversationListQuery } from "@/feature/slice/message/industryMessageSlice";
import { useGetUserProfileQuery } from "@/feature/slice/user/userSlice";
import baseApiSlice from "@/feature/slice/baseApi";
import { subscribeUserChannel } from "@/lib/userChannel";
import IndustryMessageModal from "../../(pro-industry)/industry-profile/_component/IndustryMessageModal";
import type { AppDispatch } from "@/feature/store";
import { truncateText } from "@/lib/utils";
import emptyImage from "@/public/empty_user.jpg";
import { MessageIcon, VerifyBadgeIcon } from "@/public/svgIcons/Icons";
import dayjs from "dayjs";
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
} from "./MessagingModals";

function MessageUserSection() {
  const dispatch = useDispatch() as AppDispatch;
  const router = useRouter();
  const params = useParams();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: profileData } = useGetUserProfileQuery("profile");
  const currentUserId = profileData?.user?.id;
  const activeTab = searchParams.get("tab") ?? "all";
  const searchQuery = searchParams.get("search") ?? "";
  const isCompaniesTab = activeTab === "companies";
  const [selectedCompanyModal, setSelectedCompanyModal] = useState<any>(null);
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

  const { data: industryConversationsData, isLoading: isIndustryListLoading, refetch: refetchIndustryConversations } =
    useGetIndustryConversationListQuery(
      { mode: "user", status: "all", search: searchQuery },
      { skip: !isCompaniesTab },
    );

  // Fetch connections based on search query
  const { data: searchResults, isFetching: isSearchFetching } =
    useGetMyConnectionsQuery(
      { query: `?search=${searchQuery}&page=1&limit=10` },
      { skip: !searchQuery },
    );

  const [startConversation, { isLoading: isStartingConv }] =
    useStartConversationMutation();
  const [markReadMessage] = useMarkReadMessageMutation();
  const [markUnReadMessage] = useMarkUnReadMessageMutation();
  const [archiveMessage] = useArchiveMessageMutation();
  const [unarchiveMessage] = useUnarchiveMessageMutation();
  const [deleteConversation] = useDeleteConversationMutation();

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

  const handleReadMessage = (messageId: number) => {
    const query = searchParams.toString();
    router.push(query ? `/mu/message/${messageId}?${query}` : `/mu/message/${messageId}`);
  };

  const handleToggleRead = async (msg: any) => {
    try {
      if (msg.unread_count > 0) {
        await markReadMessage(msg.id).unwrap();
      } else {
        await markUnReadMessage(msg.id).unwrap();
        if (Number(params?.id) === Number(msg.id)) {
          const query = searchParams.toString();
          router.push(query ? `/mu/message?${query}` : "/mu/message");
        }
      }
    } catch (error: any) {
      toast.error(error?.data?.message || "Could not update read status.");
    }
  };

  const handleToggleArchive = async (msg: any) => {
    try {
      if (msg.is_archived) {
        await unarchiveMessage(msg.id).unwrap();
        toast.success("Chat unarchived.");
      } else {
        await archiveMessage(msg.id).unwrap();
        toast.success("Chat archived.");
      }
      if (Number(params?.id) === Number(msg.id)) {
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
      await deleteConversation(pendingDeleteConv.id).unwrap();
      toast.success("Conversation deleted.");
      if (Number(params?.id) === Number(pendingDeleteConv.id)) {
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
      router.push(`/mu/message/${response.data.id}?${queryString}`);
    } catch (error: any) {
      toast.error(error?.data?.message || "Failed to start conversation.");
    }
  };

  const connectionsList =
    searchResults?.data?.data || searchResults?.data || [];

  return (
    <div className="w-full flex flex-col h-[calc(100dvh-165px)] md:h-[calc(100dvh-195px)] min-h-[420px] max-h-[680px]">
      {/* Search Bar + Floating Popup Dropdown Container */}
      <div ref={searchContainerRef} className="relative pb-4">
        <Search
          placeHolder="Search messages or connections..."
          className="rounded-sm! py-3!"
        />

        {/* 🌟 Floating Search Popup 🌟 */}
        {isDropdownOpen && (
          <div className="absolute top-full left-0 w-full -mt-2 bg-white border border-gray-200 rounded-lg shadow-xl z-50 overflow-hidden max-h-80 flex flex-col">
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

      {/* Tabs + Blocked Users */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex gap-2 overflow-x-auto scrollbar-hide text-base font-medium text-blackColor">
          {messageType.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.name)}
              className={`py-1 rounded-sm px-3.5 border capitalize text-sm border-liteDescriptionColor/80 text-liteDescriptionColor cursor-pointer ${
                activeTab === item?.name
                  ? "bg-primaryColor text-whiteColor border-0 font-medium"
                  : ""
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
          className="p-1.5 rounded-sm border border-gray-200 text-gray-500 hover:text-headerColor hover:bg-gray-50 transition cursor-pointer shrink-0"
        >
          <ShieldBan className="w-4 h-4" />
        </button>
      </div>

      {/* Main Conversation List */}
      <div className="flex-1 min-h-0 border-t overflow-y-auto">
        {isCompaniesTab ? (
          isIndustryListLoading ? (
            <div className="p-6 text-center text-gray-400 text-sm flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-primaryColor" />
              Loading company chats…
            </div>
          ) : industryConversationsData?.data?.length > 0 ? (
            industryConversationsData.data.map((item: any) => (
              <div
                key={item.id}
                onClick={() => setSelectedCompanyModal(item.industry)}
                className="p-2.5 flex items-center cursor-pointer gap-3 text-left hover:bg-gray-50 transition-colors border-b border-gray-50"
              >
                <div className="w-10 h-10 overflow-hidden rounded-sm shrink-0 border border-gray-100">
                  <Image
                    src={item.industry?.logo || emptyImage}
                    width={40}
                    height={40}
                    className="rounded-sm w-full h-full object-cover"
                    alt={item.industry?.name || "Company"}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center gap-2">
                    <p className="font-semibold text-sm text-headerColor truncate">
                      {item.industry?.name}
                    </p>
                    <span className="text-[11px] text-gray-400 shrink-0 whitespace-nowrap">
                      {item.last_message?.created_at
                        ? dayjs(item.last_message.created_at).fromNow()
                        : ""}
                    </span>
                  </div>
                  <p className="text-xs flex justify-between items-center text-gray-500 truncate mt-0.5 gap-2">
                    <span className="truncate">
                      {item.last_message?.message
                        ? truncateText(item.last_message.message, 32)
                        : item.industry?.tagline || item.industry?.industry || "Company conversation"}
                    </span>
                    {item?.unread_count > 0 && (
                      <span className="bg-redColor inline text-white text-xs px-2 rounded-full shrink-0">
                        {item.unread_count}
                      </span>
                    )}
                  </p>
                </div>
              </div>
            ))
          ) : (
            <div className="p-6 text-center text-gray-400 text-sm">
              No company conversations yet. Visit an industry page to send an inquiry!
            </div>
          )
        ) : data?.data?.length > 0 ? (
          data?.data?.map((msg: any) => {
            const hasUnread = msg?.unread_count > 0;
            return (
              <ContextMenu key={msg.id}>
                <ContextMenuTrigger asChild>
                  <div
                    onClick={() => handleReadMessage(msg.id)}
                    className={`group/row p-2 flex items-center cursor-pointer gap-3 text-left hover:bg-gray-50 transition-colors ${
                      Number(params?.id) === msg.id ? "bg-gray-100" : ""
                    }`}
                  >
                    <div className="w-10 h-10 overflow-hidden rounded-sm shrink-0">
                      <Image
                        src={msg?.user?.profile_image_url || emptyImage}
                        width={40}
                        height={40}
                        className="rounded-sm w-full h-full object-center object-cover"
                        alt=""
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center gap-1.5">
                        <div className="flex gap-1.5 items-center min-w-0">
                          <p className={`text-sm truncate ${hasUnread ? "font-semibold text-gray-900" : "font-medium"}`}>
                            {msg?.user?.name}{" "}
                          </p>
                          {msg?.user?.has_premium && (
                            <VerifyBadgeIcon className="w-3.5 h-3.5 text-primaryColor shrink-0" />
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="text-xs text-gray-400 whitespace-nowrap">
                            {msg?.last_message?.created_at
                              ? dayjs(msg.last_message.created_at).fromNow()
                              : ""}
                          </span>
                          <ConversationRowActions
                            isArchived={Boolean(msg?.is_archived)}
                            hasUnread={hasUnread}
                            onToggleArchive={() => void handleToggleArchive(msg)}
                            onToggleRead={() => void handleToggleRead(msg)}
                            onRequestDelete={() => setPendingDeleteConv(msg)}
                          />
                        </div>
                      </div>
                      <p className={`text-xs flex justify-between truncate ${hasUnread ? "text-gray-800 font-medium" : "text-gray-500"}`}>
                        <span className="truncate">
                          {msg.last_message?.message
                            ? truncateText(msg.last_message?.message, 30)
                            : msg.last_message?.type === "audio" ||
                                msg.last_message?.type === "voice"
                              ? "Sent a voice message"
                              : msg.last_message?.type === "file" ||
                                  msg.last_message?.type === "image" ||
                                  msg.last_message?.type === "pdf"
                                ? "Sent a file"
                                : msg.last_message?.type === "video" ||
                                    msg.last_message?.type === "vedio"
                                  ? "Sent a video"
                                  : "No message available"}
                        </span>
                        {hasUnread ? (
                          <span className="bg-redColor inline text-white text-xs px-2 rounded-full shrink-0">
                            {msg?.unread_count}
                          </span>
                        ) : msg?.last_message?.is_mine ? (
                          <IoMdDoneAll
                            className={`shrink-0 ${
                              msg?.last_message?.is_seen
                                ? "text-primaryColor"
                                : "text-gray-400"
                            }`}
                          />
                        ) : null}
                      </p>
                    </div>
                  </div>
                </ContextMenuTrigger>

                <ContextMenuContent className="w-48">
                  <ContextMenuItem
                    onSelect={() => void handleToggleArchive(msg)}
                    className="cursor-pointer flex items-center gap-2"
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
                    className="cursor-pointer flex items-center gap-2"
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
                    className="cursor-pointer flex items-center gap-2 text-red-500 focus:text-red-500"
                  >
                    <Trash2 className="w-4 h-4 text-red-500" />
                    <span>Delete Chat</span>
                  </ContextMenuItem>
                </ContextMenuContent>
              </ContextMenu>
            );
          })
        ) : (
          <div className="p-4 text-center text-gray-500">
            No messages found.
          </div>
        )}
      </div>

      {selectedCompanyModal && (
        <IndustryMessageModal
          isOpen={Boolean(selectedCompanyModal)}
          onClose={() => {
            setSelectedCompanyModal(null);
            void refetchIndustryConversations();
          }}
          industryId={selectedCompanyModal.id}
          industryData={selectedCompanyModal}
        />
      )}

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

export default MessageUserSection;
