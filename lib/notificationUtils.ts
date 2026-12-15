export type NotificationDataType = {
  connection_request_id?: number;
  sender_id?: number;
  sender_name?: string;
  sender_username?: string | null;
  inviter_username?: string | null;
  inviter_name?: string | null;
  acceptor_id?: number | string | null;
  acceptor_username?: string | null;
  acceptor_name?: string;
  applicant_name?: string | null;
  applicant_id?: number | string | null;
  sender_profile_image_url?: string | null;
  acceptor_profile_image_url?: string | null;
  applicant_profile_url?: string | null;
  message?: string;
  description?: string | null;
  action_url?: string | null;
  rejection_reason?: string | null;
  previous_status?: string | null;
  product_name?: string | null;
  product_id?: number | string | null;
  job_id?: number | string | null;
  job_unique_id?: string | null;
  job_title?: string | null;
  industry_id?: number | string | null;
  industry_name?: string | null;
  industry_slug?: string | null;
  status?: string | null;
  type?: string;
  requested_at?: string;
  post_id?: number | string | null;
  comment_id?: number | string | null;
  reply_id?: number | string | null;
  group_id?: number | string | null;
  group_slug?: string | null;
  group_name?: string | null;
  invitation_id?: number | string | null;
  conversation_id?: number | string | null;
  // PostModeratedNotification (admin hid / restored / removed a post)
  moderation_action?: "hidden" | "restored" | "deleted" | "settings_changed" | null;
  reason?: string | null;
  post_preview?: {
    excerpt?: string | null;
    thumbnail_url?: string | null;
    media_count?: number;
    media_kind?: "photo" | "video" | null;
    post_type?: "user" | "group" | "company";
    context_name?: string | null;
    created_at?: string | null;
    created_at_formatted?: string | null;
  } | null;
};

export type NotificationItem = {
  id: string;
  type: string;
  data: NotificationDataType;
  is_read?: boolean;
  read_at?: string;
  created_at: string;
};

/**
 * Live (broadcast) notifications carry the full class name, e.g.
 * "App\\Notifications\\GroupInvitationNotification", while the REST list sends the
 * short name. Compare on the short name everywhere.
 */
function normalizeNotificationType(type: unknown): string {
  return String(type || "").split("\\").pop() || "";
}

function extractNotificationData(
  input: NotificationItem | NotificationDataType | Record<string, any> | null | undefined,
): { rawType: string; data: NotificationDataType } {
  if (!input) {
    return { rawType: "", data: {} };
  }

  if ("data" in input && input.data && typeof input.data === "object") {
    const data = input.data as NotificationDataType;
    return {
      rawType: normalizeNotificationType((input as NotificationItem).type || data.type),
      data,
    };
  }

  const data = input as NotificationDataType;
  return {
    rawType: normalizeNotificationType(data.type),
    data,
  };
}

/**
 * Intelligently resolves the destination URL for any notification item or
 * real-time BroadcastNotificationCreated payload.
 */
