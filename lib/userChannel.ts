"use client";

import echo from "@/lib/echo";
import { useEffect, useRef } from "react";

type UserChannelCallbacks = {
  onConversationUpdated?: (data: any) => void;
  onArchivedConversationUpdated?: (data: any) => void;
  onConversationRead?: (data: any) => void;
  onIndustryConversationUpdated?: (data: any) => void;
  onArchivedIndustryConversationUpdated?: (data: any) => void;
  onIndustryConversationRead?: (data: any) => void;
  onBlockUpdated?: (data: any) => void;
  onNewsfeedPostCreated?: (data: any) => void;
  onNotification?: (data: any) => void;
};

interface ChannelEntry {
  channel: any;
  refCount: number;
}

const userChannels = new Map<string, ChannelEntry>();

/**
 * Subscribe to the user's private channel (`App.Models.User.{id}`) using reference
 * counting so unmounting a page listener never tears down persistent navbar listeners.
 */
export function subscribeUserChannel(
  userId: string | number,
  callbacks: UserChannelCallbacks,
): () => void {
  if (!echo || !userId) {
    return () => {};
  }

  const channelName = `App.Models.User.${userId}`;
  let entry = userChannels.get(channelName);

  if (!entry) {
    entry = {
      channel: echo.private(channelName),
      refCount: 0,
    };
    userChannels.set(channelName, entry);
  }

  entry.refCount += 1;
  const { channel } = entry;

  if (callbacks.onConversationUpdated) {
    channel.listen(".ConversationUpdated", callbacks.onConversationUpdated);
  }
  if (callbacks.onArchivedConversationUpdated) {
    channel.listen(
      ".ArchivedConversationUpdated",
      callbacks.onArchivedConversationUpdated,
    );
  }
  if (callbacks.onConversationRead) {
    channel.listen(".ConversationRead", callbacks.onConversationRead);
  }
  if (callbacks.onIndustryConversationUpdated) {
    channel.listen(
      ".IndustryConversationUpdated",
      callbacks.onIndustryConversationUpdated,
    );
  }
  if (callbacks.onArchivedIndustryConversationUpdated) {
    channel.listen(
      ".ArchivedIndustryConversationUpdated",
      callbacks.onArchivedIndustryConversationUpdated,
    );
  }
  if (callbacks.onIndustryConversationRead) {
    channel.listen(
      ".IndustryConversationRead",
      callbacks.onIndustryConversationRead,
    );
  }
  if (callbacks.onBlockUpdated) {
    channel.listen(".UserBlockUpdated", callbacks.onBlockUpdated);
  }
  if (callbacks.onNewsfeedPostCreated) {
    channel.listen(".NewsfeedPostCreated", callbacks.onNewsfeedPostCreated);
  }
  if (callbacks.onNotification) {
    channel.notification(callbacks.onNotification);
  }

  return () => {
    if (callbacks.onConversationUpdated) {
      channel.stopListening(
        ".ConversationUpdated",
        callbacks.onConversationUpdated,
      );
    }
    if (callbacks.onArchivedConversationUpdated) {
      channel.stopListening(
        ".ArchivedConversationUpdated",
        callbacks.onArchivedConversationUpdated,
      );
    }
    if (callbacks.onConversationRead) {
      channel.stopListening(
        ".ConversationRead",
        callbacks.onConversationRead,
      );
    }
    if (callbacks.onIndustryConversationUpdated) {
      channel.stopListening(
        ".IndustryConversationUpdated",
        callbacks.onIndustryConversationUpdated,
      );
    }
    if (callbacks.onArchivedIndustryConversationUpdated) {
      channel.stopListening(
        ".ArchivedIndustryConversationUpdated",
        callbacks.onArchivedIndustryConversationUpdated,
      );
    }
    if (callbacks.onIndustryConversationRead) {
      channel.stopListening(
        ".IndustryConversationRead",
        callbacks.onIndustryConversationRead,
      );
    }
    if (callbacks.onBlockUpdated) {
      channel.stopListening(".UserBlockUpdated", callbacks.onBlockUpdated);
    }
    if (callbacks.onNewsfeedPostCreated) {
      channel.stopListening(
        ".NewsfeedPostCreated",
        callbacks.onNewsfeedPostCreated,
      );
    }
    if (callbacks.onNotification) {
      channel.stopListening(
        ".Illuminate\\Notifications\\Events\\BroadcastNotificationCreated",
        callbacks.onNotification,
      );
    }

    const current = userChannels.get(channelName);
    if (!current) return;

    current.refCount -= 1;
    if (current.refCount <= 0) {
      userChannels.delete(channelName);
      echo?.leave(channelName);
    }
  };
}

const NEWSFEED_CHANNEL = "newsfeed";
let newsfeedEntry: ChannelEntry | null = null;

/**
 * Subscribe to the shared authenticated `newsfeed` channel using reference counting
 * so public feed updates trigger real-time "New posts" pills cleanly.
 */
export function subscribeNewsfeedChannel(
  onNewPost: (data: any) => void,
): () => void {
  if (!echo) {
    return () => {};
  }

  if (!newsfeedEntry) {
    newsfeedEntry = {
      channel: echo.private(NEWSFEED_CHANNEL),
      refCount: 0,
    };
  }

  newsfeedEntry.refCount += 1;
  const { channel } = newsfeedEntry;
  channel.listen(".NewsfeedPostCreated", onNewPost);

  return () => {
    channel.stopListening(".NewsfeedPostCreated", onNewPost);
    if (!newsfeedEntry) return;

    newsfeedEntry.refCount -= 1;
    if (newsfeedEntry.refCount <= 0) {
      newsfeedEntry = null;
      echo?.leave(NEWSFEED_CHANNEL);
    }
  };
}

/**
 * Keep an active conversation's block state synchronized in real time via `App.Models.User.{id}`.
 */
export function useBlockStatusSync(
  currentUserId: string | number | undefined,
  partnerUserId: string | number | undefined,
  onChange: (status: { isBlocked: boolean; blockedByMe: boolean }) => void,
): void {
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!currentUserId || !partnerUserId) return;

    return subscribeUserChannel(currentUserId, {
      onBlockUpdated: (data: any) => {
        if (Number(data?.other_user_id) !== Number(partnerUserId)) return;
        onChangeRef.current({
          isBlocked: Boolean(data?.is_blocked),
          blockedByMe: Boolean(data?.blocked_by_me),
        });
      },
    });
  }, [currentUserId, partnerUserId]);
}