export function resolveNotificationHref(
  item: NotificationItem | NotificationDataType | Record<string, any>,
): string {
  const { rawType, data } = extractNotificationData(item);
  const msg = (data?.message || "").toLowerCase();

  // 1. Candidate Application Status Updates
  if (
    rawType === "JobApplicationStatusUpdatedNotification" ||
    msg.includes("updated your application") ||
    msg.includes("your application for")
  ) {
    const rawStatus = (data?.status || "").toLowerCase().trim();
    const statusMap: Record<string, string> = {
      reviewing: "reviewing",
      interviewed: "interviewed",
      shortlisted: "shortlisted",
      offered: "offered",
      hired: "hired",
      rejected: "rejected",
      pending: "pending",
    };
    const mapped = statusMap[rawStatus];
    const statusParam = mapped ? `?status=${encodeURIComponent(mapped)}` : "";
    return `/mu/jobs/my-applications${statusParam}`;
  }

  // 2. Recruiter Job Application Received
  if (
    rawType === "JobApplicationReceivedNotification" ||
    msg.includes("applied for your job")
  ) {
    if (data?.job_id) {
      return `/mu/job-listing/${data.job_id}/applicants`;
    }
    return "/mu/job-listing";
  }

  // 3. Admin Job Rejection
  if (
    rawType === "JobRejectedNotification" ||
    (rawType.includes("Job") &&
      data?.status === "rejected" &&
      msg.includes("rejected your job"))
  ) {
    if (data?.job_id) {
      return `/mu/job-listing/${data.job_id}/job-details`;
    }
    return "/mu/job-listing";
  }

  // 4. Admin Job Approval / Status Update / Creation
  if (
    rawType === "JobStatusUpdatedNotification" ||
    rawType === "AdminCreatedJobNotification" ||
    (rawType.includes("Job") &&
      (msg.includes("approved") ||
        msg.includes("posted a new job") ||
        msg.includes("status of your job")))
  ) {
    if (data?.job_id) {
      return `/mu/job-listing/${data.job_id}/job-details`;
    }
    return "/mu/job-listing";
  }

  // 5. Product Rejection / Status Updates
  if (
    rawType === "ProductRejectedNotification" ||
    rawType === "ProductStatusUpdatedNotification" ||
    rawType.includes("Product") ||
    Boolean(data?.product_id)
  ) {
    if (
      data?.product_id &&
      (data?.status === "rejected" || msg.includes("rejected"))
    ) {
      return `/mu/products/${data.product_id}/edit`;
    }
    if (data?.product_id) {
      return `/mu/products/${data.product_id}`;
    }
    return "/mu/products";
  }

  // 5b. Admin post moderation. Hidden posts open in the owner-only review page;
  // removed posts no longer exist, so keep the author on the notifications page.
  if (rawType === "PostModeratedNotification") {
    if (
      (data?.moderation_action === "restored" || data?.moderation_action === "settings_changed") &&
      data?.post_id
    ) {
      return data.action_url || `/mu/post/${data.post_id}`;
    }
    if (data?.moderation_action === "hidden" && data?.post_id) {
      return `/mu/moderated-posts?post=${data.post_id}`;
    }
    return "/mu/notification";
  }

  // 5c. Admin removed one of the user's comments or replies. The backend only
  // sends an action_url when the post is still visible.
  if (rawType === "CommentModeratedNotification") {
    return data?.action_url || "/mu/notification";
  }

  // 5d. Trust & Safety: outcome of a report the user filed, the decision on
  // their appeal, or a takedown of their publication / company page / message.
  if (rawType === "ReportOutcomeNotification") {
    return "/mu/my-reports";
  }
  if (rawType === "AppealDecidedNotification") {
    return data?.action_url || "/mu/moderated-posts";
  }
  if (rawType === "ContentModeratedNotification") {
    return "/mu/notification";
  }
  // Group suspended or restored: the creator can still open it and read why.
  if (rawType === "GroupModerationNotification") {
    return data?.action_url || (data?.group_id ? `/mu/my-network/group/${data.group_id}` : "/mu/notification");
  }

  // 6. Post / Comment interactions
  if (
    rawType === "NewPostCreatedNotification" ||
    rawType === "PostLikedNotification" ||
    rawType === "PostCommentedNotification" ||
    rawType === "CommentRepliedNotification" ||
    rawType === "ReplyLikedNotification" ||
    rawType === "CommentLikedNotification" ||
    msg.includes("commented on your post") ||
    msg.includes("replied to your comment") ||
    msg.includes("liked your comment") ||
    msg.includes("liked your reply") ||
    Boolean(data?.post_id)
  ) {
    if (data?.post_id) {
      const params = new URLSearchParams();

      const isReplyNotification =
        rawType === "CommentRepliedNotification" ||
        rawType === "ReplyLikedNotification" ||
        msg.includes("replied") ||
        msg.includes("liked your reply");

      if (isReplyNotification) {
        if (data?.reply_id) {
          params.set("reply_id", String(data.reply_id));
        }
        if (data?.comment_id) {
          if (!data?.reply_id) {
            params.set("reply_id", String(data.comment_id));
          } else {
            params.set("comment_id", String(data.comment_id));
          }
        }
      } else if (data?.comment_id) {
        params.set("comment_id", String(data.comment_id));
      }

      const queryString = params.toString() ? `?${params.toString()}` : "";
      return `/mu/post/${data.post_id}${queryString}`;
    }
  }

  // 7. Group Invitations & Group Activities
  if (
    rawType === "GroupInvitationNotification" ||
    msg.includes("invited you to join")
  ) {
    return "/mu/my-network/groups/group-invitation";
  }

  if (
    rawType === "GroupInvitationAcceptedNotification" ||
    Boolean(data?.group_id) ||
    Boolean(data?.group_slug)
  ) {
    const groupTarget = data?.group_id || data?.group_slug;
    if (groupTarget) {
      return `/mu/my-network/group/${groupTarget}`;
    }
    return "/mu/my-network";
  }

  // 8. Connection Requests
  if (
    rawType === "ConnectionRequestReceivedNotification" ||
    (msg.includes("connection request") && !msg.includes("accepted"))
  ) {
    return "/mu/my-network/connection-requests";
  }

  if (
    rawType === "ConnectionRequestAcceptedNotification" ||
    msg.includes("accepted your connection request")
  ) {
    const username = data?.sender_username || data?.acceptor_username;
    if (username) return `/mu/profile/${username}`;
    const userId = data?.sender_id || data?.acceptor_id;
    if (userId) return `/mu/profile/${userId}`;
    return "/mu/my-network";
  }

  // 9. Messages
  if (rawType === "NewMessageNotification" || rawType.includes("Message")) {
    const senderId = data?.sender_id || data?.conversation_id;
    if (senderId) {
      return `/mu/message/${senderId}`;
    }
    return "/mu/message";
  }

  // 10. Valid action_url from backend
  if (data?.action_url && !data.action_url.includes("recruiter-dashboard")) {
    if (data.action_url.includes("/job-listing/") && data.action_url.endsWith("/edit")) {
      return data.action_url.replace(/\/edit$/, "/job-details");
    }
    return data.action_url;
  }

  // 11. Profile fallback
  const targetUsername = data?.sender_username || data?.inviter_username;
  if (targetUsername) {
    return `/mu/profile/${targetUsername}`;
  }
  if (data?.sender_id) {
    return `/mu/profile/${data.sender_id}`;
  }

  return "/mu/notification";
}

export function getInvalidationTagsForNotification(
  payload: Record<string, any> | null | undefined,
): string[] {
  const tags = new Set<string>(["Notifications"]);
  if (!payload || typeof payload !== "object") {
    return Array.from(tags);
  }

  const rawType = normalizeNotificationType(payload?.type);

  if (
    rawType.includes("Connection") ||
    payload?.connection_request_id != null
  ) {
    tags.add("connect");
    tags.add("follow");
    tags.add("User");
  }

  if (
    rawType.includes("Group") ||
    payload?.invitation_id != null ||
    payload?.group_id != null
  ) {
    tags.add("group");
  }

  if (
    rawType.includes("Job") ||
    rawType.includes("Product") ||
    payload?.job_id != null ||
    payload?.product_id != null
  ) {
    tags.add("Job");
    tags.add("UserJob");
    tags.add("Company");
  }

  if (
    rawType.includes("Post") ||
    rawType.includes("Comment") ||
    rawType.includes("Reply") ||
    payload?.post_id != null
  ) {
    tags.add("Post");
    tags.add("Comment");
    tags.add("Like");
  }

  return Array.from(tags);
}

export function getRealtimeNotificationPopupMeta(
  payload: Record<string, any> | null | undefined,
): {
  sender: string;
  image: string | null;
  text: string;
  href: string;
  isSystem: boolean;
} | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const rawType = normalizeNotificationType(payload?.type);
  const rawSender = String(
    payload?.sender_name ||
      payload?.acceptor_name ||
      payload?.inviter_name ||
      payload?.industry_name ||
      payload?.applicant_name ||
      "",
  ).trim();

  const isSystem =
    !rawSender ||
    rawSender.toLowerCase().includes("admin") ||
    rawSender.toLowerCase().includes("mindunite") ||
    rawSender.toLowerCase().includes("mind unite") ||
    rawType.toLowerCase().includes("admin") ||
    rawType.includes("JobStatus") ||
    rawType.includes("JobRejected") ||
    rawType.includes("ProductStatus") ||
    rawType.includes("ProductRejected");

  const sender = isSystem ? "Mind Unite Team" : rawSender;
  const image = isSystem
    ? null
    : (payload?.sender_profile_image_url ||
        payload?.acceptor_profile_image_url ||
        payload?.applicant_profile_url ||
        null);
  const text = String(payload?.message || "You have a new notification");
  const href = resolveNotificationHref(payload);

  return { sender, image, text, href, isSystem };
}
